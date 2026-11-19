# Plano de implementaÃ§Ã£o: inimigos (skills, status e melhoria de IA)

> Documento de planejamento. Antes de codar cada mecÃ¢nica, consultar as referÃªncias canÃ´nicas PMDO/RogueEssence indicadas (regras do projeto).

## 1) DiagnÃ³stico do estado atual (base no cÃ³digo)

### Skills
- **Player** jÃ¡ tem pipeline canÃ´nico bÃ¡sico: `learnedSkillIds`, `equipadas[4]`, `skillCharges`, learnset por nÃ­vel (`data/skill_learnsets*.js`, `player.aprenderSkillsAteNivel`), seleÃ§Ã£o/uso via input e execuÃ§Ã£o por `SkillLogicEngine.calcularEExecutarAtaque` (`src/combat/SkillLogic.js`), efeitos por `skillEffects`/`statusEngine`.
- **Inimigos (`InimigoSelvagem`)** (`src/entities/entidades.js`) recebem stats/tipos/EXP/status, mas **nÃ£o** recebem learnset, skills conhecidas/equipadas nem PP/cargas.
- **Turno do inimigo** (`src/turns/turnos.js` â†’ `_startNpcAction` / `_performNpcMeleeAttack`): FOE anda via `aiInimigo.processarIAInimigo` e, se adjacente ao herÃ³i, executa **melee bÃ¡sico fixo** (dano ~5, tipo NORMAL, sem ficha de skill, sem PP, sem efeitos de skill). NÃ£o usa `SkillLogic` para escolher/disparar skills do inimigo.
- **Spawn** (`src/world/respawn.js`, `src/debug/dev.js`): instancia `InimigoSelvagem` sem atribuir moveset/loadout.

### Status
- **Motores jÃ¡ existem**: `src/combat/statusEngine.js` (status maiores/menores, imunidades por tipo, contadores, ticks, `podeAgir`, bloqueios, carga/charge, descongelamento, etc.), `src/combat/statStages.js` (Â±6 / spd Â±3), `src/combat/skillEffects.js` (aplica status/estÃ¡gios/cura/dreno/clima por `SKILLS_EFFECTS`), integraÃ§Ã£o no fluxo de dano/efeitos (`entidades.js`, `SkillLogic.js`).
- **Inimigos** jÃ¡ possuem campos de status e passam por `podeAgir`/atualizaÃ§Ãµes, mas **raramente infligem status** por nÃ£o usarem skills com efeitos; a IA nÃ£o avalia status prÃ³prios/do alvo ao decidir aÃ§Ãµes.

### IA
- **`src/entities/pokemonai.js`** implementa estrutura inspirada em PMDO (tÃ¡ticas/planos: `AttackFoes`, `FollowLeader`, `Explore`, `Wait`, pathfinding/heurÃ­stica 8 direÃ§Ãµes, anti-travamento/flanqueio bÃ¡sico, modos de patrulha/perseguiÃ§Ã£o).
- **LimitaÃ§Ãµes atuais**: decisÃ£o de ataque Ã©, na prÃ¡tica, â€œchegar e bater melee adjacenteâ€ no `turnos.js`; nÃ£o hÃ¡ seleÃ§Ã£o de **qual skill usar**, nem uso de `AttackRange`/alcance-alvo real da skill, nem `AttackPattern`/`PositionPattern` canÃ´nicos, nem pontuaÃ§Ã£o por efetividade/tipo/categoria (fÃ­sico/especial), dano esperado, chance de acerto, status Ãºteis, PP disponÃ­vel, alcance (melee/linha/Ã¡rea/projÃ©til/self) ou comportamento diferenciado ranged/Ã¡rea/suporte/fuga.

## 2) PrincÃ­pios e referÃªncias canÃ´nicas (obrigatÃ³rio antes de codar cada fase)

