// Testes das armadilhas canonicas do POMD Idle.
// Uso: node tools/test_traps.js [dados|fx|zonas|loader|geracao|ciclo|efeitos1|efeitos2|audio|final|todas]
const assert = require('assert');
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const parte = process.argv[2] || 'todas';

function carregar(arquivo, chave) {
  const w = {};
  new Function('window', fs.readFileSync(path.join(__dirname, '..', arquivo), 'utf8'))(w);
  return w[chave];
}

// Cada parte tem seu proprio contador, sem duplicar a logica de assercao.
function criarChecador() {
  let total = 0;
  const checar = (condicao, mensagem) => {
    assert.ok(condicao, mensagem);
    total++;
  };
  return { checar, total: () => total };
}

const TRAPS_DATA = carregar('data/traps_data.js', 'TRAPS_DATA');
const TRAPS_FX = carregar('data/trap_fx_data.js', 'TRAPS_FX');

const IDS_TRAP = [
  'trap_apple', 'trap_chestnut', 'trap_discord', 'trap_emera_crush',
  'trap_emera_swap', 'trap_explosion', 'trap_grimy', 'trap_grudge',
  'trap_gust', 'trap_hunger', 'trap_mud', 'trap_pitfall', 'trap_poison',
  'trap_pokemon', 'trap_pp_leech', 'trap_seal', 'trap_self_destruct',
  'trap_slow', 'trap_slumber', 'trap_spikes', 'trap_spin',
  'trap_stealth_rock', 'trap_sticky', 'trap_summon', 'trap_toxic_spikes',
  'trap_trigger', 'trap_trip', 'trap_warp'
];
const IDS_ORFAOS = [
  'trap_pokemon', 'trap_pitfall', 'trap_discord',
  'trap_emera_swap', 'trap_emera_crush'
];

function testarFx() {
  const { checar, total } = criarChecador();

  checar(Object.keys(TRAPS_FX).length === 29, 'TRAPS_FX deve ter 29 entradas');
  checar(
    Object.prototype.hasOwnProperty.call(TRAPS_FX, 'trap_grudge'),
    'TRAPS_FX.trap_grudge deve existir'
  );
  checar(
    TRAPS_FX.trap_explosion.explosion.range === 2,
    'TRAPS_FX.trap_explosion.explosion.range deve ser 2'
  );
  checar(
    Object.values(TRAPS_FX).every((fx) =>
      !(fx.emitter == null && fx.actionFx == null && fx.explosion == null)),
    'todas as entradas devem ter ao menos um efeito visual'
  );

  console.log('fx: ' + total() + ' asserções OK');
}

function testarZonas() {
  const { checar, total } = criarChecador();
  const exportacao = require(path.join(__dirname, '..', 'data', 'zone_traps.json'));
  const zonas = exportacao.zonas || [];
  const passos = zonas.flatMap((zona) => zona.armadilhas || []);

  checar(zonas.length === 50, 'zone_traps.json deve ter 50 zonas');
  checar(passos.length > 0, 'pelo menos uma zona deve ter armadilhas');
  checar(
    passos.every((passo) => (passo.pool || []).every((item) =>
      String(item.id).startsWith('trap_') || item.id === 'tile_wonder')),
    'todo id do pool deve ser trap_* ou tile_wonder'
  );
  checar(
    passos.every((passo) => {
      const min = Number(passo.min);
      const max = Number(passo.max);
      return Number.isInteger(min) && Number.isInteger(max) && min >= 0 && max >= min;
    }),
    'min e max devem ser inteiros nao negativos com max >= min'
  );
  const ambush = zonas.find((zona) => zona.id === 'ambush_forest');
  checar(
    Boolean(ambush && (ambush.armadilhas || []).some((passo) =>
      passo.modo === 'spaced' && (passo.pool || []).some((item) =>
        item.id === 'tile_wonder' && item.revealed === true))),
    'ambush_forest deve ter passo spaced com tile_wonder revealed'
  );

  console.log('zonas: ' + total() + ' asserções OK');
}

function testarDados() {
  const { checar, total } = criarChecador();

  const traps = TRAPS_DATA.traps;
  checar(Object.keys(traps).length === 29, 'TRAPS_DATA deve ter 29 entradas');
  checar(
    [...IDS_TRAP, 'tile_wonder'].every((id) => Object.prototype.hasOwnProperty.call(traps, id)),
    'devem estar presentes os 28 trap_* e tile_wonder'
  );
  checar(traps.trap_trip.raio === 4, 'trap_trip.raio deve ser 4');
  checar(traps.trap_explosion.oneTime === false, 'trap_explosion.oneTime deve ser false');
  checar(traps.trap_explosion.explosion.range === 2, 'trap_explosion.explosion.range deve ser 2');
  checar(
    traps.trap_self_destruct.oneTime === true && traps.trap_self_destruct.raio === 1,
    'trap_self_destruct deve ser oneTime com raio 1'
  );
  checar(
    traps.trap_spikes.efeitos.some((ev) => ev.evento === 'IndirectDamageEvent' && ev.hpFraction === 8),
    'trap_spikes deve causar IndirectDamageEvent com hpFraction 8'
  );
  checar(
    IDS_ORFAOS.every((id) => traps[id].spawn === false && traps[id].efeitos.length === 0),
    'as 5 orfas nao devem ter spawn nem efeitos'
  );
  checar(traps.trap_poison.sprite === 'Trap_Poison', 'trap_poison.sprite deve ser Trap_Poison');
  checar(
    ['trap_apple', 'trap_grimy', 'trap_trip', 'trap_sticky'].every((id) =>
      traps[id].efeitos.some((ev) => ev.priorityItem === 'seed_decoy')),
    'PriorityItem seed_decoy deve ser preservado nos eventos de item'
  );
  checar(
    Object.entries({
      atkStat: 'mod_attack',
      defStat: 'mod_defense',
      spAtkStat: 'mod_special_attack',
      spDefStat: 'mod_special_defense'
    }).every(([chave, valor]) =>
      traps.trap_mud.efeitos.some((ev) => ev[chave] === valor)),
    'os quatro nomes de stat de trap_mud devem ser preservados'
  );
  checar(
    ['trap_pp_leech', 'trap_seal'].every((id) =>
      traps[id].efeitos.some((ev) => ev.lastSlotStatusId === 'last_used_move_slot')),
    'LastSlotStatusID deve ser preservado nos eventos de PP e disable'
  );

  console.log('dados: ' + total() + ' asserções OK');
}

function mapaDeTeste(salas, ehChao) {
  const armadilhas = new Map();
  const chave = (x, y) => x + ',' + y;
  return {
    linhasGrid: 22,
    colunasGrid: 22,
    armadilhas,
    mapaAtual: {
      salas: salas || [{ x: 1, y: 1, w: 20, h: 20 }],
      spawnLider: null
    },
    isChao: ehChao || (() => true),
    ehEscada: () => false,
    obterArmadilha: (x, y) => armadilhas.get(chave(x, y)) || null,
    definirArmadilha(x, y, id) {
      if (armadilhas.has(chave(x, y))) return false;
      armadilhas.set(chave(x, y), { x, y, id, revelada: false });
      return true;
    }
  };
}

