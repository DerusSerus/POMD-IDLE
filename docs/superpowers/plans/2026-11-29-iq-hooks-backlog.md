# Fechar o backlog dos hooks de IQ pendentes — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Transformar as 8 skills de IQ pendentes em pendências rastreáveis, com o sistema ausente declarado, sem mudar nenhuma regra de gameplay.

**Architecture:** O dado classico em `data/iqExplorers.js` passa a carregar `preRequisito` junto de `hookPendente`. O registrador `src/core/iqSkillsHooks.js` expoe `pendencias()` derivada desse dado, mantendo `pendentes()` e `aplicar()` intactos. Roadmap, CHANGELOG e testes headless acompanham o contrato.

**Tech Stack:** JavaScript ES6 em IIFE com `window`, dados em arquivo JS global, testes Node headless (`.cjs`) com `eval` e leitura de arquivos.

**Spec:** `docs/superpowers/specs/2026-11-29-iq-hooks-backlog-design.md`

## Global Constraints

- Servidor HTTP exclusivo do dono: `http://127.0.0.1:8001/jogo.html`. Nao abrir nem fechar outro servidor.
- Nao tocar nos 30 arquivos em edicao do dono; conferir `git diff --cached --name-only` antes de cada commit.
- TDD RED/GREEN por fatia; cache-busting em todo JS tocado.
- Rodar todos os `node tools/test_*_headless.cjs` e `node tools/test_traps.js` antes de publicar.
- Texto em PT-BR, sem emoticons/emoji em codigo, dados, logs ou documentacao.
- Cache-busting desta fatia: `?v=20261129_iq_f3_backlog`.
- Nenhuma chance, duracao ou condicao nova; nenhum hook registrado para as 8 skills pendentes.

## Review Focus

- Skill pendente com `preRequisito` ausente ou vazio: `pendencias()` deve devolver `''`, nunca `undefined` — teste com skill sintetica na Task 1.
- `window.IQ_EXPLORERS` indisponivel: `pendencias()` deve devolver array vazio sem lancar — teste na Task 1.
- Contratos de versao dos testes irmaos (`andar`, `combate`, `terreno`): devem acompanhar o mesmo sufixo — asserções na Task 1 e suite completa.
- `pendentes()` e `aplicar()` nao podem mudar de comportamento: assercoes existentes em `test_iq_hooks_headless.cjs` permanecem e a suite completa roda em ambas as tarefas.
- Contrato do `ROADMAP.md`: o item 8 deixa de ser "Pendente" e a nota F3 passa a listar os pre-requisitos — asserções na Task 2.

---

### Task 1: Dado, API `pendencias()` e cache-busting

**Files:**
- Modify: `data/iqExplorers.js` (8 entradas com `hookPendente: true`)
- Modify: `src/core/iqSkillsHooks.js:9-13,343-345`
- Modify: `jogo.html` (tags de `data/iqExplorers.js` e `src/core/iqSkillsHooks.js`)
- Modify: `tools/test_iq_hooks_headless.cjs`
- Modify: `tools/test_iq_hooks_andar_headless.cjs`
- Modify: `tools/test_iq_hooks_combate_headless.cjs`
- Modify: `tools/test_iq_hooks_terreno_headless.cjs`

**Interfaces:**
- Consumes: `window.IQ_EXPLORERS.skills` (array de objetos com `id`, `nome`, `hookPendente`), `window.iqSkillsHooks.pendentes` (getter usado em `registrar()`), `window.iqExplorers.skillsIqPara(nome, iq)`.
- Produces: `skill.preRequisito` (string) nas 8 skills pendentes; `window.iqSkillsHooks.pendencias()` retornando array congelado de `{ id: string, nome: string, preRequisito: string }`; versao `20261129_iq_f3_backlog` nos dois scripts.

- [ ] **Step 1: Escrever o teste RED em `tools/test_iq_hooks_headless.cjs`**

Dentro do bloco `if (hooks)`, depois da assercao de `marcacao cobre as oito skills pendentes`, acrescentar:

