# Relatorio Completo de Validacao e Lacunas: PMDO vs POMD IDLE

- **Data da auditoria inicial:** 2026-12-06
- **Ultima atualizacao:** 2026-12-06 (pos fechamento do bloco P0, Intrinsics P1 e Terrenos/Mobility P1)
- **Paridade estimada atual:** ~70% no nucleo de gameplay de dungeon / ~49% no PMDO completo 1:1
- **Fontes canonicas inspecionadas (leitura completa):**
  - `third_party/PMDC/PMDC/` (Data: 5, Dev: 22, Dungeon: 75, LevelGen: 67 arquivos C#)
  - `third_party/PMDC/RogueEssence/RogueEssence/` (Content: 70, Data: 38, Dev: 40, Dungeon: 90, Ground: 41, LevelGen: 89, Lua: 35, Menu: 167, Network: 8, Scene: 8 arquivos C#)
  - `third_party/PMDC/RogueEssence/RogueEssence.Editor.Avalonia/` (323 arquivos) e `WaypointServer/` (6 arquivos)
  - `third_party/PMDODump/` (`DataGenerator`, `DataAsset`, `Scripts`)
  - `third_party/PMDOSetup/PMDO/` (`Data/` com 22 subpastas, `Content/`, `Base/GFXParams.xml`, `Strings/`)
- **Projeto auditado:** `f:\POMD IDLE\` (`src/`, `data/`, `assets/`, `SpriteCollab/`, `jogo.html`, `wiki.html`)
- **Metodo:** Contagem programatica e leitura direta do codigo-fonte C#/JSON/Lua do PMDO comparados ao codigo real em execucao do POMD IDLE (nao baseado em roadmaps antigos).

---

## 1. Resumo Executivo e Painel Geral de Paridade

| Area / Subsistema | Referencia Canonica (PMDO v0.8.12) | Estado Atual (POMD IDLE) | Status Geral |
|---|---|---|---|
| Monstros (Dados vs Sprites/Formas) | 1011 JSONs (909 released, 1428 formas, genero, 3 skins) | 909 em `data/`; 386 sprites (Gen 1-3); apenas Forma 0; sem genero/skin | Parcial |
| Evolucao (`PromoteBranch`) | 454 especies, 493 ramos (29 ramificadas), 26 condicoes ativas | 482 ramos multiplos em `EVOLUCOES_RAMOS_PMDO` + promocao real (stats/tipos/intrinsic/learnset/sprites); faltam 24 condicoes extras | Medio-Alto |
| Skills (Dados, Hitbox e Eventos) | 883 JSONs (643 released), 8 `CombatAction`, 135 `BattleEvent` em skills | 883/883 em `data/`; 8 `CombatAction`; 135/135 eventos mapeados (`DamageRecoilEvent` e `CrossCategory` ativos; parte NOOP/parcial) | Alto (com ressalvas) |
| Pipeline `BattleEvent` Global | 434 classes C# (372 usadas em todo `Data/`) | 148+ classes C# registradas; eventos de `Data/Item`, `Data/Status` e `Data/MapStatus` ainda parciais | Parcial |
| Itens (Catalogo vs Runtime) | 2452 JSONs (1999 released: 427 normais + 1572 `xcl_*`) | 2000 catalogados; `seed_reviver`/`seed_joy`/`seed_golden` corrigidos; `xcl_*` 0%; 46/74 `held_*` MVP; `machine_*`/`box_*`/`lost_*` pendentes | Parcial |
| Intrinsics (Habilidades) | 298 JSONs (240 released) + 36 `ProximityEvent` | 298/298 em `data/`; 1010 especies (Gen 1-9) + `SKILL_STATES_PMDO`; motor data-driven + auras `ProximityEvent` ativos (~88%); faltam trocas de forma em batalha | Alto |
| Status de Personagem | 144 JSONs (144 released) | Multi-status simultaneo (`statusMajor` + `statusSecundarios`); 80 cobertos; 63 ausentes | Medio-Alto |
| MapStatus e Climas | 44 JSONs (41 released), multiplos simultaneos | Dicionario multi-status (`this.ativos = new Map()`) + `gravity`/`magic_room`/`wonder_room`/`fog`; 30 ausentes e `trick_room` parcial | Medio |
| Armadilhas e EffectTiles (`Data/Tile`) | 58 JSONs (29 traps/wonder + 29 tiles estruturais) | 24/29 traps funcionais; maioria dos 29 tiles estruturais ausente ou stub | Medio |
| Terrenos e Mobilidade (`Data/Terrain`) | 9 terrenos, flags `Mobility`, `LandedOnTiles`, `ItemLand` | 9/9 terrenos com renderizacao pixel-art + minimapa, bitmask `Mobility`, `LandedOnTiles`, `BlockDiagonal` em projeteis/movimento e `ItemLand`/`ItemDraw`/`ItemAllow` ativos | Alto |
| Combate (Dano, EXP, Fome, Regen) | Formulas de `Universal.json` + `DirectDamageBattleEvent.cs` | Dano base, critico, EXP relativo, Fome (`80/1000`), Starvation (`-6%`) e Reviver alinhados; falta gatilho de `Struggle` por bloqueio e `Liquid Ooze` no drain | Alto |
| Geracao de Dungeons (`LevelGen`) | 50 zonas, 150 segmentos, 122 `.rsmap`, 84 `GenSteps`, 20 `RoomGen` | 28 zonas expostas; 0 multi-segmentos; 0 `.rsmap`; ~18 `GenSteps` parciais; sem `TerrainSpawnStep` | Baixo-Medio |
| Inteligencia Artificial (`Data/AI`) | 37 taticas, 23 arquivos `AIPlan`, 6 taticas `Assignable` | 37/37 taticas, `FindItemPlan` e `BossPlan`+`MobSpawnMovesOff` corrigidos; faltam `ScriptPlan` real e `Guests` | Muito Alto |
| Turnos, Equipe, Visao e TimeLimit | `TurnState` (-3..+3), `SwitchLeader`, `Push`, `Guests`, `Fov`, `TimeLimit` | Turnos, FOV e `timeLimit` (expulsao real) prontos; sem `SwitchLeader`/`Push`/`Guests`/`SeeItems`/`SeeTraps` | Medio-Alto |
| Cidade / Overworld (`Ground` e Lua) | 18 mapas `.rsground`, 326 arquivos `Script/`, 15 servicos, historia | 1 lobby + 1 tela cidade estatica com 4 NPCs (3 servicos hardcoded); 0 historia/cutscenes | Baixo |
| Menus e UI (`RogueEssence/Menu`) | 167 arquivos C# (pilha, 4 abas sumario, banco, opcoes, gamepad, logs) | 21 arquivos JS; faltam menus in-dungeon (`Make Leader`, `Status`, `MsgLog`, `Bank`, `Options`) | Medio |
| Progressao, Modos, Save e Replays | Campanha, Roguelocke, 12 Ranks, SOS/AOK, Quicksave, Replays `.rsrec` | 12/12 Ranks prontos; quadro simples de resgate; apenas 1 checkpoint de entrada de andar | Baixo-Medio |
| Audio, VFX, Emotes, Skins e i18n | 73 BGM (`LOOPSTART`), 784 SFX, 12 `SystemFX`, 9 `Emote`, 114 poses, 13 idiomas | 34 BGM (sem loop point), 449 SFX (29/39 desligados no catalogo), 5/114 poses, 171 skills sem VFX | Parcial |
| Rede, Mods e Editor | `Network/` + `WaypointServer`, Mod/Quest loader, Editor Avalonia (323 arq.) | 0% (Dev Toolkit runtime proprio em `src/debug/dev.js`) | Ausente (Fora de escopo IDLE) |

---

## 2. Bugs Criticos e Quebras Funcionais Ainda Abertos

**Nenhum bug critico aberto.** Todos os 11 problemas identificados originalmente na auditoria de 2026-12-06 foram encerrados: **10 corrigidos** (9 no bloco P0 + terrenos fisicos/visuais/Mobility/LandedOnTiles no P1) e **1 preservado como decisao do dono do jogo** (faixa `+1`/`-1` em `turnos.js`, mantendo clamp inferior `-3`).

---

## 3. Camada de Dados e Conteudo Canonico (`PMDO/Data` e Modelos C#)

### 3.1. Inventario Completo das 22 Subpastas de `third_party/PMDOSetup/PMDO/Data/`

| Subpasta PMDO | JSONs (+ idx) | Released | Dados no POMD IDLE | Runtime Atual no POMD IDLE | O que falta |
|---|---:|---:|---|---|---|
| `Monster` | 1011 (+1) | 909 (1202 formas) | 909 especies (stats/dados), 1011 (join/peso) | Apenas Gen 1-3 (386 sprites em `SpriteCollab`, `GERACOES_ATIVAS=[1,2,3]`); so Forma 0 | Sprites/portraits Gen 4-9 (523 especies released faltando sprites; 163 especies de zonas retidas); 519 formas extras (regionais, Megas, temporarias); Genero; Skin/Shiny |
| `Skill` | 883 (+1) | 643 | 883/883 em `skills_battle_data`, `skill_stats_auto`, `skills_fx`, `skills_emitter_fx`, `skills_hitbox_full` | 135/135 eventos de skill mapeados; 909 learnsets apenas `LevelSkills` Forma 0; 1010 compatibilidade TM | `TeachSkills` (1406 formas), `SharedSkills` (1105 formas), `SecretSkills`/Egg Moves (1142 formas); refinamento de handlers NOOP/parciais e VFX das 171+241 skills |
| `Item` | 2452 (+1) | 1999 | 2000 em `itensPmdo.js`, 74 `held_*`, 2438 precos, 1999 maxStack, 347 spawns | Berries/Orbs/Seeds/Wands/Gummis/Apricorns/Food/Medicine/Boost/Herb/TM amplamente ativos | 1572 `xcl_*` (0%); 28/74 `held_*` sem suporte; `machine_*` (4), `lost_*` (5), `loot_*` (11), `egg_mystery`, `key`, `box_*` com `HiddenValue` real e `evo_*` |
| `Intrinsic` | 298 (+1) | 240 | 298/298 em `gen1_intrinsics_data.js` + `SKILL_STATES_PMDO`; 1010 especies (Gen 1-9, `i1/i2/i3`) em `gen1_species_intrinsics.js` | Motor data-driven + 36 auras `ProximityEvent` ativos em `abilities.js` (~88%) | Troca de forma visual em batalha (`stance_change`, `forecast`, `disguise`, `ice_face`, `shields_down`, `zen_mode`, `schooling`), `symbiosis` e selecao de `i2`/`i3` no spawn/capsule |
| `Status` | 144 (+1) | 144 | 65 em `skill_statuses.json` | Multi-status (`statusMajor` + `statusSecundarios`); 80 cobertos (73 `STATUS_PMDO` + 7 `mod_*`) | 63 status ausentes de `STATUS_PMDO` (30 sem qualquer mencao em `src/`) |
| `MapStatus` | 44 (+1) | 41 | Carregado via `zone_spawns`/`zone_floor_plan` | Dicionario multi-status (`this.ativos = new Map()`); `gravity`, `magic_room`, `wonder_room`, `fog` ativos | 30 `MapStatus` ausentes; inversao de turno de `trick_room` |
| `Zone` | 50 (+1) | 31 | 50/50 em `zone_spawns`, `zone_floor_plan`, `zone_traps`, `terrenos_zone` | 28 zonas no `ZoneLoader` (27 released + 1 unreleased); apenas segmento 0 | 4 zonas released faltantes (`guildmaster_island`, `guildmaster_trail`, `the_neverending_tale`, `training_maze`); 24 zonas multi-segmento (150 segmentos); 8 restricoes de zona |
| `Map` | 122 `.rsmap` | 122 | Nenhum importado | 0/122 carregados em runtime | Carregador de `.rsmap` para 39 `boss_*`, 27 `room_*`, 16 `end_*`, 15 `pattern_*`, 12 camps/hubs, 6 `special_*`, 3 `secret_*` |
| `Ground` | 18 `.rsground` | 18 | Nenhum importado | Substituido por lobby + tela cidade estatica | 18 mapas caminhaveis de hub/camp/story e sistema de entidades/colisao AABB |
| `Tile` | 58 (+1) | 52 | 30 armadilhas em `traps_data.json` | 24 armadilhas + escada simples + loja + stubs de vault/evo | 21 tiles ausentes (`stairs_back_*`, `stairs_exit_*`, `stairs_secret_*`, `chest_*`, `sign`, `tile_boss`, `tile_rescue`, `tile_fairy_ring`, `tile_updraft`, `tile_reset`, `tile_compass`, etc.) e 5 traps vazias (`trap_pitfall`, `trap_pokemon`, etc.) |
| `Terrain` | 9 (+1) | 9 | `terrenos_zone.json` | 9/9 com render, minimapa, `Mobility`, `BlockDiagonal`, `LandedOnTiles` e `ItemLand`/`ItemAllow`/`ItemDraw` | Texturas de autotile por tema (`MapDictTextureStep`) em vez de pixel-art procedural |
| `AI` | 37 (+1) | 37 | Embutido em `pokemonai.js` / `aiFlags.js` | 37/37 taticas + 24/24 classes `BasePlan` (`FindItemPlan` e `BossPlan`+`MobSpawnMovesOff` ativos) | `ScriptPlan` real e suporte a `Guests` |
| `Element` | 19 (+1) | 19 | `SkillData.js` / `combate.js` | 19/19 completos | Completo |
| `Emote` | 9 (+1) | 9 | Nenhum | 1 (`question`) citado | 8 emotes + renderizador de balao sobre a cabeca (`angry`, `exclaim`, `glowing`, `happy`, `notice`, `shock`, `sweatdrop`, `sweating`) |
| `GrowthGroup` | 6 (+1) | 6 | `growth_tables_data.js` | 6/6 completos | Completo |
| `Rank` | 12 (+1) | 12 | `ranksPmdo.js` | 12/12 completos em `rankSystem.js` | Completo |
| `SkillGroup` | 15 (+1) | 15 | Nenhum | 0/15 | 15 Egg Groups (`amorphous`, `bug`, `ditto`, `dragon`, `fairy`, `field`, `flying`, `grass`, `humanlike`, `mineral`, `monster`, `undiscovered`, `water_1`, `water_2`, `water_3`) |
| `Skin` | 3 (+1) | 3 | Nenhum | 0/3 (apenas flag parcial em minimap/apricorn) | `normal`, `shiny`, `shiny_square` em entidades, spawns (`ALT_COLOR_ODDS`), paletas/sprites e stats |
| `SystemFX` | 12 | 12 | Parcial via `effectManager.js` | Ad-hoc | Carregamento unificado dos 12 `SystemFX` (`Element`, `Heal`, `Intrinsic`, `ItemLost`, `Jump`, `Knockback`, `LoseCharge`, `NoCharge`, `RestoreCharge`, `SendHome`, `Throw`, `Warp`) |
| `AutoTile` | 473 (+1) | 0 (flag) | 28 temas em `zone_floor_themes.json` | 26 mascaras parede + 13 chao | 22 mascaras raras de `AutoTileAdjacent`, autotiling de agua/lava/pit/grass (`MapDictTextureStep`) |
| `Misc` | 3 | 3 | Nenhum | 0/3 | `MonsterFeature.json` (arvore de familias/estagios evolutivos), `Rarity.json` (raridade de exclusivos), `Index.json` |
| `Script` | 326 arq. | 314 `origin/` | Nenhum | 0% (sem VM Lua) | Motor de eventos/historia/servicos equivalente ou portado para JS |
| Raiz `Data\` | `StartParams.xml`, `Universal.json` | 2 | Regras globais hardcoded em `src/` | Parcial | Pipeline unificado de `UniversalActiveEffect` (18 hooks globais + 5 `UniversalState`) |

### 3.2. Modelos de Dados C# (`PMDC/Data` e `RogueEssence/Data`) Ausentes no POMD IDLE

- **Identidade completa de monstro (`MonsterID` + `MonsterFormData`):** hoje o projeto identifica monstros apenas por especie (Forma 0). Faltam `Form` (519 formas extras), `Skin` (`normal`/`shiny`/`shiny_square`), `Gender` (`Male`/`Female`/`Genderless` + pesos por forma), escolha/sorteio de `Intrinsic2`/`Intrinsic3` no spawn e `Temporary` (formas de batalha/Megas).
- **Evolucao multi-condicional (`PromoteBranch` — 31 classes `PromoteDetail`, 26 ativas):** os ramos multiplos (`EVOLUCOES_RAMOS_PMDO`) e a promocao real ja foram implementados para `nivel` e `item`. Faltam as 24 condicoes extras do PMDO: `EvoForm`, `EvoSetForm`, `EvoFriendship`, `EvoMove`, `EvoGender`, `EvoPartner`, `EvoLocation`, `EvoStats`, `EvoWalk`, `EvoWeather`, `EvoMoveUse`, `EvoHunger`, `EvoStatBoost`, `EvoCrits`, `EvoFormCream`, `EvoFormDusk`, `EvoFormLocOrigin`, `EvoFormScroll`, `EvoMoveElement`, `EvoMoney`, `EvoPartnerElement`, `EvoRescue`, `EvoShed`, `EvoTookDamage`.
- **Itens Exclusivos e `BagEffect` (`ExclusiveState`, `FamilyState`, `MaterialState`, `MonsterFeatureData`, `RarityData`):** 1572 itens `xcl_*` released (78,6% do catalogo de itens do PMDO) nao possuem efeito passivo na bolsa, checagem de familia evolutiva nem sistema de raridade/troca canonica.
- **Passivas de Proximidade (`ProximityPassive` / `ProximityData`):** ja implementadas para **Intrinsics** em `abilities.js` (`ProximityEvent`). Ainda faltam para itens, status e `MapStatus` que emitem auras por raio.
- **Restricoes de Zona (`ZoneData` / `ZoneRestriction`):** nenhuma das 8 restricoes canonicas e lida ou aplicada em runtime: `Rogue` (47 zonas), `TeamSize` (22), `BagRestrict` (21), `LevelCap` (20), `KeepTreasure` (19), `ExpPercent` (19), `MoneyRestrict` (11), `KeepSkills` (4).
- **Meta-estruturas de Jogo:** `GameProgress` / `RogueProgress` / `DungeonStakes`, `TimeOfDay`, `Rescue` (`SOSMail` / `AOKMail`), `ReplayData` (gravacao/reproducao deterministica) e `RecordHeaderData` (Hall of Fame persistente).

---

## 4. Combate, BattleEvents, Skills, Status, Intrinsics, Terrenos, Armadilhas e Itens

### 4.1. Acoes de Combate (`CharAction` / `Hitbox` / `ExplosionData`)

Todas as 8 subclasses de `CombatAction` (`AttackAction`, `AreaAction`, `ProjectileAction`, `DashAction`, `SelfAction`, `ThrowAction`, `OffsetAction`, `WaveMotionAction`) existem em `src/combat/CombatAction.js` e `src/combat/attackArea.js`. Lacunas verificadas:

- **`SelfAction` (`attackArea.js:488`):** retorna `[atacante]` incondicionalmente mesmo quando `TargetAlignments` exclui `Self` (ex.: `TA=0` ou `TA=2` so aliados).
- **`Boomerang` (`attackArea.js:692-695`):** faz deduplicacao por `Set`, impedindo o duplo acerto (ida + volta) do `CircleSweepHitbox`.
- **`WaveMotionAction` (`attackArea.js:431-451`):** `Linger` nao persiste no tempo; e no modo `Wide`, expande laterais apenas em torno de alvos ja atingidos na linha central, errando inimigos na faixa lateral quando nao ha alvo exatamente naquela coordenada central.
- **`ExplosionData.AreaLimit` (`attackArea.js:956`):** interpreta `areaLimit` como numero maximo de tiles (`slice(0, exp.areaLimit)`) em vez de enum de forma (`Full`/`Cone`/`Cross`/`Sides`).
- **`HitOffset` (`CombatAction.js:57`):** fixo em `{ x: 0, y: 0 }`, nao propaga `HitOffset` da ficha.
- **Modificadores dinamicos de Hitbox (`HitboxModBattleEvent.cs`):** `PierceEvent`, `NoPierceEvent`, `GapProberEvent`, `NontraitorEvent`, `SpreadProjectileEvent`, `MakeWideEvent`, `AddRangeEvent`, `ElementAddRangeEvent`, `WeatherAddRangeEvent`, `CategoryAddRangeEvent` nao alteram o `HitboxAction` antes do disparo.
- **Bloqueio diagonal de projetil (`ShotBlocked`):** usa `dungeon.isChao()` em vez de `TerrainData.BlockDiagonal` (so `wall` e `unbreakable` devem bloquear quina diagonal; agua, lava e abismo nao bloqueiam).

### 4.2. Pipeline de `BattleEvent` e `UniversalEvent`

- O PMDC define **434 classes** em `PMDC/Dungeon/GameEffects/BattleEvent/` (423 concretas, 11 abstratas), alem de **161 `SingleCharEvent`**, **59 `StatusGivenEvent`**, **44 `RefreshEvent`**, **18 `ElementEffectEvent`**, **17 `MapStatusGivenEvent`**, **63 `ContextState`** e **26 `CharState`**.
- Dos **372 `BattleEvent` unicos efetivamente usados nos JSONs de `Data/`**, `battleEventDispatcher.js` + `battleEventHandlers.js` cobrem **146** (com ~21 em `NOOP_TYPES_SKIPPED` e ~25 aproximacoes/noops parciais) e **226 nao possuem handler**:
  - `Data/Skill`: 135/135 mapeados (com ~25 parciais/NOOP).
  - `Data/Item`: 47/150 mapeados (103 sem handler).
  - `Data/Intrinsic`: 34/121 mapeados (87 sem handler).
  - `Data/Status`: 16/76 mapeados (60 sem handler).
  - `Data/MapStatus`: 3/10 mapeados (7 sem handler).
  - `Data/Tile`: 16/22 mapeados (6 tratados no switch local de `trapEngine.js`).
- **Grupos inteiros de `BattleEvent` ausentes no dispatcher:**
  - `BystanderBattleEvent.cs` (0/12): `SnatchEvent`, `DampEvent`, `DrawAttackEvent`, `PassAttackEvent`, `CoverAttackEvent`, `SupportAbilityEvent`, `FollowUpEvent`, `FetchEvent`, `IsolateElementEvent`, etc.
  - `UtilityBattleEvent.cs` (0/19): `KeyUnlockEvent`, `FormChoiceEvent`, `SwitchFormEvent`, `LinkBoxEvent`, `AbilityCapsuleEvent`, `StorageBoxEvent`, `AssemblyBoxEvent`, etc.
  - `ShareBattleEvent.cs` (0/10): compartilhamento de equipamentos/exclusivos na equipe.
  - `StatusStateBattleEvent.cs` (0/8), `ProgressionBattleEvent.cs` (0/6), `RecruitmentBattleEvent.cs` (0/9 no dispatcher), `CounterBattleEvent.cs` (0/6 no dispatcher), `EndureBattleEvent.cs` (0/3 no dispatcher).
  - Lacunas criticas em arquivos parciais: `DamageRecoilEvent` (Double-Edge, Brave Bird, Flare Blitz, Volt Tackle, Wood Hammer, Head Smash), `FamilyBattleEvent` (1413 ocorrencias em `Data/Item`), `SheerForceEvent`, `BoostAdditionalEvent`, `MultiScaleEvent`, `AdaptabilityEvent`, `TechnicianEvent`, `WonderGuardEvent`, `TelepathyEvent`, `WideGuardEvent`, `TrawlEvent`, `TrickItemEvent`, `MugItemEvent`, `ItemizerEvent`, `GrudgeEvent`, `PressureEvent`, `ReviveAllEvent`, `ConversionEvent`, `Conversion2Event`, `DevolveEvent`, `StanceChangeEvent`.
- **Arquitetura:** o dispatcher hoje e chamado apenas por `SkillLogic.js` e parcialmente por `HeldSystem`, sem unificar `UniversalEvent`, `Intrinsic`, `Status`, `MapStatus` e `Item`.

### 4.3. Calculo de Dano, Stats, EXP, Fome, Regen e Move Linking

- **O que ainda falta no combate:**
  - `DrainDamageState` (`Liquid Ooze` invertendo drenagem de HP em dano ao atacante nos golpes de dreno).
  - Gatilho de `Struggle` (`id 165`) quando bloqueado por `Encore`/`MoveLock`/`Taunt` sem golpe valido.
- **Confirmacao canonica (nao e lacuna):** o PMDO **NAO possui Move Linking** (verificado em `UtilityBattleEvent.cs:383` e `SlotSkill.cs`); `LinkBoxEvent` no PMDO abre apenas reaprendizado/exclusao de golpes.

### 4.4. Status (144) e MapStatus (44)

- **Status (`Data/Status`):**
  - Multi-status simultaneo (`statusMajor` + `statusSecundarios`) ja implementado.
  - **63 Status ainda ausentes de `STATUS_PMDO` (30 sem qualquer mencao em `src/`):**
    - Dano/prisao individuais: `fire_spin`, `whirlpool`, `sand_tomb`, `infestation`, `magma_storm`, `cursed`, `perish_song`, `salt_cure`.
    - Cura/suporte/modificadores: `aqua_ring`, `wish`, `regeneration`, `heal_block`, `lucky_chant`, `magnet_rise`, `miracle_eye`, `telekinesis`, `charge`, `power_charged`, `mental_charged`, `stat_charged`, `type_boosted`, `type_protected`, `status_protection`, `weakness_drain`, `recruit_boost`, `slip`, `mod_range`.
    - Interacao/bloqueio/forma: `in_love`, `snatch`, `rage_powder`, `embargo`, `torment`, `powder`, `electrified`, `fairy_lock`, `sky_drop_user`, `sky_drop_target`, `friendly_fire`, `veiled`, `shopkeeper`, `transformed`, `illusion`, `conversion`, `conversion_2`, `belch`, `cud_chew`, `cooldown`.
    - Rastreamento interno (`Universal.json`): `last_used_move`, `last_used_move_slot`, `last_ally_move`, `last_move_hit_by_other`, `times_move_used`, `missed_all_last_turn`, `was_hurt_last_turn`, `was_hurt_since_attack`, `crits_landed`, `attack_response`.
- **MapStatus (`Data/MapStatus`):**
  - Dicionario multi-status (`this.ativos = new Map()`) e efeitos de `gravity`, `magic_room`, `wonder_room` e `fog` ja implementados.
  - **Ainda faltam:** os **30 `MapStatus` ausentes** (`clear`, `snow`, `blizzard`, `cloudy`, `clouds_overhead`, `diamond_dust`, `harsh_sun`, `heavy_rain`, `wind`, `dark`, `move_ban`, `mysterious_distortion`, `mysterious_force`, `mercy_revive`, `somethings_stirring`, `foe_fov`, `items_sniffed`, `map_surveyed`, `stairs_sensed`, `default_mapstatus`, `default_weather`, `intrusion_check`, `map_clear_check`, `monster_mansion`, `outlaw_clear_check`, `rescued`, `shopping`, `shop_security`, `thief` com regras completas) e a inversao real de ordem/velocidade de `trick_room`.

### 4.5. Intrinsics / Habilidades (298 habilidades / 240 released)

- Catalogo completo (298 intrinsics + 1010 especies + `SKILL_STATES_PMDO`) e motor data-driven com auras `ProximityEvent` ja implementados (~88% de paridade).
- **O que ainda falta em Intrinsics:**
  - Trocas de forma visual em batalha/clima: `stance_change`, `forecast`, `flower_gift` (troca de forma Cherrim), `disguise`, `ice_face`, `shields_down`, `zen_mode`, `schooling`, `hunger_switch`, `zero_to_hero`, `imposter`/`illusion` visual.
  - Sorteio/alternancia de `Intrinsic2` e `Intrinsic3` (Hidden Ability) em spawns e uso da `machine_ability_capsule`.
  - Casos especiais restantes: `symbiosis`, `dancer`, `receiver`/`power_of_alchemy` completo, `magic_bounce` refletindo golpe de status completo, `lightning_rod`/`storm_drain` redirecionando ataques de aliados no raio (`DrawAttackEvent`), e `skill_link` forcando maximo de hits em multi-hit.

### 4.6. Armadilhas, Tiles Especiais (`Data/Tile`: 58) e Terrenos (`Data/Terrain`: 9)

- **Armadilhas (29 tiles `StepType=3`):**
  - 24 funcionais em `trapEngine.js`, com ajustes pendentes: `trap_stealth_rock` usa tabela 0.5/2.0/4.0 em vez de 1.5/2.25 do PMDO; `trap_spikes`/`trap_toxic_spikes` nao checam imunidade aera (Flying/Levitate) nem absorcao de Toxic Spikes por tipo Poison.
  - 5 vazias/ausentes: `trap_pitfall` (derruba de andar), `trap_pokemon` (transforma itens da sala em inimigos), `trap_discord`, `trap_emera_crush`, `trap_emera_swap`.
- **Tiles estruturais/especiais (29 tiles):**
  - `tile_evo` e apenas mensagem de log (nao abre promocao/evolucao).
  - `tile_boss` (Mirage Tile) nao existe como tile interativo.
  - **19 tiles totalmente ausentes:** `stairs_back_down`, `stairs_back_up`, `stairs_exit_down`, `stairs_exit_up`, `stairs_secret_down`, `stairs_secret_up`, `chest_full`, `chest_empty`, `sealed_guild`, `sign`, `area_script`, `tile_compass`, `tile_cradle`, `tile_fairy_ring`, `tile_updraft`, `tile_mystery`, `tile_rescue`, `tile_reset`, `tile_switch_sync`, `tile_training`.
- **Terrenos (9) e Mobilidade:** implementados (`Mobility`, `BlockDiagonal`, `LandedOnTiles`, `ItemLand`/`ItemAllow`/`ItemDraw` e renderizacao no mapa/minimapa). Resta apenas substituir o desenho procedural por texturas de autotile especificas por tema (`MapDictTextureStep`) no futuro.

### 4.7. Itens em Combate e Held Items

- **Exclusive Items (`xcl_*`):** 1572 itens released (1988 totais) com **0% de efeito** (`BagEffect`, `FamilyBattleEvent`, `ShareEquip*Event`).
- **Held Items (`held_*` — 74 no PMDO):** **28/74 com `mvpSupport: false`** (`held_big_root`, `held_binding_band`, `held_cover_band`, `held_defense_scarf`, `held_fickle_lens`, `held_friend_bow`, `held_goggle_specs`, `held_golden_mask`, `held_grip_claw`, `held_heal_ribbon`, `held_iron_ball`, `held_metronome`, `held_mobile_scarf`, `held_pass_scarf`, `held_pierce_band`, `held_power_band`, `held_reunion_cape`, `held_ring_target`, `held_scope_lens`, `held_shed_shell`, `held_special_band`, `held_trap_scarf`, `held_twist_band`, `held_warp_scarf`, `held_weather_rock`, `held_wide_lens`, `held_x_ray_specs`, `held_zinc_band`). `HeldSystem.FASE_HOOK` ainda nao inclui `BeforeStatusAdds`, `TargetElementEffects`, `RestoreHPs`/`ModifyHPs`, `OnRefresh` de visao/mobilidade, recrutamento ou alcance/pierce.
- **Ammo / Arremesso (`ammo_*` — 9):** `itensChao.js:2704-2870` trata todos uniformemente (linha reta, Power 50), sem `ArcThrow` (`ammo_geo_pebble`, `ammo_gravelerock`, `ammo_rare_fossil`), sem explosao 3x3 (`ammo_gravelerock`, `ammo_rare_fossil`), sem `PierceEvent` nativo (`ammo_silver_spike`, `ammo_golden_thorn`), sem `Power=70` + critico (`ammo_iron_thorn`), sem `BestCategoryEvent` + `DamageMoneyEvent` (`ammo_golden_thorn`) e sem queda no chao quando `BreakOnThrow=false`.
- **Outras familias incompletas:**
  - `machine_*` (4): `machine_assembly_box`, `machine_recall_box`, `machine_storage_box`, `machine_ability_capsule` bloqueadas como stub.
  - `wand_*`: faltam 3 (`wand_infatuation`, `wand_stayaway`, `wand_surround`).
  - `berry_*`: `berry_enigma` e `berry_sitrus` aplicam status ausentes (`weakness_drain`, `regeneration`); 12 berries fora do mapa de efeitos.
  - `box_*` (6): na dungeon sorteia item aleatorio imediato em vez de guardar `HiddenValue` para avaliacao na cidade; 0 spawns em `item_spawns.json`.
  - `loot_*` (11 released): sem efeitos canonicos (`loot_music_box`, `loot_secret_slab`, `loot_gracidea`, `loot_prison_bottle`, `loot_griseous_orb`, `loot_meteorite`).
  - `lost_*` (5) e `egg_mystery` (1): 0% implementados (sem chocagem de ovos nem entregas de item perdido).
  - `boost_*` (7): falta checagem do teto canonico `MAX_STAT_BOOST = 256`.

---

## 5. Geracao de Dungeons (`LevelGen` / `ZoneSteps`), IA e Sistema de Turnos / Visao

### 5.1. Geração de Dungeons (`PMDC/LevelGen` + `RogueEssence/LevelGen`)

- **Multiplos segmentos e multiplas saidas:** 24 das 50 zonas (22 das 31 released) possuem multiplos segmentos (150 segmentos no total, chegando a 32 em `uncharted_waters`). Hoje todo o motor trava em `segmentIndex = 0` e gera apenas 1 escada por andar (`stairs_go_up` ou `stairs_go_down`), sem bifurcacoes, caminhos secretos, rest stops ou pos-boss.
- **Mapas fixos `.rsmap` (`LoadGen`, `RoomGenLoadBoss`, `RoomGenLoadMap`, `RoomGenLoadEvo`):** 0 dos **122 arquivos `.rsmap`** sao carregados em runtime (39 arenas `boss_*`, 27 salas `room_*`, 16 fins `end_*`, 15 padroes `pattern_*`, 12 camps/hubs, 6 `special_*`, 3 `secret_*`). `LoadGen` (48 ocorrencias em 26 zonas) e `StairsFloorGen` (14) caem em geracao procedural comum.
- **`FloorGen`, `PathGen` e `RoomGen`:**
  - `GridFloorGen` nao executa `CombineGridRoomStep` (307), `SetGridDefaultsStep` (194), `SetGridPlanComponentStep`/`InnerComponent` (48), `SetGridSpecialRoomStep` (3) nem mapas toroidais (`Wrap`).
  - `RoomFloorGen` ignora `AddConnectedRooms*`/`AddDisconnectedRooms*` (76), `AddLargeRoomStep` (10), `ResizeFloorStep` (35), `ClampFloorStep` (70).
  - Dos 20 `RoomGen` das zonas, 10 sao aproximados (`Square`, `Cross`, `Plus`, `Round`, `Diamond`, `Triangle`, `Bump`, `Blocked`, `Cave`, `Oasis`) e 10 faltam ou perdem a geometria real (`RoomGenAngledHall` sem `ColumnHallBrush`/bordas, `RoomGenLoadBoss`, `RoomGenLoadMap`, `RoomGenLoadEvo`, `RoomGenEvo`, `RoomGenGuardedCave`, `RoomGenDefault`, `RoomGenWaterRing`, `RoomGenSpecific`, `RoomGenLoadMapBordered`).
- **`GenSteps` e `ZoneSteps` ausentes (das 84 classes usadas nas 50 zonas, ~18 tem consumo parcial):**
  - **Itens enterrados em paredes (`TerrainSpawnStep`):** 329 ocorrencias (290 com filtro de parede em 15+ zonas) — **0% implementado**.
  - **Baus (`ChestStep`: 17) e Trilhas de dinheiro (`MoneyTrailSpawnStep`: 4):** ausentes.
  - **Detours de Vault (`KeyDetourStep`, `SwitchDetourStep`, `DetourStep`):** ausentes — uma `KeySealStep` tranca a sala, mas nunca gera a chave no andar.
  - **Selos faltantes:** `TerrainSealStep` (3) e `BossSealStep` (13 — trancar arena de boss e abrir apos derrota).
  - **Monster Houses (`src/world/monsterHouse.js`):** faltam `MonsterMansionStep` (andar inteiro + `RevealAllEvent` + `monster_mansion`), chance `ALT_COLOR_ODDS = 32` de shiny, suporte a mais de 1 casa por andar, queda do teto (`MonsterHouseMapEvent`), armadilhas da Monster House e `MonsterHallStep` real em corredor.
  - **Lojas na Dungeon (`src/world/shopSystem.js`):** ignora `ItemThemes` do `ShopStep`; guardas sao hardcoded como `Kecleon` no nivel do andar atual em vez de `ShopStep.Mobs` (policia Kecleon nivel 100/skills); roubo nao detecta comer/usar/equipar/arremessar/destruir no tapete, teleporte (`Escape Orb`/`Trawl Orb`/`Warp`) ou ataque ao lojista.
  - **Spawners e `MobSpawnExtra` (19 tipos):** apenas `MobSpawnWeak`, `MobSpawnUnrecruitable`, `MobSpawnItem` e `MobSpawnLevelScale` tem efeito. Faltam `MobSpawnMovesOff` (3990!), `MobSpawnStatus` (159 — nascer dormindo/status), `MobSpawnBoost`/`MobSpawnScaledBoost` (208 — HP/stats de chefes), `MobSpawnInv` (142), `MobSpawnInteractable` (44), `MobSpawnDiscriminator` (26 — shiny/forma/genero), `MobSpawnLuaTable` (26), `MobSpawnExcl*` (10), `MobSpawnFoeConflict` (1), alem de `MultiTeamSpawner` (times de inimigos) e spawners posicionais (`PlaceTerrainMobsStep`, `PlaceNoLocMobsStep`, `PlaceDisconnectedMobsStep`, `PlaceRadiusMobsStep`).
  - **Scripts e pos-processamento:** `SaveVarsZoneStep` (73), `ScriptZoneStep` (7), `ScriptGenStep` (68), `MapEffectStep` (320), `AddTunnelStep` (124), `DropDiagonalBlockStep` (1013), `EraseIsolatedStep` (823), `PatternTerrainStep` lendo `pattern_*.rsmap` (hoje desenha cruz fixa de 5 tiles), e 22 mascaras raras de `AutoTileAdjacent` + `MapDictTextureStep` (319) para terrenos secundarios.

### 5.2. Inteligencia Artificial (`PMDC/Dungeon/AI` e `Data/AI`)

- **O que ja esta pronto:** 37/37 taticas canonicas, 24/24 classes `BasePlan`, 6/6 taticas `Assignable`, flags `IQ` por plano, `AttackChoice` 0-4, `PositionChoice` 0-2, `OrganizeAIMovement`, `BlockLight` no `StalkerPlan`, `AIItensCanonicos`, `FindItemPlan` corrigido, `BossPlan`+`MobSpawnMovesOff` conectados e `mapStatus` multi-slot preservando `thief`.
- **O que ainda falta na IA:**
  1. `ScriptPlan` ligado a eventos/scripts reais (hoje e apenas stub buscando `window.PMDO_AI_SCRIPTS`).
  2. Suporte de IA e protecao para **`Guests`** (acompanhantes de missao com `FoeConflict`).

### 5.3. Turnos, Equipe, Visao (`Fov.cs`) e Fluxo de Andar

- **Turnos (`TurnState.cs` vs `src/turns/turnos.js`):**
  - Alinhar velocidades `+1` e `-1` com `TurnState.cs` (ou registrar formalmente se for desvio intencional), ajustar faixa de clamp (`-3..+3` vs `-6..+3`), e suportar ordenacao por `MapTeams` quando times multi-membro existirem.
- **Acoes de Equipe na Dungeon:**
  - **Troca de Lider na dungeon (`SwitchLeader` / `DSceneZone.MakeLeader` / `AdjustLeaderSwap` / `Map.NoSwitching`):** ausente (hoje so existe fora da dungeon).
  - **Empurrar aliado (`Push`):** ausente (apenas troca de lugar `Swap` existe).
  - **`Guests` (convidados de missao/historia alem dos 4 slots):** ausente.
- **Visao / FOV (`Fov.cs` vs `src/world/visao.js`):**
  - **`SeeItems` / `SeeAllItems`:** ausente (nenhum item/status/mapStatus revela itens fora da visao).
  - **`SeeTraps` / `SeeAllTraps`:** ausente (`held_goggle_specs`, `seed_eyedrop`, `SeeTrapsEvent`).
  - **Iluminacao analogica (`Fov.CalculateAnalogFOV`):** ausente (hoje shadowcasting binario uniforme).
  - **`Map.DiscoveryState` (`None`, `Hinted`, `Traversed`):** ausente (diferenca entre mapa mapeado por orb e tiles realmente visitados).

---

## 6. Cidade / Overworld (`Ground`), Scripts Lua, Menus / UI e Progressao

### 6.1. Overworld (`Data/Ground` — 18 mapas) e Servicos de Cidade (`Data/Script` — 326 arquivos)

O PMDO possui **18 mapas de overworld** caminhaveis com fisica AABB, NPCs, cutscenes e 39 scripts de zona:
- **Hubs e distritos:** `base_camp`, `base_camp_2`, `post_office`, `luminous_spring`, `guild_path`, `guild_hut`.
- **Acampamentos de campanha (5):** `forest_camp`, `cliff_camp`, `canyon_camp`, `rest_stop`, `final_stop`.
- **Salas de chefe / fim de campanha (5):** `guildmaster_summit`, `end_ambush_forest`, `end_moonlit_temple`, `end_treacherous_mountain`, `garden_end`.
- **Extras/Dev (2):** `dev_room`, `test_grounds`.

**Lacunas nos servicos de cidade atuais (`src/ui/cidadeModo.js`, `cidadeEstado.js`, `cidadeRegras.js`, `kecleonCidade.js`, `menuBau.js`, `organizacaoEquipe.js`):**
- **Banco de Ouro (`BankMenu`):** backend pronto em `storageSystem.js` (`window.bank` + `movimentarBanco`), mas **sem interface em `menuBau.js`**.
- **Tutor / Relembrar / Esquecer (Blaziken):** hoje so tem "Tutorar" restrito a **3 familias hardcoded** (`Charmander`, `Eevee`, `Rattata`). Faltam `SkillRecallMenu` (relembrar por Poke), `SkillForgetMenu` (esquecer), cobertura real de todas as especies via dados e `IntrinsicRecall`/`IntrinsicForget`.
- **Avaliacao de Caixas (Voltorb):** hoje usa 2 `box_deluxe` hardcoded em `cidadeEstado.js`, desconectadas de caixas dropadas em dungeon com `HiddenValue`.
- **Loja de Trocas (Sableye Swap Shop):** apenas **3 receitas fixas** hardcoded vs catalogo dinamico de `xcl_*` por familia/elemento desbloqueado (`SV.unlocked_trades`).
- **Evolucao (Luminous Spring):** falta efetivar a transformacao completa (especie, stats, tipos, sprite, portrait, learnset, multiplos ramos, fanfare).
- **Assembly (Formacao):** hoje limitada a `LIMITE_TOTAL_ALIADOS = 10` (no PMDO e ilimitada), sem apelidos (`NicknameMenu`) e sem passeio de recrutas no camp.
- **Servicos 100% ausentes:** Bar de Sucos (Shuckle — mistura de ingredientes + boosts), Jukebox (`MusicMenu`), Correio / Resgate / Troca (`post_office`), Avaliador da Pokedex (`NPC_DexRater`), Dojo / Tutorial guiado (Noctowl -> `training_maze`), e movimentacao livre multi-mapa no Overworld.

### 6.2. Historia, Cutscenes, Dialogos e Retratos

- **Motor de Historia / Cutscenes (`RogueEssence/Lua/` — 35 arquivos):** 0% implementado (sem coroutines de cena, dialogos ramificados, fades/cameras de cutscene ou arcos de NPCs/familia/pos-game).
- **Retratos com Emocoes (`PortraitSheet` / `GFXParams.xml`):** PMDO define **20 emocoes canonicas** (`Normal`, `Happy`, `Pain`, `Angry`, `Worried`, `Sad`, `Crying`, `Shouting`, `Teary-Eyed`, `Determined`, `Joyous`, `Inspired`, `Surprised`, `Dizzy`, `Sigh`, `Stunned`, `Special0..3`). O POMD IDLE exibe apenas `Normal.png` (ou recorte `Idle`).
- **Criacao de Equipe / Nomeacao:** faltam `TeamNameMenu` (nome da equipe), `NicknameMenu` (apelido de cada Pokemon) e selecao de genero/forma/skin/habilidade inicial.

### 6.3. Menus e UI (`RogueEssence/Menu/` — 167 arquivos vs `src/ui/` — 21 arquivos)

Principais menus ausentes ou incompletos:
- **In-dungeon (alta prioridade):**
  - `Make Leader` (troca de lider no menu `EQUIPE` dentro da dungeon) e `Send Home` / `Shift Up-Down`.
  - **Sumario de 4 abas in-dungeon** (`MemberFeaturesMenu`, `MemberStatsMenu`, `MemberInfoMenu`, `MemberLearnsetMenu` — hoje existe apenas no lobby via `gerenciadorAliados.js`, com 3 abas e sem origem/skin/genero/cadeia evolutiva).
  - **`StatusMenu`:** tela dedicada listando todos os status ativos do Pokemon + MapStatus/clima do andar com descricoes.
  - **`MsgLogMenu`:** historico completo navegavel das mensagens do andar (hoje apenas caixa fixa no HUD).
  - **`RestMenu`:** separacao entre `Suspender (Quicksave)` e `Desistir`.
  - **`TileUnderfootMenu`:** menu contextual generico de `CHAO` para armadilhas, switches, portais e tiles de efeito com `TileSummary`.
  - **Bolsa (`menuBolsa.js`):** `Sort` (ordenacao canonica), `Swap` direto com item equipado, `Trash` na vila, `ItemAmountMenu` (selecao de quantidade em lote no bau/loja) e `TeachWhomMenu`/`TeachInfoMenu` para TMs.
  - **Skills (`menuHabilidades.js`):** `Shift Up/Down` direto e `SkillReplaceMenu` modal ao aprender 5o golpe durante a dungeon.
- **Sistema / Opcoes / Controles:**
  - `OptionsMenu` / `SettingsPageMenu`: controles de volume Musica/SFX, velocidade de batalha, velocidade de texto, opacidade/estilo do minimapa, idioma global unificado.
  - `KeyControlsMenu` (remapeamento de teclado) e `GamepadControlsMenu` (suporte a controle/Gamepad API — hoje 0% em `src/`).
  - `TopMenu` canonico unificando Continuar, Novo Jogo, Roguelocke, Recordes, Opcoes.
  - `MenuManager` com pilha centralizada + `TextInputMenu` + `DialogueBox` generico + `HotkeyMenu`.
- **Meta-jogo / Registros:**
  - `DexMenu` integrado ao progresso do save (vistos/recrutados — hoje temos `wiki.html` estatica, nao vinculada ao save).
  - `ScoreMenu` (Hall of Fame persistente de corridas) e `TrailResultsMenu`.
  - `ReplaysMenu`, `RogueMenu` (11 arquivos), `RescueMenu` (7 arquivos), `Network` (11 arquivos), `ModsMenu`/`QuestsMenu` (4 arquivos).

### 6.4. Progressao, Modos de Jogo e Save

- **Campanha e desbloqueio de zonas:** todas as zonas ja vem abertas no `seletorMapas.js`, sem estado `None`/`Unclear`/`Completed`, sem eventos de fim de zona e sem exibir `ZoneRestriction` na tela de selecao.
- **Modo Roguelocke (`RogueMenu` / `RogueProgress`):** 0% implementado (seed manual, escolha de starter/forma/skin, run isolada, multiplos quicksaves, placar).
- **Missoes (`src/core/missoes.js`):** hoje cobre apenas 1 tipo (resgate de alvo neutro nos 3 andares finais). Faltam Outlaw, Escort, Delivery/Lost Item, Exploration e o sistema de **Rescue Mail (`SOSMail`/`AOKMail`)** offline/online.
- **Save / Quicksave / Replays (`src/core/saveSystem.js`):**
  - Hoje existe apenas **1 slot de save** em `localStorage` no modelo **checkpoint de entrada de andar** (o mapa e regenerado ao carregar).
  - Faltam: **Quicksave real no meio do andar** (serializando mapa, tiles, traps, itens, mobs, turnos, mapStatus e RNG), multiplos slots de save, gravacao/reproducao de **Replays (`.rsrec`)** e persistencia do historico de corridas (`snapshotDungeon.js` e volatil em memoria).
- **Nota de divergencia positiva (fora do PMDO):** o POMD IDLE implementa **IQ / IQ Skills de PMD Explorers of Sky** (`src/core/iqExplorers.js`, `src/core/iqSkillsHooks.js`), que nao existe no PMDO canonico (onde ha apenas Intrinsics + `xcl_*`).

---

## 7. Audio, VFX, Assets, Controles e Infraestrutura do Engine

### 7.1. Audio (`SoundManager.cs` / `LoopedSong.cs` vs `src/audio/audioManager.js`)

- **Assets em disco:** 34/73 BGMs (46,6%), 424/759 SFX de batalha (55,9%), 13/13 Fanfares (100%), 12/12 sons de Menu (100%).
- **Catalogo desligado:** dos 39 sons configurados em `_catalogo` de `audioManager.js`, **29 estao com `ativo: false`** (incluindo todos os 9 sons de Menu, 10 Fanfares e 9 SFX de batalha como `miss`, `ouro`, `pickUp`, `fome`), apesar dos arquivos `.ogg` ja estarem em `assets/sound/`.
- **Loops e mixagem:** `audioManager.js` usa `HTMLAudioElement` com `loop = true` — **nao le metadados Vorbis `LOOPSTART`/`LOOPLENGTH`** (reinicia a intro da musica a cada ciclo), nao faz crossfade entre faixas de familia (`SetBGMCrossVolume`), nao tem `PlayLoopedSE` nem controles de volume expostos na UI.

### 7.2. VFX, Animacoes, Emotes, Skins e Localizacao

- **VFX de Skills:** das 643 skills auditadas em `data/audit_vfx_coverage.json`, **171 (26,6%) ainda estao em `semVfxNenhum`**, alem de 240 skills nao-released fora da auditoria. `breakoutFx` esta em 0.
- **Poses de Personagem (`Base/GFXParams.xml`):** PMDO define **114 `<Action>`** com flag `Dash` e cadeias de fallback. `entidades.js` dispara apenas **5 poses** (`Idle`, `Walk`, `Attack`, `Hurt`, `Hop`) — faltam `Sleep`, `Faint`, `Charge`, `Shoot`, `Strike`, `Spin`, `Swing`, `Wake`, etc.
- **`SystemFX` (12) e `Emote` (9):** nao possuem carregador/renderizador canonico dedicado.
- **`Skin` (3):** sem suporte a `shiny` e `shiny_square` em sprites/paletas/entidades.
- **Assets de Especies (`SpriteCollab`):** 387 sprites e 386 portraits (~40% dos 949 `Chara` / 1027 `Portrait` do PMDO), travando o elenco ativo em Gen 1-3.
- **Fontes e Localizacao (`Strings/`):** PMDO tem 6 fontes bitmap e 13 idiomas (`strings.resx`: 627 chaves, `strings.pt.resx`: 594 chaves; `stringsEx.resx`: 2579 chaves). O POMD IDLE tem traducao PT/EN parcial apenas em nomes de itens/skills e na Wiki, sem camada i18n global.

### 7.3. Infraestrutura / Extras do Engine (Escopo Longo / Opcional para IDLE)

- **Controles e Gamepad (`src/input/controles.js`):** teclas hardcoded; 0 suporte a remapeamento e 0 suporte a Gamepad API.
- **Rede / Multiplayer (`RogueEssence/Network/` + `WaypointServer/`):** 0% (troca de itens/equipe, resgate online, contatos/peers).
- **Mods e Quests (`ModsMenu`, `QuestsMenu`, `ModDiffDialog`):** 0% (sem carregador de mods ou quest packs).
- **Editor de Conteudo (`RogueEssence.Editor.Avalonia` — 323 arquivos):** 0% (no lugar, o projeto possui o Dev Toolkit runtime em `src/debug/dev.js`).

---

## 8. Backlog Priorizado do Que Ainda Falta

### P1 — Alto Impacto no Nucleo de Gameplay PMDO (Proximos Passos)
1. **Carregador de `.rsmap` e Multi-segmentos:** suportar `LoadGen`, `RoomGenLoadBoss`, `RoomGenLoadMap`, `RoomGenLoadEvo` (122 mapas) e navegacao entre os 150 segmentos / multiplas escadas (`stairs_back_*`, `stairs_secret_*`), alem das 8 restricoes de zona (`LevelCap`, `BagRestrict`, `TeamSize`, `MoneyRestrict`, etc.).
2. **Quicksave real no meio do andar** (serializando mapa, mobs, itens, traps, mapStatus, turnos e RNG) + multiplos slots de save + Hall of Fame persistente (`ScoreMenu`).
3. **Menus in-dungeon e Cidade reais:** `Make Leader` na dungeon, `StatusMenu`, Sumario 4 abas in-dungeon, `MsgLogMenu`, `Sort` da bolsa, UI do `BankMenu` em `menuBau.js`, remover hardcodes de Tutor (adicionar Relembrar/Esquecer), Appraisal (caixas reais com `HiddenValue`), Swap Shop (catalogo dinamico) e `tile_evo` interativo.
4. **Completar `HeldSystem` (28 `held_*` faltantes), `ammo_*` canonicos (arco/explosao/pierce/poder), `machine_*` (4 caixas) e `SeeItems`/`SeeTraps` na visao.**
5. **Ativar os 29 sons ja presentes em `assets/sound/`** (Menu/Fanfare/SFX) + controles de volume na UI + loop canonico `LOOPSTART`/`LOOPLENGTH`.

### P2 — Fidelidade Avancada e Conteudo Completo PMDO
7. **Sprites/Portraits de Gen 4-9** (destravar as 523 especies released faltantes e as 163 especies ja presentes em `zone_spawns.json`) + **Formas alternativas (519)** + **Genero** + **Skins (`shiny`/`shiny_square`)** + trocas de forma visual de Intrinsics (`stance_change`/`forecast`/`disguise`/`ice_face`/`shields_down`).
8. **Exclusive Items (`xcl_*` — 1572 released) + `BagEffect` + `FamilyBattleEvent` + `MonsterFeatureData` + `RarityData`.**
9. **Completar os `BattleEvent` faltantes**, `ProximityPassive` para itens/status/`MapStatus`, os 63 Status e 30 MapStatus restantes (incluindo inversao de turno do `trick_room`), `Struggle` por bloqueio, `Liquid Ooze` no drain, e `TeachSkills`/`SharedSkills`/`SecretSkills` (`SkillGroup`).
10. **LevelGen avancado:** `TerrainSpawnStep` (itens enterrados em paredes), `KeyDetourStep`/`SwitchDetourStep`, `BossSealStep`/`TerrainSealStep`, `ChestStep`, `MonsterMansionStep`, `MultiTeamSpawner`, todos os `MobSpawnExtra` (`MobSpawnStatus`, `MobSpawnBoost`, `MobSpawnScaledBoost`, `MobSpawnDiscriminator`), roubo completo na loja e guardas canonicos de `ShopStep.Mobs`.
11. **Polimento visual e UX:** 20 emocoes nos retratos, poses extras de `GFXParams.xml` (`Sleep`, `Faint`, `Charge`, `Shoot`, `Strike`), 9 `Emote`, 12 `SystemFX`, fechar backlog das 171 skills sem VFX, `SwitchLeader` + `Push` + `Guests`, remapeamento de teclado + Gamepad, `DexMenu` integrado ao save e desbloqueio progressivo de zonas.

### P3 — Escopo de Engine Completa (Opcional / Visao de Longo Prazo para IDLE)
12. **Overworld multi-mapa (18 `.rsground`) + Motor de Historia/Cutscenes/Dialogos + Bar de Sucos (Shuckle) + Jukebox + Dojo (Noctowl) + Missoes Outlaw/Escort/Delivery.**
13. **Modo Roguelocke (11 menus) + Replays deterministicos (`.rsrec`) + Rescue Mail (`SOSMail`/`AOKMail`).**
14. **Multiplayer (`Network`/`WaypointServer`), Mod/Quest Loader e Editor visual.**

---

## 9. Concluidos (Historico de Fechamento)

- **Bloco P0 completo (2026-12-06):** `timeLimit` com expulsao real; fome (`80/1000` so lider) + starvation (`-6%` MaxHP) + bloqueio de `regen`; `seed_reviver` automatico (lider e aliados) + `seed_joy`/`seed_golden`; `MapStatus` multi-slot (`gravity`/`magic_room`/`wonder_room`/`fog`); `StatusEngine` multi-status (`statusMajor` + `statusSecundarios`); evolucao real na cidade com ramos multiplos (`EVOLUCOES_RAMOS_PMDO`); critico canonico antes dos estagios + `battle_armor`/`shell_armor` + `sniper` 2.5x + remocao de duplicidades (`Flash Fire`, `Sand Veil`/`Snow Cloak`) + `CrossCategory` + `DamageRecoilEvent` + `HandoutRelativeExpEvent`; `FindItemPlan` + `MobSpawnMovesOff` + `BossPlan` + clamp de velocidade `-3` (validado em `tools/test_p0_paridade_pmdo_headless.cjs`, 44/44 OK).
- **Intrinsics / Habilidades P1 (2026-12-06):** catalogo completo das 298 intrinsics (240 released) + 1010 especies Gen 1-9 + `SKILL_STATES_PMDO` + motor data-driven completo + 36 auras `ProximityEvent` integrados ao combate, status, estagios, entidades, turnos e inicio de andar (validado em `tools/test_intrinsics_canonico_headless.cjs`, 59/59 OK).
- **Terrenos, Mobility e LandedOnTiles P1 (2026-12-06):** metadados dos 9 terrenos (`BlockType`, `BlockLight`, `BlockDiagonal`, `MinimapColor`, `ItemLand`, `ItemDraw`, `ItemAllow`), `ElementMobilityEvent` + `Levitate` + `Mobile Scarf` + `Gravity`/`Magic Room`, renderizacao pixel-art dos 6 terrenos especiais + minimapa, `LandedOnTiles` (`water`/`water_poison`/`lava`/`wall`), bloqueio diagonal canonico em projeteis/movimento e fisica de itens (`Fall`/`Destroy`/`Forbid`/`Transparent`/`Hide`) (validado em `tools/test_terrenos_canonico_headless.cjs`, 47/47 OK).
