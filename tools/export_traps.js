// Exportador dos dados canonicos das 29 armadilhas do PMDO 0.8.12.
// Uso: node tools/export_traps.js
//
// Le Data/Tile/*.json com StepType === 3 (28 trap_*.json + tile_wonder.json).
// O campo spawn vem dos EffectTile.ID presentes em Data/Zone; as armadilhas
// orfas do cânone (sem efeito e sem spawn) permanecem com spawn=false e
// efeitos=[] porque o próprio PMDO nao lhes da eventos de batalha.
//
// Saida: data/traps_data.json
// Saida: data/traps_data.js (window.TRAPS_DATA)

const fs = require('fs');
const path = require('path');

const TILE_DIR = 'F:/POMD IDLE/third_party/PMDOSetup/PMDO/Data/Tile';
const ZONE_DIR = 'F:/POMD IDLE/third_party/PMDOSetup/PMDO/Data/Zone';
const SPRITE_DIR = path.join(__dirname, '..', 'assets', 'object');
const DEST_JSON = path.join(__dirname, '..', 'data', 'traps_data.json');
const DEST_JS = path.join(__dirname, '..', 'data', 'traps_data.js');

// Ordem de execucao dos eventos dentro de InvokeTrapEvent.NewData, conforme
// SkillData/InvokeTrapEvent no dump do PMDO. Cada fase ja vem em ordem de
// prioridade (Key.str[0]); a ordenacao explicita preserva essa garantia.
const FASES = [
  'BeforeTryActions', 'BeforeActions', 'OnActions', 'BeforeExplosions',
  'BeforeHits', 'OnHits', 'OnHitTiles', 'AfterActions'
];

// Normalizacao dos nomes com sigla (StatusID -> statusId, HPFraction ->
// hpFraction). Todos os demais escalares dos eventos sao preservados pela
// funcao parametrosGenericos; esta tabela apenas define os apelidos usados
// pelo motor e pelo teste, sem descartar campos funcionais do dump.
const PARAMETROS = {
  StatusBattleEvent: { StatusID: 'statusId' },
  StatusStackBattleEvent: { StatusID: 'statusId', Stack: 'stack' },
  StatusStateBattleEvent: { StatusID: 'statusId' },
  AffectHighestStatBattleEvent: { Stack: 'stack' },
  IndirectDamageEvent: { HPFraction: 'hpFraction' },
  IndirectElementDamageEvent: { HPFraction: 'hpFraction', Element: 'element' },
  CutHPDamageEvent: { HPFraction: 'hpFraction' },
  TransformItemEvent: { NewItem: 'newItem', PriorityItem: 'priorityItem' },
  RestoreBellyEvent: { Heal: 'heal' },
  RandomWarpEvent: { Distance: 'distance' },
  LaunchAllEvent: { Distance: 'distance' },
  WarpFoesToTileEvent: { Amount: 'amount', Distance: 'distance' },
  TriggerTrapEvent: { ExceptID: 'exceptId' },
  SpiteEvent: { PP: 'pp', LastSlotStatusID: 'lastSlotStatusId' },
  DisableBattleEvent: { StatusID: 'statusId', LastSlotStatusID: 'lastSlotStatusId' },
  ChangeToAbilityEvent: { TargetAbility: 'targetAbility' },
  SetItemStickyEvent: { Sticky: 'sticky', PriorityItem: 'priorityItem' },
  RemoveItemEvent: { BlockedByTerrain: 'blockedByTerrain' },
  DropItemEvent: { PriorityItem: 'priorityItem' },
  RemoveTrapEvent: {},
  RemoveTerrainStateEvent: {},
  RemoveStateStatusBattleEvent: {}
};

function lerJson(arquivo) {
  return JSON.parse(fs.readFileSync(arquivo, 'utf8').replace(/^\uFEFF/, ''));
}

function num(valor, padrao = 0) {
  return Number.isFinite(Number(valor)) ? Number(valor) : padrao;
}

