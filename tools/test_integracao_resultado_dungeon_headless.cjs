// Teste de contrato da integracao da tela de resultado em jogo.html.
// Uso: node tools/test_integracao_resultado_dungeon_headless.cjs
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');

function ler(arquivo) {
    return fs.readFileSync(path.join(ROOT, arquivo), 'utf8');
}

const html = ler('jogo.html');
const turnos = ler('src/turns/turnos.js');
const changelog = ler('CHANGELOG.md');

const assert = (condicao, mensagem) => {
    if (!condicao) { console.error('FALHOU: ' + mensagem); process.exitCode = 1; }
    else console.log('OK: ' + mensagem);
};

function entre(texto, inicio, fim) {
    const i = texto.indexOf(inicio);
    if (i < 0) return '';
    const j = texto.indexOf(fim, i + inicio.length);
    return j < 0 ? texto.slice(i) : texto.slice(i, j);
}

const corpoSaida = entre(html, 'window.sairDaDungeon = function(', 'window.alternarModoJogo');
const inicioLobby = html.indexOf('window.mostrarLobby = async function()');
const corpoLobby = inicioLobby < 0 ? '' : html.slice(inicioLobby, inicioLobby + 900);
const corpoEntrada = entre(html, 'async function iniciarPartidaComDungeon(', 'async function mudarAndar(');
const corpoDerrota = entre(turnos, 'if (window.heroiHP <= 0)', 'const order = this.turnState.currentOrder');

console.log('--- HTML da tela ---');
assert(html.includes('<div id="tela-resultado"'), 'div tela-resultado presente');
assert(html.includes('<canvas id="resultado-canvas"'), 'canvas resultado-canvas presente');
assert(/<canvas id="gameCanvas"[^>]*><\/canvas><div id="tela-resultado"/.test(html),
    'tela-resultado dentro do game-container, sobre o canvas do jogo');
assert(/#tela-resultado\s*\{[^}]*position:\s*absolute/.test(html) &&
    /#tela-resultado\s*\{[^}]*z-index:\s*120/.test(html),
    'tela-resultado sobreposta ao canvas com z-index proprio');
assert(/#resultado-canvas\s*\{[^}]*width:\s*640px/.test(html),
    'resultado-canvas dimensionado em CSS');

console.log('--- cache-busting ---');
for (const script of [
    'src/core/snapshotDungeon.js?v=20261129_r2_3_3_exp_receiver',
    'src/ui/telaResultadoDungeon.js?v=20261129_r2_3_4_janela_verde',
    'src/world/itensChao.js?v=20261129_r2_3_2_paginas',
    'src/turns/turnos.js?v=20261129_r2_3_2_paginas'
]) {
    assert(html.includes(script), 'script carregado: ' + script);
}

console.log('--- corpo de sairDaDungeon ---');
assert(corpoSaida.includes('window.audio?.pararBGM?.(500)'),
    'BGM da dungeon e parada antes de abrir a tela');
assert(corpoSaida.includes('window.minimap?.reiniciar?.()'),
    'minimapa e reiniciado na saida da dungeon');
assert(corpoSaida.includes('const motivoRelatorio'), 'motivoRelatorio calculado');
assert(corpoSaida.includes('window.snapshotDungeon?.finalizar?.(motivoRelatorio)'),
    'relatorio finalizado na saida');
assert(corpoSaida.includes('window.telaResultadoDungeon?.abrir?.(relatorio, () => window.mostrarLobby?.())'),
    'tela aberta com callback de volta ao lobby');
const chamadasLobby = corpoSaida.split('window.mostrarLobby?.()').length - 1;
assert(chamadasLobby === 2,
    'mostrarLobby aparece so no callback e no fallback (2 ocorrencias, encontradas ' + chamadasLobby + ')');
const escondeRetratoLider = /painel-lider-pmd[\s\S]{0,160}?style\.display\s*=\s*['"]none['"]/.test(corpoSaida);
assert(!escondeRetratoLider,
    'saida da dungeon nao esconde o retrato do lider antes da tela de resultado');
assert(corpoSaida.includes("getElementById('tela-resultado')") &&
    corpoSaida.includes("style.display = 'block'") &&
    corpoLobby.includes("style.display = 'none'"),
    'tela-resultado exibida na saida e escondida no retorno ao lobby');

console.log('--- corpo de iniciarPartidaComDungeon ---');
assert(corpoEntrada.includes('window.snapshotDungeon?.iniciar?.()'),
    'snapshot iniciado no começo da dungeon');
assert(corpoEntrada.includes('window._resultadoDerrotaDisparado = false'),
    'guarda de derrota reiniciada por dungeon');

console.log('--- derrota por HP zero ---');
assert(corpoDerrota.includes("window.sairDaDungeon?.('derrota')"),
    'derrota chama sairDaDungeon');
assert(corpoDerrota.includes('window.jogoIniciado && !window._resultadoDerrotaDisparado'),
    'derrota tem guarda contra disparo duplo');

console.log('--- CHANGELOG ---');
assert(changelog.includes('Tela de resultado da dungeon'), 'entrada do CHANGELOG presente');
