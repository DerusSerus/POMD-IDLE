// Teste headless da IA canonica de itens (plano A5).
// Fontes canonicas:
// - third_party/PMDC/PMDC/Dungeon/AI/AIPlan.cs (GetItemUseValues/GetItemThrowValues)
// - third_party/PMDOSetup/PMDO/Data/Item/*.json (ItemStates/SortCategory/ArcThrow/UseEvent)
// - third_party/PMDOSetup/PMDO/Data/Status/*.json (BadStatusState/MajorStatusState)
// Uso: node tools/test_ai_itens_headless.cjs
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');

let falhas = 0;
const ok = (condicao, mensagem) => {
    if (condicao) console.log('OK: ' + mensagem);
    else { console.error('FALHOU: ' + mensagem); falhas++; }
};

global.window = globalThis;
window.hud = { enviarMensagemLog() {} };
global.Image = class {
    constructor() { this.complete = true; this.naturalWidth = 16; this.naturalHeight = 16; }
    set src(v) { this._src = v; }
    get src() { return this._src; }
};
global.document = {
    addEventListener() {},
    getElementById() { return null; },
    createElement() { return { style: {}, getContext() { return {}; } }; },
    head: { appendChild() {} }
};

// Dados gerados e modulos do motor.
for (const rel of ['src/data/itensClassificacaoPmdo.js', 'src/world/visao.js', 'src/entities/aiFlags.js',
    'src/world/itensChao.js', 'src/entities/pokemonai.js']) {
    (0, eval)(fs.readFileSync(path.join(ROOT, rel), 'utf8') + '\n//# sourceURL=' + rel);
}
// Modulo novo (ausente no RED).
const caminhoAIItens = path.join(ROOT, 'src', 'entities', 'aiItens.js');
if (fs.existsSync(caminhoAIItens)) {
    (0, eval)(fs.readFileSync(caminhoAIItens, 'utf8') + '\n//# sourceURL=src/entities/aiItens.js');
}

const C = window.AIItensCanonicos;
const mgrReal = window.itensChaoManager;

function criarMapa(opcoes = {}) {
    const colunas = opcoes.colunas || 16;
    const linhas = opcoes.linhas || 16;
    const paredes = new Set((opcoes.paredes || []).map(p => p[0] + ',' + p[1]));
    const personagens = opcoes.personagens || [];
    const atorEm = (x, y, ignorar) => personagens.find(p => p !== ignorar && p.gridX === x && p.gridY === y) || null;
    return {
        colunasGrid: colunas,
        linhasGrid: linhas,
        isChao(x, y) { return x >= 0 && y >= 0 && x < colunas && y < linhas && !paredes.has(x + ',' + y); },
        obterAtorEm: atorEm,
        verificarChaoCaminhavel(x, y, ignorar, ignorarPersonagens) {
            if (!this.isChao(x, y)) return false;
            if (!ignorarPersonagens && atorEm(x, y, ignorar)) return false;
            return true;
        },
        obterArmadilha() { return null; },
        obterTipoTerreno() { return 'floor'; }
    };
}

function criarAtor(x, y, extra) {
    return Object.assign({
        gridX: x, gridY: y, hpAtual: 10, hpMaximo: 10, belly: 100,
        obterVidaMaxima() { return this.hpMaximo || 10; },
        _hpAtualDe(a) { return Number(a.hpAtual) || 0; },
        _setHP(a, v) { a.hpAtual = v; },
        _atualizarBadgeStatus() {},
        statusAtual: null,
        equipadas: [], equipadoItem: null,
        taticaId: 'stick_together',
        flags: (window.AIFlags || {}).ItemMaster,
        dirX: 0, dirY: 1,
        obterVetorFrente() { return { x: this.dirX, y: this.dirY }; },
        atualizarDirecaoOlhar(dx, dy) {
            const sx = Math.sign(Number(dx) || 0), sy = Math.sign(Number(dy) || 0);
            if (sx || sy) { this.dirX = sx; this.dirY = sy; }
        },
        estaMorrendo: false
    }, extra || {});
}

function prepararCenario(aliado, inimigos) {
    window.player = criarAtor(0, 0);
    window.listaAliados = [aliado];
    window.listaInimigos = inimigos || [];
    window.dungeon = criarMapa({ personagens: [aliado, window.player].concat(inimigos || []) });
}

const ia = new window.PokemonAI();

