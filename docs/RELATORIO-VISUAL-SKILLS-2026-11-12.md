# Auditoria Visual — Skills POMD Idle vs PMDO (2026-11-12)

Comparação camada-a-camada entre o dump do PMDO (`third_party\PMDOSetup\PMDO\Data\Skill\*.json`) e o que nosso motor consegue disparar hoje (`data/skills_emitter_fx.json` + `data/beams.json` + `data/skill_area_fx.json`).

## Resumo

| Status | Qtd | Significado |
|---|---|---|
| ✅ **ok** | 449 | todas as camadas do ROM cobertas pelo nosso motor |
| 🟡 **parcial** | 33 | temos algo, mas falta pelo menos uma camada do ROM |
| 🔴 **faltando** | 29 | ROM tem uma/mais VFX que nosso motor não dispara |
| ⚪ **nada** | 132 | nem o ROM traz VFX, e nós também não |
| - **sem-dump** | 0 | arquivo não encontrado (não deve ocorrer nos 643) |

**Total:** 643 skills. Cobertura (ok+parcial+nada): 614 | **Faltando algo:** 62

## Legenda de colunas

| Coluna | Significado |
|---|---|
| `ROM` | quais animIndex o dump PMDO expõe por camada (`pre/ proj / expl / hit / tile`) |
| `OURS` | o que nosso motor gera a partir do `skills_emitter_fx.json` |
| `Cvg` | `ok` = ROM=OURS completamente |

---

## 🔴 FALTANDO — ROM tem VFX, nosso motor não dispara (29)

| ID | Nome | Cat | Hitbox | Range | ROM | OURS |
|---|---|---|---|---|---|---|
| 23 | Stomp | 1 | AttackAction | 1 | proj:Print_Foot | — |
| 537 | Steamroller | 1 | DashAction | 3 | tile:Attack_Order_Dust,Attack_Order_Dust | — |
| 583 | Play Rough | 1 | AttackAction | 1 | proj:Smoke_White tile:Emote_Shock,Lucky_Chant_Star_Yellow | — |
| 591 | Diamond Storm | 1 | AreaAction | 4 | proj:Ice_Shard_Hit_Sparkle,Ice_Shard_Pieces,Ice_Shard_Pieces,Ice_Shard_Pieces,Ice_Shard_Pieces,Ice_Shard_Pieces,Ice_Shard_Pieces | — |
| 812 | Flip Turn | 1 | AttackAction | 1 | proj:Hydro_Cannon | — |
| 830 | Stone Axe | 1 | AttackAction | 1 | tile:Rock_Climb_Piece | — |
| 13 | Razor Wind | 2 | AreaAction | 4 | proj:Razor_Wind | — |
| 145 | Bubble | 2 | AreaAction | 2 | proj:Bubble_Pop_Blue | — |
| 436 | Lava Plume | 2 | AreaAction | 2 | proj:Lava_Plume_Fire,Lava_Plume_Fire,Lava_Plume_Fire,Lava_Plume_Fire,Lava_Plume_Fire,Lava_Plume_Fire,Lava_Plume_Fire,Lava_Plume_Fire,Lava_Plume_Fire | — |
| 473 | Psyshock | 2 | OffsetAction | 2 | tile:Circle_Small_Purple_Out | — |
| 482 | Sludge Wave | 2 | AreaAction | 3 | proj:Bubbles_Purple | — |
| 520 | Grass Pledge | 2 | AreaAction | 1 | tile:Leaf_Storm_Shot_Front,Leaf_Storm_Shot_Back | — |
| 536 | Leaf Tornado | 2 | AreaAction | 1 | tile:Leaf_Storm_Shot_Front,Leaf_Storm_Shot_Back | — |
| 552 | Fiery Dance | 2 | AreaAction | 2 | proj:Lava_Plume_Fire,Lava_Plume_Fire,Lava_Plume_Fire,Lava_Plume_Fire,Lava_Plume_Fire,Lava_Plume_Fire,Lava_Plume_Fire,Lava_Plume_Fire,Lava_Plume_Fire,Fire_Spin_Back,Fire_Spin_Front | — |
| 555 | Snarl | 2 | AreaAction | 3 | proj:Music_Notes_Uproar,Music_Notes_Uproar,Music_Notes_Uproar,Music_Notes_Uproar | — |
| 584 | Fairy Wind | 2 | AreaAction | 4 | proj:Ice_Shard_Hit_Sparkle | — |
| 841 | Bitter Malice | 2 | OffsetAction | 2 | proj:Dark_Pulse_Particle,Dark_Pulse_Ranger,Spite | — |
| 28 | Sand Attack | 3 | AreaAction | 2 | proj:Sand_Tomb_Sand | — |
| 47 | Sing | 3 | AreaAction | 1 | proj:Music_Notes,Music_Notes,Music_Notes,Music_Notes,Music_Notes,Music_Notes,Music_Notes,Music_Notes,Music_Notes,Music_Notes,Music_Notes,Music_Notes,Music_Notes,Music_Notes,Music_Notes,Music_Notes,Music_Notes,Music_Notes,Music_Notes,Music_Notes,Music_Notes,Music_Notes,Music_Notes,Music_Notes,Music_Notes,Music_Notes,Music_Notes,Music_Notes,Music_Notes,Music_Notes,Music_Notes,Music_Notes,Music_Notes,Music_Notes,Music_Notes,Music_Notes,Music_Notes,Music_Notes,Music_Notes,Music_Notes,Music_Notes,Music_Notes,Music_Notes,Music_Notes | — |
| 171 | Nightmare | 3 | AreaAction | 4 | proj:Curse | — |
| 191 | Spikes | 3 | AreaAction | 3 | proj:Spikes_RSE,Spikes_RSE | — |
| 297 | Feather Dance | 3 | AreaAction | 2 | proj:Feather,Feather | — |
| 300 | Mud Sport | 3 | AreaAction | 2 | proj:Mud,Mud,Mud,Mud | — |
| 346 | Water Sport | 3 | AreaAction | 2 | proj:Water_Sport,Water_Sport,Water_Sport,Water_Sport | — |
| 377 | Heal Block | 3 | AreaAction | 4 | proj:Heal_Block_Sparkle,Heal_Block_Sparkle,Heal_Block_Sparkle,Heal_Block_Sparkle,Heal_Block_Sparkle,Heal_Block_Sparkle | — |
| 390 | Toxic Spikes | 3 | AreaAction | 1 | proj:Spikes_Purple_RSE,Spikes_Purple_RSE | — |
| 569 | Ion Deluge | 3 | AreaAction | 2 | proj:Spark,Charge_Beam_Shot | — |
| 600 | Powder | 3 | AreaAction | 3 | proj:Spores_RSE_Yellow | — |
| 791 | Life Dew | 3 | AreaAction | 4 | proj:Aqua_Tail_Wave,Water_Sport,Water_Sport | — |

## 🟡 PARCIAL — falta pelo menos uma camada (33)

| ID | Nome | Cat | Hitbox | Range | ROM | OURS |
|---|---|---|---|---|---|---|
| 205 | Rollout | 1 | DashAction | 4 | proj:Hammer_Arm_Smoke hit:Rock_Smash tile:Mud_Shot_Ball_Small | hit:Rock_Smash tile:Hammer_Arm_Smoke |
| 309 | Meteor Mash | 1 | DashAction | 4 | hit:Focus_Blast_Hit tile:Meteor_Mash_Star | hit:Focus_Blast_Hit |
| 359 | Hammer Arm | 1 | AttackAction | 1 | proj:Hammer_Arm_Fist expl:Hammer_Arm_Smoke | expl:Hammer_Arm_Smoke |
| 454 | Attack Order | 1 | AreaAction | 4 | proj:Attack_Order_Bee,Attack_Order_Bee,Attack_Order_Bee,Attack_Order_Bee hit:Attack_Order | hit:Attack_Order |
| 462 | Crush Grip | 1 | AttackAction | 1 | proj:Crush_Grip_Hand hit:Crush_Grip_Hit | hit:Crush_Grip_Hit |
| 556 | Icicle Crash | 1 | ThrowAction | 3 | hit:Ice_Pieces,Ice_Pieces,Ice_Pieces tile:Ice_Pieces,Ice_Pieces,Ice_Ball | hit:Ice_Pieces,Ice_Pieces,Ice_Pieces |
| 780 | Pyro Ball | 1 | ProjectileAction | 6 | pre:Ember,Weather_Ball_Fire_3,Weather_Ball_Fire_3,Weather_Ball_Fire_3,Weather_Ball_Fire_3,Weather_Ball_Fire_3,Weather_Ball_Fire_3 proj:Weather_Ball_Fire_3 hit:Flamethrower | pre:Ember,Weather_Ball_Fire_3,Weather_Ball_Fire_3,Weather_Ball_Fire_3,Weather_Ball_Fire_3,Weather_Ball_Fire_3,Weather_Ball_Fire_3,Blast_Seed hit:Flamethrower |
| 857 | Jet Punch | 1 | DashAction | 4 | proj:Hydro_Cannon hit:Print_Fist,Hydro_Cannon | hit:Print_Fist,Hydro_Cannon |
| 864 | Salt Cure | 1 | AreaAction | 2 | proj:Sand_Tomb_Sand_White hit:Puff_White | hit:Puff_White |
| 52 | Ember | 2 | AreaAction | 2 | proj:Fire_Spin_Fireball,Fire_Spin_Fireball,Fire_Spin_Fireball,Fire_Spin_Fireball,Fire_Spin_Fireball,Fire_Spin_Fireball,Fire_Spin_Fireball hit:Ember | hit:Ember |
| 94 | Psychic | 2 | OffsetAction | 3 | pre:Psychic tile:Circle_Thick_Red_Out | pre:Psychic |
| 123 | Smog | 2 | AreaAction | 2 | proj:Smoke_Brown hit:Smoke_Brown | hit:Smoke_Brown |
| 129 | Swift | 2 | AreaAction | 2 | proj:Swift_RSE,Swift_RSE,Swift_RSE,Swift_RSE hit:Swift_RSE,Swift_RSE,Swift_RSE | hit:Swift_RSE,Swift_RSE,Swift_RSE |
| 173 | Snore | 2 | AreaAction | 2 | proj:Snore hit:Thorn_Gold | hit:Thorn_Gold |
| 196 | Icy Wind | 2 | AreaAction | 2 | proj:Icy_Wind_Particle hit:Icy_Wind | hit:Icy_Wind |
| 376 | Trump Card | 2 | ProjectileAction | 4 | proj:Trump_Card_Card,Trump_Card_Card,Trump_Card_Card hit:Trump_Card_Hit | hit:Trump_Card_Hit |
| 474 | Venoshock | 2 | OffsetAction | 2 | hit:Poison_Jab tile:Assurance_Hit | hit:Poison_Jab |
| 522 | Struggle Bug | 2 | AreaAction | 2 | proj:Leaf_Storm_Hit_Mark,Leaf_Storm_Hit_Mark hit:Leaf_Storm_Hit | hit:Leaf_Storm_Hit |
| 664 | Sparkling Aria | 2 | AreaAction | 3 | proj:Bubble_Pop_Blue hit:Circle_Blue_Out | hit:Circle_Blue_Out |
| 676 | Pollen Puff | 2 | ThrowAction | 3 | proj:Spores_RSE_Green hit:Puff_Green | hit:Puff_Green |
| 54 | Mist | 3 | AreaAction | 1 | proj:Smoke_White hit:Smoke_White | hit:Smoke_White |
| 77 | Poison Powder | 3 | AreaAction | 2 | proj:Spores_RSE_Purple hit:Puff_Purple | hit:Puff_Purple |
| 78 | Stun Spore | 3 | AreaAction | 2 | proj:Spores_RSE_Yellow hit:Puff_Brown | hit:Puff_Brown |
| 79 | Sleep Powder | 3 | AreaAction | 2 | proj:Spores_RSE_Green hit:Puff_Green | hit:Puff_Green |
| 142 | Lovely Kiss | 3 | AreaAction | 2 | proj:Lovely_Kiss_Lips hit:Lovely_Kiss_Hit | hit:Lovely_Kiss_Hit |
| 147 | Spore | 3 | AreaAction | 3 | proj:Spore hit:Puff_Brown | hit:Puff_Brown |
| 178 | Cotton Spore | 3 | AreaAction | 3 | proj:Spore,Spore hit:Spore | hit:Spore |
| 230 | Sweet Scent | 3 | AreaAction | 4 | proj:Puff_Pink hit:Puff_Pink | hit:Puff_Pink |
| 234 | Morning Sun | 3 | AreaAction | 4 | pre:White proj:Synthesis_Sparkle | pre:White,Mega_Background_Yellow |
| 455 | Defend Order | 3 | AreaAction | 2 | proj:Attack_Order_Bee,Attack_Order_Bee,Attack_Order_Bee,Attack_Order_Bee hit:Defend_Order | hit:Defend_Order |
| 456 | Heal Order | 3 | AreaAction | 1 | proj:Attack_Order_Bee,Attack_Order_Bee,Attack_Order_Bee,Attack_Order_Bee hit:Heal_Order | hit:Heal_Order |
| 476 | Rage Powder | 3 | AreaAction | 2 | proj:Spores_RSE_Red hit:Puff_Red | hit:Puff_Red |
| 599 | Venom Drench | 3 | AreaAction | 2 | proj:Gunk_Shot_Hit_Particle,Gunk_Shot_Particle hit:Dark_Pulse_Particle | hit:Dark_Pulse_Particle |

