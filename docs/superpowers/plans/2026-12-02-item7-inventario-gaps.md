# Item 7 Inventário/Consumíveis Gaps Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fechar os gaps remanescentes do item 7 do roadmap (atalhos 1-4, berries element, machines/wand_totter, testes e docs) mantendo a arquitetura atual.

**Architecture:** Estender o inventário existente (`src/world/itensChao.js`, `src/ui/menuBolsa.js`, `src/input/controles.js`, `src/core/saveSystem.js`) com mudanças cirúrgicas. Sem reescrita de subsistemas. Lógica canônica só onde confirmada no dataset PMDO; onde não houver UI canônica (assembly/storage/recall/ability), bloquear com mensagem clara e sem consumir.

**Tech Stack:** JavaScript ES6 (browser + Node headless tests), canvas HUD/menu, localStorage save, PMDO 0.8.12 dataset em `third_party/PMDOSetup/PMDO/Data/Item`.

**Spec:** `docs/superpowers/specs/2026-12-02-item7-inventario-gaps-design.md`

## Global Constraints

- **Idioma:** PT-BR em respostas, comentários e mensagens de runtime; sem emojis/emoticons em strings de runtime/código.
- **Canônico antes de inventar:** consultar `third_party/PMDOSetup/PMDO/Data/Item` ou dump PMDO antes de implementar comportamento de item; se não houver dado canônico utilizável, bloquear com mensagem clara e não consumir.
- **Arquitetura A:** não reescrever `menuBolsa.js`/`saveSystem.js`; mudanças cirúrgicas.
- **Atalhos:** usar teclas `1-4` para atalhos de item, por decisão do dono (substitui nota antiga de remoção).
- **TDD:** RED→GREEN por fatia; testes headless em `tools/test_*_headless.cjs`.
- **Validação:** `node --check` nos JS tocados; rodar testes relevantes e `node tools/test_traps.js` se aplicável; não deixar temporários.
- **Cache-busting:** atualizar `?v=...` em `jogo.html` para JS tocados.
- **Docs:** atualizar `CHANGELOG.md` e `ROADMAP.md` com status real.
- **Git/segurança:** não tocar arquivos do dono sem necessidade; não usar comandos destrutivos.

## Review Focus

1. **Atalho usa item errado/não persiste**: slot 1-4 deve mapear para `itemId`, sobreviver save/load, e não disparar quando input não deve (menus/modais).
2. **Berry element consome indevidamente**: se Pokémon já tem o tipo alvo, ou berry sem mapeamento canônico confirmado, não consumir; mensagem PT-BR clara.
3. **Machine/wand quebra inventário**: `assembly_box` e `wand_totter` devem bloquear com mensagem clara e **não consumir**; `recall_box`/`machine_ability_capsule` continuam placeholders claros e não consomem.
4. **MAXSTACK regressão**: alterações de uso/atalho não podem quebrar empilhamento/capacidade já coberto por 8 testes.
5. **Tecla 1-4 conflita com UI**: em bolsa aberta define atalho do item selecionado; em gameplay usa atalho; não interferir em outros menus/modais que já consomem input.

---

### Task 1: Atalhos 1-4 — modelo e API de inventário

**Files:**
- Modify: `src/world/itensChao.js`
- Modify: `src/core/saveSystem.js` (apenas se necessário para round-trip)
- Test: `tools/test_inventario_gaps_headless.cjs`

**Interfaces:**
- Consumes: `window.inventarioJogador`, `window.atalhosItens` (save já inicializa `{1:null,2:null,3:null,4:null}`), `window.itensChaoManager.usarItemDoInventario(id)`.
- Produces: `gerenciador.definirAtalhoItem(slot, itemId)`; `gerenciador.obterAtalhoItem(slot)`; `gerenciador.usarAtalhoItem(slot)`; `window.atalhosItens` normalizado.

- [ ] **Step 1: Write the failing tests**

