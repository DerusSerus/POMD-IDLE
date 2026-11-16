# Relatório — Parâmetros canônicos de Skills (PMDO/RogueEssence/PMDC/DumpAsset)

> Data: 2026-11-15  
> Objetivo: consolidar os **parâmetros usados nas skills** a partir dos repositórios canônicos mapeados, com origem, significado, tipo/valores típicos, exemplos e correspondência com o motor atual do POMD IDLE.  
> Escopo: modelo de dados da skill (metadados, alcance/hitbox/alvos, dano/categoria/elemento/precisão/PP/strikes), estados/eventos por fase, explosão, VFX/FX, flags e efeitos adicionais.

## 1) Fontes canônicas consultadas

| Fonte | Commit/referência | Arquivos/itens usados | O que fornece |
|---|---|---|---|
| **RogueEssence** (`RogueCollab/RogueEssence`, master consultado em 2026-11-15) | `raw.githubusercontent.com/.../master` | `RogueEssence/Data/SkillData.cs`, `RogueEssence/Data/BattleData.cs`, `RogueEssence/Dungeon/Characters/Skill.cs`, `RogueEssence/Dungeon/Characters/CharAction.cs`, `RogueEssence/Dungeon/Characters/ExplosionData.cs`, `RogueEssence/Dungeon/GameEffects/SkillState.cs`, `RogueEssence/Dungeon/GameEffects/BattleEvent.cs` | Estrutura base de `SkillData`/`BattleData`/instância de skill, classes de ação/hitbox (`CombatAction` e subclasses), explosão, estados de skill e contrato de eventos de batalha. |
| **PMDC** (`PMDCollab/PMDC`) | `8db33e4d1e8f3abb751a100b62069a8e6f14aba9` | `PMDC/Dungeon/GameEffects/BattleEvent/*` (listagem via API), `PMDC/Dungeon/AI/*`, `PMDC/Dungeon/GameEffects/*` (mapeado no referencial) | Implementações concretas de eventos/efeitos de batalha (dano, acerto, status, deslocamento, cura, modificadores, etc.) referenciadas pelos dados de skill. |
| **DumpAsset** (`audinowho/DumpAsset`) | `a7491f7dc5f90bda0bcd4a170b5ae6a4e1d76e93` (dados `Version: 0.8.12.0`) | `Data/Skill/{tackle,ember,thunder_wave,rock_throw,growl,self_destruct}.json`, `Base/GFXParams.xml` | Esquema real/serializado das skills (campos, tipos `$type`, valores), exemplos variados e mapeamento de ações/poses/fallbacks. |
| **RawAsset** (`PMDCollab/RawAsset`) | `03c80dad937911572f8fb19903771a47956fc696` | `Particle/`, `Sprite/`, `Icon/`, `Item/`, `transfer.json` etc. (mapeado) | Recursos gráficos brutos referenciados por animações/emitters/índices de VFX (origem dos assets usados em runtime). |
| **PMDODump** (`audinowho/PMDODump`) / contexto local | referenciado em `docs/REFERENCIAL-ROGUEELEMENTS-ROGUEESSENCE-PMDODUMP.md` e regras do projeto | `DataGenerator`, `Scripts`, pipeline de dump | Origem/geração e serialização dos dados; para fórmulas/semântica exata de eventos gerados, consultar dump/código bruto local quando necessário. |
| **Documentação local do projeto** | `docs/RELATORIO-ARQUETIPOS-ANIMACAO-2026-11-13.md`, `docs/MAPA-ACOES-GFXPARAMS.md` | — | Classificação de arquétipos por `$type` de `HitboxAction`, mapeamento de poses/ações (`ActionType`) e observações de campos (inclui casos como `DashAction`). |

> Observação: `CharAction.cs` (RogueEssence) é extenso; parâmetros das subclasses principais foram extraídos do código-fonte; para `DashAction`/`ThrowAction` (parte final do arquivo) complementou-se com o resumo canônico já consolidado em `docs/RELATORIO-ARQUETIPOS-ANIMACAO-2026-11-13.md` (derivado do mesmo fonte).

---

## 2) Modelo de dados da skill

### 2.1 Instância em runtime (`Dungeon/Characters/Skill.cs`)
Representa um golpe equipado/aprendido por um personagem.

