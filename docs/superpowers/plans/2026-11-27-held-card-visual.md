# Item equipado visivel no card - Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** mostrar o item segurado como um quadradinho com sprite real sobre o retrato do lider e dos 3 aliados, com borda vermelha quando preso e tooltip, para que "Usar" nao pareca perder o item.

**Architecture:** overlay DOM dentro da `.caixa-mini-avatar` que ja existe em cada card, atualizado por um helper em `PortraitRenderer` chamado a partir de `atualizarMiniaturaLider()` e `_atualizarCardAliadoSlot()`. O canvas do retrato, o HeldSystem e as regras de equipamento nao sao alterados.

**Tech Stack:** JavaScript ES6 (IIFE/class), Canvas 2D, DOM, testes Node.js `.cjs` com mock minimo de DOM.

**Spec:** `docs/superpowers/specs/2026-11-27-held-card-visual-design.md`

## Global Constraints

- Canvas dos retratos: 44x52 px, nao alterar.
- `.caixa-mini-avatar` ja tem `position: relative` e `overflow: hidden`; o overlay vai dentro dela.
- IDs, barras e textos dos cards nao podem mudar (compatibilidade com HUD e `jogo.html`).
- `window.portraitRend.atualizarMiniaturaLider()` ja e chamado a cada frame do loop em `jogo.html`.
- Id do item vem de `window.HeldSystem.getHeldId(ent)`, com fallback para string em `ent.equipadoItem`.
- Sprite vem de `window.ITENS_PMDO[id].sprite`, arquivo em `src/data/itensPmdo.js`; imagem em `assets/itens/<sprite>.png`.
- Projeto exige PT-BR e zero emojis em codigo, UI, logs e documentacao.
- Fora de escopo: TauntEvent, regras de equipamento, cards da aba de organizacao, novo prototipo.

## Review Focus

- Item sem sprite catalogado (id desconhecido): deve esconder o quadradinho, nao gerar 404 — teste em Task 1, caso `sem sprite`.
- Save legado com `equipadoItem` como string (sem `HeldSystem`): deve mostrar o item — teste em Task 1, caso `legado`.
- Item cursed/sticky: borda vermelha e tooltip com `[PRESO]` — teste em Task 1, caso `cursed`.
- Troca e remocao de item enquanto o jogo roda: `src` e `hidden` devem mudar, sem duplicar imagem — teste em Task 1, caso `troca`.
- Slot vazio ou lider ainda nao carregado: quadradinho escondido, sem erro — teste em Task 1, caso `vazio`.

---

### Task 1: Teste headless do quadradinho

**Files:**
- Create: `tools/test_held_card_headless.cjs`

**Interfaces:**
- Consumes: `window.HeldSystem.getHeldId(ent)`, `window.HeldSystem.isHeldCursed(ent)`, `window.ITENS_PMDO[id]`.
- Produces: contrato verificavel de `_atualizarQuadroItem(idQuadro, idImg, entidade)` para Task 2.

- [ ] **Step 1: escrever o teste com mock minimo de DOM**

Crie `tools/test_held_card_headless.cjs` seguindo o padrao de `tools/test_held_headless.cjs`:
`global.window = globalThis`, funcao `load(arquivo)` com `(0, eval)` e contador `total`/`falhas` com `process.on('exit')`.

O mock de `document` deve manter um `Map` de elementos por `id`. `document.createElement(tag)`
retorna objeto com `id`, `className`, `style`, `dataset`, `hidden`, `title`, `children`,
`classList.toggle(nome, ativo)` (guarde os nomes ativos em um `Set`), `appendChild(child)`,
`insertBefore(child, ref)`, `addEventListener()`, `getContext()`, `removeAttribute(nome)`,
`querySelector('img')` (retorna o filho com `tagName === 'img'`) e setter de `innerHTML`
que registra no `Map` todo elemento cujo HTML tenha `id="..."`. Inclua `document.head`, `document.body`,
`viewport-principal` e `window.requestAnimationFrame = () => 0`.

Carregue, nesta ordem: `src/items/heldSystem.js`, `src/ui/PortraitRend.js`. Antes disso,
defina `window.ITENS_PMDO` com:

```js
window.ITENS_PMDO = {
  held_black_belt: { sprite: 'Black_Belt', nomePt: 'Faixa Preta', nomeEn: 'Black Belt' },
  held_assault_vest: { sprite: 'Assault_Vest', nomePt: 'Colete de Assalto', nomeEn: 'Assault Vest' }
};
```

- [ ] **Step 2: escrever as asserções dos cinco casos do Review Focus**

