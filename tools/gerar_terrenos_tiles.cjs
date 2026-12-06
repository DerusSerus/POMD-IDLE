'use strict';
/**
 * gerar_terrenos_tiles.cjs - Extrator offline dos autotiles de terrenos especiais do PMDO
 * =======================================================================================
 * Fontes canonicas (somente leitura):
 *   - third_party/PMDOSetup/PMDO/Data/AutoTile/*.json
 *       (153 *_secondary + 5 tall_grass* + 4 especiais usados em TextureMap/WaterTileset)
 *   - third_party/PMDOSetup/PMDO/Content/Tile/*.tile
 *       (formato RogueEssence ImportHelper.SaveTileSheet)
 *   - third_party/PMDOSetup/PMDO/Data/Zone/*.json
 *       (MapDictTextureStep.TextureMap e MapTextureStep.WaterTileset por zona/piso)
 *
 * Regras canonicas seguidas (RogueEssence C#):
 *   - AutoTileAdjacent.cs: 47 mascaras canonicas (0x00..0xFF), fallback TilexFF.
 *   - AutoTileBase.cs: SelectTileVariant sobre ReNoise (1..3 variantes por mascara).
 *   - TileLayer.cs: multiplas camadas com Frames e FrameLength (em frames de 60 FPS).
 *   - MapTextureStep.cs / MapDictTextureStep.cs: mapeamento terreno -> autotile por andar.
 *
 * Saidas:
 *   - assets/tiles/terrenos/<autotile_id>.png   (spritesheet 24x24 deduplicado)
 *   - assets/tiles/terrenos/<autotile_id>.json  (mascaras -> variantes -> camadas animadas)
 *   - assets/tiles/terrenos/terrenos_manifest.js (indice leve window.TERRENOS_TILES_MANIFEST)
 *   - data/zone_terrain_tilesets.json           (mapeamento canonico zona/andar -> autotiles)
 */

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const crypto = require('crypto');

const PROJ = path.resolve(__dirname, '..');
const PMDO = path.join(PROJ, 'third_party', 'PMDOSetup', 'PMDO');
const AUTO_DIR = path.join(PMDO, 'Data', 'AutoTile');
const TILE_DIR = path.join(PMDO, 'Content', 'Tile');
const ZONE_DIR = path.join(PMDO, 'Data', 'Zone');

const SAIDA_DIR = path.join(PROJ, 'assets', 'tiles', 'terrenos');
const SAIDA_MANIFEST_JS = path.join(SAIDA_DIR, 'terrenos_manifest.js');
const SAIDA_ZONE_MAP = path.join(PROJ, 'data', 'zone_terrain_tilesets.json');

const TW = 24;
const TH = 24;
const VERSAO = '20261206_terrenos_pmdo_v1';

// As 47 mascaras canonicas do AutoTileAdjacent.cs
const MASCARAS_CANONICAS = [
  0x00, 0x01, 0x02, 0x03, 0x13, 0x04, 0x05, 0x06, 0x26, 0x07,
  0x17, 0x27, 0x37, 0x08, 0x09, 0x89, 0x0A, 0x0B, 0x1B, 0x8B,
  0x9B, 0x0C, 0x4C, 0x0D, 0x4D, 0x8D, 0xCD, 0x0E, 0x2E, 0x4E,
  0x6E, 0x0F, 0x1F, 0x2F, 0x3F, 0x4F, 0x5F, 0x6F, 0x7F, 0x8F,
  0x9F, 0xAF, 0xBF, 0xCF, 0xDF, 0xEF, 0xFF
];

function lerJson(p) {
  let s = fs.readFileSync(p, 'utf8');
  if (s.charCodeAt(0) === 0xFEFF) s = s.slice(1);
  return JSON.parse(s);
}

// ---------------------------------------------------------------------------
// PNG: decodificador e codificador puros em Node.js (sem dependencias)
// ---------------------------------------------------------------------------
const CRC_TAB = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
  CRC_TAB[n] = c >>> 0;
}
function crc32(buf) {
  let c = 0xFFFFFFFF;
  for (let i = 0; i < buf.length; i++) c = CRC_TAB[(c ^ buf[i]) & 0xFF] ^ (c >>> 8);
  return (c ^ 0xFFFFFFFF) >>> 0;
}

