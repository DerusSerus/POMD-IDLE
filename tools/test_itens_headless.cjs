// Teste headless do sistema de itens no chão + uso pela bolsa (item 4 do ROADMAP)
// Uso: node tools/test_itens_headless.cjs
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');

// ---------- Stubs de navegador ----------
const logs = [];
global.window = globalThis;
global.Image = class {
    constructor() { this.complete = true; this.naturalWidth = 16; this.naturalHeight = 16; }
    set src(v) { this._src = v; }
    get src() { return this._src; }
};
global.document = {
    getElementById: () => null,
    createElement: () => ({ style: {}, classList: { toggle() {} }, appendChild() {}, set innerText(v) {}, get innerText() { return ""; } }),
    addEventListener: () => {}
};

global.hud = {
    enviarMensagemLog: (m) => logs.push(String(m).replace(/<[^>]+>/g, '')),
    atualizarHPDisplay: () => {}
};
const xmlConfig = { Idle: { width: 24, height: 32, frames: 2, durations: [8, 8] } };

function load(file) {
    const code = fs.readFileSync(path.join(ROOT, file), 'utf8');
    (0, eval)(code + '\n//# sourceURL=' + file);
}

load('src/data/itensPmdo.js');
load('data/skill_stats_auto_data.js');
load('data/skill_learnsets_data.js');
load('data/monsters_gen1_data.js');
load('data/monster_stats_data.js');
load('data/monster_join_rates.js');
load('data/growth_tables_data.js');
load('src/data/speciesData.js');
load('src/combat/SkillData.js');
load('src/combat/combate.js');
load('src/combat/statusEngine.js');
load('src/entities/entidades.js');
load('src/entities/player.js');

const assert = (cond, msg) => {
    if (!cond) { console.error('❌ FALHOU:', msg); process.exitCode = 1; }
    else console.log('✅ OK:', msg);
};

const assertFile = (rel, msg) => {
    const ok = fs.existsSync(path.join(ROOT, rel));
    if (!ok) { console.error('❌ FALHOU:', msg + ' (' + rel + ' ausente)'); process.exitCode = 1; }
    else console.log('✅ OK:', msg);
};

// ---------- 1. Drop table: todas as entradas existem em ITENS_PMDO com sprite no disco ----------
load('src/world/itensChao.js');
const dropTable = window.itensChaoManager.dropTable;
assert(dropTable.length === 8, 'Drop table com 8 entradas (item 4 + extra manual berry_pecha + fullheal/lum, potion removida)');
for (const entry of dropTable) {
    const db = window.ITENS_PMDO && window.ITENS_PMDO[entry.id];
    assert(!!db, `Drop table: ${entry.id} existe no dataset ITENS_PMDO`);
    assert(db && db.sprite, `Drop table: ${entry.id} tem sprite no dataset`);
    assertFile('assets/itens/' + db.sprite + '.png', `Drop table: sprite ${db.sprite}.png existe`);
}

// ---------- 2. spawnDoAndar popula o andar e expõe window.listaItens ----------
window.andarAtual = 1;
window.listaInimigos = [];
window.dungeon = {
    tamanhoBloco: 24,
    mapaAtual: { largura: 42, altura: 32 },
    isChao: (x, y) => x > 0 && y > 0 && x < 41 && y < 31,
    ehEscada: () => false,
    obterAtorEm: () => null
};
const qtdB1F = window.itensChaoManager.spawnDoAndar(1);
assert(qtdB1F === 4, `B1F recebe 4 itens (atual=${qtdB1F})`);
assert(window.listaItens.length === 4, 'window.listaItens preenchido para o minimap');
assert(window.listaItens === window.itensNoChao, 'window.listaItens é o mesmo array (alias ao vivo)');
assert(window.listaItens.every(it => Number.isFinite(it.gridX) && Number.isFinite(it.gridY)), 'itens têm gridX/gridY (minimap)');
const idsSpawnados = window.listaItens.map(it => it.id);
assert(idsSpawnados.every(id => dropTable.some(e => e.id === id)), 'todos do drop table');
const posicoes = window.listaItens.map(it => `${it.x},${it.y}`);
assert(new Set(posicoes).size === posicoes.length, 'sem dois itens no mesmo SQM');

