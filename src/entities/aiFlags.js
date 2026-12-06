// AIFlags e tabelas de tacticas transcritas de third_party/PMDC/PMDC/Dungeon/AI/AIPlan.cs
// e third_party/PMDODump/DataGenerator/Data/AIInfo.cs (PMDO 0.8.12).
// TrapAvoider e aplicado por ultimo a cada plano no canonico; por isso faz parte das flags da tatica.
(function () {
  'use strict';
  const AIFlags = {
    None: 0, TeamPartner: 1, Cannibal: 2, ItemGrabber: 4, ItemMaster: 8,
    KnowsMatchups: 16, AttackToEscape: 32, WontDisturb: 64,
    TrapAvoider: 128, PlayerSense: 256,
    tem(flags, bit) { return (Number(flags) & bit) === bit; }
  };
  const TATICAS_AI_CANONICAS = {
    stick_together: { id: 'stick_together', nome: "Stick Together", flags: AIFlags.TeamPartner | AIFlags.ItemGrabber | AIFlags.ItemMaster | AIFlags.KnowsMatchups | AIFlags.TrapAvoider | AIFlags.PlayerSense },
    go_after_foes: { id: 'go_after_foes', nome: "Go After Foes", flags: AIFlags.TeamPartner | AIFlags.ItemGrabber | AIFlags.ItemMaster | AIFlags.KnowsMatchups | AIFlags.TrapAvoider | AIFlags.PlayerSense },
    split_up: { id: 'split_up', nome: "Split Up", flags: AIFlags.TeamPartner | AIFlags.ItemGrabber | AIFlags.ItemMaster | AIFlags.KnowsMatchups | AIFlags.TrapAvoider | AIFlags.PlayerSense },
    avoid_trouble: { id: 'avoid_trouble', nome: "Avoid Trouble", flags: AIFlags.TeamPartner | AIFlags.ItemGrabber | AIFlags.ItemMaster | AIFlags.KnowsMatchups | AIFlags.TrapAvoider | AIFlags.PlayerSense },
    get_away: { id: 'get_away', nome: "Get Away", flags: AIFlags.TeamPartner | AIFlags.ItemGrabber | AIFlags.ItemMaster | AIFlags.KnowsMatchups | AIFlags.TrapAvoider | AIFlags.PlayerSense },
    wait_there: { id: 'wait_there', nome: "Wait There", flags: AIFlags.TeamPartner | AIFlags.ItemGrabber | AIFlags.ItemMaster | AIFlags.KnowsMatchups | AIFlags.TrapAvoider | AIFlags.PlayerSense },
    wait_only: { id: 'wait_only', nome: "Wait Only", flags: AIFlags.KnowsMatchups | AIFlags.TrapAvoider | AIFlags.PlayerSense },
    wander_normal: { id: 'wander_normal', nome: "Normal Wander", flags: AIFlags.ItemGrabber | AIFlags.AttackToEscape | AIFlags.WontDisturb | AIFlags.TrapAvoider },
    wait_attack: { id: 'wait_attack', nome: "Wait Attack", flags: AIFlags.TrapAvoider },
    patrol: { id: 'patrol', nome: "Patrol", flags: AIFlags.TrapAvoider },
    weird_tree: { id: 'weird_tree', nome: "Weird Tree", flags: AIFlags.TrapAvoider },
    thief: { id: 'thief', nome: "Thief", flags: AIFlags.AttackToEscape | AIFlags.TrapAvoider },
    wander_dumb_itemless: { id: 'wander_dumb_itemless', nome: "Itemless Dumb Wander", flags: AIFlags.AttackToEscape | AIFlags.TrapAvoider },
    retreater: { id: 'retreater', nome: "Retreater", flags: AIFlags.ItemGrabber | AIFlags.AttackToEscape | AIFlags.WontDisturb | AIFlags.TrapAvoider },
    staged_boss: { id: 'staged_boss', nome: "Staged Boss", flags: AIFlags.TeamPartner | AIFlags.ItemGrabber | AIFlags.ItemMaster | AIFlags.KnowsMatchups | AIFlags.AttackToEscape | AIFlags.WontDisturb | AIFlags.TrapAvoider },
    item_finder: { id: 'item_finder', nome: "Item Finder", flags: AIFlags.ItemGrabber | AIFlags.ItemMaster | AIFlags.AttackToEscape | AIFlags.TrapAvoider },
    wander_dumb: { id: 'wander_dumb', nome: "Dumb Wander", flags: AIFlags.ItemGrabber | AIFlags.AttackToEscape | AIFlags.TrapAvoider },
    wander_smart: { id: 'wander_smart', nome: "Smart Wander", flags: AIFlags.ItemGrabber | AIFlags.ItemMaster | AIFlags.AttackToEscape | AIFlags.WontDisturb | AIFlags.TrapAvoider },
    tit_for_tat: { id: 'tit_for_tat', nome: "Tit for Tat", flags: AIFlags.AttackToEscape | AIFlags.WontDisturb | AIFlags.TrapAvoider },
    loot_guard: { id: 'loot_guard', nome: "Loot Guard", flags: AIFlags.AttackToEscape | AIFlags.WontDisturb | AIFlags.TrapAvoider },
    boss: { id: 'boss', nome: "Boss", flags: AIFlags.TeamPartner | AIFlags.ItemGrabber | AIFlags.ItemMaster | AIFlags.KnowsMatchups | AIFlags.AttackToEscape | AIFlags.WontDisturb | AIFlags.TrapAvoider },
    slow_wander: { id: 'slow_wander', nome: "Slow Wander", flags: AIFlags.TrapAvoider },
    slow_patrol: { id: 'slow_patrol', nome: "Slow Patrol", flags: AIFlags.TrapAvoider },
    shopkeeper: { id: 'shopkeeper', nome: "Shopkeeper", flags: AIFlags.TeamPartner | AIFlags.ItemGrabber | AIFlags.ItemMaster | AIFlags.KnowsMatchups | AIFlags.TrapAvoider },
    shuckle: { id: 'shuckle', nome: "Shuckle", flags: AIFlags.TeamPartner | AIFlags.ItemGrabber | AIFlags.ItemMaster | AIFlags.KnowsMatchups | AIFlags.TrapAvoider },
    turret: { id: 'turret', nome: "Turret", flags: AIFlags.TrapAvoider },
    wait_and_see: { id: 'wait_and_see', nome: "Wait and See", flags: AIFlags.AttackToEscape | AIFlags.TrapAvoider },
    moon_dance: { id: 'moon_dance', nome: "Moon Dance", flags: AIFlags.ItemGrabber | AIFlags.AttackToEscape | AIFlags.WontDisturb | AIFlags.TrapAvoider },
    lead_boss: { id: 'lead_boss', nome: "Lead Boss", flags: AIFlags.TeamPartner | AIFlags.ItemGrabber | AIFlags.ItemMaster | AIFlags.KnowsMatchups | AIFlags.AttackToEscape | AIFlags.WontDisturb | AIFlags.TrapAvoider },
    mission_target: { id: 'mission_target', nome: "Mission Target", flags: AIFlags.TrapAvoider },
    super_flee_stairs: { id: 'super_flee_stairs', nome: "Super Flee Stairs", flags: AIFlags.TrapAvoider },
    wander_normal_itemless: { id: 'wander_normal_itemless', nome: "Itemless Normal Wander", flags: AIFlags.AttackToEscape | AIFlags.WontDisturb | AIFlags.TrapAvoider },
    retreater_itemless: { id: 'retreater_itemless', nome: "Itemless Retreater", flags: AIFlags.AttackToEscape | AIFlags.WontDisturb | AIFlags.TrapAvoider },
    fleeing_legendary: { id: 'fleeing_legendary', nome: "Fleeing Legendary", flags: AIFlags.WontDisturb | AIFlags.TrapAvoider },
    stalker: { id: 'stalker', nome: "Stalker", flags: AIFlags.AttackToEscape | AIFlags.WontDisturb | AIFlags.TrapAvoider },
    lurker: { id: 'lurker', nome: "Lurker", flags: AIFlags.AttackToEscape | AIFlags.WontDisturb | AIFlags.TrapAvoider },
    fleeing: { id: 'fleeing', nome: "Fleeing", flags: AIFlags.WontDisturb | AIFlags.TrapAvoider }
  };
  window.AIFlags = AIFlags;
  window.TATICAS_AI_CANONICAS = TATICAS_AI_CANONICAS;
})();
