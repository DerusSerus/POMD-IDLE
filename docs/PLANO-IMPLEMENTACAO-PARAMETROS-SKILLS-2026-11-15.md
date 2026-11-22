# Plano de implementação — Parâmetros de skills (canônico PMDO) e impactos no POMD IDLE

> Data: 2026-11-15  
> Base: `docs/RELATORIO-PARAMETROS-SKILLS-CANONICO-2026-11-15.md`, `docs/RELATORIO-COMPARATIVO-TERMOS-PARAMETROS-SKILLS-2026-11-15.md`, `docs/RELATORIO-TERMOS-SKILLS-2026-11-14.md`, `docs/PLANO-INIMIGOS-SKILLS-STATUS-IA.md`, `docs/REFERENCIAL-ROGUEELEMENTS-ROGUEESSENCE-PMDODUMP.md`.  
> Regra de trabalho: antes de implementar cada mecânica/parâmetro, consultar a fonte canônica correspondente (RogueEssence/PMDC@8db33e4/DumpAsset@a7491f7/PMDODump, `GFXParams.xml`) e portar a semântica para o JS do projeto; registrar simplificações quando o motor não suportar o caso completo.

## Status de execucao (2026-11-21)

- **Fase 0:** parcial - matriz inicial criada em `docs/MATRIZ-CAMPOS-SKILL-CANONICO-INTERNO-FALLBACK.md`; normalizador `skillSchema` existente ampliado.
- **Fase 1:** completa (escopo solicitado) - `skillSchema.podeUsarSkill` unifica enabled/sealed/released/PP + voláteis; helpers `obterSlotSkill/definirSlotSkill`; `skillInstances` inicializado/sincronizado em player/entidades/itensChao/SkillLogic; wired em SkillLogic, controles, entidades, aiChoices, menuHabilidades e skillWheel. Fluxos forçados cobertos (`pularCustoPP/forcado/ignorarRestricoes/ignorarStatus`, follow-up/charge/sleep talk/fallback). Itens restantes cobertos no escopo atual (restauração PP sincroniza instância, TM mínimo com `definirSlotSkill`, itens equipados/uso seguro). Matriz canônico→interno→fallback completa em `docs/MATRIZ-CAMPOS-SKILL-CANONICO-INTERNO-FALLBACK.md`. Load/save descartado por decisão do usuário.
- **Fase 2:** majoritariamente coberta - TargetAlignments/alinhamento de explosão usados em schema/SkillLogic/attackArea; auditoria de bordas ainda pendente.
- **Fase 3:** completa (escopo prático/canônico) - Attack/Area/Offset/Projectile/Dash/Self/Wave/Throw cobertos; rays/boomerang/stopAtHit/stopAtWall/wideAngle/lagBehind/burstTiles/hitArea/coverage/offsetArea; HitOffset aplicado em AttackAction/OffsetAction/AreaAction (centro) e preservado em schema; LagBehind/linger lidos do hitbox/fx no timing; Wave wide aproximado e linger incluído no atraso; Throw respeita Coverage (Single/Line/WideAngle) em alvos/tiles; Dash respeita snapBack (rota/invest/status). PreActions/ActionFX/TileEmitter: delays/sons principais integrados no timing/execução existente; execução visual completa de todos emitters permanece no pipeline FX (Fase 6) com fallback seguro. Timing por Speed mantido em expansão/atraso existente; casos raros seguem validação por cenário.
- **Fase 4:** completa (escopo prático/canônico) - ExplosionData range/speed/hitTiles/targetAlignments/FX normalizados; `aplicarExplosao/tilesDaExplosao`; BEFORE_EXPLOSIONS/ON_HIT_TILES despachados; handlers de RemoveItem/RemoveTrap/RemoveTerrain/RemoveTerrainState presentes. Interações tile/item/trap/terrain cobertas por handlers/fallback seguro; fidelidade fina adicional depende de cenários/telemetria runtime (Fase 8).
- **Fase 5:** completa (escopo prático/canônico) - 138/138 tipos $type Event/BattleEvent registrados; `NOOP_SEGURO` vazio; SkillLogic consome invokedMoveId/dados alternativos e preserva `invokedMoveOriginalId` (PP original já cobrado; sem double-charge). Telemetria `relatorioCobertura()` validada em smoke. Aproximações reduzidas para 11 handlers documentados (ability system parcial; UseFoeItem; BideOrRelease; Prepare/PassJudgment sem placas completas; Mimic/Sketch/Transform com semântica limitada). Gaps remanescentes dependem de subsistemas ausentes e ficam rastreados como aproximação documentada.
- **Fase 6:** completa (escopo prático/canônico) - AbsoluteDelay/delay respeitados em PreActions/ActionFX/introFx/hitFx/explosion.introFx; screenMovement agendado; exporter preserva absoluteDelay; HitCharAction resolve ActionType/Process/anim com fallback Hurt; TileEmitter best-effort em playSkillTileFx. Limitações documentadas: paridade visual completa de todos emitters/poses GFXParams por cenário requer bateria visual dedicada.
- **Fase 7:** completa (escopo prático/canônico) - gate unificado, range/alinhamento/dano/estado; friendly-fire status AoE; dano esperado inclui precisão/STAB/strikes e ignora imunidade (mult<=0); PP/estados filtrados por podeUsarSkill; posicionamento via AIRangeCalculator; heurística leve de conservação de PP na seleção. Limitações documentadas: posicionamento tático fino por cenário e geometria completa exigem calibração por bateria de cenários.
- **Fase 8:** completa (escopo prático/canônico) - validação estática ampliada (138/138, NOOP_SEGURO vazio, 11 aproximações documentadas, wiring Fase 6/7, falhas=0), relatório auto `docs/RELATORIO-COBERTURA-FASE8-AUTO.md`, smoke browser script `scripts/smoke-fase8-browser.js` e telemetria `battleEventDispatcher.relatorioCobertura()`. Limitações documentadas: bateria exaustiva por cenário/skill no navegador é incremental e deve ser expandida conforme novos conteúdos.

