// --- SISTEMA DE CONTROLES MANUAL E AUTOMÁTICO (AUTO-MIRA INSTANTÂNEA AO SHIFT) ---
class GerenciadorControles {
 constructor() {
 this.teclasPressionadas = {};
 // Captura teclas mesmo quando o foco ficou em um bot?o do painel.
 document.addEventListener("keydown", (e) => this.capturarTeclado(e), true);
 document.addEventListener("keyup", (e) => this.soltarTeclado(e), true);
 if (typeof window !== "undefined" && typeof window.addEventListener === "function") {
  window.addEventListener("blur", () => this.limparEstadoTeclado("blur"));
 }
 if (typeof document !== "undefined" && typeof document.addEventListener === "function") {
  document.addEventListener("visibilitychange", () => {
   if (document.hidden) this.limparEstadoTeclado("visibility");
  });
 }

 // "Andar livremente" (inspira??o PMDO Run Mode): mant?m passos autom?ticos na dire??o
 // enquanto seguro, cancelando ao surgir nova amea?a/inimigo percebido, bloqueio ou input do jogador.
 this.corridaLivreAtiva = false;
 this.corridaDirecao = { dx: 0, dy: 0 };
 this.corridaInimigosConhecidos = new Set();
 this._corridaUltimoTick = 0;

 this.iniciarLoopMovimentoContinuo();
 }

 // O espelho window.heroiHP continua sendo do lider; cada acao usa a vida do ator da vez.
 _hpDoAtor(ator) {
  if (!ator) return 0;
  return typeof ator._hpAtualDe === 'function' ? ator._hpAtualDe(ator) : Number(ator.hpAtual) || 0;
 }

 capturarTeclado(e) {
  const ator = window.obterAtorControlado?.() || window.player;
  if (this._hpDoAtor(ator) <= 0 || !window.player) return;
  // Balão de recrutamento com equipe cheia: so os botoes do balao respondem.
  if (window.promptRecrutamentoAberto) return;

  // Foco em campo de texto editável (campo de busca do DevToolkit etc.): deixar digitar normalmente
  const alvo = (e && e.target) || null;
  if (alvo && (alvo.tagName === 'INPUT' || alvo.tagName === 'TEXTAREA' || alvo.isContentEditable)) {
   const tipoAlvo = String(alvo.type || 'text').toLowerCase();
   const editavel = (alvo.tagName === 'TEXTAREA' || alvo.isContentEditable)
    || tipoAlvo === 'text' || tipoAlvo === 'search' || tipoAlvo === ''
    || tipoAlvo === 'email' || tipoAlvo === 'tel' || tipoAlvo === 'url'
    || tipoAlvo === 'password' || tipoAlvo === 'number';
   if (editavel) return; // não captura — o campo trata o input como parte do texto
  }

 let chave = e.key.toLowerCase();
 const movimentosPorCodigo = {
 ArrowUp: [0, -1], KeyW: [0, -1],
 ArrowDown: [0, 1], KeyS: [0, 1],
 ArrowLeft: [-1, 0], KeyA: [-1, 0],
 ArrowRight: [1, 0], KeyD: [1, 0]
 };
 const movimento = movimentosPorCodigo[e.code] || ({
 arrowup: [0, -1], w: [0, -1], arrowdown: [0, 1], s: [0, 1],
 arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0]
 })[chave];
 const teclaMovimento = Boolean(movimento);

 // =========================================================================
 // MENU DE PAUSA - ESC com NADA na tela abre o Menu (canonico MenuButtonPressed).
 // Com o Menu aberto ele vira o topo da pilha e consome todas as teclas.
 // Qualquer outro menu/prompt aberto mantem a prioridade dele: o ESC fecha
 // esse menu, sem abrir o Menu de pausa por cima.
 // =========================================================================
 if (window.menuPausaAberto && window.menuPausa) {
 e.preventDefault();
 if (chave === 'w' || e.code === 'KeyW' || e.code === 'ArrowUp') window.menuPausa.moverCursor(0, -1);
 else if (chave === 's' || e.code === 'KeyS' || e.code === 'ArrowDown') window.menuPausa.moverCursor(0, 1);
 else if (e.key === 'Enter' || e.code === 'Enter' || chave === 'f' || e.code === 'KeyF') window.menuPausa.confirmar();
 else if (chave === 'escape' || e.code === 'Escape') window.menuPausa.voltar();
 return;
 }
 if ((chave === 'escape' || e.code === 'Escape')
  && !(window.menuPausa && typeof window.menuPausa.temOutraTela === 'function'
    ? window.menuPausa.temOutraTela() : false)) {
 e.preventDefault();
 if (window.menuPausa) window.menuPausa.abrir();
 return;
 }

 // =========================================================================
 // MENU GROUND (contextual) — prioridade MÁXIMA sobre todas as teclas:
 // W/S ou ↑/↓ navegam · ENTER/F confirma · ESC fecha · todo o resto é consumido
 // =========================================================================
 if (window.menuGroundAberto && window.menuGround) {
 e.preventDefault();
 if (chave === 'w' || e.code === 'KeyW' || e.code === 'ArrowUp') window.menuGround.moverCursor(0, -1);
 else if (chave === 's' || e.code === 'KeyS' || e.code === 'ArrowDown') window.menuGround.moverCursor(0, 1);
 else if (e.key === 'Enter' || e.code === 'Enter' || chave === 'f' || e.code === 'KeyF') window.menuGround.confirmar();
 else if (chave === 'escape' || e.code === 'Escape') window.menuGround.fechar();
 return;
 }

 if (teclaMovimento) e.preventDefault();
 // === Charge gate: durante carga, só ESPACO passa o turno (ou abre menus) ===
 const ehChargeAtual = (typeof window !== 'undefined' && window.statusEngine
  && typeof window.statusEngine.ehCharge === 'function')
  ? window.statusEngine.ehCharge(ator) : false;
 if (ehChargeAtual) {
  // Menus continuam liberados (Q, I, Escape, R, E)
  const ehMenu = (chave === 'q' || e.code === 'KeyQ' || e.code === 'KeyR' || e.key === 'Escape'
   || chave === 'i' || e.code === 'KeyI' || chave === 'e' || e.code === 'KeyE');
  if (e.key === ' ' || e.code === 'Space') {
   e.preventDefault();
   if (e.repeat) return;
   window.hud.enviarMensagemLog(` <b>${ator.nome}</b> está carregando...`);
   window.turnos.registrarAcaoJogador(false, { walked: false, action: true, wait: true });
   return;
  }
  if (ehMenu) {
   // segue para o fluxo normal
  } else {
   e.preventDefault && e.preventDefault();
   window.hud.enviarMensagemLog(` <b>${ator.nome}</b> está carregando...`);
   return;
  }
 }

 // =========================================================================
 // ALT + WASD: roda de skills — em vez de andar, as teclas selecionam a habilidade 1-4
 // (mesma lógica do PMDO — segura o botão S e seleciona a skill com a direção)
 // =========================================================================
 const altAtivo = !!(e && e.altKey) || this._altSegure === true;
 if (e.key === 'Alt' || e.code === 'AltLeft' || e.code === 'AltRight') {
 if (!this._altSegure) {
 this._altSegure = true;
 if (window.skillWheel) window.skillWheel.mostrar();
 }
 if (e.preventDefault) e.preventDefault();
 return;
 }
 if (altAtivo) {
 // WASD / setas enquanto Alt está pressionado **USAM** a skill do slot 1-4 na hora
 // (canônico PMDO DungeonScene.cs:502-510: slot vazio toca Menu/Cancel e não executa ação nem gasta turno)
 const mapaAlt = { 'w':'w','a':'a','s':'s','d':'d','arrowup':'w','arrowleft':'a','arrowdown':'s','arrowright':'d' };
 const dir = mapaAlt[chave];
 if (dir) {
 e.preventDefault();
 if (e.repeat) return;
 const slot = { w: 0, a: 1, s: 2, d: 3 }[dir];
 let idSlot = null;
 if (ator && typeof ator.obterSkillDoSlot === 'function') {
  const viaFn = Number(ator.obterSkillDoSlot(slot));
  if (Number.isFinite(viaFn) && viaFn > 0) idSlot = viaFn;
 } else if (ator && Array.isArray(ator.equipadas) && slot >= 0 && slot < ator.equipadas.length) {
  const eq = ator.equipadas[slot];
  if (eq !== null && eq !== undefined && Number(eq) > 0) idSlot = Number(eq);
 }
 if (idSlot === null) {
  window.audio?.tocarSFX?.('cancelar');
  return;
 }
 this.executarAtaqueBasicoDirecional(idSlot);
 return;
 }
 // Outras teclas Alt+deixam passar (não consome)
 }

