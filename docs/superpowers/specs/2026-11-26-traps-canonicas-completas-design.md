# Design — Armadilhas canônicas completas e criação no mapa por zona

Data: 2026-11-26
Projeto: POMD IDLE (`F:\POMD IDLE`)

## Intenção

O jogador pediu duas coisas juntas:

1. ajeitar a criação de armadilhas no mapa;
2. colocar as armadilhas que faltam, seguindo o PMDO canônico.

A escolha confirmada foi **Ambos**: usar as tabelas reais de spawn do PMDO e, ao mesmo tempo, corrigir o molde de fallback, o `SetTrapEvent` e a visibilidade. O critério do dono do jogo, dito em outras tarefas, é manter o comportamento canônico; não inventar efeitos.

## Goals

- Cobrir as 23 armadilhas canônicas que possuem efeito implementado no PMDO 0.8.12, mais `tile_wonder`.
- Fazer a geração por andar vir das zonas do PMDO (quantidade, pool, pesos, `Revealed`, salas/corredores), com o fallback atual apenas para zonas sem dados.
- Fazer o ciclo de vida seguir a cadeia canônica: `Owner`, `TrapState`, `TriggeringState`, revelação, mensagem, efeito e remoção `OneTime` com guarda de identidade.
- Preservar o que já está correto: sprites, sons, VFX das 7 traps atuais, dano de spikes (HP/8) e de explosão (metade do HP atual), `RemoveTrapEvent` na explosão, alvos `Self|Friend|Foe`.

## Non-goals

- Não alterar dano, hitbox, PP, status ou VFX de skills que não sejam armadilhas.
- Não alterar o gerador de geometria (`mapGenerator.js`) nem a IA, exceto onde a IA já evita traps reveladas.
- Não criar efeitos para armadilhas órfãs do cânone.
- Não implementar fome/HUD completa (Fase 2 do roadmap) nem sistemas de combate genéricos de lançamento; só o mínimo local que cada armadilha exige.

## Anti-goals

- Uma lista de armadilhas "decorativas" que aparecem no mapa mas não disparam.
- Um molde por zona que continue inerte por falta de dados exportados.
- Aceitar ID desconhecido em `SetTrapEvent` e criar armadilha fantasma.

## Constraints

- Toda mecânica nova deve vir de `third_party/PMDOSetup/PMDO/Data/Tile/trap_*.json`, dos geradores em `third_party/PMDODump/DataGenerator/Data/TileInfo.cs` e do código em `third_party/PMDC/` (RogueEssence/PMDC). Proibido inventar fórmula sem fonte.
- JavaScript ES6 modular existente; a integração é feita em `window.*` como o resto do protótipo.
- `jogo.html` tem alterações alheias; qualquer cache-bust deve ser aplicado por substituição exata de uma linha, nunca com `git add jogo.html` inteiro.
- O usuário informou que não pode testar no navegador; a validação será automatizada (Playwright + `node --check`).

## Estado atual levantado

- `src/world/trapEngine.js` tem 7 defs e aplica efeitos por `switch`: poison, spikes, trip, explosion, wonder, slow, mud.
- A geração (`gerar`, `_resolverConfig`) lê `ZoneLoader.armadilhasDoAndar`, mas nenhum JSON de zona do protótipo preenche `armadilhas`/`traps`/`spawnArmadilhas`. Sempre cai no fallback fixo: 2–4 (B1/B2), 3–6 (B3–B10), 3–7 (B11+), sempre com uma `tile_wonder`.
- `data/zone_spawns.json` já é um export canônico de zonas (50 zonas) feito por `scripts/gerar_zone_spawns.cjs`. Os JSONs de `Data/Zone` contêm `TileSpawnZoneStep`, `SpacedRoomSpawnStep`, `RandomRoomSpawnStep`, `ContextSpawner.Amount` e `LoopedRand` com `EffectTile {ID, Revealed, Owner}` e `Rate`.
- `data/trap_fx.json` / `trap_fx_data.js` cobrem só as 7 traps atuais; `tools/export_trap_fx.js` tem lista fixa.
- As sprites e os sons das 22 traps faltantes já existem em `assets/object/` e `assets/sound/Battle/`.
- `SetTrapEvent` (`battleEventHandlers.js:1377`) aceita qualquer string como ID.
- `pisar()` aplica o efeito diretamente, sem `Owner`, sem `TrapState`, sem `BattleContext`, sem `HitOffset`, e remove `OneTime` sem a guarda de identidade.
- `trap_trip` tem raio 0 no protótipo; o JSON canônico tem `AreaAction.Range = 4`.

