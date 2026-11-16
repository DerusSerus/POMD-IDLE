const fs = require('fs');
for (const f of ['tools/test_itens_headless.cjs', 'tools/test_regen_headless.cjs']) {
    const b = fs.readFileSync(f);
    const i = b.indexOf(Buffer.from('OK: Drop'));
    if (i === -1) { console.log(f, '-> padrão não encontrado'); continue; }
    const start = Math.max(0, i - 6);
    console.log(f, '-> bytes antes de "OK":', [...b.slice(start, i)].map(x => x.toString(16)).join(' '));
}
