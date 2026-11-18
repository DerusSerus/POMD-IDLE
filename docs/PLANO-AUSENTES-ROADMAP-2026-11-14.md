# Plano de implementação dos termos PMDO faltantes — v2 (2026-11-14)

Fonte: dump canônico `0.8.12`, `third_party/PMDOSetup/PMDO/Data/Skill/*.json`, 883 skills.

Contagem: "**#skills afetadas**" = quantas skills do dump usam aquela classe (não as ocorrências brutas).

---

## T1 — Essencial (agora) — aprox. 450 skills afetadas

| Item | Skills | O que é |
|------|--------|---------|
| `AdditionalEffectState` + `AdditionalEvent` | 145 + 132 | Efeito secundário com chance (chance de status ou stat-change) — sem isso, estas skills são apenas dano. Exemplo: `Acid (51)` — 40 de dano + 35% de baixar Special Defense |
| Crítico básico | todas (500+) | O motor PMDO multiplica o dano em crítico (1/8 chance, ×~1.5). O nosso motor atual não tem nenhuma probabilidade de crítico |
| `BoostCriticalEvent` | 24 | Modifica a chance crítica de uma skill específica — `AddCrit: 1`. Efeito: dobra a chance do crítico naquela habilidade. Exemplo: `Air Slash (403)`, `Slash (163)`, `Razor Leaf (75)`, `Night Slash (400)`, `Blaze Kick (299)` |

## T2 — Muito úteis — aprox. 105 skills afetadas

| Item | Skills | O que é |
|------|--------|---------|
| `RemoveTerrainStateEvent` | 81 | `FoliageTerrainState` (51 skills: corta ervas), `WallTerrainState` (30: quebra muro), `LavaTerrainState` (13), `WaterTerrainState` (5), `AbyssTerrainState` (5). **Pulado em 2026-11-14**: o nosso motor não tem sistema de terreno por tile (grama/muro/lava/água não existem como estado); implementar só valeria com um terreno mínimo primeiro. Decisão do usuário: pular agora. |
| `AddContextStateEvent` | 14 | Adiciona um "context state" às skills em si, geralmente usado para status customizados não-de-b batalha (ex: campo de gelo, ungarimor, etc.) |
| `SetAccuracyEvent` | 3 | Reduz a precisão de uma skill específica para 50% (permanente) — `Blizzard`, `Hurricane`, `Thunder` |
| `OHKODamageEvent` | 4 | Dano igual ao HP máximo do alvo — `Horn Drill`, `Fissure`, `Guillotine`, `Sheer Cold` |
| `RepeatHitEvent` | 2 | Aumenta o dano a cada golpe consecutivo (progressão autorefeerdada) — `Fury Cutter`, `Echoed Voice` |

## T3 — Pouco impacto coletivo / nicho — aprox. 90 skills afetadas

Estado verificado em 2026-11-15 (contra `skill_effects_data.js`, `SkillLogic.js`, `statusEngine.js`, `statStages.js`, `attackArea.js`):

### T3.1. `BoostCriticalEvent` (24 skills) — **CONCLUÍDO (2026-11-15)**
`AddCrit: 1` — com que padrão crítico elevado na skill;
Skills: id 2 Karate Chop, id 13 Razor Wind, id 30 Horn Attack, id 75 Razor Leaf, id 152 Crabhammer, id 163 Slash, id 400 Night Slash, id 421 Shadow Claw, id 427 Psycho Cut, id 444 Stone Edge, id 454 Attack Order, id 460 Spacial Rend, id 480 Storm Throw, id 524 Frost Breath, id 529 Drill Run, id 870 Flower Trick, id 895 Aqua Cutter, id 177 Aeroblast, id 238 Cross Chop, id 299 Blaze Kick, id 314 Air Cutter, id 342 Poison Tail, id 348 Leaf Blade, id 440 Cross Poison.
Implementação: `SkillLogic.js` — `pack.critBoost` (do dump) e chance 1/8, 1/4, 1/2 ou inteiro por AddCrit/FocusEnergy acumulado.

### T3.2. `HPRecoilEvent` (11 skills) — **CONCLUÍDO (2026-11-15)**
`Fraction: N` + `MaxHP: true|false` — o atacante sofre recuam;
Skills: id 36 Take Down, id 38 Double-Edge, id 66 Submission, id 344 Volt Tackle, id 394 Flare Blitz, id 413 Brave Bird, id 452 Wood Hammer, id 457 Head Smash, id 528 Wild Charge, id 617 Light of Ruin, id 834 Wave Crash.
Implementação: `skillEffects.js` `case 'recoil'` — `maxHP/N` do atacante.

