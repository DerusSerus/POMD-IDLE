# Relatorio de Paridade Canonica de IA

Data: 2026-12-05
Fonte canonica: `third_party/PMDOSetup/PMDO/Data/AI/*.json` (37 arquivos) e `third_party/PMDC/PMDC/Dungeon/AI/AIPlan.cs`.
Teste executavel: `tools/test_paridade_ia_canonica_headless.cjs` (`node tools/test_paridade_ia_canonica_headless.cjs`).

## Como ler a tabela

`Plano(flags)` lista a sequencia canonica de planos e o campo `IQ` de cada plano. No PMDO/PMDC o campo `IQ` NAO e um nivel de inteligencia: e a mascara de bits `AIFlags` do plano (`AIPlan.cs`, `public AIFlags IQ`). Cada plano tem a sua mascara; durante a execucao valem as flags daquele plano, nao as da tatica inteira.

Bits (`src/entities/aiFlags.js`): TeamPartner 1, Cannibal 2, ItemGrabber 4, ItemMaster 8, KnowsMatchups 16, AttackToEscape 32, WontDisturb 64, TrapAvoider 128, PlayerSense 256.

## Matriz canonica (37 AIs)

| AI | Sequencia de planos (flags do plano) |
| --- | --- |
| avoid_trouble | AvoidFoes(413) > FollowLeader(413) > FindItem(413) > Explore(413) > Wait(413) |
| boss | AttackFoes(253) > FollowLeader(253) > Explore(253) > Wait(253) |
| fleeing | AvoidFoesCorner(192) > AttackFoes(64) > Explore(192) > Wait(192) |
| fleeing_legendary | FleeStairs(192) > AttackFoes(64) > Explore(192) > Wait(192) |
| get_away | AvoidAll(413) > Explore(413) > Wait(413) |
| go_after_foes | AttackFoes(413) > FollowLeader(413) > FindItem(413) > Explore(413) > Wait(413) |
| item_finder | AttackFoes(44) > FindItem(172) > FollowLeader(172) > Explore(172) > Wait(172) |
| lead_boss | LeadSkill(253) > Boss(253) > Wait(253) |
| loot_guard | AttackFoes(96) > FollowLeader(224) > Explore(224) > Wait(224) |
| lurker | AttackFoes(96) > Stalker(224) > Explore(224) > Wait(224) |
| mission_target | WaitPeriod(128) > Explore(128) > Wait(128) |
| moon_dance | CultDance(228) > AttackFoes(100) > FollowLeader(228) > Explore(228) > Wait(228) |
| patrol | AttackFoes(0) > StayInRange(128) > Explore(128) > Wait(128) |
| retreater | Retreater(160) > AttackFoes(68) > FollowLeader(196) > Explore(196) > Wait(196) |
| retreater_itemless | Retreater(160) > AttackFoes(64) > FollowLeader(192) > Explore(192) > Wait(192) |
| shopkeeper | WaitUntilMapStatus(157) > PreBuff(157) > AttackFoes(157) > AvoidAllies(157) > Explore(157) > Wait(157) |
| shuckle | WaitUntilMapStatus(157) > LeadSkill(157) > AttackFoes(157) > AvoidAllies(157) > Explore(157) > Wait(157) |
| slow_patrol | WaitPeriod(128) > StayInRange(128) > Explore(128) > Wait(128) |
| slow_wander | WaitPeriod(128) > FollowLeader(128) > Explore(128) > Wait(128) |
| split_up | AttackFoes(413) > FindItem(413) > Explore(413) > Wait(413) |
| staged_boss | Boss(253) > Wait(253) |
| stalker | AttackFoes(96) > Stalker(224) > Explore(224) > Wait(224) |
| stick_together | PrepareWithLeader(413) > AttackFoes(413) > FindItem(413) > Explore(413) > Wait(413) |
| super_flee_stairs | FleeStairs(128) > Explore(128) |
| thief | Thief(32) > AttackFoes(32) > Explore(160) > Wait(160) |
| tit_for_tat | WaitUntilAttacked(224) > AttackFoes(96) > Wait(224) |
| turret | Prepare(128) > Wait(128) |
| wait_and_see | AttackFoes(32) > FollowLeader(160) > ExploreIfSeen(160) > Wait(160) |
| wait_attack | Prepare(128) > Wait(128) |
| wait_only | Wait(400) |
| wait_there | Prepare(413) > Wait(413) |
| wander_dumb | AttackFoes(36) > FollowLeader(164) > Explore(164) > Wait(164) |
| wander_dumb_itemless | AttackFoes(32) > FollowLeader(160) > Explore(160) > Wait(160) |
| wander_normal | AttackFoes(100) > FollowLeader(228) > Explore(228) > Wait(228) |
| wander_normal_itemless | AttackFoes(96) > FollowLeader(224) > Explore(224) > Wait(224) |
| wander_smart | PreBuff(108) > AttackFoes(108) > FollowLeader(236) > Explore(236) > Wait(236) |
| weird_tree | ExploreIfSeen(128) > WaitUntilAttacked(128) > AttackFoes(0) > Wait(128) |

