# Plano de Implementação — Armadilhas Canônicas Completas

> **Para agentes:** SUB-SKILL OBRIGATÓRIO: usar `superpowers:subagent-driven-development` (recomendado) ou `superpowers:executing-plans` para implementar este plano tarefa por tarefa. Passos usam checkbox (`- [ ]`).

**Goal:** Transpor as 23 armadilhas canônicas com efeito real (mais `tile_wonder`) para o protótipo, fazer a geração por andar vir das tabelas de zona do PMDO e corrigir o ciclo de vida/criação das armadilhas.

**Architecture:** Três exportadores Node leem os JSONs canônicos (`Data/Tile` e `Data/Zone`) e produzem `TRAPS_DATA`, `TRAPS_FX` e `zone_traps.json`. O `ZoneLoader` passa a servir esses dados por andar; o `TrapEngine` troca o `switch` de 7 efeitos por um despacho orientado a eventos e adota a cadeia `Owner -> TrapState -> TriggeringState -> revela -> mensagem -> efeito -> remove (com guarda)`. A integração com `dungeon`, `battleEventHandlers` e `minimap` mantém as assinaturas atuais.

**Tech Stack:** JavaScript ES6 modular em `window.*`, Node CommonJS para exportadores e testes, Playwright (quando disponível) para smoke test em `jogo.html`.

**Spec:** `docs/superpowers/specs/2026-11-26-traps-canonicas-completas-design.md`

## Global Constraints

- Toda mecânica nova deve vir de `third_party/PMDOSetup/PMDO/Data/Tile`, `third_party/PMDODump/DataGenerator/Data/TileInfo.cs` ou `third_party/PMDC/`. Proibido inventar fórmula sem fonte.
- Idioma de respostas, logs, comentários e documentação: português do Brasil. Zero emojis/emoticons em qualquer arquivo.
- O usuário informou que não pode testar no navegador; a evidência principal é automatizada (`node tools/test_traps.js` + `node --check`). O smoke via Playwright é complementar.
- `jogo.html` e mais 8900 entradas têm alterações alheias. Usar **staging parcial** em todo commit; nunca `git add .`, nunca tocar em arquivos alheios.
- Cache-bust em `jogo.html`: substituir a linha exata de cada script, nunca reescrever o arquivo inteiro.
- As 5 armadilhas órfãs (`trap_pokemon`, `trap_pitfall`, `trap_discord`, `trap_emera_swap`, `trap_emera_crush`) ficam sem efeito e fora do pool de spawn, mas continuam em `TRAPS_DATA` e são renderizáveis no minimapa.

## Review Focus

1. **ID desconhecido ou órfão em `SetTrapEvent` / pool de spawn** — deve ser recusado / nunca sorteado, sem criar "trap fantasma". Teste: Task 6, passo 1, e Task 5, passo 1.
2. **Dono da armadilha** — trap com `owner` aliado não dispara para o próprio lado; trap de mapa (`owner: 'none'`) dispara para todos. Teste: Task 6, passo 1.
3. **Remoção `OneTime` com guarda de identidade** — se outra ação trocar a armadilha durante o efeito, a substituta não pode ser apagada. Teste: Task 6, passo 1.
4. **Reentrada via `trap_trigger`** — `TriggeringState` do tile impede ciclo infinito. Teste: Task 8, passo 1.
5. **Explosão remove três categorias** — armadilha, item no chão e parede/foliagem removível no raio. Teste: Task 7, passo 1.

## Estrutura de Arquivos

**Criar**
- `tools/export_traps.js` — lê 29 JSONs de `Data/Tile` e escreve os dados canônicos.
- `data/traps_data.js` — `window.TRAPS_DATA` (gerado).
- `data/traps_data.json` — espelho legível do export (gerado).
- `scripts/gerar_zone_traps.cjs` — extrai steps de `EffectTile` dos JSONs de `Data/Zone`.
- `data/zone_traps.json` — tabelas de trap por zona/piso (gerado).
- `tools/test_traps.js` — suíte Node com partes selecionáveis por argumento.

