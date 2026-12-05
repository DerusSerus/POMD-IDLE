// Teste headless de paridade canonica da IA (plano A1/A3).
// Compara taticas JS com Data/AI/*.json do PMDO: existencia por ID, sequencia
// de planos, flags (campo IQ do JSON = AIFlags do plano) e campos de config.
// Uso: node tools/test_paridade_ia_canonica_headless.cjs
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
global.requestAnimationFrame = () => {};
global.setTimeout = () => 0;
global.setInterval = () => 0;
global.document = {
    addEventListener() {},
    getElementById() { return null; },
    createElement() { return { style: {}, getContext() { return {}; } }; },
    head: { appendChild() {} }
};

for (const rel of ['src/entities/aiFlags.js', 'src/entities/pokemonai.js']) {
    (0, eval)(fs.readFileSync(path.join(ROOT, rel), 'utf8') + '\n//# sourceURL=' + rel);
}

const AITactic = window.AITactic;
const CAMPOS = {
    AttackPattern: 'attackPattern',
    PositionPattern: 'positionPattern',
    AttackRange: 'attackRange',
    StatusRange: 'statusRange',
    SelfStatusRange: 'selfStatusRange',
    AbandonRangeOnHit: 'abandonRangeOnHit',
    RestrictedMobilityTypes: 'restrictedMobilityTypes',
    RestrictMobilityPassable: 'restrictMobilityPassable',
    Turns: 'turns',
    Factor: 'factor',
    Omniscient: 'omniscient',
    DarkRange: 'darkRange',
    StatusIndex: 'statusIndex',
    ItemIndex: 'itemIndex',
    Negate: 'negate',
    IncludeMoney: 'includeMoney',
    FirstMoveStatus: 'firstMoveStatus',
    StairIds: 'stairIds'
};

const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const normal = v => (typeof v === 'boolean' || typeof v === 'string' ? v : (v == null ? v : Number(v)));

const dir = path.join(ROOT, 'third_party/PMDOSetup/PMDO/Data/AI');
const arquivos = fs.readdirSync(dir).filter(f => f.endsWith('.json')).sort();
ok(arquivos.length > 0, 'dados canonicos de IA encontrados (' + arquivos.length + ' arquivos)');

for (const arquivo of arquivos) {
    const dados = JSON.parse(fs.readFileSync(path.join(dir, arquivo), 'utf8').replace(/^\uFEFF/, ''));
    const ai = dados.Object || {};
    const id = ai.ID;
    const canonicos = ai.Plans || [];
    const tatica = AITactic.obter(id);

    if (!tatica || tatica.id !== id) {
        ok(false, 'tatica canonica registrada: ' + id);
        continue;
    }

    const nomesCanonicos = canonicos.map(p => (p.$type || '').split(',')[0].split('.').pop().replace(/Plan$/, ''));
    const nomesJs = (tatica.planos || []).map(p => p.constructor.name.replace(/Plan$/, ''));
    ok(igual(nomesCanonicos, nomesJs),
        id + ': sequencia de planos ' + JSON.stringify(nomesCanonicos) + ' (js=' + JSON.stringify(nomesJs) + ')');

    if (!igual(nomesCanonicos, nomesJs)) continue;

    const flagsCanonicas = canonicos.map(p => Number(p.IQ) || 0);
    const flagsJs = (tatica.planos || []).map(p => Number(p.flags) || 0);
    ok(igual(flagsCanonicas, flagsJs),
        id + ': flags por plano (IQ) ' + JSON.stringify(flagsCanonicas) + ' (js=' + JSON.stringify(flagsJs) + ')');

    for (let i = 0; i < canonicos.length; i++) {
        const plano = tatica.planos[i];
        for (const [campoCanonico, campoJs] of Object.entries(CAMPOS)) {
            if (!(campoCanonico in canonicos[i])) continue;
            if (!(campoJs in plano)) continue;
            const esperado = canonicos[i][campoCanonico];
            const atual = plano[campoJs];
            const bate = Array.isArray(esperado)
                ? igual(esperado.map(String), (Array.isArray(atual) ? atual : []).map(String))
                : normal(esperado) === normal(atual);
            ok(bate, id + '[' + i + '] ' + nomesJs[i] + '.' + campoCanonico +
                ': canon=' + JSON.stringify(esperado) + ' js=' + JSON.stringify(atual));
        }
    }
}

// Planos reais tambem herdam as flags da tatica quando nao ha tabela canonica.
const planoStub = new window.WaitPlan();
const taticaTeste = new AITactic('tatica_teste_sem_tabela', 'Teste', [planoStub], 5);
ok(planoStub.flags === 5, 'plano real sem flags herda as flags da tatica');

// FollowLeader nao pode seguir o alvo de combate quando o ator nao esta em
// nenhum time (canonico: segue o lider do proprio grupo; sem grupo, no-op).
global.dungeon = { verificarChaoCaminhavel() { return true; } };
window.player = { gridX: 9, gridY: 9, nome: 'Heroi' };
let passosCalculados = 0;
const iaFake = { calcularProximoPasso() { passosCalculados++; return { x: 2, y: 1, dx: 1, dy: 0 }; } };
const atorSolitario = { gridX: 1, gridY: 1, estaAndando: false, movendo: false };
const alvoCombate = { gridX: 2, gridY: 1, nome: 'Alvo' };
const acao = new window.FollowLeaderPlan().executar(atorSolitario, alvoCombate, iaFake);
ok(acao === null && passosCalculados === 0,
    'FollowLeader sem lider/grupo nao segue o alvo de combate');

process.exitCode = falhas ? 1 : 0;
console.log(falhas ? ('\n' + falhas + ' falha(s) de paridade.') : '\nParidade canonica de IA OK.');
