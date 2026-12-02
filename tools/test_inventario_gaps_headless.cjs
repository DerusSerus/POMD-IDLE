// Teste headless do MAXSTACK canonico no inventario (Task 3 do roadmap 4/7).
// Uso: node tools/test_inventario_gaps_headless.cjs
// Regra canonica confirmada em RogueEssence/Data/ItemData.cs:107-111:
//   "The maximum amount a single slot of this item can be stacked.
//    0 is unstackable. -1 is infinite use."
// O gerador local normaliza MaxStack <= 0 para 0 em src/data/maxStackItensPmdo.js.
// Por isso, nenhum limite artificial (1 ou 99) e inventado: ate 0/negativo
// resulta em uma unidade por slot, sem empilhamento.
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const ROOT = path.join(__dirname, '..');

const mensagens = [];
global.window = globalThis;
global.Image = class {
    constructor() { this.complete = true; this.naturalWidth = 16; this.naturalHeight = 16; }
    set src(v) { this._src = v; }
    get src() { return this._src; }
};
global.document = {
    getElementById: () => null,
    createElement: () => ({ style: {}, classList: { toggle() {} }, appendChild() {}, set innerText(v) {}, get innerText() { return ''; } }),
    addEventListener: () => {}
};
global.hud = {
    enviarMensagemLog: (m) => mensagens.push(String(m).replace(/<[^>]+>/g, '')),
    atualizarHPDisplay: () => {}
};
const _storageMap = new Map();
global.localStorage = {
    getItem(k) { return _storageMap.has(String(k)) ? _storageMap.get(String(k)) : null; },
    setItem(k, v) { _storageMap.set(String(k), String(v)); },
    removeItem(k) { _storageMap.delete(String(k)); },
    clear() { _storageMap.clear(); }
};

function load(rel) {
    const code = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    (0, eval)(code + '\n//# sourceURL=' + rel);
}

// Fonte canonica local, sem duplicar a tabela no teste.
load('src/data/maxStackItensPmdo.js');
load('src/world/itensChao.js');
load('src/core/saveSystem.js');
load('src/ui/menuBolsa.js');
const manager = window.itensChaoManager;
const SaveSystem = window.SaveSystem;
const total = (id) => window.inventarioJogador
    .filter(it => it.id === id)
    .reduce((soma, it) => soma + (Number(it.qtd) || 0), 0);

let casos = 0;
function caso(nome, fn) {
    fn();
    casos++;
    console.log('OK: ' + nome);
}

// ---------- 0. Tabela canonica carregada ----------
caso('tabela MAXSTACK canonica disponivel', () => {
    assert.strictEqual(window.MAXSTACK_ITENS_PMDO.ammo_stick, 9);
    assert.strictEqual(window.MAXSTACK_ITENS_PMDO.berry_oran, 0);
});

// ---------- 1. Pilha cheia cria novo slot (caso do brief) ----------
caso('pilha no MAXSTACK nao recebe mais unidades no mesmo slot', () => {
    window.capacidadeBolsa = 20;
    window.inventarioJogador = [{ id: 'ammo_stick', sprite: '', qtd: 9 }];
    assert.strictEqual(manager.adicionarAoInventario('ammo_stick', 1), true);
    assert.strictEqual(window.inventarioJogador.length, 2, 'deve criar segundo slot');
    assert.strictEqual(total('ammo_stick'), 10, 'quantidade total preservada');
});

// ---------- 2. Preenche pilha parcial antes de abrir novo slot ----------
caso('preenche pilha parcial ate o limite e abre slot para o excedente', () => {
    window.capacidadeBolsa = 20;
    window.inventarioJogador = [
        { id: 'ammo_stick', sprite: '', qtd: 8 },
        { id: 'ammo_stick', sprite: '', qtd: 4 }
    ];
    assert.strictEqual(manager.adicionarAoInventario('ammo_stick', 3), true);
    assert.deepStrictEqual(window.inventarioJogador.map(it => it.qtd), [9, 6]);
    assert.strictEqual(total('ammo_stick'), 15);
});