| Parâmetro | Tipo | Significado | Valores típicos / exemplo | Correspondência POMD IDLE |
|---|---|---|---|---|
| `SkillNum` | `string` (ID) | Identificador do golpe (referência aos dados). | `"tackle"`, `"ember"` (no dump JSON por arquivo/id); em runtime/índices pode ser numérico/string conforme contexto. | `idSkill`/`skillId` numérico nas chamadas e tabelas (`SkillLogic`, bancos/FX). |
| `Charges` | `int` | PP/cargas restantes da instância. | 0..`BaseCharges`. | `skillCharges[id]` / PP no líder (`_cobrarCargas` em `src/combat/SkillLogic.js`); inimigos/testes podem não consumir. |
| `Enabled` | `bool` | Se o golpe está habilitado para uso. | `true/false`. | Não há modelagem completa equivalente por slot em todos os fluxos. |
| `Sealed` | `bool` | Se o golpe está selado (indisponível). | `true/false`. | Parcial/inexistente como estado dedicado. |

### 2.2 Definição canônica (`Data/SkillData.cs` → `Object` em `DumpAsset/Data/Skill/*.json`)
Metadados e parâmetros estruturais da skill.

| Parâmetro | Tipo | Significado | Valores típicos / exemplo | POMD IDLE (estado atual) |
|---|---|---|---|---|
| `$type` | string | Tipo serializado. | `RogueEssence.Data.SkillData, RogueEssence`. | Implícito no formato dos dados locais convertidos/bancos. |
| `Name` (`LocalText`) | objeto | Nome localizado (`DefaultText`, `LocalTexts`). | Tackle, Ember, Growl… | Nomes em bancos/UX locais (pt/en conforme dados do projeto). |
| `Desc` (`LocalText`) | objeto | Descrição localizada. | Texto por idioma. | Parcial (quando exposto na UI/dados). |
| `Released` | bool | Flag de disponibilidade/conclusão. | `true` nos exemplos. | Geralmente ignorado em runtime local. |
| `Comment` | string | Comentário interno/dev. | `""`. | Ignorado. |
| `IndexNum` | int | Índice/numeração do golpe (dex/move id). | 33 (Tackle), 52 (Ember), 45 (Growl), 120 (Self-Destruct). | Usado como chave (`idSkill`) em bancos, FX, regras especiais em `SkillLogic.js`. |
| `BaseCharges` | int | PP máximo/base. | 22, 15, 14, 5… | `charges`/PP máximo na ficha; consumo em `_cobrarCargas`. |
| `Strikes` | int | Número de golpes/strikes por uso. | `1` (exemplos), multi-hit em outros golpes. | `dadosGolpe.strikes` usado em `SkillLogic.js` (loop multi-hit, VFX por strike em casos). |
| `HitboxAction` | `CombatAction` (polimórfico) | **Como a ação é executada**: animação do usuário, geração de hitboxes, alcance/forma, pré-ações e FX de ação. | `DashAction`, `AreaAction`, `ProjectileAction`, `ThrowAction`, `SelfAction`… | Mapeado parcialmente por `hitboxType`, `range`, poses/FX em `SkillLogic.js`/`hitboxEngine`/`effectManager` (não há pipeline 1:1 de hitboxes). |
| `Explosion` | `ExplosionData` | Efeito de explosão/splash associado (área, alvos, VFX, intro/explode). | Explosão vazia (range 0) ou real (Self-Destruct: range 1, `HitTiles: true`). | Parcial: lógica/VFX específicos tratados caso a caso (ex.: Self-Destruct) e por sistemas de FX locais. |
| `Data` | `BattleData` | Parâmetros de batalha/efeitos: elemento, categoria, acerto, estados, eventos por fase, FX de acerto/intro, reação do alvo. | Ver seção 4. | Parte consumida (elemento/categoria/power/hitRate/efeitos específicos) via bancos locais e regras em `SkillLogic`/`skillEffects`; eventos completos não são interpretados genericamente. |

---

## 3) HitboxAction e CombatAction (execução, alcance e alvos)

Fonte: `RogueEssence/Dungeon/Characters/CharAction.cs`.

### 3.1 Enums e alinhamentos (alvos/tiles/cobertura)