### T3.3. `RemoveStatusBattleEvent` (14 skills) — **CONCLUÍDO (2026-11-18)**
`StatusID + AffectTarget` — remove um status do alvo; no ROM exemplo: Brick Break quebra Reflect;
Skills: id 229 Rapid Spin, id 255 Spit Up, id 256 Swallow, id 265 Smelling Salts, id 280 Brick Break, id 364 Feint, id 432 Defog, id 467 Shadow Force, id 479 Smack Down, id 503 Scald, id 566 Phantom Force, id 664 Sparkling Aria, id 866 Mortal Spin, id 887 Hyper Drill.
Implementação (2026-11-18): as seis barreiras canônicas passaram a existir em `STATUS_PMDO` com os counters dos JSONs do PMDO (reflect 10, light_screen 10, mist 15, wide_guard 5, quick_guard 5, all_protect 3); `estandoProtegido` lê as flags da definição; `removerStatusEm` também solta vínculos `bind/wrap/clamp/salt_cure` em `contaVinculo`. Handler `RemoveStatusBattleEvent` já existia. Validação: harness T3.3 19/19.

### T3.4. `RemoveTrapEvent` (14 skills) — **CONCLUÍDO (2026-11-18)**
Sem parâmetros relevantes — remove armadilhas no tile;
Skills: id 89 Earthquake, id 90 Fissure, id 91 Dig, id 120 Self-Destruct, id 121 Egg Bomb, id 153 Explosion, id 229 Rapid Spin, id 402 Seed Bomb, id 432 Defog, id 434 Draco Meteor, id 443 Magnet Bomb, id 523 Bulldoze, id 563 Rototiller, id 866 Mortal Spin.
Implementação (2026-11-18): a infra de armadilhas já existia (`dungeon.js` `armadilhas` Map + `trapEngine.js`), então o handler `RemoveTrapEvent` (`battleEventHandlers.js`) passou a ser exercitado pelo caminho real. `SkillLogic._despacharTilesAtingidos` despacha `OnHitTiles` por tile quando a ficha tem `hitTiles` (89, 90, 91, 229, 432, 523, 563, 866) ou quando há explosão (120, 121, 153, 402, 434, 443), e cada despacho remove a trap do tile atingido — igual ao `OnHitTiles`/`ReleaseExplosion` canônico. Remoção não checa `Revealed` (canônico `TileMetaBattleEvent.cs:193`). Validação: harness T3.4 73/73.

### T3.5. `RemoveStateStatusBattleEvent` (10 skills) — **CONCLUÍDO (2026-11-15)**
`StatusID + AffectTarget` — igual ao T3.3 mas remove TODOS os estágios;
Skills: id 114 Haze, id 215 Heal Bell, id 256 Swallow, id 287 Refresh, id 312 Aromatherapy, id 361 Healing Wish, id 461 Lunar Dance, id 499 Clear Smog, id 739 Freezy Frost, id 740 Sparkly Swirl.
Implementação: `skillEffects.js` `case 'reset_stages'` e `case 'heal_status'` no dos efeitos.

### T3.6. `GiveMapStatusEvent` (13 skills) — **CONCLUÍDO (2026-11-15)**
`StatusID + Counter + States` — cria um clima/campo no mapa; Gravity altera a física; Sunny Day/Rain Dance altera o ofensivo;
Skills: id 240 Rain Dance, id 241 Sunny Day, id 258 Hail, id 356 Gravity, id 432 Defog, id 433 Trick Room, id 472 Wonder Room, id 478 Magic Room, id 580 Grassy Terrain, id 581 Misty Terrain, id 604 Electric Terrain, id 678 Psychic Terrain, id 201 Sandstorm.
Implementação: `statusEngine`/`mapstatus.js` — todas codificadas com `k: mapstatus`.

### T3.7. `RestoreHPEvent` (13 skills) — **CONCLUÍDO (2026-11-15)**
`Numerator/Denominator` — restaura fração do HP máximo do alvo.
Skills cobertas (13/13): Recover (105), Soft-Boiled (135), Milk Drink (208), Slack Off (303), Roost (355), Healing Wish (361), Heal Order (456), Lunar Dance (461), Heal Pulse (505), Life Dew (791), Present (217), Pollen Puff (676), Swallow (256).
Implementação: `heal` (fração do Max HP) com `when: 'ally'|'foe'` nos efeitos (framework `AlignmentDifferentEvent`); `swallow` (`heal` 1/2 → 1/1 → 1/1 + `BadStatusState` clear) com suporte de `stockpile` em `statusEngine`; todos validados contra dumps.