function testarGeracao() {
  const { checar, total } = criarChecador();
  const w = { TRAPS_DATA };
  new Function('window', fs.readFileSync(
    path.join(__dirname, '..', 'src', 'world', 'trapEngine.js'), 'utf8'))(w);
  const engine = w.trapEngine;

  checar(Object.keys(engine.TIPOS).length === 29, '29 defs');

  const idsSemSpawn = [...IDS_ORFAOS, 'trap_spikes', 'trap_toxic_spikes', 'trap_stealth_rock'];
  const pesos = engine.PESOS.map((entrada) => Array.isArray(entrada) ? entrada[0] : entrada.id);
  checar(
    idsSemSpawn.every((id) => !pesos.includes(id)),
    'nenhuma armadilha sem spawn deve entrar em PESOS'
  );

  const config = {
    passos: [{
      modo: 'spaced', min: 2, max: 2,
      pool: [{ id: 'trap_poison', revealed: false, rate: 10 }]
    }]
  };
  const mapaConfig = mapaDeTeste();
  engine.gerar(mapaConfig, 1, config);
  const colocadas = Array.from(mapaConfig.armadilhas.values());
  checar(
    colocadas.length === 2
      && colocadas.every((t) => t.id === 'trap_poison' && t.revelada === false),
    'passo spaced deve colocar exatamente 2 trap_poison ocultas, sem tile_wonder extra'
  );

  // SpawnRandInCandRooms: successPercent 0 remove a sala apos o primeiro
  // spawn; com duas salas, os dois spawns obrigatoriamente caem em salas
  // distintas, independentemente da ordem sorteada.
  const salasDecaimento = [
    { x: 1, y: 1, w: 8, h: 20 },
    { x: 12, y: 1, w: 8, h: 20 }
  ];
  const mapaDecaimento = mapaDeTeste(salasDecaimento);
  engine.gerar(mapaDecaimento, 1, {
    passos: [{
      modo: 'random', min: 2, max: 2, tentativas: 2, successPercent: 0,
      includeHalls: false,
      pool: [{ id: 'trap_poison', revealed: false, rate: 10 }]
    }]
  });
  const noDecaimento = Array.from(mapaDecaimento.armadilhas.values());
  const naPrimeira = noDecaimento.filter((t) =>
    t.x >= salasDecaimento[0].x && t.x < salasDecaimento[0].x + salasDecaimento[0].w).length;
  const naSegunda = noDecaimento.filter((t) =>
    t.x >= salasDecaimento[1].x && t.x < salasDecaimento[1].x + salasDecaimento[1].w).length;
  checar(
    noDecaimento.length === 2 && naPrimeira === 1 && naSegunda === 1,
    'successPercent 0 deve remover a sala apos o spawn e espalhar as armadilhas'
  );

  // Cada componente conexo de corredor e uma entrada independente; com
  // successPercent 0, remover um nao pode remover o outro.
  const corredorA = [{ x: 2, y: 2 }, { x: 3, y: 2 }, { x: 4, y: 2 }];
  const corredorB = [{ x: 15, y: 15 }, { x: 16, y: 15 }, { x: 17, y: 15 }];
  const livres = new Set([...corredorA, ...corredorB].map((p) => p.x + ',' + p.y));
  const mapaCorredores = mapaDeTeste([], (x, y) => livres.has(x + ',' + y));
  engine.gerar(mapaCorredores, 1, {
    passos: [{
      modo: 'random', min: 2, max: 2, tentativas: 2, successPercent: 0,
      includeHalls: true,
      pool: [{ id: 'trap_poison', revealed: false, rate: 10 }]
    }]
  });
  const nosCorredores = Array.from(mapaCorredores.armadilhas.values());
  const emA = nosCorredores.filter((t) =>
    corredorA.some((p) => p.x === t.x && p.y === t.y)).length;
  const emB = nosCorredores.filter((t) =>
    corredorB.some((p) => p.x === t.x && p.y === t.y)).length;
  checar(
    nosCorredores.length === 2 && emA === 1 && emB === 1,
    'corredores desconectados devem ser entradas distintas no SpawnList'
  );

  const mapaFallback = mapaDeTeste();
  const criadas = engine.gerar(mapaFallback, 1, null);
  const fallback = Array.from(mapaFallback.armadilhas.values());
  checar(
    criadas >= 2 && fallback.length >= 2
      && fallback.some((t) => t.id === 'tile_wonder'),
    'fallback deve produzir pelo menos 2 armadilhas e uma tile_wonder'
  );

  console.log('geracao: ' + total() + ' asserções OK');
}

async function testarLoader() {
  const { checar, total } = criarChecador();
  const exportacao = require(path.join(__dirname, '..', 'data', 'zone_traps.json'));
  const w = {};
  const fetchOriginal = global.fetch;
  global.fetch = async (url) => ({
    ok: true,
    status: 200,
    json: async () => (String(url).indexOf('zone_traps') !== -1 ? exportacao : {})
  });

  try {
    new Function('window', fs.readFileSync(
      path.join(__dirname, '..', 'src', 'data', 'ZoneLoader.js'), 'utf8'))(w);
    const loader = w.zoneLoader;

    checar(typeof loader.carregarTraps === 'function', 'carregarTraps is not a function');

    await loader.carregarTraps();
    checar(
      Boolean(loader.trapsPorZona && loader.trapsPorZona.ambush_forest),
      'carregarTraps deve preencher trapsPorZona com ambush_forest'
    );

    const canonico = loader.armadilhasDoAndar({ id: 'ambush_forest' }, 1);
    const ausente = loader.armadilhasDoAndar({ id: 'zona_inexistente' }, 1);
    checar(
      Boolean(canonico && canonico.piso === 0 && Array.isArray(canonico.passos)
        && canonico.passos.length > 0) && ausente === null,
      'armadilhasDoAndar deve servir { piso, passos } da zona e null para zona sem dados'
    );

    const manual = loader.armadilhasDoAndar({
      id: 'ambush_forest',
      armadilhas: [{ piso: 0, min: 9, max: 9, pool: [{ id: 'trap_trip' }] }]
    }, 1);
    checar(
      Boolean(manual && manual.min === 9),
      'override manual zona.armadilhas deve ter prioridade'
    );

    console.log('loader: ' + total() + ' asserções OK');
  } finally {
    global.fetch = fetchOriginal;
  }
}

