// =========================================================================
// MOTOR DE REGENERAÇÃO CANÔNICO DO PMDO
// Replica o que o dump do PMDO realmente faz:
//
// Intrinsic `regenerator` (Data/Intrinsic/regenerator.json):
// "Restores HP when there are no threats nearby."
// OnTurnEnds → RegeneratorEvent { Range: 5, HPFraction: 16 }
// -> 1/16 do HP máximo por turno, só quando não há inimigos no raio 5
// E com a barriga cheia (BellyNeededEvent Fullness: 1) — aqui todos os atores
// são tratados como cheios (item 3 do ROADMAP = fome ainda não foi feito).
// =========================================================================

class RegenManager {
 constructor() {
 console.log(" [REGEN] Motor de regeneração canônico PMDO inicializado (1/16 HP/turno fora de combate com barriga cheia).");
 }

 // O líder/team está em combate? (mesmo critério do TurnManager.estaEmCombate —
 // nenhum inimigo vivo a até 5 SQMs do líder)
 estaEmCombate() {
 if (typeof window !== "undefined" && window.turnos && typeof window.turnos.estaEmCombate === "function") {
 return window.turnos.estaEmCombate();
 }
 const heroi = (typeof window !== "undefined") ? (window.player || window.player) : null;
 if (!heroi || !window.listaInimigos) return false;
 for (const e of window.listaInimigos) {
 if (!e || e.estaMorrendo) continue;
 const dist = Math.max(Math.abs(heroi.gridX - e.gridX), Math.abs(heroi.gridY - e.gridY));
 if (dist <= 5) return true;
 }
 return false;
 }

 // Regenera 1/16 do HP máximo (mínimo 1) — PMDO RegeneratorEvent
 _calcularRegeneracao(alvo) {
 let maxHP;
 if (alvo && typeof alvo.obterVidaMaxima === "function") maxHP = alvo.obterVidaMaxima();
 else if (alvo) maxHP = alvo.vidaMaximaBase || alvo.hpMaximo || 45;
 else maxHP = 45;
 return Math.max(1, Math.floor(maxHP / 16));
 }

 // Cura aplicando o multiplicador de cura do veneno (veneno corta pela metade).
 _curarComVeneno(alvo, quantidade) {
 if (window.statusEngine && typeof window.statusEngine.ajustarCura === "function") {
 return window.statusEngine.ajustarCura(alvo, quantidade, 'regen');
 }
 return Math.floor(quantidade);
 }

 // Dano de fome canonico (Universal.json -> NaturalPercentRegenEvent.StarvePercent = -60 -> -6% MaxHP/turno).
 _calcularDanoFome(alvo) {
 let maxHP;
 if (alvo && typeof alvo.obterVidaMaxima === "function") maxHP = alvo.obterVidaMaxima();
 else if (alvo) maxHP = alvo.vidaMaximaBase || alvo.hpMaximo || 45;
 else maxHP = 45;
 return Math.max(1, Math.floor((maxHP * 60) / 1000));
 }

 _estaFaminto(alvo) {
 if (!alvo || typeof alvo !== "object") return false;
 if (typeof window !== "undefined" && window.fome && typeof window.fome.estaFaminto === "function") {
 return window.fome.estaFaminto(alvo);
 }
 const temValor = Number.isFinite(Number(alvo.belly)) || Number.isFinite(Number(alvo.barriga));
 if (!temValor) return false;
 const v = Number.isFinite(Number(alvo.belly)) ? Number(alvo.belly) : Number(alvo.barriga);
 return v <= 0;
 }

 aplicarDanoFome(alvo) {
 if (!alvo || alvo.estaMorrendo || alvo.dead) return 0;
 if (!this._estaFaminto(alvo)) return 0;
 const dano = this._calcularDanoFome(alvo);
 if (alvo === window.player && typeof window.heroiHP === "number") {
 const atual = Math.max(0, Number(window.heroiHP) || 0);
 if (atual <= 0) return 0;
 const novo = Math.max(0, atual - dano);
 window.heroiHP = novo;
 alvo.hpAtual = novo;
 alvo.hp = novo;
 window.hud?.enviarMensagemLog?.(`${alvo.nome || 'Lider'} perdeu ${dano} HP de fome!`);
 if (window.hud && typeof window.hud.atualizarHPDisplay === "function") window.hud.atualizarHPDisplay();
 return dano;
 }
 const atualEnt = (typeof alvo._hpAtualDe === "function")
 ? alvo._hpAtualDe(alvo)
 : Math.max(0, Number(alvo.hpAtual ?? alvo.hp) || 0);
 if (atualEnt <= 0) return 0;
 const novo = Math.max(0, atualEnt - dano);
 if (typeof alvo._setHP === "function") alvo._setHP(alvo, novo);
 else {
 alvo.hp = novo;
 if (typeof alvo.hpAtual === "number") alvo.hpAtual = novo;
 }
 return dano;
 }

