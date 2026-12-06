// =========================================================================
// MOTOR DE ESTÁGIOS DE ATRIBUTO (canônico PMDO)
// Equivalente em JS aos statuses StackState + StatChangeState do RogueEssence/PMDC:
// mod_attack (Red) · mod_defense (Green) · mod_special_attack (Purple)
// mod_special_defense (White) · mod_speed (sem emoticon) · mod_accuracy (Pink) · mod_evasion (Yellow)
//
// Cada status de estágio vira UMA entrada por valor (Stack -6..+6, clamp do StatStackCheck /
// StringStackCheck com min=-6/max=+6; mod_speed é a exceção canônica: ±3, com expiração em 20 turnos).
//
// Fórmula do modificador (AtkDefLevelTableState do PMDO, base 4):
// estágio positivo: stat × (4 + estágio) / 4
// estágio negativo: stat × 4 / (4 + |estágio|)
// RemoveStackZeroEvent: estágio volta a 0 → nenhum efeito acumulado.
// =========================================================================

// Mapeia o statusID "mod_*" do dump PMDO para nossa nomenclatura interna (atk/def/etc).
const MOD_PARA_STAT = Object.freeze({
	'mod_attack': 'atk',
	'mod_defense': 'def',
	'mod_special_attack': 'spAtk',
	'mod_special_defense': 'spDef',
	'mod_speed': 'spd',
	'mod_accuracy': 'acc',
	'mod_evasion': 'eva'
});
window.MOD_PARA_STAT = MOD_PARA_STAT;

const STAT_STAGES_DEF = Object.freeze({
 atk: { nomePt: 'Ataque', up: 'Arrow_Up_Red', down: 'Arrow_Down_Red', min: -6, max: 6 },
 def: { nomePt: 'Defesa', up: 'Arrow_Up_Green', down: 'Arrow_Down_Green', min: -6, max: 6 },
 spAtk: { nomePt: 'Ataque Especial', up: 'Arrow_Up_Purple', down: 'Arrow_Down_Purple', min: -6, max: 6 },
 spDef: { nomePt: 'Defesa Especial', up: 'Arrow_Up_White', down: 'Arrow_Down_White', min: -6, max: 6 },
 spd: { nomePt: 'Velocidade', up: null, down: null, min: -3, max: 3 }, // canônico: sem emoticon
 acc: { nomePt: 'Precisão', up: 'Arrow_Up_Pink', down: 'Arrow_Down_Pink', min: -6, max: 6 },
 eva: { nomePt: 'Evasão', up: 'Arrow_Up_Yellow', down: 'Arrow_Down_Yellow', min: -6, max: 6 }
});
window.STAT_STAGES_DEF = STAT_STAGES_DEF;

class StatStageEngine {
 constructor() {
 console.log(' [STAT STAGES] Motor de estágios canônico PMDO inicializado (±6 / spd ±3, spd expira em 20 turnos).');
 // CountDownState: 20 (mod_speed.json canônico) — estágio de Velocidade dura
 // 20 turnos de mapa; os demais estágios não expiram.
 this._spdTurnTimeouts = new Map();
 }

 // Garante a estrutura no combatente (player ou inimigo)
 _mapa(alvo) {
 if (!alvo) return null;
 if (!alvo.statStages || typeof alvo.statStages !== 'object') alvo.statStages = {};
 return alvo.statStages;
 }

 // Valor bruto gravado no combatente (sem os modificadores passivos de IQ).
 _obterBase(alvo, stat) {
 const m = this._mapa(alvo);
 if (!m || !STAT_STAGES_DEF[stat]) return 0;
 const v = Number(m[stat]) || 0;
 return Math.max(STAT_STAGES_DEF[stat].min, Math.min(STAT_STAGES_DEF[stat].max, v));
 }

 obterEstagio(alvo, stat) {
 const def = STAT_STAGES_DEF[stat];
 if (!def) return 0;
 let valor = this._obterBase(alvo, stat);
 // IQ Skills passive: somam ao estagio ja calculado, sem alterar a base gravada.
 if (typeof window !== 'undefined' && window.iqSkillsHooks && typeof window.iqSkillsHooks.aplicar === 'function') {
  const ctx = { stat, valor, deltas: [] };
  window.iqSkillsHooks.aplicar('estagio', alvo, ctx);
  for (const d of ctx.deltas) if (d.stat === stat) valor += Number(d.delta) || 0;
 }
 return Math.max(def.min, Math.min(def.max, valor));
 }

