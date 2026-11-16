const fs = require('fs');
let s = fs.readFileSync('jogo.html', 'utf8');
const a = 'src/combat/statusEngine.js?v=20261112_dot_walk_pose';
const b = 'src/combat/statusEngine.js?v=20261112_burn_turn_end';
const n = s.split(a).length - 1;
if (n === 0) { console.error('AUSENTE'); process.exit(1); }
s = s.split(a).join(b);
fs.writeFileSync('jogo.html', s);
console.log('trocas:', n);
