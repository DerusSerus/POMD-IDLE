# Fundo da Area Luminosa com o ground do Luminous Spring - Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fazer a Area Luminosa usar o ground canonico `luminous_spring` do PMDO como fundo, com recorte proporcional e veu escuro, mantendo MenuBG como fallback.

**Architecture:** O PNG ja renderizado no prototipo descartavel vira `assets/grounds/luminous_spring.png`. `src/ui/cidadeModo.js` carrega esse PNG com `new Image()` no mesmo ponto em que hoje carrega o MenuBG e troca `desenharFundoArea()` para desenhar o ground com `cover` central na faixa `(0, 64, 640, 344)`, seguido de um veu translucido. O output do canvas, as regioes de clique e as regras de evolucao nao mudam.

**Tech Stack:** JavaScript ES6 modular no navegador, canvas 2D, testes headless em Node (`node:assert`/`fs`/`eval`), PNG binario versionado.

**Spec:** `docs/superpowers/specs/2026-11-28-area-luminosa-ground-design.md`

## Global Constraints

- Idioma de respostas, comentarios e mensagens de log: pt-BR. Sem emojis ou simbolos decorativos em arquivos do projeto.
- Projeto ativo: `F:\POMD IDLE\`. Nao editar copias em worktree.
- Toda funcionalidade nova passa por RED (teste falhando) antes do GREEN.
- Validacao obrigatoria antes de encerrar: suite completa de `tools/test_*`, `node --check` nos arquivos alterados, `git diff --check`, conferencia no navegador e pergunta ao usuario sobre o teste.
- Nao incluir no commit os arquivos sujos pre-existentes: `assets/ui/type_icons/`, `src/world/shopSystem.js` e outros changes fora da lista de cada task.
- `src/ui/cidadeModo.js` e `tools/test_cidade_lobby_headless.cjs` devem usar o mesmo sufixo de cache-busting de `jogo.html`.

## Review Focus

- Imagem ainda carregando (`complete === false` ou `naturalWidth === 0`): deve cair no MenuBG sem excecao e sem deixar a janela vazia. Task 2, teste de fallback.
- `window.menuBolsa` presente com 9-patch: o fundo da area deve continuar sendo o ground; o 9-patch continua valendo para janelas e botoes. Task 2, teste com `menuBolsa` ativo.
- Proporcao do mapa 600x600 na janela 640x344: `sx=0`, `sy≈138.75`, `sw=600`, `sh≈322.5`, destino `(0,64,640,344)`, sem distorcao. Task 1, teste de cover.
- Legibilidade: veu escuro `#07101d` com `globalAlpha=0.28` pintado logo apos o ground e antes de titulo/cards/botoes. Task 1, teste do veu.
- Cache do navegador: sufixo novo em `jogo.html` e no teste de lobby, senao o dono do jogo ve o fundo antigo. Task 3, teste de cache-busting.

---

### Task 1: Extrair o PNG e escrever o teste RED

**Files:**
- Create: `assets/grounds/luminous_spring.png`
- Create: `tools/test_area_ground_headless.cjs`
- Modify: `tools/test_cidade_modo_headless.cjs` (fake `Image` e `drawImage` com 9 argumentos; check do fundo)

**Interfaces:**
- Consumes: `prototipo-guild-hut-mapa.html`, objeto `MAPS`, entrada com `id === 'luminous_spring'` e campo `src` em `data:image/png;base64,...`.
- Produces: `assets/grounds/luminous_spring.png` com 600x600 px; constantes esperadas pelo teste: `LUMINOUS_GROUND = 'assets/grounds/luminous_spring.png'`, `VEU_AREA_COR = '#07101d'`, `VEU_AREA_ALPHA = 0.28`, faixa `(0, 64, 640, 344)`.

- [ ] **Step 1: Extrair o PNG do prototipo**

Ler o HTML do prototipo, localizar a entrada `luminous_spring`, decodificar apenas o base64 do campo `src` e gravar em `assets/grounds/luminous_spring.png`. Conferir pelo cabecalho PNG que a largura e a altura sao 600. Nao re-renderizar tiles e nao alterar o prototipo.

- [ ] **Step 2: Escrever o teste do asset e do desenho**

Em `tools/test_area_ground_headless.cjs`: verificar `fs.existsSync` do PNG, dimensoes 600x600 pelo cabecalho, presenca da string `assets/grounds/luminous_spring.png` em `src/ui/cidadeModo.js`, presenca de `VEU_AREA_ALPHA = 0.28` e de um `drawImage` com 9 argumentos. Em `tools/test_cidade_modo_headless.cjs`: fazer o `Image` falso devolver `naturalWidth = naturalHeight = 600` quando `src` termina em `luminous_spring.png`; fazer `drawImage` registrar `arguments.length`, `sx`, `sy`, `sw`, `sh`, `dx`, `dy`, `dw`, `dh` e o `globalAlpha` corrente; trocar o check 'a Area Luminosa desenha o fundo MenuBG do PMDO' por checks de ground, cover, veu e fallback.

