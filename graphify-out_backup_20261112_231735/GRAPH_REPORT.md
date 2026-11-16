# Graph Report - POMD IDLE  (2026-11-12)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 2322 nodes · 4176 edges · 173 communities (112 shown, 61 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 37 edges (avg confidence: 0.84)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- GraphicsManager
- orchestrate.py
- test_status_headless.cjs
- Path
- Burn
- CharAnimation
- test_regen_headless.cjs
- _CharAnimation.cs
- Any
- PlanError
- run_batch
- Loc
- timestamp
- test_temas.js
- test_skills_headless.cjs
- EffectManager
- MenuHabilidades
- DungeonManager
- test_hitbox_headless.cjs
- StaticCharAnimation
- gerar_temas.py
- StatusEngine
- PokemonAI
- phases
- Personagem
- extract_fx_assets.cjs
- run_worker
- GerenciadorItensChao
- test_itens_headless.cjs
- Player
- MenuBolsa
- AnimDataBase
- IPlaceableAnimData
- IEnumerable
- test_species_headless.cjs
- valida_runtime.js
- playbooks.yaml
- import_spritecollab.py
- DeveloperSandbox
- number
- diagram.py
- ref_fs
- ref_path
- AudioManager
- ZoneLoader
- json
- CharAnimIdle
- attackArea.js
- standard
- StatusIconsRenderer
- AssetType
- audit_vfx_coverage.js
- audit_visual.js
- _PlaybookYamlReader
- GerenciadorControles
- export_skill_fx.js
- ollama-deepseek
- aggressive
- playbooks
- SkillWheelUI
- export_emitter_fx.js
- ollama-qwen
- AnimData
- BeamAnimData
- BGAnimData
- SkillEffectsEngine
- MiniMapManager
- Renderer
- diagnostico_quinas.js
- export_learnsets.js
- export_skill_effects.js
- quota
- build_invocation
- ref_renoise.py
- gerar_zone_spawns.cjs
- TurnManager
- ItemAnimData
- ObjAnimData
- CharAnimAction
- StatStageEngine
- export_skill_statuses.js
- test_vfx.js
- CharAnimPose
- SkillLogicEngine
- speciesData.js
- HUDManager
- HudLevelUp
- MenuGround
- MapStatusEngine
- audit_vfx_by_category.js
- advisor-escalation
- cascade
- assets/statusico/manifest.json
- CharAnimNone
- GameZoom
- opencode.json
- RegenManager
- RespawnInimigos
- gerarItensPmdo.js
- render_visual_report.js
- scan_mojibake.cjs
- parallel-worktrees
- plan-big-execute-small
- plan-execute
- scout-then-build
- playbook_structure_errors
- Arrow_Down_Green
- Arrow_Down_Purple
- Arrow_Down_Red
- Arrow_Down_White
- Arrow_Down_Yellow
- Arrow_Up_Green
- Arrow_Up_Pink
- Arrow_Up_Purple
- Arrow_Up_Red
- Arrow_Up_White
- Arrow_Up_Yellow
- Burn
- Confuse
- Freeze
- Skull_Purple
- Skull_White
- Sleep
- CharAnimDrop
- CharAnimKidnap
- CharAnimSpin
- download_gen1_sprites.py
- export_beam_fx.js
- export_monster_stats.js
- test_map_gen.js
- CharAnimKnockback
- CharAnimThrown
- SkillData.js
- MapGeneratorPMDO
- extrair_stage_icons.js
- extrair_status_icons.js
- models
- AnimDataLoader
- PortraitRenderer
- export_growth_tables.js
- CalculadoraCombate
- rules
- Bulbasaur/AnimData.js
- Charmander/AnimData.js
- Cyndaquil/AnimData.js
- Pikachu/AnimData.js
- Squirtle/AnimData.js

