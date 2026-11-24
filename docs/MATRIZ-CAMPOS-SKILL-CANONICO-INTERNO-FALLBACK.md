# Matriz de Campos de Skill: Canônico → Interno → Fallback

Data: 2026-11-22 (atualização Fase 1). Fontes canônicas: PMDO/PMDC/RogueEssence (DumpAsset v0.8.12 via `third_party/PMDOSetup/PMDO/Data`, `third_party/PMDODump`, `third_party/PMDC`), `Base/GFXParams.xml`. Fontes internas: `src/combat/skillSchema.js`, `src/combat/SkillLogic.js`, `src/combat/attackArea.js`, `src/combat/battleEventDispatcher.js`, `src/combat/battleEventHandlers.js`, `src/entities/*`, `src/world/itensChao.js`, `src/ui/*`, `data/skill_*`.

Legenda de status: **coberto** = lido/normalizado e usado no fluxo principal; **parcial** = lido e/ou usado em parte dos fluxos, com gaps conhecidos; **fallback** = tem default seguro, mas sem semântica canônica completa; **pendente** = não implementado.

## 1) Metadados e instância (SkillData / Skill)

| Campo canônico | Campo interno | Fallback | Status | Observação |
|---|---|---|---|---|
| `SkillData.IndexNum` / `Skill.IndexNum` | `id` / `indexNum` / chave no banco | `toInt(...,0)` | coberto | Normalizado em `skillSchema.normalizar`. |
| `SkillData.Name` | `nome` / `nomePt` / `canon.name` | `Skill #id` / string vazia | coberto | Exibição usa PT quando disponível. |
| `SkillData.Desc` | `desc` / `descPt` / `canon.desc` | string vazia | parcial | Preservado; UI não expõe todos os campos canônicos. |
| `SkillData.Released` | `isReleased` / `released` | `true` | coberto | Gate em `skillSchema.skillUsavelPorFicha/podeUsarSkill`. |
| `SkillData.Comment` | `comment` / `canon.comment` | string vazia | coberto | Metadado preservado. |
| `SkillData.BaseCharges` | `baseCharges` / `charges` | `0` | coberto | `0` = sem PP/custo; tratado como ilimitado no gate. |
| `Skill.Strikes` | `strikes` | `1` | coberto | Loop de strikes em `SkillLogic`. |
| `Skill.SkillNum` | `equipadas[]` / `idSkill` / `skillNum` | `0` | parcial | Modelo de slot exposto por `obterSlotSkill/definirSlotSkill`; ainda não é objeto `Skill` completo em todos os fluxos. |
| `Skill.Charges` | `atacante.skillCharges[id]` / `skillInstances[id].charges` | `ficha.charges` quando não inicializado | coberto | Sincronizado por `SkillLogic._cobrarCargas`, `definirSlotSkill`, itens PP/TM. |
| `Skill.Enabled` | `skillInstances[id].enabled` / `ficha.enabled` | `true` | parcial | Gate unificado lê instância; poucas fontes canônicas setam enabled dinamicamente. |
| `Skill.Sealed` | `skillInstances[id].sealed` / `ficha.sealed` | `false` | parcial | Gate unificado lê instância; cobertura de efeitos que selam precisa auditoria runtime por cenário. |

## 2) BattleData principal

