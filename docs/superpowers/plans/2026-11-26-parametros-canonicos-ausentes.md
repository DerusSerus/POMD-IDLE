# Parametros canonicos ausentes - Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fazer o motor ler e aplicar os tres parametros canonicos ausentes (`AppearanceMod`, `AnimOverride`, `SwingSwitchEmitter`) usando primitivas ja existentes, com fallback seguro e sem alterar regras de combate.

**Architecture:** `skillSchema` normaliza `AppearanceMod` a partir do `HitboxAction` aninhado em eventos e `CombatAction` transporta o valor ate `SkillLogic._definirAnimacaoDeGolpe`, que escolhe a pose entre as ja mapeadas. `entidades.js` ganha um resolvedor puro para `hitCharAction` (`Process`/`AnimOverride`) usado por `receberDano`. `effectManager` registra um handler para `SwingSwitchEmitter` e consulta o bruto `SKILLS_BATTLE_DATA` para os casos em que o exportador achatou o `$type`.

**Tech Stack:** JavaScript ES6 modular em navegador, Playwright para validacao, servidor local `http://127.0.0.1:8792/jogo.html`, Node para checagem de sintaxe.

**Spec:** `docs/superpowers/specs/2026-11-26-parametros-canonicos-ausentes-design.md`

## Global Constraints

- Consulta canonica obrigatoria ja feita: `third_party/PMDC/RogueEssence/RogueEssence/Dungeon/Characters/CharAction.cs` (`DashAppearance` em 1531/1573, `CharAnimProcess` em 286-324) e `third_party/PMDC/RogueEssence/RogueEssence/Content/Animation/Emitters/SwingSwitchEmitter.cs` com `SwingAnim.cs`.
- Nao alterar regras de dano, hitbox, PP, status, precisao, `data/`, prototipos HTML ou arquivos canonicos de terceiros.
- Nao criar sprites; variantes sem sprite equivalente caem no comportamento atual e devem ser documentadas.
- Nenhum campo ausente pode virar 404 ou quebrar turno/fluxo; fallback seguro sempre.
- Idioma PT-BR; zero emoticons/emojis; caracteresnovos apenas dentro de Latin-1.
- Sem commits: ha alteracoes alheias no repositorio e o usuario nao pediu commit.
- Servidor local ja ativo em `http://127.0.0.1:8792/jogo.html` (HTTP 200).
- Testes ficam em `.superpowers/sdd/2026-11-26-parametros-ausentes/` e sao executados com `tools.playwright.browser_run_code_unsafe({filename:"<caminho do teste>"})` dentro de `execute`.
- Ao final, atualizar o cache-busting dos quatro scripts em `jogo.html`, o `CHANGELOG.md` e o ledger da sessao, e perguntar ao usuario se consegue testar no navegador.

## Review Focus

- Skill 507 (Sky Drop) tem `AppearanceMod=3` dentro de `data.events.beforeTryActions[].HitboxAction`: deve virar pose 'Hop' sem mudar dano. Teste: `test-appearance-mod.js`, Task 1.
- Skill sem `AppearanceMod` (ex.: 33 Tackle) nao pode mudar de pose: `appearanceMod` deve ser `null`. Teste: `test-appearance-mod.js`, Task 1.
- `AnimOverride: 0` e o default canonico e nao pode ser interpretado como `actionType 0` ('Idle'). Teste: `test-anim-override.js`, Task 2.
- `hitCharAction` vazio continua caindo em 'Hurt' e `noHurt`/`Process=-1` continua sem trocar a animacao. Teste: `test-anim-override.js`, Task 2.
- `SwingSwitchEmitter` (skill 285, `Amount=1`, `RotationTime=20`, `AxisRatio=0.5`) deve gerar dois arcos sem duplicar o emitter exportado; emitters sem handler continuam no fallback. Teste: `test-swing-switch.js`, Task 3.

---

### Task 1: `AppearanceMod` no normalizador e na pose da investida

**Files:**
- Modify: `src/combat/skillSchema.js` (funcao `obterAppearanceMod` junto a `obterDash`, e campo `appearanceMod` no objeto `hitbox`)
- Modify: `src/combat/CombatAction.js:44-48` (campo `this.appearanceMod`)
- Modify: `src/combat/SkillLogic.js:181-199` (`_definirAnimacaoDeGolpe`)
- Test: `.superpowers/sdd/2026-11-26-parametros-ausentes/test-appearance-mod.js`

