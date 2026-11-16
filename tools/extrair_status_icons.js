// Extrator de ícones de status usando o formato .dir canônico do PMDO
// Estrutura: Int64 pngLen | bytes PNG | Int32 tileW | Int32 tileH | Int32 dirs | Int32 totalFrames
const fs = require('fs');
const path = require('path');
const SRC = 'C:/Users/Derus/Documents/Codex/2026-10-09/vam/outputs/PMD-Idle-Workspace/PMDOSetup/PMDO/Content/Icon';
const DEST = path.join(__dirname, '..', 'assets', 'statusico');
fs.mkdirSync(DEST, { recursive: true });

const targets = ['Burn', 'Sleep', 'Confuse', 'Freeze', 'Skull_White', 'Skull_Purple'];
const manifest = {};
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
fs.writeFileSync(path.join(DEST, 'manifest.json'), JSON.stringify(manifest, null, 2));
console.log('Gerados em', DEST, '| manifest salvo.');
