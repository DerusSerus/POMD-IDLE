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
assert(r.ok === false && r.motivo === 'cursed', 'StealItemEvent bloqueia item preso pelo mesmo Cursed canonico');

const a4 = { equipadoItem: { id: 'held_expert_belt', cursed: true } };
r = disp('PMDC.Dungeon.KnockItemEvent', { atacante: u3, alvo: a4 });
assert(r.ok === false && r.motivo === 'cursed', 'KnockItemEvent bloqueia cursed sem canRemoveStuck');

const a5 = { equipadoItem: { id: 'held_choice_band', cursed: false } };
r = disp('PMDC.Dungeon.SetItemStickyEvent', { atacante: u3, alvo: a5 }, { Sticky: true });
assert(r.ok === true && HS.isHeldCursed(a5) === true && a5.itemSticky !== true, 'SetItemStickyEvent marca Cursed no proprio item canonico');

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

// ---------- Task 5: hooks de efeitos MVP (JSONs Data/Item/held_*.json) ----------
function entCombate(id, hp) {
    const e = {
        nome: id,
        equipadoItem: null,
        hpAtual: (hp == null ? 100 : hp),
        obterVidaMaxima() { return 100; },
        receberDano(q) { this.hpAtual = Math.max(0, this.hpAtual - (Number(q) || 0)); },
        curar(q) { this.hpAtual = Math.min(100, this.hpAtual + (Number(q) || 0)); }
    };
    return e;
}
function ctxCombate(atacante, alvo, extras) {
    return Object.assign({
        atacante: atacante, alvo: alvo, alvos: alvo ? [alvo] : [],
        fase: 'onActions', tipoAtaque: 'NORMAL', categoriaAtaque: 1,
        efetividade: 1, dano: 0, danoTotal: 0
    }, extras || {});
}
function comHeld(id, hp) {
    const e = entCombate(id, hp);
    HS.equipHeld(e, id, {});
    return e;
}
const perto = (x, y) => Math.abs(x - y) < 1e-9;

// held_choice_band.json OnEquips: AutoCurseItemEvent
const cb = comHeld('held_choice_band');
assert(HS.isHeldCursed(cb) === true, 'choice band aplica AutoCurseItemEvent ao equipar');

// held_black_belt.json OnActions: MultiplyElementEvent fighting 6/5
let mod = HS.modifyDamage(ctxCombate(comHeld('held_black_belt'), entCombate('alvo'), { tipoAtaque: 'LUTADOR' }));
assert(perto(mod.total, 6 / 5), 'black belt multiplica golpes LUTADOR por 6/5');
mod = HS.modifyDamage(ctxCombate(comHeld('held_black_belt'), entCombate('alvo'), { tipoAtaque: 'FOGO' }));
assert(perto(mod.total, 1), 'black belt nao multiplica golpes de outro elemento');

// held_expert_belt.json BeforeHittings: MultiplyEffectiveEvent 5/4 (Reverse=false)
mod = HS.modifyDamage(ctxCombate(comHeld('held_expert_belt'), entCombate('alvo'), { efetividade: 2 }));
assert(perto(mod.total, 5 / 4), 'expert belt multiplica golpes super efetivos por 5/4');
mod = HS.modifyDamage(ctxCombate(comHeld('held_expert_belt'), entCombate('alvo'), { efetividade: 1 }));
assert(perto(mod.total, 1), 'expert belt nao multiplica golpes neutros');

// held_choice_band/specs/scarf.json OnActions + OnRefresh
mod = HS.modifyDamage(ctxCombate(comHeld('held_choice_band'), entCombate('alvo'), { categoriaAtaque: 1 }));
assert(perto(mod.total, 3 / 2), 'choice band multiplica dano fisico por 3/2');
mod = HS.modifyDamage(ctxCombate(comHeld('held_choice_band'), entCombate('alvo'), { categoriaAtaque: 2 }));
assert(perto(mod.total, 1), 'choice band nao multiplica dano especial');
mod = HS.modifyDamage(ctxCombate(comHeld('held_choice_specs'), entCombate('alvo'), { categoriaAtaque: 2 }));
assert(perto(mod.total, 3 / 2), 'choice specs multiplica dano especial por 3/2');
const cache = comHeld('held_choice_scarf');
assert(cache.heldSpeedBonus === 1, 'choice scarf aplica AddSpeedEvent Speed 1');
HS.registrarMove(cache, 2);
assert(HS.canUseMove(cache, 2) === true, 'choice scarf permite o move travado');
assert(HS.canUseMove(cache, 3) === false, 'choice scarf MoveLockEvent bloqueia outros moves');
HS.setHeld(cache, 'held_black_belt');
assert(HS.canUseMove(cache, 3) === true, 'trocar held limpa o MoveLockEvent');

