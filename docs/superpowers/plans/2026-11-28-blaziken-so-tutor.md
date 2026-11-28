# Blaziken so Move Tutor - Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Reduzir o Blaziken do prototipo da cidade a um tutor que apenas adiciona golpes, removendo relembrar, esquecer e o campo `esquecidos` sem alterar os outros tres atendentes.

**Architecture:** A logica permanece no bloco `<script id="logica-cidade">`, com API em `window.__cidade`; a tela permanece no segundo bloco, desenhando em canvas. A janela do tutor passa a ter um botao por golpe do catalogo para cada aliado, ligado diretamente a `regraEnsinar(estado, indice, golpe)`. Kecleon, Sableye, Voltorb e a Area Luminosa nao mudam.

**Tech Stack:** HTML unico descartavel, JavaScript ES6 em dois blocos de script, Node.js para teste headless com stub de canvas, PowerShell para validacao no host.

**Spec:** `docs/superpowers/specs/2026-11-28-blaziken-so-tutor-design.md`

## Global Constraints

- Prototipo HTML unico e descartavel; nenhum arquivo de `src/` pode ser alterado.
- Textos em PT-BR; zero emojis ou simbolos decorativos em codigo, testes e documentacao.
- TDD: RED observado antes de cada GREEN, com asserções nomeadas.
- Validacao headless; o dono informou que nao pode testar no navegador nesta rodada.
- Sem `git push`; `git add` sempre nominal; preservar as alterações pre-existentes em `src/`.
- Custos canonicos: `bite` 3, `metal_claw` 2, `swift` 5 escalas de coracao. Limite canonico: quatro golpes por aliado.

## Review Focus

- Golpe fora do catalogo ou sem escalas: recusar sem alterar ouro, bolsa, time ou caixas e registrar o motivo — Task 1, preservar as asserções `ensinar sem escalas e recusado` e `golpe fora do tutor e recusado`.
- Aliado que ja sabe o golpe: recusar sem duplicar e sem debitar escalas — Task 1, asserção `ensinar golpe ja conhecido e recusado`.
- Aliado com quatro golpes: recusar sem debitar escalas — Task 1, asserção `ensinar sem espaco nao altera o estado`.
- Clique em um botao especifico: ensinar exatamente aquele golpe, nao o primeiro do catalogo — Task 1, cliques nos botoes de `metal_claw` e `bite` com asserções do nome do aliado e da lista de golpes.
- Nenhuma API, estado ou tela pode expor relembrar, esquecer ou `esquecidos` — Task 1, asserções de `undefined` e `!contem('RELEMBRAR')` e `!contem('ESQUECER')`.

---

### Task 1: Tutor que apenas adiciona golpes

**Files:**
- Modify: `prototipo-cidade.html` (API em `criarEstado`, constantes, regras do tutor, `desenharJanelaTutor`)
- Test: `tools/test_cidade_prototipo.cjs`

**Interfaces:**
- Consumes: `window.__cidade.criarEstado()`, `window.__cidade.regraEnsinar(estado, indice, golpe) -> boolean`, `window.__cidade.TUTOR` com `{ bite: 3, metal_claw: 2, swift: 5 }`, helper local `retrato(estado)` e helper `contem(trecho)` da camada de tela.
- Produces: `criarEstado()` sem `time[].esquecidos`; API sem `regraRelembrar`, `regraEsquecer` e `PRECO_RELEMBRAR`; `regraEnsinar` sem referencia a `esquecidos`; janela do tutor com tres botoes por aliado nas coordenadas fixadas abaixo.

- [ ] **Step 1: Escrever os testes que falham**

No bloco da Task 2 do arquivo de teste, substituir as asserções que chamam `regraRelembrar`/`regraEsquecer` por:

```js
    assert(typeof window.__cidade.regraRelembrar === 'undefined',
        'a API nao expoe regraRelembrar');
    assert(typeof window.__cidade.regraEsquecer === 'undefined',
        'a API nao expoe regraEsquecer');
    const limpo = window.__cidade.criarEstado();
    assert(limpo.time.every(a => a.esquecidos === undefined),
        'o estado nao guarda golpes esquecidos');
    const jaSabe = window.__cidade.criarEstado();
    jaSabe.time[0].golpes.push('bite');
    const antesJaSabe = retrato(jaSabe);
    assert(window.__cidade.regraEnsinar(jaSabe, 0, 'bite') === false,
        'ensinar golpe ja conhecido e recusado');
    assert(retrato(jaSabe) === antesJaSabe, 'ensinar golpe conhecido nao altera o estado');
    const cheio = window.__cidade.criarEstado();
    cheio.time[0].golpes = ['ember', 'scratch', 'bite', 'swift'];
    const antesCheio = retrato(cheio);
    assert(window.__cidade.regraEnsinar(cheio, 0, 'metal_claw') === false,
        'ensinar com quatro golpes e recusado');
    assert(retrato(cheio) === antesCheio, 'ensinar sem espaco nao altera o estado');
```

Manter as asserções existentes de `regraEnsinar` (custo em escalas, recusa sem escalas, golpe fora do catalogo e nao duplicacao). Remover a sequencia `seq` que usava `regraRelembrar`/`regraEsquecer`.

Na camada de tela, logo apos `assert(contem('TUTOR DO BLAZIKEN'), 'a janela do tutor abre');`, acrescentar:

```js
    assert(contem('BITE 3') && contem('METAL CLAW 2') && contem('SWIFT 5'),
        'a janela mostra um botao por golpe do tutor');
    assert(!contem('RELEMBRAR') && !contem('ESQUECER'),
        'a janela nao mostra relembrar nem esquecer');
```

