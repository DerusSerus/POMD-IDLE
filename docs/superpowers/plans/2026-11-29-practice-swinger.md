# Practice Swinger Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Dar comportamento a `practice_swinger`, a unica skill da F3 sem hook, usando os eventos ja existentes no motor.

**Architecture:** O registrador `iqSkillsHooks` passa a aceitar mais de um evento por skill e informa o evento como terceiro argumento da funcao. A skill marca um contador de dois turnos no erro, decrementa no inicio de cada turno e injeta `+1` em `atk`/`spAtk` pelo hook de estagio, sem alterar a base gravada em `statStages`.

**Tech Stack:** JavaScript ES6 modular no navegador, testes headless em Node.js (`node tools/test_*_headless.cjs`), validacao visual no Chromium do OpenCode.

**Spec:** `docs/superpowers/specs/2026-11-29-practice-swinger-design.md`

## Global Constraints

- Idioma pt-BR em codigo, testes, mensagens e documentacao; zero emojis ou simbolos decorativos Unicode.
- Usar somente o servidor HTTP do dono na porta 8001; nao abrir ou fechar servidor em outra porta.
- Nao alterar arquivos que o dono mantem em edicao (`CHANGELOG.md` so recebe adicao no fim da fatia; `src/combat/attackArea.js`, `src/debug/dev.js`, `src/ui/menuHabilidades.js`, `src/ui/organizacaoEquipe.js`, `src/wiki/wiki.js`, `wiki.html`, `assets/**`, `data/auditoria_fx.json`, `data/monster_gen1_auto.json`, `data/skills_emitter_fx_data.js`, `data/skills_hitbox_full.json` ficam intactos).
- Nao inventar numero canonico: o incremento e `+1`, o menor delta ja usado pelo motor.
- TDD: escrever o teste e confirmar RED antes de implementar; confirmar GREEN depois.
- Cache-busting obrigatorio em todo JS tocado e nos testes que verificam a versao.
- Validar com a suite headless completa e com `tools/test_traps.js` antes de publicar.
- Commit em pt-BR e push para `origin/main`.

## Review Focus

- Ator sem a skill desbloqueada (IQ abaixo de 195) nao pode ganhar contador nem delta: teste `sem skill nao ativa o contador` na Task 1.
- O delta so pode aparecer em `atk` e `spAtk`, nunca em `def`, `spDef`, `acc`, `eva` ou `spd`: teste `o buff nao vaza para outras estatisticas` na Task 1.
- O buff deve durar exatamente o turno seguinte: teste `o buff expira no segundo inicio de turno` na Task 1.
- O valor gravado em `statStages` nao pode mudar: teste `obterEstagio soma o delta sem gravar na base` na Task 1.
- O erro continua acionando `wary_fighter` quando as duas skills coexistem: teste `erro com wary_fighter continua recuando` na Task 1.

---

### Task 1: Registrador multi-evento e hook practice_swinger

**Files:**
- Modify: `src/core/iqSkillsHooks.js:15-21` e `:23-43` (registrar/aplicar)
- Modify: `src/core/iqSkillsHooks.js` junto a `wary_fighter` (por volta da linha 147)
- Create: `tools/test_iq_hooks_practice_swinger_headless.cjs`

**Interfaces:**
- Consumes: `window.iqExplorers.skillsIqPara(nome, iq)` (ja existente), eventos `erroAtaque` (`entidades.js:1440`), `inicioTurno` (`statusEngine.js:1640`) e `estagio` (`statStages.js:69`).
- Produces: `hooks.registradas.practice_swinger = { evento: ['erroAtaque','inicioTurno','estagio'], fn }`; campo `ator._iqPracticeSwingerTurnos` (numero); `aplicar(evento, ator, ctx)` passa o nome do evento como terceiro argumento da funcao registrada.

- [ ] **Step 1: Escrever o teste headless que falha**

Criar `tools/test_iq_hooks_practice_swinger_headless.cjs` seguindo o padrao de `tools/test_iq_hooks_combate_headless.cjs`: globals `window`, `Image`, `document`, `navigator`, `requestAnimationFrame`, `window.hud`, `window.audio`, funcao `load()`, `assert()` com `console.log('OK: ...')` e `process.exitCode = 1`. Carregar, nesta ordem: `data/iqExplorers.js`, `src/core/iqExplorers.js`, `src/core/iqSkillsHooks.js`, `src/combat/statStages.js`.

