# Entrega da missao de resgate pelo Board — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Mover o pagamento da recompensa de resgate da saida da dungeon para o botao CONCLUIR do Board, deixar o card entregue cinza ate 8 dungeons e garantir que o alvo apareca na dungeon do card.

**Architecture:** O estado separa "contar dungeon" de "entregar missao". `concluirNoBoard()` valida o resgate, devolve o premio, marca o card como concluido e persiste; o credito em ouro/itens/fama fica em um unico ponto do `jogo.html`, chamado pelo quadro. A saida da dungeon apenas contabiliza. O spawn usa a dungeon e o andar do card, com chance crescente.

**Tech Stack:** JavaScript ES6 em `<script>` global, testes headless em Node (`tools/test_*_headless.cjs`), save em `localStorage` via `saveSystem`.

**Spec:** `docs/superpowers/specs/2026-11-30-missao-conclusao-board-design.md`

## Global Constraints

- Texto PT-BR, sem emojis ou simbolos decorativos.
- Nao editar os arquivos em poder do dono. `src/debug/dev.js` e `src/ui/organizacaoEquipe.js` estao nessa condicao: nao receberao cache-busting novo neste plano.
- Todo JS tocado por este plano ganha cache-busting `?v=20261130_board_v2`; pagina de teste somente `http://127.0.0.1:8001/jogo.html` com Ctrl+F5.
- TDD RED/GREEN por tarefa; rodar a suite headless completa e `node tools/test_traps.js` antes de publicar.
- Nenhuma regra canonica, chance, prazo ou penalidade inventada alem das decisoes aprovadas pelo dono; valores da recompensa permanecem os aprovados.
- `git diff --cached --name-only` antes de cada commit; `CHANGELOG.md` atualizado.

## Review Focus

- Clique duplo em CONCLUIR nao pode pagar duas vezes — Task 1 e Task 2.
- Card entregue fica cinza, pode-se aceitar outro na hora, e so troca apos 8 dungeons — Task 1 e Task 3.
- Ouro e itens precisam entrar no save no mesmo clique — Task 2.
- Saida, fuga, escapou e derrota nao pagam e nao limpam a missao — Task 3.
- O alvo precisa realmente nascer sem DevSandbox: fabrica própria em `missaoSpawn.js`, tiles do gerador e chance por andar da dungeon do card — Task 4.
- LIBERAR nao pode remover aliado de outra lista quando ha nomes repetidos — Task 5.

---

### Task 1: Estado de entrega e card cinza

**Files:** `src/core/missoes.js`, `tools/test_missao_conclusao_headless.cjs`, `jogo.html` (cache-busting)

**Interfaces:**
- Consumes: `estado()`, `aceitar(id)`, `alvoAtivo()`, `recompensa(card)`, `persistir()` de `missoes.js`.
- Produces: `concluirNoBoard()` — sem parametros; retorna `null` ou `{ concluida: true, especie, nome, dungeon, recompensa, cardId }`; marca `concluido: true` no card; limpa `ativaId`, `resgatada`, `alvoResgatado` e persiste.

- [ ] **Step 1: RED** — Em `tools/test_missao_conclusao_headless.cjs`, antes da extracao do HTML, instanciar `window.Missoes()` e cobrir: sem ativa retorna `null`; ativa sem resgate retorna `null`; apos `registrarResgate()` devolve os campos e a recompensa; o card fica `concluido === true`; `ativaId` fica `null`; segundo chamado retorna `null`; outro card pode ser aceito na hora.
- [ ] **Step 2:** `node tools/test_missao_conclusao_headless.cjs` deve falhar com `concluirNoBoard is not a function`.
- [ ] **Step 3:** Implementar `concluirNoBoard()` em `missoes.js`. Incluir `concluido` no mapeamento de `carregarDoSave()`. Nao alterar `registrarFimDungeon()` nesta tarefa.
- [ ] **Step 4:** Trocar a tag de `missoes.js` em `jogo.html` para `?v=20261130_board_v2`. Teste deve ficar `FALHOU 0`.
- [ ] **Step 5:** `git add src/core/missoes.js jogo.html tools/test_missao_conclusao_headless.cjs` e commit `feat: entrega da missao pelo estado do quadro`.

### Task 2: Botao CONCLUIR e credito no Board

**Files:** `src/ui/quadroMissoes.js`, `jogo.html`, `tools/test_quadro_missoes_headless.cjs`, `tools/test_missao_conclusao_headless.cjs`

