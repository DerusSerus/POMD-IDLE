# Plano de implementação: inimigos (skills, status e melhoria de IA)

> Documento de planejamento. Antes de codar cada mecânica, consultar as referências canônicas PMDO/RogueEssence indicadas (regras do projeto).

## 1) Diagnóstico do estado atual (base no código)

### Skills
- **Player** já tem pipeline canônico básico: `learnedSkillIds`, `equipadas[4]`, `skillCharges`, learnset por nível (`data/skill_learnsets*.js`, `player.aprenderSkillsAteNivel`), seleção/uso via input e execução por `SkillLogicEngine.calcularEExecutarAtaque` (`src/combat/SkillLogic.js`), efeitos por `skillEffects`/`statusEngine`.
- **Inimigos (`InimigoSelvagem`)** (`src/entities/entidades.js`) recebem stats/tipos/EXP/status, mas **não** recebem learnset, skills conhecidas/equipadas nem PP/cargas.
- **Turno do inimigo** (`src/turns/turnos.js` → `_startNpcAction` / `_performNpcMeleeAttack`): FOE anda via `aiInimigo.processarIAInimigo` e, se adjacente ao herói, executa **melee básico fixo** (dano ~5, tipo NORMAL, sem ficha de skill, sem PP, sem efeitos de skill). Não usa `SkillLogic` para escolher/disparar skills do inimigo.
- **Spawn** (`src/world/respawn.js`, `src/debug/dev.js`): instancia `InimigoSelvagem` sem atribuir moveset/loadout.

### Status
- **Motores já existem**: `src/combat/statusEngine.js` (status maiores/menores, imunidades por tipo, contadores, ticks, `podeAgir`, bloqueios, carga/charge, descongelamento, etc.), `src/combat/statStages.js` (±6 / spd ±3), `src/combat/skillEffects.js` (aplica status/estágios/cura/dreno/clima por `SKILLS_EFFECTS`), integração no fluxo de dano/efeitos (`entidades.js`, `SkillLogic.js`).
- **Inimigos** já possuem campos de status e passam por `podeAgir`/atualizações, mas **raramente infligem status** por não usarem skills com efeitos; a IA não avalia status próprios/do alvo ao decidir ações.

### IA
- **`src/entities/pokemonai.js`** implementa estrutura inspirada em PMDO (táticas/planos: `AttackFoes`, `FollowLeader`, `Explore`, `Wait`, pathfinding/heurística 8 direções, anti-travamento/flanqueio básico, modos de patrulha/perseguição).
- **Limitações atuais**: decisão de ataque é, na prática, “chegar e bater melee adjacente” no `turnos.js`; não há seleção de **qual skill usar**, nem uso de `AttackRange`/alcance-alvo real da skill, nem `AttackPattern`/`PositionPattern` canônicos, nem pontuação por efetividade/tipo/categoria (físico/especial), dano esperado, chance de acerto, status úteis, PP disponível, alcance (melee/linha/área/projétil/self) ou comportamento diferenciado ranged/área/suporte/fuga.

## 2) Princípios e referências canônicas (obrigatório antes de codar cada fase)

