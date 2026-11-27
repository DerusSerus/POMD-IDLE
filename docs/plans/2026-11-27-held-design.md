# Design: HELD canônico (PMDO) — POMD IDLE

**Data:** 2026-11-27  
**Status:** Backend MVP implementado (`feat/held-backend-mvp`, Tasks 1-6); UI, aquisição, loja e economia adiadas.  
**Abordagem:** A — Fundação canônica + MVP de efeitos (backend primeiro)  
**Padrões confirmados pelo usuário:** Abordagem A; MVP sugerido; **sem UI por enquanto** (definir depois onde/como held items aparecem e como o jogador gerencia na interface); foco em implementar backend de itens/held e fazer funcionar nos Pokémon.

## 1. Objetivo

Implementar o backend do sistema de item segurado (**HELD**) de forma canônica ao PMDO, permitindo que **líder, aliados e inimigos** possam segurar/equipar itens no modelo de dados e no motor do jogo, com persistência em save, regras de restrição e efeitos canônicos dos itens no MVP. **UI/fluxos de aquisição e gerenciamento visual ficam para etapa posterior.**

## 2. Pesquisa canônica (fontes)

### 2.1 Dados PMDO (fonte de verdade dos itens)
- <span style="color:#4daafc">third_party/PMDOSetup/PMDO/Data/Item/held_*.json</span> — 74 itens held.
- Padrão observado: `ItemStates = [PMDC.Dungeon.EquipState, PMDC.Dungeon.HeldState]`, `BagEffect=false`, `MaxStack=0`.
- Efeitos passivos ficam nas listas de evento do `ItemData`: `OnEquips`, `OnRefresh`, `BeforeActions`, `OnActions`, `BeforeHittings`, `AfterHittings`, `AfterActions`, `OnTurnEnds`, `ModifyHPs`, etc.
- Exemplos:
  - <span style="color:#4daafc">held_choice_band.json</span>: `AutoCurseItemEvent` (OnEquips) + `MoveLockEvent` (OnRefresh) + `MultiplyCategoryEvent` (OnActions).
  - <span style="color:#4daafc">held_black_belt.json</span>: `MultiplyElementEvent` (OnActions).
  - <span style="color:#4daafc">held_sticky_barb.json</span>: `AutoCurseItemEvent` + `HitCounterEvent/SwitchHeldItemEvent` (AfterHittings) + `ChipDamageEvent` via `OnAggressionEvent` (AfterActions).

### 2.2 Motor PMDC/RogueEssence (comportamento)
- <span style="color:#4daafc">third_party/PMDC/RogueEssence/RogueEssence/Dungeon/Characters/Character.cs</span>: `EquippedItem : InvItem`; `EquipItem/DequipItem/SilentEquipItem/SilentDequipItem`; `OnEquip` dispara `OnEquips` com `ItemCheckContext(User, Item, PrevItem)`; `IteratePassives` inclui equipado com `BattleContext.EQUIP_ITEM_SLOT` se `!ItemDisabled`; `IterateProximityPassives` inclui equipado.
- <span style="color:#4daafc">third_party/PMDC/RogueEssence/RogueEssence/Dungeon/InvItem.cs</span>: `ID, Cursed, HiddenValue, Amount, Price`.
- <span style="color:#4daafc">third_party/PMDC/RogueEssence/RogueEssence/Data/ItemData.cs</span>: `ItemData : ProximityPassive`; `UseEvent`, `UsageType`, `MaxStack`, `CannotDrop`, `BagEffect`, `ItemStates`.
- <span style="color:#4daafc">third_party/PMDC/RogueEssence/RogueEssence/Data/PassiveData.cs</span>: listas passivas e `OnEquips/OnPickups`.
- <span style="color:#4daafc">third_party/PMDC/PMDC/Dungeon/GameEffects/ItemState.cs</span>: `HeldState`, `EquipState`.
- <span style="color:#4daafc">third_party/PMDC/RogueEssence/RogueEssence/Dungeon/DSceneMap.cs</span>: `PickupHoldItem`, `ProcessPlaceItem`, `ProcessGiveItem`, `ProcessTakeItem`; respeita `Cursed && !CanRemoveStuck`, `CantInteract`, inventário cheio.
- <span style="color:#4daafc">third_party/PMDC/RogueEssence/RogueEssence/Menu/Items/ItemChosenMenu.cs</span>: ações Hold/Give/Swap/Place/Take.
- <span style="color:#4daafc">third_party/PMDC/PMDC/Dungeon/GameEffects/BattleEvent/ItemMetaBattleEvent.cs</span>: `KnockItemEvent`, `SwitchHeldItemEvent`, `TrickItemEvent`, `UseFoeItemEvent`, etc.
- <span style="color:#4daafc">third_party/PMDC/PMDC/Dungeon/GameEffects/BattleEvent/ItemBattleEvent.cs</span>: `BestowItemEvent`, `CatchItemEvent`.
- <span style="color:#4daafc">third_party/PMDC/PMDC/Dungeon/GameEffects/RefreshEvent.cs</span>: `NoHeldItemEvent` (`ItemDisabled`), `NoStickItemEvent` (`CanRemoveStuck`), `MoveLockEvent`.