// held_shell_bell.json AfterActions: HPDrainEvent DrainFraction 8
const sino = comHeld('held_shell_bell', 20);
HS.afterAction(ctxCombate(sino, entCombate('alvo'), { dano: 80, danoTotal: 80 }));
assert(sino.hpAtual === 30, 'shell bell cura floor(dano/8) apos acao');

// held_life_orb.json OnActions 4/3 + AfterActions OnAggression->ChipDamageEvent 12
const orbe = comHeld('held_life_orb');
mod = HS.modifyDamage(ctxCombate(orbe, entCombate('alvo')));
assert(perto(mod.total, 4 / 3), 'life orb multiplica dano por 4/3');
HS.afterAction(ctxCombate(orbe, entCombate('alvo'), { dano: 60, danoTotal: 60 }));
assert(orbe.hpAtual === 92, 'life orb aplica ChipDamageEvent HPFraction 12 em si');

// held_flame_orb/held_toxic_orb.json AfterActions OnAggression->StatusBattleEvent self
const statusAplicados = [];
window.statusEngine = { aplicarStatus(ent, id) { ent.statusAtual = id; statusAplicados.push(id); return true; } };
const chama = comHeld('held_flame_orb');
HS.afterAction(ctxCombate(chama, entCombate('alvo'), { dano: 10, danoTotal: 10 }));
assert(chama.statusAtual === 'burn', 'flame orb aplica burn em si apos acao agressiva');
const veneno = comHeld('held_toxic_orb');
HS.afterAction(ctxCombate(veneno, entCombate('alvo'), { dano: 10, danoTotal: 10 }));
assert(veneno.statusAtual === 'poison_toxic', 'toxic orb aplica poison_toxic em si apos acao agressiva');

// held_sticky_barb.json AfterHittings HitCounterEvent + AfterActions ChipDamageEvent 12
const farpa = comHeld('held_sticky_barb');
const vitima = entCombate('vitima');
HS.afterHit(ctxCombate(farpa, vitima, { dano: 20, danoTotal: 20, contato: true }));
assert(HS.getHeldId(vitima) === 'held_sticky_barb', 'sticky barba transfere held por contato');
assert(HS.getHeldId(farpa) === null, 'sticky barba sai do portador original');
HS.setHeld(farpa, 'held_sticky_barb');
HS.afterAction(ctxCombate(farpa, entCombate('alvo'), { dano: 10, danoTotal: 10 }));
assert(farpa.hpAtual === 92, 'sticky barba aplica ChipDamageEvent HPFraction 12');

// held_assault_vest.json OnRefresh TauntEvent + BeforeBeingHits MultiplyCategoryEvent 2 2/3
const cole = comHeld('held_assault_vest');
mod = HS.modifyDamage(ctxCombate(entCombate('inimigo'), cole, { categoriaAtaque: 2 }));
assert(perto(mod.total, 2 / 3), 'assault vest reduz dano especial recebido por 2/3');
HS.onRefresh(cole, ctxCombate(cole, entCombate('alvo')));
assert(cole.tauntAtivo === true, 'assault vest registra TauntEvent de OnRefresh');

// Eventos fora do MVP nao devem quebrar
const lupa = entCombate('lupa');
HS.setHeld(lupa, 'held_scope_lens');
mod = HS.modifyDamage(ctxCombate(lupa, entCombate('alvo')));
assert(perto(mod.total, 1), 'held fora do MVP nao altera dano sem crash');