function testarEfeitos1() {
  const { checar, total } = criarChecador();
  const statusChamadas = [];
  const estagiosChamadas = [];
  const redefinicoes = [];
  const danos = [];
  const alteracoesTerreno = [];
  let emissores = 0;
  const armadilhas = new Map();
  const terrenos = new Map();
  const chave = (x, y) => x + ',' + y;
  const mapa = {
    tamanhoBloco: 24,
    armadilhas,
    obterArmadilha(x, y) { return armadilhas.get(chave(x, y)) || null; },
    definirArmadilha(x, y, id, opcoes = {}) {
      const t = { x, y, id, revelada: opcoes.revelada === true, owner: opcoes.owner || 'none' };
      armadilhas.set(chave(x, y), t);
      return t;
    },
    removerArmadilha(x, y) { return armadilhas.delete(chave(x, y)); },
    terrenoTipo(x, y) { return terrenos.get(chave(x, y)) || 'floor'; },
    terrenoEstados(x, y) {
      return this.terrenoTipo(x, y) === 'wall' ? ['WallTerrainState'] : [];
    },
    alterarTerreno(x, y, tipo) {
      alteracoesTerreno.push({ x, y, tipo });
      const atual = this.terrenoTipo(x, y);
      if (atual === 'unbreakable' || atual === tipo) return false;
      terrenos.set(chave(x, y), tipo);
      return true;
    }
  };
  const ator = {
    nome: 'Alvo', gridX: 1, gridY: 1, linha: 0, hpAtual: 100, _ultimoSlotUsado: 5,
    obterVidaMaxima: () => 120,
    receberDano: (valor) => danos.push(valor)
  };
  const w = {
    TRAPS_DATA,
    TRAPS_FX,
    player: ator,
    listaAliados: [],
    listaInimigos: [],
    dungeon: mapa,
    MOD_PARA_STAT: {
      mod_attack: 'atk', mod_defense: 'def', mod_special_attack: 'spAtk',
      mod_special_defense: 'spDef', mod_speed: 'spd'
    },
    statusEngine: {
      aplicarStatus(alvo, id, opcoes = {}) {
        // Espelha statusEngine.js:890 - o slot vem do alvo, nunca do ator.
        const slot = Number.isFinite(Number(opcoes.slot)) ? Number(opcoes.slot) : Number(alvo._ultimoSlotUsado);
        statusChamadas.push({ alvo, id, opcoes, slot });
        return { ok: true };
      }
    },
    statStageEngine: {
      aplicarEstagio(alvo, stat, delta) {
        estagiosChamadas.push({ alvo, stat, delta });
        return { ok: true, valor: delta };
      },
      redefinir(alvo) { redefinicoes.push(alvo); }
    },
    elementoSkillParaPt: (el) => (String(el).trim().toLowerCase() === 'rock' ? 'PEDRA' : 'NORMAL'),
    combate: { TABELA_EFETIVIDADE: { PEDRA: { PEDRA: 0.5, NORMAL: 1 } } },
    effectManager: {
      _dispararEmitter() { emissores++; },
      _dispararAreaFx() {},
      _dispararExplosaoSkill() {},
      _tocarSfx() {},
      acionarShake() {}
    },
    itensNoChao: [],
    itensChaoManager: {
      removerDoChao(item) {
        const idx = w.itensNoChao.indexOf(item);
        if (idx < 0) return false;
        w.itensNoChao.splice(idx, 1);
        return true;
      }
    },
    hud: { enviarMensagemLog() {} }
  };
  new Function('window', fs.readFileSync(
    path.join(__dirname, '..', 'src', 'world', 'trapEngine.js'), 'utf8'))(w);
  const engine = w.trapEngine;
  const alvos = [ator];
  const tile = (id, x = 1, y = 1) => ({ id, x, y, revelada: false, owner: 'none' });
  const primeiroEvento = (id) => TRAPS_DATA.traps[id].efeitos[0];

  engine._aplicarEvento(primeiroEvento('trap_slumber'), ator, tile('trap_slumber'), alvos);
  checar(
    statusChamadas.some((c) => c.id === 'sleep'),
    'trap_slumber deve aplicar sleep'
  );

  statusChamadas.length = 0;
  engine._aplicarEvento(primeiroEvento('trap_spin'), ator, tile('trap_spin'), alvos);
  checar(
    statusChamadas.some((c) => c.id === 'confuse'),
    'trap_spin deve aplicar confuse'
  );

  statusChamadas.length = 0;
  engine._aplicarEvento(primeiroEvento('trap_toxic_spikes'), ator, tile('trap_toxic_spikes'), alvos);
  checar(
    statusChamadas.some((c) => c.id === 'poison_toxic'),
    'trap_toxic_spikes deve aplicar poison_toxic'
  );

  estagiosChamadas.length = 0;
  engine._aplicarEvento(primeiroEvento('trap_slow'), ator, tile('trap_slow'), alvos);
  checar(
    estagiosChamadas.some((c) => c.stat === 'spd' && c.delta === -1),
    'trap_slow deve aplicar spd -1 no motor local'
  );

  statusChamadas.length = 0;
  const seladoA = { nome: 'Selado A', gridX: 1, gridY: 1, _ultimoSlotUsado: 1 };
  const seladoB = { nome: 'Selado B', gridX: 1, gridY: 1, _ultimoSlotUsado: 3 };
  w.listaAliados.push(seladoA, seladoB);
  mapa.definirArmadilha(1, 1, 'trap_seal', { owner: 'none' });
  engine.pisar(ator, 1, 1);
  const slotsSelados = statusChamadas
    .filter((c) => c.id === 'disable' && (c.alvo === seladoA || c.alvo === seladoB))
    .map((c) => c.slot);
  checar(
    slotsSelados.includes(1) && slotsSelados.includes(3)
      && statusChamadas.every((c) => c.opcoes.slot === undefined)
      && TRAPS_DATA.traps.trap_seal.oneTime === true
      && mapa.obterArmadilha(1, 1) === null,
    'trap_seal deve aplicar disable com slot por alvo e ser oneTime'
  );
  w.listaAliados.length = 0;

  statusChamadas.length = 0;
  danos.length = 0;
  const eventosChestnut = TRAPS_DATA.traps.trap_chestnut.efeitos;
  for (const ev of eventosChestnut) engine._aplicarEvento(ev, ator, tile('trap_chestnut'), alvos);
  checar(
    danos.includes(20) && statusChamadas.some((c) => c.id === 'flinch'),
    'trap_chestnut deve causar max(1, HP/6) e aplicar flinch'
  );

  danos.length = 0;
  engine._aplicarEvento(primeiroEvento('trap_spikes'), ator, tile('trap_spikes'), alvos);
  checar(
    danos.includes(15),
    'trap_spikes deve causar max(1, MaxHP/8)'
  );

  // IndirectElementDamageEvent (trap_stealth_rock): PEDRA resiste a PEDRA (0.5).
  danos.length = 0;
  emissores = 0;
  const rochoso = {
    nome: 'Rochoso', gridX: 1, gridY: 1, linha: 0, hpAtual: 120,
    tiposElementais: ['PEDRA'], obterVidaMaxima: () => 120,
    receberDano: (valor) => danos.push(valor)
  };
  engine._aplicarEvento(primeiroEvento('trap_stealth_rock'), ator,
    tile('trap_stealth_rock'), [rochoso]);
  checar(
    danos.length === 1 && danos[0] === 7 && emissores === 1,
    'trap_stealth_rock deve causar MaxHP/8 x efetividade 0.5 e disparar Hit_Neutral'
  );

  // MagicGuard ignora IndiretoElementDamageEvent: sem dano e sem VFX.
  danos.length = 0;
  emissores = 0;
  const guardiao = {
    nome: 'Guardião', gridX: 1, gridY: 1, linha: 0, hpAtual: 120,
    tiposElementais: ['PEDRA'], intrinsic: 'magic_guard', obterVidaMaxima: () => 120,
    receberDano: (valor) => danos.push(valor)
  };
  engine._aplicarEvento(primeiroEvento('trap_stealth_rock'), ator,
    tile('trap_stealth_rock'), [guardiao]);
  checar(
    danos.length === 0 && emissores === 0,
    'magic_guard deve bloquear dano e VFX de IndirectElementDamageEvent'
  );

  danos.length = 0;
  alteracoesTerreno.length = 0;
  mapa.definirArmadilha(2, 1, 'trap_poison', { owner: 'none' });
  mapa.alterarTerreno(2, 2, 'wall');
  mapa.alterarTerreno(0, 2, 'unbreakable');
  alteracoesTerreno.length = 0;
  w.itensNoChao.push({ x: 1, y: 2, id: 'food_apple' });
  for (const ev of TRAPS_DATA.traps.trap_explosion.efeitos) {
    engine._aplicarEvento(ev, ator, tile('trap_explosion'), alvos);
  }
  checar(
    danos.includes(50) && mapa.obterArmadilha(2, 1) === null
      && w.itensNoChao.length === 0 && mapa.terrenoTipo(2, 2) === 'floor'
      && mapa.terrenoTipo(0, 2) === 'unbreakable'
      && !alteracoesTerreno.some((a) => a.x === 0 && a.y === 2),
    'trap_explosion deve causar max(1, HP atual/2), limpar armadilha/item e so remover terrenos com estado listado'
  );

  redefinicoes.length = 0;
  engine._aplicarEvento(primeiroEvento('tile_wonder'), ator, tile('tile_wonder'), alvos);
  checar(
    redefinicoes.indexOf(ator) >= 0,
    'tile_wonder deve zerar os estagios do alvo'
  );

  // Fallback do molde historico: sem window.TRAPS_DATA os efeitos antigos
  // continuam disparando pelos eventos canonicos gravados em TIPOS.
  const estagiosSemExport = [];
  const atorSemExport = { nome: 'Sem Export', gridX: 1, gridY: 1, linha: 0 };
  const wSemExport = {
    TRAPS_FX,
    player: atorSemExport,
    listaAliados: [],
    listaInimigos: [],
    dungeon: mapa,
    MOD_PARA_STAT: w.MOD_PARA_STAT,
    statStageEngine: {
      aplicarEstagio(alvo, stat, delta) { estagiosSemExport.push({ alvo, stat, delta }); }
    },
    hud: { enviarMensagemLog() {} }
  };
  new Function('window', fs.readFileSync(
    path.join(__dirname, '..', 'src', 'world', 'trapEngine.js'), 'utf8'))(wSemExport);
  mapa.definirArmadilha(1, 1, 'trap_slow', { owner: 'none' });
  wSemExport.trapEngine.pisar(atorSemExport, 1, 1);
  checar(
    estagiosSemExport.some((c) => c.stat === 'spd' && c.delta === -1),
    'sem TRAPS_DATA o molde historico deve aplicar spd -1 via pisar'
  );

  console.log('efeitos1: ' + total() + ' asserções OK');
}

