# HELD Backend MVP Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implementar o backend canônico de itens HELD (PMDO) para POMD IDLE, permitindo que líder, aliados e inimigos segurem itens com persistência, regras e efeitos MVP, sem UI nova.

**Architecture:** Criar um módulo central de HELD que normaliza o slot `equipadoItem` (compatível com string legada e objeto canônico), expõe APIs internas de equip/unequip/swap/remove, carrega um catálogo de dados gerado dos `held_*.json` do PMDO e despacha efeitos MVP por hooks integrados ao combate/turno/eventos existentes. A UI e a aquisição/posicionamento de helds ficam adiadas; o backend deve ser consumível por código, save, spawn e eventos.

**Tech Stack:** JavaScript ES6 modular/browser globals (`window.*`), dados PMDO JSON em `third_party/PMDOSetup/PMDO/Data/Item/held_*.json`, testes headless Node (`node tools/test_*_headless.cjs`), validação `node --check`.

**Spec:** `docs/plans/2026-11-27-held-design.md`

## Global Constraints

- Responder/registrar em pt-BR; consultar código/dados canônicos PMDO/PMDC/RogueEssence antes de implementar comportamento.
- Escopo **backend-only**: sem alterações de UI (`src/ui/menuBolsa.js`, `src/ui/gerenciadorAliados.js`, `src/ui/organizacaoEquipe.js`, HUD/loja) e sem definir aquisição/economia/posicionamento de helds.
- Compatibilidade retroativa: saves antigos com `equipadoItem` string devem carregar; DTO novo deve ser normalizado.
- Não inventar semântica: cada efeito MVP deve citar JSON canônico em `third_party/PMDOSetup/PMDO/Data/Item/*.json` ou classe PMDC correspondente.
- Sem emojis/emoticons em strings de runtime/UI/log adicionadas.
- Validar com `node --check` nos arquivos tocados e testes headless relevantes; atualizar `CHANGELOG.md` antes de finalizar.

## Review Focus

- Save/load com `equipadoItem` legado string, objeto canônico, `null`, e aliado/base/líder mortos filtrados: deve restaurar sem perder item nem quebrar DTO.
- Item amaldiçoado/sticky (`cursed && !canRemoveStuck`, sticky) em Knock/Steal/Switch/Drop/Destroy: deve bloquear remoção indevida como PMDO (`StickyHoldState`/cursed).
- Choice items (Band/Specs/Scarf) com MoveLock/AutoCurse: equipar deve aplicar restrição e dano/speed correto sem travar seleção inválida permanentemente após troca.
- Held passivo em líder e aliado (não só inimigo): efeitos MVP devem disparar no portador correto no combate/turno.
- `bag`/inventário cheio ou item ausente em fluxos programáticos: helper deve falhar com resultado claro e não corromper estado.

---

## File Structure

- Create: `src/items/heldSystem.js` — modelo canônico, normalização, consultas de catálogo, APIs de equip/unequip/swap/remove, despacho de hooks MVP.
- Create: `data/held_items_pmdo_data.js` — catálogo gerado/mapeado dos 74 `held_*.json` (metadados + eventos canônicos relevantes + flag de suporte MVP).
- Create: `tools/test_held_headless.cjs` — testes headless de modelo, save, regras e efeitos MVP.
- Modify: `src/entities/entidades.js` — `Personagem/InimigoSelvagem` inicialização, `toSaveDTO`, `aplicarSaveDTO`, drop/pickup para usar helpers.
- Modify: `src/entities/player.js` — `Player.toSaveDTO/aplicarSaveDTO` inclui held.
- Modify: `src/combat/battleEventHandlers.js` — normalizar `_pegarItemEquipado/_removerItemEquipado/_itemSticky` e handlers de item para formato canônico.
- Modify: `src/world/itensChao.js` — `usarItemEquipado`, `darItemInventarioParaAliado`, `_usarItemEquipavel`, fluxos que leem/escrevem `equipadoItem`.
- Modify: `jogo.html` — carregar `data/held_items_pmdo_data.js` e `src/items/heldSystem.js` na ordem correta (antes de consumidores).
- Modify: `src/core/saveSystem.js` — apenas se necessário para migração/validação explícita; preferir compatibilidade nos DTOs.
- Modify: `CHANGELOG.md` — registrar backend HELD MVP.