function tipoDe(no) {
  return String((no && no.$type) || '').split(',')[0].trim().split('.').pop();
}

function prioridade(entrada) {
  const chaves = (entrada && entrada.Key && entrada.Key.str) || [];
  return num(chaves[0], 0);
}

function emOrdem(entradas) {
  return (Array.isArray(entradas) ? entradas : [])
    .slice()
    .sort((a, b) => prioridade(a) - prioridade(b));
}

// Converte a chave do dump para camelCase, incluindo siglas no inicio
// (HPFraction -> hpFraction, PP -> pp, StatusID -> statusID).
function chaveGenerica(chave) {
  const sigla = /^[A-Z]+/.exec(chave);
  if (!sigla) return chave;
  const frase = sigla[0];
  if (frase.length === 1) return frase.toLowerCase() + chave.slice(1);
  if (/[a-z]/.test(chave.charAt(frase.length))) {
    return frase.slice(0, -1).toLowerCase() + frase.slice(-1) + chave.slice(frase.length);
  }
  return frase.toLowerCase() + chave.slice(frase.length);
}

// Preserva todos os escalares funcionais do evento. O unico campo ignorado
// explicitamente e $type (ja exportado como "evento"); strings vazias e
// estruturas aninhadas (Msg, Anims, States) nao sao parametros de execucao.
function parametrosGenericos(no) {
  const out = {};
  for (const [chave, valor] of Object.entries(no)) {
    if (chave === '$type' || valor === null || valor === '') continue;
    if (typeof valor !== 'string' && typeof valor !== 'number' && typeof valor !== 'boolean') continue;
    out[chaveGenerica(chave)] = valor;
  }
  return out;
}

function parametrosEvento(no) {
  const evento = tipoDe(no);
  const campos = PARAMETROS[evento] || {};
  // Comecamos do dump completo e so renomeamos os campos catalogados: assim
  // PriorityItem, os quatro stats e LastSlotStatusID nao sao perdidos.
  const out = parametrosGenericos(no);
  for (const [origem, destino] of Object.entries(campos)) {
    if (no[origem] === undefined) continue;
    delete out[chaveGenerica(origem)];
    out[destino] = no[origem];
  }
  // StatusStateBattleEvent guarda a duracao em CountDownState.Counter
  // (ex.: immobilized por 5 turnos na trap_sticky).
  if (evento === 'StatusStateBattleEvent') {
    const estado = (no.States || [])[0] || {};
    if (estado.Counter !== undefined) out.counter = num(estado.Counter, 0);
  }
  return out;
}

// TriggerUnderfootEvent e o gatilho de pisar, nao um efeito. Os efeitos vem
// dos eventos dentro de InvokeTrapEvent.NewData, que e onde o PMDO aplica
// status, dano, itens, movimento e remocoes.
function extrairEfeitos(obj) {
  const efeitos = [];
  for (const campo of ['LandedOnTiles', 'InteractWithTiles']) {
    for (const entrada of emOrdem(obj[campo])) {
      const valor = entrada.Value || {};
      if (!/InvokeTrapEvent/.test(valor.$type || '')) continue;
      const novo = valor.NewData || {};
      for (const fase of FASES) {
        for (const item of emOrdem(novo[fase])) {
          const alvo = item.Value || {};
          const evento = tipoDe(alvo);
          if (!evento) continue;
          efeitos.push({ evento, ...parametrosEvento(alvo) });
        }
      }
    }
  }
  return efeitos;
}

function spriteDe(id, obj) {
  const anim = String((obj.Anim && obj.Anim.AnimIndex) || '');
  const candidatos = [anim, id.replace(/^trap_/, 'Trap_')];
  for (const nome of candidatos) {
    if (nome && fs.existsSync(path.join(SPRITE_DIR, nome + '.png'))) return nome;
  }
  return anim || id;
}

