# Prototipo de cena de dungeon com bolsa Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Transformar `prototipo-held-equipar.html` em uma cena de dungeon onde abrir a bolsa, escolher um item e escolher um dos 4 membros resulta no item equipado no slot dele.

**Architecture:** HTML/CSS/JS estatico, sem dependencias e sem ligacao com o motor. Um canvas central desenha o mapa; a esquerda ficam os 4 retratos; a bolsa e a lista de destinatarios sao painéis sobrepostos controlados por `render()`. O rodape concentra golpes, estado e registro.

**Tech Stack:** HTML5, CSS, JavaScript ES6, canvas 2D; testes via `tools.browser.evaluate` no Code Mode do OpenCode.

**Spec:** `docs/superpowers/specs/2026-11-27-prototipo-cena-dungeon-design.md`

## Global Constraints

- Nao alterar arquivos em `src/` nem regras do backend.
- Texto em pt-BR, sem emojis ou simbolos decorativos Unicode.
- Copia final tambem em `F:\POMD IDLE\prototipo-held-equipar.html`.
- Validar com `git diff --check`, `node --check` nos arquivos JS existentes e suites headless do projeto.

## Review Focus

- Item preso (`cursed`) nao pode ser substituido pela bolsa: teste com `held_choice_scarf` ja equipado e tentativa de equipar `held_black_belt` deve manter o scarf e registrar bloqueio.
- Orbe Purificador deve limpar o Cursed de todos os membros e ser consumido, sem virar held: teste com dois membros presos.
- MoveLock nao pode aparecer no equipamento nem vazar para outro membro: teste antes/depois de clicar em `[data-slot="2"]` e depois de selecionar outro membro.
- A armadilha de teia so pode fixar o item do membro selecionado: teste com Pikachu selecionado e Cyndaquil portando item.
- Selecionar um membro nao pode equipar nada: teste de clique simples em `[data-membro]` com a bolsa fechada.

---

### Task 1: Cena base e fluxo bolsa -> destinatario -> equipar

**Files:**
- Modify: `prototipo-held-equipar.html` (substituir a estrutura e o script atuais)

**Interfaces:**
- Consumes: regras canonicas ja validadas em `src/items/heldSystem.js` (`cursed`, `slot`, `canRemoveStuck`).
- Produces: seletores `#timeMembros [data-membro]`, `#bolsaItens [data-bolsa]`, `#escolhaDestino [data-destino]`, `#mapaDungeon`, `#golpes [data-slot]`, `#estado`, `#log`; funcao `render()` global dentro da closure.

- [ ] **Step 1: Escrever o teste de failing do fluxo basico (RED)**

No Code Mode, recarregar a aba do prototipo com `ignoreCache: true` e executar asserções com `tools.browser.evaluate`:

```javascript
const temBolsa = document.querySelectorAll('#bolsaItens [data-bolsa]').length > 0;
const temDestinoAposClique = (() => {
  const item = document.querySelector('[data-bolsa="held_choice_scarf"]');
  if (!item) return false;
  item.click();
  return document.querySelectorAll('#escolhaDestino [data-destino]').length === 4;
})();
return { temBolsa, temDestinoAposClique };
```

- [ ] **Step 2: Verificar RED**

Esperado: `temBolsa === false` e `temDestinoAposClique === false` (os seletores ainda nao existem).

- [ ] **Step 3: Implementar a cena e o fluxo**

Substituir o HTML e o script por uma cena com: aside `#timeMembros` com 4 membros (CY/PI/CH/BU, speed 10/14/11/9, `held:null` salvo Cyndaquil que comeca com `held_black_belt`), `main` com canvas `#mapaDungeon` (grade 24 px, piso/parede, heroi, inimigo e um tile de teia), painel `#bolsaItens` com os 11 helds e o `orb_cleanse`, e painel `#escolhaDestino` oculto ate um item ser clicado. Clique em `[data-bolsa]` guarda `itemSel` e mostra os 4 `[data-destino]`; clique em `[data-destino]` chama `equipar(indice, itemSel)` que bloqueia se `held.cursed`, grava `{id, cursed: /^held_choice_(band|scarf|specs)$/.test(id), origem, slot:null}` e registra no `#log`. Clique em `[data-membro]` apenas seleciona o membro. `render()` redesenha time, bolsa, destino, mapa, golpes, estado e log.

- [ ] **Step 4: Verificar GREEN do fluxo basico**

Repetir o evaluate do Step 1 e exigir `temBolsa === true` e `temDestinoAposClique === true`. Depois clicar `[data-destino="1"]` e conferir que o slot de Pikachu contem `Cachecol da Escolha [PRESO]` e que o log registra o equipamento. Sem erros de console.

- [ ] **Step 5: Commit**

```bash
git add prototipo-held-equipar.html
git commit -m "feat(prototipo): simular cena de dungeon com bolsa e escolha de destinatario"
```

### Task 2: Acoes de estado e validacao final

**Files:**
- Modify: `prototipo-held-equipar.html`

**Interfaces:**
- Consumes: seletores e `render()` da Task 1; `TIME` e `ITENS` como arrays na closure.
- Produces: comportamento de `orb_cleanse`, armadilha de teia e MoveLock no rodape.

- [ ] **Step 1: Escrever os testes RED das acoes**

```javascript
const presoBloqueia = (() => {
  // scarf ja equipado em Pikachu pelo teste anterior
  document.querySelector('[data-bolsa="held_black_belt"]').click();
  document.querySelector('[data-destino="1"]').click();
  return document.querySelector('[data-membro="1"] .slot').textContent.includes('Cachecol');
})();
const orbeLimpa = (() => {
  document.querySelector('[data-bolsa="orb_cleanse"]').click();
  document.querySelector('[data-destino="1"]').click();
  return !document.querySelector('[data-membro="1"] .slot').textContent.includes('[PRESO]');
})();
return { presoBloqueia, orbeLimpa };
```

- [ ] **Step 2: Verificar RED**

Esperado: `presoBloqueia` e `orbeLimpa` nao podem ser `true` com a implementacao anterior (nao ha `orb_cleanse` nem bloqueio na cena nova).

- [ ] **Step 3: Implementar acoes**

`orb_cleanse` na bolsa: ao escolher destinatario, limpa `cursed` de todos os membros, consome o orbe e registra `CleanseTeamEvent`. Armadilha no canvas: clique no tile da teia marca `cursed` no membro selecionado com `origem:'Teia Pegajosa'`. Rodape `#golpes`: clique em `[data-slot]` com item de escolha no membro selecionado registra `held.slot` e marca os outros como `[TRAVADO]`; `#estado` mostra item, efeito, PRESO e MoveLock do membro selecionado.

- [ ] **Step 4: Verificar GREEN e regressoes**

Repetir os testes de RED e exigir `true`. Conferir: nenhum golpe travado antes do clique; apos clicar slot 2, os outros tres travados; selecionar Pikachu nao mostra o lock de Cyndaquil; sem erros de console. Rodar suites headless, `git diff --check`.

- [ ] **Step 5: Sincronizar, documentar e commitar**

Copiar o HTML para `F:\POMD IDLE\prototipo-held-equipar.html`, atualizar `CHANGELOG.md`, recarregar a aba com `ignoreCache: true` e commitar:

```bash
git add prototipo-held-equipar.html CHANGELOG.md
git commit -m "feat(prototipo): adicionar orbe, teia e MoveLock na cena de dungeon"
```
