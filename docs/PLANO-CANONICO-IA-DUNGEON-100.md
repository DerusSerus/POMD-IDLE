# Plano de Canonização 100% — IA e Dungeon/Geração/Spawn

Data: 2026-12-03 (atualizado em 2026-12-05)  
Status: Fase A concluída (A1 a A6); B1 concluída; B2 em andamento (fundação de pipeline); B3-B7 pendentes

## Objetivo
Levar **IA (planos/táticas/decisão)** e **Dungeon/geração/spawn** para paridade canônica máxima com PMDO/PMDC/RogueEssence, sem inventar regra.

## Fontes canônicas obrigatórias (consultar antes de cada bloco)
- IA: <span style="color:#4daafc">third_party/PMDOSetup/PMDO/Data/AI/*.json</span>, <span style="color:#4daafc">third_party/PMDODump/DataGenerator/Data/AI/AIInfo.cs</span> (e PMDC quando necessário).
- Dungeon/Zonas: <span style="color:#4daafc">third_party/PMDOSetup/PMDO/Data/Zone/*.json</span>, <span style="color:#4daafc">third_party/PMDODump/DataGenerator/Data/ZoneInfo.cs</span> / passos de geração.
- Referências locais: <span style="color:#4daafc">docs/REFERENCIAL-ROGUEELEMENTS-ROGUEESSENCE-PMDODUMP.md</span>, <span style="color:#4daafc">docs/REFERENCIAS-PMDO.md</span>.

## Definição de 100%
- Regra/campo implementado com fonte canônica identificada.
- Sem fallback silencioso onde o dado canônico existe.
- Teste/fixture cobrindo o comportamento.
- Diferenças de adaptação IDLE documentadas.

## A. IA — backlog para 100%

### A1. Matriz de paridade (concluida em 2026-12-05)
- 37 AIs canonicos mapeados e verificados por teste executavel.
- Saida: `docs/RELATORIO-PARIDADE-IA-2026-12-05.md` e `tools/test_paridade_ia_canonica_headless.cjs`.

### A2. Núcleo de decisão (concluida em 2026-12-05)
- Alinhado <span style="color:#4daafc">src/entities/aiChoices.js</span> com `AIPlan.cs`/`AttackFoesPlan.cs`.
- AttackChoice 0-4 fiel ao canônico: StandardAttack só o ataque básico; DumbAttack com pesos e acerto imaginado (Wait); RandomAttack com fallback para ofensiva que acerta agora; StatusAttack só status (sem cair para ofensiva); SmartAttack separando os máximos de status e não-status e sorteando entre eles.
- PositionChoice 0-2: Approach, Close (tile mais próximo do alvo) e Avoid (tile mais distante) via `escolherTileParaPosicao`.
- Ajustados os pesos de `FillRangeTargets` (linha = Dist8; Throw = quadrado da área) e removido tile artificial do alvo.
- PP, enablement/sealed, friendly-fire e status worth já estavam transcritos nas fases anteriores e seguem cobertos por <span style="color:#4daafc">tools/test_ai_nucleo_decisao_headless.cjs</span>.
- Observação canônica: não existe `AttackChoice.ThiefAttack` no PMDC atual; `ThiefPlan.cs` deriva de `AvoidPlan` (tratado em A4).

### A3. AIFlags/IQ/percepção (concluída em 2026-12-05)
- Aplicar AIFlags/IQ com precedência canônica em todos os planos.
- Feito 2026-12-05: campo `IQ` do JSON transcrito como flags por plano (`FLAGS_PLANOS_CANONICOS`), aplicado no construtor de `AITactic`; fallback para a flag da tática.
- Feito 2026-12-05: `SeeChars` derivado do item equipado (X-Ray Specs) e do MapStatus (`scanner` só para Player, `monster_mansion` para todos) em `src/world/visao.js`; TileSight/CharSight/raio e LoS já cobertos por `podeVer`/`_temLinhaDeVisao`.
- Feito 2026-12-05: `respectPeers` canônico em `buscarCaminhoBFS`/`calcularProximoPasso`/`podePisarTileIA`; `AttackFoesPlan` usa `!preThink` e `dungeon.verificarChaoCaminhavel` aceita `ignorarPersonagens` (`GetPathsPermissive`).
- `targetLoc` do `AttackFoesPlan` (memória do último local visto) já estava implementado e agora é coberto pelo teste.
- Saída: `tools/test_ai_percepcao_headless.cjs` (28 verificações).

### A4. Fidelidade por plano (concluída em 2026-12-05)
- Revisar planos: AttackFoes, FollowLeader, Explore, Wait, Flee/Retreater, Thief, ItemFinder, Boss/Staged/LeadBoss, Shopkeeper, Stalker, Patrol, WaitUntil*.
- Feito 2026-12-05: sequências e campos de config alinhados ao JSON (ver relatório de paridade); `FollowLeaderPlan` sem alvo de combate como líder.
- Feito 2026-12-05: `AvoidPlan`/`DumbAvoid` reescrito (fila de direções, `Grid.IsDirBlocked`, `respectPeers`, filtro de rank, `AbortIfCornered`); `RetreaterPlan` e `ThiefPlan` passaram a derivar de `AvoidPlan` (teleport e item original).
- Feito 2026-12-05: `PreparePlan` com fallback `StandardAttack`, `PreBuffPlan` por `FirstMoveStatus` + `StatusAttack (3)`, `LeadSkillPlan` no slot 0 com `CantInteract`, `CultDancePlan` com visão de tile e dança de 8 direções, `StalkerPlan` com `DarkRange` e direções canônicas.
- Pendente: luz canônica do `StalkerPlan` (`Tile.BlockLight`) depende de dados de terreno/`MapStatus` que o motor ainda não modela — registrado para B3/B7.
- Cobertura: `tools/test_ai_planos_especiais_headless.cjs` (28 verificações).

### A5. Itens/equipe/especiais (concluida em 2026-12-05)
- Uso canônico de item/held, thief/shopkeeper, missão/resgate, ordens de equipe.
- Feito 2026-12-05: classificacao canonica gerada dos `Data/Item/*.json` (82 itens) em `src/data/itensClassificacaoPmdo.js` (`tools/gerarClassificacaoItensPmdo.js`), consultada por `src/entities/aiItens.js` (`AIItensCanonicos`).
- `GetItemUseValues` (Berry/Seed/Wand/SortCategory 10) e `GetItemThrowValues` (Berry/Seed/Ammo) aplicados em `_tentarUsarItemTatico`; a IA vira o aliado para o alvo antes do uso/arremesso; orbs seguem fora do canonico com `orb_rebound` preservado como adaptacao declarada.
- `usarItemEquipado` passou a usar `usarItemDoInventario`/`usarWand`/`usarItemArremessado` com `consumirEquipado` e `_consumirItemUsado`, permitindo consumir berry/seed/wand/medicine do slot Held.
- `ThiefPlan`/`WaitUntilMapStatusPlan("thief")`, `shopkeeper` e o fluxo `thief`/`shopping`/`shop_security` do `shopSystem` auditados; 6 ordens de equipe `Assignable` e o resgate (`slow_wander`/`mission_target`) confirmados.
- Cobertura: `tools/test_ai_itens_headless.cjs` (38 verificacoes) e `tools/test_ai_especiais_headless.cjs` (34 verificacoes).

### A6. Validação (concluída em 2026-12-05)
- Testes headless por cenário canônico (skill choice, fuga, seguir líder, pegar item, evitar armadilha).
- Feito 2026-12-05: `tools/test_ai_cenarios_headless.cjs` exercita o pipeline real da tática (`AITactic.processarTurno`) em 16 verificações: GO_AFTER_FOES escolhe a melhor ofensiva (SmartAttack), RETREATER recua com HP baixo e não recua com HP cheio, STICK_TOGETHER segue o líder e espera ao alcançar o tile, ITEM_FINDER caminha/coleta/equipa e respeita `DontWantItem`, `includeMoney` e `Price > 0`, e o TrapAvoider bloqueia armadilha não revelada.
- Divergência canônica corrigida: `FindItemPlan` passou a ignorar dinheiro quando `includeMoney=false` e itens com `Price > 0` (`FindItemPlan.cs` 66-83).

## B. Dungeon/Geração/Spawn — backlog para 100%

### B1. Matriz GenSteps por zona (concluída em 2026-12-05)
- Mapear GenSteps de <span style="color:#4daafc">Data/Zone/*.json</span> e suporte JS.
- Feito 2026-12-05: `tools/gerar_matriz_gensteps_pmdo.js` lê as 50 zonas canônicas e gera `docs/matriz-gensteps-zonas.json`; `docs/MATRIZ-GENSTEPS-ZONAS.md` resume tipos de GenStep, ocorrências e suporte JS atual (spawns/itens/traps/temas/terrenos por JSON pré-gerado; layout ainda fixo no `MapGeneratorPMDO`).

### B2. Executor de GenSteps (em andamento - 2026-12-05)
- Trocar gerador fixo por pipeline orientado por dados de zona/segmento.
- Feito 2026-12-05 (corte fundacional): `tools/gerar_zone_floor_plan.cjs` extrai `data/zone_floor_plan.json` (50 zonas, 74 KB) com os ZoneSteps por segmento e ranges canônicos; `src/world/zoneFloorPlan.js` expõe `obterPassos/temPasso/tiposPassos/obterNomeAndar`; `ZoneLoader` carrega o plano (`_lerFloorPlan`/`obterFloorPlan`). Validação: `tools/test_zone_floor_plan_headless.cjs`.
- Falta: consumir o plano no gerador/runtime para decisões de layout/salas especiais/spawn (substituir o fixo por despacho orientado por passo).

### B3. Layouts/conectividade (em andamento - 2026-12-05)
- Grid/blob/cave/perlin/variantes conforme zona; conectividade/escadas.
- Feito 2026-12-05 (corte monster house): `src/world/monsterHouse.js` consome `SpreadHouseZoneStep` canonico (range/chance/pools de itens e mobs) do `zoneFloorPlan`; planeja sala elegivel (sem spawn do lider), coloca itens da pool no chao e arma trigger por entrada; ao entrar, spawna mobs da pool e toca musica de Monster House. Integracao em `jogo.html` (planejar) e `src/entities/entidades.js` (checarEntrada ao mover). Teste: `tools/test_monster_house_headless.cjs`.
- Falta: warning tiles/MapStatus intrusion_check, selecao por ItemTheme/MobTheme, e layout GridPlan completo.

### B4. Spawns canônicos (pendente)
- Mobs/itens/dinheiro/armadilhas/terreno/mapstatus por tabelas/passos do andar.
- Remover spawn básico onde houver tabela.

### B5. Salas especiais (pendente)
- Boss, monster house, shop, treasure, rescue/mystery.

### B6. Respawn/visão/determinismo (pendente)
- Respawn por turno/floor/visibilidade; seed determinística.

### B7. Validação (pendente)
- Testes por zona/andar: conectividade, escadas, spawns, distribuição.

## Primeiro corte (concluido)
1. **IA:** registrar `wait_only` no mapa de táticas (`AITACTICS`) para paridade com <span style="color:#4daafc">Data/AI/wait_only.json</span>. (feito em 2026-12-03)
2. **IA:** gerar matriz inicial de cobertura AI (arquivos canônicos x mapeamento JS). (feito em 2026-12-05)
3. **Dungeon:** gerar matriz inicial de GenSteps/spawns das zonas ativas. (próximo)
4. **Validação:** smoke test headless dos módulos tocados. (feito para IA em 2026-12-05)

## Registro de execução
- 2026-12-03: criado plano; ajuste pequeno de paridade IA (`wait_only` registrado no mapa de táticas).
- 2026-12-05: A1 concluída. Paridade estrutural das 37 IAs canônicas (IDs, sequência de planos, flags por plano e campos de config) verificada por `tools/test_paridade_ia_canonica_headless.cjs`; relatório em `docs/RELATORIO-PARIDADE-IA-2026-12-05.md`.
- 2026-12-05: A2 concluída. Núcleo de decisão (AttackChoice 0-4, acerto imaginado, SmartAttack por grupo, PositionChoice) alinhado a `AIPlan.cs/AttackFoesPlan.cs` e coberto por `tools/test_ai_nucleo_decisao_headless.cjs`.
- 2026-12-05: A3 concluída. `SeeChars` derivado de item/MapStatus, `respectPeers`/`GetPathsPermissive` no caminho da IA e `targetLoc`; coberto por `tools/test_ai_percepcao_headless.cjs`.
- 2026-12-05: A4 concluída. `AvoidPlan`/`DumbAvoid`, `RetreaterPlan`, `ThiefPlan`, `PreparePlan`, `PreBuffPlan`, `LeadSkillPlan`, `CultDancePlan` e `StalkerPlan` alinhados aos fontes PMDC; coberto por `tools/test_ai_planos_especiais_headless.cjs`. Pendência de luz do `StalkerPlan` registrada para B3/B7.
- 2026-12-05: A5 concluída. Uso canônico de item/held pela IA (classificação gerada dos `Data/Item/*.json`), arremesso/wand com a direção do alvo, consumo do slot Held, auditagem de thief/shopkeeper e confirmação das ordens de equipe e do resgate; coberto por `tools/test_ai_itens_headless.cjs` e `tools/test_ai_especiais_headless.cjs`.
- 2026-12-05: A6 concluída. Cenários de ponta a ponta da tática (skill choice, fuga, seguir líder, pegar item, evitar armadilha) cobertos por `tools/test_ai_cenarios_headless.cjs`; `FindItemPlan` alinhado ao canônico para dinheiro e itens com preço. Fase A encerrada.
- 2026-12-05: B1 concluída. Matriz das 50 zonas canônicas com tipos de GenStep e suporte JS atual em `docs/MATRIZ-GENSTEPS-ZONAS.md` / `docs/matriz-gensteps-zonas.json` (gerada por `tools/gerar_matriz_gensteps_pmdo.js`).
- 2026-12-05: B2 em andamento (fundação). Plano canônico por zona/segmento/andar extraído para `data/zone_floor_plan.json` (`tools/gerar_zone_floor_plan.cjs`), acessor `src/world/zoneFloorPlan.js` e integração em `ZoneLoader` (`_lerFloorPlan`/`obterFloorPlan`); teste `tools/test_zone_floor_plan_headless.cjs`. Falta consumir o plano no gerador/runtime.