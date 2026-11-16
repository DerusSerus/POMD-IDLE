const fs = require('fs');
const path = 'C:/Users/Derus/.gemini/antigravity/brain/464c435e-3ecc-474f-bd0f-7884122e8484/tiles_parede';
const files = fs.readdirSync(path);
let html = '<!DOCTYPE html><html><body style="background:#222;color:#fff;font-family:sans-serif;padding:20px;"><h2>Tiles Parede Extraidos</h2><div style="display:grid;grid-template-columns:repeat(3, 120px);gap:15px;">';
for (const f of files) {
    const b64 = fs.readFileSync(path + '/' + f).toString('base64');
    html += `<div style="text-align:center;border:1px solid #555;padding:5px;"><div><b>${f}</b></div><img src="data:image/png;base64,${b64}" width="72" height="72" style="image-rendering:pixelated;border:1px solid yellow;"></div>`;
}
html += '</div></body></html>';
fs.writeFileSync('F:/POMD IDLE/tools/debug_tiles.html', html);
console.log('debug_tiles.html gerado com sucesso!');