## Fechado nesta rodada (2026-12-05)

- As 37 taticas canonicas agora existem com o ID canonico; as variantes `wander_dumb_itemless`, `wander_normal_itemless`, `retreater_itemless` e `wait_attack` deixaram de ser apelidos e viraram instancias proprias.
- Sequencia de planos corrigida em 7 taticas (`wander_dumb`, `wander_normal`, `wander_smart`, `item_finder`, `wait_and_see`, `retreater`, `super_flee_stairs`).
- Flags por plano (campo `IQ`) transcritas para `FLAGS_PLANOS_CANONICOS` em `src/entities/pokemonai.js`; o construtor de `AITactic` aplica a flag do plano e usa a flag da tatica apenas como fallback.
- Corrigidos campos divergentes: `SelfStatusRange` de `go_after_foes`, `split_up`, `stick_together` (0), `thief` e `weird_tree` (4); `RestrictedMobilityTypes` 14 em `mission_target` e no `Explore` de `super_flee_stairs`; `StairIds` em `fleeing_legendary` e `super_flee_stairs`.
- `FollowLeaderPlan` nao usa mais o alvo de combate como lider: sem `extra.lider` ou lista de time, o plano e no-op (evita monstro selvagem seguir o jogador).
- `ExplorePlan` passou a guardar `RestrictedMobilityTypes`/`RestrictMobilityPassable`; removido `return` morto em `WaitPlan`.

## Nucleo de decisao (A2, 2026-12-05)

Fonte: `AIPlan.cs` (`TryAttackChoice`, `TryDefaultAttackChoice`, `TryDumbAttackChoice`, `TryRandomMoveChoice`, `TryStatusMoveChoice`, `TryBestAttackChoice`, `GetActionValues`) e `AttackFoesPlan.cs` (`FillRangeTargets`, `comparePathValues`).

- `src/entities/aiChoices.js` agora monta os pools canônicos: total (skills + ataque básico, com acerto imaginado), ofensivos que acertam agora, status total e status/não-status que acertam agora.
- StandardAttack (pattern 0): somente o ataque básico.
- DumbAttack (pattern 1): sorteio ponderado entre skills e ataque básico (x2); acerto imaginado devolve null (movimento).
- RandomAttack (pattern 2): sorteia entre todos; se cair em imaginado, garante uma ofensiva que acerta agora; sem ela devolve null.
- StatusAttack (pattern 3): somente status; sem status útil (ou sorteado imaginado) devolve null, sem cair para ofensiva.
- SmartAttack (pattern 4): melhor de cada grupo (não-status e status) e sorteio uniforme entre a união, como `UpdateHighestIndices` + `rand.Next`.
- `PositionChoice` implementado em `AIRangeCalculator.escolherTileParaPosicao`: Approach não desvia; Close pega o tile de menor peso (mais próximo do alvo); Avoid o de maior peso (mais distante), com desempate pelo tile mais próximo do ator.
- `FillRangeTargets`: peso de linha corrigido para Dist8 (era manhattan x alcance) e ThrowAction passou a usar o quadrado da área, como no canônico.
- Cobertura: `tools/test_ai_nucleo_decisao_headless.cjs` (12 verificações).