### T3.8. `AdditionalEndEvent` (13 skills) — **CONCLUÍDO (2026-11-15)**
`BaseEvents` — encadeia eventos após a ação; Ancient Power: o usuário recebe +1 em todos os estágios;
Skills: id 309 Meteor Mash, id 318 Silver Wind, id 451 Charge Beam, id 466 Ominous Wind, id 488 Flame Charge, id 552 Fiery Dance, id 591 Diamond Storm, id 612 Power-Up Punch, id 828 Psyshield Bash, id 885 Trailblaze, id 211 Steel Wing, id 232 Metal Claw, id 246 Ancient Power.
Implementação: `skillEffects.js` — aplica chance=100 para cada estágio `user` após a ação (engine `aplicarEm` e `executarEfeitosFinaisAtaque`).

### T3.9. `RemoveItemEvent` (9 skills) — **CONCLUÍDO (2026-11-18)**
Remove o item do alvo (sem parâmetros visíveis no dump);
Skills: id 120 Self-Destruct, id 121 Egg Bomb, id 153 Explosion, id 308 Hydro Cannon, id 402 Seed Bomb, id 411 Focus Blast, id 434 Draco Meteor, id 439 Rock Wrecker, id 443 Magnet Bomb.
Implementação: `MapItemBattleEvent` em `battleEventHandlers.js` remove o item **do tile** (o comportamento canônico), sem depender de hold items por Pokémon; dinheiro sempre sai. A justificativa antiga (que pedia hold items) estava incorreta.

### T3.10. `RepeatEmitter` (10 skills) — **CONCLUÍDO (2026-11-15)**
 `Bursts: 4` etc. — a animação é repetida N vezes;
Skills: id 48 Supersonic, id 93 Confusion, id 94 Psychic, id 95 Hypnosis, id 248 Future Sight, id 309 Meteor Mash, id 347 Calm Mind, id 496 Round, id 497 Echoed Voice, id 664 Sparkling Aria.
Implementação: `effectManager.js` `_dispararListEmitters` — prop `bursts` em cada emitter agenda N bursts separados por `burstTime`.
## T4 — Pouco relevante / exclusivo — aprox. 100-150 skills afetadas (dezenas de itens)

Itens desta categoria têm entre 1 e 23 skills cada. A relação das skills que usam:

| Item | Skills | O que é |
|------|--------|---------|
| `OnHitEvent` | 23 | Handler genérico do "on hit" — a ROM faz dezenas de coisas com este
| `SwitcherEvent` | 3 | Seleciona/pinça entre alvos numa lista |
| `MirrorMoveEvent` | 3 | Copia o último movimento |
| `RevengeEvent` | 3 | Dano baseado no dano recebido — aliás `Assurance` |
| `TypeSuperEvent` | 2 | Direcionamento de skill supereficaz |
| `Infiltrator` | 2 | Invalida os boosts do inimigo (nicho) |
| `StrongestMoveEvent` | 2 | Seleciona a habilidade mais forte (nicho) |
| `HopEvent` | 4 | Handler de hop/jump (individualmente) |
| ` FutureAttackEvent` | 2 | Atacar no turno seguinte (ação prepara) |
| `IgnoreStatsEvent` | 2 | Ignora estágios do alvo temporariamente |
| `ChipDamageEvent` | 2 | Dano proporcional ao max-HP |
| `DisableBattleEvent` | 2 | Desabilita a skill de inimigo |
| `UserHPDamageEvent` | 2 | Dano proporcional ao user-hp |
| `AllyBasePowerEvent` | 2 | Modificado pela ficha de Cobertura (nicho) |
| `WeightBasePowerEvent` | 2 | Baseado em peso (nicho extremo) |
| `BoundAttack` | 2 | Agnóstico de limiar (nicho) |
| `LevelDamageEvent` | 2 | Baseado em nível (nicho) |
| `StatBasePowerEvent` | 2 | Baseado em stat (nicho) |
| `ItemRestoreEvent` | 2 | Restaura PP (nicho, PP é poucos idiomas) |
| `NormalizeEvent` | 2 | Normaliza o elemento do usuário (nicho) |
| `AttackEndure` | 2 | Sobrevive com HP=1 (alias Endure — não pouco) |
| `EndeavorEvent` | 1 | Dano proporcional ao déficit de HP (nicho)
| `MimicBattleEvent` | 1 | Mimic — copia a skill exata do alvo |
| `SketchBattleEvent` | 1 | Sketch — clones skills |
| `HiddenPowerEvent` | 1 | Hidden Power — skip |
| `PowerTrickEvent` | 1 | Swap atk/def |
| `PsywaveDamageEvent` | 1 | Dano aleatório |
| `PainSplitEvent` | 1 | Swap variavel o HP |
| `PsywaveDamageEvent` | 1 | cute random |
| `KnockMoneyEvent` | 1 | Rouba gold |
| `SynchroTypeEvent` | 1 | Type sincronização (neutro) |
| `StealItemEvent` | 1 | Rouba item |
| `TransformEvent` | 1 | Transforma sprite |
| `RepeatStrikeEvent` | 1 | Heritage strike (como Multi-Strike) |
| `TypeAddEvent` | 1 | Adiciona tipo |
| `NatureElementEvent` | 1 | Tipo de natureza (skip) |
| `NatureSpecialEvent` | 1 | Evento especial de Natureza (skip) |
| `SingleStrikeEvent` | 1 | Só executa 1 strike garantido (quoth) |
| `NoPierceEvent` | 1 | Contra quem não atravessa (avoidpierce) |
| `NatureElementEvent` | 1 | (verificado) |
| `StrongestMoveEvent` | 2 | (listado acima) |