| Campo canônico | Campo interno | Fallback | Status | Observação |
|---|---|---|---|---|
| `BattleData.Element` | `element` / `battle.element` | `normal` | coberto | Usado em dano/efetividade/FX. |
| `BattleData.Category` | `category` / `categoryName` / `battle.category` | `0/None` | coberto | Normalizado por código/nome. |
| `BattleData.HitRate` | `hitRate` / `battle.hitRate` | `100` | coberto | Usado no cálculo de acerto; eventos podem ajustar contexto. |
| `BattleData.SkillStates` | `skillStates` / `battle.skillStates` / `estados` | `[]` / inferência `BasePowerState` | parcial | Flags comuns mapeadas; estados raros/complexos dependem de handlers específicos. |
| `BattleData.BeforeTryActions`..`ElementEffects` | `battle.events.*` | `[]` | parcial | Dispatcher cobre 138/138 tipos por registro; semântica varia (real/aproximada/fallback). |
| `BattleData.IntroFX` | `battle.introFX` / `introFX` | `[]` | parcial | Preservado/normalizado; pipeline FX completo pendente (Fase 6). |
| `BattleData.HitFX` | `battle.hitFX` / `hitFX` | `null` | parcial | Preservado; aplicação completa pendente. |
| `BattleData.HitCharAction` | `battle.hitCharAction` | `null` | parcial | Preservado; reação canônica completa pendente. |

## 3) SkillStates / flags (Fase 1/5)

| Estado canônico | Campo interno | Fallback | Status | Observação |
|---|---|---|---|---|
| `BasePowerState.Power` | `basePower` / `estados.basePower` | `0` | coberto | Fonte primária de poder base quando disponível. |
| `ContactState` | `estados.contato` | `false` | parcial | Flag exposta; consumo depende de regras/handlers específicos. |
| `SoundState` | `estados.som` | `false` | parcial | Flag exposta; gates específicos por cenário ainda parciais. |
| `HealState` | `estados.cura` | `false` | parcial | Flag exposta. |
| `BladeState` | `estados.lamina` | `false` | parcial | Flag exposta. |
| `FistState` | `estados.punho` | `false` | parcial | Flag exposta. |
| `JawState` | `estados.mandibula` | `false` | parcial | Flag exposta. |
| `PulseState` | `estados.pulso` | `false` | parcial | Flag exposta. |
| `AdditionalEffectState` | `estados.efeitoAdicional` / `chanceAdicional` | `false/0` | parcial | Chance preservada; aplicação completa depende de pipeline/eventos. |
| `UserStatBoostState` | leitura em handlers/efeitos | sem boost | parcial | Coberto em efeitos específicos, não em pipeline genérico completo. |
| Estados de contexto (MoveCharge/SleepAttack/CureAttack/AttackEndure/Infiltrator/BoundAttack etc.) | `battle.skillStates` bruto + handlers/contextos específicos | noop/fallback | parcial | Cobertura por caso; alguns via handlers/eventos aproximados. |

## 4) Target / alinhamento

| Campo canônico | Campo interno | Fallback | Status | Observação |
|---|---|---|---|---|
| `HitboxAction.TargetAlignments` | `targetAlignments` / `hitbox.targetAlignments` | `4` (inimigos, convenção do projeto) | coberto | `skillSchema.obterTargetAlignments` + uso em SkillLogic/attackArea/IA. |
| `ExplosionData.TargetAlignments` | `explosion.targetAlignments` | alinhamento da skill | coberto | Normalizado por `normalizarExplosao/obterAlinhamentoExplosao`. |
| Flags `Self/Friend/Foe` (bitmask) | `alinhamentoPermite` / filtros de facção | incluir conforme bitmask | coberto | Usado em seleção de alvos e explosões. |

## 5) HitboxAction / geometria / execução

