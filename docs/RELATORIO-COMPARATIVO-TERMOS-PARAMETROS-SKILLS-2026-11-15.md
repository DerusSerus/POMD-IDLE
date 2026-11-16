# Comparativo — Termos de Skills vs Parâmetros Canônicos (e lacunas no POMD IDLE)

> Data: 2026-11-15  
> Comparação entre: `docs/RELATORIO-TERMOS-SKILLS-2026-11-14.md` (termos/tipos `$type` por ocorrência e status de implementação) e `docs/RELATORIO-PARAMETROS-SKILLS-CANONICO-2026-11-15.md` (parâmetros/campos canônicos por origem em RogueEssence/PMDC/DumpAsset).  
> Objetivo: identificar **parâmetros canônicos ausentes no relatório de termos** e consolidar o que **falta no projeto** para cobrir esses parâmetros.

## 1) Diferença de escopo entre os relatórios

| Aspecto | `RELATORIO-TERMOS-SKILLS-2026-11-14.md` | `RELATORIO-PARAMETROS-SKILLS-CANONICO-2026-11-15.md` |
|---|---|---|
| Foco | Tipos/termos `$type` (classes/emitters/eventos/estados) encontrados no dump, com contagem e status (implementado/parcial/ausente/inercial/verificar). | Esquema de **campos/parâmetros** da skill e do pipeline (metadados, hitbox/ação, explosão, BattleData, eventos por fase, FX, enums), com significado e exemplos. |
| Cobertura de schema | Implícita (presença do tipo), sem detalhar campos internos. | Explícita por estrutura/campo (origem, tipo, valores, semântica). |
| Utilidade principal | Inventário de classes a suportar no motor/FX/efeitos. | Guia para interpretar/portar dados e comportamento de skills. |

Conclusão: o relatório de termos é um inventário de **tipos**; ele não substitui a especificação de **parâmetros**. Os itens abaixo listam parâmetros canônicos que **não estão descritos** no relatório de termos.

## 2) Parâmetros canônicos ausentes (não documentados) no relatório de termos

### 2.1 Modelo de definição da skill (`SkillData`)
| Parâmetro | Tipo/estrutura | Significado | Exemplo/valores |
|---|---|---|---|
| `Name` / `Desc` | `LocalText` (`DefaultText`, `LocalTexts`) | Nome e descrição localizados. | Tackle, Ember, Growl… |
| `Released` | bool | Flag de disponibilidade/conclusão. | `true` |
| `Comment` | string | Comentário interno. | `""` |
| `IndexNum` | int | ID/índice do golpe. | 33, 52, 45, 120 |
| `BaseCharges` | int | PP/cargas base. | 5–22 (nos exemplos) |
| `Strikes` | int | Nº de acertos por uso. | `1` (multi-hit em outros) |
| `HitboxAction` | `CombatAction` (objeto polimórfico) | Execução, forma, alcance, animação e FX de ação. | `DashAction`, `AreaAction`, `ProjectileAction`, `ThrowAction`, `SelfAction`… |
| `Explosion` | `ExplosionData` | Splash/explosão associada. | Range 0 ou 1, alvos/tiles/emitters |
| `Data` | `BattleData` | Parâmetros de batalha e pipeline de efeitos. | Elemento, categoria, acerto, estados, eventos, FX |

> O relatório de termos cita `RogueEssence.Data.SkillData` como inercial (883), mas não documenta seus campos.

### 2.2 Instância de skill em runtime (`Skill`)
| Parâmetro | Tipo | Significado |
|---|---|---|
| `SkillNum` | string/id | Referência ao golpe. |
| `Charges` | int | PP restante. |
| `Enabled` | bool | Habilitado. |
| `Sealed` | bool | Selado. |

