// Catalogo canonico de held items do PMDO 0.8.12 (Data/Item/held_*.json).
// Gerado por consulta aos JSONs canonicos; dados apenas, sem logica de combate.
// mvpSupport/mvpImpl indicam quais familias de evento tem hook implementado no POMD IDLE.
// Toda familia MultiplyElementEvent e suportada: modifyDamage aplica o multiplicador ao tipo do golpe.
(function () {
    'use strict';
    window.HELD_ITEMS_PMDO = {
    "held_assault_vest": {
        "bagEffect": false,
        "cannotDrop": false,
        "eventsByHook": {
            "BeforeBeingHits": [
                {
                    "$type": "PMDC.Dungeon.MultiplyCategoryEvent, PMDC",
                    "Category": 2,
                    "Denominator": 3,
                    "Numerator": 2
                }
            ],
            "OnEquips": [
                {
                    "$type": "PMDC.Dungeon.AutoCurseItemEvent, PMDC"
                }
            ],
            "OnRefresh": [
                {
                    "$type": "PMDC.Dungeon.TauntEvent, PMDC"
                }
            ]
        },
        "id": "held_assault_vest",
        "itemStates": [
            "PMDC.Dungeon.EquipState, PMDC",
            "PMDC.Dungeon.HeldState, PMDC"
        ],
        "maxStack": 0,
        "mvpImpl": {
            "defendCategory": true,
            "onEquip": true,
            "taunt": false
        },
        "mvpSupport": true,
        "name": "Assault Vest",
        "notas": "TauntEvent catalogado, mas a restricao de status moves ainda nao tem hook no motor POMD; boost defensivo implementado.",
        "price": 300,
        "source": "PMDO 0.8.12 Data/Item/held_assault_vest.json"
    },
    "held_big_root": {
        "bagEffect": false,
        "cannotDrop": false,
        "eventsByHook": {
            "RestoreHPs": [
                {
                    "$type": "PMDC.Dungeon.HealMultEvent, PMDC",
                    "Denominator": 2,
                    "Numerator": 3
                }
            ]
        },
        "id": "held_big_root",
        "itemStates": [
            "PMDC.Dungeon.EquipState, PMDC",
            "PMDC.Dungeon.HeldState, PMDC"
        ],
        "maxStack": 0,
        "mvpImpl": {},
        "mvpSupport": false,
        "name": "Big Root",
        "notas": "",
        "price": 1000,
        "source": "PMDO 0.8.12 Data/Item/held_big_root.json"
    },
    "held_binding_band": {
        "bagEffect": false,
        "cannotDrop": false,
        "eventsByHook": {
            "AfterHittings": [
                {
                    "$type": "PMDC.Dungeon.OnMoveUseEvent, PMDC",
                    "BaseEvents": [
                        {
                            "$type": "PMDC.Dungeon.OnHitEvent, PMDC",
                            "BaseEvents": [
                                {
                                    "$type": "PMDC.Dungeon.StatusStateBattleEvent, PMDC",
                                    "AffectTarget": true,
                                    "Anims": [],
                                    "Anonymous": false,
                                    "SelfInflicted": false,
                                    "SilentCheck": true,
                                    "States": [
                                        {
                                            "$type": "RogueEssence.Dungeon.CountDownState, RogueEssence",
                                            "Counter": 3
                                        }
                                    ],
                                    "StatusID": "immobilized",
                                    "TriggerMsg": {
                                        "Key": null
                                    }
                                }
                            ],
                            "Chance": 25,
                            "RequireContact": false,
                            "RequireDamage": true
                        }
                    ]
                }
            ]
        },
        "id": "held_binding_band",
        "itemStates": [
            "PMDC.Dungeon.EquipState, PMDC",
            "PMDC.Dungeon.HeldState, PMDC"
        ],
        "maxStack": 0,
        "mvpImpl": {},
        "mvpSupport": false,
        "name": "Binding Band",
        "notas": "",
        "price": 200,
        "source": "PMDO 0.8.12 Data/Item/held_binding_band.json"
    },
    "held_black_belt": {
        "bagEffect": false,
        "cannotDrop": false,
        "eventsByHook": {
            "OnActions": [
                {
                    "$type": "PMDC.Dungeon.MultiplyElementEvent, PMDC",
                    "Denominator": 5,
                    "Msg": false,
                    "MultElement": "fighting",
                    "Numerator": 6
                }
            ]
        },
        "id": "held_black_belt",
        "itemStates": [
            "PMDC.Dungeon.EquipState, PMDC",
            "PMDC.Dungeon.HeldState, PMDC"
        ],
        "maxStack": 0,
        "mvpImpl": {
            "modifyDamage": true
        },
        "mvpSupport": true,
        "name": "Black Belt",
        "notas": "",
        "price": 500,
        "source": "PMDO 0.8.12 Data/Item/held_black_belt.json"
    },
    "held_black_glasses": {
        "bagEffect": false,
        "cannotDrop": false,
        "eventsByHook": {
            "OnActions": [
                {
                    "$type": "PMDC.Dungeon.MultiplyElementEvent, PMDC",
                    "Denominator": 5,
                    "Msg": false,
                    "MultElement": "dark",
                    "Numerator": 6
                }
            ]
        },
        "id": "held_black_glasses",
        "itemStates": [
            "PMDC.Dungeon.EquipState, PMDC",
            "PMDC.Dungeon.HeldState, PMDC"
        ],
        "maxStack": 0,
        "mvpImpl": {},
        "mvpSupport": true,
        "name": "Black Glasses",
        "notas": "",
        "price": 500,
        "source": "PMDO 0.8.12 Data/Item/held_black_glasses.json"
    },
    "held_blank_plate": {
        "bagEffect": false,
        "cannotDrop": false,
        "eventsByHook": {
            "BeforeBeingHits": [
                {
                    "$type": "PMDC.Dungeon.MultiplyElementEvent, PMDC",
                    "Denominator": 2,
                    "Msg": false,
                    "MultElement": "normal",
                    "Numerator": 1
                }
            ]
        },
        "id": "held_blank_plate",
        "itemStates": [
            "PMDC.Dungeon.EquipState, PMDC",
            "PMDC.Dungeon.HeldState, PMDC"
        ],
        "maxStack": 0,
        "mvpImpl": {},
        "mvpSupport": true,
        "name": "Blank Plate",
        "notas": "",
        "price": 1000,
        "source": "PMDO 0.8.12 Data/Item/held_blank_plate.json"
    },
    "held_charcoal": {
        "bagEffect": false,
        "cannotDrop": false,
        "eventsByHook": {
            "OnActions": [
                {
                    "$type": "PMDC.Dungeon.MultiplyElementEvent, PMDC",
                    "Denominator": 5,
                    "Msg": false,
                    "MultElement": "fire",
                    "Numerator": 6
                }
            ]
        },
        "id": "held_charcoal",
        "itemStates": [
            "PMDC.Dungeon.EquipState, PMDC",
            "PMDC.Dungeon.HeldState, PMDC"
        ],
        "maxStack": 0,
        "mvpImpl": {},
        "mvpSupport": true,
        "name": "Charcoal",
        "notas": "",
        "price": 500,
        "source": "PMDO 0.8.12 Data/Item/held_charcoal.json"
    },
    "held_choice_band": {
        "bagEffect": false,
        "cannotDrop": false,
        "eventsByHook": {
            "OnActions": [
                {
                    "$type": "PMDC.Dungeon.MultiplyCategoryEvent, PMDC",
                    "Category": 1,
                    "Denominator": 2,
                    "Numerator": 3
                }
            ],
            "OnEquips": [
                {
                    "$type": "PMDC.Dungeon.AutoCurseItemEvent, PMDC"
                }
            ],
            "OnRefresh": [
                {
                    "$type": "PMDC.Dungeon.MoveLockEvent, PMDC",
                    "LastSlotStatusID": "last_used_move_slot",
                    "LockOthers": true
                }
            ]
        },
        "id": "held_choice_band",
        "itemStates": [
            "PMDC.Dungeon.EquipState, PMDC",
            "PMDC.Dungeon.HeldState, PMDC"
        ],
        "maxStack": 0,
        "mvpImpl": {
            "modifyDamage": true,
            "moveLock": true,
            "onEquip": true
        },
        "mvpSupport": true,
        "name": "Choice Band",
        "notas": "",
        "price": 500,
        "source": "PMDO 0.8.12 Data/Item/held_choice_band.json"
    },
    "held_choice_scarf": {
        "bagEffect": false,
        "cannotDrop": false,
        "eventsByHook": {
            "OnEquips": [
                {
                    "$type": "PMDC.Dungeon.AutoCurseItemEvent, PMDC"
                }
            ],
            "OnRefresh": [
                {
                    "$type": "PMDC.Dungeon.AddSpeedEvent, PMDC",
                    "Speed": 1
                },
                {
                    "$type": "PMDC.Dungeon.MoveLockEvent, PMDC",
                    "LastSlotStatusID": "last_used_move_slot",
                    "LockOthers": true
                }
            ]
        },
        "id": "held_choice_scarf",
        "itemStates": [
            "PMDC.Dungeon.EquipState, PMDC",
            "PMDC.Dungeon.HeldState, PMDC"
        ],
        "maxStack": 0,
        "mvpImpl": {
            "addSpeed": true,
            "moveLock": true,
            "onEquip": true
        },
        "mvpSupport": true,
        "name": "Choice Scarf",
        "notas": "",
        "price": 500,
        "source": "PMDO 0.8.12 Data/Item/held_choice_scarf.json"
    },
    "held_choice_specs": {
        "bagEffect": false,
        "cannotDrop": false,
        "eventsByHook": {
            "OnActions": [
                {
                    "$type": "PMDC.Dungeon.MultiplyCategoryEvent, PMDC",
                    "Category": 2,
                    "Denominator": 2,
                    "Numerator": 3
                }
            ],
            "OnEquips": [
                {
                    "$type": "PMDC.Dungeon.AutoCurseItemEvent, PMDC"
                }
            ],
            "OnRefresh": [
                {
                    "$type": "PMDC.Dungeon.MoveLockEvent, PMDC",
                    "LastSlotStatusID": "last_used_move_slot",
                    "LockOthers": true
                }
            ]
        },
        "id": "held_choice_specs",
        "itemStates": [
            "PMDC.Dungeon.EquipState, PMDC",
            "PMDC.Dungeon.HeldState, PMDC"
        ],
        "maxStack": 0,
        "mvpImpl": {
            "modifyDamage": true,
            "moveLock": true,
            "onEquip": true
        },
        "mvpSupport": true,
        "name": "Choice Specs",
        "notas": "",
        "price": 500,
        "source": "PMDO 0.8.12 Data/Item/held_choice_specs.json"
    },
    "held_cover_band": {
        "bagEffect": false,
        "cannotDrop": false,
        "eventsByHook": {},
        "id": "held_cover_band",
        "itemStates": [
            "PMDC.Dungeon.EquipState, PMDC",
            "PMDC.Dungeon.HeldState, PMDC"
        ],
        "maxStack": 0,
        "mvpImpl": {},
        "mvpSupport": false,
        "name": "Cover Band",
        "notas": "",
        "price": 200,
        "source": "PMDO 0.8.12 Data/Item/held_cover_band.json"
    },
    "held_defense_scarf": {
        "bagEffect": false,
        "cannotDrop": false,
        "eventsByHook": {
            "BeforeBeingHits": [
                {
                    "$type": "PMDC.Dungeon.MultiplyCategoryEvent, PMDC",
                    "Category": 1,
                    "Denominator": 10,
                    "Numerator": 9
                }
            ]
        },
        "id": "held_defense_scarf",
        "itemStates": [
            "PMDC.Dungeon.EquipState, PMDC",
            "PMDC.Dungeon.HeldState, PMDC"
        ],
        "maxStack": 0,
        "mvpImpl": {},
        "mvpSupport": false,
        "name": "Defense Scarf",
        "notas": "",
        "price": 1000,
        "source": "PMDO 0.8.12 Data/Item/held_defense_scarf.json"
    },
    "held_draco_plate": {
        "bagEffect": false,
        "cannotDrop": false,
        "eventsByHook": {
            "BeforeBeingHits": [
                {
                    "$type": "PMDC.Dungeon.MultiplyElementEvent, PMDC",
                    "Denominator": 2,
                    "Msg": false,
                    "MultElement": "dragon",
                    "Numerator": 1
                }
            ]
        },
        "id": "held_draco_plate",
        "itemStates": [
            "PMDC.Dungeon.EquipState, PMDC",
            "PMDC.Dungeon.HeldState, PMDC"
        ],
        "maxStack": 0,
        "mvpImpl": {},
        "mvpSupport": true,
        "name": "Draco Plate",
        "notas": "",
        "price": 1000,
        "source": "PMDO 0.8.12 Data/Item/held_draco_plate.json"
    },
    "held_dragon_scale": {
        "bagEffect": false,
        "cannotDrop": false,
        "eventsByHook": {
            "OnActions": [
                {
                    "$type": "PMDC.Dungeon.MultiplyElementEvent, PMDC",
                    "Denominator": 5,
                    "Msg": false,
                    "MultElement": "dragon",
                    "Numerator": 6
                }
            ]
        },
        "id": "held_dragon_scale",
        "itemStates": [
            "PMDC.Dungeon.EquipState, PMDC",
            "PMDC.Dungeon.HeldState, PMDC"
        ],
        "maxStack": 0,
        "mvpImpl": {},
        "mvpSupport": true,
        "name": "Dragon Scale",
        "notas": "",
        "price": 500,
        "source": "PMDO 0.8.12 Data/Item/held_dragon_scale.json"
    },
    "held_dread_plate": {
        "bagEffect": false,
        "cannotDrop": false,
        "eventsByHook": {
            "BeforeBeingHits": [
                {
                    "$type": "PMDC.Dungeon.MultiplyElementEvent, PMDC",
                    "Denominator": 2,
                    "Msg": false,
                    "MultElement": "dark",
                    "Numerator": 1
                }
            ]
        },
        "id": "held_dread_plate",
        "itemStates": [
            "PMDC.Dungeon.EquipState, PMDC",
            "PMDC.Dungeon.HeldState, PMDC"
        ],
        "maxStack": 0,
        "mvpImpl": {},
        "mvpSupport": true,
        "name": "Dread Plate",
        "notas": "",
        "price": 1000,
        "source": "PMDO 0.8.12 Data/Item/held_dread_plate.json"
    },
    "held_earth_plate": {
        "bagEffect": false,
        "cannotDrop": false,
        "eventsByHook": {
            "BeforeBeingHits": [
                {
                    "$type": "PMDC.Dungeon.MultiplyElementEvent, PMDC",
                    "Denominator": 2,
                    "Msg": false,
                    "MultElement": "ground",
                    "Numerator": 1
                }
            ]
        },
        "id": "held_earth_plate",
        "itemStates": [
            "PMDC.Dungeon.EquipState, PMDC",
            "PMDC.Dungeon.HeldState, PMDC"
        ],
        "maxStack": 0,
        "mvpImpl": {},
        "mvpSupport": true,
        "name": "Earth Plate",
        "notas": "",
        "price": 1000,
        "source": "PMDO 0.8.12 Data/Item/held_earth_plate.json"
    },
    "held_expert_belt": {
        "bagEffect": false,
        "cannotDrop": false,
        "eventsByHook": {
            "BeforeHittings": [
                {
                    "$type": "PMDC.Dungeon.MultiplyEffectiveEvent, PMDC",
                    "Denominator": 4,
                    "Numerator": 5,
                    "Reverse": false
                }
            ]
        },
        "id": "held_expert_belt",
        "itemStates": [
            "PMDC.Dungeon.EquipState, PMDC",
            "PMDC.Dungeon.HeldState, PMDC"
        ],
        "maxStack": 0,
        "mvpImpl": {
            "modifyDamage": true
        },
        "mvpSupport": true,
        "name": "Expert Belt",
        "notas": "",
        "price": 1000,
        "source": "PMDO 0.8.12 Data/Item/held_expert_belt.json"
    },
    "held_fickle_lens": {
        "bagEffect": false,
        "cannotDrop": false,
        "eventsByHook": {
            "OnActions": [
                {
                    "$type": "PMDC.Dungeon.AddRangeEvent, PMDC",
                    "Range": 1
                }
            ],
            "OnEquips": [
                {
                    "$type": "PMDC.Dungeon.AutoCurseItemEvent, PMDC"
                }
            ],
            "OnRefresh": [
                {
                    "$type": "PMDC.Dungeon.MoveLockEvent, PMDC",
                    "LastSlotStatusID": "last_used_move_slot",
                    "LockOthers": false
                }
            ]
        },
        "id": "held_fickle_lens",
        "itemStates": [
            "PMDC.Dungeon.EquipState, PMDC",
            "PMDC.Dungeon.HeldState, PMDC"
        ],
        "maxStack": 0,
        "mvpImpl": {},
        "mvpSupport": false,
        "name": "Fickle Lens",
        "notas": "",
        "price": 200,
        "source": "PMDO 0.8.12 Data/Item/held_fickle_lens.json"
    },
    "held_fist_plate": {
        "bagEffect": false,
        "cannotDrop": false,
        "eventsByHook": {
            "BeforeBeingHits": [
                {
                    "$type": "PMDC.Dungeon.MultiplyElementEvent, PMDC",
                    "Denominator": 2,
                    "Msg": false,
                    "MultElement": "fighting",
                    "Numerator": 1
                }
            ]
        },
        "id": "held_fist_plate",
        "itemStates": [
            "PMDC.Dungeon.EquipState, PMDC",
            "PMDC.Dungeon.HeldState, PMDC"
        ],
        "maxStack": 0,
        "mvpImpl": {},
        "mvpSupport": true,
        "name": "Fist Plate",
        "notas": "",
        "price": 1000,
        "source": "PMDO 0.8.12 Data/Item/held_fist_plate.json"
    },
    "held_flame_orb": {
        "bagEffect": false,
        "cannotDrop": false,
        "eventsByHook": {
            "AfterActions": [
                {
                    "$type": "PMDC.Dungeon.OnAggressionEvent, PMDC",
                    "BaseEvents": [
                        {
                            "$type": "PMDC.Dungeon.StatusBattleEvent, PMDC",
                            "AffectTarget": false,
                            "Anims": [],
                            "Anonymous": false,
                            "SelfInflicted": true,
                            "SilentCheck": true,
                            "StatusID": "burn",
                            "TriggerMsg": {
                                "Key": null
                            }
                        }
                    ]
                }
            ],
            "OnEquips": [
                {
                    "$type": "PMDC.Dungeon.AutoCurseItemEvent, PMDC"
                }
            ]
        },
        "id": "held_flame_orb",
        "itemStates": [
            "PMDC.Dungeon.EquipState, PMDC",
            "PMDC.Dungeon.HeldState, PMDC"
        ],
        "maxStack": 0,
        "mvpImpl": {
            "afterAction": true,
            "onEquip": true
        },
        "mvpSupport": true,
        "name": "Flame Orb",
        "notas": "StatusBattleEvent burn auto-infligido em OnAggression (AfterActions).",
        "price": 300,
        "source": "PMDO 0.8.12 Data/Item/held_flame_orb.json"
    },
    "held_flame_plate": {
        "bagEffect": false,
        "cannotDrop": false,
        "eventsByHook": {
            "BeforeBeingHits": [
                {
                    "$type": "PMDC.Dungeon.MultiplyElementEvent, PMDC",
                    "Denominator": 2,
                    "Msg": false,
                    "MultElement": "fire",
                    "Numerator": 1
                }
            ]
        },
        "id": "held_flame_plate",
        "itemStates": [
            "PMDC.Dungeon.EquipState, PMDC",
            "PMDC.Dungeon.HeldState, PMDC"
        ],
        "maxStack": 0,
        "mvpImpl": {},
        "mvpSupport": true,
        "name": "Flame Plate",
        "notas": "",
        "price": 1000,
        "source": "PMDO 0.8.12 Data/Item/held_flame_plate.json"
    },
    "held_friend_bow": {
        "bagEffect": false,
        "cannotDrop": false,
        "eventsByHook": {
            "BeforeHittings": [
                {
                    "$type": "PMDC.Dungeon.FlatRecruitmentEvent, PMDC",
                    "RecruitRate": 30
                }
            ]
        },
        "id": "held_friend_bow",
        "itemStates": [
            "PMDC.Dungeon.EquipState, PMDC",
            "PMDC.Dungeon.HeldState, PMDC"
        ],
        "maxStack": 0,
        "mvpImpl": {},
        "mvpSupport": false,
        "name": "Friend Bow",
        "notas": "",
        "price": 2000,
        "source": "PMDO 0.8.12 Data/Item/held_friend_bow.json"
    },
    "held_goggle_specs": {
        "bagEffect": false,
        "cannotDrop": false,
        "eventsByHook": {
            "OnRefresh": [
                {
                    "$type": "PMDC.Dungeon.SeeTrapsEvent, PMDC"
                }
            ]
        },
        "id": "held_goggle_specs",
        "itemStates": [
            "PMDC.Dungeon.EquipState, PMDC",
            "PMDC.Dungeon.HeldState, PMDC"
        ],
        "maxStack": 0,
        "mvpImpl": {},
        "mvpSupport": false,
        "name": "Goggle Specs",
        "notas": "",
        "price": 1000,
        "source": "PMDO 0.8.12 Data/Item/held_goggle_specs.json"
    },
    "held_golden_mask": {
        "bagEffect": false,
        "cannotDrop": false,
        "eventsByHook": {
            "BeforeHittings": [
                {
                    "$type": "PMDC.Dungeon.LevelRecruitmentEvent, PMDC"
                }
            ]
        },
        "id": "held_golden_mask",
        "itemStates": [
            "PMDC.Dungeon.EquipState, PMDC",
            "PMDC.Dungeon.HeldState, PMDC"
        ],
        "maxStack": 0,
        "mvpImpl": {},
        "mvpSupport": false,
        "name": "Golden Mask",
        "notas": "",
        "price": 4000,
        "source": "PMDO 0.8.12 Data/Item/held_golden_mask.json"
    },
    "held_grip_claw": {
        "bagEffect": false,
        "cannotDrop": false,
        "eventsByHook": {
            "OnRefresh": [
                {
                    "$type": "PMDC.Dungeon.MiscEvent, PMDC",
                    "Effect": {
                        "$type": "PMDC.Dungeon.GripState, PMDC"
                    }
                }
            ]
        },
        "id": "held_grip_claw",
        "itemStates": [
            "PMDC.Dungeon.EquipState, PMDC",
            "PMDC.Dungeon.HeldState, PMDC"
        ],
        "maxStack": 0,
        "mvpImpl": {},
        "mvpSupport": false,
        "name": "Grip Claw",
        "notas": "",
        "price": 200,
        "source": "PMDO 0.8.12 Data/Item/held_grip_claw.json"
    },
    "held_hard_stone": {
        "bagEffect": false,
        "cannotDrop": false,
        "eventsByHook": {
            "OnActions": [
                {
                    "$type": "PMDC.Dungeon.MultiplyElementEvent, PMDC",
                    "Denominator": 5,
                    "Msg": false,
                    "MultElement": "rock",
                    "Numerator": 6
                }
            ]
        },
        "id": "held_hard_stone",
        "itemStates": [
            "PMDC.Dungeon.EquipState, PMDC",
            "PMDC.Dungeon.HeldState, PMDC"
        ],
        "maxStack": 0,
        "mvpImpl": {},
        "mvpSupport": true,
        "name": "Hard Stone",
        "notas": "",
        "price": 500,
        "source": "PMDO 0.8.12 Data/Item/held_hard_stone.json"
    },
    "held_heal_ribbon": {
        "bagEffect": false,
        "cannotDrop": false,
        "eventsByHook": {
            "ModifyHPs": [
                {
                    "$type": "PMDC.Dungeon.HealMultEvent, PMDC",
                    "Denominator": 1,
                    "Numerator": 2
                }
            ],
            "OnEquips": [
                {
                    "$type": "PMDC.Dungeon.AutoCurseItemEvent, PMDC"
                }
            ]
        },
        "id": "held_heal_ribbon",
        "itemStates": [
            "PMDC.Dungeon.EquipState, PMDC",
            "PMDC.Dungeon.HeldState, PMDC"
        ],
        "maxStack": 0,
        "mvpImpl": {},
        "mvpSupport": false,
        "name": "Heal Ribbon",
        "notas": "",
        "price": 250,
        "source": "PMDO 0.8.12 Data/Item/held_heal_ribbon.json"
    },
    "held_icicle_plate": {
        "bagEffect": false,
        "cannotDrop": false,
        "eventsByHook": {
            "BeforeBeingHits": [
                {
                    "$type": "PMDC.Dungeon.MultiplyElementEvent, PMDC",
                    "Denominator": 2,
                    "Msg": false,
                    "MultElement": "ice",
                    "Numerator": 1
                }
            ]
        },
        "id": "held_icicle_plate",
        "itemStates": [
            "PMDC.Dungeon.EquipState, PMDC",
            "PMDC.Dungeon.HeldState, PMDC"
        ],
        "maxStack": 0,
        "mvpImpl": {},
        "mvpSupport": true,
        "name": "Icicle Plate",
        "notas": "",
        "price": 1000,
        "source": "PMDO 0.8.12 Data/Item/held_icicle_plate.json"
    },
    "held_insect_plate": {
        "bagEffect": false,
        "cannotDrop": false,
        "eventsByHook": {
            "BeforeBeingHits": [
                {
                    "$type": "PMDC.Dungeon.MultiplyElementEvent, PMDC",
                    "Denominator": 2,
                    "Msg": false,
                    "MultElement": "bug",
                    "Numerator": 1
                }
            ]
        },
        "id": "held_insect_plate",
        "itemStates": [
            "PMDC.Dungeon.EquipState, PMDC",
            "PMDC.Dungeon.HeldState, PMDC"
        ],
        "maxStack": 0,
        "mvpImpl": {},
        "mvpSupport": true,
        "name": "Insect Plate",
        "notas": "",
        "price": 1000,
        "source": "PMDO 0.8.12 Data/Item/held_insect_plate.json"
    },
    "held_iron_ball": {
        "bagEffect": false,
        "cannotDrop": false,
        "eventsByHook": {
            "AfterActions": [
                {
                    "$type": "PMDC.Dungeon.OnMoveUseEvent, PMDC",
                    "BaseEvents": [
                        {
                            "$type": "PMDC.Dungeon.StatusStateBattleEvent, PMDC",
                            "AffectTarget": false,
                            "Anims": [],
                            "Anonymous": false,
                            "SelfInflicted": true,
                            "SilentCheck": true,
                            "States": [
                                {
                                    "$type": "RogueEssence.Dungeon.CountDownState, RogueEssence",
                                    "Counter": 2
                                }
                            ],
                            "StatusID": "paused",
                            "TriggerMsg": {
                                "Key": null
                            }
                        }
                    ]
                }
            ],
            "OnEquips": [
                {
                    "$type": "PMDC.Dungeon.AutoCurseItemEvent, PMDC"
                }
            ],
            "OnRefresh": [
                {
                    "$type": "PMDC.Dungeon.MiscEvent, PMDC",
                    "Effect": {
                        "$type": "PMDC.Dungeon.AnchorState, PMDC"
                    }
                }
            ],
            "TargetElementEffects": [
                {
                    "$type": "PMDC.Dungeon.TypeVulnerableEvent, PMDC",
                    "Element": "ground"
                }
            ]
        },
        "id": "held_iron_ball",
        "itemStates": [
            "PMDC.Dungeon.EquipState, PMDC",
            "PMDC.Dungeon.HeldState, PMDC"
        ],
        "maxStack": 0,
        "mvpImpl": {},
        "mvpSupport": false,
        "name": "Iron Ball",
        "notas": "",
        "price": 300,
        "source": "PMDO 0.8.12 Data/Item/held_iron_ball.json"
    },
    "held_iron_plate": {
        "bagEffect": false,
        "cannotDrop": false,
        "eventsByHook": {
            "BeforeBeingHits": [
                {
                    "$type": "PMDC.Dungeon.MultiplyElementEvent, PMDC",
                    "Denominator": 2,
                    "Msg": false,
                    "MultElement": "steel",
                    "Numerator": 1
                }
            ]
        },
        "id": "held_iron_plate",
        "itemStates": [
            "PMDC.Dungeon.EquipState, PMDC",
            "PMDC.Dungeon.HeldState, PMDC"
        ],
        "maxStack": 0,
        "mvpImpl": {},
        "mvpSupport": true,
        "name": "Iron Plate",
        "notas": "",
        "price": 1000,
        "source": "PMDO 0.8.12 Data/Item/held_iron_plate.json"
    },
    "held_life_orb": {
        "bagEffect": false,
        "cannotDrop": false,
        "eventsByHook": {
            "AfterActions": [
                {
                    "$type": "PMDC.Dungeon.OnAggressionEvent, PMDC",
                    "BaseEvents": [
                        {
                            "$type": "PMDC.Dungeon.ChipDamageEvent, PMDC",
                            "HPFraction": 12,
                            "Msg": {
                                "Key": null
                            },
                            "SkipAction": true,
                            "VFX": true
                        }
                    ]
                }
            ],
            "OnActions": [
                {
                    "$type": "PMDC.Dungeon.MultiplyDamageEvent, PMDC",
                    "Denominator": 3,
                    "Numerator": 4
                }
            ],
            "OnEquips": [
                {
                    "$type": "PMDC.Dungeon.AutoCurseItemEvent, PMDC"
                }
            ]
        },
        "id": "held_life_orb",
        "itemStates": [
            "PMDC.Dungeon.EquipState, PMDC",
            "PMDC.Dungeon.HeldState, PMDC"
        ],
        "maxStack": 0,
        "mvpImpl": {
            "afterAction": true,
            "modifyDamage": true,
            "onEquip": true
        },
        "mvpSupport": true,
        "name": "Life Orb",
        "notas": "MultiplyDamageEvent em OnActions e ChipDamageEvent HPFraction 12 em OnAggression/AfterActions.",
        "price": 300,
        "source": "PMDO 0.8.12 Data/Item/held_life_orb.json"
    },
    "held_magnet": {
        "bagEffect": false,
        "cannotDrop": false,
        "eventsByHook": {
            "OnActions": [
                {
                    "$type": "PMDC.Dungeon.MultiplyElementEvent, PMDC",
                    "Denominator": 5,
                    "Msg": false,
                    "MultElement": "electric",
                    "Numerator": 6
                }
            ]
        },
        "id": "held_magnet",
        "itemStates": [
            "PMDC.Dungeon.EquipState, PMDC",
            "PMDC.Dungeon.HeldState, PMDC"
        ],
        "maxStack": 0,
        "mvpImpl": {},
        "mvpSupport": true,
        "name": "Magnet",
        "notas": "",
        "price": 500,
        "source": "PMDO 0.8.12 Data/Item/held_magnet.json"
    },
    "held_meadow_plate": {
        "bagEffect": false,
        "cannotDrop": false,
        "eventsByHook": {
            "BeforeBeingHits": [
                {
                    "$type": "PMDC.Dungeon.MultiplyElementEvent, PMDC",
                    "Denominator": 2,
                    "Msg": false,
                    "MultElement": "grass",
                    "Numerator": 1
                }
            ]
        },
        "id": "held_meadow_plate",
        "itemStates": [
            "PMDC.Dungeon.EquipState, PMDC",
            "PMDC.Dungeon.HeldState, PMDC"
        ],
        "maxStack": 0,
        "mvpImpl": {},
        "mvpSupport": true,
        "name": "Meadow Plate",
        "notas": "",
        "price": 1000,
        "source": "PMDO 0.8.12 Data/Item/held_meadow_plate.json"
    },
    "held_metal_coat": {
        "bagEffect": false,
        "cannotDrop": false,
        "eventsByHook": {
            "OnActions": [
                {
                    "$type": "PMDC.Dungeon.MultiplyElementEvent, PMDC",
                    "Denominator": 5,
                    "Msg": false,
                    "MultElement": "steel",
                    "Numerator": 6
                }
            ]
        },
        "id": "held_metal_coat",
        "itemStates": [
            "PMDC.Dungeon.EquipState, PMDC",
            "PMDC.Dungeon.HeldState, PMDC"
        ],
        "maxStack": 0,
        "mvpImpl": {},
        "mvpSupport": true,
        "name": "Metal Coat",
        "notas": "",
        "price": 500,
        "source": "PMDO 0.8.12 Data/Item/held_metal_coat.json"
    },
    "held_metronome": {
        "bagEffect": false,
        "cannotDrop": false,
        "eventsByHook": {
            "BeforeHittings": [
                {
                    "$type": "PMDC.Dungeon.RepeatHitEvent, PMDC",
                    "Denominator": 10,
                    "EveryTurn": false,
                    "LastMoveStatusID": "last_used_move",
                    "Maximum": 20,
                    "MoveRepeatStatusID": "times_move_used"
                }
            ]
        },
        "id": "held_metronome",
        "itemStates": [
            "PMDC.Dungeon.EquipState, PMDC",
            "PMDC.Dungeon.HeldState, PMDC"
        ],
        "maxStack": 0,
        "mvpImpl": {},
        "mvpSupport": false,
        "name": "Metronome",
        "notas": "",
        "price": 200,
        "source": "PMDO 0.8.12 Data/Item/held_metronome.json"
    },
    "held_mind_plate": {
        "bagEffect": false,
        "cannotDrop": false,
        "eventsByHook": {
            "BeforeBeingHits": [
                {
                    "$type": "PMDC.Dungeon.MultiplyElementEvent, PMDC",
                    "Denominator": 2,
                    "Msg": false,
                    "MultElement": "psychic",
                    "Numerator": 1
                }
            ]
        },
        "id": "held_mind_plate",
        "itemStates": [
            "PMDC.Dungeon.EquipState, PMDC",
            "PMDC.Dungeon.HeldState, PMDC"
        ],
        "maxStack": 0,
        "mvpImpl": {},
        "mvpSupport": true,
        "name": "Mind Plate",
        "notas": "",
        "price": 1000,
        "source": "PMDO 0.8.12 Data/Item/held_mind_plate.json"
    },
    "held_miracle_seed": {
        "bagEffect": false,
        "cannotDrop": false,
        "eventsByHook": {
            "OnActions": [
                {
                    "$type": "PMDC.Dungeon.MultiplyElementEvent, PMDC",
                    "Denominator": 5,
                    "Msg": false,
                    "MultElement": "grass",
                    "Numerator": 6
                }
            ]
        },
        "id": "held_miracle_seed",
        "itemStates": [
            "PMDC.Dungeon.EquipState, PMDC",
            "PMDC.Dungeon.HeldState, PMDC"
        ],
        "maxStack": 0,
        "mvpImpl": {},
        "mvpSupport": true,
        "name": "Miracle Seed",
        "notas": "",
        "price": 500,
        "source": "PMDO 0.8.12 Data/Item/held_miracle_seed.json"
    },
    "held_mobile_scarf": {
        "bagEffect": false,
        "cannotDrop": false,
        "eventsByHook": {
            "OnRefresh": [
                {
                    "$type": "PMDC.Dungeon.AddMobilityEvent, PMDC",
                    "Mobility": 8
                }
            ]
        },
        "id": "held_mobile_scarf",
        "itemStates": [
            "PMDC.Dungeon.EquipState, PMDC",
            "PMDC.Dungeon.HeldState, PMDC"
        ],
        "maxStack": 0,
        "mvpImpl": {},
        "mvpSupport": false,
        "name": "Mobile Scarf",
        "notas": "",
        "price": 200,
        "source": "PMDO 0.8.12 Data/Item/held_mobile_scarf.json"
    },
    "held_mystic_water": {
        "bagEffect": false,
        "cannotDrop": false,
        "eventsByHook": {
            "OnActions": [
                {
                    "$type": "PMDC.Dungeon.MultiplyElementEvent, PMDC",
                    "Denominator": 5,
                    "Msg": false,
                    "MultElement": "water",
                    "Numerator": 6
                }
            ]
        },
        "id": "held_mystic_water",
        "itemStates": [
            "PMDC.Dungeon.EquipState, PMDC",
            "PMDC.Dungeon.HeldState, PMDC"
        ],
        "maxStack": 0,
        "mvpImpl": {},
        "mvpSupport": true,
        "name": "Mystic Water",
        "notas": "",
        "price": 500,
        "source": "PMDO 0.8.12 Data/Item/held_mystic_water.json"
    },
    "held_never_melt_ice": {
        "bagEffect": false,
        "cannotDrop": false,
        "eventsByHook": {
            "OnActions": [
                {
                    "$type": "PMDC.Dungeon.MultiplyElementEvent, PMDC",
                    "Denominator": 5,
                    "Msg": false,
                    "MultElement": "ice",
                    "Numerator": 6
                }
            ]
        },
        "id": "held_never_melt_ice",
        "itemStates": [
            "PMDC.Dungeon.EquipState, PMDC",
            "PMDC.Dungeon.HeldState, PMDC"
        ],
        "maxStack": 0,
        "mvpImpl": {},
        "mvpSupport": true,
        "name": "Never-Melt Ice",
        "notas": "",
        "price": 500,
        "source": "PMDO 0.8.12 Data/Item/held_never_melt_ice.json"
    },
    "held_pass_scarf": {
        "bagEffect": false,
        "cannotDrop": false,
        "eventsByHook": {},
        "id": "held_pass_scarf",
        "itemStates": [
            "PMDC.Dungeon.EquipState, PMDC",
            "PMDC.Dungeon.HeldState, PMDC"
        ],
        "maxStack": 0,
        "mvpImpl": {},
        "mvpSupport": false,
        "name": "Pass Scarf",
        "notas": "",
        "price": 200,
        "source": "PMDO 0.8.12 Data/Item/held_pass_scarf.json"
    },
    "held_pierce_band": {
        "bagEffect": false,
        "cannotDrop": false,
        "eventsByHook": {
            "OnActions": [
                {
                    "$type": "PMDC.Dungeon.PierceEvent, PMDC",
                    "ItemsPierce": true,
                    "PierceEnemies": true,
                    "PierceWalls": false,
                    "SkillsPierce": true
                }
            ]
        },
        "id": "held_pierce_band",
        "itemStates": [
            "PMDC.Dungeon.EquipState, PMDC",
            "PMDC.Dungeon.HeldState, PMDC"
        ],
        "maxStack": 0,
        "mvpImpl": {},
        "mvpSupport": false,
        "name": "Pierce Band",
        "notas": "",
        "price": 500,
        "source": "PMDO 0.8.12 Data/Item/held_pierce_band.json"
    },
    "held_pink_bow": {
        "bagEffect": false,
        "cannotDrop": false,
        "eventsByHook": {
            "OnActions": [
                {
                    "$type": "PMDC.Dungeon.MultiplyElementEvent, PMDC",
                    "Denominator": 5,
                    "Msg": false,
                    "MultElement": "fairy",
                    "Numerator": 6
                }
            ]
        },
        "id": "held_pink_bow",
        "itemStates": [
            "PMDC.Dungeon.EquipState, PMDC",
            "PMDC.Dungeon.HeldState, PMDC"
        ],
        "maxStack": 0,
        "mvpImpl": {},
        "mvpSupport": true,
        "name": "Pink Bow",
        "notas": "",
        "price": 500,
        "source": "PMDO 0.8.12 Data/Item/held_pink_bow.json"
    },
    "held_pixie_plate": {
        "bagEffect": false,
        "cannotDrop": false,
        "eventsByHook": {
            "BeforeBeingHits": [
                {
                    "$type": "PMDC.Dungeon.MultiplyElementEvent, PMDC",
                    "Denominator": 2,
                    "Msg": false,
                    "MultElement": "fairy",
                    "Numerator": 1
                }
            ]
        },
        "id": "held_pixie_plate",
        "itemStates": [
            "PMDC.Dungeon.EquipState, PMDC",
            "PMDC.Dungeon.HeldState, PMDC"
        ],
        "maxStack": 0,
        "mvpImpl": {},
        "mvpSupport": true,
        "name": "Pixie Plate",
        "notas": "",
        "price": 1000,
        "source": "PMDO 0.8.12 Data/Item/held_pixie_plate.json"
    },
    "held_poison_barb": {
        "bagEffect": false,
        "cannotDrop": false,
        "eventsByHook": {
            "OnActions": [
                {
                    "$type": "PMDC.Dungeon.MultiplyElementEvent, PMDC",
                    "Denominator": 5,
                    "Msg": false,
                    "MultElement": "poison",
                    "Numerator": 6
                }
            ]
        },
        "id": "held_poison_barb",
        "itemStates": [
            "PMDC.Dungeon.EquipState, PMDC",
            "PMDC.Dungeon.HeldState, PMDC"
        ],
        "maxStack": 0,
        "mvpImpl": {},
        "mvpSupport": true,
        "name": "Poison Barb",
        "notas": "",
        "price": 500,
        "source": "PMDO 0.8.12 Data/Item/held_poison_barb.json"
    },
    "held_power_band": {
        "bagEffect": false,
        "cannotDrop": false,
        "eventsByHook": {
            "OnActions": [
                {
                    "$type": "PMDC.Dungeon.MultiplyCategoryEvent, PMDC",
                    "Category": 1,
                    "Denominator": 10,
                    "Numerator": 11
                }
            ]
        },
        "id": "held_power_band",
        "itemStates": [
            "PMDC.Dungeon.EquipState, PMDC",
            "PMDC.Dungeon.HeldState, PMDC"
        ],
        "maxStack": 0,
        "mvpImpl": {},
        "mvpSupport": false,
        "name": "Power Band",
        "notas": "",
        "price": 1000,
        "source": "PMDO 0.8.12 Data/Item/held_power_band.json"
    },
    "held_reunion_cape": {
        "bagEffect": false,
        "cannotDrop": false,
        "eventsByHook": {
            "AfterBeingHits": [
                {
                    "$type": "PMDC.Dungeon.HitCounterEvent, PMDC",
                    "BaseEvents": [
                        {
                            "$type": "PMDC.Dungeon.WarpToAllyEvent, PMDC"
                        }
                    ],
                    "Chance": 100,
                    "RequireContact": false,
                    "RequireDamage": true,
                    "RequireSurvive": true,
                    "Targets": 4
                }
            ]
        },
        "id": "held_reunion_cape",
        "itemStates": [
            "PMDC.Dungeon.EquipState, PMDC",
            "PMDC.Dungeon.HeldState, PMDC"
        ],
        "maxStack": 0,
        "mvpImpl": {},
        "mvpSupport": false,
        "name": "Reunion Cape",
        "notas": "",
        "price": 200,
        "source": "PMDO 0.8.12 Data/Item/held_reunion_cape.json"
    },
    "held_ring_target": {
        "bagEffect": false,
        "cannotDrop": false,
        "eventsByHook": {
            "OnEquips": [
                {
                    "$type": "PMDC.Dungeon.AutoCurseItemEvent, PMDC"
                }
            ],
            "TargetElementEffects": [
                {
                    "$type": "PMDC.Dungeon.NoImmunityEvent, PMDC"
                },
                {
                    "$type": "PMDC.Dungeon.NoResistanceEvent, PMDC"
                }
            ]
        },
        "id": "held_ring_target",
        "itemStates": [
            "PMDC.Dungeon.EquipState, PMDC",
            "PMDC.Dungeon.HeldState, PMDC"
        ],
        "maxStack": 0,
        "mvpImpl": {},
        "mvpSupport": false,
        "name": "Ring Target",
        "notas": "",
        "price": 250,
        "source": "PMDO 0.8.12 Data/Item/held_ring_target.json"
    },
    "held_scope_lens": {
        "bagEffect": false,
        "cannotDrop": false,
        "eventsByHook": {
            "OnActions": [
                {
                    "$type": "PMDC.Dungeon.BoostCriticalEvent, PMDC",
                    "AddCrit": 1
                }
            ]
        },
        "id": "held_scope_lens",
        "itemStates": [
            "PMDC.Dungeon.EquipState, PMDC",
            "PMDC.Dungeon.HeldState, PMDC"
        ],
        "maxStack": 0,
        "mvpImpl": {},
        "mvpSupport": false,
        "name": "Scope Lens",
        "notas": "",
        "price": 200,
        "source": "PMDO 0.8.12 Data/Item/held_scope_lens.json"
    },
    "held_sharp_beak": {
        "bagEffect": false,
        "cannotDrop": false,
        "eventsByHook": {
            "OnActions": [
                {
                    "$type": "PMDC.Dungeon.MultiplyElementEvent, PMDC",
                    "Denominator": 5,
                    "Msg": false,
                    "MultElement": "flying",
                    "Numerator": 6
                }
            ]
        },
        "id": "held_sharp_beak",
        "itemStates": [
            "PMDC.Dungeon.EquipState, PMDC",
            "PMDC.Dungeon.HeldState, PMDC"
        ],
        "maxStack": 0,
        "mvpImpl": {},
        "mvpSupport": true,
        "name": "Sharp Beak",
        "notas": "",
        "price": 500,
        "source": "PMDO 0.8.12 Data/Item/held_sharp_beak.json"
    },
    "held_shed_shell": {
        "bagEffect": false,
        "cannotDrop": false,
        "eventsByHook": {
            "BeforeStatusAdds": [
                {
                    "$type": "PMDC.Dungeon.PreventStatusCheck, PMDC",
                    "Message": {
                        "Key": "MSG_SHED_SHELL"
                    },
                    "StatusID": "immobilized"
                },
                {
                    "$type": "PMDC.Dungeon.PreventStatusCheck, PMDC",
                    "Message": {
                        "Key": "MSG_SHED_SHELL"
                    },
                    "StatusID": "wrap"
                },
                {
                    "$type": "PMDC.Dungeon.PreventStatusCheck, PMDC",
                    "Message": {
                        "Key": "MSG_SHED_SHELL"
                    },
                    "StatusID": "bind"
                },
                {
                    "$type": "PMDC.Dungeon.PreventStatusCheck, PMDC",
                    "Message": {
                        "Key": "MSG_SHED_SHELL"
                    },
                    "StatusID": "fire_spin"
                },
                {
                    "$type": "PMDC.Dungeon.PreventStatusCheck, PMDC",
                    "Message": {
                        "Key": "MSG_SHED_SHELL"
                    },
                    "StatusID": "whirlpool"
                },
                {
                    "$type": "PMDC.Dungeon.PreventStatusCheck, PMDC",
                    "Message": {
                        "Key": "MSG_SHED_SHELL"
                    },
                    "StatusID": "sand_tomb"
                },
                {
                    "$type": "PMDC.Dungeon.PreventStatusCheck, PMDC",
                    "Message": {
                        "Key": "MSG_SHED_SHELL"
                    },
                    "StatusID": "telekinesis"
                },
                {
                    "$type": "PMDC.Dungeon.PreventStatusCheck, PMDC",
                    "Message": {
                        "Key": "MSG_SHED_SHELL"
                    },
                    "StatusID": "clamp"
                },
                {
                    "$type": "PMDC.Dungeon.PreventStatusCheck, PMDC",
                    "Message": {
                        "Key": "MSG_SHED_SHELL"
                    },
                    "StatusID": "infestation"
                },
                {
                    "$type": "PMDC.Dungeon.PreventStatusCheck, PMDC",
                    "Message": {
                        "Key": "MSG_SHED_SHELL"
                    },
                    "StatusID": "magma_storm"
                }
            ]
        },
        "id": "held_shed_shell",
        "itemStates": [
            "PMDC.Dungeon.EquipState, PMDC",
            "PMDC.Dungeon.HeldState, PMDC"
        ],
        "maxStack": 0,
        "mvpImpl": {},
        "mvpSupport": false,
        "name": "Shed Shell",
        "notas": "",
        "price": 200,
        "source": "PMDO 0.8.12 Data/Item/held_shed_shell.json"
    },
    "held_shell_bell": {
        "bagEffect": false,
        "cannotDrop": false,
        "eventsByHook": {
            "AfterActions": [
                {
                    "$type": "PMDC.Dungeon.HPDrainEvent, PMDC",
                    "DrainFraction": 8
                }
            ]
        },
        "id": "held_shell_bell",
        "itemStates": [
            "PMDC.Dungeon.EquipState, PMDC",
            "PMDC.Dungeon.HeldState, PMDC"
        ],
        "maxStack": 0,
        "mvpImpl": {
            "afterAction": true
        },
        "mvpSupport": true,
        "name": "Shell Bell",
        "notas": "HPDrainEvent DrainFraction 8 em AfterActions.",
        "price": 200,
        "source": "PMDO 0.8.12 Data/Item/held_shell_bell.json"
    },
    "held_silk_scarf": {
        "bagEffect": false,
        "cannotDrop": false,
        "eventsByHook": {
            "OnActions": [
                {
                    "$type": "PMDC.Dungeon.MultiplyElementEvent, PMDC",
                    "Denominator": 5,
                    "Msg": false,
                    "MultElement": "normal",
                    "Numerator": 6
                }
            ]
        },
        "id": "held_silk_scarf",
        "itemStates": [
            "PMDC.Dungeon.EquipState, PMDC",
            "PMDC.Dungeon.HeldState, PMDC"
        ],
        "maxStack": 0,
        "mvpImpl": {},
        "mvpSupport": true,
        "name": "Silk Scarf",
        "notas": "",
        "price": 500,
        "source": "PMDO 0.8.12 Data/Item/held_silk_scarf.json"
    },
    "held_silver_powder": {
        "bagEffect": false,
        "cannotDrop": false,
        "eventsByHook": {
            "OnActions": [
                {
                    "$type": "PMDC.Dungeon.MultiplyElementEvent, PMDC",
                    "Denominator": 5,
                    "Msg": false,
                    "MultElement": "bug",
                    "Numerator": 6
                }
            ]
        },
        "id": "held_silver_powder",
        "itemStates": [
            "PMDC.Dungeon.EquipState, PMDC",
            "PMDC.Dungeon.HeldState, PMDC"
        ],
        "maxStack": 0,
        "mvpImpl": {},
        "mvpSupport": true,
        "name": "Silver Powder",
        "notas": "",
        "price": 500,
        "source": "PMDO 0.8.12 Data/Item/held_silver_powder.json"
    },
    "held_sky_plate": {
        "bagEffect": false,
        "cannotDrop": false,
        "eventsByHook": {
            "BeforeBeingHits": [
                {
                    "$type": "PMDC.Dungeon.MultiplyElementEvent, PMDC",
                    "Denominator": 2,
                    "Msg": false,
                    "MultElement": "flying",
                    "Numerator": 1
                }
            ]
        },
        "id": "held_sky_plate",
        "itemStates": [
            "PMDC.Dungeon.EquipState, PMDC",
            "PMDC.Dungeon.HeldState, PMDC"
        ],
        "maxStack": 0,
        "mvpImpl": {},
        "mvpSupport": true,
        "name": "Sky Plate",
        "notas": "",
        "price": 1000,
        "source": "PMDO 0.8.12 Data/Item/held_sky_plate.json"
    },
    "held_soft_sand": {
        "bagEffect": false,
        "cannotDrop": false,
        "eventsByHook": {
            "OnActions": [
                {
                    "$type": "PMDC.Dungeon.MultiplyElementEvent, PMDC",
                    "Denominator": 5,
                    "Msg": false,
                    "MultElement": "ground",
                    "Numerator": 6
                }
            ]
        },
        "id": "held_soft_sand",
        "itemStates": [
            "PMDC.Dungeon.EquipState, PMDC",
            "PMDC.Dungeon.HeldState, PMDC"
        ],
        "maxStack": 0,
        "mvpImpl": {},
        "mvpSupport": true,
        "name": "Soft Sand",
        "notas": "",
        "price": 500,
        "source": "PMDO 0.8.12 Data/Item/held_soft_sand.json"
    },
    "held_special_band": {
        "bagEffect": false,
        "cannotDrop": false,
        "eventsByHook": {
            "OnActions": [
                {
                    "$type": "PMDC.Dungeon.MultiplyCategoryEvent, PMDC",
                    "Category": 2,
                    "Denominator": 10,
                    "Numerator": 11
                }
            ]
        },
        "id": "held_special_band",
        "itemStates": [
            "PMDC.Dungeon.EquipState, PMDC",
            "PMDC.Dungeon.HeldState, PMDC"
        ],
        "maxStack": 0,
        "mvpImpl": {},
        "mvpSupport": false,
        "name": "Special Band",
        "notas": "",
        "price": 1000,
        "source": "PMDO 0.8.12 Data/Item/held_special_band.json"
    },
    "held_spell_tag": {
        "bagEffect": false,
        "cannotDrop": false,
        "eventsByHook": {
            "OnActions": [
                {
                    "$type": "PMDC.Dungeon.MultiplyElementEvent, PMDC",
                    "Denominator": 5,
                    "Msg": false,
                    "MultElement": "ghost",
                    "Numerator": 6
                }
            ]
        },
        "id": "held_spell_tag",
        "itemStates": [
            "PMDC.Dungeon.EquipState, PMDC",
            "PMDC.Dungeon.HeldState, PMDC"
        ],
        "maxStack": 0,
        "mvpImpl": {},
        "mvpSupport": true,
        "name": "Spell Tag",
        "notas": "",
        "price": 500,
        "source": "PMDO 0.8.12 Data/Item/held_spell_tag.json"
    },
    "held_splash_plate": {
        "bagEffect": false,
        "cannotDrop": false,
        "eventsByHook": {
            "BeforeBeingHits": [
                {
                    "$type": "PMDC.Dungeon.MultiplyElementEvent, PMDC",
                    "Denominator": 2,
                    "Msg": false,
                    "MultElement": "water",
                    "Numerator": 1
                }
            ]
        },
        "id": "held_splash_plate",
        "itemStates": [
            "PMDC.Dungeon.EquipState, PMDC",
            "PMDC.Dungeon.HeldState, PMDC"
        ],
        "maxStack": 0,
        "mvpImpl": {},
        "mvpSupport": true,
        "name": "Splash Plate",
        "notas": "",
        "price": 1000,
        "source": "PMDO 0.8.12 Data/Item/held_splash_plate.json"
    },
    "held_spooky_plate": {
        "bagEffect": false,
        "cannotDrop": false,
        "eventsByHook": {
            "BeforeBeingHits": [
                {
                    "$type": "PMDC.Dungeon.MultiplyElementEvent, PMDC",
                    "Denominator": 2,
                    "Msg": false,
                    "MultElement": "ghost",
                    "Numerator": 1
                }
            ]
        },
        "id": "held_spooky_plate",
        "itemStates": [
            "PMDC.Dungeon.EquipState, PMDC",
            "PMDC.Dungeon.HeldState, PMDC"
        ],
        "maxStack": 0,
        "mvpImpl": {},
        "mvpSupport": true,
        "name": "Spooky Plate",
        "notas": "",
        "price": 1000,
        "source": "PMDO 0.8.12 Data/Item/held_spooky_plate.json"
    },
    "held_sticky_barb": {
        "bagEffect": false,
        "cannotDrop": false,
        "eventsByHook": {
            "AfterActions": [
                {
                    "$type": "PMDC.Dungeon.OnAggressionEvent, PMDC",
                    "BaseEvents": [
                        {
                            "$type": "PMDC.Dungeon.ChipDamageEvent, PMDC",
                            "HPFraction": 12,
                            "Msg": {
                                "Key": null
                            },
                            "SkipAction": true,
                            "VFX": true
                        }
                    ]
                }
            ],
            "AfterHittings": [
                {
                    "$type": "PMDC.Dungeon.HitCounterEvent, PMDC",
                    "BaseEvents": [
                        {
                            "$type": "PMDC.Dungeon.SwitchHeldItemEvent, PMDC"
                        }
                    ],
                    "Chance": 100,
                    "RequireContact": true,
                    "RequireDamage": true,
                    "RequireSurvive": false,
                    "Targets": 6
                }
            ],
            "OnEquips": [
                {
                    "$type": "PMDC.Dungeon.AutoCurseItemEvent, PMDC"
                }
            ]
        },
        "id": "held_sticky_barb",
        "itemStates": [
            "PMDC.Dungeon.EquipState, PMDC",
            "PMDC.Dungeon.HeldState, PMDC"
        ],
        "maxStack": 0,
        "mvpImpl": {
            "afterAction": true,
            "afterHit": true,
            "onEquip": true
        },
        "mvpSupport": true,
        "name": "Sticky Barb",
        "notas": "HitCounterEvent com SwitchHeldItemEvent em AfterHittings; chip damage em AfterActions.",
        "price": 300,
        "source": "PMDO 0.8.12 Data/Item/held_sticky_barb.json"
    },
    "held_stone_plate": {
        "bagEffect": false,
        "cannotDrop": false,
        "eventsByHook": {
            "BeforeBeingHits": [
                {
                    "$type": "PMDC.Dungeon.MultiplyElementEvent, PMDC",
                    "Denominator": 2,
                    "Msg": false,
                    "MultElement": "rock",
                    "Numerator": 1
                }
            ]
        },
        "id": "held_stone_plate",
        "itemStates": [
            "PMDC.Dungeon.EquipState, PMDC",
            "PMDC.Dungeon.HeldState, PMDC"
        ],
        "maxStack": 0,
        "mvpImpl": {},
        "mvpSupport": true,
        "name": "Stone Plate",
        "notas": "",
        "price": 1000,
        "source": "PMDO 0.8.12 Data/Item/held_stone_plate.json"
    },
    "held_toxic_orb": {
        "bagEffect": false,
        "cannotDrop": false,
        "eventsByHook": {
            "AfterActions": [
                {
                    "$type": "PMDC.Dungeon.OnAggressionEvent, PMDC",
                    "BaseEvents": [
                        {
                            "$type": "PMDC.Dungeon.StatusBattleEvent, PMDC",
                            "AffectTarget": false,
                            "Anims": [],
                            "Anonymous": false,
                            "SelfInflicted": true,
                            "SilentCheck": true,
                            "StatusID": "poison_toxic",
                            "TriggerMsg": {
                                "Key": null
                            }
                        }
                    ]
                }
            ],
            "OnEquips": [
                {
                    "$type": "PMDC.Dungeon.AutoCurseItemEvent, PMDC"
                }
            ]
        },
        "id": "held_toxic_orb",
        "itemStates": [
            "PMDC.Dungeon.EquipState, PMDC",
            "PMDC.Dungeon.HeldState, PMDC"
        ],
        "maxStack": 0,
        "mvpImpl": {
            "afterAction": true,
            "onEquip": true
        },
        "mvpSupport": true,
        "name": "Toxic Orb",
        "notas": "StatusBattleEvent poison_toxic auto-infligido em OnAggression (AfterActions).",
        "price": 300,
        "source": "PMDO 0.8.12 Data/Item/held_toxic_orb.json"
    },
    "held_toxic_plate": {
        "bagEffect": false,
        "cannotDrop": false,
        "eventsByHook": {
            "BeforeBeingHits": [
                {
                    "$type": "PMDC.Dungeon.MultiplyElementEvent, PMDC",
                    "Denominator": 2,
                    "Msg": false,
                    "MultElement": "poison",
                    "Numerator": 1
                }
            ]
        },
        "id": "held_toxic_plate",
        "itemStates": [
            "PMDC.Dungeon.EquipState, PMDC",
            "PMDC.Dungeon.HeldState, PMDC"
        ],
        "maxStack": 0,
        "mvpImpl": {},
        "mvpSupport": true,
        "name": "Toxic Plate",
        "notas": "",
        "price": 1000,
        "source": "PMDO 0.8.12 Data/Item/held_toxic_plate.json"
    },
    "held_trap_scarf": {
        "bagEffect": false,
        "cannotDrop": false,
        "eventsByHook": {
            "OnRefresh": [
                {
                    "$type": "PMDC.Dungeon.MiscEvent, PMDC",
                    "Effect": {
                        "$type": "PMDC.Dungeon.TrapState, PMDC"
                    }
                }
            ]
        },
        "id": "held_trap_scarf",
        "itemStates": [
            "PMDC.Dungeon.EquipState, PMDC",
            "PMDC.Dungeon.HeldState, PMDC"
        ],
        "maxStack": 0,
        "mvpImpl": {},
        "mvpSupport": false,
        "name": "Trap Scarf",
        "notas": "",
        "price": 200,
        "source": "PMDO 0.8.12 Data/Item/held_trap_scarf.json"
    },
    "held_twist_band": {
        "bagEffect": false,
        "cannotDrop": false,
        "eventsByHook": {
            "BeforeStatusAdds": [
                {
                    "$type": "PMDC.Dungeon.StatChangeCheck, PMDC",
                    "Boost": false,
                    "Drop": true,
                    "IncludeSelf": false,
                    "Message": {
                        "Key": "MSG_STAT_DROP_PROTECT"
                    },
                    "Stats": [
                        1,
                        3
                    ]
                }
            ]
        },
        "id": "held_twist_band",
        "itemStates": [
            "PMDC.Dungeon.EquipState, PMDC",
            "PMDC.Dungeon.HeldState, PMDC"
        ],
        "maxStack": 0,
        "mvpImpl": {},
        "mvpSupport": false,
        "name": "Twist Band",
        "notas": "",
        "price": 200,
        "source": "PMDO 0.8.12 Data/Item/held_twist_band.json"
    },
    "held_twisted_spoon": {
        "bagEffect": false,
        "cannotDrop": false,
        "eventsByHook": {
            "OnActions": [
                {
                    "$type": "PMDC.Dungeon.MultiplyElementEvent, PMDC",
                    "Denominator": 5,
                    "Msg": false,
                    "MultElement": "psychic",
                    "Numerator": 6
                }
            ]
        },
        "id": "held_twisted_spoon",
        "itemStates": [
            "PMDC.Dungeon.EquipState, PMDC",
            "PMDC.Dungeon.HeldState, PMDC"
        ],
        "maxStack": 0,
        "mvpImpl": {},
        "mvpSupport": true,
        "name": "Twisted Spoon",
        "notas": "",
        "price": 500,
        "source": "PMDO 0.8.12 Data/Item/held_twisted_spoon.json"
    },
    "held_warp_scarf": {
        "bagEffect": false,
        "cannotDrop": false,
        "eventsByHook": {
            "AfterBeingHits": [
                {
                    "$type": "PMDC.Dungeon.HitCounterEvent, PMDC",
                    "BaseEvents": [
                        {
                            "$type": "PMDC.Dungeon.RandomWarpEvent, PMDC",
                            "AffectTarget": true,
                            "Distance": 50,
                            "TriggerMsg": {
                                "Key": null
                            }
                        }
                    ],
                    "Chance": 100,
                    "RequireContact": false,
                    "RequireDamage": true,
                    "RequireSurvive": true,
                    "Targets": 4
                }
            ]
        },
        "id": "held_warp_scarf",
        "itemStates": [
            "PMDC.Dungeon.EquipState, PMDC",
            "PMDC.Dungeon.HeldState, PMDC"
        ],
        "maxStack": 0,
        "mvpImpl": {},
        "mvpSupport": false,
        "name": "Warp Scarf",
        "notas": "",
        "price": 200,
        "source": "PMDO 0.8.12 Data/Item/held_warp_scarf.json"
    },
    "held_weather_rock": {
        "bagEffect": false,
        "cannotDrop": false,
        "eventsByHook": {
            "OnRefresh": [
                {
                    "$type": "PMDC.Dungeon.MiscEvent, PMDC",
                    "Effect": {
                        "$type": "PMDC.Dungeon.ExtendWeatherState, PMDC"
                    }
                }
            ]
        },
        "id": "held_weather_rock",
        "itemStates": [
            "PMDC.Dungeon.EquipState, PMDC",
            "PMDC.Dungeon.HeldState, PMDC"
        ],
        "maxStack": 0,
        "mvpImpl": {},
        "mvpSupport": false,
        "name": "Weather Rock",
        "notas": "",
        "price": 1000,
        "source": "PMDO 0.8.12 Data/Item/held_weather_rock.json"
    },
    "held_wide_lens": {
        "bagEffect": false,
        "cannotDrop": false,
        "eventsByHook": {
            "OnActions": [
                {
                    "$type": "PMDC.Dungeon.MultiplyAccuracyEvent, PMDC",
                    "Denominator": 2,
                    "Numerator": 3
                }
            ]
        },
        "id": "held_wide_lens",
        "itemStates": [
            "PMDC.Dungeon.EquipState, PMDC",
            "PMDC.Dungeon.HeldState, PMDC"
        ],
        "maxStack": 0,
        "mvpImpl": {},
        "mvpSupport": false,
        "name": "Wide Lens",
        "notas": "",
        "price": 200,
        "source": "PMDO 0.8.12 Data/Item/held_wide_lens.json"
    },
    "held_x_ray_specs": {
        "bagEffect": false,
        "cannotDrop": false,
        "eventsByHook": {
            "OnRefresh": [
                {
                    "$type": "PMDC.Dungeon.SetSightEvent, PMDC",
                    "CharSight": true,
                    "Sight": 0
                },
                {
                    "$type": "PMDC.Dungeon.SeeCharsEvent, PMDC"
                }
            ]
        },
        "id": "held_x_ray_specs",
        "itemStates": [
            "PMDC.Dungeon.EquipState, PMDC",
            "PMDC.Dungeon.HeldState, PMDC"
        ],
        "maxStack": 0,
        "mvpImpl": {},
        "mvpSupport": false,
        "name": "X-Ray Specs",
        "notas": "",
        "price": 200,
        "source": "PMDO 0.8.12 Data/Item/held_x_ray_specs.json"
    },
    "held_zap_plate": {
        "bagEffect": false,
        "cannotDrop": false,
        "eventsByHook": {
            "BeforeBeingHits": [
                {
                    "$type": "PMDC.Dungeon.MultiplyElementEvent, PMDC",
                    "Denominator": 2,
                    "Msg": false,
                    "MultElement": "electric",
                    "Numerator": 1
                }
            ]
        },
        "id": "held_zap_plate",
        "itemStates": [
            "PMDC.Dungeon.EquipState, PMDC",
            "PMDC.Dungeon.HeldState, PMDC"
        ],
        "maxStack": 0,
        "mvpImpl": {},
        "mvpSupport": true,
        "name": "Zap Plate",
        "notas": "",
        "price": 1000,
        "source": "PMDO 0.8.12 Data/Item/held_zap_plate.json"
    },
    "held_zinc_band": {
        "bagEffect": false,
        "cannotDrop": false,
        "eventsByHook": {
            "BeforeBeingHits": [
                {
                    "$type": "PMDC.Dungeon.MultiplyCategoryEvent, PMDC",
                    "Category": 2,
                    "Denominator": 10,
                    "Numerator": 9
                }
            ]
        },
        "id": "held_zinc_band",
        "itemStates": [
            "PMDC.Dungeon.EquipState, PMDC",
            "PMDC.Dungeon.HeldState, PMDC"
        ],
        "maxStack": 0,
        "mvpImpl": {},
        "mvpSupport": false,
        "name": "Zinc Band",
        "notas": "",
        "price": 1000,
        "source": "PMDO 0.8.12 Data/Item/held_zinc_band.json"
    }
};
})();