| Campo canônico | Campo interno | Fallback | Status | Observação |
|---|---|---|---|---|
| `HitboxAction.$type` | `hitboxType` / `hitbox.type` | `AttackAction` | coberto | Dispatcher de forma em `attackArea`. |
| `Range` | `range` / `hitbox.range` | `1` | coberto | Usado em alcance e seleção. |
| `HitTiles` | `hitTiles` / `hitbox.hitTiles` | `false` | parcial | Respeitado em várias formas; interações tile completas pendentes. |
| `BurstTiles` | `hitbox.burstTiles` | `null` | parcial | Lido quando disponível; cobertura por subtipo incompleta. |
| `Speed` | `hitbox.speed` | `null/0` | parcial | Preservado; timing canônico por Speed incompleto. |
| `WideAngle` | `hitbox.wideAngle` | `null` | parcial | Usado em Dash/Wave aprox.; fidelidade por subtipo pendente. |
| `HitArea` / `OffsetArea` | `hitbox.hitArea` | `null` | parcial | Suportado em casos comuns (Area/Offset/Wave approx.). |
| `Coverage` | `coverage` / `hitbox.coverage` | `0` | parcial | Normalizado; fidelidade completa de Throw/coverage pendente. |
| `StopAtHit` / `StopAtWall` | `hitbox.stopAtHit/stopAtWall` | `null` | parcial | Usado em linear/projectile/dash; auditoria fina pendente. |
| `Rays` / `Boomerang` | `hitbox.rays/boomerang` | `null/false` | parcial | Suportado; casos raros exigem validação. |
| `LagBehindTime` | `hitbox.lagBehind` | `0` | parcial | Exposto/consumido em partes; subtipo canônico pendente. |
| `HitOffset` | `hitbox.hitOffset` | `null` | parcial | Aplicado em AttackAction/OffsetAction; outros subtipos/facing pendentes. |
| `SnapBack` | `hitbox.snapBack` | `null/false` | parcial | Preservado e parcialmente usado (Dash). |
| `Wide` / `Linger` (Wave) | `hitbox.wide/linger` | `null` | parcial | Wave wide aproximado; Linger/timing completo pendente. |
| `TileEmitter` / `PreActions` / `ActionFX` | `hitbox.tileEmitter/preActionsCount/actionFx*` | `null/0` | parcial | Contagens/alguns campos preservados; execução completa pendente (Fase 3/6). |
| `CharAnimData.ActionType/Process` | `animFrameType` / `actionProcess` | `null` | parcial | Preservado; mapeamento GFXParams completo pendente (Fase 6). |

## 6) ExplosionData

| Campo canônico | Campo interno | Fallback | Status | Observação |
|---|---|---|---|---|
| `Explosion.TargetAlignments` | `explosion.targetAlignments` | alinhamento da skill | coberto | Normalizado. |
| `Explosion.HitTiles` | `explosion.hitTiles` | `null` | parcial | Preservado; interação tile completa pendente. |
| `Explosion.Range` | `explosion.range` | `0` | coberto | `0` = sem splash. |
| `Explosion.Speed` | `explosion.speed` | `null` | parcial | Preservado; timing visual/lógico fino pendente. |
| `Explosion.TileEmitter` | `explosion.tileEmitter` | `null` | parcial | Preservado; execução visual completa pendente. |
| `Explosion.Emitter` | `explosion.emitter` | `null` | parcial | Preservado. |
| `Explosion.IntroFX` | `explosion.introFX` | `[]` | parcial | Preservado. |
| `Explosion.ExplodeFX` | `explosion.explodeFX` | `null` | parcial | Preservado. |

## 7) Runtime, fluxos forçados e itens (Fase 1)

