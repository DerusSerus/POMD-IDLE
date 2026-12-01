// Teste headless do motor de visao/FOV (canonico PMDO: TileSight/CharSight).
// Cobre shadowcast bloqueado por parede, raio CharSight, BLIND, MURKY,
// mesmo time sempre visivel e o helper alvoVisivelParaEquipe usado pelo render.
// Uso: node tools/test_visao_fov_headless.cjs
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');

global.window = globalThis;
global.document = {
  addEventListener: () => {},
  getElementById: () => null,
  createElement: () => ({ width: 0, height: 0, getContext: () => null })
};
global.Image = class Image {
  constructor() {
    this.complete = true;
    this.naturalWidth = 24;
    this.naturalHeight = 24;
  }
  set src(valor) { this._src = valor; }
  get src() { return this._src; }
};

function load(file) {
  const code = fs.readFileSync(path.join(ROOT, file), 'utf8');
  (0, eval)(code + '\n//# sourceURL=' + file);
}
load('src/world/visao.js');

let total = 0;
let falhas = 0;
function check(cond, msg) {
  total++;
  if (cond) {
    console.log('OK: ' + msg);
  } else {
    falhas++;
    console.error('FALHOU: ' + msg);
  }
}
function eq(actual, expected, msg) {
  check(actual === expected, msg + ' (atual=' + actual + ', esperado=' + expected + ')');
}

// ---------------------------------------------------------------------------
// Mundo de teste: 20x16 com parede solida na coluna 4. O lider fica em (2,2),
// o inimigo visivel em (3,2) e o inimigo atras da parede em (5,2). O aliado
// fica longe em (18,14) para nao contribuir com o FOV do lider.
// ---------------------------------------------------------------------------
const LARGURA = 20;
const ALTURA = 16;
const PAREDE_X = 4;
window.dungeon = {
  colunasGrid: LARGURA,
  linhasGrid: ALTURA,
  isChao: (x, y) => x >= 0 && y >= 0 && x < LARGURA && y < ALTURA && x !== PAREDE_X
};

const lider = { gridX: 2, gridY: 2 };
const inimigoVisivel = { gridX: 3, gridY: 2, ehInimigo: true };
const inimigoAtrasParede = { gridX: 5, gridY: 2, ehInimigo: true };
const inimigoForaRaio = { gridX: 2, gridY: 5, ehInimigo: true };
const inimigoNoRaio2 = { gridX: 2, gridY: 4, ehInimigo: true };
const aliadoLonge = { gridX: 18, gridY: 14, ehAliado: true };

window.player = lider;
window.listaAliados = [aliadoLonge];
window.listaInimigos = [inimigoVisivel, inimigoAtrasParede, inimigoForaRaio, inimigoNoRaio2];

const visao = window.visao;
check(!!visao, 'window.visao carregado');
check(typeof visao.podeVer === 'function', 'window.visao.podeVer existe');
check(typeof visao.alvoVisivelParaEquipe === 'function', 'window.visao.alvoVisivelParaEquipe existe');

function alvoVisivel(alvo, modo) {
  if (typeof visao.alvoVisivelParaEquipe !== 'function') {
    check(false, 'helper de equipe disponivel para ' + JSON.stringify(alvo));
    return undefined;
  }
  return visao.alvoVisivelParaEquipe(alvo, modo);
}

// ---------------------------------------------------------------------------
// 1. CLEAR (padrao): visao livre, inimigo proximo e visivel.
// ---------------------------------------------------------------------------
visao.definirVisao({ tileSight: 0, charSight: 0 });
eq(visao.podeVer(lider, inimigoVisivel, 'char'), true, 'CLEAR: inimigo no FOV e visivel');
eq(visao.podeVer(lider, inimigoAtrasParede, 'char'), true, 'CLEAR: visao livre ignora parede e alcance');

// ---------------------------------------------------------------------------
// 2. DARK: shadowcast com paredes; mesmo time sempre visivel.
// ---------------------------------------------------------------------------
visao.definirVisao({ tileSight: 1, charSight: 1 });
eq(visao.podeVer(lider, inimigoVisivel, 'char'), true, 'DARK: inimigo no FOV e visivel');
eq(visao.podeVer(lider, inimigoAtrasParede, 'char'), false, 'DARK: parede bloqueia CharSight');
eq(visao.podeVer(lider, aliadoLonge, 'char'), true, 'DARK: mesmo time permanece visivel');
eq(alvoVisivel(aliadoLonge, 'char'), true, 'DARK: helper de equipe mantem aliado visivel');
eq(alvoVisivel(inimigoVisivel, 'char'), true, 'DARK: helper de equipe revela inimigo no FOV');
eq(alvoVisivel(inimigoAtrasParede, 'char'), false, 'DARK: helper de equipe oculta inimigo fora da visao');

const uniaoLider = visao.visiveisDaEquipe('char');
check(uniaoLider.has('3,2'), "DARK: visiveisDaEquipe contem o inimigo visto ('3,2')");
check(!uniaoLider.has('5,2'), "DARK: visiveisDaEquipe nao vaza o inimigo atras da parede ('5,2')");