> O plano nao deve ser apagado enquanto houver pendencias.

## 1) Objetivo e escopo

Implementar, de forma incremental e verificável, a cobertura dos **parâmetros canônicos de skills** (definição, execução/hitbox, explosão, pipeline de batalha, estados, FX/pose e instância em runtime) no motor do POMD IDLE, indicando para cada grupo:
- **Parâmetros-alvo** (o que passa a ser lido/interpretado).
- **O que isso atinge/viabiliza** (comportamento de jogo, sistemas afetados e usos futuros).
- **Arquivos/sistemas-alvo**, dependências, critérios de aceite e riscos.

**Fora de escopo imediato (mas habilitado por este plano):** paridade total frame-a-frame com PMDO, pipeline interno idêntico a `GameAction`/hitboxes nativas do RogueEssence, e cobertura exaustiva de 100% das skills/eventos em uma única entrega. A meta é ampliar cobertura canônica com fallback seguro e documentado.

## 2) Estado atual (resumo) e lacunas a atacar

- **Já existente/parcial:** `SkillLogic` (`src/combat/SkillLogic.js`) trata id, PP/cargas básicas, strikes, base power/precisão em casos cobertos, parte de hitbox/alcance/mira, cargas/charge/repeat e fluxos especiais; `hitboxEngine/attackArea` resolvem área/alcance de forma simplificada; `skillEffects`/`statusEngine`/`statStages` aplicam parte dos efeitos/status; FX via `data/skills_*fx*` e `effectManager`; dados em `data/skill_*` e bancos de skills.
- **Lacunas principais:** sem interpretação genérica do pipeline `BattleData` por prioridade/fase e `$type`; `SkillStates`/contextos incompletos; parâmetros de `HitboxAction`/explosão/emitters e `TargetAlignments` parcialmente ignorados; poses (`GFXParams`) e campos de `BattleFX`/emitters parciais; instância `Skill` sem `Enabled/Sealed` completo; 124 eventos PMDC ausentes, 8 estados parciais e 10 itens em verificação (Termos).

## 3) Princípios de implementação