 // =========================================================================
 // HUD DE LEVEL UP — painel central de ganhos de status; qualquer tecla fecha;
 // enquanto aberto, TODA a entrada do jogo é bloqueada (mesmo tratamento da bolsa)
 // =========================================================================
 if (window.levelUpAberto && window.hudLevelUp) {
 e.preventDefault();
 window.hudLevelUp.fechar();
 return;
 }

 // =========================================================================
 // MENU DE SKILLS (HABILIDADES) — hotkey Q abre/fecha; ESC fecha;
 // ←/→ trocam o painel; ↑/↓ movem o cursor; ENTER confirma (EQUIPAR/ATIVAR);
 // R remove a skill do slot equipado; L alterna o idioma; TODO o resto da
 // entrada é bloqueado enquanto aberto (como no RogueEssence)
 // =========================================================================
 if (window.menuHabilidadesAberto && window.menuHabilidades) {
 if (chave === "q" || e.code === "KeyQ" || e.key === "Escape") {
 e.preventDefault();
 if (window.menuHabilidades.skillMarcada) {
 window.menuHabilidades.skillMarcada = null;
 return;
 }
 window.menuHabilidades.alternar();
 return;
 }
 if (chave === "l" || e.code === "KeyL") {
 e.preventDefault();
 if (typeof window.menuHabilidades.alternarIdiomaItens === "function") {
 window.menuHabilidades.alternarIdiomaItens();
 }
 return;
 }
 if (teclaMovimento) {
 e.preventDefault();
 window.menuHabilidades.moverCursor(movimento[0], movimento[1]);
 return;
 }
 if (e.key === "Enter" || e.code === "Enter" || chave === "f" || e.code === "KeyF") {
 e.preventDefault();
 window.menuHabilidades.confirmar();
 return;
 }
 if (chave === "r" || e.code === "KeyR") {
 e.preventDefault();
 window.menuHabilidades.remover();
 return;
 }
 if (e.key === "Tab" || e.code === "Tab") {
 e.preventDefault();
 if (typeof window.menuHabilidades.trocarMembro === 'function') window.menuHabilidades.trocarMembro(e.shiftKey ? -1 : 1);
 return;
 }
 if (chave === "x" || e.code === "KeyX") {
 e.preventDefault();
 if (typeof window.menuHabilidades.alternarHabilitadaSkill === 'function') window.menuHabilidades.alternarHabilitadaSkill();
 return;
 }
 // Bloqueia qualquer outra ação enquanto o menu de skills está aberto
 e.preventDefault();
 return;
 }
 if (chave === "q" || e.code === "KeyQ") {
 e.preventDefault();
 if (window.menuHabilidades) {
 const abrir = !window.menuHabilidades.aberto;
 if (abrir) window.menuHabilidades.membroIndex = 0; // Q vai direto no líder
 window.menuHabilidades.alternar();
 }
 return;
 }

 // (As teclas 1-4 para "selecionar a skill ativa" foram removidas — não são canônicas no PMDO.
 // Canônico: F = Attack básico sempre; ALT + WASD dispara a skill do slot na hora.)

 // =========================================================================
 // MENU DE ITENS (BOLSA) — hotkey I abre/fecha; ESC fecha/volta;
 // setas movem o cursor; ENTER/F abre ações do item (canônico) ou confirma ação
 // =========================================================================
 if (window.menuBolsaAberto && window.menuBolsa) {
 if (chave === "i" || e.code === "KeyI") {
 e.preventDefault();
 window.menuBolsa.alternar();
 return;
 }
 if (e.key === "Escape" || e.code === "Escape") {
 e.preventDefault();
 if (window.menuBolsa.estaEmDarAliado && window.menuBolsa.estaEmDarAliado()) {
 window.menuBolsa.fecharDarAliado();
 } else if (window.menuBolsa.estaEmAcoesItem && window.menuBolsa.estaEmAcoesItem()) {
 window.menuBolsa.fecharAcoesItem();
 } else {
 window.menuBolsa.alternar();
 }
 return;
 }
 if (chave === "l" || e.code === "KeyL") {
 e.preventDefault();
 if (typeof window.menuBolsa.alternarIdiomaItens === "function") {
 window.menuBolsa.alternarIdiomaItens();
 }
 return;
 }
 if (window.menuBolsa.estaEmDarAliado && window.menuBolsa.estaEmDarAliado()) {
 if (teclaMovimento) {
 e.preventDefault();
 const dy = (chave === "w" || e.code === "KeyW" || e.code === "ArrowUp") ? -1 : (chave === "s" || e.code === "KeyS" || e.code === "ArrowDown") ? 1 : 0;
 if (dy !== 0 && typeof window.menuBolsa.moverCursorDar === "function") {
 window.menuBolsa.moverCursorDar(dy);
 }
 return;
 }
 if (e.key === "Enter" || e.code === "Enter" || chave === "f" || e.code === "KeyF") {
 e.preventDefault();
 if (typeof window.menuBolsa.confirmarDarAliado === "function") {
 window.menuBolsa.confirmarDarAliado();
 }
 return;
 }
 e.preventDefault();
 return;
 }
 if (window.menuBolsa.estaEmAcoesItem && window.menuBolsa.estaEmAcoesItem()) {
 if (teclaMovimento) {
 e.preventDefault();
 const dy = (chave === "w" || e.code === "KeyW" || e.code === "ArrowUp") ? -1 : (chave === "s" || e.code === "KeyS" || e.code === "ArrowDown") ? 1 : 0;
 if (dy !== 0 && typeof window.menuBolsa.moverCursorAcaoItem === "function") {
 window.menuBolsa.moverCursorAcaoItem(dy);
 }
 return;
 }
 if (e.key === "Enter" || e.code === "Enter" || chave === "f" || e.code === "KeyF") {
 e.preventDefault();
 if (typeof window.menuBolsa.confirmarAcaoItem === "function") {
 window.menuBolsa.confirmarAcaoItem();
 }
 return;
 }
 e.preventDefault();
 return;
 }
 // F ou ENTER abre o submenu de ações do item selecionado (canônico)
 if (e.key === "Enter" || e.code === "Enter" || chave === "f" || e.code === "KeyF") {
 e.preventDefault();
 if (typeof window.menuBolsa.abrirAcoesItem === "function") {
 window.menuBolsa.abrirAcoesItem();
 }
 return;
 }
 if (teclaMovimento) {
 e.preventDefault();
 window.menuBolsa.moverCursor(movimento[0], movimento[1]);
 return;
 }
 const slotAtalhoTecla = ({ Digit1: 1, Digit2: 2, Digit3: 3, Digit4: 4, Numpad1: 1, Numpad2: 2, Numpad3: 3, Numpad4: 4 })[e.code]
  || ({ '1': 1, '2': 2, '3': 3, '4': 4 })[e.key] || 0;
 if (slotAtalhoTecla >= 1 && slotAtalhoTecla <= 4) {
  e.preventDefault();
  const itemSel = (typeof window.menuBolsa.obterItemSelecionado === 'function')
   ? window.menuBolsa.obterItemSelecionado()
   : null;
  if (itemSel && itemSel.id && window.itensChaoManager && typeof window.itensChaoManager.definirAtalhoItem === 'function') {
   window.itensChaoManager.definirAtalhoItem(slotAtalhoTecla, String(itemSel.id));
  }
  return;
 }
 // Bloqueia qualquer outra ação (ataque, espera, escada...) enquanto o menu estiver aberto
 e.preventDefault();
 return;
 }
 if (chave === "i" || e.code === "KeyI") {
 e.preventDefault();
 if (window.menuBolsa) window.menuBolsa.alternar();
 return;
 }


 // =========================================================================
 // TATICA DO ALIADO (troca em runtime, sem gastar turno): T seleciona aliado, Y troca tatica
 // =========================================================================
 if (!window.promptEscadaAtivo && (e.code === "KeyT" || e.code === "KeyY") && !e.altKey) {
  e.preventDefault();
  if (!window.listaAliados || !window.listaAliados.some(a => a && !a.estaMorrendo)) {
   window.hud?.enviarMensagemLog(" Nenhum aliado na equipe para trocar tatica.");
   return;
  }
  if (e.code === "KeyT") {
   if (typeof window.selecionarProximoAliadoTatica === "function") {
    window.selecionarProximoAliadoTatica();
   } else if (typeof window.ciclarTaticaAliado === "function") {
    window.ciclarTaticaAliado(1);
   }
  } else {
   if (typeof window.ciclarTaticaAliado === "function") {
    window.ciclarTaticaAliado(1);
   } else {
    window.hud?.enviarMensagemLog(" Sistema de tatica de aliado indisponivel.");
   }
  }
  return;
 }

