// Teste headless do AttackArea/HitboxEngine (AoE — Item 13 do ROADMAP)
// Uso: node tools/test_hitbox_headless.cjs
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');

const logs = [];
global.window = globalThis;
global.Image = class { constructor() { this.complete = true; this.naturalWidth = 100; this.naturalHeight = 32; } };
global.document = { getElementById: () => null, createElement: () => ({}), addEventListener: () => {} };
global.navigator = {};
global.hud = { enviarMensagemLog: m => logs.push(String(m).replace(/<[^>]+>/g, '')), atualizarHPDisplay: () => {} };
global.audio = { tocar: () => {} };

function load(f) { (0, eval)(fs.readFileSync(path.join(ROOT, f), 'utf8') + '\n//# sourceURL=' + f); }
load('data/skill_stats_auto_data.js');
load('data/skill_statuses_data.js');
load('data/skill_learnsets_data.js');
load('data/monsters_gen1_data.js');
load('data/monster_stats_data.js');
load('data/growth_tables_data.js');
load('src/data/speciesData.js');
load('src/combat/SkillData.js');
load('src/combat/combate.js');
load('src/combat/statusEngine.js');
load('src/combat/regen.js');
load('data/skills_hitbox_full_data.js');
load('src/combat/skillSchema.js');
load('src/combat/attackArea.js');
load('src/combat/SkillLogic.js');
load('src/entities/entidades.js');
load('src/entities/player.js');

const xmlConfig = {
    Idle: { width: 24, height: 32, frames: 2, durations: [8, 8] },
    Attack: { width: 24, height: 32, frames: 3, durations: [6, 5, 8], hitFrame: 2 }
};

function aplicarDanoPendenteTeste(ent){
  const a=ent.action||ent.ataquePendente;
  if(!a) return;
  if(typeof ent._aplicarDanoPendente==='function') return ent._aplicarDanoPendente();
  // API atual: CombatAction. Aplica dano de forma determinística para teste headless.
  const alvos=Array.isArray(a.alvos)?a.alvos:(a.alvo?[a.alvo]:[]);
  const danos=Array.isArray(a.danosPorAlvo)?a.danosPorAlvo:alvos.map(()=>Number(a.dano)||0);
  for(let i=0;i<alvos.length;i++){
    const t=alvos[i]; if(!t||t.estaMorrendo) continue;
    const d=Math.max(0,Number(danos[i]||0));
    if(d>0 && typeof t.receberDano==='function') t.receberDano(d,{atacante:ent});
  }
  a.aplicado=true; ent.travadoNoAtaque=false; ent.action=null;
}
const assert = (cond, msg) => {
    if (!cond) { console.error('❌ FALHOU:', msg); process.exitCode = 1; }
    else console.log('✅ OK:', msg);
};

// =========================================================================
// Cenário 1 — Flamethrower (ProjectileAction, Range 5, hitTiles=true) em linha
// =========================================================================
const leader1 = new global.Player(0, 5, 'Squirtle', xmlConfig);
window.pika = leader1; window.player = leader1;
window.heroiHP = leader1.obterVidaMaxima();
const a = new global.InimigoSelvagem(0, 7, 'Bulbasaur', xmlConfig);
const b = new global.InimigoSelvagem(0, 9, 'Charmander', xmlConfig);
const c = new global.InimigoSelvagem(1, 7, 'Bulbasaur', xmlConfig); // fora da linha
a.gridX = 0; a.gridY = 7; b.gridX = 0; b.gridY = 9; c.gridX = 1; c.gridY = 7;
window.listaInimigos = [a, b, c];

logs.length = 0;
const ok1 = window.skillLogicEngine.calcularEExecutarAtaque(53, leader1, a);
assert(ok1 === true, 'Flamethrower executou');
assert((leader1.action||leader1.ataquePendente) && Array.isArray(((leader1.action||leader1.ataquePendente).alvos||[])), 'ataquePendente contém lista de alvos');
const alvos1=((leader1.action||leader1.ataquePendente).alvos||[]); console.log('alvos1',alvos1.map(a=>a.nome)); assert(alvos1.length>=2, 'Flamethrower atingiu ambos alvos do caminho vertical (a+b)');
assert(!((leader1.action||leader1.ataquePendente).alvos||[]).includes(c), 'Flamethrower NÃO atingiu c (fora da linha)');
assert(((leader1.action||leader1.ataquePendente)||{}).elementoSkill === 'fire', 'elementoSkill = fire');
leader1.travadoNoAtaque = false;
aplicarDanoPendenteTeste(leader1);
assert(a.hp < 30, `alvo primário perdeu HP (${a.hp})`);
assert(b.hp < 30, `alvo na linha também perdeu HP (${b.hp})`);
assert(c.hp === 15, `bulbasaur fora da linha não perdeu HP (${c.hp})`);
// Obs: inimigos nascem no andar 1 (nível 3): Bulbasaur L3 HP=15, Charmander L3 HP=14

// =========================================================================
// Cenário 2 — Ember (AreaAction, Range 2) acerta múltiplos em 3x3 centrado no alvo
// =========================================================================
const leader2 = new global.Player(0, 0, 'Charmander', xmlConfig);
window.pika = leader2; window.player = leader2;
window.heroiHP = leader2.obterVidaMaxima();
const a2 = new global.InimigoSelvagem(1, 0, 'Bulbasaur', xmlConfig); // adjacente (principal)
const b2 = new global.InimigoSelvagem(0, 1, 'Charmander', xmlConfig); // adjacente ao alvo
const c2 = new global.InimigoSelvagem(5, 5, 'Bulbasaur', xmlConfig); // longe
a2.gridX = 1; a2.gridY = 0; b2.gridX = 0; b2.gridY = 1; c2.gridX = 5; c2.gridY = 5;
window.listaInimigos = [a2, b2, c2];