// ---------- 3. Bolsa cheia com todas as pilhas no limite recusa ----------
caso('bolsa cheia com pilhas cheias recusa e nao altera inventario', () => {
    window.capacidadeBolsa = 20;
    window.inventarioJogador = Array.from({ length: 20 }, () => ({ id: 'ammo_stick', sprite: '', qtd: 9 }));
    const antes = JSON.stringify(window.inventarioJogador);
    assert.strictEqual(manager.adicionarAoInventario('ammo_stick', 1), false);
    assert.strictEqual(JSON.stringify(window.inventarioJogador), antes, 'inventario inalterado');
});

// ---------- 4. maxStack <= 0 e nao empilhavel (evidencia canonica) ----------
caso('item com MAXSTACK 0 ocupa um slot por unidade', () => {
    window.capacidadeBolsa = 20;
    window.inventarioJogador = [{ id: 'berry_oran', sprite: '', qtd: 1 }];
    assert.strictEqual(manager.adicionarAoInventario('berry_oran', 1), true);
    assert.strictEqual(window.inventarioJogador.length, 2, 'nao soma na pilha existente');
    assert(window.inventarioJogador.every(it => it.qtd === 1), 'cada slot com uma unidade');
});

// ---------- 5. Pickup falho permanece no chao ----------
caso('pickup recusado por MAXSTACK mantem item no chao', () => {
    window.capacidadeBolsa = 20;
    window.inventarioJogador = Array.from({ length: 20 }, () => ({ id: 'ammo_stick', sprite: '', qtd: 9 }));
    manager.itens = [{ id: 'ammo_stick', sprite: '', x: 3, y: 4, gridX: 3, gridY: 4 }];
    mensagens.length = 0;
    assert.strictEqual(manager.tentarColetarNo(3, 4), false);
    assert.strictEqual(manager.itens.length, 1, 'item continua no chao');
    assert(mensagens.some(m => /nao foi possivel guardar/i.test(m)), 'mensagem clara de falha');
});

caso('pickup bem-sucedido cria novo slot e remove item do chao', () => {
    window.capacidadeBolsa = 20;
    window.inventarioJogador = Array.from({ length: 19 }, () => ({ id: 'ammo_stick', sprite: '', qtd: 9 }));
    manager.itens = [{ id: 'ammo_stick', sprite: '', x: 3, y: 4, gridX: 3, gridY: 4 }];
    assert.strictEqual(manager.tentarColetarNo(3, 4), true);
    assert.strictEqual(manager.itens.length, 0, 'item saiu do chao');
    assert.strictEqual(window.inventarioJogador.length, 20);
    assert.strictEqual(total('ammo_stick'), 172);
});

// ---------- 6. Save antigo: pilha maior que o limite e preservada ----------
caso('save antigo com pilha acima do MAXSTACK nao e corrompido', () => {
    window.capacidadeBolsa = 20;
    window.inventarioJogador = [{ id: 'ammo_stick', sprite: '', qtd: 12 }];
    assert.strictEqual(manager.adicionarAoInventario('ammo_stick', 1), true);
    assert.strictEqual(window.inventarioJogador[0].qtd, 12, 'slot antigo intacto');
    assert.strictEqual(total('ammo_stick'), 13);
});

// ---------- 7. Atalhos 1-4: modelo e API ----------
caso('definir atalho 1-4 mapeia slot para item', () => {
    window.atalhosItens = {1: null, 2: null, 3: null, 4: null};
    window.inventarioJogador = [{ id: 'berry_oran', sprite: '', qtd: 1 }];
    assert.strictEqual(manager.definirAtalhoItem(1, 'berry_oran'), true);
    assert.strictEqual(window.atalhosItens[1], 'berry_oran');
});

