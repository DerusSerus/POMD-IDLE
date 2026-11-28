# Canonicidade restante de turnos e estados - Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Alinhar ao PMDO/RogueEssence as nove divergencias e lacunas registradas no CHANGELOG em 27/11/2026, mais a terceira divergencia de Velocidade, com testes headless por regra.

**Architecture:** O trabalho e uma sequencia de oito fatias. A primeira reordena o fim de rodada no `TurnManager`, que e o ponto comum a todas as outras. Depois vem a fila de ataques futuros, o sinal de preservacao de turno, a velocidade efetiva em `SpeedPowerEvent`, os contadores de status, a fome, os hooks de habilidades e o contador persistido. Cada fatia tem teste proprio e um commit; nenhuma reescreve o motor inteiro.

**Tech Stack:** JavaScript ES6 em `src/`, testes headless Node com `global.window = globalThis` e `eval` dos modulos reais, Git local em `F:\POMD IDLE`.

**Spec:** `docs/superpowers/specs/2026-11-27-canonicidade-turnos-estados-design.md`

## Global Constraints

- Toda regra JavaScript deve ser conferida antes no C# ou JSON canonico em `F:\POMD IDLE\third_party\`, conforme `.gemini/rules/pmd-rules.md`.
- A fonte canonica nao existe no worktree do OpenCode; editar sempre em `F:\POMD IDLE\`.
- Testes headless imprimem somente `OK: mensagem` ou `FALHOU: mensagem` e definem `process.exitCode = 1` em caso de falha.
- Nenhum teste depende de ordem entre grupos; stubs sao instalados antes de carregar os modulos.
- Textos, comentarios e documentacao em PT-BR, sem emojis ou simbolos decorativos.
- `git add` sempre nominal; nunca `git add .` nem `git add -A` no checkout principal, que tem milhares de arquivos locais.
- Sem push. Integracao em `main` so com decisao explicita do dono do jogo.
- Cache-busting em `jogo.html` apenas nas tags de script alteradas.
- Linha de base da suite: 20 arquivos verdes e `tools/test_temas.js` vermelho por `SyntaxError` preexistente em `:358`.

## Review Focus

- Ator com `dead = true` e `estaMorrendo = false` no fim de rodada: nao pode receber ticks; teste em Task 1, grupo de filtro de atores.
- `turnWait` de ator lento durante os ticks de fim de rodada: nao pode ser decrementado antes dos eventos; teste em Task 1, grupo de ordem do reset.
- Ataque futuro com alvo que morre antes do turno seguinte: nao pode executar duas vezes nem contra ator morto; teste em Task 2, grupo de guarda anti-duplicata.
- `ctx.cancelado` versus `ctx.preservarTurno`: cancelar uma skill nao pode preservar turno, e preservar nao pode abortar AfterActions; teste em Task 3, grupo de separacao de sinais.
- Barriga em saves antigos com apenas `barriga` ou apenas `belly`: as duas leituras devem convergir sem perder valor; teste em Task 6, grupo de alias.
- Checkpoint antigo sem `totalTurns`: deve carregar com `totalTurns = 0` sem corromper o save; teste em Task 8, grupo de migracao.

---

### Task 1: Nucleo do ciclo elegivel e ordem de fim de rodada

**Files:**
- Modify: `src/turns/turnos.js:213-237` (TIER_0), `:1096-1161` (fim de rodada), novo metodo `_resetOrderForMapTurnEnd()` perto de `:377`
- Test: `tools/test_turnos_headless.cjs:76-100,128-145,274-300`

**Interfaces:**
- Consumes: `TurnManager.TurnTier`, `TurnManager.Faction`, `getMovementSpeed(ator)`, `_resetActorsForRoundStart()`, `resetRound()`.
- Produces: `TurnManager._resetOrderForMapTurnEnd()` -> `void`, sem retorno; zera `turnState.currentOrder` para PLAYER/TIER_0/indice 0, `turnState.turnToChar = []` e `_turnMapKey = null`, sem tocar em `turnUsed`, `_turnsActedThisRound` ou `turnWait`. `numeroRodada` passa a incrementar depois dos ticks e antes de `resetRound()`.

- [ ] **Step 1: Escrever o teste que falha**

Em `tools/test_turnos_headless.cjs`, substituir as tres asserções da divergencia pendente em `:138-145` por:

```js
assert(t.canCharacterMoveOnTier(rapido, TurnTier.TIER_0) === true,
    'apos agir sem andar, velocidade +3 continua elegivel no TIER_0');