function pngDecode(buf) {
  if (buf.length < 8 || buf[0] !== 0x89 || buf[1] !== 0x50 || buf[2] !== 0x4E || buf[3] !== 0x47) {
    throw new Error('Assinatura PNG invalida');
  }
  let pos = 8;
  let w = 0, h = 0, bd = 0, ct = 0;
  let plte = null, trns = null;
  const idat = [];
  while (pos + 8 <= buf.length) {
    const len = buf.readUInt32BE(pos);
    const typ = buf.toString('ascii', pos + 4, pos + 8);
    const ch = buf.subarray(pos + 8, pos + 8 + len);
    if (typ === 'IHDR') {
      w = ch.readUInt32BE(0);
      h = ch.readUInt32BE(4);
      bd = ch[8];
      ct = ch[9];
      if (ch[12] !== 0) throw new Error('PNG entrelacado nao suportado');
    } else if (typ === 'PLTE') {
      plte = ch;
    } else if (typ === 'tRNS') {
      trns = ch;
    } else if (typ === 'IDAT') {
      idat.push(ch);
    } else if (typ === 'IEND') {
      break;
    }
    pos += 12 + len;
  }
  if (!w || !h) throw new Error('IHDR ausente');
  if (bd !== 8) throw new Error('Bit depth nao suportado: ' + bd);
  const bppMap = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 };
  const ncanais = bppMap[ct];
  if (!ncanais) throw new Error('Color type nao suportado: ' + ct);

  const raw = zlib.inflateSync(Buffer.concat(idat));
  const stride = w * ncanais;
  const rgba = Buffer.alloc(w * h * 4);
  let prev = Buffer.alloc(stride);
  let p = 0;

  for (let y = 0; y < h; y++) {
    const ft = raw[p++];
    const line = Buffer.from(raw.subarray(p, p + stride));
    p += stride;

    if (ft === 1) {
      for (let i = ncanais; i < stride; i++) line[i] = (line[i] + line[i - ncanais]) & 255;
    } else if (ft === 2) {
      for (let i = 0; i < stride; i++) line[i] = (line[i] + prev[i]) & 255;
    } else if (ft === 3) {
      for (let i = 0; i < stride; i++) {
        const a = i >= ncanais ? line[i - ncanais] : 0;
        line[i] = (line[i] + ((a + prev[i]) >> 1)) & 255;
      }
    } else if (ft === 4) {
      for (let i = 0; i < stride; i++) {
        const a = i >= ncanais ? line[i - ncanais] : 0;
        const b = prev[i];
        const c = i >= ncanais ? prev[i - ncanais] : 0;
        const pa = Math.abs(b - c);
        const pb = Math.abs(a - c);
        const pc = Math.abs(a + b - 2 * c);
        const pr = (pa <= pb && pa <= pc) ? a : (pb <= pc ? b : c);
        line[i] = (line[i] + pr) & 255;
      }
    }

    for (let x = 0; x < w; x++) {
      const i = x * ncanais;
      const o = (y * w + x) * 4;
      if (ct === 6) {
        rgba[o] = line[i]; rgba[o + 1] = line[i + 1]; rgba[o + 2] = line[i + 2]; rgba[o + 3] = line[i + 3];
      } else if (ct === 2) {
        rgba[o] = line[i]; rgba[o + 1] = line[i + 1]; rgba[o + 2] = line[i + 2]; rgba[o + 3] = 255;
      } else if (ct === 0) {
        const g = line[i];
        rgba[o] = g; rgba[o + 1] = g; rgba[o + 2] = g; rgba[o + 3] = 255;
      } else if (ct === 4) {
        const g = line[i];
        rgba[o] = g; rgba[o + 1] = g; rgba[o + 2] = g; rgba[o + 3] = line[i + 1];
      } else if (ct === 3) {
        const idx = line[i];
        rgba[o] = plte[idx * 3]; rgba[o + 1] = plte[idx * 3 + 1]; rgba[o + 2] = plte[idx * 3 + 2];
        rgba[o + 3] = (trns && idx < trns.length) ? trns[idx] : 255;
      }
    }
    prev = line;
  }
  return { w, h, rgba };
}

