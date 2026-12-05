# Matriz de GenSteps por Zona (PMDO 0.8.12)

Fonte canonica: `third_party/PMDOSetup/PMDO/Data/Zone/*.json`.
Gerado por `tools/gerar_matriz_gensteps_pmdo.js` -> `docs/matriz-gensteps-zonas.json`.

## Resumo

- Zonas mapeadas: 50 (todas as zonas do Data/Zone).
- Zonas ativas no jogo (ZoneLoader): geracoes 1-3, excluidas `debug_zone` e `guildmaster_trail`; progressao ciclica por `Level`.
- Gerador atual JS: `src/world/mapGenerator.js` (grid fixo de salas/corredores), nao executa GenSteps.
- Suporte atual vem de JSONs pre-gerados (spawns/itens/traps/temas/terrenos), nao de um executor de pipeline.

## Suporte JS por tipo de GenStep

| GenStep | Ocorrencias (inclui aninhadas) | Suporte JS |
|---|---:|---|
| SpreadStepZoneStep | 146 | nao suportado (layout/floor gerado por MapGeneratorPMDO fixo) |
| SpreadStepRangeZoneStep | 84 | nao suportado (layout) |
| FloorNameDropZoneStep | 78 | parcial (metadado de nome/andar; sem executor de GenStep) |
| MoneySpawnZoneStep | 75 | suportado (data/item_spawns.json; usado por itensChao) |
| ItemSpawnZoneStep | 75 | suportado (data/item_spawns.json via gerar_item_spawns.cjs; usado por itensChao/ZoneLoader) |
| TeamSpawnZoneStep | 75 | suportado (data/zone_spawns.json via gerar_zone_spawns.cjs; usado por ZoneLoader/entidades) |
| TileSpawnZoneStep | 75 | parcial (armadilhas exportadas em data/zone_traps.json via gerar_zone_traps.cjs; efeitos/terreno do tile nao executam GenStep) |
| SaveVarsZoneStep | 73 | nao suportado (meta/estado de script PMDO) |
| SpreadHouseZoneStep | 37 | nao suportado (salas especiais) |
| SpreadVaultZoneStep | 18 | nao suportado (vaults) |
| SpreadRoomZoneStep | 17 | nao suportado (layout) |
| RangeStepZoneStep | 13 | nao suportado (container de range) |
| ScriptZoneStep | 7 | nao suportado (Lua/script PMDO) |
| SpreadCombinedZoneStep | 4 | nao suportado (layout combinado) |
| SpreadBossZoneStep | 3 | nao suportado (boss room) |

## Zonas (resumo)