- **Canônico primeiro:** semântica/campos vêm de `SkillData`/`BattleData`/`CombatAction`/`ExplosionData`/eventos PMDC e dados do DumpAsset; `GFXParams.xml` define `ActionType`/fallback.
- **Camadas com fallback:** ler parâmetro → normalizar para modelo interno → executar com fallback seguro se não suportado (nunca quebrar turno/fluxo). Registrar fallback em log/dev ou nota de dados quando relevante.
- **Compatibilidade:** preservar APIs/fluxos atuais (player, turnos, watchdog, conclusão de ataque, `travadoNoAtaque`, multi-hit/charge existentes) e o alias/contratos já usados pelo motor.
- **Priorização por impacto/ocorrência:** primeiro metadados + alvos/alcance/forma + eventos/estados mais frequentes; depois casos raros.
- **Testabilidade:** cada fase entrega comportamento observável (dano, status, área, alvo, timing/FX, consumo de PP) com cenários canônicos de referência.

## 4) Mapa de impacto (o que muda no jogo)

| Domínio de parâmetros | Sistemas atingidos | Impacto no jogo |
|---|---|---|
| Metadados e instância (`IndexNum`, `BaseCharges`, `Strikes`, `SkillNum/Charges/Enabled/Sealed`) | `SkillLogic`, `SkillData`/bancos, UI de skills, loadout, entidades | PP/cargas corretos, multi-hit fiel, disponibilidade/selagem, base para moveset de inimigos/IA. |
| `BattleData` básico (`Element`, `Category`, `HitRate`, `SkillStates` base) | Cálculo de dano/precisão, STAB/efetividade, `skillEffects` | Dano, acerto e tipo/categoria consistentes; estados como `BasePowerState`/flags de golpe respeitados. |
| `TargetAlignments` e alvos | `SkillLogic`, `hitboxEngine/attackArea`, resolução de facção | Skills de self/aliado/inimigo/área mista miram corretamente (buff, cura, suporte, AoE sem friendly-fire indevido). |
| `HitboxAction` (forma/alcance/trajetória/timing) | `hitboxEngine`, `SkillLogic`, `turnos`/conclusão, posicionamento | Alcance real (melee, linha, cone/círculo/cruz, offset, projétil com raios/stop/boomerang, onda/beam, arremesso, dash/snapback) e quem é atingido. |
| `ExplosionData` e interação com tiles | Área/splash, terreno/itens/traps (quando suportado) | Explosões/splash corretos (raio, alvos, tiles) e base para efeitos em tile. |
| Pipeline de eventos e estados (RogueEssence/PMDC) | `skillEffects`, `statusEngine`, `statStages`, combate | Efeitos on-hit/before/after/on-tile (dano, status, cura/dreno/recoil, modificadores, deslocamento, clima, terreno, itens) aplicados no momento certo. |
| `BattleFX`, emitters e `GFXParams`/poses | `effectManager`, `data/skills_*fx*`, animação de entidade | Sincronia visual/sonora, pose/ação correta, feedback de acerto/intro/explosão/área; legibilidade do combate. |
| Consumo por inimigos e IA | `entidades`, `respawn`, `turnos`, `pokemonai`/módulo de decisão | Inimigos com moveset/PP real, uso tático de skills (alcance, alvo, status, efetividade) — viabiliza Fases 1–4 do plano de inimigos. |

## 5) Fases de implementação

### Fase 0 — Inventário, normalização de dados e modelo interno (pré-requisito)
**Parâmetros-alvo**
- `SkillData`: `IndexNum`, `Name/Desc`, `Released`, `Comment`, `BaseCharges`, `Strikes`, `HitboxAction.$type` + campos, `Explosion`, `Data`.
- `BattleData`: `Element`, `Category`, `HitRate`, `SkillStates`, listas de eventos, `ElementEffects`, `IntroFX`, `HitFX`, `HitCharAction`.
- `Skill` runtime: `SkillNum`, `Charges`, `Enabled`, `Sealed`.

**Atinge**
- Contrato único de leitura (schema interno) para todo o motor; elimina divergências entre bancos/dados; base para qualquer cobertura nova e para moveset/IA de inimigos.

**Trabalho**
- Levantar campos reais em `data/skill_*`, `SkillData.js`, `skills_emitter_fx*`, `skill_effects*`, learnsets/status e comparar com DumpAsset v0.8.12.
- Definir/atualizar normalizador (ex.: util em `src/combat` ou camada de `SkillData`) que expõe: id, nome, elemento, categoria, `hitRate`, `basePower` (de `SkillStates.BasePowerState`), `baseCharges`, `strikes`, `hitbox` (tipo + params), `explosion`, `battle` (estados + eventos por fase + FX), flags úteis.
- Produzir matriz **campo canônico → campo interno → fallback** (e marcar `BasePowerState`/contextos em “verificar” com semântica definida).