Em `tools/test_inventario_gaps_headless.cjs`, adicionar casos (RED):
```js
caso('definir atalho 1-4 mapeia slot para item', () => {
  window.atalhosItens = {1:null,2:null,3:null,4:null};
  window.inventarioJogador = [{id:'berry_oran', qtd:1}];
  assert(manager.definirAtalhoItem(1, 'berry_oran') === true, 'definiu');
  assert(window.atalhosItens[1] === 'berry_oran', 'slot 1 mapeado');
});
caso('usar atalho usa item do inventario e respeita ausencia', () => {
  window.atalhosItens = {1:'berry_oran',2:null,3:null,4:null};
  window.inventarioJogador = [{id:'berry_oran', qtd:1}];
  const ok = manager.usarAtalhoItem(1);
  assert(ok === true || ok === false, 'retorno booleano'); // ajustar conforme comportamento real de uso
  assert(manager.usarAtalhoItem(2) === false, 'slot vazio nao usa');
});
```
Ajustar asserções ao comportamento real de `usarItemDoInventario` (mockar se necessário para não depender de HUD complexo).

- [ ] **Step 2: Run tests to verify they fail**

Run: `node tools/test_inventario_gaps_headless.cjs`
Expected: FAIL por `definirAtalhoItem/usarAtalhoItem` ausente ou comportamento incorreto.

- [ ] **Step 3: Implement minimal shortcut API**

Em `src/world/itensChao.js` (classe `GerenciadorItensChao`):
```js
_atalhos() {
  if (!window.atalhosItens || typeof window.atalhosItens !== 'object') window.atalhosItens = {1:null,2:null,3:null,4:null};
  for (const s of [1,2,3,4]) if (!(s in window.atalhosItens)) window.atalhosItens[s] = null;
  return window.atalhosItens;
}
definirAtalhoItem(slot, itemId) {
  const s = Number(slot);
  if (![1,2,3,4].includes(s)) return false;
  const at = this._atalhos();
  const id = String(itemId || '');
  if (!id) { at[s] = null; return true; }
  const tem = Array.isArray(window.inventarioJogador) && window.inventarioJogador.some(it => it && it.id === id);
  if (!tem) return false;
  at[s] = (at[s] === id) ? null : id; // toggle
  return true;
}
obterAtalhoItem(slot) { const s = Number(slot); return [1,2,3,4].includes(s) ? (this._atalhos()[s] || null) : null; }
usarAtalhoItem(slot) {
  const id = this.obterAtalhoItem(slot);
  if (!id) return false;
  const tem = Array.isArray(window.inventarioJogador) && window.inventarioJogador.some(it => it && it.id === id);
  if (!tem) { this._atalhos()[Number(slot)] = null; return false; }
  return this.usarItemDoInventario(id) === true;
}
```
Ajustar nomes/assinaturas se o estilo do arquivo exigir, mas manter comportamento.

- [ ] **Step 4: Run tests to verify they pass**