### A3. Percepção canônica (concluída em 2026-12-05)
- `CharSight`/`TileSight`, raio e LoS já eram aplicados por `visao.podeVer`/`calcularFOV`; `AttackFoesPlan` já mantinha `targetLoc`.
- `SeeChars` (`SeeAllChars` do PMDO) passou a ser derivado do item equipado e do MapStatus ativo em `src/world/visao.js`: `held_x_ray_specs` (`OnRefresh` com `SetSightEvent` + `SeeCharsEvent`), `scanner` (FactionRefresh Player) e `monster_mansion` (todos).
- `respectPeers` canônico: `buscarCaminhoBFS`/`calcularProximoPasso`/`podePisarTileIA` aceitam a opção; `AttackFoesPlan` usa `!preThink`; `dungeon.verificarChaoCaminhavel` aceita `ignorarPersonagens` (`GetPathsPermissive`).
- Cobertura: `tools/test_ai_percepcao_headless.cjs` (28 verificações).

### A4. Fidelidade interna dos planos especiais (concluída em 2026-12-05)
- `AvoidPlan` reescrito como `DumbAvoid` fiel: `GetSeenCharacters(Alignment)`, fila de direções de `-1` (None) a `7` por soma de distâncias euclidianas, `Grid.IsDirBlocked` (diagonais bloqueadas só por terreno), `TrapAvoider` em `podePisarTileIA`, `respectPeers=!preThink`, pré-filtro de rank quando `RunFromAllies && !RunFromFoes` e `AbortIfCornered` decidindo `null`/`WAIT`.
- `RetreaterPlan` passou a derivar de `AvoidPlan`: `HP*Factor >= MaxHP` retorna `null`, exige inimigo visto e usa o slot com `SkillNum == "teleport"` (id 100 no motor) quando `!CantInteract`; sem teleporte delega ao `DumbAvoid`.
- `ThiefPlan` passou a derivar de `AvoidPlan`: `Initialize` captura o item original por ator e a fuga só ocorre com item equipado diferente e não vazio.
- `PreparePlan` cai para `AttackChoice.StandardAttack (0)` quando o `AttackPattern` não produz ação e retorna `null` sem alvo visível.
- `PreBuffPlan` usa o status `FirstMoveStatus` (statusAtual/voláteis/`_ultimoSlotUsado`) como marcador único e tenta apenas `AttackChoice.StatusAttack (3)`, sempre com alvo visível.
- `LeadSkillPlan` usa o slot 0 exato (sem trocar de slot), respeita `CantInteract` e o `FirstMoveStatus`.
- `CultDancePlan` consulta `MemberTeam.Players` do próprio time, exige o item dentro da visão de tile e dança na direção aproximada girando 45 graus (8 tentativas), sem pisar no item e com `Grid.IsDirBlocked`.
- `StalkerPlan` usa `DarkRange + 1` como alcance (80 quando suspeito), persegue o membro do time ativo mais próximo e tenta a direção aproximada, componentes na ordem da maior diferença e `DownLeft`/`DownRight` nos cardeais, com `respectPeers=!preThink`.
- Cobertura: `tools/test_ai_planos_especiais_headless.cjs` (28 verificações).
- Pendência assumida: `Tile.BlockLight`/terreno `BlockLight` ainda não existe no motor, então a checagem de escuridão do `StalkerPlan` fica para B3/B7; o motor mantém o fallback de perseguição nas 8 direções.

