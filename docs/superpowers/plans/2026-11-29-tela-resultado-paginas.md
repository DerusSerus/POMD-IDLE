# Tela de resultado em paginas Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Transformar a tela de resultado da dungeon em duas abas (Fama e Equipe) e resetar o minimapa na saida.

**Architecture:** O snapshot passa a capturar a equipe inteira na entrada; a tela de resultado, dona de um canvas e de um loop proprio, troca de pagina por clique nas abas ou setas do teclado; a integracao em `jogo.html` continua abrindo a tela no lugar de voltar ao lobby imediatamente.

**Tech Stack:** JavaScript ES6 em arquivos `window.*` carregados por `<script>` em `jogo.html`, canvas 2D, testes headless em Node (`tools/test_*_headless.cjs`).

**Spec:** `docs/superpowers/specs/2026-11-29-tela-resultado-paginas-design.md`

## Global Constraints

- Usar somente o servidor HTTP do dono na porta 8001; nao abrir nem fechar outro servidor.
- Nao alterar os 30 arquivos em edicao do dono; conferir `git diff --cached --name-only` antes de cada commit e incluir apenas os arquivos da tarefa.
- TDD RED/GREEN por tarefa: escrever o teste, ver falhar, implementar o minimo, ver passar.
- Cache-busting `?v=20261129_r2_3_2_paginas` em todo JS tocado; versao antiga `20261129_r2_3_1_resultado` deve ser atualizada nos testes de contrato que a citam.
- Antes de publicar: rodar `node tools/test_*_headless.cjs` e `node tools/test_traps.js`.
- Sem emojis ou simbolos decorativos em codigo, documentacao e mensagens.

## Review Focus

- Relatorio sem snapshot (`semSnapshot: true`): nenhuma aba pode lancar erro ou mostrar `NaN`; ambas exibem `DADOS DE ENTRADA INDISPONIVEIS`. Teste na Task 2.
- Aliado sem `calcularExpNecessariaAliado` ou sem `expAtual`: delta deve ser 0, nunca `NaN`. Teste na Task 1.
- Rank `grandmaster` (`fameToNext: 0`, `next: null`): barra completa e texto `MAXIMO`, sem divisao por zero. Teste na Task 2.
- Clique nas abas nao pode fechar a tela; apenas CONTINUAR/Enter/Escape fecham. Teste na Task 2.
- `minimap.reiniciar()` so na saida da dungeon: nao pode ser chamado na troca de andar alem dos pontos ja existentes. Teste na Task 3.

---

### Task 1: Captura da equipe no snapshot

**Files:**
- Modify: `src/core/snapshotDungeon.js:75-103,120-181`
- Create: `tools/test_snapshot_equipe_resultado_headless.cjs`

**Interfaces:**
- Consumes: `window.expAcumulada(nivel, expAtual, fnNecessaria)` (propria do modulo), `window.player`, `window.listaAliados`.
- Produces: `relatorio.equipe` = array de `{ chave, nome, nivelAntes, nivelDepois, expAntes, expDepois, deltaExp }`; chaves `lider` e `aliado-1..3`. `deltas`, `rank`, `itens`, `serie` e `totais` permanecem intactos.

- [ ] **Step 1: Escrever o teste que falha**

`tools/test_snapshot_equipe_resultado_headless.cjs` carrega `src/data/itensPmdo.js`, `src/data/ranksPmdo.js` e `src/core/snapshotDungeon.js` com `(0, eval)` apos definir `global.window = globalThis`. Montar `window.player = { nome: 'Pikachu', nivel: 2, expAtual: 10, calcularExpNecessaria: () => 100 }` e `window.listaAliados = [{ nome: 'Bulbasaur', nivel: 3, expAtual: 20, calcularExpNecessariaAliado: () => 80 }, { nome: 'Squirtle', nivel: 1, expAtual: 0 }]`. Assertions:
- `iniciar()` retorna objeto com `equipe` de 3 itens, chaves `['lider','aliado-1','aliado-2']` e `expTotal` finito em cada um.
- Depois de alterar nivel/EXP do lider e do primeiro aliado, `finalizar('concluida').equipe` contem `deltaExp` igual a `expDepois - expAntes` para os dois, `nivelAntes`/`nivelDepois` corretos e `deltaExp === 0` para o aliado sem funcao de EXP.
- `relatorio.itens` e `relatorio.rank` continuam presentes.

