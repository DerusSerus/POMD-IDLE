# Checklist de Teste Visual - Hitbox/FX (2026-11-22)

## Contexto

- Data: 2026-11-22 (atualizado em 2026-11-24)
- Branch: `main` (working tree com alterações não commitadas)
- Objetivo: validar visualmente as correções parciais de BurstTiles/explosão, AttackAction WideAngle, DashAction wide/front-corners/blockedDiagonal, ProjectileAction boomerang/rays e OffsetAction área/burst/lag.
- Status: **smoke tests lógicos em Node/VM executados; correções parciais aplicadas em 2026-11-24; validação visual no navegador pendente**.

## Resumo para você testar (atualizado 2026-11-24)

### Já resolvido no código
- **AttackAction WideAngle** (`src/combat/attackArea.js`): alinhado ao `CharAction.cs` do fork PMDC. `Front (wa=0)` só frente; `Wide (wa=2)` adiciona cantos frontais `dir+1,dir+7`; `Around (wa>=3)` cobre 8 adjacentes. `FrontAndCorners (wa=1)` não tem branch explícito no fork inspecionado — aproximação conservadora = Wide (**limitação canônica registrada**). `node --check` e smoke Node/VM OK.
- **Turno de ação não-atacante** (`src/turns/turnos.js`): jogador agora espera resolução pendente (Apricorn/item arremessado) antes de inimigos agirem. `node --check` OK.
- **Dummy lento** (`src/debug/dev.js`): `movementSpeed = -6` e estágio `spd -3` no spawn. `node --check` OK.
- **Mapa Debug 30x30 sem auto-respawn** (`src/world/dungeon.js`, `src/world/respawn.js`): flag `window.mapaDebugSemCriaturas` respeitada. `node --check` OK.
- **Spawn de item em sala única/debug** (`src/world/itensChao.js`): não bloqueia sala inteira da escada quando há só uma sala. `node --check` OK.

### Pendente (precisa correção dedicada / limitação canônica)
- **DashAction `blockedDiagonal/canto` 1:1**: falta `ShotBlocked/GetRangeBlock`.
- **ProjectileAction boomerang re-hit temporal/físico 1:1**: dedupe atual evita double-hit.
- **OffsetAction `LagBehindTime/TileEmitter/BurstTiles` temporal completo**.
- **ExplosionData/BurstTiles cobertura canônica completa** (`ExplosionData/AreaLimit/BurstOnWall`).
- **FrontAndCorners canônico real**: confirmar comportamento no PMDO; fork inspecionado sem branch explícito.

### O que testar no navegador (Ctrl+F5)
- **AttackAction coverage**: 15 Cut, 21 Slam, 91 Dig, 223 Dynamic Punch, 200 Outrage. Verificar se Wide = cantos frontais e se FrontAndCorners deveria diferir no PMDO real.
- **BurstTiles/explosão**: 200, 223, 740, 893. Sem dano duplicado; sem FX/explosão em miss.
- **DashAction**: 17, 19, 25, 143, 340. Parada hit/parede, cantos diagonais, laterais.
- **ProjectileAction**: 155, 42, 85. Rays, boomerang sem duplicação indevida, sem FX em miss.
- **OffsetAction**: 83, 94, 157, 740. Centro/área, lag, FX só após acerto.
- **Regressões desta sessão**: Apricorn/recrutamento antes de inimigos agirem; Dummy lento; Mapa Debug 30x30 sem mobs; item spawn no debug.

## Como testar

### Preparação

1. Abra `jogo.html` no navegador com **Ctrl+F5** (hard refresh) para garantir cache limpo.
2. Abra o Console do navegador (`F12` > Console) e deixe visível durante os testes. Procure erros JS e logs `[DEV]` inesperados.
3. Use o **DevTool** para preparar o cenário:
   - Dê a skill desejada ao Pokémon controlado (ou ao inimigo, se o caso exigir).
   - Posicione atacante e alvos no grid conforme o "Setup sugerido".
   - Se necessário, ajuste HP/status para evitar mortes acidentais e isolar o comportamento da hitbox.
4. Tenha dois tipos de cenário prontos: **acerto** (alvo na área válida) e **miss/bloqueio** (fora do range, fora da área, atrás de parede/canto, conforme a skill).

