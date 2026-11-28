# Spec: Canonicidade restante de turnos e estados

> Status: aprovada pelo dono do jogo em 27/11/2026. A decisão de implementar todas as divergências registradas foi dada explicitamente; as perguntas de detalhe foram opt-out.

## 1. Intenção e motivo

A auditoria de 27/11/2026 registrou nove divergências e lacunas canônicas restantes, além de uma terceira divergência de turno mantida pendente. O dono do jogo decidiu implementar o conjunto completo. O objetivo é aproximar o motor local do PMDO/RogueEssence sem reescrever os subsistemas, mantendo cada mudança coberta por teste headless e registrada no CHANGELOG.

## 2. Meta

Corrigir as divergências de comportamento e preencher as lacunas que afetam diretamente o ciclo de turno, eventos de batalha, status, fome e contagem de tempo, com as aproximações documentadas onde o projeto não expõe o estado canônico equivalente.

## 3. Goals

G1. TIER_0 passa a aceitar `MovementSpeed >= 0` independentemente de `TurnWait`, como em `third_party/PMDC/RogueEssence/RogueEssence/Dungeon/Turns/TurnState.cs:141`. Local: `src/turns/turnos.js:219-224`. Consequência: Velocidade +2/+3 volta a ter quatro slots após agir sem andar. As duas divergências aceitas (`-1` no TIER_0 e `+1` sem TIER_1_2) permanecem.

G2. O tick de fim de rodada passa a ignorar atores com `dead`, além de `estaMorrendo`. Local: `src/turns/turnos.js:1103`. Fonte: `third_party/PMDC/RogueEssence/RogueEssence/Dungeon/DSceneZone.cs:1071`.

G3. A ordem de fim de rodada passa a ser: limpeza da ordem/fila, eventos de fim de mapa, avanço do contador, reinício dos contadores de ator e regeneração da fila. Local: `src/turns/turnos.js:1096-1161`. Fonte: `DSceneZone.cs:920-922` (`ResetRound()` antes de `ProcessMapTurnEnd()`) e `:1087` (`MapTurns++` dentro de `ProcessMapTurnEnd`). Novo método `TurnManager._resetOrderForMapTurnEnd()`: zera apenas `currentOrder` e `turnToChar`, sem tocar em `turnUsed`, `_turnsActedThisRound` ou `turnWait`. `resetRound()` mantém a assinatura pública e o comportamento atual para chamadores externos.

G4. `SpeedPowerEvent` usa a velocidade efetiva de batalha. Local: `src/combat/battleEventHandlers.js:1869-1877`. Fonte: `third_party/PMDC/PMDC/Dungeon/GameEffects/BattleEvent/BasePowerBattleEvent.cs:418-429`. Implementação: `window.turnos.getMovementSpeed(ctx.atacante)` e `window.turnos.getMovementSpeed(ctx.alvo)`, com piso 1, preservando a guarda `basePowerInline`.

G5. `FutureAttackEvent` deixa de ser noop. Local: `src/combat/battleEventHandlers.js:2130-2133`. Fonte: `third_party/PMDC/PMDC/Dungeon/GameEffects/BattleEvent/StatusBattleEvent.cs:458-474` (dano congelado em `HPState`) e `third_party/PMDODump/DataGenerator/Data/Skills/future_sight.json` (`CountDownState` + `DamageAreaEvent`). Novo módulo `src/combat/futureAttacks.js`, exposto como `window.futureAttacks`, com API `agendar(ctx, ev)`, `processarInicioDeTurno(ator)`, `limpar()` e `listarPendentes()`. Cada entrada guarda `alvo`, `atacante`, `dano`, `skillId` e `rodadaExecucao = numeroRodada + 1`. A execução ocorre no início do turno do alvo, uma vez, com guarda anti-duplicata. Aproximação documentada: o projeto não tem `HPState` serializável, então o dano é congelado como número no agendamento.