Em seguida, no mesmo bloco da janela do tutor, trocar o clique na moldura por estes dois cliques e asserções, mantendo a asserção de bloqueio da moldura:

```js
    clicar(310, 234);
    assert(contem('Eevee: tackle, tail_whip, metal_claw'),
        'o botao metal claw ensina metal claw');
    clicar(180, 166);
    assert(contem('Charmander: ember, scratch, bite'),
        'o botao bite ensina bite');
```

- [ ] **Step 2: Rodar o teste e confirmar o vermelho**

Run: `node tools/test_cidade_prototipo.cjs`
Expected: FAIL nas asserções novas de API, estado, botoes, `!contem('RELEMBRAR')`, `!contem('ESQUECER')` e nos dois cliques. Registrar a contagem de falhas no ledger antes de seguir.

- [ ] **Step 3: Implementar a API e a janela**

Em `prototipo-cidade.html`:

1. Em `criarEstado()`, remover `, esquecidos: ['bite']` de Charmander e `, esquecidos: []` de Eevee e Rattata.
2. Remover `const PRECO_RELEMBRAR = 250;`, a funcao `regraRelembrar` e a funcao `regraEsquecer` inteiras.
3. Em `regraEnsinar`, apos `aliado.golpes.push(golpe);`, remover as duas linhas que calculam `indiceEsquecido` e removem o golpe de `aliado.esquecidos`.
4. Na exportacao `window.__cidade`, remover `regraRelembrar, regraEsquecer` da lista de funcoes.
5. Substituir `desenharJanelaTutor()` por: `molduraJanela()`, titulo `TUTOR DO BLAZIKEN` em (136,108), subtitulo `Ensinar custa escalas de coracao; limite de quatro golpes` em (136,130), um laco por aliado com `y = 148 + i * 68` para o texto `nome: golpes` em (136, y+8) e tres botoes em `y = 156 + i * 68`, altura 24: `BITE 3` em x=136 largura 104, `METAL CLAW 2` em x=248 largura 136, `SWIFT 5` em x=392 largura 88. Cada botao chama `window.__cidade.regraEnsinar(estado, i, golpe)` com o golpe correspondente. Terminar com `botaoSairJanela()`.

- [ ] **Step 4: Rodar os testes e confirmar o verde**

Run: `node tools/test_cidade_prototipo.cjs`
Expected: PASS com todas as asserções nomeadas, sem `FALHOU`. Depois rodar `node --check tools/test_cidade_prototipo.cjs` e `git diff --check` (ambos com saida vazia e codigo 0).

- [ ] **Step 5: Commit**

```powershell
git add -- prototipo-cidade.html tools/test_cidade_prototipo.cjs
git commit -m "refactor: reduz o blaziken a um tutor que apenas ensina golpes"
```

### Task 2: Documentacao, copia de conferencia e fechamento

**Files:**
- Modify: `CHANGELOG.md`
- Modify: `docs/superpowers/specs/2026-11-28-cidade-quatro-npcs-design.md` (nota de substituicao parcial, ja escrita)
- Modify: `.superpowers/sdd/2026-11-28-cidade-npcs-evolucao/prototipo-cidade.html`
- Modify: ledgers das duas worktrees

**Interfaces:**
- Consumes: `prototipo-cidade.html` final da Task 1.
- Produces: CHANGELOG com a nova decisao, copia de conferencia com o mesmo SHA-256 do HTML, rodada registrada nos ledgers.

- [ ] **Step 1: Atualizar o CHANGELOG**

Acrescentar entrada no topo, abaixo do titulo, registrando que o Blaziken agora apenas adiciona golpes, que relembrar/esquecer e `esquecidos` sairam do prototipo por decisao do dono, que o sistema permite trocar skills a qualquer momento, e que os custos e o limite de quatro continuam canonicos. Citare `common_tutor.lua:19/25/278`, `common.lua:480` e `ScriptGameCharacters.cs:92-100`. Manter as entradas antigas como registro cronologico.

- [ ] **Step 2: Sincronizar a copia de conferencia e os ledgers**

```powershell
Copy-Item -LiteralPath 'prototipo-cidade.html' -Destination '.superpowers\sdd\2026-11-28-cidade-npcs-evolucao\prototipo-cidade.html' -Force
```

Registrar em `.superpowers/sdd/2026-11-28-cidade-npcs-evolucao/progress.md` da worktree `canonicidade-turnos` a rodada 3: decisao do dono, abordagem A, RED/GREEN e validacao.

- [ ] **Step 3: Validar o fechamento**

```powershell
Get-ChildItem tools\test_* | ForEach-Object { node (Join-Path 'tools' $_.Name) }
node --check tools\test_cidade_prototipo.cjs
git diff --check
Get-FileHash -LiteralPath 'prototipo-cidade.html' -Algorithm SHA256
Get-FileHash -LiteralPath '.superpowers\sdd\2026-11-28-cidade-npcs-evolucao\prototipo-cidade.html' -Algorithm SHA256
```

Expected: suite 27/27 verde, `node --check` e `git diff --check` sem saida, e os dois hashes identicos. Tambem confirmar `git show --stat <base>..HEAD -- src/` vazio para provar que `src/` nao foi tocado.

- [ ] **Step 4: Commit**

```powershell
git add -- CHANGELOG.md docs/superpowers/specs/2026-11-28-cidade-quatro-npcs-design.md docs/superpowers/specs/2026-11-28-blaziken-so-tutor-design.md docs/superpowers/plans/2026-11-28-blaziken-so-tutor.md
git commit -m "docs: registra o blaziken como tutor de adicao apenas"
```

Nao fazer push. Nao mover nem apagar o workspace do plano sem aprovacao nominal.