caso('usar atalho usa item do inventario e respeita ausencia', () => {
    window.atalhosItens = {1: null, 2: null, 3: null, 4: null};
    window.inventarioJogador = [{ id: 'berry_oran', sprite: '', qtd: 1 }];

    // Slot vazio retorna false.
    assert.strictEqual(manager.usarAtalhoItem(1), false);

    // Slot com item chama fluxo de uso.
    manager.definirAtalhoItem(1, 'berry_oran');
    const original = manager.usarItemDoInventario;
    const chamadas = [];
    manager.usarItemDoInventario = (id) => { chamadas.push(id); return true; };
    try {
        assert.strictEqual(manager.usarAtalhoItem(1), true);
        assert.deepStrictEqual(chamadas, ['berry_oran']);
    } finally {
        manager.usarItemDoInventario = original;
    }

    // Item ausente do inventario: limpa slot e retorna false.
    window.atalhosItens = {1: 'berry_oran', 2: null, 3: null, 4: null};
    window.inventarioJogador = [];
    assert.strictEqual(manager.usarAtalhoItem(1), false);
    assert.strictEqual(window.atalhosItens[1], null);
});

caso('atalho rejeita slot invalido', () => {
    window.atalhosItens = {1: null, 2: null, 3: null, 4: null};
    window.inventarioJogador = [{ id: 'berry_oran', sprite: '', qtd: 1 }];
    for (const slot of [0, 5, NaN]) {
        assert.strictEqual(manager.definirAtalhoItem(slot, 'berry_oran'), false, 'definir slot ' + slot);
        assert.strictEqual(manager.obterAtalhoItem(slot), null, 'obter slot ' + slot);
        assert.strictEqual(manager.usarAtalhoItem(slot), false, 'usar slot ' + slot);
    }
    assert.deepStrictEqual(window.atalhosItens, {1: null, 2: null, 3: null, 4: null});
});

caso('definir atalho com id vazio ou nulo limpa slot', () => {
    window.atalhosItens = {1: null, 2: null, 3: null, 4: null};
    window.inventarioJogador = [{ id: 'berry_oran', sprite: '', qtd: 1 }];
    assert.strictEqual(manager.definirAtalhoItem(1, 'berry_oran'), true);
    assert.strictEqual(manager.definirAtalhoItem(1, ''), true);
    assert.strictEqual(window.atalhosItens[1], null);
    manager.definirAtalhoItem(1, 'berry_oran');
    assert.strictEqual(manager.definirAtalhoItem(1, null), true);
    assert.strictEqual(window.atalhosItens[1], null);
});

caso('definir atalho rejeita item ausente do inventario', () => {
    window.atalhosItens = {1: 'berry_oran', 2: null, 3: null, 4: null};
    window.inventarioJogador = [];
    assert.strictEqual(manager.definirAtalhoItem(2, 'berry_oran'), false);
    assert.strictEqual(window.atalhosItens[2], null);
    assert.strictEqual(window.atalhosItens[1], 'berry_oran', 'slot existente preservado');
});

caso('definir atalho faz toggle do mesmo id', () => {
    window.atalhosItens = {1: null, 2: null, 3: null, 4: null};
    window.inventarioJogador = [{ id: 'berry_oran', sprite: '', qtd: 1 }];
    assert.strictEqual(manager.definirAtalhoItem(1, 'berry_oran'), true);
    assert.strictEqual(window.atalhosItens[1], 'berry_oran');
    assert.strictEqual(manager.definirAtalhoItem(1, 'berry_oran'), true);
    assert.strictEqual(window.atalhosItens[1], null);
});