assert(t.getTotalTurnSlots(rapido) === 4,
    'velocidade +3 mantem quatro slots apos a primeira acao');
assert(t.canActorTakeAnotherTurnThisRound(rapido) === false,
    'velocidade +3 esgota os slots apos tres acoes');
const lentoCanonico = criarAtor('lentoCanonico', 'Lento canonico', -2);
lentoCanonico.turnWait = 2;
assert(t.canCharacterMoveOnTier(lentoCanonico, TurnTier.TIER_0) === false,
    'velocidade -2 com turnWait 2 perde o TIER_0');
```

Localizar o ator `mortoTick` existente no grupo do ciclo em `:277-283` e trocar seu estado para `dead = true` e `estaMorrendo = false`. No mesmo grupo, substituir temporariamente `window.statStageEngine.tickVelocidade` por um stub que registra o valor de `turnWait` visto no tick em `ator._turnWaitNoTick` e restaura o stub original apos as asserções. Acrescentar asserções:

```js
assert(mortoTick._ticksFimRodada === undefined,
    'ator com dead nao recebe tick de fim de rodada');
assert(heroiRodada._turnWaitNoTick === 1,
    'tick de fim de rodada ve o turnWait anterior ao reset');
assert(typeof t._resetOrderForMapTurnEnd === 'function',
    'TurnManager expoe _resetOrderForMapTurnEnd');
```

- [ ] **Step 2: Rodar o teste e confirmar a falha**

Run: `node tools/test_turnos_headless.cjs`
Expected: `FALHOU` nas tres asserções de +3, em `mortoTick._ticksFimRodada`, em `_turnWaitNoTick` e na existencia de `_resetOrderForMapTurnEnd`. `process.exitCode = 1`.

- [ ] **Step 3: Ajustar TIER_0 e a ordem de fim de rodada**

Em `turnos.js:219-225`, trocar a regra do TIER_0 por `if (speed >= -1) return true; return (Number(ator.turnWait) || 0) <= 0;` e atualizar o comentario para registrar que o canonico em `TurnState.cs:141` e `MovementSpeed >= 0 || TurnWait <= 0`, com a divergencia aceita estendendo o limite para `-1`. Manter as duas divergencias aceitas dos testes intactas.

Adicionar `_resetOrderForMapTurnEnd()` com o corpo descrito em Interfaces. No inicio de `_finalizarRodadaInterna()`, chama-lo antes de qualquer tick. Manter `numeroRodada++` e `resetRound()` na ordem atual (ticks, contador, reset), que passa a coincidir com `DSceneZone.cs:920-922` porque a limpeza da fila agora acontece no inicio.

No loop de atores de `:1100-1124`, trocar o filtro `ator.estaMorrendo` por `ator.estaMorrendo || ator.dead`. No bloco de habilidades de `:1130`, aplicar o mesmo filtro.

- [ ] **Step 4: Rodar o teste e confirmar a passagem**

Run: `node tools/test_turnos_headless.cjs`
Expected: todas as asserções `OK`, sem `FALHOU` e `process.exitCode = 0`.

- [ ] **Step 5: Commit**

```bash
git add src/turns/turnos.js tools/test_turnos_headless.cjs
git commit -m "fix: alinha TIER_0, filtro de mortos e ordem de fim de rodada"
```

---

### Task 2: Fila de FutureAttackEvent

**Files:**
- Create: `src/combat/futureAttacks.js`
- Modify: `src/combat/battleEventHandlers.js:2130-2134` (handler), `jogo.html` (tag do novo modulo e cache-busting de `battleEventHandlers.js`)
- Test: `tools/test_future_attack_headless.cjs`

**Interfaces:**
- Consumes: `ctx.dano` ou `ctx.danoTotal` congelado no agendamento, `ctx.atacante`, `ctx.alvo`, `ctx.skillId`, `window.turnos.numeroRodada`.
- Produces: `window.futureAttacks` com `agendar(ctx, ev)` -> entrada, `processarInicioDeTurno(ator)` -> `void`, `limpar()` -> `void`, `listarPendentes()` -> array. Cada entrada tem `{ alvo, atacante, dano, skillId, rodadaExecucao, executado }`. O dano e aplicado por `alvo._setHP` quando disponivel, senão por `alvo.hpAtual = Math.max(0, hp - dano)`; mensagem via `window.hud.enviarMensagemLog`.

- [ ] **Step 1: Escrever o teste que falha**

Criar `tools/test_future_attack_headless.cjs` com o mesmo bootstrap de `tools/test_turnos_headless.cjs`: `global.window = globalThis`, stubs de `hud`, `Image`, `requestAnimationFrame`, `setTimeout`, `setInterval` e `document`. Carregar `src/combat/futureAttacks.js` com `(0, eval)`. Acrescentar asserções:

```js
assert(!!window.futureAttacks, 'o modulo de ataques futuros carregou');
assert(typeof window.futureAttacks.agendar === 'function'
    && typeof window.futureAttacks.processarInicioDeTurno === 'function'
    && typeof window.futureAttacks.listarPendentes === 'function',
    'a API de ataques futuros esta completa');
