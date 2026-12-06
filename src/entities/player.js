// --- MÓDULO EXCLUSIVO DO PERSONAGEM PRINCIPAL (PLAYER MANAGER) ---
class Player extends Personagem {
 constructor(gx, gy, nomePoke, xmlConfig) {
 const pastaImg = nomePoke.toLowerCase();
 super(gx, gy, nomePoke, () => xmlConfig);

 this.ehLider = true;
 // Intrinsic natural do lider (Data/Monster/<nome>.json -> Intrinsic1)
 const _nat = String(nomePoke || "").toLowerCase();
 const _spIntr = (typeof window !== 'undefined' && window.GEN1_SPECIES_INTRINSICS) ? window.GEN1_SPECIES_INTRINSICS[_nat] : null;
 this.intrinsic = (_spIntr && _spIntr.i1) ? _spIntr.i1
   : _nat === "bulbasaur" ? "overgrow"
   : _nat === "charmander" ? "blaze"
   : _nat === "squirtle" ? "torrent"
   : _nat === "cyndaquil" ? "blaze"
   : _nat === "pikachu" ? "static"
   : null;

 // Estado fisico de mira tattica: existe em todos os membros (herdado de EntidadeBase).

 // Atributos elementais e estatísticos canônicos extraídos da ROM
 this.tiposElementais = ["NORMAL"];
 if (pastaImg === "charmander") this.tiposElementais = ["FOGO"];
 if (pastaImg === "squirtle") this.tiposElementais = ["ÁGUA"];
 if (pastaImg === "pikachu") this.tiposElementais = ["ELÉTRICO"];
 if (pastaImg === "bulbasaur") this.tiposElementais = ["PLANTA", "VENENOSO"];

 this.nivel = 5;
 this.expAtual = 0;
 this.expProximoNivel = this.calcularExpNecessaria(this.nivel);

 // Stats reais por espécie (canônico PMDO MonsterFormData.cs)
 const statsIniciais = (typeof window !== "undefined" && window.speciesData)
 ? window.speciesData.statsDeEspecie(nomePoke, this.nivel)
 : null;
 this.atkFisicoUsuario = statsIniciais ? statsIniciais.atk : 19;
 this.atkMagicoUsuario = statsIniciais ? statsIniciais.matk : 20;
 this.defFisicaAlvo = statsIniciais ? statsIniciais.def : 15;
 this.defMagicaAlvo = statsIniciais ? statsIniciais.mdef : 16;
 this.velocidade = statsIniciais ? (Number(statsIniciais.speed) || 10) : 10;

 // --- STATUS (item 6, canônico PMDO) ---
 // Campos crus na entidade para o StatusEngine (src/combat/statusEngine.js).
 // Um único major por vez (novo major substitui o antigo, como ReplaceMajorStatusEvent).
 this.statusAtual = null; // id do STATUS em STATUS_PMDO, ou null
 this.statusCount = 0; // contador de rodadas restante
 this.statusTickCount = 0; // intensidade do DoT de veneno/toxic
 this.statusAttackedThisTurn = false; // queimadura: agrediu nesta rodada
 this.statusWalkedThisTurn = false; // veneno: andou nesta rodada
 this.paralyzeRecent = false; // paralyze: fase alterna a cada rodada

 this.vidaMaximaBase = statsIniciais ? statsIniciais.hp : 45;
 this.vidaMaximaExtra = 0;

 // =========================================================================
 // SISTEMA CANÔNICO DE SKILLS (PMDO):
 // learnedSkillIds — todas as habilidades que o líder aprendeu (PMDO "Known Skills")
 // equipadas[4] — loadout canônico de 4 golpes equipados (RogueEssence CharData.MAX_SKILL_SLOTS = 4)
 // skillCharges — PP restantes por skill (máx = ficha.charges; 0 = ilimitada)
 // O learnset vem de data/skill_learnsets_data.js (gerado de monster_gen1_auto.json).
 // NÃO há "skill ativa selecionada" — canônico PMDO: F = Attack básico id 0 sempre;
 // ALT + WASD dispara a skill do slot correspondente na hora.
 // =========================================================================
 this.learnedSkillIds = [];
 this.equipadas = new Array(4).fill(null);
 this.skillCharges = {};
 this.skillInstances = {}; // Fase 1: { [skillId]: { enabled, sealed, charges } }
 this._construirLearnsetInicial();

 const hpMax = this.obterVidaMaxima();
 this.hpAtual = hpMax;
 window.heroiHP = hpMax;
 this._sincronizarAliasesHp?.();
 }

