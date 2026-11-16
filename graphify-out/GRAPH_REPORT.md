# Graph Report - POMD IDLE  (2026-11-12)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 577 nodes · 938 edges · 44 communities (7 shown, 37 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 30 edges (avg confidence: 0.78)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- Fases 1–5 do roadmap (ordem de execução)
- EffectManager
- MenuHabilidades
- DungeonManager
- PokemonAI
- StatusEngine
- Personagem
- GerenciadorItensChao
- Player
- MenuBolsa
- DeveloperSandbox
- Mapa de Arquivos e Diretórios (POMD IDLE)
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
- MenuGround
- StatStageEngine
- SkillLogicEngine
- speciesData.js
- HUDManager
- HudLevelUp
- MapStatusEngine
- RegenManager
- RespawnInimigos
- SkillData.js
- MapGeneratorPMDO
- AnimDataLoader
- PortraitRenderer
- CalculadoraCombate
- Execução do protótipo (Iniciar-Jogo.cmd, porta 8001)
- Controles do jogo (WASD/setas, F, Shift, Espaço)
- BUG-003 — números de dano flutuantes (corrigido 12/11)
- BUG-004 — 404 assets/ui/font.png (corrigido 12/11)
- BUG-005 — link googleapis.com quebrado (corrigido 12/11)
- Itens XL — Modo Ground (história) + Multijogador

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
- `Retorno antecipado categoria 3 (BUG central — skills de estado inertes)` --semantically_similar_to--> `Skills de categoria 3 desamputadas (mesmo pipeline de hitbox, dano 0)`  [INFERRED] [semantically similar]
  RELATORIO-SKILLS-2026-11-12.md → CHANGELOG.md
- `Item 8 — Refinamento TOTAL das skills (Sprint 0, esforço L)` --conceptually_related_to--> `Skills de categoria 3 desamputadas (mesmo pipeline de hitbox, dano 0)`  [INFERRED]
  ROADMAP.md → CHANGELOG.md
- `IA dos monstros — Dijkstra com custo de passo (reta 1, diagonal 2.5)` --conceptually_related_to--> `Paridade canônica RogueEssence ↔ POMD IDLE (tabela sistema a sistema)`  [INFERRED]
  CHANGELOG.md → ROADMAP.md
- `Leech Seed (73) — status leech_seed inexistente` --semantically_similar_to--> `Leech Seed implementado de verdade (OnTurnEnds → LeechSeedEvent)`  [INFERRED] [semantically similar]
  RELATORIO-SKILLS-2026-11-12.md → CHANGELOG.md
- `Menu GROUND — contextual de telha canônico (Proceed/Sair)` --conceptually_related_to--> `Paridade canônica RogueEssence ↔ POMD IDLE (tabela sistema a sistema)`  [INFERRED]
  CHANGELOG.md → ROADMAP.md

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Fases 1–3 do roadmap — itens de implementação em ordem** — roadmap_fases, roadmap_emotes, roadmap_fome, roadmap_armadilhas, roadmap_fov, roadmap_aliado, roadmap_save_load, roadmap_inventario [EXTRACTED 1.00]
- **Âncora híbrida de cabeça (V3) — Offsets Gen 1** — emoticons_offsets_pmdo_2026_11_12_head_anchor, emoticons_offsets_pmdo_2026_11_12_getHeadAnchor_v3, changelog_offsets_v3, relatorio_testes_2026_11_12_bug_006 [INFERRED 0.85]
- **Paridade canônica das skills (Sprint 0 / item 8)** — relatorio_visual_skills_2026_11_12_cobertura, relatorio_visual_skills_2026_11_12_backlog62, roadmap_item8_refinamento, relatorio_skills_2026_11_12_pipeline_skills [INFERRED 0.85]

## Communities (44 total, 37 thin omitted)

### Community 0 - "Fases 1–5 do roadmap (ordem de execução)"
Cohesion: 0.06
Nodes (35): Skills de categoria 3 desamputadas (mesmo pipeline de hitbox, dano 0), Clima canônico — mapStatus.js (11 climas, tint, tick de rodada), IA dos monstros — Dijkstra com custo de passo (reta 1, diagonal 2.5), Sistema canônico de skills (learnset por nível + 4 slots + PP), Itens no chão + pegar + usar (ROADMAP item 4 concluído), Leech Seed implementado de verdade (OnTurnEnds → LeechSeedEvent), Menu GROUND — contextual de telha canônico (Proceed/Sair), Reposição de inimigos — quota do andar (ProcessMapTurnEnd / RespawnFromEligibleEvent) (+27 more)

