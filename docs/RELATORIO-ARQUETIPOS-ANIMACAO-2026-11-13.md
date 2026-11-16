# Relatório — Arquétipos de Animação das Skills (revisão humana de classificação)

Gerado em 2026-11-13. Base: `data/auditoria_fx.json` (643 skills, 2026-11-13T03:17:15Z, `tools/export_auditoria_fx.cjs`) + código canônico `RogueEssence/Dungeon/Characters/CharAction.cs` (master, RogueCollab/RogueEssence).

## Para que serve este documento

A auditoria de VFX marca cada skill com um **arquétipo de animação** (MELEE, DASH, PROJETIL...). Durante a revisão visual, o dono do jogo notou divergências entre o que espera (ex.: "ataque de contato = melee") e a tag gerada. Este relatório explica **o que cada tag realmente significa no PMDO**, para que a correção seja feita nos lugares certos.

**Ponto-chave:** a tag do relatório NÃO é um julgamento semântico do jogador — ela copia a **classe concreta do `HitboxAction` no JSON canônico** (campo `$type` do nó `Object.HitboxAction` em `Data/Skill/*.json`). Se você discorda do comportamento visual, a divergência real pode estar:

1. no JSON canônico (a skill realmente usa `DashAction` — o relatório está fiel ao PMDO), ou
2. na expectativa de quem lê (esperava-se "MELEE" por semântica, mas a mecânica é investida).

Em ambos os casos, a decisão de corrigir (e ONDE corrigir) é do dono do jogo. As listas abaixo trazem os dados brutos de cada skill para conferência direta no dump (`Data/Skill/<nome>.json`).

**Critério de separação das listas:** dentro de cada arquétipo, as skills estão divididas em duas tabelas — **sem sprite associado** (o `HitboxAction` não carrega `Anim`; o visual depende só de pose/emissor) em cima, e **COM_SPRITE** (o hitbox carrega um sprite próprio, feature `COM_SPRITE (X)`) embaixo. Critério: presença/ausência da feature `COM_SPRITE` em `data/auditoria_fx.json`.

## Tabela-resumo (tag -> classe canônica -> quantidade)

| Tag do relatório | Classe canônica (CharAction.cs) | Skills |
|---|---|---|
| MELEE | AttackAction (l.388) | 132 |
| PROJETIL | ProjectileAction (l.947) | 112 |
| AREA | AreaAction (l.563) | 141 |
| DASH | DashAction (l.1501) | 90 |
| SELF | SelfAction (l.333) | 81 |
| CEU_OU_ARREMESSO | ThrowAction (l.1269) | 60 |
| OFFSET | OffsetAction (l.708) | 19 |
| ONDA | WaveMotionAction (l.1179) | 8 |
| **Total** | | **643** |

Mapeamento no gerador (`classificarAcao`): AttackAction→MELEE, ProjectileAction→PROJETIL, DashAction→DASH, SelfAction→SELF, AreaAction→AREA, ThrowAction→CEU_OU_ARREMESSO, OffsetAction→OFFSET, WaveMotionAction→ONDA.

Comportamento comum a todos: a classe define (1) a animação do personagem (`BeginAction`), (2) como a hitbox nasce e se comporta (`ReleaseHitboxes`) e (3) qual a pose do sprite tocada (`CharAnimData`/`CharAnim` — índice na lista de ações de `GFXParams.xml`).

## MELEE — AttackAction (132 skills)

**O que o personagem faz:** fica parado e golpeia no tile da frente (adjacente). Sem locomoção.

**Como a hitbox funciona (canônico, ReleaseHitboxes):**
- Cria `StaticHitbox` no tile à frente do personagem (`frontLoc = user.CharLoc + HitOffset + dir.GetLoc()`).
- `WideAngle` (AttackCoverage): `Front` = só a frente; `Wide` = frente + dois adjacentes diagonais-laterais (`DirExt.AddAngles(dir, Dir8.DownRight/DownLeft)`); `Around` = também os 5 tiles restantes em volta (8 ao todo).
- `HitTiles`: a hitbox também acerta TILES (chão), não só personagens.
- `BurstTiles` (TileAlignment): tiles que disparam a explosão no lugar de acertar diretamente (`Emitter` da explosão).
- `CharAnimData`: pose do personagem ao atacar (ex.: `ActionType` 5 = Attack, 8 = Strike, ver `docs/MAPA-ACOES-GFXPARAMS.md`).
- `Emitter` (FiniteEmitter): FX que toca na mão/no tile do golpe.

**O que o jogador vê:** o Pokémon dá um golpe sem andar. Ex.: Attack, Pound, Mega Punch, Shadow Punch, Retaliate.

**Armadilha de leitura:** um golpe físico fortíssimo (Giga Impact) também é MELEE se for parado no adjacente — a tag não mede força nem categoria (física/especial), só a silhueta da ação.

### Skills sem sprite associado (132)