// 2b. andar fundo escala um pouco
window.andarAtual = 7;
const qtdFundo = window.itensChaoManager.spawnDoAndar(7);
assert(qtdFundo === 7, `B7F recebe 7 itens (atual=${qtdFundo})`);

// ---------- 3. Coleta pelo chão (tentarColetarNo) ----------
window.listaInimigos = [];
window.inventarioJogador = [];
const antes = window.itensChaoManager.itens.length;
const primeiro = window.itensChaoManager.itens[0];
const coletou = window.itensChaoManager.tentarColetarNo(primeiro.x, primeiro.y);
assert(coletou === true, 'coletou o item pisando nele');
assert(window.itensChaoManager.itens.length === antes - 1, 'item saiu do chão após coletar');
assert(window.inventarioJogador.some(it => it.id === primeiro.id), 'item entrou na bolsa');

// 3b. bolsa cheia (20 slots de ids DIFERENTES — empilhar do mesmo id sempre é permitido) — item permanece no chão
window.inventarioJogador = [];
for (let i = 0; i < window.itensChaoManager.obterCapacidadeBolsa(); i++) {
    window.inventarioJogador.push({ id: 'fake_item_' + i, sprite: '', qtd: 1 });
}
const cheioLocal = window.itensChaoManager.itens.length;
const sobrou = window.itensChaoManager.tentarColetarNo(window.itensChaoManager.itens[0].x, window.itensChaoManager.itens[0].y);
assert(sobrou === false, 'mochila cheia recusa coleta de NOVO id');
assert(window.itensChaoManager.itens.length === cheioLocal, 'item permaneceu no chão com bolsa cheia');

// ---------- 4. Efeitos ao usar pela bolsa ----------
const p = new global.Player(10, 10, 'Bulbasaur', xmlConfig);
window.pika = p; window.player = p;
const maxHP = p.obterVidaMaxima();
assert(p.equipadas[0] !== null, 'líder tem loadout inicial (skills)');

// 4a. Oran: cura 30
window.heroiHP = 5; // 5/18 (lv5 Bulbasaur real) — heroiHP baixo válido para testes
window.inventarioJogador = [{ id: 'berry_oran', sprite: 'Berry_Oran', qtd: 1 }];
assert(window.itensChaoManager.usarItemDoInventario('berry_oran') === true, 'Oran consumiu');
assert(window.heroiHP === maxHP, `Oran curou 30 → capped pelo max HP (atual=${window.heroiHP}, max=${maxHP})`);
assert(window.inventarioJogador.length === 0, 'Oran saiu da bolsa');

// 4b. Oran com HP cheio: não desperdiça
window.heroiHP = maxHP;
window.inventarioJogador = [{ id: 'berry_oran', sprite: 'Berry_Oran', qtd: 1 }];
assert(window.itensChaoManager.usarItemDoInventario('berry_oran') === false, 'Oran com HP cheio não consome');
assert(window.inventarioJogador.length === 1, 'Oran permaneceu na bolsa');

// 4d. Leppa: restaura 10 PP da skill com mais falta
p.skillCharges[33] = 5; // Tackle(22)
p.skillCharges[45] = 9;  // Growl(15)
window.inventarioJogador = [{ id: 'berry_leppa', sprite: 'Berry_Leppa', qtd: 1 }];
assert(window.itensChaoManager.usarItemDoInventario('berry_leppa') === true, 'Leppa consumida');
assert(p.skillCharges[33] === 15, `Leppa restaurou Tackle 5→15 (atual=${p.skillCharges[33]})`);