 // =========================================================================
 // PROMPT DA ESCADA (AskLeaderEvent do stairs_go_down.json):
 // F desce para o próximo andar; qualquer movimento cancela
 // (a escada continua no SQM — o líder pode voltar quando quiser)
 // =========================================================================
 if (window.promptEscadaAtivo) {
 if (chave === 'f' || e.code === 'KeyF') {
 e.preventDefault();
 window.promptEscadaAtivo = false;
 if (typeof window.usarEscada === "function") window.usarEscada();
 else if (typeof window.descerAndar === "function") window.descerAndar();
 return;
 }
 if (teclaMovimento) {
 window.promptEscadaAtivo = false;
 window.hud?.enviarMensagemLog(` <b>${window.player.nome}</b> decidiu continuar explorando este andar...`);
 // O passo segue normalmente pelo fluxo de movimento abaixo
 }
 }

 // Uma tecla mantida pressionada não deve enfileirar passos extras durante os turnos inimigos.
 // Tecla de movimento mantida ativa para suporte a caminhada contínua canônica do PMD
 
 // =========================================================================
 // NÚCLEO AUTO-MIRA INTELIGENTE: DISPARADO AO PRESSIONAR O SHIFT
 // Toques repetidos ciclam para o próximo inimigo mais próximo (Cycle Target PMDO)
 // =========================================================================
 if (e.key === "Shift") {
 this.cancelarCorridaLivre('mira');
 if (e.repeat) return; // Evita loop contínuo caso o jogador segure o Shift
 if (ator) {
 ator.segurandoMira = true;
 }
 this.ciclarAlvoMaisProximo();
 this.teclasPressionadas[e.key] = true;
 return;
 }

 this.teclasPressionadas[e.key] = true;
 this.teclasPressionadas[chave] = true;
 if (e.code) this.teclasPressionadas[String(e.code).toLowerCase()] = true;

 if (window.turnos.estadoAtual !== "AGUARDANDO_PLAYER" || !this.validarProntoParaAgir()) return;

 const slotAtalhoTecla = ({ Digit1: 1, Digit2: 2, Digit3: 3, Digit4: 4, Numpad1: 1, Numpad2: 2, Numpad3: 3, Numpad4: 4 })[e.code]
  || ({ '1': 1, '2': 2, '3': 3, '4': 4 })[e.key] || 0;
 if (slotAtalhoTecla >= 1 && slotAtalhoTecla <= 4) {
  const contextoGameplayAtalho = !window.promptEscadaAtivo && !window.levelUpAberto && !window.menuPausaAberto && !window.menuBolsaAberto && !window.menuHabilidadesAberto && !window.menuGroundAberto;
  if (contextoGameplayAtalho) {
   e.preventDefault();
   if (window.itensChaoManager && typeof window.itensChaoManager.obterAtalhoItem === 'function' && typeof window.itensChaoManager.usarAtalhoItem === 'function') {
    const idItemAtalho = window.itensChaoManager.obterAtalhoItem(slotAtalhoTecla);
    const usouAtalho = window.itensChaoManager.usarAtalhoItem(slotAtalhoTecla);
    if (usouAtalho && idItemAtalho !== 'orb_escape' && window.turnos && typeof window.turnos.registrarAcaoJogador === 'function') {
     window.turnos.registrarAcaoJogador(false, { walked: false, action: true });
    }
   }
   return;
  }
  // Guarda de contexto falhou: nao engolir a tecla 1-4.
 }

 // F = ataque direcional; menu no chão do item só quando a bolsa está cheia (canônico)
  if (chave === "f" || e.code === "KeyF") {
  e.preventDefault();
  const itemChao = (window.itensChaoManager && ator && typeof window.itensChaoManager.obterItemEm === "function")
  ? window.itensChaoManager.obterItemEm(ator.gridX, ator.gridY)
  : null;
  if (itemChao && window.menuGround && typeof window.menuGround.abrir === "function") {
   const shop = window.shopSystem;
   const precoLoja = (shop && !shop.thief) ? Math.max(0, Number(itemChao.price || itemChao.shopPrice) || 0) : 0;
   if (precoLoja > 0) {
    window.menuGround.abrir("item_loja", itemChao);
    return;
   }
   const cheio = typeof window.itensChaoManager.inventarioCheio === "function"
   ? window.itensChaoManager.inventarioCheio()
   : (Array.isArray(window.inventarioJogador) && window.menuBolsa && window.inventarioJogador.length >= (Number(window.menuBolsa.capacidade) || 20));
   if (cheio) {
   window.menuGround.abrir("item_cheio", itemChao);
   return;
   }
   // Bolsa nao cheia: item no chao e coletado ao pisar (auto-pickup); sem menu, F ataca
  }
  this.executarAtaqueBasicoDirecional();
  return;
  }

 if (e.key === " " || e.code === "Space") {
 e.preventDefault();
 window.turnos.registrarAcaoJogador(false, { walked: false, action: true, wait: true });
 return;
 }

 let dx = movimento ? movimento[0] : 0;
 let dy = movimento ? movimento[1] : 0;
 let intencaoMover = Boolean(movimento);