function testarEfeitos2() {
  const { checar, total } = criarChecador();
  const statusChamadas = [];
  const largados = [];
  const teleportes = [];
  const paredes = new Set();
  const armadilhas = new Map();
  const atores = [];
  const chave = (x, y) => x + ',' + y;

  function criarAtor(nome, x, y, extras = {}) {
    const ator = Object.assign({
      nome, gridX: x, gridY: y, linha: 0, hpAtual: 100, barriga: 100,
      equipadoItem: null, _x0: x, _y0: y, _teleportes: 0,
      obterVidaMaxima: () => 120,
      receberDano() {},
      vetorDoOlhar() {
        const D = [[0, 1], [1, 1], [1, 0], [1, -1], [0, -1], [-1, -1], [-1, 0], [-1, 1]];
        const d = D[Number(this.linha) || 0] || D[0];
        return { dx: d[0], dy: d[1] };
      },
      teleportarPara(nx, ny) {
        this.gridX = nx;
        this.gridY = ny;
        this._teleportes++;
        teleportes.push({ ator: this, x: nx, y: ny });
        return true;
      }
    }, extras);
    atores.push(ator);
    return ator;
  }

  const mapa = {
    tamanhoBloco: 24,
    colunasGrid: 22,
    linhasGrid: 22,
    armadilhas,
    obterArmadilha(x, y) { return armadilhas.get(chave(x, y)) || null; },
    definirArmadilha(x, y, id, opcoes = {}) {
      const t = { x, y, id, revelada: opcoes.revelada === true, owner: opcoes.owner || 'none' };
      armadilhas.set(chave(x, y), t);
      return t;
    },
    removerArmadilha(x, y) { return armadilhas.delete(chave(x, y)); },
    isChao(x, y) {
      return x >= 0 && y >= 0 && x < this.colunasGrid && y < this.linhasGrid
        && !paredes.has(chave(x, y));
    },
    terrenoTipo(x, y) { return paredes.has(chave(x, y)) ? 'wall' : 'floor'; },
    obterAtorEm(x, y) {
      return atores.find(a => !a.estaMorrendo && a.gridX === x && a.gridY === y) || null;
    }
  };

  function slotDoAlvo(atacante, id) {
    const charges = (atacante.skillCharges && atacante.skillCharges[id] !== undefined)
      ? atacante.skillCharges[id] : 0;
    return { charges, maxCharges: 20 };
  }

  const w = {
    TRAPS_DATA,
    TRAPS_FX,
    player: null,
    listaAliados: [],
    listaInimigos: [],
    dungeon: mapa,
    inventarioJogador: [],
    statusEngine: {
      aplicarStatus(alvo, id, opcoes = {}) {
        statusChamadas.push({ alvo, id, opcoes });
        return { ok: true };
      }
    },
    skillSchema: {
      obterSlotSkill: slotDoAlvo,
      definirSlotSkill(atacante, idSkill, patch) {
        if (!atacante.skillCharges) atacante.skillCharges = {};
        if (patch && patch.charges !== undefined) atacante.skillCharges[idSkill] = patch.charges;
        return slotDoAlvo(atacante, idSkill);
      }
    },
    itensChaoManager: {
      itens: largados,
      largarItemNoChao(x, y, id) {
        if (!mapa.isChao(x, y) || !id) return false;
        largados.push({ x, y, id });
        return true;
      },
      removerDoChao(item) {
        const idx = largados.indexOf(item);
        if (idx < 0) return false;
        largados.splice(idx, 1);
        return true;
      }
    },
    hud: { enviarMensagemLog() {} }
  };
  new Function('window', fs.readFileSync(
    path.join(__dirname, '..', 'src', 'world', 'trapEngine.js'), 'utf8'))(w);
  const engine = w.trapEngine;

  function reiniciar() {
    atores.length = 0;
    armadilhas.clear();
    paredes.clear();
    statusChamadas.length = 0;
    largados.length = 0;
    teleportes.length = 0;
    w.listaAliados.length = 0;
    w.listaInimigos.length = 0;
    w.inventarioJogador.length = 0;
    w.player = null;
  }
  const tileUnico = (id, alvo) => ({ id, x: alvo.gridX, y: alvo.gridY });

  // trap_trip: DropItemEvent alcança os sete alvos possiveis, aqui os tres
  // dentro do raio 4 do JSON; quem esta a 5 tiles nao perde o item.
  reiniciar();
  const liderTrip = criarAtor('Lider', 5, 5, { equipadoItem: 'item_lider' });
  const aliadoTrip = criarAtor('Aliado', 9, 5, { equipadoItem: 'item_aliado' });
  const inimigoTrip = criarAtor('Inimigo', 5, 9, { equipadoItem: 'item_inimigo' });
  const distanteTrip = criarAtor('Distante', 10, 10, { equipadoItem: 'item_longe' });
  w.player = liderTrip;
  w.listaAliados.push(aliadoTrip);
  w.listaInimigos.push(inimigoTrip, distanteTrip);
  mapa.definirArmadilha(5, 5, 'trap_trip', { owner: 'none' });
  engine.pisar(liderTrip, 5, 5);
  checar(
    largados.length === 3
      && ['item_lider', 'item_aliado', 'item_inimigo'].every((id) =>
        largados.some((item) => item.id === id))
      && !largados.some((item) => item.id === 'item_longe'),
    'trap_trip deve derrubar o item de todos os alvos no raio 4'
  );

  // TransformItemEvent: HiddenValue guarda o ID anterior antes da troca.
  reiniciar();
  const portadorApple = criarAtor('Portador', 2, 2, { equipadoItem: 'berry_oran' });
  w.player = portadorApple;
  const evApple = TRAPS_DATA.traps.trap_apple.efeitos[0];
  engine._aplicarEvento(evApple, portadorApple,
    tileUnico('trap_apple', portadorApple), [portadorApple]);
  checar(
    portadorApple.equipadoItem === evApple.newItem
      && portadorApple.equipadoItem === 'food_apple',
    'trap_apple deve transformar o item segurado em food_apple'
  );

  // trap_grimy troca o item e ChangeToAbilityEvent targetAbility none zera a habilidade.
  reiniciar();
  const portadorGrimy = criarAtor('Portador', 2, 2,
    { equipadoItem: 'berry_oran', intrinsic: 'overgrow' });
  w.player = portadorGrimy;
  for (const ev of TRAPS_DATA.traps.trap_grimy.efeitos) {
    engine._aplicarEvento(ev, portadorGrimy, { id: 'trap_grimy', x: 2, y: 2 }, [portadorGrimy]);
  }
  checar(
    portadorGrimy.equipadoItem === 'food_grimy' && !portadorGrimy.intrinsic,
    'trap_grimy deve trocar o item por food_grimy e zerar a habilidade'
  );

  // SetItemStickyEvent marca o item e StatusStateBattleEvent aplica immobilized/5.
  reiniciar();
  const portadorSticky = criarAtor('Portador', 2, 2,
    { equipadoItem: 'berry_oran', itemSticky: false });
  w.player = portadorSticky;
  for (const ev of TRAPS_DATA.traps.trap_sticky.efeitos) {
    engine._aplicarEvento(ev, portadorSticky, { id: 'trap_sticky', x: 2, y: 2 }, [portadorSticky]);
  }
  checar(
    portadorSticky.itemSticky === true
      && statusChamadas.some((c) => c.alvo === portadorSticky
        && c.id === 'immobilized' && c.opcoes.counter === 5),
    'trap_sticky deve marcar itemSticky e aplicar immobilized com contador 5'
  );

  // SpiteEvent PP 100: zera apenas o slot usado pelo alvo.
  reiniciar();
  const sugado = criarAtor('Alvo', 2, 2,
    { equipadas: [0, 101, 102], _ultimoSlotUsado: 1, skillCharges: { 101: 12, 102: 9 } });
  w.player = sugado;
  engine._aplicarEvento(TRAPS_DATA.traps.trap_pp_leech.efeitos[0], sugado,
    { id: 'trap_pp_leech', x: 2, y: 2 }, [sugado]);
  checar(
    sugado.skillCharges[101] === 0 && sugado.skillCharges[102] === 9,
    'trap_pp_leech deve zerar o PP do ultimo slot usado pelo alvo'
  );

  // Sem last_used_move_slot (null no spawn), SpiteEvent nao tem slot para drenar.
  reiniciar();
  const sugadoSemSlot = criarAtor('Alvo', 2, 2, {
    equipadas: [0, 101, 102], _ultimoSlotUsado: null,
    skillCharges: { 0: 7, 101: 12, 102: 9 }
  });
  w.player = sugadoSemSlot;
  engine._aplicarEvento(TRAPS_DATA.traps.trap_pp_leech.efeitos[0], sugadoSemSlot,
    { id: 'trap_pp_leech', x: 2, y: 2 }, [sugadoSemSlot]);
  checar(
    sugadoSemSlot.skillCharges[0] === 7
      && sugadoSemSlot.skillCharges[101] === 12
      && sugadoSemSlot.skillCharges[102] === 9,
    'SpiteEvent sem slot usado nao deve drenar PP do slot 0'
  );

  // RandomWarpEvent: tile livre diferente do atual, dentro da distancia 50.
  reiniciar();
  const warpado = criarAtor('Alvo', 3, 3);
  w.player = warpado;
  mapa.definirArmadilha(3, 3, 'trap_warp', { owner: 'none' });
  engine.pisar(warpado, 3, 3);
  checar(
    warpado._teleportes === 1
      && (warpado.gridX !== 3 || warpado.gridY !== 3)
      && mapa.isChao(warpado.gridX, warpado.gridY),
    'trap_warp deve mover o alvo para outro tile livre'
  );

  // LaunchAllEvent: hitbox de 9 tiles empurrados na direcao de quem pisou;
  // a parede a tres tiles impede o empurrao alem dela.
  reiniciar();
  const liderGust = criarAtor('Lider', 3, 3, { linha: 0 });
  const empurradoGust = criarAtor('Empurrado', 4, 3);
  w.player = liderGust;
  w.listaAliados.push(empurradoGust);
  paredes.add(chave(3, 6));
  mapa.definirArmadilha(3, 3, 'trap_gust', { owner: 'none' });
  engine.pisar(liderGust, 3, 3);
  checar(
    liderGust.gridX === 3 && liderGust.gridY === 5
      && empurradoGust.gridX === 4 && empurradoGust.gridY === 11,
    'trap_gust deve empurrar ate 8 tiles e parar em parede'
  );

  // LaunchAllEvent com linha 2 (Right, dir8=6): os 9 offsets devem ser
  // rotacionados pela direcao de quem pisou (DirExt.AddAngles/Rotate).
  reiniciar();
  const liderGustRight = criarAtor('Lider', 3, 3, { linha: 2 });
  const consultasLaunch = [];
  const mapaConsultas = {
    obterAtorEm(x, y) { consultasLaunch.push([x, y]); return null; }
  };
  const dungeonOriginal = w.dungeon;
  w.dungeon = mapaConsultas;
  engine._aplicarEvento(TRAPS_DATA.traps.trap_gust.efeitos[0], liderGustRight,
    { id: 'trap_gust', x: 3, y: 3 }, [liderGustRight]);
  w.dungeon = dungeonOriginal;
  checar(
    JSON.stringify(consultasLaunch) === JSON.stringify([
      [4, 3], [4, 4], [4, 2], [3, 4], [3, 3], [3, 2], [2, 4], [2, 2], [2, 3]
    ]),
    'LaunchAllEvent deve rotacionar os 9 offsets pela direcao de quem pisou (linha 2)'
  );

  // WarpFoesToTileEvent: inimigos ja existentes, ate 4, os mais proximos do tile.
  reiniciar();
  const liderSummon = criarAtor('Lider', 10, 10);
  w.player = liderSummon;
  const inimigos = [];
  for (let i = 0; i < 6; i++) inimigos.push(criarAtor('Inimigo ' + i, 2 + i, 15));
  w.listaInimigos.push(...inimigos);
  mapa.definirArmadilha(10, 10, 'trap_summon', { owner: 'none' });
  engine.pisar(liderSummon, 10, 10);
  const movidos = inimigos.filter((e) => e.gridX !== e._x0 || e.gridY !== e._y0);
  checar(
    movidos.length === 4 && inimigos.length === 6
      && movidos.every((e) => Math.max(Math.abs(e.gridX - 10), Math.abs(e.gridY - 10)) <= 2),
    'trap_summon deve trazer no maximo 4 inimigos existentes perto da armadilha'
  );

  // RestoreBellyEvent heal -20.
  reiniciar();
  const faminto = criarAtor('Faminto', 2, 2, { barriga: 100 });
  w.player = faminto;
  engine._aplicarEvento(TRAPS_DATA.traps.trap_hunger.efeitos[0], faminto,
    { id: 'trap_hunger', x: 2, y: 2 }, [faminto]);
  checar(faminto.barriga === 80, 'trap_hunger deve reduzir barriga em 20');

  // TargetAlignments: trap_hunger (Self, alvos=1) so afeta quem pisou.
  reiniciar();
  const atorFome = criarAtor('Faminto', 2, 2, { barriga: 100 });
  const espectadorFome = criarAtor('Espectador', 2, 2, { barriga: 100 });
  w.player = atorFome;
  w.listaAliados.push(espectadorFome);
  mapa.definirArmadilha(2, 2, 'trap_hunger', { owner: 'none' });
  engine.pisar(atorFome, 2, 2);
  checar(
    atorFome.barriga === 80 && espectadorFome.barriga === 100,
    'trap_hunger com alvos=1 deve reduzir a barriga so do ator'
  );

  // TargetAlignments: trap_pp_leech (Self, alvos=1) so drena o slot do ator.
  reiniciar();
  const atorPp = criarAtor('Alvo', 2, 2, {
    equipadas: [0, 101, 102], _ultimoSlotUsado: 1, skillCharges: { 101: 12, 102: 9 }
  });
  const espectadorPp = criarAtor('Espectador', 2, 2, {
    equipadas: [0, 201], _ultimoSlotUsado: 1, skillCharges: { 201: 9 }
  });
  w.player = atorPp;
  w.listaAliados.push(espectadorPp);
  mapa.definirArmadilha(2, 2, 'trap_pp_leech', { owner: 'none' });
  engine.pisar(atorPp, 2, 2);
  checar(
    atorPp.skillCharges[101] === 0 && atorPp.skillCharges[102] === 9
      && espectadorPp.skillCharges[201] === 9,
    'trap_pp_leech com alvos=1 deve drenar PP so do ator'
  );

  // TargetAlignments: trap_grudge (Foe, alvos=4) so atinge inimigos do ator.
  reiniciar();
  const atorGrudge = criarAtor('Lider', 5, 5);
  const aliadoGrudge = criarAtor('Aliado', 5, 6);
  const inimigoGrudge = criarAtor('Inimigo', 6, 5);
  w.player = atorGrudge;
  w.listaAliados.push(aliadoGrudge);
  w.listaInimigos.push(inimigoGrudge);
  mapa.definirArmadilha(5, 5, 'trap_grudge', { owner: 'none' });
  engine.pisar(atorGrudge, 5, 5);
  checar(
    statusChamadas.length === 1 && statusChamadas[0].alvo === inimigoGrudge
      && statusChamadas[0].id === 'grudge',
    'trap_grudge com alvos=4 deve aplicar grudge so ao inimigo'
  );

  // TriggerTrapEvent com exceptId: dispara o trap do hitbox de raio 5 e nao reentra.
  reiniciar();
  const liderTrigger = criarAtor('Lider', 10, 10);
  w.player = liderTrigger;
  mapa.definirArmadilha(10, 10, 'trap_trigger', { owner: 'none' });
  const veneno = mapa.definirArmadilha(11, 10, 'trap_poison', { owner: 'none' });
  const outraTrigger = mapa.definirArmadilha(14, 10, 'trap_trigger', { owner: 'none' });
  const retorno = engine.pisar(liderTrigger, 10, 10);
  checar(
    retorno === 'trap_trigger' && mapa.obterArmadilha(10, 10) === null
      && veneno.revelada === true && mapa.obterArmadilha(11, 10) === veneno
      && mapa.obterArmadilha(14, 10) === outraTrigger && outraTrigger.revelada === false
      && statusChamadas.some((c) => c.id === 'poison' && c.alvo === liderTrigger),
    'trap_trigger deve disparar traps do raio 5 exceto trap_trigger, sem loop'
  );

  // grudge.json: GrudgeEvent deduz 3 PP de todos os slots do atacante inimigo.
  const wStatus = {
    player: null,
    listaAliados: [],
    listaInimigos: [],
    skillSchema: w.skillSchema,
    hud: { enviarMensagemLog() {} }
  };
  new Function('window', fs.readFileSync(
    path.join(__dirname, '..', 'src', 'combat', 'statusEngine.js'), 'utf8'))(wStatus);
  const motorStatus = wStatus.statusEngine;
  const defGrudge = wStatus.STATUS_PMDO.grudge;
  checar(
    !!defGrudge && defGrudge.volatil === true && defGrudge.counter === 25
      && defGrudge.major === false && defGrudge.tipoImune.length === 0,
    'STATUS_PMDO deve registrar grudge como volatil com contador 25'
  );

  const atacanteGrudge = {
    nome: 'Atacante', equipadas: [0, 101, 102, 103],
    skillCharges: { 0: 20, 101: 12, 102: 9, 103: 7 }, _ultimoSlotUsado: 2
  };
  const portadorGrudge = { nome: 'Portador', ehInimigo: true };
  wStatus.player = atacanteGrudge;
  wStatus.listaInimigos.push(portadorGrudge);
  motorStatus.aplicarStatus(portadorGrudge, 'grudge', { silencioso: true });
  motorStatus.aoReceberDano(portadorGrudge, 10, { atacante: atacanteGrudge, slot: 2 });
  checar(
    atacanteGrudge.skillCharges[0] === 17 && atacanteGrudge.skillCharges[101] === 9
      && atacanteGrudge.skillCharges[102] === 6 && atacanteGrudge.skillCharges[103] === 4
      && !!portadorGrudge.volateis.grudge,
    'grudge deve deduzir 3 PP de cada slot do atacante sem consumir o status'
  );

  const atacanteSemSlot = {
    nome: 'Sem Slot', equipadas: [0, 201],
    skillCharges: { 0: 20, 201: 10 }, _ultimoSlotUsado: 0
  };
  const portadorSemSlot = { nome: 'Portador 2', ehInimigo: true };
  wStatus.player = atacanteSemSlot;
  wStatus.listaInimigos.push(portadorSemSlot);
  motorStatus.aplicarStatus(portadorSemSlot, 'grudge', { silencioso: true });
  motorStatus.aoReceberDano(portadorSemSlot, 10, { atacante: atacanteSemSlot });
  checar(
    atacanteSemSlot.skillCharges[0] === 20 && atacanteSemSlot.skillCharges[201] === 10,
    'grudge sem slot de golpe valido nao deve deduzir PP'
  );

  // DSceneZone.ExitFloor -> Character.OnRemove -> clearStatus(false): nenhum
  // status de PMDO 0.8.12 tem CarryOver=true, entao disable some ao trocar de andar.
  const mensagensSaida = [];
  wStatus.hud.enviarMensagemLog = (texto) => mensagensSaida.push(String(texto));
  const heroiAndar = {
    nome: 'Heroi do Andar', equipadas: [0, 301, 302, 303],
    skillCharges: { 0: 20, 301: 10, 302: 10, 303: 10 },
    _ultimoSlotUsado: 2, volateis: {}, statusAtual: null,
    contaVinculo: { statusId: 'bind', restante: 2 },
    leechSeedDe: { nome: 'Plantador' },
    acumulaBiding: { hp: 12, restante: 1 },
    stockpileCount: 2, stockpileTurnsRemaining: 12
  };
  motorStatus.aplicarStatus(heroiAndar, 'disable', { silencioso: true });
  motorStatus.aplicarStatus(heroiAndar, 'grudge', { silencioso: true });
  heroiAndar.statusAtual = 'poison';
  heroiAndar.statusCount = 4;
  const slotSelado = heroiAndar.volateis.disable.slot;
  const skillSelada = heroiAndar.equipadas[slotSelado];
  checar(
    motorStatus.podeUsarSkill(heroiAndar, skillSelada).pode === false,
    'disable deve bloquear o slot antes da saida do andar'
  );
  motorStatus.limparStatusesAoSairDoAndar(heroiAndar);
  checar(
    motorStatus.podeUsarSkill(heroiAndar, skillSelada).pode === true
      && !heroiAndar.volateis.disable && !heroiAndar.volateis.grudge
      && heroiAndar.statusAtual === null && heroiAndar.statusCount === 0
      && heroiAndar.statusTickCount === 0 && heroiAndar.statusAttackedThisTurn === false
      && heroiAndar.statusWalkedThisTurn === false && heroiAndar.paralyzeRecent === false
      && heroiAndar._chargePoseDefinida === null
      && !heroiAndar.contaVinculo && !heroiAndar.leechSeedDe && !heroiAndar.acumulaBiding
      && heroiAndar.stockpileCount === 0 && heroiAndar.stockpileTurnsRemaining === 0
      && mensagensSaida.length === 0,
    'troca de andar deve limpar todos os status sem mensagem'
  );

  console.log('efeitos2: ' + total() + ' asserções OK');
}