**Modificar**
- `tools/export_trap_fx.js` — lista fixa de 7 IDs passa a percorrer os 29.
- `data/trap_fx.json`, `data/trap_fx_data.js` — saídas geradas.
- `src/data/ZoneLoader.js` — carrega `zone_traps.json` e serve `armadilhasDoAndar`.
- `src/world/trapEngine.js` — defs, geração, ciclo de vida e efeitos.
- `src/world/dungeon.js` — `definirArmadilha` com `owner`/`revelada`.
- `src/combat/battleEventHandlers.js` — `SetTrapEvent` valida ID e grava `owner`.
- `src/ui/minimap.js` — ícones derivados de `TRAPS_DATA`.
- `jogo.html` — cache-bust exato dos scripts alterados.
- `CHANGELOG.md` — registro das duas frentes (dados/canonicalidade e geração).

---

### Task 1: Exportador dos dados canônicos das 29 traps

**Files:**
- Create: `tools/export_traps.js`
- Create: `data/traps_data.js`, `data/traps_data.json` (gerados)
- Test: `tools/test_traps.js` (parte `dados`)

**Interfaces:**
- Consumes: `third_party/PMDOSetup/PMDO/Data/Tile/trap_*.json` e `tile_wonder.json`.
- Produces: `window.TRAPS_DATA = { geradoEm, fonte, traps: { [id]: Tracao } }`, onde `Tracao` = `{ id, nome, raio, oneTime, revealedInicial, alvos, blockItem, sprite, spawn, efeitos: [{ evento, ...parametros }], hitTiles, explosion }`. `spawn` é `true` quando o ID aparece em algum `EffectTile` de `Data/Zone`; `efeitos` vem de `LandedOnTiles`/`InteractWithTiles` em ordem de prioridade.

- [ ] **Step 1: Escrever o teste que falha**

`tools/test_traps.js`, parte `dados`. Esqueleto de carregamento (reuso nas demais partes):

```js
const fs = require('fs');
const path = require('path');
const parte = process.argv[2] || 'todas';
function carregar(arquivo, chave) {
  const w = {};
  new Function('window', fs.readFileSync(path.join(__dirname, '..', arquivo), 'utf8'))(w);
  return w[chave];
}
const TRAPS_DATA = carregar('data/traps_data.js', 'TRAPS_DATA');
// usar assert.strictEqual / assert.ok; cada parte agrupa suas asserções
```

Asserções da parte `dados`:
- `Object.keys(TRAPS_DATA.traps).length === 29`;
- os 28 IDs `trap_*` e `tile_wonder` presentes;
- `TRAPS_DATA.traps.trap_trip.raio === 4`;
- `TRAPS_DATA.traps.trap_explosion.oneTime === false` e `.explosion.range === 2`;
- `TRAPS_DATA.traps.trap_self_destruct.oneTime === true` e `.raio === 1`;
- `TRAPS_DATA.traps.trap_spikes.efeitos` contém evento `IndirectDamageEvent` com `hpFraction === 8`;
- as 5 órfãs têm `spawn === false` e `efeitos.length === 0`;
- `TRAPS_DATA.traps.trap_poison.sprite === 'Trap_Poison'`.

- [ ] **Step 2: Rodar e confirmar a falha**

Run: `node tools/test_traps.js dados`
Expected: FAIL com "Cannot find module .../data/traps_data.js"

- [ ] **Step 3: Implementar `tools/export_traps.js`**