- [ ] **Step 3: Rodar os testes e confirmar RED**

Run: `node tools/test_area_ground_headless.cjs` e `node tools/test_cidade_modo_headless.cjs`
Expected: falhas nos checks do PNG, do `src`, do `drawImage` com cover, do veu e do fallback.

- [ ] **Step 4: Commit do teste e do asset**

```bash
git add assets/grounds/luminous_spring.png tools/test_area_ground_headless.cjs tools/test_cidade_modo_headless.cjs
git commit -m "test: RED do fundo Luminous Spring na Area Luminosa"
```

### Task 2: Implementar o fundo do ground em cidadeModo.js

**Files:**
- Modify: `src/ui/cidadeModo.js:21-22` (declaracao das imagens)
- Modify: `src/ui/cidadeModo.js:123-141` (`desenharFundoArea`)
- Modify: `src/ui/cidadeModo.js:462-467` (carregamento e `onload`)

**Interfaces:**
- Consumes: `assets/grounds/luminous_spring.png` e as constantes da Task 1.
- Produces: `window.CidadeModo.criar()` continua com a mesma assinatura e retorna a mesma `api`; `desenharFundoArea()` passa a preferir o ground.

- [ ] **Step 1: Declarar e carregar a imagem do ground**

Adicionar `const fundoGround = new Image();` ao lado de `fundoArea`. No Bloco de carregamento, registrar `fundoGround.onload = () => desenhar();` e `fundoGround.src = 'assets/grounds/luminous_spring.png';` antes do `desenhar()` final.

- [ ] **Step 2: Reescrever `desenharFundoArea()`**

Assinatura sem parametros, mesmo retorno implicito. Se `fundoGround` estiver pronto (`complete !== false` e `naturalWidth > 0` e `naturalHeight > 0`): calcular `escala = Math.max(640 / naturalWidth, 344 / naturalHeight)`, `sw = 640 / escala`, `sh = 344 / escala`, `sx = (naturalWidth - sw) / 2`, `sy = (naturalHeight - sh) / 2`; chamar `ctx.drawImage(fundoGround, sx, sy, sw, sh, 0, 64, 640, 344)`; pintar `retangulo(0, 64, 640, 344, '#07101d')` com `ctx.globalAlpha = 0.28` e restaurar `ctx.globalAlpha = 1`. Caso contrario, executar o código atual do MenuBG (9-patch translucido de `window.menuBolsa` ou `ctx.drawImage(fundoArea, 0, 64, 640, 344)`).

- [ ] **Step 3: Rodar os dois testes e confirmar GREEN**

Run: `node tools/test_area_ground_headless.cjs` e `node tools/test_cidade_modo_headless.cjs`
Expected: todos os checks passando, incluindo fallback e `menuBolsa` ativo.

- [ ] **Step 4: Commit da implementacao**

```bash
git add src/ui/cidadeModo.js
git commit -m "feat: Area Luminosa usa o ground Luminous Spring como fundo"
```

### Task 3: Cache-busting, CHANGELOG e validacao final

**Files:**
- Modify: `jogo.html` (tag `<script>` de `cidadeModo.js`)
- Modify: `tools/test_cidade_lobby_headless.cjs` (expectativa da tag)
- Modify: `CHANGELOG.md`
- Modify: `docs/superpowers/specs/2026-11-28-area-luminosa-ground-design.md` e `docs/superpowers/plans/2026-11-28-area-luminosa-ground.md` (versionar spec e plano aprovados)

**Interfaces:**
- Consumes: implementacao da Task 2.
- Produces: sufixo `cidadeModo.js?v=20261128_ground_luminous` em tres arquivos; entrada nova no CHANGELOG.

- [ ] **Step 1: Atualizar o cache-busting**

Trocar `cidadeModo.js?v=20261128_botoes_cinzas` por `cidadeModo.js?v=20261128_ground_luminous` em `jogo.html` e na expectativa de `tools/test_cidade_lobby_headless.cjs`.

- [ ] **Step 2: Registrar no CHANGELOG**

Adicionar secao curta `### Alterado (2026-11-28) -- Fundo da Area Luminosa` descrevendo o PNG extraido, o cover com veu, o fallback e a validacao.

- [ ] **Step 3: Validar tudo**

Run: todos os `tools/test_*` via `node`, `node --check` em `src/ui/cidadeModo.js` e nos testes alterados, `git diff --check`.
Expected: suite sem `FALHOU`, checks com codigo 0. Depois recarregar `jogo.html` com cache ignorado no navegador, abrir a Area Luminosa e conferir o ground, a legibilidade dos cards e o console sem erros.

- [ ] **Step 4: Commit e push**

```bash
git add jogo.html tools/test_cidade_lobby_headless.cjs CHANGELOG.md docs/superpowers/specs/2026-11-28-area-luminosa-ground-design.md docs/superpowers/plans/2026-11-28-area-luminosa-ground.md
git commit -m "docs: registra fundo Luminous Spring e atualiza cache-busting"
git push
```