 calcularExpNecessaria(lv) {
 // Curva canônica PMDO por espécie (Data/StartParams: MaxLevel=100; GrowthGroup/*.json)
 if (typeof window !== "undefined" && window.speciesData) {
 if (window.speciesData.MAX_LEVEL && Number(lv) >= window.speciesData.MAX_LEVEL) return Number.MAX_SAFE_INTEGER;
 const alvo = window.speciesData.expNecessariaEspecie(this.nome, lv);
 if (alvo !== null && alvo !== undefined) return alvo;
 }
 return Math.floor(25 * lv + Math.pow(lv, 1.4)); // fallback (espécie desconhecida)
 }

 // =========================================================================
 // SISTEMA DE SKILLS — helpers
 // =========================================================================

 // Chave da espécie no learnset (igual a _normalizarNome do AnimData, apenas letras/dígitos)
 _chaveLearnset() {
 return String(this.nome || "")
 .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
 .toLowerCase().replace(/[^a-z0-9]/g, "");
 }

 _fichaSkill(id) {
 return window.skillDataBank ? window.skillDataBank.obterFichaTecnica(id) : null;
 }

 _elementoSkillParaPt(el) {
 return (typeof window.elementoSkillParaPt === "function") ? window.elementoSkillParaPt(el) : "NORMAL";
 }

 _nomeSkill(id) {
 const ficha = this._fichaSkill(id);
 if (!ficha) return "#" + id;
 const idioma = (typeof window !== "undefined" && window.idiomaItens) === "en" ? "en" : "pt";
 if (idioma === "en") return ficha.nome || ("#" + id);
 return ficha.nomePt || ficha.nome || ("#" + id);
 }

 _cargasMaxSkill(id) {
 const ficha = this._fichaSkill(id);
 return ficha ? (Number(ficha.charges) || 0) : 0;
 }

 aprenderSkillsAteNivel(nivelAlvo, opcoes = {}) {
 const silencioso = !!opcoes.silencioso;
 const ganhas = [];
 const tabela = (typeof window !== "undefined" && window.SKILLS_LEARNSET) || {};
 const lista = tabela[this._chaveLearnset()] || [];
 for (const entrada of lista) {
 if (Number(entrada.level) > Number(nivelAlvo)) break; // learnset vem ordenado por nível
 const id = Number(entrada.id);
 if (this.learnedSkillIds.includes(id)) continue;
 this.learnedSkillIds.push(id);
 const maxima = this._cargasMaxSkill(id);
 if (window.skillSchema && typeof window.skillSchema.definirSlotSkill === 'function') window.skillSchema.definirSlotSkill(this, id, { charges: maxima, maxCharges: maxima, enabled: true, sealed: false });
 else if (maxima > 0) { this.skillCharges[id] = maxima; if (!this.skillInstances) this.skillInstances = {}; this.skillInstances[id] = { ...(this.skillInstances[id]||{}), charges: maxima, maxCharges: maxima }; }
 // Equipa automaticamente no primeiro slot livre (PMDO: ordem de aprendizado)
 const slotLivre = this.equipadas.findIndex(s => s === null || s === undefined);
 if (slotLivre !== -1) this.equipadas[slotLivre] = id;
 ganhas.push({ ...entrada, id });
 if (!silencioso) {
 window.hud?.enviarMensagemLog(` <b>${this.nome}</b> aprendeu <span style="color:#8af4ff"><b>${this._nomeSkill(id).toUpperCase()}</b></span>!`);
 }
 }
 return ganhas;
 }

 _construirLearnsetInicial() {
 // Aprende tudo disponível até o nível atual (5) sem spam no log —
 // o jogo ainda nem mostrou a seleção do parceiro.
 const ganhas = this.aprenderSkillsAteNivel(this.nivel, { silencioso: true });
 if (ganhas.length) {
 const nomes = ganhas.map(g => this._nomeSkill(g.id)).join(", ");
 window.hud?.enviarMensagemLog(` <b>${this.nome}</b> conhece: ${nomes}`);
 }
 }

 // Retorna o id da skill equipada no slot (0..3) ou 0 (Attack básico) se o slot estiver vazio.
 // Usado pelas teclas ALT + WASD — canônico PMDO: a tecla ESTÁ por skill, não há seleção persistente.
 obterSkillDoSlot(indice) {
 const slot = Number(indice);
 if (!Number.isFinite(slot) || slot < 0 || slot >= this.equipadas.length) return 0;
 const id = this.equipadas[slot];
 return (id === null || id === undefined) ? 0 : Number(id);
 }