```js
    assert(typeof hooks.pendencias === 'function', 'pendencias e uma funcao');
    const preRequisitos = {
        escapist: 'missao de resgate e fuga do alvo',
        item_catcher: 'slot de item segurado',
        hit_and_runner: 'contra-ataque do inimigo',
        collector: 'baú de tesouro ao abater',
        extra_striker: 'evento pos-ataque',
        quick_striker: 'evento pos-ataque',
        intimidator: 'status Cringe',
        house_avoider: 'Monster House na geracao de andares'
    };
    const pendencias = typeof hooks.pendencias === 'function' ? hooks.pendencias() : [];
    assert(Array.isArray(pendencias) && pendencias.length === 8, 'pendencias devolve oito itens');
    assert(Object.keys(preRequisitos).every(id => pendencias.some(p =>
        p.id === id && p.preRequisito === preRequisitos[id])),
        'pendencias traz o pre-requisito exato de cada skill');
    assert(esperados.every(id => marcadas.some(skill =>
        skill.id === id && skill.preRequisito === preRequisitos[id])),
        'oito skills trazem preRequisito nos dados');

    window.IQ_EXPLORERS.skills.push({
        id: '__teste_sem_requisito', nome: 'Teste Sem Requisito', iq: 1,
        grupos: ['all'], descricao: 'pendente sintetica', hookPendente: true
    });
    const comSintetica = hooks.pendencias();
    const sintetica = comSintetica.find(p => p.id === '__teste_sem_requisito');
    assert(!!sintetica && sintetica.preRequisito === '', 'preRequisito ausente vira string vazia');
    window.IQ_EXPLORERS.skills.pop();
    assert(hooks.pendentes().length === 8, 'skill sintetica removida mantem pendentes com oito ids');
```

Trocar a assercao de cache-busting do registrador e acrescentar a do dado:

```js
    assert(html.includes('src/core/iqSkillsHooks.js?v=20261129_iq_f3_backlog'),
        'jogo.html carrega o registrador com cache-busting da fatia');
    assert(html.includes('data/iqExplorers.js?v=20261129_iq_f3_backlog'),
        'jogo.html carrega os dados de IQ com cache-busting da fatia');
```

Proteger o caso sem `window.IQ_EXPLORERS` no fim do arquivo, fora do bloco `if (hooks)`:

```js
const dadosOriginais = window.IQ_EXPLORERS;
window.IQ_EXPLORERS = null;
assert(hooks && Array.isArray(hooks.pendencias()) && hooks.pendencias().length === 0,
    'pendencias sem dados devolve array vazio');
window.IQ_EXPLORERS = dadosOriginais;
```

- [ ] **Step 2: Rodar o teste e confirmar RED**

Run: `node tools/test_iq_hooks_headless.cjs`
Expected: exit 1, com falhas em `pendencias e uma funcao`, `pendencias devolve oito itens` e `jogo.html carrega o registrador com cache-busting da fatia`.

- [ ] **Step 3: Acrescentar `preRequisito` em `data/iqExplorers.js`**

Para cada uma das 8 entradas que tem `"hookPendente": true`, inserir a linha `"preRequisito": "<valor exato do mapa do teste>",` logo apos `"hookPendente": true`. Os valores vem do mapa `preRequisitos` do teste; nao inventar outros.

- [ ] **Step 4: Implementar `pendencias()` em `src/core/iqSkillsHooks.js`**

Assinatura: `function pendencias()` — deriva de `window.IQ_EXPLORERS.skills`, filtra `hookPendente === true`, mapeia para `{ id: String(skill.id || ''), nome: String(skill.nome || ''), preRequisito: String(skill.preRequisito || '') }` com cada objeto congelado e o array final congelado. Sem dados, devolve `Object.freeze([])`. Nao alterar `pendentes()` nem `registrar()`. Acrescentar `pendencias` ao objeto `api` final.

- [ ] **Step 5: Atualizar cache-busting**

Em `jogo.html`, trocar `data/iqExplorers.js?v=20261129_iq_f3_hooks` e `src/core/iqSkillsHooks.js?v=20261129_iq_f3_practice_swinger_review` por `?v=20261129_iq_f3_backlog`. Nos arquivos `tools/test_iq_hooks_andar_headless.cjs`, `tools/test_iq_hooks_combate_headless.cjs` e `tools/test_iq_hooks_terreno_headless.cjs`, trocar apenas a string de versao de `iqSkillsHooks.js` para o mesmo sufixo; nenhuma outra assercao muda.

- [ ] **Step 6: Rodar o teste e confirmar GREEN**

Run: `node tools/test_iq_hooks_headless.cjs`
Expected: exit 0, `OK` em todas as asserções, nenhuma `FALHOU`.

- [ ] **Step 7: Rodar a suite completa**

Run: todos os `node tools/test_*_headless.cjs` e `node tools/test_traps.js`.
Expected: 0 falhas, incluindo os tres testes de contrato ajustados no Step 5.

- [ ] **Step 8: Commit**