Ler `Data/Tile/*.json` com `JSON.parse(...replace(/^\uFEFF/, ''))`. Para cada tile com `StepType === 3`: `nome` de `Name.DefaultText`; `raio` de `HitboxAction.Range`; `oneTime` de `OneTime`; `revealedInicial` de `Revealed` quando houver; `alvos` de `TargetAlignments`; `efeitos` achatando `LandedOnTiles` e `InteractWithTiles` com seus parâmetros (`StatusBattleEvent.StatusID`, `StatusStackBattleEvent.StatusID/Stack`, `AffectHighestStatBattleEvent.Stack`, `IndirectDamageEvent.HPFraction`, `CutHPDamageEvent.HPFraction`, `DropItemEvent`, `SetItemStickyEvent`, `RemoveTrapEvent`, `RemoveItemEvent`, `RemoveTerrainStateEvent`, `RandomWarpEvent`, `LaunchAllEvent`, `SummonEnemyEvent`, `TriggerTrapEvent.ExceptID`). `sprite` = nome do arquivo em `assets/object/Trap_*.png` (para `tile_wonder`, `Tile_Wonder.png`). Executar `node tools/export_traps.js` ao final.

- [ ] **Step 4: Rodar e confirmar a passagem**

Run: `node tools/test_traps.js dados`
Expected: PASS com 9 asserções.

- [ ] **Step 5: Commit**

```bash
git add tools/export_traps.js data/traps_data.js data/traps_data.json tools/test_traps.js
git commit -m "feat: exporta dados canonicos das 29 armadilhas"
```

---

### Task 2: Estender o exportador de VFX para as 29 traps

**Files:**
- Modify: `tools/export_trap_fx.js:7-13`
- Modify (gerados): `data/trap_fx.json`, `data/trap_fx_data.js`
- Test: `tools/test_traps.js` (parte `fx`)

**Interfaces:**
- Consumes: `tools/export_traps.js` (mesma lista de IDs) e os JSONs de `Data/Tile`.
- Produces: `window.TRAPS_FX` com entrada para cada um dos 29 IDs, mantendo o schema atual (`emitter`, `actionFx`, `explosion`).

- [ ] **Step 1: Escrever o teste que falha**

Parte `fx`: `Object.keys(TRAPS_FX).length === 29`; `TRAPS_FX.trap_grudge` existe; `TRAPS_FX.trap_explosion.explosion.range === 2`; nenhuma entrada com `emitter == null && actionFx == null && explosion == null`.

- [ ] **Step 2: Rodar e confirmar a falha**

Run: `node tools/test_traps.js fx`
Expected: FAIL em "29 entradas".

- [ ] **Step 3: Implementar**

Substituir o array `TRAPS` de 7 IDs por `Object.keys(require('../data/traps_data.json').traps)`; manter as funções de normalização existentes; regenerar os dois arquivos com `node tools/export_trap_fx.js`.

- [ ] **Step 4: Rodar e confirmar a passagem**

Run: `node tools/test_traps.js fx`
Expected: PASS com 4 asserções.

- [ ] **Step 5: Commit**

```bash
git add tools/export_trap_fx.js data/trap_fx.json data/trap_fx_data.js
git commit -m "feat: exporta VFX canonico das 29 armadilhas"
```

---

### Task 3: Exportador das tabelas de spawn por zona

**Files:**
- Create: `scripts/gerar_zone_traps.cjs`
- Create (gerado): `data/zone_traps.json`
- Test: `tools/test_traps.js` (parte `zonas`)

**Interfaces:**
- Consumes: `third_party/PMDOSetup/PMDO/Data/Zone/*.json`.
- Produces: `{ geradoEm, fonte, zonas: [{ id, armadilhas: [{ piso, modo, min, max, tentativas, successPercent, includeHalls, pool: [{ id, revealed, rate }] }] }] }`. `modo` é `'spaced'` para `SpacedRoomSpawnStep` e `'random'` para `RandomRoomSpawnStep`.

- [ ] **Step 1: Escrever o teste que falha**

Parte `zonas`: `zonas.length === 50`; pelo menos uma zona com `armadilhas.length > 0`; todo `pool[].id` começa com `trap_` ou é `tile_wonder`; todo `min`/`max` é inteiro não negativo com `max >= min`; `ambush_forest` tem um passo com `modo === 'spaced'` e pool contendo `tile_wonder` com `revealed === true`.

- [ ] **Step 2: Rodar e confirmar a falha**