Responsabilidade: `heldSystem.js` é a única fonte de verdade para formato e regras; entidades/save/combat/itens apenas chamam helpers. `held_items_pmdo_data.js` contém dados, não lógica de combate.

## Task 1: Módulo de modelo HELD e normalização

**Files:**
- Create: `src/items/heldSystem.js`
- Create: `tools/test_held_headless.cjs`
- Test: `tools/test_held_headless.cjs`

**Interfaces:**
- Produces: `window.HeldSystem.normalizeHeld(raw) -> {id,cursed,hiddenValue,amount,price}|null`
- Produces: `window.HeldSystem.getHeld(ent) -> held|null`, `getHeldId(ent) -> string|null`
- Produces: `window.HeldSystem.setHeld(ent, held) -> held|null`, `removeHeld(ent, opts) -> {ok,reason?,item?}`
- Produces: `window.HeldSystem.equipHeld(ent, raw, ctx) -> {ok,reason?,item?,prev?}`, `unequipHeld(ent, ctx) -> {ok,reason?,item?}`, `swapHeld(a,b,ctx) -> {ok,reason?}`
- Produces: `window.HeldSystem.isHeldCursed(ent) -> boolean`, `isHeldSticky(ent) -> boolean`, `canRemoveHeld(ent) -> boolean`
- Produces: `window.HeldSystem.toSaveDTO(ent) -> object|null`, `applySaveDTO(ent, dtoValue) -> void`

- [ ] **Step 1: Write the failing test**

```js
// tools/test_held_headless.cjs
// Uso: node tools/test_held_headless.cjs
const fs = require('fs'); const path = require('path');
const ROOT = path.join(__dirname, '..');
global.window = globalThis;
function load(f){ (0,eval)(fs.readFileSync(path.join(ROOT,f),'utf8')+'\n//# sourceURL='+f); }
const assert=(c,m)=>{ if(!c){ console.error('FALHOU: '+m); process.exitCode=1; } else console.log('OK: '+m); };
load('src/items/heldSystem.js');
const HS = window.HeldSystem;
assert(HS.normalizeHeld('held_black_belt').id === 'held_black_belt', 'normaliza string legada');
assert(HS.normalizeHeld({id:'held_choice_band',cursed:true}).cursed === true, 'preserva cursed');
assert(HS.normalizeHeld(null) === null, 'null permanece null');
const ent = {}; HS.setHeld(ent,'held_expert_belt'); assert(HS.getHeldId(ent)==='held_expert_belt','setHeld string');
ent.itemSticky = true; assert(HS.canRemoveHeld(ent) === false, 'sticky bloqueia remoção');
```

- [ ] **Step 2: Run test to verify it fails**

Run: <span style="color:#9ee77a">node tools/test_held_headless.cjs</span>  
Expected: FAIL com módulo/função ausente.

- [ ] **Step 3: Implement minimal `heldSystem.js`**