// Um EffectTile de zona e um objeto com TileLoc, ID e Revealed. Varremos o
// JSON inteiro porque esses objetos ficam aninhados em Spawn/Picker/SpawnList.
function idsComSpawn(ids) {
  const encontrados = new Set();
  const visitar = (no) => {
    if (!no || typeof no !== 'object') return;
    if (!Array.isArray(no) && no.TileLoc && ids.has(no.ID)) encontrados.add(no.ID);
    for (const valor of Object.values(no)) visitar(valor);
  };
  for (const arquivo of fs.readdirSync(ZONE_DIR).sort()) {
    if (!arquivo.endsWith('.json')) continue;
    const dados = lerJson(path.join(ZONE_DIR, arquivo));
    visitar(dados.Object || dados);
  }
  return encontrados;
}

const arquivos = fs.readdirSync(TILE_DIR)
  .filter((arquivo) => arquivo.endsWith('.json'))
  .sort();

// A primeira passagem so identifica os IDs das 29 traps, para que a leitura
// das zonas possa descartar EffectTile de outros sistemas.
const tiles = [];
for (const arquivo of arquivos) {
  const obj = lerJson(path.join(TILE_DIR, arquivo)).Object || {};
  if (num(obj.StepType, -1) !== 3) continue;
  tiles.push({ id: arquivo.replace(/\.json$/, ''), obj });
}
const idsTraps = new Set(tiles.map((tile) => tile.id));
const spawn = idsComSpawn(idsTraps);

const traps = {};
for (const { id, obj } of tiles) {
  const invocacoes = [];
  for (const campo of ['LandedOnTiles', 'InteractWithTiles']) {
    for (const entrada of emOrdem(obj[campo])) {
      const valor = entrada.Value || {};
      if (/InvokeTrapEvent/.test(valor.$type || '')) invocacoes.push(valor);
    }
  }
  const inv = invocacoes[0] || {};
  const hb = inv.HitboxAction || {};
  const ex = inv.Explosion || {};
  const alvos = num(hb.TargetAlignments, num(ex.TargetAlignments, 0));

  traps[id] = {
    id,
    nome: String((obj.Name && obj.Name.DefaultText) || id),
    raio: Math.max(num(hb.Range, 0), num(ex.Range, 0)),
    oneTime: !!inv.OneTime,
    revealedInicial: obj.Revealed === true,
    alvos,
    blockItem: !!obj.BlockItem,
    sprite: spriteDe(id, obj),
    spawn: spawn.has(id),
    efeitos: extrairEfeitos(obj),
    hitTiles: !!(hb.HitTiles || ex.HitTiles),
    explosion: {
      range: num(ex.Range, 0),
      hitTiles: !!ex.HitTiles,
      targetAlignments: num(ex.TargetAlignments, 0),
      speed: num(ex.Speed, 0)
    }
  };
}

const saida = {
  geradoEm: new Date().toISOString().slice(0, 10),
  fonte: 'PMDO 0.8.12 Data/Tile (StepType 3: trap_*.json e tile_wonder.json) + Data/Zone (EffectTile.ID para spawn)',
  traps
};

fs.writeFileSync(DEST_JSON, JSON.stringify(saida, null, 2));
fs.writeFileSync(DEST_JS,
  '// GERADO AUTOMATICAMENTE por tools/export_traps.js - NAO EDITE A MAO\n' +
  '// Fonte: PMDO 0.8.12 Data/Tile (StepType 3) + Data/Zone (EffectTile.ID)\n' +
  'window.TRAPS_DATA = ' + JSON.stringify(saida) + ';\n');

const comEfeito = Object.values(traps).filter((trap) => trap.efeitos.length > 0).length;
const comSpawn = Object.values(traps).filter((trap) => trap.spawn).length;
console.log('Traps exportadas: ' + Object.keys(traps).length);
console.log('Com efeito: ' + comEfeito + ' | com spawn: ' + comSpawn);
console.log('Gerado: ' + DEST_JSON + ' | ' + DEST_JS);
