# Matriz de Campos de Skill: Canonico -> Interno -> Fallback

Data: 2026-11-21. Fonte canonica: PMDO/PMDC/RogueEssence (DumpAsset v0.8.12 via third_party/PMDOSetup, PMDODump, PMDC). Fonte interna: `src/combat/skillSchema.js`, `src/combat/SkillLogic.js`, `src/combat/attackArea.js`, `src/entities/*`, `data/skill_*`.

Status: matriz inicial de trabalho (Fase 1). Campos marcados como `verificar` precisam de confirmacao semantica/cobertura em cenario.

## Metadados / instancia

| Campo canonico | Campo interno | Fallback | Status |
|---|---|---|---|
| `SkillData.IndexNum` / `Skill.IndexNum` | `id` / chave no banco | `toInt(...,0)` | coberto |
| `SkillData.Name` | `nome` / `nomePt` | `Skill #id` | coberto |
| `SkillData.BaseCharges` | `baseCharges` / `charges` | `0` | coberto |
| `Skill.Charges` | `atacante.skillCharges[id]` | `ficha.charges` quando nao inicializado | coberto |
| `Skill.Enabled` | `ficha.enabled` / `skillInstances[id].enabled` | `true` | parcial (instancia futura) |
| `Skill.Sealed` | `ficha.sealed` / `skillInstances[id].sealed` | `false` | parcial (instancia futura) |
| `Skill.SkillNum` | `equipadas[]` / `idSkill` | `0` | parcial (modelo de slot nao unificado) |
| `SkillData.Released` | `isReleased` / `released` | `true` | coberto |
| `SkillData.Strikes` | `strikes` / `strikesMin/Max` | `1` | coberto |

## BattleData basico

| Campo canonico | Campo interno | Fallback | Status |
|---|---|---|---|
| `BattleData.Element` | `element` | `normal` | coberto |
| `BattleData.Category` | `category` (0/1/2/3) | `0` | coberto |
| `BattleData.HitRate` | `hitRate` / `accuracy` | `100/-1` conforme fluxo | coberto |
| `BattleData.SkillStates.BasePowerState.Power` | `basePower` | `0` | coberto |
| `BattleData.TargetAlignments` | `targetAlignments` / `alinhamento` | `4` (inimigos) | coberto (auditar bordas) |
| `BattleData.Range` (quando aplicavel) | `range` | `1` | coberto |
| `BattleData.SkillStates` (flags) | `skillStates` / gates em `statusEngine`/`skillEffects` | `{}` / ignorado seguro | parcial/verificar |

## HitboxAction

| Campo canonico | Campo interno | Fallback | Status |
|---|---|---|---|
| `$type` | `hitboxType` / `tipoDeAtaque` | `AttackAction` | coberto |
| `HitTiles` | `hitTiles` | `true/false` por tipo | coberto |
| `Range` | `range` / `hitbox.range` | `1` | coberto |
| `Speed` | `speed` | `0` | parcial (timing por subtipo) |
| `TileEmitter` | `tileEmitter`/`hasTileEmitter` | `null/false` | parcial (dados preservados, consumo visual/completo verificar) |
| `PreActions` | `preActionsCount` / `preActions` FX / `preActionsSound` | `[]/0` | parcial (delay/som cobertos; semantica completa verificar) |
| `ActionFX` | `actionFx`/`actionFxSound`/`actionFxDelay` | `null/0` | parcial |
| `LagBehindTime` | `lagBehind` / `lagBehindTime` | `0` | parcial |
| `HitOffset` | `hitOffset` | `null` | parcial (normalizado, consumo verificar) |
| `Wide` / `WideAngle` | `wide` / `wideAngle` | `false/null` | parcial (Wave wide aproximado) |
| `CharAnimData.ActionType` | `charAnimActionType` | `5` | coberto |
| `TargetAlignments` (hitbox override raro) | `hitbox.targetAlignments` | BattleData/ficha | coberto |
| `StopAtHit` / `StopAtWall` | `stopAtHit` / `stopAtWall` | por tipo | coberto |
| `Rays` | `rays` | `0/null` | coberto |
| `Boomerang` | `boomerang` | `false` | coberto |
| `SnapBack` (DashAction) | `snapBack` / `snapDashBack` status | `false` | parcial |
| `BurstTiles` / `Area` / `HitArea` | `burstTiles` / `hitArea` | `null/0` | parcial |
| `Coverage` / `OffsetArea` | `coverage` / `offsetArea` | por tipo | parcial |
| `Linger` | `linger` | `null/0` | parcial |

## ExplosionData

| Campo canonico | Campo interno | Fallback | Status |
|---|---|---|---|
| `Explosion.TargetAlignments` | `explosion.targetAlignments` / `obterAlinhamentoExplosao` | alvo do hitbox/ficha | coberto |
| `Explosion.HitTiles` | `explosion.hitTiles` | `false/null` | parcial (dispatch existe; paridade fina verificar) |
| `Explosion.Range` | `explosion.range` | `0` (sem splash) | coberto |
| `Explosion.Speed` | `explosion.speed` | `0` | parcial |
| `Explosion.TileEmitter` | `explosion.tileEmitter` | `null` | parcial (FX/visual verificar) |
| `Explosion.ExplodeFX/Emitter/IntroFX` | `explosion.explodeFX/emitter/introFX` | `null/[]` | parcial |

## BattleEvents / pipeline

| Campo canonico | Campo interno | Fallback | Status |
|---|---|---|---|
| `BattleData.BeforeTryActions..AfterActions` | `battleEventDispatcher.disparar*` / `SkillLogic` / `entidades.js` | sem handler => telemetria `semHandlerPorTipo` | parcial (122 tipos registrados; semantica varia) |
| `ElementEffects` | `ELEMENT_EFFECTS` dispatch em `entidades.js` | sem handler | parcial |
| `OnHitTiles`/`BeforeExplosions` | `_despacharTilesAtingidos` / `BEFORE_EXPLOSIONS` | sem handler | coberto no fluxo principal |

## Observacoes

- A checagem unificada de usabilidade do POMD IDLE e `window.skillSchema.podeUsarSkill`; ela combina camada de slot/PP/flags com camada de volateis (`statusEngine.podeUsarSkill`).
- `SkillInstances`/modelo de slot canonico completo (`SkillNum/Charges/Enabled/Sealed`) ainda e pendencia de Fase 1.
- "Parcial" nao significa incorreto: indica cobertura incompleta, aproximacao segura ou falta de validacao de cenario.