| Fluxo / campo canônico | Campo interno | Fallback | Status | Observação |
|---|---|---|---|---|
| Usabilidade unificada (PP, Enabled, Sealed, Released, voláteis) | `skillSchema.podeUsarSkill` | `skillUsavelPorAtacante` + checagens locais | coberto | Usado em SkillLogic, input, IA, UI, entidades. |
| Instância runtime de skill | `skillInstances[id].{enabled,sealed,charges}` | inicializa sob demanda | parcial | Sincronizado nos principais fluxos; auditoria completa de todos os mutadores pendente. |
| Slot runtime | `obterSlotSkill/definirSlotSkill` + `equipadas[]` | acesso direto a arrays/mapas | parcial | Helpers existem; nem todo código legado usa helper. |
| Fluxo forçado (sem custo PP) | `opcoes.pularCustoPP` / `ignoraPP` | cobra PP normal | coberto | Sleep Talk, fallback ataque básico, follow-up, pendência de charge. |
| Fluxo forçado (restrições/status) | `opcoes.forcado/ignorarRestricoes/ignorarStatus` | gate normal | parcial | `skillSchema`/`SkillLogic` aceitam; callers específicos ainda podem ser expandidos. |
| Item: restauração de PP | `itensChao._restaurarPpMelhorSkill` + `definirSlotSkill` | escrita direta em `skillCharges` | coberto | Sincroniza `skillInstances`. |
| Item: uso equipado (held/orb/ammo) | `usarItemEquipado` / handlers de evento | falha segura | parcial | Coberto para itens suportados; itens não suportados retornam seguro. |
| Item: TM (ensinar skill) | `itensChao._usarTM` + `definirSlotSkill` + `SKILLS_TM_COMPAT` | mensagem "não pode ser usado" | parcial | Resolve skill por nome, valida `CanLearnSkill` por espécie (Level/Teach/Shared/Secret), ensina, sincroniza PP/instância, equipa slot livre. Falha de learnset ou golpe já conhecido **não consome** o TM (canônico `TMEvent`). Sem UI de escolha/substituição de slot: com 4 slots cheios a skill fica em APRENDIDAS e o TM é consumido. |
| Invocação de move por evento (Metronome/Mirror/Nature/Random etc.) | `ctx.invokedMoveId/invokedFicha` | mantém skill original | parcial | SkillLogic consome; PP já cobrado da skill original (aproximação conhecida). |

## 8) Eventos / FX / pipeline (resumo de cobertura)

| Grupo canônico | Interno | Fallback | Status | Observação |
|---|---|---|---|---|
| Eventos BattleEvent por `$type` | `battleEventHandlers.js` + dispatcher | noop/fallback seguro | parcial | 138/138 registrados; semântica real/aproximada mista. |
| Fases BeforeTry/Before/On/BeforeExplosions/BeforeHits/OnHits/OnHitTiles/AfterActions/ElementEffects | `battleEventDispatcher.FASES` | lista vazia | parcial | Fases principais despachadas; cobertura semântica por handler varia. |
| BattleFX/emitters/poses/GFXParams | `fxEmitter`, `explosion.*FX`, `animFrameType` | degradação visual segura | pendente/parcial | Dados preservados em vários pontos; pipeline completo é Fase 6. |

## 9) Lacunas remanescentes da Fase 1

- **Instância/slot completo:** nem todo mutador legado usa `definirSlotSkill`; falta auditoria para garantir uma única fonte de verdade em todos os fluxos.
- **Fluxos forçados:** opções `forcado/ignorarRestricoes/ignorarStatus` existem, mas precisam ser usadas apenas onde canônico; falta matriz de callers forçados vs. regras canônicas por caso.
- **Itens restantes:** TM já valida learnset por espécie e não consome em falha; falta apenas a UI canônica de substituição/seleção de slot (com 4 slots cheios entra em APRENDIDAS e consome) e cobertura de outros itens que afetam skills (quando existirem).
- **Load/save:** descartado por decisão do usuário (não faz parte desta entrega).

## 10) Arquivos-chave

- `src/combat/skillSchema.js`: normalização, gates, slots runtime, explosão/alinhamento.
- `src/combat/SkillLogic.js`: cobrança PP, gate unificado, forced/charge/invoked flows, pipeline.
- `src/world/itensChao.js`: restauração PP, itens equipados, TM com validação de learnset e não-consumo em falha.
- `tools/export_tm_compatibility.js`, `data/skill_tm_compatibility_data.js`: tabela de compatibilidade de TM por espécie (canônica PMDO).
- `src/entities/player.js`, `src/entities/entidades.js`: learned/equipadas/skillInstances.
- `src/entities/aiChoices.js`, `src/input/controles.js`, `src/ui/menuHabilidades.js`, `src/ui/skillWheel.js`: consumo do gate unificado.
- `scripts/validar-parametros-skills.js`: validação estática de cobertura.