Escrever exatamente estas verificacoes, com `ator = (nome, iq, extra = {}) => ({ nome, iq, gridX: 0, gridY: 0, hpAtual: 10, obterVidaMaxima: () => 10, ...extra })`:

1. `registro multi-evento`: `Array.isArray(hooks.registradas.practice_swinger.evento)` e o array contem `erroAtaque`, `inicioTurno` e `estagio`.
2. `registro de evento unico continua string`: `hooks.registradas.wary_fighter.evento === 'erroAtaque'`.
3. `sem skill nao ativa o contador`: aplicar `erroAtaque` em `ator('aerodactyl', 0)` com `{ alvo: {} }`; `ator._iqPracticeSwingerTurnos` e `undefined`.
4. `erro ativa o contador em dois turnos`: aplicar `erroAtaque` em `ator('aerodactyl', 195)`; contador e `2`.
5. `o buff nao vaza para outras estatisticas`: com o contador ativo, aplicar `estagio` com `{ stat: 'def', deltas: [] }`; `deltas` continua vazio. Repetir para `spd`.
6. `o buff incide em atk`: aplicar `estagio` com `{ stat: 'atk', deltas: [] }`; `deltas` contem exatamente `{ stat: 'atk', delta: 1 }`.
7. `o buff incide em spAtk`: aplicar `estagio` com `{ stat: 'spAtk', deltas: [] }`; `deltas` contem exatamente `{ stat: 'spAtk', delta: 1 }`.
8. `o buff vale no turno seguinte`: aplicar `inicioTurno`; contador e `1`; um `estagio` com `stat: 'atk'` ainda produz o delta.
9. `o buff expira no segundo inicio de turno`: aplicar `inicioTurno` de novo; contador e `0`; `estagio` com `stat: 'atk'` nao produz delta.
10. `novo erro reativa o buff`: aplicar `erroAtaque` outra vez; contador volta a `2` e o delta de `atk` reaparece.
11. `obterEstagio soma o delta sem gravar na base`: com o contador ativo, `window.statStageEngine.obterEstagio(ator, 'atk') === 1` e `Number((ator.statStages || {}).atk || 0) === 0`.
12. `erro com wary_fighter continua recuando`: criar `palkia` com `iq: 400`, `gridX: 5`, `gridY: 5` e `moverPara(x, y, opcoes)` que registra os argumentos; aplicar `erroAtaque` com `alvo: { gridX: 4, gridY: 5 }`; a funcao foi chamada com `(6, 5, { forcar: true, semOnWalk: true })` e o contador do practice_swinger tambem e `2`.

- [ ] **Step 2: Rodar o teste e confirmar RED**

Run: `node tools/test_iq_hooks_practice_swinger_headless.cjs`
Expected: falhas nas verificacoes 1, 4, 6, 7, 8, 9, 10, 11 e 12 (registro ausente e contador nunca criado); as verificacoes 2, 3 e 5 passam.

- [ ] **Step 3: Implementar o registrador multi-evento**

Em `src/core/iqSkillsHooks.js`, alterar `registrar` para guardar `Array.isArray(evento) ? evento.slice() : String(evento || '')` no campo `evento`, mantendo a mesma assinatura `registrar(idSkill, evento, fn)` e a mesma regra que ignora skills pendentes.

Em `aplicar`, trocar a comparacao unica por uma lista: `const eventos = Array.isArray(registro.evento) ? registro.evento : [registro.evento]; if (!eventos.includes(alvo) || !ids.has(id)) continue;`. Chamar `registro.fn(ator, contexto, alvo)` para que o terceiro argumento traga o nome do evento; funcoes existentes ignoram o argumento extra.

- [ ] **Step 4: Implementar o hook practice_swinger**

Registrar em `src/core/iqSkillsHooks.js` imediatamente apos `wary_fighter`, com a assinatura `registrar('practice_swinger', ['erroAtaque', 'inicioTurno', 'estagio'], (ator, ctx, evento) => {...})`:
- `erroAtaque`: `ator._iqPracticeSwingerTurnos = 2`.
- `inicioTurno`: se `Number(ator._iqPracticeSwingerTurnos) > 0`, decrementar 1.
- `estagio`: se o contador for maior que zero e `ctx.deltas` for array, acrescentar `{ stat: 'atk', delta: 1 }` quando `ctx.stat === 'atk'` ou `{ stat: 'spAtk', delta: 1 }` quando `ctx.stat === 'spAtk'`.

