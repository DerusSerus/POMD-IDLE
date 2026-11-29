// Fome passiva do PMDO, convertida para a escala 0..100 do POMD IDLE.
// DataInfo.cs:64-65 usa Fullness=80 sobre MaxFullness=1000 por rodada de mapa,
// o que corresponde a -8 pontos por rodada nesta escala.
(function () {
  'use strict';

  const MAX_FOME = 100;
  const CUSTO_POR_RODADA = -8;
  const LIMITES_AVISO = [20, 10, 0];
  const avisosEmitidos = new Map();

  function clamp(v) {
    return Math.max(0, Math.min(MAX_FOME, v));
  }

  function lerAtual(ator) {
    if (!ator || typeof ator !== 'object') return 0;
    let bruto = Number(ator.belly);
    if (!Number.isFinite(bruto)) bruto = Number(ator.barriga);
    if (!Number.isFinite(bruto)) bruto = MAX_FOME;
    return clamp(bruto);
  }

  function aplicar(ator, delta, opcoes = {}) {
    if (!ator || typeof ator !== 'object') return 0;
    const anterior = lerAtual(ator);
    const d = Number(delta);
    let passo = Number.isFinite(d) ? d : 0;
    // IQ Skills: ganho extra de barriga ao comer (survivalist).
    if (passo > 0 && !opcoes.semHook && typeof window !== 'undefined'
      && window.iqSkillsHooks && typeof window.iqSkillsHooks.aplicar === 'function') {
      const ctx = { quantidade: passo, id: String(opcoes.id || '') };
      window.iqSkillsHooks.aplicar('consumirBelly', ator, ctx);
      passo = Math.max(0, Number(ctx.quantidade) || 0);
    }
    const final = clamp(anterior + passo);
    ator.belly = final;
    ator.barriga = final;

    if (passo < 0) {
      let registro = avisosEmitidos.get(ator);
      if (!registro) { registro = new Set(); avisosEmitidos.set(ator, registro); }
      for (const limite of LIMITES_AVISO) {
        if (anterior <= limite || final > limite || registro.has(limite)) continue;
        registro.add(limite);
        const nome = ator.nome || 'Pokemon';
        try {
          window.hud?.enviarMensagemLog(`${nome} esta com a barriga em ${limite}.`);
        } catch (_) { /* silencioso em headless */ }
      }
    }
    return final;
  }

  function tickRodada(ator) {
    let quantidade = CUSTO_POR_RODADA;
    // IQ Skills: energy_saver reduz a drenagem passiva da barriga.
    if (typeof window !== 'undefined' && window.iqSkillsHooks
      && typeof window.iqSkillsHooks.aplicar === 'function') {
      const ctx = { quantidade };
      window.iqSkillsHooks.aplicar('tickFome', ator, ctx);
      quantidade = Number.isFinite(Number(ctx.quantidade)) ? Number(ctx.quantidade) : quantidade;
    }
    return aplicar(ator, quantidade, { semHook: true });
  }

  function listarAvisos(ator) {
    if (ator) return Array.from(avisosEmitidos.get(ator) || []);
    const todos = new Set();
    for (const registro of avisosEmitidos.values()) {
      for (const limite of registro) todos.add(limite);
    }
    return Array.from(todos).sort((a, b) => b - a);
  }

  function limpar() {
    avisosEmitidos.clear();
  }

  window.fome = { aplicar, tickRodada, listarAvisos, limpar, MAX_FOME, CUSTO_POR_RODADA };
})();
