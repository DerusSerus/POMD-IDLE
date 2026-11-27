// Teste headless do backend HELD canonico (PMDO).
// Uso: node tools/test_held_headless.cjs
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');

global.window = globalThis;

function load(arquivo) {
    const codigo = fs.readFileSync(path.join(ROOT, arquivo), 'utf8');
    (0, eval)(codigo + '\n//# sourceURL=' + arquivo);
}

let total = 0;
let falhas = 0;
function assert(condicao, mensagem) {
    total++;
    if (!condicao) { falhas++; console.error('FALHOU: ' + mensagem); }
    else console.log('OK: ' + mensagem);
}

process.on('exit', function () {
    console.log('held: ' + (total - falhas) + '/' + total + ' asserções OK');
    if (falhas) process.exitCode = 1;
});

// ---------- Task 4: catalogo canonico (carregado antes do sistema) ----------
load('data/held_items_pmdo_data.js');
assert(!!window.HELD_ITEMS_PMDO, 'catalogo HELD_ITEMS_PMDO existe');
assert(Object.keys(window.HELD_ITEMS_PMDO).length === 74, 'catalogo tem os 74 helds do PMDO 0.8.12');
assert(!!window.HELD_ITEMS_PMDO['held_black_belt'], 'catalogo tem black belt');
assert(window.HELD_ITEMS_PMDO['held_choice_band'].mvpSupport === true, 'choice band marcado MVP');
assert(window.HELD_ITEMS_PMDO['held_black_belt'].eventsByHook.OnActions.some(e => String(e.$type).includes('MultiplyElementEvent')), 'black belt tem MultiplyElementEvent');

// ---------- Task 1: modelo e normalizacao ----------
load('src/items/heldSystem.js');
const HS = window.HeldSystem;

assert(!!HS, 'modulo HeldSystem existe');
assert(HS.normalizeHeld('held_black_belt').id === 'held_black_belt', 'normaliza string legada');
assert(HS.normalizeHeld({ id: 'held_choice_band', cursed: true }).cursed === true, 'preserva cursed');
assert(HS.normalizeHeld(null) === null, 'null permanece null');
assert(HS.isHeldItem('held_expert_belt') === true, 'isHeldItem reconhece id canonico');
assert(HS.isHeldItem('item_inexistente') === false, 'isHeldItem recusa id desconhecido');
assert(HS.getHeldData('held_black_belt').eventsByHook.OnActions.some(e => String(e.$type).includes('MultiplyElementEvent')), 'getHeldData devolve eventos canonicos');
assert(HS.listHeldItems().length === 74, 'listHeldItems devolve os 74 ids');

const ent = {};
HS.setHeld(ent, 'held_expert_belt');
assert(HS.getHeldId(ent) === 'held_expert_belt', 'setHeld string');
ent.itemSticky = true;
assert(HS.canRemoveHeld(ent) === false, 'sticky bloqueia remocao');

const outro = {};
assert(HS.equipHeld(outro, 'held_shell_bell', {}).ok === true, 'equipHeld instala held');
assert(HS.getHeldId(outro) === 'held_shell_bell', 'equipHeld normaliza id');
assert(HS.unequipHeld(outro, {}).ok === true, 'unequipHeld remove held');
assert(HS.getHeldId(outro) === null, 'unequipHeld limpa slot');

const a = {};
const b = {};
HS.setHeld(a, 'held_black_belt');
HS.setHeld(b, 'held_expert_belt');
assert(HS.swapHeld(a, b, {}).ok === true, 'swapHeld troca helds');
assert(HS.getHeldId(a) === 'held_expert_belt' && HS.getHeldId(b) === 'held_black_belt', 'swapHeld troca ids');

// ---------- Task 2: integracao com entidades e save ----------
global.Image = class {
    constructor() { this.complete = true; this.naturalWidth = 16; this.naturalHeight = 16; }
    set src(v) { this._src = v; }
    get src() { return this._src; }
};
global.document = {
    getElementById: () => null,
    createElement: () => ({ style: {}, classList: { toggle() {} }, appendChild() {} }),
    addEventListener: () => {}
};
window.heroiHP = 20;
window.hud = { atualizarHPDisplay() {}, enviarMensagemLog() {} };
window.andarAtual = 1;

load('src/entities/entidades.js');
load('src/entities/player.js');

const xmlConfig = { Idle: { width: 24, height: 32, frames: 1, durations: [8] } };
const novoInimigo = () => new window.InimigoSelvagem(0, 0, 'Rattata', xmlConfig, null, 1, [], null, [], null, []);
const novoPlayer = () => new window.Player(0, 0, 'Pikachu', xmlConfig);

const inimigo = novoInimigo();
inimigo.equipadoItem = 'held_black_belt';
const dtoInimigo = inimigo.toSaveDTO();
assert(dtoInimigo.equipadoItem && dtoInimigo.equipadoItem.id === 'held_black_belt', 'inimigo salva held normalizado');
assert(dtoInimigo.equipadoItem.cursed === false, 'DTO do inimigo tem cursed explicito');

const ini2 = novoInimigo();
ini2.aplicarSaveDTO({ equipadoItem: { id: 'held_expert_belt', cursed: false } });
assert(ini2.equipadoItem && ini2.equipadoItem.id === 'held_expert_belt', 'inimigo restaura objeto held');