### Procedimento padrão (repetir para cada skill)

1. **Montar setup**: posicione atacante, alvo(s), parede/canto conforme a linha da tabela.
2. **Direção**: confirme que o atacante está virado para a direção correta (a direção do olhar importa para linha, dash, attack, projectile e offset).
3. **Teste de acerto**: execute a skill.
   - Conferir quais tiles/personagens foram atingidos.
   - Conferir se dano/hit não duplicou no mesmo alvo.
   - Conferir timing: lag, explosão, HitFX/TileFX aparecem no momento esperado.
4. **Teste de miss/bloqueio**: execute a mesma skill em condição inválida.
   - Sem alvo válido: não deve causar dano.
   - HitFX/TileFX não devem disparar como acerto confirmado.
   - Observar se não há explosão/efeito indevido.
5. **Teste de borda**: quando aplicável, repetir perto de parede, canto diagonal ou com múltiplos alvos.
6. **Console**: anotar qualquer erro novo, stack trace ou comportamento estranho.

### O que registrar se falhar

- ID e nome da skill.
- Posição/direção do atacante e do(s) alvo(s).
- Setup (parede/canto, número de alvos, acerto ou miss).
- Tiles/personagens esperados vs reais.
- Houve duplicação de dano/hit? (sim/não).
- FX apareceu no momento errado? (antes do acerto, no miss, explosão deslocada etc.).
- Print/vídeo curto e erro do console, se houver.

## Smoke lógico já executado (Node/VM)

Script temporário fora do repo (`C:\Users\Derus\AppData\Local\Temp\opencode\smoke-hitbox.js` / smoke ad-hoc), carregando `src/combat/attackArea.js` com mocks mínimos. **Não valida animação/VFX/fila de dano real**.

- `node --check src/combat/attackArea.js`: passou.
- `node --check src/turns/turnos.js`: passou.
- `node --check src/debug/dev.js`: passou.
- BurstTiles: sem duplicata de alvo no caso simples.
- AttackAction (corrigido 2026-11-24): Front=[front], FrontCorners/Wide=[cantos frontais + frente], Around=[8 adjacentes]. Wide alinhado ao fork PMDC; FrontAndCorners permanece limitação sem branch explícito.
- Dash wide + stopAtHit: parou no hit central e incluiu alvo lateral coberto.
- Boomerang: sem duplicatas na lista retornada.
- Rays: 3 raios (`rays=1`) retornaram alvos nas 3 direções.
- Offset: `hitArea=3` retornou área 3x3.

## Limitações conhecidas (não declarar 1:1 canônico)

- **BurstTiles**: `TileAlignment` completo não está mapeado no runtime JS; regra conservadora (alvo/parede). Cobre os 4 casos do dump, mas não garante todos os enums.
- **AttackAction Front/FrontAndCorners/Wide**: `Wide` alinhado ao fork PMDC (cantos frontais dir+1/dir+7). `FrontAndCorners` sem branch explícito no fork — **limitação canônica** (aproximação = Wide). `ShotBlocked` de frente para `wa==0` existe; cobertura diagonal completa não é 1:1.
- **DashAction blockedDiagonal/canto**: aproximação; `ShotBlocked(..., blockedDiagonal, ...)` não foi portado 1:1. Pendente.
- **ProjectileAction Boomerang**: retorno explícito modelado, mas deduplicado para evitar double-hit no pipeline atual; não valida ordem temporal/física 1:1.
- **OffsetAction**: landing ainda heurístico; `LagBehindTime/TileEmitter/BurstTiles` não têm contrato temporal completo no resolver.
- **Explosão**: flood fill/cobertura aproximada; não 1:1 para todas as regras de `ExplosionData/AreaLimit/BurstOnWall`.
- **FX pipeline**: HitFX/TileFX foram movidos para pós-acerto confirmado, mas explosão/preActions/HitCharAction ainda não estão em timeline única canônica.

## Skills para teste visual

