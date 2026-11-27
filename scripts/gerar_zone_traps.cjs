// Gera data/zone_traps.json a partir dos JSONs canonicos de Data/Zone do PMDO.
// Segue o padrao de scripts/gerar_zone_spawns.cjs: percorre Segments[].Floors[]
// com piso global para arrays/advance e le GenSteps[].Value. Apenas steps de
// EffectTile entram na tabela; o campo Revealed de cada Spawn e a fonte
// canonica de revelacao usada na geracao (os JSONs de Data/Tile nao trazem
// esse campo nos tiles de armadilha).
const fs = require('fs');
const path = require('path');

const PMDO = 'F:/POMD IDLE/third_party/PMDOSetup/PMDO/Data';
const SAIDA = path.join(__dirname, '..', 'data', 'zone_traps.json');

function load(p) {
  return JSON.parse(fs.readFileSync(p, 'utf8').replace(/^\uFEFF/, ''));
}

const inteiro = (valor) => {
  const numero = Number(valor);
  return Number.isFinite(numero) ? Math.max(0, Math.trunc(numero)) : 0;
};

// RandRange e ContextSpawner.Amount serializam Min/Max no JSON do PMDO.
function lerFaixa(amount) {
  const min = inteiro(amount?.Min);
  return { min, max: Math.max(min, inteiro(amount?.Max)) };
}

// Apenas IDs de armadilha (e tile_wonder) sao spawnaveis como armadilha.
// As cinco orfas do cânone nao tem efeito e ficam fora do pool de spawn.
const ORFAS = new Set([
  'trap_pokemon', 'trap_pitfall', 'trap_discord',
  'trap_emera_swap', 'trap_emera_crush',
]);
function ehArmadilha(id) {
  return (id === 'tile_wonder' || id.startsWith('trap_')) && !ORFAS.has(id);
}

function entradaPool(spawn, rate) {
  const taxa = Number(rate);
  return {
    id: String(spawn?.ID || ''),
    revealed: Boolean(spawn?.Revealed),
    rate: Number.isFinite(taxa) ? taxa : 0,
  };
}

// PickerSpawner -> LoopedRand/SpawnList -> $values[].{Spawn, Rate}.
function poolDoPicker(spawn) {
  const valores = spawn?.Picker?.Spawner?.$values || [];
  return valores
    .map((item) => entradaPool(item?.Spawn, item?.Rate))
    .filter((entrada) => ehArmadilha(entrada.id));
}

// ContextSpawner nao carrega o pool: ele vem do TileSpawnZoneStep da zona,
// cujas entradas tem Range de pisos (Min/Max) no cânone.
function poolDoTileSpawnZone(obj, piso) {
  const pool = [];
  for (const segmento of obj.Segments || []) {
    for (const step of segmento.ZoneSteps || []) {
      if (!String(step?.['$type'] || '').includes('TileSpawnZoneStep')) continue;
      for (const spawn of step.Spawns || []) {
        const faixa = spawn?.Range || {};
        const min = Number(faixa.Min);
        const max = Number(faixa.Max);
        if (Number.isFinite(min) && piso < min) continue;
        if (Number.isFinite(max) && piso > max) continue;
        const entrada = entradaPool(spawn?.Spawn, spawn?.Rate);
        if (ehArmadilha(entrada.id)) pool.push(entrada);
      }
    }
  }
  return pool;
}

const zonas = [];
for (const arquivo of fs.readdirSync(path.join(PMDO, 'Zone'))) {
  if (!arquivo.endsWith('.json')) continue;
  let z;
  try {
    z = load(path.join(PMDO, 'Zone', arquivo));
  } catch {
    continue;
  }
  const obj = z.Object || {};
  const armadilhas = [];
  let pisoGlobal = 0;
  for (const segmento of obj.Segments || []) {
    const bruto = segmento.Floors;
    let pisos = [];
    if (Array.isArray(bruto)) {
      pisos = bruto.map((floor, indice) => ({ floor, piso: pisoGlobal + indice }));
      pisoGlobal += bruto.length;
    } else if (bruto && typeof bruto === 'object') {
      pisos = Object.entries(bruto).map(([chave, floor]) => ({ floor, piso: Number(chave) }));
    }
    for (const { floor, piso } of pisos) {
      for (const gs of floor?.GenSteps || []) {
        const step = gs?.Value;
        const tipo = String(step?.['$type'] || '');
        const modo = tipo.includes('SpacedRoomSpawnStep') ? 'spaced'
          : tipo.includes('RandomRoomSpawnStep') ? 'random'
            : null;
        if (!modo) continue;
        const spawn = step.Spawn || {};
        if (!String(spawn['$type'] || '').includes('EffectTile')) continue;

        let min = 0;
        let max = 0;
        let pool = [];
        if (spawn.Picker) {
          ({ min, max } = lerFaixa(spawn.Picker.AmountSpawner));
          pool = poolDoPicker(spawn);
        } else if (String(spawn['$type'] || '').includes('ContextSpawner')) {
          ({ min, max } = lerFaixa(spawn.Amount));
          pool = poolDoTileSpawnZone(obj, piso);
        } else {
          continue;
        }
        if (pool.length === 0) continue;

        const percentual = Number(step.SuccessPercent);
        armadilhas.push({
          piso,
          modo,
          min,
          max,
          // O cânone nao serializa um contador proprio: o teto da faixa de
          // quantidade e o limite de tentativas de colocacao do step.
          tentativas: max,
          successPercent: Number.isFinite(percentual) ? percentual : 100,
          includeHalls: Boolean(step.IncludeHalls),
          pool,
        });
      }
    }
  }
  zonas.push({
    id: arquivo.replace(/\.json$/, ''),
    armadilhas,
  });
}
zonas.sort((a, b) => String(a.id).localeCompare(String(b.id)));

const saida = {
  geradoEm: new Date().toISOString().slice(0, 10),
  fonte: 'PMDO 0.8.12 Data/Zone (SpacedRoomSpawnStep + RandomRoomSpawnStep + PickerSpawner/LoopedRand/SpawnList + ContextSpawner + TileSpawnZoneStep)',
  zonas,
};
fs.mkdirSync(path.dirname(SAIDA), { recursive: true });
fs.writeFileSync(SAIDA, JSON.stringify(saida, null, 2));
const totalPassos = zonas.reduce((soma, zona) => soma + zona.armadilhas.length, 0);
console.log('zonas:', zonas.length, '| passos:', totalPassos,
  '| com armadilhas:', zonas.filter((zona) => zona.armadilhas.length > 0).length,
  '| arquivo:', SAIDA, '| KB:', Math.round(fs.statSync(SAIDA).size / 1024));
