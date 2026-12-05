// Teste headless da percepcao canonica da IA (plano A3).
// Fontes canonicas:
// - third_party/PMDC/RogueEssence/RogueEssence/Dungeon/Characters/Character.cs
//   (GetCharSight/GetCharSightRadius/GetSeenCharacters/CanSeeCharacter)
// - third_party/PMDC/PMDC/Dungeon/GameEffects/RefreshEvent.cs
//   (SetSightEvent/SeeCharsEvent/SeeItemsEvent/SeeTrapsEvent)
// - third_party/PMDOSetup/PMDO/Data/MapStatus/scanner.json e monster_mansion.json
// - third_party/PMDOSetup/PMDO/Data/Item/held_x_ray_specs.json
// Uso: node tools/test_ai_percepcao_headless.cjs
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');

let falhas = 0;
const ok = (condicao, mensagem) => {
    if (condicao) console.log('OK: ' + mensagem);
    else { console.error('FALHOU: ' + mensagem); falhas++; }
};

global.window = globalThis;
window.hud = { enviarMensagemLog() {} };
global.Image = class {
    constructor() { this.complete = true; this.naturalWidth = 16; this.naturalHeight = 16; }
    set src(v) { this._src = v; }
    get src() { return this._src; }
};
global.document = {
    addEventListener() {},
    getElementById() { return null; },
    createElement() { return { style: {}, getContext() { return {}; } }; },
    head: { appendChild() {} }
};

for (const rel of ['src/world/visao.js', 'src/entities/aiFlags.js', 'src/entities/pokemonai.js']) {
    (0, eval)(fs.readFileSync(path.join(ROOT, rel), 'utf8') + '\n//# sourceURL=' + rel);
}

const V = window.visao;
const SIGHT = V.SIGHT;

// Mapa 7x7 com parede na coluna x=3 (y=0..4): bloqueia a visao entre (0,0) e (6,0).
const mapaComParede = {
    colunasGrid: 7,
    linhasGrid: 7,
    isChao(x, y) {
        if (x < 0 || y < 0 || x >= 7 || y >= 7) return false;
        return !(x === 3 && y <= 4);
    }
};
const mapaAberto = {
    colunasGrid: 7,
    linhasGrid: 7,
    isChao(x, y) { return x >= 0 && y >= 0 && x < 7 && y < 7; }
};

const criarAtor = (x, y, extra) => Object.assign({
    gridX: x, gridY: y, hpAtual: 10, obterVidaMaxima() { return 10; }
}, extra || {});
const criarFoe = (x, y, extra) => criarAtor(x, y, Object.assign({ ehInimigo: true }, extra || {}));

// --- 1. CharSight Dark: parede bloqueia a visao ---------------------------
window.dungeon = mapaComParede;
window.listaInimigos = [];
V.definirVisao({ charSight: SIGHT.DARK, charSightRadius: -1, tileSight: SIGHT.CLEAR });
{
    const a = criarAtor(0, 0);
    const longe = criarFoe(6, 0);
    const perto = criarFoe(2, 0);
    ok(V.podeVer(a, longe, 'char') === false,
        'CharSight Dark: parede bloqueia personagem do outro lado');
    ok(V.podeVer(a, perto, 'char') === true,
        'CharSight Dark: personagem antes da parede e visto');
}

// --- 2. SeeChars do X-Ray Specs (item equipado) ---------------------------
{
    const a = criarAtor(0, 0);
    const longe = criarFoe(6, 0);
    a.equipadoItem = { id: 'held_x_ray_specs' };
    window.HELD_ITEMS_PMDO = {
        held_x_ray_specs: {
            eventsByHook: {
                OnRefresh: [
                    { $type: 'PMDC.Dungeon.SetSightEvent, PMDC', CharSight: true, Sight: 0 },
                    { $type: 'PMDC.Dungeon.SeeCharsEvent, PMDC' }
                ]
            }
        }
    };
    ok(V.podeVer(a, longe, 'char') === true,
        'SeeChars do X-Ray Specs revela personagens atraves da parede');
    a.equipadoItem = null;
    ok(V.podeVer(a, longe, 'char') === false,
        'Sem o X-Ray Specs a visao volta a ser bloqueada');
}