```js
(function () {
  'use strict';
  function normalizeHeld(raw) {
    if (!raw) return null;
    if (typeof raw === 'string') raw = { id: raw };
    if (typeof raw !== 'object') return null;
    const id = String(raw.id || raw.ID || '').trim();
    if (!id) return null;
    return {
      id,
      cursed: !!raw.cursed || !!raw.Cursed,
      hiddenValue: typeof raw.hiddenValue === 'string' ? raw.hiddenValue : (typeof raw.HiddenValue === 'string' ? raw.HiddenValue : ''),
      amount: Number.isFinite(Number(raw.amount ?? raw.Amount)) ? Math.trunc(Number(raw.amount ?? raw.Amount)) : 0,
      price: Number.isFinite(Number(raw.price ?? raw.Price)) ? Math.trunc(Number(raw.price ?? raw.Price)) : 0
    };
  }
  function getHeld(ent) { return normalizeHeld(ent && ent.equipadoItem); }
  function getHeldId(ent) { const h = getHeld(ent); return h ? h.id : null; }
  function setHeld(ent, raw) { if (!ent) return null; const h = normalizeHeld(raw); ent.equipadoItem = h; return h; }
  function isHeldSticky(ent) { return !!(ent && (ent.itemSticky || (ent.statuses && ent.statuses.itemSticky))); }
  function isHeldCursed(ent) { const h = getHeld(ent); return !!(h && h.cursed); }
  function canRemoveHeld(ent) { if (!getHeld(ent)) return true; if (isHeldSticky(ent)) return false; if (isHeldCursed(ent) && !ent.canRemoveStuck) return false; return true; }
  function removeHeld(ent, opts) { if (!ent) return { ok:false, reason:'sem_entidade' }; const h = getHeld(ent); if (!h) return { ok:false, reason:'sem_item' }; if (!opts?.ignoreSticky && isHeldSticky(ent)) return { ok:false, reason:'sticky' }; if (!opts?.ignoreCursed && isHeldCursed(ent) && !ent.canRemoveStuck) return { ok:false, reason:'cursed' }; ent.equipadoItem = null; if (ent.itemSticky) ent.itemSticky = false; return { ok:true, item:h }; }
  function toSaveDTO(ent) { return getHeld(ent); }
  function applySaveDTO(ent, dtoValue) { if (!ent) return; setHeld(ent, dtoValue); }
  window.HeldSystem = { normalizeHeld, getHeld, getHeldId, setHeld, removeHeld, isHeldCursed, isHeldSticky, canRemoveHeld, toSaveDTO, applySaveDTO };
})();
```

- [ ] **Step 4: Run test to verify it passes**

Run: <span style="color:#9ee77a">node tools/test_held_headless.cjs</span>  
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/items/heldSystem.js tools/test_held_headless.cjs
git commit -m "feat(held): adicionar modelo e normalização de held"
```

## Task 2: Integrar held em entidades e save

**Files:**
- Modify: `src/entities/entidades.js`
- Modify: `src/entities/player.js`
- Modify: `tools/test_held_headless.cjs`
- Test: `tools/test_held_headless.cjs`

**Interfaces:**
- Consumes: `window.HeldSystem.toSaveDTO/applySaveDTO/getHeldId/setHeld`.
- Produces: `Personagem/Player/InimigoSelvagem` serializam e restauram `equipadoItem` canônico; string legada carregada.

- [ ] **Step 1: Write failing tests**

Adicione casos:
```js
load('src/entities/entidades.js'); load('src/entities/player.js');
const inimigo = new window.InimigoSelvagem(0,0,'Rattata',1,{Idle:{width:24,height:32,frames:1,durations:[8]}},10,10,10,10,10,'NORMAL',[],[],null,[],[]);
inimigo.equipadoItem = 'held_black_belt';
const dto = inimigo.toSaveDTO();
assert(dto.equipadoItem && dto.equipadoItem.id === 'held_black_belt', 'inimigo salva held normalizado');
const ini2 = new window.InimigoSelvagem(0,0,'Rattata',1,{Idle:{width:24,height:32,frames:1,durations:[8]}},10,10,10,10,10,'NORMAL',[],[],null,[],[]);
ini2.aplicarSaveDTO({equipadoItem:{id:'held_expert_belt',cursed:false}});
assert(ini2.equipadoItem.id==='held_expert_belt','inimigo restaura objeto held');
window.heroiHP=20; window.hud={atualizarHPDisplay(){}};
const p = new window.Player(0,0,'Pikachu',1,{Idle:{width:24,height:32,frames:1,durations:[8]}},20,10,10,10,10,10,'NORMAL',[],[],null,[],[]);
p.equipadoItem='held_choice_band';
const pd=p.toSaveDTO(); assert(pd.equipadoItem.id==='held_choice_band','player salva held');
const p2 = new window.Player(0,0,'Pikachu',1,{Idle:{width:24,height:32,frames:1,durations:[8]}},20,10,10,10,10,10,'NORMAL',[],[],null,[],[]);
p2.aplicarSaveDTO(pd); assert(p2.equipadoItem.id==='held_choice_band','player restaura held');
```

- [ ] **Step 2: Run test to verify it fails**

Run: <span style="color:#9ee77a">node tools/test_held_headless.cjs</span>  
Expected: FAIL porque `Player.toSaveDTO/aplicarSaveDTO` não inclui held e/ou formato não normalizado.

- [ ] **Step 3: Implement minimal entity/save integration**

- Em <span style="color:#4daafc">src/entities/entidades.js</span>, `Personagem.toSaveDTO`: adicionar `equipadoItem: window.HeldSystem?.toSaveDTO(this) || (this.equipadoItem || null)`.
- `Personagem.aplicarSaveDTO`: se `dto.equipadoItem !== undefined`, usar `HeldSystem.applySaveDTO` ou aceitar string.
- `InimigoSelvagem.toSaveDTO`: usar `HeldSystem.toSaveDTO(this)`; manter `dto.equipadoItem`.
- `InimigoSelvagem.aplicarSaveDTO`: usar `HeldSystem.applySaveDTO`.
- Em <span style="color:#4daafc">src/entities/player.js</span>, `Player.toSaveDTO`: `dto.equipadoItem = window.HeldSystem?.toSaveDTO(this) || this.equipadoItem || null`; `aplicarSaveDTO`: restaurar antes/depois de recálculos de HP conforme seguro.

- [ ] **Step 4: Run test to verify it passes**

Run: <span style="color:#9ee77a">node tools/test_held_headless.cjs</span>  
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/entities/entidades.js src/entities/player.js tools/test_held_headless.cjs
git commit -m "feat(held): persistir held em entidades e save"
```