### Community 3 - "DungeonManager"
Cohesion: 0.13
Nodes (8): CHAVES_CHAO, DungeonManager, fnv1a64(), PAPEL_PAREDE_POR_MASCARA, RE_bswap64(), RE_fmix64(), RE_rotl64(), renoiseGet2D()

### Community 4 - "PokemonAI"
Cohesion: 0.09
Nodes (8): AITactic, AttackFoesPlan, DIRECOES_PMD, embaralharDirecoes(), ExplorePlan, FollowLeaderPlan, PokemonAI, WaitPlan

### Community 11 - "Mapa de Arquivos e Diretórios (POMD IDLE)"
Cohesion: 0.12
Nodes (17): Diagrama Do PMDO.md — arquitetura canônica PMDO, Mapa de Arquivos e Diretórios (POMD IDLE), pmd-rules.md — Regras Estritas do Projeto, pmdo-skill.md — lógica de habilidades e skills, Ícones de status — âncora oficial V3 + Offsets Gen 1 do SpriteCollab, BUG-006 — âncoras de sprite / Offsets 404, Formato .chara (OffsetData Center/Head/Hands por célula), FOLGA_ICONES_STATUS (hub fixa do ícone, −4 px) (+9 more)

### Community 14 - "attackArea.js"
Cohesion: 0.21
Nodes (9): alvoNaVisaoDoOlhar(), alvosVivos(), candidatosPorAlinhamento(), direction8(), faccaoDoAtor(), HITBOX_TYPES, HitboxEngine, vetorDoOlhar() (+1 more)

### Community 15 - "StatusIconsRenderer"
Cohesion: 0.22
Nodes (3): STAGE_ICONS, STATUS_ICONS_REGISTRO, StatusIconsRenderer

### Community 25 - "speciesData.js"
Cohesion: 0.39
Nodes (8): calcularHpMin(), calcularStatMin(), encontrarEspecie(), expAcumuladaEspecie(), expNecessariaEspecie(), GROWTH_GROUPS, nomeNormalizado(), statsDeEspecie()

## Knowledge Gaps
- **29 isolated node(s):** `Clima canônico — mapStatus.js (11 climas, tint, tick de rodada)`, `IA dos monstros — Dijkstra com custo de passo (reta 1, diagonal 2.5)`, `Sistema canônico de skills (learnset por nível + 4 slots + PP)`, `Itens no chão + pegar + usar (ROADMAP item 4 concluído)`, `Menu GROUND — contextual de telha canônico (Proceed/Sair)` (+24 more)
  These have ≤1 connection - possible missing edges. (Counts symbols only; 149 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **37 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **What connects `Clima canônico — mapStatus.js (11 climas, tint, tick de rodada)`, `IA dos monstros — Dijkstra com custo de passo (reta 1, diagonal 2.5)`, `Sistema canônico de skills (learnset por nível + 4 slots + PP)` to the rest of the system?**
  _29 weakly-connected nodes found - possible missing edges._
- **Should `Fases 1–5 do roadmap (ordem de execução)` be split into smaller, more focused modules?**
  _Cohesion score 0.06218487394957983 - nodes in this community are weakly interconnected._
- **Should `MenuHabilidades` be split into smaller, more focused modules?**
  _Cohesion score 0.14022988505747128 - nodes in this community are weakly interconnected._
- **Should `DungeonManager` be split into smaller, more focused modules?**
  _Cohesion score 0.12873563218390804 - nodes in this community are weakly interconnected._
- **Should `PokemonAI` be split into smaller, more focused modules?**
  _Cohesion score 0.09113300492610837 - nodes in this community are weakly interconnected._
- **Should `StatusEngine` be split into smaller, more focused modules?**
  _Cohesion score 0.14285714285714285 - nodes in this community are weakly interconnected._
- **Should `GerenciadorItensChao` be split into smaller, more focused modules?**
  _Cohesion score 0.14492753623188406 - nodes in this community are weakly interconnected._