function pngEncode(w, h, rgba) {
  function chunk(typeStr, data) {
    const typeBuf = Buffer.from(typeStr, 'ascii');
    const lenBuf = Buffer.alloc(4);
    lenBuf.writeUInt32BE(data.length, 0);
    const crcBuf = Buffer.alloc(4);
    crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
    return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;

  const stride = w * 4;
  const raw = Buffer.alloc(h * (stride + 1));
  for (let y = 0; y < h; y++) {
    const ro = y * (stride + 1);
    raw[ro] = 0; // filtro None
    rgba.copy(raw, ro + 1, y * stride, (y + 1) * stride);
  }
  const compressed = zlib.deflateSync(raw, { level: 9 });
  const sig = Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]);
  return Buffer.concat([sig, chunk('IHDR', ihdr), chunk('IDAT', compressed), chunk('IEND', Buffer.alloc(0))]);
}

function ehVazio(rgba) {
  for (let i = 3; i < rgba.length; i += 4) {
    if (rgba[i] !== 0) return false;
  }
  return true;
}

// ---------------------------------------------------------------------------
// Leitor read-only de pacotes Content/Tile/<sheet>.tile
// ---------------------------------------------------------------------------
class PacoteTile {
  constructor(caminho) {
    this.buf = fs.readFileSync(caminho);
    this.tileSize = this.buf.readInt32LE(0);
    this.n = this.buf.readInt32LE(4);
    this.guia = new Map();
    let off = 8;
    for (let i = 0; i < this.n; i++) {
      const x = this.buf.readInt32LE(off);
      const y = this.buf.readInt32LE(off + 4);
      const pos = Number(this.buf.readBigInt64LE(off + 8));
      this.guia.set(x + ',' + y, pos);
      off += 16;
    }
    this.cache = new Map();
  }

  rgbaEm(x, y) {
    const pos = this.guia.get(x + ',' + y);
    if (pos === undefined) return null;
    if (this.cache.has(pos)) return this.cache.get(pos);
    const len = Number(this.buf.readBigInt64LE(pos));
    const stream = this.buf.subarray(pos + 8, pos + 8 + len);
    const dec = pngDecode(stream);
    if (dec.w !== TW || dec.h !== TH) {
      throw new Error(`Tile ${dec.w}x${dec.h} inesperado (esperado 24x24)`);
    }
    const res = ehVazio(dec.rgba) ? null : dec.rgba;
    this.cache.set(pos, res);
    return res;
  }
}

const _pacotes = new Map();
function obterPacote(sheet) {
  if (!sheet) return null;
  if (_pacotes.has(sheet)) return _pacotes.get(sheet);
  const p = path.join(TILE_DIR, sheet + '.tile');
  if (!fs.existsSync(p)) {
    _pacotes.set(sheet, null);
    return null;
  }
  const pac = new PacoteTile(p);
  _pacotes.set(sheet, pac);
  return pac;
}

// ---------------------------------------------------------------------------
// Classificacao visual aproximada de cada *_secondary (cor media do TilexFF + nome)
// Ajuda o runtime a escolher sempre um secondary coerente com o tipo de terreno
// (ex: nao pintar lava como agua azul quando o tema ativo for de agua).
// ---------------------------------------------------------------------------
function corMediaRgba(rgba) {
  let r = 0, g = 0, b = 0, n = 0;
  for (let i = 0; i < rgba.length; i += 4) {
    if (rgba[i + 3] < 128) continue;
    r += rgba[i]; g += rgba[i + 1]; b += rgba[i + 2]; n++;
  }
  if (!n) return { r: 0, g: 0, b: 0 };
  return { r: r / n, g: g / n, b: b / n };
}

