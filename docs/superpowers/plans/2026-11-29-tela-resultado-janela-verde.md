# Tela de resultado com janela verde e icones Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fazer a tela de resultado da dungeon usar a janela verde com os sprites da bolsa e mostrar os icones 16x16 dos itens obtidos.

**Architecture:** O modulo da tela, dono de um canvas proprio, passa a carregar `MenuBG.png` e `MenuBorder.png` como a bolsa, desenha o fundo 9-patch translucido, o conteudo das abas e a borda por cima. Os icones vem de `assets/itens/<sprite>.png`, com o sprite resolvido pelo id em `window.ITENS_PMDO`.

**Tech Stack:** JavaScript ES6 em arquivos `window.*`, canvas 2D, testes headless em Node.

**Spec:** `docs/superpowers/specs/2026-11-29-tela-resultado-janela-verde-design.md`

## Global Constraints

- Usar somente o servidor HTTP do dono na porta 8001; nao abrir nem fechar outro servidor.
- Nao alterar os 30 arquivos em edicao do dono; conferir `git diff --cached --name-only` antes de cada commit.
- TDD RED/GREEN por tarefa; sem emojis ou simbolos decorativos.
- Cache-busting `?v=20261129_r2_3_4_janela_verde` em todo JS tocado.
- Antes de publicar: rodar todos os `node tools/test_*_headless.cjs` e `node tools/test_traps.js`.
- Perguntar ao dono se ele consegue testar no navegador antes de encerrar.

## Review Focus

- Imagens da janela nao prontas: precisa cair no fallback `#2fa84f` sem erro. Teste na Task 1.
- Borda precisa ser desenhada depois de todo o conteudo, como `MenuBase.Draw`. Teste na Task 1.
- Item sem `sprite` no catalogo: segue com texto e quantidade, sem `drawImage` e sem erro. Teste na Task 2.
- Mais de seis itens coletados: sem `NaN`, sem sobrepor o botao CONTINUAR. Teste na Task 2.
- Versao antiga em cache: o script `telaResultadoDungeon.js` precisa da versao `r2_3_4_janela_verde`. Teste na Task 2.

---

### Task 1: Janela verde da bolsa

**Files:**
- Modify: `src/ui/telaResultadoDungeon.js`
- Modify: `tools/test_tela_resultado_paginas_headless.cjs`

**Interfaces:**
- Consumes: `assets/ui/pmdo/MenuBG.png`, `assets/ui/pmdo/MenuBorder.png`, o padrao 9-patch de `src/ui/menuBolsa.js:263-289,766-771`.
- Produces: `desenhar9Patch(ctx, img, x, y, w, h, origemX, origemY)`, `desenharJanelaFallback(ctx, x, y, largura, altura)` e `_imagensProntas()` no modulo da tela; contrato `abrir/fechar/desenhar/irParaPagina/paginaAtual` inalterado.

- [ ] **Step 1: Escrever o teste que falha**

Em `tools/test_tela_resultado_paginas_headless.cjs`, instrumentar `ctx.drawImage` para registrar `{ src, args }` usando `imagem.src`, e `global.Image` para guardar o `src` e aceitar um modo `complete = false`. Assertions:
- Durante `abrir()`, exists `drawImage` com `MenuBG.png` e outro com `MenuBorder.png`.
- Um `drawImage` de borda ocorre depois do ultimo `fillText` de conteudo da aba FAMA.
- Com imagens marcadas como nao prontas (`complete = false`), `ctx.strokeStyle` recebe `#2fa84f` e nenhum `drawImage` de janela ocorre.

- [ ] **Step 2: Rodar o teste e confirmar RED**

Run: `node tools/test_tela_resultado_paginas_headless.cjs`
Expected: falha nas assertions de `MenuBG/MenuBorder` e de fallback.

- [ ] **Step 3: Implementar a janela**

No construtor, criar `this._imgJanela = { bg: new Image(), borda: new Image() }` com os mesmos `src` da bolsa. Adicionar `_imagensProntas()`, `desenhar9Patch(...)` (tile 8, mesma sequencia cantos/arestas/centro da bolsa) e `desenharJanelaFallback(...)` com `rgba(32, 32, 32, 0.78)`, `lineWidth 2` e `#2fa84f`. Em `desenhar()`, desenhar o fundo 9-patch com `globalAlpha = 0.78` antes do cabecalho, e a borda 9-patch em `(0, 0)` depois de todo o conteudo e antes do `ctx.restore()`. Janela em `x=16, y=16, largura=largura-32, altura=altura-32`.

