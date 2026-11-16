// Teste headless da Regeneração natural canônica do PMDO
// (Intrinsic `regenerator`: 1/16 HP/turno FORA de combate, barriga cheia)
// Uso: node tools/test_regen_headless.cjs
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');

const logs = [];
global.window = globalThis;
global.Image = class {
    constructor() { this.complete = true; this.naturalWidth = 100; this.naturalHeight = 32; }
    set src(v) { this._src = v; } get src() { return this._src; }
};
global.document = {
    getElementById: () => null,
    createElement: () => ({ style: {}, classList: { toggle() {} }, appendChild() {} }),
    addEventListener: () => {}
};
global.navigator = {};
global.hud = {
    enviarMensagemLog: (m) => logs.push(String(m).replace(/<[^>]+>/g, '')),
    atualizarHPDisplay: () => {}
};

function load(file) {
    const code = fs.readFileSync(path.join(ROOT, file), 'utf8');
    (0, eval)(code + '\n//# sourceURL=' + file);
}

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
load('src/entities/entidades.js');
load('src/entities/player.js');

const assert = (cond, msg) => {
    if (!cond) { console.error('❌ FALHOU:', msg); process.exitCode = 1; }
    else console.log('✅ OK:', msg);
};

const xmlConfig = {
    Idle:   { width: 24, height: 32, frames: 2, durations: [8, 8] },
    Hurt:   { width: 24, height: 32, frames: 2, durations: [6, 6] },
    Attack: { width: 24, height: 32, frames: 2, durations: [6, 6], hitFrame: 1 }
};
const MAX_HP = 18; // vidaMaximaBase real do líder lv5 (Bulbasaur = floor(175*5/100)+10)
const setupPartidaForaCombate = (hpAtual, inimigos = []) => {
    const pika = new global.Player(0, 0, 'Bulbasaur', xmlConfig);
    window.pika = pika; window.player = pika;
    window.heroiHP = hpAtual;
    window.listaInimigos = inimigos;
    window.turnos = { estaEmCombate: () => false };
    return pika;
};

// ---------- 1. Regenera 1/16 do HP fora de combate ----------
const p1 = setupPartidaForaCombate(10, []);
const regen1 = window.regen.aplicarRegeneracao(p1);
assert(regen1 === Math.floor(MAX_HP / 16), `Líder fora de combate regenera 1/16 (atual=${regen1}, esp=${Math.floor(MAX_HP / 16)})`);
assert(window.heroiHP === 10 + regen1, `HP subiu para ${window.heroiHP}`);

// ---------- 2. Não regenera in combat (inimigo a 5 SQMs) ----------
const inimigoPerto = new global.InimigoSelvagem(3, 3, 'Bulbasaur', xmlConfig);
const p2 = setupPartidaForaCombate(10, [inimigoPerto]);
// Substitui o stub para refletir combate (inimigo dentro do raio 5)
window.turnos.estaEmCombate = () => true;
assert(window.regen.aplicarRegeneracao(p2) === 0, 'Nenhum HP restaurado em combate');

// ---------- 3. Não regenera com HP cheio ----------
const p3 = setupPartidaForaCombate(MAX_HP, []);
assert(window.regen.aplicarRegeneracao(p3) === 0, 'HP cheio não regenera');

// ---------- 4. Cap em MaxHP não dispara quando falta exatamente 1 HP ----------
const p4 = setupPartidaForaCombate(MAX_HP - 1, []);
const regen4 = window.regen.aplicarRegeneracao(p4); // quer curar 2 mas só cabe 1
assert(window.heroiHP === MAX_HP, `Cap em MaxHP (atual=${window.heroiHP}, esp=${MAX_HP})`);

// ---------- 5. Líder morto não regenera ----------
const p5 = setupPartidaForaCombate(1, []);
window.heroiHP = 0;
p5.estaMorrendo = true;
assert(window.regen.aplicarRegeneracao(p5) === 0, 'Líder morto não regenera');
p5.estaMorrendo = false;