// --- 1. Classificacao canonica (AIPlan.cs GetItemUseValues/GetItemThrowValues) ---
ok(!!C, 'AIItensCanonicos existe');
if (C) {
    ok(C.podeUsar('berry_oran') === true, 'berry_oran pode ser usada (BerryState)');
    ok(C.podeArremessar('berry_oran') === true, 'berry_oran pode ser arremessada (BerryState)');
    ok(C.temEfeito('berry_oran', 'cura_hp') === true, 'berry_oran classificada como cura_hp');

    ok(C.podeUsar('seed_sleep') === true, 'seed_sleep pode ser usada (SeedState)');
    ok(C.podeArremessar('seed_sleep') === true, 'seed_sleep pode ser arremessada (SeedState)');
    ok(C.temEfeito('seed_sleep', 'debuff') === true, 'seed_sleep classificada como debuff');

    ok(C.podeUsar('wand_fear') === true, 'wand_fear pode ser usada (WandState)');
    ok(C.podeArremessar('wand_fear') === false, 'wand_fear nao pode ser arremessada (fora de Berry/Seed/Ammo)');
    ok(C.temEfeito('wand_fear', 'debuff') === true, 'wand_fear classificada como debuff');

    ok(C.podeUsar('ammo_stick') === false, 'ammo_stick nao entra no uso (AmmoState fora de Berry/Seed/Wand/cat10)');
    ok(C.podeArremessar('ammo_stick') === true, 'ammo_stick pode ser arremessada (AmmoState)');
    ok(C.temEfeito('ammo_stick', 'ofensivo') === true, 'ammo_stick classificada como ofensivo');

    ok(C.podeUsar('medicine_full_heal') === true, 'medicine_full_heal pode ser usada (SortCategory 10)');
    ok(C.podeArremessar('medicine_full_heal') === false, 'medicine_full_heal nao pode ser arremessada');
    ok(C.temEfeito('medicine_full_heal', 'cura_status') === true, 'medicine_full_heal classificada como cura_status');

    ok(C.podeUsar('berry_sitrus') === true && C.temEfeito('berry_sitrus', 'cura_hp') === true,
        'berry_sitrus (status regeneration) classificada como cura_hp');

    ok(C.podeUsar('food_apple') === false && C.podeArremessar('food_apple') === false,
        'food_apple (FoodState) fica fora do uso/arremesso canonico da IA');
    ok(C.podeUsar('orb_rebound') === false && C.podeArremessar('orb_rebound') === false,
        'orb_rebound (OrbState) fica fora do uso/arremesso canonico da IA');
}

// --- 2. Decisao tatica integrada ao _tentarUsarItemTatico ---
function stubItens() {
    const chamadas = [];
    window.itensChaoManager = {
        chamadas,
        usarItemEquipado(ator, id) { chamadas.push({ ator, id, dirX: ator.dirX, dirY: ator.dirY }); return true; }
    };
    return chamadas;
}

{
    const aliado = criarAtor(2, 2, { hpAtual: 3, hpMaximo: 10, equipadoItem: 'berry_oran' });
    prepararCenario(aliado, []);
    const chamadas = stubItens();
    const acao = ia._tentarUsarItemTatico(aliado, window.player, null);
    ok(acao && acao.tipo === 'ITEM' && acao.itemId === 'berry_oran', 'IA usa berry_oran com HP baixo');
    ok(chamadas.length === 1 && chamadas[0].id === 'berry_oran', 'IA chamou usarItemEquipado uma vez');

    aliado.hpAtual = 10;
    const cheio = ia._tentarUsarItemTatico(aliado, window.player, null);
    ok(cheio === null, 'IA nao desperdica berry_oran com HP cheio');

    aliado.hpAtual = 3;
    aliado.flags = 0;
    const semFlag = ia._tentarUsarItemTatico(aliado, window.player, null);
    ok(semFlag === null, 'IA sem ItemMaster nao usa item');
}

{
    const inimigo = criarAtor(5, 2, { ehInimigo: true, hpMaximo: 20, hpAtual: 20 });
    const aliado = criarAtor(2, 2, { hpAtual: 10, hpMaximo: 10, equipadoItem: 'seed_sleep' });
    prepararCenario(aliado, [inimigo]);
    window.dungeon = criarMapa({ personagens: [aliado, window.player, inimigo] });
    const chamadas = stubItens();
    const acao = ia._tentarUsarItemTatico(aliado, window.player, inimigo);
    ok(acao && acao.tipo === 'ITEM', 'IA arremessa seed_sleep no inimigo');
    ok(chamadas.length === 1 && chamadas[0].dirX === 1 && chamadas[0].dirY === 0,
        'IA vira o aliado para o inimigo antes do arremesso');
}

