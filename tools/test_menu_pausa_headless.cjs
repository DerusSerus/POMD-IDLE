// Teste headless do Menu de Pausa (Esc sem nada na tela, FUGIR com penalidade e SAIR so fecha).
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
let bordasCicladas = 0;
let salvouCheckpoint = 0;

window.hud = { enviarMensagemLog: texto => logs.push(texto) };
window.menuBolsa = {
    nomesBorda: ['VERDE CLASSICO', 'ACO NOTURNO', 'DOURADO OLIVA'],
    bordaEstilo: 0,
    bordaFlash: 0,
    ciclarBorda() {
        bordasCicladas++;
        const proximo = (this.bordaFlash * 5 + this.bordaEstilo + 1) % 15;
        this.bordaFlash = Math.floor(proximo / 5);
        this.bordaEstilo = proximo % 5;
        const nome = this.nomesBorda[proximo] || 'VARIANTE ' + (proximo + 1);
        return { indice: proximo, estilo: this.bordaEstilo, flash: this.bordaFlash, nome };
    },
    alternarIdiomaItens: () => {
        window.idiomaItens = window.idiomaItens === 'en' ? 'pt' : 'en';
        return window.idiomaItens;
    },
    alternar() {},
    fechar() {}
};
window.player = { nome: 'Pikachu' };
window.listaAliados = [{ nome: 'Bulbasaur', hpAtual: 30, estaMorrendo: false, taticaId: 'stick_together' }];
window.AITactic = {
    TATICAS_EQUIPE: [
        { id: 'stick_together', nome: 'Fiquem juntos' },
        { id: 'go_after_foes', nome: 'Vao atras dos inimigos' },
        { id: 'avoid_trouble', nome: 'Evitem problemas' },
        { id: 'get_away', nome: 'Fujam' },
        { id: 'split_up', nome: 'Separar' },
        { id: 'wait_there', nome: 'Esperem ai' }
    ],
    obterTaticaEquipe(id) {
        const chave = String(id || '').toLowerCase();
        return this.TATICAS_EQUIPE.find(t => t.id === chave) || this.TATICAS_EQUIPE[0];
    },
    ciclarTaticaEquipe(id, delta) {
        const lista = this.TATICAS_EQUIPE;
        let indice = lista.findIndex(t => t.id === String(id || '').toLowerCase());
        if (indice < 0) indice = 0;
        indice = (indice + (Number(delta) >= 0 ? 1 : -1) + lista.length) % lista.length;
        return lista[indice];
    }
};
window._aliadosVivosTatica = () => (Array.isArray(window.listaAliados) ? window.listaAliados.filter(a => a && !a.estaMorrendo) : []);
window.definirTaticaAliado = (ator, id) => {
    if (!ator) return false;
    const info = window.AITactic.obterTaticaEquipe(id);
    ator.taticaId = info.id;
    ator.tatica = info;
    return true;
};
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
// Stub da integracao de jogo.html: FUGIR do menu passa penalidade explicita;
// o Orbe de Fuga chama sairDaDungeon sem penalidade.
window.sairDaDungeon = (motivo, opcoes) => {
    saidas.push({ motivo: String(motivo), penalidade: !!(opcoes && opcoes.penalidade) });
    if (opcoes && opcoes.penalidade) window.penalidadeSaida.aplicar();
    return true;
};
window.alternarModoJogo = () => { alternouModo++; window.modoAutomatico = !window.modoAutomatico; };
window.saveSystem = { apagar: () => { apagouSave = true; }, salvar: () => { salvouCheckpoint++; } };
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
assert(menu.opcoes.map(o => o.rotulo).join(',') === 'BOLSA,TIME,MOVES,TATICAS,OPCOES,FUGIR,SAIR', 'sete opcoes do menu na ordem pedida');
menu.moverCursor(0, 1);
assert(menu.cursor === 1, 'seta para baixo move o cursor');
menu.confirmar();
assert(menu.subtela === 'time', 'TIME abre a lista da equipe');
assert(menu.obterMembrosEquipe().length === 2, 'TIME lista lider e aliado vivo');
menu.voltar();
assert(menu.subtela === null && menu.aberto === true, 'ESC no submenu volta ao menu, nao fecha');
menu.voltar();
assert(menu.aberto === false && window.menuPausaAberto === false, 'ESC no menu principal fecha');