| Enum | Valores | Uso |
|---|---|---|
| `Alignment` (flags) | `None(0), Self(1), Friend(2), Foe(4)` | Quem pode ser alvo (`TargetAlignments`). Combinações: `7` = Self+Friend+Foe (todos), `4` = só inimigos, `1` = só usuário, etc. |
| `TileAlignment` | `None, Wall, Any` | Seleção de tiles afetáveis/que disparam burst (`BurstTiles`, e em ações que suportam). |
| `AttackCoverage` | `Front, FrontAndCorners, Wide, Around` | Cobertura angular de `AttackAction` (melee). |
| `LineCoverage` | `Front, FrontAndCorners, Wide` | Cobertura de linha (ações lineares, ex.: dash). |
| `RayCount` (`ProjectileAction`) | `One, Three, FourCross, Five, Eight` | Quantidade/direções de projéteis. |
| `OffsetArea` (`OffsetAction`) | `Tile, Sides, Cross, Area` | Forma da área no ponto deslocado. |
| `Hitbox.AreaLimit` (usado em área) | `Full, Cone, Cross, Sides` (conforme uso) | Forma geométrica da área (`AreaAction.HitArea` etc.). |

### 3.2 Campos base de `CombatAction` (comuns à maioria das ações)

| Parâmetro | Tipo | Significado | Exemplo/observação | POMD IDLE |
|---|---|---|---|---|
| `TargetAlignments` | `Alignment` | Alvos válidos (self/amigo/inimigo). | Tackle/Ember: `4` (Foe). Growl: `4`. Self-Destruct: `1` (ação no self) mas explosão pode ter outros. | Parcial: resolução de alvo/facção simplificada; `SkillLogic` trata alguns casos (self/aliado) por regras próprias. |
| `TileEmitter` | `FiniteEmitter` | Efeito visual emitido por tile atingido durante a ação/hitbox. | Frequentemente `EmptyFiniteEmitter`. | Simplificado no `effectManager`/tabelas FX. |
| `PreActions` | `List<BattleFX>` | FX/sons de preparação antes da execução (intro da ação). | Normalmente `[]`; podem incluir som/delay. | Parcial (alguns casos especiais/sons). |
| `ActionFX` | `BattleFX` | FX/ som principal no disparo da ação. | Ember: som `DUN_Ember` + emitter. Growl: som `DUN_Growl`. | Mapeado por `data/skills_*fx*` e `effectManager`. |
| `LagBehindTime` | `int` | Atraso/tempo de defasagem (frames/ticks) do efeito/hitbox em relação à ação. | `0` nos exemplos. | Parcial (`lagBehind`/atrasos em FX; `_atrasoMoveToDe` considera cases específicos). |
| `HitOffset` | `Loc` (runtime) | Deslocamento de origem/impacto. | Não serializado típico. | N/A direto. |

### 3.3 Dados de animação do personagem (`CharAnimData`)
| Tipo | Campos | Significado | Exemplo |
|---|---|---|---|
| `CharAnimFrameType` | `ActionType: int` | Pose/ação indexada em `Base/GFXParams.xml` (`<Actions>`); `Dash` na ação define animação de investida. | Tackle `ActionType: 5` (Attack, Dash). Ember `7` (Shoot). Growl `30` (Sound). Rock Throw `7`. |
| `CharAnimProcess` | `Process` (None/Spin/Drop/Fly/Kidnap), `AnimOverride` | Animação procedural/especial do personagem. | Self-Destruct usa `CharAnimFrameType` (39) no sample; processos aparecem em outras skills/status. |

> Referência local: `docs/MAPA-ACOES-GFXPARAMS.md` (índices/poses/fallbacks de `GFXParams.xml`).

### 3.4 Subclasses de ação (hitbox/alcance) — parâmetros específicos