Run: `node tools/test_traps.js zonas`
Expected: FAIL com "Cannot find module .../data/zone_traps.json"

- [ ] **Step 3: Implementar `scripts/gerar_zone_traps.cjs`**

Seguir o padrão de `scripts/gerar_zone_spawns.cjs`: percorrer `Segments[].Floors[]`, manter `piso` global para arrays/`advance`, ler `GenSteps[].Value`. Extrair `SpacedRoomSpawnStep`/`RandomRoomSpawnStep`; quantidade de `AmountSpawner` ou `ContextSpawner.Amount`; pool de `PickerSpawner.Picker.Spawner.$values[]` (`Spawn.ID`, `Spawn.Revealed`, `Rate`) e de `TileSpawnZoneStep.Spawns` quando o spawner for `ContextSpawner`. Preservar `IncludeHalls` e `SuccessPercent` quando presentes.

- [ ] **Step 4: Rodar e confirmar a passagem**

Run: `node scripts/gerar_zone_traps.cjs && node tools/test_traps.js zonas`
Expected: PASS com 5 asserções.

- [ ] **Step 5: Commit**

```bash
git add scripts/gerar_zone_traps.cjs data/zone_traps.json
git commit -m "feat: exporta tabelas de armadilhas por zona do PMDO"
```

---

### Task 4: ZoneLoader serve as tabelas de armadilha

**Files:**
- Modify: `src/data/ZoneLoader.js:29-45,390-417`
- Test: `tools/test_traps.js` (parte `loader`)

**Interfaces:**
- Consumes: `data/zone_traps.json` (Task 3).
- Produces: `zoneLoader.trapsPorZona` (mapa por id) e `armadilhasDoAndar(zona, andar)` retornando `{ piso, passos }` do export canônico; `null` quando a zona não tem dados. Override manual (`zona.armadilhas`/`traps`/`spawnArmadilhas`) continua funcionando e tem prioridade.

- [ ] **Step 1: Escrever o teste que falha**

Parte `loader`: com `fetch` mockado retornando `zone_traps.json`, `carregarTraps()` preenche `trapsPorZona`; `armadilhasDoAndar({id:'ambush_forest'}, 1)` retorna objeto com `passos.length > 0`; para `{id:'zona_inexistente'}` retorna `null`; override manual `zona.armadilhas` continua sendo honrado.

- [ ] **Step 2: Rodar e confirmar a falha**

Run: `node tools/test_traps.js loader`
Expected: FAIL com "carregarTraps is not a function".

- [ ] **Step 3: Implementar**

Adicionar `async carregarTraps()` com o mesmo padrão de cache de `_lerItemSpawns()`; `carregar()` passa a aguardar `carregarTraps()`; `armadilhasDoAndar` consulta primeiro o override manual, depois `trapsPorZona[zona.id]`, escolhendo o último `piso <= andar - 1`.

- [ ] **Step 4: Rodar e confirmar a passagem**

Run: `node tools/test_traps.js loader`
Expected: PASS com 4 asserções.

- [ ] **Step 5: Commit**

```bash
git add src/data/ZoneLoader.js
git commit -m "feat: ZoneLoader le tabelas de armadilhas por zona"
```

---

### Task 5: TrapEngine — defs completas e geração por zona

**Files:**
- Modify: `src/world/trapEngine.js:24-43,92-180,206-266`
- Test: `tools/test_traps.js` (parte `geracao`)

**Interfaces:**
- Consumes: `window.TRAPS_DATA` (Task 1) e `zoneLoader.armadilhasDoAndar` (Task 4).
- Produces: `TrapEngine.TIPOS` com 29 entradas; `TrapEngine.PESOS` derivado de `spawn === true` exceto as 5 órfãs; `gerar(mapa, andar, configExterna)` passa a entender `config.passos[]`.

- [ ] **Step 1: Escrever o teste que falha**