| Zona | Nome | Released | Seg | Andares (seg0) | GenSteps top-level (seg0) | Tipos principais |
|---|---|:---:|---:|---:|---:|---|
| ambush_forest | Ambush Forest | sim | 4 | 20 | 18 | SpreadStepZoneStep:4, SpreadHouseZoneStep:4, SpreadStepRangeZoneStep:3, SaveVarsZoneStep:1, FloorNameDropZoneStep:1, MoneySpawnZoneStep:1 |
| barren_tundra | Barren Tundra | nao | 1 | 30 | 6 | SaveVarsZoneStep:1, FloorNameDropZoneStep:1, MoneySpawnZoneStep:1, ItemSpawnZoneStep:1, TeamSpawnZoneStep:1, TileSpawnZoneStep:1 |
| bramble_woods | Bramble Woods | sim | 4 | 8 | 11 | SpreadStepZoneStep:4, SaveVarsZoneStep:2, FloorNameDropZoneStep:2, MoneySpawnZoneStep:2, ItemSpawnZoneStep:2, TeamSpawnZoneStep:2 |
| bravery_road | Bravery Road | nao | 1 | 12 | 6 | SaveVarsZoneStep:1, FloorNameDropZoneStep:1, MoneySpawnZoneStep:1, ItemSpawnZoneStep:1, TeamSpawnZoneStep:1, TileSpawnZoneStep:1 |
| castaway_cave | Castaway Cave | sim | 1 | 12 | 16 | SpreadStepZoneStep:6, SaveVarsZoneStep:1, FloorNameDropZoneStep:1, MoneySpawnZoneStep:1, ItemSpawnZoneStep:1, TeamSpawnZoneStep:1 |
| cave_of_solace | Cave of Solace | nao | 1 | 25 | 6 | SaveVarsZoneStep:1, FloorNameDropZoneStep:1, MoneySpawnZoneStep:1, ItemSpawnZoneStep:1, TeamSpawnZoneStep:1, TileSpawnZoneStep:1 |
| cave_of_whispers | Cave of Whispers | nao | 1 | 16 | 6 | SaveVarsZoneStep:1, FloorNameDropZoneStep:1, MoneySpawnZoneStep:1, ItemSpawnZoneStep:1, TeamSpawnZoneStep:1, TileSpawnZoneStep:1 |
| champions_road | Champion's Road | sim | 3 | 24 | 18 | SpreadStepZoneStep:5, SpreadHouseZoneStep:3, SaveVarsZoneStep:2, FloorNameDropZoneStep:2, MoneySpawnZoneStep:2, ItemSpawnZoneStep:2 |
| copper_quarry | Copper Quarry | sim | 5 | 12 | 17 | SpreadStepZoneStep:5, SpreadStepRangeZoneStep:3, SaveVarsZoneStep:2, FloorNameDropZoneStep:2, MoneySpawnZoneStep:2, ItemSpawnZoneStep:2 |
| debug_zone | Debug Zone | nao | 6 | 14 | 0 | SpreadStepZoneStep:3, FloorNameDropZoneStep:1, MoneySpawnZoneStep:1, ItemSpawnZoneStep:1, TeamSpawnZoneStep:1, TileSpawnZoneStep:1 |
| depleted_basin | Depleted Basin | sim | 5 | 10 | 15 | SpreadStepZoneStep:4, SpreadStepRangeZoneStep:3, SaveVarsZoneStep:2, FloorNameDropZoneStep:2, MoneySpawnZoneStep:2, ItemSpawnZoneStep:2 |
| deserted_fortress | Deserted Fortress | nao | 1 | 18 | 6 | SaveVarsZoneStep:1, FloorNameDropZoneStep:1, MoneySpawnZoneStep:1, ItemSpawnZoneStep:1, TeamSpawnZoneStep:1, TileSpawnZoneStep:1 |
| energy_garden | Energy Garden | nao | 1 | 12 | 6 | SaveVarsZoneStep:1, FloorNameDropZoneStep:1, MoneySpawnZoneStep:1, ItemSpawnZoneStep:1, TeamSpawnZoneStep:1, TileSpawnZoneStep:1 |
| eon_island | Eon Island | nao | 1 | 3 | 6 | SaveVarsZoneStep:1, FloorNameDropZoneStep:1, MoneySpawnZoneStep:1, ItemSpawnZoneStep:1, TeamSpawnZoneStep:1, TileSpawnZoneStep:1 |
| faded_trail | Faded Trail | sim | 4 | 7 | 11 | SpreadStepZoneStep:4, SaveVarsZoneStep:2, FloorNameDropZoneStep:2, MoneySpawnZoneStep:2, ItemSpawnZoneStep:2, TeamSpawnZoneStep:2 |
| faultline_ridge | Faultline Ridge | sim | 3 | 10 | 13 | SpreadStepZoneStep:4, SpreadStepRangeZoneStep:2, SaveVarsZoneStep:1, FloorNameDropZoneStep:1, MoneySpawnZoneStep:1, ItemSpawnZoneStep:1 |
| fertile_valley | Fertile Valley | sim | 5 | 8 | 12 | SpreadStepZoneStep:4, SpreadStepRangeZoneStep:3, SaveVarsZoneStep:2, FloorNameDropZoneStep:2, MoneySpawnZoneStep:2, ItemSpawnZoneStep:2 |
| flyaway_cliffs | Flyaway Cliffs | sim | 3 | 10 | 13 | SpreadStepZoneStep:4, SpreadStepRangeZoneStep:2, SaveVarsZoneStep:1, FloorNameDropZoneStep:1, MoneySpawnZoneStep:1, ItemSpawnZoneStep:1 |
| forsaken_desert | Forsaken Desert | sim | 2 | 5 | 6 | FloorNameDropZoneStep:2, SaveVarsZoneStep:1, MoneySpawnZoneStep:1, ItemSpawnZoneStep:1, TeamSpawnZoneStep:1, TileSpawnZoneStep:1 |
| geode_crevice | Geode Crevice | sim | 1 | 14 | 15 | SpreadStepZoneStep:4, SaveVarsZoneStep:1, FloorNameDropZoneStep:1, MoneySpawnZoneStep:1, ItemSpawnZoneStep:1, TeamSpawnZoneStep:1 |
| guildmaster_island | Guildmaster Island | sim | 1 | 13 | 0 |  |
| guildmaster_trail | Guildmaster Trail | sim | 1 | 30 | 24 | SpreadStepZoneStep:8, SpreadHouseZoneStep:4, ScriptZoneStep:3, FloorNameDropZoneStep:1, MoneySpawnZoneStep:1, ItemSpawnZoneStep:1 |
| hope_road | Hope Road | nao | 1 | 14 | 6 | SaveVarsZoneStep:1, FloorNameDropZoneStep:1, MoneySpawnZoneStep:1, ItemSpawnZoneStep:1, TeamSpawnZoneStep:1, TileSpawnZoneStep:1 |
| inscribed_cave | Inscribed Cave | nao | 1 | 3 | 6 | SaveVarsZoneStep:1, FloorNameDropZoneStep:1, MoneySpawnZoneStep:1, ItemSpawnZoneStep:1, TeamSpawnZoneStep:1, TileSpawnZoneStep:1 |
| labyrinth_of_the_lost | Labyrinth of the Lost | nao | 1 | 3 | 6 | SaveVarsZoneStep:1, FloorNameDropZoneStep:1, MoneySpawnZoneStep:1, ItemSpawnZoneStep:1, TeamSpawnZoneStep:1, TileSpawnZoneStep:1 |
| lava_floe_island | Lava Floe Island | sim | 5 | 16 | 15 | SpreadStepZoneStep:4, SaveVarsZoneStep:2, FloorNameDropZoneStep:2, MoneySpawnZoneStep:2, ItemSpawnZoneStep:2, TeamSpawnZoneStep:2 |
| moonlit_courtyard | Moonlit Courtyard | sim | 5 | 15 | 17 | SpreadStepZoneStep:6, SpreadStepRangeZoneStep:5, SaveVarsZoneStep:2, FloorNameDropZoneStep:2, MoneySpawnZoneStep:2, ItemSpawnZoneStep:2 |
| overgrown_wilds | Overgrown Wilds | sim | 5 | 13 | 15 | SpreadStepZoneStep:6, SpreadStepRangeZoneStep:5, SaveVarsZoneStep:2, FloorNameDropZoneStep:2, MoneySpawnZoneStep:2, ItemSpawnZoneStep:2 |
| prism_isles | Prism Isles | nao | 1 | 3 | 6 | SaveVarsZoneStep:1, FloorNameDropZoneStep:1, MoneySpawnZoneStep:1, ItemSpawnZoneStep:1, TeamSpawnZoneStep:1, TileSpawnZoneStep:1 |
| relic_tower | Relic Tower | sim | 3 | 14 | 18 | SpreadStepZoneStep:5, SpreadStepRangeZoneStep:3, SpreadHouseZoneStep:2, SaveVarsZoneStep:1, FloorNameDropZoneStep:1, MoneySpawnZoneStep:1 |
| royal_halls | Royal Halls | nao | 1 | 25 | 6 | SaveVarsZoneStep:1, FloorNameDropZoneStep:1, MoneySpawnZoneStep:1, ItemSpawnZoneStep:1, TeamSpawnZoneStep:1, TileSpawnZoneStep:1 |
| sacred_tower | Sacred Tower | nao | 1 | 70 | 6 | SaveVarsZoneStep:1, FloorNameDropZoneStep:1, MoneySpawnZoneStep:1, ItemSpawnZoneStep:1, TeamSpawnZoneStep:1, TileSpawnZoneStep:1 |
| secret_garden | Secret Garden | sim | 1 | 40 | 26 | SpreadStepZoneStep:11, SpreadHouseZoneStep:4, SaveVarsZoneStep:1, FloorNameDropZoneStep:1, MoneySpawnZoneStep:1, ItemSpawnZoneStep:1 |
| sickly_hollow | Sickly Hollow | sim | 3 | 17 | 17 | SpreadStepZoneStep:5, SpreadStepRangeZoneStep:3, SaveVarsZoneStep:1, FloorNameDropZoneStep:1, MoneySpawnZoneStep:1, ItemSpawnZoneStep:1 |
| sleeping_caldera | Sleeping Caldera | sim | 1 | 18 | 17 | SpreadStepZoneStep:6, SpreadVaultZoneStep:3, SaveVarsZoneStep:1, FloorNameDropZoneStep:1, MoneySpawnZoneStep:1, ItemSpawnZoneStep:1 |
| snowbound_path | Snowbound Path | sim | 5 | 18 | 21 | SpreadStepRangeZoneStep:7, SpreadStepZoneStep:7, SaveVarsZoneStep:2, FloorNameDropZoneStep:2, MoneySpawnZoneStep:2, ItemSpawnZoneStep:2 |
| starfall_heights | Starfall Heights | nao | 1 | 3 | 6 | SaveVarsZoneStep:1, FloorNameDropZoneStep:1, MoneySpawnZoneStep:1, ItemSpawnZoneStep:1, TeamSpawnZoneStep:1, TileSpawnZoneStep:1 |
| the_abyss | The Abyss | nao | 1 | 90 | 9 | SpreadHouseZoneStep:3, SaveVarsZoneStep:1, FloorNameDropZoneStep:1, MoneySpawnZoneStep:1, ItemSpawnZoneStep:1, TeamSpawnZoneStep:1 |
| the_neverending_tale | The NeverEnding Tale | sim | 1 | 3 | 6 | SaveVarsZoneStep:1, FloorNameDropZoneStep:1, MoneySpawnZoneStep:1, ItemSpawnZoneStep:1, TeamSpawnZoneStep:1, TileSpawnZoneStep:1 |
| the_sky | The Sky | nao | 1 | 30 | 6 | SaveVarsZoneStep:1, FloorNameDropZoneStep:1, MoneySpawnZoneStep:1, ItemSpawnZoneStep:1, TeamSpawnZoneStep:1, TileSpawnZoneStep:1 |
| thunderstruck_pass | Thunderstruck Pass | sim | 3 | 14 | 18 | SpreadStepZoneStep:5, SpreadStepRangeZoneStep:4, SaveVarsZoneStep:1, FloorNameDropZoneStep:1, MoneySpawnZoneStep:1, ItemSpawnZoneStep:1 |
| tiny_tunnel | Tiny Tunnel | sim | 1 | 9 | 13 | SpreadStepZoneStep:4, SaveVarsZoneStep:1, FloorNameDropZoneStep:1, MoneySpawnZoneStep:1, ItemSpawnZoneStep:1, TeamSpawnZoneStep:1 |
| training_maze | Training Maze | sim | 1 | 0 | 1 | FloorNameDropZoneStep:1 |
| treacherous_mountain | Treacherous Mountain | sim | 4 | 20 | 18 | SpreadStepZoneStep:5, SpreadStepRangeZoneStep:3, SpreadHouseZoneStep:2, SaveVarsZoneStep:1, FloorNameDropZoneStep:1, MoneySpawnZoneStep:1 |
| trickster_woods | Trickster Woods | sim | 5 | 10 | 15 | SpreadStepZoneStep:5, RangeStepZoneStep:3, SpreadStepRangeZoneStep:3, SaveVarsZoneStep:2, FloorNameDropZoneStep:2, MoneySpawnZoneStep:2 |
| tropical_path | Tropical Path | sim | 3 | 4 | 8 | FloorNameDropZoneStep:2, SaveVarsZoneStep:1, MoneySpawnZoneStep:1, ItemSpawnZoneStep:1, TeamSpawnZoneStep:1, SpreadStepZoneStep:1 |
| uncharted_waters | Uncharted Waters | nao | 32 | 9 | 7 | SaveVarsZoneStep:16, FloorNameDropZoneStep:16, MoneySpawnZoneStep:16, ItemSpawnZoneStep:16, TeamSpawnZoneStep:16, TileSpawnZoneStep:16 |
| veiled_ridge | Veiled Ridge | sim | 5 | 17 | 17 | SpreadStepZoneStep:9, SpreadStepRangeZoneStep:3, SaveVarsZoneStep:2, FloorNameDropZoneStep:2, MoneySpawnZoneStep:2, ItemSpawnZoneStep:2 |
| wayward_wetlands | Wayward Wetlands | sim | 2 | 17 | 18 | SpreadStepZoneStep:8, SpreadStepRangeZoneStep:2, SaveVarsZoneStep:1, FloorNameDropZoneStep:1, MoneySpawnZoneStep:1, ItemSpawnZoneStep:1 |
| wisdom_road | Wisdom Road | nao | 1 | 12 | 6 | SaveVarsZoneStep:1, FloorNameDropZoneStep:1, MoneySpawnZoneStep:1, ItemSpawnZoneStep:1, TeamSpawnZoneStep:1, TileSpawnZoneStep:1 |

## Leitura para B2/B3

- B2 precisa de um executor de pipeline por segmento/andar: ler `ZoneSteps` por `FloorSpan` e despachar por tipo.
- B3 precisa substituir/parametrizar o layout fixo por passos de layout (`SpreadStepZoneStep`/`SpreadRoomZoneStep`/`SpreadHouseZoneStep`/`SpreadVaultZoneStep`/`SpreadBossZoneStep`).
- Os dados de spawn/item/trap ja existem em JSON; o executor deve poder consumi-los diretamente ou ler o GenStep canonico.