- [ ] **Step 5: Rodar o teste e confirmar GREEN**

Run: `node tools/test_iq_hooks_practice_swinger_headless.cjs`
Expected: todas as 12 verificacoes com `OK:`.

- [ ] **Step 6: Rodar as regressoes rapidas**

Run: `node tools/test_iq_hooks_combate_headless.cjs` e `node tools/test_iq_hooks_headless.cjs`
Expected: sem `FALHOU:` e `process.exitCode` zero. O registrador continua com `registradas[skill].evento` como string para todos os hooks antigos.

- [ ] **Step 7: Commit**

```bash
git add src/core/iqSkillsHooks.js tools/test_iq_hooks_practice_swinger_headless.cjs docs/superpowers/specs/2026-11-29-practice-swinger-design.md docs/superpowers/plans/2026-11-29-practice-swinger.md
git commit -m "F3 IQ: hook practice_swinger com buff de proximo turno"
```

### Task 2: Cache-busting, CHANGELOG e validacao final

**Files:**
- Modify: `jogo.html:393` (`iqSkillsHooks.js?v=`)
- Modify: `tools/test_iq_hooks_headless.cjs:81`, `tools/test_iq_hooks_combate_headless.cjs:219`, `tools/test_iq_hooks_terreno_headless.cjs:252`, `tools/test_iq_hooks_andar_headless.cjs:131`
- Modify: `CHANGELOG.md` (nova secao no topo de `[Nao Lancado]`, sem remover linhas)
- Modify: `.superpowers/sdd/2026-11-29-iq-explorers-f3/progress.md` (linha de encerramento da extensao)

**Interfaces:**
- Consumes: versao antiga `?v=20261129_iq_f3_andar` em `jogo.html` e nos quatro testes; `hooks.registradas.practice_swinger` da Task 1.
- Produces: versao `?v=20261129_iq_f3_practice_swinger` em `jogo.html` e nos quatro testes; `turnos.js?v=20261129_iq_f3_andar` permanece inalterado.

- [ ] **Step 1: Atualizar o cache-busting**

Trocar `src/core/iqSkillsHooks.js?v=20261129_iq_f3_andar` por `src/core/iqSkillsHooks.js?v=20261129_iq_f3_practice_swinger` em `jogo.html` e nos quatro arquivos de teste listados. Nao alterar a versao de `turnos.js`.

- [ ] **Step 2: Rodar os testes de cache-busting e o novo teste**

Run: `node tools/test_iq_hooks_headless.cjs`, `node tools/test_iq_hooks_combate_headless.cjs`, `node tools/test_iq_hooks_terreno_headless.cjs`, `node tools/test_iq_hooks_andar_headless.cjs`, `node tools/test_iq_hooks_practice_swinger_headless.cjs`
Expected: sem `FALHOU:` em nenhum.

- [ ] **Step 3: Registrar no CHANGELOG**

Acrescentar uma secao `### Adicionado (2026-11-29) -- R2 IQ F3: practice_swinger` no topo de `## [Nao Lancado]`, descrevendo: o registrador multi-evento, o contador de proximo turno, o +1 em ataque e ataque especial sem gravar na base, o RED/GREEN do teste novo e a suite final. Nao remover nenhuma linha existente.

- [ ] **Step 4: Rodar a validacao completa**

Run: `node tools/test_*_headless.cjs` e `node tools/test_traps.js`
Expected: nenhum arquivo com `FALHOU:` ou codigo de saida diferente de zero; registrar a contagem final de arquivos e verificacoes.

- [ ] **Step 5: Validar no navegador do dono**

Abrir `http://127.0.0.1:8001/jogo.html` no navegador do OpenCode, recarregar ignorando cache, confirmar que nao ha erros de console, que `window.iqSkillsHooks.registradas.practice_swinger.evento` e o array dos tres eventos e que o jogo inicia normalmente. Nao abrir servidor em outra porta.

- [ ] **Step 6: Conferir o diff e publicar**

Run: `git status --short`, `git diff --name-only`, `git add -A` apenas dos arquivos desta fatia, `git diff --cached --name-only`, `git commit -m "F3 IQ: cache-busting e registro final do practice_swinger"`, `git push origin main`.
Expected: nenhum arquivo do dono entre os staged; push de `HEAD..origin/main` sem erro.

- [ ] **Step 7: Perguntar ao dono**

Perguntar se ele consegue testar no navegador em `http://127.0.0.1:8001/jogo.html`.