| ID | Nome | Range | Pose | Features | Veredito |
|---|---|---|---|---|---|
| 0 | Attack | — | 5 | — | — |
| 1 | Pound | — | 8 | — | — |
| 2 | Karate Chop | — | 9 | — | — |
| 3 | Double Slap | — | 12 | — | — |
| 4 | Comet Punch | — | 11 | — | — |
| 5 | Mega Punch | — | 11 | — | — |
| 7 | Fire Punch | — | 11 | — | — |
| 8 | Ice Punch | — | 11 | — | — |
| 9 | Thunder Punch | — | 11 | — | — |
| 10 | Scratch | — | 10 | — | — |
| 11 | Vice Grip | — | 18 | — | — |
| 12 | Guillotine | — | 13 | — | — |
| 15 | Cut | — | 6 | — | — |
| 20 | Bind | — | 40 | — | — |
| 21 | Slam | — | 40 | — | — |
| 22 | Vine Whip | — | 40 | — | — |
| 23 | Stomp | — | 24 | — | — |
| 24 | Double Kick | — | 21 | — | — |
| 27 | Rolling Kick | — | 40 | — | — |
| 34 | Body Slam | — | 24 | — | — |
| 35 | Wrap | — | 40 | — | — |
| 44 | Bite | — | 18 | — | — |
| 64 | Peck | — | 20 | — | — |
| 66 | Submission | — | 40 | — | — |
| 67 | Low Kick | — | 21 | — | — |
| 69 | Seismic Toss | — | 40 | — | — |
| 70 | Strength | — | 5 | — | — |
| 91 | Dig | — | 5 | — | — |
| 117 | Bide | — | 40 | — | — |
| 122 | Lick | — | 22 | — | — |
| 125 | Bone Club | — | 8 | — | — |
| 128 | Clamp | — | 5 | — | — |
| 132 | Constrict | — | 6 | — | — |
| 141 | Leech Life | — | 18 | — | — |
| 146 | Dizzy Punch | — | 11 | — | — |
| 152 | Crabhammer | — | 8 | — | — |
| 154 | Fury Swipes | — | 14 | — | — |
| 158 | Hyper Fang | — | 18 | — | — |
| 162 | Super Fang | — | 18 | — | — |
| 163 | Slash | — | 13 | — | — |
| 165 | Struggle | — | 5 | — | — |
| 167 | Triple Kick | — | 40 | — | — |
| 175 | Flail | — | — | — | REQ_CHK |
| 185 | Feint Attack | — | 40 | — | — |
| 186 | Sweet Kiss | — | 25 | — | — |
| 200 | Outrage | — | 24 | BURST_AREA | — |
| 204 | Charm | — | 25 | — | — |
| 206 | False Swipe | — | 13 | — | — |
| 210 | Fury Cutter | — | 13 | — | — |
| 216 | Return | — | 5 | — | — |
| 218 | Frustration | — | 5 | — | — |
| 223 | Dynamic Punch | — | 11 | BURST_AREA | — |
| 229 | Rapid Spin | — | — | — | REQ_CHK |
| 231 | Iron Tail | — | 40 | — | — |
| 232 | Metal Claw | — | 10 | — | — |
| 233 | Vital Throw | — | 40 | — | — |
| 238 | Cross Chop | — | 9 | — | — |
| 242 | Crunch | — | 18 | — | — |
| 249 | Rock Smash | — | 11 | — | — |
| 255 | Spit Up | — | 7 | — | — |
| 263 | Façade | — | 5 | — | — |
| 265 | Smelling Salts | — | 12 | — | — |
| 279 | Revenge | — | 5 | — | — |
| 280 | Brick Break | — | 9 | — | — |
| 282 | Knock Off | — | 12 | — | — |
| 283 | Endeavor | — | 5 | — | — |
| 290 | Secret Power | — | 5 | — | — |
| 291 | Dive | — | 5 | — | — |
| 302 | Needle Arm | — | 11 | — | — |
| 305 | Poison Fang | — | 18 | — | — |
| 306 | Crush Claw | — | 10 | — | — |
| 310 | Astonish | — | 5 | — | — |
| 321 | Tickle | — | 5 | — | — |
| 325 | Shadow Punch | — | 11 | — | — |
| 327 | Sky Uppercut | — | 16 | — | — |
| 335 | Block | — | 19 | — | — |
| 337 | Dragon Claw | — | 10 | — | — |
| 342 | Poison Tail | — | 40 | — | — |
| 348 | Leaf Blade | — | 13 | — | — |
| 358 | Wake-Up Slap | — | 12 | — | — |
| 359 | Hammer Arm | — | 23 | — | — |
| 363 | Natural Gift | — | 36 | — | — |
| 365 | Pluck | — | 20 | — | — |
| 370 | Close Combat | — | 15 | — | — |
| 371 | Payback | — | 5 | — | — |
| 372 | Assurance | — | 8 | — | — |
| 374 | Fling | — | 40 | — | — |
| 378 | Wring Out | — | 40 | — | — |
| 401 | Aqua Tail | — | 40 | — | — |
| 404 | X-Scissor | — | 13 | — | — |
| 409 | Drain Punch | — | 11 | — | — |
| 421 | Shadow Claw | — | 10 | — | — |
| 422 | Thunder Fang | — | 18 | — | — |
| 423 | Ice Fang | — | 18 | — | — |
| 424 | Fire Fang | — | 18 | — | — |
| 440 | Cross Poison | — | 13 | — | — |
| 450 | Bug Bite | — | 18 | — | — |
| 458 | Double Hit | — | 8 | — | — |
| 462 | Crush Grip | — | 40 | — | — |
| 480 | Storm Throw | — | 40 | — | — |
| 484 | Heavy Slam | — | 24 | — | — |
| 490 | Low Sweep | — | 40 | — | — |
| 492 | Foul Play | — | 40 | — | — |
| 495 | After You | — | 40 | — | — |
| 498 | Chip Away | — | 40 | — | — |
| 507 | Sky Drop | — | — | — | REQ_CHK |
| 509 | Circle Throw | — | 40 | — | — |
| 514 | Retaliate | — | 8 | — | — |
| 525 | Dragon Tail | — | 40 | — | — |
| 530 | Dual Chop | — | 9 | — | — |
| 531 | Heart Stamp | — | 5 | — | — |
| 534 | Razor Shell | — | 13 | — | — |
| 535 | Heat Crash | — | 24 | — | — |
| 541 | Tail Slap | — | 40 | — | — |
| 548 | Secret Sword | — | 13 | — | — |
| 566 | Phantom Force | — | 8 | — | — |
| 567 | Trick-or-Treat | — | 36 | — | — |
| 577 | Draining Kiss | — | 5 | — | — |
| 583 | Play Rough | — | 5 | — | — |
| 590 | Confide | — | 6 | — | — |
| 609 | Nuzzle | — | 5 | — | — |
| 610 | Hold Back | — | 8 | — | — |
| 611 | Infestation | — | 5 | — | — |
| 612 | Power-Up Punch | — | 11 | — | — |
| 693 | Brutal Swing | — | 6 | — | — |
| 708 | Shadow Bone | — | 8 | — | — |
| 806 | Skitter Smack | — | 40 | — | — |
| 812 | Flip Turn | — | 5 | — | — |
| 830 | Stone Axe | — | 13 | — | — |
| 866 | Mortal Spin | — | — | — | REQ_CHK |
| 893 | Gigaton Hammer | — | 23 | BURST_AREA | — |
| 895 | Aqua Cutter | — | 5 | — | — |

### Skills COM_SPRITE (0)

| ID | Nome | Range | Pose | Features | Veredito |
|---|---|---|---|---|---|
| — | Nenhuma | — | — | — | — |

## DASH — DashAction (90 skills)

**O que o personagem faz:** CORRE/INVESTE para frente, do ponto de partida até `Range` SQMs, com a animação de investida.

**Como a hitbox funciona (canônico, ReleaseHitboxes):**
- Animação: `CharAnimRush` (Normal), `CharAnimDropDash` (DropDown), `CharAnimGhostDash` (Invisible), `CharAnimKidnapDash` (Kidnap) ou `CharAnimLeapingDash` (Leap), escolhida por `AppearanceMod` (enum DashAppearance: Normal/DropDown/Invisible/Kidnap/Leap).
- `CharAnim` (numérico direto, anotação `[Dev.FrameType(0, true)]`): pose da investida (índice no GFXParams.xml; ex.: 5 = Attack, pose de lunge por ser Dash=sim).
- Hitbox: `AttachedCircleHitbox` — um círculo que ACOMPANHA o personagem durante a investida; acerta tudo que ele atravessa/toca.
- `Range` (SQMs), `StopAtHit` (para no primeiro alvo), `StopAtWall` (para na parede e explode aí, se houver), `SnapBack` (volta ao lugar após o ataque; senão fica no tile final).
- `WideAngle` (LineCoverage): `Front` = linha reta de 1 SQM de largura; `Wide` = 3 SQMs de largura na investida.
- Família `LinearAction` (mesma base de ProjectileAction/WaveMotionAction): tem `HitTiles`, `Range`, `StopAtHit`, `StopAtWall`.

**O que o jogador vê:** o personagem avança como um torpedo (Tackle, Headbutt) e causa dano ao longo do caminho. Ex.: Wing Attack, Shadow Force, Fly (Leap), Extreme Speed, Volt Tackle.

**Armadilha de leitura (o caso que gerou a dúvida):** "golpe de contato" no sentido do jogador (Tackle) NÃO é MELEE no PMDO — é investida com `Range >= 1`, por isso a tag DASH. MELEE = parado adjacente. Quer que a pose/locomoção seja outra? Mude o canônico ou a renderização, não a tag.

### Skills sem sprite associado (74)