**Interfaces:**
- Consumes: `skillSchema.normalizar(id)`, `SKILLS_BATTLE_DATA`, `new CombatAction(ficha, idSkill)`, `atacante.definirAnimacao(nome, opcoes)`.
- Produces: `normalizar(id).hitbox.appearanceMod` (`int 0..4` ou `null`), `CombatAction.appearanceMod` (mesmo tipo), `_definirAnimacaoDeGolpe(atacante, dadosGolpe)` passa a honrar `dadosGolpe.appearanceMod`.

Mapeamento fixo de pose (usar exatamente estes valores):
| Valor canonico | Pose | Justificativa |
|---|---|---|
| 0 Normal | `null` (sem override) | comportamento atual |
| 1 DropDown | `definirAnimacao('Sink')` | movimento descendente existente |
| 2 Invisible | `null` (fallback documentado) | nao ha sprite de invisibilidade |
| 3 Kidnap | `definirAnimacao('Hop')` | mesmo processo usado por Sky Drop (`actionProcess=2`) |
| 4 Leap | `definirAnimacao('LeapForth')` | pose de salto do GFXParams |

- [ ] **Step 1: Escrever o teste que falha**

Script Playwright: carregar `jogo.html`, aguardar `window.skillSchema` e `window.skillLogicEngine`, e retornar:
`{ mod507: window.skillSchema.normalizar(507).hitbox.appearanceMod, mod33: window.skillSchema.normalizar(33).hitbox.appearanceMod, action507: (new window.CombatAction(window.skillSchema.normalizar(507), 507)).appearanceMod, pose507: (()=>{ let vista=null; const fake={ definirAnimacao:(n)=>{vista=n; return true;} }; window.skillLogicEngine._definirAnimacaoDeGolpe(fake, {actionProcess:null, animFrameType:5, appearanceMod:3}); return vista; })() }`.
Assercoes: `mod507 === 3`, `mod33 === null`, `action507 === 3`, `pose507 === 'Hop'`, `erros.length === 0`.

- [ ] **Step 2: Rodar o teste e confirmar que falha**

Run: `tools.playwright.browser_run_code_unsafe({filename:".superpowers/sdd/2026-11-26-parametros-ausentes/test-appearance-mod.js"})`
Expected: falha em `mod507` (`undefined`/`null` em vez de `3`) e `pose507` vazio.

- [ ] **Step 3: Implementar a leitura em `skillSchema.js`**

`obterAppearanceMod(id)` varre `battleCanonica(id).data.events` em todas as fases, dentro de cada evento procura `HitboxAction.AppearanceMod` (e tambem `data.hitbox.AppearanceMod`), retorna o inteiro quando valido ou `null`. Incluir `appearanceMod: obterAppearanceMod(numId)` no objeto `hitbox` e exportar a funcao junto das auxiliares ja exportadas.

- [ ] **Step 4: Implementar o transporte em `CombatAction.js`**

`this.appearanceMod` le `this.ficha.hitbox.appearanceMod` com fallback para `this.ficha.appearanceMod`, normalizando para inteiro ou `null`.

- [ ] **Step 5: Implementar a pose em `SkillLogic.js`**

Em `_definirAnimacaoDeGolpe`, antes do bloco de `actionProcess`, se `dadosGolpe.appearanceMod` estiver na tabela acima e o valor nao for `null`, chamar `atacante.definirAnimacao(pose, {loop:false})` e retornar `true` quando aceito. Nao alterar nenhum calculo de dano/timing.

- [ ] **Step 6: Rodar o teste e confirmar que passa**

Run: o mesmo comando do Step 2.
Expected: `aprovou === true` com as quatro assercoes verdadeiras e zero erros de console.

---

### Task 2: `AnimOverride` no `hitCharAction` do alvo

**Files:**
- Modify: `src/entities/entidades.js:417-433` (bloco `HitCharAction canonico` de `receberDano`)
- Test: `.superpowers/sdd/2026-11-26-parametros-ausentes/test-anim-override.js`