// 4e. Leppa com PP todo cheio: não consome
p.skillCharges[33] = 22; p.skillCharges[45] = 15;
window.inventarioJogador = [{ id: 'berry_leppa', sprite: 'Berry_Leppa', qtd: 1 }];
assert(window.itensChaoManager.usarItemDoInventario('berry_leppa') === false, 'Leppa com PP cheio não consome');
assert(window.inventarioJogador.length === 1, 'Leppa permaneceu na bolsa');

// 4f. Item sem efeito suportado: não consome
window.inventarioJogador = [{ id: 'food_apple_golden', sprite: 'Apple_Gold', qtd: 1 }];
window.heroiHP = 10;
assert(window.itensChaoManager.usarItemDoInventario('food_apple_golden') === true, 'Maçã Dourada consumida');
assert(window.heroiHP === maxHP, 'Maçã Dourada curou totalmente');

// 4g. Maçã comum: cura 15
window.heroiHP = 5;
window.inventarioJogador = [{ id: 'food_apple', sprite: 'Apple_Red', qtd: 1 }];
assert(window.itensChaoManager.usarItemDoInventario('food_apple') === true, 'Maçã consumida');
assert(window.heroiHP === maxHP, `Maçã curou 15 → capped pelo max HP (atual=${window.heroiHP}, max=${maxHP})`);

// 4h. Item fora do mapa de efeitos: recusa sem consumir
window.inventarioJogador = [{ id: 'berry_oran_extra', sprite: 'Berry_Oran', qtd: 1 }];
assert(window.itensChaoManager.usarItemDoInventario('berry_oran_extra') === false, 'id desconhecido recusado');
assert(window.inventarioJogador.length === 1, 'id desconhecido não foi consumido');

// ---------- 5. ENTER usa o item sob o cursor da bolsa ----------
load('src/ui/menuBolsa.js');
window.menuBolsa.cursor = 0;
window.heroiHP = 5;
window.inventarioJogador = [{ id: 'berry_oran', sprite: 'Berry_Oran', qtd: 1 }];
assert(window.itensChaoManager.usarItemSelecionado() === true, 'usarItemSelecionado consumiu a Fruta');
assert(window.heroiHP === maxHP, 'ENTER curou via bolsa (capped pelo max HP)');

// 4i. Pecha (extra manual): cura a família do veneno — sem status recusa sem consumir
// (usa um CHARMANDER: Bulbasaur é VENENOSO e imune — o inimigo aplicaria, o engine respeita)
const pCh = new global.Player(11, 11, 'Charmander', xmlConfig);
window.pika = pCh; window.player = pCh;
window.heroiHP = 5;
window.inventarioJogador = [{ id: 'berry_pecha', sprite: 'Pecha_Berry', qtd: 1 }];
assert(window.itensChaoManager.usarItemDoInventario('berry_pecha') === false, 'Pecha sem veneno recusada');
assert(window.heroiHP === 5, 'Pecha recusada não curou HP');
assert(window.inventarioJogador.length === 1, 'Pecha permaneceu na bolsa');
window.statusEngine.aplicarStatus(window.player, 'poison');
window.inventarioJogador = [{ id: 'berry_pecha', sprite: 'Pecha_Berry', qtd: 1 }];
assert(window.itensChaoManager.usarItemDoInventario('berry_pecha') === true, 'Pecha consumida com veneno');
assert(window.player.statusAtual === null, 'Pecha limpou o veneno');
assert(window.inventarioJogador.length === 0, 'Pecha saiu da bolsa');

// ---------- 6. Captura com Purple Apricorn ----------
const nidoranMachoAlias = {
    nome: 'Nidoran_halo',
    ehInimigo: true,
    ehAliado: false,
    unrecruitable: false,
    hpAtual: 20,
    vidaMaxima: 20,
    nivel: 6,
    tiposElementais: []
};
assert(window.itensChaoManager._obterJoinRateAlvo(nidoranMachoAlias) === 70, 'Nidoran_halo usa joinRate de nidoran_m (70)');
assert(window.itensChaoManager._obterBoostRecrutamentoApricorn('apricorn_purple', nidoranMachoAlias) === 40, 'Purple Apricorn da +40 em Nidoran macho (Poison)');
assert(window.itensChaoManager._obterJoinRateAlvo({ nome: 'Nidoran_m' }) === 70, 'Nidoran_m canonico usa joinRate 70');