const atacante = { nome: 'Atacante' };
const alvo = { nome: 'Alvo', hpAtual: 40, _setHP(v) { this.hpAtual = v; } };
window.turnos = { numeroRodada: 5 };
const entrada = window.futureAttacks.agendar({ atacante, alvo, dano: 12, skillId: 248 }, {});
assert(entrada.rodadaExecucao === 6 && entrada.dano === 12,
    'o agendamento congela dano e executa na rodada seguinte');
window.futureAttacks.processarInicioDeTurno(alvo);
assert(alvo.hpAtual === 28, 'o ataque futuro causa o dano congelado no inicio do turno');
window.futureAttacks.processarInicioDeTurno(alvo);
assert(alvo.hpAtual === 28, 'o ataque futuro nao executa duas vezes');
const morto = { nome: 'Morto', hpAtual: 8, dead: true, _setHP(v) { this.hpAtual = v; } };
window.futureAttacks.agendar({ atacante, alvo: morto, dano: 20, skillId: 248 }, {});
window.futureAttacks.processarInicioDeTurno(morto);
assert(morto.hpAtual === 8, 'alvo morto nao recebe o ataque futuro');
window.futureAttacks.limpar();
assert(window.futureAttacks.listarPendentes().length === 0, 'limpar remove a fila');
```

- [ ] **Step 2: Rodar o teste e confirmar a falha**

Run: `node tools/test_future_attack_headless.cjs`
Expected: `FALHOU` em `o modulo de ataques futuros carregou` e nas demais, por modulo inexistente.

- [ ] **Step 3: Implementar o modulo e ligar ao handler**

Criar `src/combat/futureAttacks.js` seguindo o padrao de exportacao global dos modulos em `src/combat/`. `agendar` deve ignorar ctx sem `alvo` ou sem dano positivo e devolver `null` nesses casos. `processarInicioDeTurno(ator)` executa somente entradas com `alvo === ator`, `rodadaExecucao <= window.turnos.numeroRodada` e `executado === false`, marcando `executado = true` antes de aplicar o dano.

Em `battleEventHandlers.js:2130-2134`, trocar o noop por: chamar `window.futureAttacks.agendar(ctx, ev)` quando disponivel e devolver `{ ok: true, agendado: !!entrada }`; manter `ctx.futureAttackPendente` para compatibilidade com chamadores antigos.

Em `src/turns/turnos.js`, dentro de `moveToUsableTurn`, logo antes de `return ator` em `:471-473`, chamar `window.futureAttacks.processarInicioDeTurno(ator)` e, se o ator ficar `dead` ou `estaMorrendo`, incrementar `turnIndex` e continuar o loop em vez de devolve-lo.

Em `jogo.html`, adicionar a tag de `src/combat/futureAttacks.js?v=20261127_canonicidade_v1` antes de `battleEventHandlers.js` e atualizar o sufixo deste para a mesma versao.

- [ ] **Step 4: Rodar o teste e confirmar a passagem**

Run: `node tools/test_future_attack_headless.cjs`
Expected: todas as asserções `OK`.

- [ ] **Step 5: Commit**

```bash
git add src/combat/futureAttacks.js src/combat/battleEventHandlers.js src/turns/turnos.js jogo.html tools/test_future_attack_headless.cjs
git commit -m "feat: executa FutureAttackEvent no turno seguinte"
```

---

### Task 3: PreserveTurnEvent e sinal de TurnCancel

**Files:**
- Modify: `src/combat/battleEventDispatcher.js:64-98,128-156` (ctx e propagacao), `src/combat/battleEventHandlers.js` (dois handlers novos), `src/turns/turnos.js:267-277,551-584`
- Test: `tools/test_preserve_turn_headless.cjs`

**Interfaces:**
- Consumes: `criarContexto(base)`, `despacharFase(fase, ctxBase)`, `TurnManager.consumirTurnoAtor(ator, opts)`, `registrarAcaoJogador(atacou, opts)`.
- Produces: `ctx.preservarTurno` booleano em todo contexto criado; handlers `PMDC.Dungeon.PreserveTurnEvent` e `PMDC.Dungeon.TurnCancel` que definem `ctx.preservarTurno = true` e devolvem `{ ok: true }`. `consumirTurnoAtor` trata `opts.action === false` sem incrementar `_turnsActedThisRound` e sem alterar `turnWait`. `registrarAcaoJogador` trata `opts.preservarTurno === true` como `actionConsumes = false`.

- [ ] **Step 1: Escrever o teste que falha**

Criar `tools/test_preserve_turn_headless.cjs` com o bootstrap de `tools/test_turnos_headless.cjs`, carregando `src/combat/battleEventDispatcher.js`, `src/combat/battleEventHandlers.js` e `src/turns/turnos.js` nessa ordem. Acrescentar asserções:

```js
const ctx = window.battleEventDispatcher.criarContexto({ atacante: {}, alvo: {} });
assert(ctx.preservarTurno === false, 'contexto nasce sem preservacao de turno');
const r = window.battleEventDispatcher.despacharFase('OnActions', {
    ficha: { battle: { events: { OnActions: [{ $type: 'PMDC.Dungeon.PreserveTurnEvent, PMDC' }] } } },
    atacante: {}, alvo: {}
});
assert(r.ctx.preservarTurno === true, 'PreserveTurnEvent marca o contexto');
const ator = { nome: 'Preservado', turnUsed: true, turnWait: 1, _turnsActedThisRound: 2 };
window.turnos.consumirTurnoAtor(ator, { action: false });
assert(ator.turnUsed === false && ator.turnWait === 1 && ator._turnsActedThisRound === 2,
    'preservar turno nao conta acao e nao altera espera');