## ✅ OK (449)

| ID | Nome | Cat | Hitbox | Range | ROM | OURS |
|---|---|---|---|---|---|---|
| 2 | Karate Chop | 1 | AttackAction | 1 | hit:Print_Hand | hit:Print_Hand |
| 3 | Double Slap | 1 | AttackAction | 1 | hit:Force_Palm_Hand | pre:Charge_Up hit:Force_Palm_Hand |
| 4 | Comet Punch | 1 | AttackAction | 1 | proj:Print_Fist | tile:Print_Fist |
| 5 | Mega Punch | 1 | AttackAction | 1 | proj:Print_Fist hit:Mega_Background_Yellow | hit:Mega_Background_Yellow tile:Print_Fist |
| 7 | Fire Punch | 1 | AttackAction | 1 | proj:Print_Fist hit:Flamethrower | hit:Flamethrower tile:Print_Fist |
| 8 | Ice Punch | 1 | AttackAction | 1 | proj:Print_Fist hit:Ice_Pieces,Ice_Pieces,Ice_Pieces | hit:Ice_Pieces,Ice_Pieces,Ice_Pieces tile:Print_Fist |
| 9 | Thunder Punch | 1 | AttackAction | 1 | proj:Print_Fist hit:Spark | hit:Spark tile:Print_Fist |
| 10 | Scratch | 1 | AttackAction | 1 | proj:Scratch | tile:Scratch |
| 11 | Vice Grip | 1 | AttackAction | 1 | hit:Vice_Grip | hit:Vice_Grip |
| 12 | Guillotine | 1 | AttackAction | 1 | proj:Guillotine_Front hit:Guillotine_Back | hit:Guillotine_Back tile:Guillotine_Front |
| 17 | Wing Attack | 1 | DashAction | 2 | hit:Wing_Attack tile:Air_Slash_Slash | hit:Wing_Attack tile:Air_Slash_Slash |
| 19 | Fly | 1 | DashAction | 2 | hit:Wing_Attack | hit:Wing_Attack |
| 20 | Bind | 1 | AttackAction | 1 | proj:Wrap_White_Back,Wrap_White_Front | tile:Wrap_White_Back,Wrap_White_Front |
| 22 | Vine Whip | 1 | AttackAction | 1 | hit:Vine_Whip_2 | hit:Vine_Whip_2 |
| 24 | Double Kick | 1 | AttackAction | 1 | proj:Print_Foot | tile:Print_Foot |
| 25 | Mega Kick | 1 | DashAction | 2 | hit:Mega_Background_Yellow | hit:Mega_Background_Yellow |
| 26 | Jump Kick | 1 | DashAction | 3 | hit:Print_Foot | hit:Print_Foot |
| 27 | Rolling Kick | 1 | AttackAction | 1 | hit:Print_Foot | hit:Print_Foot |
| 35 | Wrap | 1 | AttackAction | 1 | proj:Wrap_White_Back,Wrap_White_Front | tile:Wrap_White_Back,Wrap_White_Front |
| 37 | Thrash | 1 | DashAction | 2 | — | pre:Rage |
| 38 | Double-Edge | 1 | DashAction | 5 | proj:Worry_Seed_Hit | tile:Worry_Seed_Hit |
| 40 | Poison Sting | 1 | ProjectileAction | 2 | hit:Bubbles_Purple | hit:Bubbles_Purple |
| 44 | Bite | 1 | AttackAction | 1 | proj:Bite | tile:Bite |
| 66 | Submission | 1 | AttackAction | 1 | — | pre:Charge_Up |
| 67 | Low Kick | 1 | AttackAction | 1 | proj:Print_Foot hit:Hammer_Arm_Smoke | hit:Hammer_Arm_Smoke tile:Print_Foot |
| 70 | Strength | 1 | AttackAction | 1 | — | pre:Charge_Up |
| 75 | Razor Leaf | 1 | ProjectileAction | 6 | hit:Razor_Leaf_Charge | hit:Razor_Leaf_Charge |
| 88 | Rock Throw | 1 | ThrowAction | 3 | hit:Bonemarang_Hit | hit:Bonemarang_Hit |
| 89 | Earthquake | 1 | AreaAction | 4 | hit:Circle_Green_Out | hit:Circle_Green_Out |
| 90 | Fissure | 1 | ProjectileAction | 3 | tile:Fissure | tile:Fissure |
| 91 | Dig | 1 | AttackAction | 1 | — | pre:Dig |
| 122 | Lick | 1 | AttackAction | 1 | proj:Lick | tile:Lick |
| 125 | Bone Club | 1 | AttackAction | 1 | hit:Bonemarang_Hit | hit:Bonemarang_Hit |
| 127 | Waterfall | 1 | DashAction | 3 | hit:Water_Column_Ranger tile:Aqua_Tail_Splash | hit:Water_Column_Ranger tile:Aqua_Tail_Splash |
| 128 | Clamp | 1 | AttackAction | 1 | proj:Clamp | tile:Clamp |
| 130 | Skull Bash | 1 | DashAction | 6 | hit:Brave_Bird_Hit | hit:Brave_Bird_Hit |
| 132 | Constrict | 1 | AttackAction | 1 | proj:Wrap_Green_Back,Wrap_Green_Front | tile:Wrap_Green_Back,Wrap_Green_Front |
| 136 | High Jump Kick | 1 | DashAction | 4 | hit:Print_Foot | hit:Print_Foot |
| 141 | Leech Life | 1 | AttackAction | 1 | proj:Fangs_Red hit:Absorb | hit:Absorb tile:Fangs_Red |
| 143 | Sky Attack | 1 | DashAction | 6 | hit:Slash_Blue_RSE | hit:Slash_Blue_RSE |
| 146 | Dizzy Punch | 1 | AttackAction | 1 | proj:Print_Fist hit:Dizzy_Punch_Hit | hit:Dizzy_Punch_Hit tile:Print_Fist |
| 152 | Crabhammer | 1 | AttackAction | 1 | hit:Water_Spout_Splash | pre:Charge_Up hit:Water_Spout_Splash |
| 154 | Fury Swipes | 1 | AttackAction | 1 | proj:Fury_Swipes | tile:Fury_Swipes |
| 155 | Bonemerang | 1 | ProjectileAction | 6 | hit:Bonemarang_Hit | hit:Bonemarang_Hit |
| 157 | Rock Slide | 1 | OffsetAction | 2 | tile:Rock_Slide_Back,Rock_Slide_Front | tile:Rock_Slide_Back,Rock_Slide_Front |
| 158 | Hyper Fang | 1 | AttackAction | 1 | proj:Fangs_Red hit:Mega_Background_Yellow | hit:Mega_Background_Yellow tile:Fangs_Red |
| 162 | Super Fang | 1 | AttackAction | 1 | proj:Fangs_Yellow hit:Mega_Background_Red | hit:Mega_Background_Red tile:Fangs_Yellow |
| 167 | Triple Kick | 1 | AttackAction | 1 | hit:Print_Foot | hit:Print_Foot |
| 168 | Thief | 1 | DashAction | 2 | hit:Shadow_Force_Hit | hit:Shadow_Force_Hit |
| 172 | Flame Wheel | 1 | DashAction | 2 | hit:Flamethrower | hit:Flamethrower |
| 175 | Flail | 1 | AttackAction | 1 | — | pre:Emote_Sweating |
| 179 | Reversal | 1 | DashAction | 2 | — | pre:Reversal_Balls,Reversal_Balls,Reversal_Balls,Reversal_Balls,Reversal_Balls,Reversal_Balls |
| 183 | Mach Punch | 1 | DashAction | 3 | hit:Print_Fist | hit:Print_Fist |
| 185 | Feint Attack | 1 | AttackAction | 1 | — | pre:Feint_Attack |
| 198 | Bone Rush | 1 | DashAction | 1 | hit:Bonemarang_Hit | hit:Bonemarang_Hit |
| 200 | Outrage | 1 | AttackAction | 1 | — | pre:Rage |
| 206 | False Swipe | 1 | AttackAction | 1 | proj:False_Swipe | tile:False_Swipe |
| 209 | Spark | 1 | DashAction | 2 | hit:Spark | pre:Spark hit:Spark |
| 210 | Fury Cutter | 1 | AttackAction | 1 | proj:Fury_Cutter | tile:Fury_Cutter |
| 211 | Steel Wing | 1 | DashAction | 2 | hit:Steel_Wing tile:Air_Slash_Slash | pre:Harden_RSE hit:Steel_Wing tile:Air_Slash_Slash |
| 216 | Return | 1 | AttackAction | 1 | hit:Assurance_Hit | pre:Charge_Up hit:Assurance_Hit |
| 218 | Frustration | 1 | AttackAction | 1 | — | pre:Taunt_Veins |
| 221 | Sacred Fire | 1 | DashAction | 5 | proj:Fire_Blast hit:Fire_Column_Ranger | hit:Fire_Column_Ranger tile:Fire_Blast |
| 223 | Dynamic Punch | 1 | AttackAction | 1 | proj:Print_Fist | tile:Print_Fist |
| 224 | Megahorn | 1 | DashAction | 3 | hit:Megahorn_Back,Megahorn_Front | hit:Megahorn_Back,Megahorn_Front |
| 231 | Iron Tail | 1 | AttackAction | 1 | — | pre:Charge_Up |
| 232 | Metal Claw | 1 | AttackAction | 1 | proj:Metal_Claw | tile:Metal_Claw |
| 238 | Cross Chop | 1 | AttackAction | 1 | proj:Cross_Chop | tile:Cross_Chop |
| 242 | Crunch | 1 | AttackAction | 1 | proj:Crunch | tile:Crunch |
| 249 | Rock Smash | 1 | AttackAction | 1 | hit:Rock_Smash | hit:Rock_Smash |
| 252 | Fake Out | 1 | DashAction | 6 | hit:Sucker_Punch_Hit | pre:Captivate_Sparkle hit:Sucker_Punch_Hit |
| 263 | Façade | 1 | AttackAction | 1 | — | pre:Emote_Sweating |
| 264 | Focus Punch | 1 | DashAction | 2 | hit:Mega_Background_Yellow | hit:Mega_Background_Yellow |
| 265 | Smelling Salts | 1 | AttackAction | 1 | proj:Smelling_Salts | tile:Smelling_Salts |
| 276 | Superpower | 1 | DashAction | 2 | — | pre:Superpower |
| 279 | Revenge | 1 | AttackAction | 1 | proj:Revenge | tile:Revenge |
| 282 | Knock Off | 1 | AttackAction | 1 | proj:Knock_Off | tile:Knock_Off |
| 283 | Endeavor | 1 | AttackAction | 1 | hit:Feint_Hit | pre:Emote_Sweating hit:Feint_Hit |
| 291 | Dive | 1 | AttackAction | 1 | — | pre:Dive |
| 292 | Arm Thrust | 1 | DashAction | 2 | hit:Arm_Thrust | hit:Arm_Thrust |
| 299 | Blaze Kick | 1 | DashAction | 2 | hit:Flamethrower | hit:Flamethrower |
| 301 | Ice Ball | 1 | DashAction | 4 | proj:Icy_Wind hit:Ice_Fang_Hit | pre:Sheer_Cold_Back,Sheer_Cold_Front hit:Ice_Fang_Hit tile:Icy_Wind |
| 302 | Needle Arm | 1 | AttackAction | 1 | proj:Print_Fist hit:Needle_Arm_Hit | hit:Needle_Arm_Hit tile:Print_Fist |
| 305 | Poison Fang | 1 | AttackAction | 1 | proj:Fangs_Purple hit:Bubbles_Purple | hit:Bubbles_Purple tile:Fangs_Purple |
| 306 | Crush Claw | 1 | AttackAction | 1 | proj:Metal_Claw | tile:Metal_Claw |
| 310 | Astonish | 1 | AttackAction | 1 | hit:Emote_Sweating | pre:Circle_Small_Blue_Out hit:Emote_Sweating |
| 317 | Rock Tomb | 1 | OffsetAction | 3 | tile:Rock_Tomb_Back,Rock_Tomb_Front | tile:Rock_Tomb_Back,Rock_Tomb_Front |
| 325 | Shadow Punch | 1 | AttackAction | 1 | pre:White proj:Print_Fist | pre:White tile:Print_Fist |
| 327 | Sky Uppercut | 1 | AttackAction | 1 | hit:Sky_Uppercut | pre:Charge_Up hit:Sky_Uppercut |
| 328 | Sand Tomb | 1 | AreaAction | 1 | — | pre:Sand_Tomb_Back,Sand_Tomb_Front |
| 331 | Bullet Seed | 1 | ProjectileAction | 6 | hit:Vine_Whip_2 | proj:Bullet_Seed_Seed hit:Vine_Whip_2 |
| 332 | Aerial Ace | 1 | DashAction | 2 | hit:Slash_Blue_RSE | hit:Slash_Blue_RSE |
| 333 | Icicle Spear | 1 | ProjectileAction | 6 | — | pre:Circle_Small_Blue_In |
| 335 | Block | 1 | AttackAction | 1 | hit:X_RSE | pre:Charge_Up hit:X_RSE |
| 337 | Dragon Claw | 1 | AttackAction | 1 | proj:Metal_Claw | pre:Fire_Spin_Back,Fire_Spin_Front tile:Metal_Claw |
| 342 | Poison Tail | 1 | AttackAction | 1 | hit:Cross_Poison_Bubbles | hit:Cross_Poison_Bubbles |
| 344 | Volt Tackle | 1 | DashAction | 5 | hit:Charge_Beam_Hit | pre:Charge_Beam_Start hit:Charge_Beam_Hit |
| 348 | Leaf Blade | 1 | AttackAction | 1 | hit:Leaf_Blade | pre:Charge_Up hit:Leaf_Blade |
| 358 | Wake-Up Slap | 1 | AttackAction | 1 | proj:Wake_Up_Slap | tile:Wake_Up_Slap |
| 360 | Gyro Ball | 1 | DashAction | 4 | hit:Gyro_Ball_Hit | pre:Gyro_Ball hit:Gyro_Ball_Hit |
| 363 | Natural Gift | 1 | AttackAction | 1 | — | pre:Natural_Gift |
| 364 | Feint | 1 | DashAction | 4 | hit:Feint_Hit | pre:Feint_Hit hit:Feint_Hit |
| 365 | Pluck | 1 | AttackAction | 1 | hit:Pluck | hit:Pluck |
| 369 | U-turn | 1 | DashAction | 2 | hit:U_Turn_Hit | pre:U_Turn hit:U_Turn_Hit |
| 370 | Close Combat | 1 | AttackAction | 1 | proj:Close_Combat | tile:Close_Combat |
| 371 | Payback | 1 | AttackAction | 1 | hit:Payback_Hit | hit:Payback_Hit |
| 372 | Assurance | 1 | AttackAction | 1 | proj:Assurance | tile:Assurance |
| 386 | Punishment | 1 | DashAction | 3 | hit:Punishment_Hit | hit:Punishment_Hit |
| 387 | Last Resort | 1 | AreaAction | 1 | proj:Lucky_Chant_Star_Yellow,Lucky_Chant_Star_Yellow | pre:Last_Resort_Back,Last_Resort_Front tile:Lucky_Chant_Star_Yellow,Lucky_Chant_Star_Yellow |
| 389 | Sucker Punch | 1 | DashAction | 3 | hit:Sucker_Punch_Hit | hit:Sucker_Punch_Hit |
| 394 | Flare Blitz | 1 | DashAction | 5 | hit:Flare_Blitz_Hit_Back,Flare_Blitz_Hit_Front | pre:Flare_Blitz_Charge_Back,Flare_Blitz_Charge_Front hit:Flare_Blitz_Hit_Back,Flare_Blitz_Hit_Front |
| 395 | Force Palm | 1 | DashAction | 2 | hit:Force_Palm | hit:Force_Palm |
| 398 | Poison Jab | 1 | DashAction | 2 | hit:Poison_Jab | hit:Poison_Jab |
| 400 | Night Slash | 1 | DashAction | 2 | hit:Night_Slash_Hit tile:Night_Slash | hit:Night_Slash_Hit tile:Night_Slash |
| 401 | Aqua Tail | 1 | AttackAction | 1 | tile:Aqua_Tail_Splash | pre:Aqua_Tail_Wave tile:Aqua_Tail_Splash |
| 404 | X-Scissor | 1 | AttackAction | 1 | proj:X_Scissor | tile:X_Scissor |
| 407 | Dragon Rush | 1 | DashAction | 4 | hit:Dragon_Rush_Back,Dragon_Rush_Front | hit:Dragon_Rush_Back,Dragon_Rush_Front |
| 409 | Drain Punch | 1 | AttackAction | 1 | proj:Print_Fist hit:Absorb | hit:Absorb tile:Print_Fist |
| 413 | Brave Bird | 1 | DashAction | 5 | hit:Brave_Bird_Hit | hit:Brave_Bird_Hit |
| 416 | Giga Impact | 1 | DashAction | 2 | expl:Giga_Impact_Back,Giga_Impact_Front | expl:Giga_Impact_Back,Giga_Impact_Front |
| 418 | Bullet Punch | 1 | DashAction | 3 | hit:Bullet_Punch | hit:Bullet_Punch |
| 419 | Avalanche | 1 | OffsetAction | 1 | tile:Avalanche_Back,Avalanche_Front | tile:Avalanche_Back,Avalanche_Front |
| 420 | Ice Shard | 1 | ProjectileAction | 3 | hit:Ice_Shard_Hit | hit:Ice_Shard_Hit |
| 421 | Shadow Claw | 1 | AttackAction | 1 | proj:Shadow_Claw | tile:Shadow_Claw |
| 422 | Thunder Fang | 1 | AttackAction | 1 | proj:Thunder_Fang_Fang hit:Spark | hit:Spark tile:Thunder_Fang_Fang |
| 423 | Ice Fang | 1 | AttackAction | 1 | proj:Ice_Fang_Fang hit:Ice_Fang_Hit | hit:Ice_Fang_Hit tile:Ice_Fang_Fang |
| 424 | Fire Fang | 1 | AttackAction | 1 | proj:Fire_Fang_Fang hit:Fire_Fang_Hit | hit:Fire_Fang_Hit tile:Fire_Fang_Fang |
| 425 | Shadow Sneak | 1 | DashAction | 3 | proj:Shadow_Sneak_Shadow hit:Shadow_Sneak_Hit | hit:Shadow_Sneak_Hit tile:Shadow_Sneak_Shadow |
| 427 | Psycho Cut | 1 | ProjectileAction | 2 | — | pre:Psycho_Cut_Hole,Psycho_Cut_Cut proj:Psycho_Cut_Shot |
| 428 | Zen Headbutt | 1 | DashAction | 2 | hit:Zen_Headbutt_Hit | pre:Zen_Headbutt hit:Zen_Headbutt_Hit |
| 431 | Rock Climb | 1 | DashAction | 5 | proj:Rock_Climb_Back,Rock_Climb_Front hit:Rock_Climb_Hit | hit:Rock_Climb_Hit tile:Rock_Climb_Back,Rock_Climb_Front |
| 438 | Power Whip | 1 | ProjectileAction | 2 | proj:Power_Whip_Whip hit:Power_Whip_Hit_Back,Power_Whip_Hit_Front | hit:Power_Whip_Hit_Back,Power_Whip_Hit_Front tile:Power_Whip_Whip |
| 439 | Rock Wrecker | 1 | ProjectileAction | 6 | expl:Rock_Wrecker_Hit | expl:Rock_Wrecker_Hit |
| 440 | Cross Poison | 1 | AttackAction | 1 | proj:Cross_Poison | tile:Cross_Poison |
| 441 | Gunk Shot | 1 | ProjectileAction | 6 | hit:Gunk_Shot_Hit | hit:Gunk_Shot_Hit |
| 442 | Iron Head | 1 | DashAction | 2 | hit:Iron_Head | hit:Iron_Head |
| 443 | Magnet Bomb | 1 | ThrowAction | 3 | — | pre:Circle_Small_Blue_In |
| 444 | Stone Edge | 1 | OffsetAction | 2 | tile:Stone_Edge | tile:Stone_Edge |
| 450 | Bug Bite | 1 | AttackAction | 1 | hit:Bug_Bite | hit:Bug_Bite |
| 452 | Wood Hammer | 1 | DashAction | 2 | hit:Wood_Hammer_Sticks | hit:Wood_Hammer_Sticks |
| 453 | Aqua Jet | 1 | DashAction | 3 | tile:Aqua_Tail_Splash | tile:Aqua_Tail_Splash |
| 457 | Head Smash | 1 | DashAction | 5 | hit:Head_Smash_Back,Head_Smash_Front | hit:Head_Smash_Back,Head_Smash_Front |
| 458 | Double Hit | 1 | AttackAction | 1 | hit:Double_Hit | hit:Double_Hit |
| 479 | Smack Down | 1 | ProjectileAction | 6 | hit:Dragon_Rush_Back | hit:Dragon_Rush_Back |
| 484 | Heavy Slam | 1 | AttackAction | 1 | hit:Iron_Head | hit:Iron_Head |
| 488 | Flame Charge | 1 | DashAction | 2 | hit:Lava_Plume_Fire,Lava_Plume_Fire,Lava_Plume_Fire tile:Blast_Burn | pre:Flame_Wheel hit:Lava_Plume_Fire,Lava_Plume_Fire,Lava_Plume_Fire tile:Blast_Burn |
| 490 | Low Sweep | 1 | AttackAction | 1 | hit:Print_Foot | hit:Print_Foot |
| 492 | Foul Play | 1 | AttackAction | 1 | hit:Assurance_Hit | hit:Assurance_Hit |
| 498 | Chip Away | 1 | AttackAction | 1 | hit:Bonemarang_Hit | hit:Bonemarang_Hit |
| 528 | Wild Charge | 1 | DashAction | 4 | proj:Spark | pre:Spark tile:Spark |
| 533 | Sacred Sword | 1 | DashAction | 2 | hit:Slash_Blue_RSE | hit:Slash_Blue_RSE |
| 534 | Razor Shell | 1 | AttackAction | 1 | hit:Slash_Blue_RSE | hit:Slash_Blue_RSE |
| 535 | Heat Crash | 1 | AttackAction | 1 | hit:Lava_Plume_Smoke | hit:Lava_Plume_Smoke |
| 560 | Flying Press | 1 | DashAction | 2 | expl:Wood_Hammer_Smoke | expl:Wood_Hammer_Smoke |
| 566 | Phantom Force | 1 | AttackAction | 1 | hit:Thief_Hit_Dark | pre:Dark_Void_Sparkle hit:Thief_Hit_Dark |
| 609 | Nuzzle | 1 | AttackAction | 1 | hit:Spark | hit:Spark |
| 612 | Power-Up Punch | 1 | AttackAction | 1 | proj:Print_Fist | tile:Print_Fist |
| 660 | First Impression | 1 | DashAction | 6 | — | pre:Captivate_Sparkle |
| 662 | Spirit Shackle | 1 | ProjectileAction | 6 | proj:Dark_Pulse_Particle,Dragon_Pulse_Particle_Purple hit:Puff_Purple,Grudge_Lights | pre:Psycho_Cut_Hole,Dragon_Pulse_Ball proj:Arrow_Shot hit:Puff_Purple,Grudge_Lights |
| 670 | Leafage | 1 | ThrowAction | 2 | hit:Razor_Leaf_Charge | hit:Razor_Leaf_Charge |
| 677 | Anchor Shot | 1 | ProjectileAction | 4 | hit:Wrap_White_Back,Wrap_White_Front | hit:Wrap_White_Back,Wrap_White_Front |
| 679 | Lunge | 1 | DashAction | 3 | hit:Power_Whip_Hit_Front | hit:Power_Whip_Hit_Front |
| 693 | Brutal Swing | 1 | AttackAction | 1 | hit:Shadow_Sneak_Hit | hit:Shadow_Sneak_Hit |
| 708 | Shadow Bone | 1 | AttackAction | 1 | hit:Thief_Hit_Dark | hit:Thief_Hit_Dark |
| 709 | Accelerock | 1 | DashAction | 3 | hit:Rock_Smash | hit:Rock_Smash |
| 716 | Zing Zap | 1 | DashAction | 2 | hit:Spark | pre:Charge_Beam_Glow hit:Spark |
| 788 | Grav Apple | 1 | ThrowAction | 3 | hit:Bonemarang_Hit | hit:Bonemarang_Hit |
| 828 | Psyshield Bash | 1 | DashAction | 3 | hit:Circle_Blue_Out | pre:Light_Pink,Protect_Blue hit:Circle_Blue_Out |
| 834 | Wave Crash | 1 | DashAction | 4 | hit:Cleanse_Blue tile:Aqua_Tail_Splash | hit:Cleanse_Blue tile:Aqua_Tail_Splash |
| 839 | Barb Barrage | 1 | ProjectileAction | 6 | hit:Bubbles_Purple | hit:Bubbles_Purple |
| 845 | Ceaseless Edge | 1 | ProjectileAction | 2 | — | proj:Psycho_Cut_Shot_Dark |
| 853 | Axe Kick | 1 | DashAction | 3 | hit:Print_Foot | hit:Print_Foot |
| 869 | Kowtow Cleave | 1 | DashAction | 2 | hit:Psycho_Cut_Cut tile:Night_Slash | hit:Psycho_Cut_Cut tile:Night_Slash |
| 870 | Flower Trick | 1 | ThrowAction | 3 | pre:White expl:Puff_Green hit:Razor_Leaf_Charge | pre:White,Encore_Spotlight_Base,Encore_Spotlight_Front expl:Puff_Green hit:Razor_Leaf_Charge |
| 885 | Trailblaze | 1 | DashAction | 2 | hit:Leaf_Storm_Hit,Leaf_Storm_Hit,Leaf_Storm_Hit | pre:Charge_Up hit:Leaf_Storm_Hit,Leaf_Storm_Hit,Leaf_Storm_Hit |
| 889 | Rage Fist | 1 | DashAction | 2 | hit:Print_Fist | pre:Shadow_Force_Smoke_Reverse,Taunt_Veins hit:Print_Fist |
| 893 | Gigaton Hammer | 1 | AttackAction | 1 | proj:Gigaton_Hammer_PMDO expl:Earthquake_Ranger | pre:Charge_Up expl:Earthquake_Ranger |
| 895 | Aqua Cutter | 1 | AttackAction | 1 | hit:Aqua_Tail_Splash tile:Slash_Blue_RSE | pre:Charge_Up hit:Aqua_Tail_Splash tile:Slash_Blue_RSE |
| 49 | Sonic Boom | 2 | ProjectileAction | 3 | — | proj:Sonic_Boom |
| 51 | Acid | 2 | ProjectileAction | 3 | hit:Bubbles_Green | proj:Bubbles_Green hit:Bubbles_Green |
| 53 | Flamethrower | 2 | ProjectileAction | 5 | hit:Flamethrower | proj:Flamethrower_2 hit:Flamethrower |
| 55 | Water Gun | 2 | ProjectileAction | 6 | hit:Hydro_Cannon | proj:Hydro_Pump_RSE hit:Hydro_Cannon |
| 56 | Hydro Pump | 2 | ProjectileAction | 8 | hit:Hydro_Cannon | proj:Hydro_Pump_RSE hit:Hydro_Cannon |
| 57 | Surf | 2 | DashAction | 5 | hit:Hydro_Cannon tile:Water_Column_Ranger | hit:Hydro_Cannon tile:Water_Column_Ranger |
| 58 | Ice Beam | 2 | ProjectileAction | 8 | hit:Ice_Pieces,Ice_Pieces,Ice_Pieces | proj:Power_Gem_Shot hit:Ice_Pieces,Ice_Pieces,Ice_Pieces |
| 59 | Blizzard | 2 | AreaAction | 4 | hit:Ice_Pieces,Ice_Pieces,Ice_Pieces | hit:Ice_Pieces,Ice_Pieces,Ice_Pieces |
| 60 | Psybeam | 2 | ProjectileAction | 8 | — | proj:Aurora_Beam_Custom |
| 61 | Bubble Beam | 2 | ProjectileAction | 8 | hit:Bubbles_Blue | proj:Wind_Bubbles hit:Bubbles_Blue |
| 62 | Aurora Beam | 2 | ProjectileAction | 8 | proj:Column_Blue,Column_Green,Column_Pink | tile:Column_Blue,Column_Green,Column_Pink |
| 71 | Absorb | 2 | AreaAction | 1 | tile:Absorb | tile:Absorb |
| 72 | Mega Drain | 2 | AreaAction | 1 | tile:Absorb | tile:Absorb |
| 80 | Petal Dance | 2 | DashAction | 2 | tile:Petal_Dance_Back,Petal_Dance_Front | tile:Petal_Dance_Back,Petal_Dance_Front |
| 82 | Dragon Rage | 2 | ProjectileAction | 2 | proj:Blast_Burn hit:Flamethrower | hit:Flamethrower tile:Blast_Burn |
| 83 | Fire Spin | 2 | OffsetAction | 3 | tile:Fire_Spin_Back,Fire_Spin_Front | tile:Fire_Spin_Back,Fire_Spin_Front |
| 84 | Thunder Shock | 2 | ThrowAction | 3 | expl:Lightning | expl:Lightning |
| 85 | Thunderbolt | 2 | ProjectileAction | 2 | proj:Lightning | tile:Lightning |
| 87 | Thunder | 2 | ThrowAction | 3 | tile:Lightning_RSE | pre:Charge_Up tile:Lightning_RSE |
| 93 | Confusion | 2 | OffsetAction | 3 | tile:Circle_Thick_Red_Out | pre:Charge_Up |
| 101 | Night Shade | 2 | AreaAction | 1 | tile:Dark_Pulse_Ranger | tile:Dark_Pulse_Ranger |
| 124 | Sludge | 2 | ThrowAction | 2 | tile:Puff_Purple | tile:Puff_Purple |
| 126 | Fire Blast | 2 | ProjectileAction | 2 | proj:Fire_Blast hit:Flamethrower | hit:Flamethrower tile:Fire_Blast |
| 138 | Dream Eater | 2 | ThrowAction | 3 | pre:Psychic hit:Absorb | pre:Psychic hit:Absorb |
| 149 | Psywave | 2 | ProjectileAction | 8 | — | proj:Wave_Circle_Purple |
| 161 | Tri Attack | 2 | ProjectileAction | 8 | hit:Tri_Attack_Hit | hit:Tri_Attack_Hit |
| 189 | Mud-Slap | 2 | ProjectileAction | 2 | — | proj:Puff_Brown |
| 192 | Zap Cannon | 2 | ProjectileAction | 6 | hit:Spark | hit:Spark |
| 202 | Giga Drain | 2 | ProjectileAction | 2 | tile:Absorb | tile:Absorb |
| 225 | Dragon Breath | 2 | ProjectileAction | 5 | hit:Flamethrower | proj:Flamethrower_2 hit:Flamethrower |
| 237 | Hidden Power | 2 | ProjectileAction | 2 | — | pre:Reversal_Balls,Circle_Small_Green_In |
| 239 | Twister | 2 | OffsetAction | 2 | proj:Gust | tile:Gust |
| 246 | Ancient Power | 2 | ProjectileAction | 4 | tile:Ancient_Power_Back,Ancient_Power_Front | tile:Ancient_Power_Back,Ancient_Power_Front |
| 248 | Future Sight | 2 | ThrowAction | 3 | hit:Circle_Thick_Red_In | hit:Circle_Thick_Red_In |
| 250 | Whirlpool | 2 | OffsetAction | 2 | tile:Gust_Blue | tile:Gust_Blue |
| 253 | Uproar | 2 | AreaAction | 3 | proj:Uproar | tile:Uproar |
| 257 | Heat Wave | 2 | AreaAction | 4 | hit:Ember | hit:Ember |
| 284 | Eruption | 2 | AreaAction | 2 | proj:Eruption_Rocks,Eruption_Rocks,Eruption_Rocks,Eruption_Rocks,Eruption_Rocks,Eruption_Rocks,Eruption_Rocks,Eruption_Rocks | pre:Eruption |
| 304 | Hyper Voice | 2 | AreaAction | 3 | proj:Wave_Circle_White | tile:Wave_Circle_White |
| 307 | Blast Burn | 2 | ProjectileAction | 2 | proj:Blast_Burn hit:Burned | pre:Sacred_Fire_Pillar hit:Burned tile:Blast_Burn |
| 308 | Hydro Cannon | 2 | ProjectileAction | 6 | — | expl:Aqua_Tail_Splash |
| 314 | Air Cutter | 2 | ProjectileAction | 3 | hit:Razor_Wind | proj:Sonic_Boom hit:Razor_Wind |
| 315 | Overheat | 2 | AreaAction | 1 | proj:Flamethrower | tile:Flamethrower |
| 323 | Water Spout | 2 | AreaAction | 2 | proj:Water_Spout_Down_Single | pre:Water_Spout_Up tile:Water_Spout_Down_Single |
| 324 | Signal Beam | 2 | ProjectileAction | 8 | — | proj:Signal_Beam |
| 326 | Extrasensory | 2 | ThrowAction | 3 | pre:Psychic | pre:Psychic |
| 329 | Sheer Cold | 2 | AreaAction | 1 | proj:Sheer_Cold_Back,Sheer_Cold_Front | tile:Sheer_Cold_Back,Sheer_Cold_Front |
| 330 | Muddy Water | 2 | WaveMotionAction | 4 | tile:Cleanse_Brown | tile:Cleanse_Brown |
| 338 | Frenzy Plant | 2 | AreaAction | 3 | — | pre:Charge_Up |
| 341 | Mud Shot | 2 | ProjectileAction | 4 | hit:Mud_Shot_Ball | pre:Circle_Small_White_In proj:Mud_Shot_Ball hit:Mud_Shot_Ball |
| 345 | Magical Leaf | 2 | ProjectileAction | 4 | hit:Magical_Leaf_Charge | hit:Magical_Leaf_Charge |
| 351 | Shock Wave | 2 | ProjectileAction | 4 | hit:Spark tile:Lightning | hit:Spark tile:Lightning |
| 352 | Water Pulse | 2 | ProjectileAction | 3 | — | pre:Circle_Small_Blue_In |
| 353 | Doom Desire | 2 | ThrowAction | 4 | hit:Encore_Spotlight_Base,Encore_Spotlight_Front | pre:Leer hit:Encore_Spotlight_Base,Encore_Spotlight_Front |
| 354 | Psycho Boost | 2 | ProjectileAction | 4 | pre:Psychic expl:Giga_Impact_Back,Giga_Impact_Front | pre:Psychic expl:Giga_Impact_Back,Giga_Impact_Front |
| 362 | Brine | 2 | WaveMotionAction | 1 | tile:Brine | pre:Charge_Up tile:Brine |
| 378 | Wring Out | 2 | AttackAction | 1 | proj:Wring_Out | tile:Wring_Out |
| 399 | Dark Pulse | 2 | AreaAction | 1 | proj:Dark_Pulse_Particle | tile:Dark_Pulse_Particle |
| 403 | Air Slash | 2 | OffsetAction | 3 | hit:Air_Slash_Particle,Air_Slash_Particle tile:Air_Slash_Slash | hit:Air_Slash_Particle,Air_Slash_Particle tile:Air_Slash_Slash |
| 405 | Bug Buzz | 2 | AreaAction | 1 | proj:Circle_Thick_Red_In | tile:Circle_Thick_Red_In |
| 406 | Dragon Pulse | 2 | ProjectileAction | 6 | hit:Dragon_Pulse_Particle_Purple | hit:Dragon_Pulse_Particle_Purple |
| 408 | Power Gem | 2 | ProjectileAction | 3 | proj:Power_Gem_Shot hit:Power_Gem_Hit | pre:Power_Gem_Charge hit:Power_Gem_Hit tile:Power_Gem_Shot |
| 410 | Vacuum Wave | 2 | ProjectileAction | 3 | proj:Wave_Circle_White hit:Vacuum_Wave | hit:Vacuum_Wave tile:Wave_Circle_White |
| 411 | Focus Blast | 2 | ProjectileAction | 6 | expl:Focus_Blast_Hit | expl:Focus_Blast_Hit |
| 412 | Energy Ball | 2 | ProjectileAction | 6 | hit:Energy_Ball_Hit | hit:Energy_Ball_Hit |
| 414 | Earth Power | 2 | WaveMotionAction | 4 | tile:Earth_Power_Back,Earth_Power_Front | tile:Earth_Power_Back,Earth_Power_Front |
| 426 | Mud Bomb | 2 | ThrowAction | 3 | expl:Mud_Bomb_Hit | expl:Mud_Bomb_Hit |
| 429 | Mirror Shot | 2 | ProjectileAction | 2 | hit:Mirror_Shot_Hit | pre:Mirror_Shot_Particle,Mirror_Shot_Particle,Mirror_Shot_Particle,Mirror_Shot_Particle hit:Mirror_Shot_Hit |
| 430 | Flash Cannon | 2 | ProjectileAction | 8 | hit:Flash_Cannon_Release | hit:Flash_Cannon_Release |
| 434 | Draco Meteor | 2 | AreaAction | 4 | — | pre:Charge_Up,Draco_Meteor_Streaks |
| 435 | Discharge | 2 | AreaAction | 4 | hit:Discharge_Hit | hit:Discharge_Hit |
| 437 | Leaf Storm | 2 | ProjectileAction | 5 | pre:Leaf_Storm hit:Leaf_Storm_Hit | pre:Leaf_Storm proj:Leaf_Storm_Shot_Back hit:Leaf_Storm_Hit |
| 447 | Grass Knot | 2 | OffsetAction | 2 | tile:Grass_Knot_Back,Grass_Knot_Front | tile:Grass_Knot_Back,Grass_Knot_Front |
| 448 | Chatter | 2 | AreaAction | 2 | proj:Chatter | tile:Chatter |
| 449 | Judgment | 2 | AreaAction | 4 | proj:Column_Blue,Column_Green,Column_Purple,Column_Red,Column_Yellow | tile:Column_Blue,Column_Green,Column_Purple,Column_Red,Column_Yellow |
| 451 | Charge Beam | 2 | ProjectileAction | 8 | hit:Charge_Beam_Hit | hit:Charge_Beam_Hit |
| 463 | Magma Storm | 2 | ThrowAction | 3 | tile:Magma_Storm_Back,Magma_Storm_Front | tile:Magma_Storm_Back,Magma_Storm_Front |
| 465 | Seed Flare | 2 | AreaAction | 2 | hit:Vine_Whip_2 | hit:Vine_Whip_2 |
| 481 | Flame Burst | 2 | ProjectileAction | 6 | hit:Ember | hit:Ember |
| 485 | Synchronoise | 2 | AreaAction | 4 | proj:Power_Trick | tile:Power_Trick |
| 486 | Electro Ball | 2 | ProjectileAction | 6 | hit:Charge_Beam_Hit | hit:Charge_Beam_Hit |
| 496 | Round | 2 | AreaAction | 4 | expl:Circle_Thick_Red_Out | expl:Circle_Thick_Red_Out |
| 497 | Echoed Voice | 2 | ProjectileAction | 3 | hit:Circle_Thick_Red_Out | hit:Circle_Thick_Red_Out |
| 499 | Clear Smog | 2 | ProjectileAction | 4 | — | proj:Smoke_White |
| 500 | Stored Power | 2 | AreaAction | 1 | proj:Swift_RSE,Swift_RSE,Swift_RSE,Swift_RSE | pre:Circle_Small_Blue_In |
| 503 | Scald | 2 | ProjectileAction | 2 | proj:Smoke_White hit:Smoke_White | proj:Hydro_Pump_RSE hit:Smoke_White tile:Smoke_White |
| 506 | Hex | 2 | ProjectileAction | 4 | hit:Mean_Look_RSE | hit:Mean_Look_RSE |
| 510 | Incinerate | 2 | ProjectileAction | 3 | tile:Fire_Column_Ranger | tile:Fire_Column_Ranger |
| 517 | Inferno | 2 | OffsetAction | 3 | tile:Fire_Column_Ranger | tile:Fire_Column_Ranger |
| 518 | Water Pledge | 2 | AreaAction | 1 | tile:Water_Column_Ranger | tile:Water_Column_Ranger |
| 519 | Fire Pledge | 2 | AreaAction | 1 | tile:Fire_Column_Ranger | tile:Fire_Column_Ranger |
| 521 | Volt Switch | 2 | AreaAction | 1 | — | pre:Charge_Beam_Hit |
| 524 | Frost Breath | 2 | ProjectileAction | 5 | — | proj:Smoke_White |
| 527 | Electroweb | 2 | AreaAction | 2 | tile:String_Shot_Web | tile:String_Shot_Web |
| 539 | Night Daze | 2 | AreaAction | 4 | proj:Dark_Pulse_Particle,Dark_Pulse_Ranger | tile:Dark_Pulse_Particle,Dark_Pulse_Ranger |
| 542 | Hurricane | 2 | OffsetAction | 2 | proj:Gust | tile:Gust |
| 548 | Secret Sword | 2 | AttackAction | 1 | proj:Slash_Blue_RSE | tile:Slash_Blue_RSE |
| 573 | Freeze-Dry | 2 | OffsetAction | 2 | proj:Ice_Shard_Pieces,Ice_Shard_Pieces,Ice_Shard_Pieces hit:Ice_Ball | pre:Smoke_White hit:Ice_Ball tile:Ice_Shard_Pieces,Ice_Shard_Pieces,Ice_Shard_Pieces |
| 577 | Draining Kiss | 2 | AttackAction | 1 | hit:Absorb | hit:Absorb |
| 585 | Moonblast | 2 | ProjectileAction | 6 | pre:White hit:Flash_Cannon_Sparkle | pre:Moonlight_Moon,White hit:Flash_Cannon_Sparkle |
| 586 | Boomburst | 2 | AreaAction | 2 | proj:Music_Notes_Uproar,Music_Notes_Uproar,Circle_Uproar_Yellow_Out,Circle_Uproar_Red_Out,Stat_Yellow_Ring,Stat_Red_Ring | pre:Circle_Red_Out,Circle_Uproar_Yellow_Out,Circle_Uproar_Red_Out |
| 595 | Mystical Fire | 2 | ProjectileAction | 4 | hit:Burned | pre:Circle_Small_White_In hit:Burned |
| 605 | Dazzling Gleam | 2 | AreaAction | 1 | proj:Thief_Hit_Light,Sparkle_RSE | pre:Mirror_Shot_Glow,Mirror_Shot_Glow |
| 611 | Infestation | 2 | AttackAction | 1 | proj:Attack_Order | tile:Attack_Order |
| 617 | Light of Ruin | 2 | WaveMotionAction | 8 | — | pre:Copycat_Back |
| 691 | Clanging Scales | 2 | AreaAction | 3 | proj:Wave_Circle_Blue | tile:Wave_Circle_Blue |
| 711 | Prismatic Laser | 2 | AreaAction | 4 | proj:Column_Blue,Column_Green,Column_Purple,Column_Red,Column_Yellow | tile:Column_Blue,Column_Green,Column_Purple,Column_Red,Column_Yellow |
| 736 | Glitzy Glow | 2 | ProjectileAction | 8 | — | proj:Aura_Sphere |
| 740 | Sparkly Swirl | 2 | OffsetAction | 4 | proj:Gust_Wind | tile:Gust_Wind |
| 787 | Apple Acid | 2 | ProjectileAction | 3 | proj:Bubbles_Yellow | pre:Mud_Shot_Ball,Mud_Shot_Ball |
| 844 | Infernal Parade | 2 | ProjectileAction | 4 | proj:Grudge_Lights hit:Thief_Hit_Dark | hit:Thief_Hit_Dark tile:Grudge_Lights |
| 888 | Twin Beam | 2 | ProjectileAction | 8 | — | proj:Dragon_Pulse_Particle_Purple |
| 18 | Whirlwind | 3 | AreaAction | 1 | proj:Gust_Wind | tile:Gust_Wind |
| 43 | Leer | 3 | ProjectileAction | 8 | — | pre:Leer |
| 48 | Supersonic | 3 | ProjectileAction | 3 | hit:Circle_Thick_Red_Out | hit:Circle_Thick_Red_Out |
| 50 | Disable | 3 | ProjectileAction | 6 | — | pre:Leer |
| 68 | Counter | 3 | SelfAction | 1 | — | pre:Charge_Up |
| 73 | Leech Seed | 3 | ThrowAction | 3 | hit:Leech_Seed_Sprout | hit:Leech_Seed_Sprout |
| 74 | Growth | 3 | SelfAction | 1 | — | pre:Circle_Small_Green_Out |
| 81 | String Shot | 3 | ProjectileAction | 6 | hit:String_Shot_Web | proj:String_Shot_Ball hit:String_Shot_Web |
| 86 | Thunder Wave | 3 | ProjectileAction | 2 | hit:Spark | proj:Wave_Circle_Yellow hit:Spark |
| 92 | Toxic | 3 | ThrowAction | 2 | tile:Shadow_Force_Back,Shadow_Force_Front | tile:Shadow_Force_Back,Shadow_Force_Front |
| 95 | Hypnosis | 3 | ProjectileAction | 6 | pre:Psychic hit:Circle_Thick_Red_Out | pre:Psychic proj:Wave_Circle_Purple hit:Circle_Thick_Red_Out |
| 96 | Meditate | 3 | SelfAction | 1 | — | pre:Charge_Up |
| 99 | Rage | 3 | SelfAction | 1 | hit:Rage | hit:Rage |
| 100 | Teleport | 3 | SelfAction | 1 | hit:Circle_Red_Out | pre:Charge_Up hit:Circle_Red_Out |
| 105 | Recover | 3 | SelfAction | 1 | — | pre:Circle_Tiny_Yellow |
| 106 | Harden | 3 | SelfAction | 1 | — | pre:Circle_Small_White_In |
| 107 | Minimize | 3 | SelfAction | 1 | — | pre:Circle_Small_Green_In |
| 108 | Smokescreen | 3 | ProjectileAction | 5 | hit:Puff_Black | proj:Puff_Black hit:Puff_Black |
| 109 | Confuse Ray | 3 | ProjectileAction | 6 | hit:Confuse_Ray | hit:Confuse_Ray |
| 110 | Withdraw | 3 | SelfAction | 1 | hit:Withdraw,Withdraw | hit:Withdraw,Withdraw |
| 111 | Defense Curl | 3 | SelfAction | 1 | hit:Defense_Curl | hit:Defense_Curl |
| 114 | Haze | 3 | AreaAction | 5 | hit:Smoke_Black | hit:Smoke_Black |
| 118 | Metronome | 3 | SelfAction | 1 | — | pre:Metronome |
| 119 | Mirror Move | 3 | SelfAction | 1 | hit:Charge_Up | hit:Charge_Up |
| 133 | Amnesia | 3 | SelfAction | 1 | — | pre:Nasty_Plot_Think |
| 134 | Kinesis | 3 | AreaAction | 4 | pre:Psychic | pre:Psychic |
| 135 | Soft-Boiled | 3 | ThrowAction | 4 | expl:Soft_Boiled | expl:Soft_Boiled |
| 137 | Glare | 3 | ProjectileAction | 8 | hit:Scary_Face | pre:Leer hit:Scary_Face |
| 139 | Poison Gas | 3 | ProjectileAction | 3 | hit:Smoke_Purple | proj:Smoke_Purple hit:Smoke_Purple |
| 148 | Flash | 3 | AreaAction | 2 | proj:Sparkle_RSE | tile:Sparkle_RSE |
| 151 | Acid Armor | 3 | SelfAction | 1 | — | pre:Bubbles_Blue |
| 159 | Sharpen | 3 | SelfAction | 1 | hit:Sharpen | hit:Sharpen |
| 160 | Conversion | 3 | SelfAction | 1 | hit:Puff_Green,Puff_Yellow,Puff_Blue,Puff_Red | hit:Puff_Green,Puff_Yellow,Puff_Blue,Puff_Red |
| 164 | Substitute | 3 | ThrowAction | 3 | hit:Puff_Green | hit:Puff_Green |
| 166 | Sketch | 3 | ThrowAction | 3 | hit:Circle_Small_Blue_In | hit:Circle_Small_Blue_In |
| 169 | Spider Web | 3 | AreaAction | 3 | tile:String_Shot_Web | tile:String_Shot_Web |
| 170 | Mind Reader | 3 | SelfAction | 1 | hit:Mean_Look_RSE | hit:Mean_Look_RSE |
| 174 | Curse | 3 | SelfAction | 1 | — | pre:Charge_Up |
| 176 | Conversion 2 | 3 | SelfAction | 1 | hit:Puff_Green,Puff_Yellow,Puff_Blue,Puff_Red | hit:Puff_Green,Puff_Yellow,Puff_Blue,Puff_Red |
| 180 | Spite | 3 | ThrowAction | 3 | hit:Spite | hit:Spite |
| 184 | Scary Face | 3 | AreaAction | 2 | hit:Scary_Face | pre:Charge_Up hit:Scary_Face |
| 186 | Sweet Kiss | 3 | AttackAction | 1 | proj:Sweet_Kiss_Angel hit:Charm | hit:Charm tile:Sweet_Kiss_Angel |
| 187 | Belly Drum | 3 | SelfAction | 1 | — | pre:Belly_Drum |
| 193 | Foresight | 3 | ProjectileAction | 8 | hit:Foresight_Glass | pre:Charge_Up hit:Foresight_Glass |
| 194 | Destiny Bond | 3 | ProjectileAction | 6 | pre:White | pre:White proj:Destiny_Bond |
| 195 | Perish Song | 3 | AreaAction | 2 | proj:Dark_Pulse_Ranger | tile:Dark_Pulse_Ranger |
| 197 | Detect | 3 | SelfAction | 1 | hit:Leer | hit:Leer |
| 199 | Lock-On | 3 | SelfAction | 1 | hit:Leer | hit:Leer |
| 201 | Sandstorm | 3 | SelfAction | 1 | — | pre:Charge_Up |
| 203 | Endure | 3 | SelfAction | 1 | hit:Focus_Energy | pre:Charge_Up hit:Focus_Energy |
| 207 | Swagger | 3 | ThrowAction | 3 | — | pre:Rage |
| 208 | Milk Drink | 3 | AreaAction | 2 | hit:Milk_Drink | hit:Milk_Drink |
| 212 | Mean Look | 3 | ProjectileAction | 8 | hit:Mean_Look | pre:Charge_Up hit:Mean_Look |
| 213 | Attract | 3 | ThrowAction | 3 | hit:Charm | hit:Charm |
| 215 | Heal Bell | 3 | AreaAction | 5 | hit:Circle_Small_Blue_Out | pre:Heal_Bell hit:Circle_Small_Blue_Out |
| 220 | Pain Split | 3 | ThrowAction | 4 | — | pre:Dark_Pulse_Ranger |
| 226 | Baton Pass | 3 | ProjectileAction | 2 | hit:Puff_White | hit:Puff_White |
| 227 | Encore | 3 | ThrowAction | 2 | hit:Encore_Spotlight_Base,Encore_Spotlight_Front | pre:Encore_Clap hit:Encore_Spotlight_Base,Encore_Spotlight_Front |
| 228 | Pursuit | 3 | ThrowAction | 4 | — | pre:Feint_Attack,Captivate_Sparkle |
| 235 | Synthesis | 3 | SelfAction | 1 | hit:Synthesis_Sparkle | hit:Synthesis_Sparkle |
| 236 | Moonlight | 3 | AreaAction | 2 | pre:White | pre:White,Moonlight_Moon |
| 240 | Rain Dance | 3 | SelfAction | 1 | — | pre:Charge_Up |
| 241 | Sunny Day | 3 | SelfAction | 1 | — | pre:Charge_Up |
| 243 | Mirror Coat | 3 | SelfAction | 1 | hit:Screen_RSE_Pink | hit:Screen_RSE_Pink |
| 251 | Beat Up | 3 | SelfAction | 1 | — | pre:Beat_Up |
| 258 | Hail | 3 | SelfAction | 1 | — | pre:Charge_Up |
| 259 | Torment | 3 | ThrowAction | 3 | hit:Puff_Purple | pre:Torment hit:Puff_Purple |
| 260 | Flatter | 3 | ThrowAction | 2 | hit:Flatter_Back,Flatter_Front | hit:Flatter_Back,Flatter_Front |
| 261 | Will-O-Wisp | 3 | ProjectileAction | 6 | proj:Grudge_Lights hit:Will_O_Wisp | hit:Will_O_Wisp tile:Grudge_Lights |
| 262 | Memento | 3 | AreaAction | 2 | — | pre:Spite |
| 267 | Nature Power | 3 | SelfAction | 1 | hit:Charge_Up | hit:Charge_Up |
| 269 | Taunt | 3 | ThrowAction | 4 | hit:Taunt_Veins | pre:Taunt hit:Taunt_Veins |
| 272 | Role Play | 3 | ThrowAction | 4 | hit:Circle_Small_Blue_In | hit:Circle_Small_Blue_In |
| 273 | Wish | 3 | AreaAction | 1 | pre:White proj:Wish hit:Synthesis_Sparkle | pre:White hit:Synthesis_Sparkle tile:Wish |
| 274 | Assist | 3 | SelfAction | 1 | — | pre:Assist |
| 275 | Ingrain | 3 | SelfAction | 1 | hit:Ingrain | hit:Ingrain |
| 278 | Recycle | 3 | AreaAction | 4 | — | pre:Circle_Small_Blue_In |
| 281 | Yawn | 3 | ThrowAction | 3 | — | pre:Circle_Purple_Out,Charge_Up |
| 285 | Skill Swap | 3 | ProjectileAction | 8 | — | pre:Circle_Small_Blue_In |
| 286 | Imprison | 3 | AreaAction | 3 | hit:X_RSE | hit:X_RSE |
| 287 | Refresh | 3 | AreaAction | 1 | pre:Refresh hit:Circle_Small_Blue_Out | pre:Refresh hit:Circle_Small_Blue_Out |
| 288 | Grudge | 3 | SelfAction | 1 | hit:Grudge_Back,Grudge_Front | hit:Grudge_Back,Grudge_Front |
| 289 | Snatch | 3 | SelfAction | 1 | — | pre:Charge_Up |
| 294 | Tail Glow | 3 | SelfAction | 1 | pre:White | pre:White,Circle_Tiny_Yellow |
| 312 | Aromatherapy | 3 | ProjectileAction | 5 | — | pre:Circle_Small_Pink_In proj:Petal_Dance_Front |
| 313 | Fake Tears | 3 | AreaAction | 2 | — | pre:Emote_Sweating |
| 316 | Odor Sleuth | 3 | AreaAction | 4 | hit:Circle_Small_Blue_Out | hit:Circle_Small_Blue_Out |
| 322 | Cosmic Power | 3 | AreaAction | 1 | pre:Cosmic_Power | pre:Cosmic_Power,Flash_Cannon_Sparkle_Gather |
| 334 | Iron Defense | 3 | SelfAction | 1 | — | pre:Defense_Curl,Circle_Small_White_In |
| 339 | Bulk Up | 3 | SelfAction | 1 | hit:Rage | hit:Rage |
| 343 | Covet | 3 | ThrowAction | 3 | — | pre:Charm_Heart |
| 347 | Calm Mind | 3 | SelfAction | 1 | pre:White | pre:White,Circle_Thick_Red_In |
| 349 | Dragon Dance | 3 | SelfAction | 1 | — | pre:Dragon_Dance |
| 355 | Roost | 3 | SelfAction | 1 | hit:Roost_Back,Roost_Front | hit:Roost_Back,Roost_Front |
| 357 | Miracle Eye | 3 | SelfAction | 1 | hit:Miracle_Eye_Glow | pre:Circle_Small_Blue_In hit:Miracle_Eye_Glow |
| 361 | Healing Wish | 3 | AreaAction | 4 | expl:Healing_Wish_Projectile hit:Healing_Wish_Hit | pre:Healing_Wish_Charge expl:Healing_Wish_Projectile hit:Healing_Wish_Hit |
| 366 | Tailwind | 3 | DashAction | 6 | tile:Tailwind | tile:Tailwind |
| 367 | Acupressure | 3 | DashAction | 3 | hit:Acupressure | hit:Acupressure |
| 368 | Metal Burst | 3 | SelfAction | 1 | hit:Metal_Burst_Charge | hit:Metal_Burst_Charge |
| 373 | Embargo | 3 | AreaAction | 3 | hit:Embargo_Front,Embargo_Back | hit:Embargo_Front,Embargo_Back |
| 374 | Fling | 3 | AttackAction | 1 | — | pre:Charge_Up |
| 375 | Psycho Shift | 3 | ThrowAction | 4 | hit:Psycho_Shift_Hit | pre:Psycho_Shift_Charge hit:Psycho_Shift_Hit |
| 379 | Power Trick | 3 | SelfAction | 1 | hit:Power_Trick | hit:Power_Trick |
| 380 | Gastro Acid | 3 | ThrowAction | 3 | hit:Gastro_Acid_Back,Gastro_Acid_Front | hit:Gastro_Acid_Back,Gastro_Acid_Front |
| 381 | Lucky Chant | 3 | AreaAction | 4 | proj:Lucky_Chant_Star_Violet,Lucky_Chant_Star_Violet | pre:Lucky_Chant_Back,Lucky_Chant_Front tile:Lucky_Chant_Star_Violet,Lucky_Chant_Star_Violet |
| 382 | Me First | 3 | ThrowAction | 4 | hit:Me_First_Rings | hit:Me_First_Rings |
| 383 | Copycat | 3 | ThrowAction | 4 | — | pre:Copycat_Back |
| 384 | Power Swap | 3 | ProjectileAction | 6 | — | pre:Circle_Small_Blue_In |
| 385 | Guard Swap | 3 | ProjectileAction | 6 | — | pre:Circle_Small_Blue_In |
| 388 | Worry Seed | 3 | ThrowAction | 4 | hit:Worry_Seed_Hit | hit:Worry_Seed_Hit |
| 391 | Heart Swap | 3 | ThrowAction | 4 | hit:Heart_Swap_Hit | hit:Heart_Swap_Hit |
| 393 | Magnet Rise | 3 | AreaAction | 1 | proj:Magnet_Rise_Line | tile:Magnet_Rise_Line |
| 397 | Rock Polish | 3 | SelfAction | 1 | hit:Rock_Polish | hit:Rock_Polish |
| 415 | Switcheroo | 3 | ProjectileAction | 8 | hit:Circle_Small_Blue_Out | pre:Charge_Up hit:Circle_Small_Blue_Out |
| 417 | Nasty Plot | 3 | SelfAction | 1 | — | pre:Nasty_Plot |
| 432 | Defog | 3 | AreaAction | 5 | proj:Gust_Wind | tile:Gust_Wind |
| 433 | Trick Room | 3 | SelfAction | 1 | — | pre:Charge_Up |
| 445 | Captivate | 3 | ThrowAction | 2 | — | pre:Captivate |
| 446 | Stealth Rock | 3 | ThrowAction | 3 | expl:Stealth_Rock_Back,Stealth_Rock_Front | expl:Stealth_Rock_Back,Stealth_Rock_Front |
| 461 | Lunar Dance | 3 | AreaAction | 5 | pre:White | pre:White,Lunar_Dance_Moon |
| 464 | Dark Void | 3 | AreaAction | 5 | hit:Dark_Void_Back,Dark_Void_Front tile:Dark_Pulse_Ranger | hit:Dark_Void_Back,Dark_Void_Front tile:Dark_Pulse_Ranger |
| 468 | Hone Claws | 3 | SelfAction | 1 | — | pre:False_Swipe |
| 470 | Guard Split | 3 | ThrowAction | 2 | hit:Power_Trick | hit:Power_Trick |
| 471 | Power Split | 3 | ThrowAction | 2 | hit:Power_Trick | hit:Power_Trick |
| 472 | Wonder Room | 3 | SelfAction | 1 | — | pre:Charge_Up |
| 477 | Telekinesis | 3 | ThrowAction | 3 | — | pre:Leer |
| 478 | Magic Room | 3 | SelfAction | 1 | — | pre:Charge_Up |
| 483 | Quiver Dance | 3 | SelfAction | 1 | — | pre:Synthesis_Sparkle |
| 487 | Soak | 3 | ThrowAction | 3 | tile:Cleanse_Blue | pre:Charge_Up tile:Cleanse_Blue |
| 489 | Coil | 3 | SelfAction | 1 | — | pre:Wrap_White_Back,Wrap_White_Front |
| 493 | Simple Beam | 3 | ProjectileAction | 8 | — | proj:Wave_Circle_White |
| 494 | Entrainment | 3 | ThrowAction | 4 | hit:Emote_Glowing | hit:Emote_Glowing |
| 504 | Shell Smash | 3 | SelfAction | 1 | hit:Rock_Smash_Front | pre:Withdraw,Withdraw hit:Rock_Smash_Front |
| 505 | Heal Pulse | 3 | ProjectileAction | 4 | — | proj:Wave_Circle_Pink |
| 511 | Quash | 3 | AreaAction | 3 | hit:Force_Palm_Hand | pre:Charge_Up hit:Force_Palm_Hand |
| 516 | Bestow | 3 | ThrowAction | 3 | hit:Circle_Small_Blue_Out | pre:Circle_Small_Blue_In hit:Circle_Small_Blue_Out |
| 562 | Belch | 3 | SelfAction | 1 | — | pre:Charge_Up |
| 563 | Rototiller | 3 | DashAction | 4 | proj:Hammer_Arm_Smoke | tile:Hammer_Arm_Smoke |
| 564 | Sticky Web | 3 | ProjectileAction | 2 | hit:String_Shot_Web | proj:String_Shot_Ball hit:String_Shot_Web |
| 567 | Trick-or-Treat | 3 | AttackAction | 1 | pre:White hit:Spite | pre:White,Spite hit:Spite |
| 578 | Crafty Shield | 3 | AreaAction | 4 | hit:Protect_Pink | hit:Protect_Pink |
| 579 | Flower Shield | 3 | AreaAction | 4 | pre:Petal_Blizzard | pre:Petal_Blizzard |
| 580 | Grassy Terrain | 3 | SelfAction | 1 | — | pre:Charge_Up |
| 581 | Misty Terrain | 3 | SelfAction | 1 | — | pre:Charge_Up |
| 587 | Fairy Lock | 3 | AreaAction | 3 | hit:Embargo_Yellow_Front,Embargo_Yellow_Back | hit:Embargo_Yellow_Front,Embargo_Yellow_Back |
| 590 | Confide | 3 | AttackAction | 1 | — | pre:Torment |
| 597 | Aromatic Mist | 3 | ProjectileAction | 4 | proj:Smoke_Pink | tile:Smoke_Pink |
| 598 | Eerie Impulse | 3 | ProjectileAction | 4 | hit:Charge_Beam_Charge | hit:Charge_Beam_Charge |
| 602 | Magnetic Flux | 3 | AreaAction | 3 | proj:Charge_Beam_Charge,Spark hit:Charge_Beam_Start | hit:Charge_Beam_Start tile:Charge_Beam_Charge,Spark |
| 604 | Electric Terrain | 3 | SelfAction | 1 | — | pre:Charge_Up |
| 608 | Baby-Doll Eyes | 3 | ProjectileAction | 8 | — | pre:Leer |
| 666 | Floral Healing | 3 | OffsetAction | 1 | proj:Petal_Dance_Flower_Pink,Petal_Dance_Flower_Yellow,Natural_Gift_Sparkle | pre:Grass_Knot_Grass_Back,Grass_Knot_Grass_Front |
| 678 | Psychic Terrain | 3 | SelfAction | 1 | — | pre:Charge_Up |
| 683 | Speed Swap | 3 | ProjectileAction | 6 | — | pre:Circle_Small_Green_In |
| 694 | Aurora Veil | 3 | AreaAction | 2 | proj:Column_Blue,Column_Green,Column_Purple,Column_Red,Column_Yellow | pre:Circle_Small_Blue_In tile:Column_Blue,Column_Green,Column_Purple,Column_Red,Column_Yellow |
| 715 | Tearful Look | 3 | ProjectileAction | 8 | — | pre:Emote_Sweating,Leer |
| 756 | Court Change | 3 | AreaAction | 5 | hit:Puff_White | hit:Puff_White |
| 777 | Decorate | 3 | ThrowAction | 3 | hit:Flatter_Back,Flatter_Front | hit:Flatter_Back,Flatter_Front |
| 837 | Victory Dance | 3 | SelfAction | 1 | hit:Charge_Up | hit:Charge_Up |