Consultar **antes de implementar** cada mecÃ¢nica (regras do projeto):
- **CÃ³digo/dados canÃ´nicos PMDO**: `F:\POMD IDLE\third_party\PMDOSetup\PMDO\Data\AI\`, `...\Data\Skill\`, `...\Data\Monster\`, `...\Data\Status\` (e `...\PMDO\Data` conforme mapa). 
- **Dump/C# (fÃ³rmulas e lÃ³gica exata)**: `third_party\PMDODump\` (ex.: `DataGenerator/Data/AIInfo.cs`, dados/geraÃ§Ã£o de skills/monstros/zonas) e, quando aplicÃ¡vel, `RogueEssence` (AI/planos, `GameAction`, ranges/alvos).
- **Guias locais**: `docs/PMDODump-context.md` como Ã­ndice rÃ¡pido (validar existÃªncia/atualizaÃ§Ã£o; se ausente/desatualizado, usar dump bruto), `...\pmdo-data-mapping\mapa-completo-dos-dados-pmdo.md` para estrutura de Data, `docs/MAPA-ACOES-GFXPARAMS.md` e `docs/RELATORIO-ARQUETIPOS-ANIMACAO-2026-11-13.md` para pose/hitbox de skills.
- **Diretriz**: transpor lÃ³gica/fÃ³rmulas/campos para o JS do projeto mantendo semÃ¢ntica compatÃ­vel; sÃ³ simplificar com critÃ©rio explÃ­cito e documentado quando o motor atual nÃ£o suportar (ex.: pipeline completo `GameAction`/IQ).

## 3) Fases de implementaÃ§Ã£o (ordem recomendada)

### Fase 0 â€” Levantamento canÃ´nico e inventÃ¡rio de dados (prÃ©-requisito)
**Objetivo:** definir contratos de dados e lacunas antes de alterar runtime.
- Mapear no PMDO/PMDODump: estrutura de **learnsets/moves por espÃ©cie/nÃ­vel/forma** (Gen1 inicial), campos relevantes de **Skill** (categoria phys/spec/status, poder, precisÃ£o, PP/strikes/charges, alcance/range/target/hitbox, prioridade, efeitos/status/estÃ¡gios, flags como contact/no-damage/self/charge/recoil), e parÃ¢metros de **AI** (`AITactic`, `AttackFoesPlan`: `AttackRange`, `AttackPattern` canÃ´nico, `PositionChoice/Pattern`, restriÃ§Ãµes de aproximaÃ§Ã£o, uso de skills de status/suporte).
- Inventariar no projeto: formato real de `window.SKILLS_LEARNSET`/`skill_learnsets_data.js`, fichas `skillDataBank`/`SKILLS_DATA`, efeitos `SKILLS_EFFECTS`, classificaÃ§Ã£o de alcance/categoria/alvo jÃ¡ disponÃ­vel em `SkillLogic`/`attackArea`/arquÃ©tipos.
- **EntregÃ¡vel:** tabela de mapeamento (campo canÃ´nico â†’ campo/dado JS existente ou a criar) + lista de simplificaÃ§Ãµes adotadas.
- **Arquivos foco (leitura):** `data/skill_learnsets*.js`, `data/skills*.js/json`, `src/combat/SkillLogic.js`, `src/combat/attackArea.js`, `src/entities/pokemonai.js`, refs PMDO/Dump.

### Fase 1 â€” Infra de skills para inimigos (moveset, PP e loadout)
**Objetivo:** todo inimigo nascer com moveset vÃ¡lido e estado de PP equivalente ao player.
- **Modelo na entidade**: em `InimigoSelvagem` (`src/entities/entidades.js`), adicionar/paridade com player: `learnedSkillIds`, `equipadas` (4), `skillCharges`, helpers (`_chaveLearnset`, `_cargasMaxSkill`, aprender atÃ© nÃ­vel, equipar/remover, escolher skill usÃ¡vel). Inicializar no construtor com base em `this.nome` e `this.nivel` (jÃ¡ escalado por andar).
- **GeraÃ§Ã£o de moveset**: reutilizar/abstrair lÃ³gica do `Player` para uma rotina comum (ex.: util em `src/entities` ou `src/combat`) que leia `SKILLS_LEARNSET` e monte: aprender skills atÃ© o nÃ­vel atual, preencher `skillCharges` com PP mÃ¡ximo da ficha, montar loadout inicial (ex.: Ãºltimos 4 aprendidos ou critÃ©rio compatÃ­vel ao canÃ´nico, evitando slots vazios quando houver opÃ§Ãµes).
- **IntegraÃ§Ã£o de spawn**: `src/world/respawn.js` e `src/debug/dev.js` (e qualquer outro ponto que crie `InimigoSelvagem`) devem garantir inicializaÃ§Ã£o do moveset apÃ³s nÃ­vel/espÃ©cie definidos; considerar variaÃ§Ã£o futura por pool/zona (fase posterior/canÃ´nica).
- **ConsistÃªncia com `SkillLogic`**: `SkillLogic` jÃ¡ consome `equipadas/learnedSkillIds/skillCharges` e consome PP â€” validar que inimigos passam pelas mesmas checagens (PP 0, skill conhecida) e que fallback para ataque bÃ¡sico funciona quando sem PP/skills.
- **Arquivos-alvo:** `src/entities/entidades.js`, `src/entities/player.js` (extraÃ§Ã£o/reuso opcional), `src/world/respawn.js`, `src/debug/dev.js`, possivelmente util novo `src/entities/moveset.js` ou equivalente.
- **DependÃªncia:** Fase 0.

### Fase 2 â€” ExecuÃ§Ã£o de skills por inimigos (integraÃ§Ã£o de combate)
**Objetivo:** inimigos usarem skills reais (dano, alcance, efeitos) em vez de melee fixo.
- **Substituir melee hardcoded**: em `src/turns/turnos.js` (`_startNpcAction`, `_performNpcMeleeAttack`), trocar o ataque adjacente fixo por fluxo orientado a skill: obter skill escolhida pela IA (Fase 4) â†’ validar alvo/alcance/PP/condiÃ§Ãµes (`SkillLogic`/helpers) â†’ executar via `SkillLogicEngine.calcularEExecutarAtaque(id, inimigo, alvo)` (ou API equivalente) respeitando travas de animaÃ§Ã£o/`_monitorNpcCompletion`/consumo de turno.
- **SeleÃ§Ã£o de alvo por skill**: suportar alvo Ãºnico, frente/linha, Ã¡rea/adjacÃªncia e self conforme `range/target/hitbox` da ficha (`attackArea.js`/classificaÃ§Ã£o existente); para skills nÃ£o-dano (status/buff/self), alvo pode ser o prÃ³prio usuÃ¡rio ou aliado conforme alinhamento.
- **Fallback seguro**: se nÃ£o houver skill usÃ¡vel no contexto, usar ataque bÃ¡sico canÃ´nico (skill 0/ataque padrÃ£o do motor) em vez de nÃºmero mÃ¡gico, preservando animaÃ§Ã£o e conclusÃ£o de turno.
- **Multi-turn/charge/repeat**: garantir que estados de carga (`charging_*`, `flying`, `digging`, etc.), repetiÃ§Ã£o (`REPEAT_HIT`), recarga e interrupÃ§Ãµes funcionem para NPCs como para o player (reuso de `statusEngine`/`SkillLogic`), sem travar turno.
- **Arquivos-alvo:** `src/turns/turnos.js`, `src/combat/SkillLogic.js` (ajustes de compatibilidade NPC, se necessÃ¡rio), `src/combat/attackArea.js`, `src/entities/entidades.js`.
- **DependÃªncia:** Fase 1.

### Fase 3 â€” Status: cobertura, aplicaÃ§Ã£o e sinergia para inimigos
**Objetivo:** inimigos infligirem e sofrerem status/estÃ¡gios de forma consistente com os motores existentes.
- **Cobertura de efeitos**: validar que `SKILLS_EFFECTS` das skills presentes nos movesets inimigos (iniciais/Gen1) estejam mapeados em `skillEffects.js` e suportados por `statusEngine`/`statStages` (status principais jÃ¡ suportados, estÃ¡gios `mod_*`, cura, dreno, clima, remoÃ§Ã£o, etc.). Levantar lacunas (ex.: confusÃ£o, flinch, imobilizaÃ§Ã£o, vÃ­nculos avanÃ§ados, volÃ¡teis especÃ­ficos) e decidir: implementar no motor ou degradar de forma segura/documentada.
- **AplicaÃ§Ã£o em alvos corretos**: confirmar que efeitos self/alvo/inimigos/aliados respeitam alinhamento de facÃ§Ã£o (FOE vs PLAYER/FRIEND) e que `attackArea` entrega alvos coerentes para Ã¡rea/linha.
- **ResistÃªncias/imunidades e feedback**: usar checagens jÃ¡ canÃ´nicas (tipo imune, status jÃ¡ ativo, substituiÃ§Ã£o de major status, falha silenciosa) e garantir logs/HUD consistentes; inimigos nÃ£o devem â€œignorarâ€ imunidades.
- **Ticks e turno**: confirmar que DoT/regen/expiraÃ§Ã£o/`podeAgir` (sono, paralisia, congelamento, carga) sÃ£o processados corretamente na rodada dos inimigos com o novo ritmo/ordem de turnos (jÃ¡ parcialmente integrado).
- **IA ciente de status (ponte para Fase 4):** expor utilitÃ¡rios para avaliar: â€œalvo jÃ¡ estÃ¡ com status X?â€, â€œvale aplicar estÃ¡gio?â€, â€œestou impossibilitado/carregando?â€.
- **Arquivos-alvo:** `src/combat/skillEffects.js`, `src/combat/statusEngine.js`, `src/combat/statStages.js`, `data/skills_effects*.js` (se houver geraÃ§Ã£o/ajustes), `src/turns/turnos.js`.
- **DependÃªncia:** Fases 1â€“2; pode evoluir em paralelo com Fase 4.

### Fase 4 â€” Melhoria de IA (seleÃ§Ã£o de skill, alvo e posicionamento)
**Objetivo:** decisÃ£o tÃ¡tica prÃ³xima do PMDO (dentro do que o motor suporta), substituindo â€œandar + bater adjacenteâ€.
- **Camada de decisÃ£o de combate** (novo mÃ³dulo recomendado, ex. `src/entities/enemyCombatAI.js` ou expansÃ£o de `pokemonai.js`): dado `ator`, contexto (alvos visÃ­veis/alcanÃ§Ã¡veis, mapa, facÃ§Ãµes, status, PP), retornar aÃ§Ã£o `{ tipo: 'skill'|'move'|'wait', skillId, alvo, posicaoDesejada }`.
- **Escolha de skill (AttackChoice-like simplificado/canÃ´nico)**:
  - Filtrar skills usÃ¡veis: equipada/conhecida, PP > 0, nÃ£o bloqueada por status/carga, alvo vÃ¡lido no alcance/range atual ou alcanÃ§Ã¡vel com 1 passo.
  - Classificar por intenÃ§Ã£o: dano direto, dano com efeito secundÃ¡rio, status/debuff, buff/self/setup, cura/suporte (se aplicÃ¡vel a inimigos), considerando `categoria` (fÃ­sico/especial/status), poder, precisÃ£o, prioridade, efeitos (`SKILLS_EFFECTS`).
  - Pontuar: efetividade de tipo vs alvo, dano esperado aproximado (reuso de lÃ³gica de `SkillLogic` em modo simulaÃ§Ã£o/dry-run se viÃ¡vel), valor de aplicar status/estÃ¡gio quando Ãºtil e nÃ£o redundante, alcance (prefira golpe que acerta agora; senÃ£o avalie reposicionar), custo/oportunidade de PP.
  - SeleÃ§Ã£o com ponderaÃ§Ã£o/aleatoriedade controlada (evitar comportamento 100% determinÃ­stico), semelhante ao espÃ­rito de padrÃµes de ataque do PMDO.
- **Escolha de alvo**: priorizar lÃ­der/alvos ameaÃ§adores conforme facÃ§Ã£o, distÃ¢ncia, HP, vulnerabilidade a status/elemento, possibilidade de acerto (linha/Ã¡rea pega mais alvos? evitar acertar aliados se houver friendly-fire relevante).
- **Posicionamento (PositionPattern-like)**:
  - Melee: buscar adjacÃªncia Ã³tima (flanco, evitar ficar cercado se possÃ­vel).
  - Ranged/projÃ©til/linha: manter distÃ¢ncia dentro do `AttackRange`/alcance da skill, alinhar linha/retas quando a skill exigir, sem entrar em alcance inimigo desnecessariamente.
  - Ãrea: posicionar para maximizar alvos vÃ¡lidos.
  - Sem opÃ§Ã£o ofensiva: aproximar, patrulhar (`Explore`) ou esperar conforme tÃ¡tica.
- **IntegraÃ§Ã£o com `pokemonai.js`/tÃ¡ticas**: fazer `AttackFoesPlan`/tÃ¡tica consultar a nova decisÃ£o de combate em vez de apenas â€œir atÃ© o alvo e meleeâ€; preservar `FollowLeader`/`Explore`/`Wait` e estados (patrulha, perseguiÃ§Ã£o, alerta) quando nÃ£o houver ataque vantajoso.
- **ParÃ¢metros por espÃ©cie/tÃ¡tica (dados)**: permitir configurar por inimigo/espÃ©cie (ou defaults) campos inspirados em PMDO â€” ex.: `attackRange`, preferÃªncia melee/ranged, agressividade, uso de status â€” inicialmente hardcoded/config simples, evoluindo para leitura de dados/tabelas canÃ´nicas.
- **Arquivos-alvo:** `src/entities/pokemonai.js`, `src/turns/turnos.js`, novo `src/entities/enemyCombatAI.js` (ou similar), `src/combat/SkillLogic.js`/`attackArea.js` (consultas de alcance/alvos/simulaÃ§Ã£o), `src/entities/entidades.js`.
- **DependÃªncia:** Fases 1â€“3.

### Fase 5 â€” Dados canÃ´nicos, balanceamento e polimento
**Objetivo:** aproximar do comportamento/dados do PMDO e estabilizar.
- Refinar movesets iniciais com base em learnsets/spawn canÃ´nicos (espÃ©cie/nÃ­vel/andar/pool de zona) e ajustar PP/loadout.
- Calibrar IA (pesos de pontuaÃ§Ã£o, agressividade, uso de status vs dano) para nÃ£o ficar nem trivial nem injusta; garantir variedade entre espÃ©cies.
- Cobrir casos especiais comuns: skills de duas fases/carga, recoil/autodano, cura, auto-buff, skills sem dano, multi-hit, Ã¡rea grande, clima/terreno se aplicÃ¡vel.
- Performance: evitar pathfinding/pontuaÃ§Ã£o pesada por frame; cachear avaliaÃ§Ãµes por turno do ator quando possÃ­vel.

## 4) DependÃªncias e ordem de execuÃ§Ã£o
1. **Fase 0** (canÃ´nico + inventÃ¡rio) â†’ base para tudo.
2. **Fase 1** (moveset/PP/loadout em inimigos) â†’ prÃ©-requisito de uso real.
3. **Fase 2** (execuÃ§Ã£o de skills no turno inimigo) â†’ torna skills funcionais.
4. **Fase 3** (status/efeitos/sinergia) â€” pode iniciar ajustes em paralelo a 2, mas validar integrado apÃ³s 2.
5. **Fase 4** (IA de escolha/posicionamento) â†’ depende de 1â€“3 para decidir bem.
6. **Fase 5** (dados finos e balanceamento) â†’ contÃ­nua apÃ³s integraÃ§Ã£o.

**Risco/atenÃ§Ã£o:** mudanÃ§as em `turnos.js` afetam ritmo e travas (jÃ¡ sensÃ­vel); manter conclusÃ£o de turno via monitoramento/`_after*`/`safeDone` e respeitar estados `travadoNoAtaque/estaAndando/estaMorrendo`. Garantir que toda skill inimiga finalize corretamente (inclusive animaÃ§Ãµes longas, charge e multi-hit) para nÃ£o regredir travamentos.


## 4.1) Registro de implementaÃ§Ã£o das Fases 1 e 2 (2026-11-18)

**Fase 1 â€” concluÃ­da.** `InimigoSelvagem` agora usa `speciesData.statsDeEspecie(nome, nivel)`
para HP, ataque, ataque especial, defesas e `expYield` (antes eram constantes HP 20 / atk e def 10).
Moveset, loadout e `skillCharges` jÃ¡ existiam; o PP do inimigo passou a ser limitador real:
`SkillLogic._cobrarCargas` desconta cargas de qualquer combatente (canÃ´nico `Character.cs`,
`LoseSkillCharges`), `aiChoices`/`_escolherSkillDeCombate` filtram skills sem PP e `MobSpawnWeak`
aplica metade do PP com teto, conforme `MobSpawnExtra.cs:37`. Log de spawn sÃ³ aparece no DevKit.

**Fase 2 â€” concluÃ­da.** O fallback de melee mÃ¡gico foi substituÃ­do pela skill 0 canÃ´nica
(`calcularEExecutarAtaque`, ficha com `BasePowerState.Power 30`, `DamageFormulaEvent`,
`baseCharges 0`), sem o veneno 30% inventado pelo legado. `_startNpcAction` respeita
`OccupiedwithAction()` e `_monitorNpcCompletion` reconhece `acaoChargePendente`, `rushPendente`
e `estaAndando`, com liberaÃ§Ã£o de charge no fim da rodada para qualquer combatente.

**ValidaÃ§Ã£o:** `node --check` nos arquivos alterados; harness de Fases 1/2 13/13;
harness T3.3 19/19; bateria de harnesses de VFX/alignment/tiles/raios/onda11 sem regressÃ£o.

## 4.2) Registro de implementaÃ§Ã£o da Fase 3 â€” status volÃ¡teis, 1Âª leva (2026-11-18)

**ConcluÃ­do.** Seis volÃ¡teis canÃ´nicos saÃ­ram do papel e agora surtem efeito real em combate.
Todos sÃ£o `BadStatusState + TransferStatusState` (nÃ£o-major) e vivem em `alvo.volateis`
para coexistir com o slot Ãºnico `alvo.statusAtual` e entre si:

| status | counter | gatilho canÃ´nico | efeito no motor |
|---|---|---|---|
| `flinch` | 2 | `OnTurnStarts CountDownRemoveEvent`; `BeforeActions PreventActionEvent [2,0]` | bloqueia 1 aÃ§Ã£o via `podeAgir`; decrementa 1x por turno e expira |
| `taunted` | 15 | `OnTurnEnds CountDownRemoveEvent`; `OnRefresh TauntEvent` | sela categoria 3 na escolha do jogador e da IA; expira em 15 turnos |
| `encore` | 5 | `OnTurnEnds CountDownRemoveEvent`; `MoveLockEvent LockOthers:true` | trava todos os slots menos o Ãºltimo usado (`_ultimoSlotUsado`); expira em 5 |
| `disable` | â€” | `OnRefresh DisableEvent`; JSON sem `CountDownState` | sela o slot do Ãºltimo golpe do alvo; dura atÃ© remoÃ§Ã£o explÃ­cita |
| `yawning` | 3 | `OnTurnEnds CountDownEvent` â†’ `RemoveEvent` + `GiveStatus sleep` 10 | ao zerar, aplica `sleep` com counter 10 (o sleep nÃ£o perde o turno em que nasceu) |
| `nightmare` | 25 | `OnTurnEnds NightmareEvent Denominator:8` + `CountDownRemoveEvent` | 1/8 do MaxHP por turno apenas enquanto o alvo estÃ¡ com `sleep` |

**IntegraÃ§Ãµes:**
- `SkillLogic.calcularEExecutarAtaque` grava `_ultimoSlotUsado`/`_ultimaSkillUsada` logo apÃ³s a
  cobranÃ§a de PP (equivalente ao `PreActionEvent` que seta `last_used_move_slot` no PMDO).
- `battleEventHandlers` registra `DisableBattleEvent` (Disable/Gigaton Hammer/Imprimir):
  grava o slot de `last_used_move_slot`; sem histÃ³rico, sorteia um slot habilitado
  (`RandomFallback` Ã© declarado UNUSED no C#) e sÃ³ falha com `MSG_DISABLE_FAIL` se nÃ£o houver slot.
- `RemoveStateStatusBattleEvent` (Heal Bell/Aromatherapy/Refresh) passou a limpar tambÃ©m os
  volÃ¡teis, que sÃ£o `BadStatusState` fora do slot Ãºnico. O parse de `States` aceita a forma
  com assembly (`..., PMDC`).
- PrevenÃ§Ãµes canÃ´nicas honradas: `SameStatusCheck`, `OKStatusCheck` do yawning (falha com major),
  `sleepless` bloqueia sleep/yawning e remove os dois se jÃ¡ estiverem ativos (`ThisStatusGivenEvent`)
  e `crafty_shield` (bloqueia status categoria 3).
- Emoticons: `flinch` toca `Emote_Exclaim` no `OnStatusAdds`; `taunted`/`encore`/`yawning`/`nightmare`
  usam os `.dir` reais (`Fist_DarkBlue`, `Exclaim_Pink`, `Yawn`, `Skull_Pink`) extraÃ­dos para
  `assets/statusico/` e registrados em `statusIcons.js`. `flinch` e `disable` tÃªm `Emoticon` vazio no JSON.
- IA: `AIChoiceEngine.escolher`/`canAttackTarget` e `_escolherSkillDeCombate` filtram skills seladas;
  `SkillLogic` recusa a execuÃ§Ã£o e `controles.js` bloqueia o jogador com a mensagem canÃ´nica do motivo.

**ValidaÃ§Ã£o:** `harness_fase3_volateis.cjs` 44/44 (definiÃ§Ãµes, aplicaÃ§Ã£o/coexistÃªncia, imunidades,
flinch 1x por turno, expiraÃ§Ã£o de taunt/encore, disable por slot, yawningâ†’sleep 10, nightmare 1/8,
Heal Bell removendo volÃ¡teis, `DisableBattleEvent`); bateria completa de 20 harnesses sem regressÃ£o;
`node --check` em todos os arquivos alterados.

**Status da 2Âª leva (atualizado em 2026-11-18):** `immobilized`, `ingrain`, `chasing`, `enraged`,
`exposed`, `minimized`, `defense_curl`, `follow_me`, `safeguard`, `destiny_bond` e `decoy` foram
implementados - ver a secao 4.3. Os eventos de combate pendentes foram implementados na 3a leva -
ver a secao 4.4. A Fase 3 fica fechada no recorte atual; restam apenas as pendencias justificadas
(`KnockMoneyEvent`, `DropItemEvent`, `MirrorMoveEvent`, `ElementDifferentUseEvent`).

**Fora de escopo por ora:** `CounterDisableBattleEvent` + status `cooldown` (`AfterActions` do
`gigaton_hammer.json`) nÃ£o tÃªm efeito no motor atual porque Gigaton Hammer (ID 919) nÃ£o estÃ¡ no
recorte de skills exportado (`data/skill_effects_data.js` nÃ£o contÃ©m `919`). A mecÃ¢nica Ã© idÃªntica
ao `DisableBattleEvent` (grava `UsageSlot` em `SlotState`), entÃ£o basta registrar o handler quando
a skill entrar no recorte (Fase 5).

## 4.3) Registro de implementacao da Fase 3 - status volateis, 2a leva (2026-11-18)

**Concluido.** Onze entradas novas em `alvo.volateis` (dez status + `decoy`), todas com efeito
real em combate e fieis ao `Data/Status/*.json` do PMDO 0.8.12:

| status | counter | gatilho canonico | efeito no motor |
|---|---|---|---|
| `immobilized` | 5 | `BeforeStatusAdds TypeCheck ghost`; `ImmobilizationEvent`; `SnapDashBackEvent` | imune em Ghost; CantWalk via `naoPodeAndar`; DashAction volta ao tile de origem (`snapDashBack`) |
| `ingrain` | 10 | `ImmobilizationEvent` + `AnchorState`; `OnTurnEnds FractionHealEvent 6`; `TypeVulnerableEvent ground` | CantWalk; cura MaxHP/6 por rodada; imunidade a Terra vira neutro (`alvoEnraizado`) |
| `chasing` | 5 | `Targeted`; `PursuitEvent` | guarda o alvo do golpe; quando ele anda, warpa para tile adjacente livre (AnchorState bloqueia) |
| `enraged` | 10 | `AfterBeingHits OnHitEvent RequireDamage` | +1 de Ataque (mod_attack) a cada dano de golpe com atacante |
| `exposed` | 30 | `NoImmunityEvent` + `NoResistanceEvent`; `IgnoreHaxEvent` | 0.0 e 0.5 viram 1.0 no `calcularDanoFinal`; precisao efetiva 101 (`alvoExpuesto`) |
| `minimized` | - | so `TransferStatusState` | marcador de combo; efeito real e o `StatusStackBattleEvent mod_evasion` da skill |
| `defense_curl` | - | so `TransferStatusState` | marcador de combo; efeito real e o `StatusStackBattleEvent mod_defense` da skill |
| `follow_me` | 3 | `ProximityEvent Radius 3 TargetAlignments Foe`; `DrawAttackEvent DrawFrom Friend` | ataque inimigo contra aliado no raio 3 e redirecionado ao portador |
| `safeguard` | 15 | `ExceptInfiltratorStatusEvent` + `StateStatusCheck BadStatusState` | bloqueia status negativos; `infiltrator` (skills 498/533) atravessa |
| `destiny_bond` | 4 | `Targeted`; `AfterBeingHits DestinyBondEvent`; `OnWalks RemoveEvent` | replica o dano recebido no alvo do vinculo (com guarda de reentrancia); termina ao andar |
| `decoy` | 15 | `ProximityEvent Radius 1`; `DrawAttackEvent DrawFrom Foe\|Friend` | redireciona qualquer ataque contra quem esta no raio 1 |

**Integracoes:**
- `statusEngine.aplicarStatus` aceita `targeted` (TargetChar de `chasing`/`destiny_bond`, com falha
  se o alvo ja morreu), `infiltrator` e aplica o filtro de `safeguard`; `aplicarStatusEm` no
  `battleEventHandlers` repassa `extras.targeted`/`extras.infiltrator`, e o `StatusBattleEvent`
  calcula `target = AffectTarget ? Target : User` e `origin` correspondente.
- `naoPodeAndar` e `snapDashBack` centralizam o CantWalk/Dash; `pokemonai.js` (inimigo e aliado) e
  `controles.js` (andar, correr e troca) consultam o motor antes de mover. `SkillLogic` executa o
  dash com `iniciarLungeVisual` quando ha `snapDashBack`.
- `Personagem.moverPara` dispara `registrarMovimento` + `aoMover` (exceto em `MoveToLoc` de dash,
  que nao e Walk); `aoMover` warpa os perseguidores (`chasing`) e remove `destiny_bond`.
- `registrarDanoRecebido` -> `aoReceberDano` (AfterBeingHits) concede o `enraged` e replica o
  `destiny_bond`; `Player.receberDano` tambem aceita `opcoes` e repassa.
- `SkillLogic` monta o pack com `alvoExpuesto`/`alvoEnraizado`, consulta `redirecionarAlvo`
  (follow_me/decoy) antes da checagem de alcance e usa a precisao de `exposed` (101).
- `combate.calcularDanoFinal` converte imunidade e resistencia apenas quando o alvo esta exposto e
  respeita o `TypeVulnerableEvent` de Terra do `ingrain`.

**VFX:** o reflexo do `destiny_bond` toca a particula `Destiny_Bond` sobre o tile do alvo vinculado
no instante do dano replicado (`effectManager.playEffect`), para o jogador enxergar a origem do
dano. O C# canonico apenas chama `InflictDamage`, que gera log e pose Hurt; a particula e uma
leitura visual do vinculo, coerente com o VFX da skill.

**Emoticons:** `Exclaim_DarkBlue` (chasing), `Fist_Yellow` (enraged), `Exposed_Yellow` (exposed),
`Exclaim_Pink` (follow_me), `Shield_Tan` (safeguard) e `Skull_DarkBlue` (destiny_bond), extraidos
dos `.dir` do PMDO para `assets/statusico/` e registrados em `statusIcons.js`. `immobilized`,
`minimized`, `defense_curl` e `decoy` tem `Emoticon` vazio no JSON.

**Validacao:** `harness_fase3_leva2.cjs` 74/74 (definicoes/counters, TypeCheck Ghost, CantWalk,
cura e expiracao do ingrain, warp do chasing com AnchorState, +Ataque do enraged, exposed em
imunidade/resistencia/0.25 e Terra do ingrain, marcadores inertes, redirecionamento de
follow_me/decoy com raio, safeguard + Infiltrator, destiny_bond com reentrancia e OnWalks,
`AffectTarget=false` do StatusBattleEvent e existencia dos assets); bateria completa de 22
harnesses sem regressao; `node --check` nos arquivos alterados.

**Limitacoes declaradas:** `safeguard` conta no fim da rodada (o JSON usa `OnTurnStarts`, mas a
rodada inteira serve de barreira); `follow_me`/`decoy` redirecionam so o alvo primario (golpes de
area preservam os demais alvos); `disable`/`cooldown` continuam sem contador por ausencia de
`CountDownState` no JSON; `minimized`/`defense_curl` sao marcadores inertes por desenho.

**Pendente da Fase 3 (eventos de combate sem handler):** nenhum com efeito de combate no recorte
atual - ver a 3a leva na secao 4.4. Restam apenas pendencias justificadas (`KnockMoneyEvent`,
`DropItemEvent`, `MirrorMoveEvent`, `ElementDifferentUseEvent`).

## 4.4) Registro de implementacao da Fase 3 - eventos de combate, 3a leva (2026-11-18)

**Concluido.** Sete eventos canonicos com efeito real em combate, mais cinco modificadores de base
power que passam a ser lidos dos dados em vez de hardcode:

| evento | skills | fase | efeito no motor |
|---|---|---|---|
| `WeightBasePowerEvent` | 67, 447 | beforeHits | `basePower` vem do peso do alvo (200:160, 100:120, 50:100, 25:80, 10:60, senao 40) |
| `StatusPowerEvent` | 138, 265, 358, 419, 474, 839 | beforeHits/onActions | `Power *= 2` quando a fonte (`AffectTarget`) tem o `StatusID`; inclui volateis e `was_hurt_last_turn` via `foiAlvejado` |
| `MajorStatusPowerEvent` | 263, 506, 844 | onActions/beforeHits | `Power *= Num / Den` com qualquer `MajorStatusState` na fonte, aplicado uma unica vez |
| `TipPowerEvent` | 205, 301 | beforeHits | dobra o dano por SQM alem do primeiro, medindo do `StrikeStartTile` (tile do usuario antes do dash) |
| `DistanceDropEvent` | 222 | beforeHits | divide por 2 por SQM alem do primeiro, tambem a partir do `StrikeStartTile` |
| `RestEvent` | 156 | onHits | aplica `sleep` silencioso (status check antes), cura `MaxHP` cheio, registra `ctx.damageHealedTarget` |
| `CrashLandEvent` | 26, 136, 853 | afterActions | `max(1, MaxHP / HPFraction)` se `ctx.acertos == 0`; bloqueado por Rock Head/Magic Guard |
| `HPActionCheckEvent` | 187 | onActions | `ctx.cancelado` quando `HP <= MaxHP / HPFraction` (consome o turno, sem animar) |
| `RandomGroupWarpEvent` | 100 | onHits | reposiciona o alvo instantaneamente (`teleportarPara`) em SQM conectado dentro de `Distance` (BFS 8-direcoes) e leva os aliados do 3x3 de origem (`WarpNear`), sem animacao de caminhada; `AnchorState` bloqueia |

**Modificadores de poder (data-driven):** `SkillLogic._modsDePoderDaSkill(ficha)` le
`battle.events.beforeHits/onActions` direto da ficha (com cache `POWER_MODS_CACHE` por id e leitor
local como fallback, sem depender do load order do dispatcher). O hardcode `STATUS_POWER_TARGET` e o
caso especial da Avalanche 419 foram removidos; `WeightBasePowerEvent` roda antes da guarda de base
power 0 para que Low Kick/Grass Knot nao curto-circuitem.

**Peso das especies:** `tools/export_monster_weight.js` le `Object.Forms[0].Weight` de
`Data/Monster/*.json` e escreve `data/monster_weight_data.js` (`window.MONSTER_WEIGHTS`, 1011
especies). `speciesData.pesoDeEspecie(nome)` normaliza o nome (minusculo, sem espacos) e devolve
`null` quando nao existe - peso desconhecido mantem o base power original, sem dano inventado.

**Aliados do warp:** `mesmaFaccaoDe(origem, alvo)` reproduz `GetMatchup == Alignment.Friend` por
time real (`listaInimigos` / time do jogador + `listaAliados`), nao pelo alinhamento generico
"aliado do jogador".

**Validacao:** `harness_fase3_leva3.cjs` 23/23 (faixas de peso, status/major status com e sem
volatil, tip/drop por distancia, Rest com e sem safeguard, Crash Land com/sem acerto e Rock Head,
HPActionCheck nos dois lados do limite, warp com aliados/neutros/AnchorState); os mods foram
conferidos contra os dados reais da ficha (67/447 weight, 474/839 poison+poison_toxic, 138/265/358
sleep/paralyze, 419 was_hurt_last_turn, 263/506/844 majorStatus, 205/301 tip, 222 drop); bateria
completa de 23 harnesses sem regressao; `node --check` nos arquivos alterados.

**Pendencias justificadas (nao implementadas):** `KnockMoneyEvent` e `DropItemEvent` (nao ha
economia de dinheiro nem itens derrubados no recorte), `MirrorMoveEvent` e
`ElementDifferentUseEvent` (exigem copia de ficha / skill alternativa fora do pipeline atual);
`CounterDisableBattleEvent` + status `cooldown` ficam para a Fase 5 se Gigaton Hammer 919 entrar no
recorte. `SetAccuracyEvent` ja estava coberto por `climaEngine.modificadorAccuracy` (Blizzard 59,
Thunder 87, Hurricane 542) e nao foi reimplementado.

**Correcoes pos-teste no navegador (2026-11-18):**
- **Rollout 205 / Ice Ball 301:** o `TipPowerEvent` media a distancia depois do dash, quando o corpo
  ja estava colado no alvo. Agora `rushPendente.strikeStartTile` grava o tile de origem antes do rush
  e `calcularDanoDeStrike(..., { origem })` mede dali (aceita tanto `{x,y}` quanto `gridX/gridY`),
  reproduzindo o `StrikeStartTile` de `DSceneAction.PreProcessAction`.
- **Teleport 100:** o warp usava `moverPara` (animacao `Walk` e `OnWalk`). `Personagem.teleportarPara`
  reposiciona o corpo instantaneamente (grid, pixel, `destinoPixel`, Idle) e e usado tanto no alvo
  quanto nos aliados 3x3, como `Character.CharLoc = loc + WarpNear`.
- **Rest 156:** validado no fluxo completo do jogador (`calcularEExecutarAtaque` com e sem alvo),
  com a classe `Player` real: remove o major anterior, aplica `sleep`, restaura `MaxHP` e atualiza
  `heroiHP`/HUD.
- **Facade 263:** o poder dobra com qualquer status major (canonico `MajorStatusPowerEvent` 2/1).
  Com `burn`, o dano final fica ~1.33x porque o burn aplica o `MultiplyCategoryEvent` 2/3 ao ataque
  fisico; com poison/paralysis o resultado se aproxima do dobro.
- **Validacao:** `harness_leva3_fix.cjs` 26/26 (dash por distancia, teleporte instantaneo com aliado,
  Rest no fluxo real e Facade com/sem status) e bateria de 25 harnesses sem regressao.

## 5) CritÃ©rios de validaÃ§Ã£o (por fase)
- **Fase 1:** inimigos spawnados tÃªm `learnedSkillIds/equipadas/skillCharges` coerentes com espÃ©cie/nÃ­vel; PP inicial correto.
- **Fase 2:** em combate, inimigos usam skills do loadout (consomem PP), aplicam dano/alcance corretos e o turno conclui sem travar; fallback funciona sem PP.
- **Fase 3:** skills de status/estÃ¡gios aplicam em alvos vÃ¡lidos, respeitam imunidades/tipos, ticks/expiraÃ§Ã£o e bloqueios de aÃ§Ã£o funcionam no turno inimigo.
- **Fase 4:** inimigos escolhem skills diferentes conforme contexto (melee vs ranged, alvo fraco a tipo, aplicar status Ãºtil, manter distÃ¢ncia quando apropriado) e se posicionam de acordo; sem loops/travas de decisÃ£o.
- **Geral:** sem regressÃ£o no fluxo de turnos, â€œandar livrementeâ€, ritmo fora de combate, player e aliados; validar com `node --check` nos arquivos alterados e testes manuais no Chrome (`http://localhost:8765/jogo.html`, `Ctrl+Shift+R`), inspecionando com `window.turnos.obterResumoTurno()` e estado dos atores.

## 6) Resumo de arquivos-alvo principais
- **Skills/moveset:** `src/entities/entidades.js`, `src/entities/player.js` (reuso), `src/world/respawn.js`, `src/debug/dev.js`, (novo util moveset, se criado), `data/skill_learnsets*`.
- **ExecuÃ§Ã£o/combate:** `src/turns/turnos.js`, `src/combat/SkillLogic.js`, `src/combat/attackArea.js`.
- **Status/efeitos:** `src/combat/statusEngine.js`, `src/combat/skillEffects.js`, `src/combat/statStages.js`, `data/skills_effects*`.
- **IA:** `src/entities/pokemonai.js`, (novo `src/entities/enemyCombatAI.js` ou similar), `src/turns/turnos.js`.
- **ReferÃªncia obrigatÃ³ria (consulta):** `third_party/PMDOSetup/PMDO/Data/{AI,Skill,Monster,Status}`, `third_party/PMDODump`/RogueEssence, `mapa-completo-dos-dados-pmdo.md`, docs de aÃ§Ãµes/VFX.