## 3. Estado atual do POMD (lacunas)

- <span style="color:#4daafc">src/entities/entidades.js</span>: `InimigoSelvagem` tem `equipadoItem` (string), spawn/pickup/drop, `toSaveDTO/aplicarSaveDTO` salvam `equipadoItem`. `Personagem` base não tem held.
- <span style="color:#4daafc">src/entities/player.js</span>: `Player` não inicializa/persiste held.
- <span style="color:#4daafc">src/world/itensChao.js</span>: `ITENS_PMDO`; `_ehItemEquipavel`; `usarItemEquipado`; `darItemInventarioParaAliado`; `_usarItemEquipavel` cria held ad hoc no líder; hooks de Orbe Rebound/Itemizer/Mug/Cleanse.
- <span style="color:#4daafc">src/ui/menuBolsa.js</span>: ação "Dar" lista aliados e mostra `[item equipado]`; sem equipar/desequipar/tomar/trocar slot held dedicado.
- <span style="color:#4daafc">src/ui/gerenciadorAliados.js</span>, <span style="color:#4daafc">src/ui/organizacaoEquipe.js</span>: sem UI de held.
- <span style="color:#4daafc">src/combat/battleEventHandlers.js</span>: já tem helpers `_pegarItemEquipado/_removerItemEquipado/_itemSticky` e eventos Drop/Knock/Steal/Destroy/UseFoe/SwitchHeld/Beg/SetItemSticky/Transform/Bestow/Throw/Judgment; modelo heterogêneo (string ID, campos legados `itemEquipado/equippedItem`, sticky em `itemSticky/statuses.itemSticky`).
- <span style="color:#4daafc">src/core/saveSystem.js</span>: salva inventário global e DTOs; precisa garantir persistência/restauração de held para líder/aliados/base.
- <span style="color:#4daafc">src/data/itensPmdo.js</span>: contém definições `held_*`, mas sem pipeline de efeitos passivos canônicos.

## 4. Decisões de design

### 4.1 Modelo de dados (compatível e canônico)

Representação de held em runtime:
```js
// Forma canônica interna
{
  id: "held_choice_band",
  cursed: false,
  hiddenValue: "",
  amount: 0,
  price: 0
}
```

Compatibilidade:
- **Leitura:** aceitar `null`, string (`"held_black_belt"`), ou objeto com `id`.
- **Escrita interna:** normalizar para objeto canônico ao equipar/carregar; serializar objeto canônico no save novo.
- **Acesso:** criar helpers centralizados (ex. <span style="color:#4daafc">src/items/heldSystem.js</span> ou <span style="color:#4daafc">src/world/heldSystem.js</span>): `getHeldId(ent)`, `getHeld(ent)`, `canEquipHeld(ent,itemId)`, `equipHeld(ent,item,ctx)`, `unequipHeld(ent,ctx)`, `removeHeld(ent,opts)`, `isHeldCursed(ent)`, `isHeldSticky(ent)`.
- **Campos de entidade:** `equipadoItem` (objeto canônico ou null). `SetItemStickyEvent` e `AutoCurseItemEvent` do PMDO gravam o mesmo `InvItem.Cursed`; `isHeldSticky` e `isHeldCursed` são aliases que leem `equipadoItem.cursed`. `itemSticky`/`statuses.itemSticky` existem apenas em save legado e são migrados na leitura. `canRemoveStuck` é a única exceção canonical de remoção.

### 4.2 Persistência