| `$type` (HitboxAction) | Arquétipo | Parâmetros específicos | Semântica | Exemplo |
|---|---|---|---|---|
| `SelfAction` | SELF | `CharAnimData` | Atinge o próprio usuário (hitbox self), sem alcance externo. | — (padrão de buffs/cura); explosões/dados podem ampliar efeito. |
| `AttackAction` | MELEE | `HitTiles: bool`, `BurstTiles: TileAlignment`, `Emitter: FiniteEmitter`, `WideAngle: AttackCoverage (Front/FrontAndCorners/Wide/Around)`, `CharAnimData` | Golpe adjacente/parado no(s) tile(s) à frente/cobertura; cria hitboxes estáticas. Alcance efetivo típico 1. | MELEE em geral (Tackle é Dash no canônico; ver nota). |
| `AreaAction` | AREA | `Emitter: CircleSquareEmitter`, `HitTiles: bool`, `BurstTiles: TileAlignment`, `HitArea: Hitbox.AreaLimit (Full/Cone/Cross/Sides)`, `Range: int (tiles)`, `Speed: int (tiles/s, expansão)`, `CharAnimData` | Área centrada no usuário que expande do raio 0 ao `Range`. | Ember: `HitArea: 0` (Full), `Range: 2`, `Speed: 10`. Growl: `HitArea: 1` (Cone), `Range: 4`, `Speed: 10`, `Category: Status`. |
| `OffsetAction` | OFFSET | `Emitter: CircleSquareEmitter`, `HitTiles: bool`, `BurstTiles: TileAlignment`, `HitArea: OffsetArea (Tile/Sides/Cross/Area)`, `Range: int`, `Speed: int`, `CharAnimData` | Impacto/área em um ponto **deslocado à frente** (distância `Range`), sem deslocamento do usuário. | Skills que “aparecem” no tile-alvo. |
| `ProjectileAction` (herda `LinearAction`) | PROJETIL | `Anim: AnimData`, `Emitter: AttachPointEmitter`, `StreamEmitter: ShootingEmitter`, `Rays: RayCount`, `Speed: int (tiles/s)`, `Boomerang: bool`, `ItemSprite: string`, `CharAnimData` + base `HitTiles, Range, StopAtHit, StopAtWall` | Projétil(es) em linha/rede de raios; pode parar ao acertar/parede, voltar (bumerangue). | Thunder Wave: `Range: 8`, `Speed: 10`, `StopAtHit: true`, `Rays` default One (implícito). |
| `WaveMotionAction` (herda `LinearAction`) | ONDA/FEIXE | `Anim: BeamAnimData`, `Wide: bool` (feixe largo, 3 tiles), `Speed: int`, `Linger: int` (frames), `CharAnimData` + base linear | Varredura de feixe (`BeamSweepHitbox`) ao longo do alcance. | Hyper Beam, Solar Beam etc. (conforme relatórios). |
| `ThrowAction` | ARREMESSO/ARCO (céu) | `Anim: AnimData`, `Emitter: AttachPointEmitter`, `Range: int`, `Speed: int`, `Coverage` (área de pouso), `ItemSprite: string`, `CharAnimData` (conforme docs/código) | Projétil em **arco parabólico** até tile de pouso (`ArcingHitbox`); pode usar sprite de item. | Rock Throw: `AnimIndex: Rock_Pieces`, `Range: 3`, `Speed: 10`, `Coverage: 2`. |
| `DashAction` (herda `LinearAction`) | DASH (investida) | `CharAnim` (pose), `AppearanceMod` (Normal/DropDown/Invisible/Kidnap/Leap), `Range`, `StopAtHit`, `StopAtWall`, `SnapBack`, `WideAngle: LineCoverage`, `HitTiles` (conforme `docs/RELATORIO-ARQUETIPOS-ANIMACAO`) | Usuário **se desloca** ao longo do trajeto; hitbox acompanha (`AttachedCircleHitbox`), pode voltar (`SnapBack`). | Tackle: `Range: 2`, `StopAtHit: true`, `StopAtWall: true`, `ActionType: 5` (Dash). |

**Notas:**
- `LinearAction` (base de Projectile/Wave/Dash): `HitTiles`, `Range`, `StopAtHit`, `StopAtWall`.
- A forma exata de geometria/colisão em runtime depende das classes de hitbox internas (Static/CircleSquare/BeamSweep/Arcing/Attached…), não expostas diretamente no JSON além dos parâmetros acima.

### 3.5 Estrutura `BattleFX` (usada em `PreActions`, `ActionFX`, `IntroFX` itens, `HitFX`, `ExplodeFX`)
Campos observados nos dados:

| Campo | Tipo | Significado |
|---|---|---|
| `Delay` | int | Atraso do efeito (frames/ticks, conforme contexto). |
| `AbsoluteDelay` | bool | Se o atraso é absoluto (independe de modificadores de velocidade de batalha). |
| `Sound` | string | ID do som (ex.: `DUN_Ember`, `DUN_Growl`, `DUN_Rock_Throw`, `DUN_Self-Destruct`). |
| `Emitter` | emitter (polimórfico, `$type`) | Emitter/partícula/anim (ex.: `EmptyFiniteEmitter`, `SingleEmitter` com `Anim`, `StaticAnim`, etc.). |
| `ScreenMovement` | objeto | Tremor de tela (`MinShake`, `MaxShake`, `MaxShakeTime`). |

