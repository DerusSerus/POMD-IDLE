// Teste headless do Menu de Pausa (Esc sem nada na tela, fugir com Orbe e sair).
// Uso: node tools/test_menu_pausa_headless.cjs
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');

global.window = globalThis;
window.inventarioJogador = [];

// Stub da moldura compartilhada com MenuBolsa: o teste cobre a logica, nao o desenho.
window.MenuBolsa = class {
    constructor() {
        if (!Array.isArray(window.inventarioJogador)) window.inventarioJogador = [];
        this.img = {};
        this.bordaEstilo = 0;
        this.bordaFlash = 0;
        this.capacidade = 20;
    }
    truncarTexto(ctx, texto) { return String(texto); }
    imagensProntas() { return false; }
    desenhar9Patch() {}
    desenharJanelaFallback() {}
    alternarIdiomaItens() {
        window.idiomaItens = window.idiomaItens === 'en' ? 'pt' : 'en';
        return window.idiomaItens;
    }
};

const codigo = fs.readFileSync(path.join(ROOT, 'src/ui/menuPausa.js'), 'utf8');
(0, eval)(codigo + '\n//# sourceURL=src/ui/menuPausa.js');
const codigoPenalidade = fs.readFileSync(path.join(ROOT, 'src/core/penalidadeSaida.js'), 'utf8');
(0, eval)(codigoPenalidade + '\n//# sourceURL=src/core/penalidadeSaida.js');

const assert = (condicao, mensagem) => {
    if (!condicao) { console.error('FALHOU: ' + mensagem); process.exitCode = 1; }
    else console.log('OK: ' + mensagem);
};

const menu = window.menuPausa;
const mover = passos => {
    const passo = passos > 0 ? 1 : -1;
    for (let i = 0; i < Math.abs(passos); i++) menu.moverCursor(0, passo);
};
const logs = [];
const saidas = [];
let alternouModo = 0;
let apagouSave = false;

window.hud = { enviarMensagemLog: texto => logs.push(texto) };
window.menuBolsa = {
    alternarIdiomaItens: () => {
        window.idiomaItens = window.idiomaItens === 'en' ? 'pt' : 'en';
        return window.idiomaItens;
    },
    alternar() {},
    fechar() {}
};
window.player = { nome: 'Pikachu' };
window.listaAliados = [{ nome: 'Bulbasaur', hpAtual: 30, estaMorrendo: false }];
window.zoneLoader = {
    obterDungeonSelecionada: () => null,
    zonaDoAndar: andar => ({ nome: 'Ambush Forest', id: 'ambush_forest', andar })
};
window.itensChaoManager = {
    removerDoInventario(id, qtd) {
        const idx = window.inventarioJogador.findIndex(it => it.id === id);
        if (idx === -1) return false;
        window.inventarioJogador[idx].qtd -= qtd;
        if (window.inventarioJogador[idx].qtd <= 0) window.inventarioJogador.splice(idx, 1);
        return true;
    }
};
// Stub da integracao de jogo.html: so SAIR aplica a penalidade; FUGIR com Orbe nao perde nada.
window.sairDaDungeon = motivo => {
    saidas.push(motivo);
    if (String(motivo) === 'sair') window.penalidadeSaida.aplicar();
    return true;
};
window.alternarModoJogo = () => { alternouModo++; window.modoAutomatico = !window.modoAutomatico; };
window.saveSystem = { apagar: () => { apagouSave = true; } };
window.engineControles = {
    cancelarCorridaLivre: () => {},
    teclasPressionadas: { w: true }
};
window.jogoIniciado = false;
window.andarAtual = 3;
window.modoAutomatico = false;