## Task 3: Normalizar handlers de item e caminhos de runtime

**Files:**
- Modify: `src/combat/battleEventHandlers.js`
- Modify: `src/world/itensChao.js`
- Modify: `tools/test_held_headless.cjs`
- Test: `tools/test_held_headless.cjs`

**Interfaces:**
- Consumes: `HeldSystem.getHeldId/getHeld/setHeld/removeHeld/canRemoveHeld`.
- Produces: handlers existentes (Drop/Knock/Steal/Destroy/Switch/Beg/UseFoe/SetItemSticky/Transform/Bestow/Throw) operam com objeto canônico e string legada.

- [ ] **Step 1: Write failing tests**

```js
load('src/combat/battleEventHandlers.js'); load('src/world/itensChao.js');
const user={equipadoItem:{id:'held_black_belt',cursed:false}};
const alvo={equipadoItem:{id:'held_expert_belt',cursed:false}};
const ctx={atacante:user,alvo,alvos:[alvo]};
const hs=window.battleEventDispatcher; // ou API real exposta
// validar SwitchHeldItemEvent troca ids
// validar StealItemEvent respeita sticky
alvo.itemSticky=true; // esperar ok:false motivo sticky
```

Ajuste o teste ao formato real do dispatcher no projeto: use `window.battleEventDispatcher.registrarHandler` já carregado por `battleEventHandlers.js` e dispare via `despacharEvento/criarContexto` ou chamando o handler capturado.

- [ ] **Step 2: Run test to verify it fails**

Run: <span style="color:#9ee77a">node tools/test_held_headless.cjs</span>  
Expected: FAIL em pelo menos um caso de objeto canônico/sticky.

- [ ] **Step 3: Implement normalization**

- Em <span style="color:#4daafc">src/combat/battleEventHandlers.js</span>, substituir helpers locais por delegação ao `HeldSystem` quando disponível, mantendo fallback:
  - `_pegarItemEquipado` retorna id via `HeldSystem.getHeldId`.
  - `_removerItemEquipado` usa `HeldSystem.removeHeld`.
  - `SwitchHeldItemEvent` troca objetos normalizados, não só string.
  - `StealItemEvent` ao dar para usuário sem item deve `setHeld`.
  - `SetItemStickyEvent` deve considerar `ent.equipadoItem` objeto.
