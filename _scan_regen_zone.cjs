const fs = require('fs');
const path = require('path');
const dir = 'F:/POMD IDLE/third_party/PMDOSetup/PMDO/Data/Zone';
const hits = {};
for (const f of fs.readdirSync(dir)) {
    if (!f.endsWith('.json')) continue;
    const raw = fs.readFileSync(path.join(dir, f), 'utf8');
    const m = raw.match(/Natural(?:Percent)?Regen(?:Event)?[\w]*/gi);
    if (m) hits[f] = Array.from(new Set(m));
}
console.log('Zones com o termo regen:', Object.keys(hits).length);
for (const [f, m] of Object.entries(hits)) {
    console.log(f, JSON.stringify(m));
}
