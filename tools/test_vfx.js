// Teste canônico: manifest de particles + todo AnimIndex referenciado existe + todo Sound referenciado existe
// Run: node tools/test_vfx.js
// Saída: PASS/FAIL + detalhes

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const skillsFx = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'skills_fx.json'), 'utf8'));
const particleDir = path.join(ROOT, 'assets', 'particle');
const sfxDir = path.join(ROOT, 'assets', 'sound', 'Battle');
const errors = [];
let skillCount = 0, particleRef = 0, sfxRef = 0;

const particlePngs = new Set(fs.readdirSync(particleDir).filter(f => f.toLowerCase().endsWith('.png')).map(f => f.slice(0, -4)));
const sfxOggs = new Set(fs.readdirSync(sfxDir).filter(f => f.toLowerCase().endsWith('.ogg')).map(f => f.slice(0, -4)));

for (const [id, fx] of Object.entries(skillsFx)) {
    skillCount++;
    if (Array.isArray(fx.particles)) {
        for (const p of fx.particles) {
            if (!p || !p.trim()) continue;
            particleRef++;
            if (!particlePngs.has(p)) errors.push(`Skill ${id} (${fx.nome || ''}): particle '${p}' NÃO encontrada em assets/particle/`);
        }
    }
    if (fx.sound && fx.sound !== '-' && fx.sound.trim()) {
        sfxRef++;
        if (!sfxOggs.has(fx.sound)) errors.push(`Skill ${id} (${fx.nome || ''}): sound '${fx.sound}' NÃO encontrado em assets/sound/Battle/`);
    }
}

console.log('Skills:', skillCount, '| Particools referenciados:', particleRef, '| SFX referenciados:', sfxRef);
if (errors.length) {
    console.log('FAIL —', errors.length, 'problema(s):');
    for (const e of errors) console.log(' -', e);
    process.exit(1);
} else {
    console.log('PASS — cobertura 100% dos AnimIndex referenciados e SFX referenciados.');
}