Parte `geracao`: `Object.keys(engine.TIPOS).length === 29`; nenhuma órfã em `engine.PESOS`; com `configExterna = { passos: [{ modo:'spaced', min:2, max:2, pool:[{id:'trap_poison',revealed:false,rate:10}] }] }`, `gerar` coloca exatamente 2 armadilhas, todas `trap_poison` e `revelada === false`; sem config e sem zona, o fallback continua produzindo pelo menos 2 armadilhas e uma `tile_wonder`.

- [ ] **Step 2: Rodar e confirmar a falha**

Run: `node tools/test_traps.js geracao`
Expected: FAIL em "29 defs".

- [ ] **Step 3: Implementar**

Mesclar `TRAPS_DATA.traps` em `TIPOS`, mantendo os 7 atuais como fallback; `PESOS` = entradas com `spawn === true` e `efeitos.length > 0`, `rate` do export. Em `gerar`, quando `conf.passos` existir, processar cada passo com `modo 'spaced'|'random'`, sortear ID por `rate` e aplicar `reveladaInicial` da entrada; `includeHalls`/filtros de candidato permanecem. Manter o molde antigo só quando não houver passos.

- [ ] **Step 4: Rodar e confirmar a passagem**

Run: `node tools/test_traps.js geracao`
Expected: PASS com 4 asserções.

- [ ] **Step 5: Commit**

```bash
git add src/world/trapEngine.js
git commit -m "feat: gera armadilhas pelas tabelas canonicas de zona"
```

---

### Task 6: Ciclo de vida canônico e criação segura

**Files:**
- Modify: `src/world/trapEngine.js:344-369`
- Modify: `src/world/dungeon.js:667-673`
- Modify: `src/combat/battleEventHandlers.js:1377-1391`
- Test: `tools/test_traps.js` (parte `ciclo`)

**Interfaces:**
- Consumes: `Tracao` (Task 1).
- Produces: `dungeon.definirArmadilha(x, y, id, opcoes = {})` grava `owner: opcoes.owner || 'none'` e `revelada: opcoes.revelada === true`; `pisar` retorna o ID disparado ou `null`.

- [ ] **Step 1: Escrever o teste que falha**

Parte `ciclo`:
- `definirArmadilha(1,1,'trap_inexistente')` via handler retorna `{ ok:false, motivo:'id_desconhecido' }`;
- trap com `owner:'player'` não dispara para ator `player`;
- trap com `owner:'none'` dispara;
- ator com `_temTrapState === true` não dispara;
- `pisar` com `armadilha._triggering === true` retorna `null` sem aplicar efeito;
- `oneTime` com troca de armadilha no meio do efeito: a armadilha substituta permanece no mapa;
- a mensagem contém o nome do ator e o nome da trap.

- [ ] **Step 2: Rodar e confirmar a falha**

Run: `node tools/test_traps.js ciclo`
Expected: FAIL em "id_desconhecido".

- [ ] **Step 3: Implementar**

Em `pisar`, nesta ordem: checar `def`; checar `owner` (`'none'` ativa para todos); checar `_temTrapState` do ator e `_triggering` da armadilha; marcar `_triggering`; tocar `DUN_Tile_Step`; setar `revelada = true`; enviar mensagem parametrizada; aplicar VFX/efeito; limpar `_triggering`; remover se `oneTime` **e** `dungeon.obterArmadilha(x,y) === armadilha`. No handler `SetTrapEvent`, validar `window.TRAPS_DATA.traps[id]` e gravar `owner` do usuário (`'player'` se for `window.player` ou estiver em `window.listaAliados`, senão `'enemy'`).

- [ ] **Step 4: Rodar e confirmar a passagem**

Run: `node tools/test_traps.js ciclo`
Expected: PASS com 7 asserções.

- [ ] **Step 5: Commit**

```bash
git add src/world/trapEngine.js src/world/dungeon.js src/combat/battleEventHandlers.js
git commit -m "feat: aplica ciclo de vida canonico as armadilhas"
```

---

### Task 7: Efeitos canônicos — status, dano e estágios

**Files:**
- Modify: `src/world/trapEngine.js:418-497`
- Test: `tools/test_traps.js` (parte `efeitos1`)