## God Nodes (most connected - your core abstractions)
1. `GraphicsManager` - 116 edges
2. `PlanError` - 70 edges
3. `CharAnimation` - 51 edges
4. `main()` - 50 edges
5. `run_worker()` - 40 edges
6. `AnimDataBase` - 39 edges
7. `run_batch()` - 33 edges
8. `MenuHabilidades` - 29 edges
9. `EffectManager` - 28 edges
10. `StatusEngine` - 25 edges

## Surprising Connections (you probably didn't know these)
- `get_file()` --calls--> `download_file()`  [INFERRED]
  tools/import_spritecollab.py → tools/download_gen1_sprites.py

## Import Cycles
- None detected.

## Communities (173 total, 61 thin omitted)

### Community 0 - "GraphicsManager"
Cohesion: 0.03
Nodes (53): GraphicsManager, Arrows, BattleFactors, Buttons, CharaIndex, CursedSE, Cursor, DamageFont (+45 more)

### Community 1 - "orchestrate.py"
Cohesion: 0.07
Nodes (48): atomic_write_text(), bundled_playbooks_path(), _cached_playbooks(), classify_failure(), dirty_checkout(), doctor_payload(), effective_playbooks_path(), effective_run_state() (+40 more)

### Community 2 - "test_status_headless.cjs"
Cohesion: 0.04
Nodes (43): alvoF, animChamadas, animChamadas20, baseF, fs, inim, logs, maxHp10 (+35 more)

### Community 3 - "Path"
Cohesion: 0.10
Nodes (46): capture_diff(), checkout_root(), checkout_snapshot(), claude_project_folder(), clean_payload(), cleanup_current_folders(), cleanup_refusal(), covers() (+38 more)

### Community 4 - "Burn"
Cohesion: 0.05
Nodes (42): Burn, bytes, dirs, file, frames, tileH, tileW, Confuse (+34 more)

### Community 5 - "CharAnimation"
Cohesion: 0.06
Nodes (20): CharAnimation, ActionDone, ActionPassed, AnimFrameType, AnimHitTime, AnimReturnTime, AnimRushTime, AnimTotalTime (+12 more)

### Community 6 - "test_regen_headless.cjs"
Cohesion: 0.05
Nodes (32): brutoInimigo8, brutoSqu, brutoSqu2, esperado6, fs, inimigo10, inimigo11, inimigo8 (+24 more)

### Community 7 - "_CharAnimation.cs"
Cohesion: 0.07
Nodes (18): CharAnimDropDash, CharAnimGhostDash, CharAnimKidnapDash, ActionDone, CharAnimLeapingDash, CharAnimRush, CharAnimSwitch, ActionDone (+10 more)

### Community 8 - "Any"
Cohesion: 0.12
Nodes (34): add_token_totals(), budget_text(), cell(), change_text(), classify_result(), concerns(), counted(), extract_details() (+26 more)

### Community 9 - "PlanError"
Cohesion: 0.13
Nodes (31): add_note(), available_builtin_providers(), check_custom_safety(), choose_provider(), enforce_strategy(), estimated_prompt_tokens(), lead_identity(), load_task() (+23 more)

### Community 10 - "run_batch"
Cohesion: 0.12
Nodes (19): atomic_write_json(), BatchState, budget_payload(), BudgetTracker, default_run_dir(), detach_run(), install_interruption_handlers(), load_orchestration_budget() (+11 more)

### Community 11 - "Loc"
Cohesion: 0.08
Nodes (12): CharAnimWalk, ActionDone, ActionPassed, AnimFrameType, MovingCharAnimation, CharLoc, CharLocFrom, FromLoc (+4 more)

### Community 12 - "timestamp"
Cohesion: 0.11
Nodes (29): claude_quota(), codex_home(), codex_quota(), editor_usage(), extract_session(), file_signature(), load_prices(), local_clock() (+21 more)

### Community 13 - "test_temas.js"
Cohesion: 0.07
Nodes (24): AUTO, codigoDungeon, comporCelula(), decodificarPNG(), fs, idxPrefixo, js, lerChunks() (+16 more)

