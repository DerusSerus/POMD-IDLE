# Relatório de Termos PMDO (Skills) vs Nosso Projeto — 2026-11-14

Fonte: dump canônico 0.8.12, `third_party/PMDOSetup/PMDO/Data/Skill/*.json`, 883 skills.

Comparação com: `attackArea.js`, `SkillLogic.js`, `skillEffects.js` (caixa `skill_effects_data.js`), `statusEngine.js`, `effectManager.js` e `export_emitter_fx.js`.

## Resumo

| Estado | Quantidade de tipos |
|---|---|
| implementado | 51 |
| parcial | 8 |
| ausente | 124 |
| inercial | 7 |
| verificar | 10 |

## Implementados (51)

| Termo (namespace.classe) | Ocorrências | Nossa referência |
|---|---|---|
| `RogueEssence.Content.StaticAnim` | 807 | walkEmitters gera o emissor de AnimIndex |
| `RogueEssence.Content.SingleEmitter` | 642 | export_emitter_fx.js + effectManager.js |
| `PMDC.Dungeon.DamageFormulaEvent` | 593 | skillEffects.js / SkillLogic.js |
| `RogueEssence.Dungeon.AttackAction` | 371 | attackArea.js — AttackAction |
| `RogueEssence.Content.ParticleAnim` | 347 | walkEmitters gera o emissor de AnimIndex |
| `PMDC.Dungeon.StatusBattleEvent` | 199 | skillEffects.js / SkillLogic.js |
| `PMDC.Dungeon.StatusStackBattleEvent` | 197 | skillEffects.js / SkillLogic.js |
| `RogueEssence.Dungeon.AreaAction` | 145 | attackArea.js — AreaAction |
| `RogueEssence.Dungeon.ProjectileAction` | 113 | attackArea.js — ProjectileAction |
| `RogueEssence.Dungeon.SelfAction` | 95 | attackArea.js — SelfAction |
| `RogueEssence.Dungeon.DashAction` | 91 | attackArea.js — DashAction |
| `PMDC.Dungeon.RemoveStatusBattleEvent` | 65 | skillEffects.js / SkillLogic.js |
| `RogueEssence.Dungeon.ThrowAction` | 61 | attackArea.js — ThrowAction |
| `RogueEssence.Content.BetweenEmitter` | 50 | export_emitter_fx.js + effectManager.js |
| `RogueEssence.Content.CircleSquareAreaEmitter` | 47 | export_emitter_fx.js + effectManager.js |
| `RogueEssence.Content.EmittingAnim` | 46 | export_emitter_fx.js (ColumnAnim) |
| `RogueEssence.Content.StreamEmitter` | 34 | export_emitter_fx.js + effectManager.js |
| `RogueEssence.Content.FiniteOverlayEmitter` | 31 | export_emitter_fx.js + effectManager.js |
| `RogueEssence.Content.CircleSquareReleaseEmitter` | 27 | export_emitter_fx.js + effectManager.js |
| `RogueEssence.Content.MoveToEmitter` | 26 | export_emitter_fx.js + effectManager.js |
| `RogueEssence.Content.FiniteReleaseEmitter` | 22 | export_emitter_fx.js + effectManager.js |
| `RogueEssence.Content.ColumnAnim` | 22 | export_emitter_fx.js (ColumnAnim) |
| `RogueEssence.Content.CircleSquareSprinkleEmitter` | 20 | export_emitter_fx.js + effectManager.js |
| `RogueEssence.Content.AttachAreaEmitter` | 20 | export_emitter_fx.js + effectManager.js |
| `RogueEssence.Dungeon.OffsetAction` | 19 | attackArea.js — OffsetAction |
| `PMDC.Dungeon.RestoreHPEvent` | 15 | skillEffects.js / SkillLogic.js |
| `RogueEssence.Content.StaticAreaEmitter` | 13 | export_emitter_fx.js + effectManager.js |
| `PMDC.Dungeon.ChargeOrReleaseEvent` | 11 | skillEffects.js / SkillLogic.js |
| `RogueEssence.Content.RepeatEmitter` | 11 | export_emitter_fx.js + effectManager.js |
| `RogueEssence.Content.FiniteGatherEmitter` | 10 | export_emitter_fx.js + effectManager.js |
| `RogueEssence.Content.SqueezedAreaEmitter` | 9 | export_emitter_fx.js + effectManager.js |
| `PMDC.Dungeon.HPDrainEvent` | 8 | skillEffects.js / SkillLogic.js |
| `RogueEssence.Content.AfterImageEmitter` | 8 | export_emitter_fx.js + effectManager.js |
| `PMDC.Dungeon.StatusPowerEvent` | 8 | skillEffects.js / SkillLogic.js |
| `RogueEssence.Content.FiniteAreaEmitter` | 8 | export_emitter_fx.js + effectManager.js |
| `RogueEssence.Dungeon.WaveMotionAction` | 8 | attackArea.js — WaveMotionAction |
| `RogueEssence.Content.CircleSquareFountainEmitter` | 6 | export_emitter_fx.js + effectManager.js |
| `RogueEssence.Content.AttachReleaseEmitter` | 5 | export_emitter_fx.js + effectManager.js |
| `RogueEssence.Content.MultiCircleSquareEmitter` | 5 | export_emitter_fx.js + effectManager.js |
| `PMDC.Dungeon.WatchOrStrikeEvent` | 4 | skillEffects.js / SkillLogic.js |
| `RogueEssence.Content.ListEmitter` | 3 | export_emitter_fx.js + effectManager.js |
| `PMDC.Dungeon.MajorStatusPowerEvent` | 3 | skillEffects.js / SkillLogic.js |
| `PMDC.Dungeon.StatusStateBattleEvent` | 3 | skillEffects.js / SkillLogic.js |
| `RogueEssence.Dungeon.CountDownState` | 3 | Status com CountDown (statusEngine / tickFimDaRodada) |
| `PMDC.Dungeon.StatusHPBattleEvent` | 2 | skillEffects.js / SkillLogic.js |
| `RogueEssence.Content.ClampEmitter` | 2 | export_emitter_fx.js + effectManager.js |
| `PMDC.Dungeon.StatusNeededEvent` | 2 | skillEffects.js / SkillLogic.js |
| `PMDC.Dungeon.BideOrReleaseEvent` | 1 | skillEffects.js / SkillLogic.js |
| `RogueEssence.Content.VortexEmitter` | 1 | export_emitter_fx.js + effectManager.js |
| `RogueEssence.Content.SpinEmitter` | 1 | export_emitter_fx.js + effectManager.js |
| `RogueEssence.Content.AttachReleaseRangeEmitter` | 1 | export_emitter_fx.js + effectManager.js |