| ID | Nome | Range | Pose | Features | Veredito |
|---|---|---|---|---|---|
| 17 | Wing Attack | 2 | 5 | — | — |
| 19 | Fly | 2 | 5 | — | — |
| 25 | Mega Kick | 2 | 21 | — | — |
| 26 | Jump Kick | 3 | 21 | — | — |
| 29 | Headbutt | 2 | 5 | — | — |
| 33 | Tackle | 2 | 5 | — | — |
| 36 | Take Down | 4 | 5 | — | — |
| 37 | Thrash | 2 | 23 | — | — |
| 38 | Double-Edge | 5 | 5 | — | — |
| 57 | Surf | 5 | 5 | cleanse_blue | — |
| 80 | Petal Dance | 2 | 40 | — | Sprite termina no pé do cast |
| 98 | Quick Attack | 3 | 5 | RASTRO_DASH | — |
| 127 | Waterfall | 3 | 5 | — | — |
| 130 | Skull Bash | 6 | 5 | — | — |
| 136 | High Jump Kick | 4 | 21 | RASTRO_DASH | — |
| 168 | Thief | 2 | 8 | — | — |
| 179 | Reversal | 2 | 5 | — | Dano não aumenta com quanto menos vida o caster tem |
| 183 | Mach Punch | 3 | 11 | RASTRO_DASH | Precisa de confirma se e um dash mesmo |
| 198 | Bone Rush | 1 | 8 | — | Multi Hit, não dash |
| 205 | Rollout | 4 | 5 | — | — |
| 209 | Spark | 2 | 5 | — | — |
| 211 | Steel Wing | 2 | 5 | — | — |
| 221 | Sacred Fire | 5 | 5 | — | — |
| 245 | Extreme Speed | 6 | 5 | RASTRO_DASH | — |
| 252 | Fake Out | 6 | 5 | — | — |
| 264 | Focus Punch | 2 | 11 | — | — |
| 276 | Superpower | 2 | 23 | — | — |
| 292 | Arm Thrust | 2 | 8 | — | — |
| 299 | Blaze Kick | 2 | 21 | — | — |
| 301 | Ice Ball | 4 | 5 | — | — |
| 309 | Meteor Mash | 4 | 11 | RASTRO_DASH | — |
| 332 | Aerial Ace | 2 | 13 | — | — |
| 340 | Bounce | 4 | 5 | — | — |
| 360 | Gyro Ball | 4 | 17 | — | — |
| 364 | Feint | 4 | 11 | — | — |
| 366 | Tailwind | 6 | 5 | — | — |
| 367 | Acupressure | 3 | 20 | — | — |
| 386 | Punishment | 3 | 8 | — | — |
| 389 | Sucker Punch | 3 | 5 | — | — |
| 394 | Flare Blitz | 5 | 5 | — | — |
| 395 | Force Palm | 2 | 8 | — | — |
| 398 | Poison Jab | 2 | 20 | — | — |
| 400 | Night Slash | 2 | 13 | — | — |
| 407 | Dragon Rush | 4 | 5 | — | — |
| 416 | Giga Impact | 2 | 5 | — | — |
| 418 | Bullet Punch | 3 | 11 | — | — |
| 425 | Shadow Sneak | 3 | 5 | — | — |
| 428 | Zen Headbutt | 2 | 5 | — | — |
| 431 | Rock Climb | 5 | 5 | — | — |
| 442 | Iron Head | 2 | 5 | — | — |
| 452 | Wood Hammer | 2 | 23 | — | — |
| 453 | Aqua Jet | 3 | 5 | — | — |
| 457 | Head Smash | 5 | 5 | — | — |
| 467 | Shadow Force | 4 | 5 | — | — |
| 488 | Flame Charge | 2 | 5 | — | — |
| 512 | Acrobatics | 3 | 5 | RASTRO_DASH | — |
| 515 | Final Gambit | 2 | 5 | — | — |
| 528 | Wild Charge | 4 | 5 | — | — |
| 532 | Horn Leech | 2 | 20 | — | — |
| 533 | Sacred Sword | 2 | 13 | — | — |
| 537 | Steamroller | 3 | 5 | — | — |
| 560 | Flying Press | 2 | 5 | — | — |
| 563 | Rototiller | 4 | 5 | — | — |
| 660 | First Impression | 6 | 5 | — | — |
| 679 | Lunge | 3 | 5 | — | — |
| 709 | Accelerock | 3 | 5 | — | — |
| 716 | Zing Zap | 2 | 8 | — | — |
| 834 | Wave Crash | 4 | 23 | — | — |
| 853 | Axe Kick | 3 | 21 | — | — |
| 857 | Jet Punch | 4 | 11 | — | — |
| 869 | Kowtow Cleave | 2 | 13 | — | — |
| 884 | Pounce | 3 | 5 | RASTRO_DASH | — |
| 885 | Trailblaze | 2 | 5 | — | — |
| 889 | Rage Fist | 2 | 11 | — | — |

### Skills COM_SPRITE (16)

| ID | Nome | Range | Pose | Features | Veredito |
|---|---|---|---|---|---|
| 30 | Horn Attack | 2 | 20 | COM_SPRITE (Fury_Attack) | — |
| 31 | Fury Attack | 2 | 20 | COM_SPRITE (Fury_Attack) | — |
| 32 | Horn Drill | 2 | 20 | COM_SPRITE (Fury_Attack) | — |
| 41 | Twineedle | 3 | 20 | COM_SPRITE (Twin_Needle) | — |
| 65 | Drill Peck | 3 | 20 | COM_SPRITE (Fury_Attack) | — |
| 143 | Sky Attack | 6 | 5 | COM_SPRITE (Sky_Attack) | — |
| 172 | Flame Wheel | 2 | 5 | COM_SPRITE (Flame_Wheel) | — |
| 224 | Megahorn | 3 | 20 | COM_SPRITE (Sonic_Boom), RASTRO_DASH | — |
| 344 | Volt Tackle | 5 | 5 | COM_SPRITE (Shock_Wave) | — |
| 369 | U-turn | 2 | 5 | COM_SPRITE (U_Turn_Travel) | — |
| 413 | Brave Bird | 5 | 5 | COM_SPRITE (Brave_Bird) | — |
| 529 | Drill Run | 3 | 20 | COM_SPRITE (Fury_Attack) | — |
| 565 | Fell Stinger | 2 | 20 | COM_SPRITE (Fury_Attack) | — |
| 828 | Psyshield Bash | 3 | 5 | COM_SPRITE (Light_Pink) | — |
| 860 | Population Bomb | 1 | 20 | COM_SPRITE (Fury_Attack) | — |
| 887 | Hyper Drill | 3 | 20 | COM_SPRITE (Fury_Attack) | — |

## PROJETIL — ProjectileAction (112 skills)

**O que o personagem faz:** dispara um projétil que VIAJA em linha reta do atacante até atingir algo ou o fim do alcance.

**Como a hitbox funciona (canônico, ReleaseHitboxes):**
- Família `LinearAction`: `Range`, `Speed` (SQMs/s; 0 = instantâneo), `StopAtHit`, `StopAtWall`.
- `Anim` (AnimData): sprite do projétil (ex.: `Shadow_Ball`). `ItemSprite` pode sobrescrever com sprite de item.
- `Emitter` (AttachPointEmitter): FX preso no projétil. `StreamEmitter` (ShootingEmitter): jato contínuo saindo do atacante — o relatório distingue `RETA_CONTINUA` (34) de `DISPARO_UNICO` (78) por esse campo.
- `Rays` (RayCount): direções disparadas a partir do usuário — One (só à frente), Three (frente + lados diagonais), FourCross (frente/trás/esquerda/direita), Five (five-point star), Eight (8 direções).
- `Boomerang`: o projétil volta para o atacante com a hitbox viva.
- Hitbox: `MovingHitbox` linear por direção.

**O que o jogador vê:** um tiro/feitiço viajando em reta (Water Gun, Ember, Shadow Ball). Com `RayCount > 1`, rajadas em estrela/8 direções (ex.: Feather Dance? não — Psywave-like).

### Skills sem sprite associado (65)