const ini3 = novoInimigo();
ini3.aplicarSaveDTO({ equipadoItem: 'held_choice_band' });
assert(ini3.equipadoItem && ini3.equipadoItem.id === 'held_choice_band', 'inimigo restaura string legada');

const p = novoPlayer();
p.equipadoItem = 'held_choice_band';
const pd = p.toSaveDTO();
assert(pd.equipadoItem && pd.equipadoItem.id === 'held_choice_band', 'player salva held');

const p2 = novoPlayer();
p2.aplicarSaveDTO(pd);
assert(p2.equipadoItem && p2.equipadoItem.id === 'held_choice_band', 'player restaura held');

const p3 = novoPlayer();
p3.aplicarSaveDTO({ equipadoItem: 'held_black_belt' });
assert(p3.equipadoItem && p3.equipadoItem.id === 'held_black_belt', 'player restaura string legada');

const p4 = novoPlayer();
assert(p4.toSaveDTO().equipadoItem === null, 'player sem held salva null');

// ---------- Task 3: handlers de item e runtime ----------
load('src/combat/battleEventDispatcher.js');
load('src/combat/battleEventHandlers.js');

const D = window.battleEventDispatcher;
const disp = (tipo, ctx, ev) => {
    const embrulho = D.despacharEvento(D.criarContexto(ctx), Object.assign({ $type: tipo }, ev || {}), 'onActions');
    return Object.assign({ handled: embrulho.handled }, embrulho.result || {});
};

const u1 = { equipadoItem: { id: 'held_black_belt', cursed: false } };
const a1 = { equipadoItem: { id: 'held_expert_belt', cursed: false } };
let r = disp('PMDC.Dungeon.SwitchHeldItemEvent', { atacante: u1, alvo: a1 });
assert(r.handled !== false, 'SwitchHeldItemEvent tem handler registrado');
assert(u1.equipadoItem.id === 'held_expert_belt' && a1.equipadoItem.id === 'held_black_belt', 'SwitchHeldItemEvent troca ids canonico');

const u2 = { equipadoItem: null };
const a2 = { equipadoItem: { id: 'held_choice_band', cursed: false } };
r = disp('PMDC.Dungeon.StealItemEvent', { atacante: u2, alvo: a2 });
assert(r.ok === true && HS.getHeldId(u2) === 'held_choice_band', 'StealItemEvent seta held normalizado no usuario');

const u3 = { equipadoItem: null };
const a3 = { equipadoItem: { id: 'held_black_belt', cursed: false }, itemSticky: true };
r = disp('PMDC.Dungeon.StealItemEvent', { atacante: u3, alvo: a3 });
assert(r.ok === false && r.motivo === 'item_sticky', 'StealItemEvent bloqueia sticky');

const a4 = { equipadoItem: { id: 'held_expert_belt', cursed: true } };
r = disp('PMDC.Dungeon.KnockItemEvent', { atacante: u3, alvo: a4 });
assert(r.ok === false && r.motivo === 'cursed', 'KnockItemEvent bloqueia cursed sem canRemoveStuck');

const a5 = { equipadoItem: { id: 'held_choice_band', cursed: false } };
r = disp('PMDC.Dungeon.SetItemStickyEvent', { atacante: u3, alvo: a5 }, { Sticky: true });
assert(r.ok === true && a5.itemSticky === true, 'SetItemStickyEvent considera objeto canonico');

const u6 = { equipadoItem: { id: 'held_shell_bell', cursed: false } };
r = disp('PMDC.Dungeon.HeldItemMoveEvent', { atacante: u6 });
assert(r.ok === true && HS.getHeldId({ equipadoItem: r.item }) === 'held_shell_bell', 'HeldItemMoveEvent devolve id do objeto canonico');

// ---------- Task 3: inventario e aliados ----------
load('src/world/itensChao.js');
window.inventarioJogador = [{ id: 'held_shell_bell', sprite: '', qtd: 1 }];
window.listaAliados = [];
const mgr = window.itensChaoManager;
const aliado = { nome: 'Rattata', estaMorrendo: false, equipadoItem: { id: 'held_black_belt', cursed: false } };
window.listaAliados.push(aliado);
assert(mgr.darItemInventarioParaAliado('held_shell_bell', aliado) === true, 'darItemInventarioParaAliado troca held canonico');
assert(HS.getHeldId(aliado) === 'held_shell_bell', 'aliado recebe held canonico');
assert(window.inventarioJogador.some(x => x && x.id === 'held_black_belt'), 'held antigo volta ao inventario como id');

const lider = { nome: 'Pikachu', equipadoItem: { id: 'held_expert_belt', cursed: false } };
window.inventarioJogador.push({ id: 'held_choice_band', sprite: '', qtd: 1 });
assert(mgr._usarItemEquipavel(lider, 'held_choice_band', 'Choice Band') === true, '_usarItemEquipavel aceita lider com objeto canonico');
assert(HS.getHeldId(lider) === 'held_choice_band', '_usarItemEquipavel instala held normalizado');
assert(window.inventarioJogador.some(x => x && x.id === 'held_expert_belt'), '_usarItemEquipavel devolve held antigo ao inventario');
