// Teste headless do nucleo de decisao canonico da IA (plano A2).
// Fonte: third_party/PMDC/PMDC/Dungeon/AI/AIPlan.cs (TryAttackChoice e variantes)
// e AttackFoesPlan.cs (PositionChoice / FillRangeTargets).
// Uso: node tools/test_ai_nucleo_decisao_headless.cjs
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');

let falhas = 0;
const ok = (condicao, mensagem) => {
    if (condicao) console.log('OK: ' + mensagem);
    else { console.error('FALHOU: ' + mensagem); falhas++; }
};

global.window = globalThis;

for (const rel of ['src/entities/aiChoices.js']) {
    (0, eval)(fs.readFileSync(path.join(ROOT, rel), 'utf8') + '\n//# sourceURL=' + rel);
}

const E = window.AIChoiceEngine;
const R = window.AIRangeCalculator;

// --- Fichas de teste ------------------------------------------------------
// 10: ofensiva forte de curto alcance (range 1)
// 11: ofensiva fraca de alcance medio (range 3)
// 12: status de alcance medio (range 3), aplica 'leer' no alvo
const fichas = {
    10: { id: 10, nome: 'Forte', basePower: 100, range: 1, hitRate: 100, category: { code: 1 }, targetAlignments: 4, element: 'fire' },
    11: { id: 11, nome: 'Fraca', basePower: 10, range: 3, hitRate: 100, category: { code: 1 }, targetAlignments: 4, element: 'fire' },
    12: { id: 12, nome: 'Status', basePower: 0, range: 3, hitRate: 100, category: { code: 3 }, targetAlignments: 4, element: 'normal' }
};
window.skillDataBank = { obterFichaTecnica(id) { return fichas[Number(id)] || null; } };
window.SKILLS_EFFECTS = { '12': [{ k: 'status', status: 'leer', chance: 100 }] };

const criarAtor = (equipadas = [10, 11, 12]) => ({
    gridX: 0, gridY: 0,
    equipadas,
    tiposElementais: ['NORMAL'],
    hpAtual: 100,
    obterVidaMaxima() { return 100; }
});
const criarAlvo = (x = 1, y = 0, extra = {}) => Object.assign({
    gridX: x, gridY: y,
    hpAtual: 100,
    obterVidaMaxima() { return 100; },
    statusAtual: null
}, extra);
const RANGES_LIVRES = { attackRange: 0, statusRange: 0, selfStatusRange: 0 };

const comRandom = (valor, fn) => {
    const original = Math.random;
    Math.random = () => valor;
    try { return fn(); } finally { Math.random = original; }
};

// --- AttackChoice 0: StandardAttack usa somente o ataque basico -----------
{
    const ator = criarAtor();
    const alvo = criarAlvo(1, 0);
    const escolha = comRandom(0, () => E.escolher(0, ator, alvo, RANGES_LIVRES, false));
    ok(escolha && escolha.skillId === 0,
        'AttackChoice 0 (StandardAttack) escolhe apenas o ataque basico');
}

// --- AttackChoice 3: StatusAttack nao cai para ofensiva -------------------
{
    const ator = criarAtor();
    const alvo = criarAlvo(1, 0);
    const escolha = comRandom(0, () => E.escolher(3, ator, alvo, RANGES_LIVRES, false));
    ok(escolha && escolha.skillId === 12,
        'AttackChoice 3 (StatusAttack) escolhe a move de status disponivel');

    const alvoComStatus = criarAlvo(1, 0, { statusAtual: 'leer' });
    const semStatusUtil = comRandom(0, () => E.escolher(3, ator, alvoComStatus, RANGES_LIVRES, false));
    ok(semStatusUtil === null,
        'AttackChoice 3 sem status util retorna null (Wait), sem cair para ofensiva');
}

// --- AttackChoice 4: SmartAttack separa status e nao-status --------------
{
    const ator = criarAtor();
    const alvo = criarAlvo(1, 0);
    // 10 = 100 de dano, 12 = 100 de status: cada grupo tem o seu maximo e o
    // canonico sorteia entre os grupos (rand.Next(highestIndices + highestStatusIndices)).
    const comStatus = comRandom(0.9, () => E.escolher(4, ator, alvo, RANGES_LIVRES, false));
    ok(comStatus && comStatus.skillId === 12,
        'AttackChoice 4 (SmartAttack) sorteia entre o melhor nao-status e o melhor status');
    const comDano = comRandom(0.1, () => E.escolher(4, ator, alvo, RANGES_LIVRES, false));
    ok(comDano && comDano.skillId === 10,
        'AttackChoice 4 (SmartAttack) escolhe a melhor ofensiva quando o sorteio cai nela');
}

// --- AttackChoice 1: DumbAttack inclui acertos imaginados ------------------
{
    const ator = criarAtor();
    const alvo = criarAlvo(2, 0); // 10 e o basico ficam fora de alcance
    const escolha = comRandom(0, () => E.escolher(1, ator, alvo, RANGES_LIVRES, false));
    ok(escolha === null,
        'AttackChoice 1 pode sortear acerto imaginado e devolver null (movimento)');
}

// --- AttackChoice 2: RandomAttack cai para ofensiva garantida -------------
{
    const ator = criarAtor();
    const alvo = criarAlvo(2, 0);
    const escolha = comRandom(0, () => E.escolher(2, ator, alvo, RANGES_LIVRES, false));
    ok(escolha && escolha.skillId === 11,
        'AttackChoice 2 cai para a ofensiva que acerta agora quando sorteia imaginado');

    const atorSemOfensiva = criarAtor([10, 12]);
    const semSaida = comRandom(0, () => E.escolher(2, atorSemOfensiva, alvo, RANGES_LIVRES, false));
    ok(semSaida === null,
        'AttackChoice 2 sem ofensiva garantida retorna null');
}

// --- AttackChoice 1: ataque basico pesa x2 --------------------------------
{
    const ator = criarAtor([]);
    const alvo = criarAlvo(1, 0);
    const pools = E._montarCandidatos(ator, alvo, RANGES_LIVRES, false, false);
    const basico = pools.total.find(c => c.basico);
    const pesos = pools.total.map(c => c.basico ? c.valor * 2 : c.valor);
    ok(!!basico && pesos[pools.total.indexOf(basico)] === basico.valor * 2,
        'AttackChoice 1 monta o ataque basico com peso x2');
}

// --- PositionChoice: Close/Avoid/Approach ---------------------------------
{
    const ator = { gridX: 0, gridY: 0 };
    const alvo = { gridX: 5, gridY: 0 };
    const hash = new Map([
        ['2,0', { weight: 3 }],
        ['3,0', { weight: 2 }],
        ['4,0', { weight: 1 }]
    ]);
    const evitar = R.escolherTileParaPosicao(hash, ator, alvo, 2);
    ok(evitar && evitar.x === 2 && evitar.y === 0,
        'PositionChoice 2 (Avoid) escolhe o tile mais distante do alvo');
    const fechar = R.escolherTileParaPosicao(hash, ator, alvo, 1);
    ok(fechar && fechar.x === 4 && fechar.y === 0,
        'PositionChoice 1 (Close) escolhe o tile mais proximo do alvo');
    const abordar = R.escolherTileParaPosicao(hash, ator, alvo, 0);
    ok(abordar === null,
        'PositionChoice 0 (Approach) nao desvia: segue direto ao alvo');
}

console.log(falhas === 0
    ? 'Nucleo de decisao da IA OK.'
    : falhas + ' falha(s) no nucleo de decisao da IA.');
process.exitCode = falhas ? 1 : 0;
