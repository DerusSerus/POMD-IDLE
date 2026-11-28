# Tutor com cards por aliado e opcoes por especie - Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fazer a janela do Blaziken mostrar cards de aliados a esquerda, com o lider selecionado, e os golpes tutoraveis da especie escolhida a direita.

**Architecture:** A regra `regraEnsinar` passa a validar a learnset da especie por uma tabela `TUTOR_POR_ALIADO`, mantendo os custos em `TUTOR`. A camada de tela guarda um indice de selecao local, desenhada como dois painéis dentro da moldura existente; clicar em um card so troca o indice e redesenha a janela.

**Tech Stack:** HTML unico com JavaScript ES6 embutido, canvas 2D com stub headless, Node.js para testes nomeados.

**Spec:** `docs/superpowers/specs/2026-11-28-tutor-cards-por-especie-design.md`

## Global Constraints

- Prototipo descartavel em `F:\POMD IDLE\prototipo-cidade.html`; nenhuma edicao em `src/`.
- Sem emojis ou simbolos decorativos em codigo, tela, testes ou documentacao.
- TDD: RED observado e registrado no ledger antes de cada GREEN, com asserções nomeadas.
- Validacao headless com stub de canvas; o dono nao pode testar no navegador.
- Commits nominais com `git add --` explicito; nunca `git add .` ou `git add -A`; sem push.
- Preservar os arquivos sujos pre-existentes do checkout principal.
- Saldo inicial: 10 escalas de coracao. Custos canonicos: `common_tutor.lua:19/25/26/29/51/54/10/132/215/235`. Limite de quatro golpes: `common.lua:480`.

## Review Focus

- Eevee nao pode aprender nenhum dos tres golpes antigos: a coluna direita deve mostrar somente `COVET 2`, `CHARM 3`, `WISH 4` e `DETECT 5`. Teste: Task 2, asserções de troca de card para Eevee.
- Golpe fora da learnset da especie (`bite` em Eevee) ou fora do catalogo da amostra (`swift`): `regraEnsinar` deve recusar sem alterar ouro, bolsa, time ou caixas. Teste: Task 1, asserções "fora da learnset" e "fora do tutor".
- Clique no card troca a selecao sem fechar a janela e sem ensinar golpe. Teste: Task 2, asserção `contem('TUTOR DO BLAZIKEN')` apos clicar em cada card.
- O lider deve vir selecionado ao abrir, sem clique previo. Teste: Task 2, asserções `contem('> Charmander')` e `contem('ember, scratch')`, porque o card desenha nome e golpes em linhas separadas.
- Clique na moldura nao pode atravessar para a cena e `SAIR` deve fechar a janela. Teste: Task 2, asserções de bloqueio e saida.

---

### Task 1: Regra de ensino por especie

**Files:**
- Modify: `prototipo-cidade.html:112-136` (TUTOR, TUTOR_POR_ALIADO, regraEnsinar)
- Modify: `prototipo-cidade.html:238-242` (exportacao de window.__cidade)
- Test: `tools/test_cidade_prototipo.cjs` (bloco de asserções de `regraEnsinar`)

**Interfaces:**
- Consumes: `criarEstado()`, `registrar()` e `retrato()` ja existentes no teste.
- Produces: `window.__cidade.TUTOR` com dez custos e `window.__cidade.TUTOR_POR_ALIADO` com tres arrays; `regraEnsinar(estado, indice, golpe)` recusa golpes fora da lista do aliado antes das demais validacoes, exceto a checagem de golpe inexistente no catalogo.

- [ ] **Step 1: Write the failing test**

Em `tools/test_cidade_prototipo.cjs`, acrescentar ao bloco de asserções de API, antes do `if (typeof window.__cidade.regraEnsinar ...)`:

```js
    assert(window.__cidade.TUTOR.bite === 3 && window.__cidade.TUTOR.metal_claw === 2
        && window.__cidade.TUTOR.crunch === 4 && window.__cidade.TUTOR.detect === 5,
        'os custos da amostra seguem common_tutor.lua');
    assert(window.__cidade.TUTOR_POR_ALIADO.Charmander.length === 4
        && window.__cidade.TUTOR_POR_ALIADO.Eevee.length === 4
        && window.__cidade.TUTOR_POR_ALIADO.Rattata.length === 4,
        'cada aliado tem quatro golpes tutoraveis');
    assert(!window.__cidade.TUTOR_POR_ALIADO.Charmander.includes('swift')
        && !window.__cidade.TUTOR_POR_ALIADO.Eevee.includes('bite'),
        'a amostra e filtrada pela learnset da especie');
    const foraLearnset = window.__cidade.criarEstado();
    const antesFora = retrato(foraLearnset);
    assert(window.__cidade.regraEnsinar(foraLearnset, 1, 'bite') === false,
        'golpe fora da learnset da especie e recusado');
    assert(retrato(foraLearnset) === antesFora,
        'golpe fora da learnset nao altera ouro, bolsa, time ou caixas');
```

Trocar, no bloco existente, `swift` por `detect` nas duas linhas que testam o custo de cinco escalas:

```js
        assert(window.__cidade.regraEnsinar(t, 1, 'detect') === true, 'ensinar detect consome cinco escalas');
        assert(t.bolsa.loot_heart_scale === 5 && t.time[1].golpes.includes('detect'),
            'o custo do tutor e pago em escalas de coracao');
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node tools/test_cidade_prototipo.cjs`

Expected: FAIL nas asserções de TUTOR, TUTOR_POR_ALIADO, learnset e custo de `detect`. Registrar a contagem no ledger.

- [ ] **Step 3: Implement the API**

Em `prototipo-cidade.html`:

1. Substituir `const TUTOR = { bite: 3, metal_claw: 2, swift: 5 };` por `TUTOR` com `metal_claw: 2`, `bite: 3`, `counter: 4`, `crunch: 4`, `covet: 2`, `charm: 3`, `wish: 4`, `detect: 5`, `fury_swipes: 2`, `me_first: 2`.
2. Declarar `TUTOR_POR_ALIADO` com as chaves `Charmander`, `Eevee` e `Rattata` e os arrays da spec, na ordem: Charmander `['metal_claw','bite','counter','crunch']`, Eevee `['covet','charm','wish','detect']`, Rattata `['fury_swipes','me_first','bite','counter']`.
3. Em `regraEnsinar`, depois da checagem `if (!custo || !aliado)`, acrescentar a recusa quando `especieTutor(aliado.nome)` nao inclui `golpe`, registrando `Golpe indisponivel para esta especie: <golpe>` e retornando `false`. Manter a ordem das recusas seguintes.
4. Acrescentar `TUTOR_POR_ALIADO` e `especieTutor` na exportacao de `window.__cidade`.

- [ ] **Step 4: Run test to verify it passes**

Run: `node tools/test_cidade_prototipo.cjs`

Expected: PASS com `OK` em todas as asserções de API. Depois rodar `node --check tools/test_cidade_prototipo.cjs`.

- [ ] **Step 5: Commit**

```powershell
git add -- prototipo-cidade.html tools/test_cidade_prototipo.cjs
git commit -m "Filtra o tutor pela learnset de cada aliado"
```

### Task 2: Janela com cards e opcoes por especie

**Files:**
- Modify: `prototipo-cidade.html:253-255` (estado local `indiceSelecionado`)
- Modify: `prototipo-cidade.html:292-318` (`abrirJanelaTutor` e `desenharJanelaTutor`)
- Test: `tools/test_cidade_prototipo.cjs` (bloco da camada de tela, janela do tutor)

**Interfaces:**
- Consumes: `TUTOR`, `TUTOR_POR_ALIADO` e `regraEnsinar` da Task 1; `molduraJanela()`, `botaoSairJanela()`, `retangulo()`, `texto()` e `area()` ja existentes.
- Produces: janela do tutor com selecao local; coordenadas de clique fixadas: cards em `(200,166)`, `(200,218)` e `(200,270)`; opcoes em `(400,160)`, `(400,200)`, `(400,240)` e `(400,280)`; moldura em `(500,100)`; saida em `(320,360)`.

- [ ] **Step 1: Write the failing test**

No bloco da camada de tela, substituir as asserções e cliques atuais da janela do tutor por:

```js
    clicar(246, 150);
    assert(contem('TUTOR DO BLAZIKEN'), 'a janela do tutor abre');
    assert(contem('> Charmander') && contem('ember, scratch'), 'o lider ja vem selecionado');
    assert(contem('METAL CLAW 2') && contem('BITE 3') && contem('COUNTER 4')
        && contem('CRUNCH 4'), 'a direita mostra a amostra de Charmander');
    assert(!contem('SWIFT 5'), 'swift nao aparece para Charmander');
    clicar(500, 100);
    assert(contem('TUTOR DO BLAZIKEN') && !contem('REQUISITOS'),
        'clique na moldura do tutor nao atravessa para a area');
    clicar(200, 218);
    assert(contem('TUTOR DO BLAZIKEN') && contem('> Eevee') && contem('tackle, tail_whip'),
        'clicar no card de Eevee troca a selecao sem fechar a janela');
    assert(contem('COVET 2') && contem('CHARM 3') && contem('WISH 4')
        && contem('DETECT 5'), 'a direita mostra a amostra de Eevee');
    assert(!contem('METAL CLAW 2'), 'golpes de Charmander nao aparecem para Eevee');
    clicar(200, 270);
    assert(contem('> Rattata') && contem('tackle') && contem('FURY SWIPES 2')
        && contem('ME FIRST 2') && !contem('WISH 4'),
        'clicar no card de Rattata atualiza a coluna direita');
    clicar(400, 160);
    assert(contem('> Rattata') && contem('tackle, fury_swipes'),
        'o clique num golpe ensina ao aliado selecionado');
    assert(contem('TUTOR DO BLAZIKEN'), 'a janela permanece aberta apos ensinar');
    clicar(200, 166);
    clicar(400, 200);
    assert(contem('> Charmander') && contem('ember, scratch, bite'),
        'o card do lider volta a selecao e o golpe e ensinado');
    clicar(320, 360);
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node tools/test_cidade_prototipo.cjs`

