# Plano: testes headless do TurnManager

> Spec aprovada: `docs/superpowers/specs/2026-11-27-turnos-testes-design.md`.
> executor: implementação no próprio sessão, com `executing-plans`.

## Convenções

- Repositório de edição: worktree `C:\Users\Derus\.local\share\opencode\worktree\288cf4\held-card-visual`.
- O checkout principal `F:\POMD IDLE` tem trabalho local não commitado e não é tocado durante a implementação.
- Arquivo novo: `tools/test_turnos_headless.cjs`.
- Todo `git add` é nominal (somente o arquivo da tarefa). Sem push.
- Mensagens, comentários e saída em português (Brasil), sem emoji ou símbolo decorativo.

## Task 1: estrutura do teste e stubs

**Objetivo:** carregar `src/turns/turnos.js` em Node sem efeitos colaterais e ter atores sintéticos.

1. Criar `tools/test_turnos_headless.cjs` começando com o mesmo padrão de `tools/test_fase_jogador_equipe_headless.cjs:1-31`:
   - `fs`, `path`, `ROOT = path.join(__dirname, '..')`.
   - `assert(condicao, mensagem)` imprimindo `OK:` ou `FALHOU:` e marcando `process.exitCode = 1`.
   - `global.window = globalThis`, `window.hud = { enviarMensagemLog() {}, atualizarHPDisplay() {} }`.
   - `global.Image` com `complete = true`, `naturalWidth = 16`, `naturalHeight = 16`.
   - `global.requestAnimationFrame = () => {}`, `global.setTimeout = () => 0`, `global.setInterval = () => 0`.
   - `global.document` com `addEventListener`, `getElementById`, `createElement` e `head.appendChild`.
   - Carregar via `(0, eval)(codigo + '\n//# sourceURL=src/turns/turnos.js')`.
2. Definir `criarAtor(id, nome, movementSpeed = 0)` retornando `{ id, nome, gridX: 0, gridY: 0, hpAtual: 20, hp: 20, movementSpeed }`.
3. Definir `const t = window.turnos` e verificar que `TurnManager` expôs `Faction`, `TurnTier`, `canCharacterMoveOnTier`, `getTotalTurnSlots`, `consumirTurnoAtor`, `moveToUsableTurn` e `_finalizarRodadaInterna`. A classe não é exportada; use as constantes via `t.constructor.Faction` e `t.constructor.TurnTier`.
4. Não chamar `resetRound()` nesta tarefa.

**Verificação:** `node --check tools/test_turnos_headless.cjs` e `node tools/test_turnos_headless.cjs` com apenas as asserções de carregamento.

**Commit:** `test: estrutura headless do TurnManager`.

## Task 2: elegibilidade por tier e velocidade

**Objetivo:** travar a tabela `canCharacterMoveOnTier` para -3..+3 e as duas divergências aceitas.

1. Para cada velocidade de -3 a +3, criar um ator com `movementSpeed` correspondente, `turnWait = 0` e `turnUsed = false`; chamar `t.canCharacterMoveOnTier(ator, tier)` para os seis tiers e comparar com a tabela local:
   - `TIER_0`: verdadeiro para -1, 0 e +1; para -2 e -3 depende de `turnWait <= 0`; para +2 e +3 é verdadeiro.
   - `TIER_1_4` e `TIER_3_4`: somente +3.
   - `TIER_1_3` e `TIER_2_3`: somente +2.
   - `TIER_1_2`: somente +3 (decisão local; o canônico também aceitaria +1).
2. Escrever asserção explícita e nomeada para as duas divergências:
   - `velocidade -1 age no TIER_0 com turnWait positivo`.
   - `velocidade +1 nao ganha turno extra no TIER_1_2`.
3. Usar ator com `turnWait = 2` no teste do -1 para provar que a condição local ignora a espera na faixa neutra.
4. Incluir um ator com `dead = true` e conferir que nenhum tier o aprova.

**Verificação:** executar o arquivo; todas as asserções desta tarefa devem passar sem mudar `turnos.js`.

**Commit:** `test: cobre elegibilidade por tier do TurnManager`.

## Task 3: slots, consumo de turno e espera

**Objetivo:** travar `getEligibleTierList`, `getTotalTurnSlots`, `canActorTakeAnotherTurnThisRound`, `isEligibleToMove` e a fórmula de `consumirTurnoAtor`.

1. Conferir slots: velocidade 0 e -1 têm 1 slot; +1 tem 1 slot; +2 tem 3 slots (TIER_0, TIER_1_3, TIER_2_3); +3 tem 4 slots (TIER_0, TIER_1_4, TIER_1_2, TIER_3_4); -2 e -3 com `turnWait = 0` têm 1 slot.
2. Para ator com +3, chamar `consumirTurnoAtor` três vezes com `{ action: true, walked: false }` e verificar que `canActorTakeAnotherTurnThisRound` passa de `true` para `false` quando `_turnsActedThisRound` chega a 3. O quarto slot do início do round desaparece após a primeira ação porque o TIER_0 local depende de `turnWait <= 0`;veja o ledger do plano (`Task 3: Ruling`) — divergência observada, pendente de decisão do dono do jogo.
3. Conferir a fórmula em `turnos.js:274` com dois casos:
   - `consumirTurnoAtor(ator, { action: true, walked: false })` -> `turnWait === 1` e `turnUsed === true`.
   - `consumirTurnoAtor(atorVelocidade2, { action: true, walked: true })` -> `turnWait === -1` e `turnUsed === true`.