**Interfaces:**
- Consumes: `concluirNoBoard()` da Task 1.
- Produces: `window.concluirMissaoNoBoard()` no HTML; `quadroMissoes.concluir()` no modulo do quadro.

- [ ] **Step 1: RED** — No teste do quadro: card ativo com `resgatada = true` mostra botao CONCLUIR; clique chama `window.concluirMissaoNoBoard` uma vez e nao chama `aceitar`; sem resgate o botao permanece como antes. No teste de conclusao: extrair `window.concluirMissaoNoBoard = function(`, espionar `concluirNoBoard()` devolvendo o objeto, conferir ouro, Oran, Lepa, fama absoluta, log e `saveSystem.salvar('missao_concluida')` depois dos creditos; `null` nao credita.
- [ ] **Step 2:** Rodar os dois testes; esperado RED por funcao/botao ausentes.
- [ ] **Step 3:** Em `jogo.html`, renomear `concluirMissaoNaSaida` para `concluirMissaoNoBoard`, usar `window.missoes?.concluirNoBoard?.()`, manter credito de ouro/itens/fama/log e acrescentar o save apos os creditos. Manter temporariamente o alias `window.concluirMissaoNaSaida = window.concluirMissaoNoBoard` somente ate a Task 3.
- [ ] **Step 4:** Em `quadroMissoes.js`, card com `concluido === true` fica cinza (`opacity`/borda) e sem botao; card ativo resgatado mostra CONCLUIR e chama `this.concluir()`; `concluir()` chama a funcao global e renderiza de novo se receber objeto. Trocar a tag do quadro para `?v=20261130_board_v2`.
- [ ] **Step 5:** Rodar os dois testes e a suite; esperado `FALHOU 0`.
- [ ] **Step 6:** Commit `feat: quadro entrega a missao e credita a recompensa`.

### Task 3: Saida so contabiliza e card permanece

**Files:** `src/core/missoes.js`, `jogo.html`, `src/ui/telaResultadoDungeon.js`, `tools/test_missoes_estado_headless.cjs`, `tools/test_missao_conclusao_headless.cjs`, `tools/test_integracao_resultado_dungeon_headless.cjs`, `CHANGELOG.md`

**Interfaces:**
- Produces: `registrarFimDungeon(motivo)` com contrato novo — so conta e devolve `{ concluida: false, motivo, dungeon: true }`; nao paga, nao limpa `ativaId` e nao marca card como concluido.

- [ ] **Step 1: RED** — Em `test_missoes_estado_headless.cjs`: quatro motivos devolvem `concluida: false`, incrementam o contador e preservam `ativaId` mesmo com resgate feito; com `dungeonsDesdeReset === 8` e um card concluido, o reset troca os cards; com missao ativa, o reset nao troca. Em `test_missao_conclusao_headless.cjs`: exigir `registrarFimDungeon(motivoNormalizado)` na saida, ausencia de `concluirMissaoNaSaida`, ausencia de `relatorio.missao`, `registrarFimDungeon('fugir')` na recarga e ausencia do texto `MISSAO DE RESGATE CONCLUIDA` em `_desenharFama()`.
- [ ] **Step 2:** Rodar os dois testes; esperado RED.
- [ ] **Step 3:** Simplificar `registrarFimDungeon()`: validar motivo, incrementar contador, chamar `resetSeNecessario()` e `persistir()`, devolver o objeto novo. Ajustar `resetSeNecessario()` para trocar cards quando nao ha `ativaId`, inclusive com card concluido.
- [ ] **Step 4:** Em `jogo.html`, trocar a chamada da saida e da recarga para `window.missoes?.registrarFimDungeon?.(...)`, remover variavel `missao`, `relatorio.missao = missao` e o alias antigo. Em `telaResultadoDungeon.js`, remover o bloco do aviso de missao; trocar cache-busting para `?v=20261130_board_v2`.
- [ ] **Step 5:** Atualizar `CHANGELOG.md`; rodar suite completa e `test_traps.js`; conferir `git status` e `git diff --cached --name-only`.
- [ ] **Step 6:** Commit `feat: saida conta dungeon e recompensa fica no Board`.

### Task 4: Alvo na dungeon do card com chance crescente

**Files:** `src/core/missoes.js`, `src/world/missaoSpawn.js`, `jogo.html`, `tools/test_missoes_estado_headless.cjs`, `tools/test_missao_spawn_headless.cjs`

