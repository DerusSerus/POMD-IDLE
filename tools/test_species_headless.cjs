// Teste headless do motor de stats reais por espécie (ROADMAP item 11)
// Fórmulas canônicas PMDO (MonsterFormData.cs / GrowthGroup curves)
// Uso: node test_species_headless.cjs
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');

// combate.js aplica variacao de dano de 90 a 100 por cento via Math.random.
// Fixar o RNG no centro da faixa torna as assercoes de dano deterministicas.
Math.random = () => 0.5;

// ---------- Stubs de navegador ----------
const logs = [];
global.window = globalThis;
global.Image = class {
    constructor() { this.complete = true; this.naturalWidth = 100; this.naturalHeight = 100; }
    set src(v) { this._src = v; }
    get src() { return this._src; }
};
global.document = {
    getElementById: () => null,
    createElement: () => ({}),
    addEventListener: () => {}
};
global.navigator = {};
global.hud = { enviarMensagemLog: (m) => logs.push(String(m).replace(/<[^>]+>/g, '')), atualizarHPDisplay: () => {} };
global.audio = { tocar: () => {} };
global.hudLevelUp = { abrirComDados: () => {}, fechar: () => {} };
global.levelUpAberto = false;

function load(file) {
    const code = fs.readFileSync(path.join(ROOT, file), 'utf8');
    (0, eval)(code + '\n//# sourceURL=' + file);
}

load('data/skill_stats_auto_data.js');
load('data/skill_learnsets_data.js');
load('data/monsters_gen1_data.js');
load('data/monster_stats_data.js');
load('data/growth_tables_data.js');
load('src/data/speciesData.js');
load('src/combat/SkillData.js');
load('src/combat/combate.js');
load('src/combat/SkillLogic.js');
load('src/entities/entidades.js');
load('src/entities/player.js');

const assert = (cond, msg) => {
    if (!cond) { console.error('❌ FALHOU:', msg); process.exitCode = 1; }
    else console.log('✓ OK:', msg);
};

// =========================================================================
// 1. statsDeEspecie — respeito às fórmulas canônicas
//    HP = floor((BaseHP+130)*Level/100) + 10
//    Outro = floor((BaseStat+30)*Level/100) + 5
//    Bulbasaur: 45/49/49/65/65/45 — médio-slow (EXPTable)
// =========================================================================
console.log('--- 1. Stats por nível (Bulbasaur) ---');
const bul = (lv) => window.speciesData.statsDeEspecie('bulbasaur', lv);
assert(bul(5).hp === 18, 'Bulbasaur L5 HP 18 (atual=' + bul(5).hp + ')');
assert(bul(10).hp === 27, 'Bulbasaur L10 HP 27 (atual=' + bul(10).hp + ')');
assert(bul(20).hp === 45, 'Bulbasaur L20 HP 45 (atual=' + bul(20).hp + ')');
assert(bul(5).atk === 8, 'Bulbasaur L5 ATK 8 (atual=' + bul(5).atk + ')');
assert(bul(5).matk === 9, 'Bulbasaur L5 SpAtk 9 (atual=' + bul(5).matk + ')');
assert(bul(5).speed === 8, 'Bulbasaur L5 Spe 8 (atual=' + bul(5).speed + ')');
assert(bul(20).atk === 20, 'Bulbasaur L20 ATK 20');
assert(bul(100).hp === 185, 'Bulbasaur L100 HP 185');
assert(bul(100).atk === 84, 'Bulbasaur L100 ATK 84');
assert(bul(100).speed === 80, 'Bulbasaur L100 Spe 80');

