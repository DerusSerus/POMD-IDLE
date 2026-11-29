// Gera F:/POMD IDLE/data/zone_spawns.json
// Extrai dos Data/Zone do PMDO (workspace) apenas os TeamSpawnZoneStep de cada
// zona — espécie por espécie com dex/gen/nível/faixa de andares/taxa — e mapeia
// cada espécie para a CHAVE usada pelo POMD IDLE (pastas do AnimDataLoader).
// Todas as espécies são preservadas (qualquer geração); a gen fica registrada
// em "gen" para ativação futura. O jogo filtra por GERACOES_ATIVAS.
const fs = require('fs');
const path = require('path');

const PMDO = 'F:/POMD IDLE/third_party/PMDOSetup/PMDO/Data';
const SAIDA = 'F:/POMD IDLE/data/zone_spawns.json';
const ANIM_LOADER = 'F:/POMD IDLE/src/data/AnimDataLoader.js';

// IDs canonicos de Data/Terrain e os que realmente representam um terreno
// gerado (os tres basicos do mapa binario nao entram na camada informativa).
const TIPOS_TERRENO = new Set(['floor', 'floor_cloud', 'grass', 'water', 'water_poison', 'lava', 'pit', 'unbreakable', 'wall']);
const TIPOS_GERADOS = new Set(['floor_cloud', 'grass', 'water', 'water_poison', 'lava', 'pit']);
const SAIDA_TERRENOS = 'F:/POMD IDLE/data/terrenos_zone.json';

// MapTextureStep so escolhe texturas (MapTextureStep.cs:69-103); os terrenos
// vem dos nos Tile/Terrain.Data.ID nos GenSteps e nos tiles dos mapas.
function coletarTerrenos(no, chave, achados) {
  if (!no || typeof no !== 'object') return;
  if (Array.isArray(no)) {
    for (const v of no) coletarTerrenos(v, chave, achados);
    return;
  }
  const tipo = String(no['$type'] || '');
  if (TIPOS_TERRENO.has(no.ID) &&
      (chave === 'Terrain' || chave === 'Data' || chave === 'Tiles' || tipo.includes('Tile'))) {
    achados.add(no.ID);
  }
  for (const [k, v] of Object.entries(no)) coletarTerrenos(v, k, achados);
}

function load(p) {
  return JSON.parse(fs.readFileSync(p, 'utf8').replace(/^﻿/, ''));
}

// O JSON publicado acumula enriquecimentos feitos a parte (specifiedSkills,
// intrinsic, spawnFeatures, movesOffStartAt, itemSpawn) e a decisao de quais
// geracoes estao ativas. Regenerar so pode trocar os dados que este script
// extrai do PMDO; todo o resto vem do arquivo anterior.
const anterior = fs.existsSync(SAIDA) ? load(SAIDA) : null;
function mesclarEntradas(novas, antigas) {
  if (!Array.isArray(novas) || !Array.isArray(antigas)) return;
  const porChave = new Map();
  for (const antiga of antigas) {
    const chave = [antiga.especie, antiga.nivelMin, antiga.nivelMax].join('|');
    if (!porChave.has(chave)) porChave.set(chave, []);
    porChave.get(chave).push(antiga);
  }
  const consumidas = new Map();
  for (const nova of novas) {
    const chave = [nova.especie, nova.nivelMin, nova.nivelMax].join('|');
    const lista = porChave.get(chave);
    if (!lista) continue;
    const indice = consumidas.get(chave) || 0;
    consumidas.set(chave, indice + 1);
    const velha = lista[indice];
    if (!velha) continue;
    for (const campo of Object.keys(velha)) {
      if (!(campo in nova)) nova[campo] = velha[campo];
    }
  }
}

const genDe = (dex) =>
  dex <= 151 ? 1 : dex <= 251 ? 2 : dex <= 386 ? 3 : dex <= 493 ? 4 :
  dex <= 649 ? 5 : dex <= 721 ? 6 : dex <= 809 ? 7 : dex <= 905 ? 8 : 9;