| Prioridade | ID | Skill | Tipo | Params relevantes | Setup sugerido | O que observar |
|---|---:|---|---|---|---|---|
| Alta | 200 | Outrage | AttackAction | `wa=0, burst=2, range=null` | Alvo 1 tile à frente; depois teste sem alvo válido (miss). | BurstTiles/explosão no tile correto; sem hit duplicado; sem explosão/HitFX em miss. |
| Alta | 223 | Dynamic Punch | AttackAction | `wa=1, burst=1` | Alvo à frente e alvos nos cantos frontais; teste também miss. | FrontAndCorners + BurstTiles; cobertura dos cantos frontais; explosão no alvo/tile esperado. |
| Alta | 740 | Sparkly Swirl | OffsetAction | `hitArea=3, burst=2, range=4` | Alvo a até 4 tiles; coloque inimigos em área 3x3 ao redor do ponto de impacto. | Offset landing, área 3x3, burst/explosão; sem FX antes de confirmar acerto. |
| Alta | 893 | Gigaton Hammer | AttackAction | `wa=1, burst=2, lag=3` | Alvo à frente com possíveis alvos nos cantos frontais. | BurstTiles + lag; confirmar delay/impacto e ausência de duplicação. |
| Alta | 15 | Cut | AttackAction | `wa=3` (Around) | Cerque o usuário com inimigos nas 8 direções adjacentes. | Cobertura ao redor do usuário; atinge 8 direções esperadas sem pegar tiles indevidos. |
| Média | 21 | Slam | AttackAction | `wa=2` (Wide) | Alvos à frente e cantos frontais (DownRight/DownLeft). | Cobertura Wide conforme fork PMDC; FrontAndCorners sem branch explícito (aprox.=Wide). |
| Média | 91 | Dig | AttackAction | `wa=1` (FrontAndCorners) | Alvos à frente e nos cantos frontais. | Cobertura frontal+cantos; confirmar diferença visual/comportamental vs Wide. |
| Alta | 17 | Wing Attack | DashAction | `wa=2, stopAtHit=true, stopAtWall=true, range=2` | Linha reta com alvo central e alvo lateral; coloque parede após o alvo. | Dash wide; para no hit; não atravessa parede; acerta laterais corretos. |
| Alta | 19 | Fly | DashAction | `wa=1, stopAtHit=true, stopAtWall=false, range=2` | Teste em espaço livre e perto de parede/canto diagonal. | FrontAndCorners + `stopAtWall=false`; verificar canto/diagonal e landing. |
| Média | 25 | Mega Kick | DashAction | `wa=0, stopAtHit=true, stopAtWall=true, range=2` | Teste diagonal contra canto/parede e linha reta contra alvo. | Caso base de diagonal/canto; confirmar bloqueio por canto/parede. |
| Média | 143 | Sky Attack | DashAction | `wa=2, stopAtHit=false, stopAtWall=true, range=6` | Vários alvos na linha e laterais; parede no fim do trajeto. | Dash wide atravessando alvos (`stopAtHit=false`), mas respeitando parede. |
| Alta | 155 | Bonemerang | ProjectileAction | `rays=0, boom=true, stopAtHit=false, stopAtWall=true, range=6` | 2-3 alvos em linha reta dentro do range 6. | Retorno boomerang: acerta alvos na ida/volta sem duplicar indevidamente; ordem/FX aceitáveis. |
| Alta | 42 | Pin Missile | ProjectileAction | `rays=1, stopAtHit=true, range=3` | Alvos em frente e nas diagonais frontais (3 raios). | 3 raios; cada raio para no primeiro alvo; sem hits fantasmas. |
| Média | 85 | Thunderbolt | ProjectileAction | `rays=4, stopAtHit=false, stopAtWall=false, range=2` | Alvos em volta em até 8 direções, dentro do range 2. | 8 direções (`rays=4` enum canônico); atravessa conforme flags. |
| Alta | 83 | Fire Spin | OffsetAction | `hitArea=0, lag=30, range=3` | Tile alvo único a 3 tiles; teste também miss/sem alvo válido. | Offset tile único; lag antes do efeito/hit; FX não toca em miss. |
| Alta | 94 | Psychic | OffsetAction | `hitArea=3, lag=5, range=3` | Alvo a 3 tiles com inimigos em área 3x3 ao redor. | Offset área 3x3; verificar centro/área atingida e timing de lag. |
| Média | 157 | Rock Slide | OffsetAction | `hitArea=1, lag=35, range=2` | Alvo a 2 tiles; montar alvos nas laterais para observar forma da área. | Offset com `hitArea=1` e lag alto; conferir tiles afetados vs esperado. |
| Média | 340 | Bounce | DashAction | `wa=1, stopAtHit=true, stopAtWall=false, range=4` | Linha com alvo a 4 tiles; testar também próximo a parede/canto. | FrontAndCorners sem bloqueio por parede; verificar contato/landing e ausência de passagem impossível. |

