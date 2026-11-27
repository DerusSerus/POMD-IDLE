// Teste headless do minimapa canonico PMDO (DungeonScene.cs:1095-1286).
// Cobre tiles 4x4 do Map.png, DiscoveryArray None/Hinted/Traversed, ordem de
// desenho, cores dos marcadores e a ausencia do raio fixo de 8 SQMs.
// Uso: node tools/test_minimap_headless.cjs
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');

const reg = { fillRect: [], drawImage: [], clearRect: 0, globalAlpha: [] };
function novoCtx() {
  return {
    imageSmoothingEnabled: true,
    fillStyle: '#000000',
    globalAlpha: 1,
    save() { reg.globalAlpha.push(this.globalAlpha); },
    restore() { this.globalAlpha = reg.globalAlpha.pop() ?? 1; },
    clearRect() { reg.clearRect++; },
    fillRect(x, y, w, h) { reg.fillRect.push({ x, y, w, h, cor: this.fillStyle, alpha: this.globalAlpha }); },
    drawImage(img, x, y) { reg.drawImage.push({ img, x, y, alpha: this.globalAlpha }); },
    getImageData() { throw new Error('sem pixels no headless'); },
    putImageData() {}
  };
}
const ctx = novoCtx();
const canvas = { width: 0, height: 0, getContext: () => ctx };

global.window = globalThis;
global.requestAnimationFrame = () => 0;
global.Image = class {
  constructor() { this.complete = true; this.naturalWidth = 20; this.naturalHeight = 8; }
  set src(v) { this._src = v; }
  get src() { return this._src; }
};
global.document = {
  getElementById: (id) => (id === 'minimap-canvas' ? canvas : null),
  createElement: () => ({ width: 0, height: 0, getContext: () => novoCtx() }),
  addEventListener: () => {}
};

function load(file) {
  const code = fs.readFileSync(path.join(ROOT, file), 'utf8');
  (0, eval)(code + '\n//# sourceURL=' + file);
}
load('src/ui/minimap.js');

let total = 0, falhas = 0;
function check(cond, msg) {
  total++;
  if (cond) console.log('OK:', msg);
  else { falhas++; console.error('FALHOU:', msg); }
}
function eq(actual, expected, msg) {
  check(actual === expected, `${msg} (atual=${actual}, esperado=${expected})`);
}
function limparReg() {
  reg.fillRect.length = 0;
  reg.drawImage.length = 0;
  reg.clearRect = 0;
  reg.globalAlpha.length = 0;
  ctx.globalAlpha = 1;
}
function corEm(x, y) { return reg.fillRect.filter(p => p.x === x && p.y === y).map(p => p.cor); }
function temCor(x, y, cor) { return corEm(x, y).includes(cor); }
function temPixelDaCor(cor) { return reg.fillRect.some(p => p.cor === cor); }

// ---------------------------------------------------------------------------
// Mundo de teste: 20x16, moldura de parede e um tile de escada em (5,3).
// ---------------------------------------------------------------------------
const LARGURA = 20, ALTURA = 16;
window.dungeon = {
  colunasGrid: LARGURA,
  linhasGrid: ALTURA,
  isChao: (x, y) => x >= 1 && y >= 1 && x < LARGURA - 1 && y < ALTURA - 1
};
window.escadaGrid = { x: 5, y: 3 };
window.listaItens = [];
window.listaArmadilhas = [];
window.listaInimigos = [];
window.listaAliados = [];
window.jogoIniciado = true;
window.STATUS_PMDO = { invisible: { oculto: true } };
window.player = { gridX: 2, gridY: 2, estaMorring: false, statusAtual: null };
window.visao = {
  visiveisDaEquipe: () => new Set(['2,2', '3,2', '2,3', '5,3']),
  podeVer: (origem, destino) =>
    !!origem && !!destino && Math.abs(origem.gridX - destino.gridX) + Math.abs(origem.gridY - destino.gridY) <= 30,
  membrosEquipe: () => [window.player, ...window.listaAliados]
};

const mm = window.minimap;
// Forca as mascaras vetoriais para inspecionar pixel a pixel sem depender
// da decodificacao de PNG no ambiente headless.
mm._mapSheet = null;
mm.reiniciar();

// 1. Dimensoes do tile canonico (4x4) e do canvas.
eq(mm.escala, 4, 'Tile do minimapa tem 4 px (Map.png do PMDO)');
eq(canvas.width, 80, 'Canvas do mapa 20x16 tem 80 px de largura');
eq(canvas.height, 64, 'Canvas do mapa 20x16 tem 64 px de altura');

// 2. UpdateTileSight: a visao da equipe marca Traversed.
mm.atualizar(16);
check(mm.tilesRevelados.has('2,2'), 'Tile do lider marcado como Traversed');
check(mm.tilesRevelados.has('3,2'), 'Tile visivel pela equipe marcado como Traversed');
eq(mm.tilesHinted.size, 0, 'FOV nao cria Hinted (apenas MapOut cria)');

