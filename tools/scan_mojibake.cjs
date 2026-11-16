// Varre o projeto por bytes de “mojibake” (UTF-8 lido como Windows-1252 e re-salvo como UTF-8).
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const exts = ['.js', '.cjs', '.html', '.md'];
// Marcadores típicos de dupla codificação (nunca aparecem corretamente em pt-BR/UTF-8 legítimo)
const markers = ['Ã©', 'Ã³', 'Ã¡', 'Ãª', 'Ã§', 'Ãí', 'Ã£', 'Ã¢', 'Ãµ', 'â€', 'Ã ', 'Ã‚'];
function walk(d, out = []) {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
        if (e.name === 'node_modules' || e.name === '.git' || e.name === 'assets') continue;
        const p = path.join(d, e.name);
        if (e.isDirectory()) walk(p, out);
        else if (exts.includes(path.extname(e.name).toLowerCase())) out.push(p);
    }
    return out;
}
let bad = [];
for (const f of walk(ROOT)) {
    let s;
    try { s = fs.readFileSync(f, 'utf8'); } catch { continue; }
    for (const m of markers) {
        if (s.includes(m)) { bad.push(path.relative(ROOT, f) + '  → contém "' + m + '"'); break; }
    }
}
console.log('arquivos com mojibake:', bad.length);
for (const b of bad) console.log(' -', b);