### 2.3 Parâmetros de `BattleData` (pipeline de combate)
| Parâmetro | Tipo | Significado / valores típicos |
|---|---|---|
| `Element` | string | Tipo elemental (`normal`, `fire`, `rock`, `electric`…). |
| `Category` | `SkillCategory`/int | `0 None, 1 Physical, 2 Magical, 3 Status`. |
| `HitRate` | int | Precisão (%); `-1` = não erra. |
| `SkillStates` | `StateCollection<SkillState>` | Estados/variáveis do golpe (ex.: `BasePowerState.Power`, `SoundState`). |
| `BeforeTryActions` | `PriorityList<BattleEvent>` | Pré-tentativa (pode cancelar uso/turno conforme regra). |
| `BeforeActions` | `PriorityList<BattleEvent>` | Antes da execução. |
| `OnActions` | `PriorityList<BattleEvent>` | Início da ação (por strike). |
| `BeforeExplosions` | `PriorityList<BattleEvent>` | Antes de splash/hitbox de explosão. |
| `BeforeHits` | `PriorityList<BattleEvent>` | Antes do acerto no alvo. |
| `OnHits` | `PriorityList<BattleEvent>` | Ao acertar (dano/status/efeitos). |
| `OnHitTiles` | `PriorityList<BattleEvent>` | Ao atingir tiles (terreno/item/trap). |
| `AfterActions` | `PriorityList<BattleEvent>` | Após o strike. |
| `ElementEffects` | `PriorityList<ElementEffectEvent>` | Modificadores de efetividade elemental. |
| `IntroFX` | `List<BattleFX>` | VFX de introdução (mesmo em evasão). |
| `HitFX` | `BattleFX` | VFX no acerto. |
| `HitCharAction` | `CharAnimData` | Reação/animação do alvo atingido. |

> O relatório de termos lista eventos/estados por tipo (ex.: `DamageFormulaEvent`, `StatusBattleEvent`, `BasePowerState` em "verificar"), mas não documenta **essas listas/fases como campos do schema** nem sua semântica de pipeline.

### 2.4 `CombatAction` base e subclasses (hitbox/execução)
**Base (`CombatAction`) — parâmetros ausentes no termos:**
| Parâmetro | Tipo | Significado |
|---|---|---|
| `TargetAlignments` | `Alignment` (flags: `None/Self/Friend/Foe`) | Alvos válidos. |
| `TileEmitter` | `FiniteEmitter` | FX por tile atingido. |
| `PreActions` | `List<BattleFX>` | FX/sons de preparação. |
| `ActionFX` | `BattleFX` | FX/som principal da ação. |
| `LagBehindTime` | int | Defasagem temporal do efeito/hitbox. |
| `HitOffset` | `Loc` (runtime) | Deslocamento de origem/impacto. |

**Subclasses — parâmetros específicos ausentes no termos:**
| Ação (tipo) | Parâmetros específicos |
|---|---|
| `SelfAction` | `CharAnimData`. |
| `AttackAction` (MELEE) | `HitTiles`, `BurstTiles (TileAlignment)`, `Emitter`, `WideAngle (AttackCoverage: Front/FrontAndCorners/Wide/Around)`, `CharAnimData`. |
| `AreaAction` (AREA) | `Emitter (CircleSquareEmitter)`, `HitTiles`, `BurstTiles`, `HitArea (Hitbox.AreaLimit: Full/Cone/Cross/Sides)`, `Range`, `Speed`, `CharAnimData`. |
| `OffsetAction` (OFFSET) | `Emitter`, `HitTiles`, `BurstTiles`, `HitArea (OffsetArea: Tile/Sides/Cross/Area)`, `Range`, `Speed`, `CharAnimData`. |
| `LinearAction` (base) | `HitTiles`, `Range`, `StopAtHit`, `StopAtWall`. |
| `ProjectileAction` (PROJETIL) | Base linear + `Anim (AnimData)`, `Emitter (AttachPointEmitter)`, `StreamEmitter (ShootingEmitter)`, `Rays (RayCount)`, `Speed`, `Boomerang`, `ItemSprite`, `CharAnimData`. |
| `WaveMotionAction` (ONDA) | Base linear + `Anim (BeamAnimData)`, `Wide`, `Speed`, `Linger`, `CharAnimData`. |
| `ThrowAction` (ARREMESSO) | `Anim`, `Emitter`, `Range`, `Speed`, `Coverage`, `ItemSprite`, `CharAnimData`. |
| `DashAction` (DASH) | Base linear + `CharAnim/pose`, `AppearanceMod` (Normal/DropDown/Invisible/Kidnap/Leap), `SnapBack`, `WideAngle (LineCoverage)` (conforme canônico/docs). |