### Community 14 - "test_skills_headless.cjs"
Cohesion: 0.06
Nodes (27): alvo, alvo3, doubleEdgeLv, equipadasUnicas, executou, fs, leechSeedLv, levelUpCalls (+19 more)

### Community 17 - "DungeonManager"
Cohesion: 0.13
Nodes (8): CHAVES_CHAO, DungeonManager, fnv1a64(), PAPEL_PAREDE_POR_MASCARA, RE_bswap64(), RE_fmix64(), RE_rotl64(), renoiseGet2D()

### Community 18 - "test_hitbox_headless.cjs"
Cohesion: 0.07
Nodes (26): a, a2, a3, a4, a5, b, b2, b3 (+18 more)

### Community 19 - "StaticCharAnimation"
Cohesion: 0.07
Nodes (22): CharAnimDefeated, ActionDone, ActionPassed, AnimFrameType, CharAnimFly, ActionDone, ActionPassed, AnimFrameType (+14 more)

### Community 20 - "gerar_temas.py"
Cohesion: 0.12
Nodes (12): colar(), compor_legado(), compor_tema(), ler_autotile(), main(), nome_bonito(), pacote(), PacoteTile (+4 more)

### Community 22 - "PokemonAI"
Cohesion: 0.09
Nodes (7): AITactic, AttackFoesPlan, DIRECOES_PMD, ExplorePlan, FollowLeaderPlan, PokemonAI, WaitPlan

### Community 23 - "phases"
Cohesion: 0.32
Nodes (25): phases, phases, phases, phases, phases, after, does, effort (+17 more)

### Community 25 - "extract_fx_assets.cjs"
Cohesion: 0.08
Nodes (22): beamDir, bgDir, dirIndexCache, DST_FX, DST_SFX, fallbackMap, faltandoSfx, fs (+14 more)

### Community 26 - "run_worker"
Cohesion: 0.14
Nodes (12): changed_paths(), CheckoutRegistry, close_process_job(), exit_code_of(), feed_stdin(), ProcessRegistry, resume_windows_process(), run_worker() (+4 more)

### Community 28 - "test_itens_headless.cjs"
Cohesion: 0.08
Nodes (15): coletou, fs, idSet, idsSpawnados, logs, maxHP, p, path (+7 more)

### Community 31 - "AnimDataBase"
Cohesion: 0.12
Nodes (9): AnimDataBase, Alpha, AnimDir, AnimFlip, AnimIndex, AssetType, EndFrame, FrameTime (+1 more)

### Community 32 - "IPlaceableAnimData"
Cohesion: 0.11
Nodes (13): IPlaceableAnimData, Alpha, AnimDir, AnimFlip, AnimIndex, AssetType, EndFrame, FrameTime (+5 more)

### Community 33 - "IEnumerable"
Cohesion: 0.16
Nodes (9): CharAnimJump, ActionDone, ActionPassed, AnimFrameType, CharAnimWarp, ActionDone, ActionPassed, AnimFrameType (+1 more)

### Community 34 - "test_species_headless.cjs"
Cohesion: 0.10
Nodes (13): e12, e3, fs, logs, p, pacote, path, r (+5 more)

### Community 35 - "valida_runtime.js"
Cohesion: 0.10
Nodes (16): bitsGridDe(), blocoReNoise, code, context, ESP_CHAO, exemplos, fnv1a64, fs (+8 more)

### Community 36 - "playbooks.yaml"
Cohesion: 0.10
Nodes (19): budget, warnAt, whenLow, goal, passive, askAboveWorkers, checkEveryMinutes, prefer (+11 more)

### Community 37 - "import_spritecollab.py"
Cohesion: 0.21
Nodes (14): atualizar_jogo_html(), generate_fallback_js(), get_file(), get_workspace_root(), import_pokemon(), listar_instalados(), load_pmdo_monster_database(), main() (+6 more)

### Community 39 - "number"
Cohesion: 0.15
Nodes (18): build_report(), cached_tokens(), collect_run(), diff_stats(), extract_metrics(), file_bytes(), last_line(), normalized_usage() (+10 more)