## Abordagens consideradas

1. **Canônico completo** — transpor as 23, exportar VFX e ligar a geração às tabelas de zona; órfãs fora do pool. Mais fiel e resolve a criação de verdade.
2. **Efeitos primeiro** — mesmas 23, mas mantendo o molde fixo. Entrega mais rápida; a criação continua genérica.
3. **Catálogo total** — opção 1 com efeitos inventados para as 5 órfãs. Rejeitada: sai do cânone.

**Escolha do dono:** opção 1 + correção do fallback, do `SetTrapEvent` e da visibilidade ("Ambos").

## Decisões do autor do design (corrigíveis pelo dono)

- As 5 armadilhas órfãs (`trap_pokemon`, `trap_pitfall`, `trap_discord`, `trap_emera_swap`, `trap_emera_crush`) entram como defs sem efeito e **fora do pool de spawn**, porque o próprio PMDO 0.8.12 as tem sem `BattleData` e sem spawn.
- `tile_wonder` continua como tile de efeito separado, mas com `StepType = 3` e tratado pelo mesmo pipeline.
- Onde faltar primitiva no protótipo (barriga, empurrão, item grudento, transformação de item), a implementação será **local e mínima dentro do domínio da armadilha**, sem criar sistemas globais novos. Cada caso será documentado no `CHANGELOG.md` como aproximação do protótipo, com a fonte canônica ao lado.
- A barriga de `trap_hunger` será um campo numérico no ator com delta `-20`, sem HUD, porque a Fase 2 do roadmap continua pendente.
- A remoção `OneTime` só acontece se a armadilha no tile ainda for a mesma que disparou.

## Fontes canônicas

- `third_party/PMDOSetup/PMDO/Data/Tile/trap_*.json` (29 tiles com `StepType: 3`).
- `third_party/PMDODump/DataGenerator/Data/TileInfo.cs` — blocos `ii == 3..32`.
- `third_party/PMDODump/DataGenerator/Data/Zones/ZoneInfoHelpers.cs:521-574` — `AddSingleTrapStep`, `AddTrapsSteps`, `AddTrapListStep`, `CreateTrapPatternStep`, `AddTrapSweepStep`.
- `third_party/PMDC/RogueEssence/RogueEssence/Dungeon/Tiles/EffectTile.cs:92-122` — `InteractWithTile`, `LandedOnTile`.
- `third_party/PMDC/RogueEssence/RogueEssence/Dungeon/DSceneMap.cs:207-346` — `ArriveOnTile`, `QueueTrap`, `ActivateTraps`.
- `third_party/PMDC/PMDC/Dungeon/GameEffects/SingleCharEvent.cs:5238-5374` — `TriggerUnderfootEvent`, `InvokeTrapEvent`.
- `third_party/PMDC/PMDC/Dungeon/GameEffects/BattleEvent/TileMetaBattleEvent.cs:27-209` — `SetTrapEvent`, `TriggerTrapEvent`, `RemoveTrapEvent`.
- `third_party/PMDC/PMDC/Dungeon/GameEffects/CharState.cs:133-138` — `TrapState`; `TileState.cs:14-18` — `TriggeringState`.

## Catálogo das armadilhas com efeito