// ---------- Task 5: integracao com o motor real ----------
load('src/combat/combate.js');
function danoMotor(atacante, alvo, tipo, categoria) {
    const rnd = Math.random;
    Math.random = () => 0.5; // rand(90..100) fixo e sem critico
    try {
        return window.combate.calcularDanoFinal({
            nivelAtacante: 10, poderMagia: 50, tipoAtaque: tipo,
            categoriaAtaque: categoria, tipo1Alvo: 'NORMAL', tipo2Alvo: 'NENHUM',
            atkFisicoUsuario: 50, atkMagicoUsuario: 50,
            defFisicaAlvo: 50, defMagicaAlvo: 50,
            atacanteRef: atacante, alvoRef: alvo, dadosGolpe: {}, critico: false
        }).valorDano;
    } finally { Math.random = rnd; }
}
const danoBaseLutador = danoMotor(entCombate('sem'), entCombate('alvo'), 'LUTADOR', 1);
assert(danoMotor(comHeld('held_black_belt'), entCombate('alvo'), 'LUTADOR', 1) === Math.floor(danoBaseLutador * 6 / 5), 'black belt multiplica o dano calculado por combate.calcularDanoFinal');
const danoSemVest = danoMotor(entCombate('sem'), entCombate('alvo'), 'FOGO', 2);
assert(danoMotor(entCombate('sem'), comHeld('held_assault_vest'), 'FOGO', 2) === Math.floor(danoSemVest * 2 / 3), 'assault vest reduz dano especial no calculo do motor');

function entMotorHeld(id) {
    const e = novoInimigo();
    e.equipadoItem = id;
    // Vida maxima do Rattata nivel 1 e 20; começar abaixo para a cura ser observavel.
    if (typeof e._setHP === 'function') e._setHP(e, 10); else e.hpAtual = 10;
    return e;
}
const hpDe = (e) => (typeof e._hpAtualDe === 'function' ? e._hpAtualDe(e) : e.hpAtual);
const atqSinoMotor = entMotorHeld('held_shell_bell');
atqSinoMotor.action = {
    aplicado: false, idSkill: 0, strikes: 1, alvos: [], ficha: { category: 1, basePower: 50 },
    _danosTotais: 80, _acertosTotais: 1, danosPorAlvo: [80]
};
const hpSinoAntes = hpDe(atqSinoMotor);
atqSinoMotor._finalizarAction();
assert(hpDe(atqSinoMotor) === hpSinoAntes + 10, 'shell bell cura via _finalizarAction do motor');

// _resolverDanoDoStrike busca a ficha no skillDataBank; o stub devolve categoria
// fisica para que o contato do HitCounterEvent seja verdadeiro.
window.skillDataBank = { obterFichaTecnica: () => ({ category: 1, basePower: 50 }) };
const atqFarpaMotor = entMotorHeld('held_sticky_barb');
const vitimaFarpaMotor = novoInimigo();
atqFarpaMotor.action = {
    aplicado: false, idSkill: 0, strikes: 1, hitboxType: 'AttackAction',
    ficha: { category: 1, basePower: 50 }, alvos: [vitimaFarpaMotor],
    _danosTotais: 0, _acertosTotais: 0, danosPorAlvo: [],
    _fila: [{ alvo: vitimaFarpaMotor, dano: 20, strike: 1, _resolvido: false }], _filaIndex: 0, _strikeIndex: 0
};
atqFarpaMotor._resolverDanoDoStrike(atqFarpaMotor.action, atqFarpaMotor.action._fila[0]);
assert(HS.getHeldId(vitimaFarpaMotor) === 'held_sticky_barb', 'sticky barba transfere via _resolverDanoDoStrike do motor');
assert(HS.getHeldId(atqFarpaMotor) === null, 'sticky barba sai do atacante no fluxo real do motor');

// ---------- Task 6: regressoes de review focus ----------
// Save legado: string antiga normaliza em objeto canonico sem perder o id.
const legado = novoInimigo();
legado.aplicarSaveDTO({ equipadoItem: 'held_black_belt' });
assert(HS.getHeldId(legado) === 'held_black_belt' && legado.equipadoItem.cursed === false, 'save legado com string normaliza para objeto canonico');
assert(legado.toSaveDTO().equipadoItem.id === 'held_black_belt', 'DTO reescrito preserva o held legado');

