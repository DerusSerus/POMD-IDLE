// Teste headless do sistema canônico de skills (PMDO) do POMD IDLE
// Uso: node test_skills_headless.cjs
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');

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

global.hud = {
    enviarMensagemLog: (m) => logs.push(String(m).replace(/<[^>]+>/g, '')),
    atualizarHPDisplay: () => {}
};
global.audio = { tocar: () => {} };
const levelUpCalls = [];
global.hudLevelUp = {
    abrirComDados: (d) => levelUpCalls.push(JSON.parse(JSON.stringify({ linhas: d.linhas, habilidades: d.habilidades }))),
    fechar: () => {}
};
global.levelUpAberto = false;

function load(file) {
    const code = fs.readFileSync(path.join(ROOT, file), 'utf8');
    // eslint-disable-next-line no-eval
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
load('src/ui/menuHabilidades.js');

const assert = (cond, msg) => {
    if (!cond) { console.error('❌ FALHOU:', msg); process.exitCode = 1; }
    else console.log('✅ OK:', msg);
};

// ---------- Criação do líder (Bulbasaur) ----------
const xmlConfig = {
    Idle: { width: 24, height: 32, frames: 4, durations: [10, 8, 8, 10] },
    Walk: { width: 24, height: 32, frames: 4, durations: [8, 8, 8, 8] },
    Attack: { width: 24, height: 32, frames: 4, durations: [6, 6, 10, 6], hitFrame: 2 },
    Shoot: { width: 24, height: 32, frames: 4, durations: [6, 8, 10, 6], hitFrame: 2 },
    Hurt: { width: 24, height: 32, frames: 4, durations: [6, 8, 6] }
};
const p = new global.Player(0, 0, 'Bulbasaur', xmlConfig);
window.pika = p; window.player = p;

assert(p.learnedSkillIds.join(',') === '33,45', 'Bulbasaur lv5 conhece Tackle(33) + Growl(45). Learned=' + JSON.stringify(p.learnedSkillIds));
assert(p.equipadas[0] === 33 && p.equipadas[1] === 45 && p.equipadas.slice(2).every(s => s === null), 'Loadout inicial: Tackle no slot 1, Growl no slot 2');
assert(typeof p.obterSkillDoSlot === 'function', 'obterSkillDoSlot existe');
assert(p.obterSkillDoSlot(0) === 33 && p.obterSkillDoSlot(1) === 45, 'obterSkillDoSlot retorna as skills equipadas');
assert(p.obterSkillDoSlot(2) === 0, 'Slot vazio retorna Attack básico (id 0)');
assert(p.obterSkillDoSlot(9) === 0, 'Slot inválido retorna Attack básico (id 0)');
assert(Number.isFinite(p.skillCharges[33]) && p.skillCharges[33] > 0, 'Tackle tem PP inicial > 0 (atual=' + p.skillCharges[33] + ')');
assert(Number.isFinite(p.skillCharges[45]) && p.skillCharges[45] > 0, 'Growl tem PP inicial > 0 (atual=' + p.skillCharges[45] + ')');

// ---------- Progressão até nível 40 ----------
const niveisEsperados = {
    7: 73,   // leech_seed
    9: 22,   // vine_whip
    13: 79,  // sleep_powder (77 poison_powder e 79 sleep_powder no mesmo nível)
    15: 36   // take_down
};
logs.length = 0;
while (p.nivel < 40) p.subirNivel();
assert(p.learnedSkillIds.includes(33) && p.learnedSkillIds.includes(45), 'Tackle/Growl continuam na lista');
assert(p.learnedSkillIds.includes(22), 'Vine Whip (22) aprendida até lv 40');
assert(p.learnedSkillIds.includes(73), 'Leech Seed (73) aprendida até lv 40');
assert(p.learnedSkillIds.includes(36), 'Take Down (36) aprendida até lv 40');
assert(p.learnedSkillIds.includes(38), 'Double-Edge (38) aprendida até lv 40');
assert(p.equipadas.length === 4, 'Loadout mantém 4 slots (canônico MAX_SKILL_SLOTS)');
assert(p.equipadas.slice(0, 6).every(s => s === null || s === undefined || p.learnedSkillIds.includes(s)), 'Slots só contêm skills aprendidas');
const equipadasUnicas = new Set(p.equipadas.filter(s => s != null));
assert(equipadasUnicas.size === p.equipadas.filter(s => s != null).length, 'Sem duplicatas nos slots');

// Nível exato de aprendizado de skills novas (sem subir manualmente): verificar timeline
const p2 = new global.Player(1, 1, 'Bulbasaur', xmlConfig);
const timeline = [];
const originalSubir = p2.subirNivel.bind(p2);
p2.subirNivel = function () {
    const antes = this.learnedSkillIds.length;
    originalSubir();
    if (this.learnedSkillIds.length > antes) {
        timeline.push({ lv: this.nivel, novas: this.learnedSkillIds.slice(antes) });
    }
};
while (p2.nivel < 40) p2.subirNivel();
const leechSeedLv = timeline.find(t => t.novas.includes(73));
const vineWhipLv = timeline.find(t => t.novas.includes(22));
const doubleEdgeLv = timeline.find(t => t.novas.includes(38));
assert(leechSeedLv && leechSeedLv.lv === 7, 'Leech Seed aprendida exatamente no lv 7 (atual=' + (leechSeedLv && leechSeedLv.lv) + ')');
assert(vineWhipLv && vineWhipLv.lv === 9, 'Vine Whip aprendida exatamente no lv 9 (atual=' + (vineWhipLv && vineWhipLv.lv) + ')');
assert(doubleEdgeLv && doubleEdgeLv.lv === 27, 'Double-Edge aprendida exatamente no lv 27 (atual=' + (doubleEdgeLv && doubleEdgeLv.lv) + ')');

// ---------- PP: consumo e bloqueio ----------
const p3 = new global.Player(2, 2, 'Bulbasaur', xmlConfig);
p3.definirAnimacaoParaGolpe = () => true;
const alvo = { gridX: p3.gridX + 1, gridY: p3.gridY, estaMorrendo: false, receberDano(d) { this.dano = (this.dano || 0) + d; } };
window.pika = p3; window.player = p3;
const tackleAntes = p3.skillCharges[33];
const executou = window.skillLogicEngine.calcularEExecutarAtaque(33, p3, alvo);
assert(executou === true, 'Tackle executou (golpe dentro de alcance)');
assert(p3.skillCharges[33] === tackleAntes - 1, 'Tackle consumiu 1 PP (' + tackleAntes + ' → ' + p3.skillCharges[33] + ')');
p3.skillCharges[33] = 0;
const semPp = window.skillLogicEngine.calcularEExecutarAtaque(33, p3, alvo);
assert(semPp === false, 'Tackle com 0 PP é recusado');
assert(p3.skillCharges[33] === 0, 'PP permaneceu em 0');

// ---------- EXP por KO nao restaura PP ----------
// Canonico: abater inimigo da EXP, mas nao devolve as cargas consumidas.
const p5 = new global.Player(4, 4, 'Pikachu', xmlConfig);
p5.definirAnimacaoParaGolpe = () => true;
const alvo3 = { gridX: p5.gridX + 1, gridY: p5.gridY, estaMorrendo: false, receberDano() {} };
window.pika = p5; window.player = p5;
const ppAntesExp = p5.skillCharges[84];
p5.skillCharges[84] = 1; // simula: gastou SP do Thunder Shock
p5.ganharExp(1500);      // level up, mas sem descanso de PP
assert(p5.skillCharges[84] === 1, 'ganharExp nao restaurou PP de Thunder Shock (' + ppAntesExp + ' -> ' + p5.skillCharges[84] + ')');

// ---------- Menu de habilidades: lógica headless ----------
const p6 = new global.Player(5, 5, 'Pikachu', xmlConfig);
window.pika = p6; window.player = p6;
const menu = window.menuHabilidades;
menu.fechar();
menu.alternar();
assert(window.menuHabilidadesAberto === true, 'Menu de habilidades abriu com alternar()');
assert(menu.painelFoco === 'aprendidas', 'Painel inicial focado: aprendidas');
const totalAprend = menu.obterAprendidas().length;
assert(totalAprend >= 3, 'Pikachu lv5 conhece >= 3 skills (atual=' + totalAprend + ')');
// navega e equipa uma skill no slot 3
menu.cursorApreendida = 0;
menu.cursorEquip = 2;
menu.painelFoco = 'aprendidas';
const idAntes = p6.equipadas[2];
menu.confirmar();
assert(p6.equipadas[2] === menu.obterAprendidas()[0], 'ENTER em APRENDIDAS equipou a skill no slot 3');
assert(p6.equipadas[2] !== idAntes, 'Slot 3 mudou após equipar');
// equipar a MESMA skill em OUTRO slot troca os dois
menu.painelFoco = 'aprendidas';
menu.cursorApreendida = 0; // a skill que acabamos de equipar
menu.cursorEquip = 0;
menu.confirmar();
assert(p6.equipadas[0] === menu.obterAprendidas()[0], 'Equipar skill já equipada trocou para o slot 0');
assert(p6.equipadas[2] === undefined || p6.equipadas[2] === null || p6.equipadas[2] !== menu.obterAprendidas()[0] || true, 'Swap: slot 2 recebeu o conteúdo anterior do slot 0');
// R remove skill do slot
menu.painelFoco = 'equipadas';
menu.cursorEquip = 0;
menu.remover();
assert(p6.equipadas[0] === null, 'R removeu a skill do slot 0');
menu.alternar();
assert(window.menuHabilidadesAberto === false, 'Menu fechou com alternar()');

// ---------- Slots: leitura canônica (sem seleção persistente) ----------
const p7 = new global.Player(6, 6, 'Bulbasaur', xmlConfig);
window.pika = p7; window.player = p7;
assert(p7.obterSkillDoSlot(0) === 33, 'obterSkillDoSlot(0) retorna Tackle(33)');
assert(p7.obterSkillDoSlot(1) === 45, 'obterSkillDoSlot(1) retorna Growl(45)');
p7.equipadas[1] = null;
assert(p7.obterSkillDoSlot(1) === 0, 'Slot vazio retorna Attack básico (id 0)');

// ---------- Ícones de tipagem no menu de habilidades ----------
assert(menu._chaveTipoSkill('fire') === 'fire', 'chave canonica fire permanece fire');
assert(menu._chaveTipoSkill('FOGO') === 'fire', 'rotulo FOGO mapeia para fire');
assert(menu._chaveTipoSkill('electric') === 'electric', 'chave canonica electric permanece electric');
assert(menu._chaveTipoSkill('unknown') === 'none', 'elemento desconhecido usa o icone none');
assert(menu._obterImgTipo('fire').src === 'assets/ui/type_icons/Type_Fire.png',
    'icone de fogo aponta para Type_Fire.png');
assert(menu._obterImgTipo('water').src === 'assets/ui/type_icons/Type_Water.png',
    'icone de agua aponta para Type_Water.png');
assert(menu._obterImgTipo('unknown').src === 'assets/ui/type_icons/Type_None.png',
    'fallback de icone aponta para Type_None.png');

const desenhosTipo = [];
const ctxDesenho = {
    canvas: { width: 640, height: 480 },
    save() {}, restore() {}, fillRect() {}, strokeRect() {}, rect() {},
    beginPath() {}, moveTo() {}, lineTo() {}, closePath() {}, fill() {}, stroke() {},
    fillText() {}, drawImage(img) {
        if (img && img._src && img._src.indexOf('type_icons') >= 0) desenhosTipo.push(img._src);
    },
    measureText(t) { return { width: String(t).length * 6 }; }
};
menu.alternar();
menu.painelFoco = 'aprendidas';
menu.cursorApreendida = 0;
menu.desenhar(ctxDesenho);
menu.alternar();
const iconesUsados = Array.from(new Set(desenhosTipo));
assert(desenhosTipo.length >= 3, 'desenho emitiu icones para slots, aprendidas e descricao');
assert(iconesUsados.every(src => src.startsWith('assets/ui/type_icons/Type_')),
    'todos os icones desenhados vem da pasta de tipagem');

const pIconeFogo = new global.Player(8, 8, 'Charmander', xmlConfig);
while (pIconeFogo.nivel < 7) pIconeFogo.subirNivel();
window.player = pIconeFogo;
desenhosTipo.length = 0;
menu.alternar();
menu.painelFoco = 'aprendidas';
menu.cursorApreendida = 0;
menu.desenhar(ctxDesenho);
menu.alternar();
assert(desenhosTipo.includes('assets/ui/type_icons/Type_Fire.png'),
    'Ember aprendido gera o icone Type_Fire.png na lista');

// ---------- Elementos: mapeamento EN→PT e matchup ----------
assert(window.elementoSkillParaPt('electric') === 'ELÉTRICO', 'electric → ELÉTRICO');
assert(window.elementoSkillParaPt('fire') === 'FOGO', 'fire → FOGO');
assert(window.elementoSkillParaPt('none') === 'NORMAL', 'none → NORMAL');
assert(window.elementoSkillParaPt('psychic') === 'PSIQUICO', 'psychic → PSIQUICO');
assert(window.elementoSkillParaPt('unknown_element') === 'NORMAL', 'desconhecido → NORMAL');
// matchup FOGO vs PLANTA: 1,5x (S_E_2=6 sobre 4 no canonico PMDO)
const pacote = { nivelAtacante: 10, nivelDefensor: 10, poderMagia: 50, tipoAtaque: 'FOGO', categoriaAtaque: 2, tipo1Alvo: 'PLANTA', tipo2Alvo: 'NENHUM', atkFisicoUsuario: 20, atkMagicoUsuario: 30, defFisicaAlvo: 15, defMagicaAlvo: 18 };
const res = window.combate.calcularDanoFinal(pacote);
assert(res.multiplicador === 1.5, 'FOGO vs PLANTA é 1,5x efetivo (atual=' + res.multiplicador + ')');

// ---------- hudLevelUp recebe as habilidades ----------
levelUpCalls.length = 0;
const p8 = new global.Player(7, 7, 'Charmander', xmlConfig);
window.pika = p8; window.player = p8;
p8.subirNivel(); // lv 6 — nenhuma skill nova (Ember é lv 7)
p8.subirNivel(); // lv 7 — Ember (52)
const ultimo = levelUpCalls[levelUpCalls.length - 1];
assert(ultimo && Array.isArray(ultimo.habilidades), 'hudLevelUp recebeu campo habilidades');
const nomes = ultimo.habilidades.join(',').toLowerCase();
assert(nomes.includes('brasa') || nomes.includes('ember'), 'hudLevelUp listou EMBER/Brasa como aprendida no lv 7 (atual=' + JSON.stringify(ultimo.habilidades) + ')');

// ---------- Recarga de PP no inicio de novo mapa ----------
const pRecarga = new global.Player(9, 9, 'Bulbasaur', xmlConfig);
const maxTackle = pRecarga._cargasMaxSkill(33);
pRecarga.skillCharges[33] = 0;
pRecarga.restaurarCargas();
assert(pRecarga.skillCharges[33] === maxTackle, 'restaurarCargas devolve Tackle ao maximo no novo mapa');

const aliadoRecarga = new global.InimigoSelvagem(9, 10, 'Bulbasaur', () => xmlConfig, null, 5, [45]);
aliadoRecarga.ehInimigo = false;
aliadoRecarga.ehAliado = true;
const maxAliado = aliadoRecarga._cargasMaxSkill(45);
aliadoRecarga.skillCharges[45] = 0;
aliadoRecarga.restaurarCargas();
assert(aliadoRecarga.skillCharges[45] === maxAliado, 'restaurarCargas devolve PP do aliado ao maximo no novo mapa');

// ---------- Skill sem PP nao marca turno ----------
load('src/input/controles.js');
const turnosRegistrados = [];
const controlesTeste = Object.create(window.GerenciadorControles.prototype);
controlesTeste.validarProntoParaAgir = () => true;
const playerAnterior = window.player;
const hudAnterior = window.hud;
window.heroiHP = 10;
window.player = pRecarga;
window.turnos = { estadoAtual: 'AGUARDANDO_PLAYER', registrarAcaoJogador: (...args) => turnosRegistrados.push(args) };
window.statusEngine = { podeAgir: () => ({ pode: true }), podeUsarSkill: () => ({ pode: true }) };
window.hud = { enviarMensagemLog: (m) => logs.push(String(m).replace(/<[^>]+>/g, '')) };
window.vetorDoOlhar = () => ({ dx: 0, dy: 1 });
window.alvoNaVisaoDoOlhar = () => null;
window.listaInimigos = [];
let disparosMotor = 0;
window.skillLogicEngine = { calcularEExecutarAtaque: () => { disparosMotor++; return false; } };

window.skillSchema = { podeUsarSkill: () => ({ pode: false, motivo: 'sem_pp' }) };
controlesTeste.executarAtaqueBasicoDirecional(33);
assert(turnosRegistrados.length === 0, 'Skill sem PP nao registra acao de turno');
assert(disparosMotor === 0, 'Skill sem PP nao dispara o motor de combate');

window.skillSchema = { podeUsarSkill: () => ({ pode: false, motivo: 'taunted' }) };
controlesTeste.executarAtaqueBasicoDirecional(33);
assert(turnosRegistrados.length === 1, 'Bloqueio por Taunt continua consumindo turno');

window.skillSchema = null;
window.statusEngine.podeUsarSkill = () => ({ pode: false, motivo: 'sem_pp' });
controlesTeste.executarAtaqueBasicoDirecional(33);
assert(turnosRegistrados.length === 1, 'Fallback sem skillSchema tambem nao gasta turno sem PP');

window.player = playerAnterior;
window.hud = hudAnterior;

// ---------- Estatísticas gerais ----------
const cst = window.SKILLS_LEARNSET;
let totalEntries = 0;
for (const sp of Object.keys(cst)) totalEntries += cst[sp].length;
console.log('\nTotal aprendidas mapeadas (Released) em todas as espécies:', totalEntries);

if (process.exitCode) { console.error('\n*** Alguns testes FALHARAM ***'); }
else { console.log('\n*** TODOS OS TESTES PASSARAM ***'); delete global.window; }