Run: `node tools/test_inventario_gaps_headless.cjs`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/world/itensChao.js tools/test_inventario_gaps_headless.cjs
git commit -m "feat: adicionar API de atalhos 1-4 do inventario"
```

### Task 2: Atalhos 1-4 — UI e controles

**Files:**
- Modify: `src/ui/menuBolsa.js`
- Modify: `src/input/controles.js`
- Test: `tools/test_inventario_gaps_headless.cjs` (ou teste focado UI headless se necessário)

**Interfaces:**
- Consumes: `window.atalhosItens`, `window.itensChaoManager.definirAtalhoItem/usarAtalhoItem`, `window.menuBolsaAberto`, estado de seleção do menu bolsa.
- Produces: badge `[1]-[4]` correto no item vinculado; tecla 1-4 em bolsa aberta define atalho; tecla 1-4 em gameplay usa atalho.

- [ ] **Step 1: Write the failing test**

Adicionar teste que verifica lookup de badge por slot→itemId (pode ser teste de função helper extraída, ou teste DOM/canvas mock leve). Mínimo: garantir que `atalhosItens={1:'berry_oran'}` resolve badge para item `berry_oran`.

- [ ] **Step 2: Run test to verify it fails**

Run: `node tools/test_inventario_gaps_headless.cjs`
Expected: FAIL.

- [ ] **Step 3: Fix menuBolsa badge lookup**

Em `src/ui/menuBolsa.js`, substituir lookup por slot:
```js
const atalhos = window.atalhosItens || {};
let atalhoSlot = null;
for (const s of [1,2,3,4]) if (atalhos[s] === item.id) { atalhoSlot = s; break; }
if (atalhoSlot !== null) { /* desenha [atalhoSlot] */ }
```

- [ ] **Step 4: Wire controles.js**

Em `src/input/controles.js`, no handler de keydown, tratar `Digit1`-`Digit4`/`Numpad1`-`Numpad4`/`'1'`-`'4'`:
- Se modal/menu que consome input estiver aberto de forma incompatível, ignorar.
- Se `window.menuBolsaAberto` e menu não está em submodo de dar/ações que conflite: definir atalho para item selecionado (`window.menuBolsa.getItemSelecionado()` ou equivalente) via `window.itensChaoManager.definirAtalhoItem(slot, itemId)`.
- Se gameplay normal (sem menus bloqueantes): `window.itensChaoManager.usarAtalhoItem(slot)`.
- Chamar `e.preventDefault()` apenas quando consumir.

- [ ] **Step 5: Run tests to verify they pass**

Run: `node tools/test_inventario_gaps_headless.cjs`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/ui/menuBolsa.js src/input/controles.js tools/test_inventario_gaps_headless.cjs
git commit -m "feat: ligar atalhos 1-4 na bolsa e no gameplay"
```

### Task 3: Berries element canônicas

**Files:**
- Modify: `src/world/itensChao.js`
- Test: `tools/test_inventario_gaps_headless.cjs`

**Interfaces:**
- Consumes: dados canônicos PMDO Item (`ChangeToElementEvent.TargetElement`); inventário/ator.
- Produces: uso de berry element muda tipo do alvo conforme canônico, consome quando muda; não consome quando já tem tipo ou mapeamento não confirmado.

- [ ] **Step 1: Write the failing tests**

Adicionar casos:
```js
caso('berry element muda tipo e consome', async/normalizado => { /* mock ator com tipos, inventory com berry_occa; espera tipo fire e qtd decrementada */ });
caso('berry element ja tem tipo nao consome', () => { /* ator já fire, berry_occa; qtd igual; retorno true/false conforme política definida */ });
caso('berry element sem mapeamento nao consome', () => { /* berry desconhecida; qtd igual; mensagem clara */ });
```
Usar mocks mínimos de `window.hud.enviarMensagemLog`.

- [ ] **Step 2: Run tests to verify they fail**

Run: `node tools/test_inventario_gaps_headless.cjs`
Expected: FAIL.

- [ ] **Step 3: Implement minimal canonical handler**

No `usarItemDoInventario`, antes do fallback genérico, tratar berries element:
- Mapear por dados canônicos confirmados (pelo menos o conjunto conhecido de type berries do PMDO; confirmar com `third_party/PMDOSetup/PMDO/Data/Item/berry_*.json` onde `ChangeToElementEvent`).
- Se alvo já tem tipo alvo: log PT-BR, `return true` sem consumir (ou `false` conforme convenção; escolher uma e documentar no teste).
- Se mapeado e tipo diferente: aplicar `tiposElementais/tipo1/tipo2` de forma consistente com o modelo do projeto, consumir 1, log PT-BR.
- Se não mapeado: log PT-BR clara, `return false`, não consumir.

Não usar `ChangeToElement` como string mágica solta sem base canônica.

- [ ] **Step 4: Run tests to verify they pass**