| ID | Nome | Range | Pose | Features | Veredito |
|---|---|---|---|---|---|
| 43 | Leer | 8 | 0 | DISPARO_UNICO | — |
| 49 | Sonic Boom | 3 | 30 | RETA_CONTINUA | — |
| 50 | Disable | 6 | 0 | DISPARO_UNICO | — |
| 51 | Acid | 3 | 7 | RETA_CONTINUA | — |
| 53 | Flamethrower | 5 | 7 | RETA_CONTINUA | — |
| 55 | Water Gun | 6 | 7 | RETA_CONTINUA | — |
| 56 | Hydro Pump | 8 | 7 | RETA_CONTINUA | — |
| 58 | Ice Beam | 8 | 7 | RETA_CONTINUA | — |
| 60 | Psybeam | 8 | 7 | RETA_CONTINUA | — |
| 61 | Bubble Beam | 8 | 7 | RETA_CONTINUA | — |
| 62 | Aurora Beam | 8 | 7 | DISPARO_UNICO | — |
| 81 | String Shot | 6 | 7 | RETA_CONTINUA | — |
| 82 | Dragon Rage | 2 | 7 | DISPARO_UNICO | — |
| 85 | Thunderbolt | 2 | 34 | DISPARO_UNICO, RAIOS x4 | — |
| 86 | Thunder Wave | 2 | 7 | RETA_CONTINUA | — |
| 90 | Fissure | 3 | 31 | DISPARO_UNICO | — |
| 95 | Hypnosis | 6 | 36 | RETA_CONTINUA | — |
| 108 | Smokescreen | 5 | 7 | RETA_CONTINUA | — |
| 126 | Fire Blast | 2 | 7 | DISPARO_UNICO, RAIOS x3 | — |
| 137 | Glare | 8 | 36 | DISPARO_UNICO | — |
| 139 | Poison Gas | 3 | 33 | RETA_CONTINUA | — |
| 149 | Psywave | 8 | 7 | RETA_CONTINUA | — |
| 177 | Aeroblast | 8 | 7 | DISPARO_UNICO | — |
| 189 | Mud-Slap | 2 | 7 | RETA_CONTINUA | — |
| 193 | Foresight | 8 | 36 | DISPARO_UNICO | — |
| 194 | Destiny Bond | 6 | 6 | RETA_CONTINUA | — |
| 202 | Giga Drain | 2 | 6 | DISPARO_UNICO | — |
| 212 | Mean Look | 8 | 36 | DISPARO_UNICO | — |
| 225 | Dragon Breath | 5 | 7 | RETA_CONTINUA | — |
| 246 | Ancient Power | 4 | 31 | DISPARO_UNICO | — |
| 261 | Will-O-Wisp | 6 | 7 | DISPARO_UNICO | — |
| 271 | Trick | 8 | 27 | DISPARO_UNICO | — |
| 285 | Skill Swap | 8 | 36 | DISPARO_UNICO | — |
| 307 | Blast Burn | 2 | 7 | DISPARO_UNICO, RAIOS x4 | — |
| 312 | Aromatherapy | 5 | 19 | RETA_CONTINUA | — |
| 314 | Air Cutter | 3 | 7 | RETA_CONTINUA, RAIOS x1 | — |
| 324 | Signal Beam | 8 | 7 | RETA_CONTINUA | — |
| 331 | Bullet Seed | 6 | 7 | RETA_CONTINUA | — |
| 341 | Mud Shot | 4 | 7 | RETA_CONTINUA | — |
| 351 | Shock Wave | 4 | 7 | DISPARO_UNICO, CEU_COLUMN | — |
| 384 | Power Swap | 6 | 36 | DISPARO_UNICO | — |
| 385 | Guard Swap | 6 | 36 | DISPARO_UNICO | — |
| 408 | Power Gem | 3 | 7 | DISPARO_UNICO, RAIOS x1 | — |
| 410 | Vacuum Wave | 3 | 11 | DISPARO_UNICO | — |
| 415 | Switcheroo | 8 | 36 | DISPARO_UNICO | — |
| 427 | Psycho Cut | 2 | 13 | RETA_CONTINUA, RAIOS x1 | — |
| 437 | Leaf Storm | 5 | 7 | RETA_CONTINUA | — |
| 438 | Power Whip | 2 | 5 | DISPARO_UNICO | — |
| 493 | Simple Beam | 8 | 7 | RETA_CONTINUA | — |
| 499 | Clear Smog | 4 | 33 | RETA_CONTINUA | — |
| 503 | Scald | 2 | 7 | RETA_CONTINUA | — |
| 505 | Heal Pulse | 4 | 7 | RETA_CONTINUA | — |
| 506 | Hex | 4 | 36 | DISPARO_UNICO | — |
| 510 | Incinerate | 3 | 7 | DISPARO_UNICO | — |
| 524 | Frost Breath | 5 | 7 | RETA_CONTINUA | — |
| 564 | Sticky Web | 2 | 7 | RETA_CONTINUA | — |
| 597 | Aromatic Mist | 4 | 33 | DISPARO_UNICO | — |
| 608 | Baby-Doll Eyes | 8 | 0 | DISPARO_UNICO | — |
| 683 | Speed Swap | 6 | 36 | DISPARO_UNICO | — |
| 715 | Tearful Look | 8 | — | DISPARO_UNICO | REQ_CHK |
| 736 | Glitzy Glow | 8 | 7 | RETA_CONTINUA | — |
| 787 | Apple Acid | 3 | 7 | DISPARO_UNICO | — |
| 844 | Infernal Parade | 4 | 7 | DISPARO_UNICO | — |
| 845 | Ceaseless Edge | 2 | 13 | RETA_CONTINUA, RAIOS x1 | — |
| 888 | Twin Beam | 8 | 7 | RETA_CONTINUA | — |

### Skills COM_SPRITE (47)

| ID | Nome | Range | Pose | Features | Veredito |
|---|---|---|---|---|---|
| 6 | Pay Day | 4 | 7 | DISPARO_UNICO, COM_SPRITE (Pay_Day) | — |
| 40 | Poison Sting | 2 | 7 | DISPARO_UNICO, COM_SPRITE (Pin_Missile) | — |
| 42 | Pin Missile | 3 | 7 | DISPARO_UNICO, COM_SPRITE (Pin_Missile), RAIOS x1 | — |
| 48 | Supersonic | 3 | 30 | DISPARO_UNICO, COM_SPRITE (Wave_Circle_Yellow) | — |
| 75 | Razor Leaf | 6 | 7 | DISPARO_UNICO, COM_SPRITE (Razor_Leaf) | — |
| 103 | Screech | 4 | 7 | DISPARO_UNICO, COM_SPRITE (Wave_Circle_Green) | — |
| 109 | Confuse Ray | 6 | 36 | DISPARO_UNICO, COM_SPRITE (Confuse_Ray) | — |
| 131 | Spike Cannon | 6 | 7 | DISPARO_UNICO, COM_SPRITE (Spike_Cannon) | — |
| 155 | Bonemerang | 6 | 36 | DISPARO_UNICO, COM_SPRITE (Bonemarang) | — |
| 161 | Tri Attack | 8 | 7 | DISPARO_UNICO, COM_SPRITE (Tri_Attack) | — |
| 190 | Octazooka | 6 | 7 | DISPARO_UNICO, COM_SPRITE (Octazooka) | — |
| 192 | Zap Cannon | 6 | 7 | DISPARO_UNICO, COM_SPRITE (Shock_Wave) | — |
| 226 | Baton Pass | 2 | 42 | DISPARO_UNICO, COM_SPRITE (Swift_Star) | — |
| 237 | Hidden Power | 2 | 36 | DISPARO_UNICO, COM_SPRITE (Reversal_Balls), RAIOS x4 | — |
| 247 | Shadow Ball | 6 | 7 | DISPARO_UNICO, COM_SPRITE (Shadow_Ball) | — |
| 296 | Mist Ball | 6 | 7 | DISPARO_UNICO, COM_SPRITE (Mist_Ball) | — |
| 308 | Hydro Cannon | 6 | 7 | DISPARO_UNICO, COM_SPRITE (Hydro_Cannon) | — |
| 319 | Metal Sound | 4 | 35 | DISPARO_UNICO, COM_SPRITE (Metal_Sound_Wave) | — |
| 320 | Grass Whistle | 4 | 29 | DISPARO_UNICO, COM_SPRITE (Grass_Whistle) | — |
| 333 | Icicle Spear | 6 | 7 | DISPARO_UNICO, COM_SPRITE (Icicle_Spear) | — |
| 345 | Magical Leaf | 4 | 7 | DISPARO_UNICO, COM_SPRITE (Magical_Leaf) | — |
| 350 | Rock Blast | 4 | 7 | DISPARO_UNICO, COM_SPRITE (Rock_Piece_Rotating) | — |
| 352 | Water Pulse | 3 | 7 | DISPARO_UNICO, COM_SPRITE (Wave_Circle_Blue) | — |
| 354 | Psycho Boost | 4 | 7 | DISPARO_UNICO, COM_SPRITE (Focus_Blast_Ball) | — |
| 376 | Trump Card | 4 | 7 | DISPARO_UNICO, COM_SPRITE (Trump_Card_Card) | — |
| 396 | Aura Sphere | 6 | 7 | DISPARO_UNICO, COM_SPRITE (Aura_Sphere) | — |
| 406 | Dragon Pulse | 6 | 7 | DISPARO_UNICO, COM_SPRITE (Dragon_Pulse_Charge) | — |
| 411 | Focus Blast | 6 | 7 | DISPARO_UNICO, COM_SPRITE (Focus_Blast_Ball) | — |
| 412 | Energy Ball | 6 | 7 | DISPARO_UNICO, COM_SPRITE (Energy_Ball) | — |
| 420 | Ice Shard | 3 | 7 | DISPARO_UNICO, COM_SPRITE (Ice_Shard) | — |
| 429 | Mirror Shot | 2 | 7 | DISPARO_UNICO, COM_SPRITE (Mirror_Shot_Glow) | — |
| 430 | Flash Cannon | 8 | 7 | DISPARO_UNICO, COM_SPRITE (Flash_Cannon) | — |
| 439 | Rock Wrecker | 6 | 7 | DISPARO_UNICO, COM_SPRITE (Rock_Wrecker_Boulder) | — |
| 441 | Gunk Shot | 6 | 7 | DISPARO_UNICO, COM_SPRITE (Gunk_Shot) | — |
| 451 | Charge Beam | 8 | 7 | DISPARO_UNICO, COM_SPRITE (Charge_Beam_Shot) | — |
| 479 | Smack Down | 6 | 7 | DISPARO_UNICO, COM_SPRITE (Rock_Pieces) | — |
| 481 | Flame Burst | 6 | 7 | DISPARO_UNICO, COM_SPRITE (Blast_Seed) | — |
| 486 | Electro Ball | 6 | 7 | DISPARO_UNICO, COM_SPRITE (Shock_Wave) | — |
| 497 | Echoed Voice | 3 | 30 | DISPARO_UNICO, COM_SPRITE (Wave_Circle_Yellow) | — |
| 574 | Disarming Voice | 3 | 30 | DISPARO_UNICO, COM_SPRITE (Wave_Circle_Pink) | — |
| 585 | Moonblast | 6 | 7 | DISPARO_UNICO, COM_SPRITE (Dragon_Pulse_Ball) | — |
| 595 | Mystical Fire | 4 | 7 | DISPARO_UNICO, COM_SPRITE (Flame_Wheel) | — |
| 598 | Eerie Impulse | 4 | 35 | DISPARO_UNICO, COM_SPRITE (Metal_Sound_Wave) | — |
| 662 | Spirit Shackle | 6 | 7 | RETA_CONTINUA, COM_SPRITE (Arrow_Shot) | — |
| 677 | Anchor Shot | 4 | 7 | DISPARO_UNICO, COM_SPRITE (Arrow_Shot) | — |
| 780 | Pyro Ball | 6 | 8 | DISPARO_UNICO, COM_SPRITE (Brave_Bird) | — |
| 839 | Barb Barrage | 6 | 7 | DISPARO_UNICO, COM_SPRITE (Spike_Cannon) | — |