function testarCiclo() {
  const { checar, total } = criarChecador();
  const mensagens = [];
  const w = {
    TRAPS_DATA,
    TRAPS_FX,
    player: { nome: 'Lider', gridX: 1, gridY: 1 },
    listaAliados: [],
    listaInimigos: [],
    hud: { enviarMensagemLog: (texto) => mensagens.push(String(texto)) },
    battleEventDispatcher: {
      _handlers: {},
      registrarHandler(tipo, fn) { this._handlers[tipo] = fn; }
    }
  };
  new Function('window', 'Image', fs.readFileSync(
    path.join(__dirname, '..', 'src', 'world', 'dungeon.js'), 'utf8'))(w, function () {});
  new Function('window', fs.readFileSync(
    path.join(__dirname, '..', 'src', 'world', 'trapEngine.js'), 'utf8'))(w);
  new Function('window', fs.readFileSync(
    path.join(__dirname, '..', 'src', 'combat', 'battleEventHandlers.js'), 'utf8'))(w);
  const engine = w.trapEngine;
  const mapa = w.dungeon;
  const setTrap = w.battleEventDispatcher._handlers['PMDC.Dungeon.SetTrapEvent'];
  const inimigo = { nome: 'Inimigo', gridX: 3, gridY: 3, linha: 0 };

  const invalido = setTrap({ tile: { x: 1, y: 1 }, atacante: w.player },
    { TrapID: 'trap_inexistente' });
  checar(
    invalido && invalido.ok === false && invalido.motivo === 'id_desconhecido',
    'SetTrapEvent deve recusar ID fora de TRAPS_DATA'
  );

  const criada = setTrap({ tile: { x: 2, y: 2 }, atacante: w.player },
    { TrapID: 'trap_poison' });
  checar(
    criada.ok === true && engine.pisar(w.player, 2, 2) === null,
    'armadilha com owner player nao deve disparar para o proprio dono'
  );

  mapa.definirArmadilha(3, 3, 'trap_poison', { owner: 'none' });
  checar(
    engine.pisar(inimigo, 3, 3) === 'trap_poison',
    'armadilha com owner none deve disparar'
  );

  mapa.definirArmadilha(4, 4, 'trap_poison', { owner: 'none' });
  const preso = { nome: 'Preso', gridX: 4, gridY: 4, _temTrapState: true };
  checar(
    engine.pisar(preso, 4, 4) === null,
    'ator com TrapState nao deve disparar armadilha'
  );

  mapa.definirArmadilha(5, 5, 'trap_poison', { owner: 'none' });
  mapa.obterArmadilha(5, 5)._triggering = true;
  let efeitos = 0;
  const aplicarOriginal = engine._aplicarEfeito;
  engine._aplicarEfeito = function (...args) { efeitos++; return aplicarOriginal.apply(this, args); };
  const reentrada = engine.pisar(inimigo, 5, 5);
  engine._aplicarEfeito = aplicarOriginal;
  checar(
    reentrada === null && efeitos === 0,
    'TriggeringState no tile impede reentrada sem aplicar efeito'
  );

  mapa.definirArmadilha(6, 6, 'trap_spikes', { owner: 'none' });
  engine._aplicarEfeito = function () {
    mapa.removerArmadilha(6, 6);
    mapa.definirArmadilha(6, 6, 'trap_poison', { owner: 'none' });
  };
  const disparado = engine.pisar(inimigo, 6, 6);
  engine._aplicarEfeito = aplicarOriginal;
  const substituta = mapa.obterArmadilha(6, 6);
  checar(
    disparado === 'trap_spikes' && Boolean(substituta) && substituta.id === 'trap_poison',
    'oneTime nao deve remover armadilha substituta criada durante o efeito'
  );

  checar(
    mensagens.some((texto) => texto.includes('Inimigo')
      && texto.includes(TRAPS_DATA.traps.trap_poison.nome)),
    'mensagem deve conter nome do ator e da armadilha'
  );

  console.log('ciclo: ' + total() + ' asserções OK');
}