 if (intencaoMover) {
 if (e.repeat) return;
 if (ator?.segurandoMira) {
 // Rotação manual por setas com a mira armada: imediata no Idle,
 // mas respeita a fila canônica (a animação atual termina antes de virar).
 // Segura DUAS teclas (ex.: W+D) e vira na DIAGONAL (olhar 8-direcional canônico).
 const combinado = this.obterDirecaoPressionada();
 const cdx = combinado.ativo ? combinado.dx : dx;
 const cdy = combinado.ativo ? combinado.dy : dy;
 // Virar com a mira armada passa a marca para quem estiver no novo lado; sem ninguém na reta, desarma
 this.retravarAlvoNaDirecao(cdx, cdy);
 ator.solicitarVirada(cdx, cdy);
 } else {
 this.iniciarCorridaLivre(dx, dy);
 this.executarRodadaJogo(dx, dy);
 }
 }
 }

 soltarTeclado(e) {
 let chave = e.key.toLowerCase();
 delete this.teclasPressionadas[e.key];
 delete this.teclasPressionadas[chave];
 if (e.code) delete this.teclasPressionadas[String(e.code).toLowerCase()];

 if (this.corridaLivreAtiva) {
  const dir = this.obterDirecaoPressionada();
  if (!dir.ativo || dir.dx !== this.corridaDirecao.dx || dir.dy !== this.corridaDirecao.dy) {
   this.cancelarCorridaLivre('soltou_direcao');
  }
 }

 // Soltar Alt fecha a roda de skills
 if (e.key === 'Alt' || e.code === 'AltLeft' || e.code === 'AltRight') {
 this._altSegure = false;
 if (window.skillWheel) window.skillWheel.esconder();
 }

 if (e.key === "Shift") {
 const ator = window.obterAtorControlado?.() || window.player;
 if (ator) {
 ator.segurandoMira = false;
 }
 // Desarmar a mira: zera a referência do alvo travado — o retículo vermelho some da tela.
 // O índice do ciclo é preservado de propósito: desarmar e rearmar a mira faz o personagem
 // virar para OUTRO inimigo elegível (o próximo da lista), não para o mesmo.
 window.alvoMiraAtual = null;
 }
 }

 limparEstadoTeclado(motivo = "blur") {
  this.teclasPressionadas = {};
  this.cancelarCorridaLivre(motivo);
  if (this._altSegure) {
   this._altSegure = false;
   if (window.skillWheel) window.skillWheel.esconder();
  }
  const ator = window.obterAtorControlado?.() || window.player;
  if (ator && ator.segurandoMira) {
   ator.segurandoMira = false;
   window.alvoMiraAtual = null;
  }
 }

 // Verifica se o deslocamento (dx, dy) está alinhado com a direção (dirX, dirY): 8 vias
 static _naDirecao(dx, dy, dirX, dirY) {
  if (dirX === 0) return dx === 0 && Math.sign(dy) === dirY;
  if (dirY === 0) return dy === 0 && Math.sign(dx) === dirX;
  return Math.sign(dx) === dirX && Math.sign(dy) === dirY && Math.abs(dx) === Math.abs(dy);
 }

 // ELEGÍVEIS À MIRA. Regra canônica de bloqueio de reta:
 // entre todos os inimigos alinhados a 8 vias com o ator controlado (mesma linha, coluna ou
 // diagonal perfeita), com caminho livre (isChao) e até 6 SQMs, APENAS O PRIMEIRO de
 // cada reta (o mais próximo naquela direção) é elegível — inimigos atrás de outro
 // inimigo na mesma reta NÃO podem ser marcados. Ordenados por distância pura.
 _elegiveisMira() {
  const ator = window.obterAtorControlado?.() || window.player;
  if (!ator || !window.listaInimigos) return [];
  const ALCANCE_MAXIMO_MIRA = 6;
  const l = ator.gridX, t0 = ator.gridY;
  const alinhados = window.listaInimigos.filter(e => {
  if (!e || e.estaMorrendo) return false;
  if (e.opacidadeVisual !== undefined && e.opacidadeVisual <= 0) return false;
  if (e.statusAtual && window.STATUS_PMDO && window.STATUS_PMDO[e.statusAtual]?.oculto) return false;
  if (window.visao && typeof window.visao.alvoVisivelParaEquipe === 'function'
      && !window.visao.alvoVisivelParaEquipe(e, 'char')) return false;
  if (e._shopkeeper && window.shopSystem && !window.shopSystem.thief) return false;
  const dx = e.gridX - l;
  const dy = e.gridY - t0;
  const distancia = Math.hypot(dx, dy);
  if (distancia > ALCANCE_MAXIMO_MIRA) return false;
  // Alinhamento 8 vias (mesma linha, coluna ou diagonal perfeita)
  const alinhadoEmReta = (dx === 0) || (dy === 0) || (Math.abs(dx) === Math.abs(dy));
  if (!alinhadoEmReta) return false;
  // Caminho livre na reta: nenhum obstáculo entre o ator e o alvo
  const passoX = Math.sign(dx);
  const passoY = Math.sign(dy);
  const totalPassos = Math.max(Math.abs(dx), Math.abs(dy));
  for (let i = 1; i < totalPassos; i++) {
   if (!window.dungeon?.isChao(l + (passoX * i), t0 + (passoY * i))) return false;
  }
  return true;
  });
  // Bloqueio de reta: mantém só o mais próximo de cada uma das 8 direções
  const primeiroPorDirecao = new Map();
  for (const e of alinhados) {
  const chave = Math.sign(e.gridX - l) + ',' + Math.sign(e.gridY - t0);
  const atual = primeiroPorDirecao.get(chave);
  if (!atual || Math.hypot(e.gridX - l, e.gridY - t0) < Math.hypot(atual.gridX - l, atual.gridY - t0)) {
   primeiroPorDirecao.set(chave, e);
  }
  }
  return [...primeiroPorDirecao.values()].sort((a, b) =>
   Math.hypot(a.gridX - l, a.gridY - t0) - Math.hypot(b.gridX - l, b.gridY - t0));
 }

 // Virar com a mira armada: passa o retículo para o inimigo alinhado na nova direção
 // (mais próximo, reta livre, até 6 SQMs). Sem ninguém na reta, desarma a mira.
 retravarAlvoNaDirecao(dirX, dirY) {
  const ator = window.obterAtorControlado?.() || window.player;
  if (!ator) { window.alvoMiraAtual = null; this.indiceAlvoMira = null; return; }
  const todos = this._elegiveisMira();
  const l = ator.gridX, t0 = ator.gridY;
  const alvo = todos.find(e => GerenciadorControles._naDirecao(e.gridX - l, e.gridY - t0, dirX, dirY));
  if (alvo) {
  this.indiceAlvoMira = todos.indexOf(alvo);
  window.alvoMiraAtual = alvo;
  } else {
  this.indiceAlvoMira = null;
  window.alvoMiraAtual = null;
  }
 }
 // =========================================================================
 // ALGORITMO TÁTICO PMDO: CICLA ENTRE OS INIMIGOS MAIS PRÓXIMOS (CYCLE TARGET)
 // Ao apertar Shift repetidamente, foca o próximo alvo; se não houver outro, mantém o mesmo.
 // ALCANCE MÁXIMO DE 6 SQMs: o ator só trava a mira em inimigos próximos (como no PMDO).
 // =========================================================================
 ciclarAlvoMaisProximo() {
  const ator = window.obterAtorControlado?.() || window.player;
  if (!ator || !window.listaInimigos || window.listaInimigos.length === 0) return;

  // Candidatos elegíveis: apenas o PRIMEIRO de cada reta (8 vias) com o ator,
  // ordenados por distância — dois inimigos na mesma reta: só o mais próximo é marcável.
  const ALCANCE_MAXIMO_MIRA = 6;
  const inimigosVivos = this._elegiveisMira();

  if (inimigosVivos.length === 0) {
  // Nenhum inimigo dentro do alcance: a mira arma sem travar em nenhum alvo
  this.indiceAlvoMira = null;
  window.alvoMiraAtual = null;
  if (window.DevSandbox) {
  window.DevSandbox.enviarMensagemDevLog(` [AUTO-MIRA PMDO] Nenhum alvo em linha reta (livre de paredes) dentro do alcance de ${ALCANCE_MAXIMO_MIRA} SQMs.`);
  }
  return;
  }
 if (this.indiceAlvoMira === undefined || this.indiceAlvoMira === null) {
 this.indiceAlvoMira = 0;
 } else {
 this.indiceAlvoMira = (this.indiceAlvoMira + 1) % inimigosVivos.length;
 }

 const inimigoAlvo = inimigosVivos[this.indiceAlvoMira];
 if (inimigoAlvo) {
 // Guarda o alvo focado (referência unificada para a mira e a futura barra de HP)
 window.alvoMiraAtual = inimigoAlvo;
 const deltaX = inimigoAlvo.gridX - ator.gridX;
 const deltaY = inimigoAlvo.gridY - ator.gridY;

 // Determina a direção de 8 vias com alta precisão angular (setores de 45 graus)
 const angulo = (Math.atan2(deltaY, deltaX) * 180 / Math.PI + 360) % 360;
 let dirX = 0;
 let dirY = 0;

 if (angulo >= 337.5 || angulo < 22.5) {
 dirX = 1; dirY = 0; // Direita (Leste)
 } else if (angulo >= 22.5 && angulo < 67.5) {
 dirX = 1; dirY = 1; // Sudeste
 } else if (angulo >= 67.5 && angulo < 112.5) {
 dirX = 0; dirY = 1; // Baixo (Sul)
 } else if (angulo >= 112.5 && angulo < 157.5) {
 dirX = -1; dirY = 1; // Sudoeste
 } else if (angulo >= 157.5 && angulo < 202.5) {
 dirX = -1; dirY = 0; // Esquerda (Oeste)
 } else if (angulo >= 202.5 && angulo < 247.5) {
 dirX = -1; dirY = -1; // Noroeste
 } else if (angulo >= 247.5 && angulo < 292.5) {
 dirX = 0; dirY = -1; // Cima (Norte)
 } else {
 dirX = 1; dirY = -1; // Nordeste
 }

 // VIRADA ENFILEIRADA CANÔNICA: a animação atual (Attack/Hurt) ou o passo
 // físico (Walk) termina ANTES de o Pokémon virar para onde a mira aponta
 ator.solicitarVirada(dirX, dirY);

 if (window.DevSandbox) {
 window.DevSandbox.enviarMensagemDevLog(` [AUTO-MIRA PMDO] Foco (#${this.indiceAlvoMira + 1}/${inimigosVivos.length}): ${inimigoAlvo.nome.toUpperCase()} (Dist: ${Math.hypot(deltaX, deltaY).toFixed(1)}/${ALCANCE_MAXIMO_MIRA} SQMs)`);
 }
 }
 }

 travarOlharNoInimigoMaisProximo() {
 this.ciclarAlvoMaisProximo();
 }

 // Sorteia o id de uma skill aleatória (Released, com category != 3, range >= 1) do dump.
 // Usado pelo modo METRONOME para testar o SFX/VFX de todos os golpes.
 _sortearIdMetronome() {
 const tabela = (typeof window !== "undefined" && window.SKILLS_AUTO) ? window.SKILLS_AUTO : null;
 if (!tabela) return null;
 const candidatos = [];
 for (const k of Object.keys(tabela)) {
 const s = tabela[k];
 if (!s || !s.isReleased) continue;
 const cat = Number(s.category);
 const rangev = Number(s.range || 0);
 if (cat === 3) continue; // Skip status-moves (não causam dano)
 if (rangev < 1) continue;
 candidatos.push(Number(k));
 }
 if (!candidatos.length) return null;
 return candidatos[Math.floor(Math.random() * candidatos.length)];
 }

 // F dispara SEMPRE o ataque básico Attack (id 0) — canônico PMDO.
 // ALT + WASD dispara a skill do slot 1-4 chamando esta mesma função com o id do slot.
 // Passar idSkill = 0 é idêntico ao comportamento canônico do F.
 executarAtaqueBasicoDirecional(idSkill = 0) {
 const ator = window.obterAtorControlado?.() || window.player;
 if (this._hpDoAtor(ator) <= 0 || !ator) return;
 if (window.turnos.estadoAtual !== "AGUARDANDO_PLAYER") return;
 if (!this.validarProntoParaAgir()) return;

 // PMDO BeforeActions: Sleep/Freeze/Paralyze bloqueiam a ação — o turno passa ao inimigo (digamos que o líder dorme)
 if (window.statusEngine && typeof window.statusEngine.podeAgir === "function") {
  const idDolma = Number(idSkill) || 0;
  const ctxPokeAqui = (window.CONTEXT_STATES && (window.CONTEXT_STATES[idDolma] || window.CONTEXT_STATES[String(idDolma)])) || null;
  const bloqueio = window.statusEngine.podeAgir(ator, { silencioso: false,
    ignoraSleep: !!(ctxPokeAqui && ctxPokeAqui.sleepAttack),
    ignoraFreeze: !!(ctxPokeAqui && ctxPokeAqui.cureAttack) });
  if (!bloqueio.pode) {
  window.turnos.registrarAcaoJogador(false, { walked: false, action: true, blocked: true });
  return;
  }
  }

  // Fase 1/3: usabilidade canonica unica (status/volateis + enabled/sealed/released + PP)
  if (window.skillSchema && typeof window.skillSchema.podeUsarSkill === "function") {
   const uso = window.skillSchema.podeUsarSkill(ator, Number(idSkill) || 0, { ignoraPP: false });
   if (uso && uso.pode === false) {
    if (uso.motivo === "taunted") window.hud?.enviarMensagemLog(` <b>${ator.nome}</b> esta provocado e so pode atacar!`);
    else if (uso.motivo === "encore") window.hud?.enviarMensagemLog(` <b>${ator.nome}</b> esta preso no Encore!`);
    else if (uso.motivo === "disable") window.hud?.enviarMensagemLog(` <b>${ator.nome}</b> teve esse golpe desabilitado!`);
    else if (uso.motivo === "sem_pp") window.hud?.enviarMensagemLog(` <b>${ator.nome}</b> nao tem PP para esse golpe!`);
    // Canonico: PreSkillEvent cancela em InitActionData, antes de FinishTurn.
    // Sem PP a acao falha e nao marca turno; o jogador pode escolher outro golpe.
    if (uso.motivo === "sem_pp") return;
    window.turnos.registrarAcaoJogador(false, { walked: false, action: true, blocked: true });
    return;
   }
  } else if (window.statusEngine && typeof window.statusEngine.podeUsarSkill === "function") {
   const uso = window.statusEngine.podeUsarSkill(ator, Number(idSkill) || 0);
   if (uso && uso.pode === false) {
    if (uso.motivo === "taunted") window.hud?.enviarMensagemLog(` <b>${ator.nome}</b> esta provocado e so pode atacar!`);
    else if (uso.motivo === "encore") window.hud?.enviarMensagemLog(` <b>${ator.nome}</b> esta preso no Encore!`);
    else if (uso.motivo === "disable") window.hud?.enviarMensagemLog(` <b>${ator.nome}</b> teve esse golpe desabilitado!`);
    if (uso.motivo === "sem_pp") return;
    window.turnos.registrarAcaoJogador(false, { walked: false, action: true, blocked: true });
    return;
   }
  }

 // Direção do olhar (vetor 8 vias) — mesmo que o DevTool; consistente com `vetorDoOlhar` em attackArea.js
 const dirOlhar = (window.vetorDoOlhar || (() => ({ dx: 0, dy: 1 })))(ator.linha);
 const dx = dirOlhar.dx, dy = dirOlhar.dy;
 const alvoX = ator.gridX + dx;
 const alvoY = ator.gridY + dy;
 const inimigoAlvo = (typeof window.alvoNaVisaoDoOlhar === "function")
 ? window.alvoNaVisaoDoOlhar(ator) // mesmo checador do DevTool — inimigo à frente na reta
 : window.listaInimigos.find(e => e && !e.estaMorrendo && e.gridX === alvoX && e.gridY === alvoY);

 // Alvo de resgate olhado diretamente: F conversa e resgata sem atacar.
 const alvoMissao = (window.missaoSpawn && typeof window.missaoSpawn.alvoVivo === "function")
 ? window.missaoSpawn.alvoVivo() : null;
 const ehAlvoMissaoOlhado = !!(alvoMissao && inimigoAlvo === alvoMissao);
 const ehAlvoMissaoAdjacente = !!(alvoMissao && alvoMissao.gridX === alvoX && alvoMissao.gridY === alvoY);
 if (ehAlvoMissaoAdjacente && window.missaoSpawn && typeof window.missaoSpawn.resgatar === "function") {
 window.missaoSpawn.resgatar(alvoMissao);
 return;
 }
 if (ehAlvoMissaoOlhado && !ehAlvoMissaoAdjacente) {
 window.hud?.enviarMensagemLog?.('Chegue mais perto para resgatar o alvo da missao.');
 return;
 }

  // F perto do Kecleon: conversa/pagamento em vez de atacar (can?nico de loja).
  if (inimigoAlvo && inimigoAlvo._shopkeeper && window.shopSystem && !window.shopSystem.thief) {
    window.shopSystem.interagirComKecleon(ator);
    window.turnos.registrarAcaoJogador(false, { walked: false, action: true });
    return;
  }
  if (!inimigoAlvo && window.shopSystem && window.shopSystem.ativa && !window.shopSystem.thief) {
    const sk = window.shopSystem._obterLojista?.();
    if (sk && !sk.estaMorrendo) {
      const dist = Math.max(Math.abs(sk.gridX - ator.gridX), Math.abs(sk.gridY - ator.gridY));
      if (dist <= 1) {
        window.shopSystem.interagirComKecleon(ator);
        window.turnos.registrarAcaoJogador(false, { walked: false, action: true });
        return;
      }
    }
  }

 if (inimigoAlvo) {
 // Modo METRONOME: líder executa uma skill aleatória (testee pode ouvir o SFX de cada uma).
 if (window.useMetronome && window.skillLogicEngine && typeof window.skillLogicEngine.calcularEExecutarAtaque === 'function') {
 const idAleatorio = this._sortearIdMetronome();
 if (idAleatorio != null) {
 // Sem matchup por tipo no caminho Metronome: hit sempre neutro
 window.ultimoMultiplicadorCombate = 1.0;
 window.ultimoCriticoCombate = false;
 window.skillLogicEngine.calcularEExecutarAtaque(idAleatorio, ator, inimigoAlvo);
 window.turnos.registrarAcaoJogador(true);
 return;
 }
 }

 // Skill disparada (F = Attack id 0; ALT + WASD = skill do slot) — dano = Poder Base + escala de nível
 if (window.skillDataBank) {
 const idDisparo = Number(idSkill) || 0;
 const ficha = window.skillDataBank.obterFichaTecnica(idDisparo) || window.skillDataBank.obterFichaTecnica(0);
 const tipoAtaquePt = (typeof window.elementoSkillParaPt === "function") ? window.elementoSkillParaPt(ficha.element) : "NORMAL";
 window.pacoteLuta = {
 atacanteRef: ator, alvoRef: inimigoAlvo,
 nivelAtacante: ator.nivel || 1,
 nivelDefensor: inimigoAlvo.nivel || 1,
 poderMagia: idDisparo === 0 ? 0 : (Number(ficha.basePower) || 0),
 idGolpe: idDisparo,
 tipoAtaque: tipoAtaquePt,
 categoriaAtaque: Number(ficha.category) || 1,
 queimado: ator && ator.statusAtual === "burn",
 tipo1Alvo: inimigoAlvo.tipoElemental || "NORMAL",
 tipo2Alvo: inimigoAlvo.tipoElemental2 || "NENHUM",
 atkFisicoUsuario: ator.atkFisicoUsuario,
 atkMagicoUsuario: ator.atkMagicoUsuario,
 defFisicaAlvo: Number.isFinite(inimigoAlvo.defFisicaAlvo) ? inimigoAlvo.defFisicaAlvo : 14,
 defMagicaAlvo: Number.isFinite(inimigoAlvo.defMagicaAlvo) ? inimigoAlvo.defMagicaAlvo : 14,
 tiposAtacante: Array.isArray(ator.tiposElementais) ? ator.tiposElementais : []
 };
 const resultadoPlano = window.combate.calcularDanoFinal(window.pacoteLuta);
 // Guarda o multiplicador para o som de hit ser tocado na hora certa
 window.ultimoMultiplicadorCombate = resultadoPlano.multiplicador;

 const executou = window.skillLogicEngine.calcularEExecutarAtaque(idDisparo, ator, inimigoAlvo);
 if (!executou) {
 // Fora de alcance ou sem PP: o turno NÃO é consumido — o jogador pode agir/recuar
 return;
 }
 window.turnos.registrarAcaoJogador(true);
 } else {
 // Fallback legado (não deveria acontecer após o Player novo): ataque básico
 window.pacoteLuta = {
 atacanteRef: ator, alvoRef: inimigoAlvo,
 nivelAtacante: ator.nivel || 1,
 nivelDefensor: inimigoAlvo.nivel || 1,
 poderMagia: 0,
 idGolpe: 0,
 tipoAtaque: "NORMAL",
 tipo1Alvo: inimigoAlvo.tipoElemental || "NORMAL",
 tipo2Alvo: inimigoAlvo.tipoElemental2 || "NENHUM",
 atkFisicoUsuario: ator.atkFisicoUsuario,
 atkMagicoUsuario: ator.atkMagicoUsuario,
 defFisicaAlvo: Number.isFinite(inimigoAlvo.defFisicaAlvo) ? inimigoAlvo.defFisicaAlvo : 14,
 defMagicaAlvo: Number.isFinite(inimigoAlvo.defMagicaAlvo) ? inimigoAlvo.defMagicaAlvo : 14,
 tiposAtacante: Array.isArray(ator.tiposElementais) ? ator.tiposElementais : []
 };

 let resultado = window.combate.calcularDanoFinal(window.pacoteLuta);
 window.ultimoMultiplicadorCombate = resultado.multiplicador;
 const fichaAtaqueBasico = window.skillDataBank?.obterFichaTecnica(0);
 ator.dispararAtaque(inimigoAlvo, resultado.valorDano, fichaAtaqueBasico?.animFrameType ?? 5);

 window.turnos.registrarAcaoJogador(true);
 }
 } else {
 // Sem alvo na direção: dispara a VFX/animação da skill mesmo assim (SFX, pose, imagem).
 // Nenhum dano é causado, mas o turno é consumido (como no PMDO, atacar o ar passa o turno).
 const idDisparoSemAlvo = Number(idSkill) || 0;
 if (window.skillDataBank) {
 const ficha = window.skillDataBank.obterFichaTecnica(idDisparoSemAlvo) || window.skillDataBank.obterFichaTecnica(0);
 ator.alvoParaDarDano = null;
 // Toca VFX do golpe completo (preActions + stream + explosion + hitFx) apontando para o ar.
 const executouSemAlvo = window.skillLogicEngine.calcularEExecutarAtaque(idDisparoSemAlvo, ator, null);
 if (!executouSemAlvo) {
 // Sem PP/bloqueado: o turno NÃO é consumido (igual ao ramo com alvo)
 return;
 }
 window.hud.enviarMensagemLog(`<span style="color: #3498db; font-weight: bold;">${ator.nome}</span> atacou o vento com <b>${(ficha?.nome || 'Attack').toUpperCase()}</b>...`);
 window.turnos.registrarAcaoJogador(true);
 return;
 }
 // Fallback legado, caso não haja skillDataBank
 ator.dispararAtaque(null, 0);
 ator.alvoParaDarDano = null;
 window.hud.enviarMensagemLog(`<span style="color: #3498db; font-weight: bold;">${ator.nome}</span> atacou o vento...`);
 window.turnos.registrarAcaoJogador(true);
 }
 }


 _obterInimigosReveladosCorrida(raio = 8) {
 const ator = window.obterAtorControlado?.() || window.player;
  const p = ator;
  const set = new Set();
  if (!p || !Array.isArray(window.listaInimigos)) return set;
  for (const e of window.listaInimigos) {
   if (!e || e.estaMorrendo) continue;
   const d = Math.max(Math.abs(p.gridX - e.gridX), Math.abs(p.gridY - e.gridY));
   if (d <= raio) set.add(e);
  }
  return set;
 }

 iniciarCorridaLivre(dx, dy) {
 const ator = window.obterAtorControlado?.() || window.player;
  if (!dx && !dy) return;
  if (ator && ator.segurandoMira) return;
  if (window.menuBolsaAberto || window.menuHabilidadesAberto || window.menuGroundAberto || window.levelUpAberto || window.promptEscadaAtivo) return;
  const p = ator;
  if (!p) return;
  let menor = Infinity;
  if (Array.isArray(window.listaInimigos)) {
   for (const e of window.listaInimigos) {
    if (!e || e.estaMorrendo) continue;
    const d = Math.max(Math.abs(p.gridX - e.gridX), Math.abs(p.gridY - e.gridY));
    if (d < menor) menor = d;
   }
  }
  if (menor <= 2) return;
  this.corridaLivreAtiva = true;
  this.corridaDirecao = { dx, dy };
  this.corridaInimigosConhecidos = this._obterInimigosReveladosCorrida(8);
 }

 cancelarCorridaLivre(motivo) {
  if (!this.corridaLivreAtiva) return;
  this.corridaLivreAtiva = false;
  this.corridaDirecao = { dx: 0, dy: 0 };
  this.corridaInimigosConhecidos = new Set();
  if (motivo && window.DevSandbox && typeof window.DevSandbox.enviarMensagemDevLog === 'function') {
   window.DevSandbox.enviarMensagemDevLog(`[CORRIDA LIVRE] cancelada: ${motivo}`);
  }
 }

 _motivoCancelarCorridaLivre(dx, dy) {
 const ator = window.obterAtorControlado?.() || window.player;
  const p = ator;
  if (!p || this._hpDoAtor(ator) <= 0) return 'estado';
  if (window.menuBolsaAberto || window.menuHabilidadesAberto || window.menuGroundAberto || window.levelUpAberto) return 'menu';
  if (window.promptEscadaAtivo) return 'prompt';
  if (p.segurandoMira) return 'mira';
  if (window.modoAutomatico) return 'auto';
  if (window.statusEngine && typeof window.statusEngine.podeAgir === 'function' && !window.statusEngine.podeAgir(p, { silencioso: true }).pode) return 'status';
  if (p.contaVinculo || p.acumulaBiding || (window.statusEngine && typeof window.statusEngine.naoPodeAndar === 'function' ? window.statusEngine.naoPodeAndar(p) : (window.statusEngine && typeof window.statusEngine.ehCharge === 'function' && window.statusEngine.ehCharge(p)))) return 'imobilizado';

  const atuais = this._obterInimigosReveladosCorrida(8);
  for (const e of atuais) {
   if (!this.corridaInimigosConhecidos.has(e)) return 'novo_inimigo';
   const d = Math.max(Math.abs(p.gridX - e.gridX), Math.abs(p.gridY - e.gridY));
   if (d <= 2) return 'ameaca_proxima';
  }
  this.corridaInimigosConhecidos = atuais;
  for (const e of atuais) {
   const d = Math.max(Math.abs(p.gridX - e.gridX), Math.abs(p.gridY - e.gridY));
   if (d <= 2) return 'ameaca_proxima';
  }

  const nx = p.gridX + dx, ny = p.gridY + dy;
  // Aliado no tile: a corrida continua e o passo vira troca de lugar
  // (canonico ProcessWalk nao bloqueia direcao ocupada por char da equipe).
  if (!this.obterAliadoParaTroca(nx, ny) && !window.dungeon?.verificarChaoCaminhavel(nx, ny, p)) return 'bloqueio';
  const inimigoNoBloco = Array.isArray(window.listaInimigos) && window.listaInimigos.find(enemy => enemy && !enemy.estaMorrendo && enemy.gridX === nx && enemy.gridY === ny);
  if (inimigoNoBloco) return 'inimigo_frente';
  return null;
 }

 tentarPassoCorridaLivre() {
  if (!this.corridaLivreAtiva) return false;
  const dir = this.obterDirecaoPressionada();
  if (!dir.ativo || dir.dx !== this.corridaDirecao.dx || dir.dy !== this.corridaDirecao.dy) {
   this.cancelarCorridaLivre('direcao');
   return false;
  }
  if (!window.turnos || window.turnos.estadoAtual !== 'AGUARDANDO_PLAYER') return false;
  if (!this.validarProntoParaAgir()) return false;
  const motivo = this._motivoCancelarCorridaLivre(dir.dx, dir.dy);
  if (motivo) { this.cancelarCorridaLivre(motivo); return false; }
  this.executarRodadaJogo(dir.dx, dir.dy);
  return true;
 }

 processarLoopAutomatico() {
 const ator = window.obterAtorControlado?.() || window.player;
 if (!window.modoAutomatico || this._hpDoAtor(ator) <= 0) return;
 // Menu de pausa aberto: o turno automatico espera (como no PMDO com menu aberto).
 if (window.menuPausaAberto) {
 setTimeout(() => this.processarLoopAutomatico(), 120);
 return;
 }

 // Com o painel de nível aberto, o modo automático aguarda (como no PMDO, com o menu aberto o turno não avança sozinho)
 if (window.levelUpAberto) {
 setTimeout(() => this.processarLoopAutomatico(), 120);
 return;
 }

 // Com o menu de itens aberto, o modo automático aguarda (como no PMDO, com o menu aberto o turno não avança sozinho)
 if (window.menuBolsaAberto) {
 setTimeout(() => this.processarLoopAutomatico(), 120);
 return;
 }

 // Com o menu de skills aberto, o modo automático aguarda (idem)
 if (window.menuHabilidadesAberto) {
 setTimeout(() => this.processarLoopAutomatico(), 120);
 return;
 }

 // Menu Ground na escada: o modo automático confirma "Proceed" sozinho
 // (continua o loop de descida infinita do Modo IDLE — como no PMDO auto-explorer)
 if (window.menuGroundAberto && window.menuGround && window.menuGround.contexto === 'escada'
 && typeof window.menuGround.confirmar === 'function') {
 window.menuGround.confirmar();
 setTimeout(() => this.processarLoopAutomatico(), 40);
 return;
 }

 // Menu Ground de item cheio (bolsa cheia): o modo automático aguarda — a escolha é do jogador
 if (window.menuGroundAberto) {
 setTimeout(() => this.processarLoopAutomatico(), 120);
 return;
 }

 // MODO IDLE: com o prompt da escada aberto (legado), o líder desce sozinho
 // (loop fundamental de PMD: descer andares infinitos sem supervisão)
 if (window.promptEscadaAtivo && (typeof window.usarEscada === "function" || typeof window.descerAndar === "function")) {
 window.promptEscadaAtivo = false;
 if (typeof window.usarEscada === "function") window.usarEscada();
 else window.descerAndar();
 setTimeout(() => this.processarLoopAutomatico(), 40);
 return;
 }

 if (window.turnos.estadoAtual !== "AGUARDANDO_PLAYER") {
 setTimeout(() => this.processarLoopAutomatico(), 40);
 return;
 }
 if (!this.validarProntoParaAgir()) {
 setTimeout(() => this.processarLoopAutomatico(), 30);
 return;
 }

 const escada = window.escadaGrid;
 const escadaVista = !!(escada
  && window.minimap
  && window.minimap.tilesRevelados
  && window.minimap.tilesRevelados.has(escada.x + "," + escada.y));

 const inimigosVivos = window.listaInimigos.filter(enemy => !enemy.estaMorrendo);
 const inimigoAdjacente = inimigosVivos
  .filter(enemy => Math.max(Math.abs(ator.gridX - enemy.gridX), Math.abs(ator.gridY - enemy.gridY)) === 1)
  .sort((a, b) => (a.hpAtual ?? 9999) - (b.hpAtual ?? 9999))[0] || null;
 const inimigoAlvo = inimigosVivos
  .sort((a, b) => Math.max(Math.abs(ator.gridX-a.gridX), Math.abs(ator.gridY-a.gridY)) - Math.max(Math.abs(ator.gridX-b.gridX), Math.abs(ator.gridY-b.gridY)))[0] || null;

 const escolherSkillAuto = (alvo) => {
  if (!alvo || typeof window === "undefined" || !window.AIChoiceEngine) return 0;
  try {
   const ranges = { attackRange: 0, statusRange: 0, selfStatusRange: 0 };
   const choice = window.AIChoiceEngine.escolher(4, ator, alvo, ranges, !!ator.foiAlvejado);
   if (choice && Number.isFinite(Number(choice.skillId))) return Number(choice.skillId);
  } catch (_) {}
  return 0;
 };

 if (escadaVista) {
  // Escada ja vista: prioriza descer. So ataca se inimigo estiver adjacente.
  if (inimigoAdjacente) {
   const dx = Math.sign(inimigoAdjacente.gridX - ator.gridX);
   const dy = Math.sign(inimigoAdjacente.gridY - ator.gridY);
   ator.atualizarDirecaoOlhar(dx, dy);
   this.executarAtaqueBasicoDirecional(escolherSkillAuto(inimigoAdjacente));
  } else {
   const distE = Math.max(Math.abs(escada.x - ator.gridX), Math.abs(escada.y - ator.gridY));
   let foiParaEscada = false;
   if (distE > 0) {
    let passoE = null;
    const dxE = Math.sign(escada.x - ator.gridX);
    const dyE = Math.sign(escada.y - ator.gridY);
    if (window.dungeon?.verificarChaoCaminhavel(ator.gridX + dxE, ator.gridY + dyE)) {
     passoE = { dx: dxE, dy: dyE };
    } else if (window.aiLider && typeof window.aiLider.calcularProximoPasso === "function") {
     passoE = window.aiLider.calcularProximoPasso(ator, { gridX: escada.x, gridY: escada.y });
    }
    if (passoE) {
     this.executarRodadaJogo(passoE.dx, passoE.dy);
     foiParaEscada = true;
    }
   }
   if (!foiParaEscada && distE !== 0) {
    window.turnos.registrarAcaoJogador(false, { walked: false, action: true, wait: true });
   }
  }
 } else if (inimigoAlvo) {
  const dx = Math.sign(inimigoAlvo.gridX-ator.gridX);
  const dy = Math.sign(inimigoAlvo.gridY-ator.gridY);
  const distancia = Math.max(Math.abs(inimigoAlvo.gridX-ator.gridX), Math.abs(inimigoAlvo.gridY-ator.gridY));
  if (distancia === 1) {
   ator.atualizarDirecaoOlhar(dx, dy);
   this.executarAtaqueBasicoDirecional(escolherSkillAuto(inimigoAlvo));
  } else if (distancia > 1) {
   let passo = null;
   if (window.dungeon?.verificarChaoCaminhavel(ator.gridX + dx, ator.gridY + dy)) {
    passo = { dx: dx, dy: dy };
   } else if (window.aiLider && typeof window.aiLider.calcularProximoPasso === "function") {
    passo = window.aiLider.calcularProximoPasso(ator, inimigoAlvo);
   }
   if (passo) {
    this.executarRodadaJogo(passo.dx, passo.dy);
   } else {
    window.turnos.registrarAcaoJogador(false, { walked: false, action: true, wait: true });
   }
  } else {
   window.turnos.registrarAcaoJogador(false, { walked: false, action: true, wait: true });
  }
 } else {
  window.turnos.registrarAcaoJogador(false, { walked: false, action: true, wait: true });
 }
 const delayAuto = (window.turnos && typeof window.turnos.estaEmCombate === "function" && window.turnos.estaEmCombate()) ? 100 : 35;
 if (window.modoAutomatico) setTimeout(() => this.processarLoopAutomatico(), delayAuto);
 }

 // Troca de lugar com aliado (canonico RogueEssence DSceneMap.ProcessWalk):
 // a direcao so e bloqueada quando o char do tile e Foe ou esta CantWalk.
 // Char da mesma equipe libera a direcao: o lider anda para o tile dele e o
 // aliado recua para o tile de origem, virado para a direcao reversa. Os dois
 // recebem OnWalk/ArriveOnTile (logo, os dois acionam armadilhas ao chegar).
 obterAliadoParaTroca(x, y) {
 const candidatos = [];
 if (window.parceiro) candidatos.push(window.parceiro);
 if (Array.isArray(window.listaAliados)) candidatos.push(...window.listaAliados);
 for (const a of candidatos) {
  if (!a || a.estaMorrendo) continue;
  if (a.gridX !== x || a.gridY !== y) continue;
  // Ainda em animacao de passo: nao ha como trocar de tile com seguranca
  if (a.estaAndando || a.movendo) return null;
  // CantWalk canonico (RefreshEvent: Wrap/Bind/Clamp/imobilizacao) bloqueia o swap
  if (a.contaVinculo || a.acumulaBiding) return null;
  if (window.statusEngine && typeof window.statusEngine.naoPodeAndar === 'function' && window.statusEngine.naoPodeAndar(a)) return null;
  if (window.statusEngine && typeof window.statusEngine.podeAgir === 'function'
  && !window.statusEngine.podeAgir(a, { silencioso: true }).pode) return null;
  return a;
 }
 return null;
 }

 executarTrocaComAliado(aliado, destinoX, destinoY) {
 const ator = window.obterAtorControlado?.() || window.player;
 const p = ator;
 if (!p || !aliado) return false;
 const origemX = p.gridX, origemY = p.gridY;
 // Canonico: primeiro o personagem principal completa o passo; em seguida o
 // switchedChar anda (CharAnimWalk) para o tile de origem, com a mesma
 // velocidade de passo. O grid muda de forma atomica para os dois.
 if (!p.moverPara(destinoX, destinoY)) return false;
 if (!aliado.moverPara(origemX, origemY)) {
  // Falha ao reposicionar o aliado: devolve o lider ao tile de origem para
  // nao sobrepor os dois corpos no mesmo SQM.
  p.moverPara(origemX, origemY);
  return false;
 }
 window.turnos.registrarAcaoJogador(false, { walked: true, action: true, move: true });
 return true;
 }

 executarRodadaJogo(dx, dy) {
 const ator = window.obterAtorControlado?.() || window.player;
 // Sleep/Freeze/Paralyze bloqueiam a ação — o líder simplesmente não se move
 // (o turno só passa ao inimigo quando o jogador confirma um Wait ou ataca de verdade)
 if (window.statusEngine && typeof window.statusEngine.podeAgir === "function" && ator) {
 const bloqueio = window.statusEngine.podeAgir(ator, { silencioso: true });
 if (!bloqueio.pode) {
 return;
 }
 }
 // Confuso (confuse.json -> MovementScrambleEvent): o passo vira erratico.
 // Canonico: [direcao, +45, -45], sorteando uma das que nao estao bloqueadas.
 if (window.statusEngine && typeof window.statusEngine.embaralharPasso === "function" && ator) {
 const passo = window.statusEngine.embaralharPasso(ator, dx, dy);
 dx = passo.dx; dy = passo.dy;
 }

 if (dx !== 0 && dy !== 0) {
 // Movimento diagonal (duas direções simultâneas): andar na diagonal e virar o olhar para ela (8 vias).
 ator.atualizarDirecaoOlhar(dx, dy);
 }

 let proximoX = ator.gridX + dx;
 let proximoY = ator.gridY + dy;

 let inimigoNoBloco = window.listaInimigos.find(enemy => enemy.gridX === proximoX && enemy.gridY === proximoY && !enemy.estaMorrendo);

 if (dx !== 0 || dy !== 0) {
 ator.atualizarDirecaoOlhar(dx, dy);

 if (inimigoNoBloco) {
 this.executarAtaqueBasicoDirecional();
 return;
 } else if (ator.contaVinculo || ator.acumulaBiding || (window.statusEngine && typeof window.statusEngine.naoPodeAndar === 'function' ? window.statusEngine.naoPodeAndar(ator) : (window.statusEngine && typeof window.statusEngine.ehCharge === 'function' && window.statusEngine.ehCharge(ator)))) {
  // Imobilizado (Bind/Wrap/Clamp/Salt Cure/Bide charge): nao pode andar
  if (!ator._presoMsgUntil || Date.now() > ator._presoMsgUntil) {
   window.hud?.enviarMensagemLog(`<b>${ator.nome}</b> esta preso!`);
   ator._presoMsgUntil = Date.now() + 1500;
  }
 } else if (window.dungeon?.verificarChaoCaminhavel(proximoX, proximoY, ator)
  && !(dx !== 0 && dy !== 0 && typeof window.dungeon?.tileBloqueiaDiagonal === 'function'
    && (window.dungeon.tileBloqueiaDiagonal(ator.gridX + dx, ator.gridY) || window.dungeon.tileBloqueiaDiagonal(ator.gridX, ator.gridY + dy)))) {
 ator.definirDestinoGrid(proximoX, proximoY);
 window.turnos.registrarAcaoJogador(false, { walked: true, action: true, move: true });
 } else {
 // Se esbarrou numa porta trancada com chave, tenta destrancar ao ter Chave na bolsa
 if (window.salasEspeciais && typeof window.salasEspeciais.ehTileBloqueado === 'function'
     && window.salasEspeciais.ehTileBloqueado(proximoX, proximoY)
     && typeof window.salasEspeciais.aoPisarTile === 'function') {
  window.salasEspeciais.aoPisarTile(ator.gridX, ator.gridY, ator);
 }
 // Chao bloqueado apenas por um aliado: troca de lugar (canonico ProcessWalk)
 const aliadoNoBloco = this.obterAliadoParaTroca(proximoX, proximoY);
 if (aliadoNoBloco) this.executarTrocaComAliado(aliadoNoBloco, proximoX, proximoY);
 }
 }
 }

 validarProntoParaAgir() {
 const ator = window.obterAtorControlado?.() || window.player;
 if (!ator || ator.estaAndando) return false;
 let pikaAlvoX = ator.gridX * 24;
 let pikaAlvoY = ator.gridY * 24;
 if (Math.abs(ator.pixelX - pikaAlvoX) > 0.5 || Math.abs(ator.pixelY - pikaAlvoY) > 0.5) return false;
 if (ator.travadoNoAtaque || ator.travadoNoDano) return false;
 return true;
 }

 obterDirecaoPressionada() {
 let dx = 0;
 let dy = 0;
 if (this.teclasPressionadas["arrowup"] || this.teclasPressionadas["w"] || this.teclasPressionadas["keyw"]) dy -= 1;
 if (this.teclasPressionadas["arrowdown"] || this.teclasPressionadas["s"] || this.teclasPressionadas["keys"]) dy += 1;
 if (this.teclasPressionadas["arrowleft"] || this.teclasPressionadas["a"] || this.teclasPressionadas["keya"]) dx -= 1;
 if (this.teclasPressionadas["arrowright"] || this.teclasPressionadas["d"] || this.teclasPressionadas["keyd"]) dx += 1;
 return { dx, dy, ativo: (dx !== 0 || dy !== 0) };
 }

 iniciarLoopMovimentoContinuo() {
 let atrasoCadencia = 0;
 const loop = () => {
 requestAnimationFrame(loop);
 try {
 const ator = window.obterAtorControlado?.() || window.player;
 if (!window.modoAutomatico && window.jogoIniciado && ator && this._hpDoAtor(ator) > 0) {
 if (!window.levelUpAberto && !window.menuPausaAberto && !window.menuBolsaAberto && !window.menuHabilidadesAberto && !window.menuGroundAberto && !ator.segurandoMira && window.turnos && window.turnos.estadoAtual === "AGUARDANDO_PLAYER" && this.validarProntoParaAgir()) {
 const dir = this.obterDirecaoPressionada();
 // Sleep/Freeze/Paralyze: o l?der n?o se mexe nem parado, nem segurando
 if (window.statusEngine && typeof window.statusEngine.podeAgir === "function" && !window.statusEngine.podeAgir(ator, { silencioso: true }).pode) {
 this.cancelarCorridaLivre('status');
 atrasoCadencia = 0;
 return;
 }

 if (this.corridaLivreAtiva) {
  if (!dir.ativo) { this.cancelarCorridaLivre('sem_direcao'); }
  else {
   this.tentarPassoCorridaLivre();
   return;
  }
 }

 if (dir.ativo) {
 if (atrasoCadencia > 0) {
 atrasoCadencia--;
 } else {
 const proximoX = ator.gridX + dir.dx;
 const proximoY = ator.gridY + dir.dy;
 const inimigoNoBloco = window.listaInimigos.find(enemy => enemy.gridX === proximoX && enemy.gridY === proximoY && !enemy.estaMorrendo);
 if (dir.dx !== 0 && dir.dy !== 0) {
 // Diagonal: o líder anda e vira o olhar na diagonal (quina de wall/unbreakable bloqueia via BlockDiagonal)
 ator.atualizarDirecaoOlhar(dir.dx, dir.dy);
 const quinaBloq = (typeof window.dungeon?.tileBloqueiaDiagonal === 'function')
  && (window.dungeon.tileBloqueiaDiagonal(ator.gridX + dir.dx, ator.gridY) || window.dungeon.tileBloqueiaDiagonal(ator.gridX, ator.gridY + dir.dy));
 if (!quinaBloq && (window.dungeon?.verificarChaoCaminhavel(ator.gridX + dir.dx, ator.gridY + dir.dy, ator)
 || this.obterAliadoParaTroca(ator.gridX + dir.dx, ator.gridY + dir.dy))) {
 this.iniciarCorridaLivre(dir.dx, dir.dy);
 this.executarRodadaJogo(dir.dx, dir.dy);
 }
 atrasoCadencia = 2;
 } else if (inimigoNoBloco) {
 ator.atualizarDirecaoOlhar(dir.dx, dir.dy);
 } else if (window.dungeon?.verificarChaoCaminhavel(proximoX, proximoY, ator)
 || this.obterAliadoParaTroca(proximoX, proximoY)) {
 this.iniciarCorridaLivre(dir.dx, dir.dy);
 this.executarRodadaJogo(dir.dx, dir.dy);
 atrasoCadencia = 2; // Micropausa orgânica de 2 frames (~33ms) para cadência fluida de passos
 }
 }
 } else {
 atrasoCadencia = 0;
 }
 }
 }
 } catch (erroLoop) {
  console.warn("[CONTROLES] Erro recuperado no loop de movimento continuo:", erroLoop);
 }
 };
 requestAnimationFrame(loop);
 }
}

window.GerenciadorControles = GerenciadorControles;
