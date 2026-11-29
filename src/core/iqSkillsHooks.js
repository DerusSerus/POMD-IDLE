// Registrador central dos hooks de IQ Skills classicas (Explorers/Sky).
// Fonte externa classica (Bulbapedia/Serebii), nao dado nativo do PMDO.
// So executa a funcao quando o ator tem a skill desbloqueada pelo IQ.
(function () {
  'use strict';

  const registradas = Object.create(null);

  function pendentes() {
    const dados = (typeof window !== 'undefined' && window.IQ_EXPLORERS) || null;
    const skills = (dados && Array.isArray(dados.skills)) ? dados.skills : [];
    return Object.freeze(skills.filter(skill => skill.hookPendente === true).map(skill => skill.id));
  }

  function registrar(idSkill, evento, fn) {
    const id = String(idSkill || '');
    if (!id || typeof fn !== 'function' || registradas[id]) return;
    // Skills sem evento equivalente no motor nao recebem comportamento inventado.
    if (pendentes().includes(id)) return;
    registradas[id] = { evento: String(evento || ''), fn };
  }

  function aplicar(evento, ator, contexto) {
    if (!ator || typeof window === 'undefined' || !window.iqExplorers) return;
    const alvo = String(evento || '');
    let desbloqueadas = [];
    try {
      desbloqueadas = window.iqExplorers.skillsIqPara(ator.nome, ator.iq || 0) || [];
    } catch (_) {
      return;
    }
    const ids = new Set(desbloqueadas.map(skill => skill.id));
    for (const id of Object.keys(registradas)) {
      const registro = registradas[id];
      if (registro.evento !== alvo || !ids.has(id)) continue;
      try { registro.fn(ator, contexto); }
      catch (erro) {
        if (typeof console !== 'undefined' && console.warn) {
          console.warn('[IQ] falha no hook ' + id + ': ' + (erro && erro.message ? erro.message : erro));
        }
      }
    }
  }

  // Status, cura e regeneracao: so delega para mecanicos que o motor ja tem.
  // Os fatores de cura (2) e regeneracao (1/16) ja existem em statusEngine/regen.
  registrar('status_checker', 'antesStatus', (ator, ctx) => {
    if (ctx && ctx.id && ctx.id === ator.statusAtual) ctx.bloquear = 'status_checker';
  });
  registrar('nonsleeper', 'antesStatus', (ator, ctx) => {
    if (ctx && (ctx.id === 'sleep' || ctx.id === 'yawning')) ctx.bloquear = 'nonsleeper';
  });
  registrar('self_curer', 'tickStatus', (ator, ctx) => {
    if (ator.statusAtual && ctx && typeof ctx.removerStatus === 'function') ctx.removerStatus(ator.statusAtual);
  });
  registrar('counter_basher', 'inicioTurno', (ator, ctx) => {
    if (ctx && typeof ctx.aplicarStatus === 'function' && !(ator.volateis && ator.volateis.counter)) {
      ctx.aplicarStatus('counter');
    }
  });
  registrar('counter_hitter', 'inicioTurno', (ator, ctx) => {
    if (ctx && typeof ctx.aplicarStatus === 'function' && !(ator.volateis && ator.volateis.mini_counter)) {
      ctx.aplicarStatus('mini_counter');
    }
  });
  registrar('wise_healer', 'ajustarCura', (ator, ctx) => {
    // A skill clássica vale para cura por golpe/item, nao para regeneracao natural.
    if (ctx && ctx.origem !== 'regen' && Number.isFinite(Number(ctx.quantidade))) {
      ctx.quantidade = Math.floor(Number(ctx.quantidade) * 2);
    }
  });
  registrar('quick_healer', 'regenNatural', (ator, ctx) => {
    if (ctx && Number.isFinite(Number(ctx.quantidade))) {
      ctx.quantidade = Math.floor(Number(ctx.quantidade) * 2);
    }
  });

  // IA: so reordena criterios que o motor ja calcula (HP, efetividade, EXP,
  // valor do golpe e flags canonicas de tatica).
  registrar('dedicated_traveler', 'valorAcao', (ator, ctx) => {
    if (ctx && Number.isFinite(Number(ctx.valor))) ctx.valor = Math.floor(Number(ctx.valor) / 2);
  });
  registrar('efficiency_expert', 'pontuarAlvo', (ator, ctx) => {
    if (ctx && Number.isFinite(Number(ctx.hpFrac))) {
      ctx.criterios.push({ chave: 'menorHp', valor: -Number(ctx.hpFrac) });
    }
  });
  registrar('weak_type_picker', 'pontuarAlvo', (ator, ctx) => {
    if (ctx && Number.isFinite(Number(ctx.efetividade))) {
      ctx.criterios.push({ chave: 'tipoFraco', valor: Number(ctx.efetividade) });
    }
  });
  registrar('exp_go_getter', 'pontuarAlvo', (ator, ctx) => {
    if (ctx && Number.isFinite(Number(ctx.expYield))) {
      ctx.criterios.push({ chave: 'maisExp', valor: Number(ctx.expYield) });
    }
  });
  registrar('item_master', 'flagsIA', (ator, ctx) => {
    const bit = (typeof window !== 'undefined' && window.AIFlags) ? window.AIFlags.ItemMaster : 0;
    if (ctx && bit) ctx.flags = (Number(ctx.flags) || 0) | bit;
  });

  const api = { registrar, aplicar, registradas };
  Object.defineProperty(api, 'pendentes', { enumerable: true, get: pendentes });
  window.iqSkillsHooks = api;
})();