// 1. Estado inicial e prioridade de "nada na tela".
assert(!!menu && window.menuPausaAberto === false, 'menuPausa criado e fechado no boot');
assert(menu.temOutraTela() === false, 'sem overlay: Escape pode abrir o menu');
assert(menu.abrir() === false, 'menu nao abre fora da dungeon');
window.jogoIniciado = true;
window.menuBolsaAberto = true;
assert(menu.temOutraTela() === true && menu.abrir() === false, 'bolsa aberta bloqueia o menu de pausa');
window.menuBolsaAberto = false;
window.promptEscadaAtivo = true;
assert(menu.temOutraTela() === true && menu.abrir() === false, 'prompt da escada bloqueia o menu de pausa');
window.promptEscadaAtivo = false;
window.skillWheel = { visivel: true };
assert(menu.temOutraTela() === true, 'roda de skills visivel bloqueia o menu');
window.skillWheel.visivel = false;
assert(menu.abrir() === true && window.menuPausaAberto === true, 'Esc com nada na tela abre o menu');
assert(Object.keys(window.engineControles.teclasPressionadas).length === 0, 'abrir limpa as teclas mantidas');

// 2. Cabecalho com dungeon/andar.
let info = menu.obterInfoDungeon();
assert(info.nome === 'Ambush Forest' && info.andar === 3 && info.tipo === 'JORNADA', 'cabecalho mostra zona e andar na jornada');
window.zoneLoader.obterDungeonSelecionada = () => ({ nome: 'Crag of Time' });
info = menu.obterInfoDungeon();
assert(info.nome === 'Crag of Time' && info.tipo === 'DUNGEON', 'cabecalho prioriza dungeon escolhida');
window.zoneLoader.obterDungeonSelecionada = () => null;

// 3. Navegacao, submenu TIME e prioridade do ESC.
assert(menu.opcoes.map(o => o.rotulo).join(',') === 'BOLSA,TIME,MOVES,OPCOES,FUGIR,SAIR', 'seis opcoes do menu na ordem pedida');
menu.moverCursor(0, 1);
assert(menu.cursor === 1, 'seta para baixo move o cursor');
menu.confirmar();
assert(menu.subtela === 'time', 'TIME abre a lista da equipe');
assert(menu.obterMembrosEquipe().length === 2, 'TIME lista lider e aliado vivo');
menu.voltar();
assert(menu.subtela === null && menu.aberto === true, 'ESC no submenu volta ao menu, nao fecha');
menu.voltar();
assert(menu.aberto === false && window.menuPausaAberto === false, 'ESC no menu principal fecha');

// 4. Opcoes: modo automatico e idioma, sem gravar/apagar checkpoint.
menu.abrir();
mover(3);
assert(menu.opcoes[menu.cursor].acao === 'opcoes', 'cursor posicionado em OPCOES');
menu.confirmar();
assert(menu.subtela === 'opcoes', 'OPCOES abre o submenu');
menu.confirmar();
assert(alternouModo === 1 && window.modoAutomatico === true, 'OPCOES alterna o modo automatico');
menu.moverCursor(0, 1);
menu.confirmar();
assert(window.idiomaItens === 'en', 'OPCOES alterna o idioma dos itens');
menu.moverCursor(0, 1);
menu.confirmar();
assert(menu.subtela === null, 'VOLTAR fecha o submenu de opcoes');

// 5. FUGIR sem Orbe: avisa e nao sai.
mover(1);
assert(menu.opcoes[menu.cursor].acao === 'fugir', 'cursor posicionado em FUGIR');
menu.confirmar();
assert(saidas.length === 0 && menu.aviso.indexOf('Sem Orbe de Fuga') >= 0, 'FUGIR sem orbe avisa e nao sai');
assert(menu.aberto === true, 'menu permanece aberto apos falha no orbe');