```js
const H = window.HeldSystem;
const pr = window.portraitRend;
const quadro = document.getElementById('held-quadro-lider');
const img = document.getElementById('held-img-lider');

// vazio
pr._atualizarQuadroItem('held-quadro-lider', 'held-img-lider', null);
assert(quadro.hidden === true, 'sem entidade esconde o quadradinho');

// normal
const belts = { equipadoItem: null };
H.setHeld(belts, 'held_black_belt');
pr._atualizarQuadroItem('held-quadro-lider', 'held-img-lider', belts);
assert(quadro.hidden === false, 'com item mostra o quadradinho');
assert(img.src === 'assets/itens/Black_Belt.png', 'sprite resolvido pelo catalogo');
assert(quadro.title.indexOf('Faixa Preta') !== -1, 'tooltip com nome em PT-BR');
assert(quadro.classList.naoContem('preso'), 'item normal sem borda de preso');

// cursed
const vest = { equipadoItem: null };
H.setHeld(vest, { id: 'held_assault_vest', cursed: true });
pr._atualizarQuadroItem('held-quadro-lider', 'held-img-lider', vest);
assert(img.src === 'assets/itens/Assault_Vest.png', 'troca de item atualiza o sprite');
assert(quadro.classList.contem('preso'), 'cursed aplica a classe preso');
assert(quadro.title.indexOf('[PRESO]') !== -1, 'tooltip marca preso');

// sem sprite
H.setHeld(vest, 'held_item_sem_sprite');
pr._atualizarQuadroItem('held-quadro-lider', 'held-img-lider', vest);
assert(quadro.hidden === true, 'id sem sprite esconde o quadradinho (sem 404)');

// legado
const legado = { equipadoItem: 'held_black_belt' };
pr._atualizarQuadroItem('held-quadro-lider', 'held-img-lider', legado);
assert(quadro.hidden === false && img.src === 'assets/itens/Black_Belt.png',
  'save legado com string legada mostra o item');
```

O mock de `classList` deve expor `contem(nome)` e `naoContem(nome)` para as asserções.

- [ ] **Step 3: rodar o teste e confirmar que falha**

Run: `node tools/test_held_card_headless.cjs`
Expected: FAIL com `TypeError: pr._atualizarQuadroItem is not a function` e/ou
`document.getElementById('held-quadro-lider')` retornando `null`.

- [ ] **Step 4: commitar o teste**

```bash
git add tools/test_held_card_headless.cjs
git commit -m "test: quadradinho do item equipado no card"
```

---

### Task 2: Helper e overlay em PortraitRend.js

**Files:**
- Modify: `src/ui/PortraitRend.js:82-149` (CSS injetado), `:159-162` (HTML do lider), `:48-51` (HTML dos aliados), `:317-373` (`_atualizarCardAliadoSlot`), `:375-403` (`atualizarMiniaturaLider`)
- Test: `tools/test_held_card_headless.cjs`

**Interfaces:**
- Consumes: `window.HeldSystem`, `window.ITENS_PMDO`, elementos `held-quadro-lider` / `held-img-lider` e `held-quadro-aliado-N` / `held-img-aliado-N`.
- Produces: `_atualizarQuadroItem(idQuadro, idImg, entidade)` (sem retorno), chamado automaticamente pelo refresh dos cards.

- [ ] **Step 1: adicionar o CSS do quadradinho**

Dentro do template literal de `estilo.textContent`, acrescentar regras com estes valores exatos:

```css
.quadro-item-held {
    position: absolute; right: 1px; bottom: 1px;
    width: 16px; height: 16px;
    border: 1px solid #f5a742;
    background: #08131f;
    display: grid; place-items: center; line-height: 0;
    z-index: 2;
}
.quadro-item-held[hidden] { display: none; }
.quadro-item-held.preso { border-color: #ef6c6c; }
.quadro-item-held img { width: 14px; height: 14px; image-rendering: pixelated; }
```

- [ ] **Step 2: adicionar os quatro spans nos HTMLs dos cards**

No card do lider, dentro de `<div id="caixa-mini-avatar" class="caixa-mini-avatar">`,
apos o canvas:

```html
<span id="held-quadro-lider" class="quadro-item-held" hidden><img id="held-img-lider" alt=""></span>
```

Em `_criarPainelAliado`, dentro de `<div class="caixa-mini-avatar">`, apos o canvas:

```html
<span id="held-quadro-aliado-${i}" class="quadro-item-held" hidden><img id="held-img-aliado-${i}" alt=""></span>
```

- [ ] **Step 3: implementar o helper**

Assinatura: `_atualizarQuadroItem(idQuadro, idImg, entidade)`, sem retorno.

