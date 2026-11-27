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

// ---------- Task 1: modelo e normalizacao ----------
load('src/items/heldSystem.js');
const HS = window.HeldSystem;

assert(!!HS, 'modulo HeldSystem existe');
assert(HS.normalizeHeld('held_black_belt').id === 'held_black_belt', 'normaliza string legada');
assert(HS.normalizeHeld({ id: 'held_choice_band', cursed: true }).cursed === true, 'preserva cursed');
assert(HS.normalizeHeld(null) === null, 'null permanece null');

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