## AREA — AreaAction (141 skills)

**O que o personagem faz:** dispara um efeito de ÁREA que se expande em volta de um ponto (centro = posição do usuário).

**Como a hitbox funciona (canônico, ReleaseHitboxes):**
- `CircleSquareHitbox` centrado no usuário (`groundZero = user.CharLoc + HitOffset`), crescendo de 0 até `Range` SQMs com velocidade `Speed` (SQMs por segundo).
- `HitArea` (Hitbox.AreaLimit): `Full` (disco/quadrado completo), `Cone` (cone à frente), `Cross` (cruz), `Sides` (lados).
- `Range`, `Speed`, `BurstTiles`, `HitTiles`, `Emitter` (CircleSquareEmitter — FX que escala com o raio).
- `GetTargetsInArea/IsTargetedInArea`: versão estática para checar área sem instanciar hitbox (usada por outras mecânicas).

**O que o jogador vê:** onda de choque/explosão que se espalha do usuário (Eruption, Rock Slide, Blizzard, Explosion, Flamethrower? — não; Flamethrower é cone se HitArea=Cone).

### Skills sem sprite associado (141)

| ID | Nome | Range | Pose | Features | Veredito |
|---|---|---|---|---|---|
| 13 | Razor Wind | 4 | 36 | — | — |
| 16 | Gust | 1 | 32 | — | — |
| 18 | Whirlwind | 1 | 32 | — | — |
| 28 | Sand Attack | 2 | 7 | — | — |
| 39 | Tail Whip | 1 | 28 | — | — |
| 45 | Growl | 4 | 30 | — | — |
| 46 | Roar | 2 | 38 | — | — |
| 47 | Sing | 1 | 29 | — | — |
| 52 | Ember | 2 | 7 | — | — |
| 54 | Mist | 1 | 33 | — | — |
| 59 | Blizzard | 4 | 36 | — | — |
| 71 | Absorb | 1 | 6 | — | — |
| 72 | Mega Drain | 1 | 6 | — | — |
| 77 | Poison Powder | 2 | 19 | — | — |
| 78 | Stun Spore | 2 | 19 | — | — |
| 79 | Sleep Powder | 2 | 19 | — | — |
| 89 | Earthquake | 4 | 31 | — | — |
| 97 | Agility | 3 | 41 | — | — |
| 101 | Night Shade | 1 | 36 | — | — |
| 112 | Barrier | 1 | 37 | — | — |
| 113 | Light Screen | 1 | 37 | — | — |
| 114 | Haze | 5 | 33 | — | — |
| 115 | Reflect | 1 | 37 | — | — |
| 123 | Smog | 2 | 33 | — | — |
| 129 | Swift | 2 | 7 | — | — |
| 134 | Kinesis | 4 | 36 | — | — |
| 142 | Lovely Kiss | 2 | 0 | — | — |
| 145 | Bubble | 2 | 7 | — | — |
| 147 | Spore | 3 | 19 | — | — |
| 148 | Flash | 2 | 36 | — | — |
| 169 | Spider Web | 3 | 6 | — | — |
| 171 | Nightmare | 4 | 36 | — | — |
| 173 | Snore | 2 | 30 | — | — |
| 178 | Cotton Spore | 3 | 19 | — | — |
| 181 | Powder Snow | 4 | 36 | — | — |
| 184 | Scary Face | 2 | 36 | — | — |
| 191 | Spikes | 3 | 7 | — | — |
| 195 | Perish Song | 2 | 29 | — | — |
| 196 | Icy Wind | 2 | 36 | — | — |
| 208 | Milk Drink | 2 | 6 | — | — |
| 215 | Heal Bell | 5 | 29 | — | — |
| 219 | Safeguard | 2 | 36 | — | — |
| 222 | Magnitude | 4 | 31 | — | — |
| 230 | Sweet Scent | 4 | 19 | — | — |
| 234 | Morning Sun | 4 | 38 | — | — |
| 236 | Moonlight | 2 | 38 | — | — |
| 253 | Uproar | 3 | 25 | — | — |
| 257 | Heat Wave | 4 | 32 | — | — |
| 262 | Memento | 2 | 36 | — | — |
| 270 | Helping Hand | 3 | 42 | — | — |
| 273 | Wish | 1 | 25 | — | — |
| 277 | Magic Coat | 1 | 37 | — | — |
| 278 | Recycle | 4 | 36 | — | — |
| 284 | Eruption | 2 | 31 | — | — |
| 286 | Imprison | 3 | 36 | — | — |
| 287 | Refresh | 1 | 38 | — | — |
| 295 | Luster Purge | 2 | 36 | — | — |
| 297 | Feather Dance | 2 | 26 | — | — |
| 298 | Teeter Dance | 3 | 26 | — | — |
| 300 | Mud Sport | 2 | 26 | — | — |
| 304 | Hyper Voice | 3 | 30 | — | — |
| 313 | Fake Tears | 2 | 25 | — | — |
| 315 | Overheat | 1 | 36 | — | — |
| 316 | Odor Sleuth | 4 | 27 | — | — |
| 318 | Silver Wind | 4 | 32 | — | — |
| 322 | Cosmic Power | 1 | 36 | — | — |
| 323 | Water Spout | 2 | 31 | — | — |
| 328 | Sand Tomb | 1 | 36 | — | — |
| 329 | Sheer Cold | 1 | 36 | — | — |
| 336 | Howl | 3 | 38 | — | — |
| 338 | Frenzy Plant | 3 | 36 | — | — |
| 346 | Water Sport | 2 | 6 | — | — |
| 361 | Healing Wish | 4 | 25 | — | — |
| 373 | Embargo | 3 | 36 | — | — |
| 377 | Heal Block | 4 | 36 | — | — |
| 381 | Lucky Chant | 4 | 29 | — | — |
| 387 | Last Resort | 1 | 36 | — | — |
| 390 | Toxic Spikes | 1 | 6 | — | — |
| 392 | Aqua Ring | 1 | 6 | — | — |
| 393 | Magnet Rise | 1 | 6 | — | — |
| 399 | Dark Pulse | 1 | 36 | — | — |
| 405 | Bug Buzz | 1 | 35 | — | — |
| 432 | Defog | 5 | 32 | — | — |
| 434 | Draco Meteor | 4 | 31 | — | — |
| 435 | Discharge | 4 | 34 | — | — |
| 436 | Lava Plume | 2 | 35 | — | — |
| 448 | Chatter | 2 | 25 | — | — |
| 449 | Judgment | 4 | 38 | — | — |
| 454 | Attack Order | 4 | 36 | — | — |
| 455 | Defend Order | 2 | 36 | — | — |
| 456 | Heal Order | 1 | 36 | — | — |
| 460 | Spacial Rend | 5 | 10 | — | — |
| 461 | Lunar Dance | 5 | 26 | — | — |
| 464 | Dark Void | 5 | 36 | — | — |
| 465 | Seed Flare | 2 | 35 | — | — |
| 466 | Ominous Wind | 4 | 32 | — | — |
| 469 | Wide Guard | 2 | 37 | — | — |
| 476 | Rage Powder | 2 | 19 | — | — |
| 482 | Sludge Wave | 3 | 7 | — | — |
| 485 | Synchronoise | 4 | 35 | — | — |
| 496 | Round | 4 | 29 | — | — |
| 500 | Stored Power | 1 | 36 | — | — |
| 501 | Quick Guard | 2 | 37 | — | — |
| 502 | Ally Switch | 5 | 36 | — | — |
| 511 | Quash | 3 | 36 | — | — |
| 518 | Water Pledge | 0 | 7 | — | — |
| 519 | Fire Pledge | 0 | 7 | — | — |
| 520 | Grass Pledge | 0 | 7 | — | — |
| 521 | Volt Switch | 1 | 34 | — | — |
| 522 | Struggle Bug | 2 | 35 | — | — |
| 523 | Bulldoze | 1 | 31 | — | — |
| 527 | Electroweb | 2 | 36 | — | — |
| 536 | Leaf Tornado | 1 | 36 | — | — |
| 539 | Night Daze | 4 | 36 | — | — |
| 540 | Psystrike | 2 | 36 | — | — |
| 549 | Glaciate | 4 | 36 | — | — |
| 552 | Fiery Dance | 2 | 26 | — | — |
| 555 | Snarl | 3 | 30 | — | — |
| 568 | Noble Roar | 4 | 38 | — | — |
| 569 | Ion Deluge | 2 | 7 | — | — |
| 572 | Petal Blizzard | 4 | 32 | — | — |
| 575 | Parting Shot | 4 | 30 | — | — |
| 578 | Crafty Shield | 4 | 37 | — | — |
| 579 | Flower Shield | 4 | 32 | — | — |
| 584 | Fairy Wind | 4 | 7 | — | — |
| 586 | Boomburst | 2 | 30 | — | — |
| 587 | Fairy Lock | 3 | 36 | — | — |
| 591 | Diamond Storm | 4 | 36 | — | — |
| 599 | Venom Drench | 2 | 7 | — | — |
| 600 | Powder | 3 | 19 | — | — |
| 602 | Magnetic Flux | 3 | 35 | — | — |
| 605 | Dazzling Gleam | 1 | 35 | — | — |
| 664 | Sparkling Aria | 3 | 7 | — | — |
| 691 | Clanging Scales | 3 | 30 | — | — |
| 694 | Aurora Veil | 2 | 38 | — | — |
| 711 | Prismatic Laser | 4 | 38 | — | — |
| 734 | Buzzy Buzz | 3 | 34 | — | — |
| 739 | Freezy Frost | 4 | 36 | — | — |
| 756 | Court Change | 5 | 42 | — | — |
| 791 | Life Dew | 4 | 6 | — | — |
| 864 | Salt Cure | 2 | 7 | — | — |