Campos comuns vistos em emitters/anim nos exemplos: `LocHeight`, `AnimIndex`, `FrameTime`, `StartFrame/EndFrame`, `AnimDir`, `Alpha`, `AnimFlip`, `Offset`, `Layer`, `UseDest`, `Cycles`, `TotalTime`, `finished`.

---

## 4) `BattleData` (parâmetros de batalha e pipeline de efeitos)

Fonte: `RogueEssence/Data/BattleData.cs` e exemplos `DumpAsset/Data/Skill/*.json`.

### 4.1 Metadados de combate e estados

| Parâmetro | Tipo | Significado | Valores típicos / exemplo | POMD IDLE |
|---|---|---|---|---|
| `Element` | string (id de elemento) | Tipo elemental do golpe. | `normal`, `fire`, `rock`, `electric`… | Mapeado para tipos PT/EN do motor; usado em STAB/efetividade (`SkillLogic`). |
| `Category` | `SkillCategory` / int | Categoria de dano. | `0=None, 1=Physical, 2=Magical, 3=Status`. | `category` 1/2/3 tratado (status sem dano direto; físico/especial no cálculo). |
| `HitRate` | int | Chance de acerto (%). | `-1` = não erra (ex.: Self-Destruct), `85` (Rock Throw), `100` (Ember, Growl, Thunder Wave). | `hitRate` usado no cálculo de precisão; overrides especiais (ex.: clima) tratados pontualmente. |
| `SkillStates` | `StateCollection<SkillState>` | Estados/variáveis do golpe consultados por eventos. | `BasePowerState { Power }` (Tackle 50, Ember 40, Rock Throw 55); `PMDC.Dungeon.SoundState` (Growl). | `basePower` e alguns estados especiais mapeados; coleção completa não interpretada genericamente. |

### 4.2 Fases/eventos do pipeline (listas de prioridade)

Campos em `BattleData` (todos `PriorityList<BattleEvent>` salvo indicados):

| Campo | Momento/uso | Observação |
|---|---|---|
| `BeforeTryActions` | Antes de tentar usar o golpe. | Cancelamento aqui impede uso/consumo do turno conforme regra. |
| `BeforeActions` | Antes da execução. | Cancelamento pode passar turno (conforme lógica). |
| `OnActions` | Logo após iniciar o uso (por strike). | Chamada no início de cada strike. |
| `BeforeExplosions` | Após alvo/tile definido, antes de criar hitbox de splash/explosão. | Pode alterar/redirecionar hitbox. |
| `BeforeHits` | Antes de acertar o alvo (alvo disponível). | Modificações pré-acerto/dano/contexto. |
| `OnHits` | Ao acertar o alvo (não ocorre em evasão). | Efeito principal: dano, status, etc. |
| `OnHitTiles` | Ao atingir tile. | Deformação de terreno, remoção de item/armadilha. |
| `AfterActions` | Após todos os alvos do strike (por strike). | Pós-ação/limpeza. |
| `ElementEffects` | `PriorityList<ElementEffectEvent>` | Modifica sistema de efetividade elemental. |

Estrutura de item de evento no JSON: `{"Key": {"str": [prioridade...]}, "Value": {"$type": "<Evento>", ...params}}` (chaves/prioridades variam conforme o evento).

### 4.3 Efeitos visuais/reação de acerto em `BattleData`

| Parâmetro | Tipo | Significado | Exemplo |
|---|---|---|---|
| `IntroFX` | `List<BattleFX>` | VFX antes do alvo ser atingido (toca mesmo se errar). | Geralmente `[]`. |
| `HitFX` | `BattleFX` | VFX ao acertar o alvo. | Rock Throw: animação `Bonemarang_Hit` em `SingleEmitter`. |
| `HitCharAction` | `CharAnimData` | Animação/reação do personagem atingido. | Normalmente `CharAnimFrameType` `ActionType: 0` ou `CharAnimProcess`. |

---

## 5) `ExplosionData` (explosão/splash)

Fonte: `RogueEssence/Dungeon/Characters/ExplosionData.cs` e exemplos DumpAsset.