// ---------- 6. Veneno corta a regeneração pela metade (usado Squirtle, não imune) ----------
// (precisa de Squirtle: Bulbasaur é VENENOSO e imune — o motor está certo)
logs.length = 0;
const pSqu = new global.Player(20, 20, 'Squirtle', xmlConfig);
window.pika = pSqu; window.player = pSqu;
window.heroiHP = 10;
window.listaInimigos = [];
window.turnos = { estaEmCombate: () => false };
window.statusEngine.aplicarStatus(pSqu, 'poison');
const regenSqu = window.regen.aplicarRegeneracao(pSqu);
const maxHpSqu = pSqu.obterVidaMaxima();
const brutoSqu = Math.max(1, Math.floor(maxHpSqu / 16));
const esperado6 = Math.max(1, Math.floor(brutoSqu / 2));
assert(regenSqu === esperado6, `Veneno corta regen pela metade (atual=${regenSqu}, esp=${esperado6})`);
window.statusEngine.removerStatus(pSqu, 'poison');

// ---------- 7. Toxic corta pela metade também ----------
const pSqu2 = new global.Player(21, 21, 'Squirtle', xmlConfig);
window.pika = pSqu2; window.player = pSqu2;
window.heroiHP = 10;
window.turnos = { estaEmCombate: () => false };
window.statusEngine.aplicarStatus(pSqu2, 'poison_toxic');
const regenSqu2 = window.regen.aplicarRegeneracao(pSqu2);
const maxHpSqu2 = pSqu2.obterVidaMaxima();
const brutoSqu2 = Math.max(1, Math.floor(maxHpSqu2 / 16));
assert(regenSqu2 === Math.max(1, Math.floor(brutoSqu2 / 2)), `Toxic corta regen pela metade (atual=${regenSqu2})`);
window.statusEngine.removerStatus(pSqu2, 'poison_toxic');

// ---------- 8. Inimigo ferido também regenera fora de combate ----------
const p8host = setupPartidaForaCombate(MAX_HP, []); // líder cheio
const inimigo8 = new global.InimigoSelvagem(6, 6, 'Charmander', xmlConfig);
inimigo8.hp = 10;
window.listaInimigos = [inimigo8];
const brutoInimigo8 = Math.max(1, Math.floor(inimigo8.hpMaximo / 16));
const regen8 = window.regen.aplicarRegeneracao(inimigo8);
assert(regen8 === brutoInimigo8, `Inimigo regenera 1/16 (atual=${regen8}, esp=${brutoInimigo8})`);
assert(inimigo8.hp === 10 + regen8, `Inimigo HP atualizado (${inimigo8.hp})`);

// ---------- 9. Inimigo cheio não regenera ----------
const inimigo9 = new global.InimigoSelvagem(7, 7, 'Squirtle', xmlConfig);
window.listaInimigos = [inimigo9];
const hp9 = inimigo9.hp;
assert(window.regen.aplicarRegeneracao(inimigo9) === 0, 'Inimigo com HP cheio não regenera');
assert(inimigo9.hp === hp9, 'Inimigo mantém HP cheio');

// ---------- 10. aplicarRegeneracaoRodada aplica a TODOS fora de combate ----------
const p10 = setupPartidaForaCombate(10, []);
const inimigo10 = new global.InimigoSelvagem(8, 8, 'Bulbasaur', xmlConfig);
inimigo10.hp = 10;
window.heroiHP = 10;
window.listaInimigos = [inimigo10];
const total = window.regen.aplicarRegeneracaoRodada();
assert(total > 0, `todos curaram (total=${total})`);

// ---------- 11. Nenhum ator regenera em combate ----------
const p11 = setupPartidaForaCombate(10, []);
const inimigo11 = new global.InimigoSelvagem(9, 9, 'Charmander', xmlConfig);
inimigo11.hp = 10;
window.listaInimigos = [inimigo11];
window.heroiHP = 10;
window.turnos.estaEmCombate = () => true;
assert(window.regen.aplicarRegeneracaoRodada() === 0, 'ninguém regenera em combate');

// Resumo
if (process.exitCode) console.error('\n*** Alguns testes FALHARAM ***');
else console.log('\n*** TODOS OS TESTES DE REGENERAÇÃO PASSARAM ***');