// Sticky/cursed bloqueiam troca, remocao e equipacao sobre item preso.
const presoSticky = { equipadoItem: { id: 'held_black_belt', cursed: false }, itemSticky: true };
const livreSticky = { equipadoItem: { id: 'held_expert_belt', cursed: false } };
assert(HS.swapHeld(presoSticky, livreSticky, {}).ok === false, 'swapHeld bloqueia item sticky');
assert(HS.getHeldId(presoSticky) === 'held_black_belt' && HS.getHeldId(livreSticky) === 'held_expert_belt', 'swapHeld recusa sem corromper os dois lados');
const presoCursed = { equipadoItem: { id: 'held_choice_band', cursed: true } };
const livreCursed = { equipadoItem: { id: 'held_expert_belt', cursed: false } };
assert(HS.swapHeld(presoCursed, livreCursed, {}).ok === false, 'swapHeld bloqueia item amaldicoado');
assert(HS.equipHeld(presoCursed, 'held_shell_bell', {}).ok === false, 'equipHeld nao remove item amaldicoado');
assert(HS.unequipHeld(presoSticky, {}).ok === false, 'unequipHeld nao remove item sticky');

// Choice lock: primero slot travado; trocar held limpa a restricao.
const choiceReview = comHeld('held_choice_scarf');
HS.registrarMove(choiceReview, 4);
assert(HS.canUseMove(choiceReview, 4) === true && HS.canUseMove(choiceReview, 1) === false, 'choice lock permite so o slot registrado');
HS.setHeld(choiceReview, 'held_black_belt');
assert(HS.canUseMove(choiceReview, 1) === true, 'trocar held limpa o choice lock');

// Efeito MVP no lider (classe real) e em aliado, nao apenas no inimigo.
const liderReview = novoPlayer();
liderReview.equipadoItem = 'held_shell_bell';
if (typeof liderReview._setHP === 'function') liderReview._setHP(liderReview, 10); else liderReview.hpAtual = 10;
liderReview.action = {
    aplicado: false, idSkill: 0, strikes: 1, alvos: [], ficha: { category: 1, basePower: 50 },
    _danosTotais: 80, _acertosTotais: 1, danosPorAlvo: [80]
};
const hpLiderAntes = hpDe(liderReview);
liderReview._finalizarAction();
assert(hpDe(liderReview) === hpLiderAntes + 10, 'shell bell cura o lider via _finalizarAction');
const aliadoReview = { nome: 'Aliado', equipadoItem: 'held_shell_bell', hpAtual: 20, obterVidaMaxima() { return 100; }, curar(q) { this.hpAtual += q; } };
HS.afterAction(ctxCombate(aliadoReview, entCombate('alvo'), { dano: 80, danoTotal: 80 }));
assert(aliadoReview.hpAtual === 30, 'shell bell cura aliado por holding correto');

//Inventario/estado invalido: falha clara e estado preservado.
assert(HS.equipHeld(null, 'held_black_belt', {}).ok === false, 'equipHeld sem entidade falha graciosamente');
assert(HS.equipHeld({}, 'item_inexistente', {}).ok === false, 'equipHeld com id desconhecido falha graciosamente');
assert(HS.equipHeld({}, 'held_black_belt', { inventario: [{ id: 'held_expert_belt' }] }).reason === 'item_ausente', 'equipHeld com item ausente no inventario falha com motivo');
const cheioReview = { equipadoItem: { id: 'held_black_belt', cursed: false } };
const invCheio = [1, 2, 3];
assert(HS.unequipHeld(cheioReview, { inventario: invCheio, capacidade: 3 }).ok === false, 'unequipHeld com inventario cheio falha graciosamente');
assert(HS.getHeldId(cheioReview) === 'held_black_belt', 'unequipHeld com inventario cheio preserva o held');

// ---------- Review final: correcoes verificadas ----------
const cargaChoice = novoInimigo();
cargaChoice.aplicarSaveDTO({ equipadoItem: 'held_choice_band' });
assert(HS.isHeldCursed(cargaChoice) === false, 'carregar save legado de choice band nao re-amaldicoa o held');

for (const caso of [
    ['held_mystic_water', 'ÁGUA'],
    ['held_magnet', 'ELÉTRICO'],
    ['held_metal_coat', 'METAL']
]) {
    const modReview = HS.modifyDamage(ctxCombate(comHeld(caso[0]), entCombate('alvo'), { tipoAtaque: caso[1] }));
    assert(perto(modReview.total, 1.2), caso[0] + ' multiplica o dano de ' + caso[1]);
}

