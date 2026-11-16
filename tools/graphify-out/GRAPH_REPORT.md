# Graph Report - tools  (2026-11-12)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 594 nodes · 697 edges · 23 communities
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS · INFERRED: 3 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- test_status_headless.cjs
- ref_fs
- ref_path
- Burn
- test_regen_headless.cjs
- gerar_temas.py
- test_temas.js
- test_skills_headless.cjs
- import_spritecollab.py
- test_hitbox_headless.cjs
- extract_fx_assets.cjs
- test_itens_headless.cjs
- audit_vfx_coverage.js
- test_species_headless.cjs
- valida_runtime.js
- audit_visual.js
- export_skill_fx.js
- export_emitter_fx.js
- export_learnsets.js
- export_skill_effects.js
- test_vfx.js
- gerarItensPmdo.js
- scan_mojibake.cjs

## God Nodes (most connected - your core abstractions)
1. `main()` - 9 edges
2. `import_pokemon()` - 8 edges
3. `compor_legado()` - 7 edges
4. `Burn` - 7 edges
5. `Confuse` - 7 edges
6. `Freeze` - 7 edges
7. `Skull_Purple` - 7 edges
8. `Skull_White` - 7 edges
9. `Sleep` - 7 edges
10. `PacoteTile` - 6 edges

## Surprising Connections (you probably didn't know these)
- `get_file()` --calls--> `download_file()`  [INFERRED]
  import_spritecollab.py → download_gen1_sprites.py

## Import Cycles
- None detected.

## Communities (23 total, 0 thin omitted)

### Community 0 - "test_status_headless.cjs"
Cohesion: 0.04
Nodes (43): alvoF, animChamadas, animChamadas20, baseF, fs, inim, logs, maxHp10 (+35 more)

### Community 1 - "ref_fs"
Cohesion: 0.04
Nodes (33): areaFx, buckets, detailedNuloVfx, fs, fx, stats, fs, files (+25 more)

### Community 2 - "ref_path"
Cohesion: 0.05
Nodes (36): DST_JS, DST_JSON, DST_PNG, fs, out, path, DEST, fs (+28 more)

### Community 3 - "Burn"
Cohesion: 0.05
Nodes (42): Burn, bytes, dirs, file, frames, tileH, tileW, Confuse (+34 more)

### Community 4 - "test_regen_headless.cjs"
Cohesion: 0.05
Nodes (32): brutoInimigo8, brutoSqu, brutoSqu2, esperado6, fs, inimigo10, inimigo11, inimigo8 (+24 more)

### Community 5 - "gerar_temas.py"
Cohesion: 0.08
Nodes (17): colar(), compor_legado(), compor_tema(), ler_autotile(), main(), nome_bonito(), pacote(), PacoteTile (+9 more)

### Community 6 - "test_temas.js"
Cohesion: 0.07
Nodes (24): AUTO, codigoDungeon, comporCelula(), decodificarPNG(), fs, idxPrefixo, js, lerChunks() (+16 more)

### Community 7 - "test_skills_headless.cjs"
Cohesion: 0.06
Nodes (27): alvo, alvo3, doubleEdgeLv, equipadasUnicas, executou, fs, leechSeedLv, levelUpCalls (+19 more)

### Community 8 - "import_spritecollab.py"
Cohesion: 0.15
Nodes (18): download_file(), get_dex_names(), main(), process_single_pokemon(), atualizar_jogo_html(), generate_fallback_js(), get_file(), get_workspace_root() (+10 more)

### Community 9 - "test_hitbox_headless.cjs"
Cohesion: 0.07
Nodes (26): a, a2, a3, a4, a5, b, b2, b3 (+18 more)

### Community 10 - "extract_fx_assets.cjs"
Cohesion: 0.08
Nodes (22): beamDir, bgDir, dirIndexCache, DST_FX, DST_SFX, fallbackMap, faltandoSfx, fs (+14 more)

### Community 11 - "test_itens_headless.cjs"
Cohesion: 0.08
Nodes (15): coletou, fs, idSet, idsSpawnados, logs, maxHP, p, path (+7 more)

### Community 12 - "audit_vfx_coverage.js"
Cohesion: 0.08
Nodes (17): animRefCount, animSkills, areaFx, beams, cobertura, effects, faltantes, fs (+9 more)

### Community 13 - "test_species_headless.cjs"
Cohesion: 0.10
Nodes (13): e12, e3, fs, logs, p, pacote, path, r (+5 more)

### Community 14 - "valida_runtime.js"
Cohesion: 0.10
Nodes (16): bitsGridDe(), blocoReNoise, code, context, ESP_CHAO, exemplos, fnv1a64, fs (+8 more)

### Community 15 - "audit_visual.js"
Cohesion: 0.13
Nodes (11): areaFx, count, fs, fx, linhas, listEmitters(), manifest, manifestTxt (+3 more)

### Community 16 - "export_skill_fx.js"
Cohesion: 0.14
Nodes (13): allAnims, allSounds, collectFx(), DEST, DEST_JS, faltantes, fs, out (+5 more)

### Community 17 - "export_emitter_fx.js"
Cohesion: 0.18
Nodes (12): DEST, DEST_JS, DEST_STATS_JS, DEST_STATS_JSON, fs, meleePush(), out, path (+4 more)

### Community 18 - "export_learnsets.js"
Cohesion: 0.17
Nodes (11): DEST_ELEMENTS_JS, DEST_JS, DEST_JSON, elementMap, fs, MONSTERS, out, path (+3 more)

### Community 19 - "export_skill_effects.js"
Cohesion: 0.17
Nodes (10): counts, DEST_JS, DEST_JSON, fs, out, path, STAT_MAP, topUnsupported (+2 more)

### Community 20 - "test_vfx.js"
Cohesion: 0.20
Nodes (9): errors, fs, particleDir, particlePngs, path, ROOT, sfxDir, sfxOggs (+1 more)

### Community 21 - "gerarItensPmdo.js"
Cohesion: 0.25
Nodes (7): DEST, EXTRA_ITENS, fs, linhas, path, TRAD_PT, traducoesPt

### Community 22 - "scan_mojibake.cjs"
Cohesion: 0.25
Nodes (7): bad, exts, fs, markers, path, ROOT, walk()

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Should `test_status_headless.cjs` be split into smaller, more focused modules?**
  _Cohesion score 0.0392156862745098 - nodes in this community are weakly interconnected._
- **Should `ref_fs` be split into smaller, more focused modules?**
  _Cohesion score 0.041666666666666664 - nodes in this community are weakly interconnected._
- **Should `ref_path` be split into smaller, more focused modules?**
  _Cohesion score 0.046511627906976744 - nodes in this community are weakly interconnected._
- **Should `Burn` be split into smaller, more focused modules?**
  _Cohesion score 0.046511627906976744 - nodes in this community are weakly interconnected._
- **Should `test_regen_headless.cjs` be split into smaller, more focused modules?**
  _Cohesion score 0.05 - nodes in this community are weakly interconnected._
- **Should `gerar_temas.py` be split into smaller, more focused modules?**
  _Cohesion score 0.08232118758434548 - nodes in this community are weakly interconnected._
- **Should `test_temas.js` be split into smaller, more focused modules?**
  _Cohesion score 0.06653225806451613 - nodes in this community are weakly interconnected._