 // Equipa (ou troca) a skill `id` no slot `indiceSlot` (0..5); se a skill já estiver
 // equipada em OUTRO slot, troca os dois de lugar (comportamento intuitivo do PMDO).
 equiparSkill(id, indiceSlot) {
 const slot = Number(indiceSlot);
 const idNum = Number(id);
 if (!Number.isFinite(slot) || slot < 0 || slot >= this.equipadas.length) return false;
 if (!this.learnedSkillIds.includes(idNum)) return false;
 const atualSlot = this.equipadas.findIndex(s => Number(s) === idNum);
 if (atualSlot !== -1 && atualSlot !== slot) {
 const temporario = this.equipadas[slot];
 this.equipadas[slot] = idNum;
 this.equipadas[atualSlot] = (temporario === undefined ? null : temporario);
 } else {
 this.equipadas[slot] = idNum;
 }
 window.hud?.enviarMensagemLog(` <span style="color:#8af4ff"><b>${this._nomeSkill(idNum).toUpperCase()}</b></span> equipada no slot ${slot + 1}.`);
 return true;
 }

 removerSkillEquipada(indiceSlot) {
 const slot = Number(indiceSlot);
 if (!Number.isFinite(slot) || slot < 0 || slot >= this.equipadas.length) return false;
 const removida = this.equipadas[slot];
 this.equipadas[slot] = null;
 if (removida != null) {
 window.hud?.enviarMensagemLog(` <b>${this._nomeSkill(removida).toUpperCase()}</b> removida do slot ${slot + 1}.`);
 }
 return true;
 }

 restaurarCargas() {
 if (window.skillSchema && typeof window.skillSchema.restaurarTodasCargasSkill === 'function') {
  window.skillSchema.restaurarTodasCargasSkill(this, { ids: this.learnedSkillIds });
  return;
 }
 for (const id of this.learnedSkillIds) {
 const maxima = this._cargasMaxSkill(id);
 if (maxima > 0) this.skillCharges[id] = maxima;
 }
 }

 // =========================================================================

 ganharExp(quantidade) {
 if (quantidade <= 0) return;
 this.expAtual += quantidade;
 window.hud?.enviarMensagemLog(` <b>${this.nome}</b> ganhou <span style="color:#00ffcc">${quantidade} EXP</span>.`);

 while (this.expAtual >= this.expProximoNivel) {
 this.expAtual -= this.expProximoNivel;
 this.subirNivel();
 }

 // Canônico: abater um inimigo concede EXP, mas nao recarrega PP.
 // As skills recem-aprendidas no level up ja entram com cargas cheias.

 // Atualiza a barra de EXP do card do líder (PortraitRend)
 if (window.hud) window.hud.atualizarHPDisplay();

 // O progresso so e gravado ao encerrar a dungeon (fuga, conclusao ou Orbe de
 // Fuga). Ganhar EXP no meio do andar NAO cria checkpoint: recarregar a pagina
 // dentro da dungeon nao pode preservar este nivel.
 }