function classificarCategoriaVisual(id, rgbaCentro) {
  if (id.startsWith('tall_grass') || id === 'water_maze_wall' || id === 'poison_maze_wall') return 'grass';
  if (id === 'chasm_cave_1_wall') return 'pit';
  if (/lava|crater|blaze|volcano|magma|fiery|inferno|steam_cave|meteor_cave/.test(id)) return 'lava';
  if (/poison|murky_forest|murky_cave|mystery_jungle_2/.test(id)) return 'water_poison';
  if (/sky_tower|buried_relic_2_sky/.test(id)) return 'floor_cloud';
  if (/chasm|pit|abyss|sky_ruins|sky_peak|temporal|spacial|nightmare|void|aegis|cliff|peak|ridge|tower|crevice|quicksand/.test(id)) return 'pit';

  if (rgbaCentro) {
    const { r, g, b } = corMediaRgba(rgbaCentro);
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    // Muito escuro / quase preto -> abismo (pit)
    if (max < 48) return 'pit';
    // Muito vermelho/laranja saturado -> lava
    if (r > 130 && r > b * 1.8 && r > g * 1.15) return 'lava';
    // Roxo/magenta -> agua venenosa
    if (r > 70 && b > 85 && g < Math.min(r, b) * 0.78) return 'water_poison';
    // Muito claro/branco -> nuvem/neve/gelo/abismo claro
    if (min > 185) return 'floor_cloud';
  }
  return 'water';
}

// ---------------------------------------------------------------------------
// Extracao do mapeamento canonico de texturas por zona/piso (Data/Zone/*.json)
// ---------------------------------------------------------------------------
function extrairMapaZonas() {
  const zonasOut = {};
  const extrasUsados = new Set();

  for (const zf of fs.readdirSync(ZONE_DIR).sort()) {
    if (!zf.endsWith('.json')) continue;
    const zoneId = zf.slice(0, -5);
    const d = lerJson(path.join(ZONE_DIR, zf));
    const segs = (d.Object && Array.isArray(d.Object.Segments)) ? d.Object.Segments : [];
    const seg0 = segs[0];
    if (!seg0) continue;

    // Coleta os floors do segmento principal (0), ou BaseFloor em SingularSegment
    const floors = Array.isArray(seg0.Floors)
      ? seg0.Floors
      : (seg0.BaseFloor ? [seg0.BaseFloor] : []);

    const pisos = [];
    for (let fi = 0; fi < floors.length; fi++) {
      const fl = floors[fi];
      const tex = {};
      function walk(node) {
        if (!node || typeof node !== 'object') return;
        if (Array.isArray(node)) { for (const x of node) walk(x); return; }
        const t = String(node.$type || '');
        if (t.includes('MapDictTextureStep') && node.TextureMap) {
          for (const [ter, at] of Object.entries(node.TextureMap)) {
            if (!at) continue;
            if (ter === 'floor') {
              tex.floor = at.replace(/_floor$/, '');
            } else if (ter !== 'wall' && ter !== 'unbreakable') {
              tex[ter] = at;
              extrasUsados.add(at);
            }
          }
        } else if (t.includes('MapTextureStep')) {
          if (node.GroundTileset) tex.floor = node.GroundTileset.replace(/_floor$/, '');
          if (node.WaterTileset) {
            tex.secondary = node.WaterTileset;
            extrasUsados.add(node.WaterTileset);
          }
        }
        for (const v of Object.values(node)) walk(v);
      }
      walk(fl);
      if (Object.keys(tex).length > 0) {
        pisos.push({ piso: fi, ...tex });
      }
    }

    // Compacta entradas consecutivas identicas em ranges [min, max]
    const ranges = [];
    for (const entry of pisos) {
      const { piso, ...rest } = entry;
      const sig = JSON.stringify(rest);
      const ult = ranges[ranges.length - 1];
      if (ult && ult._sig === sig && ult.max === piso - 1) {
        ult.max = piso;
      } else {
        ranges.push({ min: piso, max: piso, map: rest, _sig: sig });
      }
    }
    if (ranges.length > 0) {
      zonasOut[zoneId] = ranges.map(r => ({ min: r.min, max: r.max, map: r.map }));
    }
  }

  return { zonasOut, extrasUsados };
}