**Interfaces:**
- Consumes: `zoneLoader.maxAndarDaZona()`, `zoneLoader.zonaDoAndar()`, `animDataLoader.carregar()`, `InimigoSelvagem`, `novoMapa.spawnsInimigos`, `respawnInimigos.tilesLivresForaDaVisao()`, `window.andarAtual`.
- Produces: `card.maxAndar`; `missaoSpawn.chanceNoAndar(andar, maxAndar)`; `missaoSpawn._criarAlvo(candidatos)`; `tentarSpawn(candidatos)` assincrono, sem DevSandbox.

- [ ] **Step 1: RED** — Em `test_missoes_estado_headless.cjs`: cards gerados tem `maxAndar >= 1`, `andarInicio === 1` e `andarFim === maxAndar`; save preserva `maxAndar`. Em `test_missao_spawn_headless.cjs`: stub assincrono de `animDataLoader.carregar` e stub de `InimigoSelvagem`; andar 1 com `Math.random = 0.9` nao spawna; ultimo andar com `Math.random = 0.9` spawna; zona diferente nao spawna; entidade so entra na lista e recebe `alvoMissao` depois do `await`; nenhuma chamada a `DevSandbox` e feita.
- [ ] **Step 2:** Rodar os dois testes; esperado RED.
- [ ] **Step 3:** Em `missoes.js`, gravar `maxAndar` no card e no save; `andarInicio = 1`, `andarFim = maxAndar`; o quadro passa a mostrar a dungeon e a faixa inteira daquela dungeon.
- [ ] **Step 4:** Em `missaoSpawn.js`, remover a faixa fixa de 3 andares; implementar `chanceNoAndar()` conforme a spec; exigir zona do card e `andar <= maxAndar`; criar `_criarAlvo(candidatos)` com `await animDataLoader.carregar(especie)` e `new InimigoSelvagem(...)`, aplicando tatica `slow_wander`, flags de alvo, ordem de turno e push em `listaInimigos`. Escolher o tile entre os candidatos do gerador com `verificarChaoCaminhavel`, `obterAtorEm` e escada; se nao houver candidatos, cair para `respawnInimigos.tilesLivresForaDaVisao()`. Transformar `tentarSpawn(candidatos)` em `async`. Nos dois chamadores de `jogo.html`, passar `novoMapa.spawnsInimigos`.
- [ ] **Step 5:** Trocar cache-busting de `missoes.js` e `missaoSpawn.js` para `?v=20261130_board_v2`; rodar testes e suite.
- [ ] **Step 6:** Commit `fix: alvo de resgate nasce na dungeon do card`.

### Task 5: LIBERAR com nomes repetidos e publicacao

**Files:** `src/ui/gerenciadorAliados.js`, `tools/test_gerenciador_liberar_headless.cjs`, `CHANGELOG.md`

- [ ] **Step 1: RED** — No teste, montar um Bulbasaur no time e outro na base com mesmo nome e indice 0; liberar o da base deve remover so `baseAliados`, preservando `listaAliados`, e vice-versa.
- [ ] **Step 2:** Rodar o teste; esperado RED.
- [ ] **Step 3:** Em `_confirmarLiberar()`, usar `a.origem` para escolher a lista: `time`/`lider` remove de `window.listaAliados`, `base` remove de `window.baseAliados`. Usar o DTO original por identidade quando possivel e so cair para busca por nome dentro da lista escolhida.
- [ ] **Step 4:** Trocar cache-busting de `gerenciadorAliados.js` para `?v=20261130_board_v2`; rodar suite completa e `node tools/test_traps.js`; conferir `git diff --cached --name-only`.
- [ ] **Step 5:** Atualizar `CHANGELOG.md` e o item 13 do `ROADMAP.md`; commit `fix: LIBERAR remove apenas o aliado escolhido`.
- [ ] **Step 6:** Incluir os documentos de desenho e plano no commit final e fazer `git push`.
- [ ] **Step 7:** Perguntar ao dono se consegue testar em `http://127.0.0.1:8001/jogo.html` com Ctrl+F5: aceitar missao no quadro, conferir a dungeon do card, resgatar com F, sair, abrir o quadro, apertar CONCLUIR, conferir recompensa no save e card cinza; apos 8 dungeons conferir a troca dos cards; testar LIBERAR com dois Pokémon de mesmo nome.