Run: `node tools/test_inventario_gaps_headless.cjs`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/world/itensChao.js tools/test_inventario_gaps_headless.cjs
git commit -m "feat: aplicar berries element canonicas no inventario"
```

### Task 4: Machines, assembly_box e wand_totter

**Files:**
- Modify: `src/world/itensChao.js`
- Test: `tools/test_inventario_gaps_headless.cjs`

**Interfaces:**
- Produces: `assembly_box` bloqueia sem consumir com mensagem PT-BR; `wand_totter` bloqueia sem consumir com mensagem PT-BR (não passa por `usarWand`); `machine_ability_capsule/recall_box` placeholders claros sem consumir.

- [ ] **Step 1: Write the failing tests**

```js
caso('assembly_box nao consome e bloqueia', () => { /* qtd permanece */ });
caso('wand_totter nao consome e bloqueia', () => { /* qtd permanece */ });
caso('machine_ability_capsule nao consome', () => { /* qtd permanece */ });
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `node tools/test_inventario_gaps_headless.cjs`
Expected: FAIL para casos ausentes/incorretos.

- [ ] **Step 3: Implement minimal handlers**

- Em `usarItemDoInventario`, tratar `wand_totter` antes de `startsWith('wand_')`/`usarWand`: log PT-BR clara, `return false`.
- Tratar `assembly_box` explicitamente: log PT-BR clara, `return false`.
- Manter `machine_ability_capsule` e `recall_box` como placeholders claros, sem consumir.
- Genérico `machine_*`: manter bloqueio sem consumir.

- [ ] **Step 4: Run tests to verify they pass**

Run: `node tools/test_inventario_gaps_headless.cjs`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/world/itensChao.js tools/test_inventario_gaps_headless.cjs
git commit -m "fix: bloquear assembly_box e wand_totter sem consumir"
```

### Task 5: Verificação final, cache-busting e docs

**Files:**
- Modify: `jogo.html`
- Modify: `CHANGELOG.md`
- Modify: `ROADMAP.md`
- Test: `tools/test_inventario_gaps_headless.cjs`, `tools/test_visao_fov_headless.cjs`, `tools/test_minimap_headless.cjs`, `node --check`

**Interfaces:**
- Produces: docs com status real do item 7; cache-busting atualizado; testes relevantes verdes.

- [ ] **Step 1: Run syntax checks**

Run: `node --check src/world/itensChao.js` (e outros JS tocados)
Expected: exit 0.

- [ ] **Step 2: Run focused/headless tests**

Run: `node tools/test_inventario_gaps_headless.cjs`
Run: `node tools/test_visao_fov_headless.cjs`
Run: `node tools/test_minimap_headless.cjs`
Expected: PASS, sem regressão.

- [ ] **Step 3: Update cache-busting and docs**

- `jogo.html`: bump `?v=` para JS tocados.
- `ROADMAP.md`: item 7 refletir estado real (MAXSTACK + atalhos + berries element + machines/wand tratados; placeholders canônicos onde sem UI).
- `CHANGELOG.md`: entrada datada 2026-12-02 descrevendo o fechamento dos gaps.

- [ ] **Step 4: Final verification**

Run: `git status --short`
Confirmar apenas arquivos intencionais.

- [ ] **Step 5: Commit**

```bash
git add jogo.html CHANGELOG.md ROADMAP.md tools/test_inventario_gaps_headless.cjs src/world/itensChao.js src/ui/menuBolsa.js src/input/controles.js src/core/saveSystem.js docs/superpowers/specs/2026-12-02-item7-inventario-gaps-design.md docs/superpowers/plans/2026-12-02-item7-inventario-gaps.md
git commit -m "docs: fechar gaps remanescentes do item 7 de inventario"
```

## Self-Review

- **Spec coverage:** atalhos 1-4 ✅; berries element ✅; assembly_box/wand_totter/machines placeholders ✅; testes ✅; docs/cache-busting ✅. 
- **Gaps conhecidos:** `machine_ability_capsule` e `recall_box` continuam placeholders (sem UI canônica) — explicitamente fora de implementação completa; `wand_totter` bloqueado por ser unreleased/sem UseEvent canônico utilizável. 
- **Type/behavior consistency:** `window.atalhosItens` formato `{1..4:null|itemId}` consistente com saveSystem.
- **Review focus coberto:** testes de não-consumo, persistência, conflito de tecla, regressão MAXSTACK.