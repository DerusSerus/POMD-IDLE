// --- COORDENADOR GRÃFICO DA HUD PURIFICADO E LEVE (HUD.JS) ---
class HUDManager {
 constructor() {
 this.aplicarEstiloConsoleMadeira();
 this._tituloAndar = null;
 this._transicaoAndar = null;
 }

 iniciarTransicaoAndar() {
 this._transicaoAndar = {
  alpha: 1,
  saidaInicio: null,
  saidaDuracao: 350
 };
 }

 finalizarTransicaoAndar(duracao = 350) {
 if (!this._transicaoAndar) return;
 this._transicaoAndar.saidaInicio = performance.now();
 this._transicaoAndar.saidaDuracao = Math.max(0, Number(duracao) || 350);
 }

 desenharTransicaoAndar(ctx) {
 const t = this._transicaoAndar;
 if (!t || !ctx) return;
 let alpha = 1;
 if (t.saidaInicio != null) {
  const dec = performance.now() - t.saidaInicio;
  const dur = Math.max(1, t.saidaDuracao || 350);
  alpha = Math.max(0, 1 - dec / dur);
  if (dec >= dur) { this._transicaoAndar = null; return; }
 }
 ctx.save();
 ctx.globalAlpha = alpha;
 ctx.fillStyle = '#000000';
 ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
 ctx.restore();
 }

 mostrarTituloAndar(nome, rotuloAndar) {
 const nomeTxt = String(nome || '').toUpperCase();
 const rotTxt = String(rotuloAndar || '').toUpperCase();
 this._tituloAndar = {
  nome: nomeTxt,
  rotulo: rotTxt,
  inicio: performance.now(),
  duracao: 2200
 };
 }

 desenharTituloAndar(ctx) {
 const t = this._tituloAndar;
 if (!t || !ctx) return;
 const agora = performance.now();
 const decorrido = agora - t.inicio;
 const dur = t.duracao;
 if (decorrido >= dur) { this._tituloAndar = null; return; }

 const fadeIn = 250;
 const fadeOut = 450;
 let alpha = 1;
 if (decorrido < fadeIn) alpha = decorrido / fadeIn;
 else if (decorrido > dur - fadeOut) alpha = Math.max(0, (dur - decorrido) / fadeOut);

 const w = ctx.canvas.width;
 const h = ctx.canvas.height;
 const cy = Math.floor(h * 0.38);

 ctx.save();
 ctx.globalAlpha = alpha;
 ctx.textAlign = 'center';
 ctx.textBaseline = 'middle';

 ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
 ctx.fillRect(0, cy - 52, w, 104);

 ctx.font = "bold 18px 'Press Start 2P', monospace";
 ctx.fillStyle = '#000000';
 ctx.fillText(t.nome, w / 2 + 2, cy - 12 + 2);
 ctx.fillStyle = '#FFFFFF';
 ctx.fillText(t.nome, w / 2, cy - 12);

 ctx.font = "bold 22px 'Press Start 2P', monospace";
 ctx.fillStyle = '#000000';
 ctx.fillText(t.rotulo, w / 2 + 2, cy + 20 + 2);
 ctx.fillStyle = '#F8E060';
 ctx.fillText(t.rotulo, w / 2, cy + 20);

 ctx.restore();
 }

 aplicarEstiloConsoleMadeira() {
 let estiloExistente = document.getElementById("estilo-console-pmd");
 if (estiloExistente) estiloExistente.remove();

 let estilo = document.createElement("style");
 estilo.id = "estilo-console-pmd";
 estilo.innerHTML = `
 #painel { 
 width: 652px !important;
 background: linear-gradient(145deg, rgba(22, 46, 68, 0.97), rgba(10, 24, 40, 0.97)) !important;
 border: 3px solid #397b9d !important;
 outline: 1px solid #a6dce8 !important;
 outline-offset: -3px !important;
 border-radius: 4px !important;
 box-shadow: inset 0 0 0 2px rgba(5, 16, 28, .8), 0px 5px 15px rgba(0,0,0,0.7) !important;
 padding: 12px !important; margin-top: 15px !important;
 font-family: 'Press Start 2P', monospace !important;
 box-sizing: border-box !important;
 text-shadow: 1.5px 1.5px #000 !important;
 }
 #log { color: #fff !important; line-height: 1.8 !important; font-size: 8.5px !important; }
 `;
 document.head.appendChild(estilo);
 }

