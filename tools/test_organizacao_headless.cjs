// Teste headless da organizacao de equipe (time ate 4, base ate 10 aliados).
// Uso: node tools/test_organizacao_headless.cjs
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');

const armazenamento = new Map();
global.window = globalThis;
global.localStorage = {
    getItem: (chave) => armazenamento.has(chave) ? armazenamento.get(chave) : null,
    setItem: (chave, valor) => armazenamento.set(chave, String(valor)),
    removeItem: (chave) => armazenamento.delete(chave)
};
window.localStorage = global.localStorage;
global.document = {
    getElementById: () => null,
    createElement: () => ({
        style: { setProperty() {}, removeProperty() {} },
        appendChild() {},
        set textContent(v) { this._texto = String(v); },
        get textContent() { return this._texto || ''; }
    }),
    addEventListener: () => {}
};

function load(arquivo) {
    const codigo = fs.readFileSync(path.join(ROOT, arquivo), 'utf8');
    (0, eval)(codigo + '\n//# sourceURL=' + arquivo);
}

load('src/core/saveSystem.js');
load('src/ui/organizacaoEquipe.js');

let falhas = 0;
function verificar(condicao, mensagem) {
    if (condicao) console.log('[OK] ' + mensagem);
    else { console.error('[FALHA] ' + mensagem); falhas++; }
}

const { regras } = window.organizacaoEquipe;
const dto = (nome) => ({ nome, nivel: 5, hpAtual: 20, vidaMaxima: 20 });

// ---------- 1. Limites ----------
verificar(regras.LIMITE_TIME === 4, 'time ativo com ate 4 membros (lider + 3 aliados)');
verificar(regras.LIMITE_TOTAL_ALIADOS === 10, 'limite total de 10 aliados');
verificar(regras.totalAliados([dto('L'), dto('A'), dto('B'), dto('C')], [dto('D')]) === 4,
    'total conta aliados do time mais base, sem contar o lider');

// ---------- 2. Reordenacao e lideranca ----------
const time = [dto('Lider'), dto('Segundo'), dto('Terceiro')];
verificar(regras.tornarLider(time, 2) && time[0].nome === 'Terceiro' && time[1].nome === 'Lider',
    'tornar lider move o membro para a posicao 0 e preserva a ordem dos demais');
verificar(!regras.tornarLider(time, 0), 'o lider atual nao pode ser promovido de novo');
verificar(regras.moverTime(time, 1, 2) && time[1].nome === 'Segundo' && time[2].nome === 'Lider',
    'reordenar aliados troca posicoes');

// ---------- 3. Time e base ----------
const timeCheio = [dto('Lider'), dto('A'), dto('B'), dto('C')];
const base = [dto('D'), dto('E')];
verificar(!regras.paraTime(timeCheio, base, 0), 'nao puxa da base com o time cheio');
verificar(regras.paraBase(timeCheio, base, 1) && timeCheio.length === 3 && base[0].nome === 'A',
    'mandar para a base remove do time e insere no inicio da base');
verificar(!regras.paraBase(timeCheio, base, 0), 'o lider nao pode ser mandado para a base');
verificar(regras.paraTime(timeCheio, base, 0) && timeCheio.length === 4
    && base.length === 2 && base[0].nome === 'D',
    'puxar da base volta a encher o time');

const timeTotal = [dto('Lider'), dto('A'), dto('B')];
const baseTotal = Array.from({ length: 8 }, (_, i) => dto('B' + i));
verificar(regras.totalAliados(timeTotal, baseTotal) === 10, 'time de 2 aliados mais 8 na base totaliza 10');
verificar(!regras.paraTime(timeTotal, baseTotal, 0), 'nao puxa da base quando o total ja e 10');

// ---------- 4. Save da organizacao ----------
const save = window.saveSystem;
const bruto = {
    saveVersion: 1,
    gameVersion: '20261124_save_v1',
    savedAt: '2026-11-25T00:00:00.000Z',
    motivo: 'teste',
    data: {
        player: dto('Antigo'),
        aliados: [dto('Velho')],
        global: {
            andarAtual: 3, ouro: 777, dungeonId: 'teste',
            inventario: [{ id: 'potion', quantidade: 2 }],
            armazenamento: [], modoAutomatico: false,
            _aliadoInicialCriado: true, mapaDebugSemCriaturas: false
        }
    }
};
armazenamento.set(save.constructor.KEY, JSON.stringify(bruto));
const carregado = save.carregar();
verificar(Array.isArray(carregado.data.baseAliados), 'save antigo e migrado com baseAliados vazia');