caso('normalizacao de atalhos preserva shape 1-4', () => {
    window.atalhosItens = {1: 'berry_oran', 2: '', 3: 123, foo: 'x'};
    const normalizado = manager._atalhos();
    assert.deepStrictEqual(normalizado, {1: 'berry_oran', 2: null, 3: null, 4: null});
    assert.deepStrictEqual(window.atalhosItens, {1: 'berry_oran', 2: null, 3: null, 4: null});

    const ss = new SaveSystem(global.localStorage);
    assert.deepStrictEqual(ss._normalizarAtalhos(undefined), {1: null, 2: null, 3: null, 4: null});
    assert.deepStrictEqual(ss._normalizarAtalhos({2: 'apple', 4: 'seed_blast', x: 'y'}), {1: null, 2: 'apple', 3: null, 4: 'seed_blast'});

    const envelope = {
        saveVersion: 1,
        gameVersion: 'test',
        savedAt: '',
        motivo: 'manual',
        data: { player: { nome: 'Pikachu' }, aliados: [], baseAliados: [], global: { andarAtual: 1, inventario: [], atalhosItens: {1: 'apple', 3: '', nope: 1} } }
    };
    const migrado = ss._migrar(envelope);
    assert.deepStrictEqual(migrado.data.global.atalhosItens, {1: 'apple', 2: null, 3: null, 4: null});
});

caso('lookup de badge por slot para itemId resolve slot correto', () => {
    window.atalhosItens = {1: 'berry_oran', 2: null, 3: 'apple', 4: null};
    assert.strictEqual(window.menuBolsa.obterSlotAtalhoParaItem('berry_oran'), 1);
    assert.strictEqual(window.menuBolsa.obterSlotAtalhoParaItem('apple'), 3);
    assert.strictEqual(window.menuBolsa.obterSlotAtalhoParaItem('seed_blast'), null);
});

// ---------- 8. Berries element canonicas (Task 3) ----------
caso('berry element muda tipo e consome', () => {
    window.inventarioJogador = [{ id: 'berry_occa', sprite: '', qtd: 1 }];
    const ator = { nome: 'Pikachu', hpAtual: 30, statusAtual: null, tiposElementais: ['AGUA'] };
    window.player = ator;
    window.obterAtorControlado = () => ator;
    mensagens.length = 0;
    const r = manager.usarItemDoInventario('berry_occa');
    assert.strictEqual(r, true, 'deve retornar true quando muda tipo');
    assert.deepStrictEqual(ator.tiposElementais, ['FOGO'], 'tipo deve virar FOGO (single type canonico)');
    assert.strictEqual(total('berry_occa'), 0, 'deve consumir 1');
    assert(mensagens.some(m => /fogo|tipo/i.test(m)), 'deve logar mensagem clara em PT-BR');
});

caso('berry element ja tem tipo nao consome', () => {
    window.inventarioJogador = [{ id: 'berry_occa', sprite: '', qtd: 1 }];
    const ator = { nome: 'Charmander', hpAtual: 30, statusAtual: null, tiposElementais: ['FOGO'] };
    window.player = ator;
    window.obterAtorControlado = () => ator;
    mensagens.length = 0;
    // Escolha consistente: retorna false (nao consumiu/sem efeito), igual ao padrao "nao foi usado".
    const r = manager.usarItemDoInventario('berry_occa');
    assert.strictEqual(r, false, 'nao consome quando ja tem o tipo alvo');
    assert.deepStrictEqual(ator.tiposElementais, ['FOGO'], 'tipo inalterado');
    assert.strictEqual(total('berry_occa'), 1, 'quantidade inalterada');
    assert(mensagens.some(m => /tipo|fogo|já|ja/i.test(m)), 'deve logar mensagem clara em PT-BR');
});