// 6. FUGIR com Orbe: consome 1 e sai pela acao de fugir, sem penalidade.
window.inventarioJogador = [{ id: 'orb_escape', sprite: 'Orb_Blue', qtd: 2 }];
window.ouro = 100;
menu.confirmar();
assert(window.inventarioJogador.length === 1 && window.inventarioJogador[0].qtd === 1, 'FUGIR consome exatamente 1 Orbe de Fuga');
assert(window.ouro === 100, 'FUGIR com Orbe nao reduz o ouro');
assert(saidas[saidas.length - 1] === 'fugir', 'FUGIR chama saida com motivo fugir');
assert(menu.aberto === false, 'FUGIR fecha o menu');
window.inventarioJogador = [{ id: 'orb_escape', sprite: 'Orb_Blue', qtd: 1 }];
menu.abrir();
mover(4);
menu.confirmar();
assert(window.inventarioJogador.length === 0, 'ultimo Orbe remove o slot da bolsa');

// 7. SAIR exige confirmacao explicita, aplica a penalidade e nao apaga o checkpoint.
window.inventarioJogador = [
    { id: 'orb_escape', sprite: 'Orb_Blue', qtd: 3 },
    { id: 'potion', sprite: 'Orb_Red', qtd: 2 },
    { id: 'rare', sprite: 'Orb_Gold', qtd: 1 }
];
window.ouro = 101;
menu.abrir();
mover(5);
assert(menu.opcoes[menu.cursor].acao === 'sair', 'cursor posicionado em SAIR');
menu.confirmar();
assert(menu.subtela === 'confirmar_sair' && menu.cursorSub === 1, 'SAIR abre confirmacao com NAO selecionado');
menu.confirmar();
assert(saidas[saidas.length - 1] === 'fugir' && menu.subtela === null, 'confirmacao NAO nao sai da dungeon');
assert(menu.opcoes[menu.cursor].acao === 'sair', 'cursor permanece em SAIR apos cancelar');
menu.confirmar();
mover(-1);
menu.confirmar();
assert(saidas[saidas.length - 1] === 'sair', 'confirmacao SIM sai com motivo sair');
assert(window.inventarioJogador.length === 2, 'SAIR remove pilhas que chegam a zero');
assert(window.inventarioJogador[0].qtd === 1 && window.inventarioJogador[1].qtd === 1, 'SAIR reduz cada pilha pela metade');
assert(window.ouro === 50, 'SAIR reduz o ouro de 101 para 50');
assert(apagouSave === false, 'menu nunca apaga o checkpoint');

// 8. Desenho com canvas e moldura fallback nao lanca excecao.
menu.abrir();
const ctx = {
    canvas: { width: 640, height: 480 }, save() {}, restore() {},
    fillRect() {}, fillText() {}, drawImage() {}, measureText() { return { width: 10 }; },
    beginPath() {}, moveTo() {}, lineTo() {}, closePath() {}, fill() {}
};
let erroDesenho = null;
try { menu.desenhar(ctx); } catch (e) { erroDesenho = e; }
assert(erroDesenho === null, 'desenho do menu funciona com a moldura fallback');
assert(logs.some(t => t.indexOf('Orbe de Fuga') >= 0), 'log registra o uso do Orbe de Fuga');

// 9. Regras da penalidade: arredondamento, metadados e itens sem quantidade.
window.inventarioJogador = [
    { id: 'a', sprite: 'SpriteA', qtd: 7, extra: 42 },
    { id: 'b', qtd: 2 },
    { id: 'sem_qtd', sprite: 'Chave' },
    { id: 'c', qtd: 0 }
];
window.ouro = 9;
const perda = window.penalidadeSaida.aplicar();
assert(perda.antes.quantidade === 9 && perda.depois.quantidade === 4, '7->3, 2->1 e pilha zerada removida');
assert(!window.inventarioJogador.some(i => i && i.id === 'c'), 'pilha com zero e removida da bolsa');
assert(window.inventarioJogador.some(i => i && i.id === 'sem_qtd'), 'item sem qtd e preservado');
const itemA = window.inventarioJogador.find(i => i && i.id === 'a');
assert(itemA && itemA.qtd === 3 && itemA.sprite === 'SpriteA' && itemA.extra === 42, 'metadados do item preservados ao reduzir a quantidade');
assert(window.ouro === 4, 'ouro impar arredonda para baixo');

console.log('Teste do menu de pausa concluido.');
