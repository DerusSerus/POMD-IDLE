# Tela de Resultado da Dungeon Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Mostrar, ao final de toda dungeon, itens adquiridos, deltas de EXP/nivel/ouro/rank, pausar a musica da dungeon e reservar espaco para o Supply Analysis.

**Architecture:** Um modulo de snapshot guarda o estado de entrada e acumula coletas por id; a tela e um canvas proprio com loop independente, no padrao de `LobbyCena`, para funcionar com `jogoIniciado === false`. `sairDaDungeon` para a BGM, finaliza o snapshot e abre a tela, que so depois chama `mostrarLobby`.

**Tech Stack:** JavaScript ES6 em `<script>` globais, canvas 2D 640x480, testes headless em Node (`tools/test_*_headless.cjs`).

**Spec:** `docs/DESENHO-TELA-RESULTADO-DUNGEON.md`

## Global Constraints

- Toda resposta, comentario e string de runtime em portugues (pt-BR).
- Zero emoticons, emojis ou simbolos decorativos Unicode em codigo, dados, documentacao e logs.
- Nao alterar os 30 arquivos atualmente modificados pelo dono; conferir `git diff --name-only` antes de cada commit e incluir apenas os arquivos da tarefa.
- TDD RED/GREEN em cada tarefa: escrever o teste, ver falhar, implementar o minimo, ver passar.
- Cache-busting (`?v=...`) em todo arquivo JS tocado em `jogo.html`; sufixo desta fatia: `20261129_r2_3_1_resultado`.
- Antes de publicar: `node tools/test_*_headless.cjs` e `node tools/test_traps.js` com zero falhas.
- Usar somente o servidor HTTP do dono na porta 8001; nao abrir nem fechar outro servidor.
- Execucao inline, conforme autorizacao preservada do dono.
- Nao persistir o snapshot no save: ele vive apenas na sessao da dungeon.

## Review Focus

- Save antigo ou entrada sem snapshot: a tela deve mostrar totais e marcar deltas como indisponiveis sem quebrar -> teste na Task 1.
- Item coletado e depois usado/vendido na mesma dungeon: deve continuar no relatorio -> teste na Task 2.
- BGM da dungeon tocando infinitamente apos a saida: `pararBGM()` deve ser chamado antes de abrir a tela -> teste de contrato na Task 4.
- Derrota por HP zero: deve abrir a tela com motivo `derrota` em vez de travar em `AGUARDANDO_PLAYER` -> teste de contrato na Task 4.
- Duplo clique ou Enter repetido no botao Continuar: o callback de voltar ao lobby deve disparar uma unica vez -> teste na Task 3.

---

### Task 1: Snapshot da dungeon e calculo dos deltas

**Files:**
- Create: `src/core/snapshotDungeon.js`
- Create: `tools/test_snapshot_dungeon_headless.cjs`

**Interfaces:**
- Consumes: `window.player` (`nivel`, `expAtual`, `expProximoNivel`, `calcularExpNecessaria(lv)`), `window.ouro`, `window.inventarioJogador`, `window.rankSystem.estado()` (`rank`, `fame`), `window.RANKS_PMDO` (`fameToNext`, `next`, `nome`).
- Produces: `window.snapshotDungeon` com `iniciar()`, `registrarItem(id, qtd)`, `registrarTurno(amostra)`, `finalizar(motivo)`, todos sincronos. `iniciar()` retorna o snapshot; `finalizar()` retorna o relatorio. Tambem expoe `window.expAcumulada(nivel, expAtual, calcularExpNecessaria)` (numero) para teste puro.

- [x] **Step 1: Escrever o teste que falha**

`tools/test_snapshot_dungeon_headless.cjs` deve seguir o padrao de `tools/test_iq_hooks_practice_swinger_headless.cjs` (window global, document mock, assert com `process.exitCode = 1`). Carregar `src/data/itensPmdo.js` e `src/core/snapshotDungeon.js` com `load()`. Assertions:

- `expAcumulada(5, 10, lv => 100)` retorna `410`.
- `iniciar()` com `player = { nivel: 5, expAtual: 10, calcularExpNecessaria: () => 100 }`, `ouro = 50`, `inventarioJogador = [{ id: 'berry_oran', qtd: 2 }]`, `rankSystem.estado() = { rank: 'none', fame: 0 }` guarda `nivel: 5`, `ouro: 50` e uma copia do inventario (mutar o original depois nao altera o snapshot).
- `registrarItem('berry_oran', 2)`, `registrarItem('berry_oran', 3)` e `registrarItem('potion', 1)` produzem, em `finalizar('concluida').itens`, exatamente `[{ id: 'berry_oran', nome: 'Frutinha Oran', qtd: 5 }, { id: 'potion', nome: <nomePt de ITENS_PMDO.potion>, qtd: 1 }]` (usar `nomePt` do catalogo com fallback para o id).
- `finalizar('concluida')` com `player.nivel = 6`, `expAtual = 20`, `ouro = 175`, `rankSystem.estado() = { rank: 'bronze', fame: 100 }` retorna `deltas.nivel === 1`, `deltas.exp === 110`, `deltas.ouro === 125`, `deltas.fame === 100` e `rank.rankAntes === 'none'`, `rank.rankDepois === 'bronze'`.
- Sem `iniciar()` previo, `finalizar('fugir')` retorna `semSnapshot === true`, `deltas === null` e `itens === []`, sem lancar excecao.
- `motivo === 'concluida'` concede `FAMA_POR_CONCLUSAO = 100` via `rankSystem.definirFama(fameAtual + 100)` uma unica vez; `motivo === 'fugir'` nao concede fama.

- [x] **Step 2: Rodar o teste e confirmar que falha**

Run: `node tools/test_snapshot_dungeon_headless.cjs`
Expected: FAIL com `window.snapshotDungeon` indefinido.

- [x] **Step 3: Implementar `src/core/snapshotDungeon.js`**

IIFE `'use strict'`. Constantes: `FAMA_POR_CONCLUSAO = 100`. Estado interno: `snapshot = null`, `itens = Object.create(null)`, `serie = []`, `famaConcedida = false`. `iniciar()` captura o estado com leituras seguras (`Number(...) || 0`, arrays copiados com `{ id, qtd }`) e zera os acumuladores. `registrarItem(id, qtd)` ignora id vazio e quantidade <= 0. `registrarTurno(amostra)` guarda uma copia rasa e limita a serie a 200 amostras. `finalizar(motivo)` normaliza o motivo, concede fama apenas em `concluida` (quando `rankSystem.definirFama` existe e `famaConcedida` e false), captura o estado final, calcula `deltas` com `expAcumulada`, monta `rank` com `promocoes` percorrendo `RANKS_PMDO[rank].next`, limpa os acumuladores e retorna `{ motivo, semSnapshot, itens, deltas, rank, serie, totais }`. Nao gravar no save dentro deste modulo: `definirFama` ja faz isso.

- [x] **Step 4: Rodar o teste e confirmar que passa**

Run: `node tools/test_snapshot_dungeon_headless.cjs`
Expected: todos os asserts OK.

- [x] **Step 5: Commit**

```bash
git add src/core/snapshotDungeon.js tools/test_snapshot_dungeon_headless.cjs
git commit -m "feat: snapshot e deltas da dungeon"
```

---

### Task 2: Registro de itens adquiridos durante a dungeon

**Files:**
- Modify: `src/world/itensChao.js:332-355` (`adicionarAoInventario`)
- Create: `tools/test_registro_itens_dungeon_headless.cjs`

**Interfaces:**
- Consumes: `window.snapshotDungeon.registrarItem(id, qtd)` da Task 1.
- Produces: nenhuma interface nova; efeito observavel e o acumulador de itens do snapshot.

- [x] **Step 1: Escrever o teste que falha**

`tools/test_registro_itens_dungeon_headless.cjs`: mock de `window`, `document`, `Image` e `window.hud`; carregar `src/world/itensChao.js`. Substituir `window.snapshotDungeon` por `{ registrarItem(id, qtd) { chamadas.push([id, qtd]); return true; } }`. Assertions:

- `adicionarAoInventario('berry_oran', 2)` registra `['berry_oran', 2]`.
- Segunda chamada com o mesmo id registra outra vez (acumulo por id e feito no snapshot).
- Com `window.inventarioJogador` cheio (capacidade via `obterCapacidadeBolsa` mockada para o tamanho atual) e id novo, retorna `false` e nao registra.
- Com id vazio (`''`), retorna `false` e nao registra.
- Sem `window.snapshotDungeon`, a funcao continua funcionando (ausencia e best-effort).

- [x] **Step 2: Rodar o teste e confirmar que falha**

Run: `node tools/test_registro_itens_dungeon_headless.cjs`
Expected: FAIL porque `adicionarAoInventario` ainda nao chama `registrarItem`.

- [x] **Step 3: Implementar o registro**

Logo antes do `return true` de `adicionarAoInventario`, chamar `window.snapshotDungeon?.registrarItem?.(id, qtd)` dentro de `try/catch` vazio (registro e best-effort e nao pode impedir a coleta). Nao mudar a logica de empilhamento, sprites ou `shopUnpaid`.

- [x] **Step 4: Rodar o teste e confirmar que passa**

Run: `node tools/test_registro_itens_dungeon_headless.cjs`
Expected: todos os asserts OK.

- [x] **Step 5: Commit**

```bash
git add src/world/itensChao.js tools/test_registro_itens_dungeon_headless.cjs
git commit -m "feat: registrar itens coletados na dungeon"
```

---

### Task 3: Tela de resultado em canvas proprio

**Files:**
- Create: `src/ui/telaResultadoDungeon.js`
- Create: `tools/test_tela_resultado_dungeon_headless.cjs`

**Interfaces:**
- Consumes: relatorio de `window.snapshotDungeon.finalizar(motivo)` (Task 1) e `window.ITENS_PMDO[id].nomePt` para nomes.
- Produces: `window.TelaResultadoDungeon` (classe) com `constructor(canvas)`, `abrir(relatorio, aoFechar)`, `fechar()`, `desenhar()`. `abrir` retorna `true` quando iniciou e `false` quando ja estava aberta.

- [x] **Step 1: Escrever o teste que falha**

`tools/test_tela_resultado_dungeon_headless.cjs`: mock de canvas com `getContext()` devolvendo um ctx com `fillRect`, `fillText`, `strokeRect`, `save`, `restore`, `measureText` e propriedades atributiveis; `document.getElementById` devolvendo null; `requestAnimationFrame`/`cancelAnimationFrame` mockados; `window.addEventListener`/`removeEventListener` contabilizados. Carregar `src/data/itensPmdo.js`, `src/core/snapshotDungeon.js` (para o relatorio) e `src/ui/telaResultadoDungeon.js`. Assertions:

- `abrir(relatorio, cb)` retorna `true`, registra 2 listeners (`keydown`, `pointerdown`) e desenha o titulo `DUNGEON CONCLUIDA` (verificar texto desenhado via ctx mock).
- Com relatorio de fuga (`motivo: 'fugir'`), desenha `FUGIU DA DUNGEON`; com `motivo: 'escapou'` (Orbe), desenha `ESCAPOU DA DUNGEON`; com derrota, desenha `DERROTA`.
- Itens do relatorio aparecem no desenho com `qtd` e nome do catalogo.
- `SUPPLY ANALYSIS` aparece como area reservada, sem dados.
- Simular clique dentro do retangulo do botao (`x: 520..620, y: 420..452`) chama `cb` uma vez; um segundo clique nao chama de novo.
- `fechar()` remove os 2 listeners e cancela o quadro; chamar `fechar()` duas vezes nao lanca excecao.

- [x] **Step 2: Rodar o teste e confirmar que falha**

Run: `node tools/test_tela_resultado_dungeon_headless.cjs`
Expected: FAIL com `window.TelaResultadoDungeon` indefinido.

- [x] **Step 3: Implementar `src/ui/telaResultadoDungeon.js`**