// 3. MapOut cria Hinted e RevealFloor promove a Traversed.
check(mm.hintarTile(8, 4) === true, 'hintarTile cria DiscoveryState.Hinted');
check(mm.hintarTile(8, 4) === false, 'hintarTile nao duplica tile Hinted');
check(mm.revelarTile(8, 4) === true, 'revelarTile promove Hinted a Traversed');
check(!mm.tilesHinted.has('8,4'), 'Promocao a Traversed remove o Hinted');
check(mm.revelarTile(8, 4) === false, 'revelarTile nao duplica tile Traversed');

// 4. Geografia: borda explorada em branco e borda Hinted em cinza-escuro.
mm.hintarTile(1, 2); // vizinho da parede da moldura: desenha borda Hinted
limparReg();
mm.desenhar();
check(temPixelDaCor('#ffffff'), 'Borda de tile Traversed usa a cor explorada');
check(temPixelDaCor('#a9a9a9'), 'Borda de tile Hinted usa a cor nao explorada (DarkGray)');
check(reg.clearRect === 1, 'Desenho limpa o canvas (sem fundo proprio)');
check(!temPixelDaCor('#8ba6c8'), 'Nao ha preenchimento de chao inventado');
check(!temPixelDaCor('#f85040'), 'Nao ha X de armadilha desenhado a mao');

// 5. Estilo Black (DimGray) e opacidade configuravel (Settings.Minimap).
eq(mm.definirEstilo(1), 1, 'definirEstilo aceita o estilo Black');
mm.revelarTile(1, 4); // tile ao lado da parede para inspecionar a cor explorada
mm.definirOpacidade(50);
limparReg();
mm.desenhar();
check(temPixelDaCor('#696969'), 'Estilo Black usa DimGray como cor explorada');
check(reg.fillRect.some(p => p.alpha === 0.5), 'Opacidade 50 aplica mapVis = 0.5');
mm.definirEstilo(0);
mm.definirOpacidade(100);

// 6. EffectTiles: escada (4,0) em ciano e armadilhas pelo MinimapIcon do JSON.
limparReg();
mm.desenhar();
check(temCor(5 * 4, 3 * 4, '#00ffff'), 'Escada usa o frame (4,0) ciano');
window.listaArmadilhas = [{ gridX: 6, gridY: 5, id: 'trap_spikes', revelada: true, ruim: true }];
mm.revelarTile(6, 5);
limparReg();
mm.desenhar();
check(temCor(6 * 4, 5 * 4, '#ff0000'), 'Armadilha revelada usa o frame (2,1) vermelho');
window.listaArmadilhas = [{ gridX: 9, gridY: 5, id: 'trap_poison', revelada: false, ruim: true }];
mm.revelarTile(9, 5);
limparReg();
mm.desenhar();
check(!temCor(9 * 4, 5 * 4, '#ff0000'), 'Armadilha oculta e nao exposta nao aparece');
window.listaArmadilhas = [{ gridX: 10, gridY: 5, id: 'trap_trip', revelada: false, ruim: true }];
mm.revelarTile(10, 5);
limparReg();
mm.desenhar();
check(!temCor(10 * 4 + 1, 5 * 4 + 1, '#ff0000'), 'trap_trip oculta nao aparece: JSON canonico sem Exposed (test_traps.js)');

// 7. Itens em tile Traversed usam (3,0) ciano.
window.listaItens = [{ gridX: 4, gridY: 3 }];
mm.revelarTile(4, 3);
limparReg();
mm.desenhar();
check(temCor(4 * 4 + 1, 3 * 4, '#00ffff'), 'Item usa o marcador (3,0) ciano');
window.listaItens = [{ gridX: 12, gridY: 5 }];
limparReg();
mm.desenhar();
check(!temCor(12 * 4 + 1, 5 * 4, '#00ffff'), 'Item em tile nao descoberto nao aparece');
window.listaItens = [];

// 8. Inimigos: cor da skin, sem o raio fixo de 8 SQMs do codigo antigo.
window.listaInimigos = [{ gridX: 12, gridY: 2, estaMorring: false, statusAtual: null }];
limparReg();
mm.desenhar();
check(temCor(12 * 4 + 1, 2 * 4, '#ff0000'), 'Inimigo a 10 SQMs aparece quando CanSeeCharacter permite');
window.listaInimigos = [{ gridX: 12, gridY: 2, estaMorring: false, statusAtual: 'invisible', shiny: true }];
limparReg();
mm.desenhar();
check(!temCor(12 * 4 + 1, 2 * 4, '#ff00ff'), 'Personagem oculto por charge nao aparece');
window.listaInimigos = [{ gridX: 4, gridY: 2, estaMorring: false, statusAtual: null, shiny: true }];
limparReg();
mm.desenhar();
check(temCor(4 * 4 + 1, 2 * 4, '#ff00ff'), 'Skin shiny usa magenta no marcador');
window.listaInimigos = [];