const boostersReview = Object.entries(window.HELD_ITEMS_PMDO).filter(function (par) {
    const evs = (par[1].eventsByHook && par[1].eventsByHook.OnActions) || [];
    return evs.some(e => String(e.$type).includes('MultiplyElementEvent'));
});
assert(boostersReview.length > 1 && boostersReview.every(par => par[1].mvpSupport === true), 'toda a familia MultiplyElementEvent fica marcada como MVP');

const aoRemover = comHeld('held_choice_scarf');
aoRemover.heldMoveLock = { slot: 1, lockOthers: true };
aoRemover.heldSpeedBonus = 1;
aoRemover.tauntAtivo = true;
HS.removeHeld(aoRemover, { ignoreCursed: true });
assert(!aoRemover.heldMoveLock && !aoRemover.heldSpeedBonus && !aoRemover.tauntAtivo, 'removeHeld limpa lock, bonus de velocidade e taunt');

const aplicadosReview = HS.modifyDamage(ctxCombate(comHeld('held_black_belt'), entCombate('alvo'), { tipoAtaque: 'LUTADOR' })).aplicados;
assert(aplicadosReview.every(x => !String(x.tipo).includes('PMDC')), 'aplicados registra o tipo sem a assembly PMDC');

// Choice lock precisa bloquear o motor real, nao so a API do HeldSystem.
load('src/combat/SkillLogic.js');
window.skillDataBank = {
    obterFichaTecnica: (id) => ({ id: Number(id) || 0, nome: 'Golpe ' + id, category: 1, basePower: 50, element: 'normal', range: 1 })
};
const travadoMotor = novoInimigo();
travadoMotor.equipadas = [0, 1];
HS.equipHeld(travadoMotor, 'held_choice_band', {});
HS.registrarMove(travadoMotor, 0);
assert(window.skillLogicEngine.calcularEExecutarAtaque(1, travadoMotor, null, { silencioso: true }) === false, 'choice lock bloqueia slot diferente no motor de golpes');

const velozReview = { velocidade: 10, heldSpeedBonus: 1 };
assert(HS.velocidadeEfetiva(velozReview) === 11, 'velocidadeEfetiva soma o bonus de held');

const investBolsa = window.inventarioJogador;
window.inventarioJogador = [{ id: 'held_choice_scarf', qtd: 1 }];
const liderBolsa = { nome: 'Lider', equipadoItem: null };
assert(mgr._usarItemEquipavel(liderBolsa, 'held_choice_scarf', 'Choice Scarf') === true, '_usarItemEquipavel instala choice scarf');
assert(HS.getHeldId(liderBolsa) === 'held_choice_scarf' && liderBolsa.heldSpeedBonus === 1, 'fluxo da bolsa aplica AddSpeedEvent do scarf');
window.inventarioJogador = investBolsa;

const trocaA = novoInimigo();
const trocaB = novoInimigo();
HS.equipHeld(trocaA, 'held_choice_band', {});
HS.equipHeld(trocaB, 'held_black_belt', {});
trocaA.equipadoItem.cursed = false;
trocaB.equipadoItem.cursed = false;
assert(HS.swapHeld(trocaA, trocaB, {}).ok === true, 'swapHeld troca os helds entre os portadores');
assert(!HS.isHeldCursed(trocaA) && !HS.isHeldCursed(trocaB), 'swapHeld nao re-amaldicoa choice band de save legado');

const trocaVeloz = novoInimigo();
const trocaLenta = novoInimigo();
HS.equipHeld(trocaVeloz, 'held_choice_scarf', {});
trocaVeloz.equipadoItem.cursed = false;
HS.equipHeld(trocaLenta, 'held_black_belt', {});
assert(HS.swapHeld(trocaVeloz, trocaLenta, {}).ok === true, 'swapHeld com choice scarf conclui');
assert(trocaLenta.heldSpeedBonus === 1, 'swapHeld reaplica AddSpeedEvent no novo portador');