const nidoranComTipoPt = { nome: 'nidoran_m', tiposElementais: ['VENENOSO'] };
assert(window.itensChaoManager._obterBoostRecrutamentoApricorn('apricorn_purple', nidoranComTipoPt) === 40, 'Tipo PT VENENOSO e reconhecido como Poison');

const nidoranSpawn = new window.InimigoSelvagem(0, 0, 'Nidoran_m', () => xmlConfig);
assert(nidoranSpawn.tiposElementais.includes('VENENOSO'), 'Spawn Nidoran_m recebe tipo VENENOSO');
const nidoranAliasSpawn = new window.InimigoSelvagem(0, 0, 'Nidoran_halo', () => xmlConfig);
assert(nidoranAliasSpawn.tiposElementais.includes('VENENOSO'), 'Alias Nidoran_halo recebe tipo VENENOSO');

window.listaInimigos = [nidoranMachoAlias];
window.listaAliados = [];
window.player = p;
let organizacaoSalva = null;
const baseAntiga = [{ nome: 'Rattata', nivel: 5, hpAtual: 20 },
                    { nome: 'Pikachu', nivel: 7, hpAtual: 24 }];
window.saveSystem = {
    carregar() {
        return {
            data: {
                player: { nome: 'Pikachu', nivel: 12, hpAtual: 50 },
                aliados: [],
                baseAliados: baseAntiga.map(a => ({ ...a })),
                global: { andarAtual: 3, inventario: [], ouro: 100, armazenamento: [] }
            }
        };
    },
    salvarOrganizacao(lider, aliados, base) {
        organizacaoSalva = { lider, aliados: aliados.slice(), base: base.slice() };
        return true;
    }
};
const randomOriginal = Math.random;
Math.random = () => 0;
const capturou = window.itensChaoManager._tentarRecrutarComApricorn(p, nidoranMachoAlias, 'apricorn_purple', 'Apricorn Roxo');
Math.random = randomOriginal;
assert(capturou.drop === false, 'Captura bem-sucedida nao devolve o Apricorn');
assert(window.listaAliados.includes(nidoranMachoAlias), 'Nidoran macho entrou na equipe');
assert(!window.listaInimigos.includes(nidoranMachoAlias), 'Nidoran macho saiu da lista de inimigos');
assert(organizacaoSalva && organizacaoSalva.aliados.includes(nidoranMachoAlias),
    'recruta que entra no time e gravado no save');
assert(organizacaoSalva && organizacaoSalva.base.some(a => a.nome === 'Rattata')
    && organizacaoSalva.base.some(a => a.nome === 'Pikachu'),
    'gravar o recruta nao apaga os pokemon antigos da base');

// ---------- 7. Captura com o time cheio: trocar ou mandar para a base ----------
const aliadoFake = (nome) => ({ nome, ehAliado: true, ehInimigo: false, hpAtual: 20, vidaMaxima: 20, nivel: 5 });
const a1 = aliadoFake('A'), a2 = aliadoFake('B'), a3 = aliadoFake('C');
const alvoCheio = () => ({
    nome: 'Nidoran_m', ehInimigo: true, ehAliado: false, unrecruitable: false,
    hpAtual: 20, vidaMaxima: 20, nivel: 6, tiposElementais: []
});
let callbackPrompt = null;
window.organizacaoEquipe = {
    promptRecrutamentoEquipe(nome, alvo, callback) { callbackPrompt = callback; }
};