Expected: FAIL nas asserções novas de selecao, amostra por especie e cliques de card. Registrar a contagem no ledger.

- [ ] **Step 3: Implement the window**

Em `prototipo-cidade.html`:

1. Declarar `let indiceSelecionado = 0;` ao lado de `let janela = null;`.
2. Em `abrirJanelaTutor()`, resetar `indiceSelecionado = 0` antes de definir `janela = 'tutor'`.
3. Substituir `desenharJanelaTutor()` por: `molduraJanela()`, titulo em `(136,104)`, subtitulo `Escolha o aliado; ensinar custa escalas de coracao` em `(136,126)`; para cada aliado `i`, um card em `(136, 144 + i*52, 168, 44)` com o nome em `(144, y+10)` prefixado por `>` quando `i === indiceSelecionado`, os golpes atuais em `(144, y+28)` e `area(...)` que so atribui `indiceSelecionado = i`; para cada golpe de `TUTOR_POR_ALIADO[especieTutor(estado.time[indiceSelecionado].nome)]`, uma opcao em `(330, 144 + j*40, 176, 30)` com rotulo `NOME CUSTO` e `area(...)` que chama `window.__cidade.regraEnsinar(estado, indiceSelecionado, golpe)`; terminar com `botaoSairJanela()`.
4. Manter `!contem('RELEMBRAR')` e `!contem('ESQUECER')` como consequencia da substituicao integral da funcao.

- [ ] **Step 4: Run test to verify it passes**

Run: `node tools/test_cidade_prototipo.cjs`

Expected: PASS com todas as asserções nomeadas. Depois rodar `node --check tools/test_cidade_prototipo.cjs` e `git diff --check`.

- [ ] **Step 5: Commit**

```powershell
git add -- prototipo-cidade.html tools/test_cidade_prototipo.cjs
git commit -m "Mostra cards de aliados e opcoes por especie no tutor"
```

### Task 3: Documentacao, copia de conferencia e fechamento

**Files:**
- Modify: `CHANGELOG.md`
- Modify: `docs/superpowers/specs/2026-11-28-blaziken-so-tutor-design.md`
- Modify: `.superpowers/sdd/2026-11-28-cidade-npcs-evolucao/prototipo-cidade.html`
- Modify: ledgers das duas worktrees

**Interfaces:**
- Consumes: HTML final da Task 2.
- Produces: CHANGELOG com a nova decisao, copia de conferencia com o mesmo SHA-256 do HTML e rodada registrada nos ledgers.

- [ ] **Step 1: Atualizar documentacao**

Acrescentar entrada no topo do CHANGELOG registrando a escolha do dono (cards a esquerda, lider selecionado, opcoes a direita), a amostra canonica por especie, a validacao em `regraEnsinar` e as fontes `common.lua:488-528` e `common_tutor.lua:10/19/25/26/29/51/54/132/215/235`. Marcar a spec `2026-11-28-blaziken-so-tutor-design.md` como parcialmente substituida pela janela de cards. Manter as entradas antigas como registro cronologico.

- [ ] **Step 2: Sincronizar copia e ledgers**

Copiar `prototipo-cidade.html` para `.superpowers/sdd/2026-11-28-cidade-npcs-evolucao/prototipo-cidade.html`. Registrar a rodada no ledger `.superpowers/sdd/2026-11-28-tutor-cards-por-especie/progress.md`, no ledger da worktree `canonicidade-turnos` e no ledger da rodada anterior. Incluir os REDs, os GREENs e os rulings.

- [ ] **Step 3: Validar o fechamento**

Rodar todos os `tools/test_*`, `node --check tools/test_cidade_prototipo.cjs`, `git diff --check`, comparar SHA-256 das duas copias do HTML e confirmar `git show --stat <base>..HEAD -- src/` vazio.

Expected: suíte verde, saida vazia nos checks, hashes identicos e `src/` intacto.

- [ ] **Step 4: Commit**

```powershell
git add -- CHANGELOG.md docs/superpowers/specs/2026-11-28-blaziken-so-tutor-design.md
git commit -m "docs: registra o tutor com cards por aliado e opcoes por especie"
```

Nao fazer push. Nao mover nem apagar workspace sem aprovacao nominal.

## Correcoes pos-revisao

- `especieTutor` resolve a especie por `PROMOVE_DE` ate encontrar uma chave em `TUTOR_POR_ALIADO`, transposicao de `common.lua:493-525`. Charmeleon usa a amostra de Charmander, Flareon a de Eevee e Raticate a de Rattata. O teste cobre `regraEnsinar` e a coluna direita apos evolucao.
- Os rotulos das opcoes trocam `_` por espaco antes das maiusculas.
- A asserção de `RELEMBRAR`/`ESQUECER` foi restaurada na janela do tutor como garantia de nao-regressao.
- A resolucao usa `Object.prototype.hasOwnProperty.call` para nao confundir nomes como `constructor` com especies.