| Parâmetro | Tipo | Significado | Exemplo |
|---|---|---|---|
| `TargetAlignments` | `Alignment` | Quem a explosão pode atingir. | Rock Throw: `4`; Self-Destruct: `7` (todos). |
| `HitTiles` | bool | Se atinge tiles. | Self-Destruct: `true`. |
| `Range` | int | Raio em tiles (0 = sem splash). | 0 (maioria), 1 (Self-Destruct). |
| `Speed` | int | Velocidade de expansão (tiles/s). | 0 ou 10. |
| `TileEmitter` | `FiniteEmitter` | FX por tile coberto. | Vazio nos exemplos. |
| `Emitter` | `CircleSquareEmitter` | FX de área que escala ao raio. | Self-Destruct: `CircleSquareAreaEmitter` com `Explosion`. |
| `IntroFX` | `List<BattleFX>` | VFX antes da explosão. | `[]`. |
| `ExplodeFX` | `BattleFX` | VFX/som no momento da explosão. | Self-Destruct: som `DUN_Self-Destruct`. |

No POMD IDLE, explosões completas (hitbox + tile/entidade) não são um subsistema genérico equivalente; efeitos específicos são tratados pontualmente.

---

## 6) PMDC — famílias de eventos/efeitos (parâmetros concretos nas skills)

Fonte: `PMDC/Dungeon/GameEffects/BattleEvent/*` (commit `8db33e4`, listagem via GitHub API).

Os `$type` dentro de `BattleData.*` frequentemente vêm de `PMDC.Dungeon.*` (e base `RogueEssence.Dungeon.*`). As famílias de arquivos indicam os domínios de parâmetros/efeitos disponíveis:

| Arquivo/família (PMDC) | Domínio típico de parâmetros/efeitos |
|---|---|
| `AdditionalEffectBattleEvent.cs` | Efeitos adicionais encadeados/condicionais. |
| `BasePowerBattleEvent.cs` | Modificação/cálculo de poder base (ex.: dependente de contexto). |
| `BattleEvent.cs` | Base/utilitários de eventos. |
| `BystanderBattleEvent.cs` | Efeitos em espectadores/terceiros. |
| `CancelBattleEvent.cs` | Cancelamento/interrupção de ações/hits. |
| `ConditionalBattleEvent.cs` | Ramificação por condições. |
| `CounterBattleEvent.cs` | Contra-ataques/retaliação. |
| `DamageModBattleEvent.cs` | Modificadores de dano. |
| `DataModBattleEvent.cs` | Modificação de dados do golpe/contexto. |
| `DirectDamageBattleEvent.cs` | Aplicação direta de dano (ex.: `DamageFormulaEvent`). |
| `DisplaceBattleEvent.cs` | Deslocamento/empurrão/teleporte. |
| `EndureBattleEvent.cs` | Resistência a KO/endurecer. |
| `ForcedMoveBattleEvent.cs` | Movimento forçado/encurralamento. |
| `HPModBattleEvent.cs`, `HealBattleEvent.cs` | Alteração de HP, cura, dreno, corte de HP. |
| `HitRateBattleEvent.cs` | Modificação de precisão/acerto. |
| `HitboxModBattleEvent.cs` | Alteração de hitbox/alcance/área. |
| `InvokeBattleEvent.cs` | Invocação de outros golpes/efeitos. |
| `ItemBattleEvent.cs`, `ItemMetaBattleEvent.cs` | Interação com itens. |
| `MapItemBattleEvent.cs`, `MapStatusBattleEvent.cs` | Itens/status de mapa. |
| `PPModBattleEvent.cs` | Modificação de PP/cargas. |
| `ProgressionBattleEvent.cs` | Progressão (XP, evolução, etc.). |
| `RecoilBattleEvent.cs` | Recuo/dano reflexo. |
| `RecruitmentBattleEvent.cs` | Recrutamento. |
| `ReplaceEffectBattleEvent.cs` | Substituição de efeitos. |
| `ShareBattleEvent.cs` | Compartilhamento (stats/status). |
| `StatusBattleEvent.cs`, `StatusStateBattleEvent.cs` | Aplicação/gestão de status e estados. |
| `SystemBattleEvent.cs` | Efeitos de sistema/regras globais. |
| `TileMetaBattleEvent.cs` | Interação com tiles/terreno (ex.: remover item/trap/terrain state). |
| `TransformBattleEvent.cs` | Transformações. |
| `UtilityBattleEvent.cs` | Utilitários diversos. |