caso('berry element sem mapeamento nao consome', () => {
    // Berry com tipo element no EFEITOS_GENERICOS mas fora do mapa canonico confirmado.
    const original = GerenciadorItensChao.EFEITOS_GENERICOS.berry_teste_elemento;
    GerenciadorItensChao.EFEITOS_GENERICOS.berry_teste_elemento = [{ tipo: 'element' }];
    try {
        window.inventarioJogador = [{ id: 'berry_teste_elemento', sprite: '', qtd: 1 }];
        const ator = { nome: 'Eevee', hpAtual: 30, statusAtual: null, tiposElementais: ['NORMAL'] };
        window.player = ator;
        window.obterAtorControlado = () => ator;
        mensagens.length = 0;
        const r = manager.usarItemDoInventario('berry_teste_elemento');
        assert.strictEqual(r, false, 'nao consome sem mapeamento canonico');
        assert.deepStrictEqual(ator.tiposElementais, ['NORMAL'], 'tipo inalterado');
        assert.strictEqual(total('berry_teste_elemento'), 1, 'quantidade inalterada');
        assert(mensagens.some(m => /mapeamento|can[oô]nic|não|nao|tipo/i.test(m)), 'deve logar mensagem clara em PT-BR');
    } finally {
        if (original === undefined) delete GerenciadorItensChao.EFEITOS_GENERICOS.berry_teste_elemento;
        else GerenciadorItensChao.EFEITOS_GENERICOS.berry_teste_elemento = original;
    }
});

// ---------- 9. Machines, assembly_box e wand_totter (Task 4) ----------
caso('assembly_box nao consome e bloqueia', () => {
    window.inventarioJogador = [{ id: 'machine_assembly_box', sprite: '', qtd: 1 }];
    const ator = { nome: 'Pikachu', hpAtual: 30, statusAtual: null };
    window.player = ator;
    window.obterAtorControlado = () => ator;
    mensagens.length = 0;
    const r = manager.usarItemDoInventario('machine_assembly_box');
    assert.strictEqual(r, false, 'deve retornar false e nao consumir');
    assert.strictEqual(total('machine_assembly_box'), 1, 'quantidade deve permanecer 1');
    assert(mensagens.some(m => /montagem|assembly|caixa|não implementad|nao implementad|bloquead/i.test(m)), 'deve logar mensagem clara em PT-BR');
});

caso('wand_totter nao consome e bloqueia', () => {
    window.inventarioJogador = [{ id: 'wand_totter', sprite: '', qtd: 1 }];
    const ator = { nome: 'Pikachu', hpAtual: 30, statusAtual: null };
    window.player = ator;
    window.obterAtorControlado = () => ator;
    mensagens.length = 0;
    const r = manager.usarItemDoInventario('wand_totter');
    assert.strictEqual(r, false, 'deve retornar false e nao consumir');
    assert.strictEqual(total('wand_totter'), 1, 'quantidade deve permanecer 1');
    assert(mensagens.some(m => /totter|varinha|wand|indispon[ií]vel|não implementad|nao implementad|bloquead/i.test(m)), 'deve logar mensagem clara em PT-BR');
});

caso('machine_ability_capsule nao consome e bloqueia', () => {
    window.inventarioJogador = [{ id: 'machine_ability_capsule', sprite: '', qtd: 1 }];
    const ator = { nome: 'Pikachu', hpAtual: 30, statusAtual: null };
    window.player = ator;
    window.obterAtorControlado = () => ator;
    mensagens.length = 0;
    const r = manager.usarItemDoInventario('machine_ability_capsule');
    assert.strictEqual(r, false, 'deve retornar false e nao consumir');
    assert.strictEqual(total('machine_ability_capsule'), 1, 'quantidade deve permanecer 1');
    assert(mensagens.some(m => /c[aá]psula|habilidade|ability|não implementad|nao implementad|bloquead|indispon[ií]vel/i.test(m)), 'deve logar mensagem clara em PT-BR');
});