### Community 40 - "diagram.py"
Cohesion: 0.25
Nodes (12): arrow(), down_head(), escaped(), label(), main(), mark(), node(), plural() (+4 more)

### Community 41 - "ref_fs"
Cohesion: 0.11
Nodes (10): fs, s, fs, files, fs, fs, out, fixed (+2 more)

### Community 43 - "ref_path"
Cohesion: 0.11
Nodes (13): curados, fs, path, fs, path, fs, hits, path (+5 more)

### Community 46 - "json"
Cohesion: 0.22
Nodes (9): covers(), full_hook_output(), hook_output(), main(), mode_is_off(), orchestrations_home(), read_state(), session_state_filename() (+1 more)

### Community 48 - "CharAnimIdle"
Cohesion: 0.13
Nodes (9): CharAbsentAnim, CharAnimIdle, ActionDone, ActionPassed, AnimFrameType, InPlace, IdleAnimAction, AnimFrameType (+1 more)

### Community 49 - "attackArea.js"
Cohesion: 0.21
Nodes (9): alvoNaVisaoDoOlhar(), alvosVivos(), candidatosPorAlinhamento(), direction8(), faccaoDoAtor(), HITBOX_TYPES, HitboxEngine, vetorDoOlhar() (+1 more)

### Community 50 - "standard"
Cohesion: 0.21
Nodes (16): tiers, effort, model, agy, claude, effort, model, tiers (+8 more)

### Community 51 - "StatusIconsRenderer"
Cohesion: 0.22
Nodes (3): STAGE_ICONS, STATUS_ICONS_REGISTRO, StatusIconsRenderer

### Community 52 - "AssetType"
Cohesion: 0.13
Nodes (15): AssetType, All, Autotile, Beam, BG, Chara, Count, Font (+7 more)

### Community 53 - "audit_vfx_coverage.js"
Cohesion: 0.13
Nodes (12): animRefCount, animSkills, areaFx, beams, cobertura, effects, faltantes, fs (+4 more)

### Community 54 - "audit_visual.js"
Cohesion: 0.13
Nodes (11): areaFx, count, fs, fx, linhas, listEmitters(), manifest, manifestTxt (+3 more)

### Community 57 - "export_skill_fx.js"
Cohesion: 0.14
Nodes (13): allAnims, allSounds, collectFx(), DEST, DEST_JS, faltantes, fs, out (+5 more)

### Community 58 - "ollama-deepseek"
Cohesion: 0.17
Nodes (13): adapters, ollama-deepseek, args, command, effort, label, model, models (+5 more)

### Community 59 - "aggressive"
Cohesion: 0.15
Nodes (13): name, order, summary, name, order, summary, profiles, aggressive (+5 more)

### Community 60 - "playbooks"
Cohesion: 0.15
Nodes (13): avoidWhen, goal, name, pickWhen, saves, avoidWhen, goal, name (+5 more)

### Community 63 - "export_emitter_fx.js"
Cohesion: 0.18
Nodes (12): DEST, DEST_JS, DEST_STATS_JS, DEST_STATS_JSON, fs, meleePush(), out, path (+4 more)

### Community 64 - "ollama-qwen"
Cohesion: 0.18
Nodes (12): ollama-qwen, ollama-qwen, args, command, effort, label, model, models (+4 more)

### Community 65 - "AnimData"
Cohesion: 0.26
Nodes (3): AnimData, AnimIndex, AssetType

### Community 66 - "BeamAnimData"
Cohesion: 0.26
Nodes (3): BeamAnimData, AnimIndex, AssetType

### Community 67 - "BGAnimData"
Cohesion: 0.26
Nodes (3): BGAnimData, AnimIndex, AssetType

### Community 71 - "diagnostico_quinas.js"
Cohesion: 0.17
Nodes (9): COBERTURA_CHAO, COBERTURA_PAREDE, context, fs, gerador, hist, MAPAS, mapGenCode (+1 more)

