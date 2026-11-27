// Testes das armadilhas canonicas do POMD Idle.
// Uso: node tools/test_traps.js [dados|fx|zonas|loader|geracao|ciclo|efeitos1|todas]
const assert = require('assert');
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
if (!['dados', 'fx', 'zonas', 'loader', 'geracao', 'ciclo', 'efeitos1', 'todas'].includes(parte)) {
  console.error('Parte desconhecida: ' + parte);
  process.exitCode = 1;
}