## Parciais (codificados à mão em skill_effects_data.js) (8)

| Termo (namespace.classe) | Ocorrências | Nossa referência |
|---|---|---|
| `PMDC.Dungeon.ContactState` | 207 | skill_effects_data.js (codificacao manual) |
| `PMDC.Dungeon.AdditionalEffectState` | 145 | skill_effects_data.js (codificacao manual) |
| `PMDC.Dungeon.HealState` | 29 | skill_effects_data.js (codificacao manual) |
| `PMDC.Dungeon.SoundState` | 26 | skill_effects_data.js (codificacao manual) |
| `PMDC.Dungeon.BladeState` | 22 | skill_effects_data.js (codificacao manual) |
| `PMDC.Dungeon.FistState` | 17 | skill_effects_data.js (codificacao manual) |
| `PMDC.Dungeon.JawState` | 6 | skill_effects_data.js (codificacao manual) |
| `PMDC.Dungeon.PulseState` | 5 | skill_effects_data.js (codificacao manual) |

## Ausentes (sem equivalente identificável) (124)

| Termo (namespace.classe) | Ocorrências | Nossa referência |
|---|---|---|
| `PMDC.Dungeon.AdditionalEvent` | 132 | nao implementado diretamente |
| `PMDC.Dungeon.RemoveTerrainStateEvent` | 92 | nao implementado diretamente |
| `PMDC.Dungeon.BoostCriticalEvent` | 24 | nao implementado diretamente |
| `PMDC.Dungeon.OnHitEvent` | 23 | nao implementado diretamente |
| `PMDC.Dungeon.RemoveTrapEvent` | 16 | nao implementado diretamente |
| `PMDC.Dungeon.AddContextStateEvent` | 14 | nao implementado diretamente |
| `PMDC.Dungeon.AdditionalEndEvent` | 13 | nao implementado diretamente |
| `PMDC.Dungeon.GiveMapStatusEvent` | 13 | nao implementado diretamente |
| `PMDC.Dungeon.WeatherNeededEvent` | 12 | nao implementado diretamente |
| `PMDC.Dungeon.RemoveStateStatusBattleEvent` | 11 | nao implementado diretamente |
| `PMDC.Dungeon.HPRecoilEvent` | 11 | nao implementado diretamente |
| `PMDC.Dungeon.RemoveItemEvent` | 11 | nao implementado diretamente |
| `PMDC.Dungeon.AlignmentDifferentEvent` | 9 | nao implementado diretamente |
| `PMDC.Dungeon.SetAccuracyEvent` | 7 | nao implementado diretamente |
| `PMDC.Dungeon.HPBasePowerEvent` | 6 | nao implementado diretamente |
| `PMDC.Dungeon.SetTrapEvent` | 5 | nao implementado diretamente |
| `PMDC.Dungeon.CutHPDamageEvent` | 5 | nao implementado diretamente |
| `PMDC.Dungeon.GroupEvent` | 4 | nao implementado diretamente |
| `PMDC.Dungeon.GiveContinuousDamageEvent` | 4 | nao implementado diretamente |
| `PMDC.Dungeon.ThrowBackEvent` | 4 | nao implementado diretamente |
| `PMDC.Dungeon.KnockBackEvent` | 4 | nao implementado diretamente |
| `PMDC.Dungeon.OnHitAnyEvent` | 4 | nao implementado diretamente |
| `PMDC.Dungeon.HPTo1Event` | 4 | nao implementado diretamente |
| `PMDC.Dungeon.ExplorerImmuneEvent` | 4 | nao implementado diretamente |
| `PMDC.Dungeon.OHKODamageEvent` | 4 | nao implementado diretamente |
| `PMDC.Dungeon.HopEvent` | 4 | nao implementado diretamente |
| `PMDC.Dungeon.WeatherHPEvent` | 4 | nao implementado diretamente |
| `PMDC.Dungeon.AddElementEvent` | 4 | nao implementado diretamente |
| `PMDC.Dungeon.MultiplyDamageEvent` | 4 | nao implementado diretamente |
| `PMDC.Dungeon.SwitcherEvent` | 3 | nao implementado diretamente |
| `PMDC.Dungeon.MirrorMoveEvent` | 3 | nao implementado diretamente |
| `PMDC.Dungeon.RevengeEvent` | 3 | nao implementado diretamente |
| `PMDC.Dungeon.CrashLandEvent` | 3 | nao implementado diretamente |
| `PMDC.Dungeon.MaxHPDamageEvent` | 3 | nao implementado diretamente |
| `PMDC.Dungeon.DistanceOnlyEvent` | 3 | nao implementado diretamente |
| `PMDC.Dungeon.TypeSuperEvent` | 3 | nao implementado diretamente |
| `PMDC.Dungeon.ChangeToAbilityEvent` | 3 | nao implementado diretamente |
| `PMDC.Dungeon.SwapStatsEvent` | 3 | nao implementado diretamente |
| `PMDC.Dungeon.FlipCategoryEvent` | 3 | nao implementado diretamente |
| `PMDC.Dungeon.TransferStatusEvent` | 2 | nao implementado diretamente |
| `PMDC.Dungeon.UseFoeItemEvent` | 2 | nao implementado diretamente |
| `PMDC.Dungeon.IgnoreStatsEvent` | 2 | nao implementado diretamente |
| `PMDC.Dungeon.ChipDamageEvent` | 2 | nao implementado diretamente |
| `PMDC.Dungeon.DisableBattleEvent` | 2 | nao implementado diretamente |
| `PMDC.Dungeon.FutureAttackEvent` | 2 | nao implementado diretamente |
| `PMDC.Dungeon.UserHPDamageEvent` | 2 | nao implementado diretamente |
| `PMDC.Dungeon.RepeatHitEvent` | 2 | nao implementado diretamente |
| `PMDC.Dungeon.SpeedPowerEvent` | 2 | nao implementado diretamente |
| `PMDC.Dungeon.ReflectAbilityEvent` | 2 | nao implementado diretamente |
| `PMDC.Dungeon.NormalizeEvent` | 2 | nao implementado diretamente |
| `PMDC.Dungeon.AllyBasePowerEvent` | 2 | nao implementado diretamente |
| `PMDC.Dungeon.WeightBasePowerEvent` | 2 | nao implementado diretamente |
| `PMDC.Dungeon.DropItemEvent` | 2 | nao implementado diretamente |
| `PMDC.Dungeon.WeatherStackEvent` | 2 | nao implementado diretamente |
| `PMDC.Dungeon.StatSplitEvent` | 2 | nao implementado diretamente |
| `PMDC.Dungeon.WeightCrushBasePowerEvent` | 2 | nao implementado diretamente |
| `PMDC.Dungeon.TipPowerEvent` | 2 | nao implementado diretamente |
| `PMDC.Dungeon.PPBasePowerEvent` | 2 | nao implementado diretamente |
| `PMDC.Dungeon.RandomWarpEvent` | 2 | nao implementado diretamente |
| `PMDC.Dungeon.StrongestMoveEvent` | 2 | nao implementado diretamente |
| `PMDC.Dungeon.LevelDamageEvent` | 2 | nao implementado diretamente |
| `PMDC.Dungeon.RemoveTerrainEvent` | 2 | nao implementado diretamente |
| `PMDC.Dungeon.StatBasePowerEvent` | 2 | nao implementado diretamente |
| `PMDC.Dungeon.ItemRestoreEvent` | 2 | nao implementado diretamente |
| `PMDC.Dungeon.StatusStackDifferentEvent` | 2 | nao implementado diretamente |
| `PMDC.Dungeon.AcrobaticEvent` | 1 | nao implementado diretamente |
| `PMDC.Dungeon.AffectHighestStatBattleEvent` | 1 | nao implementado diretamente |
| `PMDC.Dungeon.WeatherRequiredEvent` | 1 | nao implementado diretamente |
| `PMDC.Dungeon.WarpAlliesInEvent` | 1 | nao implementado diretamente |
| `PMDC.Dungeon.HPActionCheckEvent` | 1 | nao implementado diretamente |
| `PMDC.Dungeon.HeldItemMoveEvent` | 1 | nao implementado diretamente |
| `PMDC.Dungeon.BestowItemEvent` | 1 | nao implementado diretamente |
| `PMDC.Dungeon.LandItemEvent` | 1 | nao implementado diretamente |
| `PMDC.Dungeon.BasePowerDamageEvent` | 1 | nao implementado diretamente |
| `PMDC.Dungeon.BrineEvent` | 1 | nao implementado diretamente |
| `PMDC.Dungeon.NatureElementEvent` | 1 | nao implementado diretamente |
| `PMDC.Dungeon.BegItemEvent` | 1 | nao implementado diretamente |
| `PMDC.Dungeon.ElementDifferentUseEvent` | 1 | nao implementado diretamente |
| `PMDC.Dungeon.EndeavorEvent` | 1 | nao implementado diretamente |
| `PMDC.Dungeon.KnockOutNeededEvent` | 1 | nao implementado diretamente |
| `PMDC.Dungeon.MapOutRadiusEvent` | 1 | nao implementado diretamente |
| `PMDC.Dungeon.TypeAddEvent` | 1 | nao implementado diretamente |
| `PMDC.Dungeon.FoulPlayEvent` | 1 | nao implementado diretamente |
| `PMDC.Dungeon.CounterDisableBattleEvent` | 1 | nao implementado diretamente |
| `PMDC.Dungeon.HiddenPowerEvent` | 1 | nao implementado diretamente |
| `PMDC.Dungeon.DestroyItemEvent` | 1 | nao implementado diretamente |
| `PMDC.Dungeon.PrepareJudgmentEvent` | 1 | nao implementado diretamente |
| `PMDC.Dungeon.PassJudgmentEvent` | 1 | nao implementado diretamente |
| `PMDC.Dungeon.KnockItemEvent` | 1 | nao implementado diretamente |
| `PMDC.Dungeon.DistanceDropEvent` | 1 | nao implementado diretamente |
| `PMDC.Dungeon.RandomMoveEvent` | 1 | nao implementado diretamente |
| `PMDC.Dungeon.MimicBattleEvent` | 1 | nao implementado diretamente |
| `PMDC.Dungeon.ItemPowerEvent` | 1 | nao implementado diretamente |
| `PMDC.Dungeon.NatureMoveEvent` | 1 | nao implementado diretamente |
| `PMDC.Dungeon.PainSplitEvent` | 1 | nao implementado diretamente |
| `PMDC.Dungeon.KnockMoneyEvent` | 1 | nao implementado diretamente |
| `PMDC.Dungeon.PowerTrickEvent` | 1 | nao implementado diretamente |
| `PMDC.Dungeon.ReflectStatsEvent` | 1 | nao implementado diretamente |
| `PMDC.Dungeon.PsywaveDamageEvent` | 1 | nao implementado diretamente |
| `PMDC.Dungeon.PrevHitBasePowerEvent` | 1 | nao implementado diretamente |
| `PMDC.Dungeon.ReflectElementEvent` | 1 | nao implementado diretamente |
| `PMDC.Dungeon.RestEvent` | 1 | nao implementado diretamente |
| `PMDC.Dungeon.ShatterTerrainEvent` | 1 | nao implementado diretamente |
| `PMDC.Dungeon.NatureSpecialEvent` | 1 | nao implementado diretamente |
| `PMDC.Dungeon.SketchBattleEvent` | 1 | nao implementado diretamente |
| `PMDC.Dungeon.SwapAbilityEvent` | 1 | nao implementado diretamente |
| `PMDC.Dungeon.ChargeCustomEvent` | 1 | nao implementado diretamente |
| `PMDC.Dungeon.SingleStrikeEvent` | 1 | nao implementado diretamente |
| `PMDC.Dungeon.NoPierceEvent` | 1 | nao implementado diretamente |
| `PMDC.Dungeon.SkyDropStatusBattleEvent` | 1 | nao implementado diretamente |
| `PMDC.Dungeon.RemoveAbilityEvent` | 1 | nao implementado diretamente |
| `PMDC.Dungeon.RemoveElementEvent` | 1 | nao implementado diretamente |
| `PMDC.Dungeon.ChangeToElementEvent` | 1 | nao implementado diretamente |
| `PMDC.Dungeon.InvokeCustomBattleEvent` | 1 | nao implementado diretamente |
| `PMDC.Dungeon.SpeedSwapEvent` | 1 | nao implementado diretamente |
| `PMDC.Dungeon.SpiteEvent` | 1 | nao implementado diretamente |
| `PMDC.Dungeon.SetItemStickyEvent` | 1 | nao implementado diretamente |
| `PMDC.Dungeon.SwitchHeldItemEvent` | 1 | nao implementado diretamente |
| `PMDC.Dungeon.SynchroTypeEvent` | 1 | nao implementado diretamente |
| `PMDC.Dungeon.RandomGroupWarpEvent` | 1 | nao implementado diretamente |
| `PMDC.Dungeon.StealItemEvent` | 1 | nao implementado diretamente |
| `PMDC.Dungeon.TransformEvent` | 1 | nao implementado diretamente |
| `PMDC.Dungeon.RepeatStrikeEvent` | 1 | nao implementado diretamente |
| `PMDC.Dungeon.WeatherDifferentEvent` | 1 | nao implementado diretamente |