 atualizarHPDisplay() {
 let txtHpActual = document.getElementById("hud-txt-hp-atual");
 let txtHpMax = document.getElementById("hud-txt-hp-max");
 let txtOuro = document.getElementById("txt-ouro");

 if (window.player) {
 let hpAtual = Math.max(0, window.heroiHP);
 let hpMax = window.player.obterVidaMaxima();
 if (txtHpActual) txtHpActual.innerText = hpAtual;
 if (txtHpMax) txtHpMax.innerText = hpMax;

 // Barra de HP do card do lÃ­der (PortraitRend) â€” 3 estados de cor como nos clÃ¡ssicos
 let barraHp = document.getElementById("hud-barra-hp-fill");
 if (barraHp) {
 let pct = hpMax > 0 ? Math.max(0, Math.min(100, (hpAtual / hpMax) * 100)) : 0;
 barraHp.style.width = pct + "%";
 barraHp.classList.toggle("media", pct <= 50 && pct > 20);
 barraHp.classList.toggle("baixa", pct <= 20);
 }

 // Barra de EXP do card do lÃ­der â€” fraÃ§Ã£o atÃ© o prÃ³ximo nÃ­vel
 let barraExp = document.getElementById("hud-barra-exp-fill");
 let txtExpAtual = document.getElementById("hud-txt-exp-atual");
 let txtExpProximo = document.getElementById("hud-txt-exp-proximo");
 let expAtual = window.player.expAtual || 0;
 let expMax = window.player.expProximoNivel || 1;
 if (barraExp) {
 let pctExp = expMax > 0 ? Math.max(0, Math.min(100, (expAtual / expMax) * 100)) : 0;
 barraExp.style.width = pctExp + "%";
 }
 if (txtExpAtual) txtExpAtual.innerText = expAtual;
 if (txtExpProximo) txtExpProximo.innerText = expMax;
 } else {
 const barraHp = document.getElementById("hud-barra-hp-fill");
 if (barraHp) barraHp.style.width = "0%";
 const barraExp = document.getElementById("hud-barra-exp-fill");
 if (barraExp) barraExp.style.width = "0%";
 }
 if (txtOuro) txtOuro.innerText = window.ouro;
 // Badge de status (fatia mÃ­nima do item 6)
 if (window.player && typeof window.player._atualizarBadgeStatus === "function") window.player._atualizarBadgeStatus();
 }