**Interfaces:**
- Consumes: `window.poseParaHitCharAction` (funcao pura definida nesta task), `this.definirAnimacao`, `this.definirAnimacaoParaGolpe`, `hca` vindo de `opcoes.hitCharAction`.
- Produces: `window.poseParaHitCharAction(hca)` retorna `null` (usar Hurt), `{manter:true}` (nao trocar), `{nome:string}` ou `{actionType:int}`.

Mapeamento de `Process` canonico (usar exatamente estes valores): `0` None = `null`; `1` Spin = `{nome:'Twirl'}`; `2` Drop = `{nome:'HitGround'}`; `3` Fly = `{nome:'Float'}`; `4` Kidnap = `{nome:'Hop'}`. Se `AnimOverride` for inteiro `> 0`, tem prioridade e retorna `{actionType: AnimOverride}`. `noHurt` ou `Process === -1` retorna `{manter:true}`.

- [ ] **Step 1: Escrever o teste que falha**

Script Playwright com `page.evaluate` chamando `window.poseParaHitCharAction(...)` para cinco casos e retornando `{spin, override27, overrideZero, vazio, noHurt}` mais `erros`.
Assercoes: `spin.nome === 'Twirl'`, `override27.actionType === 27`, `overrideZero === null` (ou `null` com `Process:0`), `vazio === null`, `noHurt.manter === true`, `erros.length === 0`.

- [ ] **Step 2: Rodar o teste e confirmar que falha**

Run: `tools.playwright.browser_run_code_unsafe({filename:".superpowers/sdd/2026-11-26-parametros-ausentes/test-anim-override.js"})`
Expected: falha porque `window.poseParaHitCharAction` e indefinida.

- [ ] **Step 3: Implementar o resolvedor e o consumo**

Definir `poseParaHitCharAction(hca)` em `src/entities/entidades.js` e expor em `window`. Em `receberDano`, chamar o resolvedor **antes** dos atuais branches de `ActionType`/`anim`; aplicar `{nome}` com `definirAnimacao`, `{actionType}` com `definirAnimacaoParaGolpe`, `{manter:true}` sem alterar, e `null` caindo no `Hurt` atual. Manter a condicao `aplicado > 0 && !estaMorrendo` existente.

- [ ] **Step 4: Rodar o teste e confirmar que passa**

Run: o mesmo comando do Step 2.
Expected: `aprovou === true`, zero erros.

---

### Task 3: `SwingSwitchEmitter` no `effectManager`

**Files:**
- Modify: `src/effects/effectManager.js:95-104` (registro do handler), `src/effects/effectManager.js:1686-1699` (hook do introFX bruto), junto a `_dispararEmitterGenerico` em 1576 (novo handler e helper)
- Test: `.superpowers/sdd/2026-11-26-parametros-ausentes/test-swing-switch.js`

**Interfaces:**
- Consumes: `window.SKILLS_BATTLE_DATA`, `registrarEmitterHandler(tipo, fn)`, `_dispararEmitter(em, pos, opts)`, `positions = {srcPos, dstPos, atacante}`.
- Produces: `effectManager.registrarEmitterHandler('SwingSwitchEmitter', fn)` ativo; `effectManager._obterSwingIntroFX(idSkill)` retorna o array de entradas brutas com `Emitter.$type` contendo `SwingSwitchEmitter`.

Handler (corrigido apos revisao com `SwingSwitchEmitter.cs`): disparar **exatamente dois** `_dispararEmitter` com o mesmo `cfg` de `Anim`, um de origem para destino e outro de destino para origem, ambos com `opts.arco = { hMax: distPx * AxisRatio, ticks: Math.max(1, RotationTime) }`, `opts.lifeTicks = RotationTime`, `opts.delay = baseDelay` e `layer` do campo `Layer`. `Offset` e deslocamento espacial `Dir.GetLoc() * Offset` (vetor da direcao vezes o tamanho do tile), nao atraso. `Amount`/`StreamTime` nao sao usados no `Update` canonico. `animIndex` vem de `Anim.AnimIndex` (ex.: `Confuse_Ray`). Se `img` nao existir, `_dispararEmitter` ja retorna `null` com seguranca.