// =========================================================================
// 2. expNecessariaEspecie — curvas canônicas GrowthGroup
// =========================================================================
console.log('--- 2. Curvas de EXP ---');
const expBul = (lv) => window.speciesData.expNecessariaEspecie('bulbasaur', lv);
assert(window.MONSTER_STATS['bulbasaur'].expTable === 'medium_slow', 'Bulbasaur é medium_slow');
assert(expBul(1) === 9, 'medium_slow L1→2 = 9 (atual=' + expBul(1) + ')');
assert(expBul(5) === 44, 'medium_slow L5→6 = 44 (atual=' + expBul(5) + ')');
assert(expBul(10) === 182, 'medium_slow L10→11 = 182 (atual=' + expBul(10) + ')');
assert(window.speciesData.expAcumuladaEspecie('bulbasaur', 100) === 1059860, 'medium_slow acumulada L100 = 1059860 (atual=' + window.speciesData.expAcumuladaEspecie('bulbasaur', 100) + ')');
assert(expBul(100) === null, 'nível 100 é máximo — sem exigência de EXP');
const expPikachu = (lv) => window.speciesData.expNecessariaEspecie('pikachu', lv);
assert(window.MONSTER_STATS['pikachu'].expTable === 'medium_fast', 'Pikachu é medium_fast');
assert(expPikachu(10) === 331, 'medium_fast L10→11 = 331 (atual=' + expPikachu(10) + ')');

// =========================================================================
// 3. expYield disponível por espécie
// =========================================================================
console.log('--- 3. EXP Yield ---');
assert(window.MONSTER_STATS['bulbasaur'].expYield === 64, 'Bulbasaur expYield 64');
assert(window.MONSTER_STATS['pikachu'].expYield === 112, 'Pikachu expYield 112 (atual=' + window.MONSTER_STATS['pikachu'].expYield + ')');

// =========================================================================
// 4. Player — stats canônicos por espécie e nível (Bulbasaur L5)
// =========================================================================
console.log('--- 4. Player Bulbasaur L5 ---');
const xmlConfig = { Idle: { width: 24, height: 32, frames: 4, durations: [10] } };
const p = new global.Player(0, 0, 'Bulbasaur', xmlConfig);
assert(p.vidaMaximaBase === 18, 'Player vidaMaximaBase 18 (atual=' + p.vidaMaximaBase + ')');
assert(p.obterVidaMaxima() === 18, 'obterVidaMaxima 18');
assert(p.atkFisicoUsuario === 8, 'Player ATK físico 8 (atual=' + p.atkFisicoUsuario + ')');
assert(p.atkMagicoUsuario === 9, 'Player ATK especial 9 (atual=' + p.atkMagicoUsuario + ')');
assert(p.defFisicaAlvo === 8, 'Player DEF física 8');
assert(p.defMagicaAlvo === 9, 'Player DEF especial 9');
assert(p.expProximoNivel === 44, 'expProximoNivel por nível (medium_slow L5→6 = 44, atual=' + p.expProximoNivel + ')');

// =========================================================================
// 5. Subir de nível recalcula stats pela espécie (L5 → L6)
//    Bulbasaur L6: HP = floor(175*6/100)+10 = floor(10.5)+10 = 20
// =========================================================================
console.log('--- 5. Level up recalcula stats ---');
p.expAtual = 0;
p.subirNivel(); // L6
assert(p.nivel === 6, 'subirNivel → nível 6');
const esperadoL6 = Math.floor((45 + 130) * 6 / 100) + 10;
assert(p.vidaMaximaBase === esperadoL6, 'HP L6 recalculado (esperado=' + esperadoL6 + ', atual=' + p.vidaMaximaBase + ')');
assert(p.atkFisicoUsuario === Math.floor((49 + 30) * 6 / 100) + 5, 'ATK L6 recalculado');
assert(p.expProximoNivel === window.speciesData.expNecessariaEspecie('bulbasaur', 6), 'expProximoNivel L6 medium_slow');