**Arquivos-alvo:** `src/combat/SkillData.js`, `data/skill_*`, `data/skills_*`, (novo) `src/combat/skillSchema.js`/normalizador; leitura de ref. em DumpAsset/PMDODump.  
**Aceite:** qualquer skill usada consegue ser lida com defaults seguros; metadados/PP/strikes/basePower/hitRate/elemento/categoria acessíveis por API única.  
**Dependência:** nenhuma (início).

### Fase 1 — Metadados, PP/cargas, strikes e estados básicos de poder/contexto
**Parâmetros-alvo**
- `BaseCharges`/`Charges`/`Enabled`/`Sealed`, `Strikes`, `Category`, `Element`, `HitRate`.
- `SkillStates`: `BasePowerState` (`Power`) e estados de contexto/flag frequentes (Termos: `ContactState`, `SoundState`, `HealState`, `BladeState`, `FistState`, `JawState`, `PulseState`, `AdditionalEffectState`; verificar: `MoveCharge`, `SleepAttack`, `CureAttack`, `AttackEndure`, `Infiltrator`, `BoundAttack`).

**Atinge**
- Consumo de PP e disponibilidade corretos (incl. bloqueio por selado/desabilitado); multi-hit com contagem canônica; dano/acerto base corretos; modificadores condicionais (som/contato/lâmina etc.) e regras de agir/carregar passam a ter insumo canônico.

**Trabalho**
- Evoluir `_cobrarCargas`/gestão de cargas para respeitar `Enabled/Sealed` e fonte única de PP máximo.
- Garantir loop de strikes guiado por `Strikes` com aplicação por strike (dano/efeitos/timing) compatível ao fluxo atual.
- Integrar `BasePowerState` e flags de `SkillStates` no cálculo de dano/precisão e em `skillEffects/statusEngine` (gates: contato, som, cura, tipo de golpe, charge, agir sob status) com mapeamento explícito.
- Expor utilitário de “skill usável?” (PP>0, enabled, não selada, pré-condições de estado).

**Arquivos-alvo:** `src/combat/SkillLogic.js`, `src/combat/skillEffects.js`, `src/combat/statusEngine.js`, `src/combat/statStages.js`, `src/ui/menuHabilidades.js` (se exibir PP/estado), `src/entities/*.js` (campos de carga/estado).  
**Aceite:** strikes e PP batem com a ficha; skills seladas/desabilitadas não disparam; estados de contexto marcados influenciam regras cobertas (ex.: contato/som) sem regressão.  
**Dependência:** Fase 0.

### Fase 2 — Alvos e alinhamento (`TargetAlignments`, facções)
**Parâmetros-alvo**
- `TargetAlignments` em `HitboxAction` e em `ExplosionData` (`Self`, `Friend`, `Foe`, combinações/`None`).
- `BattleData.Category/SkillStates` quando influem alvo (self/buff/status) já mapeado.

**Atinge**
- Mira correta: auto-buff/cura no usuário ou aliado, ofensiva em inimigo, efeitos mistos; evita acertar facção errada; base para suporte de equipe e IA de escolha de alvo.

**Trabalho**
- Implementar resolvedor de alvos elegíveis por alinhamento + facção do usuário (PLAYER/FRIEND/FOE) e tipo de ação.
- Integrar ao fluxo de seleção de alvo em `SkillLogic` (substituindo heurísticas pontuais) e à coleta de alvos de área/linha.
- Aplicar alinhamento também à explosão/splash (Fase 4) quando ativa.

**Arquivos-alvo:** `src/combat/SkillLogic.js`, `src/combat/hitboxEngine.js`, `src/combat/attackArea.js`.  
**Aceite:** skills self-only não atingem inimigos; skills de inimigo não buffam o player indevidamente; combinações mistas respeitadas nos casos cobertos.  
**Dependência:** Fases 0–1.