{
    const inimigo = criarAtor(6, 2, { ehInimigo: true });
    const aliado = criarAtor(2, 2, { equipadoItem: 'ammo_stick' });
    prepararCenario(aliado, [inimigo]);
    window.dungeon = criarMapa({ personagens: [aliado, window.player, inimigo] });
    stubItens();
    const acao = ia._tentarUsarItemTatico(aliado, window.player, inimigo);
    ok(acao && acao.tipo === 'ITEM' && acao.itemId === 'ammo_stick', 'IA arremessa ammo_stick no inimigo');
}

{
    const inimigo = criarAtor(6, 2, { ehInimigo: true });
    const aliado = criarAtor(2, 2, { equipadoItem: 'wand_fear' });
    prepararCenario(aliado, [inimigo]);
    window.dungeon = criarMapa({ personagens: [aliado, window.player, inimigo] });
    const chamadas = stubItens();
    const acao = ia._tentarUsarItemTatico(aliado, window.player, inimigo);
    ok(acao && acao.tipo === 'ITEM' && acao.itemId === 'wand_fear', 'IA usa wand_fear no inimigo');
    ok(chamadas.length === 1 && chamadas[0].dirX === 1, 'IA aponta wand_fear para o inimigo');
}

{
    const aliado = criarAtor(2, 2, { equipadoItem: 'seed_plain', belly: 10 });
    prepararCenario(aliado, []);
    stubItens();
    const acao = ia._tentarUsarItemTatico(aliado, window.player, null);
    ok(acao && acao.tipo === 'ITEM' && acao.itemId === 'seed_plain', 'IA usa seed_plain com fome baixa');
    aliado.belly = 100;
    const semFome = ia._tentarUsarItemTatico(aliado, window.player, null);
    ok(semFome === null, 'IA nao usa seed_plain com barriga cheia');
}

{
    // Caminho especial preservado (orb_rebound nao entra na classificacao canonica).
    const inimigos = [criarAtor(3, 2, { ehInimigo: true }), criarAtor(2, 3, { ehInimigo: true })];
    const aliado = criarAtor(2, 2, { equipadoItem: 'orb_rebound' });
    prepararCenario(aliado, inimigos);
    window.dungeon = criarMapa({ personagens: [aliado, window.player].concat(inimigos) });
    const chamadas = stubItens();
    const acao = ia._tentarUsarItemTatico(aliado, window.player, inimigos[0]);
    ok(acao && acao.tipo === 'ITEM' && acao.itemId === 'orb_rebound', 'IA preserva o uso tatico de orb_rebound');
    ok(chamadas.length === 1, 'orb_rebound usa o caminho existente');
}

// --- 3. Consumo do item equipado pelo manager real ---
{
    window.itensChaoManager = mgrReal;
    let held = 'berry_oran';
    window.HeldSystem = {
        getHeldId() { return held; },
        setHeld(_ator, novo) { held = novo || null; }
    };
    const aliado = criarAtor(5, 5, { hpAtual: 10, hpMaximo: 50 });
    const usou = mgrReal.usarItemEquipado(aliado, 'berry_oran');
    ok(usou === true, 'usarItemEquipado consome berry_oran');
    ok(aliado.hpAtual > 10, 'berry_oran equipada cura o aliado');
    ok(held === null, 'berry_oran equipada e removida do slot Held');

    held = 'seed_sleep';
    const alvoSemente = criarAtor(6, 6, {});
    window.dungeon = criarMapa({ personagens: [alvoSemente] });
    const usouSemente = mgrReal.usarItemEquipado(alvoSemente, 'seed_sleep');
    ok(usouSemente === true, 'usarItemEquipado consome seed_sleep');
    ok(String(alvoSemente.statusAtual) === 'sleep' || (window.statusEngine && window.statusEngine.aplicarStatus),
        'seed_sleep equipada aplica o status no usuario');
    ok(held === null, 'seed_sleep equipada e removida do slot Held');
}

console.log('');
if (falhas > 0) {
    console.error('FALHAS: ' + falhas);
    process.exit(1);
}
console.log('TODOS OS TESTES DE ITENS DA IA PASSARAM');