### Skills COM_SPRITE (0)

| ID | Nome | Range | Pose | Features | Veredito |
|---|---|---|---|---|---|
| — | Nenhuma | — | — | — | — |

## CEU_OU_ARREMESSO — ThrowAction (60 skills)

**O que o personagem faz:** ARREMESSA um projétil em ARCO — ele sobe e cai num tile de aterrissagem à frente/distante.

**Como a hitbox funciona (canônico, ReleaseHitboxes):**
- `ArcingHitbox`: arco balístico do usuário até `GetLanding(...)` (tile de aterrissagem a `Range` SQMs, interpolação de altura no ar).
- `Range`, `Speed` (SQMs/s; 0 = instantâneo), `Coverage` (ArcCoverage): `Single` (1 tile), `Line` (linha), `WideAngle` (o arco pode escolher a linha/triângulo).
- `Anim` (AnimData do projétil), `ItemSprite` (usa sprite de Item se preenchido), `Emitter` (AttachPointEmitter).
- No relatório, skills cujo `TileEmitter` contém `ColumnAnim` (coluna que DESCE do céu no tile) ganham feature `CEU`/`CEU_COLUMN` e a coluna é o visual principal (ex.: Thunder com raio colunar).

**O que o jogador vê:** tiro que cai do céu / arremesso com parábola (Sleep Powder? não — Powder é projétil/poeira; este arquétipo = Egg Bomb, Smack Down?, Rock Throw).

### Skills sem sprite associado (37)

| ID | Nome | Range | Pose | Features | Veredito |
|---|---|---|---|---|---|
| 84 | Thunder Shock | 3 | 34 | — | — |
| 87 | Thunder | 3 | 34 | CEU_COLUMN, CEU | — |
| 92 | Toxic | 2 | 7 | — | — |
| 102 | Mimic | 4 | 25 | — | — |
| 138 | Dream Eater | 3 | 36 | — | — |
| 144 | Transform | 2 | 25 | — | — |
| 164 | Substitute | 3 | 42 | — | — |
| 166 | Sketch | 3 | 36 | — | — |
| 180 | Spite | 3 | 36 | — | — |
| 207 | Swagger | 3 | 38 | — | — |
| 220 | Pain Split | 4 | 36 | — | — |
| 227 | Encore | 2 | 25 | — | — |
| 228 | Pursuit | 4 | 6 | — | — |
| 244 | Psych Up | 4 | 36 | — | — |
| 248 | Future Sight | 3 | 36 | — | — |
| 259 | Torment | 3 | 25 | — | — |
| 260 | Flatter | 2 | 25 | — | — |
| 269 | Taunt | 4 | 25 | — | — |
| 272 | Role Play | 4 | 6 | — | — |
| 281 | Yawn | 3 | 30 | — | — |
| 326 | Extrasensory | 3 | 36 | — | — |
| 353 | Doom Desire | 4 | 36 | — | — |
| 375 | Psycho Shift | 4 | 36 | — | — |
| 382 | Me First | 4 | 43 | — | — |
| 383 | Copycat | 4 | 25 | — | — |
| 391 | Heart Swap | 4 | 7 | — | — |
| 463 | Magma Storm | 3 | 34 | — | — |
| 470 | Guard Split | 2 | 36 | — | — |
| 471 | Power Split | 2 | 36 | — | — |
| 477 | Telekinesis | 3 | 36 | — | — |
| 487 | Soak | 3 | 7 | — | — |
| 494 | Entrainment | 4 | 26 | — | — |
| 513 | Reflect Type | 4 | 37 | — | — |
| 556 | Icicle Crash | 3 | 31 | — | — |
| 589 | Play Nice | 4 | 25 | — | — |
| 777 | Decorate | 3 | 25 | — | — |
| 870 | Flower Trick | 3 | 25 | — | — |