- [ ] **Step 4: Rodar os testes e confirmar GREEN**

Run: `node tools/test_tela_resultado_paginas_headless.cjs && node tools/test_tela_resultado_dungeon_headless.cjs`
Expected: ambos passam sem `FALHOU`.

- [ ] **Step 5: Commit**

```bash
git add src/ui/telaResultadoDungeon.js tools/test_tela_resultado_paginas_headless.cjs docs/superpowers/plans/2026-11-29-tela-resultado-janela-verde.md
git commit -m "feat: janela verde da bolsa na tela de resultado"
```

### Task 2: Icones dos itens e publicacao

**Files:**
- Modify: `src/ui/telaResultadoDungeon.js`
- Modify: `tools/test_tela_resultado_paginas_headless.cjs`
- Modify: `tools/test_tela_resultado_dungeon_headless.cjs`
- Modify: `jogo.html`
- Modify: `tools/test_integracao_resultado_dungeon_headless.cjs`
- Modify: `CHANGELOG.md`

**Interfaces:**
- Consumes: `relatorio.itens` (`id`, `nome`, `qtd`), `window.ITENS_PMDO[id].sprite`, `assets/itens/<sprite>.png`.
- Produces: `_obterImgItem(id)` retornando `Image` ou `null`, com cache por sprite em `this._imgItens`; rodape da aba EQUIPE com icone 16x16 por item.

- [ ] **Step 1: Escrever o teste que falha**

Em `tools/test_tela_resultado_paginas_headless.cjs`, assertions:
- Depois de `irParaPagina(1)`, exists `drawImage` com `src === 'assets/itens/Berry_Oran.png'` e tamanho 16x16.
- Um item com id desconhecido (`{ id: 'item_sem_sprite', nome: 'Item', qtd: 1 }`) nao gera `drawImage` de icone e nao lanca erro.
- Com sete itens, nenhum texto contem `NaN` e o ultimo item desenhado fica acima de `y=410`.
Em `tools/test_tela_resultado_dungeon_headless.cjs`, manter a verificacao de `Fruta Pecha` na aba EQUIPE apos `irParaPagina(1)`.

- [ ] **Step 2: Rodar o teste e confirmar RED**

Run: `node tools/test_tela_resultado_paginas_headless.cjs`
Expected: falha no `drawImage` do icone.

- [ ] **Step 3: Implementar os icones**

Adicionar `_obterImgItem(id)`: resolver `window.ITENS_PMDO[id].sprite`, criar e cachear `new Image()` com `src = 'assets/itens/' + sprite + '.png'`, retornar `null` sem sprite. No rodape da aba EQUIPE, desenhar ate seis itens em duas linhas de tres colunas (`x = 40, 230, 420`; `y = 368, 388`), com `drawImage(icone, x, y - 12, 16, 16)` quando pronto e `fillRect` escuro 16x16 como fallback; nome truncado a 12 caracteres e `x<qtd>` ao lado. `SUPPLY ANALYSIS` vai para `y=436`, fora da area dos itens.

- [ ] **Step 4: Integrar e rodar a suite**

Em `jogo.html`, trocar apenas a URL de `src/ui/telaResultadoDungeon.js` para `?v=20261129_r2_3_4_janela_verde` e atualizar apenas essa entrada em `tools/test_integracao_resultado_dungeon_headless.cjs`. Acrescentar entrada no `CHANGELOG.md`. Rodar todos os `node tools/test_*_headless.cjs` e `node tools/test_traps.js`; zero falhas. Validar no navegador da porta 8001 que a janela aparece verde, os icones aparecem na aba EQUIPE e as abas continuam trocando.

- [ ] **Step 5: Commit e push**

```bash
git add src/ui/telaResultadoDungeon.js tools/test_tela_resultado_paginas_headless.cjs tools/test_tela_resultado_dungeon_headless.cjs jogo.html tools/test_integracao_resultado_dungeon_headless.cjs CHANGELOG.md docs/superpowers/plans/2026-11-29-tela-resultado-janela-verde.md
git commit -m "feat: icones dos itens e janela verde na tela de resultado"
git push
```