 // Aplica delta estágios (clampado). Retorna { ok, motivo, valor, mudou }
 aplicarEstagio(alvo, stat, delta, opcoes = {}) {
 const def = STAT_STAGES_DEF[stat];
 if (!alvo || !def) return { ok: false, motivo: 'invalido' };
 if (alvo.estaMorrendo) return { ok: false, motivo: 'morto' };
 const antes = this._obterBase(alvo, stat);
 let deltaEfetivo = Number(delta) || 0;
 // Hook de intrinsics (Contrary, Simple, Mirror Armor, Keen Eye, Hyper Cutter, Clear Body, Big Pecks etc.)
 if (deltaEfetivo !== 0 && typeof window !== 'undefined' && window.abilities && typeof window.abilities.onBeforeStatStage === 'function') {
  try {
   const r = window.abilities.onBeforeStatStage(alvo, stat, deltaEfetivo, opcoes);
   if (r && Number.isFinite(r.mult) && r.mult !== 1) deltaEfetivo = deltaEfetivo * r.mult;
   if (r && r.block) {
    if (!opcoes.silencioso && window.hud) window.hud.enviarMensagemLog(`<b>${String(alvo.nome || '').toUpperCase()}</b>: ${window.abilities.label ? window.abilities.label(r.reason) : r.reason} impediu a queda de status!`);
    return { ok: false, motivo: r.reason || 'ability', valor: antes, mudou: false };
   }
  } catch (_) {}
 }

 const depois = Math.max(def.min, Math.min(def.max, antes + deltaEfetivo));
 if (depois === antes) {
 if (!opcoes.silencioso) {
 const limite = depois === def.max ? 'no máximo' : 'no mínimo';
 window.hud?.enviarMensagemLog(`<b>${alvo.nome}</b> ${def.nomePt} ${limite}!`);
 }
 return { ok: false, motivo: 'limite', valor: antes, mudou: false };
 }
 const m = this._mapa(alvo);
 m[stat] = depois;
 // Hook pos-mudanca de estagio (Defiant, Competitive etc.)
 if (deltaEfetivo < 0 && typeof window !== 'undefined' && window.abilities && typeof window.abilities.onStatStageChanged === 'function') {
  try { window.abilities.onStatStageChanged(alvo, stat, deltaEfetivo, antes, depois, opcoes); } catch (_) {}
 }
 if (stat === 'spd') {
  // CountDownState 20 (mod_speed.json canônico): o estágio de Velocidade expira
  // após 20 turnos de mapa; aplicar de novo reinicia o relógio.
  if (depois !== 0) this._spdTurnTimeouts.set(alvo, 20);
  else this._spdTurnTimeouts.delete(alvo);
 }
 // Registra o emoticon recém-aplicado — "pop" vence a rodada de ícones (como o currentEmote do PMDO)
 if (!Array.isArray(alvo.bumpEfeitos)) alvo.bumpEfeitos = [];
 alvo.bumpEfeitos = alvo.bumpEfeitos.filter(e => !(e.tipo === 'stage' && e.stat === stat));
 alvo.bumpEfeitos.push({ tipo: 'stage', stat, v: depois });
 alvo.emoticonBumpUntil = Date.now() + 1600;
 if (!opcoes.silencioso) {
 const subiu = depois > antes;
 const rotulo = subiu ? 'subiu' : 'caiu';
 const doisPontos = subiu ? '' : '';
 window.hud?.enviarMensagemLog(` <b>${alvo.nome}</b>: ${def.nomePt} ${rotulo} para ${depois >= 0 ? '+' : ''}${depois} (${antes >= 0 ? '+' : ''}${antes} para ${depois >= 0 ? '+' : ''}${depois}).`);
 }
 return { ok: true, valor: depois, mudou: true };
 }

 // Multiplicador canônico do PMDO para uma stat (aplica a ATK/DEF no cálculo de dano)
 multiplicador(estagio) {
 const s = Math.max(-6, Math.min(6, Number(estagio) || 0));
 if (s >= 0) return (4 + s) / 4;
 return 4 / (4 - s);
 }

 multiplicadorDe(alvo, stat) {
 return this.multiplicador(this.obterEstagio(alvo, stat));
 }

 // Reseta todos os estágios (troca de mapa / fim de batalha — paralax com ClearStatChanges do PMDO)
 redefinir(alvo) {
 if (!alvo) return;
 alvo.statStages = {};
 this._spdTurnTimeouts.delete(alvo);
 }

 // Tick de turno do mapa (OnMapTurnEnds -> CountDownRemoveEvent canonico).
 // Decrementa o contador do estagio de Velocidade; ao zerar, o estagio
 // volta a 0 com mensagem (ShowMessage: true do dump).
 tickVelocidade(alvo) {
 if (!alvo) return false;
 const t = this._spdTurnTimeouts.get(alvo);
 if (!t) return false;
 const restante = t - 1;
 if (restante <= 0) {
  this._spdTurnTimeouts.delete(alvo);
  const m = this._mapa(alvo);
  if (m && Number(m.spd) !== 0) {
   m.spd = 0;
   if (window.hud && typeof window.hud.enviarMensagemLog === 'function') {
    window.hud.enviarMensagemLog(` <b>${alvo.nome}</b>: Velocidade voltou ao normal.`);
   }
  }
  return true;
 }
 this._spdTurnTimeouts.set(alvo, restante);
 return false;
 }

 // Quantos turnos restam do estagio atual (para debug/UI)
 turnosRestantesVelocidade(alvo) {
 return alvo ? (this._spdTurnTimeouts.get(alvo) || 0) : 0;
 }
}
window.statStageEngine = new StatStageEngine();