4. Conferir `consumirTurnoAtor(ator, { action: false })` -> `turnUsed === false`, `turnWait` e `_turnsActedThisRound` inalterados.
5. Conferir `isEligibleToMove` com `turnUsed = true` -> `false`, e com o ator elegível no tier atual -> `true`.

**Verificação:** executar o arquivo; nenhuma asserção pode depender de ordem de execução entre grupos.

**Commit:** `test: cobre slots e consumo de turno`.

## Task 4: avanço de facção, tier e regeneração da fila

**Objetivo:** travar a progressão `_advanceOrderPastCurrentFactionTier` e o filtro de `regenerateTurnMap`.

1. Configurar `window.player`, `window.listaAliados` e `window.listaInimigos` com atores sintéticos; `window.jogoIniciado = true`, `window.controlarEquipe = false`, `window.engineControles = { indiceAlvoMira: null }`.
2. Sempre definir `currentOrder` explicitamente antes de cada chamada a `_advanceOrderPastCurrentFactionTier`; verificar a sequência:
   - `PLAYER/TIER_0` -> `FRIEND/TIER_0` com retorno `"faction"`.
   - `FRIEND/TIER_0` -> `FOE/TIER_0` com retorno `"faction"`.
   - `FOE/TIER_0` -> `PLAYER/TIER_1_4` com retorno `"tier"`.
   - `FOE/TIER_3_4` -> `"round_end"` sem mutar `currentOrder`.
3. Com `window.controlarEquipe = true` no snapshot (`t._equipeNaRodada = true`), verificar que `PLAYER` avança direto para `FOE`, sem passar por `FRIEND`.
4. Para `regenerateTurnMap`, montar quatro atores: um morto, um com `turnUsed = true`, um elegível e um inelegível no tier; chamar o método no `FOE/TIER_0` e conferir que apenas o elegível entra em `turnState.turnToChar`.
5. Conferir estabilidade: dois inimigos com `_ordemSpawnTurno` 1 e 2 devem permanecer nessa ordem após duas chamadas a `regenerateTurnMap()`.

**Verificação:** executar o arquivo; conferir que a fila não contém atores inelegíveis.

**Commit:** `test: cobre avanco de facao e regeneracao da fila`.

## Task 5: moveToUsableTurn e fim de rodada com stubs

**Objetivo:** exercitar o ciclo sem animações e confirmar o tick de fim de rodada.

1. Preencher stubs antes de chamar os métodos:
   - `window.statusEngine = { tickFimDaRodada(ator) { ator._ticks = (ator._ticks || 0) + 1; } }`.
   - `window.mapStatus = { tickAlvo(ator) { ator._mapTicks = (ator._mapTicks || 0) + 1; } }`.
   - `window.statStageEngine = { obterEstagio() { return 0; }, tickVelocidade() {}, aplicarEstagio() {} }`.
   - `window.regen = { aplicarRegeneracaoRodada() {} }`, `window.shopSystem = { tickFimRodada() {} }`, `window.respawnInimigos = { verificarReposicao() {} }`.
   - `window.heroiHP = 20` para o jogador sintético.
   - Não definir `window.abilities`, `window.skillLogicEngine` nem `window.skillLogic`: o código já protege essas ausências.
2. Chamar `t.moveToUsableTurn(64)` com o jogador como único ator elegível no TIER_0 e verificar que retorna o jogador e que `turnState.currentOrder` permanece `PLAYER/TIER_0`.
3. Chamar `t._finalizarRodadaInterna()` e verificar:
   - cada ator vivo recebeu exatamente um `tickFimDaRodada` e um `tickAlvo`;
   - `numeroRodada` avançou de 1 para 2;
   - `currentOrder` voltou para `PLAYER/TIER_0`;
   - `turnUsed` e `_turnsActedThisRound` foram zerados para todos os atores vivos.
4. Conferir `obterResumoTurno()` depois do reset: `resumo.rodada === 2`, `resumo.order.turnTier === t.constructor.TurnTier.TIER_0` e `resumo.order.faction === t.constructor.Faction.PLAYER` (campos exatos em `turnos.js:160-179`).
5. Não testar watchdogs, animações, timeouts reais nem `processNext()` assíncrono.

**Verificação:** executar o arquivo; `node --check` limpo.

**Commit:** `test: cobre ciclo e fim de rodada do TurnManager`.

## Task 6: validação final e integração

1. Rodar `node --check tools/test_turnos_headless.cjs`.
2. Rodar `node tools/test_turnos_headless.cjs` e conferir que todas as asserções passam.
3. Rodar a suíte completa: todos os `tools/test_*.js` e `tools/test_*.cjs`. Resultado esperado: 20 verdes e 1 vermelho, apenas `test_temas.js` (falha de linha de base autorizada pelo dono do jogo).
4. Atualizar `CHANGELOG.md` com uma entrada curta em `Nao Lancado`, sem emoji, informando o arquivo novo e o que ele cobre. Fazer `git add` nominal de `CHANGELOG.md` e commitar com mensagem `test: adiciona suite headless do TurnManager`.
5. Perguntar ao dono do jogo se ele consegue testar no navegador. Como a mudança é só arquivo de teste, não há tag de cache-busting a atualizar; se ele não puder testar, informar que a validação headless e a suíte já foram executadas.
6. Perguntar antes de mesclar em `main`; se autorizado, fazer `git checkout main` no checkout principal e `git merge --ff-only held-card-visual`, sem push.

**Verificação final:** `git status --short` mostra apenas os arquivos já conhecidos como não rastreados/modificados pelo usuário; `git log --oneline -1` mostra o commit do teste.