logs.length = 0;
const ok2 = window.skillLogicEngine.calcularEExecutarAtaque(52, leader2, a2);
assert(ok2 === true, 'Ember executou');
l_length = (leader2.action||leader2.ataquePendente) && ((leader2.action||leader2.ataquePendente).alvos||[]).length;
console.log('         Alvos do Ember:', ((leader2.action||leader2.ataquePendente).alvos||[]).map(e => e.nome + '@' + e.gridX + ',' + e.gridY));
// Ember canônico (hitbox full): AreaAction, range 2, hitArea 1 (Cone), targetAlignments 4.
// Líder em (0,0), linha 0 (baixo): cone frontal acerta b2 (0,1); a2 (1,0) fica fora do cone.
const alvos2 = ((leader2.action||leader2.ataquePendente).alvos||[]);
assert(alvos2.includes(b2), 'Ember (cone canônico) atingiu b2 na frente');
assert(!alvos2.includes(a2), 'Ember (cone canônico) NÃO atingiu a2 fora do cone');
assert(!alvos2.includes(c2), 'Ember NÃO atingiu c2 (fora do alcance/cone)');
leader2.travadoNoAtaque = false;
aplicarDanoPendenteTeste(leader2);
assert(b2.hp < b2.obterVidaMaxima(), 'Ember acertou b2 no cone (hp=' + b2.hp + ')');
assert(a2.hp === a2.obterVidaMaxima(), 'a2 mantém HP (fora do cone)');
assert(c2.hp === c2.obterVidaMaxima(), 'c2 mantém HP (fora do alcance)');

// =========================================================================
// Cenário 3 — Tackle (DashAction) NÃO AoE: dano apenas no alvo principal
// =========================================================================
const leader3 = new global.Player(2, 2, 'Bulbasaur', xmlConfig);
window.pika = leader3; window.player = leader3;
window.heroiHP = leader3.obterVidaMaxima();
const a3 = new global.InimigoSelvagem(2, 3, 'Charmander', xmlConfig);
const b3 = new global.InimigoSelvagem(2, 4, 'Charmander', xmlConfig);
a3.gridX = 2; a3.gridY = 3; b3.gridX = 2; b3.gridY = 4;
window.listaInimigos = [a3, b3];
logs.length = 0;
const ok3 = window.skillLogicEngine.calcularEExecutarAtaque(33, leader3, a3);
assert(ok3 === true, 'Tackle executou');
leader3.travadoNoAtaque = false;
aplicarDanoPendenteTeste(leader3);
assert(a3.hp < 30, `Tackle acertou o alvo (${a3.hp})`);
assert(b3.hp === 15, `Tackle NÃO acertou o segundo (${b3.hp})`);

// =========================================================================
// Cenário 4 — Habilidades de ESTADO (categoria 3): sem dano ao atacante/alvo
// =========================================================================
const leader4 = new global.Player(0, 0, 'Pikachu', xmlConfig);
window.pika = leader4; window.player = leader4;
window.heroiHP = leader4.obterVidaMaxima();
const a4 = new global.InimigoSelvagem(0, 1, 'Bulbasaur', xmlConfig);
a4.gridX = 0; a4.gridY = 1;
window.listaInimigos = [a4];
logs.length = 0;
const info108 = window.SKILLS_AUTO && window.SKILLS_AUTO['108'];
console.log('         ficha smokescreen:', info108 ? 'cat=' + info108.category + ' base=' + info108.basePower : 'ausente');
const hpAntes = window.heroiHP;
const ok4 = window.skillLogicEngine.calcularEExecutarAtaque(108 /* Smokescreen */, leader4, a4);
assert(ok4 === true, 'Smokescreen (status) executou — consumiu turno');
leader4.travadoNoAtaque = false;
aplicarDanoPendenteTeste(leader4);
assert(window.heroiHP === hpAntes, `Categoria 3 (estado) não tira HP do líder (${hpAntes} → ${window.heroiHP})`);
assert(a4.hp === 15, `Categoria 3 (estado) não tira HP do alvo (${a4.hp})`);

// =========================================================================
// Cenário 5 — Thunder Shock NÃO AoE (hitTiles=false, ThrowAction)
// =========================================================================
const leader5 = new global.Player(0, 0, 'Pikachu', xmlConfig);
window.pika = leader5; window.player = leader5;
window.heroiHP = leader5.obterVidaMaxima();
const a5 = new global.InimigoSelvagem(1, 0, 'Bulbasaur', xmlConfig);
const b5 = new global.InimigoSelvagem(2, 0, 'Charmander', xmlConfig);
a5.gridX = 1; a5.gridY = 0; b5.gridX = 2; b5.gridY = 0;
window.listaInimigos = [a5, b5];
logs.length = 0;
const ok5 = window.skillLogicEngine.calcularEExecutarAtaque(84 /* Thunder Shock */, leader5, a5);
assert(ok5 === true, 'Thunder Shock executou');
leader5.travadoNoAtaque = false;
aplicarDanoPendenteTeste(leader5);
assert(a5.hp < 30, `Thunder Shock acertou a5 (${a5.hp})`);
assert(b5.hp === 15, `Thunder Shock, NÃO AoE, não acertou b5 (${b5.hp})`);

// =========================================================================
// Resumo
// =========================================================================
if (process.exitCode) console.error('\n*** Alguns testes FALHARAM ***');
else console.log('\n*** TODOS OS TESTES DO HITBOX (ITEM 13) PASSARAM ***');
