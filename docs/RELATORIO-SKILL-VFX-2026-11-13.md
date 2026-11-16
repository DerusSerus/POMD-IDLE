# Relatório — Auditoria de VFX das Skills POMD IDLE x PMDO

Gerado em 2026-11-13 por tools/export_auditoria_fx.cjs. Fonte canônica: Data/Skill/*.json (PMDO 0.8.12).

## Resumo

- Skills Released auditadas: 643
- Pendências detectáveis pelo teste: 7 REQ_CHK (seção A). Demais 636 skills sem etiqueta
- Skills SEM AnimIndex próprio (VFX depende só de pose/som — canônico é vazio mesmo): 70
- FALTA_SPRITE (AnimIndex canônico ausente no disco): 0
- SPRITE_SEM_MANIFEST (PNG existe, mas fora do particles-manifest): 0
- REQ_CHK (precisam da sua confirmação visual — pose de processo Fly/Spin/Drop sem suporte no motor): 7

## Distribuição por arquétipo (ação do HitboxAction canônico)

| Arquétipo | Skills |
|---|---|
| AREA | 141 |
| MELEE | 132 |
| PROJETIL | 112 |
| DASH | 90 |
| SELF | 81 |
| CEU_OU_ARREMESSO | 60 |
| OFFSET | 19 |
| ONDA | 8 |

## Arquétipos de construção da animação

- PROJETIL (ProjectileAction): a partícula viaja do usuário ao alvo — jato/RETA contínua = 34 skills; disparo único/canhão = 78
- CEU/COLUMN (ThrowAction + TileEmitter ColumnAnim ou Beam): a coluna desce do céu sobre o(s) tile(s) alvo = 2 skills
- DASH (DashAction): o ator atravessa para o alvo, deixando rastro = 8 com AfterImageEmitter
- COM_SPRITE (Anim animado preso à hitbox): 89 skills têm um sprite próprio que viaja/acompanha a hitbox (ex.: projéteis, arremessos em arco, feixe, investida do DASH)
- MELEE (AttackAction): ataque direto no adjacente
- SELF (SelfAction): efeito no próprio usuário
- AREA (AreaAction): emitter de área/sprinkle (derrama no raio do alvo)
- ONDA (WaveMotionAction): onda expandida

## SKILLS QUE PRECISAM DA SUA CHECAGEM (confirmação visual)

Os itens abaixo não podem ser provados pelo teste automático — precisam da sua confirmação na tela (jogo + DevTool > SKILL):

### A. Pose de processo (CharAnimProcess) — sem ActionType, sem suporte no motor (7)

Essas skills canônicas usam uma pose de **processo** (Fly/Spin/Drop no assembly PMDC — o mapeamento exato do enum ProcessType não está na fonte aberta, então registramos o número serializado `Process`). O motor não tem suporte a poses de processo — hoje caem no fallback Attack. Confirmar visualmente:

| ID | Nome | Process (serializado no dump) |
|---|---|---|
| 175 | Flail | 1 |
| 229 | Rapid Spin | 1 |
| 507 | Sky Drop | 2 |
| 542 | Hurricane | 1 |
| 715 | Tearful Look | 0 |
| 740 | Sparkly Swirl | 0 |
| 866 | Mortal Spin | 1 |

### B. Skills sem AnimIndex (pose/som apenas — confirmar se bate com o PMDO) (70)

Canônico genuinamente não tem AnimIndex nessas (ataque seco de contato, Self/pose, clima). Confirme que o MOTOR mostra a pose+som iguais ao PMDO:

| ID | Nome | Arquétipo | Pose |
|---|---|---|---|
| 0 | Attack | MELEE | 5 |
| 1 | Pound | MELEE | 8 |
| 21 | Slam | MELEE | 40 |
| 29 | Headbutt | DASH | 5 |
| 33 | Tackle | DASH | 5 |
| 34 | Body Slam | MELEE | 24 |
| 36 | Take Down | DASH | 5 |
| 39 | Tail Whip | AREA | 28 |
| 64 | Peck | MELEE | 20 |
| 69 | Seismic Toss | MELEE | 40 |
| 71 | Absorb | AREA | 6 |
| 72 | Mega Drain | AREA | 6 |
| 84 | Thunder Shock | CEU_OU_ARREMESSO | 34 |
| 97 | Agility | AREA | 41 |
| 98 | Quick Attack | DASH | 5 |
| 102 | Mimic | CEU_OU_ARREMESSO | 25 |
| 104 | Double Team | SELF | 41 |
| 105 | Recover | SELF | 6 |
| 110 | Withdraw | SELF | 37 |
| 116 | Focus Energy | SELF | 38 |
| 117 | Bide | MELEE | 40 |
| 150 | Splash | SELF | 43 |
| 156 | Rest | SELF | 0 |
| 165 | Struggle | MELEE | 5 |
| 177 | Aeroblast | PROJETIL | 7 |
| 179 | Reversal | DASH | 5 |
| 202 | Giga Drain | PROJETIL | 6 |
| 214 | Sleep Talk | SELF | 30 |
| 222 | Magnitude | AREA | 31 |
| 233 | Vital Throw | MELEE | 40 |
| 290 | Secret Power | MELEE | 5 |
| 293 | Camouflage | SELF | 6 |
| 295 | Luster Purge | AREA | 36 |
| 298 | Teeter Dance | AREA | 26 |
| 321 | Tickle | MELEE | 5 |
| 340 | Bounce | DASH | 5 |
| 416 | Giga Impact | DASH | 5 |
| 459 | Roar of Time | ONDA | 30 |
| 460 | Spacial Rend | AREA | 10 |
| 467 | Shadow Force | DASH | 5 |
| 475 | Autotomize | SELF | 6 |
| 480 | Storm Throw | MELEE | 40 |
| 483 | Quiver Dance | SELF | 32 |
| 495 | After You | MELEE | 40 |
| 496 | Round | AREA | 29 |
| 502 | Ally Switch | AREA | 36 |
| 507 | Sky Drop | MELEE | — |
| 508 | Shift Gear | SELF | 6 |
| 509 | Circle Throw | MELEE | 40 |
| 512 | Acrobatics | DASH | 5 |
| 513 | Reflect Type | CEU_OU_ARREMESSO | 37 |
| 514 | Retaliate | MELEE | 8 |
| 515 | Final Gambit | DASH | 5 |
| 523 | Bulldoze | AREA | 31 |
| 525 | Dragon Tail | MELEE | 40 |
| 526 | Work Up | SELF | 43 |
| 530 | Dual Chop | MELEE | 9 |
| 531 | Heart Stamp | MELEE | 5 |
| 532 | Horn Leech | DASH | 20 |
| 538 | Cotton Guard | SELF | 37 |
| 540 | Psystrike | AREA | 36 |
| 541 | Tail Slap | MELEE | 40 |
| 549 | Glaciate | AREA | 36 |
| 560 | Flying Press | DASH | 5 |
| 571 | Forest's Curse | ONDA | 7 |
| 610 | Hold Back | MELEE | 8 |
| 734 | Buzzy Buzz | AREA | 34 |
| 806 | Skitter Smack | MELEE | 40 |
| 842 | Shelter | SELF | 37 |
| 884 | Pounce | DASH | 5 |

### C. Skills com coluna do céu (beam Descend) — confirmar a descida do raio (2)

| ID | Nome | Beam canônico |
|---|---|---|
| 87 | Thunder | Lightning_RSE, Charge_Up |
| 351 | Shock Wave | Lightning, Spark |

## Skills com FALTA_SPRITE (AnimIndex canônico inexistente no projeto)

Nenhuma.

## Skills com SPRITE_SEM_MANIFEST (PNG ok, recorte não configurado)

Nenhuma.

## Tabela completa (todas as 643 skills)

| ID | Nome | Arquétipo | Pose | Features | Sprites (seção: índice) | Veredito |
|---|---|---|---|---|---|---|
| 0 | Attack | MELEE | 5 | — | — | — |
| 1 | Pound | MELEE | 8 | — | — | — |
| 2 | Karate Chop | MELEE | 9 | — | Print_Hand | — |
| 3 | Double Slap | MELEE | 12 | — | Charge_Up; Force_Palm_Hand | — |
| 4 | Comet Punch | MELEE | 11 | — | Print_Fist | — |
| 5 | Mega Punch | MELEE | 11 | — | Print_Fist; Mega_Background_Yellow | — |
| 6 | Pay Day | PROJETIL | 7 | DISPARO_UNICO, COM_SPRITE (Pay_Day) | Pay_Day | — |
| 7 | Fire Punch | MELEE | 11 | — | Print_Fist; Flamethrower | — |
| 8 | Ice Punch | MELEE | 11 | — | Print_Fist; Ice_Pieces | — |
| 9 | Thunder Punch | MELEE | 11 | — | Print_Fist; Spark | — |
| 10 | Scratch | MELEE | 10 | — | Scratch | — |
| 11 | Vice Grip | MELEE | 18 | — | Vice_Grip | — |
| 12 | Guillotine | MELEE | 13 | — | Guillotine_Front; Guillotine_Back | — |
| 13 | Razor Wind | AREA | 36 | — | Razor_Wind | — |
| 14 | Swords Dance | SELF | 27 | — | Swords_Dance | — |
| 15 | Cut | MELEE | 6 | — | Cut | — |
| 16 | Gust | AREA | 32 | — | Gust | — |
| 17 | Wing Attack | DASH | 5 | — | Air_Slash_Slash; Wing_Attack | — |
| 18 | Whirlwind | AREA | 32 | — | Gust_Wind; Gust | — |
| 19 | Fly | DASH | 5 | — | Wing_Attack | — |
| 20 | Bind | MELEE | 40 | — | Wrap_White_Back; Wrap_White_Front | — |
| 21 | Slam | MELEE | 40 | — | — | — |
| 22 | Vine Whip | MELEE | 40 | — | Vine_Whip; Vine_Whip_2 | — |
| 23 | Stomp | MELEE | 24 | — | Print_Foot | — |
| 24 | Double Kick | MELEE | 21 | — | Print_Foot | — |
| 25 | Mega Kick | DASH | 21 | — | Mega_Background_Yellow; Print_Foot | — |
| 26 | Jump Kick | DASH | 21 | — | Print_Foot | — |
| 27 | Rolling Kick | MELEE | 40 | — | Print_Foot | — |
| 28 | Sand Attack | AREA | 7 | — | Sand_Tomb_Sand | — |
| 29 | Headbutt | DASH | 5 | — | — | — |
| 30 | Horn Attack | DASH | 20 | COM_SPRITE (Fury_Attack) | Fury_Attack | — |
| 31 | Fury Attack | DASH | 20 | COM_SPRITE (Fury_Attack) | Fury_Attack | — |
| 32 | Horn Drill | DASH | 20 | COM_SPRITE (Fury_Attack) | Fury_Attack | — |
| 33 | Tackle | DASH | 5 | — | — | — |
| 34 | Body Slam | MELEE | 24 | — | — | — |
| 35 | Wrap | MELEE | 40 | — | Wrap_White_Back; Wrap_White_Front | — |
| 36 | Take Down | DASH | 5 | — | — | — |
| 37 | Thrash | DASH | 23 | — | Rage | — |
| 38 | Double-Edge | DASH | 5 | — | Worry_Seed_Hit | — |
| 39 | Tail Whip | AREA | 28 | — | — | — |
| 40 | Poison Sting | PROJETIL | 7 | DISPARO_UNICO, COM_SPRITE (Pin_Missile) | Pin_Missile; Bubbles_Purple | — |
| 41 | Twineedle | DASH | 20 | COM_SPRITE (Twin_Needle) | Twin_Needle | — |
| 42 | Pin Missile | PROJETIL | 7 | DISPARO_UNICO, COM_SPRITE (Pin_Missile), RAIOS x1 | Pin_Missile | — |
| 43 | Leer | PROJETIL | 0 | DISPARO_UNICO | Leer | — |
| 44 | Bite | MELEE | 18 | — | Bite | — |
| 45 | Growl | AREA | 30 | — | Growl | — |
| 46 | Roar | AREA | 38 | — | Growl | — |
| 47 | Sing | AREA | 29 | — | Music_Notes | — |
| 48 | Supersonic | PROJETIL | 30 | DISPARO_UNICO, COM_SPRITE (Wave_Circle_Yellow) | Wave_Circle_Yellow; Circle_Thick_Red_Out | — |
| 49 | Sonic Boom | PROJETIL | 30 | RETA_CONTINUA | Sonic_Boom | — |
| 50 | Disable | PROJETIL | 0 | DISPARO_UNICO | Leer | — |
| 51 | Acid | PROJETIL | 7 | RETA_CONTINUA | Bubbles_Green | — |
| 52 | Ember | AREA | 7 | — | Fire_Spin_Fireball; Ember | — |
| 53 | Flamethrower | PROJETIL | 7 | RETA_CONTINUA | Flamethrower_2; Flamethrower | — |
| 54 | Mist | AREA | 33 | — | Smoke_White | — |
| 55 | Water Gun | PROJETIL | 7 | RETA_CONTINUA | Hydro_Pump_RSE; Hydro_Cannon | — |
| 56 | Hydro Pump | PROJETIL | 7 | RETA_CONTINUA | Hydro_Pump_RSE; Hydro_Cannon | — |
| 57 | Surf | DASH | 5 | — | Water_Column_Ranger; Hydro_Cannon | — |
| 58 | Ice Beam | PROJETIL | 7 | RETA_CONTINUA | Power_Gem_Shot; Ice_Pieces | — |
| 59 | Blizzard | AREA | 36 | — | Blizzard; Ice_Pieces | — |
| 60 | Psybeam | PROJETIL | 7 | RETA_CONTINUA | Aurora_Beam_Custom | — |
| 61 | Bubble Beam | PROJETIL | 7 | RETA_CONTINUA | Wind_Bubbles; Bubbles_Blue | — |
| 62 | Aurora Beam | PROJETIL | 7 | DISPARO_UNICO | Column_Blue [beam]; Column_Green [beam]; Column_Pink [beam] | — |
| 63 | Hyper Beam | ONDA | 7 | COM_SPRITE (Beam) | Beam [beam] | — |
| 64 | Peck | MELEE | 20 | — | — | — |
| 65 | Drill Peck | DASH | 20 | COM_SPRITE (Fury_Attack) | Fury_Attack | — |
| 66 | Submission | MELEE | 40 | — | Charge_Up | — |
| 67 | Low Kick | MELEE | 21 | — | Print_Foot; Hammer_Arm_Smoke | — |
| 68 | Counter | SELF | 37 | — | Charge_Up | — |
| 69 | Seismic Toss | MELEE | 40 | — | — | — |
| 70 | Strength | MELEE | 5 | — | Charge_Up | — |
| 71 | Absorb | AREA | 6 | — | — | — |
| 72 | Mega Drain | AREA | 6 | — | — | — |
| 73 | Leech Seed | CEU_OU_ARREMESSO | 7 | COM_SPRITE (Seed_RSE) | Seed_RSE; Leech_Seed_Sprout | — |
| 74 | Growth | SELF | 38 | — | Circle_Small_Green_Out | — |
| 75 | Razor Leaf | PROJETIL | 7 | DISPARO_UNICO, COM_SPRITE (Razor_Leaf) | Razor_Leaf; Razor_Leaf_Charge | — |
| 76 | Solar Beam | ONDA | 7 | COM_SPRITE (Beam_2) | Beam_2 [beam] | — |
| 77 | Poison Powder | AREA | 19 | — | Spores_RSE_Purple; Puff_Purple | — |
| 78 | Stun Spore | AREA | 19 | — | Spores_RSE_Yellow; Puff_Brown | — |
| 79 | Sleep Powder | AREA | 19 | — | Spores_RSE_Green; Puff_Green | — |
| 80 | Petal Dance | DASH | 17 | — | Petal_Dance_Back; Petal_Dance_Front | — |
| 81 | String Shot | PROJETIL | 7 | RETA_CONTINUA | String_Shot_Ball; String_Shot_Web | — |
| 82 | Dragon Rage | PROJETIL | 7 | DISPARO_UNICO | Blast_Burn; Flamethrower | — |
| 83 | Fire Spin | OFFSET | 36 | — | Fire_Spin_Back; Fire_Spin_Front | — |
| 84 | Thunder Shock | CEU_OU_ARREMESSO | 34 | — | — | — |
| 85 | Thunderbolt | PROJETIL | 34 | DISPARO_UNICO, RAIOS x4 | Lightning [beam] | — |
| 86 | Thunder Wave | PROJETIL | 7 | RETA_CONTINUA | Wave_Circle_Yellow; Spark | — |
| 87 | Thunder | CEU_OU_ARREMESSO | 34 | CEU_COLUMN, CEU | Lightning_RSE [beam]; Charge_Up | — |
| 88 | Rock Throw | CEU_OU_ARREMESSO | 7 | COM_SPRITE (Rock_Pieces) | Rock_Pieces; Bonemarang_Hit | — |
| 89 | Earthquake | AREA | 31 | — | Circle_Green_Out | — |
| 90 | Fissure | PROJETIL | 31 | DISPARO_UNICO | Fissure | — |
| 91 | Dig | MELEE | 5 | — | Dig | — |
| 92 | Toxic | CEU_OU_ARREMESSO | 7 | — | Shadow_Force_Back; Shadow_Force_Front | — |
| 93 | Confusion | OFFSET | 36 | — | Circle_Thick_Red_Out; Charge_Up | — |
| 94 | Psychic | OFFSET | 36 | — | Circle_Thick_Red_Out; Psychic | — |
| 95 | Hypnosis | PROJETIL | 36 | RETA_CONTINUA | Wave_Circle_Purple; Psychic; Circle_Thick_Red_Out | — |
| 96 | Meditate | SELF | 37 | — | Charge_Up | — |
| 97 | Agility | AREA | 41 | — | — | — |
| 98 | Quick Attack | DASH | 5 | RASTRO_DASH | — | — |
| 99 | Rage | SELF | 6 | — | Rage | — |
| 100 | Teleport | SELF | 6 | — | Charge_Up; Circle_Red_Out | — |
| 101 | Night Shade | AREA | 36 | — | Dark_Pulse_Ranger | — |
| 102 | Mimic | CEU_OU_ARREMESSO | 25 | — | — | — |
| 103 | Screech | PROJETIL | 7 | DISPARO_UNICO, COM_SPRITE (Wave_Circle_Green) | Wave_Circle_Green | — |
| 104 | Double Team | SELF | 41 | — | — | — |
| 105 | Recover | SELF | 6 | — | — | — |
| 106 | Harden | SELF | 37 | — | Circle_Small_White_In | — |
| 107 | Minimize | SELF | 37 | — | Circle_Small_Green_In | — |
| 108 | Smokescreen | PROJETIL | 7 | RETA_CONTINUA | Puff_Black | — |
| 109 | Confuse Ray | PROJETIL | 36 | DISPARO_UNICO, COM_SPRITE (Confuse_Ray) | Confuse_Ray | — |
| 110 | Withdraw | SELF | 37 | — | — | — |
| 111 | Defense Curl | SELF | 37 | — | Defense_Curl | — |
| 112 | Barrier | AREA | 37 | — | Screen_RSE_Gray | — |
| 113 | Light Screen | AREA | 37 | — | Screen_RSE_Yellow | — |
| 114 | Haze | AREA | 33 | — | Haze; Smoke_Black | — |
| 115 | Reflect | AREA | 37 | — | Screen_RSE_Blue | — |
| 116 | Focus Energy | SELF | 38 | — | — | — |
| 117 | Bide | MELEE | 40 | — | — | — |
| 118 | Metronome | SELF | 25 | — | Metronome | — |
| 119 | Mirror Move | SELF | 36 | — | Charge_Up | — |
| 120 | Self-Destruct | SELF | 39 | — | Grass_Clear | — |
| 121 | Egg Bomb | CEU_OU_ARREMESSO | 7 | COM_SPRITE (Egg_Bomb_Egg) | Egg_Bomb_Egg | — |
| 122 | Lick | MELEE | 22 | — | Lick | — |
| 123 | Smog | AREA | 33 | — | Smoke_Brown | — |
| 124 | Sludge | CEU_OU_ARREMESSO | 7 | COM_SPRITE (Sludge) | Sludge; Puff_Purple | — |
| 125 | Bone Club | MELEE | 8 | — | Bonemarang_Hit | — |
| 126 | Fire Blast | PROJETIL | 7 | DISPARO_UNICO, RAIOS x3 | Fire_Blast; Flamethrower | — |
| 127 | Waterfall | DASH | 5 | — | Aqua_Tail_Splash; Water_Column_Ranger | — |
| 128 | Clamp | MELEE | 5 | — | Clamp | — |
| 129 | Swift | AREA | 7 | — | Swift_RSE | — |
| 130 | Skull Bash | DASH | 5 | — | Brave_Bird_Hit | — |
| 131 | Spike Cannon | PROJETIL | 7 | DISPARO_UNICO, COM_SPRITE (Spike_Cannon) | Spike_Cannon | — |
| 132 | Constrict | MELEE | 6 | — | Wrap_Green_Back; Wrap_Green_Front | — |
| 133 | Amnesia | SELF | 6 | — | Nasty_Plot_Think | — |
| 134 | Kinesis | AREA | 36 | — | Psychic; Kinesis_Spoon | — |
| 135 | Soft-Boiled | CEU_OU_ARREMESSO | 7 | COM_SPRITE (Soft_Boiled) | Soft_Boiled | — |
| 136 | High Jump Kick | DASH | 21 | RASTRO_DASH | Print_Foot | — |
| 137 | Glare | PROJETIL | 36 | DISPARO_UNICO | Leer; Scary_Face | — |
| 138 | Dream Eater | CEU_OU_ARREMESSO | 36 | — | Psychic | — |
| 139 | Poison Gas | PROJETIL | 33 | RETA_CONTINUA | Smoke_Purple | — |
| 140 | Barrage | CEU_OU_ARREMESSO | 7 | COM_SPRITE (Barrage) | Barrage | — |
| 141 | Leech Life | MELEE | 18 | — | Fangs_Red | — |
| 142 | Lovely Kiss | AREA | 0 | — | Lovely_Kiss_Lips; Lovely_Kiss_Hit | — |
| 143 | Sky Attack | DASH | 5 | COM_SPRITE (Sky_Attack) | Sky_Attack; Slash_Blue_RSE | — |
| 144 | Transform | CEU_OU_ARREMESSO | 25 | — | Puff_Green | — |
| 145 | Bubble | AREA | 7 | — | Bubble_Pop_Blue | — |
| 146 | Dizzy Punch | MELEE | 11 | — | Print_Fist; Dizzy_Punch_Hit | — |
| 147 | Spore | AREA | 19 | — | Spore; Puff_Brown | — |
| 148 | Flash | AREA | 36 | — | Sparkle_RSE; White | — |
| 149 | Psywave | PROJETIL | 7 | RETA_CONTINUA | Wave_Circle_Purple | — |
| 150 | Splash | SELF | 43 | — | — | — |
| 151 | Acid Armor | SELF | 6 | — | Bubbles_Blue | — |
| 152 | Crabhammer | MELEE | 8 | — | Charge_Up; Water_Spout_Splash; Crab_Hammer_PMDO | — |
| 153 | Explosion | SELF | 39 | — | Grass_Clear | — |
| 154 | Fury Swipes | MELEE | 14 | — | Fury_Swipes | — |
| 155 | Bonemerang | PROJETIL | 36 | DISPARO_UNICO, COM_SPRITE (Bonemarang) | Bonemarang; Bonemarang_Hit | — |
| 156 | Rest | SELF | 0 | — | — | — |
| 157 | Rock Slide | OFFSET | 36 | — | Rock_Slide_Back; Rock_Slide_Front | — |
| 158 | Hyper Fang | MELEE | 18 | — | Fangs_Red; Mega_Background_Yellow | — |
| 159 | Sharpen | SELF | 38 | — | Sharpen | — |
| 160 | Conversion | SELF | 38 | — | Puff_Green; Puff_Yellow; Puff_Blue; Puff_Red | — |
| 161 | Tri Attack | PROJETIL | 7 | DISPARO_UNICO, COM_SPRITE (Tri_Attack) | Tri_Attack; Tri_Attack_Hit | — |
| 162 | Super Fang | MELEE | 18 | — | Fangs_Yellow; Mega_Background_Red | — |
| 163 | Slash | MELEE | 13 | — | Slash_Ranger | — |
| 164 | Substitute | CEU_OU_ARREMESSO | 42 | — | Puff_Green | — |
| 165 | Struggle | MELEE | 5 | — | — | — |
| 166 | Sketch | CEU_OU_ARREMESSO | 36 | — | Circle_Small_Blue_In; Sketch | — |
| 167 | Triple Kick | MELEE | 40 | — | Print_Foot | — |
| 168 | Thief | DASH | 8 | — | Shadow_Force_Hit | — |
| 169 | Spider Web | AREA | 6 | — | String_Shot_Web | — |
| 170 | Mind Reader | SELF | 36 | — | Mean_Look_RSE | — |
| 171 | Nightmare | AREA | 36 | — | Curse | — |
| 172 | Flame Wheel | DASH | 5 | COM_SPRITE (Flame_Wheel) | Flame_Wheel; Flamethrower | — |
| 173 | Snore | AREA | 30 | — | Snore; Thorn_Gold | — |
| 174 | Curse | SELF | 42 | — | Charge_Up; Curse_Nail; Curse | — |
| 175 | Flail | MELEE | — | — | Emote_Sweating | REQ_CHK — CharAnimProcess (Process=1): pose de processo (Fly/Spin/Drop) sem ActionType, sem suporte no motor |
| 176 | Conversion 2 | SELF | 38 | — | Puff_Green; Puff_Yellow; Puff_Blue; Puff_Red | — |
| 177 | Aeroblast | PROJETIL | 7 | DISPARO_UNICO | — | — |
| 178 | Cotton Spore | AREA | 19 | — | Spore | — |
| 179 | Reversal | DASH | 5 | — | — | — |
| 180 | Spite | CEU_OU_ARREMESSO | 36 | — | Spite | — |
| 181 | Powder Snow | AREA | 36 | — | Snow | — |
| 182 | Protect | SELF | 37 | — | Protect | — |
| 183 | Mach Punch | DASH | 11 | RASTRO_DASH | Print_Fist | — |
| 184 | Scary Face | AREA | 36 | — | Charge_Up; Scary_Face | — |
| 185 | Feint Attack | MELEE | 40 | — | Feint_Attack | — |
| 186 | Sweet Kiss | MELEE | 25 | — | Sweet_Kiss_Angel; Charm | — |
| 187 | Belly Drum | SELF | 38 | — | Belly_Drum | — |
| 188 | Sludge Bomb | CEU_OU_ARREMESSO | 7 | COM_SPRITE (Poison_Ball_Ranger) | Poison_Ball_Ranger | — |
| 189 | Mud-Slap | PROJETIL | 7 | RETA_CONTINUA | Puff_Brown | — |
| 190 | Octazooka | PROJETIL | 7 | DISPARO_UNICO, COM_SPRITE (Octazooka) | Octazooka | — |
| 191 | Spikes | AREA | 7 | — | Spikes_RSE | — |
| 192 | Zap Cannon | PROJETIL | 7 | DISPARO_UNICO, COM_SPRITE (Shock_Wave) | Shock_Wave; Spark | — |
| 193 | Foresight | PROJETIL | 36 | DISPARO_UNICO | Charge_Up; Foresight_Glass | — |
| 194 | Destiny Bond | PROJETIL | 6 | RETA_CONTINUA | Destiny_Bond; White | — |
| 195 | Perish Song | AREA | 29 | — | Dark_Pulse_Ranger; Perish_Song_Back; Perish_Song_Front | — |
| 196 | Icy Wind | AREA | 36 | — | Icy_Wind_Particle; Icy_Wind | — |
| 197 | Detect | SELF | 6 | — | Leer | — |
| 198 | Bone Rush | DASH | 8 | — | Bonemarang_Hit | — |
| 199 | Lock-On | SELF | 36 | — | Lock_On; Leer | — |
| 200 | Outrage | MELEE | 24 | BURST_AREA | Rage | — |
| 201 | Sandstorm | SELF | 36 | — | Charge_Up | — |
| 202 | Giga Drain | PROJETIL | 6 | DISPARO_UNICO | — | — |
| 203 | Endure | SELF | 37 | — | Charge_Up; Focus_Energy | — |
| 204 | Charm | MELEE | 25 | — | Charm | — |
| 205 | Rollout | DASH | 5 | — | Hammer_Arm_Smoke; Mud_Shot_Ball_Small; Rock_Smash | — |
| 206 | False Swipe | MELEE | 13 | — | False_Swipe | — |
| 207 | Swagger | CEU_OU_ARREMESSO | 38 | — | Rage | — |
| 208 | Milk Drink | AREA | 6 | — | Milk_Drink | — |
| 209 | Spark | DASH | 5 | — | Spark | — |
| 210 | Fury Cutter | MELEE | 13 | — | Fury_Cutter | — |
| 211 | Steel Wing | DASH | 5 | — | Air_Slash_Slash; Harden_RSE; Steel_Wing | — |
| 212 | Mean Look | PROJETIL | 36 | DISPARO_UNICO | Charge_Up; Mean_Look | — |
| 213 | Attract | CEU_OU_ARREMESSO | 25 | COM_SPRITE (Charm_Heart) | Charm_Heart; Charm | — |
| 214 | Sleep Talk | SELF | 30 | — | — | — |
| 215 | Heal Bell | AREA | 29 | — | Heal_Bell; Circle_Small_Blue_Out | — |
| 216 | Return | MELEE | 5 | — | Charge_Up; Assurance_Hit | — |
| 217 | Present | CEU_OU_ARREMESSO | 7 | COM_SPRITE (Present) | Present | — |
| 218 | Frustration | MELEE | 5 | — | Taunt_Veins | — |
| 219 | Safeguard | AREA | 36 | — | Safeguard_Back; Safeguard_Front | — |
| 220 | Pain Split | CEU_OU_ARREMESSO | 36 | — | Dark_Pulse_Ranger; Circle_Small_Green_Out; Circle_Small_Green_In | — |
| 221 | Sacred Fire | DASH | 5 | — | Fire_Blast; Fire_Column_Ranger | — |
| 222 | Magnitude | AREA | 31 | — | — | — |
| 223 | Dynamic Punch | MELEE | 11 | BURST_AREA | Print_Fist | — |
| 224 | Megahorn | DASH | 20 | COM_SPRITE (Sonic_Boom), RASTRO_DASH | Sonic_Boom; Megahorn_Back; Megahorn_Front | — |
| 225 | Dragon Breath | PROJETIL | 7 | RETA_CONTINUA | Flamethrower_2; Flamethrower | — |
| 226 | Baton Pass | PROJETIL | 42 | DISPARO_UNICO, COM_SPRITE (Swift_Star) | Swift_Star; Metal_Burst_Hit; Puff_White | — |
| 227 | Encore | CEU_OU_ARREMESSO | 25 | — | Encore_Clap; Encore_Spotlight_Base; Encore_Spotlight_Front | — |
| 228 | Pursuit | CEU_OU_ARREMESSO | 6 | — | Feint_Attack; Captivate_Sparkle | — |
| 229 | Rapid Spin | MELEE | — | — | Gust | REQ_CHK — CharAnimProcess (Process=1): pose de processo (Fly/Spin/Drop) sem ActionType, sem suporte no motor |
| 230 | Sweet Scent | AREA | 19 | — | Puff_Pink | — |
| 231 | Iron Tail | MELEE | 40 | — | Charge_Up | — |
| 232 | Metal Claw | MELEE | 10 | — | Metal_Claw | — |
| 233 | Vital Throw | MELEE | 40 | — | — | — |
| 234 | Morning Sun | AREA | 38 | — | Synthesis_Sparkle; White; Mega_Background_Yellow | — |
| 235 | Synthesis | SELF | 38 | — | Synthesis_Sparkle | — |
| 236 | Moonlight | AREA | 38 | — | White; Moonlight_Moon | — |
| 237 | Hidden Power | PROJETIL | 36 | DISPARO_UNICO, COM_SPRITE (Reversal_Balls), RAIOS x4 | Reversal_Balls; Circle_Small_Green_In; Circle_Green_Out | — |
| 238 | Cross Chop | MELEE | 9 | — | Cross_Chop | — |
| 239 | Twister | OFFSET | 36 | — | Gust | — |
| 240 | Rain Dance | SELF | 36 | — | Charge_Up | — |
| 241 | Sunny Day | SELF | 38 | — | Charge_Up | — |
| 242 | Crunch | MELEE | 18 | — | Crunch | — |
| 243 | Mirror Coat | SELF | 37 | — | Screen_RSE_Pink | — |
| 244 | Psych Up | CEU_OU_ARREMESSO | 36 | — | Psych_Up | — |
| 245 | Extreme Speed | DASH | 5 | RASTRO_DASH | Wood_Hammer_Smoke | — |
| 246 | Ancient Power | PROJETIL | 31 | DISPARO_UNICO | Ancient_Power_Back; Ancient_Power_Front | — |
| 247 | Shadow Ball | PROJETIL | 7 | DISPARO_UNICO, COM_SPRITE (Shadow_Ball) | Shadow_Ball | — |
| 248 | Future Sight | CEU_OU_ARREMESSO | 36 | — | Circle_Thick_Red_In | — |
| 249 | Rock Smash | MELEE | 11 | — | Rock_Smash | — |
| 250 | Whirlpool | OFFSET | 36 | — | Gust_Blue | — |
| 251 | Beat Up | SELF | 38 | — | Beat_Up | — |
| 252 | Fake Out | DASH | 5 | — | Captivate_Sparkle; Sucker_Punch_Hit; Helping_Hand | — |
| 253 | Uproar | AREA | 25 | — | Uproar | — |
| 254 | Stockpile | SELF | 39 | — | Stat_Green_Ring | — |
| 255 | Spit Up | MELEE | 7 | — | Swallow_Balls | — |
| 256 | Swallow | SELF | 6 | — | Swallow_Blue; Swallow_Red; Swallow_Yellow | — |
| 257 | Heat Wave | AREA | 32 | — | Heat_Wave; Ember | — |
| 258 | Hail | SELF | 36 | — | Charge_Up | — |
| 259 | Torment | CEU_OU_ARREMESSO | 25 | — | Torment; Puff_Purple | — |
| 260 | Flatter | CEU_OU_ARREMESSO | 25 | — | Flatter_Back; Flatter_Front | — |
| 261 | Will-O-Wisp | PROJETIL | 7 | DISPARO_UNICO | Grudge_Lights; Will_O_Wisp | — |
| 262 | Memento | AREA | 36 | — | Spite | — |
| 263 | Façade | MELEE | 5 | — | Emote_Sweating | — |
| 264 | Focus Punch | DASH | 11 | — | Mega_Background_Yellow; Print_Fist | — |
| 265 | Smelling Salts | MELEE | 12 | — | Smelling_Salts | — |
| 266 | Follow Me | SELF | 25 | — | Nasty_Plot_Point | — |
| 267 | Nature Power | SELF | 36 | — | Charge_Up | — |
| 268 | Charge | SELF | 6 | — | Charge_Beam_Start | — |
| 269 | Taunt | CEU_OU_ARREMESSO | 25 | — | Taunt; Taunt_Veins | — |
| 270 | Helping Hand | AREA | 42 | — | Helping_Hand | — |
| 271 | Trick | PROJETIL | 27 | DISPARO_UNICO | Circle_Small_Green_In; Circle_Small_Green_Out | — |
| 272 | Role Play | CEU_OU_ARREMESSO | 6 | — | Circle_Small_Blue_In; Circle_Small_Blue_Out | — |
| 273 | Wish | AREA | 25 | — | Wish; White; Synthesis_Sparkle | — |
| 274 | Assist | SELF | 25 | — | Assist | — |
| 275 | Ingrain | SELF | 6 | — | Ingrain | — |
| 276 | Superpower | DASH | 23 | — | Superpower | — |
| 277 | Magic Coat | AREA | 37 | — | Screen_RSE_Green | — |
| 278 | Recycle | AREA | 36 | — | Circle_Small_Blue_In; Circle_Small_Blue_Out | — |
| 279 | Revenge | MELEE | 5 | — | Revenge | — |
| 280 | Brick Break | MELEE | 9 | — | Print_Hand | — |
| 281 | Yawn | CEU_OU_ARREMESSO | 30 | — | Circle_Purple_Out; Charge_Up | — |
| 282 | Knock Off | MELEE | 12 | — | Knock_Off | — |
| 283 | Endeavor | MELEE | 5 | — | Emote_Sweating; Feint_Hit | — |
| 284 | Eruption | AREA | 31 | — | Eruption_Rocks; Eruption | — |
| 285 | Skill Swap | PROJETIL | 36 | DISPARO_UNICO | Circle_Small_Blue_In; Confuse_Ray; Circle_Small_Blue_Out | — |
| 286 | Imprison | AREA | 36 | — | X_RSE | — |
| 287 | Refresh | AREA | 38 | — | Refresh; Circle_Small_Blue_Out | — |
| 288 | Grudge | SELF | 36 | — | Grudge_Back; Grudge_Front | — |
| 289 | Snatch | SELF | 6 | — | Charge_Up | — |
| 290 | Secret Power | MELEE | 5 | — | — | — |
| 291 | Dive | MELEE | 5 | — | Dive | — |
| 292 | Arm Thrust | DASH | 8 | — | Arm_Thrust | — |
| 293 | Camouflage | SELF | 6 | — | — | — |
| 294 | Tail Glow | SELF | 25 | — | White; Circle_Tiny_Yellow; Natural_Gift_Sparkle; Charge_Beam_Particle | — |
| 295 | Luster Purge | AREA | 36 | — | — | — |
| 296 | Mist Ball | PROJETIL | 7 | DISPARO_UNICO, COM_SPRITE (Mist_Ball) | Mist_Ball | — |
| 297 | Feather Dance | AREA | 26 | — | Feather | — |
| 298 | Teeter Dance | AREA | 26 | — | — | — |
| 299 | Blaze Kick | DASH | 21 | — | Flamethrower | — |
| 300 | Mud Sport | AREA | 26 | — | Mud | — |
| 301 | Ice Ball | DASH | 5 | — | Icy_Wind; Sheer_Cold_Back; Sheer_Cold_Front; Ice_Fang_Hit | — |
| 302 | Needle Arm | MELEE | 11 | — | Print_Fist; Needle_Arm_Hit | — |
| 303 | Slack Off | SELF | 6 | — | Sleep_Z | — |
| 304 | Hyper Voice | AREA | 30 | — | Wave_Circle_White | — |
| 305 | Poison Fang | MELEE | 18 | — | Fangs_Purple; Bubbles_Purple | — |
| 306 | Crush Claw | MELEE | 10 | — | Metal_Claw | — |
| 307 | Blast Burn | PROJETIL | 7 | DISPARO_UNICO, RAIOS x4 | Blast_Burn; Sacred_Fire_Pillar; Burned | — |
| 308 | Hydro Cannon | PROJETIL | 7 | DISPARO_UNICO, COM_SPRITE (Hydro_Cannon) | Hydro_Cannon | — |
| 309 | Meteor Mash | DASH | 11 | RASTRO_DASH | Meteor_Mash_Star; Focus_Blast_Hit | — |
| 310 | Astonish | MELEE | 5 | — | Circle_Small_Blue_Out; Emote_Sweating | — |
| 311 | Weather Ball | CEU_OU_ARREMESSO | 7 | COM_SPRITE (Weather_Ball) | Weather_Ball; Weather_Ball_Water; Weather_Ball_Fire; Rock_Smash; Ice_Pieces | — |
| 312 | Aromatherapy | PROJETIL | 19 | RETA_CONTINUA | Petal_Dance_Front; Circle_Small_Pink_In | — |
| 313 | Fake Tears | AREA | 25 | — | Emote_Sweating | — |
| 314 | Air Cutter | PROJETIL | 7 | RETA_CONTINUA, RAIOS x1 | Sonic_Boom; Razor_Wind | — |
| 315 | Overheat | AREA | 36 | — | Flamethrower | — |
| 316 | Odor Sleuth | AREA | 27 | — | Circle_Green_Out; Circle_Small_Blue_Out | — |
| 317 | Rock Tomb | OFFSET | 31 | — | Rock_Tomb_Back; Rock_Tomb_Front | — |
| 318 | Silver Wind | AREA | 32 | — | Silver_Wind | — |
| 319 | Metal Sound | PROJETIL | 35 | DISPARO_UNICO, COM_SPRITE (Metal_Sound_Wave) | Metal_Sound_Wave | — |
| 320 | Grass Whistle | PROJETIL | 29 | DISPARO_UNICO, COM_SPRITE (Grass_Whistle) | Grass_Whistle | — |
| 321 | Tickle | MELEE | 5 | — | — | — |
| 322 | Cosmic Power | AREA | 36 | — | Cosmic_Power; Flash_Cannon_Sparkle_Gather; Confuse_Ray | — |
| 323 | Water Spout | AREA | 31 | — | Water_Spout_Down_Single; Water_Spout_Up | — |
| 324 | Signal Beam | PROJETIL | 7 | RETA_CONTINUA | Signal_Beam | — |
| 325 | Shadow Punch | MELEE | 11 | — | Print_Fist; White | — |
| 326 | Extrasensory | CEU_OU_ARREMESSO | 36 | — | Psychic | — |
| 327 | Sky Uppercut | MELEE | 16 | — | Charge_Up; Sky_Uppercut | — |
| 328 | Sand Tomb | AREA | 36 | — | Sand_Tomb_Back; Sand_Tomb_Front | — |
| 329 | Sheer Cold | AREA | 36 | — | Sheer_Cold_Back; Sheer_Cold_Front | — |
| 330 | Muddy Water | ONDA | 7 | — | Cleanse_Brown | — |
| 331 | Bullet Seed | PROJETIL | 7 | RETA_CONTINUA | Bullet_Seed_Seed; Vine_Whip_2 | — |
| 332 | Aerial Ace | DASH | 13 | — | Slash_Blue_RSE | — |
| 333 | Icicle Spear | PROJETIL | 7 | DISPARO_UNICO, COM_SPRITE (Icicle_Spear) | Icicle_Spear; Circle_Small_Blue_In | — |
| 334 | Iron Defense | SELF | 37 | — | Defense_Curl; Circle_Small_White_In | — |
| 335 | Block | MELEE | 19 | — | Charge_Up; X_RSE | — |
| 336 | Howl | AREA | 38 | — | Growl | — |
| 337 | Dragon Claw | MELEE | 10 | — | Metal_Claw; Fire_Spin_Back; Fire_Spin_Front | — |
| 338 | Frenzy Plant | AREA | 36 | — | Charge_Up; Frenzy_Plant | — |
| 339 | Bulk Up | SELF | 38 | — | Rage | — |
| 340 | Bounce | DASH | 5 | — | — | — |
| 341 | Mud Shot | PROJETIL | 7 | RETA_CONTINUA | Mud_Shot_Ball; Circle_Small_White_In | — |
| 342 | Poison Tail | MELEE | 40 | — | Cross_Poison_Bubbles | — |
| 343 | Covet | CEU_OU_ARREMESSO | 25 | COM_SPRITE (Charm_Heart) | Charm_Heart | — |
| 344 | Volt Tackle | DASH | 5 | COM_SPRITE (Shock_Wave) | Shock_Wave; Charge_Beam_Start; Charge_Beam_Hit | — |
| 345 | Magical Leaf | PROJETIL | 7 | DISPARO_UNICO, COM_SPRITE (Magical_Leaf) | Magical_Leaf; Magical_Leaf_Charge | — |
| 346 | Water Sport | AREA | 6 | — | Water_Sport | — |
| 347 | Calm Mind | SELF | 6 | — | White; Circle_Thick_Red_In | — |
| 348 | Leaf Blade | MELEE | 13 | — | Charge_Up; Leaf_Blade | — |
| 349 | Dragon Dance | SELF | 27 | — | Dragon_Dance | — |
| 350 | Rock Blast | PROJETIL | 7 | DISPARO_UNICO, COM_SPRITE (Rock_Piece_Rotating) | Rock_Piece_Rotating | — |
| 351 | Shock Wave | PROJETIL | 7 | DISPARO_UNICO, CEU_COLUMN | Lightning [beam]; Spark | — |
| 352 | Water Pulse | PROJETIL | 7 | DISPARO_UNICO, COM_SPRITE (Wave_Circle_Blue) | Wave_Circle_Blue; Circle_Small_Blue_In | — |
| 353 | Doom Desire | CEU_OU_ARREMESSO | 36 | — | Leer; Encore_Spotlight_Base; Encore_Spotlight_Front; White | — |
| 354 | Psycho Boost | PROJETIL | 7 | DISPARO_UNICO, COM_SPRITE (Focus_Blast_Ball) | Focus_Blast_Ball; Psychic | — |
| 355 | Roost | SELF | 6 | — | Roost_Back; Roost_Front | — |
| 356 | Gravity | SELF | 6 | — | Gravity | — |
| 357 | Miracle Eye | SELF | 36 | — | Circle_Small_Blue_In; Miracle_Eye_Eye; Miracle_Eye_Glow | — |
| 358 | Wake-Up Slap | MELEE | 12 | — | Wake_Up_Slap | — |
| 359 | Hammer Arm | MELEE | 23 | — | Hammer_Arm_Fist | — |
| 360 | Gyro Ball | DASH | 17 | — | Gyro_Ball; Gyro_Ball_Hit | — |
| 361 | Healing Wish | AREA | 25 | — | Healing_Wish_Charge; Healing_Wish_Projectile; Healing_Wish_Hit | — |
| 362 | Brine | ONDA | 7 | — | Brine; Charge_Up | — |
| 363 | Natural Gift | MELEE | 36 | — | Natural_Gift | — |
| 364 | Feint | DASH | 11 | — | Feint_Hit | — |
| 365 | Pluck | MELEE | 20 | — | Pluck | — |
| 366 | Tailwind | DASH | 5 | — | Tailwind | — |
| 367 | Acupressure | DASH | 20 | — | Acupressure | — |
| 368 | Metal Burst | SELF | 6 | — | Metal_Burst_Charge | — |
| 369 | U-turn | DASH | 5 | COM_SPRITE (U_Turn_Travel) | U_Turn_Travel; U_Turn; U_Turn_Hit | — |
| 370 | Close Combat | MELEE | 15 | — | Close_Combat | — |
| 371 | Payback | MELEE | 5 | — | Payback_Hit | — |
| 372 | Assurance | MELEE | 8 | — | Assurance | — |
| 373 | Embargo | AREA | 36 | — | Embargo_Front; Embargo_Back | — |
| 374 | Fling | MELEE | 40 | — | Charge_Up | — |
| 375 | Psycho Shift | CEU_OU_ARREMESSO | 36 | — | Psycho_Shift_Charge; Psycho_Shift_Hit | — |
| 376 | Trump Card | PROJETIL | 7 | DISPARO_UNICO, COM_SPRITE (Trump_Card_Card) | Trump_Card_Card; Trump_Card_Hit | — |
| 377 | Heal Block | AREA | 36 | — | Heal_Block_Sparkle | — |
| 378 | Wring Out | MELEE | 40 | — | Wring_Out | — |
| 379 | Power Trick | SELF | 36 | — | Power_Trick | — |
| 380 | Gastro Acid | CEU_OU_ARREMESSO | 7 | COM_SPRITE (Gastro_Acid_Ball) | Gastro_Acid_Ball; Gastro_Acid_Back; Gastro_Acid_Front | — |
| 381 | Lucky Chant | AREA | 29 | — | Lucky_Chant_Star_Violet; Lucky_Chant_Back; Lucky_Chant_Front | — |
| 382 | Me First | CEU_OU_ARREMESSO | 43 | — | Me_First_Rings; Me_First_Gather | — |
| 383 | Copycat | CEU_OU_ARREMESSO | 25 | — | Copycat_Back; Copycat_Front | — |
| 384 | Power Swap | PROJETIL | 36 | DISPARO_UNICO | Circle_Small_Blue_In; Power_Swap; Circle_Small_Blue_Out | — |
| 385 | Guard Swap | PROJETIL | 36 | DISPARO_UNICO | Circle_Small_Blue_In; Guard_Swap; Circle_Small_Blue_Out | — |
| 386 | Punishment | DASH | 8 | — | Punishment_Hit; Punishment_Whip | — |
| 387 | Last Resort | AREA | 36 | — | Lucky_Chant_Star_Yellow; Last_Resort_Back; Last_Resort_Front | — |
| 388 | Worry Seed | CEU_OU_ARREMESSO | 7 | COM_SPRITE (Worry_Seed_Seed) | Worry_Seed_Seed; Worry_Seed_Hit | — |
| 389 | Sucker Punch | DASH | 5 | — | Sucker_Punch_Hit | — |
| 390 | Toxic Spikes | AREA | 6 | — | Spikes_Purple_RSE | — |
| 391 | Heart Swap | CEU_OU_ARREMESSO | 7 | — | Heart_Swap_Hit | — |
| 392 | Aqua Ring | AREA | 6 | — | Aqua_Ring | — |
| 393 | Magnet Rise | AREA | 6 | — | Magnet_Rise_Line; Magnet_Rise_Back; Magnet_Rise_Front | — |
| 394 | Flare Blitz | DASH | 5 | — | Flare_Blitz_Charge_Back; Flare_Blitz_Charge_Front; Flare_Blitz_Hit_Back; Flare_Blitz_Hit_Front | — |
| 395 | Force Palm | DASH | 8 | — | Force_Palm | — |
| 396 | Aura Sphere | PROJETIL | 7 | DISPARO_UNICO, COM_SPRITE (Aura_Sphere) | Aura_Sphere; Aura_Sphere_Shoot | — |
| 397 | Rock Polish | SELF | 6 | — | Rock_Polish | — |
| 398 | Poison Jab | DASH | 20 | — | Poison_Jab | — |
| 399 | Dark Pulse | AREA | 36 | — | Dark_Pulse_Particle; Dark_Pulse_Back; Dark_Pulse_Front | — |
| 400 | Night Slash | DASH | 13 | — | Night_Slash; Night_Slash_Hit | — |
| 401 | Aqua Tail | MELEE | 40 | — | Aqua_Tail_Splash; Aqua_Tail_Wave | — |
| 402 | Seed Bomb | CEU_OU_ARREMESSO | 7 | COM_SPRITE (Seed_RSE) | Seed_RSE | — |
| 403 | Air Slash | OFFSET | 36 | — | Air_Slash_Slash; Air_Slash_Particle | — |
| 404 | X-Scissor | MELEE | 13 | — | X_Scissor | — |
| 405 | Bug Buzz | AREA | 35 | — | Circle_Thick_Red_In; Bug_Buzz | — |
| 406 | Dragon Pulse | PROJETIL | 7 | DISPARO_UNICO, COM_SPRITE (Dragon_Pulse_Charge) | Dragon_Pulse_Charge; Dragon_Pulse_Particle_Purple; Circle_Purple_Out | — |
| 407 | Dragon Rush | DASH | 5 | — | Dragon_Rush_Back; Dragon_Rush_Front | — |
| 408 | Power Gem | PROJETIL | 7 | DISPARO_UNICO, RAIOS x1 | Power_Gem_Shot; Power_Gem_Charge; Power_Gem_Hit | — |
| 409 | Drain Punch | MELEE | 11 | — | Print_Fist | — |
| 410 | Vacuum Wave | PROJETIL | 11 | DISPARO_UNICO | Wave_Circle_White; Vacuum_Wave | — |
| 411 | Focus Blast | PROJETIL | 7 | DISPARO_UNICO, COM_SPRITE (Focus_Blast_Ball) | Focus_Blast_Ball | — |
| 412 | Energy Ball | PROJETIL | 7 | DISPARO_UNICO, COM_SPRITE (Energy_Ball) | Energy_Ball; Energy_Ball_Hit | — |
| 413 | Brave Bird | DASH | 5 | COM_SPRITE (Brave_Bird) | Brave_Bird; Brave_Bird_Hit | — |
| 414 | Earth Power | ONDA | 31 | — | Earth_Power_Back; Earth_Power_Front | — |
| 415 | Switcheroo | PROJETIL | 36 | DISPARO_UNICO | Charge_Up; Circle_Small_Blue_Out | — |
| 416 | Giga Impact | DASH | 5 | — | — | — |
| 417 | Nasty Plot | SELF | 6 | — | Nasty_Plot | — |
| 418 | Bullet Punch | DASH | 11 | — | Bullet_Punch | — |
| 419 | Avalanche | OFFSET | 31 | — | Avalanche_Back; Avalanche_Front | — |
| 420 | Ice Shard | PROJETIL | 7 | DISPARO_UNICO, COM_SPRITE (Ice_Shard) | Ice_Shard; Ice_Shard_Hit | — |
| 421 | Shadow Claw | MELEE | 10 | — | Shadow_Claw | — |
| 422 | Thunder Fang | MELEE | 18 | — | Thunder_Fang_Fang; Spark | — |
| 423 | Ice Fang | MELEE | 18 | — | Ice_Fang_Fang; Ice_Fang_Hit | — |
| 424 | Fire Fang | MELEE | 18 | — | Fire_Fang_Fang; Fire_Fang_Hit | — |
| 425 | Shadow Sneak | DASH | 5 | — | Shadow_Sneak_Shadow; Shadow_Sneak_Hit | — |
| 426 | Mud Bomb | CEU_OU_ARREMESSO | 7 | COM_SPRITE (Mud_Bomb_Ball) | Mud_Bomb_Ball | — |
| 427 | Psycho Cut | PROJETIL | 13 | RETA_CONTINUA, RAIOS x1 | Psycho_Cut_Shot; Psycho_Cut_Hole; Psycho_Cut_Cut | — |
| 428 | Zen Headbutt | DASH | 5 | — | Zen_Headbutt; Zen_Headbutt_Hit | — |
| 429 | Mirror Shot | PROJETIL | 7 | DISPARO_UNICO, COM_SPRITE (Mirror_Shot_Glow) | Mirror_Shot_Glow; Mirror_Shot_Particle; Mirror_Shot_Hit | — |
| 430 | Flash Cannon | PROJETIL | 7 | DISPARO_UNICO, COM_SPRITE (Flash_Cannon) | Flash_Cannon; Flash_Cannon_Release | — |
| 431 | Rock Climb | DASH | 5 | — | Rock_Climb_Back; Rock_Climb_Front; Rock_Climb_Hit | — |
| 432 | Defog | AREA | 32 | — | Gust_Wind | — |
| 433 | Trick Room | SELF | 36 | — | Charge_Up | — |
| 434 | Draco Meteor | AREA | 31 | — | Charge_Up; Draco_Meteor_Streaks | — |
| 435 | Discharge | AREA | 34 | — | Discharge; Discharge_Hit | — |
| 436 | Lava Plume | AREA | 35 | — | Lava_Plume_Fire; Lava_Plume_Smoke | — |
| 437 | Leaf Storm | PROJETIL | 7 | RETA_CONTINUA | Leaf_Storm_Shot_Back; Leaf_Storm_Shot_Front; Leaf_Storm; Leaf_Storm_Shoot; Leaf_Storm_Hit | — |
| 438 | Power Whip | PROJETIL | 5 | DISPARO_UNICO | Power_Whip_Whip; Power_Whip_Hit_Back; Power_Whip_Hit_Front | — |
| 439 | Rock Wrecker | PROJETIL | 7 | DISPARO_UNICO, COM_SPRITE (Rock_Wrecker_Boulder) | Rock_Wrecker_Boulder | — |
| 440 | Cross Poison | MELEE | 13 | — | Cross_Poison | — |
| 441 | Gunk Shot | PROJETIL | 7 | DISPARO_UNICO, COM_SPRITE (Gunk_Shot) | Gunk_Shot; Gunk_Shot_Hit | — |
| 442 | Iron Head | DASH | 5 | — | Iron_Head | — |
| 443 | Magnet Bomb | CEU_OU_ARREMESSO | 7 | COM_SPRITE (Metal_Ball_Ranger) | Metal_Ball_Ranger; Circle_Small_Blue_In | — |
| 444 | Stone Edge | OFFSET | 31 | — | Stone_Edge | — |
| 445 | Captivate | CEU_OU_ARREMESSO | 25 | COM_SPRITE (Captivate_Heart) | Captivate_Heart; Captivate | — |
| 446 | Stealth Rock | CEU_OU_ARREMESSO | 7 | COM_SPRITE (Stone_Edge_Rock) | Stone_Edge_Rock | — |
| 447 | Grass Knot | OFFSET | 36 | — | Grass_Knot_Back; Grass_Knot_Front | — |
| 448 | Chatter | AREA | 25 | — | Chatter | — |
| 449 | Judgment | AREA | 38 | — | Column_Blue [beam]; Column_Green [beam]; Column_Purple [beam]; Column_Red [beam]; Column_Yellow [beam] | — |
| 450 | Bug Bite | MELEE | 18 | — | Bug_Bite | — |
| 451 | Charge Beam | PROJETIL | 7 | DISPARO_UNICO, COM_SPRITE (Charge_Beam_Shot) | Charge_Beam_Shot; Charge_Beam_Hit | — |
| 452 | Wood Hammer | DASH | 23 | — | Wood_Hammer_Sticks | — |
| 453 | Aqua Jet | DASH | 5 | — | Aqua_Tail_Splash | — |
| 454 | Attack Order | AREA | 36 | — | Attack_Order_Bee; Attack_Order | — |
| 455 | Defend Order | AREA | 36 | — | Attack_Order_Bee; Defend_Order | — |
| 456 | Heal Order | AREA | 36 | — | Attack_Order_Bee; Heal_Order | — |
| 457 | Head Smash | DASH | 5 | — | Head_Smash_Back; Head_Smash_Front | — |
| 458 | Double Hit | MELEE | 8 | — | Double_Hit | — |
| 459 | Roar of Time | ONDA | 30 | — | — | — |
| 460 | Spacial Rend | AREA | 10 | — | — | — |
| 461 | Lunar Dance | AREA | 26 | — | White; Lunar_Dance_Moon; Lunar_Dance_Back; Lunar_Dance_Front | — |
| 462 | Crush Grip | MELEE | 40 | — | Crush_Grip_Hand; Crush_Grip_Hit | — |
| 463 | Magma Storm | CEU_OU_ARREMESSO | 34 | — | Magma_Storm_Back; Magma_Storm_Front | — |
| 464 | Dark Void | AREA | 36 | — | Dark_Pulse_Ranger; Dark_Void_Back; Dark_Void_Front | — |
| 465 | Seed Flare | AREA | 35 | — | Vine_Whip_2 | — |
| 466 | Ominous Wind | AREA | 32 | — | Ominous_Wind | — |
| 467 | Shadow Force | DASH | 5 | — | — | — |
| 468 | Hone Claws | SELF | 6 | — | False_Swipe | — |
| 469 | Wide Guard | AREA | 37 | — | Screen_RSE_Pink | — |
| 470 | Guard Split | CEU_OU_ARREMESSO | 36 | — | Power_Trick | — |
| 471 | Power Split | CEU_OU_ARREMESSO | 36 | — | Power_Trick | — |
| 472 | Wonder Room | SELF | 36 | — | Charge_Up | — |
| 473 | Psyshock | OFFSET | 36 | — | Circle_Small_Purple_Out; Magnet_Bomb | — |
| 474 | Venoshock | OFFSET | 7 | — | Assurance_Hit; Poison_Jab | — |
| 475 | Autotomize | SELF | 6 | — | — | — |
| 476 | Rage Powder | AREA | 19 | — | Spores_RSE_Red; Puff_Red | — |
| 477 | Telekinesis | CEU_OU_ARREMESSO | 36 | — | Leer | — |
| 478 | Magic Room | SELF | 36 | — | Charge_Up | — |
| 479 | Smack Down | PROJETIL | 7 | DISPARO_UNICO, COM_SPRITE (Rock_Pieces) | Rock_Pieces; Dragon_Rush_Back | — |
| 480 | Storm Throw | MELEE | 40 | — | — | — |
| 481 | Flame Burst | PROJETIL | 7 | DISPARO_UNICO, COM_SPRITE (Blast_Seed) | Blast_Seed; Ember | — |
| 482 | Sludge Wave | AREA | 7 | — | Bubbles_Purple | — |
| 483 | Quiver Dance | SELF | 32 | — | — | — |
| 484 | Heavy Slam | MELEE | 24 | — | Iron_Head | — |
| 485 | Synchronoise | AREA | 35 | — | Power_Trick | — |
| 486 | Electro Ball | PROJETIL | 7 | DISPARO_UNICO, COM_SPRITE (Shock_Wave) | Shock_Wave; Charge_Beam_Hit | — |
| 487 | Soak | CEU_OU_ARREMESSO | 7 | — | Cleanse_Blue; Charge_Up | — |
| 488 | Flame Charge | DASH | 5 | — | Blast_Burn; Flame_Wheel; Lava_Plume_Fire | — |
| 489 | Coil | SELF | 6 | — | Wrap_White_Back; Wrap_White_Front | — |
| 490 | Low Sweep | MELEE | 40 | — | Print_Foot | — |
| 491 | Acid Spray | CEU_OU_ARREMESSO | 7 | COM_SPRITE (Gastro_Acid_Ball) | Gastro_Acid_Ball | — |
| 492 | Foul Play | MELEE | 40 | — | Assurance_Hit | — |
| 493 | Simple Beam | PROJETIL | 7 | RETA_CONTINUA | Wave_Circle_White | — |
| 494 | Entrainment | CEU_OU_ARREMESSO | 26 | — | Emote_Glowing | — |
| 495 | After You | MELEE | 40 | — | — | — |
| 496 | Round | AREA | 29 | — | — | — |
| 497 | Echoed Voice | PROJETIL | 30 | DISPARO_UNICO, COM_SPRITE (Wave_Circle_Yellow) | Wave_Circle_Yellow; Circle_Thick_Red_Out | — |
| 498 | Chip Away | MELEE | 40 | — | Bonemarang_Hit | — |
| 499 | Clear Smog | PROJETIL | 33 | RETA_CONTINUA | Smoke_White | — |
| 500 | Stored Power | AREA | 36 | — | Swift_RSE; Circle_Small_Blue_In | — |
| 501 | Quick Guard | AREA | 37 | — | Screen_RSE_Gray | — |
| 502 | Ally Switch | AREA | 36 | — | — | — |
| 503 | Scald | PROJETIL | 7 | RETA_CONTINUA | Smoke_White; Hydro_Pump_RSE | — |
| 504 | Shell Smash | SELF | 6 | — | Rock_Smash_Front | — |
| 505 | Heal Pulse | PROJETIL | 7 | RETA_CONTINUA | Wave_Circle_Pink | — |
| 506 | Hex | PROJETIL | 36 | DISPARO_UNICO | Mean_Look_RSE | — |
| 507 | Sky Drop | MELEE | — | — | — | REQ_CHK — CharAnimProcess (Process=2): pose de processo (Fly/Spin/Drop) sem ActionType, sem suporte no motor |
| 508 | Shift Gear | SELF | 6 | — | — | — |
| 509 | Circle Throw | MELEE | 40 | — | — | — |
| 510 | Incinerate | PROJETIL | 7 | DISPARO_UNICO | Fire_Column_Ranger | — |
| 511 | Quash | AREA | 36 | — | Charge_Up; Force_Palm_Hand | — |
| 512 | Acrobatics | DASH | 5 | RASTRO_DASH | — | — |
| 513 | Reflect Type | CEU_OU_ARREMESSO | 37 | — | — | — |
| 514 | Retaliate | MELEE | 8 | — | — | — |
| 515 | Final Gambit | DASH | 5 | — | — | — |
| 516 | Bestow | CEU_OU_ARREMESSO | 42 | COM_SPRITE (Present) | Present; Circle_Small_Blue_In; Circle_Small_Blue_Out | — |
| 517 | Inferno | OFFSET | 36 | — | Fire_Column_Ranger | — |
| 518 | Water Pledge | AREA | 7 | — | Water_Column_Ranger | — |
| 519 | Fire Pledge | AREA | 7 | — | Fire_Column_Ranger | — |
| 520 | Grass Pledge | AREA | 7 | — | Leaf_Storm_Shot_Front; Leaf_Storm_Shot_Back | — |
| 521 | Volt Switch | AREA | 34 | — | Charge_Beam_Hit; Charge_Beam_Charge | — |
| 522 | Struggle Bug | AREA | 35 | — | Leaf_Storm_Hit_Mark; Leaf_Storm_Hit | — |
| 523 | Bulldoze | AREA | 31 | — | — | — |
| 524 | Frost Breath | PROJETIL | 7 | RETA_CONTINUA | Smoke_White | — |
| 525 | Dragon Tail | MELEE | 40 | — | — | — |
| 526 | Work Up | SELF | 43 | — | — | — |
| 527 | Electroweb | AREA | 36 | — | String_Shot_Web | — |
| 528 | Wild Charge | DASH | 5 | — | Spark | — |
| 529 | Drill Run | DASH | 20 | COM_SPRITE (Fury_Attack) | Fury_Attack | — |
| 530 | Dual Chop | MELEE | 9 | — | — | — |
| 531 | Heart Stamp | MELEE | 5 | — | — | — |
| 532 | Horn Leech | DASH | 20 | — | — | — |
| 533 | Sacred Sword | DASH | 13 | — | Slash_Blue_RSE | — |
| 534 | Razor Shell | MELEE | 13 | — | Slash_Blue_RSE | — |
| 535 | Heat Crash | MELEE | 24 | — | Lava_Plume_Smoke | — |
| 536 | Leaf Tornado | AREA | 36 | — | Leaf_Storm_Shot_Front; Leaf_Storm_Shot_Back; Gust_Green | — |
| 537 | Steamroller | DASH | 5 | — | Attack_Order_Dust | — |
| 538 | Cotton Guard | SELF | 37 | — | — | — |
| 539 | Night Daze | AREA | 36 | — | Dark_Pulse_Particle; Dark_Pulse_Ranger | — |
| 540 | Psystrike | AREA | 36 | — | — | — |
| 541 | Tail Slap | MELEE | 40 | — | — | — |
| 542 | Hurricane | OFFSET | — | — | Gust | REQ_CHK — CharAnimProcess (Process=1): pose de processo (Fly/Spin/Drop) sem ActionType, sem suporte no motor |
| 548 | Secret Sword | MELEE | 13 | — | Slash_Blue_RSE | — |
| 549 | Glaciate | AREA | 36 | — | — | — |
| 552 | Fiery Dance | AREA | 26 | — | Lava_Plume_Fire; Fire_Spin_Back; Fire_Spin_Front | — |
| 555 | Snarl | AREA | 30 | — | Music_Notes_Uproar; Dark_Pulse_Ranger | — |
| 556 | Icicle Crash | CEU_OU_ARREMESSO | 31 | — | Ice_Ball; Ice_Pieces | — |
| 560 | Flying Press | DASH | 5 | — | — | — |
| 562 | Belch | SELF | 30 | — | Charge_Up | — |
| 563 | Rototiller | DASH | 5 | — | Hammer_Arm_Smoke | — |
| 564 | Sticky Web | PROJETIL | 7 | RETA_CONTINUA | String_Shot_Ball; String_Shot_Web | — |
| 565 | Fell Stinger | DASH | 20 | COM_SPRITE (Fury_Attack) | Fury_Attack | — |
| 566 | Phantom Force | MELEE | 8 | — | Dark_Void_Sparkle; Thief_Hit_Dark | — |
| 567 | Trick-or-Treat | MELEE | 36 | — | White; Spite | — |
| 568 | Noble Roar | AREA | 38 | — | Growl | — |
| 569 | Ion Deluge | AREA | 7 | — | Charge_Beam_Shot; Spark | — |
| 571 | Forest's Curse | ONDA | 7 | — | — | — |
| 572 | Petal Blizzard | AREA | 32 | — | Petal_Blizzard | — |
| 573 | Freeze-Dry | OFFSET | 7 | — | Ice_Shard_Pieces; Smoke_White; Ice_Ball | — |
| 574 | Disarming Voice | PROJETIL | 30 | DISPARO_UNICO, COM_SPRITE (Wave_Circle_Pink) | Wave_Circle_Pink | — |
| 575 | Parting Shot | AREA | 30 | — | Growl | — |
| 577 | Draining Kiss | MELEE | 5 | — | Circle_Small_Pink_Out | — |
| 578 | Crafty Shield | AREA | 37 | — | Protect_Pink | — |
| 579 | Flower Shield | AREA | 32 | — | Petal_Blizzard | — |
| 580 | Grassy Terrain | SELF | 6 | — | Charge_Up | — |
| 581 | Misty Terrain | SELF | 6 | — | Charge_Up | — |
| 583 | Play Rough | MELEE | 5 | — | Smoke_White; Emote_Shock; Lucky_Chant_Star_Yellow | — |
| 584 | Fairy Wind | AREA | 7 | — | Ice_Shard_Hit_Sparkle | — |
| 585 | Moonblast | PROJETIL | 7 | DISPARO_UNICO, COM_SPRITE (Dragon_Pulse_Ball) | Dragon_Pulse_Ball; Moonlight_Moon; White; Flash_Cannon_Sparkle; Circle_Pink_Out | — |
| 586 | Boomburst | AREA | 30 | — | Music_Notes_Uproar; Circle_Uproar_Yellow_Out; Circle_Uproar_Red_Out; Stat_Yellow_Ring; Stat_Red_Ring; Circle_Red_Out | — |
| 587 | Fairy Lock | AREA | 36 | — | Embargo_Yellow_Front; Embargo_Yellow_Back | — |
| 588 | King's Shield | SELF | 37 | — | Protect_Yellow | — |
| 589 | Play Nice | CEU_OU_ARREMESSO | 25 | — | Emote_Glowing; Music_Notes | — |
| 590 | Confide | MELEE | 6 | — | Torment | — |
| 591 | Diamond Storm | AREA | 36 | — | Ice_Shard_Hit_Sparkle; Ice_Shard_Pieces | — |
| 595 | Mystical Fire | PROJETIL | 7 | DISPARO_UNICO, COM_SPRITE (Flame_Wheel) | Flame_Wheel; Circle_Small_White_In; Burned | — |
| 597 | Aromatic Mist | PROJETIL | 33 | DISPARO_UNICO | Smoke_Pink | — |
| 598 | Eerie Impulse | PROJETIL | 35 | DISPARO_UNICO, COM_SPRITE (Metal_Sound_Wave) | Metal_Sound_Wave; Charge_Beam_Charge | — |
| 599 | Venom Drench | AREA | 7 | — | Gunk_Shot_Hit_Particle; Gunk_Shot_Particle; Dark_Pulse_Particle | — |
| 600 | Powder | AREA | 19 | — | Spores_RSE_Yellow | — |
| 602 | Magnetic Flux | AREA | 35 | — | Charge_Beam_Charge; Spark; Charge_Beam_Start | — |
| 604 | Electric Terrain | SELF | 6 | — | Charge_Up | — |
| 605 | Dazzling Gleam | AREA | 35 | — | Thief_Hit_Light; Sparkle_RSE; Mirror_Shot_Glow; Metal_Burst | — |
| 608 | Baby-Doll Eyes | PROJETIL | 0 | DISPARO_UNICO | Leer | — |
| 609 | Nuzzle | MELEE | 5 | — | Spark | — |
| 610 | Hold Back | MELEE | 8 | — | — | — |
| 611 | Infestation | MELEE | 5 | — | Attack_Order | — |
| 612 | Power-Up Punch | MELEE | 11 | — | Print_Fist | — |
| 617 | Light of Ruin | ONDA | 7 | COM_SPRITE (Beam_Pink) | Beam_Pink [beam]; Copycat_Back | — |
| 660 | First Impression | DASH | 5 | — | Captivate_Sparkle | — |
| 662 | Spirit Shackle | PROJETIL | 7 | RETA_CONTINUA, COM_SPRITE (Arrow_Shot) | Arrow_Shot; Dragon_Pulse_Particle_Purple; Dark_Pulse_Particle; Psycho_Cut_Hole; Dragon_Pulse_Ball; Grudge_Lights; Puff_Purple | — |
| 664 | Sparkling Aria | AREA | 7 | — | Bubble_Pop_Blue; Circle_Blue_Out | — |
| 666 | Floral Healing | OFFSET | 36 | — | Petal_Dance_Flower_Pink; Petal_Dance_Flower_Yellow; Natural_Gift_Sparkle; Grass_Knot_Grass_Back; Grass_Knot_Grass_Front | — |
| 670 | Leafage | CEU_OU_ARREMESSO | 7 | COM_SPRITE (Leaf_Storm_Hit_Mark) | Leaf_Storm_Hit_Mark; Razor_Leaf_Charge | — |
| 676 | Pollen Puff | CEU_OU_ARREMESSO | 7 | COM_SPRITE (Energy_Ball) | Energy_Ball; Spores_RSE_Green; Puff_Green | — |
| 677 | Anchor Shot | PROJETIL | 7 | DISPARO_UNICO, COM_SPRITE (Arrow_Shot) | Arrow_Shot; Wrap_White_Back; Wrap_White_Front | — |
| 678 | Psychic Terrain | SELF | 6 | — | Charge_Up | — |
| 679 | Lunge | DASH | 5 | — | Power_Whip_Hit_Front | — |
| 683 | Speed Swap | PROJETIL | 36 | DISPARO_UNICO | Circle_Small_Green_In; Skill_Swap_RSE; Circle_Small_Green_Out | — |
| 691 | Clanging Scales | AREA | 30 | — | Wave_Circle_Blue | — |
| 693 | Brutal Swing | MELEE | 6 | — | Cut_Dark; Shadow_Sneak_Hit | — |
| 694 | Aurora Veil | AREA | 38 | — | Column_Blue [beam]; Column_Green [beam]; Column_Purple [beam]; Column_Red [beam]; Column_Yellow [beam]; Circle_Small_Blue_In | — |
| 708 | Shadow Bone | MELEE | 8 | — | Thief_Hit_Dark | — |
| 709 | Accelerock | DASH | 5 | — | Rock_Smash | — |
| 711 | Prismatic Laser | AREA | 38 | — | Column_Blue [beam]; Column_Green [beam]; Column_Purple [beam]; Column_Red [beam]; Column_Yellow [beam] | — |
| 715 | Tearful Look | PROJETIL | — | DISPARO_UNICO | Emote_Sweating; Leer | REQ_CHK — CharAnimProcess (Process=0): pose de processo (Fly/Spin/Drop) sem ActionType, sem suporte no motor |
| 716 | Zing Zap | DASH | 8 | — | Charge_Beam_Glow; Charge_Beam_Particle; Spark | — |
| 734 | Buzzy Buzz | AREA | 34 | — | — | — |
| 736 | Glitzy Glow | PROJETIL | 7 | RETA_CONTINUA | Aura_Sphere | — |
| 739 | Freezy Frost | AREA | 36 | — | Blizzard | — |
| 740 | Sparkly Swirl | OFFSET | — | BURST_AREA | Gust_Wind | REQ_CHK — CharAnimProcess (Process=0): pose de processo (Fly/Spin/Drop) sem ActionType, sem suporte no motor |
| 756 | Court Change | AREA | 42 | — | Puff_White | — |
| 777 | Decorate | CEU_OU_ARREMESSO | 25 | — | Flatter_Back; Flatter_Front | — |
| 780 | Pyro Ball | PROJETIL | 8 | DISPARO_UNICO, COM_SPRITE (Brave_Bird) | Brave_Bird; Weather_Ball_Fire_3; Ember; Blast_Seed; Flamethrower | — |
| 787 | Apple Acid | PROJETIL | 7 | DISPARO_UNICO | Bubbles_Yellow; Mud_Shot_Ball | — |
| 788 | Grav Apple | CEU_OU_ARREMESSO | 7 | COM_SPRITE (Apple) | Apple; Bonemarang_Hit | — |
| 791 | Life Dew | AREA | 6 | — | Water_Sport; Aqua_Tail_Wave | — |
| 806 | Skitter Smack | MELEE | 40 | — | — | — |
| 812 | Flip Turn | MELEE | 5 | — | Hydro_Cannon | — |
| 828 | Psyshield Bash | DASH | 5 | COM_SPRITE (Light_Pink) | Light_Pink; Protect_Blue; Circle_Blue_Out; Circle_Small_Pink_Out | — |
| 830 | Stone Axe | MELEE | 13 | — | Rock_Climb_Piece; Wide_Slash_Brown | — |
| 834 | Wave Crash | DASH | 23 | — | Aqua_Tail_Splash; Cleanse_Blue | — |
| 837 | Victory Dance | SELF | 26 | — | Charge_Up | — |
| 839 | Barb Barrage | PROJETIL | 7 | DISPARO_UNICO, COM_SPRITE (Spike_Cannon) | Spike_Cannon; Bubbles_Purple | — |
| 841 | Bitter Malice | OFFSET | 36 | — | Dark_Pulse_Particle; Dark_Pulse_Ranger; Spite | — |
| 842 | Shelter | SELF | 37 | — | — | — |
| 844 | Infernal Parade | PROJETIL | 7 | DISPARO_UNICO | Grudge_Lights; Thief_Hit_Dark | — |
| 845 | Ceaseless Edge | PROJETIL | 13 | RETA_CONTINUA, RAIOS x1 | Psycho_Cut_Shot_Dark | — |
| 853 | Axe Kick | DASH | 21 | — | Print_Foot | — |
| 857 | Jet Punch | DASH | 11 | — | Hydro_Cannon; Print_Fist | — |
| 860 | Population Bomb | DASH | 20 | COM_SPRITE (Fury_Attack) | Fury_Attack | — |
| 864 | Salt Cure | AREA | 7 | — | Sand_Tomb_Sand_White; Puff_White | — |
| 866 | Mortal Spin | MELEE | — | — | Gust_Purple | REQ_CHK — CharAnimProcess (Process=1): pose de processo (Fly/Spin/Drop) sem ActionType, sem suporte no motor |
| 869 | Kowtow Cleave | DASH | 13 | — | Night_Slash; Psycho_Cut_Cut | — |
| 870 | Flower Trick | CEU_OU_ARREMESSO | 25 | — | White; Encore_Spotlight_Base; Encore_Spotlight_Front; Leer; Razor_Leaf_Charge | — |
| 884 | Pounce | DASH | 5 | RASTRO_DASH | — | — |
| 885 | Trailblaze | DASH | 5 | — | Charge_Up; Leaf_Storm_Hit | — |
| 887 | Hyper Drill | DASH | 20 | COM_SPRITE (Fury_Attack) | Fury_Attack | — |
| 888 | Twin Beam | PROJETIL | 7 | RETA_CONTINUA | Dragon_Pulse_Particle_Purple | — |
| 889 | Rage Fist | DASH | 11 | — | Shadow_Force_Smoke_Reverse; Taunt_Veins; Print_Fist; Mega_Background_Light_Blue | — |
| 893 | Gigaton Hammer | MELEE | 23 | BURST_AREA | Gigaton_Hammer_PMDO; Charge_Up | — |
| 895 | Aqua Cutter | MELEE | 5 | — | Slash_Blue_RSE; Charge_Up; Aqua_Tail_Splash | — |

## Como checar manualmente

1. Abra a ROM PMDO (ou o dump) no AnimData: cada AnimIndex acima é o sprite exato.
2. No jogo, dispare a skill (DevTool > SKILL, selecione e aperte "Executar") e compare com a animação do PMDO.
3. Para as skills sem pendência mas com dúvida visual, procure o arquétipo na tabela e confirme o comportamento (CEU, RETA, DISPARO, DASH).
