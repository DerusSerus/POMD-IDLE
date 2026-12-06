// Fome passiva canonica do PMDO (Data/Universal.json + SingleCharEvent.cs:NaturalHungerEvent).
// LeaderHungerRate = 80 sobre Denominator = 1000 por rodada de mapa:
// consome 0,08 ponto de barriga por rodada (1 ponto inteiro a cada 12,5 rodadas;
// 100 pontos duram exatos 1250 turnos), acumulando o resto em fullnessRemainder.
// Party/Guests/Enemy/Ally tem taxa 0 em Universal.json.
(function () {
  'use strict';

  const MAX_FOME = 100;
  const TAXA_LIDER = 80;
  const DENOMINADOR_FOME = 1000;
  const CUSTO_POR_RODADA = -(TAXA_LIDER / DENOMINADOR_FOME);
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

  function estaFaminto(ator) {
    if (!ator || typeof ator !== 'object') return false;
    const temValor = Number.isFinite(Number(ator.belly)) || Number.isFinite(Number(ator.barriga));
    if (!temValor) return false;
    return lerAtual(ator) <= 0;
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

    // Ao recuperar barriga acima dos limites, libera futuros avisos quando voltar a cair.
    if (passo > 0) {
      const registro = avisosEmitidos.get(ator);
      if (registro) {
        for (const limite of LIMITES_AVISO) {
          if (final > limite) registro.delete(limite);
        }
      }
    }

    if (passo < 0) {
      let registro = avisosEmitidos.get(ator);
      if (!registro) { registro = new Set(); avisosEmitidos.set(ator, registro); }
      for (const limite of LIMITES_AVISO) {
        if (anterior <= limite || final > limite || registro.has(limite)) continue;
        registro.add(limite);
        const nome = ator.nome || 'Pokemon';
        try {
          const msg = limite === 0
            ? `${nome} esta morrendo de fome! A barriga chegou a 0.`
            : `${nome} esta com a barriga em ${limite}.`;
          window.hud?.enviarMensagemLog(msg);
        } catch (_) { /* silencioso em headless */ }
      }
    }
    return final;
  }

  function tickRodada(ator, opcoes = {}) {
    if (!ator || typeof ator !== 'object') return 0;
    // Canonico (Universal.json): apenas o lider gasta barriga passivamente por rodada.
    if (opcoes.apenasLider && typeof window !== 'undefined' && window.player && ator !== window.player) {
      return lerAtual(ator);
    }
    let taxa = -TAXA_LIDER;
    // IQ Skills: energy_saver reduz a drenagem passiva da barriga (ex.: -80 -> -40).
    if (typeof window !== 'undefined' && window.iqSkillsHooks
      && typeof window.iqSkillsHooks.aplicar === 'function') {
      const ctx = { quantidade: taxa, denominador: DENOMINADOR_FOME };
      window.iqSkillsHooks.aplicar('tickFome', ator, ctx);
      taxa = Number.isFinite(Number(ctx.quantidade)) ? Number(ctx.quantidade) : taxa;
    }
    const residual = Math.max(0, Math.round(-taxa));
    if (residual <= 0) return lerAtual(ator);

    const anterior = lerAtual(ator);
    if (anterior <= 0) {
      ator.belly = 0;
      ator.barriga = 0;
      return 0;
    }

    const restoAnterior = Math.max(0, Math.trunc(Number(ator.fullnessRemainder) || 0));
    const acumulado = restoAnterior + residual;
    const pontosGastos = Math.floor(acumulado / DENOMINADOR_FOME);
    ator.fullnessRemainder = acumulado % DENOMINADOR_FOME;

    if (pontosGastos > 0) {
      return aplicar(ator, -pontosGastos, { semHook: true });
    }
    ator.belly = anterior;
    ator.barriga = anterior;
    return anterior;
  }

  function listarAvisos(ator) {
    if (ator) return Array.from(avisosEmitidos.get(ator) || []);
    const todos = new Set();
    for (const registro of avisosEmitidos.values()) {
      for (const limite of registro) todos.add(limite);
    }
    return Array.from(todos).sort((a, b) => b - a);
  }

  // Consome fracao de fome na escala canonica base 1000 (ex.: wall.json TeamHungerEvent = 800)
  function consumirFracao(ator, unidades) {
    if (!ator || typeof ator !== 'object') return 0;
    const u = Math.max(0, Math.round(Number(unidades) || 0));
    if (u <= 0) return lerAtual(ator);
    const anterior = lerAtual(ator);
    if (anterior <= 0) {
      ator.belly = 0;
      ator.barriga = 0;
      return 0;
    }
    const restoAnterior = Math.max(0, Math.trunc(Number(ator.fullnessRemainder) || 0));
    const acumulado = restoAnterior + u;
    const pontosGastos = Math.floor(acumulado / DENOMINADOR_FOME);
    ator.fullnessRemainder = acumulado % DENOMINADOR_FOME;
    if (pontosGastos > 0) return aplicar(ator, -pontosGastos, { semHook: true });
    return anterior;
  }

  function limpar() {
    avisosEmitidos.clear();
  }

  window.fome = {
    aplicar,
    consumirFracao,
    tickRodada,
    estaFaminto,
    lerAtual,
    listarAvisos,
    limpar,
    MAX_FOME,
    TAXA_LIDER,
    DENOMINADOR_FOME,
    CUSTO_POR_RODADA
  };
})();
