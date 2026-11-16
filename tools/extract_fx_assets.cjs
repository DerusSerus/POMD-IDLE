// 1) Copia SFX DUN_* referenciados pelos golpes para assets/sound/Battle/
// 2) Extrai os 23 particles faltantes (.beam/.dir, header 8 bytes + PNG) para assets/particle/
// 3) Gera assets/particle/particles-manifest.js com geometria (w,h,frames,layout)
const fs = require('fs');
const path = require('path');

const SRC = 'C:/Users/Derus/Documents/Codex/2026-10-09/vam/outputs/PMD-Idle-Workspace/PMDOSetup/PMDO/Content';
const ROOT = path.join(__dirname, '..');
const DST_SFX = path.join(ROOT, 'assets', 'sound', 'Battle');
const DST_FX = path.join(ROOT, 'assets', 'particle');

const skillsFx = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'skills_fx.json'), 'utf8'));
const used = new Set();
for (const fx of Object.values(skillsFx)) {
    if (fx.sound && fx.sound !== '-' && fx.sound.trim()) used.add(fx.sound);
    // Também copia todos os sounds registrados pelo exportador (cobre sons fora do primário do ataque)
    if (Array.isArray(fx.sounds)) for (const s of fx.sounds) if (s && s !== '-' && s.trim()) used.add(s);
}
// Fallback: se algum referenciado não existir em Sound/Battle, busca recursiva em todo o Content/Sound
const fallbackMap = new Map();
function preloadFallback(rootDir) {
    if (!fs.existsSync(rootDir)) return;
    for (const f of fs.readdirSync(rootDir)) {
        const full = path.join(rootDir, f);
        if (fs.statSync(full).isDirectory()) { preloadFallback(full); continue; }
        if (f.toLowerCase().endsWith('.ogg')) fallbackMap.set(f.slice(0, -4), full);
    }
}
preloadFallback(path.join(SRC, 'Sound'));

fs.mkdirSync(DST_SFX, { recursive: true });
fs.mkdirSync(DST_FX, { recursive: true });
const sfxDir = path.join(SRC, 'Sound', 'Battle');
const sfxFiles = new Map();
for (const f of fs.readdirSync(sfxDir)) {
    if (!f.toLowerCase().endsWith('.ogg')) continue;
    sfxFiles.set(f.slice(0, -4), f);
}
let copied = 0;
const faltandoSfx = [];
for (const nome of used) {
    const f = sfxFiles.get(nome);
    if (f) { fs.copyFileSync(path.join(sfxDir, f), path.join(DST_SFX, f)); copied++; continue; }
    // Fallback: busca recursiva em todo Content/Sound (caso referenciado exista fora de Battle/)
    const src = fallbackMap.get(nome);
    if (src) {
        fs.copyFileSync(src, path.join(DST_SFX, path.basename(src)));
        copied++;
        continue;
    }
    faltandoSfx.push(nome);
}
console.log('SFX copiados:', copied, '| referenciados:', used.size, '| faltantos:', faltandoSfx.join(', ') || 'nenhum');

const missingParticles = [
    'Blizzard','Beam','Beam_2','Beam_Pink','Column_Blue','Column_Green','Column_Pink','Column_Purple','Column_Red','Column_Yellow',
    'Lightning','Lightning_RSE','Cosmic_Power','Haze','Heat_Wave','Leaf_Storm','Ominous_Wind','Petal_Blizzard','Psychic','Refresh',
    'Silver_Wind','Snow','White'
];
const beamDir = path.join(SRC, 'Beam');
const bgDir = path.join(SRC, 'BG');
const PNG = Buffer.from('89504e470d0a1a0a', 'hex');
let parsed = 0, skipped = [];

for (const nome of missingParticles) {
    const candidates = [path.join(beamDir, nome + '.beam'), path.join(bgDir, nome + '.dir')];
    let chosen = null;
    for (const c of candidates) if (fs.existsSync(c)) { chosen = c; break; }
    if (!chosen) { skipped.push(nome + ' (arquivo nao encontrado)'); continue; }
    const b = fs.readFileSync(chosen);
    const off = b.indexOf(PNG);
    if (off < 0) { skipped.push(nome + ' (sem PNG embutido)'); continue; }
    fs.writeFileSync(path.join(DST_FX, nome + '.png'), b.slice(off));
    parsed++;
}
console.log('Particles extraidos:', parsed, '| falhas:', skipped.join(', ') || 'nenhum');