| ID | Efeito canônico | Parâmetros | `OneTime` |
|---|---|---|---|
| `trap_poison` | `poison` em área | raio 1 | não |
| `trap_slumber` | `sleep` em área | raio 1 | sim |
| `trap_spin` | `confuse` em área | raio 1 | não |
| `trap_slow` | `mod_speed -1` em área | raio 1 | não |
| `trap_mud` | maior stat base `-2` em área | raio 1 | não |
| `trap_seal` | `disable` do último golpe em área | raio 1 | sim |
| `trap_pp_leech` | drenar 100% do PP do último golpe | si mesmo | sim |
| `trap_grimy` | item vira `food_grimy` + habilidade vira `none` | raio 1 | não |
| `trap_sticky` | item grudento (held) + `immobilized` | 5 turnos, raio 1 | sim |
| `trap_apple` | item segurado vira `food_apple` | si mesmo/alvo | sim |
| `trap_warp` | teleporte aleatório | distância 50 | não |
| `trap_gust` | lançar todos | distância 8, `HitTiles` | não |
| `trap_summon` | trazer inimigos até a trap | até 4, distância 80, `HitTiles` | sim |
| `trap_chestnut` | dano `HP/6` + `flinch` | raio 1 | não |
| `trap_self_destruct` | metade do HP atual, remove trap/item/parede | raio 1 | sim |
| `trap_explosion` | metade do HP atual, remove trap/item/parede | raio 2 | não |
| `trap_spikes` | dano indireto `HP/8` | só o tile | sim |
| `trap_toxic_spikes` | `poison_toxic` | só o tile | sim |
| `trap_stealth_rock` | dano de tipo rocha `HP/8` | só o tile | sim |
| `trap_trip` | derrubar item | raio 4 | não |
| `trap_grudge` | `grudge` em inimigos | raio 5 | sim |
| `trap_hunger` | barriga `-20` | si mesmo | não |
| `trap_trigger` | disparar outras traps | raio 5, exceto `trap_trigger` | sim |

Mais `tile_wonder`: zera estágios em raio 1, não `OneTime`.

Órfãs sem efeito no cânone, fora do pool: `trap_pokemon`, `trap_pitfall`, `trap_discord`, `trap_emera_swap`, `trap_emera_crush`.

## Como construir

### 1. Dados exportados

- Novo `scripts/gerar_zone_traps.cjs` (ou extensão de `scripts/gerar_zone_spawns.cjs`) lendo `third_party/PMDOSetup/PMDO/Data/Zone/*.json`. Para cada zona e piso, extrair steps com `EffectTile`:
  - `SpacedRoomSpawnStep` → `modo: 'spaced'`;
  - `RandomRoomSpawnStep` → `modo: 'random'`, com `SuccessPercent` e número de tentativas;
  - `ContextSpawner.Amount` → `min`/`max`;
  - `PickerSpawner`/`LoopedRand`/`SpawnList` → `pool: [{ id, revealed, rate }]`;
  - `TileSpawnZoneStep.Spawns` → pool por piso quando o step de spawn usar `ContextSpawner`;
  - `IncludeHalls` e `RoomFilterConnectivity` quando presentes.
- Saída: `data/zone_traps.json` com a mesma convenção de `zone_spawns.json` (`geradoEm`, `fonte`, `zonas: [{ id, armadilhas: [{ piso, ... }] }]`).
- Novo `tools/export_traps.js` lendo os 29 JSONs de `Data/Tile` e gerando `data/traps_data.js` (`window.TRAPS_DATA`) com, por ID: `nome`, `raio`, `oneTime`, `reveladaInicial`, `alvos`, `efeitos` (lista ordenada de eventos com parâmetros), `hitTiles`, `blockItem`, `sprite`.
- Estender `tools/export_trap_fx.js` para percorrer as 29 traps em vez da lista fixa de 7, preservando as entradas atuais.

### 2. Leitura de zona

- `ZoneLoader` carrega `data/zone_traps.json` junto com `zone_spawns.json`.
- `armadilhasDoAndar(zona, andar)` passa a ler esse export. Mantém o suporte antigo a `armadilhas`/`traps`/`spawnArmadilhas` somente como sobrescrita manual, não como fonte primária.
- Quando a zona não tem dados de trap, `TrapEngine` continua usando o molde de fallback (agora documentado como compatibilidade, não como regra).

### 3. Geração (`TrapEngine.gerar`)

- Consumir passos canônicos: quantidade por piso, modo `spaced`/`random`, pool com pesos e `revealed` por entrada, `includeHalls`.
- `spaced` mantém distância mínima de Chebyshev; `random` usa tentativas e `SuccessPercent` do JSON.
- Filtros de candidato continuam respeitando chão livre, escada, ator, item, spawn/visão do líder e sala do líder. Onde o cânone exige `RoomFilterConnectivity.Main`, usar as salas do `mapGenerator` (que já são interconectadas por Árvore Geradora Mínima); declarar isso como aproximação.
- `tile_wonder` deixará de ser injetado de forma fixa quando a zona tiver dados próprios; o fallback continua injetando.
- IDs sem def conhecida não entram no pool.