// =========================================================================
// 6. InimigoSelvagem — stats por andar + espécie
//    Andar 1 → nível 3 (Bulbasaur L3: HP = floor(175*3/100)+10 = 15)
//    Andar 10 → nível 12 (HP = floor(175*12/100)+10 = 31)
// =========================================================================
console.log('--- 6. InimigoSelvagem por andar ---');
window.andarAtual = 1;
const e3 = new global.InimigoSelvagem(0, 0, 'Bulbasaur', xmlConfig);
assert(e3.nivel === 3, 'Inimigo andar 1 → nível 3');
const hpL3 = Math.floor((45 + 130) * 3 / 100) + 10;
assert(e3.hp === hpL3, 'Inimigo andar 1 HP L3 (esperado=' + hpL3 + ', atual=' + e3.hp + ')');
assert(e3.hpMaximo === hpL3, 'hpMaximo acompanha');

window.andarAtual = 10;
const e12 = new global.InimigoSelvagem(0, 0, 'Bulbasaur', xmlConfig);
assert(e12.nivel === 12, 'Inimigo andar 10 → nível 12');
const hpL12 = Math.floor((45 + 130) * 12 / 100) + 10;
assert(e12.hp === hpL12, 'Inimigo andar 10 HP L12 (esperado=' + hpL12 + ', atual=' + e12.hp + ')');
assert(e12.expRecompensa >= 64, 'expRecompensa usa expYield (atual=' + e12.expRecompensa + ')');
window.andarAtual = 1;

// =========================================================================
// 7. Dano canônico PMDO (DamageFormulaEvent)
//    Bulbasaur L10 (A=12 física, poder 40) vs Bulbasaur L10 (D=12):
//    nvl3 = floor(10/3)+6 = 9 ; 9*12*40 = 4320 ; /12 = 360 ; /50 = 7 ; rand 90-100%
//    → 6..7 de dano (antes de STAB/efetividade)
// =========================================================================
console.log('--- 7. Fórmula canônica de dano ---');
const pacote = { nivelAtacante: 10, nivelDefensor: 10, poderMagia: 40, tipoAtaque: 'NORMAL', categoriaAtaque: 1, tipo1Alvo: 'NORMAL', tipo2Alvo: 'NENHUM', atkFisicoUsuario: 12, atkMagicoUsuario: 14, defFisicaAlvo: 12, defMagicaAlvo: 14 };
const r = window.combate.calcularDanoFinal(pacote);
assert(r.valorDano >= 6 && r.valorDano <= 7, 'Dano NORMAL L10 poder 40 → 6..7 (atual=' + r.valorDano + ')');
// STAB: golpe de grama por um usuário de grama
const rStab = window.combate.calcularDanoFinal({ ...pacote, tipoAtaque: 'PLANTA', tiposAtacante: ['PLANTA', 'VENENOSO'] });
assert(rStab.valorDano > r.valorDano, 'STAB aumenta o dano (' + r.valorDano + ' → ' + rStab.valorDano + ')');
// Dano FOGO STAB ×2 efetivo L10 → nvl3=9; 9*12*40/12/50 = 7; rand 6-7;
//   STAB ×4/3, efetividade ×2 → floor(parcial * 1.333 * 2) → 16..18
const rSup = window.combate.calcularDanoFinal({ ...pacote, tipoAtaque: 'FOGO', tiposAtacante: ['FOGO'], tipo1Alvo: 'PLANTA' });
assert(rSup.multiplicador === 2.0, 'FOGO vs PLANTA multiplicador 2.0');
assert(rSup.valorDano >= 16 && rSup.valorDano <= 18, 'Dano FOGO STAB ×2 efetivo L10 → 16..18 (atual=' + rSup.valorDano + ')');
// Imune (NORMAL vs FANTASMA)
const rImu = window.combate.calcularDanoFinal({ ...pacote, tipoAtaque: 'NORMAL', tipo1Alvo: 'FANTASMA' });
assert(rImu.valorDano === 0 && rImu.isImune, 'NORMAL vs FANTASMA imune (dano 0)');

if (process.exitCode) { console.error('\n*** Alguns testes FALHARAM ***'); }
else { console.log('\n*** TODOS OS TESTES PASSARAM ***'); delete global.window; }