Regras do corpo:
1. `quadro = document.getElementById(idQuadro)` e `img = document.getElementById(idImg)`; se faltar algum, retorne.
2. `hs = window.HeldSystem`; `id = (hs && typeof hs.getHeldId === 'function' ? hs.getHeldId(entidade) : null) || (typeof entidade?.equipadoItem === 'string' ? entidade.equipadoItem : null)`.
3. Sem `id`: `quadro.hidden = true`, `img.removeAttribute('src')`, `delete quadro.dataset.sprite`; retorne.
4. `dados = window.ITENS_PMDO && window.ITENS_PMDO[id]`; sem `dados` ou sem `dados.sprite`: mesmo caminho do item 3; retorne.
5. `preso = !!(hs && typeof hs.isHeldCursed === 'function' && hs.isHeldCursed(entidade))`.
6. Se `quadro.dataset.sprite !== dados.sprite`, atribua `img.src = 'assets/itens/' + dados.sprite + '.png'` e `quadro.dataset.sprite = dados.sprite`.
7. `quadro.title = (dados.nomePt || dados.nomeEn || id) + (preso ? ' [PRESO]' : '')`.
8. `quadro.classList.toggle('preso', preso)`; `quadro.hidden = false`.

- [ ] **Step 4: ligar o helper ao refresh dos cards**

Em `atualizarMiniaturaLider()`, dentro do ramo `if (lider)` (ao lado de
`_desenharRetrato("miniCanvasAvatar", lider)`), chame
`this._atualizarQuadroItem('held-quadro-lider', 'held-img-lider', lider)`; no ramo
`else`, chame com `null`.

Em `_atualizarCardAliadoSlot(i, aliado)`, chame
`this._atualizarQuadroItem('held-quadro-aliado-' + i, 'held-img-aliado-' + i, null)`
pouco antes do `return` do ramo `!aliado`, e
`this._atualizarQuadroItem('held-quadro-aliado-' + i, 'held-img-aliado-' + i, aliado)`
logo apos `this._desenharRetrato(ids.canvas, aliado)`.

- [ ] **Step 5: rodar o teste e confirmar que passa**

Run: `node tools/test_held_card_headless.cjs`
Expected: PASS com `0` falhas e todas as asserções do Review Focus OK.

- [ ] **Step 6: commitar a implementacao**

```bash
git add src/ui/PortraitRend.js
git commit -m "feat: mostra item equipado sobre o retrato do card"
```

---

### Task 3: Integracao no jogo real, changelog e validacao

**Files:**
- Modify: `jogo.html` (cache-busting de `PortraitRend.js`)
- Modify: `CHANGELOG.md`
- Test: `tools/test_held_card_headless.cjs` e suite headless existente

**Interfaces:**
- Consumes: `_atualizarQuadroItem` de Task 2 e o loop de renderizacao de `jogo.html`.
- Produces: jogo servindo a versao nova do card e registro da mudanca.

- [ ] **Step 1: atualizar o cache-busting**

Em `jogo.html`, troque a versao de `src/ui/PortraitRend.js` para
`?v=20261127_held_card_visual`, mantendo todos os outros scripts inalterados.

- [ ] **Step 2: atualizar o CHANGELOG**

Acrescente entrada em `CHANGELOG.md` com: quadradinho do item equipado no HUD lateral
(lider e 3 aliados), sprite real, borda vermelha para preso e tooltip; sem mudanca nas
regras do HeldSystem.

- [ ] **Step 3: rodar o teste novo e a suite headless**

Run: `node tools/test_held_card_headless.cjs`
Expected: PASS.

Run: `node tools/test_held_headless.cjs && node tools/test_itens_headless.cjs && node tools/test_minimap_headless.cjs`
Expected: PASS nos tres.

- [ ] **Step 4: validar no navegador**

Sirva a raiz com `python -m http.server 8014 --directory "F:\POMD IDLE"`, abra
`http://localhost:8014/jogo.html`, entre na dungeon e confirme:
1. zero erros de console e zero 404 de sprite;
2. ao usar `held_assault_vest`, o quadradinho aparece no card do lider com `Assault_Vest.png`;
3. a borda e vermelha e o tooltip traz `[PRESO]` (AutoCurse);
4. ao dar um item a um aliado pelo menu "Dar", o quadradinho aparece no card dele;
5. ao trocar/tirar o item, o quadradinho muda ou some.
Encerre o servidor ao final.

- [ ] **Step 5: verificacao final e commit**

Run: `git diff --check HEAD`
Expected: sem saida.

```bash
git add jogo.html CHANGELOG.md
git commit -m "feat: card do HUD exibe held item com sprite e estado preso"
```

Se o usuario pedir, fazer `git push origin main`.