### Fase 3 — `HitboxAction`: forma, alcance, trajetória e timing
**Parâmetros-alvo (por subtipo)**
- **Base:** `TileEmitter`, `PreActions`, `ActionFX` (`BattleFX`: `Delay/AbsoluteDelay/Sound/Emitter/ScreenMovement`), `LagBehindTime`, `HitOffset`.
- **AttackAction:** `HitTiles`, `BurstTiles`, `Emitter`, `WideAngle`, `CharAnimData`.
- **AreaAction:** `Emitter`, `HitTiles`, `BurstTiles`, `HitArea`, `Range`, `Speed`, `CharAnimData`.
- **OffsetAction:** `Emitter`, `HitTiles`, `BurstTiles`, `HitArea(OffsetArea)`, `Range`, `Speed`, `CharAnimData`.
- **LinearAction:** `HitTiles`, `Range`, `StopAtHit`, `StopAtWall`.
- **ProjectileAction:** linear + `Anim`, `Emitter`, `StreamEmitter`, `Rays`, `Speed`, `Boomerang`, `ItemSprite`, `CharAnimData`.
- **WaveMotionAction:** linear + `Anim`(beam), `Wide`, `Speed`, `Linger`, `CharAnimData`.
- **ThrowAction:** `Anim`, `Emitter`, `Range`, `Speed`, `Coverage`, `ItemSprite`, `CharAnimData`.
- **DashAction:** linear + `CharAnim/ActionType`, `AppearanceMod`, `SnapBack`, `WideAngle`(linha), `HitTiles`.

**Atinge**
- Quem é atingido e quando: adjacência e cobertura melee, cones/cruzes/círculos/lados, alcance deslocado, projéteis em raios (1/3/4/5/8), stop em hit/parede, bumerangue, feixe com largura/linger, arremesso em arco com cobertura de pouso, investida com percurso/snapback. Corrige discrepâncias de range/área e habilita decisões de posicionamento da IA.

**Trabalho**
- Introduzir/estender camada de resolução geométrica em `hitboxEngine/attackArea` orientada por `$type` e parâmetros (modelo unificado de “área de efeito/tiles/hit timing”).
- Projetar/usar estratégia de timing: expansão por `Speed`, atraso por `LagBehindTime`/distância, chegada de projétil/arremesso/onda antes de aplicar (reaproveitar/estender lógica atual de atrasos e multi-hit).
- Tratar `StopAtHit/StopAtWall`, `Boomerang`, `SnapBack`, `WideAngle/Rays/HitArea/Coverage/OffsetArea` progressivamente (priorizar tipos/skills mais frequentes do moveset atual e de inimigos).
- `PreActions`/`ActionFX` disparados em ordem correta (integração com Fase 6).

**Arquivos-alvo:** `src/combat/hitboxEngine.js`, `src/combat/attackArea.js`, `src/combat/SkillLogic.js`, `src/turns/turnos.js`, `src/entities/entidades.js` (movimento/dash/snapback), `src/combat/skillEffects.js`/`effectManager` (ganchos).  
**Aceite:** para conjunto canônico de referência (ex.: Tackle dash, Ember/área, Thunder Wave projétil linear, Rock Throw arco, Growl cone, Self-Destruct self+área, feixe/offset representativos) tiles/alvos e momento de aplicação condizem com os parâmetros; sem travar turno.  
**Dependência:** Fases 0–2.

### Fase 4 — `ExplosionData` e interação com tiles
**Parâmetros-alvo**
- `Explosion`: `TargetAlignments`, `HitTiles`, `Range`, `Speed`, `TileEmitter`, `Emitter`, `IntroFX`, `ExplodeFX`.
- Eventos relacionados (quando suportados): `OnHitTiles`, `BeforeExplosions`, `RemoveItemEvent/RemoveTrapEvent/RemoveTerrainStateEvent` (Termos/PMDC).

**Atinge**
- Splash/explosão com raio e alvos corretos; efeitos que modificam/interagem com tiles/itens/armadilhas/terreno (progressivo) — importante para skills como Self-Destruct e para consistência espacial.

**Trabalho**
- Modelar explosão como etapa pós-seleção/burst: área por `Range/Speed`, filtro por `TargetAlignments` e `HitTiles`, hooks `IntroFX/ExplodeFX`.
- Conectar `BeforeExplosions`/`OnHitTiles` ao dispatcher de eventos (Fase 5) e implementar handlers prioritários de tile (remover item/trap/terrain state) conforme suporte de mapa/terreno do projeto (com fallback se terreno/estado não existir).