 subirNivel() {
 const nivelAntes = this.nivel;
 const baseHpAntes = this.vidaMaximaBase;
 const atkFisAntes = this.atkFisicoUsuario;
 const atkMagAntes = this.atkMagicoUsuario;
 const defFisAntes = this.defFisicaAlvo;
 const defMagAntes = this.defMagicaAlvo;

 this.nivel++;
 this.expProximoNivel = this.calcularExpNecessaria(this.nivel);

 // Stats reais recalculados para o novo nível (canônico PMDO)
 const novosStats = (typeof window !== "undefined" && window.speciesData)
 ? window.speciesData.statsDeEspecie(this.nome, this.nivel)
 : null;
 if (novosStats) {
 this.vidaMaximaBase = novosStats.hp;
 this.atkFisicoUsuario = novosStats.atk;
 this.atkMagicoUsuario = novosStats.matk;
 this.defFisicaAlvo = novosStats.def;
 this.defMagicaAlvo = novosStats.mdef;
 this.velocidade = novosStats.speed != null ? Number(novosStats.speed) : (this.velocidade||10);
 } else {
 this.vidaMaximaBase += 4;
 this.atkFisicoUsuario += 2;
 this.atkMagicoUsuario += 2;
 this.defFisicaAlvo += 1;
 this.defMagicaAlvo += 1;
 }

 // Learnset canônico do PMDO: ensina tudo disponível até o nível alcançado
 const habilidadesGanhas = this.aprenderSkillsAteNivel(this.nivel);

 // Recupera vida cheia ao comemorar o Level Up
 this.restaurarVidaCompleta();

 // --- HUD DE LEVEL UP: mostra no meio da tela o quanto cada atributo aumentou ---
 if (window.hudLevelUp && typeof window.hudLevelUp.abrirComDados === "function") {
 window.hudLevelUp.abrirComDados({
 nome: this.nome,
 nivelAntes: nivelAntes,
 nivelDepois: this.nivel,
 habilidades: habilidadesGanhas.map(h => this._nomeSkill(h.id)),
 linhas: [
 { rotulo: "HP", antes: baseHpAntes, depois: this.vidaMaximaBase, ganho: this.vidaMaximaBase - baseHpAntes },
 { rotulo: "ATQ", antes: atkFisAntes, depois: this.atkFisicoUsuario, ganho: this.atkFisicoUsuario - atkFisAntes },
 { rotulo: "ATQ ESP", antes: atkMagAntes, depois: this.atkMagicoUsuario, ganho: this.atkMagicoUsuario - atkMagAntes },
 { rotulo: "DEF", antes: defFisAntes, depois: this.defFisicaAlvo, ganho: this.defFisicaAlvo - defFisAntes },
 { rotulo: "DEF ESP", antes: defMagAntes, depois: this.defMagicaAlvo, ganho: this.defMagicaAlvo - defMagAntes }
 ]
 });
 }

 // Feedback sonoro e visual
 if (window.audio) window.audio.tocar("levelUp");
 window.hud?.enviarMensagemLog(` <span style="color: #ffe67a; font-weight: bold;">LEVEL UP!</span><b>${this.nome.toUpperCase()}</b> alcançou o <b>Nível ${this.nivel}</b>! (+${this.vidaMaximaBase - baseHpAntes} HP, +${this.atkFisicoUsuario - atkFisAntes} ATK, +${this.defFisicaAlvo - defFisAntes} DEF)`);

 const domLv = document.getElementById("hud-txt-lv");
 if (domLv) domLv.innerText = this.nivel;
 if (window.hud) window.hud.atualizarHPDisplay();
 }

 // =========================================================================
 // STATUS — delega ao StatusEngine (src/combat/statusEngine.js)
 // =========================================================================
 aplicarStatus(tipo) {
 // Retrocompatível com o antigo: devolve true se aplicou/já estava como esperado
 if (window.statusEngine) {
 const r = window.statusEngine.aplicarStatus(this, tipo);
 this._atualizarBadgeStatus();
 return !!(r && r.ok);
 }
 return false;
 }

 curarStatus(id) {
 if (window.statusEngine) return window.statusEngine.removerStatus(this, id || undefined);
 return false;
 }

 // (Removido: processarTickDeVeneno — o tick agora roda no turnos.js via statusEngine.)

 _atualizarBadgeStatus() {
 const el = (typeof document !== "undefined") && document.getElementById && document.getElementById("hud-status");
 if (!el) return;
 const def = this.statusAtual && window.STATUS_PMDO ? window.STATUS_PMDO[this.statusAtual] : null;
 const envenenado = !!def;
 el.textContent = def ? `${def.icone} ${def.nomePt.toUpperCase()}` : "";
 el.classList.toggle("ativo", envenenado);
 el.style.color = def ? def.cor : "";
 if (el.parentElement) el.parentElement.style.display = envenenado ? "flex" : "none";
 }

 obterVidaMaxima() {
 let extra = Math.trunc(Number(this.vidaMaximaExtra) || 0);
 if (typeof window !== 'undefined' && window.iqSkillsHooks
  && typeof window.iqSkillsHooks.aplicar === 'function') {
  const ctx = { extra: 0 };
  window.iqSkillsHooks.aplicar('vidaMaxima', this, ctx);
  extra += Math.trunc(Number(ctx.extra) || 0);
 }
 return Math.trunc(Number(this.vidaMaximaBase) || 0) + extra;
 }