// 1) dex -> chave do jogo (ex.: "caterpie" -> 0010) a partir do AnimDataLoader.js
const loaderTxt = fs.readFileSync(ANIM_LOADER, 'utf8');
const chavePorDex = {}; // Numero do dex 4 dígitos -> chave
const re = /'?([A-Za-z0-9_]+)'?:\s*'SpriteCollab\/sprite\/(\d{4})'/g;
let mch;
while ((mch = re.exec(loaderTxt)) !== null) {
  chavePorDex[Number(mch[2])] = mch[1];
}
console.log('chaves mapeadas do AnimDataLoader:', Object.keys(chavePorDex).length);

// 2) espécie PMDO -> dex (Data/Monster) e nome de exibição
const dexPorEspecie = {};
const nomePorEspecie = {};
for (const f of fs.readdirSync(path.join(PMDO, 'Monster'))) {
  if (!f.endsWith('.json')) continue;
  try {
    const mg = load(path.join(PMDO, 'Monster', f));
    const o = mg.Object || mg;
    dexPorEspecie[f.replace(/\.json$/, '')] = o.IndexNum;
    nomePorEspecie[f.replace(/\.json$/, '')] = String(o.Name?.DefaultText || f.replace(/\.json$/, ''));
  } catch { /* ignora arquivos inválidos */ }
}