```

Acrescentar um caso com `ctx.cancelado = true` e sem `PreserveTurnEvent`, verificando que `ctx.preservarTurno` continua `false`.

- [ ] **Step 2: Rodar o teste e confirmar a falha**

Run: `node tools/test_preserve_turn_headless.cjs`
Expected: `FALHOU` em `contexto nasce sem preservacao de turno` e nas asserções seguintes.

- [ ] **Step 3: Implementar o sinal e os handlers**

Em `battleEventDispatcher.js:93`, acrescentar `preservarTurno: !!b.preservarTurno` ao contexto. Em `despacharEvento`, depois de `const ret = h(ctx, ev, meta);`, copiar `ret && ret.preservarTurno` para `ctx.preservarTurno` quando o handler devolver o sinal. Nao confundir com `ctx.cancelado`.

Em `battleEventHandlers.js`, registrar os dois novos handlers ao lado dos noops existentes, ambos devolvendo `{ ok: true, preservarTurno: true }`.

Em `turnos.js:267-277`, o ramo `action === false` ja nao incrementa contadores; garantir que `ator.turnUsed` seja definido como `false` nesse ramo (hoje `!!action` ja faz isso, portanto apenas confirmar e documentar com comentario). Em `registrarAcaoJogador`, calcular `actionConsumes` como `false` quando `opts.preservarTurno === true`, antes da verificacao de `opts.action`.

- [ ] **Step 4: Rodar o teste e confirmar a passagem**

Run: `node tools/test_preserve_turn_headless.cjs`
Expected: todas as asserções `OK`, inclusive a separacao entre cancelamento e preservacao.

- [ ] **Step 5: Commit**

```bash
git add src/combat/battleEventDispatcher.js src/combat/battleEventHandlers.js src/turns/turnos.js tools/test_preserve_turn_headless.cjs
git commit -m "feat: adiciona PreserveTurnEvent e sinal de TurnCancel"
```

---

### Task 4: Velocidade efetiva em SpeedPowerEvent

**Files:**
- Modify: `src/combat/battleEventHandlers.js:1869-1877`
- Test: `tools/test_speed_power_headless.cjs`

**Interfaces:**
- Consumes: `window.turnos.getMovementSpeed(ator)`, `definirBasePower(ctx, valor)`, `basePowerAtual(ctx)`.
- Produces: handler `PMDC.Dungeon.SpeedPowerEvent` usando `diff = getMovementSpeed(user) - getMovementSpeed(target)`, com `Reverse` invertendo o sinal e `basePower` minimo 1.

- [ ] **Step 1: Escrever o teste que falha**

Criar `tools/test_speed_power_headless.cjs` com bootstrap que carrega `battleEventDispatcher.js` e `battleEventHandlers.js`, define um stub de `window.turnos.getMovementSpeed` que devolve valores configuraveis e um `ctx` com `atacante`, `alvo`, `ficha` com `basePower: 10` e `definirBasePower` observavel pelo proprio `ctx` (usar o handler real e ler `ctx.basePower`). Acrescentar asserções:

```js
window.turnos = { getMovementSpeed: (ator) => ator.velocidadeEfetiva };
const ctx = {
    atacante: { velocidade: 0, velocidadeEfetiva: 3 },
    alvo: { velocidade: 0, velocidadeEfetiva: 0 },
    basePower: 10, flags: {}
};
window.battleEventDispatcher.despacharEvento(ctx, { $type: 'PMDC.Dungeon.SpeedPowerEvent, PMDC' });
assert(ctx.basePower === 40, 'SpeedPowerEvent usa velocidade efetiva do atacante');
```

O valor esperado e fixo: `basePower = 10` e `diff = 3` produzem `10 * (1 + 3) = 40`.

- [ ] **Step 2: Rodar o teste e confirmar a falha**

Run: `node tools/test_speed_power_headless.cjs`
Expected: `FALHOU` em `SpeedPowerEvent usa velocidade efetiva do atacante`, pois o handler ainda le `velocidade` da especie.

- [ ] **Step 3: Trocar a fonte da velocidade**

Em `battleEventHandlers.js:1873`, substituir `Number(user.velocidade)` e `Number(alvo.velocidade)` por `window.turnos.getMovementSpeed(user)` e `window.turnos.getMovementSpeed(alvo)`, com fallback para `Number(ator.velocidade) || 0` quando `getMovementSpeed` nao existir. Manter a guarda `basePowerInline` e o piso 1.

- [ ] **Step 4: Rodar o teste e confirmar a passagem**

Run: `node tools/test_speed_power_headless.cjs`
Expected: todas as asserções `OK`.

- [ ] **Step 5: Commit**

```bash
git add src/combat/battleEventHandlers.js tools/test_speed_power_headless.cjs
git commit -m "fix: SpeedPowerEvent usa velocidade efetiva de batalha"
```

---

### Task 5: Contadores de status com OnTurnStarts

**Files:**
- Modify: `src/combat/statusEngine.js:968-1024,1539-1593`, `src/turns/turnos.js` (chamada no inicio do turno)
- Test: `tools/test_status_headless.cjs`

**Interfaces:**
- Consumes: `statusEngine.aplicarStatus`, `statusEngine.removerStatus`, `STATUS_PMDO.sleep.counter`.
- Produces: `window.statusEngine.tickInicioDeTurno(ator)` -> `void`, decrementa o contador de `sleep` uma vez por turno elegivel e remove o status ao zerar; `tickFimDaRodada` nao decrementa mais `sleep`.

- [ ] **Step 1: Escrever o teste que falha**

Em `tools/test_status_headless.cjs`, acrescentar um grupo com `global.window = globalThis` ja existente no arquivo e carregar `src/combat/statusEngine.js`. Usar um ator com `statusAtual: 'sleep'`, `statusCount: 3`, `hpAtual: 20` e `hud` stubado. Acrescentar asserções:

```js
assert(typeof window.statusEngine.tickInicioDeTurno === 'function',
    'statusEngine expoe tickInicioDeTurno');
