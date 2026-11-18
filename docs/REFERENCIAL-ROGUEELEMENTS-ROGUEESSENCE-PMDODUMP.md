# Referencial: RogueElements, RogueEssence, PMDC, DumpAsset, RawAsset e PMDODump

> Mapa de referência dos repositórios canônicos relacionados ao ecossistema PMDO/RogueEssence, para consulta durante implementação e portabilidade de mecânicas no POMD IDLE.  
> Verificação baseada nas páginas/estruturas públicas dos repositórios em 2026-11-15 (PMDC, DumpAsset e RawAsset nas revisões/commits informados).

## 1) Visão geral e relação entre os projetos

| Repositório | Papel | Relevância para o POMD IDLE |
|---|---|---|
| **RogueElements** (`audinowho/RogueElements`) | Biblioteca C# agnóstica de jogo para **geração procedural de mapas** de roguelike (pipeline de `MapGen` + `GenStep` sobre `IGenContext`). | Referência para algoritmos/etapas de geração de andares (salas, corredores, grid/floor plan, escadas, terreno, spawns). Útil ao evoluir geração de masmorras/zonas. |
| **RogueEssence** (`RogueCollab/RogueEssence`) | **Engine/biblioteca gráfica de roguelike** (C#) que provê dados, cenas, dungeon runtime, turnos, personagens, ações/efeitos, IA, menus, geração de níveis e integração Lua. É a base de engine usada por projetos como PMDO/PMDC. | Fonte canônica principal para **turnos/ordem de ação**, `GameAction`/batalha, personagens/skills/status, efeitos de jogo, dados (`Data/`), IA, cenas e integração com geração de nível. |
| **PMDC** (`PMDCollab/PMDC`, commit `8db33e4`) | Camada de **sistema de batalha/roguelike do PMDO** sobre RogueEssence (submódulo usado pelo ecossistema PMDO). Implementa/estende IA, eventos e efeitos de batalha específicos do PMDO. | Referência direta para **comportamento de IA (planos)**, **eventos/efeitos de batalha** (BattleEvent, status, contexto, HP/elementos/itens/mapa/skills/terreno/tile) e extensões de dados usadas pelo PMDO. |
| **DumpAsset** (`audinowho/DumpAsset`, commit `a7491f7`) | Repositório de **assets/dados dumpados/exportados** do PMDO (conteúdo runtime). Inclui dados em `Data/`, parâmetros base (ex.: `GFXParams.xml`), conteúdo, strings, configs e mods. | Fonte prática de **dados canônicos serializados** (AI, Skill, Monster, Item, Zone, Status, etc.) e parâmetros de apresentação/ação (ex.: mapeamento de ações em `Base/GFXParams.xml`), útil para conferir campos e valores. |
| **RawAsset** (`PMDCollab/RawAsset`, commit `03c80da`) | Repositório de **assets brutos/não convertidos** do PMDO (gráficos e recursos de origem), usado como insumo para conversão/geração dos assets finais. | Referência de **arte e recursos de origem** (sprites, retratos, tiles, partículas, ícones, itens, objetos, BG, etc.) e metadados de mapeamento/transferência/créditos; útil para entender proveniência e pipeline gráfico. |
| **PMDODump** (`audinowho/PMDODump`) | Repositório de **geração/build de conteúdo e dados do PMDO** (e deploy). Contém `DataGenerator` (C#), `Scripts` (Python), `DataAsset`, `PMDOSetup`, além de submódulos (`PMDC`, `DumpAsset`, `RawAsset`). **Atenção: spoilers de conteúdo.** | Fonte canônica de **dados/derivação de conteúdo** (skills, monstros, itens, zonas, IA/dumps, localização) e de como os dados do jogo são gerados/serializados. Complementa RogueEssence/PMDC com o pipeline de dados/assets do PMDO. |

**Relação prática:** RogueElements fornece primitivas/pipeline de geração de mapas; RogueEssence provê o runtime/engine base; **PMDC** implementa as regras/eventos/IA de batalha do PMDO sobre essa base; **RawAsset** fornece os gráficos/recursos brutos que, após conversão, alimentam os assets do jogo; **DumpAsset** contém os dados/assets exportados consumidos em runtime; **PMDODump** orquestra a geração, sincronização e build desses dados/assets.

## 2) RogueElements — mapa de itens

- **URL:** https://github.com/audinowho/RogueElements
- **Descrição:** “Roguelike Map Generation, built to be game-agnostic.”
- **Licença:** MIT
- **Conceitos centrais (`MapGen`, `GenStep`, `IGenContext`)**
  - `IGenContext`: interface do mapa/contexto de geração implementada pelo jogo; interfaces derivadas expõem capacidades (ex.: tiles, spawns, grid/floor plan) que os passos exigem.
  - `GenStep`: passo com `Apply` sobre um contexto; cada passo declara restrições de interface/contexto.
  - `MapGen`: orquestra a lista de `GenStep`s e produz o mapa final (pipeline semelhante a passes).

### 2.1 Estrutura principal do repositório
- **Raiz:** `.gitignore`, `.travis.yml`, `LICENSE`, `README.md`, `RogueElements.sln`, `base.ruleset`, `stylecop.json`
- **`RogueElements/` (biblioteca):** núcleo de utilitários, primitivas geométricas/grafo/grid e geração.
  - **Núcleo/utilitários:** `BlobMap.cs`, `Collision.cs`, `Detection.cs`, `DirExt.cs`, `Dirs.cs`, `Graph.cs`, `Grid.cs`, `ITypeDict.cs`, `IntRange.cs`, `Loc.cs`, `LocRay.cs`, `MathUtils.cs`, `NoiseGen.cs`, `Priority/*`, `Rand/*`, `Rect.cs`, `TypeDict.cs`, `WrappedCollision.cs` (conforme árvore de fontes/testes).
  - **`MapGen/` (pipeline e domínios de geração):**
    - Base: `GenContextDebug.cs`, `GenStep.cs`, `IGenContext.cs`, `IGenStep.cs`, `MapGen.cs`, `RandGenStep.cs`
    - `FloorPlan/`: planejamento em planta livre (salas/corredores como `FloorPlan`), conexão/ramificação/caminhos, desenho para tiles, escadas e componentes especiais. Exemplos: `InitFloorPlanStep`, `AddConnectedRooms*`, `AddDisconnectedRooms*`, `ConnectStep`, `ConnectBranchStep`, `DrawFloorToTileStep`, `FloorStairsStep`/`BaseFloorStairsStep`, `ClampFloorStep`, `ResizeFloorStep`, `SetSpecialRoomStep`, `SetFloorPlanComponentStep`, `Paths/*` (`FloorPathStartStep`, `IFloorPathBranch`, etc.).
    - `Grid/`: planejamento em grade (layouts baseados em células/grid), caminhos/ramificações em grid, defaults/especiais e conversão grid→floor. Exemplos: `InitGridPlanStep`, `GridPlan*`, `GridHall*`, `DrawGridToFloorStep`, `ConnectGridBranchStep`, `SetGridDefaultsStep`, `SetGridSpecialRoomStep`, `Paths/*` (`GridPathBranch/Circle/Cross/Grid/Specific/TwoSides/StartStep`, etc.).
    - `Rooms/`: geradores de salas/corredores e filtros/componentes (salas quadradas/redondas/cavernas/cruzadas/halls angulados/bloqueados/específicos/permissivos, etc.).
    - `Spawning/`: distribuição/spawn (itens/mobs/entidades) em padrões aleatórios/controlados.
    - `Tiles/`: passos/utilitários de terreno e pintura de tiles (ex.: padrões como água/Perlin e transformações de tiles).
- **`RogueElements.Examples/` (exemplos incrementais de integração):**
  - `Common/` (map/contexto base, tiles, escadas, componentes de sala)
  - `Ex1_Tiles` (tiles básicos), `Ex2_Rooms` (salas), `Ex3_Grid` (grid), `Ex4_Stairs` (escadas), `Ex5_Terrain` (terreno, ex.: Perlin water), `Ex6_Items` (spawns de itens/mobs), `Ex7_Special` (salas/componentes especiais), `Ex8_Integration` (integração com engine externa, ex.: estratégia de criação).
  - `DebugState.cs`, `ExampleDebug.cs`, `Program.cs` (execução/depuração visual do pipeline).
- **`RogueElements.Tests/` (testes):** cobertura de colisão/detecção/direções/grid/math/noise/rect, `Priority/`, `Rand/`, e `MapGen/{FloorPlan,GenSteps,Grid,Rooms}` (passos, caminhos, spawns, salas etc.).

### 2.2 Itens/etapas de destaque (referência rápida)
- Caminhos e conectividade: `FloorPathBranch`, `ConnectRoomStep`/`ConnectStep`, variantes de grid path/branch/circle/cross.
- Conversão de plano para mapa: `DrawFloorToTileStep`, `DrawGridToFloorStep`.
- Progressão/colocação: `FloorStairsStep` (up/down), passos de spawn (`RandomSpawnStep`-like nos exemplos).
- Terreno: passos de terreno/água (ex.: `PerlinWaterStep` no ecossistema/exemplos).

## 3) RogueEssence — mapa de itens

- **URL:** https://github.com/RogueCollab/RogueEssence
- **Descrição:** “Graphical Roguelike Library”.
- **Licença:** MIT (contribuições de autores listados no LICENSE)
- **Submódulos/dependências notáveis:** `FNA` (render/input), `NLua` (scripting Lua), `RogueElements` (geração de mapas).

### 3.1 Estrutura principal do repositório
- **Raiz:** `.gitignore`, `.gitmodules`, `LICENSE`, `RogueEssence.sln`, `Licenses/`, `WaypointServer/` (servidor), `RogueEssence.Editor.Avalonia/` (editor).
- **`RogueEssence/` (engine/biblioteca):**
  - **Raiz do módulo:** `CollectionExt.cs`, `ContactInfo.cs`, `DiagManager.cs`, `EventedList.cs`, `FlagType.cs`, `FrameInput.cs`, `FrameTick.cs`, `GameBase.cs`, `InputManager.cs`, `PathMod.cs`, `Primitives2D.cs`, `Settings.cs`, `Text.cs`, `Versioning.cs`, `XNAExt.cs`, `XmlExt.cs`, `RogueEssence.csproj`.
  - **`Content/`**: carregamento/gestão de conteúdo, gráficos, animações, fontes, áudio, índices de assets.
  - **`Data/`** (modelos e gestão de dados do jogo):
    - Núcleo: `DataManager.cs`, `Serializer.cs`, `BaseData.cs`, `IEntryData.cs`, `EntryDataIndex.cs`, `ActiveEffect.cs`, `BattleData.cs`, `GameProgress.cs`, `StartParams.cs`, `ReplayData.cs`, `RecordHeaderData.cs`.
    - Definições de conteúdo: `MonsterData.cs`, `MonsterForm.cs`, `LearnableSkill.cs`, `PromoteBranch.cs`, `SkillData.cs`, `SkillGroupData.cs`, `IntrinsicData.cs`, `ItemData.cs`, `StatusData.cs`, `MapStatusData.cs`, `ElementData.cs`, `GrowthData.cs`, `RankData.cs`, `TerrainData.cs`, `TileData.cs`, `AutoTileData.cs`, `EmoteData.cs`, `SkinData.cs`, `ZoneData.cs`, `ZoneRestriction.cs`, `PassiveData.cs`.
    - Subpastas: `AI/` (dados/definições de IA/táticas), `Rescue/` (dados de resgate).
  - **`Dungeon/`** (runtime de masmorra/combate/turnos):
    - Cenas/fluxo e contexto: `BaseDungeonScene.cs`, `DungeonScene.cs`, `DSceneAction.cs`, `DSceneMap.cs`, `DSceneZone.cs`, `Zone.cs`, `ZoneLoc.cs`, `ZoneManager.cs`, `SegLoc.cs`, `Fov.cs`.
    - Ações e combate: `GameAction.cs`, `IActionContext.cs`, `ActionResult.cs`, `MockActionContext.cs`, `EXPGain.cs`, `DirRemap.cs`.
    - Entidades/itens/equipe: `Team.cs`, `InvItem.cs`, `PickupItem.cs`, `Intrinsic.cs`.
    - `Characters/`: `Character.cs`, `CharData.cs`, `CharAction.cs`, `CharAnimation.cs`, `CharState.cs`, `Skill.cs`, `SlotSkill.cs`, `StatusEffect.cs`, `MonsterID.cs`, `Hitbox.cs`, `ExplosionData.cs`, `InvSlot.cs`, `BackReference.cs`.
    - `Turns/`: `TurnOrder.cs`, `TurnState.cs`, `ITurnChar.cs`, `CharIndex.cs` (ordem/estado de turnos e indexação de personagens por turno).
    - `GameEffects/`: eventos/estados/contextos do sistema de efeitos de batalha e jogo — `BattleContext.cs`, `BattleEvent.cs`, `GameEvent.cs`, `GameEventPriority.cs`, `GameContext.cs`, `SingleCharContext.cs`, `SingleCharEvent.cs`, `StatusCheckContext.cs`, `StatusGivenEvent.cs`, `StatusState.cs`, `MapStatusGivenEvent.cs`, `MapStatusState.cs`, `SkillState.cs`, `SkillChangeEvent.cs`, `ItemCheckContext.cs`, `ItemGivenEvent.cs`, `ItemState.cs`, `HPChangeEvent.cs`, `ElementEffectEvent.cs`, `RefreshEvent.cs`, `Multiplier.cs`, `ContextState.cs`, `StateCollection.cs`, `UniversalState.cs`.
    - `Maps/`: estruturas e lógica de mapa de dungeon; `Tiles/`: tiles/terreno em runtime; `QuadTrees/`: particionamento espacial/consultas.
  - **`LevelGen/`** (geração de níveis integrada à engine):
    - Núcleo: `IFloorGen.cs`, `MapGenContext.cs`, `IPostProcMap.cs`, `PostProcTile.cs`, `RangeDict.cs`.
    - Subpastas: `Floors/GenSteps/` (passos de geração de andares), `Spawning/` (spawns), `Tiles/` (tiles/terreno de geração), `Rand/` (aleatoriedade), `Zones/` (estrutura/segmentos de zona).
  - **`Ground/`**: cenas/mapas/modos de exploração em “ground” (fora de dungeon) e scripts associados.
  - **`Lua/`**: bindings/integração de scripting Lua com a engine e o jogo.
  - **`Menu/`**: sistema de UI/menus.
  - **`Network/`**: funcionalidades de rede/comunicação (ex.: resgate/conectividade, conforme suporte).
  - **`Dev/`**: ferramentas/utilitários de desenvolvimento e edição.
  - **`Scene/`**: gerenciamento de cenas/base de renderização de cena.
  - **`Properties/`**: metadados do assembly/projeto.

### 3.2 Itens canônicos de maior interesse para o POMD IDLE
- **Turnos/ordem:** `Dungeon/Turns/{TurnOrder,TurnState,ITurnChar,CharIndex}.cs` — referência direta para tiers/facções/fila/ordem de atuação.
- **Ação e combate:** `Dungeon/GameAction.cs`, `Dungeon/Characters/CharAction.cs`, `Skill.cs`, `SlotSkill.cs`, `Hitbox.cs`, efeitos em `Dungeon/GameEffects/*`.
- **Status/efeitos:** `StatusEffect.cs`, `Data/StatusData.cs`, `GameEffects/{StatusGivenEvent,StatusCheckContext,StatusState,...}`.
- **IA:** `Data/AI/*` e integração com decisões/ações de personagens.
- **Dados canônicos:** `Data/{SkillData,MonsterData,MonsterForm,LearnableSkill,ItemData,IntrinsicData,ElementData,MapStatusData,ZoneData,...}`.
- **Geração:** `LevelGen/*` + uso de `RogueElements` via contexto/passos.

## 4) PMDC — mapa de itens (commit `8db33e4d1e8f3abb751a100b62069a8e6f14aba9`)

- **URL:** https://github.com/PMDCollab/PMDC/tree/8db33e4d1e8f3abb751a100b62069a8e6f14aba9
- **Papel:** implementação do **sistema de batalha/roguelike do PMDO** sobre RogueEssence (submódulo `PMDC @ 8db33e4` no PMDODump). Contém lógica específica de gameplay (eventos, estados, IA) usada pelo PMDO.
- **Submódulo:** `RogueEssence @ 0e9784a` (base de engine referenciada pelo PMDC nesse commit).

### 4.1 Estrutura principal (nível de projeto)
- **Raiz:** `.github/workflows/`, `MapGenTest/`, `PMDC/`, `RogueEssence @ 0e9784a`, `.gitignore`, `.gitmodules`, `LICENSE`, `PMDC.sln`, `README.md`.
- **`PMDC/` (código do sistema PMDO):**
  - Arquivos base: `ObjectExtensions.cs`, `PMDC.csproj`, `Program.cs`, `app.config`.
  - Diretórios: `Data/`, `Dev/`, `Dungeon/`, `LevelGen/`, `Properties/`, `Resources/`, `runtimes/`.

### 4.2 `PMDC/Dungeon` (núcleo de combate/IA no runtime)
- **`AI/` (planos de comportamento):** `AIPlan.cs`, `AttackFoesPlan.cs`, `AvoidAllPlan.cs`, `AvoidAlliesPlan.cs`, `AvoidFoesAbortPlan.cs`, `AvoidFoesPlan.cs`, `AvoidPlan.cs`, `BossPlan.cs`, `CultDancePlan.cs`, `ExplorePlan.cs`, `FindItemPlan.cs`, `FleeStairsPlan.cs`, `FollowLeaderPlan.cs`, `OrbitLeaderPlan.cs`, `PreparePlan.cs`, `RetreaterPlan.cs`, `SpamAttackPlan.cs`, `StalkerPlan.cs`, `StayInRangePlan.cs`, `ThiefPlan.cs`, `WaitPeriodPlan.cs`, `WaitPlan.cs`, `WaitUntilAttackedPlan.cs`.
  - Relevância: catálogo concreto de planos/táticas (ataque a inimigos, seguir líder, explorar, fugir/evitar, manter distância, esperar, comportamentos especiais como ladrão/boss) — referência direta para evoluir a IA dos inimigos no POMD IDLE.
- **`GameEffects/` (eventos e estados de jogo/batalha específicos do PMDC):**
  - Arquivos: `CharState.cs`, `ContextState.cs`, `ElementEffectEvent.cs`, `GroundItemEvent.cs`, `HPChangeEvent.cs`, `ItemGivenEvent.cs`, `ItemState.cs`, `MapStatusGivenEvent.cs`, `MapStatusState.cs`, `MoveChangeEvent.cs`, `RefreshEvent.cs`, `SingleCharEvent.cs`, `SkillState.cs`, `StatusGivenEvent.cs`, `StatusState.cs`, `TerrainState.cs`, `TileState.cs`, `UniversalState.cs`.
  - Subpasta: `BattleEvent/` (conjunto de eventos de batalha; implementação detalhada dos `BattleEvent`s usados por skills/status/itens/mapa — consultar arquivos internos no repositório para semântica exata).
  - Relevância: base canônica para como efeitos de skills, status, itens, terreno/tile e modificadores de batalha são modelados e encadeados no PMDO.

### 4.3 `PMDC/Data` (extensões de dados)
- `MonsterFeatureData.cs`, `MonsterFormData.cs`, `PromoteBranch.cs`, `RarityData.cs`, `UniversalActiveEffect.cs`.
  - Relevância: dados/extensões de monstros/formas/promoções/raridade e efeitos ativos universais usados pelo sistema PMDO.

### 4.4 `PMDC/LevelGen`, `PMDC/Dev`, demais
- **`LevelGen/`**: extensões/passos de geração específicos do PMDO sobre o pipeline de geração.
- **`Dev/`**: utilitários/ferramentas de desenvolvimento.
- **`MapGenTest/`** (raiz): projeto de testes em massa/depuração de geração de mapas.

## 5) DumpAsset — mapa de itens (commit `a7491f7dc5f90bda0bcd4a170b5ae6a4e1d76e93`)

- **URL:** https://github.com/audinowho/DumpAsset/tree/a7491f7dc5f90bda0bcd4a170b5ae6a4e1d76e93
- **Papel:** **assets e dados dumpados/exportados do PMDO** (submódulo `DumpAsset @ a7491f7` no PMDODump). Representa o conteúdo e parâmetros em formato consumido pelo jogo.
- **Conteúdo típico:** dados de jogo, gráficos/áudio/conteúdo, parâmetros base, strings/localização, configurações e mods.

### 5.1 Estrutura principal
- **Raiz:** `Base/`, `CONFIG/`, `CONVERSION/`, `Content/`, `Controls/`, `Data/`, `Editor/`, `Licenses/`, `MODS/`, `RESCUE/`, `Strings/`, além de arquivos como `PMDO.png`, `README.txt`, `dev.bat`, `spritebot_credits.txt`.
- **`Base/`** (parâmetros/recursos base de runtime): `GFXParams.xml`, `MarkerShadow.png`, `PathParams.xml`, `Splash.png`, `system.font`.
  - `GFXParams.xml`: mapeamento canônico de ações/animações (índices/poses, flags como Dash e cadeias de fallback) — referência para interpretar/alinhar `ActionType` e poses de skills (complementa `docs/MAPA-ACOES-GFXPARAMS.md` no projeto).
- **`Data/`** (dados de jogo serializados, espelhando subsistemas canônicos): `AI/`, `AutoTile/`, `Element/`, `Emote/`, `Ground/`, `GrowthGroup/`, `Intrinsic/`, `Item/`, `Map/`, `MapStatus/`, `Misc/`, `Monster/`, `Rank/`, `Script/`, `Skill/`, `SkillGroup/`, `Skin/`, `Status/`, `SystemFX/`, `Terrain/`, `Tile/`, `Zone/`, `StartParams.xml`, `Universal.json`.
  - Relevância: espelho prático dos dados canônicos usados pelo PMDO (táticas/IA, skills, monstros, itens, status, mapa/terreno/tile/zonas, crescimento, scripts, efeitos de sistema) — ideal para conferir estrutura/valores exatos por categoria.
- **Outros diretórios relevantes:** `Content/` (assets de conteúdo), `Strings/` (localização/textos), `CONFIG/` e `Controls/` (configurações/controles), `MODS/` (mods), `CONVERSION/` (conversões), `Editor/` (suporte/editor), `RESCUE/` (resgates), `Licenses/` (licenças/créditos).

## 6) RawAsset — mapa de itens (commit `03c80dad937911572f8fb19903771a47956fc696`)

- **URL:** https://github.com/PMDCollab/RawAsset/tree/03c80dad937911572f8fb19903771a47956fc696
- **Papel:** **assets brutos/não convertidos** do PMDO (submódulo `RawAsset @ 03c80da` no PMDODump). Fonte de gráficos/recursos de origem usados no pipeline de conversão para os assets do jogo.
- **Conteúdo típico:** sprites, retratos, tiles, partículas, ícones, itens, objetos, fundos e metadados de mapeamento/transferência/créditos.

### 6.1 Estrutura principal (nível raiz)
- **Diretórios de arte/recursos:**
  - `BG/`: fundos/backgrounds.
  - `Beam/`: gráficos de feixes/projéteis em linha (beams).
  - `Icon/`: ícones (UI/entidades/itens, conforme convenção do repositório).
  - `Item/`: artes de itens.
  - `Object/`: objetos/props de cenário ou entidades visuais.
  - `Particle/`: partículas/efeitos visuais.
  - `Portrait/`: retratos de personagens/espécies.
  - `Sprite/`: sprites/folhas de animação de personagens/entidades.
  - `Tile/`: tiles/recursos de tileset.
  - `TileDtef/`: recursos de tiles no formato/convenção DTEF (definições/variações de tiles).
  - `font/`: fontes/recursos tipográficos.
- **Arquivos de metadados/mapeamento/créditos:**
  - `added_nodes.txt`: nós/entradas adicionadas (rastreamento de inclusões).
  - `custom_transfer.json`: regras/mapeamentos customizados de transferência/conversão.
  - `transfer.json`: mapeamentos de transferência/conversão de assets.
  - `portrait_diffs.csv`: diferenças/variações de retratos (mapeamento/comparação).
  - `sprite_diffs.csv`: diferenças/variações de sprites (mapeamento/comparação).
  - `spritebot_credits.txt`: créditos de sprites/retratos (colaboradores/fonte).

> Observação: a árvore recursiva completa do repositório é extensa (grande volume de arquivos gráficos); o mapeamento acima descreve a estrutura e o papel dos conjuntos principais no commit informado.

## 7) PMDODump — mapa de itens (referencial junto ao dump)

- **URL:** https://github.com/audinowho/PMDODump
- **Descrição:** “All content generation for PMDO. BEWARE SPOILERS.”
- **Licença:** MIT
- **Finalidade:** construir/atualizar dados e assets usados pelo PMDO, updater e scripts de deploy (não é a engine base; engine vem por submódulos/projetos relacionados).

### 7.1 Estrutura principal do repositório
- **Raiz:** `.config/`, `.github/workflows/`, `.editorconfig`, `.gitignore`, `.gitmodules`, `CHANGELOG.md`, `LICENSE`, `PMDOData.sln`, `README.md`, `deploy`, `docfx.json`.
- **Diretórios/projetos centrais:**
  - `DataGenerator/` (C#): geração/construção de dados do jogo (masmorras, Pokémon/monstros, skills, itens, zonas, strings etc.).
  - `DataAsset/`: dados/assets derivados/organizados para o jogo.
  - `Scripts/` (Python): automações de sincronização/geração (ex.: `item_sync.py`, `strings_sync.py`).
  - `PMDOSetup/`: instalador/updater.
- **Submódulos (conteúdo/engine associados):**
  - `PMDC` (ex.: `PMDCollab/PMDC`): código de sistema de batalha/roguelike sobre o qual PMDO roda (ver seção 4).
  - `DumpAsset` (ex.: `audinowho/DumpAsset`): dados completos de assets do PMDO (ver seção 5).
  - `RawAsset` (ex.: `PMDCollab/RawAsset`): gráficos não convertidos (ver seção 6).
- **Outros projetos citados no README:** `MapGenTest` (teste/debug em massa de mapas; não para deploy) além do `DataGenerator`.

### 7.2 Pipeline de dados (ordem de deploy citada)
- Preparação pontual: geração de tabelas base (`-itemprep`, monster/status/element para itens).
- Sincronização de itens exclusivos: `Scripts/item_sync.py` (gera CSV usado no dump).
- Reserialização/geração: skills/monstros (`-reserialize Skill|Monster`).
- Dump completo: `-dump` (gera dados, mapeamentos como espécie→item de família, tabelas como `common_gen.lua`).
- Localização/strings: `-strings out` → `Scripts/strings_sync.py` → `-strings in`.

### 7.3 Áreas de dados canônicos relevantes (alinhadas ao uso no projeto)
- **Skills/moves:** definições, efeitos, metadados e geração/serialização (base para dano, alcance, PP, efeitos secundários).
- **Monstros/espécies:** stats, formas, learnsets/evoluções/promoções, índices.
- **Itens:** itens gerais/exclusivos, tabelas e geração.
- **Zonas/dungeons:** estrutura de zonas, segmentos/andares, spawns e tabelas associadas.
- **IA:** parâmetros/dumps de comportamento/táticas (complementar ao `Data/AI` de RogueEssence e aos planos em `PMDC/Dungeon/AI`).
- **Localização:** strings e tabelas de tradução.

> **Nota local do projeto:** o repositório POMD IDLE referencia um dump local (`third_party/PMDODump`) e, nas regras, um índice rápido `docs/PMDODump-context.md` (se ausente/desatualizado, consultar o dump/código bruto). Para fórmulas e semântica exata de implementação, priorizar o código/dados canônicos brutos.

## 8) Como usar este referencial no POMD IDLE
- **IA inimiga (skills/alvo/posicionamento):** consultar `RogueEssence/Data/AI`, `PMDC/Dungeon/AI/*` (planos canônicos), `Dungeon/Characters/{CharAction,Skill}`, `Dungeon/GameEffects/*` e dados/táticas em `PMDODump`/`DumpAsset/Data/AI`.
- **Skills e efeitos:** consultar `RogueEssence/Data/SkillData.cs`, `Dungeon/Characters/Skill.cs`, eventos/estados em `RogueEssence` e `PMDC/Dungeon/GameEffects/*` (incl. `BattleEvent/`), definições em `PMDODump/DataGenerator` e dados serializados em `DumpAsset/Data/Skill` e `DumpAsset/Base/GFXParams.xml`.
- **Status/estágios:** consultar `RogueEssence/Data/StatusData.cs`, `StatusEffect.cs`, `Status*` em `GameEffects` (RogueEssence/PMDC) e dados canônicos em `DumpAsset/Data/Status` e PMDO/PMDODump.
- **Turnos:** referência primária em `RogueEssence/Dungeon/Turns/*` (ordem, tier, estado, elegibilidade).
- **Geração de mapas/zonas:** `RogueElements/MapGen/*` (algoritmos/pipeline) + `RogueEssence/LevelGen/*` e `PMDC/LevelGen/*` (integração/extensões) + estrutura de zonas/spawns em PMDO/PMDODump e `DumpAsset/Data/{Zone,Map,Terrain,Tile}`.
- **Assets visuais/recursos gráficos:** `RawAsset/*` (origem bruta: sprites, portraits, tiles, partículas, BG, ícones, etc.) e `DumpAsset/Content|Base/*` (assets/parâmetros consumidos em runtime); metadados de conversão em `RawAsset/transfer*.json` e diffs/créditos associados.
- **Regra de trabalho:** sempre validar semântica/campos contra os dados/código canônicos antes de portar para JS; documentar simplificações quando o motor atual não cobrir o caso completo.