## Resultado esperado por categoria

- **BurstTiles/explosão**: explosão só em acerto/tile elegível; sem duplicar dano no mesmo alvo por explosão+burst indevido.
- **AttackAction coverage**: tiles atingidos batem com o padrão visual esperado (front, wide/front-corners, around). No fork PMDC, Wide adiciona só cantos frontais; FrontAndCorners é limitação sem branch explícito.
- **DashAction**: rota respeita `stopAtHit/stopAtWall`; wide/front-corners atingem laterais corretas; cantos diagonais não geram passagem impossível.
- **ProjectileAction**: rays corretos por enum; boomerang não duplica dano indevido; sem FX em miss.
- **OffsetAction**: centro/área corretos; lag perceptível quando configurado; sem regressão em FX/hit.

## Registro rápido após teste

- [ ] BurstTiles/explosão: 200, 223, 740, 893
- [ ] AttackAction coverage: 15, 21, 91
- [ ] DashAction: 17, 19, 25, 143, 340
- [ ] ProjectileAction: 155, 42, 85
- [ ] OffsetAction: 83, 94, 157
- [ ] Console sem erros novos críticos

## Comentários do teste / relatório integrados (2026-11-24)

| Comentário / observação | Resolução aplicada | Status | O que falta testar |
|---|---|---|---|
| AttackAction `Wide` estava divergente/ambíguo vs `FrontAndCorners` | Código alinhado ao `CharAction.cs` do fork PMDC: `Wide` adiciona só cantos frontais (`dir+1,dir+7`); `Around` adiciona restantes. `FrontAndCorners` sem branch explícito => aproximação conservadora igual a Wide, com limitação registrada. | Resolvido no código, smoke OK | Confirmar no browser Cut/Slam/Dig/Dynamic Punch/Outrage e se FrontAndCorners deveria diferir de Wide no PMDO real. |
| BurstTiles/explosão sem duplicar dano e sem FX em miss | Já coberto por correções anteriores; smoke lógico simples passou. | Parcial | Validar visualmente 200, 223, 740, 893; confirmar miss sem FX/explosão indevida. |
| DashAction cantos diagonais / `blockedDiagonal` | Não portado 1:1 (`ShotBlocked/GetRangeBlock`). | Pendente | Testar 17, 19, 25, 143, 340 perto de parede/canto diagonal; anotar passagem impossível. |
| ProjectileAction boomerang re-hit/ordem temporal | Dedupe evita double-hit no pipeline; não é 1:1 temporal/físico. | Pendente | Testar 155 com 2-3 alvos em linha; anotar duplicação, ordem e FX. |
| OffsetAction lag/centro/burst temporal completo | Landing heurístico; contrato temporal incompleto. | Pendente | Testar 83, 94, 157, 740; confirmar lag, centro, área e FX só após acerto. |
| Turno inimigo antes de resolver Apricorn/arremesso | `turnos.js` aguarda `temResolucaoAcaoPendente()` em ação não-atacante consumida. | Resolvido no código, `node --check` OK | Validar no browser: arremessar Apricorn/item e confirmar que inimigos agem só depois. |
| Dummy rápido demais no DevTool | `dev.js` define `movementSpeed = -6` e estágio `spd -3`. | Resolvido no código, `node --check` OK | Spawnar Dummy no DevTool e confirmar velocidade mínima. |
| Mapa Debug gerando mobs/reposição | `respawn.js` respeita `window.mapaDebugSemCriaturas`; dungeon debug marca flag. | Resolvido no código, `node --check` OK | Abrir Mapa Debug 30x30 e aguardar turnos; confirmar que não nascem mobs. |

## Observações