const rollbackA = novoInimigo();
const rollbackB = novoInimigo();
HS.equipHeld(rollbackA, 'held_choice_scarf', {});
HS.equipHeld(rollbackB, 'held_choice_band', {});
rollbackB.itemSticky = true;
assert(HS.swapHeld(rollbackA, rollbackB, {}).ok === false, 'swapHeld recusa lado sticky');
assert(HS.getHeldId(rollbackA) === 'held_choice_scarf' && rollbackA.heldSpeedBonus === 1, 'rollback de swapHeld restaura held e seu bonus de velocidade');

const pedidorSticky = { equipadoItem: { id: 'held_expert_belt', cursed: false }, itemSticky: true, gridX: 0, gridY: 0 };
const pedidoAlvo = { equipadoItem: { id: 'held_black_belt', cursed: false } };
const rPedido = disp('PMDC.Dungeon.BegItemEvent', { atacante: pedidorSticky, alvo: pedidoAlvo });
assert(rPedido.ok === false && rPedido.motivo === 'cursed', 'BegItemEvent bloqueia item preso do usuario');
assert(HS.getHeldId(pedidoAlvo) === 'held_black_belt', 'BegItemEvent recusado preserva o item do alvo');

const hsSalvo = window.HeldSystem;
window.HeldSystem = null;
const pFallback = novoPlayer();
pFallback.aplicarSaveDTO({ equipadoItem: 'held_black_belt' });
assert(pFallback.equipadoItem && pFallback.equipadoItem.id === 'held_black_belt', 'Player normaliza save legado sem HeldSystem (fallback de Personagem)');
window.HeldSystem = hsSalvo;

// ---------- Unificacao canonica: sticky e AutoCurse usam o mesmo InvItem.Cursed ----------
const presoTeia = { equipadoItem: { id: 'held_black_belt', cursed: false } };
const atacanteTeia = { equipadoItem: null };
const rFixacao = disp('PMDC.Dungeon.SetItemStickyEvent', { atacante: atacanteTeia, alvo: presoTeia }, { Sticky: true });
assert(rFixacao.ok === true && presoTeia.equipadoItem.cursed === true, 'teia pegajosa gruda Cursed na Faixa Preta equipada');
assert(presoTeia.itemSticky !== true, 'teia pegajosa nao cria estado separado no pokemon');
assert(HS.isHeldSticky(presoTeia) === true && HS.isHeldCursed(presoTeia) === true, 'isHeldSticky e isHeldCursed leem o mesmo Cursed');
assert(HS.canRemoveHeld(presoTeia) === false, 'Faixa Preta fixada pela teia nao pode ser removida');
assert(HS.removeHeld(presoTeia, {}).reason === 'cursed', 'remocao recusada usa o motivo canonico cursed');
assert(HS.removeHeld(presoTeia, { ignoreCursed: true }).ok === true, 'ignoreCursed libera o item fixado');
assert(HS.getHeldId(presoTeia) === null && presoTeia.itemSticky !== true, 'remocao limpa o flag legado sem criar estado separado');

const legadoPreso = { equipadoItem: { id: 'held_expert_belt', cursed: false }, itemSticky: true };
assert(HS.isHeldCursed(legadoPreso) === true, 'save legado com itemSticky e lido como Cursed');
assert(HS.removeHeld(legadoPreso, {}).reason === 'cursed', 'save legado preso recusa remocao com motivo canonico');
assert(HS.removeHeld(legadoPreso, { ignoreSticky: true }).ok === true, 'ignoreSticky segue aceito como alias de compatibilidade');

const presoComSkill = { equipadoItem: { id: 'held_black_belt', cursed: true }, canRemoveStuck: true };
assert(HS.canRemoveHeld(presoComSkill) === true, 'canRemoveStuck permite remover item preso');
assert(HS.removeHeld(presoComSkill, {}).ok === true, 'remocao real respeita canRemoveStuck');

const donoScarf = comHeld('held_choice_scarf');
HS.registrarMove(donoScarf, 1);
const outroSemHeld = novoInimigo();
assert(HS.canUseMove(donoScarf, 2) === false, 'choice lock continua travando o portador do scarf');
assert(HS.canUseMove(outroSemHeld, 2) === true, 'choice lock nao vaza para outro pokemon do time');