**Arquivos-alvo:** `src/combat/SkillLogic.js`, `src/combat/hitboxEngine.js`, `src/combat/skillEffects.js`, `src/world/*` (tiles/itens/traps, se aplicável), `effectManager`.  
**Aceite:** explosões com `Range>0` atingem alvos/tiles esperados; skills sem splash permanecem inalteradas; handlers de tile não quebram quando estado/entidade ausente.  
**Dependência:** Fases 0–3, 5 (parcial).

### Fase 5 — Pipeline de `BattleData` (eventos, estados e modificadores)
**Parâmetros-alvo**
- Fases: `BeforeTryActions`, `BeforeActions`, `OnActions`, `BeforeExplosions`, `BeforeHits`, `OnHits`, `OnHitTiles`, `AfterActions`, `ElementEffects`.
- `SkillStates` completos relevantes e `HitCharAction`.
- Eventos/estados PMDC por prioridade (Termos): **parciais** (Contact/AdditionalEffect/Heal/Sound/Blade/Fist/Jaw/Pulse), **verificar** (BasePowerState já tratado, Cure/Sleep/AttackEndure/Infiltrator/Bound/MoveCharge), **ausentes** mais impactantes (ex.: `AdditionalEvent`, `BoostCriticalEvent`, `OnHitEvent`, `AddContextStateEvent`, `GiveMapStatusEvent`, `WeatherNeededEvent/SetAccuracyEvent`, `HPRecoilEvent`, `CutHPDamageEvent`, `HPBasePowerEvent`, `RemoveStatus/RemoveState/Status*`, deslocamento, modificadores de dano/acerto/base power, terreno/item/trap, etc.).

**Atinge**
- Efeitos secundários e regras no momento correto: dano por fórmula e modificadores, aplicação/remoção/empilhamento de status, cura/dreno/recoil/corte de HP, crítico/acerto/clima, contexto (charge/dormir-atacando), interação com terreno/itens, pós-ação — núcleo para paridade de skills e para IA avaliar valor real dos golpes.

**Trabalho**
- Criar **dispatcher de eventos por prioridade/fase** (ex.: `src/combat/battleEventDispatcher.js`) com registro de handlers por `$type` (PMDC/RogueEssence) e contexto de batalha (user, alvo(s), skill, strike, tile, flags).
- Mapear/implementar em ondas: (1) eventos já cobertos implicitamente (`DamageFormulaEvent`, `StatusBattleEvent/StatusStackBattleEvent`, `RemoveStatus*`, `RestoreHPEvent`, `HPDrainEvent`, `StatusPowerEvent`, `ChargeOrReleaseEvent`, etc.) → portar para handlers explícitos; (2) estados/flags de skill; (3) ausentes de alta ocorrência/impacto (lista do Termos/comparativo).
- Integrar com `statusEngine`, `statStages`, `skillEffects`, cálculo de dano/precisão e ciclo de turnos (bloqueios, contadores, fins de efeito).
- Para `$type` sem handler: **fallback documentado** (no-op seguro ou comportamento aproximado) + rastreio (telemetria dev) para priorização.

**Arquivos-alvo:** (novo) `src/combat/battleEventDispatcher.js`, `src/combat/battleEventHandlers/*.js` (ou equivalente), `src/combat/SkillLogic.js`, `src/combat/skillEffects.js`, `src/combat/statusEngine.js`, `src/combat/statStages.js`.  
**Aceite:** eventos das ondas implementadas disparam na fase correta e produzem efeito esperado em skills de referência; eventos desconhecidos não quebram execução.  
**Dependência:** Fases 0–2 (3–4 para fases de explosão/tile). **Esta é a fase de maior escopo** — executar em sub-ondas incrementais.