function carregarMinimap(w) {
  const pixels = [];
  const ctx = {
    globalAlpha: 1,
    imageSmoothingEnabled: true,
    fillStyle: '#000000',
    clearRect() {},
    fillRect(x, y) { pixels.push({ x, y, cor: this.fillStyle }); },
    drawImage() { throw new Error('drawImage nao esperado no minimapa de teste'); },
    getImageData() { return { data: new Uint8ClampedArray(64) }; },
    putImageData() {}
  };
  const canvas = { width: 0, height: 0, getContext: () => ctx };
  const documento = {
    getElementById: (id) => (id === 'minimap-canvas' ? canvas : null),
    createElement: () => ({ getContext: () => ctx })
  };
  const codigo = fs.readFileSync(path.join(__dirname, '..', 'src', 'ui', 'minimap.js'), 'utf8');
  new Function('window', 'document', 'Image', 'requestAnimationFrame', codigo)(
    w, documento, function () {}, () => {});
  return pixels;
}

function testarFinal() {
  const { checar, total } = criarChecador();
  const w = {
    TRAPS_DATA,
    TRAPS_FX,
    player: null,
    listaAliados: [],
    listaInimigos: [],
    listaItens: [],
    listaArmadilhas: [],
    escadaGrid: null,
    hud: { enviarMensagemLog() {} },
    battleEventDispatcher: {
      _handlers: {},
      registrarHandler(tipo, fn) { this._handlers[tipo] = fn; }
    }
  };
  const ler = (arquivo) => fs.readFileSync(path.join(__dirname, '..', arquivo), 'utf8');
  new Function('window', 'Image', ler('src/world/dungeon.js'))(w, function () {});
  new Function('window', ler('src/world/trapEngine.js'))(w);
  new Function('window', ler('src/combat/battleEventHandlers.js'))(w);
  const pixels = carregarMinimap(w);

  const icones = w.ICONES_TILE;
  checar(Boolean(icones), 'minimap.js deve expor ICONES_TILE');
  checar(
    [...IDS_TRAP, 'tile_wonder'].every((id) => Object.prototype.hasOwnProperty.call(icones || {}, id)),
    'ICONES_TILE deve ter entradas para os 29 IDs de TRAPS_DATA.traps'
  );
  checar(Object.keys(icones || {}).length === 32, 'ICONES_TILE deve ter 32 entradas com none e escadas');
  checar(
    icones && icones.tile_wonder.ix === 2 && icones.tile_wonder.iy === 0
      && icones.tile_wonder.cor === '#00ffff',
    'tile_wonder deve usar ix 2, iy 0 e cor ciano'
  );
  checar(
    IDS_TRAP.every((id) => icones && icones[id].ix === 2 && icones[id].iy === 1
      && icones[id].cor === '#ff0000'),
    'todos os 28 trap_* devem usar ix 2, iy 1 e cor vermelha'
  );
  checar(
    [...IDS_TRAP, 'tile_wonder'].every((id) => icones[id].exposed === false),
    'exposed deve ser false nos 29 IDs, alinhado aos JSONs canonico sem Exposed'
  );
  checar(
    icones.none.ix === 2 && icones.none.iy === 0 && icones.none.cor === '#ff0000'
      && icones.stairs_go_down.ix === 4 && icones.stairs_go_up.ix === 4,
    'none e escadas devem ser preservados'
  );

  const wSemExport = {};
  carregarMinimap(wSemExport);
  checar(
    Object.keys(wSemExport.ICONES_TILE || {}).length === 32
      && [...IDS_TRAP, 'tile_wonder'].every((id) =>
        Object.prototype.hasOwnProperty.call(wSemExport.ICONES_TILE || {}, id)),
    'sem TRAPS_DATA o minimapa deve manter fallback determinstico com as 29 entradas'
  );

  const mapa = w.dungeon;
  checar(mapa.armadilhas instanceof Map, 'dungeon.js deve expor armadilhas como Map');
  mapa.isChao = () => true;
  const minimapa = w.minimap;
  minimapa.reiniciar();
  minimapa.revelarTile(3, 3);
  minimapa.revelarTile(2, 2);

  for (const id of IDS_ORFAOS) {
    pixels.length = 0;
    mapa.armadilhas.clear();
    mapa.definirArmadilha(3, 3, id, { revelada: true });
    w.trapEngine.sincronizarLista(mapa);
    checar(
      w.listaArmadilhas.some((t) => t.id === id && t.gridX === 3 && t.gridY === 3 && t.revelada === true),
      'sincronizarLista deve expor a orfa ' + id + ' como revelada'
    );
    minimapa.desenhar();
    const noTile = pixels.filter((p) => p.x >= 12 && p.x < 16 && p.y >= 12 && p.y < 16);
    checar(
      noTile.length === 8 && noTile.every((p) => p.cor === '#ff0000'),
      'a orfa ' + id + ' deve ser desenhada no minimapa quando revelada'
    );
  }

  mapa.armadilhas.clear();
  pixels.length = 0;
  const setTrap = w.battleEventDispatcher._handlers['PMDC.Dungeon.SetTrapEvent'];
  const criada = setTrap({ tile: { x: 2, y: 2 }, atacante: w.player },
    { TrapID: 'trap_pokemon' });
  const armadilha = mapa.obterArmadilha(2, 2);
  checar(
    criada.ok === true && armadilha && armadilha.id === 'trap_pokemon',
    'SetTrapEvent deve aceitar a orfa trap_pokemon e gravar no mapa'
  );
  checar(
    w.listaArmadilhas.some((t) => t.id === 'trap_pokemon' && t.gridX === 2
      && t.gridY === 2 && t.revelada === false),
    'a orfa criada por SetTrapEvent deve entrar na lista como oculta'
  );
  mapa.revelarArmadilha(2, 2);
  w.trapEngine.sincronizarLista(mapa);
  checar(
    w.listaArmadilhas.some((t) => t.id === 'trap_pokemon' && t.revelada === true),
    'revelarArmadilha deve atualizar a lista sem alterar o handler'
  );
  minimapa.desenhar();
  const noTileSetTrap = pixels.filter((p) => p.x >= 8 && p.x < 12 && p.y >= 8 && p.y < 12);
  checar(
    noTileSetTrap.length === 8 && noTileSetTrap.every((p) => p.cor === '#ff0000'),
    'a orfa revelada por SetTrapEvent deve ser desenhada no minimapa'
  );

  for (const arquivo of [
    'src/ui/minimap.js', 'tools/test_traps.js', 'src/world/trapEngine.js',
    'src/world/dungeon.js', 'src/combat/battleEventHandlers.js'
  ]) {
    let falha = null;
    try {
      execFileSync(process.execPath, ['--check', path.join(__dirname, '..', arquivo)],
        { stdio: 'ignore' });
    } catch (erro) {
      falha = erro;
    }
    checar(falha === null, 'node --check deve passar em ' + arquivo);
  }

  console.log('final: ' + total() + ' asserções OK');
}