// ---------------------------------------------------------------------------
// Composicao de 1 autotile -> PNG deduplicado + JSON compacto
// ---------------------------------------------------------------------------
function gerarAutotile(id) {
  const arqJson = path.join(AUTO_DIR, id + '.json');
  if (!fs.existsSync(arqJson)) return null;
  const d = lerJson(arqJson);
  const obj = d.Object || {};
  const tilesObj = obj.Tiles || {};
  const nome = (obj.Name && obj.Name.DefaultText) ? String(obj.Name.DefaultText) : id;

  // Deduplicacao por hash SHA-1 dos pixels RGBA 24x24
  const hashToIdx = new Map();
  const sprites = []; // Array<Buffer(24*24*4)>

  function registrarSprite(rgba) {
    if (!rgba) return -1;
    const h = crypto.createHash('sha1').update(rgba).digest('hex');
    if (hashToIdx.has(h)) return hashToIdx.get(h);
    const idx = sprites.length;
    hashToIdx.set(h, idx);
    sprites.push(rgba);
    return idx;
  }

  const masksOut = {};
  let temAnimacao = false;
  let maxVariantes = 1;
  let rgbaCentro = null;

  for (const m of MASCARAS_CANONICAS) {
    const key = 'Tilex' + m.toString(16).toUpperCase().padStart(2, '0');
    const varsRaw = tilesObj[key];
    if (!Array.isArray(varsRaw) || varsRaw.length === 0) continue;

    const varsOut = [];
    for (const vLayers of varsRaw) {
      if (!Array.isArray(vLayers) || vLayers.length === 0) continue;
      const layersOut = [];
      for (const layer of vLayers) {
        const framesRaw = Array.isArray(layer.Frames) ? layer.Frames : [];
        if (framesRaw.length === 0) continue;
        const flen = (Number.isFinite(Number(layer.FrameLength)) && Number(layer.FrameLength) > 0)
          ? Math.round(Number(layer.FrameLength))
          : 60;
        const frameIdxs = [];
        let algumValido = false;
        for (const fr of framesRaw) {
          if (!fr || !fr.Sheet || !fr.TexLoc) {
            frameIdxs.push(-1);
            continue;
          }
          const pac = obterPacote(fr.Sheet);
          const rgba = pac ? pac.rgbaEm(fr.TexLoc.X, fr.TexLoc.Y) : null;
          if (m === 0xFF && !rgbaCentro && rgba) rgbaCentro = rgba;
          const idx = registrarSprite(rgba);
          if (idx >= 0) algumValido = true;
          frameIdxs.push(idx);
        }
        if (!algumValido) continue;
        // Se todos os frames apontam para o mesmo indice, simplifica para 1 frame estatico
        const todosIguais = frameIdxs.every(x => x === frameIdxs[0]);
        if (todosIguais) {
          layersOut.push([999, [frameIdxs[0]]]);
        } else {
          temAnimacao = true;
          layersOut.push([flen, frameIdxs]);
        }
      }
      if (layersOut.length > 0) varsOut.push(layersOut);
    }
    if (varsOut.length > 0) {
      if (varsOut.length > maxVariantes) maxVariantes = varsOut.length;
      masksOut[String(m)] = varsOut;
    }
  }

  if (sprites.length === 0 || Object.keys(masksOut).length === 0) {
    return null;
  }

  // Empacota sprites 24x24 numa grade PNG
  const cols = Math.min(sprites.length, 16);
  const rows = Math.ceil(sprites.length / cols);
  const w = cols * TW;
  const h = rows * TH;
  const folha = Buffer.alloc(w * h * 4);

  for (let idx = 0; idx < sprites.length; idx++) {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const src = sprites[idx];
    const dx = col * TW;
    const dy = row * TH;
    for (let yy = 0; yy < TH; yy++) {
      src.copy(folha, ((dy + yy) * w + dx) * 4, yy * TW * 4, (yy + 1) * TW * 4);
    }
  }

  const pngBuf = pngEncode(w, h, folha);
  fs.writeFileSync(path.join(SAIDA_DIR, id + '.png'), pngBuf);

  const meta = {
    id,
    cols,
    count: sprites.length,
    masks: masksOut
  };
  fs.writeFileSync(path.join(SAIDA_DIR, id + '.json'), JSON.stringify(meta));

  const categoria = classificarCategoriaVisual(id, rgbaCentro);
  return {
    id,
    nome,
    categoria,
    sprites: sprites.length,
    animado: temAnimacao,
    variantes: maxVariantes,
    bytesPng: pngBuf.length
  };
}

