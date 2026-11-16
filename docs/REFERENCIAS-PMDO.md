# Índice de Referências Canônicas PMDO (Pokémon Mystery Dungeon Origins)

Este documento centraliza as referências locais e links oficiais do projeto no GitHub para consulta direta, evitando buscas recursivas.

---

## 1. Repositórios Oficiais no GitHub
- **PMDO (Repositório Principal)**: [https://github.com/audinowho/PMDO](https://github.com/audinowho/PMDO)
- **RogueEssence (Motor de Masmorra e IA)**: [https://github.com/Audino/RogueEssence](https://github.com/Audino/RogueEssence)
- **PMDODump (Assets e Gerador de Dados)**: [https://github.com/audinowho/PMDODump](https://github.com/audinowho/PMDODump)
- **SpriteCollab (Acervo de Sprites e Retratos)**: [https://github.com/PMDCollab/SpriteCollab](https://github.com/PMDCollab/SpriteCollab)

---

## 2. Pasta Local de Inteligência Artificial (`Data/AI/`)
**Caminho Absoluto Local**:
`C:\Users\Derus\Documents\Codex\2026-10-09\vam\outputs\PMD-Idle-Workspace\PMDOSetup\PMDO\Data\AI\`

### Principais Arquivos de Táticas:
| Tática | Arquivo JSON | Estágios / Planos Contidos | Comportamento Canônico |
|---|---|---|---|
| **Dumb Wander** | `wander_dumb.json` | `AttackFoesPlan`, `FollowLeaderPlan`, `ExplorePlan`, `WaitPlan` | Inimigo selvagem comum: avança e ataca quem estiver perto (`AttackPattern: 1`, `PositionPattern: 0`). |
| **Normal Wander** | `wander_normal.json` | `AttackFoesPlan`, `FollowLeaderPlan`, `ExplorePlan`, `WaitPlan` | Inimigo padrão: aproximação com desvio e ataque balanceado (`PositionPattern: 1 / Close`). |
| **Smart Wander** | `wander_smart.json` | `PreBuffPlan`, `AttackFoesPlan`, `FollowLeaderPlan`, `ExplorePlan`, `WaitPlan` | Inimigo inteligente: mantém distância ideal para golpes de alcance (`PositionPattern: 2 / Avoid`). |
| **Wait Only** | `wait_only.json` | `WaitPlan` | Permanece imóvel até sofrer dano ou ser provocado. |
| **Stick Together** | `stick_together.json` | `PrepareWithLeaderPlan`, `AttackFoesPlan`, `FindItemPlan`, `ExplorePlan`, `WaitPlan` | IA de parceiro de equipe que segue o líder e não se distancia. |
| **Go After Foes** | `go_after_foes.json` | `AttackFoesPlan`, `FollowLeaderPlan`, `FindItemPlan`, `ExplorePlan`, `WaitPlan` | Prioriza caçar inimigos visíveis. |

---

## 3. Estrutura dos Estágios de IA no RogueEssence / PMDO

No RogueEssence, cada `AITactic` executa seus planos em cascata. O primeiro plano que retornar uma ação válida para o turno é executado:

1. **`AttackFoesPlan`**:
   - `AttackPattern`: `0` (None), `1` (DumbAttack - golpe básico/simples), `2` (RandomAttack - escolhe golpe aleatório), `3` (SmartAttack - escolhe fraqueza elemental).
   - `PositionPattern`: `0` (Approach - avança diretamente para corpo a corpo), `1` (Close - aproxima-se mantendo cobertura), `2` (Avoid - mantém distância para golpes e projéteis).
   - `AttackRange`: Raio em SQMs para engajar combate (ex: 4 blocos).
   - `AbandonRangeOnHit`: Se for atacado fora do alcance, recalcula o engajamento imediatamente.
2. **`FollowLeaderPlan`**:
   - Se o ator tiver um líder ou parceiro, navega para ficar a 1-2 passos dele.
3. **`ExplorePlan` / `WanderPlan`**:
   - Vadeia pela sala ou corredor mantendo o impulso de direção atual e desviando de quinas e paredes.
4. **`WaitPlan`**:
   - Se nenhum plano anterior gerar movimento válido, repousa sem bloquear ou travar o turno do jogo.