Hook: em `playSkillVfx`, antes do loop de `skill.introFx`, construir `swingSecoes = this._obterSwingIntroFX(idSkill)`; para cada secao bruta, agendar o handler no `Delay` (respeitando `AbsoluteDelay`) com `positions`; no loop exportado, ignorar as secoes cujo indice aparece em `swingSecoes.indices` para nao desenhar o mesmo emitter duas vezes.

- [ ] **Step 1: Escrever o teste que falha**

Script Playwright: aguardar `window.effectManager`, substituir temporariamente `em._dispararEmitter` por wrapper que registra `{cfg, pos, opts}` e chama o original; chamar `em._dispararEmitterGenerico(raw285, {srcPos:{x:0,y:0,dir:2}, dstPos:{x:3,y:0,dir:6}}, 20, null)` com `raw285` copiado de `SKILLS_BATTLE_DATA['285'].data.introFX[0].Emitter`; restaurar o metodo. Retornar tambem `{n: em._obterSwingIntroFX(285).length, nTackle: em._obterSwingIntroFX(33).length}`.
Assercoes: `chamadas.length >= 2`, `arcos >= 2`, `animIndex === 'Confuse_Ray'`, `n === 1`, `nTackle === 0`, `erros.length === 0`.

- [ ] **Step 2: Rodar o teste e confirmar que falha**

Run: `tools.playwright.browser_run_code_unsafe({filename:".superpowers/sdd/2026-11-26-parametros-ausentes/test-swing-switch.js"})`
Expected: falha em `_obterSwingIntroFX` indefinida e zero chamadas de arco.

- [ ] **Step 3: Implementar handler, helper e hook**

Registrar o handler no construtor; implementar `_obterSwingIntroFX` usando `SKILLS_BATTLE_DATA` e o `indice` original de cada secao; implementar o handler conforme as regras acima; ligar no loop de `introFx` de `playSkillVfx` sem alterar `PreActions`, `ActionFX`, `HitFX` ou explosoes.

- [ ] **Step 4: Rodar o teste e confirmar que passa**

Run: o mesmo comando do Step 2.
Expected: `aprovou === true` com dois arcos e zero erros.

---

### Task 4: Validacao integrada, cache-busting e fechamento

**Files:**
- Modify: `jogo.html:391-392` (versions de `SkillLogic.js`, `skillSchema.js`, `effectManager.js`, `entidades.js`)
- Modify: `CHANGELOG.md`
- Modify: `.superpowers/sdd/2026-11-26-gerenciador-aliados-jogo/progress.md` (ledger da sessao corrente)

**Interfaces:**
- Consumes: APIs das Tasks 1 a 3.
- Produces: versao unica `20261126_parametros_ausentes` nos quatro scripts; entrada nova no CHANGELOG; ledger atualizado.

- [ ] **Step 1: Rodar os tres testes e o validador estatico**

Run: `tools.playwright.browser_run_code_unsafe` para os tres testes e `node scripts/validar-parametros-skills.js` via `ctx_execute`.
Expected: tres `aprovou === true`; validador com `eventTypes: 138`, `missingHandlers: []`, `fails: 0`.

- [ ] **Step 2: Rodar o smoke final existente**

Run: `tools.playwright.browser_run_code_unsafe({filename:".superpowers/sdd/2026-11-26-gerenciador-aliados-jogo/test-smoke-final.js"})`
Expected: 15 etapas `true`, `aprovou === true`, zero erros.

- [ ] **Step 3: Atualizar cache-busting e documentacao**

Trocar apenas os sufixos `?v=` dos quatro scripts para `?v=20261126_parametros_ausentes`; adicionar entrada no CHANGELOG com o que mudou e a validacao; registrar no ledger. Nao alterar outros sufixos.

- [ ] **Step 4: Checagem final de sintaxe e idioma**

Run: `node --check` nos quatro arquivos JS e contagem de caracteres fora de Latin-1 nos arquivos novos.
Expected: quatro exit 0 e zero caracteres fora de Latin-1.

- [ ] **Step 5: Perguntar ao usuario se consegue testar no navegador**

Perguntar com Ctrl+F5 se ele consegue validar Sky Drop, Confuse Ray e um golpe comum. Nao fazer commit.