### Community 72 - "export_learnsets.js"
Cohesion: 0.17
Nodes (11): DEST_ELEMENTS_JS, DEST_JS, DEST_JSON, elementMap, fs, MONSTERS, out, path (+3 more)

### Community 73 - "export_skill_effects.js"
Cohesion: 0.17
Nodes (10): counts, DEST_JS, DEST_JSON, fs, out, path, STAT_MAP, topUnsupported (+2 more)

### Community 74 - "quota"
Cohesion: 0.22
Nodes (11): quota, quota, criticalThreshold, onBothCritical, planEnds, spareMinLeft, spareWithinHours, stopAt (+3 more)

### Community 75 - "build_invocation"
Cohesion: 0.29
Nodes (10): agy_quota(), build_invocation(), command_help(), command_output(), json_values(), probe_agy_quota(), probe_claude_quota(), resolve_executable() (+2 more)

### Community 76 - "ref_renoise.py"
Cohesion: 0.25
Nodes (5): byteswap64(), fmix(), renoise_get2d(), rotl(), select_tile_variant()

### Community 77 - "gerar_zone_spawns.cjs"
Cohesion: 0.18
Nodes (8): chavePorDex, dexPorEspecie, fs, loaderTxt, nomePorEspecie, path, saida, zonas

### Community 79 - "ItemAnimData"
Cohesion: 0.31
Nodes (3): ItemAnimData, AnimIndex, AssetType

### Community 80 - "ObjAnimData"
Cohesion: 0.31
Nodes (3): ObjAnimData, AnimIndex, AssetType

### Community 81 - "CharAnimAction"
Cohesion: 0.22
Nodes (6): CharAnimAction, ActionDone, ActionPassed, AnimFrameType, BaseFrameType, InPlace

### Community 83 - "export_skill_statuses.js"
Cohesion: 0.20
Nodes (9): BASICOS, byBasic, DEST_JS, DEST_JSON, discarded, fs, out, path (+1 more)

### Community 84 - "test_vfx.js"
Cohesion: 0.20
Nodes (9): errors, fs, particleDir, particlePngs, path, ROOT, sfxDir, sfxOggs (+1 more)

### Community 85 - "CharAnimPose"
Cohesion: 0.22
Nodes (6): CharAnimPose, ActionDone, ActionPassed, AnimFrameType, BaseFrameType, PoseTime

### Community 87 - "speciesData.js"
Cohesion: 0.39
Nodes (8): calcularHpMin(), calcularStatMin(), encontrarEspecie(), expAcumuladaEspecie(), expNecessariaEspecie(), GROWTH_GROUPS, nomeNormalizado(), statsDeEspecie()

### Community 92 - "audit_vfx_by_category.js"
Cohesion: 0.22
Nodes (6): areaFx, buckets, detailedNuloVfx, fs, fx, stats

### Community 93 - "advisor-escalation"
Cohesion: 0.25
Nodes (8): avoidWhen, goal, name, next, pickWhen, saves, source, advisor-escalation

### Community 94 - "cascade"
Cohesion: 0.25
Nodes (8): avoidWhen, goal, name, next, pickWhen, saves, source, cascade

### Community 95 - "assets/statusico/manifest.json"
Cohesion: 0.25
Nodes (7): Arrow_Down_Pink, bytes, dirs, file, frames, tileH, tileW

### Community 96 - "CharAnimNone"
Cohesion: 0.25
Nodes (5): CharAnimNone, ActionDone, ActionPassed, AnimFrameType, BaseFrameType

### Community 97 - "GameZoom"
Cohesion: 0.25
Nodes (8): GameZoom, x1, x2Far, x2Near, x4Far, x4Near, x8Far, x8Near

### Community 98 - "opencode.json"
Cohesion: 0.25
Nodes (7): instructions, mcp, servers, command, type, $schema, playwright

### Community 101 - "gerarItensPmdo.js"
Cohesion: 0.25
Nodes (7): DEST, EXTRA_ITENS, fs, linhas, path, TRAD_PT, traducoesPt