**Exemplos observados nos samples:**
- `PMDC.Dungeon.DamageFormulaEvent` (`OnHits`): aplica dano por fórmula padrão. (Tackle, Ember, Rock Throw)
- `PMDC.Dungeon.StatusStackBattleEvent` (`OnHits`): aplica/empilha status (Growl: `StatusID: "mod_attack"`, `Stack: -1`, `AffectTarget: true`).
- `PMDC.Dungeon.CutHPDamageEvent`, `PMDC.Dungeon.RemoveItemEvent/RemoveTrapEvent/RemoveTerrainStateEvent`, `PMDC.Dungeon.AlignmentDifferentEvent`, `PMDC.Dungeon.NormalizeEvent`: vistos em Self-Destruct (dano por fração de HP, interação com terreno/itens conforme alvo/alinhamento).

> Os parâmetros exatos de cada classe PMDC (nomes/tipos/defaults) residem no código-fonte dessas classes no commit `8db33e4`; o relatório acima cataloga as famílias e exemplos concretos presentes nos dados.

---

## 7) Poses e VFX canônicos (`DumpAsset/Base/GFXParams.xml`)

- **`<Actions>`**: lista ordenada de ações; o índice/ordem define o `ActionType` referenciado por `CharAnimFrameType`/poses. Exemplos relevantes: `Idle(1)`, `Walk(2)`, `Attack(5, Dash=true)`, `Charge(6)`, `Shoot(7)`, `Strike(8)`, `Sound(30)`, `Spin(42)` etc., com cadeias de `<Fallback>`.
- **Emoções**: `Normal`, `Happy`, `Pain`, etc., com fallbacks.
- **Parâmetros globais**: `TileSize`, `PortraitSize`, `ScreenWidth/Height`, ações padrão (`HurtAction`, `WalkAction`, `IdleAction`, `SleepAction`, `ChargeAction`).

No POMD IDLE, a correspondência de pose é feita por `actionType/anim` nas fichas/FX e por rotinas como `definirAnimacaoParaGolpe` (mapeamento parcial em relação ao `GFXParams`).

---

## 8) Exemplos canônicos resumidos

| Skill (Index) | HitboxAction | Range/forma | Data (Elem/Cat/Hit/BasePower) | Strikes | Explosion | Eventos/FX notáveis |
|---|---|---|---|---|---|---|
| **Tackle (33)** | `DashAction` (Action 5/Attack), `Range 2`, `StopAtHit/StopAtWall true`, `TargetAlignments 4` | Investida linear curta | normal / Physical(1) / 100% / 50 | 1 | Range 0 | `OnHits: DamageFormulaEvent`; ação sem som extra destacado. |
| **Ember (52)** | `AreaAction` (Action 7/Shoot), `Range 2`, `Speed 10`, `HitArea Full(0)` | Área expansiva curta | fire / Physical(1) / 100% / 40 | 1 | Range 0 | `ActionFX` som `DUN_Ember` + emitter. |
| **Thunder Wave (86)** | `ProjectileAction` (Action 7), `Range 8`, `Speed 10`, `StopAtHit true` | Projétil linear | electric / Status(3) / 100% / (sem BasePowerState típico de dano) | 1 | Range 0 | Efeito principal por status (paralisia) em eventos (não detalhado no recorte textual, presente nos dados completos). |
| **Rock Throw (88)** | `ThrowAction` (Action 7), `Range 3`, `Speed 10`, `Coverage 2`, `Anim Rock_Pieces` | Arremesso em arco | rock / Physical(1) / 85% / 55 | 1 | Range 0 | `ActionFX` som `DUN_Rock_Throw`; `HitFX` anim `Bonemarang_Hit`. |
| **Growl (45)** | `AreaAction` (Action 30/Sound), `Range 4`, `Speed 10`, `HitArea Cone(1)` | Cone/área sonora | normal / Status(3) / 100% / — | 1 | Range 0 | `SkillStates: SoundState`; `OnHits: StatusStackBattleEvent` (`mod_attack -1`); som `DUN_Growl`. |
| **Self-Destruct (120)** | `SelfAction` (Action 39), `TargetAlignments 1` | Usuário (ação) + explosão | normal / Physical(1) / `HitRate -1` / — | 1 | `TargetAlignments 7`, `Range 1`, `HitTiles true`, `Speed 10`, emitter `Explosion` | `BeforeHits/OnHits/OnHitTiles`: `AlignmentDifferentEvent`, `CutHPDamageEvent` (fração de HP), remoção de itens/traps/terrain states; som `DUN_Self-Destruct`. |

---

## 9) Correspondência com o motor atual do POMD IDLE

### 9.1 Implementado/parcial (exemplos observados)