G6. `PreserveTurnEvent` e o sinal `TurnCancel` existem. Locais: `src/combat/battleEventDispatcher.js:64-98` (`criarContexto`), `src/combat/battleEventHandlers.js` (novo handler) e `src/turns/turnos.js:267,551-584`. Fontes: `third_party/PMDC/PMDC/Dungeon/GameEffects/BattleEvent/BattleEvent.cs:108-150` e `Dungeon/DSceneMap.cs:127-129,176-199`. Implementação: `ctx.preservarTurno` é propagado pelo dispatcher; `consumirTurnoAtor` trata `action:false`; `registrarAcaoJogador` não registra ação when `preservarTurno` estiver ativo. `ctx.cancelado` continua significando apenas abortar a skill, sem preservar turno.

G7. Status com `OnTurnStarts` decrementam no início do turno elegível; os demais permanecem no fim da rodada. Local: `src/combat/statusEngine.js:1539-1593`, novo método `tickInicioDeTurno(ator)`. Fonte: `third_party/PMDODump/DataGenerator/Data/StatusInfo.cs:65-66` e `DSceneZone.cs:1117-1122`. Escopo desta correção: `sleep`; a proteção `recemAplicado` de `:968-1024` passa a valer também para o tick inicial.

G8. Fome passiva canônica. Locais: `src/world/itensChao.js:39-56,976-985`, `src/world/trapEngine.js:835-842` e `src/turns/turnos.js:1096-1161`. Fontes: `third_party/PMDC/PMDC/Dungeon/GameEffects/SingleCharEvent.cs:7748-7859` (`NaturalHungerEvent`) e `third_party/PMDODump/DataGenerator/Data/DataInfo.cs:64-65` (`Fullness=80`, `MaxFullness=1000`, alertas 20/10/0). Implementação: campo canônico `belly` em escala 0..100, com `barriga` mantido como alias; decremento de 8 por rodada (`80/1000 * 100`), mensagens de alerta em 20/10/0 via log de texto. Novo módulo `src/world/fome.js`, exposto como `window.fome`, com `tickRodada(ator)` e `aplicar(ator, delta)`; `itensChao.js` passa a chamar `window.fome.aplicar`.

G9. Habilidades com `OnTurnEnds` passam a ser despachadas como hooks, não como ticks manuais espalhados. Locais: `src/combat/abilities.js:342-387`, `src/turns/turnos.js:1129-1135`, `src/combat/regen.js:1-10`. Fonte: `data/gen1_intrinsics_report.json:281,462,962,1083` (early_bird, hydration, regenerator, shed_skin). Novo método `window.abilities.onTurnEnds(ator, ctx)`, chamado uma vez por ator no ponto de fim de rodada, com os efeitos hoje existentes em `tickEndTurn`, `tickRegenerator`, `tickNaturalCure`, Slush Rush e Dry Skin. `Natural Cure` usa `OnTurnStarts` no canônico e passa para `window.abilities.onTurnStarts(ator, ctx)`.

G10. Contador de tempo persistido e conceito de `fresh turn`. Locais: `src/turns/turnos.js:23,1160-1161` e o sistema de save. Fontes: `third_party/PMDC/RogueEssence/RogueEssence/Dungeon/GameProgress.cs:132` (`Save.TotalTurns`) e `SingleCharEvent.cs:7242,7282` (fresh turn = facção jogadora, índice 0, tier 0). Implementação: `turnos.totalTurns` incrementado por rodada, salvo e restaurado pelo checkpoint, e `obterTurnoInicial()` devolvendo `{ faction: 0, turnTier: 0, turnIndex: 0 }`. Sem limite de tempo (`TimeLimitEvent`) nesta spec.

## 4. Non-goals