- <span style="color:#9d7cd8">Personagem.toSaveDTO/aplicarSaveDTO</span>: incluir `equipadoItem` normalizado; `itemSticky` de save antigo é migrado para `cursed`, sem persistir um segundo estado.
- <span style="color:#9d7cd8">Player.toSaveDTO/aplicarSaveDTO</span>: persistir/restaurar held.
- <span style="color:#9d7cd8">InimigoSelvagem</span>: manter compatibilidade com saves que têm string.
- <span style="color:#9d7cd8">SaveSystem</span>: migração segura de saves antigos; não quebrar inventário global/baseAliados/líder.

### 4.3 Regras de equipar/desequipar

Canônicas, adaptadas ao POMD:
- Equipar: remove item da origem (inventário/chão/outro held conforme troca), seta held, dispara hook `OnEquips` do item/equip (MVP: eventos suportados).
- Desequipar: bloqueado por `cursed && !canRemoveStuck`; move para inventário se houver espaço, senão falha com mensagem.
- Trocar: líder/aliado podem trocar held com item do inventário; se held antigo estiver preso (`cursed`, mesmo estado usado por sticky), bloquear.
- Dar/Tomar: entre inventário e aliado/líder; respeitar capacidade e restrições.
- Drop/Knock/Steal/Trick/Switch/Bestow: normalizar para usar helpers; manter comportamento existente onde já canônico.

### 4.4 UI / aquisição (adiado)

- **Fora do escopo deste corte:** alterações em <span style="color:#4daafc">src/ui/menuBolsa.js</span>, <span style="color:#4daafc">src/ui/gerenciadorAliados.js</span>, <span style="color:#4daafc">src/ui/organizacaoEquipe.js</span>, HUD, loja e fluxos visuais de equipar/desequipar.
- **Fora do escopo deste corte:** decidir onde held items aparecem (loot, loja, recompensa, spawn especial, dinheiro/economia). Isso será definido depois.
- **Requisito backend:** expor APIs/helpers claros para que a UI futura possa equipar/desequipar/trocar/consultar held sem reescrever o motor (ex. `getHeld`, `setHeld`, `equipHeld`, `unequipHeld`, `canEquipHeld`, `swapHeld`).

### 4.5 Pipeline de efeitos (MVP)

PMDO aplica passivos do item equipado pelo `IteratePassives`. No POMD, não há pipeline idêntico; implementar uma camada de despacho de held:
- Registro central de efeitos held por `itemId` ou por família de evento canônico.
- Hooks de integração (mínimo MVP):
  - `OnEquips`: ao equipar (AutoCurse).
  - `OnRefresh`/estado persistente: MoveLock (Choice), restrições.
  - `BeforeActions/OnActions/BeforeHittings`: multiplicadores de dano/categoria/efetividade (type boost, Choice, Expert Belt, Life Orb conforme suporte).
  - `AfterHittings/AfterActions/OnTurnEnds`: Sticky Barb, Leftovers/Shell Bell, Flame/Toxic Orb, Life Orb recoil.
  - `ModifyHPs/RestoreHPs` ou equivalente local: se necessário.
- Cada efeito implementado deve citar o JSON canônico fonte em comentário curto ou tabela de mapeamento.

## 5. Escopo MVP de itens (padrão confirmado)

### 5.1 Famílias/eventos alvo
- **Type boosters/plates:** `MultiplyElementEvent` (ex. Black Belt, Charcoal, Miracle Seed, plates etc. conforme cobertura da família).
- **Choice Band/Specs/Scarf:** `AutoCurseItemEvent` + `MoveLockEvent` + `MultiplyCategoryEvent` / speed ou mod relevante.
- **Leftovers/Shell Bell/Life Orb:** recuperação/recoil por hooks de ação/dano/fim de turno.
- **Flame Orb/Toxic Orb:** `OnAggressionEvent` + `StatusBattleEvent`/chip/status no timing canônico.
- **Expert Belt:** `MultiplyEffectiveEvent`.
- **Assault Vest:** restrição de status moves / boost SpDef conforme dado canônico.
- **Sticky Barb:** `AutoCurseItemEvent` + contato transfere + chip damage.

### 5.2 Fora do MVP inicial (após fundação)
- Cobertura completa dos 74 helds.
- Todos os eventos raros (`WarpToAllyEvent`, `PassAttackEvent`, `PierceEvent`, etc.) salvo se já triviais pelo motor existente.
- ProximityEvent completo para helds (se algum held usar; validar na varredura).