- [ ] **Step 2: Rodar o teste e confirmar RED**

Run: `node tools/test_snapshot_equipe_resultado_headless.cjs`
Expected: falha em `equipe` ausente no retorno de `iniciar()`.

- [ ] **Step 3: Implementar a captura da equipe**

Em `iniciar()`, montar `equipe` com o lider (`chave: 'lider'`, funcao `calcularExpNecessaria`) e cada aliado de `window.listaAliados` (`chave: 'aliado-' + (i+1)`, funcao `calcularExpNecessariaAliado`), usando `expAcumulada` para `expTotal`. Guardar no `snapshot` e devolver copia no retorno. Em `finalizar()`, para cada membro capturado localizar o correspondente no estado final e produzir `relatorio.equipe` com os sete campos da interface. Valores ausentes viram 0; nunca `NaN`.

- [ ] **Step 4: Rodar o teste e confirmar GREEN**

Run: `node tools/test_snapshot_equipe_resultado_headless.cjs && node tools/test_snapshot_dungeon_headless.cjs`
Expected: ambos passam sem `FALHOU`.

- [ ] **Step 5: Commit**

```bash
git add src/core/snapshotDungeon.js tools/test_snapshot_equipe_resultado_headless.cjs
git commit -m "feat: capturar equipe no snapshot da dungeon"
```

### Task 2: Tela com abas de Fama e Equipe

**Files:**
- Modify: `src/ui/telaResultadoDungeon.js:1-187`
- Modify: `tools/test_tela_resultado_dungeon_headless.cjs` (ajustar para as duas abas)
- Create: `tools/test_tela_resultado_paginas_headless.cjs`

**Interfaces:**
- Consumes: `relatorio.rank` (`rankAntes`, `rankDepois`, `fameAntes`, `fameDepois`, `promocoes`), `relatorio.deltas.ouro`, `relatorio.equipe`, `relatorio.itens`, `window.RANKS_PMDO`, `window.portraitRend.desenharRetrato`.
- Produces: `tela.pagina` (0 = FAMA, 1 = EQUIPE), `tela.irParaPagina(indice)`, `tela.paginaAtual()`; contrato existente `abrir/fechar/desenhar` inalterado.

- [ ] **Step 1: Escrever o teste que falha**

`tools/test_tela_resultado_paginas_headless.cjs` reutiliza o mock de canvas/ctx do teste atual e carrega `src/data/ranksPmdo.js` e `src/ui/telaResultadoDungeon.js`. Assertions:
- `abrir()` comeca na pagina 0; textos `FAMA ANTERIOR`, `FAMA GANHA`, `RANK:` e `FALTAM` aparecem; `ITENS OBTIDOS` nao aparece.
- `irParaPagina(1)` mostra `EXP:` com antes/final/delta, `ITENS OBTIDOS` e `SUPPLY ANALYSIS - EM PREPARACAO`.
- Clique no retangulo da aba EQUIPE (`{ x: 160, y: 70, w: 120, h: 26 }`) troca para pagina 1 sem chamar o callback; clique em CONTINUAR chama uma vez.
- `keydown` com `ArrowRight` avanca e `ArrowLeft` volta; `Enter` fecha uma vez.
- Com `rank: { rankAntes: 'grandmaster', rankDepois: 'grandmaster', fameAntes: 150000, fameDepois: 150100 }`, o texto `MAXIMO` aparece e nenhum texto contem `NaN`.
- Com `semSnapshot: true`, ambas as paginas mostram `DADOS DE ENTRADA INDISPONIVEIS`.

- [ ] **Step 2: Rodar o teste e confirmar RED**

Run: `node tools/test_tela_resultado_paginas_headless.cjs`
Expected: falha em `irParaPagina` indefinido.