// 3) zonas -> spawns enxutos
const zonas = [];
for (const f of fs.readdirSync(path.join(PMDO, 'Zone'))) {
  if (!f.endsWith('.json')) continue;
  let z;
  try { z = load(path.join(PMDO, 'Zone', f)); } catch { continue; }
  const obj = z.Object || {};
  const nome = String(obj.Name?.DefaultText || f.replace(/\.json$/, '')).split('\n')[0];
  const equipe = [];
  const especificos = [];
  for (const seg of obj.Segments || []) {
    for (const step of seg.ZoneSteps || []) {
      const t = String(step['$type'] || '');
      if (!t.includes('TeamSpawnZoneStep')) continue;
      const extrair = (s, destino) => {
        const inner = s?.Spawn?.Spawn;
        const sp = inner?.BaseForm?.Species;
        if (!sp) return;
        const dex = dexPorEspecie[sp] || 0;
        destino.push({
          especie: sp,
          forma: Number(inner?.BaseForm?.Form) || 0,
          dex,
          gen: genDe(dex),
          chave: chavePorDex[dex] || null,
          nome: nomePorEspecie[sp] || sp,
          nivelMin: Number(inner?.Level?.Min) || 1,
          nivelMax: Number(inner?.Level?.Max) || 1,
          alcanceMin: Number(s?.Range?.Min) || 0,
          alcanceMax: Number(s?.Range?.Max) || 99,
          rate: Number(s?.Rate) || 1,
          tatica: String(inner?.Tactic || ''),
        });
      };
      for (const s of step.Spawns || []) extrair(s, equipe);
      for (const s of step.SpecificSpawns || []) extrair(s, especificos);
    }
  }
  // População inicial (canônico PlaceRandomMobsStep, piso a piso). Cada step
  // descreve QUANTOS times nascem e o tipo de picker:
  //   equipe 'pool'  -> TeamContextSpawner (sorteia do TeamSpawns do piso):
  //                     usado como população aleatória do andar
  //   equipe 'fixas' -> LoopedTeamSpawner (SpecificTeamSpawner: espécies FIXAS
  //                     de história, ex.: Snorlax no Sleeping Caldera, Ralts
  //                     fugindo). Guardado no JSON para tratamento futuro;
  //                     o jogo não os spawna por enquanto
  // amountType RandDecay (LoopedTeamSpawner): Min + (Rate%)^k sequencial.
  const populacaoInicial = [];
  // Reposição (canônico ProcessMapTurnEnd + MobSpawnSettingsStep): cada ANDAR
  // do PMDO define MaxFoes (inimigos vivos máximos) e RespawnTime (de quantas
  // em quantas rodadas a cota é checada). Extrai piso a piso.
  // Pisos em array (LayeredSegment) são sequenciais (piso 0 = B1F); pisos em
  // objeto (StairsFloorGen, ex.: Training Maze) trazem o índice na chave.
  const reposicao = [];
  // Visibilidade por piso (canonico MapDataStep: TileSight/CharSight e raios).
  const visao = [];
  // Clima inicial do piso (canonico DefaultMapStatusStep com SetterID default_weather).
  const climasIniciais = [];
  // Limite de turnos do piso (canonico MapTimeLimitStep.TimeLimit).
  const limitesTurnos = [];
  // Terrenos gerados no piso (IDs canonicos de Data/Terrain).
  const terrenos = [];
  let pisoGlobal = 0;
  for (const seg of obj.Segments || []) {
    const raw = seg.Floors;
    let pisos = [];
    // SingularSegment com FloorSpan < 0 serve o mesmo BaseFloor a qualquer piso
    // (RogueEssence ZoneSegment.cs:135-139). Registramos com piso -1 para uso
    // como limite fallback quando o piso nao tiver MapTimeLimitStep explicito.
    if (seg.BaseFloor && Number(seg.FloorSpan) < 0) {
      const achadosBase = new Set();
      coletarTerrenos(seg.BaseFloor, '', achadosBase);
      const tiposBase = [...achadosBase].filter(t => TIPOS_GERADOS.has(t)).sort();
      if (tiposBase.length) terrenos.push({ piso: -1, tipos: tiposBase });
      for (const gs of seg.BaseFloor.GenSteps || []) {
        const v = gs.Value;
        const t = String(v?.['$type'] || '');
        if (!t.includes('MapTimeLimitStep')) continue;
        const limite = Number(v.TimeLimit);
        if (Number.isFinite(limite) && limite > 0) {
          limitesTurnos.push({ piso: -1, limite: limite | 0 });
        }
      }
    }
    if (Array.isArray(raw)) {
      pisos = raw.map((floor, i) => ({ floor, piso: pisoGlobal + i, advance: true }));
      pisoGlobal += raw.length;
    } else if (raw && typeof raw === 'object') {
      pisos = Object.entries(raw).map(([k, floor]) => ({ floor, piso: Number(k), advance: false }));
    }
    for (const { floor, piso } of pisos) {
      const achados = new Set();
      coletarTerrenos(floor, '', achados);
      const tiposGerados = [...achados].filter(t => TIPOS_GERADOS.has(t)).sort();
      if (tiposGerados.length) {
        terrenos.push({ piso: Number.isFinite(piso) ? piso : 0, tipos: tiposGerados });
      }
      for (const gs of floor.GenSteps || []) {
        const v = gs.Value;
        const t = String(v?.['$type'] || '');
        if (t.includes('PlaceRandomMobsStep')) {
          const spawn = v.Spawn || {};
          const spawnTipo = String(spawn['$type'] || '');
          const filtros = (v.Filters || []).map(f => String(f['$type'] || '').split('.').pop().split(',')[0]);
          const clumpFactor = Number(v.ClumpFactor);
          if (spawnTipo.includes('TeamContextSpawner')) {
            const amount = spawn.Amount || {};
            populacaoInicial.push({
              piso, equipe: 'pool',
              min: Number(amount.Min) || 0, max: Number(amount.Max) || 0,
              clumpFactor: Number.isFinite(clumpFactor) ? clumpFactor : 100,
              includeHalls: Boolean(v.IncludeHalls), filtros,
            });
          } else if (spawnTipo.includes('LoopedTeamSpawner')) {
            const amb = spawn.AmountSpawner || {};
            const amountType = String(amb['$type'] || '').includes('RandDecay') ? 'RandDecay' : 'RandRange';
            const rate = Number(amb.Rate);
            const entrada = {
              piso, equipe: 'fixas', amountType,
              min: Number(amb.Min) || 0, max: Number(amb.Max) || 0,
              clumpFactor: Number.isFinite(clumpFactor) ? clumpFactor : 100,
              includeHalls: Boolean(v.IncludeHalls), filtros,
            };
            if (amountType === 'RandDecay') entrada.rate = Number.isFinite(rate) ? rate : 70;
            populacaoInicial.push(entrada);
          }
          continue;
        }
        if (t.includes('MapDataStep')) {
          const lerSight = (valor, padrao) => {
            const numero = Number(valor);
            return Number.isFinite(numero) ? numero | 0 : padrao;
          };
          visao.push({
            piso: Number.isFinite(piso) ? piso : 0,
            tileSight: lerSight(v.TileSight, 0),
            charSight: lerSight(v.CharSight, 0),
            tileSightRadius: lerSight(v.TileSightRadius, -1),
            charSightRadius: lerSight(v.CharSightRadius, -1),
          });
          continue;
        }
        if (t.includes('MapTimeLimitStep')) {
          const limite = Number(v.TimeLimit);
          if (Number.isFinite(limite) && limite > 0) {
            limitesTurnos.push({ piso: Number.isFinite(piso) ? piso : 0, limite: limite | 0 });
          }
          continue;
        }
        if (t.includes('DefaultMapStatusStep') && v.SetterID === 'default_weather') {
          const ids = Array.isArray(v.DefaultMapStatus)
            ? v.DefaultMapStatus.map(id => String(id)).filter(Boolean) : [];
          if (ids.length) climasIniciais.push({ piso: Number.isFinite(piso) ? piso : 0, ids });
          continue;
        }
        if (!t.includes('MobSpawnSettingsStep')) continue;
        const rep = v.Respawn || {};
        reposicao.push({
          piso: Number.isFinite(piso) ? piso : 0,
          maxFoes: Number(rep.MaxFoes) || Number(v.MaxFoes) || 6,
          respawnTime: Number(rep.RespawnTime) || Number(v.RespawnTime) || 80,
          tipo: String(rep['$type'] || 'PMDC.Dungeon.RespawnFromEligibleEvent, PMDC').split('.').pop().split(',')[0],
        });
      }
    }
  }
  reposicao.sort((a, b) => a.piso - b.piso);
  populacaoInicial.sort((a, b) => a.piso - b.piso);
  visao.sort((a, b) => a.piso - b.piso);
  climasIniciais.sort((a, b) => a.piso - b.piso);
  limitesTurnos.sort((a, b) => a.piso - b.piso);
  terrenos.sort((a, b) => a.piso - b.piso);

  // Direção da escada por andar. Fonte canônica: GenSteps de cada piso com
  // MapTileStep (Tile.ID) ou FloorStairsStep (Exits[].Tile.ID). O índice em
  // Key.str[0] é o piso 0-indexado do PMDO (piso 0 = B1F/1F do jogador).
  const escadas = [];
  const pisosVistos = new Set();
  for (const seg of obj.Segments || []) {
    const raw = seg.Floors;
    const pisos = Array.isArray(raw)
      ? raw.map((floor, i) => ({ floor, piso: i }))
      : Object.entries(raw || {}).map(([k, floor]) => ({ floor, piso: Number(k) }));
    for (const { floor, piso } of pisos) {
      if (!Number.isFinite(piso) || pisosVistos.has(piso)) continue;
      pisosVistos.add(piso);
      for (const gs of floor?.GenSteps || []) {
        const v = gs?.Value;
        const tipo = String(v?.['$type'] || '');
        let id = '';
        if (tipo.includes('MapTileStep')) id = String(v?.Tile?.ID || '');
        else if (tipo.includes('FloorStairsStep')) id = String(v?.Exits?.[0]?.Tile?.ID || '');
        if (id !== 'stairs_go_up' && id !== 'stairs_go_down') continue;
        // O Key.str do GenStep e a PRIORIDADE do step (ex.: 2), nao o piso.
        // O piso vem do indice do array Floors (ou da chave do objeto).
        escadas.push({
          piso,
          id,
          tileStates: Array.isArray(v?.Tile?.TileStates)
            ? v.Tile.TileStates.map(st => String(st?.['$type'] || '').split('.').pop().split(',')[0]).filter(Boolean)
            : []
        });
      }
    }
  }
  escadas.sort((a, b) => a.piso - b.piso);

  const ativas = equipe.filter(e => e.gen === 1 && e.chave).length;
  zonas.push({
    id: f.replace(/\.json$/, ''),
    nome,
    nivelPMDO: Number(obj.Level) || 999,
    equipe,
    especificos,
    reposicao,
    populacaoInicial,
    escadas,
    visao,
    climasIniciais,
    limitesTurnos,
    terrenos,
    gen1Ativas: ativas,
  });
}
// Jornada sugerida: zonas ordenadas pelo nível recomendado do PMDO (empate: nome)
zonas.sort((a, b) => (a.nivelPMDO - b.nivelPMDO) || String(a.nome).localeCompare(String(b.nome)));

