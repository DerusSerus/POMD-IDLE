# Relatório — Lado da sprite por seção (PMDO) x POMD IDLE

## Como o PMDO decide o lado da sprite

1. Pose do caster (CharAnimData / ActionType / CharAnimProcess) → sempre no CASTER.
2. PreActions (DUN_*) → no caster, com delay.
3. ActionFX → no caster, durante a ação.
4. StreamEmitter / Beams → viaja do caster ao alvo (a ponte entre os dois).
5. TileEmitter → no tile de destino (alvo).
6. HitFX.Emitter → no ALVO (ou no caster em skills de self), no acerto.
7. UseDest no emissor: false/omitido → caster; true → alvo.
8. Quem é o alvo (aliado vs inimigo): TargetAlignments do golpe (1=self, 2=aliados, 4=inimigos, 6=ambos) + a mira (WASD/ALT).

## Repartição das 643 skills

| Categoria | Quantidade |
|---|---|
| AMBAS (caster + alvo) | 68 |
| Só caster | 454 |
| Só alvo | 42 |
| Nenhuma (só pose/som) | 79 |

## Skills com AMBOS os lados (sprite no caster E no alvo) — 68

| ID | Nome | Alinhamento | Caster | Alvo |
|---|---|---|---|---|
| 51 | Acid | 4 | Bubbles_Green:stre; Bubbles_Green:stre; Bubbles_Green:stre; Bubbles_Green:stre | Bubbles_Green:hitF |
| 314 | Air Cutter | 4 | Sonic_Boom:stre | Razor_Wind:hitF; Grass_Clear:onHi |
| 403 | Air Slash | 4 | — | Air_Slash_Slash:tile; Air_Slash_Particle:hitF; Air_Slash_Particle:hitF; Grass_Clear:onHi |
| 59 | Blizzard | 4 | Blizzard:acti | Ice_Pieces:hitF; Ice_Pieces:hitF; Ice_Pieces:hitF |
| 335 | Block | 4 | Charge_Up:preA | X_RSE:hitF |
| 61 | Bubble Beam | 4 | Wind_Bubbles:stre | Bubbles_Blue:hitF |
| 93 | Confusion | 4 | Charge_Up:preA | Circle_Thick_Red_Out:tile |
| 178 | Cotton Spore | 4 | Spore:hitb; Spore:hitb | Spore:hitF |
| 464 | Dark Void | 4 | — | Dark_Pulse_Ranger:tile; Dark_Void_Back:hitF; Dark_Void_Front:hitF |
| 353 | Doom Desire | 4 | Leer:preA; White:intr | Encore_Spotlight_Base:hitF; Encore_Spotlight_Front:hitF |
| 434 | Draco Meteor | 4 | Charge_Up:preA; Draco_Meteor_Streaks:preA | Draco_Meteor_Explosion:expl; Draco_Meteor:expl; Grass_Clear:onHi |
| 406 | Dragon Pulse | 6 | Circle_Purple_Out:intr | Dragon_Pulse_Particle_Purple:hitF |
| 223 | Dynamic Punch | 4 | Print_Fist:hitb | Blast_Seed:expl |
| 121 | Egg Bomb | 4 | — | Blast_Seed:expl; Grass_Clear:onHi |
| 227 | Encore | 4 | Encore_Clap:preA | Encore_Spotlight_Base:hitF; Encore_Spotlight_Front:hitF |
| 283 | Endeavor | 4 | Emote_Sweating:preA | Feint_Hit:hitF |
| 203 | Endure | 1 | Charge_Up:preA | Focus_Energy:hitF |
| 153 | Explosion | 1 | Grass_Clear:befo | Explosion:expl; Grass_Clear:onHi |
| 83 | Fire Spin | 4 | — | Fire_Spin_Back:tile; Fire_Spin_Front:tile; Grass_Clear:onHi |
| 481 | Flame Burst | 6 | — | Burned:expl; Ember:hitF; Grass_Clear:onHi |
| 488 | Flame Charge | 6 | Flame_Wheel:preA | Blast_Burn:tile; Lava_Plume_Fire:hitF; Lava_Plume_Fire:hitF; Lava_Plume_Fire:hitF; Grass_Clear:onHi |
| 394 | Flare Blitz | 6 | Flare_Blitz_Charge_Back:preA; Flare_Blitz_Charge_Front:preA | Flare_Blitz_Hit_Back:hitF; Flare_Blitz_Hit_Front:hitF; Grass_Clear:onHi |
| 870 | Flower Trick | 4 | White:preA; Encore_Spotlight_Base:preA; Encore_Spotlight_Front:preA; Leer:acti | Flower_Trick_Bomb:expl; Puff_Green:expl; Razor_Leaf_Charge:hitF |
| 893 | Gigaton Hammer | 4 | Charge_Up:preA; Gigaton_Hammer_PMDO:hitb | Dig:expl; Earthquake_Ranger:expl |
| 385 | Guard Swap | 6 | Circle_Small_Blue_In:preA; Guard_Swap:intr; Circle_Small_Blue_Out:intr | Circle_Small_Blue_Out:intr |
| 457 | Head Smash | 6 | — | Head_Smash_Back:hitF; Head_Smash_Front:hitF; Wall_Break:onHi |
| 361 | Healing Wish | 2 | Healing_Wish_Charge:preA; Healing_Wish_Projectile:acti | Healing_Wish_Projectile:expl; Healing_Wish_Hit:hitF |
| 56 | Hydro Pump | 6 | Hydro_Pump_RSE:stre | Hydro_Cannon:hitF; Puff_Brown:onHi |
| 95 | Hypnosis | 4 | Psychic:preA; Wave_Circle_Purple:stre | Circle_Thick_Red_Out:hitF |
| 58 | Ice Beam | 6 | Power_Gem_Shot:stre | Ice_Pieces:hitF; Ice_Pieces:hitF; Ice_Pieces:hitF |
| 8 | Ice Punch | 4 | Print_Fist:hitb | Ice_Pieces:hitF; Ice_Pieces:hitF; Ice_Pieces:hitF |
| 857 | Jet Punch | 4 | Hydro_Cannon:hitb | Print_Fist:hitF; Hydro_Cannon:hitF; Wall_Break:onHi |
| 536 | Leaf Tornado | 4 | Gust_Green:acti | Leaf_Storm_Shot_Front:tile; Leaf_Storm_Shot_Back:tile |
| 443 | Magnet Bomb | 4 | Circle_Small_Blue_In:preA | Blast_Seed:expl |
| 309 | Meteor Mash | 4 | — | Meteor_Mash_Star:tile; Focus_Blast_Hit:hitF |
| 382 | Me First | 4 | Me_First_Gather:intr | Me_First_Rings:hitF |
| 341 | Mud Shot | 4 | Circle_Small_White_In:preA; Mud_Shot_Ball:stre | Mud_Shot_Ball:hitF |
| 200 | Outrage | 4 | Rage:preA | Blast_Burn:expl |
| 220 | Pain Split | 4 | Dark_Pulse_Ranger:preA; Circle_Small_Green_Out:intr | Circle_Small_Green_In:intr |
| 583 | Play Rough | 4 | Smoke_White:hitb | Emote_Shock:tile; Lucky_Chant_Star_Yellow:tile |
| 305 | Poison Fang | 4 | Fangs_Purple:hitb | Bubbles_Purple:hitF |
| 384 | Power Swap | 6 | Circle_Small_Blue_In:preA; Power_Swap:intr; Circle_Small_Blue_Out:intr | Circle_Small_Blue_Out:intr |
| 438 | Power Whip | 4 | Power_Whip_Whip:hitb | Power_Whip_Hit_Back:hitF; Power_Whip_Hit_Front:hitF |
| 94 | Psychic | 4 | Psychic:preA | Circle_Thick_Red_Out:tile |
| 354 | Psycho Boost | 4 | Psychic:preA | Giga_Impact_Back:expl; Giga_Impact_Front:expl |
| 473 | Psyshock | 4 | Magnet_Bomb:intr | Circle_Small_Purple_Out:tile |
| 157 | Rock Slide | 4 | — | Rock_Slide_Back:tile; Rock_Slide_Front:tile; Puff_Brown:onHi |
| 317 | Rock Tomb | 4 | — | Rock_Tomb_Back:tile; Rock_Tomb_Front:tile; Puff_Brown:onHi |
| 272 | Role Play | 6 | — | Circle_Small_Blue_Out:intr; Circle_Small_Blue_In:hitF |
| 205 | Rollout | 6 | Hammer_Arm_Smoke:hitb | Mud_Shot_Ball_Small:tile; Rock_Smash:hitF |
| 503 | Scald | 4 | Smoke_White:hitb; Hydro_Pump_RSE:stre | Smoke_White:hitF |
| 120 | Self-Destruct | 1 | Grass_Clear:befo | Explosion:expl; Grass_Clear:onHi |
| 166 | Sketch | 6 | Sketch:intr | Circle_Small_Blue_In:hitF |
| 285 | Skill Swap | 6 | Circle_Small_Blue_In:preA; Confuse_Ray:intr; Circle_Small_Blue_Out:intr | Circle_Small_Blue_Out:intr |
| 482 | Sludge Wave | 4 | Bubbles_Purple:hitb | Bubbles_Purple:expl |
| 664 | Sparkling Aria | 6 | Bubble_Pop_Blue:hitb; Circle_Blue_Out:befo | Circle_Blue_Out:hitF |
| 683 | Speed Swap | 6 | Circle_Small_Green_In:preA; Skill_Swap_RSE:intr; Circle_Small_Green_Out:intr | Circle_Small_Green_Out:intr |
| 662 | Spirit Shackle | 4 | Psycho_Cut_Hole:preA; Dragon_Pulse_Ball:preA; Dragon_Pulse_Particle_Purple:hitb; Arrow_Shot:stre | Grudge_Lights:hitF |
| 830 | Stone Axe | 4 | Wide_Slash_Brown:acti | Rock_Climb_Piece:tile; Grass_Clear:onHi |
| 57 | Surf | 6 | — | Water_Column_Ranger:tile; Hydro_Cannon:hitF; Puff_Brown:onHi |
| 129 | Swift | 4 | Swift_RSE:hitb; Swift_RSE:hitb; Swift_RSE:hitb; Swift_RSE:hitb | Swift_RSE:hitF; Swift_RSE:hitF; Swift_RSE:hitF |
| 415 | Switcheroo | 6 | Charge_Up:preA | Circle_Small_Blue_Out:intr; Circle_Small_Blue_Out:hitF |
| 885 | Trailblaze | 6 | Charge_Up:preA | Leaf_Storm_Hit:hitF; Leaf_Storm_Hit:hitF; Leaf_Storm_Hit:hitF; Grass_Clear:onHi |
| 271 | Trick | 6 | Circle_Small_Green_Out:intr | Circle_Small_Green_In:intr |
| 599 | Venom Drench | 4 | Gunk_Shot_Hit_Particle:hitb; Gunk_Shot_Particle:hitb | Dark_Pulse_Particle:hitF |
| 474 | Venoshock | 4 | — | Assurance_Hit:tile; Poison_Jab:hitF |
| 55 | Water Gun | 4 | Hydro_Pump_RSE:stre | Hydro_Cannon:hitF |
| 273 | Wish | 3 | White:preA; Wish:hitb | Synthesis_Sparkle:hitF |