- [ ] **Step 3: Implementar as duas abas**

Adicionar `pagina`, `irParaPagina(indice)` e `paginaAtual()`. Desenhar cabecalho com titulo fixo e duas abas em `y: 70`. Na pagina Fama, calcular `def = RANKS_PMDO[rankDepois]`, `faltam = def.next ? Math.max(0, def.fameToNext - fameDepois) : null`; desenhar barra com `fillRect` proporcional a `fameDepois / fameToNext` quando ha proximo, e barra cheia com `MAXIMO` quando nao ha. Na pagina Equipe, desenhar ate 4 cards em grade 2x2 com retrato via `window.portraitRend.desenharRetrato` (fallback de letra inicial) e rodape com itens e `SUPPLY ANALYSIS - EM PREPARACAO`. Estender `_tratarPonteiro` para abas antes do botao e `_tratarTeclado` para setas. Manter listeners `{ capture: true }` e limpeza em `fechar()`.

- [ ] **Step 4: Rodar os testes e confirmar GREEN**

Run: `node tools/test_tela_resultado_paginas_headless.cjs && node tools/test_tela_resultado_dungeon_headless.cjs`
Expected: ambos passam sem `FALHOU`.

- [ ] **Step 5: Commit**

```bash
git add src/ui/telaResultadoDungeon.js tools/test_tela_resultado_paginas_headless.cjs tools/test_tela_resultado_dungeon_headless.cjs
git commit -m "feat: tela de resultado com abas de fama e equipe"
```

### Task 3: Integracao, minimapa e cache-busting

**Files:**
- Modify: `jogo.html` (scripts com cache-busting e `sairDaDungeon`)
- Modify: `CHANGELOG.md`
- Modify: `tools/test_integracao_resultado_dungeon_headless.cjs`
- Modify: `tools/test_iq_hooks_andar_headless.cjs`
- Modify: `tools/test_resumo_equipe_headless.cjs`

**Interfaces:**
- Consumes: `window.minimap.reiniciar()`, `window.telaResultadoDungeon.abrir`, `window.snapshotDungeon.finalizar`.
- Produces: tela aberta na saida com o relatorio contendo `equipe`; minimapa reiniciado na saida.

- [ ] **Step 1: Escrever o teste que falha**

Em `tools/test_integracao_resultado_dungeon_headless.cjs`, dentro do corpo de `sairDaDungeon`, adicionar assertions para `window.minimap?.reiniciar?.()` e para as tres URLs com `?v=20261129_r2_3_2_paginas` (`snapshotDungeon.js`, `telaResultadoDungeon.js`, `itensChao.js`) e `turnos.js`. Atualizar `tools/test_iq_hooks_andar_headless.cjs` e `tools/test_resumo_equipe_headless.cjs` para a versao nova onde citam a antiga.

- [ ] **Step 2: Rodar o teste e confirmar RED**

Run: `node tools/test_integracao_resultado_dungeon_headless.cjs`
Expected: falha na ausencia de `window.minimap?.reiniciar?.()`.

- [ ] **Step 3: Integrar**

Em `sairDaDungeon`, chamar `window.minimap?.reiniciar?.()` logo apos `window.audio?.pararBGM?.(500)`. Trocar o cache-busting dos quatro scripts para `20261129_r2_3_2_paginas`. Acrescentar entradas no `CHANGELOG.md` para as abas, a captura da equipe e o reset do minimapa.

- [ ] **Step 4: Rodar a suite completa**

Run: todos os `node tools/test_*_headless.cjs` e `node tools/test_traps.js`
Expected: zero falhas; validar no navegador do dono na porta 8001 que as abas trocam e que o minimapa limpa ao terminar a dungeon.

- [ ] **Step 5: Commit**

```bash
git add jogo.html CHANGELOG.md tools/test_integracao_resultado_dungeon_headless.cjs tools/test_iq_hooks_andar_headless.cjs tools/test_resumo_equipe_headless.cjs
git commit -m "feat: resetar minimapa e publicar tela em paginas"
git push
```