- Em <span style="color:#4daafc">src/world/itensChao.js</span>, `usarItemEquipado`, `darItemInventarioParaAliado`, `_usarItemEquipavel` devem usar `HeldSystem`.

- [ ] **Step 4: Run tests**

Run: <span style="color:#9ee77a">node tools/test_held_headless.cjs</span>  
Run: <span style="color:#9ee77a">node tools/test_itens_headless.cjs</span>  
Expected: PASS (sem regressão).

- [ ] **Step 5: Commit**

```bash
git add src/combat/battleEventHandlers.js src/world/itensChao.js tools/test_held_headless.cjs
git commit -m "refactor(held): normalizar handlers e runtime de item equipado"
```

## Task 4: Catálogo canônico de helds PMDO e suporte MVP

**Files:**
- Create: `data/held_items_pmdo_data.js`
- Modify: `src/items/heldSystem.js`
- Modify: `jogo.html`
- Modify: `tools/test_held_headless.cjs`
- Test: `tools/test_held_headless.cjs`

**Interfaces:**
- Produces: `window.HELD_ITEMS_PMDO` indexado por `id` com metadados mínimos: `{id,name,sourceFile,itemStates,eventsByHook,mvpSupport,mvpImpl}`.
- Produces: `HeldSystem.getHeldData(id)`, `HeldSystem.isHeldItem(id)`, `HeldSystem.listHeldItems()`.

- [ ] **Step 1: Write failing tests**

```js
load('data/held_items_pmdo_data.js'); load('src/items/heldSystem.js');
assert(window.HELD_ITEMS_PMDO['held_black_belt'], 'catálogo tem black belt');
assert(window.HELD_ITEMS_PMDO['held_choice_band'].mvpSupport === true, 'choice band marcado MVP');
assert(window.HeldSystem.isHeldItem('held_expert_belt') === true, 'isHeldItem');
const belt = window.HeldSystem.getHeldData('held_black_belt');
assert(belt.eventsByHook.OnActions.some(e=>e.$type.includes('MultiplyElementEvent')), 'black belt tem MultiplyElementEvent');
```

- [ ] **Step 2: Run test to verify it fails**

Run: <span style="color:#9ee77a">node tools/test_held_headless.cjs</span>  
Expected: FAIL por arquivo/dados ausentes.

- [ ] **Step 3: Implement data catalog**

- Gerar `data/held_items_pmdo_data.js` a partir de `third_party/PMDOSetup/PMDO/Data/Item/held_*.json`. Não copiar JSON inteiro desnecessário; incluir: `id`, `name` (DefaultText), `itemStates`, `bagEffect`, `cannotDrop`, `maxStack`, `eventsByHook` (somente hooks com eventos), `source`.
- Marcar `mvpSupport:true` para MVP confirmado: type boosters `MultiplyElementEvent`, `held_expert_belt` (`MultiplyEffectiveEvent`), `held_choice_band/specs/scarf` (AutoCurse+MoveLock+MultiplyCategory/AddSpeed), `held_shell_bell` (HPDrainEvent), `held_life_orb` (MultiplyDamageEvent+ChipDamage/OnAggression), `held_flame_orb`/`held_toxic_orb` se presentes com StatusBattleEvent canônico, `held_assault_vest` (Taunt/MultiplyCategory defensivo conforme JSON), `held_sticky_barb` (SwitchHeldItemEvent+ChipDamage).
- **Atenção:** `held_leftovers.json` não existe no PMDO 0.8.x atual; não inventar. Se desejar, cobrir `held_big_root/heal_ribbon` somente se canônico para MVP e sem risco; caso contrário deixar `mvpSupport:false`.
- Carregar em <span style="color:#4daafc">jogo.html</span> antes de <span style="color:#4daafc">src/items/heldSystem.js</span> e antes de consumidores.

- [ ] **Step 4: Run test to verify it passes**