## 6. Plano de implementação (alto nível, backend only)

1. **Fundação do modelo**
   - Criar helpers de held (módulo dedicado); normalizar `equipadoItem`; compatibilidade string/objeto.
   - Atualizar `Personagem/Player/InimigoSelvagem` e DTOs/save.
   - Atualizar `battleEventHandlers.js` e `itensChao.js` para usar helpers/caminho canônico.
2. **Dados e catálogo held**
   - Mapear 74 `held_*.json` do PMDO; gerar/registrar metadados e suporte MVP.
   - Expor consulta por id: é held? tem efeito implementado? restrições? evento canônico fonte?
3. **API interna / integração de runtime**
   - APIs para equipar/desequipar/trocar/remover por código (spawns, scripts, debug, eventos de batalha, futuro UI).
   - Garantir que inimigos possam spawnar com held e que líderes/aliados aceitem held por DTO/save/programático.
4. **Efeitos MVP**
   - Integrar hooks no combate/turno/refresh/status conforme motor atual.
   - Implementar famílias do MVP com testes por família.
5. **Validação**
   - <span style="color:#9ee77a">node --check</span> nos arquivos alterados.
   - Testes headless para save/equip/restrições/efeitos e eventos de batalha existentes.
   - Smoke browser/scriptado mínimo apenas para confirmar ausência de regressão e aplicação de efeitos em cenário controlado (sem depender de nova UI).
   - Atualizar <span style="color:#4daafc">CHANGELOG.md</span>.

## 7. Riscos e mitigação

- **Modelo string legado:** pode quebrar saves/código antigo. *Mitigação:* helpers com compatibilidade de leitura e testes de migração.
- **Pipeline de passivos incompleto:** POMD não tem `IteratePassives` igual ao PMDO. *Mitigação:* camada de despacho explícita por hooks existentes, com tabela de cobertura.
- **Regressão em combate:** muitos handlers já mexem em item. *Mitigação:* normalizar helpers antes de adicionar efeitos; testes de eventos existentes.
- **Escopo dos 74 itens:** grande. *Mitigação:* MVP por famílias, com matriz de cobertura e stubs explícitos.
- **UI complexa:** gerenciador/bolsa/organização têm fluxos próprios. *Mitigação:* reutilizar fluxo "Dar" existente e expandir incrementalmente.

## 8. Critérios de aceite (MVP backend)

- Líder, aliados e inimigos podem ter held no modelo/runtime (por DTO/save/spawn/código/eventos).
- Held persiste em save/load para líder, aliados e base; saves antigos com string continuam válidos.
- Regras mínimas: `cursed` (único estado de preso/sticky do PMDO) e `CannotDrop` bloqueiam remoção indevida pelos caminhos suportados; helpers retornam resultado claro para uso futuro por UI.

### Decisão aprovada em 2026-11-27 — MoveLock no protótipo visual

- Intenção: o protótipo deve mostrar o comportamento canônico de `MoveLockEvent` e não sugerir que o Cachecol da Escolha trava um slot fixo ao ser equipado.
- Abordagens consideradas: (1) manter o slot 1 marcado no equipamento, como atalho visual; (2) não marcar nada até o primeiro golpe e, ao usá-lo, marcar apenas os outros como travados. A (1) contradiz `SystemBattleEvent.cs` + `RefreshEvent.cs`; a (2) foi escolhida pelo dono do jogo.
- Design: os golpes da ficha passam a ser clicáveis. Equipar um item de escolha grava `cursed` mas deixa `slot = null`. O primeiro clique registra o `UsageSlot`; `renderPreviews` mostra o slot registrado como único permitido e os demais como `[TRAVADO]`. O registro de ações explica cada passo.
- Fora de escopo: mudar o backend (que já faz isso em `HeldSystem.registrarMove` / `canUseMove`) e implementar aquisição do Orbe Purificador no protótipo.
- Eventos existentes de manipulação de item continuam funcionando (Drop/Knock/Steal/Switch/Beg/UseFoe/Transform/Bestow/Throw/Sticky).
- Itens do MVP aplicam efeitos canônicos observáveis em teste/headless no Pokémon que segura o item.
- Sem regressão nos checks/smokes básicos do projeto.
- Nenhuma dependência de UI nova para validar o backend.

## 9. Cobertura entregue e limitações