### Fase 6 — FX, VFX, áudio, pose e sincronização (`BattleFX`, emitters, `GFXParams`)
**Parâmetros-alvo**
- `BattleFX`: `Delay`, `AbsoluteDelay`, `Sound`, `Emitter`, `ScreenMovement`.
- Emitters/animações e campos (`AnimIndex`, `FrameTime`, frames, `Layer/Offset/LocHeight`, `UseDest`, ciclos, tipos listados no Termos) em `PreActions`, `ActionFX`, `IntroFX`, `HitFX`, `ExplodeFX`, `TileEmitter`, `StreamEmitter`.
- `CharAnimData`: `CharAnimFrameType.ActionType` e `CharAnimProcess` (`Process`, `AnimOverride`) mapeados via `Base/GFXParams.xml` (fallbacks/dash).
- `HitCharAction` (reação do alvo).

**Atinge**
- Fidelidade e legibilidade: som/tremor/partículas no momento certo, projéteis/feixes/arcos visíveis coerentes com a trajetória, pose correta do usuário e reação do alvo.

**Trabalho**
- Normalizar pipeline de FX: tocar `PreActions/ActionFX/IntroFX/HitFX/ExplodeFX` nos pontos definidos pelo dispatcher/hitbox timing, respeitando `Delay/AbsoluteDelay`.
- Estender `effectManager` e dados `skills_*fx*`/emitters para suportar campos/emitters ainda não honrados; alinhar `ActionType` com `GFXParams.xml` e fallbacks.
- Garantir que FX não sejam pré-condição para aplicar dano/efeitos (robustez).

**Arquivos-alvo:** `src/combat/skillEffects.js`/`effectManager` (conforme estrutura), `data/skills_emitter_fx*`, `data/skills_fx*`, `src/entities/entidades.js` (animação/pose), `src/audio/*` (se houver).  
**Aceite:** em skills de referência, timing de som/impacto/explosão e pose acompanham o acerto/aplicação; ausência de asset específico degrada graciosamente.  
**Dependência:** Fases 0, 3–5 (pontos de disparo).

### Fase 7 — Integração com inimigos, moveset e IA (consumo dos parâmetros)
**Parâmetros-alvo consumidos**
- Metadados, PP/`Enabled/Sealed`, `Strikes`, `TargetAlignments`, `Category/Element/HitRate/BasePower`, `HitboxAction` (range/forma/alcance), efeitos/status do pipeline.

**Atinge**
- Concretiza `docs/PLANO-INIMIGOS-SKILLS-STATUS-IA.md`: inimigos com moveset/PP real, execução de skills, infligindo/sofrendo status, e IA que escolhe skill/alvo/posicionamento com base em alcance, efetividade, efeitos e disponibilidade.

**Trabalho**
- Moveset/loadout por espécie/nível/learnset (reuso da Fase 1) em `InimigoSelvagem` e spawn.
- Substituir melee fixo no `turnos.js` por execução via `SkillLogic`/pipeline com fallback seguro.
- Camada de decisão de combate (módulo IA): filtrar skills usáveis (PP/estado/TargetAlignments/alcance), pontuar por dano esperado, efetividade, status útil, área/alvos e posicionamento (melee/ranged/linha/área/self), com aleatoriedade controlada.
- Respeitar cargas/estados (sono/paralisia/charge) já suportados.

**Arquivos-alvo:** `src/entities/entidades.js`, `src/entities/pokemonai.js`, (novo) `src/entities/enemyCombatAI.js`/equivalente, `src/turns/turnos.js`, `src/world/respawn.js`, `src/debug/dev.js`, `data/skill_learnsets*`.  
**Aceite:** inimigos usam skills coerentes com alcance/alvo/efeitos e concluem turno sem travar; comportamento varia por contexto sem regressão do player/turnos.  
**Dependência:** Fases 0–6 (mínimo viável com 0–3, 5 parcial).

### Fase 8 — Validação, cobertura de eventos restantes e polimento
**Parâmetros-alvo**
- Eventos/estados/emitters remanescentes do Termos (ausentes/parciais/verificar) priorizados por uso real nos movesets/zonas; edge cases (recoil, OHKO, clima, terreno, itens, transformações, deslocamentos complexos).

**Atinge**
- Maior paridade canônica, estabilidade e previsibilidade; redução de fallbacks silenciosos.

**Trabalho**
- Bateria de cenários por skill/parâmetro (alvo, área, multi-hit, status, explosão, charge, dash/projétil/arremesso), incluindo inimigos.
- Instrumentação de fallback (quais `$type`/campos caíram em default) para guiar próximas ondas.
- Ajustes de balanceamento/IA e desempenho (cache por turno, evitar custo por frame).