 // Tick para UM ator (lider ou inimigo) no fim da rodada
 aplicarRegeneracao(alvo, opcoes = {}) {
 if (!alvo || alvo.estaMorrendo) return 0;
 // Canonico (NaturalPercentRegenEvent): com barriga em 0 nao regenera HP e sofre StarvePercent (-6%).
 if (this._estaFaminto(alvo)) {
 if (opcoes.aplicarFome !== false) this.aplicarDanoFome(alvo);
 return 0;
 }
 if (this.estaEmCombate()) return 0;
 const contextoIq = { quantidade: this._calcularRegeneracao(alvo) };
 if (window.iqSkillsHooks && typeof window.iqSkillsHooks.aplicar === 'function') {
  window.iqSkillsHooks.aplicar('regenNatural', alvo, contextoIq);
 }
 const bruto = Math.max(0, Math.trunc(Number(contextoIq.quantidade) || 0));
 const maxHP = (typeof alvo.obterVidaMaxima === "function") ? alvo.obterVidaMaxima()
 : (alvo.vidaMaximaBase || alvo.hpMaximo || 45);
 if (alvo === window.player && typeof window.heroiHP === "number") {
 const atual = Math.max(0, Number(window.heroiHP) || 0);
 if (atual >= maxHP) return 0;
 const efetivoLider = this._curarComVeneno(alvo, bruto);
 if (efetivoLider <= 0) return 0;
 window.heroiHP = Math.min(maxHP, atual + efetivoLider);
 if (window.hud && typeof window.hud.atualizarHPDisplay === "function") window.hud.atualizarHPDisplay();
 return efetivoLider;
 }
 const maxEnt = (typeof alvo.obterVidaMaxima === "function")
 ? alvo.obterVidaMaxima()
 : (Number(alvo.hpMaximo) || Number(alvo.vidaMaximaBase) || 0);
 const atualEnt = (typeof alvo._hpAtualDe === "function")
 ? alvo._hpAtualDe(alvo)
 : Math.max(0, Number(alvo.hpAtual ?? alvo.hp) || 0);
 if (maxEnt <= 0 || atualEnt >= maxEnt || atualEnt <= 0) return 0;
 const efetivo = this._curarComVeneno(alvo, bruto);
 if (efetivo <= 0) return 0;
 const novo = Math.min(maxEnt, atualEnt + efetivo);
 if (typeof alvo._setHP === "function") alvo._setHP(alvo, novo);
 else {
 alvo.hp = novo;
 if (typeof alvo.hpAtual === "number") alvo.hpAtual = novo;
 }
 if (typeof alvo.hpMaximo === "number") alvo.hpMaximo = Math.max(alvo.hpMaximo, maxEnt);
 return efetivo;
 }

 // Aplica o tick de regeneracao (e starvation com barriga 0, mesmo em combate) em todos os atores vivos
 aplicarRegeneracaoRodada(opcoes = {}) {
 const emCombate = this.estaEmCombate();
 let total = 0;
 const alvos = [
 window.player,
 ...(Array.isArray(window.listaAliados) ? window.listaAliados : []),
 ...(Array.isArray(window.listaInimigos) ? window.listaInimigos : [])
 ].filter(a => a && !a.estaMorrendo && !a.dead);
 const vistos = new Set();
 for (const alvo of alvos) {
 if (vistos.has(alvo)) continue;
 vistos.add(alvo);
 if (this._estaFaminto(alvo)) {
 this.aplicarDanoFome(alvo);
 continue;
 }
 if (!emCombate) {
 total += this.aplicarRegeneracao(alvo, opcoes);
 }
 }
 return total;
 }
}

window.regen = new RegenManager();