const preso = alvoCheio();
window.listaInimigos = [preso];
window.listaAliados = [a1, a2, a3];
window.baseAliados = [];
Math.random = () => 0;
const resultadoCheio = window.itensChaoManager._tentarRecrutarComApricorn(p, preso, 'apricorn_purple', 'Apricorn Roxo');
Math.random = randomOriginal;
assert(resultadoCheio.drop === false, 'Time cheio: captura bem-sucedida nao devolve o Apricorn');
assert(typeof callbackPrompt === 'function', 'Time cheio: prompt de troca/base foi aberta');
assert(window.listaAliados.length === 3 && !window.listaAliados.includes(preso),
    'Time cheio: recruta entra somente depois da escolha');

callbackPrompt({ acao: 'trocar', indice: 1, alvo: preso });
assert(window.listaAliados.length === 3 && window.listaAliados.includes(preso) && !window.listaAliados.includes(a2),
    'Troca: recruta entra no time e o aliado escolhido sai');
assert(window.baseAliados.length === 1 && window.baseAliados[0] === a2,
    'Troca: substituido vai para a base e nao e excluido');
assert(!window.listaInimigos.includes(preso), 'Troca: recruta sai da lista de inimigos');
assert(organizacaoSalva && organizacaoSalva.aliados.includes(preso)
    && organizacaoSalva.base.includes(a2), 'troca de recruta e gravada no save');

const presoBase = alvoCheio();
window.listaInimigos = [presoBase];
window.listaAliados = [a1, a2, a3];
window.baseAliados = [];
callbackPrompt = null;
Math.random = () => 0;
window.itensChaoManager._tentarRecrutarComApricorn(p, presoBase, 'apricorn_purple', 'Apricorn Roxo');
Math.random = randomOriginal;
assert(typeof callbackPrompt === 'function', 'Time cheio: segunda captura tambem abre o prompt');
callbackPrompt({ acao: 'base', alvo: presoBase });
assert(window.listaAliados.length === 3 && !window.listaAliados.includes(presoBase),
    'Base: time cheio permanece inalterado');
assert(window.baseAliados.length === 1 && window.baseAliados[0] === presoBase,
    'Base: recruta vai para a base');
assert(organizacaoSalva && organizacaoSalva.base.includes(presoBase),
    'recruta mandado para a base e gravado no save, antes de terminar o mapa');
assert(organizacaoSalva && organizacaoSalva.base.some(a => a.nome === 'Rattata')
    && organizacaoSalva.base.some(a => a.nome === 'Pikachu'),
    'a base salva continua com todos os pokemon, nao apenas o recruta');

// ---------- Contrato do roadmap: recrutamento concluido ----------
const roadmap = fs.readFileSync(path.join(ROOT, 'ROADMAP.md'), 'utf8');
const linhasRoadmap = roadmap.split(/\r?\n/);
const linhaRecrutamento = linhasRoadmap.find(l => l.trim().startsWith('| 10 |')) || '';
assert(linhaRecrutamento.includes('Concluído'), 'ROADMAP marca recrutamento como concluido');
const inicioRecrutamento = linhasRoadmap.findIndex(l => l.startsWith('#### 10. Recrutamento'));
assert(inicioRecrutamento >= 0, 'ROADMAP detalha o recrutamento');
const fimRecrutamento = linhasRoadmap.findIndex((l, i) => i > inicioRecrutamento && l.startsWith('#### '));
const detalheRecrutamento = linhasRoadmap.slice(inicioRecrutamento,
    fimRecrutamento > inicioRecrutamento ? fimRecrutamento : undefined).join('\n');
assert(/Apricorn/i.test(detalheRecrutamento), 'detalhamento cita Apricorn como via de captura');
assert(/taxa|JoinRate/i.test(detalheRecrutamento), 'detalhamento cita a taxa de recrutamento canonica');

// ---------- Resumo ----------
const idSet = new Set(dropTable.map(e => e.id));
console.log('\nDrop table:', [...idSet].join(', '));
if (process.exitCode) console.error('\n*** Alguns testes FALHARAM ***');
else console.log('\n*** TODOS OS TESTES DO ITEM 4 PASSARAM ***');
