// Teste headless da R2 2.3 F2: Storage, BoxStorage, Bank e estoque diario.
// Uso: node tools/test_storage_headless.cjs
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');

let falhas = 0;
function ok(condicao, mensagem) {
    if (!condicao) { console.error('FALHOU: ' + mensagem); falhas++; }
    else console.log('OK: ' + mensagem);
}
function bloco(nome, funcao) {
    try { funcao(); }
    catch (erro) { console.error('FALHOU: ' + nome + ': ' + (erro && erro.message)); falhas++; }
}
function load(rel) {
    const arquivo = path.join(ROOT, rel);
    if (!fs.existsSync(arquivo)) throw new Error('arquivo ausente ' + rel);
    (0, eval)(fs.readFileSync(arquivo, 'utf8') + '\n//# sourceURL=' + rel);
}
function loadSeExiste(rel) {
    const arquivo = path.join(ROOT, rel);
    if (!fs.existsSync(arquivo)) return false;
    load(rel);
    return true;
}

global.window = globalThis;
const dados = new Map();
global.localStorage = {
    getItem(chave) { return dados.has(chave) ? dados.get(chave) : null; },
    setItem(chave, valor) { dados.set(chave, String(valor)); },
    removeItem(chave) { dados.delete(chave); }
};
global.document = { getElementById() { return null; }, createElement() { return { style: {} }; } };
global.Image = class { constructor() { this.complete = true; } set src(v) { this._src = v; } };
window.player = { nome: 'Pikachu', toSaveDTO: () => ({ nome: 'Pikachu', hpAtual: 50 }) };
window.listaAliados = [];
window.baseAliados = [];
window.inventarioJogador = [];
window.armazenamentoJogador = [];
window.ouro = 100;
window.andarAtual = 1;

load('src/core/saveSystem.js');
loadSeExiste('src/core/storageSystem.js');

bloco('migracao do baú legado', () => {
    window.storage = undefined;
    window.boxStorage = undefined;
    window.bank = undefined;
    window.armazenamentoJogador = [{ id: 'key', qtd: 3, shopUnpaid: true, shopPrice: 10 }];
    window.saveSystem.salvar('legado');
    const bruto = JSON.parse(dados.get('pomd_idle_save_v1'));
    delete bruto.data.global.storage;
    delete bruto.data.global.boxStorage;
    delete bruto.data.global.bank;
    dados.set('pomd_idle_save_v1', JSON.stringify(bruto));

    const carregado = window.saveSystem.carregar();
    ok(!!carregado && Array.isArray(carregado.data.global.boxStorage), 'save antigo cria boxStorage');
    ok(carregado && carregado.data.global.boxStorage.length === 1
        && carregado.data.global.boxStorage[0].id === 'key',
    'item legado com shopUnpaid vai para boxStorage sem perder metadados');
    ok(carregado && carregado.data.global.storage
        && Object.keys(carregado.data.global.storage).length === 0,
    'storage nasce vazio na migracao');
    ok(carregado && carregado.data.global.bank === 0, 'bank nasce zerado na migracao');
});

bloco('separacao storage e boxStorage', () => {
    ok(!!window.storageSystem && typeof window.storageSystem.estado === 'function',
        'window.storageSystem.estado existe');
    if (!window.storageSystem || typeof window.storageSystem.estado !== 'function') return;
    window.storage = {};
    window.boxStorage = [];
    window.bank = 0;
    window.armazenamentoJogador = [];

    ok(window.storageSystem.guardar({ id: 'berry_oran' }, 2) === true, 'guardar item normal retorna true');
    let estado = window.storageSystem.estado();
    ok(estado.storage.berry_oran === 2, 'item normal entra em storage por id');
    ok(!estado.boxStorage.some(item => item.id === 'berry_oran'), 'item normal nao entra em boxStorage');

    ok(window.storageSystem.guardar({ id: 'key', shopUnpaid: true, shopPrice: 10 }, 1) === true,
        'guardar item de loja retorna true');
    estado = window.storageSystem.estado();
    ok(estado.boxStorage.some(item => item.id === 'key' && item.shopUnpaid === true),
        'item com shopUnpaid entra em boxStorage');
    ok(!Object.prototype.hasOwnProperty.call(estado.storage, 'key'), 'item de loja nao entra em storage');

    ok(window.storageSystem.retirar('berry_oran', 1) === true, 'retirar uma unidade retorna true');
    ok(window.storageSystem.estado().storage.berry_oran === 1, 'retirar reduz a quantidade em storage');
    const antes = JSON.stringify(window.storageSystem.estado());
    ok(window.storageSystem.retirar('berry_oran', 99) === false, 'retirar acima do saldo retorna false');
    ok(JSON.stringify(window.storageSystem.estado()) === antes, 'retirar sem saldo nao altera o estado');
});