 receberDano(quantidade, opcoes) {
 this.foiAlvejado = true;
 this._foiFeridoNesteTurno = true;
 if (!this.volateis || typeof this.volateis !== 'object') this.volateis = {};
 this.volateis.last_targeted_by = { contador: 0 };
 const q0 = Math.max(0, Number(quantidade) || 0);
 const atualDano = (typeof this._hpAtualDe === "function") ? this._hpAtualDe(this) : (Number(window.heroiHP) || 0);
 const endure = !!(opcoes && opcoes.endure) || !!(this.volateis && this.volateis.endure);
 const q = endure ? Math.min(q0, Math.max(0, atualDano - 1)) : q0;
 window.heroiHP = Math.max(0, atualDano - q);
 // Espelha a fonte de verdade (hpAtual/hp) usada por Personagem/SkillLogic.
 this.hpAtual = window.heroiHP;
 this.hp = window.heroiHP;
 // Biding: acumula o dano que o lider em biding sofreu (canônico: AfterBeingHits → BideEvent)
 if (this.acumulaBiding) this.acumulaBiding.hp += Math.max(0, Number(quantidade) || 0);
 this.registrarDanoRecebido(quantidade, opcoes);

 // Primeiro o SFX e a particle (aparece antes da sprite do Hurt)
 const mult = (typeof window !== "undefined") ? window.ultimoMultiplicadorCombate : 1;
 const ehSuperEfetivo = (mult && mult > 1);
 if (window.audio) window.audio.tocar(ehSuperEfetivo ? "hitSuperEfetivo" : "hitNeutro");
 if (window.effectManager && typeof window.effectManager.playEffect === "function") {
 const tipoHit = ehSuperEfetivo ? "Hit_Super_Effective" : "Hit_Neutral";
 window.effectManager.playEffect(tipoHit, { x: this.pixelX + 12, y: this.pixelY + 12, dir: 2, delay: 0 });
 }

 this.definirAnimacao("Hurt");
 // Numero flutuante de dano sobre a cabeca (vermelho)
 try {
  if (typeof _spawnNumeroFlutuante === 'function') _spawnNumeroFlutuante(this, String(Math.max(0, Number(quantidade) || 0)) + ((typeof window !== "undefined" && window.ultimoCriticoCombate) ? '!' : ''), '#FFFFFF');
 } catch (_) {}

 if (window.hud) window.hud.atualizarHPDisplay();
 }

 restaurarVidaCompleta() {
 window.heroiHP = this.obterVidaMaxima();
 this.hpAtual = window.heroiHP;
 this.hp = window.heroiHP;
 if (window.hud) window.hud.atualizarHPDisplay();
 }

 curar(qtd) {
 const antes = (typeof window !== "undefined" && typeof window.heroiHP === "number") ? window.heroiHP : 0;
 super.curar(qtd);
 // atualiza o HUD de HP e devolve o tanto realmente curado
 if (window.hud) window.hud.atualizarHPDisplay();
 return Math.max(0, (typeof window !== "undefined" ? window.heroiHP : antes) - antes);
 }
}

Player.prototype.toSaveDTO = function() {
  const dto = Personagem.prototype.toSaveDTO.call(this);
  dto.learnedSkillIds = Array.isArray(this.learnedSkillIds) ? this.learnedSkillIds.slice() : [];
  dto.equipadas = Array.isArray(this.equipadas) ? this.equipadas.slice() : [null, null, null, null];
  dto.skillCharges = { ...(this.skillCharges || {}) };
  dto.skillInstances = { ...(this.skillInstances || {}) };
  dto.equipadoItem = (window.HeldSystem && typeof window.HeldSystem.toSaveDTO === "function")
    ? window.HeldSystem.toSaveDTO(this) : (this.equipadoItem || null);
  return dto;
  };

Player.prototype.aplicarSaveDTO = function(dto) {
  Personagem.prototype.aplicarSaveDTO.call(this, dto);
  if (!dto || typeof dto !== "object") return;
  if (Array.isArray(dto.learnedSkillIds)) this.learnedSkillIds = dto.learnedSkillIds.map(Number).filter(n => Number.isFinite(n) && n >= 0);
  if (Array.isArray(dto.equipadas)) this.equipadas = [0, 1, 2, 3].map(i => (dto.equipadas[i] == null ? null : Number(dto.equipadas[i])));
  if (dto.skillCharges && typeof dto.skillCharges === "object") this.skillCharges = { ...dto.skillCharges };
  if (dto.skillInstances && typeof dto.skillInstances === "object") this.skillInstances = { ...dto.skillInstances };
  if (dto.equipadoItem !== undefined && window.HeldSystem && typeof window.HeldSystem.applySaveDTO === "function") {
    window.HeldSystem.applySaveDTO(this, dto.equipadoItem);
  }

  const max = this.obterVidaMaxima();
  window.heroiHP = Math.min(max, Math.max(0, this.hpAtual));
  this.hpAtual = window.heroiHP;
  this.hp = window.heroiHP;
  if (window.hud) window.hud.atualizarHPDisplay();
  const domLv = (typeof document !== "undefined") && document.getElementById && document.getElementById("hud-txt-lv");
  if (domLv) domLv.innerText = this.nivel;
  this._atualizarBadgeStatus();
  };

window.Player = Player;