Run: <span style="color:#9ee77a">node tools/test_held_headless.cjs</span>  
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add data/held_items_pmdo_data.js src/items/heldSystem.js jogo.html tools/test_held_headless.cjs
git commit -m "feat(held): adicionar catálogo canônico de held items PMDO"
```

## Task 5: Hooks de efeitos MVP no motor

**Files:**
- Modify: `src/items/heldSystem.js`
- Modify: `src/combat/battleEventHandlers.js`
- Modify: `src/combat/combate.js` (ou ponto real de cálculo de dano/turno identificado na implementação)
- Modify: `src/combat/SkillLogic.js` / `src/turns/turnos.js` / `src/combat/statusEngine.js` conforme hook necessário
- Test: `tools/test_held_headless.cjs`

**Interfaces:**
- Produces: `HeldSystem.onEquip(ent, ctx)`, `onRefresh(ent, ctx)`, `modifyDamage(ctx)`, `afterAction(ctx)`, `afterHit(ctx)`, `onTurnEnd(ent, ctx)`.
- Consumes: catálogo `HELD_ITEMS_PMDO`, `HeldSystem.getHeldId/getHeld`, dispatcher/ctx de combate existente.

- [ ] **Step 1: Write failing tests por família MVP**

Cobrir pelo menos:
```js
// MultiplyElementEvent: black belt boost fighting
// MultiplyEffectiveEvent: expert belt boost super effective
// AutoCurse+MoveLock+MultiplyCategory: choice band
// HPDrainEvent: shell bell cura fração do dano causado
// Life Orb: MultiplyDamageEvent + ChipDamageEvent
// Flame/Toxic Orb: StatusBattleEvent self on aggression/turn timing canônico
// Sticky Barb: contact transfer + chip damage
```

Cada teste deve montar o mínimo de entidade/ctx e afirmar delta numérico/estado. Cite o JSON fonte no nome/comentário do teste.

- [ ] **Step 2: Run test to verify it fails**

Run: <span style="color:#9ee77a">node tools/test_held_headless.cjs</span>  
Expected: FAILs nos efeitos não implementados.

- [ ] **Step 3: Implement minimal MVP hooks**

- **OnEquip/AutoCurse:** ao setar held com `AutoCurseItemEvent`, marcar `cursed=true` (salvo regras especiais). Integrar em `HeldSystem.setHeld/equipHeld`.
- **MultiplyElementEvent/MultiplyCategoryEvent/MultiplyDamageEvent/MultiplyEffectiveEvent:** integrar nos pontos de cálculo de dano existentes. Preferir chamar `HeldSystem.modifyDamage(ctx)` de `combate.js`/`skillEffects.js` onde multiplicadores já são aplicados, passando atacante, alvo, ficha, tipo/categoria/efetividade.
- **MoveLockEvent (Choice):** armazenar `lastUsedMoveSlot`/status equivalente e bloquear seleção de outros moves enquanto held equipado; limpar ao trocar held.
- **HPDrainEvent (Shell Bell):** após ação causar dano, curar `max(1,floor(dano/drainFraction))`.
- **ChipDamageEvent (Life Orb/Sticky Barb):** após ação agressiva, aplicar dano fração.
- **StatusBattleEvent (Flame/Toxic Orb):** aplicar status self no timing canônico mapeado.
- **SwitchHeldItemEvent (Sticky Barb AfterHittings contact):** usar handler existente/`HeldSystem.swapHeld`.
- **Assault Vest:** mapear efeito defensivo e restrição canônica; se a restrição de status move não couber no motor atual, documentar limitação explícita no catálogo e no CHANGELOG.

Não implementar famílias fora do MVP. Para eventos não suportados, retornar `not_implemented` sem crash.

- [ ] **Step 4: Run tests**

Run: <span style="color:#9ee77a">node tools/test_held_headless.cjs</span>  
Run: <span style="color:#9ee77a">node tools/test_itens_headless.cjs</span>  
Run: <span style="color:#9ee77a">node tools/test_skills_headless.cjs</span>  
Expected: PASS ou falhas pré-existentes documentadas; sem regressão nova.

- [ ] **Step 5: Commit**

```bash
git add src/items/heldSystem.js src/combat/battleEventHandlers.js src/combat/combate.js src/combat/SkillLogic.js src/turns/turnos.js src/combat/statusEngine.js tools/test_held_headless.cjs
git commit -m "feat(held): aplicar efeitos MVP de held no combate"
```

## Task 6: Validação final, changelog e documentação de cobertura

**Files:**
- Modify: `CHANGELOG.md`
- Modify: `docs/plans/2026-11-27-held-design.md` (status/observações, se necessário)
- Modify: `tools/test_held_headless.cjs` (cobertura de review focus)
- Test: headless/checks

**Interfaces:**
- Produces: matriz de cobertura MVP no código/dados (`mvpSupport`, `mvpImpl`, `notas`).

- [ ] **Step 1: Add review-focus regression tests**

Casos obrigatórios:
- save antigo com `equipadoItem: "held_black_belt"` carrega e normaliza.
- steal/knock/switch falham com `sticky` e `cursed`.
- choice lock não permite move diferente após primeiro uso; troca de held limpa lock.
- efeito MVP dispara em aliado/líder, não só inimigo.
- removeHeld/equipHeld falham graciosamente com inventário/estado inválido.

- [ ] **Step 2: Run verification**

Run: <span style="color:#9ee77a">node --check src/items/heldSystem.js</span>  
Run: <span style="color:#9ee77a">node --check src/entities/entidades.js</span>  
Run: <span style="color:#9ee77a">node --check src/entities/player.js</span>  
Run: <span style="color:#9ee77a">node --check src/combat/battleEventHandlers.js</span>  
Run: <span style="color:#9ee77a">node --check src/world/itensChao.js</span>  
Run: <span style="color:#9ee77a">node --check data/held_items_pmdo_data.js</span>  
Run: <span style="color:#9ee77a">node tools/test_held_headless.cjs</span>  
Run: <span style="color:#9ee77a">node tools/test_itens_headless.cjs</span>  
Run: <span style="color:#9ee77a">node tools/test_save_headless.cjs</span>  
Expected: PASS.

- [ ] **Step 3: Update CHANGELOG**

Adicionar entrada em `CHANGELOG.md` descrevendo: backend HELD canônico, compatibilidade de save, handlers normalizados, catálogo 74 helds PMDO, MVP implementado, UI/aquisição adiadas.

- [ ] **Step 4: Run quick sanity grep**

Run: <span style="color:#9ee77a">git diff --check</span>  
Run: <span style="color:#9ee77a">git status --short</span>  
Expected: apenas arquivos intencionais.

- [ ] **Step 5: Commit**

```bash
git add CHANGELOG.md docs/plans/2026-11-27-held-design.md tools/test_held_headless.cjs
git commit -m "test(held): cobrir regressões e documentar MVP de held"
```

## Notas de escopo / limitações esperadas

- `held_leftovers.json` não foi encontrado no PMDO 0.8.x local; não implementar “Leftovers” inventado. Usar `held_shell_bell` (HPDrainEvent) como recuperação canônica presente.
- Efeitos fora do MVP permanecem catalogados com `mvpSupport:false`/`not_implemented`; sem crash.
- Sem UI: validar por headless/script/programmatic API. A aquisição/loja/drop/economia de helds é decisão posterior.
- `ItemData` PMDO tem muitos hooks passivos; POMD não tem `IteratePassives` completo idêntico. A integração MVP deve ser explícita e testada nos hooks usados, sem prometer paridade total.

## Self-Review

- **Spec coverage:** Modelo/save/regras/handlers/catálogo/efeitos MVP/validação cobertos (Tasks 1-6). UI e aquisição explicitamente adiadas conforme revisão aprovada.
- **Placeholders:** Sem TBD; eventos não suportados têm comportamento definido (`not_implemented` sem crash).
- **Type consistency:** `equipadoItem` canônico `{id,cursed,hiddenValue,amount,price}`; helpers `HeldSystem.*` consistentes.
- **Proportion:** foco em decisões, assinaturas, testes e valores canônicos; corpos de código só onde necessário.