Consultar **antes de implementar** cada mecânica (regras do projeto):
- **Código/dados canônicos PMDO**: `F:\POMD IDLE\third_party\PMDOSetup\PMDO\Data\AI\`, `...\Data\Skill\`, `...\Data\Monster\`, `...\Data\Status\` (e `...\PMDO\Data` conforme mapa). 
- **Dump/C# (fórmulas e lógica exata)**: `third_party\PMDODump\` (ex.: `DataGenerator/Data/AIInfo.cs`, dados/geração de skills/monstros/zonas) e, quando aplicável, `RogueEssence` (AI/planos, `GameAction`, ranges/alvos).
- **Guias locais**: `docs/PMDODump-context.md` como índice rápido (validar existência/atualização; se ausente/desatualizado, usar dump bruto), `...\pmdo-data-mapping\mapa-completo-dos-dados-pmdo.md` para estrutura de Data, `docs/MAPA-ACOES-GFXPARAMS.md` e `docs/RELATORIO-ARQUETIPOS-ANIMACAO-2026-11-13.md` para pose/hitbox de skills.
- **Diretriz**: transpor lógica/fórmulas/campos para o JS do projeto mantendo semântica compatível; só simplificar com critério explícito e documentado quando o motor atual não suportar (ex.: pipeline completo `GameAction`/IQ).

## 3) Fases de implementação (ordem recomendada)

### Fase 0 — Levantamento canônico e inventário de dados (pré-requisito)
**Objetivo:** definir contratos de dados e lacunas antes de alterar runtime.
- Mapear no PMDO/PMDODump: estrutura de **learnsets/moves por espécie/nível/forma** (Gen1 inicial), campos relevantes de **Skill** (categoria phys/spec/status, poder, precisão, PP/strikes/charges, alcance/range/target/hitbox, prioridade, efeitos/status/estágios, flags como contact/no-damage/self/charge/recoil), e parâmetros de **AI** (`AITactic`, `AttackFoesPlan`: `AttackRange`, `AttackPattern` canônico, `PositionChoice/Pattern`, restrições de aproximação, uso de skills de status/suporte).
- Inventariar no projeto: formato real de `window.SKILLS_LEARNSET`/`skill_learnsets_data.js`, fichas `skillDataBank`/`SKILLS_DATA`, efeitos `SKILLS_EFFECTS`, classificação de alcance/categoria/alvo já disponível em `SkillLogic`/`attackArea`/arquétipos.
- **Entregável:** tabela de mapeamento (campo canônico → campo/dado JS existente ou a criar) + lista de simplificações adotadas.
- **Arquivos foco (leitura):** `data/skill_learnsets*.js`, `data/skills*.js/json`, `src/combat/SkillLogic.js`, `src/combat/attackArea.js`, `src/entities/pokemonai.js`, refs PMDO/Dump.

### Fase 1 — Infra de skills para inimigos (moveset, PP e loadout)
**Objetivo:** todo inimigo nascer com moveset válido e estado de PP equivalente ao player.
- **Modelo na entidade**: em `InimigoSelvagem` (`src/entities/entidades.js`), adicionar/paridade com player: `learnedSkillIds`, `equipadas` (4), `skillCharges`, helpers (`_chaveLearnset`, `_cargasMaxSkill`, aprender até nível, equipar/remover, escolher skill usável). Inicializar no construtor com base em `this.nome` e `this.nivel` (já escalado por andar).
- **Geração de moveset**: reutilizar/abstrair lógica do `Player` para uma rotina comum (ex.: util em `src/entities` ou `src/combat`) que leia `SKILLS_LEARNSET` e monte: aprender skills até o nível atual, preencher `skillCharges` com PP máximo da ficha, montar loadout inicial (ex.: últimos 4 aprendidos ou critério compatível ao canônico, evitando slots vazios quando houver opções).
- **Integração de spawn**: `src/world/respawn.js` e `src/debug/dev.js` (e qualquer outro ponto que crie `InimigoSelvagem`) devem garantir inicialização do moveset após nível/espécie definidos; considerar variação futura por pool/zona (fase posterior/canônica).
- **Consistência com `SkillLogic`**: `SkillLogic` já consome `equipadas/learnedSkillIds/skillCharges` e consome PP — validar que inimigos passam pelas mesmas checagens (PP 0, skill conhecida) e que fallback para ataque básico funciona quando sem PP/skills.
- **Arquivos-alvo:** `src/entities/entidades.js`, `src/entities/player.js` (extração/reuso opcional), `src/world/respawn.js`, `src/debug/dev.js`, possivelmente util novo `src/entities/moveset.js` ou equivalente.
- **Dependência:** Fase 0.

### Fase 2 — Execução de skills por inimigos (integração de combate)
**Objetivo:** inimigos usarem skills reais (dano, alcance, efeitos) em vez de melee fixo.
- **Substituir melee hardcoded**: em `src/turns/turnos.js` (`_startNpcAction`, `_performNpcMeleeAttack`), trocar o ataque adjacente fixo por fluxo orientado a skill: obter skill escolhida pela IA (Fase 4) → validar alvo/alcance/PP/condições (`SkillLogic`/helpers) → executar via `SkillLogicEngine.calcularEExecutarAtaque(id, inimigo, alvo)` (ou API equivalente) respeitando travas de animação/`_monitorNpcCompletion`/consumo de turno.
- **Seleção de alvo por skill**: suportar alvo único, frente/linha, área/adjacência e self conforme `range/target/hitbox` da ficha (`attackArea.js`/classificação existente); para skills não-dano (status/buff/self), alvo pode ser o próprio usuário ou aliado conforme alinhamento.
- **Fallback seguro**: se não houver skill usável no contexto, usar ataque básico canônico (skill 0/ataque padrão do motor) em vez de número mágico, preservando animação e conclusão de turno.
- **Multi-turn/charge/repeat**: garantir que estados de carga (`charging_*`, `flying`, `digging`, etc.), repetição (`REPEAT_HIT`), recarga e interrupções funcionem para NPCs como para o player (reuso de `statusEngine`/`SkillLogic`), sem travar turno.
- **Arquivos-alvo:** `src/turns/turnos.js`, `src/combat/SkillLogic.js` (ajustes de compatibilidade NPC, se necessário), `src/combat/attackArea.js`, `src/entities/entidades.js`.
- **Dependência:** Fase 1.

### Fase 3 — Status: cobertura, aplicação e sinergia para inimigos
**Objetivo:** inimigos infligirem e sofrerem status/estágios de forma consistente com os motores existentes.
- **Cobertura de efeitos**: validar que `SKILLS_EFFECTS` das skills presentes nos movesets inimigos (iniciais/Gen1) estejam mapeados em `skillEffects.js` e suportados por `statusEngine`/`statStages` (status principais já suportados, estágios `mod_*`, cura, dreno, clima, remoção, etc.). Levantar lacunas (ex.: confusão, flinch, imobilização, vínculos avançados, voláteis específicos) e decidir: implementar no motor ou degradar de forma segura/documentada.
- **Aplicação em alvos corretos**: confirmar que efeitos self/alvo/inimigos/aliados respeitam alinhamento de facção (FOE vs PLAYER/FRIEND) e que `attackArea` entrega alvos coerentes para área/linha.
- **Resistências/imunidades e feedback**: usar checagens já canônicas (tipo imune, status já ativo, substituição de major status, falha silenciosa) e garantir logs/HUD consistentes; inimigos não devem “ignorar” imunidades.
- **Ticks e turno**: confirmar que DoT/regen/expiração/`podeAgir` (sono, paralisia, congelamento, carga) são processados corretamente na rodada dos inimigos com o novo ritmo/ordem de turnos (já parcialmente integrado).
- **IA ciente de status (ponte para Fase 4):** expor utilitários para avaliar: “alvo já está com status X?”, “vale aplicar estágio?”, “estou impossibilitado/carregando?”.
- **Arquivos-alvo:** `src/combat/skillEffects.js`, `src/combat/statusEngine.js`, `src/combat/statStages.js`, `data/skills_effects*.js` (se houver geração/ajustes), `src/turns/turnos.js`.
- **Dependência:** Fases 1–2; pode evoluir em paralelo com Fase 4.

### Fase 4 — Melhoria de IA (seleção de skill, alvo e posicionamento)
**Objetivo:** decisão tática próxima do PMDO (dentro do que o motor suporta), substituindo “andar + bater adjacente”.
- **Camada de decisão de combate** (novo módulo recomendado, ex. `src/entities/enemyCombatAI.js` ou expansão de `pokemonai.js`): dado `ator`, contexto (alvos visíveis/alcançáveis, mapa, facções, status, PP), retornar ação `{ tipo: 'skill'|'move'|'wait', skillId, alvo, posicaoDesejada }`.
- **Escolha de skill (AttackChoice-like simplificado/canônico)**:
  - Filtrar skills usáveis: equipada/conhecida, PP > 0, não bloqueada por status/carga, alvo válido no alcance/range atual ou alcançável com 1 passo.
  - Classificar por intenção: dano direto, dano com efeito secundário, status/debuff, buff/self/setup, cura/suporte (se aplicável a inimigos), considerando `categoria` (físico/especial/status), poder, precisão, prioridade, efeitos (`SKILLS_EFFECTS`).
  - Pontuar: efetividade de tipo vs alvo, dano esperado aproximado (reuso de lógica de `SkillLogic` em modo simulação/dry-run se viável), valor de aplicar status/estágio quando útil e não redundante, alcance (prefira golpe que acerta agora; senão avalie reposicionar), custo/oportunidade de PP.
  - Seleção com ponderação/aleatoriedade controlada (evitar comportamento 100% determinístico), semelhante ao espírito de padrões de ataque do PMDO.
- **Escolha de alvo**: priorizar líder/alvos ameaçadores conforme facção, distância, HP, vulnerabilidade a status/elemento, possibilidade de acerto (linha/área pega mais alvos? evitar acertar aliados se houver friendly-fire relevante).
- **Posicionamento (PositionPattern-like)**:
  - Melee: buscar adjacência ótima (flanco, evitar ficar cercado se possível).
  - Ranged/projétil/linha: manter distância dentro do `AttackRange`/alcance da skill, alinhar linha/retas quando a skill exigir, sem entrar em alcance inimigo desnecessariamente.
  - Área: posicionar para maximizar alvos válidos.
  - Sem opção ofensiva: aproximar, patrulhar (`Explore`) ou esperar conforme tática.
- **Integração com `pokemonai.js`/táticas**: fazer `AttackFoesPlan`/tática consultar a nova decisão de combate em vez de apenas “ir até o alvo e melee”; preservar `FollowLeader`/`Explore`/`Wait` e estados (patrulha, perseguição, alerta) quando não houver ataque vantajoso.
- **Parâmetros por espécie/tática (dados)**: permitir configurar por inimigo/espécie (ou defaults) campos inspirados em PMDO — ex.: `attackRange`, preferência melee/ranged, agressividade, uso de status — inicialmente hardcoded/config simples, evoluindo para leitura de dados/tabelas canônicas.
- **Arquivos-alvo:** `src/entities/pokemonai.js`, `src/turns/turnos.js`, novo `src/entities/enemyCombatAI.js` (ou similar), `src/combat/SkillLogic.js`/`attackArea.js` (consultas de alcance/alvos/simulação), `src/entities/entidades.js`.
- **Dependência:** Fases 1–3.

### Fase 5 — Dados canônicos, balanceamento e polimento
**Objetivo:** aproximar do comportamento/dados do PMDO e estabilizar.
- Refinar movesets iniciais com base em learnsets/spawn canônicos (espécie/nível/andar/pool de zona) e ajustar PP/loadout.
- Calibrar IA (pesos de pontuação, agressividade, uso de status vs dano) para não ficar nem trivial nem injusta; garantir variedade entre espécies.
- Cobrir casos especiais comuns: skills de duas fases/carga, recoil/autodano, cura, auto-buff, skills sem dano, multi-hit, área grande, clima/terreno se aplicável.
- Performance: evitar pathfinding/pontuação pesada por frame; cachear avaliações por turno do ator quando possível.

## 4) Dependências e ordem de execução
1. **Fase 0** (canônico + inventário) → base para tudo.
2. **Fase 1** (moveset/PP/loadout em inimigos) → pré-requisito de uso real.
3. **Fase 2** (execução de skills no turno inimigo) → torna skills funcionais.
4. **Fase 3** (status/efeitos/sinergia) — pode iniciar ajustes em paralelo a 2, mas validar integrado após 2.
5. **Fase 4** (IA de escolha/posicionamento) → depende de 1–3 para decidir bem.
6. **Fase 5** (dados finos e balanceamento) → contínua após integração.

**Risco/atenção:** mudanças em `turnos.js` afetam ritmo e travas (já sensível); manter conclusão de turno via monitoramento/`_after*`/`safeDone` e respeitar estados `travadoNoAtaque/estaAndando/estaMorrendo`. Garantir que toda skill inimiga finalize corretamente (inclusive animações longas, charge e multi-hit) para não regredir travamentos.


## 4.1) Registro de implementação das Fases 1 e 2 (2026-11-18)

**Fase 1 — concluída.** `InimigoSelvagem` agora usa `speciesData.statsDeEspecie(nome, nivel)`
para HP, ataque, ataque especial, defesas e `expYield` (antes eram constantes HP 20 / atk e def 10).
Moveset, loadout e `skillCharges` já existiam; o PP do inimigo passou a ser limitador real:
`SkillLogic._cobrarCargas` desconta cargas de qualquer combatente (canônico `Character.cs`,
`LoseSkillCharges`), `aiChoices`/`_escolherSkillDeCombate` filtram skills sem PP e `MobSpawnWeak`
aplica metade do PP com teto, conforme `MobSpawnExtra.cs:37`. Log de spawn só aparece no DevKit.

**Fase 2 — concluída.** O fallback de melee mágico foi substituído pela skill 0 canônica
(`calcularEExecutarAtaque`, ficha com `BasePowerState.Power 30`, `DamageFormulaEvent`,
`baseCharges 0`), sem o veneno 30% inventado pelo legado. `_startNpcAction` respeita
`OccupiedwithAction()` e `_monitorNpcCompletion` reconhece `acaoChargePendente`, `rushPendente`
e `estaAndando`, com liberação de charge no fim da rodada para qualquer combatente.

**Validação:** `node --check` nos arquivos alterados; harness de Fases 1/2 13/13;
harness T3.3 19/19; bateria de harnesses de VFX/alignment/tiles/raios/onda11 sem regressão.

## 5) Critérios de validação (por fase)
- **Fase 1:** inimigos spawnados têm `learnedSkillIds/equipadas/skillCharges` coerentes com espécie/nível; PP inicial correto.
- **Fase 2:** em combate, inimigos usam skills do loadout (consomem PP), aplicam dano/alcance corretos e o turno conclui sem travar; fallback funciona sem PP.
- **Fase 3:** skills de status/estágios aplicam em alvos válidos, respeitam imunidades/tipos, ticks/expiração e bloqueios de ação funcionam no turno inimigo.
- **Fase 4:** inimigos escolhem skills diferentes conforme contexto (melee vs ranged, alvo fraco a tipo, aplicar status útil, manter distância quando apropriado) e se posicionam de acordo; sem loops/travas de decisão.
- **Geral:** sem regressão no fluxo de turnos, “andar livremente”, ritmo fora de combate, player e aliados; validar com `node --check` nos arquivos alterados e testes manuais no Chrome (`http://localhost:8765/jogo.html`, `Ctrl+Shift+R`), inspecionando com `window.turnos.obterResumoTurno()` e estado dos atores.

## 6) Resumo de arquivos-alvo principais
- **Skills/moveset:** `src/entities/entidades.js`, `src/entities/player.js` (reuso), `src/world/respawn.js`, `src/debug/dev.js`, (novo util moveset, se criado), `data/skill_learnsets*`.
- **Execução/combate:** `src/turns/turnos.js`, `src/combat/SkillLogic.js`, `src/combat/attackArea.js`.
- **Status/efeitos:** `src/combat/statusEngine.js`, `src/combat/skillEffects.js`, `src/combat/statStages.js`, `data/skills_effects*`.
- **IA:** `src/entities/pokemonai.js`, (novo `src/entities/enemyCombatAI.js` ou similar), `src/turns/turnos.js`.
- **Referência obrigatória (consulta):** `third_party/PMDOSetup/PMDO/Data/{AI,Skill,Monster,Status}`, `third_party/PMDODump`/RogueEssence, `mapa-completo-dos-dados-pmdo.md`, docs de ações/VFX.