**Interfaces:**
- Consumes: `def.efeitos` (Task 1) e `_atoresNoRaio` (existente).
- Produces: `_aplicarEvento(evento, ator, armadilha, alvos)` — despachante por `evento.evento`.

- [ ] **Step 1: Escrever o teste que falha**

Parte `efeitos1`: `trap_slumber` aplica `sleep`; `trap_spin` aplica `confuse`; `trap_toxic_spikes` aplica `poison_toxic`; `trap_slow` aplica `spd -1`; `trap_seal` aplica `disable` e é `oneTime`; `trap_chestnut` causa `max(1, HP/6)` e `flinch`; `trap_spikes` causa `max(1, MaxHP/8)`; `trap_explosion` causa `max(1, HP atual/2)` e remove armadilha + item + terreno no raio 2; `tile_wonder` zera estágios.

- [ ] **Step 2: Rodar e confirmar a falha**

Run: `node tools/test_traps.js efeitos1`
Expected: FAIL em "_aplicarEvento is not a function".

- [ ] **Step 3: Implementar**

Substituir o `switch` por: `for (const ev of def.efeitos) this._aplicarEvento(ev, ator, armadilha, this._atoresNoRaio(...))`. Mapear: `StatusBattleEvent` → `statusEngine.aplicarStatus`; `StatusStackBattleEvent` → `statStageEngine.aplicarEstagio(alvo,'spd',-1)`; `AffectHighestStatBattleEvent` → `_maiorStatBase` + `aplicarEstagio(...,-2)`; `RemoveStateStatusBattleEvent` → `redefinir`; `IndirectDamageEvent` → `max(1, MaxHP/8)` + `receberDano`; `CutHPDamageEvent` → `max(1, HP atual/2)` + `receberDano`; `RemoveTrapEvent`/`RemoveItemEvent`/`RemoveTerrainStateEvent` → limpar as três categorias no raio da explosão. Preservar os 7 efeitos atuais.

- [ ] **Step 4: Rodar e confirmar a passagem**

Run: `node tools/test_traps.js efeitos1`
Expected: PASS com 9 asserções.

- [ ] **Step 5: Commit**

```bash
git add src/world/trapEngine.js
git commit -m "feat: implementa efeitos de status e dano das traps"
```

---

### Task 8: Efeitos canônicos — itens, movimento e casos especiais

**Files:**
- Modify: `src/world/trapEngine.js:418-540`
- Test: `tools/test_traps.js` (parte `efeitos2`)

**Interfaces:**
- Consumes: `_aplicarEvento` (Task 7), `teleportarPara(x,y,opcoes)`, `largarItemNoChao(x,y,id)`, `itensChaoManager.itens`.
- Produces: helpers privados `_empurrar(ator, distanciaMax)`, `_trazerInimigos(armadilha, quantidadeMax)`, `_ultimoSlot(ator)`, `_drenarPP(ator)`.

- [ ] **Step 1: Escrever o teste que falha**

Parte `efeitos2`: `trap_trip` derruba item em raio 4 (todos os alvos); `trap_apple` troca item segurado por `food_apple`; `trap_grimy` troca por `food_grimy` e zera o golpe; `trap_sticky` marca `itemSticky = true` e aplica `immobilized` com contador 5; `trap_pp_leech` zera PP do último slot; `trap_warp` move o ator para outro tile livre; `trap_gust` empurra até 8 tiles e para em parede; `trap_summon` traz no máximo 4 inimigos; `trap_hunger` reduz `barriga` em 20; `trap_trigger` dispara traps do raio 5 exceto `trap_trigger` e não entra em loop.

- [ ] **Step 2: Rodar e confirmar a falha**

Run: `node tools/test_traps.js efeitos2`
Expected: FAIL em "food_apple".

- [ ] **Step 3: Implementar**