```bash
git add data/iqExplorers.js src/core/iqSkillsHooks.js jogo.html tools/test_iq_hooks_headless.cjs tools/test_iq_hooks_andar_headless.cjs tools/test_iq_hooks_combate_headless.cjs tools/test_iq_hooks_terreno_headless.cjs
git diff --cached --name-only
git commit -m "R2 IQ F4: pre-requisito explicito nas 8 skills pendentes"
```

Conferir que o staged contem exatamente esses sete arquivos antes do commit.

---

### Task 2: Roadmap, CHANGELOG e publicacao

**Files:**
- Modify: `ROADMAP.md:88,215`
- Modify: `CHANGELOG.md` (topo de `## [Nao Lancado]`)
- Modify: `tools/test_iq_hooks_headless.cjs`

**Interfaces:**
- Consumes: `window.iqSkillsHooks.pendencias()` da Task 1, com `{ id, nome, preRequisito }`.
- Produces: `ROADMAP.md` com item 8 "Parcial" e nota F3 contendo os 8 pre-requisitos; entrada `R2 IQ F4` no CHANGELOG.

- [ ] **Step 1: Escrever o teste RED em `tools/test_iq_hooks_headless.cjs`**

Apos as asserções de roadmap existentes, acrescentar:

```js
    const linhaIq = roadmap.split('\n').find(l => l.trim().startsWith('| 8 |')) || '';
    assert(linhaIq.includes('Parcial'), 'roadmap marca IQ como parcial');
    const pendenciasRoadmap = pendencias.map(p => p.preRequisito).filter(p => p);
    assert(pendenciasRoadmap.every(p => roadmap.includes(p)),
        'roadmap lista o pre-requisito das oito skills');
    const changelog = fs.readFileSync(path.join(ROOT, 'CHANGELOG.md'), 'utf8');
    assert(changelog.includes('R2 IQ F4'), 'CHANGELOG registra o fechamento do backlog');
```

- [ ] **Step 2: Rodar o teste e confirmar RED**

Run: `node tools/test_iq_hooks_headless.cjs`
Expected: exit 1, com falhas em `roadmap marca IQ como parcial` e `roadmap lista o pre-requisito das oito skills`.

- [ ] **Step 3: Atualizar `ROADMAP.md`**

Linha 88: trocar `⬜ Pendente` por `Parcial` (sem emoji, conforme a regra do projeto) e acrescentar ao texto da celula `F1-F3 entregues; 8 skills aguardam sistema do motor`. Linha 215: substituir o paragrafo por um texto que mantenha os oito IDs e liste, para cada um, o `preRequisito` exato devolvido por `pendencias()`, mais a frase de que nenhuma regra foi inventada e que cada implementacao real volta ao brainstorming.

- [ ] **Step 4: Atualizar `CHANGELOG.md`**

Inserir no topo de `## [Nao Lancado]`, antes da entrada R2 3.8:

```markdown
### Documentado (2026-11-29) -- R2 IQ F4: backlog de hooks fechado

- As oito skills de IQ sem evento equivalente passaram a declarar `preRequisito` em `data/iqExplorers.js`.
- `src/core/iqSkillsHooks.js` expoe `pendencias()` com o sistema ausente de cada uma, sem alterar `pendentes()` nem os 53 hooks ativos.
- `ROADMAP.md` registra IQ como parcial (F1-F3 entregues) e lista o pre-requisito das oito skills; nenhuma regra de gameplay foi inventada.
- Cache-busting `?v=20261129_iq_f3_backlog` nos dois scripts; teste headless e suite completa atualizados.
```

- [ ] **Step 5: Rodar o teste e confirmar GREEN**

Run: `node tools/test_iq_hooks_headless.cjs`
Expected: exit 0, nenhuma `FALHOU`.

- [ ] **Step 6: Rodar a suite completa**

Run: todos os `node tools/test_*_headless.cjs` e `node tools/test_traps.js`.
Expected: 0 falhas.

- [ ] **Step 7: Validar no navegador do dono**

Recarregar `http://127.0.0.1:8001/jogo.html` com cache ignorado. Expected: sem erro de console e as duas tags de script com `?v=20261129_iq_f3_backlog` presentes. Nao abrir nem fechar servidor.

- [ ] **Step 8: Commit, push e pergunta ao dono**

```bash
git add ROADMAP.md CHANGELOG.md tools/test_iq_hooks_headless.cjs
git diff --cached --name-only
git commit -m "R2 IQ F4: roadmap e changelog do backlog de hooks"
git push origin main
```

Conferir o staged e o `git status -sb` apos o push. Perguntar ao dono se consegue conferir a mudanca no navegador.