### Community 102 - "render_visual_report.js"
Cohesion: 0.25
Nodes (5): count, fs, linhas, md, ordem

### Community 103 - "scan_mojibake.cjs"
Cohesion: 0.25
Nodes (7): bad, exts, fs, markers, path, ROOT, walk()

### Community 104 - "parallel-worktrees"
Cohesion: 0.29
Nodes (7): avoidWhen, goal, name, next, pickWhen, saves, parallel-worktrees

### Community 105 - "plan-big-execute-small"
Cohesion: 0.29
Nodes (7): avoidWhen, goal, name, pickWhen, saves, source, plan-big-execute-small

### Community 106 - "plan-execute"
Cohesion: 0.29
Nodes (7): avoidWhen, goal, name, next, pickWhen, saves, plan-execute

### Community 107 - "scout-then-build"
Cohesion: 0.29
Nodes (7): scout-then-build, avoidWhen, goal, name, next, pickWhen, saves

### Community 108 - "playbook_structure_errors"
Cohesion: 0.67
Nodes (7): playbook_structure_errors(), mapping(), named(), problem(), quota(), strings(), tiers()

### Community 110 - "Arrow_Down_Green"
Cohesion: 0.29
Nodes (7): Arrow_Down_Green, bytes, dirs, file, frames, tileH, tileW

### Community 111 - "Arrow_Down_Purple"
Cohesion: 0.29
Nodes (7): Arrow_Down_Purple, bytes, dirs, file, frames, tileH, tileW

### Community 112 - "Arrow_Down_Red"
Cohesion: 0.29
Nodes (7): Arrow_Down_Red, bytes, dirs, file, frames, tileH, tileW

### Community 113 - "Arrow_Down_White"
Cohesion: 0.29
Nodes (7): Arrow_Down_White, bytes, dirs, file, frames, tileH, tileW

### Community 114 - "Arrow_Down_Yellow"
Cohesion: 0.29
Nodes (7): Arrow_Down_Yellow, bytes, dirs, file, frames, tileH, tileW

### Community 115 - "Arrow_Up_Green"
Cohesion: 0.29
Nodes (7): Arrow_Up_Green, bytes, dirs, file, frames, tileH, tileW

### Community 116 - "Arrow_Up_Pink"
Cohesion: 0.29
Nodes (7): Arrow_Up_Pink, bytes, dirs, file, frames, tileH, tileW

### Community 117 - "Arrow_Up_Purple"
Cohesion: 0.29
Nodes (7): Arrow_Up_Purple, bytes, dirs, file, frames, tileH, tileW

### Community 118 - "Arrow_Up_Red"
Cohesion: 0.29
Nodes (7): Arrow_Up_Red, bytes, dirs, file, frames, tileH, tileW

### Community 119 - "Arrow_Up_White"
Cohesion: 0.29
Nodes (7): Arrow_Up_White, bytes, dirs, file, frames, tileH, tileW

### Community 120 - "Arrow_Up_Yellow"
Cohesion: 0.29
Nodes (7): Arrow_Up_Yellow, bytes, dirs, file, frames, tileH, tileW

### Community 121 - "Burn"
Cohesion: 0.29
Nodes (7): Burn, bytes, dirs, file, frames, tileH, tileW

### Community 122 - "Confuse"
Cohesion: 0.29
Nodes (7): Confuse, bytes, dirs, file, frames, tileH, tileW

### Community 123 - "Freeze"
Cohesion: 0.29
Nodes (7): Freeze, bytes, dirs, file, frames, tileH, tileW

### Community 124 - "Skull_Purple"
Cohesion: 0.29
Nodes (7): Skull_Purple, bytes, dirs, file, frames, tileH, tileW

### Community 125 - "Skull_White"
Cohesion: 0.29
Nodes (7): Skull_White, bytes, dirs, file, frames, tileH, tileW

### Community 126 - "Sleep"
Cohesion: 0.29
Nodes (7): Sleep, bytes, dirs, file, frames, tileH, tileW