window.statusEngine.tickInicioDeTurno(dormindo);
assert(dormindo.statusCount === 2, 'sleep consome contador no inicio do turno');
window.statusEngine.tickFimDaRodada(dormindo);
assert(dormindo.statusCount === 2, 'sleep nao consome contador no fim da rodada');
```

Incluir um caso com status aplicado no proprio tick (`recemAplicado`) verificando que o contador nao cai no mesmo turno.

- [ ] **Step 2: Rodar o teste e confirmar a falha**

Run: `node tools/test_status_headless.cjs`
Expected: `FALHOU` em `statusEngine expoe tickInicioDeTurno` e no contador.

- [ ] **Step 3: Separar o contador de sleep do fim de rodada**

Acrescentar `tickInicioDeTurno(alvo)` em `statusEngine.js`: se `alvo.statusAtual === 'sleep'`, `alvo.statusCount > 0`, `!alvo.estaMorrendo` e `!alvo.statusRecemAplicado`, decrementar e remover ao zerar, com a mesma mensagem de log usada em `:1585`. Em `aplicarStatus`, marcar `alvo.statusRecemAplicado = true` quando o status for `sleep` e limpar a marca no proprio `tickInicioDeTurno`. Em `tickFimDaRodada:1581`, excluir `sleep` da condicao de decremento.

Em `turnos.js`, no ponto em que `moveToUsableTurn` seleciona o ator em `:471-473`, chamar `window.statusEngine.tickInicioDeTurno(ator)` antes de devolve-lo; se o ator ficar incapaz de agir, seguir para o proximo da fila.

- [ ] **Step 4: Rodar o teste e confirmar a passagem**

Run: `node tools/test_status_headless.cjs`
Expected: todas as asserções `OK`, sem regressao nos grupos existentes.

- [ ] **Step 5: Commit**

```bash
git add src/combat/statusEngine.js src/turns/turnos.js tools/test_status_headless.cjs
git commit -m "fix: contador de sleep migra para OnTurnStarts"
```

---

### Task 6: Fome passiva e alias belly/barriga

**Files:**
- Create: `src/world/fome.js`
- Modify: `src/world/itensChao.js:976-985`, `src/world/trapEngine.js:835-842`, `src/turns/turnos.js` (tick no fim de rodada), `jogo.html` (tag do modulo e cache-busting de `itensChao.js`)
- Test: `tools/test_fome_headless.cjs`

**Interfaces:**
- Consumes: `alvo.belly`, `alvo.barriga`, `window.hud.enviarMensagemLog`.
- Produces: `window.fome` com `aplicar(ator, delta)` -> numero final, `tickRodada(ator)` -> numero final e `limpar()` -> `void`. `aplicar` atualiza `belly` e `barriga` com o mesmo valor, limitado a 0..100. `tickRodada` aplica `-8` e envia mensagem quando o valor cruza 20, 10 ou 0, no maximo uma vez por limite por ator.

- [ ] **Step 1: Escrever o teste que falha**

Criar `tools/test_fome_headless.cjs` com bootstrap headless carregando `src/world/fome.js`. Acrescentar asserções:

```js
const ator = { nome: 'Fominha', belly: 100, barriga: 100 };
window.fome.aplicar(ator, -8);
assert(ator.belly === 92 && ator.barriga === 92, 'aplicar sincroniza belly e barriga');
const legado = { nome: 'Legado', barriga: 50 };
window.fome.aplicar(legado, 3);
assert(legado.belly === 53 && legado.barriga === 53, 'campo antigo barriga e lido e preservado');
window.fome.tickRodada(ator);
assert(ator.belly === 84, 'fome passiva consome 8 por rodada');
```

Incluir um ator com `belly: 21` e verificar que uma mensagem de alerta e enviada ao cruzar 20, e que uma segunda chamada com `belly: 20` nao repete o aviso.

- [ ] **Step 2: Rodar o teste e confirmar a falha**

Run: `node tools/test_fome_headless.cjs`
Expected: `FALHOU` em `o modulo de fome carregou` e nas demais.

- [ ] **Step 3: Implementar o modulo e integrar**

Criar `src/world/fome.js` com a API descrita. A taxa `-8` vem de `Fullness=80` sobre `MaxFullness=1000` em `DataInfo.cs:64-65`, convertida para a escala 0..100 do projeto. Os avisos usam `window.hud.enviarMensagemLog` com texto puro em PT-BR e sao controlados por `ator._avisosFome` como conjunto de limites ja emitidos.

Em `itensChao.js:979-985`, o `aplicarBelly` passa a delegar para `window.fome.aplicar(alvo, d)` quando disponivel, mantendo o clamp antigo como fallback. Em `trapEngine.js:835-842`, aplicar o mesmo delegacao para o campo `barriga`. No loop de fim de rodada de `turnos.js`, chamar `window.fome.tickRodada(ator)` para cada ator vivo antes dos hooks de habilidades.

Em `jogo.html`, adicionar `src/world/fome.js?v=20261127_canonicidade_v1` antes de `itensChao.js` e atualizar o sufixo deste.

- [ ] **Step 4: Rodar o teste e confirmar a passagem**

Run: `node tools/test_fome_headless.cjs`
Expected: todas as asserções `OK`.

- [ ] **Step 5: Commit**

```bash
git add src/world/fome.js src/world/itensChao.js src/world/trapEngine.js src/turns/turnos.js jogo.html tools/test_fome_headless.cjs
git commit -m "feat: adiciona fome passiva com alias belly e barriga"
```

---

### Task 7: Hooks de habilidades OnTurnEnds e OnTurnStarts

**Files:**
- Modify: `src/combat/abilities.js:342-387`, `src/turns/turnos.js:1129-1156` (substituir ticks manuais), `jogo.html` (cache-busting de `abilities.js`)
- Test: `tools/test_abilities_turnos_headless.cjs`

**Interfaces:**
- Consumes: `abilities.tickEndTurn`, `abilities.tickRegenerator`, `abilities.tickNaturalCure`, `window.statStageEngine`, `window.climaEngine`.
- Produces: `window.abilities.onTurnEnds(ator, ctx)` -> `void` e `window.abilities.onTurnStarts(ator, ctx)` -> `void`. `onTurnEnds` chama `tickEndTurn` e `tickRegenerator` uma vez cada, mais os efeitos de Slush Rush e Dry Skin hoje em `turnos.js`. `onTurnStarts` chama `tickNaturalCure`.

- [ ] **Step 1: Escrever o teste que falha**

Criar `tools/test_abilities_turnos_headless.cjs` carregando `src/combat/abilities.js` com stubs de `hud`, `statStageEngine` e `climaEngine`. Acrescentar asserções:

```js
assert(typeof window.abilities.onTurnEnds === 'function'
    && typeof window.abilities.onTurnStarts === 'function',
    'abilities expoe os hooks de inicio e fim de turno');