Eventos: `DropItemEvent` → `_derrubarItem` para cada alvo no raio do JSON; `SetItemStickyEvent` → `alvo.itemSticky = true` + `aplicarStatus(alvo,'immobilized',{counter:5})`; troca de item → substituir entrada da bolsa pelo ID canônico (`window.ITENS_PMDO` tem `food_apple` e `food_grimy`); PP-leech → `slot.charges = 0` ou `skillSchema.definirSlotSkill`; `RandomWarpEvent` → escolher tile passável livre e chamar `teleportarPara`; `LaunchAllEvent` → `_empurrar` com checagem de parede/ator; `SummonEnemyEvent` → reaproveitar pool de inimigos e `teleportarPara` até 4; `hunger` → `ator.barriga = (Number(ator.barriga) || 100) - 20`; `TriggerTrapEvent` → chamar `pisar` nos vizinhos com `ExceptID` e `_triggering` já marcado.

- [ ] **Step 4: Rodar e confirmar a passagem**

Run: `node tools/test_traps.js efeitos2`
Expected: PASS com 10 asserções.

- [ ] **Step 5: Commit**

```bash
git add src/world/trapEngine.js
git commit -m "feat: implementa efeitos especiais das armadilhas"
```

---

### Task 9: Minimap, cache-bust, CHANGELOG e validação final

**Files:**
- Modify: `src/ui/minimap.js:32-43`
- Modify: `jogo.html` (linhas exatas dos scripts alterados)
- Modify: `CHANGELOG.md`
- Test: `tools/test_traps.js` (parte `final`) e smoke no navegador via Playwright

**Interfaces:**
- Consumes: `window.TRAPS_DATA` e `window.TRAPS_FX`.
- Produces: `ICONES_TILE` com entrada para os 29 IDs; cache-bust único aplicado a `trapEngine.js`, `ZoneLoader.js`, `minimap.js`, `trap_fx_data.js`, `traps_data.js` e `jogo.html`.

- [ ] **Step 1: Escrever o teste que falha**

Parte `final`: `ICONES_TILE` tem 29 entradas de armadilhas; as 5 órfãs têm ícone e são desenhadas quando `revelada`; `SetTrapEvent` com órfã cria armadilha visível; `node --check` passa em todos os arquivos alterados.

- [ ] **Step 2: Rodar e confirmar a falha**

Run: `node tools/test_traps.js final`
Expected: FAIL em "29 ícones".

- [ ] **Step 3: Implementar**

Gerar `ICONES_TILE` a partir de `TRAPS_DATA.traps` (manter `ix:2, iy:1, cor:'#ff0000'` para `ruim`, `ix:2, iy:0, cor:'#00ffff'` para `tile_wonder`, `exposed` conforme `revealedInicial`). Aplicar cache-bust por substituição exata de linha em `jogo.html`. Atualizar `CHANGELOG.md` com as duas frentes e a fonte canônica.

- [ ] **Step 4: Rodar e confirmar a passagem**

Run: `node tools/test_traps.js final && node tools/test_traps.js`
Expected: PASS em todas as partes.

- [ ] **Step 5: Smoke no navegador (quando Playwright estiver disponível)**

Subir servidor local temporário, abrir `jogo.html`, entrar em uma dungeon, checar console sem erros e chamar `window.trapEngine.TIPOS` / `window.zoneLoader.trapsPorZona` via `browser_evaluate`. Expected: 29 defs, tabelas carregadas, zero erros de console.

- [ ] **Step 6: Commit**

```bash
git add src/ui/minimap.js jogo.html CHANGELOG.md
git commit -m "feat: finaliza integracao das armadilhas canonicas"
```

---

## Notas de execução

- Cada task termina com commit próprio; se uma falhar, corrigir antes de abrir a próxima.
- `tools/test_traps.js` é criado na Task 1 e acrescentado incrementalmente; em cada task anterior à última, as partes ainda não implementadas devem ser ignoradas pelo seletor de argumento.
- Nenhuma task altera `mapGenerator.js`, IA, dano de skills ou sistemas globais de fome/lançamento além do mínimo local documentado no spec.
