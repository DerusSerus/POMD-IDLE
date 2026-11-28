// Fila de ataques diferidos do PMDO (FutureAttackEvent).
// Canonico: o dano e congelado no momento do agendamento e aplicado no proximo
// turno do alvo. Aqui o HP congelado e um numero, sem HPState serializavel.
class FutureAttackManager {
  constructor() {
    this._pendentes = [];
  }

  agendar(ctx, ev) {
    const alvo = ctx && ctx.alvo;
    const bruto = ctx && (ctx.dano != null ? ctx.dano : ctx.danoTotal);
    const dano = Number(bruto);
    if (!alvo || !Number.isFinite(dano) || dano <= 0) return null;
    const rodada = (window.turnos && Number(window.turnos.numeroRodada)) || 0;
    const entrada = {
      alvo,
      atacante: (ctx && ctx.atacante) || null,
      dano,
      skillId: (ctx && ctx.skillId != null) ? ctx.skillId : null,
      rodadaExecucao: rodada + 1,
      executado: false
    };
    this._pendentes.push(entrada);
    return entrada;
  }

  listarPendentes() {
    return this._pendentes.slice();
  }

  processarInicioDeTurno(ator) {
    if (!ator) return;
    for (const entrada of this._pendentes) {
      if (entrada.executado || entrada.alvo !== ator) continue;
      if (entrada.alvo.dead || entrada.alvo.estaMorrendo) continue;
      entrada.executado = true;
      const hp = Number.isFinite(Number(entrada.alvo.hpAtual)) ? Number(entrada.alvo.hpAtual) : 0;
      const hpFinal = Math.max(0, hp - entrada.dano);
      if (typeof entrada.alvo._setHP === 'function') entrada.alvo._setHP(hpFinal);
      else entrada.alvo.hpAtual = hpFinal;
      try {
        window.hud?.enviarMensagemLog(`<b>${entrada.alvo.nome || 'Alvo'}</b> sofre o ataque diferido de ${entrada.dano} pontos.`);
      } catch (_) { /* silencioso em headless */ }
    }
    this._pendentes = this._pendentes.filter(e => !e.executado);
  }

  limpar() {
    this._pendentes = [];
  }
}

window.futureAttacks = new FutureAttackManager();
