# Graph Report - src  (2026-11-12)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 513 nodes · 872 edges · 36 communities (5 shown, 31 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 5 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- EffectManager
- MenuHabilidades
- DungeonManager
- StatusEngine
- PokemonAI
- Personagem
- GerenciadorItensChao
- Player
- MenuBolsa
- DeveloperSandbox
- AudioManager
- ZoneLoader
- attackArea.js
- StatusIconsRenderer
- GerenciadorControles
- SkillWheelUI
- SkillEffectsEngine
- MiniMapManager
- Renderer
- TurnManager
- StatStageEngine
- SkillLogicEngine
- speciesData.js
- HUDManager
- HudLevelUp
- MenuGround
- MapStatusEngine
- RegenManager
- RespawnInimigos
- SkillData.js
- MapGeneratorPMDO
- AnimDataLoader
- PortraitRenderer
- CalculadoraCombate

## God Nodes (most connected - your core abstractions)
1. `MenuHabilidades` - 29 edges
2. `EffectManager` - 28 edges
3. `StatusEngine` - 25 edges
4. `GerenciadorItensChao` - 23 edges
5. `DungeonManager` - 22 edges
6. `Personagem` - 22 edges
7. `Player` - 22 edges
8. `MenuBolsa` - 22 edges
9. `DeveloperSandbox` - 19 edges
10. `AudioManager` - 17 edges

## Surprising Connections (you probably didn't know these)
- None detected - all connections are within the same source files.

## Import Cycles
- None detected.

## Communities (36 total, 31 thin omitted)

### Community 2 - "DungeonManager"
Cohesion: 0.13
Nodes (8): CHAVES_CHAO, DungeonManager, fnv1a64(), PAPEL_PAREDE_POR_MASCARA, RE_bswap64(), RE_fmix64(), RE_rotl64(), renoiseGet2D()

### Community 4 - "PokemonAI"
Cohesion: 0.09
Nodes (7): AITactic, AttackFoesPlan, DIRECOES_PMD, ExplorePlan, FollowLeaderPlan, PokemonAI, WaitPlan

### Community 12 - "attackArea.js"
Cohesion: 0.21
Nodes (9): alvoNaVisaoDoOlhar(), alvosVivos(), candidatosPorAlinhamento(), direction8(), faccaoDoAtor(), HITBOX_TYPES, HitboxEngine, vetorDoOlhar() (+1 more)

### Community 13 - "StatusIconsRenderer"
Cohesion: 0.22
Nodes (3): STAGE_ICONS, STATUS_ICONS_REGISTRO, StatusIconsRenderer

### Community 22 - "speciesData.js"
Cohesion: 0.39
Nodes (8): calcularHpMin(), calcularStatMin(), encontrarEspecie(), expAcumuladaEspecie(), expNecessariaEspecie(), GROWTH_GROUPS, nomeNormalizado(), statsDeEspecie()

## Knowledge Gaps
- **31 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Should `MenuHabilidades` be split into smaller, more focused modules?**
  _Cohesion score 0.14022988505747128 - nodes in this community are weakly interconnected._
- **Should `DungeonManager` be split into smaller, more focused modules?**
  _Cohesion score 0.12873563218390804 - nodes in this community are weakly interconnected._
- **Should `StatusEngine` be split into smaller, more focused modules?**
  _Cohesion score 0.14285714285714285 - nodes in this community are weakly interconnected._
- **Should `PokemonAI` be split into smaller, more focused modules?**
  _Cohesion score 0.08994708994708994 - nodes in this community are weakly interconnected._
- **Should `GerenciadorItensChao` be split into smaller, more focused modules?**
  _Cohesion score 0.14492753623188406 - nodes in this community are weakly interconnected._