### Skills COM_SPRITE (23)

| ID | Nome | Range | Pose | Features | Veredito |
|---|---|---|---|---|---|
| 73 | Leech Seed | 3 | 7 | COM_SPRITE (Seed_RSE) | — |
| 88 | Rock Throw | 3 | 7 | COM_SPRITE (Rock_Pieces) | — |
| 121 | Egg Bomb | 3 | 7 | COM_SPRITE (Egg_Bomb_Egg) | — |
| 124 | Sludge | 2 | 7 | COM_SPRITE (Sludge) | — |
| 135 | Soft-Boiled | 4 | 7 | COM_SPRITE (Soft_Boiled) | — |
| 140 | Barrage | 3 | 7 | COM_SPRITE (Barrage) | — |
| 188 | Sludge Bomb | 3 | 7 | COM_SPRITE (Poison_Ball_Ranger) | — |
| 213 | Attract | 3 | 25 | COM_SPRITE (Charm_Heart) | — |
| 217 | Present | 3 | 7 | COM_SPRITE (Present) | — |
| 311 | Weather Ball | 3 | 7 | COM_SPRITE (Weather_Ball) | — |
| 343 | Covet | 3 | 25 | COM_SPRITE (Charm_Heart) | — |
| 380 | Gastro Acid | 3 | 7 | COM_SPRITE (Gastro_Acid_Ball) | — |
| 388 | Worry Seed | 4 | 7 | COM_SPRITE (Worry_Seed_Seed) | — |
| 402 | Seed Bomb | 3 | 7 | COM_SPRITE (Seed_RSE) | — |
| 426 | Mud Bomb | 3 | 7 | COM_SPRITE (Mud_Bomb_Ball) | — |
| 443 | Magnet Bomb | 3 | 7 | COM_SPRITE (Metal_Ball_Ranger) | — |
| 445 | Captivate | 2 | 25 | COM_SPRITE (Captivate_Heart) | — |
| 446 | Stealth Rock | 3 | 7 | COM_SPRITE (Stone_Edge_Rock) | — |
| 491 | Acid Spray | 3 | 7 | COM_SPRITE (Gastro_Acid_Ball) | — |
| 516 | Bestow | 3 | 42 | COM_SPRITE (Present) | — |
| 670 | Leafage | 2 | 7 | COM_SPRITE (Leaf_Storm_Hit_Mark) | — |
| 676 | Pollen Puff | 3 | 7 | COM_SPRITE (Energy_Ball) | — |
| 788 | Grav Apple | 3 | 7 | COM_SPRITE (Apple) | — |

## ONDA — WaveMotionAction (8 skills)

**O que o personagem faz:** emite um FEIXE (beam sweep) — diferente do projétil, o feixe é uma varredura que percorre a linha à frente.

**Como a hitbox funciona (canônico, ReleaseHitboxes):**
- Família `LinearAction`: `Range`, `Speed` (SQMs/s), `HitTiles`, `StopAtWall`.
- `Anim`: `BeamAnimData` (Beam/… — sprite de feixe; ver `data/beams.json` e sprites `Lightning`, `Beam`, `Column_*` no manifest).
- `BeamSweepHitbox`: feixe que viaja da posição do usuário até o alcance máximo; `Wide` = feixe com 3 SQMs de largura; `Linger` = frames que o beam permanece visível após atingir o alcance máximo.
- Observação canônica no código: beams NÃO são não-penetrantes por padrão (comentário `GetDescription`: "no beams aren't non-wide or non-piercing").

**O que o jogador vê:** laser/raio contínuo (Hyper Beam, Blast Burn? não — Blast Burn é AREA/Direct? confirmar no dump).

### Skills sem sprite associado (5)

| ID | Nome | Range | Pose | Features | Veredito |
|---|---|---|---|---|---|
| 330 | Muddy Water | 4 | 7 | — | — |
| 362 | Brine | 1 | 7 | — | — |
| 414 | Earth Power | 4 | 31 | — | — |
| 459 | Roar of Time | 8 | 30 | — | — |
| 571 | Forest's Curse | 5 | 7 | — | — |

### Skills COM_SPRITE (3)

| ID | Nome | Range | Pose | Features | Veredito |
|---|---|---|---|---|---|
| 63 | Hyper Beam | 8 | 7 | COM_SPRITE (Beam) | — |
| 76 | Solar Beam | 8 | 7 | COM_SPRITE (Beam_2) | — |
| 617 | Light of Ruin | 8 | 7 | COM_SPRITE (Beam_Pink) | — |

## OFFSET — OffsetAction (19 skills)

**O que o personagem faz:** ataca um tile FIXO à distância (à frente), SEM locomoção e SEM projétil viajando — o efeito "aparece" diretamente no tile de impacto.

**Como a hitbox funciona (canônico, ReleaseHitboxes):**
- `CircleSquareHitbox` posicionado a `Range` SQMs de distância na direção do alvo (groundZero à frente do usuário, não no usuário).
- `OffsetArea` (enum OffsetArea): `Tile` (só o tile-alvo), `Sides` (o tile + adjacentes laterais), `Cross` (o tile + adjacentes), `Area` (área em volta).
- `Range`, `Speed` (SQMs/s; 0 = instantâneo), `Emitter` (CircleSquareEmitter), `BurstTiles`, `HitTiles`.

**O que o jogador vê:** explosão/impacto que surge num tile à frente (o golpe "chega" a distância). Ex.: Seismic Toss, Vital Throw? (confirmar no dump se caíram aqui).

### Skills sem sprite associado (19)

| ID | Nome | Range | Pose | Features | Veredito |
|---|---|---|---|---|---|
| 83 | Fire Spin | 3 | 36 | — | — |
| 93 | Confusion | 3 | 36 | — | — |
| 94 | Psychic | 3 | 36 | — | — |
| 157 | Rock Slide | 2 | 36 | — | — |
| 239 | Twister | 2 | 36 | — | — |
| 250 | Whirlpool | 2 | 36 | — | — |
| 317 | Rock Tomb | 3 | 31 | — | — |
| 403 | Air Slash | 3 | 36 | — | — |
| 419 | Avalanche | 1 | 31 | — | — |
| 444 | Stone Edge | 2 | 31 | — | — |
| 447 | Grass Knot | 2 | 36 | — | — |
| 473 | Psyshock | 2 | 36 | — | — |
| 474 | Venoshock | 2 | 7 | — | — |
| 517 | Inferno | 3 | 36 | — | — |
| 542 | Hurricane | 2 | — | — | REQ_CHK |
| 573 | Freeze-Dry | 2 | 7 | — | — |
| 666 | Floral Healing | 1 | 36 | — | — |
| 740 | Sparkly Swirl | 4 | — | BURST_AREA | REQ_CHK |
| 841 | Bitter Malice | 2 | 36 | — | — |

### Skills COM_SPRITE (0)

| ID | Nome | Range | Pose | Features | Veredito |
|---|---|---|---|---|---|
| — | Nenhuma | — | — | — | — |

## SELF — SelfAction (81 skills)

**O que o personagem faz:** usa a skill sobre SI MESMO (buff, cura, maldição pertinente ao usuário).

**Como a hitbox funciona (canônico, ReleaseHitboxes):**
- Não lança hitbox ofensiva externa: cria `SelfHitbox` no usuário (tile do usuário).
- `PassEmitter`: FX toca no usuário. `GetEffectiveDistance()` = 0, `Distance` = 0.
- Uso típico: buffs de estágio, cura, debuff próprio, Substitute, Detect, Swords Dance, Recover.

**O que o jogador vê:** o personagem faz a pose e o efeito se aplica a ele mesmo.

### Skills sem sprite associado (81)