## ⚪ NADA VFX em nenhum dos dois (132)

| ID | Nome | Cat | Hitbox | Range | ROM | OURS |
|---|---|---|---|---|---|---|
| 0 | Attack | 1 | AttackAction | 1 | — | — |
| 1 | Pound | 1 | AttackAction | 1 | — | — |
| 6 | Pay Day | 1 | ProjectileAction | 4 | — | — |
| 15 | Cut | 1 | AttackAction | 1 | — | — |
| 21 | Slam | 1 | AttackAction | 1 | — | — |
| 29 | Headbutt | 1 | DashAction | 2 | — | — |
| 30 | Horn Attack | 1 | DashAction | 2 | — | — |
| 31 | Fury Attack | 1 | DashAction | 2 | — | — |
| 32 | Horn Drill | 1 | DashAction | 2 | — | — |
| 33 | Tackle | 1 | DashAction | 2 | — | — |
| 34 | Body Slam | 1 | AttackAction | 1 | — | — |
| 36 | Take Down | 1 | DashAction | 4 | — | — |
| 41 | Twineedle | 1 | DashAction | 3 | — | — |
| 42 | Pin Missile | 1 | ProjectileAction | 3 | — | — |
| 64 | Peck | 1 | AttackAction | 1 | — | — |
| 65 | Drill Peck | 1 | DashAction | 3 | — | — |
| 69 | Seismic Toss | 1 | AttackAction | 1 | — | — |
| 98 | Quick Attack | 1 | DashAction | 3 | — | — |
| 117 | Bide | 1 | AttackAction | 1 | — | — |
| 120 | Self-Destruct | 1 | SelfAction | 1 | — | — |
| 121 | Egg Bomb | 1 | ThrowAction | 3 | — | — |
| 131 | Spike Cannon | 1 | ProjectileAction | 6 | — | — |
| 140 | Barrage | 1 | ThrowAction | 3 | — | — |
| 153 | Explosion | 1 | SelfAction | 1 | — | — |
| 163 | Slash | 1 | AttackAction | 1 | — | — |
| 165 | Struggle | 1 | AttackAction | 1 | — | — |
| 217 | Present | 1 | ThrowAction | 3 | — | — |
| 222 | Magnitude | 1 | AreaAction | 4 | — | — |
| 229 | Rapid Spin | 1 | AttackAction | 1 | — | — |
| 233 | Vital Throw | 1 | AttackAction | 1 | — | — |
| 245 | Extreme Speed | 1 | DashAction | 6 | — | — |
| 280 | Brick Break | 1 | AttackAction | 1 | — | — |
| 290 | Secret Power | 1 | AttackAction | 1 | — | — |
| 340 | Bounce | 1 | DashAction | 4 | — | — |
| 350 | Rock Blast | 1 | ProjectileAction | 4 | — | — |
| 402 | Seed Bomb | 1 | ThrowAction | 3 | — | — |
| 467 | Shadow Force | 1 | DashAction | 4 | — | — |
| 480 | Storm Throw | 1 | AttackAction | 1 | — | — |
| 507 | Sky Drop | 1 | AttackAction | 1 | — | — |
| 509 | Circle Throw | 1 | AttackAction | 1 | — | — |
| 512 | Acrobatics | 1 | DashAction | 3 | — | — |
| 514 | Retaliate | 1 | AttackAction | 1 | — | — |
| 523 | Bulldoze | 1 | AreaAction | 1 | — | — |
| 525 | Dragon Tail | 1 | AttackAction | 1 | — | — |
| 529 | Drill Run | 1 | DashAction | 3 | — | — |
| 530 | Dual Chop | 1 | AttackAction | 1 | — | — |
| 531 | Heart Stamp | 1 | AttackAction | 1 | — | — |
| 532 | Horn Leech | 1 | DashAction | 2 | — | — |
| 541 | Tail Slap | 1 | AttackAction | 1 | — | — |
| 565 | Fell Stinger | 1 | DashAction | 2 | — | — |
| 572 | Petal Blizzard | 1 | AreaAction | 4 | — | — |
| 610 | Hold Back | 1 | AttackAction | 1 | — | — |
| 806 | Skitter Smack | 1 | AttackAction | 1 | — | — |
| 860 | Population Bomb | 1 | DashAction | 1 | — | — |
| 866 | Mortal Spin | 1 | AttackAction | 1 | — | — |
| 884 | Pounce | 1 | DashAction | 3 | — | — |
| 887 | Hyper Drill | 1 | DashAction | 3 | — | — |
| 16 | Gust | 2 | AreaAction | 1 | — | — |
| 63 | Hyper Beam | 2 | WaveMotionAction | 8 | — | — |
| 76 | Solar Beam | 2 | WaveMotionAction | 8 | — | — |
| 177 | Aeroblast | 2 | ProjectileAction | 8 | — | — |
| 181 | Powder Snow | 2 | AreaAction | 4 | — | — |
| 188 | Sludge Bomb | 2 | ThrowAction | 3 | — | — |
| 190 | Octazooka | 2 | ProjectileAction | 6 | — | — |
| 247 | Shadow Ball | 2 | ProjectileAction | 6 | — | — |
| 255 | Spit Up | 2 | AttackAction | 1 | — | — |
| 295 | Luster Purge | 2 | AreaAction | 2 | — | — |
| 296 | Mist Ball | 2 | ProjectileAction | 6 | — | — |
| 311 | Weather Ball | 2 | ThrowAction | 3 | — | — |
| 318 | Silver Wind | 2 | AreaAction | 4 | — | — |
| 396 | Aura Sphere | 2 | ProjectileAction | 6 | — | — |
| 459 | Roar of Time | 2 | WaveMotionAction | 8 | — | — |
| 460 | Spacial Rend | 2 | AreaAction | 5 | — | — |
| 466 | Ominous Wind | 2 | AreaAction | 4 | — | — |
| 491 | Acid Spray | 2 | ThrowAction | 3 | — | — |
| 515 | Final Gambit | 2 | DashAction | 2 | — | — |
| 540 | Psystrike | 2 | AreaAction | 2 | — | — |
| 549 | Glaciate | 2 | AreaAction | 4 | — | — |
| 574 | Disarming Voice | 2 | ProjectileAction | 3 | — | — |
| 734 | Buzzy Buzz | 2 | AreaAction | 3 | — | — |
| 739 | Freezy Frost | 2 | AreaAction | 4 | — | — |
| 14 | Swords Dance | 3 | SelfAction | 1 | — | — |
| 39 | Tail Whip | 3 | AreaAction | 1 | — | — |
| 45 | Growl | 3 | AreaAction | 4 | — | — |
| 46 | Roar | 3 | AreaAction | 2 | — | — |
| 97 | Agility | 3 | AreaAction | 3 | — | — |
| 102 | Mimic | 3 | ThrowAction | 4 | — | — |
| 103 | Screech | 3 | ProjectileAction | 4 | — | — |
| 104 | Double Team | 3 | SelfAction | 1 | — | — |
| 112 | Barrier | 3 | AreaAction | 1 | — | — |
| 113 | Light Screen | 3 | AreaAction | 1 | — | — |
| 115 | Reflect | 3 | AreaAction | 1 | — | — |
| 116 | Focus Energy | 3 | SelfAction | 1 | — | — |
| 144 | Transform | 3 | ThrowAction | 2 | — | — |
| 150 | Splash | 3 | SelfAction | 1 | — | — |
| 156 | Rest | 3 | SelfAction | 1 | — | — |
| 182 | Protect | 3 | SelfAction | 1 | — | — |
| 204 | Charm | 3 | AttackAction | 1 | — | — |
| 214 | Sleep Talk | 3 | SelfAction | 1 | — | — |
| 219 | Safeguard | 3 | AreaAction | 2 | — | — |
| 244 | Psych Up | 3 | ThrowAction | 4 | — | — |
| 254 | Stockpile | 3 | SelfAction | 1 | — | — |
| 256 | Swallow | 3 | SelfAction | 1 | — | — |
| 266 | Follow Me | 3 | SelfAction | 1 | — | — |
| 268 | Charge | 3 | SelfAction | 1 | — | — |
| 270 | Helping Hand | 3 | AreaAction | 3 | — | — |
| 271 | Trick | 3 | ProjectileAction | 8 | — | — |
| 277 | Magic Coat | 3 | AreaAction | 1 | — | — |
| 293 | Camouflage | 3 | SelfAction | 1 | — | — |
| 298 | Teeter Dance | 3 | AreaAction | 3 | — | — |
| 303 | Slack Off | 3 | SelfAction | 1 | — | — |
| 319 | Metal Sound | 3 | ProjectileAction | 4 | — | — |
| 320 | Grass Whistle | 3 | ProjectileAction | 4 | — | — |
| 321 | Tickle | 3 | AttackAction | 1 | — | — |
| 336 | Howl | 3 | AreaAction | 3 | — | — |
| 356 | Gravity | 3 | SelfAction | 1 | — | — |
| 392 | Aqua Ring | 3 | AreaAction | 1 | — | — |
| 469 | Wide Guard | 3 | AreaAction | 2 | — | — |
| 475 | Autotomize | 3 | SelfAction | 1 | — | — |
| 495 | After You | 3 | AttackAction | 1 | — | — |
| 501 | Quick Guard | 3 | AreaAction | 2 | — | — |
| 502 | Ally Switch | 3 | AreaAction | 5 | — | — |
| 508 | Shift Gear | 3 | SelfAction | 1 | — | — |
| 513 | Reflect Type | 3 | ThrowAction | 4 | — | — |
| 526 | Work Up | 3 | SelfAction | 1 | — | — |
| 538 | Cotton Guard | 3 | SelfAction | 1 | — | — |
| 568 | Noble Roar | 3 | AreaAction | 4 | — | — |
| 571 | Forest's Curse | 3 | WaveMotionAction | 5 | — | — |
| 575 | Parting Shot | 3 | AreaAction | 4 | — | — |
| 588 | King's Shield | 3 | SelfAction | 1 | — | — |
| 589 | Play Nice | 3 | ThrowAction | 4 | — | — |
| 842 | Shelter | 3 | SelfAction | 1 | — | — |