**Animação do personagem (`CharAnimData`) — ausente como schema de parâmetros:**
| Tipo | Parâmetros | Significado |
|---|---|---|
| `CharAnimFrameType` | `ActionType` (int, índice em `GFXParams.xml`) | Pose por frame/tipo de ação. |
| `CharAnimProcess` | `Process` (None/Spin/Drop/Fly/Kidnap), `AnimOverride` | Animação procedural. |

> O termos lista os tipos de ação/pose (muitos como implementado/inercial), mas não os **campos que controlam alcance, forma, alvo, trajetória e timing**.

### 2.5 `ExplosionData`
| Parâmetro | Tipo | Significado |
|---|---|---|
| `TargetAlignments` | `Alignment` | Alvos afetados pela explosão. |
| `HitTiles` | bool | Afeta tiles. |
| `Range` | int | Raio (0 = sem splash). |
| `Speed` | int | Expansão (tiles/s). |
| `TileEmitter` | `FiniteEmitter` | FX por tile. |
| `Emitter` | `CircleSquareEmitter` | FX de área escalada. |
| `IntroFX` | `List<BattleFX>` | FX antes da explosão. |
| `ExplodeFX` | `BattleFX` | FX/som da explosão. |

### 2.6 `BattleFX` e estrutura de emitters/animações (campos)
| Contexto | Campos observados | Significado |
|---|---|---|
| `BattleFX` | `Delay`, `AbsoluteDelay`, `Sound`, `Emitter`, `ScreenMovement{MinShake,MaxShake,MaxShakeTime}` | Timing, áudio, partícula e tremor de tela. |
| `Anim/Emitter` (exemplos) | `AnimIndex`, `FrameTime`, `StartFrame/EndFrame`, `AnimDir`, `Alpha`, `AnimFlip`, `LocHeight`, `Offset`, `Layer`, `UseDest`, `Cycles`, `TotalTime`, `finished` | Aparência, reprodução e posicionamento do efeito. |

> O termos cataloga tipos de emitters; os **campos de configuração** desses FX não estão especificados nele.

### 2.7 Enums/flags e valores de domínio
| Enum/flag | Valores | Impacto nos parâmetros |
|---|---|---|
| `Alignment` | `None(0), Self(1), Friend(2), Foe(4)` (+combinações) | Alvos em `TargetAlignments` (ação/explosão). |
| `TileAlignment` | `None, Wall, Any` | `BurstTiles`/interação com tiles. |
| `AttackCoverage` | `Front, FrontAndCorners, Wide, Around` | Cobertura do `AttackAction`. |
| `LineCoverage` | `Front, FrontAndCorners, Wide` | Cobertura linear (ex.: dash). |
| `RayCount` | `One, Three, FourCross, Five, Eight` | Raios do projétil. |
| `OffsetArea` | `Tile, Sides, Cross, Area` | Forma do impacto deslocado. |
| `Hitbox.AreaLimit` | `Full, Cone, Cross, Sides` | Forma da área. |
| `SkillCategory` | `None(0), Physical(1), Magical(2), Status(3)` | Categoria de dano/efeito. |
| `DashAppearance` (docs) | `Normal, DropDown, Invisible, Kidnap, Leap` | Aparência da investida. |