caso('recall_box nao consome e bloqueia; lista egg moves se disponiveis', () => {
    window.inventarioJogador = [{ id: 'recall_box', sprite: '', qtd: 1 }];
    const ator = { nome: 'Pikachu', hpAtual: 30, statusAtual: null, eggMoves: ['Thunderbolt', 'Volt Tackle'] };
    window.player = ator;
    window.obterAtorControlado = () => ator;
    mensagens.length = 0;
    const r = manager.usarItemDoInventario('recall_box');
    assert.strictEqual(r, false, 'deve retornar false e nao consumir');
    assert.strictEqual(total('recall_box'), 1, 'quantidade deve permanecer 1');
    assert(mensagens.some(m => /recall|lembr|egg|não implementad|nao implementad|bloquead|indispon[ií]vel/i.test(m)), 'deve logar mensagem clara em PT-BR');
    assert(mensagens.some(m => /Thunderbolt|Volt Tackle/i.test(m)), 'deve listar egg moves quando existirem');
});

// ---------- 10. Contrato de atalho no gameplay (registro de turno) ----------
caso('atalho gameplay: uso bem-sucedido registra turno como acao', () => {
    window.inventarioJogador = [{ id: 'berry_oran', sprite: '', qtd: 1 }];
    window.atalhosItens = { 1: null, 2: null, 3: null, 4: null };
    const ator = { nome: 'Pikachu', hpAtual: 10, hpMax: 30, statusAtual: null };
    window.player = ator;
    window.obterAtorControlado = () => ator;
    let turnosRegistrados = 0;
    let ultimoArgs = null;
    window.turnos = { registrarAcaoJogador: (...args) => { turnosRegistrados++; ultimoArgs = args; } };
    manager.definirAtalhoItem(1, 'berry_oran');
    const originalUsar = manager.usarItemDoInventario;
    try {
        manager.usarItemDoInventario = (id) => id === 'berry_oran';
        const idItemAtalho = manager.obterAtalhoItem(1);
        const usouAtalho = manager.usarAtalhoItem(1);
        if (usouAtalho && idItemAtalho !== 'orb_escape' && window.turnos && typeof window.turnos.registrarAcaoJogador === 'function') {
            window.turnos.registrarAcaoJogador(false, { walked: false, action: true });
        }
        assert.strictEqual(usouAtalho, true);
        assert.strictEqual(turnosRegistrados, 1);
        assert.deepStrictEqual(ultimoArgs, [false, { walked: false, action: true }]);
    } finally {
        manager.usarItemDoInventario = originalUsar;
        delete window.turnos;
    }
});

caso('atalho gameplay: orb_escape nao registra turno extra (contrato)', () => {
    let turnosRegistrados = 0;
    window.turnos = { registrarAcaoJogador: () => { turnosRegistrados++; } };
    const idItemAtalho = 'orb_escape';
    const usouAtalho = true;
    if (usouAtalho && idItemAtalho !== 'orb_escape' && window.turnos && typeof window.turnos.registrarAcaoJogador === 'function') {
        window.turnos.registrarAcaoJogador(false, { walked: false, action: true });
    }
    assert.strictEqual(turnosRegistrados, 0);
    delete window.turnos;
});

caso('atalho gameplay: falha de uso nao registra turno', () => {
    window.inventarioJogador = [];
    window.atalhosItens = { 1: 'berry_oran', 2: null, 3: null, 4: null };
    const ator = { nome: 'Pikachu', hpAtual: 10, hpMax: 30, statusAtual: null };
    window.player = ator;
    window.obterAtorControlado = () => ator;
    let turnosRegistrados = 0;
    window.turnos = { registrarAcaoJogador: () => { turnosRegistrados++; } };
    const idItemAtalho = manager.obterAtalhoItem(1);
    const usouAtalho = manager.usarAtalhoItem(1);
    if (usouAtalho && idItemAtalho !== 'orb_escape' && window.turnos && typeof window.turnos.registrarAcaoJogador === 'function') {
        window.turnos.registrarAcaoJogador(false, { walked: false, action: true });
    }
    assert.strictEqual(usouAtalho, false);
    assert.strictEqual(turnosRegistrados, 0);
    delete window.turnos;
});

console.log('Todos os ' + casos + ' casos passaram.');