// --- 3. SeeChars do MapStatus Scanner (somente Faction.Player) ------------
{
    const a = criarAtor(0, 0);
    const longe = criarFoe(6, 0);
    const inimigo = criarFoe(6, 0);
    window.listaInimigos = [inimigo];
    window.mapStatus = { id: 'scanner' };
    ok(V.podeVer(a, longe, 'char') === true,
        'Scanner revela personagens para a faccao do jogador');
    ok(V.podeVer(inimigo, a, 'char') === false,
        'Scanner (FactionRefresh Player) nao revela personagens para inimigos');
    window.mapStatus = { id: 'monster_mansion' };
    ok(V.podeVer(inimigo, a, 'char') === true,
        'Monster Mansion (SeeChars sem filtro de faccao) vale para inimigos');
    window.mapStatus = null;
    window.listaInimigos = [];
}

// --- 4. Modos Murky, Blind e raio limitado --------------------------------
window.dungeon = mapaAberto;
{
    const a = criarAtor(0, 0);
    const adjacente = criarFoe(1, 1);
    const distante = criarFoe(2, 0);
    V.definirVisao({ charSight: SIGHT.MURKY });
    ok(V.podeVer(a, adjacente, 'char') === true,
        'CharSight Murky: vizinho 3x3 e visto');
    ok(V.podeVer(a, distante, 'char') === false,
        'CharSight Murky: fora do 3x3 nao e visto');

    V.definirVisao({ charSight: SIGHT.BLIND });
    ok(V.podeVer(a, a, 'char') === true, 'CharSight Blind: o proprio tile e visto');
    ok(V.podeVer(a, criarFoe(1, 0), 'char') === false,
        'CharSight Blind: tile vizinho nao e visto');

    V.definirVisao({ charSight: SIGHT.DARK, charSightRadius: 1 });
    ok(V.podeVer(a, criarFoe(1, 0), 'char') === true,
        'CharSight Dark com raio 1: alvo dentro do raio');
    ok(V.podeVer(a, criarFoe(3, 0), 'char') === false,
        'CharSight Dark com raio 1: alvo fora do raio');
}

// --- 5. A selecao de alvo da IA respeita o CharSight ----------------------
{
    window.dungeon = mapaComParede;
    const ator = criarFoe(0, 0, { flags: 0, equipadas: [] });
    const player = criarAtor(6, 0, { hpAtual: 10, obterVidaMaxima() { return 10; } });
    window.player = player;
    window.listaAliados = [];
    window.listaInimigos = [ator];
    window.heroiHP = 100;
    const motor = new window.PokemonAI(player);
    ok(motor.obterAlvosAceitaveis(ator).includes(player) === false,
        'IA nao mira o jogador atraves da parede no escuro');
    ator.equipadoItem = { id: 'held_x_ray_specs' };
    ok(motor.obterAlvosAceitaveis(ator).includes(player) === true,
        'IA com X-Ray Specs mira o jogador atraves da parede');
    ator.equipadoItem = null;
    window.listaInimigos = [];
}

