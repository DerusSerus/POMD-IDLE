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

  // Combate: todos os efeitos abaixo reaproveitam valores já presentes no motor
  // (+1 estagio, critBoost +1, escala 1.5/2.25/0.25 e 25% de economia de PP).
  registrar('sharpshooter', 'calcularCritico', (ator, ctx) => {
    if (ctx) ctx.critBoost = (Number(ctx.critBoost) || 0) + 1;
  });
  registrar('type_advantage_master', 'calcularCritico', (ator, ctx) => {
    if (ctx && Number(ctx.eficacia) > 1) ctx.critBoost = (Number(ctx.critBoost) || 0) + 1;
  });
  registrar('critical_dodger', 'calcularCritico', (ator, ctx) => {
    if (ctx && ctx.alvo === ator) { ctx.critico = false; ctx.bloquear = true; }
  });
  registrar('erratic_player', 'eficacia', (ator, ctx) => {
    if (!ctx || ctx.aplicado || !Number.isFinite(Number(ctx.valor))) return;
    const valor = Number(ctx.valor);
    if (valor === 1.5) ctx.valor = 2.25;
    else if (valor === 0.5) ctx.valor = 0.25;
    ctx.aplicado = true;
  });
  registrar('concentrator', 'estagio', (ator, ctx) => {
    if (!ctx || ctx.stat !== 'acc' && ctx.stat !== 'eva') return;
    ctx.deltas.push({ stat: ctx.stat, delta: ctx.stat === 'acc' ? 1 : -1 });
  });
  registrar('quick_dodger', 'estagio', (ator, ctx) => {
    if (ctx && ctx.stat === 'eva') ctx.deltas.push({ stat: 'eva', delta: 1 });
  });
  registrar('clutch_performer', 'estagio', (ator, ctx) => {
    if (!ctx || ctx.stat !== 'eva') return;
    const max = (ator && typeof ator.obterVidaMaxima === 'function') ? ator.obterVidaMaxima() : 1;
    const atual = ator && Number.isFinite(Number(ator.hpAtual)) ? Number(ator.hpAtual) : max;
    if (Math.max(0, atual) / Math.max(1, max) <= 0.25) ctx.deltas.push({ stat: 'eva', delta: 2 });
  });
  registrar('aggressor', 'estagio', (ator, ctx) => {
    if (!ctx) return;
    const mods = { atk: 1, spAtk: 1, def: -1, spDef: -1 };
    if (mods[ctx.stat] !== undefined) ctx.deltas.push({ stat: ctx.stat, delta: mods[ctx.stat] });
  });
  registrar('defender', 'estagio', (ator, ctx) => {
    if (!ctx) return;
    const mods = { atk: -1, spAtk: -1, def: 1, spDef: 1 };
    if (mods[ctx.stat] !== undefined) ctx.deltas.push({ stat: ctx.stat, delta: mods[ctx.stat] });
  });
  registrar('sure_hit_attacker', 'precisao', (ator, ctx) => {
    if (ctx && Number(ctx.idSkill) < 0) ctx.h = 101;
  });
  registrar('wary_fighter', 'erroAtaque', (ator, ctx) => {
    if (!ctx || !ator || typeof ator.moverPara !== 'function' || !ctx.alvo) return;
    const dx = Math.sign((Number(ator.gridX) || 0) - (Number(ctx.alvo.gridX) || 0));
    const dy = Math.sign((Number(ator.gridY) || 0) - (Number(ctx.alvo.gridY) || 0));
    const passoX = dx || (dy ? 0 : -1);
    ator.moverPara((Number(ator.gridX) || 0) + passoX, (Number(ator.gridY) || 0) + dy,
      { forcar: true, semOnWalk: true });
  });
  registrar('pp_saver', 'custoPP', (ator, ctx) => {
    if (ctx && Math.random() < 0.25) ctx.quantidade = 0;
  });
  registrar('no_charger', 'custoPP', (ator, ctx) => {
    if (!ctx) return;
    if (ctx.ehCarga) {
      ctx.quantidade = (Number(ctx.quantidade) || 0) + 1;
      ctx.ignorarCarga = true;
    }
  });
  registrar('multitalent', 'slotSkill', (ator, ctx) => {
    if (ctx && Number.isFinite(Number(ctx.maxCharges))) ctx.maxCharges = Number(ctx.maxCharges) + 1;
  });
  registrar('exclusive_move_user', 'candidatosAtaque', (ator, ctx) => {
    if (!ctx || !Array.isArray(ctx.candidatos)) return;
    ctx.candidatos = ctx.candidatos.filter(c => {
      if (!c || c.basico) return false;
      const slot = (typeof window !== 'undefined' && window.skillSchema && window.skillSchema.obterSlotSkill)
        ? window.skillSchema.obterSlotSkill(ator, c.id) : null;
      return !(slot && slot.maxCharges > 0 && Number(slot.charges) <= 0);
    });
  });
  registrar('bodyguard', 'redirecionarAlvo', (ator, ctx) => {
    if (!ctx || !ctx.alvo || ctx.alvo.ehInimigo || ator.ehInimigo) return;
    const dist = Math.max(Math.abs((Number(ator.gridX) || 0) - (Number(ctx.alvo.gridX) || 0)),
      Math.abs((Number(ator.gridY) || 0) - (Number(ctx.alvo.gridY) || 0)));
    if (dist !== 1) return;
    const max = (ator && typeof ator.obterVidaMaxima === 'function') ? ator.obterVidaMaxima() : 1;
    const atual = Number.isFinite(Number(ator.hpAtual)) ? Number(ator.hpAtual) : max;
    if (Math.max(0, atual) / Math.max(1, max) <= 0.25) ctx.alvo = ator;
  });

  const api = { registrar, aplicar, registradas };
  Object.defineProperty(api, 'pendentes', { enumerable: true, get: pendentes });
  window.iqSkillsHooks = api;
})();