| ID | Nome | Range | Pose | Features | Veredito |
|---|---|---|---|---|---|
| 14 | Swords Dance | — | 27 | — | — |
| 68 | Counter | — | 37 | — | — |
| 74 | Growth | — | 38 | — | — |
| 96 | Meditate | — | 37 | — | — |
| 99 | Rage | — | 6 | — | — |
| 100 | Teleport | — | 6 | — | — |
| 104 | Double Team | — | 41 | — | — |
| 105 | Recover | — | 6 | — | — |
| 106 | Harden | — | 37 | — | — |
| 107 | Minimize | — | 37 | — | — |
| 110 | Withdraw | — | 37 | — | — |
| 111 | Defense Curl | — | 37 | — | — |
| 116 | Focus Energy | — | 38 | — | — |
| 118 | Metronome | — | 25 | — | — |
| 119 | Mirror Move | — | 36 | — | — |
| 120 | Self-Destruct | — | 39 | — | — |
| 133 | Amnesia | — | 6 | — | — |
| 150 | Splash | — | 43 | — | — |
| 151 | Acid Armor | — | 6 | — | — |
| 153 | Explosion | — | 39 | — | — |
| 156 | Rest | — | 0 | — | — |
| 159 | Sharpen | — | 38 | — | — |
| 160 | Conversion | — | 38 | — | — |
| 170 | Mind Reader | — | 36 | — | — |
| 174 | Curse | — | 42 | — | — |
| 176 | Conversion 2 | — | 38 | — | — |
| 182 | Protect | — | 37 | — | — |
| 187 | Belly Drum | — | 38 | — | — |
| 197 | Detect | — | 6 | — | — |
| 199 | Lock-On | — | 36 | — | — |
| 201 | Sandstorm | — | 36 | — | — |
| 203 | Endure | — | 37 | — | — |
| 214 | Sleep Talk | — | 30 | — | — |
| 235 | Synthesis | — | 38 | — | — |
| 240 | Rain Dance | — | 36 | — | — |
| 241 | Sunny Day | — | 38 | — | — |
| 243 | Mirror Coat | — | 37 | — | — |
| 251 | Beat Up | — | 38 | — | — |
| 254 | Stockpile | — | 39 | — | — |
| 256 | Swallow | — | 6 | — | — |
| 258 | Hail | — | 36 | — | — |
| 266 | Follow Me | — | 25 | — | — |
| 267 | Nature Power | — | 36 | — | — |
| 268 | Charge | — | 6 | — | — |
| 274 | Assist | — | 25 | — | — |
| 275 | Ingrain | — | 6 | — | — |
| 288 | Grudge | — | 36 | — | — |
| 289 | Snatch | — | 6 | — | — |
| 293 | Camouflage | — | 6 | — | — |
| 294 | Tail Glow | — | 25 | — | — |
| 303 | Slack Off | — | 6 | — | — |
| 334 | Iron Defense | — | 37 | — | — |
| 339 | Bulk Up | — | 38 | — | — |
| 347 | Calm Mind | — | 6 | — | — |
| 349 | Dragon Dance | — | 27 | — | — |
| 355 | Roost | — | 6 | — | — |
| 356 | Gravity | — | 6 | — | — |
| 357 | Miracle Eye | — | 36 | — | — |
| 368 | Metal Burst | — | 6 | — | — |
| 379 | Power Trick | — | 36 | — | — |
| 397 | Rock Polish | — | 6 | — | — |
| 417 | Nasty Plot | — | 6 | — | — |
| 433 | Trick Room | — | 36 | — | — |
| 468 | Hone Claws | — | 6 | — | — |
| 472 | Wonder Room | — | 36 | — | — |
| 475 | Autotomize | — | 6 | — | — |
| 478 | Magic Room | — | 36 | — | — |
| 483 | Quiver Dance | — | 32 | — | — |
| 489 | Coil | — | 6 | — | — |
| 504 | Shell Smash | — | 6 | — | — |
| 508 | Shift Gear | — | 6 | — | — |
| 526 | Work Up | — | 43 | — | — |
| 538 | Cotton Guard | — | 37 | — | — |
| 562 | Belch | — | 30 | — | — |
| 580 | Grassy Terrain | — | 6 | — | — |
| 581 | Misty Terrain | — | 6 | — | — |
| 588 | King's Shield | — | 37 | — | — |
| 604 | Electric Terrain | — | 6 | — | — |
| 678 | Psychic Terrain | — | 6 | — | — |
| 837 | Victory Dance | — | 26 | — | — |
| 842 | Shelter | — | 37 | — | — |

### Skills COM_SPRITE (0)

| ID | Nome | Range | Pose | Features | Veredito |
|---|---|---|---|---|---|
| — | Nenhuma | — | — | — | — |

## Como revisar (sugestões práticas)

1. **O ponto que motivou a dúvida:** "isto deveria ser MELEE, veio como DASH". Confira no JSON canônico se o `HitboxAction.$type` é `DashAction`. Se for, o relatório está fiel ao PMDO — quem quiser "ataque de contato sem investida" precisa alterar o canônico OU tratar DASH como contato no motor (é a mesma animação de lunge do sprite nas duas classes).
2. **DASH com `Range = 1`** (se houver) merece conferência no dump — investida de 1 SQM é visualmente próxima do MELEE, mas a hitbox ainda é `AttachedCircleHitbox`.
3. **PROJETIL vs ONDA:** feixe contínuo com `BeamAnimData` é ONDA; tiro/rajada é PROJETIL. Se uma skill apareceu com sprite `Beam_*` mas tag PROJETIL, confira o `HitboxAction.$type` — pode ser que o Beam esteja só no FX, não no hitbox.
4. **CEU_OU_ARREMESSO vs AREA:** coluna que DESCE no tile (ColumnAnim no TileEmitter, feature `CEU`) é ThrowAction; explosão em volta do usuário é AreaAction. Skills com feature `CEU` que o jogador acha erradas — confira o `$type` e o `TileEmitter`.
5. **OFFSET:** tile de impacto fixo à distância; se o canônico tem `Range` e `OffsetArea`, não é erro — é exatamente o que a classe faz.
6. **MELEE com `WideAngle != Front`:** golpes adjacentes que pegam 3 ou 8 tiles também são AttackAction (MELEE); o golpe é parado no adjacente, só abrange mais tiles.
7. **Veredito REQ_CHK:** skills com `CharAnimProcess` (pose de processo Fly/Spin/Drop) não têm `ActionType`; a pose de processo não é suportada no motor — ver seção A de `docs/RELATORIO-SKILL-VFX-2026-11-13.md`.

## Próximo passo sugerido

Este documento lista TODAS as skills de cada tag, com ID/Nome/Range/Pose/Features/Veredito, para conferência direta no dump canônico (`Data/Skill/<arquivo>.json`). Ao decidir cada correção, registre no CHANGELOG (docs/ ou correção de dados) conforme o caso:

- Se o problema for **interpretação nossa** no motor: corrigir em `src/` (ex.: tratar DASH com Range=1 como lunge fixo).
- Se o problema for **nos dados canônicos do dump** que reproduzimos: nunca editar o dump canônico — a decisão vira regra do motor ou do gerador `tools/export_*.cjs`.
- Se o problema for **a classificação do relatório** (não bate com o JSON): corrigir `classificarAcao` em `tools/export_auditoria_fx.cjs` e regenerar o `RELATORIO-SKILL-VFX` / `data/auditoria_fx.json`.

## Fontes

- `data/auditoria_fx.json` (643 skills; fonte `C:\Users\Derus\Documents\Codex\2026-10-09\vam\outputs\PMD-Idle-Workspace\PMDOSetup\PMDO\Data\Skill`)
- `tools/export_auditoria_fx.cjs` (gerador; `classificarAcao` l.69-82)
- `RogueEssence/Dungeon/Characters/CharAction.cs` (master, RogueCollab/RogueEssence; classes: CombatAction l.118, SelfAction l.333, AttackAction l.388, AreaAction l.563, OffsetAction l.708, LinearAction l.891, ProjectileAction l.947, WaveMotionAction l.1179, ThrowAction l.1269, DashAction l.1501; CharAnimFrameType l.254, CharAnimProcess l.286)
- `docs/RELATORIO-SKILL-VFX-2026-11-13.md` (auditoria-mãe)
- `docs/MAPA-ACOES-GFXPARAMS.md` (índice de poses do `GFXParams.xml`)