### Community 127 - "CharAnimDrop"
Cohesion: 0.29
Nodes (4): CharAnimDrop, ActionDone, ActionPassed, AnimFrameType

### Community 128 - "CharAnimKidnap"
Cohesion: 0.29
Nodes (4): CharAnimKidnap, ActionDone, ActionPassed, AnimFrameType

### Community 129 - "CharAnimSpin"
Cohesion: 0.29
Nodes (4): CharAnimSpin, ActionDone, ActionPassed, AnimFrameType

### Community 130 - "download_gen1_sprites.py"
Cohesion: 0.48
Nodes (4): download_file(), get_dex_names(), main(), process_single_pokemon()

### Community 131 - "export_beam_fx.js"
Cohesion: 0.29
Nodes (6): DST_JS, DST_JSON, DST_PNG, fs, out, path

### Community 132 - "export_monster_stats.js"
Cohesion: 0.29
Nodes (6): auto, DEST, fs, out, path, SRC

### Community 133 - "test_map_gen.js"
Cohesion: 0.29
Nodes (6): context, fn, fs, gerador, mapGenCode, path

### Community 134 - "CharAnimKnockback"
Cohesion: 0.40
Nodes (4): CharAnimKnockback, ActionDone, ActionPassed, AnimFrameType

### Community 135 - "CharAnimThrown"
Cohesion: 0.40
Nodes (4): CharAnimThrown, ActionDone, ActionPassed, AnimFrameType

### Community 138 - "extrair_stage_icons.js"
Cohesion: 0.33
Nodes (5): DEST, fs, manifestPath, path, targets

### Community 139 - "extrair_status_icons.js"
Cohesion: 0.33
Nodes (5): DEST, fs, manifest, path, targets

### Community 140 - "models"
Cohesion: 0.40
Nodes (5): models, agy, claude, ollama-deepseek, ollama-qwen

### Community 144 - "export_growth_tables.js"
Cohesion: 0.40
Nodes (4): DEST, fs, path, tableMap

### Community 147 - "rules"
Cohesion: 0.67
Nodes (3): rules, if, use

## Knowledge Gaps
- **195 isolated node(s):** `Arrows`, `BattleFactors`, `Buttons`, `CharaIndex`, `CursedSE` (+190 more)
  These have ≤1 connection - possible missing edges. (Counts symbols only; 1163 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **61 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `GraphicsManager` connect `GraphicsManager` to `GameZoom`, `_CharAnimation.cs`, `List`, `Loc`, `CharID`, `GraphicsManager.ClearCaches`, `BaseSheet`, `GameZoom`, `GraphicsManager.InitBase`, `AssetType`, `GraphicsManager.GetBeam`, `GraphicsManager.SaveScreenshot`, `GraphicsManager.DisposeCachedObject`, `AssetType`?**
  _High betweenness centrality (0.029) - this node is a cross-community bridge._
- **What connects `Arrows`, `BattleFactors`, `Buttons` to the rest of the system?**
  _195 weakly-connected nodes found - possible missing edges._
- **Should `GraphicsManager` be split into smaller, more focused modules?**
  _Cohesion score 0.031746031746031744 - nodes in this community are weakly interconnected._
- **Why does `CharAnimation` connect `CharAnimation` to `IPlaceableAnimData`, `IEnumerable`, `_CharAnimation.cs`, `List`, `Loc`, `StaticCharAnimation`?**
  _High betweenness centrality (0.012) - this node is a cross-community bridge._
- **Should `orchestrate.py` be split into smaller, more focused modules?**
  _Cohesion score 0.06861239119303636 - nodes in this community are weakly interconnected._
- **Why does `CharAnimIdle` connect `CharAnimIdle` to `StaticCharAnimation`, `List`, `Loc`, `_CharAnimation.cs`?**
  _High betweenness centrality (0.005) - this node is a cross-community bridge._
- **Should `test_status_headless.cjs` be split into smaller, more focused modules?**
  _Cohesion score 0.0392156862745098 - nodes in this community are weakly interconnected._