const sucesso = save.salvarOrganizacao(
    dto('Novo'), [dto('A'), dto('B'), dto('C'), dto('Ignorado')], [dto('D'), dto('E')]
);
verificar(sucesso === true, 'salvarOrganizacao grava no checkpoint');
const salvo = save.carregar();
verificar(salvo.data.player.nome === 'Novo', 'lider trocado e salvo');
verificar(salvo.data.aliados.length === 3 && salvo.data.aliados.every(a => a.nome !== 'Ignorado'),
    'time salvo com no maximo 3 aliados');
verificar(salvo.data.baseAliados.length === 2 && salvo.data.baseAliados[0].nome === 'D',
    'base salva na ordem escolhida');
verificar(salvo.data.global.ouro === 777 && salvo.data.global.andarAtual === 3
    && salvo.data.global.inventario[0].id === 'potion',
    'progresso da aventura preservado pela organizacao');

// ---------- 5. _coletar inclui a base viva ----------
window.player = { toSaveDTO: () => dto('Novo') };
window.listaAliados = [{ toSaveDTO: () => dto('A'), hpAtual: 20, dead: false }];
window.baseAliados = [dto('D'), { toSaveDTO: () => dto('E'), hpAtual: 20, dead: false }];
save.salvar('teste_coleta');
const coletado = save.carregar();
verificar(coletado.data.baseAliados.length === 2
    && coletado.data.baseAliados[0].nome === 'D'
    && coletado.data.baseAliados[1].nome === 'E',
    '_coletar grava aliados da base tanto como DTO quanto como entidade');

// ---------- 6. Recrutamento de reserva para a base ----------
window.MONSTER_STATS = {
    bulbasaur: { nome: 'Bulbasaur', baseHP: 45, baseAtk: 49, baseDef: 49, baseMAtk: 65, baseMDef: 65, baseSpeed: 45, expTable: 'medium_slow', element1: 'grass', element2: 'poison' },
    mr_mime: { nome: 'Mr Mime', baseHP: 50, baseAtk: 65, baseDef: 65, baseMAtk: 90, baseMDef: 90, baseSpeed: 100, expTable: 'medium_fast', element1: 'psychic', element2: 'fairy' }
};
const reserva = regras.criarDtoAliado('bulbasaur', 5);
verificar(reserva && reserva.nome === 'Bulbasaur' && reserva.nivel === 5,
    'recrutamento cria DTO da especie escolhida');
verificar(reserva.hpAtual === Math.floor((45 + 130) * 5 / 100) + 10,
    'HP da reserva usa a formula canonica de MonsterFormData');
verificar(reserva.taticaId === 'stick_together' && reserva.aliado === true,
    'reserva entra com tatica canonica de aliado');
verificar(regras.criarDtoAliado('mr_mime', 5)?.nome === 'Mr Mime',
    'chave com underscore do dump tambem e aceita');
verificar(regras.criarDtoAliado('EspecieInexistente', 5) === null,
    'especie desconhecida nao cria reserva');

const timeRecruta = [dto('Lider'), dto('A')];
const baseRecruta = [];
verificar(!regras.paraTime(timeRecruta, baseRecruta, 0), 'base vazia nao oferece nenhum membro');
baseRecruta.unshift(reserva);
verificar(regras.paraTime(timeRecruta, baseRecruta, 0) && timeRecruta.length === 3,
    'reserva recrutada pode entrar no time');
verificar(save.salvarOrganizacao(dto('LiderInicial'), [], [reserva])
    && save.carregar().data.baseAliados[0].nome === 'Bulbasaur',
    'primeira partida sem checkpoint salva a reserva recrutada');

if (falhas > 0) {
    console.error('Teste de organizacao falhou: ' + falhas + ' verificacao(oes).');
    process.exitCode = 1;
} else {
    console.log('Teste de organizacao concluido sem falhas.');
}