 desenharMiraNoChao(ctx) {
 const atorMira = window.obterAtorControlado?.() || window.player;
 if (!atorMira || !atorMira.segurandoMira) return;

 const origemX = atorMira.gridX;
 const origemY = atorMira.gridY;
 const linhaDirecao = atorMira.linha;

 ctx.save();
 ctx.imageSmoothingEnabled = false;

 // =========================================================================
 // 1. GRADE AMARELA CANÃ”NICA DE CAMPO DE VISÃƒO DO PMDO
 // Cobre com alta nitidez (opacidade reforÃ§ada + preenchimento translÃºcido sutil)
 // todos os SQMs de chÃ£o: toda a sala atual e corredores visÃ­veis na tela!
 // =========================================================================
 const tilesGrade = new Set();

 // Se estiver em uma sala, inclui todos os blocos transitÃ¡veis da sala inteira
 const salaAtual = window.dungeon?.obterSalaEm(origemX, origemY);
 if (salaAtual) {
 for (let sy = salaAtual.y; sy < salaAtual.y + salaAtual.h; sy++) {
 for (let sx = salaAtual.x; sx < salaAtual.x + salaAtual.w; sx++) {
 if (window.dungeon?.isChao(sx, sy)) {
 tilesGrade.add(`${sx},${sy}`);
 }
 }
 }
 }

 // Cobre com folga todo o campo de visÃ£o mÃ³vel da tela (raio horizontal 9, vertical 7)
 // Isso garante que corredores e salas adjacentes fiquem 100% visÃ­veis
 const raioVisaoX = 9;
 const raioVisaoY = 7;
 for (let rY = -raioVisaoY; rY <= raioVisaoY; rY++) {
 for (let rX = -raioVisaoX; rX <= raioVisaoX; rX++) {
 const qx = origemX + rX;
 const qy = origemY + rY;
 if (window.dungeon?.isChao(qx, qy)) {
 tilesGrade.add(`${qx},${qy}`);
 }
 }
 }

 // Renderiza cada SQM da grade com estilo nÃ­tido PMDO
 ctx.lineWidth = 1.2;
 tilesGrade.forEach(coordStr => {
 const [tx, ty] = coordStr.split(',').map(Number);
 const px = tx * 24;
 const py = ty * 24;

 // Preenchimento suave translÃºcido para contraste perfeito no piso
 ctx.fillStyle = "rgba(255, 235, 40, 0.16)";
 ctx.fillRect(px + 0.5, py + 0.5, 23, 23);

 // Borda amarela viva de alta opacidade
 ctx.strokeStyle = "rgba(255, 235, 40, 0.95)";
 ctx.strokeRect(px + 0.5, py + 0.5, 23, 23);
 });

 // =========================================================================
 // 2. LINHA VERMELHA DE MIRA ESTENDIDA ATÃ‰ A PAREDE OU O FINAL DA TELA (PMDO TARGET BEAM)
 // Estende-se continuamente na direÃ§Ã£o do olhar atÃ© colidir com parede ou
 // obstÃ¡culo; monstros no caminho nÃ£o bloqueiam a projeÃ§Ã£o do feixe.
 // =========================================================================
 let dx = 0; let dy = 0;
 if (linhaDirecao === 0) { dx = 0; dy = 1; } // Baixo (Sul)
 if (linhaDirecao === 1) { dx = 1; dy = 1; } // Sudeste
 if (linhaDirecao === 2) { dx = 1; dy = 0; } // Direita (Leste)
 if (linhaDirecao === 3) { dx = 1; dy = -1; } // Nordeste
 if (linhaDirecao === 4) { dx = 0; dy = -1; } // Cima (Norte)
 if (linhaDirecao === 5) { dx = -1; dy = -1; } // Noroeste
 if (linhaDirecao === 6) { dx = -1; dy = 0; } // Esquerda (Oeste)
 if (linhaDirecao === 7) { dx = -1; dy = 1; } // Sudoeste

 if (dx !== 0 || dy !== 0) {
 // =========================================================================
 // FEIXE VERMELHO CONTÃNUO ATÃ‰ A PAREDE OU O FINAL DA TELA (PMDO):
 // Monstros no caminho NÃƒO bloqueiam a projeÃ§Ã£o â€” a reta segue ininterrupta.
 // =========================================================================
 const alcanceMaximo = 30; // Cobre alÃ©m de toda a extensÃ£o visÃ­vel da tela
 for (let i = 1; i <= alcanceMaximo; i++) {
 const projetarX = origemX + (dx * i);
 const projetarY = origemY + (dy * i);

 // A mira para somente na rocha/parede
 if (!window.dungeon?.isChao(projetarX, projetarY)) {
 break;
 }

 const pixelX = projetarX * 24;
 const pixelY = projetarY * 24;

 // SQM do raio de alcance vermelho normal
 ctx.fillStyle = "rgba(255, 45, 45, 0.32)";
 ctx.fillRect(pixelX + 1, pixelY + 1, 22, 22);

 ctx.strokeStyle = "rgba(255, 40, 40, 0.95)";
 ctx.lineWidth = 1.5;
 ctx.strokeRect(pixelX + 1, pixelY + 1, 22, 22);
 }

 // =========================================================================
 // RETÃCULO DE ALVO TRAVADO (TARGET LOCK PMDO):
 // Desenhado sobre o inimigo focado pelo Cycle Target sem interromper o feixe.
 // =========================================================================
 const alvoTravado = window.alvoMiraAtual;
 const alvoVisivel = alvoTravado && !alvoTravado.estaMorrendo
 && (alvoTravado.opacidadeVisual === undefined || alvoTravado.opacidadeVisual > 0)
 && !(alvoTravado.statusAtual && window.STATUS_PMDO && window.STATUS_PMDO[alvoTravado.statusAtual]?.oculto)
 && (!window.visao || typeof window.visao.alvoVisivelParaEquipe !== 'function' || window.visao.alvoVisivelParaEquipe(alvoTravado, 'char'));
 if (alvoVisivel) {
 const pixelX = alvoTravado.gridX * 24;
 const pixelY = alvoTravado.gridY * 24;

 // Realce do SQM do alvo travado com alta intensidade
 ctx.fillStyle = "rgba(255, 30, 30, 0.45)";
 ctx.fillRect(pixelX + 1, pixelY + 1, 22, 22);

 ctx.strokeStyle = "rgba(255, 20, 20, 1.0)";
 ctx.lineWidth = 2.0;
 ctx.strokeRect(pixelX + 1, pixelY + 1, 22, 22);

 // RetÃ­culo com cantos reforÃ§ados
 ctx.strokeStyle = "#ffffff";
 ctx.lineWidth = 1.5;
 ctx.beginPath();
 // Canto NO
 ctx.moveTo(pixelX + 2, pixelY + 6); ctx.lineTo(pixelX + 2, pixelY + 2); ctx.lineTo(pixelX + 6, pixelY + 2);
 // Canto NE
 ctx.moveTo(pixelX + 22, pixelY + 6); ctx.lineTo(pixelX + 22, pixelY + 2); ctx.lineTo(pixelX + 18, pixelY + 2);
 // Canto SO
 ctx.moveTo(pixelX + 2, pixelY + 18); ctx.lineTo(pixelX + 2, pixelY + 22); ctx.lineTo(pixelX + 6, pixelY + 22);
 // Canto SE
 ctx.moveTo(pixelX + 22, pixelY + 18); ctx.lineTo(pixelX + 22, pixelY + 22); ctx.lineTo(pixelX + 18, pixelY + 22);
 ctx.stroke();
 }
 }

 ctx.restore();
 }