// ---------------------------------------------------------------------------
// 3. BLIND: apenas o tile do proprio personagem.
// ---------------------------------------------------------------------------
visao.definirVisao({ tileSight: 3, charSight: 3 });
eq(visao.podeVer(lider, inimigoVisivel, 'char'), false, 'BLIND: inimigo adjacente nao e visivel');
eq(visao.podeVer(lider, lider, 'char'), true, 'BLIND: o proprio tile permanece visivel');

// ---------------------------------------------------------------------------
// 4. MURKY: vizinhanca 3x3 (brief: tileSight:2, charSight:2, radius:1).
// ---------------------------------------------------------------------------
visao.definirVisao({ tileSight: 2, charSight: 2, radius: 1 });
eq(visao.podeVer(lider, inimigoVisivel, 'char'), true, 'MURKY: inimigo adjacente e visivel');
eq(visao.podeVer(lider, inimigoForaRaio, 'char'), false, 'MURKY: inimigo a 3 tiles nao e visivel');

// ---------------------------------------------------------------------------
// 5. DARK com raio CharSight explicito.
// ---------------------------------------------------------------------------
visao.definirVisao({ tileSight: 1, charSight: 1, charSightRadius: 2 });
eq(visao.podeVer(lider, inimigoNoRaio2, 'char'), true, 'DARK raio 2: inimigo a 2 tiles e visivel');
eq(visao.podeVer(lider, inimigoForaRaio, 'char'), false, 'DARK raio 2: inimigo a 3 tiles nao e visivel');

// ---------------------------------------------------------------------------
// 6. Render: inimigo fora do CharSight nao deve ser desenhado.
// ---------------------------------------------------------------------------
(function testeRenderOcultaForaCharSight() {
  const desenhos = [];
  const ctxStub = {
    save() {},
    restore() {},
    fillRect(x, y, w, h) { desenhos.push({ tipo: 'fillRect', x, y, w, h }); },
    drawImage() { desenhos.push({ tipo: 'drawImage' }); },
    beginPath() {},
    ellipse() {},
    fill() {},
    stroke() {},
    get globalAlpha() { return this._ga; },
    set globalAlpha(v) { this._ga = v; },
    imageSmoothingEnabled: false,
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1
  };
  const canvasStub = { getContext: () => ctxStub, width: 640, height: 480 };
  global.Renderer = undefined;
  const _rendererCode = require('fs').readFileSync(require('path').join(ROOT, 'src/world/renderer.js'), 'utf8');
  (0, eval)(_rendererCode + '\n;globalThis.Renderer = Renderer;\n//# sourceURL=src/world/renderer.js');
  check(typeof global.Renderer === 'function', 'Renderer carregado para teste de render');

  const renderer = new global.Renderer(canvasStub);
  renderer._ocultoPorCharge = () => false;
  renderer._obterGeometria = (p) => ({
    srcX: 0, srcY: 0, largura: 24, altura: 24,
    destX: p.pixelX || 0, destY: p.pixelY || 0
  });

  const imgOk = { complete: true, naturalWidth: 24, naturalHeight: 24 };
  const oculto = { pixelX: 120, pixelY: 48, opacidadeVisual: 1, sheetAtual: imgOk, ehInimigo: true, gridX: 5, gridY: 2 };
  const visivel = { pixelX: 72, pixelY: 48, opacidadeVisual: 1, sheetAtual: imgOk, ehInimigo: true, gridX: 3, gridY: 2 };
  const aliadoFora = { pixelX: 432, pixelY: 336, opacidadeVisual: 1, sheetAtual: imgOk, ehAliado: true, gridX: 18, gridY: 14 };

  visao.definirVisao({ tileSight: 1, charSight: 1 });
  window.player = lider;
  window.listaAliados = [aliadoLonge];
  window.listaInimigos = [oculto, visivel];

  desenhos.length = 0;
  renderer.desenharPersonagem(oculto);
  eq(desenhos.length, 0, 'RENDER DARK: inimigo fora do CharSight nao desenha');

  desenhos.length = 0;
  renderer.desenharPersonagem(visivel);
  check(desenhos.length > 0, 'RENDER DARK: inimigo visivel desenha');

  desenhos.length = 0;
  renderer.desenharPersonagem(aliadoFora);
  check(desenhos.length > 0, 'RENDER DARK: aliado fora do CharSight continua desenhando');

  desenhos.length = 0;
  renderer.desenharPersonagem(lider);
  check(desenhos.length > 0, 'RENDER DARK: lider continua desenhando');
})();

// ---------------------------------------------------------------------------
// Resultado
// ---------------------------------------------------------------------------
console.log('');
console.log('Assercoes: ' + total + ' | falhas: ' + falhas);
if (falhas > 0) {
  console.error('RESULTADO: FALHOU');
  process.exit(1);
}
console.log('RESULTADO: PASSOU');