function main() {
  fs.mkdirSync(SAIDA_DIR, { recursive: true });

  const { zonasOut, extrasUsados } = extrairMapaZonas();

  // Coleta todos os autotiles alvo:
  // 1) todos *_secondary.json
  // 2) todos tall_grass*.json e drenched_bluff_isolated
  // 3) qualquer autotile referenciado em TextureMap/WaterTileset para terrenos especiais
  const alvoSet = new Set();
  for (const f of fs.readdirSync(AUTO_DIR)) {
    if (!f.endsWith('.json')) continue;
    const id = f.slice(0, -5);
    if (id.endsWith('_secondary') || id.startsWith('tall_grass') || id === 'drenched_bluff_isolated') {
      alvoSet.add(id);
    }
  }
  for (const id of extrasUsados) alvoSet.add(id);

  const listaAlvos = [...alvoSet].sort();
  console.log(`[gerar_terrenos_tiles] Extraindo ${listaAlvos.length} autotiles de terrenos do PMDO...`);

  const registros = {};
  const porCategoria = {};
  let totalBytes = 0;
  let totalSprites = 0;
  let gerados = 0;
  let falhas = [];

  for (let i = 0; i < listaAlvos.length; i++) {
    const id = listaAlvos[i];
    try {
      const info = gerarAutotile(id);
      if (!info) {
        falhas.push(id + ': vazio ou ausente');
        continue;
      }
      registros[id] = {
        cat: info.categoria,
        anim: info.animado ? 1 : 0,
        var: info.variantes
      };
      porCategoria[info.categoria] = (porCategoria[info.categoria] || 0) + 1;
      totalBytes += info.bytesPng;
      totalSprites += info.sprites;
      gerados++;
    } catch (e) {
      falhas.push(`${id}: ${e.message}`);
    }
    if ((i + 1) % 30 === 0 || i === listaAlvos.length - 1) {
      console.log(`  ... ${i + 1}/${listaAlvos.length} processados (${gerados} gerados)`);
    }
  }

  // Salva manifesto leve para o runtime (script tag em jogo.html)
  const manifesto = {
    versao: VERSAO,
    total: gerados,
    defaults: {
      grass: 'tall_grass',
      water: 'tiny_woods_secondary',
      water_poison: 'poison_maze_secondary',
      lava: 'dark_crater_secondary',
      pit: 'chasm_cave_1_wall',
      floor_cloud: 'sky_tower_secondary'
    },
    autotiles: registros
  };
  const js = '// Gerado por tools/gerar_terrenos_tiles.cjs - NAO editar a mao.\n'
    + '// Fonte: PMDO Data/AutoTile + Content/Tile (*.tile) - 100% canonico.\n'
    + 'window.TERRENOS_TILES_MANIFEST = ' + JSON.stringify(manifesto) + ';\n';
  fs.writeFileSync(SAIDA_MANIFEST_JS, js, 'utf8');

  // Salva mapeamento canonico zona/andar -> autotiles de terreno
  const zonePayload = {
    versao: VERSAO,
    totalZonas: Object.keys(zonasOut).length,
    zonas: zonasOut
  };
  fs.writeFileSync(SAIDA_ZONE_MAP, JSON.stringify(zonePayload), 'utf8');

  console.log(`[gerar_terrenos_tiles] Concluido: ${gerados}/${listaAlvos.length} autotiles gerados.`);
  console.log(`[gerar_terrenos_tiles] Categorias visuais:`, porCategoria);
  console.log(`[gerar_terrenos_tiles] Sprites 24x24 unicos: ${totalSprites} | PNG total: ${(totalBytes / 1024 / 1024).toFixed(2)} MB`);
  console.log(`[gerar_terrenos_tiles] Zonas mapeadas em data/zone_terrain_tilesets.json: ${Object.keys(zonasOut).length}`);
  if (falhas.length > 0) {
    console.warn('[gerar_terrenos_tiles] Falhas:', falhas);
    process.exitCode = 1;
  }
}

main();