 // =========================================================================
 // BARRA DE VIDA CANÃ”NICA PMDO: TODOS OS INIMIGOS NA VISÃƒO (RAIO DE 6 SQMs)
 // Surge na base do SQM do inimigo enquanto a mira tÃ¡tica estÃ¡ armada
 // (Shift segurado), exatamente como no PMDO original: cada monstro dentro
 // do campo de visÃ£o do lÃ­der exibe seu estado vital proporcional.
 // Cores canÃ´nicas: verde (saudÃ¡vel) / amarelo (atenÃ§Ã£o) / vermelho (crÃ­tico).
 // =========================================================================
 desenharBarrasVidaInimigos(ctx) {
 const atorMira = window.obterAtorControlado?.() || window.player;
 if (!atorMira || !atorMira.segurandoMira) return;
 if (!window.listaInimigos || window.listaInimigos.length === 0) return;

 const ALCANCE_VISAO_MIRA = 6; // Mesmo alcance canÃ´nico do Cycle Target

 ctx.save();
 ctx.imageSmoothingEnabled = false;

 for (const inimigo of window.listaInimigos) {
 if (!inimigo || inimigo.estaMorrendo) continue;
 if (inimigo.opacidadeVisual !== undefined && inimigo.opacidadeVisual <= 0) continue;
 if (inimigo.statusAtual && window.STATUS_PMDO && window.STATUS_PMDO[inimigo.statusAtual]?.oculto) continue;
 if (window.visao && typeof window.visao.alvoVisivelParaEquipe === 'function'
     && !window.visao.alvoVisivelParaEquipe(inimigo, 'char')) continue;

 const distancia = Math.hypot(inimigo.gridX - atorMira.gridX, inimigo.gridY - atorMira.gridY);
 if (distancia > ALCANCE_VISAO_MIRA) continue;

 // Vida do ator: nossas entidades usam hpAtual + obterVidaMaxima() (API can�nica).
 // Em inimigos/leader n�o existe 'hp'/'hpMaximo' legados  a barra ficava quebrada (NaN).
 const hpAtual = Math.max(0, Number(
 typeof inimigo.hpAtual === 'number'
 ? inimigo.hpAtual
 : (typeof window !== 'undefined' && inimigo === window.player && typeof window.heroiHP === 'number' ? window.heroiHP : 0)
 )) || 0;
 const hpMaximo = Math.max(1,
 (typeof inimigo.obterVidaMaxima === 'function') ? inimigo.obterVidaMaxima()
 : (Number(inimigo.vidaMaximaBase) || Number(inimigo.hpMaximo) || 45)
 );
 const proporcao = Math.max(0, Math.min(1, hpAtual / hpMaximo));

 // Geometria pixel-perfect centrada no SQM do inimigo (base do sprite)
 // BARRA FINA PMDO: 2 pixels de espessura com pontas arredondadas (cÃ¡psula)
 const centroX = Math.round(inimigo.pixelX) + 12;
 const baseY = Math.round(inimigo.pixelY) + 21;
 const larguraBarra = 22; // comprimento interno da barra
 const alturaBarra = 2; // espessura de 2 pixels

 const x = centroX - (larguraBarra / 2);
 const y = baseY - alturaBarra - 1; // -1 para a moldura externa caber na base do SQM

 // Desenha cÃ¡psula horizontal com pontas arredondadas (fallback: retÃ¢ngulo)
 const desenharCapsula = (cx, cy, cw, ch, cor) => {
 ctx.fillStyle = cor;
 ctx.beginPath();
 if (typeof ctx.roundRect === "function") {
 ctx.roundRect(cx, cy, cw, ch, ch / 2);
 } else {
 ctx.rect(cx, cy, cw, ch);
 }
 ctx.fill();
 };

 // 1. Contorno externo branco sÃ³lido (moldura de 1px com pontas arredondadas)
 desenharCapsula(x - 1, y - 1, larguraBarra + 2, alturaBarra + 2, "#ffffff");

 // 2. Fundo interno escuro (a parte ainda nÃ£o preenchida da barra)
 desenharCapsula(x, y, larguraBarra, alturaBarra, "#283040");

 // 3. Preenchimento proporcional com as cores canÃ´nicas do PMDO
 let corVida = "#60f858"; // Verde: saudÃ¡vel (> 50%)
 if (proporcao <= 0.25) corVida = "#f85040"; // Vermelho: crÃ­tico
 else if (proporcao <= 0.50) corVida = "#f8d020"; // Amarelo: atenÃ§Ã£o

 const larguraPreenchida = Math.round(larguraBarra * proporcao);
 if (larguraPreenchida > 0) {
 desenharCapsula(x, y, Math.max(larguraPreenchida, alturaBarra), alturaBarra, corVida);
 }
 }

 ctx.restore();
 }

