// Teste headless da captura da equipe no snapshot da dungeon.
// Uso: node tools/test_snapshot_equipe_resultado_headless.cjs
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');

global.window = globalThis;
window.rank = 'normal';
window.fame = 50;
window.ouro = 100;
window.inventarioJogador = [];
window.player = { nome: 'Pikachu', nivel: 2, expAtual: 10, calcularExpNecessaria: () => 100 };
window.listaAliados = [
    { nome: 'Bulbasaur', nivel: 3, expAtual: 20, calcularExpNecessariaAliado: () => 80 },
    { nome: 'Squirtle', nivel: 1, expAtual: 0 }
];

function load(arquivo) {
    const codigo = fs.readFileSync(path.join(ROOT, arquivo), 'utf8');
    (0, eval)(codigo + '\n//# sourceURL=' + arquivo);
}
['src/data/itensPmdo.js', 'src/data/ranksPmdo.js', 'src/core/snapshotDungeon.js'].forEach(load);

const assert = (condicao, mensagem) => {
    if (!condicao) { console.error('FALHOU: ' + mensagem); process.exitCode = 1; }
    else console.log('OK: ' + mensagem);
};

console.log('--- snapshot de entrada ---');
const inicio = window.snapshotDungeon.iniciar();
assert(Array.isArray(inicio.equipe) && inicio.equipe.length === 3,
    'iniciar devolve a equipe completa');
assert(inicio.equipe && inicio.equipe.map(m => m.chave).join(',') === 'lider,aliado-1,aliado-2',
    'chaves lider e aliado-1..2 na ordem do time');
assert(inicio.equipe && inicio.equipe.every(m => Number.isFinite(m.expTotal)),
    'EXP total finita para todos os membros');

console.log('--- relatorio final ---');
window.player.nivel = 3;
window.player.expAtual = 15;
window.listaAliados[0].nivel = 4;
window.listaAliados[0].expAtual = 5;
const relatorio = window.snapshotDungeon.finalizar('concluida');
const porChave = {};
(relatorio.equipe || []).forEach(m => { porChave[m.chave] = m; });
assert(porChave.lider && porChave.lider.nivelAntes === 2 && porChave.lider.nivelDepois === 3,
    'lider registra nivel antes e depois');
assert(porChave.lider && porChave.lider.deltaExp === porChave.lider.expDepois - porChave.lider.expAntes,
    'delta de EXP do lider e a diferenca exata');
assert(porChave['aliado-1'] && porChave['aliado-1'].deltaExp ===
    porChave['aliado-1'].expDepois - porChave['aliado-1'].expAntes,
    'delta de EXP do primeiro aliado usa calcularExpNecessariaAliado');
assert(porChave['aliado-2'] && porChave['aliado-2'].deltaExp === 0,
    'aliado sem funcao de EXP tem delta zero, sem NaN');
assert(Array.isArray(relatorio.itens) && !!relatorio.rank,
    'itens e rank continuam no relatorio');