## Skills só CASTER

| ID | Nome | Alinhamento |
|---|---|---|
| 709 | Accelerock | 4 |
| 151 | Acid Armor | 1 |
| 367 | Acupressure | 2 |
| 332 | Aerial Ace | 4 |
| 177 | Aeroblast | 6 |
| 133 | Amnesia | 1 |
| 787 | Apple Acid | 6 |
| 895 | Aqua Cutter | 4 |
| 453 | Aqua Jet | 4 |
| 392 | Aqua Ring | 3 |
| 401 | Aqua Tail | 4 |
| 292 | Arm Thrust | 6 |
| 312 | Aromatherapy | 2 |
| 597 | Aromatic Mist | 2 |
| 274 | Assist | 1 |
| 372 | Assurance | 4 |
| 310 | Astonish | 4 |
| 454 | Attack Order | 4 |
| 213 | Attract | 4 |
| 396 | Aura Sphere | 4 |
| 62 | Aurora Beam | 4 |
| 694 | Aurora Veil | 3 |
| 853 | Axe Kick | 4 |
| 608 | Baby-Doll Eyes | 4 |
| 112 | Barrier | 3 |
| 226 | Baton Pass | 6 |
| 251 | Beat Up | 1 |
| 562 | Belch | 1 |
| 187 | Belly Drum | 1 |
| 516 | Bestow | 4 |
| 20 | Bind | 4 |
| 44 | Bite | 4 |
| 841 | Bitter Malice | 4 |
| 307 | Blast Burn | 4 |
| 299 | Blaze Kick | 4 |
| 155 | Bonemerang | 4 |
| 125 | Bone Club | 4 |
| 198 | Bone Rush | 4 |
| 586 | Boomburst | 4 |
| 413 | Brave Bird | 6 |
| 280 | Brick Break | 4 |
| 362 | Brine | 4 |
| 693 | Brutal Swing | 6 |
| 145 | Bubble | 4 |
| 450 | Bug Bite | 4 |
| 405 | Bug Buzz | 4 |
| 339 | Bulk Up | 1 |
| 523 | Bulldoze | 4 |
| 418 | Bullet Punch | 4 |
| 331 | Bullet Seed | 6 |
| 347 | Calm Mind | 1 |
| 445 | Captivate | 4 |
| 845 | Ceaseless Edge | 6 |
| 268 | Charge | 1 |
| 451 | Charge Beam | 6 |
| 204 | Charm | 4 |
| 448 | Chatter | 4 |
| 498 | Chip Away | 4 |
| 128 | Clamp | 4 |
| 691 | Clanging Scales | 4 |
| 499 | Clear Smog | 4 |
| 370 | Close Combat | 4 |
| 489 | Coil | 1 |
| 4 | Comet Punch | 4 |
| 590 | Confide | 4 |
| 132 | Constrict | 4 |
| 383 | Copycat | 6 |
| 322 | Cosmic Power | 3 |
| 68 | Counter | 1 |
| 343 | Covet | 4 |
| 152 | Crabhammer | 4 |
| 578 | Crafty Shield | 3 |
| 238 | Cross Chop | 4 |
| 440 | Cross Poison | 4 |
| 242 | Crunch | 4 |
| 306 | Crush Claw | 4 |
| 462 | Crush Grip | 4 |
| 174 | Curse | 1 |
| 15 | Cut | 4 |
| 399 | Dark Pulse | 4 |
| 605 | Dazzling Gleam | 4 |
| 455 | Defend Order | 3 |
| 111 | Defense Curl | 1 |
| 432 | Defog | 4 |
| 194 | Destiny Bond | 4 |
| 197 | Detect | 1 |
| 591 | Diamond Storm | 4 |
| 91 | Dig | 4 |
| 50 | Disable | 4 |
| 435 | Discharge | 4 |
| 291 | Dive | 4 |
| 146 | Dizzy Punch | 4 |
| 38 | Double-Edge | 6 |
| 458 | Double Hit | 4 |
| 24 | Double Kick | 4 |
| 3 | Double Slap | 4 |
| 225 | Dragon Breath | 6 |
| 337 | Dragon Claw | 4 |
| 349 | Dragon Dance | 1 |
| 82 | Dragon Rage | 6 |
| 577 | Draining Kiss | 4 |
| 409 | Drain Punch | 4 |
| 138 | Dream Eater | 4 |
| 529 | Drill Run | 6 |
| 530 | Dual Chop | 4 |
| 89 | Earthquake | 6 |
| 598 | Eerie Impulse | 4 |
| 604 | Electric Terrain | 1 |
| 527 | Electroweb | 4 |
| 486 | Electro Ball | 4 |
| 52 | Ember | 4 |
| 412 | Energy Ball | 6 |
| 494 | Entrainment | 6 |
| 284 | Eruption | 4 |
| 326 | Extrasensory | 4 |
| 245 | Extreme Speed | 4 |
| 263 | Façade | 4 |
| 584 | Fairy Wind | 4 |
| 252 | Fake Out | 6 |
| 313 | Fake Tears | 4 |
| 206 | False Swipe | 4 |
| 297 | Feather Dance | 4 |
| 364 | Feint | 4 |
| 185 | Feint Attack | 4 |
| 552 | Fiery Dance | 4 |
| 126 | Fire Blast | 4 |
| 424 | Fire Fang | 4 |
| 519 | Fire Pledge | 4 |
| 7 | Fire Punch | 4 |
| 660 | First Impression | 6 |
| 90 | Fissure | 6 |
| 175 | Flail | 4 |
| 53 | Flamethrower | 6 |
| 172 | Flame Wheel | 4 |
| 148 | Flash | 4 |
| 430 | Flash Cannon | 6 |
| 374 | Fling | 6 |
| 812 | Flip Turn | 4 |
| 666 | Floral Healing | 3 |
| 579 | Flower Shield | 3 |
| 19 | Fly | 4 |
| 560 | Flying Press | 4 |
| 411 | Focus Blast | 6 |
| 264 | Focus Punch | 4 |
| 266 | Follow Me | 1 |
| 395 | Force Palm | 4 |
| 193 | Foresight | 4 |
| 492 | Foul Play | 4 |
| 573 | Freeze-Dry | 4 |
| 739 | Freezy Frost | 7 |
| 338 | Frenzy Plant | 4 |
| 524 | Frost Breath | 6 |
| 218 | Frustration | 4 |
| 210 | Fury Cutter | 4 |
| 154 | Fury Swipes | 4 |
| 137 | Glare | 4 |
| 736 | Glitzy Glow | 4 |
| 580 | Grassy Terrain | 1 |
| 356 | Gravity | 1 |
| 788 | Grav Apple | 4 |
| 45 | Growl | 4 |
| 74 | Growth | 1 |
| 470 | Guard Split | 6 |
| 12 | Guillotine | 4 |
| 16 | Gust | 4 |
| 360 | Gyro Ball | 4 |
| 258 | Hail | 1 |
| 359 | Hammer Arm | 4 |
| 106 | Harden | 1 |
| 114 | Haze | 7 |
| 215 | Heal Bell | 7 |
| 377 | Heal Block | 4 |
| 456 | Heal Order | 3 |
| 505 | Heal Pulse | 6 |
| 391 | Heart Swap | 6 |
| 535 | Heat Crash | 4 |
| 257 | Heat Wave | 4 |
| 484 | Heavy Slam | 4 |
| 270 | Helping Hand | 2 |
| 506 | Hex | 4 |
| 237 | Hidden Power | 4 |
| 468 | Hone Claws | 1 |
| 32 | Horn Drill | 6 |
| 336 | Howl | 3 |
| 542 | Hurricane | 4 |
| 308 | Hydro Cannon | 6 |
| 63 | Hyper Beam | 6 |
| 887 | Hyper Drill | 6 |
| 158 | Hyper Fang | 4 |
| 304 | Hyper Voice | 6 |
| 301 | Ice Ball | 6 |
| 423 | Ice Fang | 4 |
| 420 | Ice Shard | 4 |
| 333 | Icicle Spear | 4 |
| 196 | Icy Wind | 4 |
| 286 | Imprison | 4 |
| 510 | Incinerate | 4 |
| 844 | Infernal Parade | 6 |
| 517 | Inferno | 6 |
| 611 | Infestation | 4 |
| 275 | Ingrain | 1 |
| 569 | Ion Deluge | 6 |
| 334 | Iron Defense | 1 |
| 442 | Iron Head | 4 |
| 231 | Iron Tail | 4 |
| 449 | Judgment | 4 |
| 26 | Jump Kick | 6 |
| 134 | Kinesis | 4 |
| 588 | King's Shield | 1 |
| 282 | Knock Off | 4 |
| 869 | Kowtow Cleave | 4 |
| 387 | Last Resort | 4 |
| 436 | Lava Plume | 6 |
| 670 | Leafage | 4 |
| 348 | Leaf Blade | 4 |
| 437 | Leaf Storm | 6 |
| 141 | Leech Life | 4 |
| 43 | Leer | 4 |
| 122 | Lick | 4 |
| 791 | Life Dew | 3 |
| 617 | Light of Ruin | 6 |
| 113 | Light Screen | 3 |
| 199 | Lock-On | 1 |
| 142 | Lovely Kiss | 4 |
| 67 | Low Kick | 4 |
| 490 | Low Sweep | 4 |
| 381 | Lucky Chant | 3 |
| 461 | Lunar Dance | 2 |
| 679 | Lunge | 4 |
| 183 | Mach Punch | 4 |
| 345 | Magical Leaf | 4 |
| 277 | Magic Coat | 3 |
| 478 | Magic Room | 1 |
| 602 | Magnetic Flux | 2 |
| 393 | Magnet Rise | 3 |
| 212 | Mean Look | 4 |
| 96 | Meditate | 1 |
| 25 | Mega Kick | 4 |
| 5 | Mega Punch | 4 |
| 262 | Memento | 4 |
| 368 | Metal Burst | 1 |
| 232 | Metal Claw | 4 |
| 118 | Metronome | 1 |
| 208 | Milk Drink | 2 |
| 170 | Mind Reader | 1 |
| 107 | Minimize | 1 |
| 357 | Miracle Eye | 1 |
| 243 | Mirror Coat | 1 |
| 119 | Mirror Move | 1 |
| 429 | Mirror Shot | 4 |
| 54 | Mist | 3 |
| 581 | Misty Terrain | 1 |
| 585 | Moonblast | 6 |
| 236 | Moonlight | 3 |
| 234 | Morning Sun | 3 |
| 866 | Mortal Spin | 4 |
| 330 | Muddy Water | 4 |
| 426 | Mud Bomb | 4 |
| 189 | Mud-Slap | 4 |
| 300 | Mud Sport | 7 |
| 595 | Mystical Fire | 4 |
| 417 | Nasty Plot | 1 |
| 363 | Natural Gift | 4 |
| 267 | Nature Power | 1 |
| 302 | Needle Arm | 4 |
| 171 | Nightmare | 4 |
| 539 | Night Daze | 4 |
| 101 | Night Shade | 4 |
| 400 | Night Slash | 4 |
| 568 | Noble Roar | 4 |
| 609 | Nuzzle | 4 |
| 316 | Odor Sleuth | 4 |
| 466 | Ominous Wind | 4 |
| 315 | Overheat | 4 |
| 575 | Parting Shot | 4 |
| 371 | Payback | 4 |
| 195 | Perish Song | 7 |
| 572 | Petal Blizzard | 4 |
| 566 | Phantom Force | 4 |
| 589 | Play Nice | 4 |
| 365 | Pluck | 4 |
| 139 | Poison Gas | 4 |
| 398 | Poison Jab | 4 |
| 77 | Poison Powder | 4 |
| 342 | Poison Tail | 4 |
| 676 | Pollen Puff | 6 |
| 884 | Pounce | 4 |
| 600 | Powder | 4 |
| 181 | Powder Snow | 4 |
| 408 | Power Gem | 4 |
| 471 | Power Split | 6 |
| 379 | Power Trick | 1 |
| 612 | Power-Up Punch | 4 |
| 711 | Prismatic Laser | 4 |
| 182 | Protect | 1 |
| 60 | Psybeam | 4 |
| 678 | Psychic Terrain | 1 |
| 427 | Psycho Cut | 4 |
| 375 | Psycho Shift | 6 |
| 244 | Psych Up | 6 |
| 828 | Psyshield Bash | 6 |
| 149 | Psywave | 6 |
| 386 | Punishment | 4 |
| 228 | Pursuit | 4 |
| 780 | Pyro Ball | 6 |
| 511 | Quash | 4 |
| 501 | Quick Guard | 3 |
| 99 | Rage | 1 |
| 889 | Rage Fist | 6 |
| 476 | Rage Powder | 4 |
| 240 | Rain Dance | 1 |
| 229 | Rapid Spin | 4 |
| 75 | Razor Leaf | 6 |
| 534 | Razor Shell | 4 |
| 13 | Razor Wind | 4 |
| 278 | Recycle | 3 |
| 115 | Reflect | 3 |
| 287 | Refresh | 3 |
| 216 | Return | 4 |
| 279 | Revenge | 4 |
| 46 | Roar | 4 |
| 431 | Rock Climb | 4 |
| 397 | Rock Polish | 1 |
| 249 | Rock Smash | 4 |
| 88 | Rock Throw | 4 |
| 439 | Rock Wrecker | 6 |
| 27 | Rolling Kick | 4 |
| 563 | Rototiller | 0 |
| 221 | Sacred Fire | 4 |
| 533 | Sacred Sword | 4 |
| 219 | Safeguard | 3 |
| 864 | Salt Cure | 4 |
| 201 | Sandstorm | 1 |
| 28 | Sand Attack | 4 |
| 328 | Sand Tomb | 4 |
| 184 | Scary Face | 4 |
| 10 | Scratch | 4 |
| 548 | Secret Sword | 4 |
| 465 | Seed Flare | 4 |
| 708 | Shadow Bone | 4 |
| 421 | Shadow Claw | 4 |
| 325 | Shadow Punch | 4 |
| 425 | Shadow Sneak | 4 |
| 159 | Sharpen | 1 |
| 329 | Sheer Cold | 4 |
| 504 | Shell Smash | 1 |
| 351 | Shock Wave | 4 |
| 324 | Signal Beam | 4 |
| 318 | Silver Wind | 4 |
| 493 | Simple Beam | 6 |
| 47 | Sing | 4 |
| 130 | Skull Bash | 4 |
| 143 | Sky Attack | 4 |
| 327 | Sky Uppercut | 4 |
| 303 | Slack Off | 1 |
| 163 | Slash | 4 |
| 79 | Sleep Powder | 4 |
| 124 | Sludge | 4 |
| 479 | Smack Down | 6 |
| 265 | Smelling Salts | 6 |
| 123 | Smog | 4 |
| 108 | Smokescreen | 4 |
| 555 | Snarl | 4 |
| 289 | Snatch | 1 |
| 173 | Snore | 4 |
| 487 | Soak | 4 |
| 135 | Soft-Boiled | 2 |
| 76 | Solar Beam | 6 |
| 49 | Sonic Boom | 4 |
| 209 | Spark | 4 |
| 740 | Sparkly Swirl | 4 |
| 169 | Spider Web | 4 |
| 191 | Spikes | 4 |
| 180 | Spite | 4 |
| 255 | Spit Up | 4 |
| 147 | Spore | 4 |
| 211 | Steel Wing | 4 |
| 564 | Sticky Web | 4 |
| 254 | Stockpile | 1 |
| 23 | Stomp | 4 |
| 444 | Stone Edge | 4 |
| 500 | Stored Power | 4 |
| 70 | Strength | 4 |
| 81 | String Shot | 4 |
| 522 | Struggle Bug | 4 |
| 78 | Stun Spore | 4 |
| 66 | Submission | 4 |
| 164 | Substitute | 6 |
| 389 | Sucker Punch | 4 |
| 241 | Sunny Day | 1 |
| 276 | Superpower | 4 |
| 162 | Super Fang | 4 |
| 207 | Swagger | 6 |
| 256 | Swallow | 1 |
| 186 | Sweet Kiss | 4 |
| 230 | Sweet Scent | 4 |
| 14 | Swords Dance | 1 |
| 485 | Synchronoise | 6 |
| 366 | Tailwind | 3 |
| 294 | Tail Glow | 1 |
| 269 | Taunt | 4 |
| 715 | Tearful Look | 4 |
| 477 | Telekinesis | 6 |
| 100 | Teleport | 1 |
| 168 | Thief | 4 |
| 37 | Thrash | 4 |
| 87 | Thunder | 4 |
| 85 | Thunderbolt | 4 |
| 422 | Thunder Fang | 4 |
| 9 | Thunder Punch | 4 |
| 84 | Thunder Shock | 4 |
| 86 | Thunder Wave | 4 |
| 259 | Torment | 4 |
| 390 | Toxic Spikes | 7 |
| 144 | Transform | 6 |
| 567 | Trick-or-Treat | 6 |
| 433 | Trick Room | 1 |
| 167 | Triple Kick | 4 |
| 161 | Tri Attack | 6 |
| 376 | Trump Card | 4 |
| 888 | Twin Beam | 4 |
| 239 | Twister | 4 |
| 253 | Uproar | 7 |
| 369 | U-turn | 4 |
| 410 | Vacuum Wave | 4 |
| 11 | Vice Grip | 4 |
| 837 | Victory Dance | 1 |
| 22 | Vine Whip | 4 |
| 521 | Volt Switch | 4 |
| 344 | Volt Tackle | 6 |
| 358 | Wake-Up Slap | 6 |
| 127 | Waterfall | 4 |
| 518 | Water Pledge | 4 |
| 352 | Water Pulse | 4 |
| 346 | Water Sport | 7 |
| 323 | Water Spout | 4 |
| 834 | Wave Crash | 6 |
| 311 | Weather Ball | 4 |
| 250 | Whirlpool | 4 |
| 18 | Whirlwind | 6 |
| 469 | Wide Guard | 3 |
| 528 | Wild Charge | 6 |
| 261 | Will-O-Wisp | 4 |
| 17 | Wing Attack | 4 |
| 472 | Wonder Room | 1 |
| 452 | Wood Hammer | 6 |
| 388 | Worry Seed | 6 |
| 35 | Wrap | 4 |
| 378 | Wring Out | 4 |
| 404 | X-Scissor | 4 |
| 281 | Yawn | 4 |
| 192 | Zap Cannon | 6 |
| 428 | Zen Headbutt | 4 |
| 716 | Zing Zap | 4 |

