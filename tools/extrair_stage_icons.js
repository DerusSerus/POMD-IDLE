// Extrator de ícones de ESTÁGIO do PMDO (Arrow_Up/Arrow_Down coloridos)
// Mesmo formato .dir canônico: Int64 pngLen | bytes PNG | Int32 tileW | Int32 tileH | Int32 dirs | Int32 totalFrames
// Uso: node tools/extrair_stage_icons.js
const fs = require('fs');
const path = require('path');
const SRC = 'C:/Users/Derus/Documents/Codex/2026-10-09/vam/outputs/PMD-Idle-Workspace/PMDOSetup/PMDO/Content/Icon';
const DEST = path.join(__dirname, '..', 'assets', 'statusico');
fs.mkdirSync(DEST, { recursive: true });

const targets = [
    'Arrow_Up_Red', 'Arrow_Down_Red',     // mod_attack
    'Arrow_Up_Green', 'Arrow_Down_Green', // mod_defense
    'Arrow_Up_Purple', 'Arrow_Down_Purple', // mod_special_attack
    'Arrow_Up_White', 'Arrow_Down_White', // mod_special_defense
    'Arrow_Up_Pink', 'Arrow_Down_Pink',   // mod_accuracy
    'Arrow_Up_Yellow', 'Arrow_Down_Yellow' // mod_evasion (speed não tem emoticon no dump)
];

const manifestPath = path.join(DEST, 'manifest.json');
const manifest = fs.existsSync(manifestPath) ? JSON.parse(fs.readFileSync(manifestPath, 'utf8')) : {};

for (const nome of targets) {
    const file = path.join(SRC, nome + '.dir');
    if (!fs.existsSync(file)) { console.log('AUSENTE:', nome); continue; }
    const b = fs.readFileSync(file);
    const pngLen = Number(b.readBigInt64LE(0));
    const png = b.slice(8, 8 + pngLen);
    const off = 8 + pngLen;
    const tileW = b.readInt32LE(off);
    const tileH = b.readInt32LE(off + 4);
    const dirs = b.readInt32LE(off + 8);
    const frames = b.readInt32LE(off + 12);
    fs.writeFileSync(path.join(DEST, nome + '.png'), png);
    manifest[nome] = { file: nome + '.png', bytes: png.length, tileW, tileH, dirs, frames };
    console.log(nome.padEnd(20), '| tile:', tileW + 'x' + tileH, '| frames:', frames, '| dirs:', dirs);
}
fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
console.log('Manifest salvo:', manifestPath);