A matriz abaixo é a fonte única de estado do MVP. `mvpSupport` vem do catálogo gerado (`data/held_items_pmdo_data.js`); `mvpImpl` registra o que o motor efetivamente aplica e foi testado em `tools/test_held_headless.cjs`. Os outros 28 helds seguem catalogados com `mvpSupport:false` e não alteram dano/estado sem crash.

| Held | `mvpSupport` | `mvpImpl` | Notas (evento canônico) |
| --- | --- | --- | --- |
| `held_black_belt` | true | sim | `MultiplyElementEvent` fighting 6/5 em `OnActions`. |
| familia `MultiplyElementEvent` (36 helds) | true | sim | Todos os boosters de tipo do catálogo, com os nomes de elemento do motor (`ÁGUA`, `ELÉTRICO`, `METAL` etc.); 35 entradas passaram a `mvpSupport:true` na revisão. |
| `held_expert_belt` | true | sim | `MultiplyEffectiveEvent` 5/4 quando efetividade > 1. |
| `held_choice_band` | true | sim | `AutoCurseItemEvent`, `MoveLockEvent`, `MultiplyCategoryEvent` físico 3/2. |
| `held_choice_specs` | true | sim | `AutoCurseItemEvent`, `MoveLockEvent`, `MultiplyCategoryEvent` especial 3/2. |
| `held_choice_scarf` | true | sim | `AutoCurseItemEvent`, `MoveLockEvent`, `AddSpeedEvent` 1. |
| `held_shell_bell` | true | sim | `HPDrainEvent` `DrainFraction:8` em `AfterActions`. |
| `held_life_orb` | true | sim | `MultiplyDamageEvent` 4/3 + `ChipDamageEvent` `HPFraction:12` via `OnAggressionEvent`. |
| `held_flame_orb` | true | sim | `StatusBattleEvent` self `burn` após ação agressiva. |
| `held_toxic_orb` | true | sim | `StatusBattleEvent` self `poison_toxic` após ação agressiva. |
| `held_sticky_barb` | true | sim | `HitCounterEvent` com contato + `SwitchHeldItemEvent` em `AfterHittings`, `ChipDamageEvent` 1/8 em `AfterActions`. |
| `held_assault_vest` | true | parcial | `MultiplyCategoryEvent` especial 2/3 e flag `TauntEvent` em `OnRefresh`; a restrição canônica de status moves não cabe no seletor atual do motor. |

Limitações explícitas do backend entregue:

- `equipadoItem` aceita string legada, objeto canônico e `null`; `setHeld` é o único lugar que normaliza. `equipHeld` exige id do catálogo e falha com `item_desconhecido` fora dele (ruling da Task 6, mantido na revisão). `applySaveDTO` chama `setHeld` com `semOnEquip`, e `normalizarHeldSemSistema` em `entidades.js` cobre o caso em que o save é lido antes do HeldSystem.
- Choice lock é aplicado em `SkillLogic.calcularEExecutarAtaque` (`canUseMove`/`registrarMove`) e `AddSpeedEvent` entra em `HeldSystem.velocidadeEfetiva` e `turnos.getMovementSpeed`; os eventos `OnEquips` só disparam em `equipHeld`/fluxo da bolsa, nunca em carga de checkpoint.
- `removeHeld` e o rollback de `swapHeld` limpam `heldMoveLock`, `heldSpeedBonus` e `tauntAtivo`; a troca entre portadores não dispara `OnEquips` (sem re-amaldiçoar) e reaplica `OnRefresh` no novo dono e no rollback. `BegItemEvent` volta a bloquear held sticky e `despacharAninhados` recebe a fase (`meta.fase`) e não o objeto `meta`.
- Hooks são disparados explicitamente (`onEquip`, `onRefresh`, `modifyDamage`, `afterHit`, `afterAction`). `onTurnEnd` existe na API, mas nenhum held do catálogo local usa `OnTurnEnds`, então não há integração de turno nesta versão.
- O motor não reproduz `IteratePassives` do RogueEssence; itens fora do MVP não recebem paridade automática.
- `held_leftovers.json` não existe no PMDO 0.8.x local; nenhum "Leftovers" foi inventado.
- Sem UI, aquisição, loja, drop ou economia: a validação é headless/programática.

## 10. Próximo passo

Definir com o dono do jogo onde/como os helds aparecem na UI e como o jogador os adquire e troca. O backend já expõe `HeldSystem` para consumo por esses fluxos, sem exigir mudança de formato de save.