const saida = {
  geradoEm: new Date().toISOString().slice(0, 10),
  fonte: 'PMDO 0.8.12 Data/Zone (TeamSpawnZoneStep + MobSpawnSettingsStep + PlaceRandomMobsStep + MapDataStep + MapTimeLimitStep) + Data/Monster (IndexNum)',
  geracoesAtivas: [1],
  zonas,
};
// Preserva decisoes e enriquecimentos que nao vem do Data/Zone.
if (anterior) {
  if (Array.isArray(anterior.geracoesAtivas)) saida.geracoesAtivas = anterior.geracoesAtivas;
  const porId = new Map((anterior.zonas || []).map(z => [z.id, z]));
  for (const zona of saida.zonas) {
    const velha = porId.get(zona.id);
    if (velha) mesclarEntradas(zona.equipe, velha.equipe);
  }
}

fs.mkdirSync(path.dirname(SAIDA), { recursive: true });
fs.writeFileSync(SAIDA, JSON.stringify(saida, null, 2));

// Bundle separado de terrenos, na mesma ordem de zonas do bundle principal.
// Cada entrada guarda os IDs canonicos de Data/Terrain encontrados nos GenSteps
// do piso. piso -1 = BaseFloor de SingularSegment (serve qualquer andar).
const saidaTerrenos = {
  geradoEm: saida.geradoEm,
  fonte: 'PMDO 0.8.12 Data/Zone (Tile/Terrain.Data.ID nos GenSteps) + Data/Terrain (IDs)',
  zonas: zonas.map(z => ({ id: z.id, terrenos: z.terrenos })),
};
fs.mkdirSync(path.dirname(SAIDA_TERRENOS), { recursive: true });
fs.writeFileSync(SAIDA_TERRENOS, JSON.stringify(saidaTerrenos, null, 2));
console.log('zonas:', zonas.length, '| arquivo:', SAIDA, '| KB:', Math.round(fs.statSync(SAIDA).size / 1024));
console.log('terrenos:', zonas.reduce((n, z) => n + z.terrenos.length, 0), 'pisos | arquivo:', SAIDA_TERRENOS);
for (const z of zonas) {
  const rp = z.reposicao || [];
  const pi = z.populacaoInicial || [];
  const p0 = pi.find(p => p.piso === 0);
  const pisosOk = new Set(pi.filter(p => p.equipe === 'pool').map(p => p.piso)).size;
  console.log(String(z.nivelPMDO).padStart(3), '|', z.id, '|', z.nome, '| gen1 ativas:', z.gen1Ativas, '| reposição pisos:', rp.length, '| população inicial pisos:', pisosOk, p0 ? `(piso 0: ${p0.equipe} ${p0.min}-${p0.max}, clump ${p0.clumpFactor})` : '(sem step no piso 0)');
}
