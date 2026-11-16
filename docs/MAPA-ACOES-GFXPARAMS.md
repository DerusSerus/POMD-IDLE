# Mapeamento de Ações de Animação (GFXParams.xml) — PMDO canônico

Gerado em 2026-11-13. Fonte canônica: `Base/GFXParams.xml` do PMDO instalado
(`C:\Users\Derus\Documents\Codex\2026-10-09\vam\outputs\PMD-Idle-Workspace\PMDOSetup\PMDO\Base\GFXParams.xml`),
carregado em ordem pelo `GraphicsManager.InitData` (RogueEssence, `Content/GraphicsManager.cs`),
que monta `List<CharFrameType> Actions` e os índices fixos:
`IdleAction=1`, `WalkAction=2`, `SleepAction=3`, `HurtAction=4`, `ChargeAction=6`.

## O que significa o índice

- O índice de cada `<Action>` na lista do XML é o `ActionType` serializado nos JSONs de skill.
- Dois formatos equivalentes no dump `Data/Skill/*.json`:
  - `"CharAnimData": { "$type": "RogueEssence.Dungeon.CharAnimFrameType, RogueEssence", "ActionType": 5 }` (ex.: `attack.json`, HitboxAction `AttackAction`);
  - `"CharAnim": 5` (numérico direto; ex.: `tackle.json`, HitboxAction `DashAction`).
- A coluna **Pose** do `docs/RELATORIO-SKILL-VFX-2026-11-13.md` é exatamente esse índice.
- `Dash=sim` = a pose é um avanço do personagem em direção ao alvo (lunge) no sprite.
- `Fallback` = se a sheet do personagem não tem a pose, o PMDO usa a ação indicada (encadeável; ex.: `Strike` cai para `Attack`).
- `CharAnimProcess` (ex.: Fly/Spin/Drop, `Process=0/1/2`) NÃO é índice desta lista — é outro tipo de dado serializado no campo `CharAnimData` com `$type` contendo `CharAnimProcess`. Ver seção A do mesmo relatório (7 REQ_CHK).

## Nota: pose 5 (Attack) vs pose 8 (Strike)

Ambas são a mesma família: golpe de contato com avanço (lunge, `Dash=sim`). A diferença é qual frame da sheet o PMDO usa:

- **5 = Attack**: raiz da árvore, sem fallback. É a pose de ataque básico, comum a todos os sprites PMDO. Usada por ~89 skills do relatório (Attack, Headbutt, Tackle, Take Down, Quick Attack, Double-Edge, Giga Impact, Volt Tackle, Extreme Speed, etc.).
- **8 = Strike**: pose "golpe seco". `Dash=sim`, fallback `Attack` (se a sheet não tem `Strike`, fica idêntica à pose 5). Usada por 19 skills do relatório (Pound, Retaliate, Hold Back, Bone Club, Crabhammer, Thief, Arm Thrust, Assurance, Punishment, Double Hit, Phantom Force, Zing Zap, Pyro Ball, Shadow Bone).

Implicação para o motor: mapear `Strike -> Attack` como fallback (igual ao PMDO) cobre o caso; poses fora das carregadas caem no ataque existente.

## Tabela completa (114 ações)