- Não implementar `TimeLimitEvent`, alertas 300/200/100 nem qualquer condição de derrota por tempo.
- Não criar HUD de fome, ícones ou barra de barriga.
- Não alterar IA, dano, precisão, clima, armadilhas além da unificação de campo, nem o save fora de `totalTurns`.
- Não mexer nas duas divergências aceitas de Velocidade.
- Não transpor o pipeline de multiplicadores `DmgMult`/`Multiplier` da fase 2 de dano.
- Não alterar `ReorderDeadLeaders`/`RemoveDeadTeams`: o projeto não tem o conceito de times de mapa equivalente.
- Não transformar `ctx.cancelado` em preservação de turno.

## 5. Anti-goals

- Quebrar os 104 asserções do teste de turnos sem reescrevê-las com o novo comportamento esperado.
- Duplicar lógica de velocidade entre `turnos.js`, `heldSystem.js` e `battleEventHandlers.js`.
- Introduzir uma segunda fila de turnos paralela ao `TurnManager`.
- Fazer cache-busting de todas as tags de `jogo.html`; apenas dos scripts alterados.

## 6. Constraints

- Toda regra em JavaScript deve ser conferida antes no C# ou JSON canônico, conforme as regras do projeto.
- A fonte canônica está em `F:\POMD IDLE\third_party\`; o worktree não contém `third_party/`.
- Testes headless novos devem carregar os módulos reais e imprimir apenas asserções `OK:`/`FALHOU:`.
- Nenhum teste deve depender de ordem de execução de grupo; stubs são instalados no início.
- Textos, comentários e documentação em PT-BR, sem emojis ou símbolos decorativos.
- Sem push; integração em `main` apenas por decisão do dono do jogo.

## 7. Abordagens consideradas

1. **Correção integral em um único bloco.** Reescrever o fim de rodada inteiro de uma vez, incluindo eventos e fome. Mais fiel ao canônico, mas impossível de revisar com segurança: nove mudanças convergem no mesmo método e os testes atuais não separamResponsabilidades.
2. **Fases por subsistema, cada uma com teste próprio.** Turnos, eventos de batalha, status, fome e tempo são entregues em tasks independentes, com uma asserção nova por regra e atualização dos testes afetados. Entrega incremental, risco contido e cada fase produce software testável; custo é conviver temporariamente com alguma divergência residual entre fases.
3. **Apenas divergências comportamentais.** Corrigir G1 a G4 e G6 e deixar as lacunas documentadas. Mais barato, mas contraria a decisão do dono de implementar todas.

Escolha: **opção 2**. A ordem de fim de rodada é a espinha comum; por isso ela vem primeiro, seguida de eventos, status, fome e tempo.

## 8. Partes já decididas

- O item "helds sem `OnTurnEnds`" sai do escopo: os 74 helds do catálogo não usam o hook, logo não há divergência prática. A conclusão entra no CHANGELOG.
- `window.turnos.getMovementSpeed()` é a fonte única de velocidade efetiva para `SpeedPowerEvent`.
- `fresh turn` é exposto por `obterTurnoInicial()`, sem mudar a assinatura de `obterResumoTurno()`.
- `barriga` continua aceito como alias de `belly` para não quebrar armadilhas e saves antigos.
- `resetRound()` mantém assinatura e comportamento públicos; a nova ordem canônica usa `_resetOrderForMapTurnEnd()` internamente.
- Teste novo por grupo de regra; o arquivo `tools/test_turnos_headless.cjs` é atualizado onde o comportamento antigo estava travado.
- Cache-busting em `jogo.html` apenas para os scripts alterados.
- A verificação usa os testes headless novos, `tools/test_turnos_headless.cjs`, `tools/test_status_headless.cjs`, `tools/test_traps.js` e a suíte completa `tools/test_*`. Linha de base: 20 verdes e `tools/test_temas.js` vermelho por falha pré-existente.

## 9. O que fica para o builder

- Escrever o plano com uma task por fase, cada uma com comando de verificação.
- Definir a ordem das asserções para que a primeira falhe antes da correção.
- Confirmar no momento da implementação que nenhum outro módulo chama `resetRound()` esperando a limpeza de contadores dentro do fim de rodada.
- Registrar no CHANGELOG, ao final, o que mudou e o que ficou como aproximação documentada.