const ator = { nome: 'Regenerador', intrinsic: 'regenerator', hpAtual: 10, hpMax: 40,
    obterVidaMaxima() { return 40; }, _setHP(v) { this.hpAtual = v; } };
window.abilities.onTurnEnds(ator, {});
assert(ator.hpAtual === 12, 'onTurnEnds aplica Regenerator uma vez');
const curado = { nome: 'Curado', intrinsic: 'natural_cure', hpAtual: 40, hpMax: 40, statusAtual: 'burn' };
window.abilities.onTurnStarts(curado, {});
assert(curado.statusAtual !== 'burn', 'onTurnStarts aplica Natural Cure');
```

O stub de `hasFoeInRange` devolve `false`; o resultado e fixo: `10 + floor(40 / 16) = 12`, conforme `abilities.js:376`.

- [ ] **Step 2: Rodar o teste e confirmar a falha**

Run: `node tools/test_abilities_turnos_headless.cjs`
Expected: `FALHOU` em `abilities expoe os hooks...`.

- [ ] **Step 3: Implementar os hooks e remover duplicatas**

Em `abilities.js`, acrescentar `onTurnEnds(actor, ctx)` e `onTurnStarts(actor, ctx)` ao objeto global exportado. `onTurnEnds` chama `tickEndTurn(actor)`, `tickRegenerator(actor)` e aplica Slush Rush com `statStageEngine.aplicarEstagio(actor, 'spd', 1, { silencioso: true })` quando aplicavel. `onTurnStarts` chama `tickNaturalCure(actor)`.

Remover de `turnos.js:1137-1154` os blocos duplicados de Slush Rush e Dry Skin: `tickEndTurn` ja trata Dry Skin com 1/8 em chuva e sol, entao manter os dois blocos causaria cura/dano duplo. Registrar no comentario que a razao 1/8 segue `abilities.js:354-355`. Substituir as tres chamadas de `:1133-1135` por uma unica `window.abilities.onTurnEnds(a, { rodada: this.numeroRodada })`. Chamar `window.abilities.onTurnStarts(ator, { rodada: this.numeroRodada })` no mesmo ponto em que Task 5 chama `tickInicioDeTurno`.

Atualizar o sufixo de `src/combat/abilities.js` em `jogo.html` para `20261127_canonicidade_v1`.

- [ ] **Step 4: Rodar o teste e confirmar a passagem**

Run: `node tools/test_abilities_turnos_headless.cjs`
Expected: todas as asserções `OK`.

- [ ] **Step 5: Commit**

```bash
git add src/combat/abilities.js src/turns/turnos.js jogo.html tools/test_abilities_turnos_headless.cjs
git commit -m "refactor: unifica hooks de habilidades em OnTurnStarts e OnTurnEnds"
```

---

### Task 8: Contador persistido e fresh turn

**Files:**
- Modify: `src/turns/turnos.js:23,1160-1161`, `src/core/saveSystem.js:198-256`, `jogo.html` (cache-busting de `saveSystem.js` se alterado)
- Test: `tools/test_save_headless.cjs`, `tools/test_turnos_headless.cjs`

**Interfaces:**
- Consumes: `SaveSystem._coletar()`, `_validar(save)`, `_migrar(envelope)`, `TurnManager.numeroRodada`.
- Produces: `data.global.totalTurns` inteiro >= 0 no checkpoint; `window.turnos.totalTurns` inteiro >= 0, incrementado junto com `numeroRodada` em `_finalizarRodadaInterna`; `TurnManager.obterTurnoInicial()` -> `{ faction: 0, turnTier: 0, turnIndex: 0 }`.

- [ ] **Step 1: Escrever o teste que falha**

Em `tools/test_save_headless.cjs`, acrescentar ao grupo de migracao um envelope sem `data.global.totalTurns` e asserções:

```js
assert(data.global.totalTurns === 0, 'checkpoint antigo e migrado com totalTurns zero');
```
Apos salvar com `window.turnos.totalTurns = 17`, verificar `carregado.data.global.totalTurns === 17`.

Em `tools/test_turnos_headless.cjs`, acrescentar:

```js
assert(typeof t.obterTurnoInicial === 'function', 'TurnManager expoe obterTurnoInicial');
const inicial = t.obterTurnoInicial();
assert(inicial.faction === 0 && inicial.turnTier === 0 && inicial.turnIndex === 0,
    'fresh turn e PLAYER/TIER_0/indice 0');
