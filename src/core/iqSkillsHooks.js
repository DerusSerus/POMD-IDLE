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

  function pendencias() {
    const dados = (typeof window !== 'undefined' && window.IQ_EXPLORERS) || null;
    const skills = (dados && Array.isArray(dados.skills)) ? dados.skills : [];
    return Object.freeze(skills.filter(skill => skill && skill.hookPendente === true)
      .map(skill => Object.freeze({
        id: String(skill.id || ''),
        nome: String(skill.nome || ''),
        preRequisito: String(skill.preRequisito || '')
      })));
  }

  function registrar(idSkill, evento, fn) {
    const id = String(idSkill || '');
    if (!id || typeof fn !== 'function' || registradas[id]) return;
    // Skills sem evento equivalente no motor nao recebem comportamento inventado.
    if (pendentes().includes(id)) return;
    const eventos = Array.isArray(evento) ? evento.slice() : [String(evento || '')];
    registradas[id] = {
      evento: Array.isArray(evento) ? evento.slice() : String(evento || ''),
      eventos,
      fn
    };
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
      if (!registro.eventos.includes(alvo) || !ids.has(id)) continue;
      try { registro.fn(ator, contexto, alvo); }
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
  // Erro de ataque eleva Ataque e Ataque Especial somente no proximo turno.
  // O contador vale dois turnos: o do erro e o seguinte (inicioTurno decrementa).
  registrar('practice_swinger', ['erroAtaque', 'inicioTurno', 'estagio'], (ator, ctx, evento) => {
    if (!ator || !ctx) return;
    if (evento === 'erroAtaque') {
      ator._iqPracticeSwingerTurnos = 2;
      return;
    }
    if (evento === 'inicioTurno') {
      if (Number(ator._iqPracticeSwingerTurnos) > 0) ator._iqPracticeSwingerTurnos -= 1;
      return;
    }
    if (evento !== 'estagio' || !Array.isArray(ctx.deltas)) return;
    if (!(Number(ator._iqPracticeSwingerTurnos) > 0)) return;
    if (ctx.stat === 'atk') ctx.deltas.push({ stat: 'atk', delta: 1 });
    else if (ctx.stat === 'spAtk') ctx.deltas.push({ stat: 'spAtk', delta: 1 });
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

  // Itens, fome, dinheiro e loja: fatores reaproveitados do proprio motor
  // (1.5/0.5 da eficacia, 2 da cura/regeneracao e 25% da economia de PP).
  registrar('coin_watcher', 'coletarMoeda', (ator, ctx) => {
    if (!ctx || !Number.isFinite(Number(ctx.quantidade))) return;
    const atual = Number(ctx.quantidade);
    if (atual <= 0) return;
    ctx.quantidade = Math.max(atual + 1, Math.floor(atual * 1.5));
  });
  registrar('survivalist', 'consumirBelly', (ator, ctx) => {
    if (!ctx) return;
    const atual = Number(ctx.quantidade) || 0;
    if (atual > 0) ctx.quantidade = atual + 1;
    if (String(ctx.id || '') === 'food_grimy') ctx.resistirGrimy = true;
  });
  registrar('energy_saver', 'tickFome', (ator, ctx) => {
    if (!ctx || !Number.isFinite(Number(ctx.quantidade))) return;
    const atual = Number(ctx.quantidade);
    if (atual < 0) ctx.quantidade = Math.ceil(atual * 0.5);
  });
  registrar('nature_gifter', 'efeitoItem', (ator, ctx) => {
    if (!ctx || !Array.isArray(ctx.alvos)) return;
    const lider = (typeof window !== 'undefined' && window.obterAtorControlado)
      ? window.obterAtorControlado() || window.player : window.player;
    if (!ator || ator !== lider) return;
    if (!/^(seed_|berry_)/.test(String(ctx.id || ''))) return;
    const aliados = (typeof window !== 'undefined' && Array.isArray(window.listaAliados))
      ? window.listaAliados : [];
    for (const aliado of aliados) {
      if (aliado && !aliado.estaMorrendo && !ctx.alvos.includes(aliado)) ctx.alvos.push(aliado);
    }
  });
  registrar('haggler', 'precoLoja', (ator, ctx) => {
    if (!ctx || !Number.isFinite(Number(ctx.preco))) return;
    const atual = Number(ctx.preco);
    if (atual <= 0) return;
    ctx.preco = ctx.operacao === 'vender' ? Math.ceil(atual * 1.25) : Math.floor(atual * 0.75);
  });
  registrar('power_pitcher', 'danoArremesso', (ator, ctx) => {
    if (!ctx || !Number.isFinite(Number(ctx.dano))) return;
    ctx.dano = Math.max(1, Math.floor(Number(ctx.dano) * 2));
  });
  registrar('pierce_hurler', 'trajetoriaArremesso', (ator, ctx) => {
    if (!ctx) return;
    ctx.pararParede = false;
    ctx.pararAtor = false;
  });

  // Terreno, armadilhas e trajetoria: a passabilidade ja e binaria no motor
  // (isChao), entao as skills so ajustam o contexto antes da decisao.
  registrar('lava_evader', 'terrenoPassagem', (ator, ctx) => {
    if (!ctx || String(ctx.tipo || '') !== 'lava') return;
    ctx.podePassar = false;
  });
  registrar('all_terrain_hiker', 'terrenoPassagem', (ator, ctx) => {
    const tipo = String((ctx && ctx.tipo) || '');
    if (['water', 'water_poison', 'lava', 'pit'].includes(tipo)) ctx.podePassar = true;
  });
  registrar('absolute_mover', 'terrenoPassagem', (ator, ctx) => {
    const tipo = String((ctx && ctx.tipo) || '');
    if (tipo === 'wall' || ['water', 'water_poison', 'lava', 'pit'].includes(tipo)) ctx.podePassar = true;
  });
  registrar('trap_avoider', 'evitarArmadilha', (ator, ctx) => {
    if (!ctx || !ctx.armadilha || ctx.armadilha.revelada !== true) return;
    ctx.permitido = false;
  });
  registrar('trap_seer', 'pisarArmadilha', (ator, ctx) => {
    if (!ctx || !ctx.armadilha || ctx.armadilha.revelada === true) return;
    ctx.ignorar = true;
    ctx.revelar = true;
  });
  registrar('trap_buster', 'pisarArmadilha', (ator, ctx) => {
    if (!ctx) return;
    // "May remove": reaproveita os 25% ja usados pela economia de PP do motor.
    if (Math.random() < 0.25) ctx.remover = true;
  });
  registrar('course_checker', 'trajetoriaAtaque', (ator, ctx) => {
    if (!ctx || !ctx.obstaculo || ctx.ignorarAliados) return;
    ctx.bloquear = true;
  });
  registrar('gap_prober', 'trajetoriaAtaque', (ator, ctx) => {
    if (!ctx || !ctx.obstaculo || ctx.obstaculo.tipo !== 'aliado') return;
    ctx.ignorarAliados = true;
    ctx.bloquear = false;
  });
  registrar('fast_friend', 'taxaRecrutamento', (ator, ctx) => {
    if (!ctx || !Number.isFinite(Number(ctx.taxa))) return;
    ctx.taxa = Math.floor(Number(ctx.taxa) * 1.5);
  });
  registrar('brick_tough', 'vidaMaxima', (ator, ctx) => {
    if (!ctx || !Number.isFinite(Number(ctx.extra))) return;
    // +4 e o mesmo ganho permanente de HP por nivel em player.js/entidades.js.
    ctx.extra = Number(ctx.extra) + 4;
  });
  registrar('exp_elite', 'expAbate', (ator, ctx) => {
    if (!ctx || !Number.isFinite(Number(ctx.quantidade))) return;
    ctx.quantidade = Math.floor(Number(ctx.quantidade) * 1.5);
  });
  registrar('cheerleader', 'abateInimigo', (ator, ctx) => {
    if (!ctx || !Array.isArray(ctx.aliados) || !Array.isArray(ctx.buffs)) return;
    for (const aliado of ctx.aliados) {
      if (!aliado || aliado.estaMorrendo || aliado === ator) continue;
      ctx.buffs.push({ alvo: aliado, stat: 'atk', delta: 1 });
      ctx.buffs.push({ alvo: aliado, stat: 'spAtk', delta: 1 });
    }
  });
  registrar('nontraitor', 'alvoTraicao', (ator, ctx) => {
    if (!ctx) return;
    const status = String((ator && ator.statusAtual) || '').toLowerCase();
    if (status === 'confuse' || status === 'cowering') ctx.bloquearAliados = true;
  });

  // Novo andar e velocidade: traducao direta para os eventos que o motor ja tem.
  registrar('acute_sniffer', 'novoAndar', (ator, ctx) => {
    if (!ctx) return;
    ctx.revelarItens = true;
  });
  registrar('deep_breather', 'novoAndar', (ator, ctx) => {
    if (!ctx) return;
    // "Slightly": +1 PP por skill, a menor recuperacao existente no motor.
    ctx.restaurarPP = 1;
  });
  registrar('stair_sensor', 'novoAndar', (ator, ctx) => {
    if (!ctx) return;
    ctx.revelarEscada = true;
  });
  registrar('map_surveyor', 'novoAndar', (ator, ctx) => {
    if (!ctx) return;
    ctx.revelarMapa = true;
  });
  registrar('time_tripper', 'estagio', (ator, ctx) => {
    if (!ctx || !Array.isArray(ctx.deltas)) return;
    ctx.deltas.push({ stat: 'spd', delta: 1 });
  });

  const api = { registrar, aplicar, registradas, pendencias };
  Object.defineProperty(api, 'pendentes', { enumerable: true, get: pendentes });
  window.iqSkillsHooks = api;
})();