**Arquivos-alvo:** módulos das fases anteriores, dados de skills/efeitos/FX, testes/scripts de validação (temporários, conforme regras).  
**Aceite:** sem regressões de turno/animação; aumento mensurável de cobertura de parâmetros/tipos suportados nos movesets ativos.  
**Dependência:** contínua após Fase 5+.

## 6) Matriz resumida (parâmetros → o que atinge)

| Grupo de parâmetros | Atinge diretamente | Fase principal |
|---|---|---|
| `IndexNum/Name/Desc/BaseCharges/Strikes/Skill.Charges|Enabled|Sealed` | Identidade, UI, PP, disponibilidade, multi-hit, base de moveset | 0,1,7 |
| `Element/Category/HitRate/SkillStates.BasePowerState` | Fórmula de dano, efetividade, acerto, poder base | 0,1,5 |
| `SkillStates` (flags/contextos) e itens “verificar” | Condições de uso, modificadores (contato/som/tipo), charge/estados especiais | 1,5 |
| `TargetAlignments` (ação/explosão) | Seleção de alvos e facção (self/amigo/inimigo, AoE) | 2,4,7 |
| `HitboxAction` base + subclasses (range, forma, trajetória, stop, rays, boom, snap, speed, linger, coverage) | Geometria/alcance, quem/quantos/quando são atingidos, movimento do usuário | 3,7 |
| `ExplosionData` (+ `HitTiles`, alinhamento, range/speed) | Splash, interação espacial/tile | 4 |
| `BattleData` eventos/`ElementEffects`/`HitCharAction` (por fase/prioridade) | Dano, status, cura/dreno/recoil, modificadores, terreno/itens/clima, reação | 5,7,8 |
| `BattleFX`, emitters, `PreActions/ActionFX/IntroFX/HitFX/ExplodeFX/TileEmitter` | Feedback visual/sonoro, timing, tremor | 6 |
| `CharAnimData`/`ActionType` + `GFXParams` | Pose do usuário/alvo e coerência de animação | 6,3 |
| Consumo agregado (todos os acima) | Comportamento tático de inimigos e qualidade do combate | 7,8 |

## 7) Dependências, riscos e mitigação

- **Ordem mínima:** 0 → 1 → 2 → 3 (núcleo de execução) em paralelo incremental com 5/6; 4 depende de 3/5; 7 consolida 0–5; 8 contínua.
- **Riscos:** (a) regressão em conclusão de turno/animações (área sensível em `turnos.js`/travamento) — mitigar com reaproveito de `safeDone`/monitores e testes por cenário; (b) complexidade do dispatcher de eventos PMDC — mitigar por ondas, handlers isolados e fallback explícito; (c) dessincronia FX vs aplicação — mitigar separando gatilho de efeito lógico do visual; (d) performance em pontuação/área — mitigar com cache por turno.
- **Dados/compatibilidade:** manter formatos/bancos atuais funcionais durante migração; preferir camada de normalização em vez de big-bang.

## 8) Critérios gerais de validação

- `node --check` nos arquivos JS alterados.
- Testes manuais no Chrome via `http://localhost:8765/jogo.html` (Ctrl+Shift+R), com inspeção por `window.turnos.obterResumoTurno()` e estado dos atores; validar cenário sem combate, melee, ranged/linha, área, self/buff, multi-hit, charge e explosão.
- Verificação por amostras canônicas (DumpAsset): parâmetros lidos batem com a ficha (PP, strikes, range/forma, alvo, elemento/categoria/hitRate/power, efeitos principais) e resultado observável é coerente.
- Confirmação com o usuário antes de encerrar alterações que exijam teste manual (conforme política do projeto).

## 9) Entregáveis deste plano

- Modelo interno/normalização de parâmetros de skill (Fase 0).
- Motor de execução ampliado (PP/strikes/estados, alvos, hitbox/ação, explosão) — Fases 1–4.
- Dispatcher e handlers de eventos/estados por prioridade/fase — Fase 5.
- Pipeline de FX/pose sincronizado — Fase 6.
- Consumo por inimigos e IA tática — Fase 7.
- Registro de cobertura/fallbacks e bateria de validação — Fase 8.