bloco('banco', () => {
    if (!window.storageSystem || typeof window.storageSystem.movimentarBanco !== 'function') return;
    window.bank = 0;
    ok(window.storageSystem.movimentarBanco(100) === 100, 'credito de 100 no banco');
    ok(window.storageSystem.movimentarBanco(-30) === 70, 'debito de 30 no banco');
    ok(window.storageSystem.movimentarBanco(-999) === 70, 'banco nao fica negativo');
});

bloco('renovacao diaria da loja', () => {
    load('src/data/precosItensPmdo.js');
    load('src/data/maxStackItensPmdo.js');
    load('src/core/economiaPmdo.js');
    load('src/data/itensPmdo.js');
    load('src/world/cidadeRegras.js');
    window.CidadeRegras.sementeDoDia = () => 20261129;
    load('src/world/kecleonCidade.js');
    ok(typeof window.kecleonCidade.sincronizarDia === 'function', 'sincronizarDia existe');
    if (typeof window.kecleonCidade.sincronizarDia !== 'function') return;

    window.diaEstoque = 20261128;
    window.estoqueCidade = [];
    const primeiro = window.kecleonCidade.sincronizarDia();
    ok(primeiro && primeiro.renovado === true && primeiro.dia === 20261129,
        'dia divergente renova o estoque');
    ok(window.diaEstoque === 20261129 && Array.isArray(window.estoqueCidade)
        && window.estoqueCidade.length > 0,
    'estoque do novo dia e gravado no estado global');

    const congelado = JSON.stringify(window.estoqueCidade);
    const segundo = window.kecleonCidade.sincronizarDia();
    ok(segundo && segundo.renovado === false && segundo.dia === 20261129,
        'mesmo dia nao renova novamente');
    ok(JSON.stringify(window.estoqueCidade) === congelado, 'estoque permanece congelado no mesmo dia');
});

bloco('persistencia das chaves novas', () => {
    window.storage = { berry_oran: 2 };
    window.boxStorage = [{ id: 'key', qtd: 1, shopUnpaid: true, shopPrice: 10 }];
    window.bank = 70;
    window.diaEstoque = 20261129;
    window.estoqueCidade = [{ id: 'key', qtd: 3, preco: 4000 }];
    window.saveSystem.salvar('teste');
    const global = JSON.parse(dados.get('pomd_idle_save_v1')).data.global;
    ok(JSON.stringify(global.storage) === JSON.stringify({ berry_oran: 2 }), 'storage persistido');
    ok(Array.isArray(global.boxStorage) && global.boxStorage.length === 1, 'boxStorage persistido');
    ok(global.bank === 70, 'bank persistido');
    ok(global.diaEstoque === 20261129, 'diaEstoque persistido');
    ok(JSON.stringify(global.estoqueCidade) === JSON.stringify(window.estoqueCidade),
        'estoqueCidade persistido');
});

bloco('integracao', () => {
    const html = fs.readFileSync(path.join(ROOT, 'jogo.html'), 'utf8');
    ok(/src\/core\/storageSystem\.js\?v=/.test(html), 'jogo.html inclui storageSystem.js com cache-busting');
    ok(html.includes('global.boxStorage = window.boxStorage'), 'checkpoint preserva boxStorage da memoria');
    ok(html.includes('global.storage = window.storage'), 'checkpoint preserva storage da memoria');
    ok(html.includes('global.bank = window.bank'), 'checkpoint preserva bank da memoria');

    const bau = fs.readFileSync(path.join(ROOT, 'src/ui/menuBau.js'), 'utf8');
    ok(bau.includes('storageSystem.guardar('), 'menuBau delega guardar ao storageSystem');
    ok(bau.includes('storageSystem.retirar('), 'menuBau delega retirar ao storageSystem');

    const lobby = fs.readFileSync(path.join(ROOT, 'src/ui/lobby.js'), 'utf8');
    ok(lobby.includes('sincronizarDia()'), 'entrada na cidade sincroniza o dia da loja');
});

if (falhas) {
    console.error('FALHOU: ' + falhas + ' verificacao(oes) de storage');
    process.exit(1);
}
console.log('OK: storage e economia diaria verificados');