```

- [ ] **Step 2: Rodar os testes e confirmar a falha**

Run: `node tools/test_save_headless.cjs` e `node tools/test_turnos_headless.cjs`
Expected: `FALHOU` em `checkpoint antigo e migrado com totalTurns zero` e em `TurnManager expoe obterTurnoInicial`.

- [ ] **Step 3: Persistir o contador e expor o turno inicial**

Em `saveSystem.js:215-225`, acrescentar `totalTurns: Number(globais.turnos && globais.turnos.totalTurns) || 0` a `data.global`. Em `_migrar`, se `data.global.totalTurns` nao for inteiro >= 0, definir `0`. Em `turnos.js`, inicializar `this.totalTurns` no construtor, incrementa-lo no mesmo ponto de `numeroRodada++`, carrega-lo uma unica vez em `_ensureBootstrapState()` via `window.saveSystem.carregar()?.data?.global?.totalTurns`, e acrescentar `obterTurnoInicial()` devolvendo o objeto fixo.

- [ ] **Step 4: Rodar os testes e confirmar a passagem**

Run: `node tools/test_save_headless.cjs` e `node tools/test_turnos_headless.cjs`
Expected: todas as asserções `OK` nos dois arquivos.

- [ ] **Step 5: Commit**

```bash
git add src/turns/turnos.js src/core/saveSystem.js jogo.html tools/test_save_headless.cjs tools/test_turnos_headless.cjs
git commit -m "feat: persiste totalTurns e expoe o turno inicial canonico"
```

---

### Task 9: Documentacao, cache-busting final e validacao da suite

**Files:**
- Modify: `CHANGELOG.md`, `docs/superpowers/sdd/2026-11-27-turnos-testes/progress.md` (se existir no checkout principal, senao so no worktree)
- Test: suite completa `tools/test_*.js` e `tools/test_*.cjs`

**Interfaces:**
- Consumes: resultados das Tasks 1-8.
- Produces: entrada no CHANGELOG com o que mudou, o que ficou como aproximacao documentada e a conclusao de que os 74 helds nao usam `OnTurnEnds`, portanto nao ha divergencia pratica nesse item.

- [ ] **Step 1: Escrever a entrada do CHANGELOG**

Acrescentar secao `### Implementado (2026-11-27) -- Alinhamento canonico de turnos e estados` com uma linha por goal G1 a G10, referenciando o teste que cobre cada um e as aproximacoes: dano congelado como numero em vez de `HPState`, escala de barriga 0..100 em vez de 0..1000, `obterTurnoInicial()` em vez de evento `FreshTurn`, e `TimeLimitEvent` fora de escopo.

- [ ] **Step 2: Validar sintaxe e suite completa**

Run: `node --check` em cada arquivo alterado e loop sobre `tools/test_*.js` e `tools/test_*.cjs` com `subprocess` em Python.
Expected: todos os arquivos com sintaxe valida; 20 arquivos verdes e apenas `tools/test_temas.js` vermelho por falha de linha de base em `:358`. Se outro arquivo falhar, corrigir antes de seguir.

- [ ] **Step 3: Validar no navegador**

Abrir `http://127.0.0.1:8002/jogo.html`, verificar o console por erros e avisos e confirmar que `window.turnos` existe e `obterResumoTurno().rodada` e 1 no inicio. Fechar a aba. Se o servidor local nao estiver ativo, registrar o bloqueio e pedir ao dono do jogo para testar.

- [ ] **Step 4: Commit e atualizacao do ledger**

```bash
git add CHANGELOG.md
git commit -m "docs: registra alinhamento canonico de turnos e estados"
```
Atualizar `progress.md` com os commits das Tasks 1-9 e o resultado da suite.

- [ ] **Step 5: Entregar sem push**

Informar HEAD de `main`, lista de commits locais e os testes executados. Nao executar `git push`.