Sinceramente: **o Tier 4 tem mais de 60 itens.** A quase totalidade deles são ultra-nicho — afeta 1-2 skills cada um, e nenhum deles muda a experiência de jogo. O consenso prático é **não implementar**. Se necessário no futuro, eles vão surgindo conforme o projeto foi ganhando conteúdo específico.

---

## Resumo executivo

| Tier | Itens | Skills afetadas | Ação |
|------|-------|-------------------|-------|
| T1 | 3 | ~450 | CONCLUÍDO (2026-11-14) |
| T2 | 6 | ~105 | T2.1/T2.3/T2.4/T2.5 CONCLUÍDOS (2026-11-15); T2.2 PULAR por falta de terreno; T2.6 PULAR por falta de terreno |
| T3 | 10 | ~90 | 10 CONCLUÍDOS (1, 2, 3, 4, 5, 6, 7, 8, 9, 10) |
| T4 | 60+ | ~100 | Não implementar |

### Registro de decisões 2026-11-15

- **T3.3 RemoveStatusBattleEvent** — concluído em 2026-11-18: barreiras canônicas adicionadas ao motor e vínculos removidos pelo handler; Fases 1/2 do plano de inimigos garantem NPCs com skills reais.
- **T3.4 RemoveTrapEvent** — concluído em 2026-11-18: a infra de armadilhas (geração/desenho/acionamento) já existia, então a remoção pelo `OnHitTiles` ganhou alvo real; 14 skills validadas (hitTiles direto ou explosão por tile).
- **T3.9 RemoveItemEvent** — concluído: o evento canônico remove item do tile, não hold item; implementado e validado.

---

## Notas

1. **Notei as omissões** do plano anterior:
   - `RemoveTerrainStateEvent` aparecia como T2.2 com 81 skills, mas eu tinha errado na nossa análise anterior. Considera corretamente o efeito do código.
   - `StatusStackBattleEvent` e `StatusBattleEvent` (182+141 skills) são considerados **implementados** na nossa arquitetura (por codificação manual) — não entram em nenhum tier.
   - Os 137 (`AdditionalEvent`) × 145 (`AdditionalEffectState`) não são exatamente idênticos, mas representam a mesma técnica: "chance de efeito de status/stat-change".
2. **Skills já codificadas** do nosso banco `skill_effects_data.js` que se encaixam nestes tiers:
   - `51` Acid → pertence ao T1.1, mas precisamos incluir.
   - `59` Blizzard → T1.2 (crítico universal afeta) + T2.2 (SetAccuracyEvent não está codificado).
   - `403` Air Slash → T1.1 + T1.3 (BoostCriticalEvent).
3. **Crítico** não tem lista própria no dump porque não há um "CriticalEvent" — o crítico é parte da `DamageFormulaEvent`, não é um evento separado.