// --- 6. targetLoc: memoria do ultimo local visto (AttackFoesPlan) ---------
{
    const AIChoiceEngineBkp = window.AIChoiceEngine;
    const visaoBkp = window.visao;
    let veAlvo = true;
    let ultimoAlvoPasso = null;
    let ultimoOptsCaminho = null;
    window.visao = { podeVer() { return veAlvo; }, reiniciar() {}, definirVisao() {} };
    window.dungeon = mapaAberto;
    window.AIChoiceEngine = {
        escolher() { return null; },
        hasOffensivePotential() { return false; },
        canAttackTarget() { return false; },
        choiceEhStatusSemDano() { return false; }
    };
    window.skillDataBank = { obterFichaTecnica() { return null; } };
    const ai = {
        distanciaChebyshev(x1, y1, x2, y2) { return Math.max(Math.abs(x1 - x2), Math.abs(y1 - y2)); },
        calcularProximoPasso(ator, alvo) {
            ultimoAlvoPasso = alvo;
            ultimoOptsCaminho = arguments[4] || null;
            return { x: ator.gridX + 1, y: ator.gridY, dx: 1, dy: 0 };
        }
    };
    const ator = criarFoe(0, 0, { equipadas: [] });
    const alvo = criarAtor(4, 0);
    const plano = new window.AttackFoesPlan({ attackPattern: 2, flags: 0 });

    plano.executar(ator, alvo, ai);
    ok(ator._lastSeenTargetLoc && ator._lastSeenTargetLoc.x === 4 && ator._lastSeenTargetLoc.y === 0,
        'AttackFoesPlan memoriza o local do alvo enquanto o ve');
    ok(ultimoOptsCaminho && ultimoOptsCaminho.respectPeers === true,
        'Fase de acao: AttackFoesPlan respeita pares (respectPeers=true)');
    plano.executar(ator, alvo, ai, { preThink: true });
    ok(ultimoOptsCaminho && ultimoOptsCaminho.respectPeers === false,
        'PreThink: AttackFoesPlan ignora pares (respectPeers=false, GetPaths do PMDO)');

    veAlvo = false;
    const acao = plano.executar(ator, alvo, ai);
    ok(acao && acao.tipo === 'MOVE'
        && ultimoAlvoPasso && ultimoAlvoPasso.gridX === 4 && ultimoAlvoPasso.gridY === 0,
        'Sem visao, AttackFoesPlan caminha ate o ultimo local visto (targetLoc)');

    ator.gridX = 4; ator.gridY = 0;
    const acabou = plano.executar(ator, alvo, ai);
    ok(acabou === null && ator._lastSeenTargetLoc === null,
        'Ao chegar no targetLoc a memoria e limpa e o plano cai para o Explore');

    window.visao = visaoBkp;
    window.AIChoiceEngine = AIChoiceEngineBkp;
}

// --- 7. blocked-by-char: ocupante bloqueia o passo e o A* contorna --------
{
    const ator = criarAtor(0, 0);
    const ocupante = criarFoe(1, 0);
    window.dungeon = Object.assign({}, mapaAberto, {
        obterAtorEm(x, y, ignorar) {
            return (ocupante !== ignorar && ocupante.gridX === x && ocupante.gridY === y) ? ocupante : null;
        },
        verificarChaoCaminhavel(x, y, ignorar) {
            return !this.obterAtorEm(x, y, ignorar);
        }
    });
    const motor = new window.PokemonAI(null);
    ok(motor.podePisarTileIA(1, 0, ator) === false,
        'Tile ocupado por personagem nao e caminhavel (BlockedByChar)');
    const caminho = motor.buscarCaminhoBFS(0, 0, [{ x: 2, y: 0 }], ator);
    ok(Array.isArray(caminho) && caminho.length > 0 && !(caminho[0].x === 1 && caminho[0].y === 0),
        'A* respeita pares: primeiro passo contorna o ocupante');
    ok(Array.isArray(caminho) && caminho[caminho.length - 1].x === 2 && caminho[caminho.length - 1].y === 0,
        'A* contorna o ocupante e alcanca o destino');

    // GetPathsPermissive (AIPlan.cs): grafo ignora personagens; so paredes e
    // restricoes de mobilidade bloqueiam. Usado no preThink e na exploracao.
    const caminhoPermissivo = motor.buscarCaminhoBFS(0, 0, [{ x: 2, y: 0 }], ator, null,
        { respectPeers: false });
    ok(Array.isArray(caminhoPermissivo) && caminhoPermissivo.length === 2
        && caminhoPermissivo[0].x === 1 && caminhoPermissivo[0].y === 0,
        'A* permissivo atravessa o tile do par (respectPeers=false)');
}

console.log(falhas === 0
    ? 'Percepcao canonica da IA OK.'
    : falhas + ' falha(s) na percepcao canonica da IA.');
process.exitCode = falhas ? 1 : 0;
