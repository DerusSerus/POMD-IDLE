# Spec: testes headless do TurnManager

> Status: aprovada pelo dono do jogo em 2026-11-27.

## 1. Intenção e motivo

O coordenador de turnos (`src/turns/turnos.js`, 1241 linhas) é a área mais sensível do motor e a única grande parte sem teste dedicado: hoje só há cobertura indireta em `tools/test_fase_jogador_equipe_headless.cjs`, `test_status_headless.cjs` e `test_regen_headless.cjs`. Qualquer mudança futura em tiers, velocidade ou consumo de turno pode travar a fila sem um teste que avise. O objetivo é travar as regras puras do ciclo antes de mexer na lógica.

## 2. Metas

- Cobrir elegibilidade por tier para Velocidade -3..+3, incluindo as duas divergências aceitas pelo dono do jogo (`-1` age no TIER_0; `+1` não ganha turno extra no TIER_1_2).
- Cobrir cálculo de slots por velocidade, `canActorTakeAnotherTurnThisRound()` e a fórmula de `consumirTurnoAtor()`.
- Cobrir avanço `PLAYER -> FRIEND -> FOE -> próximo tier -> round_end`, regeneração da fila por chave `_turnMapKey` e o tick de fim de rodada com dependências substituídas por stubs.
- Deixar registrado, no próprio teste, qual regra vem de `TurnState.cs:110-152`/`DSceneZone.cs:887-947` e qual é decisão local.

## 3. Não metas

- Não testar animações, monitores de `requestAnimationFrame`, timeouts de conclusão (240/600/300/4000/1200/2400/6000 ms) nem watchdogs.
- Não testar IA, dano, precisão, feitiços, itens em bolsa nem o modo `CONTROLAR EQUIPE` em detalhe (isso já tem teste próprio).
- Não alterar `src/turns/turnos.js`, `jogo.html` nem qualquer arquivo de dados. O trabalho é somente um arquivo novo de teste.
- Não inventar regra canônica onde o motor declarou aproximação (ordem de spawn continua determinística).

## 4. Restrições

- Node.js headless, helper próprio de `assert` com saída `OK:`/`FALHOU:` (padrão dos testes existentes) e carregamento por `(0, eval)` como em `tools/test_fase_jogador_equipe_headless.cjs`.
- Stubs mínimos: `global.window = globalThis`, `window.hud.enviarMensagemLog`, `document`, `requestAnimationFrame`. Dependências de fim de rodada (`statusEngine`, `mapStatus`, `shopSystem`, `statStageEngine`, `regen`, `abilities`, `respawnInimigos`) entram como stubs quando o método for exercitado.
- Nenhum emoji ou símbolo decorativo; mensagens e comentários em português (Brasil).
- `git add` sempre nominal; o checkout principal `F:\POMD IDLE` tem trabalho local não commitado e não será tocado.

## 5. Abordagens consideradas

| Abordagem | Vantagem | Desvantagem | Veredito |
|---|---|---|---|
| Headless isolado com atores sintéticos | Determinístico, rápido, segue o padrão existente, cobre as regras puras | Não exercita animações nem watchdogs | Escolhida |
| Integração no navegador | Cobre animações, timeouts e estado real do jogo | Lento, dependente de assets, difícil de reproduzir | Fica para uma etapa futura separada |
| Híbrido | Cobertura mais ampla | Mais trabalho e mais tempo sem ganho imediato sobre a lógica pura | Dispensado agora |

## 6. Como será feito

- Criar `tools/test_turnos_headless.cjs` com asserções organizadas por grupo: tiers e velocidade, slots e consumo de turno, avanço de fila e fim de rodada, resumo de diagnóstico.
- Usar atores sintéticos com `id`, `nome`, `gridX`, `gridY`, `hp`, `hpAtual` e `movementSpeed`; chamar diretamente os métodos puros do `TurnManager` para evitar os laços assíncronos do bootstrap.
- Validar com `node --check`, execução direta do arquivo novo e suíte completa. Resultado esperado: 20 arquivos verdes e apenas a falha conhecida de linha de base em `tools/test_temas.js` (que passa a ser 1 vermelho entre 21 arquivos).

## 7. O que fica para a implementação

Escolher a ordem das asserções, o formato dos stubs de fim de rodada e o número final de casos; nenhuma dessas escolhas muda o comportamento do jogo.
