// Extrator de ícones de status usando o formato .dir canônico do PMDO
// Estrutura: Int64 pngLen | bytes PNG | Int32 tileW | Int32 tileH | Int32 dirs | Int32 totalFrames
const fs = require('fs');
const path = require('path');
const SRC = 'F:/POMD IDLE/third_party/PMDOSetup/PMDO/Content/Icon';
const DEST = path.join(__dirname, '..', 'assets', 'statusico');
fs.mkdirSync(DEST, { recursive: true });

const targets = [
    'Burn', 'Sleep', 'Confuse', 'Freeze', 'Skull_White', 'Skull_Purple',
    // Fase 3: Emoticon de flinch/taunted/encore/yawning/nightmare (Data/Status/*.json)
    'Exclaim_Pink', 'Fist_DarkBlue', 'Yawn', 'Skull_Pink',
    // Fase 3, 2a leva: chasing/enraged/exposed/follow_me/safeguard/destiny_bond
    'Exclaim_Pink', 'Exclaim_DarkBlue', 'Fist_Yellow', 'Exposed_Yellow',
    'Shield_Tan', 'Skull_DarkBlue'
];
const manifestPath = path.join(DEST, 'manifest.json');
// Preserva as entradas ja existentes (as setas de estagio sao geradas por outro
// extrator e nao estao no alvo deste script). Sem isso, o manifest perdia as setas.
let manifest = {};
try { manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8')); } catch (_) { manifest = {}; }
for (const nome of targets) {
    const file = path.join(SRC, nome + '.dir');
    const b = fs.readFileSync(file);
    const pngLen = Number(b.readBigInt64LE(0));
    const png = b.slice(8, 8 + pngLen);
    const off = 8 + pngLen;
    const tileW = b.readInt32LE(off);
    const tileH = b.readInt32LE(off + 4);
    const dirs = b.readInt32LE(off + 8);
    const frames = b.readInt32LE(off + 12);
    const out = path.join(DEST, nome + '.png');
    fs.writeFileSync(out, png);
    manifest[nome] = { file: nome + '.png', bytes: png.length, tileW, tileH, dirs, frames };
    console.log(nome.padEnd(14), '| canvas PNG:', png.readUInt32BE(16) + 'x' + png.readUInt32BE(20), '| tile:', tileW + 'x' + tileH, '| frames:', frames, '| dirs:', dirs);
}
fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
console.log('Gerados em', DEST, '| manifest salvo.');