| Índice | Ação | Dash | Fallback |
|---|---|---|---|
| 0 | None | nao | — |
| 1 | Idle | nao | — |
| 2 | Walk | nao | — |
| 3 | Sleep | nao | — |
| 4 | Hurt | nao | — |
| 5 | Attack | sim | — |
| 6 | Charge | nao | — |
| 7 | Shoot | nao | Charge |
| 8 | Strike | sim | Attack |
| 9 | Chop | sim | Strike -> Attack |
| 10 | Scratch | sim | Slice -> Strike -> MultiStrike -> Attack |
| 11 | Punch | sim | Slap -> Strike -> MultiStrike -> Attack |
| 12 | Slap | sim | Strike -> MultiStrike -> Attack |
| 13 | Slice | sim | Scratch -> Strike -> MultiStrike -> Attack |
| 14 | MultiScratch | sim | MultiStrike -> Attack |
| 15 | MultiStrike | sim | Strike -> Attack |
| 16 | Uppercut | sim | Punch -> Slap -> Strike -> MultiStrike -> Attack |
| 17 | Ricochet | sim | Attack |
| 18 | Bite | sim | Attack |
| 19 | Shake | nao | FlapAround -> Hover -> Charge |
| 20 | Jab | sim | Attack |
| 21 | Kick | sim | Attack |
| 22 | Lick | sim | Attack |
| 23 | Slam | sim | Attack |
| 24 | Stomp | sim | Attack |
| 25 | Appeal | nao | Dance -> Shake -> Twirl -> Rotate |
| 26 | Dance | nao | FlapAround -> Hover -> Rotate |
| 27 | Twirl | nao | Rotate |
| 28 | TailWhip | nao | Rotate |
| 29 | Sing | nao | Sound -> Shoot -> Charge |
| 30 | Sound | nao | Shoot -> Charge |
| 31 | Rumble | nao | Charge |
| 32 | FlapAround | nao | Hover -> Charge |
| 33 | Gas | nao | Shoot -> Charge |
| 34 | Shock | nao | Emit -> Charge |
| 35 | Emit | nao | Shake -> Shoot -> Charge |
| 36 | SpAttack | nao | Shoot -> Charge |
| 37 | Withdraw | nao | Charge |
| 38 | RearUp | nao | Charge |
| 39 | Swell | nao | Charge |
| 40 | Swing | nao | — |
| 41 | Double | nao | — |
| 42 | Rotate | nao | — |
| 43 | Hop | nao | — |
| 44 | Hover | nao | Charge |
| 45 | QuickStrike | nao | Attack |
| 46 | EventSleep | nao | — |
| 47 | Wake | nao | Walk |
| 48 | Eat | nao | — |
| 49 | Tumble | nao | — |
| 50 | Pose | nao | None |
| 51 | Pull | nao | — |
| 52 | Pain | nao | Hurt |
| 53 | Float | nao | — |
| 54 | DeepBreath | nao | — |
| 55 | Nod | nao | — |
| 56 | Sit | nao | — |
| 57 | LookUp | nao | — |
| 58 | Sink | nao | — |
| 59 | Trip | nao | — |
| 60 | Laying | nao | — |
| 61 | LeapForth | nao | — |
| 62 | Head | nao | — |
| 63 | Cringe | nao | — |
| 64 | LostBalance | nao | — |
| 65 | TumbleBack | nao | — |
| 66 | HitGround | nao | — |
| 67 | Faint | nao | — |
| 68 | Fainted | nao | — |
| 69 | StandingUp | nao | — |
| 70 | DigIn | nao | — |
| 71 | DigOut | nao | — |
| 72 | Wiggle | nao | — |
| 73 | Yawn | nao | — |
| 74 | RaiseArms | nao | — |
| 75 | CarefulWalk | nao | — |
| 76 | Injured | nao | — |
| 77 | Jump | nao | — |
| 78 | Roar | nao | — |
| 79 | Wave | nao | — |
| 80 | Cry | nao | — |
| 81 | Bow | nao | — |
| 82 | Special0 | nao | — |
| 83 | Special1 | nao | — |
| 84 | Special2 | nao | — |
| 85 | Special3 | nao | — |
| 86 | Special4 | nao | — |
| 87 | Special5 | nao | — |
| 88 | Special6 | nao | — |
| 89 | Special7 | nao | — |
| 90 | Special8 | nao | — |
| 91 | Special9 | nao | — |
| 92 | Special10 | nao | — |
| 93 | Special11 | nao | — |
| 94 | Special12 | nao | — |
| 95 | Special13 | nao | — |
| 96 | Special14 | nao | — |
| 97 | Special15 | nao | — |
| 98 | Special16 | nao | — |
| 99 | Special17 | nao | — |
| 100 | Special18 | nao | — |
| 101 | Special19 | nao | — |
| 102 | Special20 | nao | — |
| 103 | Special21 | nao | — |
| 104 | Special22 | nao | — |
| 105 | Special23 | nao | — |
| 106 | Special24 | nao | — |
| 107 | Special25 | nao | — |
| 108 | Special26 | nao | — |
| 109 | Special27 | nao | — |
| 110 | Special28 | nao | — |
| 111 | Special29 | nao | — |
| 112 | Special30 | nao | — |
| 113 | Special31 | nao | — |