// 3b. Taticas: linha TODOS, lider em azul, aliados abaixo e troca igual as opcoes.
menu.abrir();
mover(3);
assert(menu.opcoes[menu.cursor].acao === 'taticas', 'cursor posicionado em TATICAS');
menu.confirmar();
assert(menu.subtela === 'taticas', 'TATICAS abre a lista da equipe');
assert(menu.opcoesSub[0].todos === true && menu.opcoesSub[0].acao === 'tatica', 'TODOS ocupa a primeira linha de taticas');
assert(menu.opcoesSub[1].lider === true && menu.opcoesSub[1].acao === 'tatica', 'lider aparece abaixo de TODOS');
assert(menu.opcoesSub[2].ator === window.listaAliados[0], 'aliado aparece abaixo do lider');
assert(menu.opcoesSub[2].rotulo.indexOf('FIQUEM JUNTOS') >= 0, 'rotulo do aliado mostra a tatica atual');
const textosTaticas = [];
const ctxTaticas = {
    canvas: { width: 640, height: 480 }, save() {}, restore() {},
    fillRect() {}, strokeRect() {}, fillText(texto) { textosTaticas.push(String(texto)); }, drawImage() {},
    measureText() { return { width: 10 }; },
    beginPath() {}, moveTo() {}, lineTo() {}, closePath() {}, fill() {}
};
menu.desenhar(ctxTaticas);
assert(textosTaticas.includes('Táticas'), 'subtela de taticas desenha o titulo');
assert(!textosTaticas.some(t => t === 'JORNADA' || t === 'DUNGEON' || /^B\d+F$/.test(t)),
    'subtela de taticas nao desenha o balao de dungeon');
menu.moverCursor(0, 1);
assert(menu.cursorSub === 1 && menu.opcoesSub[menu.cursorSub].lider === true, 'cursor deslocado para o lider');
menu.confirmar();
assert(window.listaAliados[0].taticaId === 'stick_together', 'ENTER no lider nao altera tatica');
menu.moverCursor(0, 1);
menu.confirmar();
assert(window.listaAliados[0].taticaId === 'go_after_foes', 'ENTER no aliado alterna a tatica');
menu.moverCursor(1, 0);
assert(window.listaAliados[0].taticaId === 'avoid_trouble', 'seta direita alterna a tatica do aliado');
menu.moverCursor(-1, 0);
assert(window.listaAliados[0].taticaId === 'go_after_foes', 'seta esquerda volta uma tatica');
menu.voltar();
assert(menu.subtela === null, 'ESC no submenu de taticas volta ao menu');
menu.voltar();

// 4. Opcoes: modo automatico, controlar equipe, idioma e borda, sem gravar/apagar checkpoint.
menu.abrir();
mover(4);
assert(menu.opcoes[menu.cursor].acao === 'opcoes', 'cursor posicionado em OPCOES');
menu.confirmar();
assert(menu.subtela === 'opcoes', 'OPCOES abre o submenu');
assert(menu.opcoesSub.map(o => o.acao).join(',') === 'modo,equipe,idioma,borda,voltar', 'submenu OPCOES inclui CONTROLAR EQUIPE entre modo e idioma');
assert(menu.opcoesSub[1].rotulo === 'CONTROLAR EQUIPE', 'rotulo da nova opcao e literal');
assert(menu.opcoesSub[3].rotulo.indexOf('BORDA') === 0, 'rotulo da borda mostra a variante atual');
const turnosAntesEquipe = window.turnos;
window.controlarEquipe = false;
menu.confirmar();
assert(alternouModo === 1 && window.modoAutomatico === true, 'OPCOES alterna o modo automatico');
menu.moverCursor(0, 1);
assert(menu.cursorSub === 1 && menu.opcoesSub[menu.cursorSub].acao === 'equipe', 'seta para baixo posiciona CONTROLAR EQUIPE');
menu.confirmar();
assert(window.controlarEquipe === true, 'OPCOES liga CONTROLAR EQUIPE');
assert(logs.some(t => t.indexOf('Controlar equipe: LIGADO') >= 0), 'log registra a opcao ligada');
assert(salvouCheckpoint === 0 && window.turnos === turnosAntesEquipe, 'opcao nao toca no checkpoint nem no gerenciador de turnos');
menu.confirmar();
assert(window.controlarEquipe === false, 'OPCOES desliga CONTROLAR EQUIPE');
assert(logs.some(t => t.indexOf('Controlar equipe: DESLIGADO') >= 0), 'log registra a opcao desligada');
menu.moverCursor(0, 1);
menu.confirmar();
assert(window.idiomaItens === 'en', 'OPCOES alterna o idioma dos itens');
menu.moverCursor(0, 1);
menu.confirmar();
assert(bordasCicladas === 1 && window.menuBolsa.bordaEstilo === 1, 'OPCOES cicla a borda do menu');
assert(logs.some(t => t.indexOf('Borda do menu') >= 0), 'log registra a nova borda');
menu.moverCursor(0, 1);
menu.confirmar();
assert(menu.subtela === null, 'VOLTAR fecha o submenu de opcoes');