## Skills só ALVO

| ID | Nome | Alinhamento |
|---|---|---|
| 491 | Acid Spray | 4 |
| 677 | Anchor Shot | 6 |
| 246 | Ancient Power | 4 |
| 419 | Avalanche | 4 |
| 839 | Barb Barrage | 6 |
| 109 | Confuse Ray | 4 |
| 160 | Conversion | 1 |
| 176 | Conversion 2 | 1 |
| 756 | Court Change | 7 |
| 777 | Decorate | 2 |
| 407 | Dragon Rush | 4 |
| 414 | Earth Power | 6 |
| 497 | Echoed Voice | 4 |
| 373 | Embargo | 4 |
| 587 | Fairy Lock | 6 |
| 260 | Flatter | 6 |
| 248 | Future Sight | 4 |
| 380 | Gastro Acid | 4 |
| 416 | Giga Impact | 4 |
| 447 | Grass Knot | 4 |
| 520 | Grass Pledge | 4 |
| 288 | Grudge | 1 |
| 441 | Gunk Shot | 6 |
| 136 | High Jump Kick | 6 |
| 556 | Icicle Crash | 4 |
| 2 | Karate Chop | 4 |
| 73 | Leech Seed | 4 |
| 463 | Magma Storm | 4 |
| 224 | Megahorn | 6 |
| 296 | Mist Ball | 6 |
| 190 | Octazooka | 6 |
| 80 | Petal Dance | 4 |
| 40 | Poison Sting | 4 |
| 355 | Roost | 1 |
| 496 | Round | 3 |
| 402 | Seed Bomb | 4 |
| 188 | Sludge Bomb | 4 |
| 446 | Stealth Rock | 4 |
| 537 | Steamroller | 4 |
| 48 | Supersonic | 4 |
| 235 | Synthesis | 1 |
| 92 | Toxic | 4 |