// 9. Aliados de equipe (amarelo), convidados (laranja) e aliados de mapa (verde).
window.listaAliados = [
  { gridX: 3, gridY: 4, estaMorring: false, statusAtual: null },
  { gridX: 4, gridY: 4, estaMorring: false, statusAtual: null, ehConvidado: true },
  { gridX: 5, gridY: 4, estaMorring: false, statusAtual: null, allyTeam: true }
];
limparReg();
mm.desenhar();
check(temCor(3 * 4 + 1, 4 * 4, '#ffff00'), 'Aliado de equipe usa amarelo');
check(temCor(4 * 4 + 1, 4 * 4, '#ffa500'), 'Convidado usa laranja');
check(temCor(5 * 4 + 1, 4 * 4, '#00e700'), 'Aliado de mapa usa verde (0,231,0)');
window.listaAliados = [];

// 10. Lider: frame 0/1 alternado e cantos azul-marinho preservados.
mm.frameLider = 0;
limparReg();
mm.desenhar();
check(temCor(2 * 4 + 1, 2 * 4, '#ffffff'), 'Lider frame 0 usa o marcador branco');
check(!temPixelDaCor('#000080'), 'Frame 0 nao tem cantos azul-marinho');
mm.frameLider = 1;
limparReg();
mm.desenhar();
check(temCor(2 * 4 + 1, 2 * 4, '#000080'), 'Lider frame 1 preserva os cantos azul-marinho');
check(temCor(2 * 4 + 1, 2 * 4 + 1, '#ffffff'), 'Lider frame 1 mantem o miolo branco');

// 11. Caminho com a imagem carregada usa drawImage do tile tingido.
mm._mapSheet = new global.Image();
mm._mapSheet.src = 'assets/ui/Map.png';
mm._tileTingido = () => ({ marcador: 'tile tingido' });
limparReg();
mm.desenhar();
check(reg.drawImage.length > 0, 'Com Map.png carregada, o desenho usa drawImage dos tiles 4x4');
mm._mapSheet = null;
delete mm._tileTingido;

// 12. Reinicio limpa os dois estados de descobrimento.
mm.reiniciar();
eq(mm.tilesRevelados.size, 0, 'reiniciar limpa Traversed');
eq(mm.tilesHinted.size, 0, 'reiniciar limpa Hinted');
eq(mm.estilo, 0, 'reiniciar nao altera a paleta');
eq(mm.opacidade, 1, 'reiniciar nao altera a opacidade');

// 13. Eventos de revelacao usam Hinted, nao Traversed.
const origemMapOut = fs.readFileSync(path.join(ROOT, 'src/combat/battleEventHandlers.js'), 'utf8');
const trechoMapOut = origemMapOut.slice(origemMapOut.indexOf('MapOutRadiusEvent'), origemMapOut.indexOf('SetItemStickyEvent'));
check(trechoMapOut.includes('mm.hintarTile'), 'MapOutRadiusEvent usa hintarTile (Hinted)');
const origemItens = fs.readFileSync(path.join(ROOT, 'src/world/itensChao.js'), 'utf8');
check(origemItens.includes('revelarAndar(t === \'MapOutEvent\')'), 'MapOutEvent da orb pede revelacao Hinted');

// 14. Persistencia da exploracao dentro da mesma partida.
mm.reiniciar();
window.visao.visiveisDaEquipe = () => new Set(['2,2', '3,2']);
window.player = { gridX: 2, gridY: 2, statusAtual: null };
mm.atualizar(16);
check(mm.tilesRevelados.has('2,2') && mm.tilesRevelados.has('3,2'), 'FOV inicial marca os tiles Traversed');
window.visao.visiveisDaEquipe = () => new Set(['8,8', '9,8']);
window.player.gridX = 8;
window.player.gridY = 8;
mm.atualizar(16);
check(mm.tilesRevelados.has('2,2') && mm.tilesRevelados.has('3,2'), 'tiles antigos permanecem apos mover o jogador');
check(mm.tilesRevelados.has('8,8') && mm.tilesRevelados.has('9,8'), 'novo FOV e acumulado ao atualizar de novo');
const totalRevelado = mm.tilesRevelados.size;
mm.atualizar(16);
eq(mm.tilesRevelados.size, totalRevelado, 'quadros seguintes nao limpam os tiles ja revelados');
const novoJogador = { gridX: 12, gridY: 12, statusAtual: null };
window.player = novoJogador;
mm.atualizar(16);
check(!mm.tilesRevelados.has('2,2'), 'trocar a instancia do jogador reinicia a partida');
eq(mm.refPlayerVisto, novoJogador, 'detector acompanha a nova instancia do jogador');

console.log(`\nTotal de verificacoes: ${total}; falhas: ${falhas}`);
process.exit(falhas === 0 ? 0 : 1);