// O primeiro disparo de um SFX dinamico nao pode ser silencioso: e assim que
// as armadilhas de espinhos chegam ao audioManager (DUN_Tile_Step,
// DUN_Hit_Neutral e DUN_Poison_Trap ainda sem buffer decodificado).
async function testarAudio() {
  const { checar, total } = criarChecador();
  const codigo = fs.readFileSync(
    path.join(__dirname, '..', 'src', 'audio', 'audioManager.js'), 'utf8');

  const escopo = {
    fetch: (caminho) => Promise.resolve({
      ok: true,
      arrayBuffer: () => Promise.resolve(new ArrayBuffer(8))
    })
  };
  const w = {};
  const AudioManager = new Function(
    'window', 'document', 'fetch', 'Audio', 'setInterval', 'clearInterval',
    codigo + '\nreturn AudioManager;'
  )(
    w,
    { addEventListener() {}, removeEventListener() {} },
    (...args) => escopo.fetch(...args),
    function AudioFalso() {},
    () => 0,
    () => {}
  );

  function criarAudio(registros) {
    const audio = Object.create(AudioManager.prototype);
    audio._habilitado = true;
    audio._gainSFX = {};
    audio._volumeSFX = 0.8;
    audio._buffers = {};
    audio._ctx = {
      state: 'running',
      resume() {},
      createBufferSource() {
        return {
          buffer: null,
          connect() {},
          start(...args) { registros.push({ buffer: this.buffer, args }); }
        };
      },
      decodeAudioData() { return Promise.resolve({ marcador: 'buffer-decodificado' }); }
    };
    return audio;
  }

  const drenar = async () => {
    for (let i = 0; i < 6; i++) await new Promise((resolve) => setImmediate(resolve));
  };
  const caminho = 'assets/sound/Battle/DUN_Tile_Step.ogg';

  // Primeiro disparo: o som deve tocar assim que o fetch+decode termina.
  const registros1 = [];
  const audio1 = criarAudio(registros1);
  audio1.tocarSFX('DUN_Tile_Step');
  await drenar();
  checar(
    registros1.length === 1
      && registros1[0].buffer
      && registros1[0].buffer === audio1._buffers[caminho],
    'o primeiro tocarSFX deve reproduzir o som apos decodificar o buffer'
  );

  // Chamadas simultaneas nao podem duplicar a reproducao do mesmo SFX.
  const registros2 = [];
  const audio2 = criarAudio(registros2);
  audio2.tocarSFX('DUN_Poison_Trap');
  audio2.tocarSFX('DUN_Poison_Trap');
  await drenar();
  checar(
    registros2.length === 1,
    'duas chamadas simultaneas devem reproduzir o SFX uma unica vez'
  );

  // Com buffer ja decodificado, a reprodução continua imediata.
  const registros3 = [];
  const audio3 = criarAudio(registros3);
  const bufferCache = { marcador: 'cache' };
  audio3._buffers[caminho] = bufferCache;
  audio3.tocarSFX('DUN_Tile_Step');
  checar(
    registros3.length === 1 && registros3[0].buffer === bufferCache,
    'com buffer em cache o SFX deve tocar imediatamente'
  );

  console.log('audio: ' + total() + ' asserções OK');
}

