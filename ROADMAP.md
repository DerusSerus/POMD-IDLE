# ️ Roadmap PMDO — Comparação de Projetos e Plano de Implementação

> **Data:** 12/11/2026 (rev. — itens concluídos removidos)
> **Escopo:** Comparação entre o motor canônico **RogueEssence** (o motor do PMDO) e o jogo **POMD IDLE**, com roadmap de implementação ordenado por esforço crescente (menor → maior).
>
> **Concluído até 2026-11-12 (removido deste roadmap; ver `CHANGELOG.md`):**
> Escada + andares infinitos · Itens no chão + bolsa · Status effects + estágios de atributo · Menu de golpes (4 slots + PP) · Stats reais por espécie · Golpes de área/hitboxes + status secundário + estágios + `TargetAlignments` canônico · ️ Clima (11 climas) & overlays · ️ Freeze overlay canônico · 643 skills e VFX auditadas · Fuga da seleção de skill (F = Attack básico; ALT + WASD usa a skill do slot na hora) · **Música por tema do andar** · **Menu Contextual GROUND** (Proceed na escada; Pick Up só com bolsa cheia — estilo HUD da Bolsa) · **Roda de skills do ALT em canvas** (HUD da Bolsa).
>
> **Fontes consultadas nesta análise:**
> - GitHub do motor: [RogueCollab/RogueEssence](https://github.com/RogueCollab/RogueEssence) (pastas `Dungeon/`, `Data/`, `LevelGen/`, `Characters/`, `Turns/`, `Tiles/`, `Spawning/`)
> - GitHub do jogo: [audinowho/PMDO](https://github.com/audinowho/PMDO)
> - Datasets locais canônicos: `F:\POMD IDLE\third_party\PMDOSetup\PMDO\Data\` (confirmação de `AI/`, `Item/`, `Tile/`, `Status/`, `MapStatus/`, `Monster/`, `Skill/`, `Zone/`, `GrowthGroup/`, `Intrinsic/`, `Emote/`, `Terrain/`, `Rescue/`)
> - Código-fonte local do jogo: `F:\POMD IDLE\src\`

---

## ️ Legenda de Esforço

| Selo | Significado | Estimativa |
|---|---|---|
| **XS** | Vitória rápida | Poucas horas |
| **S** | Pequeno | ~1 dia de trabalho |
| **M** | Médio | 2 a 4 sessões |
| **L** | Grande | 1 a 2 semanas |
| **XL** | Projeto longo | Meses (possivelmente fora do escopo IDLE) |

> **Regra 4 lembrada:** antes de implementar QUALQUER item deste roadmap, é obrigatório ler o arquivo canônico citado (C# no GitHub ou JSON local no dataset do PMDO) — nunca inventar a lógica do zero.

---

## 1. Estado Atual — Tabela de Paridade com o Canônico

O que o POMD IDLE **já tem** mapeado aos sistemas do RogueEssence:

| Sistema | Canônico (RogueEssence) | POMD IDLE | Status |
|---|---|---|---|
| Renderização 640×480, zoom 2x, câmera central | `GameBase.cs` / `DungeonScene.cs` | `jogo.html` + `renderer.js` | Feito |
| Animações `AnimData.xml` + SpriteCollab | `Content/` | `data/AnimDataLoader.js` | Feito |
| Sombras dinâmicas + Team Ring dourado | `DungeonScene.cs` | `renderer.js` | Feito |
| Autotiling 8-direcional | `Tiles/AutoTileAdjacent.cs` | `dungeon.js` | Feito |
| Geração de salas/corredores (GridFloorGen) | `LevelGen/IFloorGen.cs`, `Floors/GenSteps/` | `mapGenerator.js` (células 3×3, MST + ciclos, AngledHall) | Parcial (sem variantes de andar) |
| Spawn de monstros selvagens | `LevelGen/Spawning/PlaceMobsStep/` | `dungeon.gerarNovoMapa()` espalha mobs nas salas | Básico |
| Sistema de turnos rígido (jogador → inimigos) | `Turns/TurnState.cs`, `TurnOrder.cs` | `turnos.js` | Feito |
| Planos de IA (Attack/Explore/Wait/Follow) | `Data/AI/` + `AIInfo.cs` | `pokemonai.js` (Dumb/Random/Smart, PositionPattern, flanqueamento) | Parcial |
| Combate elemental (18 tipos + tipo duplo) | `Data/BattleData.cs` | `combate.js` (fórmula de dano PMD) | Feito |
| Banco de golpes PMD + menu (4 slots + PP) | `Data/SkillData.cs`, `Skill.cs` | `SkillData.js` + `SkillLogic.js` + `menuHabilidades.js` (Q) + ALT + WASD | Feito |
| EXP / nível / stats reais | `EXPGain.cs`, `CharData.cs`, `MonsterFormData.cs` | `player.js` + `speciesData.js` | Feito + **HUD de level up** |
| Efeitos de todas as 643 skills (auditoria + VFX) | `Data/Skill/` | `SkillLogic.js`, `SkillData.js`, `skillEffects.js`, `attackArea.js`, `effectManager.js` | Cat 1/2/3 + facção (TargetAlignments) |
| Mira tática, ciclo de alvos, olhar 8 vias | `Characters/CharAction.cs` | `controles.js` + `hud.js` | Feito |
| Barras de HP canônicas | `DungeonScene.cs` | `hud.js` (sobre os inimigos) + `PortraitRend.js` (HP/EXP no card do líder) | Feito |
| MiniMap com fog of war | `Dungeon/Fov.cs` (conceito) | `minimap.js` | Feito |
| HUD / log / retratos / Dev Toolkit + menus Q/I | `Menu/` | `hud.js`, `PortraitRend.js`, `dev.js`, `menuHabilidades.js`, `menuBolsa.js` | Feito |
| Escada + andares infinitos | `Zone.cs`, `ZoneManager.cs` | `mapGenerator.js` + `entidades.js` + prompt canônico `F` | Feito |
| Menu principal com pausa (Esc) e saída da dungeon | `Menu/MainMenu.cs`, `Data/Item/orb_escape.json` | `menuPausa.js` + `sairDaDungeon()` em `jogo.html` (FUGIR com Orbe, SAIR com confirmação), cabeçalho de dungeon/andar no Menu e no HUD | Feito (2026-11-24) |
| Clima / map statuses | `Data/MapStatusData.cs` | `mapStatus.js` (11 climas) + HUD/clima | Feito |

O que o PMDO tem e o POMD IDLE **ainda não tem** (as lacunas que viram roadmap abaixo):

| Lacuna | Canônico | Evidência no dataset local |
|---|---|---|
| Armadilhas boas/ruins | `Dungeon/Tiles/EffectTile.cs` | `Data/Tile/trap_*.json` com **28 armadilhas** + `tile_wonder.json` |
| Emotes de IA (bolha "!") | `Data/EmoteData.cs` | `Data/Emote/` |
| Fome / barriga | Sistema clássico do PMD | `food_*.json`, `gummi_*.json`, `trap_hunger.json` |
| Equipe / aliados / recrutamento | `Dungeon/Team.cs` (24 KB), `Spawning/MultiTeamSpawner/` | `Data/Monster/` |
| Evolução | `Data/PromoteBranch.cs`, `CharData.Promote()` | `Data/Tile/tile_evo.json`, `evo_*.json` |
| Dinheiro + loja | `Spawning/MoneyDivSpawner.cs` | `Data/Tile/area_shop.json`, `loot_*.json` |
| Intrinsics (habilidades) | `Data/IntrinsicData.cs` | `Data/Intrinsic/` |
| Missões de resgate | `Data/Rescue/` | `Data/Tile/tile_rescue.json` |
| Save / Load | `Data/GameProgress.cs`, `Serializer.cs` | — |
| Diálogos / eventos | `DiagManager.cs` | console de log atual é o embrião |
| Boss floors | — | `Data/Tile/tile_boss.json` |
| Modo história Ground | pasta `Ground/` inteira | `Data/Ground/` |
| Multijogador online | pasta `Network/` inteira | — |

---

## 2. Índice Ranqueado por Esforço (resumo executivo)

| # | Implementação | Esforço | Status |
|---|---|---|---|
| 1 | Emotes de IA ("!" ao notar) | S | ⬜ Pendente |
| 2 | Fome / barriga | S | ⬜ Pendente |
| 3 | Armadilhas boas e ruins | M | ✅ Concluído |
| 4 | ️ FOV canônico p/ esconder inimigos fora da visão | M | ✅ Concluído (tasks 1-2: helper alvoVisivelParaEquipe + filtro render; teste 24/24 headless) |
| 5 | ‍‍ Aliado seguidor (1º membro da equipe) | M | ✅ Concluído |
| 6 | Save / Load (localStorage) | M | ✅ Concluído |
| 7 | Inventário completo + consumíveis variados | M-L | 🟡 Parcial (gaps fechados: MAXSTACK, atalhos 1-4, berries element, guards machine/wand; recall/capsula sem UI) |
| 8 | **Implementação de IQ / IQ Skills** (progressão por Gummis, skills passivas) | L | Parcial — F1-F3 entregues; 8 skills aguardam sistema do motor |
| 9 | **Refinamento TOTAL das skills no canônico PMDO** (zero erro, zero sprite quebrada) | L | 🟡 Em andamento |
| 10 | Recrutamento de monstros | L | ✅ Concluído |
| 11 | Evolução | L | ⬜ Pendente |
| 12 | Dinheiro + loja no mapa | L | 🟡 Parcial |
| 13 | Missões de resgate | L | Parcial — quadro com entrega no Botão CONCLUIR, alvo neutro na dungeon do card com chance crescente e recompensa creditada so no Board; `tile_rescue` e correio fora de escopo |
| 14 | Boss floors | L | ⬜ Pendente |
| 15 | ️ Modo Ground (história) | XL | ⬜ Pendente |
| 16 | Multijogador | XL | ⬜ Pendente |

---

## 3. Detalhamento por Fase (ordem de execução recomendada)

### FASE 1 — Progressão & Vida (esforço baixo)

#### 1. Emotes de IA — S
** Objetivo:** bolhas de emoção acima do monstro ("!" ao notar o líder, "?" ao perder o alvo), como no PMDO.
** O que fazer:** desenhar balão + símbolo desenhado em canvas (sem sprite externo), disparar nas transições da IA (alvo adquirido/perdido — `pokemonai.js` já tem os eventos de percepção).
** Canônico:** `RogueEssence/Data/EmoteData.cs` (GitHub) · pasta `Data/Emote/` (local, para conferir os tipos de emote).
**️ Arquivos:** `src/entities/pokemonai.js`, `src/ui/hud.js` (camada de render).
** Dependências:** nenhuma. **Dá vida imediata ao mundo por custo mínimo.**

#### 2. Fome / Barriga — S
** Objetivo:** mecânica de sobrevivência clássica do PMD que sustenta o valor dos itens de comida (Fase 2).
** O que fazer:** atributo `barriga` (100 → 0) no `Player`, decaimento por passos/turnos, quando zerada o HP drena devagar, ícone/valor no HUD do líder.
** Canônico:** sistema clássico do PMD — confirmar no dataset local: `Data/Item/food_*.json`, `gummi_*.json` e `Data/Tile/trap_hunger.json` (a armadilha de fome prova a mecânica). Ao implementar, localizar o tratamento de fome em `Character.cs`/`DSceneAction.cs` no GitHub.
**️ Arquivos:** `src/entities/player.js`, `src/turns/turnos.js`, `src/ui/hud.js`.
** Dependências:** nenhuma (itens de comida virão depois e se conectam aqui).

---

### FASE 2 — Mundo Interativo (esforço médio)

#### 3. Armadilhas Boas e Ruins — M — ✅ Concluído
** Objetivo:** 4-6 armadilhas iniciais invisíveis até pisar/revelar.
** O que fazer:**
- `window.listaArmadilhas` com `{gridX, gridY, ruim}` (**os marcadores X vermelho e pixel azul do minimap já estão prontos!**).
- Ruins: `trap_poison` (aplica status), `trap_spikes` (dano), `trap_trip` (derruba, perde turno), `trap_explosion` (dano em área).
- Boa: `tile_wonder` (Wonder Tile — reseta stats temporários; como primeira "boa", efeito simples de buff visual).
- Armadilha revela ao pisar (e permanece visível); modos futuros: orbs de revelação (`orb_trap_see`).
** Canônico:** `RogueEssence/Dungeon/Tiles/EffectTile.cs` + evento de trap em `DSceneAction.cs` (GitHub) · os 28 `trap_*.json` + `tile_wonder.json` (local).
**️ Arquivos:** `src/world/mapGenerator.js`, novo `src/entities/armadilhas.js`, `src/turns/turnos.js` (gatilho no passo).
** Dependências:** nenhuma dura (a família de status já está implementada — veneno/sono/etc. prontos para as traps de status); pode vir antes com traps só de dano.

#### 4. ️ FOV Canônico de Visão — M
** Objetivo:** inimigos só aparecem se estiverem no círculo de visão canônico (~6 SQM na sala / 1 SQM em corredor escuro), em vez de sempre visíveis na tela.
** O que fazer:** portar o algoritmo do `Fov.cs` (cálculo de visibilidade radial + bloqueio por parede), aplicar na camada de render dos inimigos e na detecção da IA. O fog do minimap já cobre a parte do mapa.
** Canônico:** `RogueEssence/Dungeon/Fov.cs` (GitHub — 9,6 KB, algoritmo completo).
**️ Arquivos:** novo `src/world/fov.js`, `src/ui/hud.js`/`jogo.html` (render), `src/entities/pokemonai.js`.
** Dependências:** nenhuma; melhora a tensão tática do jogo inteiro.

---

### FASE 3 — Equipe & Persistência (esforço médio-alto)

#### 5. ‍‍ Aliado Seguidor — M — ✅ Concluído
** Objetivo:** 1º membro de equipe que segue o líder pela masmorra e luta junto.
** O que fazer:** entidade aliada com Team Ring dourado (o `renderer.js` já pinta o ring para membros de equipe!), IA de seguir líder (**o `FollowLeaderPlan` já existe no `pokemonai.js` local!**), entra na ordem de turnos, ataca inimigos próximos. `window.listaAliados` (**marcador amarelo do minimap já pronto!**).
** Canônico:** `RogueEssence/Dungeon/Team.cs` (GitHub) · comportamento de seguidor em `Data/AI/` (local).
**️ Arquivos:** `src/entities/entidades.js`, `src/turns/turnos.js`, `jogo.html`.
** Dependências:** nenhuma dura; base para recrutamento (item 9).

#### 6. Save / Load — M — ✅ Concluído
** Progresso (2026-11-24):** checkpoint de entrada de andar entregue — `src/core/saveSystem.js`, DTOs em `Personagem`/`InimigoSelvagem`/`Player`, âncoras antes de `gerarNovoMapa(42, 32)` em partida nova, descida e continuação, botão `CONTINUAR` no lobby, botões de salvar/apagar no DevToolkit, cache `pomd_idle_lider_v1` gravado na escolha do líder e entrada automática no lobby ao recarregar. Detalhes em `docs/PLANO-SAVE-LOAD-CHECKPOINT-2026-11-24.md`.
** Objetivo:** para um jogo IDLE, persistência é ouro — guardar progresso no `localStorage`.
** O que fazer:** serializar líder (espécie, nível, stats, golpes, barriga, inventário futuro), andar atual, semente do mapa; botão "Continuar" na tela de seleção; auto-save a cada descida de escada.
** Canônico:** `RogueEssence/Data/GameProgress.cs` + `Serializer.cs` (GitHub — estrutura do que um save oficial guarda).
**️ Arquivos:** `src/core/saveSystem.js`, `src/entities/entidades.js`, `src/entities/player.js`, `jogo.html`, `src/debug/dev.js`, `tools/test_save_headless.cjs`.
** Dependências:** quanto mais tarde, mais coisas para salvar — implementar cedo e estender.
**** Limitação aceita:** checkpoint, não suspensão — mapa, fog, inimigos, itens no chão, armadilhas, loja, turnos e aliados mortos não voltam; o mapa do andar salvo é regenerado na carga.

#### 7. Inventário Completo + Consumíveis Variados — M-L — 🟡 Parcial (gaps do item 7 fechados nesta fatia; menu completo ainda pendente)
** Objetivo:** expandir o pickup existente para inventário de 20 itens com menu (usar/jogar/definir atalho), cobrindo orbes, sementes, elixires de PP.
** Canônico:** `RogueEssence/Dungeon/Characters/InvSlot.cs`, `InvItem.cs` + `Menu/` (menus de item) (GitHub) · categorias do `Data/Item/` (local).
**️ Arquivos:** `src/entities/itens.js`, novo `src/ui/menuItens.js`, `src/input/controles.js`.
** Dependências:** o spawn/pickup e o menu de habilidades já estão prontos — esta fase só estende.
** Estado (2026-12-02):** MAXSTACK canônico aplicado; API de atalhos 1-4 (bolsa/gameplay) com persistência em save; berries element canônicas aplicadas no uso; guards sem consumo para `assembly_box`, `wand_totter`, `machine_ability_capsule` e `recall_box`. Placeholders canônicos mantidos onde falta UI de seleção (`machine_ability_capsule`, `recall_box`).

---

### FASE 4 — Combate Avançado & Meta-Jogo (esforço grande)

#### 8. Implementação de IQ / IQ Skills — L

**Objetivo:** adicionar o IQ como progressão paralela ao nível, baseada em Gummis/itens e desbloqueio de IQ Skills passivas, no espírito do PMD Explorers/PMDO.

**O que é IQ (Inteligência):**
- **Progressão do Pokémon**, separada de nível/EXP e separada de Ability/Habilidade.
- **Sobe principalmente comendo Gummis**. Em Explorers, o ganho depende da afinidade de tipo com o Gummi; Wonder Gummi dá ganho fixo alto.
- **Desbloqueia IQ Skills**: passivas em faixas de IQ, definidas por **grupo de IQ** da espécie.
- **Normalmente cumulativo**: o valor de IQ sobe e não diminui; as IQ Skills aprendidas normalmente podem ser ligadas/desligadas no menu (exceto casos específicos do canônico).

**Exemplos (PMD Explorers, Charmander = Grupo C):**
- IQ 1: Item Catcher, Course Checker.
- IQ 25: Status Checker.
- IQ 100: Brick-Tough (+10 HP).
- IQ 130: Power Pitcher.
- IQ 200: Exp. Go-Getter (aliado prioriza alvo com mais EXP).
- IQ 220: Aggressor (sobe Atk/SpA, desce Def/SpD).
- IQ 570: No-Charger.

**Para quem afeta:**
- **Pokémon em si**: várias skills funcionam mesmo no líder controlado pelo jogador (ex.: Brick-Tough, Nonsleeper, Power Pitcher).
- **Aliado/IA**: várias skills mudam decisão automática (ex.: Course Checker, Status Checker, Exp. Go-Getter).
- **Líder/equipe**: algumas skills têm efeito de líder/equipe conforme canônico.

**Outras formas de ganhar IQ (Explorers of Sky, referência):**
- **Wonder Gummi**: ganho fixo alto.
- **Nectar**: item que aumenta IQ ao comer (pode aparecer em baús de tesouro, recompensas como Sentry Duty, Honey Gather/baús, Wonder Mail/eventos).
- **Bebidas do Spinda’s Café/Juice Bar Nectar**: podem dar IQ conforme item/resultado.
- **Gravelyrock**: caso especial para Bonsly/Sudowoodo.
- **IQ Booster** (held item): +1 IQ em certos andares/dungeons ao avançar.

**Sentry Duty (contexto):** minigame do Spinda’s Café onde o jogador identifica Pokémon pelas pegadas; dá recompensas por pontuação, podendo incluir Nectar.

**O que fazer (POMD IDLE):**
- Modelar `iq`, `iqGroup` e IQ Skills desbloqueadas/ativas por Pokémon.
- Adicionar consumo de Gummis/Nectar/Wonder Gummi e aplicação de ganho de IQ por afinidade de tipo.
- Criar registro de IQ Groups/Skills (Bulbapedia Explorers/Sky, referência externa clássica; ver spec 2026-11-29-iq-skills-explorers-design.md).
- Hookar IQ Skills em eventos: movimento, armadilha, item, turno, combate, mira da IA, EXP/alvo, arremesso.
- UI: menu de IQ/skills, toggle, feedback de ganho.
- Itens: integrar `gummi_*`, `nectar`, `iq_booster`/equivalentes ao inventário e spawn.

**Canônico:** Bulbapedia Explorers/Sky (referência externa clássica; ver spec 2026-11-29-iq-skills-explorers-design.md) para grupos, skills e ganho por Gummi; PMDO/RogueEssence local não possui tabela própria de IQ. Dados locais de itens `gummi_*.json`, itens relacionados; referências clássicas PMD Explorers para comportamento esperado.
**Arquivos prováveis:** `src/entities/player.js`, `src/entities/entidades.js`, `src/world/itensChao.js`, `src/entities/pokemonai.js`, `src/combat/*`, novo `src/data/iqData.js` ou equivalente, UI de menu.
**Dependências:** inventário/consumíveis; útil ter aliados/IA e fome/itens maduros. Pode ser implementado em fases (primeiro Gummis + IQ + poucas skills).

**F4 - backlog fechado (2026-11-29):** as oito skills classicas sem evento equivalente no motor continuam sem comportamento e agora declaram `preRequisito` em `data/iqExplorers.js`, tambem disponivel em `window.iqSkillsHooks.pendencias()`: `escapist` (missao de resgate e fuga do alvo), `item_catcher` (slot de item segurado), `hit_and_runner` (contra-ataque do inimigo), `collector` (baú de tesouro ao abater), `extra_striker` (evento pos-ataque), `quick_striker` (evento pos-ataque), `intimidator` (status Cringe) e `house_avoider` (Monster House na geracao de andares). Nenhuma regra de gameplay foi inventada; cada implementacao real volta ao brainstorming para extrair a regra canonica antes de escrever codigo. As demais 54 sao ligadas apenas a eventos que o motor ja possui, via `src/core/iqSkillsHooks.js`.

#### 9. Refinamento TOTAL das Skills no canônico PMDO — L — 🟡 Em andamento

** Objetivo:** levar as **643 skills** do IDLE à paridade absoluta com o ROM do PMDO — nenhum erro de dado, nenhuma sprite quebrada, nenhuma camada de VFX faltando. Skill por skill até o fim, sem nenhuma exceção.

**Estado atual (auditado 2026-11-12):**
- `RELATORIO-SKILLS-2026-11-12.md` (técnico: 643 skills, fórmula/matchup/categoria/PP) e `RELATORIO-VISUAL-SKILLS-2026-11-12.md` (visual pipeline-a-pipeline)
- **449 OK · 33 parciais** (falta ≥ 1 camada do ROM) **· 29 faltando** (ROM tem, nosso motor não dispara) **· 132 sem VFX nas duas** (skills puras de pose/animação de pose — não precisam)
- Cobertura: 614/643 · **backlog de 62 skills**

**O que fazer (em ordem):**
1. **Fechar o backlog visual** — os 29 "faltando" + 33 "parcial": mapear/disparar as camadas ausentes (pré-ação, projétil, explosão, hit, tile) em `data/skills_emitter_fx_data.js`, conferindo a ROM `Data/Skill/*.json` e os `.dir` originais
2. **Re-extração canônica de todos os assets de VFX** com `tools/extract_fx_assets.cjs` — verificar **cada** sprite (Particle/Beam/CharAnim: `.dir` binário com `Int64/pngLen/PNG/Int32 tileW/tileH/dirs/totalFrames`) — nenhum recorte gigante como o caso `Wave_Circle_Purple`; orientação/flip de cada Dir5/Dir8 contra o `DrawDir` do RogueEssence
3. **Auditoria final sprite a sprite** no jogo — detectar frames errados, flip incorreto, clip fora da área visível; corrigir cada um contra o ROM
4. **Gaps do motor já conhecidos:**
 - `hitRate` (acerto/erro) ainda não rola — toda skill sempre acerta hoje
 - `Coverage` dos ThrowActions (multithrow: Barrage, Fury Attack, Bullet Seed, Rock Blast...) — o dump trás `Coverage`, nosso motor trata `coverage: 0` (um alvo só)
 - `WaveMotionAction` (pulos reais) e `OffsetAction` (offset geométrico do ROM) — não implementados
 - Área atingindo o próprio usuário (Explosão/Earthquake com TA=6/7 — hoje o caster nunca toma o dano)
 - Detalhes remanescentes de `Load-out/hitRate/Drain/OHKO` da seção de status (ver o relatório técnico)
5. **QA visual final** — checklist skill por skill: VFX (pre → stream → hit → explosion → tile) + dano/turno/PP/efeito/estágio + sem regressão nas 643 — screenshot por skill no jogo anexado ao relatório técnico revisado
6. Atualizar `RELATORIO-VISUAL-SKILLS-2026-11-12.md`: 643 skills em "OK" ou com justificativa documentada (sem VFX no ROM)

** Canônico:** `Data/Skill/*.json` (883) + `Data/Status/*.json` + `Content/Particle/*.dir` + `Content/Chara/*.chara` (offsets/frame counts) — todo o material já disponível localmente no PMDO instalado.
**️ Arquivos:** `tools/audit_visual.js`, `tools/render_visual_report.js`, `tools/extract_fx_assets.cjs`, `src/combat/SkillLogic.js`, `src/combat/skillEffects.js`, `src/combat/attackArea.js`, `src/effects/effectManager.js`, `data/skills_emitter_fx_data.js`, `assets/particle/`, `assets/statusico/`, `RELATORIO-SKILLS-2026-11-12.md`, `RELATORIO-VISUAL-SKILLS-2026-11-12.md`
** Dependências:** nenhuma — o trabalho é de fechamento de paridade. **Esforço L (várias sessões: 643 skills × ~1,5 min + correções de assets/motor).**

#### 10. Recrutamento de Monstros — L — ✅ Concluído
** Implementado:** arremesso de Apricorn em Pokémon selvagem. A taxa segue o canônico `(JoinRate + RecruitBoost) * (2*HPmax - HP) / HPmax`, com bônus por tipo, limite de nível, teto de 10 aliados entre time e base e janela para trocar um membro ou enviar o recruta para a base quando a equipe está cheia. O recruta é gravado no save na hora, sem perder os demais Pokémon da base.
** Canônico:** `RogueEssence/Dungeon/Team.cs` completo, `LevelGen/Spawning/MultiTeamSpawner/` (GitHub) e `PMDC/Dungeon/GameEffects/BattleEvent/RecruitmentBattleEvent.cs` (taxa).
** Arquivos:** `src/world/itensChao.js` (`_tentarRecrutarComApricorn`), `src/ui/organizacaoEquipe.js` (`promptRecrutamentoEquipe`), `src/core/iqSkillsHooks.js` (hook `taxaRecrutamento` de `fast_friend`). Testes: `tools/test_itens_headless.cjs`, `tools/test_organizacao_headless.cjs`.

#### 11. Evolução — L
** O que fazer:** `PromoteBranch` por espécie (níveis/itens de gatilho), troca de forma + sprites (AnimData da evolução já carregável pelo `AnimDataLoader`!), evento visual no `tile_evo`. **Para o IDLE, evolução automática é um dos maiores atrativos de progressão.**
** Canônico:** `RogueEssence/Data/PromoteBranch.cs` + `CharData.Promote()` (GitHub) · `evo_*.json` + `Data/Tile/tile_evo.json` (local).
** Dependências:** stats reais (já concluído) — forte.

#### 12. Dinheiro + Loja no Mapa — L — 🟡 Parcial
** O que fazer:** spawn de poeira de ouro (`MoneySpawn.cs`), contador, tile de loja (`area_shop.json`) com estoque e compra.
** Canônico:** `RogueEssence/LevelGen/Spawning/MoneyDivSpawner.cs` (GitHub) · `Data/Tile/area_shop.json` + `loot_*.json` (local).

#### 13. Missões de Resgate — L
** O que fazer:** gerar missão (Pokémon alvo + andar), marcador `tile_rescue`, recompensa.
** Canônico:** pasta `RogueEssence/Data/Rescue/` (GitHub) · `Data/Tile/tile_rescue.json` (local).

#### 14. Boss Floors — L
** O que fazer:** andar especial a cada N andares com boss (HP alto, IA SmartAttack, arena), tela de vitória de zona.
** Canônico:** `Data/Tile/tile_boss.json` (local) + lógica de boss em `DungeonScene.cs` (GitHub).

---

### FASE 5 — Expansões de Motor (projetos longos)

#### 15. ️ Modo Ground (História) — XL
O PMDO tem a pasta `Ground/` inteira (cidades, NPCs, cutscenes) com datasets em `Data/Ground/`. Para um jogo IDLE de masmorra, é o maior investimento com menor retorno tático — recomendo apenas como visão longa.

#### 16. Multijogador — XL
A pasta `Network/` do RogueEssence implementa coop online (o PMDO é multijogador por natureza). Escopo de engine própria; fora do foco IDLE atual.

---

## 4. Recomendação de Execução

*Status atual (2026-12-02): Tasks 1-3 concluídas (FOV/MAXSTACK). Tasks 4-5 concluídas nesta fatia: atalhos 1-4 (bolsa/gameplay/save), berries element canônicas, guards sem consumo para assembly_box/wand_totter/machine_ability_capsule/recall_box. Pendências honestas: machine_ability_capsule e recall_box sem UI de seleção; inventário completo ainda parcial.*

```
Sprint 0 (combate sólido): 8. Refinamento TOTAL das skills (PMDO, zero erro, zero sprite quebrada)
Sprint 1 (barato, alto retorno): 1. Emotes → 2. Fome
Sprint 2 (mundo vivo): 3. Traps → 4. FOV
Sprint 3 (equipe e save): 5. Aliado → 6. Save/Load
Sprint 4 (profundidade): 7. Inventário → 10. Evolução
Depois (meta-jogo): 9, 11, 12, 13 conforme apetite
Visão longa (XL): 14. Ground · 15. Multijogador
```

**Três pontos de alavancagem já prontos no código (economia imediata):**
1. O **minimap já desenha** itens, armadilhas (boas/ruins), escada e aliados — os itens 3 e 5 só precisam popular as fontes (`window.listaArmadilhas`, `listaAliados`; a escada e os itens no chão já estão prontos).
2. O **`SkillLogicEngine` já resolve** alcance, animação, dano e estágios dos golpes — o inventário e as traps podem herdar a mesma base de efeitos.
3. O **`FollowLeaderPlan` e o Team Ring dourado já existem** — o item 5 reusa os dois.

---

*Documento gerado após análise direta dos repositórios `RogueCollab/RogueEssence` (GitHub, master) e dos datasets locais do PMDO em `PMDOSetup\PMDO\Data\`, em conformidade com a Regra 4 (consulta canônica prévia) e Regra 2 (acesso por caminho direto, sem buscas recursivas).*