| Aspecto canônico | Situação no POMD IDLE | Evidência/arquivo |
|---|---|---|
| Identidade, PP/cargas, strikes, base power, elemento/categoria/hit rate | **Parcial/implementado** no fluxo de uso | `src/combat/SkillLogic.js` (`_cobrarCargas`, `strikes`, `calcularDanoDeStrike`, `calcularPrecisaoEfetiva`). |
| `HitboxAction.$type`/alcance/forma como hitbox real | **Parcial/simplificado**: usa `hitboxType`, `range`, resolução por `hitboxEngine` e regras (AoE, mira, sem bloqueio rígido de alcance em alguns casos), não instância de hitboxes canônicas. | `SkillLogic.js`, `src/combat/hitboxEngine.js` (uso indireto). |
| `TargetAlignments` | **Parcial**: ajustes de mira (self/aliado quando não mira inimigo) e resolução de facção simplificada. | `calcularEExecutarAtaque` (bloco de mira/facção). |
| Eventos `BattleData` (OnHits/BeforeHits/etc.) | **Não genérico**: efeitos selecionados hardcoded/mapeados (status, casos especiais como Bide/Sleep Talk/charges/repeat/HP-based power etc.). | `SkillLogic.js`, `src/combat/skillEffects.js`, `src/combat/statusEngine.js`. |
| `ExplosionData` | **Parcial/casos específicos** (ex.: Self-Destruct e FX associados). | Regras/VFX locais. |
| Animação do usuário (`CharAnimFrameType`/pose) | **Parcial**: mapeamento por `animFrameType`/`actionProcess`/`definirAnimacaoParaGolpe`. | `SkillLogic.js` (`_definirAnimacaoDeGolpe`). |
| VFX/FX (emitters, sons, trajetos) | **Parcial** via tabelas próprias | `data/skills_emitter_fx.json`, `data/skills_emitter_fx_data.js`, `src/combat/skillEffects.js`/`effectManager`. |
| Ações de 2 turnos (charge/release), repeat, multi-hit com timing | **Parcial/implementado** para casos cobertos. | `SkillLogic.js` (blocos de charge, repeat, strikes, arremesso/projétil). |

### 9.2 Lacunas principais em relação ao canônico

- **Sem pipeline genérico de `BattleEvent` por prioridade/fase** (RogueEssence/PMDC): eventos e `$type` de `BattleData` não são interpretados dinamicamente.
- **Hitboxes canônicas não reproduzidas 1:1** (geometria, expansão por speed, burst tiles, sweep/beam/arc/attached) — lógica aproximada por tipo/área.
- **`ExplosionData` e `TileEmitter`/emitters polimórficos** não processados de forma geral.
- **Cobertura incompleta de parâmetros de subclasses** (ex.: `WideAngle`, `Rays`, `Boomerang`, `StopAtWall/StopAtHit`, `Linger`, `Coverage`, `AppearanceMod/SnapBack`) exceto onde há regra específica.
- **`SkillStates` e estados/contextos canônicos** apenas parcialmente refletidos.

### 9.3 Pontos de atenção para evolução (inimigos/skills/status/IA)

- Usar `DumpAsset/Data/Skill` (e `BattleData`/eventos PMDC) como fonte de verdade para **moveset, PP, categoria, hitRate, alcance/forma, efeitos e status**.
- Mapear `$type` de `HitboxAction` e campos de `BattleData` para capacidades do motor atual (`hitboxEngine`, `SkillLogic`, `skillEffects`, `statusEngine`) antes de ampliar cobertura genérica.
- Validar semântica contra `PMDC@8db33e4`/RogueEssence quando um evento/estado impactar dano, acerto, controle ou deslocamento.

---

## 10) Limitações deste relatório

- Baseado em **inspeção estrutural e amostras** (não enumeração exaustiva de todos os ~`Data/Skill/*.json` do DumpAsset nem de todas as classes internas de emitters/hitboxes).
- A parte final de `CharAction.cs` (ex.: definição completa de `DashAction`/`ThrowAction` no trecho não totalmente capturado aqui) foi complementada por documentação local derivada do canônico (`docs/RELATORIO-ARQUETIPOS-ANIMACAO-2026-11-13.md`).
- Parâmetros internos de cada `BattleEvent` concreto do PMDC não foram expandidos campo a campo; foram identificados por família e por exemplos presentes nos dados.
- Para paridade fina (timing em frames, fórmulas exatas de dano/acerto/contexto, todos os emitters), consultar os arquivos/código-fonte canônicos nos commits indicados e o dump local.