if (parte === 'dados' || parte === 'todas') {
  testarDados();
}
if (parte === 'fx' || parte === 'todas') {
  testarFx();
}
if (parte === 'zonas' || parte === 'todas') {
  testarZonas();
}
if (parte === 'loader' || parte === 'todas') {
  testarLoader().catch((erro) => {
    console.error(erro && erro.message ? erro.message : String(erro));
    process.exitCode = 1;
  });
}
if (parte === 'geracao' || parte === 'todas') {
  testarGeracao();
}
if (parte === 'ciclo' || parte === 'todas') {
  testarCiclo();
}
if (parte === 'efeitos1' || parte === 'todas') {
  testarEfeitos1();
}
if (parte === 'efeitos2' || parte === 'todas') {
  testarEfeitos2();
}
if (parte === 'audio' || parte === 'todas') {
  testarAudio().catch((erro) => {
    console.error(erro && erro.message ? erro.message : String(erro));
    process.exitCode = 1;
  });
}
if (parte === 'final' || parte === 'todas') {
  testarFinal();
}
if (!['dados', 'fx', 'zonas', 'loader', 'geracao', 'ciclo', 'efeitos1', 'efeitos2', 'audio', 'final', 'todas'].includes(parte)) {
  console.error('Parte desconhecida: ' + parte);
  process.exitCode = 1;
}