## Inerciais (não representam mecânica reutilizável) (7)

| Termo (namespace.classe) | Ocorrências | Nossa referência |
|---|---|---|
| `RogueEssence.Content.EmptyFiniteEmitter` | 4540 | EmptyEmitter (nao anima nada) |
| `RogueEssence.Dungeon.CharAnimFrameType` | 1340 | pose data (nossa motor usa animFrameType inteiro) |
| `RogueEssence.Content.EmptyCircleSquareEmitter` | 962 | EmptyEmitter (nao anima nada) |
| `RogueEssence.Data.SkillData` | 883 | Container de dados |
| `RogueEssence.Dungeon.CharAnimProcess` | 378 | pose data (nossa motor usa animFrameType inteiro) |
| `RogueEssence.Content.EmptyAttachEmitter` | 231 | EmptyEmitter (nao anima nada) |
| `RogueEssence.Content.EmptyShootingEmitter` | 79 | EmptyEmitter (nao anima nada) |

## Verificar (possível dúvida) (10)

| Termo (namespace.classe) | Ocorrências | Nossa referência |
|---|---|---|
| `RogueEssence.Dungeon.BasePowerState` | 597 | verificar |
| `RogueEssence.Content.FiniteSprinkleEmitter` | 8 | exportar pode ir pelo walkEmitters genérico ou nao |
| `RogueEssence.Content.FiniteReleaseRangeEmitter` | 5 | exportar pode ir pelo walkEmitters genérico ou nao |
| `PMDC.Dungeon.CureAttack` | 5 | verificar |
| `RogueEssence.Content.SwingSwitchEmitter` | 4 | exportar pode ir pelo walkEmitters genérico ou nao |
| `PMDC.Dungeon.Infiltrator` | 2 | verificar |
| `PMDC.Dungeon.AttackEndure` | 2 | verificar |
| `PMDC.Dungeon.BoundAttack` | 2 | verificar |
| `PMDC.Dungeon.SleepAttack` | 2 | verificar |
| `PMDC.Dungeon.MoveCharge` | 1 | verificar |

