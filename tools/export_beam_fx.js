// Exportador de BeamSheets (canônico PMDO) — `.beam` para JSON
// Uso: node tools/export_beam_fx.js
//
// Formato `.beam` (RogueEssence BeamSheet.Load / BeamSheet.Save):
//   int64 pngLen | bytes PNG | int32 rectCount (= 3 × TotalFrames) | rects[] (x,y,w,h por int32) | int32 TotalFrames
//   Cada frame tem 3 rects: Head | Body | Tail (BeamFrame.Head=0, Body=1, Tail=2)
//
// O PNG é a PRÓPRIA textura do beam (head/body/tail em linhas) — copiamos ele também para assets/particle/.
//
// Saída: data/beams.json
// Saída: data/beams_data.js (window.BEAMS_FX)

const fs = require('fs');
const path = require('path');
const SRC = 'C:/Users/Derus/Documents/Codex/2026-10-09/vam/outputs/PMD-Idle-Workspace/PMDOSetup/PMDO/Content/Beam';
const DST_JSON = path.join(__dirname, '..', 'data', 'beams.json');
const DST_JS = path.join(__dirname, '..', 'data', 'beams_data.js');
const DST_PNG = path.join(__dirname, '..', 'assets', 'particle');

const out = {};
for (const f of fs.readdirSync(SRC)) {
    if (!f.toLowerCase().endsWith('.beam')) continue;
    const nome = f.slice(0, -5);
    const b = fs.readFileSync(path.join(SRC, f));
    const pngStart = b.indexOf(Buffer.from('89504e470d0a1a0a', 'hex'));
    if (pngStart < 0) { console.log('SEM PNG:', f); continue; }
    const iend = Buffer.from([0, 0, 0, 0, 0x49, 0x45, 0x4E, 0x44, 0xAE, 0x42, 0x60, 0x82]);
    let pngEnd = -1;
    for (let i = pngStart; i < b.length - 12; i++) if (b.compare(iend, 0, 12, i, i + 12) === 0) { pngEnd = i + 12; break; }
    if (pngEnd < 0) { console.log('SEM IEND:', f); continue; }
    const pngLen = pngEnd - pngStart;
    const pngBuf = b.slice(pngStart, pngEnd);

    let off = pngEnd;
    const rectCount = b.readInt32LE(off); off += 4;
    const rects = [];
    for (let i = 0; i < rectCount; i++) {
        rects.push([b.readInt32LE(off), b.readInt32LE(off + 4), b.readInt32LE(off + 8), b.readInt32LE(off + 12)]);
        off += 16;
    }
    const totalFrames = b.readInt32LE(off);

    const frames = totalFrames;
    const head = rects.slice(0, frames);
    const body = rects.slice(frames, 2 * frames);
    const tail = rects.slice(2 * frames);

    // copia o PNG embutido para assets/particle/<nome>.png se ainda não existir
    const outPng = path.join(DST_PNG, nome + '.png');
    if (!fs.existsSync(outPng)) fs.writeFileSync(outPng, pngBuf);

    out[nome] = { png: nome + '.png', head, body, tail, totalFrames: frames };
    console.log(nome.padEnd(18), '| frames:', frames, '| png:', pngBuf.length, 'bytes | head[0]:', JSON.stringify(head[0]), 'body[0]:', JSON.stringify(body[0]));
}

fs.writeFileSync(DST_JSON, JSON.stringify(out, null, 2));
fs.writeFileSync(DST_JS,
    '// GERADO AUTOMATICAMENTE por tools/export_beam_fx.js — NÃO EDITE À MÃO\n' +
    '// Fonte: Content/Beam/*.beam (canônico PMDO)\n' +
    'window.BEAMS_FX = ' + JSON.stringify(out) + ';\n');
console.log('Gerados:', DST_JSON, '|', DST_JS, '|', Object.keys(out).length, 'beams');