### 4. Ciclo de vida (`pisar`)

Ordem a seguir:

1. checar `Owner`: se `GetTileOwner(ator) === armadilha.owner` e `owner !== 'none'`, não ativar;
2. checar `TrapState` no ator (Trap Scarf, Dig, Fly) e `TriggeringState` no tile;
3. marcar `TriggeringState`;
4. tocar `DUN_Tile_Step`;
5. `revelada = true`;
6. montar mensagem parametrizada com nome do ator e nome da trap;
7. aplicar efeito com raio e alvos vindos de `TRAPS_DATA`, centralizado no tile da armadilha;
8. limpar `TriggeringState`;
9. se `oneTime` **e** a armadilha atual do tile ainda for a mesma, remover.

`dungeon.armadilhas` passa a gravar `owner` (`'none'` por padrão). `SetTrapEvent` grava `owner` do lado do usuário e valida o ID contra `TRAPS_DATA`. `RevealTrapEvent` e `RemoveTrapEvent` continuam sincronizando o minimapa.

### 5. Efeitos

- Implementar os eventos do catálogo acima em `_aplicarEfeito`, preferindo primitivas existentes: `statusEngine.aplicarStatus`, `statStages`, `receberDano`, `teleportarPara`, `_derrubarItem`, inventário da bolsa.
- `trap_trip` passa a usar raio 4 do JSON.
- `trap_explosion` e `trap_self_destruct` usam HP **atual** `/2` e, durante o acerto, aplicam `RemoveTrapEvent` + `RemoveItemEvent` + `RemoveTerrainStateEvent` no raio: removem armadilhas (`StepType === Trap`), itens no chão e folhagem/parede removível. Fonte: `third_party/PMDODump/DataGenerator/Data/TileInfo.cs` (`ii == 18` e `ii == 19`) e os JSONs `trap_self_destruct.json` / `trap_explosion.json`.
- `trap_gust` empurra até 8 tiles em linha reta, parando em parede ou ator.
- `trap_summon` traz até 4 inimigos de fora da visão com `teleportarPara`, reaproveitando o pool de `respawnInimigos`.
- `trap_hunger` decrementa `barriga` do ator em 20.
- `trap_grimy`/`trap_apple` substituem o item equivalente por `food_grimy`/`food_apple`.
- `trap_sticky` marca o item como grudento e aplica `immobilized` por 5 turnos.
- `trap_seal` e `trap_pp_leech` usam o último slot de golpe do ator.
- `trap_trigger` dispara as outras traps do raio 5 com `TriggeringState` e `ExceptID`.

### 6. Visual e cache

- `TIPOS` do `trapEngine` passa a ser mesclado com `window.TRAPS_DATA`; `TIPOS` vira fallback para quando o export não carregar.
- `minimap.js` usa `TRAPS_DATA` para `ruim`, sprite e `exposed`. As 5 órfãs ficam **fora do pool de spawn**, mas continuam em `TRAPS_DATA` e são renderizadas no minimapa se colocadas por `SetTrapEvent` — sem efeito, porque o cânone 0.8.12 não lhes dá `BattleData`.
- Atualizar o cache-bust de `trapEngine.js`, `ZoneLoader.js`, `minimap.js`, `trap_fx_data.js` e `jogo.html` com um valor único, aplicado por substituição exata de linha.

## O que fica para o builder

- A ordem exata das tasks no plano e a quebra em commits.
- A escolha de helpers internos para cada primitiva ausente, desde que documentada como aproximação e sem mudar sistemas globais.
- A estratégia de teste automatizado: um teste por grupo de efeito, um para geração por zona e um para o ciclo de vida/`Owner`.

## Verificação prevista

- `node --check` em todos os arquivos alterados.
- Testes Playwright com servidor local temporário:
  - geração por zona: quantidade/pool/`revealed` lidos de `zone_traps.json`;
  - cada trap com efeito: estado/dano/item/posição esperados após `pisar`;
  - órfãs fora do pool e `SetTrapEvent` recusando ID desconhecido;
  - `Owner`, `TrapState`, reentrada e remoção `OneTime` com guarda de identidade;
  - zero erros de console e zero avisos relevantes.
- `CHANGELOG.md` atualizado e commits/push somente com alterações intencionais.