### 2.8 Mapeamento de pose/ação canônica
- Relação `ActionType` ↔ índice/entrada em `DumpAsset/Base/GFXParams.xml` (`<Actions>`, `Dash`, `<Fallback>`), ausente como parâmetro mapeado no termos (apenas citado indiretamente por tipos de pose).

## 3) Itens do relatório de termos que exigem detalhamento de parâmetros (lacunas de especificação)

Estes aparecem no termos, mas sem seus **campos/semântica de parâmetros**:

| Item (termos) | Situação no termos | Parâmetros/campos a detalhar (canônico) | Observação no projeto |
|---|---|---|---|
| `RogueEssence.Dungeon.BasePowerState` (597) | **verificar** | `Power` (int) em `SkillStates`; base para dano/fórmula. | Parcialmente usado como `basePower` em fluxos específicos, sem interpretação genérica do estado. |
| `PMDC.Dungeon.CureAttack`, `SleepAttack`, `AttackEndure`, `Infiltrator`, `BoundAttack`, `MoveCharge` | **verificar** | Estados/contextos que alteram condições de uso/bloqueio/fluxo (ex.: agir dormindo/congelado, endurecer, charge/movimento forçado). | Tratados pontualmente (ex.: mapas/flags em `SkillLogic.js`), não como parâmetros genéricos de estado/contexto. |
| `PMDC.Dungeon.AdditionalEffectState`, `ContactState`, `HealState`, `SoundState`, `BladeState`, `FistState`, `JawState`, `PulseState` | **parcial** (manual) | Campos/flags que marcam propriedades do golpe (contato, som, cura, lâmina, punho, mordida, pulso) consultadas por eventos/modificadores. | Cobertura manual/incompleta; dependente de mapeamentos específicos. |
| `RogueEssence.Dungeon.CharAnimFrameType` / `CharAnimProcess` | **inercial** | `ActionType`; `Process`, `AnimOverride` (ver 2.4). | Uso parcial por `animFrameType`/processos. |
| Emitters listados como implementados | **implementado** (tipo) | Campos internos de configuração (anim, tempo, camada, deslocamento, partículas, área, movimento). | Suporte de tipo/geração não implica paridade total de todos os campos. |

## 4) Lacunas no POMD IDLE (consolidado: parâmetros/tipos sem cobertura adequada)

### 4.1 Cobertura estrutural/parâmetros ainda ausente ou incompleta
| Área | O que falta | Impacto |
|---|---|---|
| Pipeline genérico de `BattleData` | Interpretar `BeforeTryActions/BeforeActions/OnActions/BeforeExplosions/BeforeHits/OnHits/OnHitTiles/AfterActions/ElementEffects` por prioridade e `$type`. | Efeitos dependem de casos hardcoded; difícil escalar para todas as skills. |
| `SkillStates` / estados de contexto | Modelo genérico para `BasePowerState` e estados PMDC/RogueEssence (Contact/Sound/Blade/Fist/Jaw/Pulse/Heal/AdditionalEffect, CureAttack/SleepAttack/MoveCharge etc.). | Regras condicionais (dano, modificadores, bloqueios) ficam parciais. |
| `HitboxAction` completo | Suporte fiel a parâmetros de forma/alcance/timing: `WideAngle`, `Rays`, `Boomerang`, `StopAtHit/StopAtWall`, `Speed` de expansão/trajeto, `Linger`, `Coverage`, `BurstTiles/HitTiles`, `SnapBack`, `AppearanceMod`, offsets. | Diferenças de área, trajetória, colisão e comportamento de multi-alvo. |
| `TargetAlignments` e facções | Resolução genérica (Self/Friend/Foe e combinações) para ação e explosão. | Erros em skills de suporte/auto-alvo/área mista. |
| `ExplosionData` | Processamento genérico de splash (range, expansão, alvos, tiles, intro/explode FX). | Explosões corretas só em casos específicos. |
| `BattleFX`/emitters (campos) | Respeito completo a `Delay/AbsoluteDelay/Sound/ScreenMovement` e parâmetros internos de animação/emissão. | Dessincronia visual/sonora e paridade de feedback. |
| Poses/animação | Mapeamento completo `ActionType`↔`GFXParams.xml` e processos (`CharAnimProcess`) em todos os contextos. | Fallbacks/poses incorretas em parte das skills. |
| Instância `Skill` | Estados `Enabled/Sealed` e sincronização completa de cargas/PP por slot. | Restrições de uso e UI/IA imprecisas em casos não cobertos. |