// Manifest: geometria dos PNGs
// Preferência: dimensões canônicas do .dir (formato RogueEssence: int64 length + PNG + int32 tileWidth, int32 tileHeight, int32 dirs, int32 totalFrames)
const PNG_HEAD = Buffer.from('89504e470d0a1a0a', 'hex');
const dirIndexCache = new Map();
function buscarDir(nome) {
    if (dirIndexCache.has(nome)) return dirIndexCache.get(nome);
    const alvo = nome.toLowerCase() + '.dir';
    const pilha = [SRC];
    let encontrado = null;
    while (pilha.length) {
        const dir = pilha.pop();
        let itens = [];
        try { itens = fs.readdirSync(dir, { withFileTypes: true }); } catch (e) { continue; }
        for (const it of itens) {
            const full = path.join(dir, it.name);
            if (it.isDirectory()) { pilha.push(full); continue; }
            if (it.name.toLowerCase() === alvo) { encontrado = full; break; }
        }
        if (encontrado) break;
    }
    dirIndexCache.set(nome, encontrado);
    return encontrado;
}
function lerDir(pathDir) {
    const b = fs.readFileSync(pathDir);
    if (b.length < 8 + 16) return null;
    const pngLen = Number(b.readBigInt64LE(0));
    if (!Number.isFinite(pngLen) || pngLen <= 0) return null;
    const pngStart = 8;
    const pngEnd = pngStart + pngLen;
    if (b.length < pngEnd + 16) return null; // lê os 4 ints canônicos; alguns .dir têm bloco extra após totalFrames
    if (!b.subarray(pngStart, pngStart + 8).equals(PNG_HEAD)) return null;
    const tileWidth = b.readInt32LE(pngEnd);
    const tileHeight = b.readInt32LE(pngEnd + 4);
    const dirs = b.readInt32LE(pngEnd + 8);
    const totalFrames = b.readInt32LE(pngEnd + 12);
    if (tileWidth <= 0 || tileHeight <= 0 || totalFrames <= 0) return null;
    // getDirDiv: Dir2=2, Dir5=5, Dir8=8, default=1
    const dirDiv = (dirs === 2) ? 2 : (dirs === 3) ? 5 : (dirs === 4) ? 8 : 1;
    return { tileWidth, tileHeight, dirs, totalFrames, dirDiv };
}
const manifest = {};
// Overrides manuais para assets extraídos de .beam/.dir sem metadados de tile
// Lightning.png (Thunder Shock): 3 frames de 64x161 lado a lado → grid cols=3
const overrides = {
    'Lightning': { frameW: 32, frameH: 161, frames: 6, layout: 'grid', cols: 6, dirs: 0, dirDiv: 1 },
    'Lightning_RSE': { frameW: 32, frameH: 34, frames: 5, layout: 'grid', cols: 5, dirs: 0, dirDiv: 1 }
};
for (const cor of ['Blue', 'Green', 'Pink', 'Purple', 'Red', 'Yellow']) {
    overrides['Column_' + cor] = { frameW: 32, frameH: 34, frames: 14, layout: 'grid', cols: 14, dirs: 0, dirDiv: 1 };
}
for (const f of fs.readdirSync(DST_FX).filter(x => x.toLowerCase().endsWith('.png'))) {
    const nome = f.slice(0, -4);
    const buf = fs.readFileSync(path.join(DST_FX, f));
    // PNG IHDR: bytes 16-27 width(uint32be) height(uint32be)
    const w = buf.readUInt32BE(16), h = buf.readUInt32BE(20);
    const dirPath = buscarDir(nome);
    const dir = dirPath ? lerDir(dirPath) : null;
    if (dir) {
        const cols = Math.max(1, Math.floor(w / dir.tileWidth));
        manifest[nome] = { w, h, frameW: dir.tileWidth, frameH: dir.tileHeight, frames: dir.totalFrames, layout: 'grid', cols, dirs: dir.dirs, dirDiv: dir.dirDiv };
        continue;
    }
    if (overrides[nome]) {
        const o = overrides[nome];
        manifest[nome] = { w, h, ...o };
        continue;
    }
    let frameW = h, frameH = h, frames = 1, layout = 'single';
    if (w % h === 0) { frameW = h; frameH = h; frames = w / h; layout = 'strip'; }
    manifest[nome] = { w, h, frameW, frameH, frames, layout };
}
const manifestPath = path.join(DST_FX, 'particles-manifest.js');
fs.writeFileSync(manifestPath,
    '// GERADO AUTOMATICAMENTE — usado pelos testes e pelo effectManager (layout/frames)\n' +
    'window.PARTICLES_MANIFEST = ' + JSON.stringify(manifest, null, 2) + ';\n');
console.log('Manifest gerado:', Object.keys(manifest).length, 'particles');