 renderizarBarraStatus(ctx) {
 ctx.save();
 ctx.fillStyle = "rgba(0, 0, 0, 0.65)"; ctx.fillRect(0, 0, ctx.canvas.width, 26);
 // Nome da dungeon/zona ativa: o jogador precisa saber qual mapa esta aberto.
 const zonaFixaHud = window.zoneLoader && typeof window.zoneLoader.obterDungeonSelecionada === 'function'
  ? window.zoneLoader.obterDungeonSelecionada() : null;
 const zonaAtivaHud = zonaFixaHud || (window.zoneLoader && typeof window.zoneLoader.zonaDoAndar === 'function'
  ? window.zoneLoader.zonaDoAndar(Math.max(1, Number(window.andarAtual) || 1)) : null);
 if (zonaAtivaHud && zonaAtivaHud.nome) {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
  ctx.fillRect(ctx.canvas.width / 2 - 130, 26, 260, 14);
  ctx.font = "7px 'Press Start 2P', monospace";
  ctx.textAlign = 'center';
  ctx.fillStyle = '#b9d8ff';
  ctx.fillText(String(zonaAtivaHud.nome).toUpperCase().slice(0, 30), ctx.canvas.width / 2, 34);
 }
 let moedasOuro = window.ouro; let textoTurno = "ESPERA"; let corTurno = "#ffffff";
 if (window.turnos) {
 if (window.turnos.estadoAtual === "AGUARDANDO_PLAYER") { textoTurno = "SUA VEZ"; corTurno = "#00ffcc"; }
 else if (window.turnos.estadoAtual === "EXECUTANDO_PLAYER") { textoTurno = "BATENDO"; corTurno = "#ffcc00"; }
 else { textoTurno = "INIMIGO"; corTurno = "#ff3333"; }
 }
 // Clima canÃ´nico (PMDO MapStatus): mostra o clima ativo Ã  direita do contador de andar
 let textoClima = null, corClima = "#ffd76a";
 if (window.mapStatus && window.mapStatus.id) {
 const def = window.MAP_STATUS_DEF ? window.MAP_STATUS_DEF[window.mapStatus.id] : null;
 textoClima = `${def ? def.icone : ''} ${def ? def.nomePt.toUpperCase() : window.mapStatus.id.toUpperCase()} (${window.mapStatus.turns})`;
 }
 let carrinho = (window.shopSystem && window.shopSystem.ativa && !window.shopSystem.thief) ? window.shopSystem.getCartPrice() : 0;
  let stringStatus = carrinho > 0 ? `OURO: ${moedasOuro}  CARRINHO: ${carrinho}` : `MOEDAS OURO: ${moedasOuro}`;
 ctx.font = "bold 9px 'Press Start 2P', monospace";
 ctx.textBaseline = "middle";
 ctx.textAlign = "left";
 ctx.fillStyle = "#ffffff";
 ctx.fillText(stringStatus, 15, 14);
 // Contador canÃ´nico de andar no centro da barra (B1F, B2F, B3F...)
 const andarAtual = Math.max(1, Number(window.andarAtual) || 1);
 ctx.textAlign = "center";
 ctx.fillStyle = "#3fd8e8";
 const rotuloAndar = window.rotuloAndarPMD ? window.rotuloAndarPMD(andarAtual) : `B${andarAtual}F`;
 ctx.fillText(`ANDAR ${rotuloAndar}`, textoClima ? ctx.canvas.width / 2 - 70 : ctx.canvas.width / 2, 14);
 if (textoClima) {
 ctx.textAlign = "center";
 ctx.fillStyle = corClima;
 ctx.fillText(textoClima, ctx.canvas.width / 2 + 45, 14);
 }
 ctx.textAlign = "right";
 ctx.fillStyle = corTurno;
 ctx.fillText(textoTurno, ctx.canvas.width - 15, 14);
 ctx.restore();
 }

 enviarMensagemLog(textoHtml) {
 let caixaLog = document.getElementById("log"); if (!caixaLog) return;
 let novaLinha = document.createElement("div"); novaLinha.style.marginBottom = "5px"; novaLinha.style.color = "#ffffff";
 novaLinha.innerHTML = ` ${textoHtml}`; caixaLog.appendChild(novaLinha); caixaLog.scrollTop = caixaLog.scrollHeight;
 }
}
window.hud = new HUDManager();
