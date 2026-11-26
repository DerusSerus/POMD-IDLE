// =================================================================================
// CombatAction - canônico CharAction.cs / CharAnimation.cs / CombatAction (RogueEssence)
// Referência: RogueEssence/Dungeon/Characters/CharAction.cs (github.com/RogueCollab/RogueEssence)
//   CharAction -> CharAnimation (ActionPassed/ActionDone derivados da pose:
//     CharAnimAction: ActionPassed = ActionTime >= AnimHitTime, ActionDone = ActionTime >= AnimTotalTime)
//   CombatAction (TargetAlignments, HitOffset, TileEmitter, PreActions, ActionFX, LagBehindTime)
//   Subclasses: AttackAction, DashAction, ProjectileAction, ThrowAction, AreaAction,
//   WaveMotionAction, OffsetAction, SelfAction
//
// Substitui o "ataquePendente" ad-hoc (e o rushPendente solto). A classe carrega
// os dados canônicos do golpe (do dump SKILLS_BATTLE_DATA/SKILLS_EMITTER_FX,
// expostos pelo SkillDataBank/gerar_CombatAction) e o ESTADO DE EXECUÇÃO da ação
// (fila de strikes com delay por alvo/tile, antes duplicada entre SkillLogic e
// Personagem). A aplicação dos strikes/dano continua no Personagem (loop de
// frames), que lê action.fila e resolve cada strike no ActionPassed da pose.
// =================================================================================
(function () {
  'use strict';
  const FPS = 60;

  // Alignment canônico (RogueEssence): Self=1, Friend=2, Foe=4
  const Alignment = { None: 0, Self: 1, Friend: 2, Foe: 4 };

  class CombatAction {
    constructor(ficha, idSkill) {
      this.idSkill = Number(idSkill);
      this.ficha = (ficha && typeof ficha === 'object') ? ficha : {};
      const fx = (typeof window !== 'undefined' && window.SKILLS_EMITTER_FX)
        ? (window.SKILLS_EMITTER_FX[String(this.idSkill)] || null)
        : null;
      this.fx = fx;

      // ===== Dados canônicos do golpe (CharAction<CombatAction) =====
      this.hitboxType = String(this.ficha.hitboxType || 'AttackAction');
      this.element = (this.ficha.element != null ? String(this.ficha.element) : 'normal');
      this.category = Number(this.ficha.category) || 1;
      this.range = Math.max(0, Number(this.ficha.range) || 1);
      this.strikes = Math.max(1, Number(this.ficha.strikes) || 1);
      this.basePower = Number(this.ficha.basePower) || 0;
      this.hitRate = Number(this.ficha.hitRate) || 100;
      this.targetAlignments = Number(this.ficha.targetAlignments) || 4;
      this.hitTiles = !!this.ficha.hitTiles;
      this.coverage = Number(this.ficha.coverage) || 0;
      this.animFrameType = Number(this.ficha.animFrameType) || 0;
      this.actionType = (fx && Number.isFinite(Number(fx.actionType))) ? Number(fx.actionType) : this.animFrameType;
      // CharAnimData / CharAnimProcess / actionProcess (Sky Drop etc.)
      this.actionProcess = (this.ficha.actionProcess != null) ? this.ficha.actionProcess
        : (fx && fx.actionProcess != null ? fx.actionProcess : null);
      // DashAppearance/AppearanceMod: variante visual da investida (0..4).
      const amRaw = (this.ficha.hitbox && this.ficha.hitbox.appearanceMod != null)
        ? this.ficha.hitbox.appearanceMod
        : this.ficha.appearanceMod;
      const amNum = Number(amRaw);
      this.appearanceMod = Number.isFinite(amNum) && amNum >= 0 && amNum <= 4 ? Math.trunc(amNum) : null;

      // CombatAction: HitOffset (Loc), LagBehindTime, PreActions, ActionFX, TileEmitter
      this.hitOffset = { x: 0, y: 0 }; // o dump não expõe HitOffset por skill (0 é o valor de dump para a maioria)
      this.lagBehindTime = (fx && Number.isFinite(Number(fx.lagBehind))) ? Number(fx.lagBehind) : 0;
      this.preActions = (fx && Array.isArray(fx.preActions)) ? fx.preActions.slice() : [];
      this.actionFx = (fx && fx.actionFx) ? fx.actionFx : null;
      this.stream = (fx && fx.stream) ? fx.stream : null;
      this.tileFx = (fx && Array.isArray(fx.tileFx)) ? fx.tileFx.slice() : [];
      this.hitFx = (fx && fx.hitFx) ? fx.hitFx : null;
      this.explosionFx = (fx && fx.explosion) ? fx.explosion : null;
      this.introFx = (fx && Array.isArray(fx.introFx)) ? fx.introFx.slice() : [];
      this.charge = (fx && fx.charge) ? fx.charge : null;
      this.speed = (fx && Number.isFinite(Number(fx.speed))) ? Number(fx.speed) : 0; // tiles por segundo; aplicado na fila

      // ===== Estado de execução canônico (antigo ataquePendente) =====
      this.alvo = null;
      this.alvos = [];
      this.dano = 0;
      this.danosPorAlvo = [];
      this.statusExtra = null;
      this.elementoSkill = this.element;
      this.aplicado = false;
      this._acertos = 0;
      this._danosTotais = 0;
      this._fila = [];
      this._filaIndex = 0;
      this._filaIniciada = false;
      this._ticksDecorridos = 0;
      this.atrasoDanoTicks = 0;   // atraso canônico do golpe (assíncrono/arremesso)
      this.atrasoPorAlvo = [];
      this.majorAction = true;    // CharAnimData major => interrompe poses anteriores
    }

    // Wind-up canônico: soma dos Delay das PreActions (OnIntro)
    get introTicks() {
      return this.preActions.reduce((s, p) => s + Math.max(0, Number(p && p.delay) || 0), 0);
    }

    // LagBehindTime em ticks (dump guarda em ticks de 60fps; 0 = instantâneo)
    get lagBehindTicks() {
      return Math.max(0, Math.floor(this.lagBehindTime));
    }

    // Canônico: o alvo já recebeu o hit da ação? (gestão da fila de strikes)
    get StrikesDone() {
      return Array.isArray(this._fila) && this._filaIndex >= this._fila.length;
    }

    // Canônico: quantos hits o alvo sofreu (para multi-hit)
    get StrikesLanded() { return Number(this._acertos) || 0; }

    // Monta a fila de strikes (strikes x alvos; atraso por alvo reaproveitado)
    ReleaseHitboxes(alvosPre) {
      const alvos = Array.isArray(alvosPre) ? alvosPre.filter(a => a && !a.estaMorrendo)
        : (this.alvos || []).filter(a => a && !a.estaMorrendo);
      const strikes = Math.max(1, Number(this.strikes) || 1);
      const fila = [];
      for (let s = 1; s <= strikes; s++) {
        for (let i = 0; i < alvos.length; i++) {
          const a = alvos[i];
          const delay = Array.isArray(this.atrasoPorAlvo) && Number.isFinite(Number(this.atrasoPorAlvo[i]))
            ? Number(this.atrasoPorAlvo[i])
            : 0;
          fila.push({
            alvo: a,
            dano: (Array.isArray(this.danosPorAlvo) && Number.isFinite(Number(this.danosPorAlvo[i])))
              ? Number(this.danosPorAlvo[i])
              : Number(this.dano) || 0,
            strike: s,
            delay,
            dinamico: false
          });
        }
      }
      this._fila = fila.filter(it => it.alvo && !it.alvo.estaMorrendo);
      this._filaIndex = 0;
      this._filaIniciada = true;
      this._filaEspera = 0;
      this._ticksDecorridos = 0;
      return this._fila;
    }

    IsWide() { return false; }
    GetEffectiveDistance() { return this.range; }
    get Distance() { return this.range; }
    set Distance(v) { this.range = Math.max(0, Number(v) || 0); }
  }

  // ===== Subclasses canônicas (CharAction.cs) =====
  class AttackAction extends CombatAction {}
  class DashAction extends CombatAction {
    get IsWide() { return false; }
    GetEffectiveDistance() { return this.range; }
  }
  class ProjectileAction extends CombatAction {}
  class ThrowAction extends CombatAction {}
  class AreaAction extends CombatAction {
    IsWide() { return true; }
  }
  class WaveMotionAction extends CombatAction {}
  class OffsetAction extends CombatAction {}
  class SelfAction extends CombatAction {
    IsWide() { return true; }
    GetEffectiveDistance() { return 0; }
  }

  const HITBOX_CLASSES = {
    AttackAction, DashAction, ProjectileAction, ThrowAction,
    AreaAction, WaveMotionAction, OffsetAction, SelfAction
  };

  function criarCombatAction(ficha, idSkill) {
    const Tipo = HITBOX_CLASSES[String(ficha && ficha.hitboxType)] || AttackAction;
    return new Tipo(ficha || {}, idSkill);
  }

  if (typeof window !== 'undefined') {
    window.CombatAction = CombatAction;
    window.AttackAction = AttackAction;
    window.DashAction = DashAction;
    window.ProjectileAction = ProjectileAction;
    window.ThrowAction = ThrowAction;
    window.AreaAction = AreaAction;
    window.WaveMotionAction = WaveMotionAction;
    window.OffsetAction = OffsetAction;
    window.SelfAction = SelfAction;
    window.Alignment = Alignment;
    window.criarCombatAction = criarCombatAction;
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { CombatAction, AttackAction, DashAction, ProjectileAction, ThrowAction, AreaAction, WaveMotionAction, OffsetAction, SelfAction, criarCombatAction, Alignment };
  }
})();