### 4.2 Tipos do termos sem equivalente funcional (priorização sugerida por ocorrência/impacto)

**Eventos/efeitos PMDC ausentes** (124 no termos): incluem, entre os mais frequentes/relevantes, `AdditionalEvent` (132), `RemoveTerrainStateEvent` (92), `BoostCriticalEvent` (24), `OnHitEvent` (23), `RemoveTrapEvent` (16), `AddContextStateEvent` (14), `GiveMapStatusEvent` (13), `AdditionalEndEvent` (13), `WeatherNeededEvent` (12), `HPRecoilEvent` (11), `RemoveItemEvent` (11), `RemoveStateStatusBattleEvent` (11), além de modificadores de dano/acerto/base power, deslocamento, OHKO, clima, itens, transformações etc. (lista completa em `RELATORIO-TERMOS-SKILLS-2026-11-14.md`, seção Ausentes).

**Estados PMDC parciais** (8): `ContactState`, `AdditionalEffectState`, `HealState`, `SoundState`, `BladeState`, `FistState`, `JawState`, `PulseState` — mapeados manualmente, sem cobertura completa de parâmetros/interações.

**Itens em verificação** (10): `BasePowerState`, `FiniteSprinkleEmitter`, `FiniteReleaseRangeEmitter`, `SwingSwitchEmitter`, `CureAttack`, `Infiltrator`, `AttackEndure`, `BoundAttack`, `SleepAttack`, `MoveCharge` — requerem definição de parâmetros/semântica e integração.

## 5) Recomendações práticas (alinhadas ao plano do projeto)

1. **Usar o dump canônico (`DumpAsset/Data/Skill`) como fonte de campos** e o termos como checklist de `$type`: para cada skill/tipo, ler os parâmetros reais (HitboxAction/Explosion/Data) antes de implementar.
2. **Evoluir por camadas** (coerente com `docs/PLANO-INIMIGOS-SKILLS-STATUS-IA.md`): (a) normalizar leitura de metadados/PP/strikes/alcance/alvos, (b) ampliar efeitos/status/eventos prioritários por ocorrência/uso, (c) refinar hitbox/FX/timing.
3. **Priorizar parâmetros de alto impacto**: `TargetAlignments`, `Category/Element/HitRate/BaseCharges/Strikes`, `BasePowerState`, eventos de `OnHits/BeforeHits/OnHitTiles` mais comuns, e flags de contexto/estado (`SoundState`, `ContactState`, charge/sleep-attack) usados por muitas skills.
4. **Registrar simplificações**: onde o motor não suportar um parâmetro (ex.: `Rays`, `Boomerang`, `Speed` de expansão, explosão completa), documentar fallback para evitar divergência silenciosa.

## 6) Referências cruzadas
- `docs/RELATORIO-TERMOS-SKILLS-2026-11-14.md` — inventário de tipos/ocorrências e status.
- `docs/RELATORIO-PARAMETROS-SKILLS-CANONICO-2026-11-15.md` — parâmetros/campos canônicos e correspondência com o motor.
- `docs/REFERENCIAL-ROGUEELEMENTS-ROGUEESSENCE-PMDODUMP.md` — mapa de repositórios/commits canônicos.
- `docs/MAPA-ACOES-GFXPARAMS.md`, `docs/RELATORIO-ARQUETIPOS-ANIMACAO-2026-11-13.md` — poses/ações e arquétipos de hitbox.