### A5. Itens/equipe/especiais (concluída em 2026-12-05)
- Classificação canônica de itens gerada dos `Data/Item/*.json` (82 itens com `BerryState`/`SeedState`/`WandState`/`AmmoState` ou `SortCategory 10`) em `src/data/itensClassificacaoPmdo.js`, por `tools/gerarClassificacaoItensPmdo.js`; os status referenciados são lidos de `Data/Status/*.json` (`MajorStatusState`/`BadStatusState` = debuff).
- `src/entities/aiItens.js` (`AIItensCanonicos`) implementa `GetItemUseValues` (Berry/Seed/Wand/cat10) e `GetItemThrowValues` (Berry/Seed/Ammo) de `AIPlan.cs`.
- `_tentarUsarItemTatico` usa a classificação: cura/status/PP/comida/buff no próprio ator, wand/debuff e arremesso em inimigo na linha (8 direções) com o aliado virado para o alvo. Orbs ficam fora do canônico; `orb_rebound` mantém o comportamento tático aprovado como adaptação declarada.
- `usarItemEquipado` consome o slot Held via `_consumirItemUsado`; `usarItemDoInventario`, `usarWand` e `usarItemArremessado` aceitam `consumirEquipado`.
- `ThiefPlan`/`WaitUntilMapStatusPlan("thief")` e as táticas `thief`/`shopkeeper` já estavam alinhados; `shopSystem.marcarThief` aplica `thief`, hostiliza o lojista e aciona guardas (`shopping`/`shop_security` auditados).
- Ordens de equipe: exatamente as 6 táticas `Assignable` do canônico (`stick_together`, `go_after_foes`, `avoid_trouble`, `get_away`, `split_up`, `wait_there`). Resgate: alvo neutro com `slow_wander`; `mission_target` canônico.
- Cobertura: `tools/test_ai_itens_headless.cjs` (38 verificações) e `tools/test_ai_especiais_headless.cjs` (34 verificações).

### A6. Cenários de ponta a ponta (concluída em 2026-12-05)
- `tools/test_ai_cenarios_headless.cjs` (16 verificações) chama `AITactic.processarTurno`, ou seja, valida o pipeline real (planos em sequência, flags da tática e motor de escolha), não só as classes isoladas.
- Skill choice: `GO_AFTER_FOES` com `KnowsMatchups` força `SmartAttack (4)` e escolhe a melhor ofensiva em alcance.
- Fuga: `RETREATER` recua com `HP * Factor < MaxHP`, escolhe direção que não aproxima do inimigo e não recua com HP cheio.
- Seguir líder: `STICK_TOGETHER`/`PrepareWithLeaderPlan` anda em direção ao líder e devolve `WAIT` ao alcançar o tile, sem pisar nele.
- Pegar item: `ITEM_FINDER`/`FindItemPlan` caminha, coleta e equipa; respeita `DontWantItem` (NPC com Held ocupado), `includeMoney` (dinheiro só com a flag) e `Price > 0`.
- Evitar armadilha: `TrapAvoider` bloqueia a única saída com armadilha não revelada (`WAIT`); sem a flag a IA pisa na armadilha, como no canônico.
- Correção canônica: `FindItemPlan` passou a pular dinheiro quando `includeMoney=false` e itens com preço (`FindItemPlan.cs` 66-83).

## Pendências canônicas (Fase B)

- B1: matriz de GenSteps por zona (`Data/Zone/*.json`) e suporte JS.
- B2: executor de GenSteps orientado por dados.
- B3: layouts/conectividade e luz (a pendência do `StalkerPlan` com escuridão canônica fica aqui).
- B4: spawns canônicos por tabela/passo do andar.
- B5: salas especiais (boss, monster house, shop, treasure, rescue/mystery).
- B6: respawn/visão/determinismo (seed).
- B7: validação por zona/andar.

## Diferenca de adaptacao IDLE

- `spam_attack` existe no motor mas nao em `Data/AI/*.json`; fica como tatica exclusiva do IDLE e nao entra na matriz canonica.