Classe no padrao de `src/ui/lobby.js`: `constructor(canvas)` pega `getContext('2d')`, desliga `imageSmoothingEnabled`, guarda `rodando = false`, `idQuadro = null`, `aoFechar = null`. `abrir(relatorio, aoFechar)` guarda os dados, instala listeners com `capture: true`, inicia o loop com `requestAnimationFrame` e retorna `true`. `desenhar()` limpa o canvas com `#0c1724`, desenha moldura `#3c6f9c`, titulo por motivo (`concluida` -> `DUNGEON CONCLUIDA`, `fugir` -> `FUGIU DA DUNGEON`, `escapou` -> `ESCAPOU DA DUNGEON`, `derrota` -> `DERROTA`), lista de itens em coluna esquerda, deltas de nivel/EXP/ouro e rank/fama em coluna direita, area reservada `SUPPLY ANALYSIS - EM PREPARACAO` e botao `CONTINUAR` em `{ x: 520, y: 420, w: 100, h: 32 }`. Para `semSnapshot`, desenhar `DADOS DE ENTRADA INDISPONIVEIS` no lugar dos deltas. `fechar()` para o loop, remove listeners, limpa `aoFechar` antes de chama-lo (evita duplo disparo) e chama o callback. Textos apenas em pt-BR e sem Unicode decorativo.

- [x] **Step 4: Rodar o teste e confirmar que passa**

Run: `node tools/test_tela_resultado_dungeon_headless.cjs`
Expected: todos os asserts OK.

- [x] **Step 5: Commit**

```bash
git add src/ui/telaResultadoDungeon.js tools/test_tela_resultado_dungeon_headless.cjs
git commit -m "feat: tela de resultado da dungeon"
```

---

### Task 4: Integracao na saida, parada da BGM e derrota

**Files:**
- Modify: `jogo.html:389` (HTML inline: nova div/canvas), `jogo.html:390-396` (scripts com cache-busting), `jogo.html:397-405` (instancia), `jogo.html:707-745` (`iniciarPartidaComDungeon`), `jogo.html:963-985` (`mudarAndar`), `jogo.html:1097-1148` (`sairDaDungeon`), `jogo.html:1164-1168` (loop), `src/turns/turnos.js:486`
- Modify: `CHANGELOG.md`
- Create: `tools/test_integracao_resultado_dungeon_headless.cjs`

**Interfaces:**
- Consumes: `window.snapshotDungeon.iniciar/finalizar` (Task 1), `window.TelaResultadoDungeon` (Task 3), `window.audio.pararBGM(fadeMs)` (ja existente em `src/audio/audioManager.js:406`).
- Produces: `window.telaResultadoDungeon`, instancia unica criada no boot.

- [x] **Step 1: Escrever o teste de contrato que falha**

`tools/test_integracao_resultado_dungeon_headless.cjs` le `jogo.html`, `src/turns/turnos.js` e `CHANGELOG.md` como texto. Assertions:

- `jogo.html` contem `<div id="tela-resultado"` e `<canvas id="resultado-canvas"`.
- `jogo.html` carrega `src/core/snapshotDungeon.js?v=20261129_r2_3_1_resultado`, `src/ui/telaResultadoDungeon.js?v=20261129_r2_3_1_resultado`, `src/world/itensChao.js?v=20261129_r2_3_1_resultado` e `src/turns/turnos.js?v=20261129_r2_3_1_resultado`.
- Dentro do corpo de `window.sairDaDungeon = function(...)`, existem `window.audio?.pararBGM?.(500)`, `const motivoRelatorio`, `window.snapshotDungeon?.finalizar?.(motivoRelatorio)` e `window.telaResultadoDungeon?.abrir?.(relatorio, () => window.mostrarLobby?.())`.
- No corpo de `sairDaDungeon`, `window.mostrarLobby?.()` aparece apenas dentro do callback passado para `abrir` e no fallback da ultima linha, nunca como chamada direta no meio do corpo.
- `iniciarPartidaComDungeon` contem `window.snapshotDungeon?.iniciar?.()` e `window._resultadoDerrotaDisparado = false`.
- `src/turns/turnos.js:486` contem `window.sairDaDungeon?.('derrota')` com guarda `window.jogoIniciado && !window._resultadoDerrotaDisparado`.
- `CHANGELOG.md` contem `Tela de resultado da dungeon`.

- [x] **Step 2: Rodar o teste e confirmar que falha**

Run: `node tools/test_integracao_resultado_dungeon_headless.cjs`
Expected: FAIL pela ausencia da div/canvas e das chamadas.

- [x] **Step 3: Integrar**

Em `jogo.html`:

1. Logo apos `</div>` do `game-container` (linha 389), inserir `<div id="tela-resultado" style="display:none;"><canvas id="resultado-canvas" width="640" height="480"></canvas></div>`.
2. Adicionar as duas novas `<script>` com o sufixo `20261129_r2_3_1_resultado`, atualizar o sufixo de `itensChao.js` e `turnos.js`, carregando `snapshotDungeon.js` antes de `itensChao.js` e `telaResultadoDungeon.js` depois de `resumoEquipe.js`.
3. Depois de `window.lobbyCena = ...` (linha 404), instanciar `window.telaResultadoDungeon = (typeof TelaResultadoDungeon === 'function' && document.getElementById('resultado-canvas')) ? new TelaResultadoDungeon(document.getElementById('resultado-canvas')) : null;`.
4. No inicio de `iniciarPartidaComDungeon`, apos o guard de `jogoIniciado`, chamar `window.snapshotDungeon?.iniciar?.()` e `window._resultadoDerrotaDisparado = false`.
5. Em `sairDaDungeon`, apos o save do checkpoint e antes de fechar menus: chamar `window.audio?.pararBGM?.(500)`. Calcular `const motivoRelatorio = (motivoNormalizado === 'fugir' && !(opcoes && opcoes.penalidade === true)) ? 'escapou' : motivoNormalizado;`. No lugar de `window.mostrarLobby?.()`, montar `const relatorio = window.snapshotDungeon?.finalizar?.(motivoRelatorio) || null;` e chamar `window.telaResultadoDungeon?.abrir?.(relatorio, () => window.mostrarLobby?.())`; se a instancia nao existir, chamar `window.mostrarLobby?.()` diretamente (fallback). Mostrar `tela-resultado` antes de abrir e esconde-la no callback.
6. No loop `desenhoCompletoLoop`, manter o `return` de `!window.jogoIniciado` (a tela tem loop proprio).

Em `src/turns/turnos.js:486`, trocar o ramo de derrota por: verificar `window.jogoIniciado && !window._resultadoDerrotaDisparado` antes de qualquer acao; se verdadeiro, marcar `window._resultadoDerrotaDisparado = true` e chamar `window.sairDaDungeon?.('derrota')`; em seguida `mudarEstado`/`return null` como hoje. A flag e zerada em `iniciarPartidaComDungeon`, uma vez por dungeon, e impede disparo duplo em turnos seguintes.

Em `CHANGELOG.md`, adicionar entrada com `Tela de resultado da dungeon`, itens, deltas, rank, parada da BGM e Supply Analysis reservado.

- [x] **Step 4: Rodar o teste de contrato e todos os testes do projeto**

Run: `node tools/test_integracao_resultado_dungeon_headless.cjs`
Expected: todos os asserts OK.

Run: `node tools/test_snapshot_dungeon_headless.cjs && node tools/test_registro_itens_dungeon_headless.cjs && node tools/test_tela_resultado_dungeon_headless.cjs && node tools/test_traps.js`
Expected: zero falhas.

Run (suíte completa): `node tools/test_*_headless.cjs`
Expected: zero falhas.

- [x] **Step 5: Commit e publicar**

```bash
git add jogo.html src/turns/turnos.js CHANGELOG.md
git commit -m "feat: integrar tela de resultado e parar musica da dungeon"
git push origin main
```

Antes do commit, conferir `git diff --name-only`: nenhum dos 30 arquivos do dono pode entrar no `git add`.

## Self-Review

- Spec coverage: itens adquiridos (T1 acumulo + T2 registro), deltas de EXP/nivel/ouro (T1), rank/fama no final (T1), tela sempre (T4 conclusao/fuga/derrota), BGM (T4), Supply Analysis reservado (T3), sem snapshot (T1 e T3), Shape do canvas (T3), CHANGELOG e cache-busting (T4). Sem lacunas.
- Tipos consistentes: `relatorio` e o objeto retornado por `finalizar`; `itens` e sempre array de `{ id, nome, qtd }`; `deltas` e objeto ou `null`; callback `aoFechar` e uma funcao sem argumentos.
- Fora de escopo: grafico Supply Analysis real, persistencia de historico e regra canonica de fama (o valor 100 e extensao explicita do POMD IDLE).