// 5. FUGIR nao exige Orbe: sai da dungeon e aplica a penalidade de 50%.
mover(1);
assert(menu.opcoes[menu.cursor].acao === 'fugir', 'cursor posicionado em FUGIR');
window.inventarioJogador = [];
window.ouro = 101;
menu.confirmar();
assert(saidas[saidas.length - 1].motivo === 'fugir' && saidas[saidas.length - 1].penalidade === true,
    'FUGIR chama saida com motivo fugir e penalidade explicita');
assert(menu.aberto === false, 'FUGIR fecha o menu');
assert(window.inventarioJogador.length === 0 && window.ouro === 50, 'FUGIR sem itens reduz o ouro pela metade');

// 6. FUGIR com Orbe na bolsa nao consome item extra: a perda ja inclui o Orbe.
window.inventarioJogador = [{ id: 'orb_escape', sprite: 'Orb_Blue', qtd: 2 }];
window.ouro = 100;
menu.abrir();
mover(5);
menu.confirmar();
assert(window.inventarioJogador.length === 1 && window.inventarioJogador[0].qtd === 1,
    'FUGIR nao consome Orbe alem da penalidade de metade da pilha');
assert(window.ouro === 50, 'FUGIR reduz o ouro de 100 para 50');
assert(saidas[saidas.length - 1].motivo === 'fugir', 'FUGIR com Orbe continua com motivo fugir');

// 7. SAIR apenas fecha o menu: nao sai da dungeon, nao pede confirmacao e nao perde nada.
window.inventarioJogador = [
    { id: 'orb_escape', sprite: 'Orb_Blue', qtd: 3 },
    { id: 'potion', sprite: 'Orb_Red', qtd: 2 }
];
window.ouro = 101;
const saidasAntesSair = saidas.length;
menu.abrir();
mover(6);
assert(menu.opcoes[menu.cursor].acao === 'sair', 'cursor posicionado em SAIR');
menu.confirmar();
assert(menu.subtela === null, 'SAIR nao abre mais tela de confirmacao');
assert(menu.aberto === false && window.menuPausaAberto === false, 'SAIR fecha o menu de pausa');
assert(saidas.length === saidasAntesSair, 'SAIR nao chama a saida da dungeon');
assert(window.inventarioJogador[0].qtd === 3 && window.ouro === 101, 'SAIR nao aplica penalidade');
assert(apagouSave === false, 'menu nunca apaga o checkpoint');

// 8. Desenho com canvas e moldura fallback nao lanca excecao.
menu.abrir();
const ctx = {
    canvas: { width: 640, height: 480 }, save() {}, restore() {},
    fillRect() {}, strokeRect() {}, fillText() {}, drawImage() {}, measureText() { return { width: 10 }; },
    beginPath() {}, moveTo() {}, lineTo() {}, closePath() {}, fill() {}
};
let erroDesenho = null;
try { menu.desenhar(ctx); } catch (e) { erroDesenho = e; }
assert(erroDesenho === null, 'desenho do menu funciona com a moldura fallback');
assert(logs.some(t => t.indexOf('fugiu da dungeon') >= 0), 'log registra a fuga pelo menu');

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
