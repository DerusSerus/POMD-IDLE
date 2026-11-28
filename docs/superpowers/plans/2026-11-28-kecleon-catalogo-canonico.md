# Catalogo Canonico do Kecleon Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Substituir os cinco itens fixos da aba Buy do Kecleon por um catalogo gerado das cinco tabelas canonicas do PMDO, com preco por linha, entrega de `Amount` unidades e remocao da linha comprada.

**Architecture:** O prototipo continua sendo um HTML unico com estado em `window.__cidade`. `CATEGORIAS_LOJA` guarda as tabelas de `common_shop.lua`; `gerarCatalogo(semente)` produz `estado.catalogo` com 9 a 12 linhas; `regraComprarItem` passa a operar sobre esse catalogo. A aba Sell, `PRECO_VENDA` e `regraVenderItem` nao mudam.

**Tech Stack:** JavaScript ES6 embutido em HTML, canvas com stub nos testes, Node.js para testes nomeados.

**Spec:** `docs/superpowers/specs/2026-11-28-kecleon-catalogo-canonico-design.md`

## Global Constraints

- Idioma: PT-BR, inclusive comentarios, logs e mensagens de tela.
- Zero emojis ou simbolos decorativos em qualquer arquivo do projeto.
- Prototipo descartavel: HTML unico em `F:\POMD IDLE\prototipo-cidade.html`, sem alterar `src/` e sem `fetch`, `import` ou `require`.
- Copia de conferencia em `.superpowers/sdd/2026-11-28-cidade-npcs-evolucao/prototipo-cidade.html` com SHA-256 identico ao HTML principal.
- TDD: escrever o teste, observar RED, implementar o minimo, observar GREEN. Prosa documental nao recebe teste.
- Commits nominais, nunca `git add .` nem `git add -A`; sem `git push` sem pedido explicito.
- Preservar as alteracoes pre-existentes no checkout, inclusive `src/` e `SpriteCollab/`.
- `CHANGELOG.md` atualizado ao final da rodada.
- Ao encerrar, perguntar ao dono se ele consegue testar no navegador.

## Review Focus

- `Amount = 0` nas tabelas: a compra deve entregar uma unidade, nunca zero, conforme `ScriptGameInventory.cs:147`. Teste na Task 2 ("entrega uma unidade para Amount zero").
- Duplicatas nas tabelas (`apricorn_plain`, `orb_escape`): o catalago pode ter duas linhas com o mesmo id e cada compra remove apenas uma. Teste na Task 1 ("duplicatas viram linhas separadas") e na Task 2 ("cada compra remove uma linha").
- Itens com `Amount = 9`: a compra credita nove unidades e cobra o `Price` da linha, nao nove vezes o preco. Teste na Task 2 ("entrega nove unidades").
- Itens comprados fora de `PRECO_VENDA`: a Sell continua sem vender esses itens e nao pode ser alterada nesta rodada. Teste de regressao na Task 2 ("item comprado fora da tabela de venda nao e vendavel").
- Estabilidade da lista: abrir e fechar a janela nao regera o catalogo; a geracao depende so da semente. Testes na Task 1 ("mesma semente gera o mesmo catalogo") e na Task 3 ("reabrir nao troca a lista").

---

### Task 1: Tabelas canonicas e gerador de catalogo

**Files:**
- Modify: `F:\POMD IDLE\prototipo-cidade.html` (antes de `PRECOS`, linhas 72-78; `criarEstado`, linhas 23-57; exportacao de `window.__cidade`, linha 279-283)
- Test: `F:\POMD IDLE\tools\test_cidade_prototipo.cjs` (bloco de compra e venda, linhas 73-97)

**Interfaces:**
- Consumes: `criarEstado()` e o padrao de exportacao em `window.__cidade`.
- Produces: `CATEGORIAS_LOJA`, `gerarCatalogo(semente) -> Array<{id, quantidade, preco, categoria}>`, `sementeDoDia() -> number`, `criarEstado(semente?) -> estado` com `estado.catalogo`. Todos exportados em `window.__cidade`.

- [ ] **Step 1: Write the failing test**

Acrescentar ao bloco de compra e venda, antes da asserção "a tabela de venda cobre os doze itens com preco canonico":

```javascript
        assert(typeof window.__cidade.gerarCatalogo === 'function'
            && typeof window.__cidade.sementeDoDia === 'function',
            'o gerador canonico de catalogo existe');
        const catRef = window.__cidade.gerarCatalogo(20261128);
        assert(catRef.length === 10, 'a semente 20261128 gera dez linhas');
        assert(JSON.stringify(catRef) === JSON.stringify(window.__cidade.gerarCatalogo(20261128)),
            'mesma semente gera o mesmo catalogo');
        assert(JSON.stringify(catRef) !== JSON.stringify(window.__cidade.gerarCatalogo(12345)),
            'sementes diferentes geram catalogos diferentes');
        assert(catRef[0].id === 'seed_reviver' && catRef[0].preco === 500
            && catRef[0].quantidade === 0 && catRef[0].categoria === 'essenciais',
            'a primeira linha da referencia vem de ESSENTIALS');
        assert(catRef.filter(l => l.categoria === 'essenciais').length === 2
            && catRef.filter(l => l.categoria === 'municoes').length === 2
            && catRef.filter(l => l.categoria === 'utilitarios').length === 3
            && catRef.filter(l => l.categoria === 'orbes').length === 1
            && catRef.filter(l => l.categoria === 'especiais').length === 2,
            'as contagens por categoria seguem EndDayCycle');
        assert(catRef[8].id === 'orb_escape' && catRef[9].id === 'orb_escape',
            'duplicatas viram linhas separadas');
        const catSete = window.__cidade.gerarCatalogo(7);
        assert(catSete.some(l => l.id === 'key' && l.quantidade === 3 && l.preco === 4000),
            'especiais preservam Amount e Price do PMDO');
        assert(String(window.__cidade.sementeDoDia()).length === 8,
            'a semente padrao e a data local em oito digitos');
        assert(JSON.stringify(window.__cidade.criarEstado(20261128).catalogo) === JSON.stringify(catRef),
            'criarEstado com semente fixa usa o catalogo gerado');
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node tools\test_cidade_prototipo.cjs`
Expected: RED com falha nomeada "o gerador canonico de catalogo existe".

- [ ] **Step 3: Implementar as tabelas e o gerador**

Transcrever literalmente para `CATEGORIAS_LOJA` as cinco tabelas de `third_party/PMDOSetup/PMDO/Data/Script/origin/common_shop.lua:6-91`, convertendo cada entrada `{ Index, Amount, Price }` em `{ id: Index, quantidade: Amount, preco: Price }` e agrupando em `essenciais`, `utilitarios`, `municoes`, `orbes` e `especiais`, nessa ordem de declaracao. Nao omitir as duplicatas `apricorn_plain` e `orb_escape`.

Implementar `mulberry32(semente)` com as constantes `0x6D2B79F5`, `0xffffffff`, `15`, `7`, `1` e `14`, dividindo o resultado por `4294967296`. Implementar `sortear(min, max)` como `min + Math.floor(prng() * (max - min + 1))`. `gerarCatalogo(semente)` deve percorrer, em ordem: essenciais 2, municoes `sortear(1,2)`, utilitarios `sortear(3,4)`, orbes `sortear(1,2)`, especiais 2; cada sorteado copia uma entrada da categoria para o array com o campo `categoria`.

Implementar `sementeDoDia()` como `ano * 10000 + (mes + 1) * 100 + dia` a partir de `new Date()` local. Em `criarEstado(semente)`, acrescentar `catalogo: gerarCatalogo(semente === undefined ? sementeDoDia() : semente)`. Exportar `CATEGORIAS_LOJA`, `gerarCatalogo` e `sementeDoDia` em `window.__cidade` (`criarEstado` ja era exportado).

- [ ] **Step 4: Run test to verify it passes**

Run: `node tools\test_cidade_prototipo.cjs`
Expected: GREEN com todas as asserções passando.

- [ ] **Step 5: Commit**

```bash
git add -- prototipo-cidade.html tools\test_cidade_prototipo.cjs
git commit -m "Adiciona gerador do catalogo canonico do Kecleon"
```

---

### Task 2: Compra canonica por linha

**Files:**
- Modify: `F:\POMD IDLE\prototipo-cidade.html` (`regraComprarItem`, linhas 94-108; exportacao)
- Test: `F:\POMD IDLE\tools\test_cidade_prototipo.cjs` (linhas 77-86, 95-97, 112-117)

**Interfaces:**
- Consumes: `criarEstado(semente)`, `estado.catalogo`, `registrar(estado, mensagem)`.
- Produces: `regraComprarItem(estado, idOuIndice) -> boolean`, onde numero inteiro seleciona a linha pelo indice e string seleciona a primeira linha com aquele `id`; a funcao debita `preco`, credita `Math.max(1, quantidade)` unidades, remove exatamente uma linha do catalogo e registra a acao.

- [ ] **Step 1: Write the failing test**

Substituir as tres asserções antigas de compra em `77-86` e a asserção "catalogo da buy nao muda" em `95-97` por:

```javascript
        const c = window.__cidade.criarEstado(20261128);
        const ouroAntes = c.ouro;
        assert(window.__cidade.regraComprarItem(c, 'seed_reviver') === true,
            'comprar item do catalogo canonico e permitido');
        assert(c.ouro === ouroAntes - 500 && c.bolsa.seed_reviver === 1
            && c.catalogo.length === 9,
            'compra debita o preco da linha e remove a linha');
        assert(window.__cidade.regraComprarItem(c, 'food_banana') === true
            && c.bolsa.food_banana === 1 && c.catalogo.length === 8,
            'cada compra remove apenas uma linha');
        const m = window.__cidade.criarEstado(20261128);
        assert(window.__cidade.regraComprarItem(m, 2) === true
            && m.bolsa.ammo_stick === 9 && m.ouro === 5000 - 45,
            'entrega nove unidades e cobra o preco da linha');
        assert(window.__cidade.regraComprarItem(m, 'seed_ice') === true
            && m.bolsa.seed_ice === 1,
            'entrega uma unidade para Amount zero');
        const antesCompra = JSON.stringify({ ouro: m.ouro, bolsa: m.bolsa, catalogo: m.catalogo });
        assert(window.__cidade.regraComprarItem(m, 'evo_fire_stone') === false,
            'item fora do catalogo nao pode ser comprado');
        assert(JSON.stringify({ ouro: m.ouro, bolsa: m.bolsa, catalogo: m.catalogo }) === antesCompra,
            'compra recusada nao altera ouro, bolsa ou catalogo');
        const pv = window.__cidade.criarEstado(12345);
        assert(window.__cidade.regraComprarItem(pv, 'berry_oran') === true
            && pv.bolsa.berry_oran === 2 && pv.ouro === 5000 - 80,
            'compra da berry_oran canonica debita 80');
        assert(window.__cidade.regraVenderItem(pv, 'berry_oran') === true
            && pv.bolsa.berry_oran === 1 && pv.ouro === 5000 - 80 + 50,
            'venda da berry_oran credita o preco da tabela de venda');
        assert(window.__cidade.regraVenderItem(pv, 'wand_lure') === false,
            'item comprado fora da tabela de venda nao e vendavel');
```

Substituir o bloco de compra sem ouro em `112-117` por:

```javascript
        const semOuro = window.__cidade.criarEstado(20261128);
        semOuro.ouro = 5;
        const bolsaAntes = JSON.stringify(semOuro.bolsa);
        const catalogoAntes = JSON.stringify(semOuro.catalogo);
        assert(window.__cidade.regraComprarItem(semOuro, 'seed_reviver') === false,
            'compra sem ouro e recusada');
        assert(JSON.stringify(semOuro.bolsa) === bolsaAntes
            && JSON.stringify(semOuro.catalogo) === catalogoAntes && semOuro.ouro === 5,
            'compra sem ouro nao altera estado');
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node tools\test_cidade_prototipo.cjs`
Expected: RED com falha nomeada "comprar item do catalogo canonico e permitido".

- [ ] **Step 3: Implementar a compra**

Em `regraComprarItem(estado, idOuIndice)`, resolver a linha: se `typeof idOuIndice === 'number'`, usar `estado.catalogo[idOuIndice]`; senao, usar `estado.catalogo.find(l => l.id === idOuIndice)`. Recusar sem alterar ouro, bolsa ou catalogo quando nao houver linha ou quando `estado.ouro < linha.preco`; como nas demais regras do prototipo, registrar o motivo da recusa. Ao aceitar, debitar `linha.preco`, creditar `Math.max(1, linha.quantidade)` em `estado.bolsa[linha.id]`, remover a linha com `splice` e registrar `Comprou <id> por <preco> de ouro`. Remover `PRECOS` do HTML e da exportacao; o gerador e o catalogo passam a ser a unica fonte da Buy.

- [ ] **Step 4: Run test to verify it passes**

Run: `node tools\test_cidade_prototipo.cjs`
Expected: GREEN com todas as asserções passando.

- [ ] **Step 5: Commit**

```bash
git add -- prototipo-cidade.html tools\test_cidade_prototipo.cjs
git commit -m "Faz a compra seguir o catalogo canonico do Kecleon"
```

---

### Task 3: Desenho da Buy com o catalogo gerado

**Files:**
- Modify: `F:\POMD IDLE\prototipo-cidade.html` (`desenharJanelaItens`, linhas 306-340)
- Test: `F:\POMD IDLE\tools\test_cidade_prototipo.cjs` (bloco de tela, linhas 333-357)

**Interfaces:**
- Consumes: `estado.catalogo`, `regraComprarItem(estado, indice)`, `PRECO_VENDA`, `regraVenderItem(estado, id)`.
- Produces: Buy com ate 12 linhas em duas colunas, botao COMPRAR por linha ligado ao indice da linha.

- [ ] **Step 1: Write the failing test**

Acrescentar ao bloco de tela, logo apos a asserção "a janela abre na aba buy":

```javascript
    const linhaDia = window.__cidade.criarEstado().catalogo[0];
    assert(contem(linhaDia.id) && contem('COMPRAR'),
        'a buy mostra o primeiro item do catalogo gerado');
    assert(window.__cidade.criarEstado().catalogo.length >= 9,
        'a buy tem pelo menos nove linhas');
    const ouroTela = 5000 - linhaDia.preco;
    clicar(304, 174);
    assert(contem('Ouro: ' + ouroTela) && contem('Comprou ' + linhaDia.id),
        'comprar na tela usa o preco da linha');
```

E, apos a ultima asserção "reabrir a janela volta para a buy":

```javascript
    assert(contem(linhaDia.id), 'reabrir nao troca a lista');
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node tools\test_cidade_prototipo.cjs`
Expected: RED com falha nomeada "a buy mostra o primeiro item do catalogo gerado".

- [ ] **Step 3: Implementar o desenho**

No ramo `abaLoja === 'buy'` de `desenharJanelaItens()`, percorrer `estado.catalogo` com indice `i`, usando `coluna = i < 6 ? 0 : 1`, `linha = i % 6`, `x = 136 + coluna * 190` e `y = 176 + linha * 28`. Desenhar `texto(id + ' x' + Math.max(1, quantidade) + ' ' + preco, x, y, 10, '#e7ffe9')` e um botao COMPRAR em `(x + 150, y - 10, 36, 16)` com acao `regraComprarItem(estado, i)`. Manter as abas BUY/SELL e `botaoSairJanela()` como estao. Nao alterar o ramo `sell`.

- [ ] **Step 4: Run test to verify it passes**

Run: `node tools\test_cidade_prototipo.cjs`
Expected: GREEN com todas as asserções passando.

- [ ] **Step 5: Commit**

```bash
git add -- prototipo-cidade.html tools\test_cidade_prototipo.cjs
git commit -m "Desenha o catalogo canonico na aba Buy"
```

---

### Task 4: Documentacao, copia de conferencia e validacao final

**Files:**
- Modify: `F:\POMD IDLE\CHANGELOG.md`
- Modify: `F:\POMD IDLE\.superpowers\sdd\2026-11-28-tutor-cards-por-especie\progress.md`
- Create/update: copia de conferencia em `.superpowers/sdd/2026-11-28-cidade-npcs-evolucao/prototipo-cidade.html`

**Interfaces:**
- Consumes: commits das Tasks 1 a 3, HTML final.
- Produces: rodada documentada, copia com SHA identico, validacao registrada.

- [ ] **Step 1: Atualizar documentos**

Acrescentar entrada cronologica ao `CHANGELOG.md` com: fim do catalogo fixo de cinco itens, geracao das cinco tabelas de `common_shop.lua`, contagens por categoria, `Price` por linha, entrega de `Amount` com minimo de uma unidade, remocao da linha comprada, Seed diaria, Sell inalterada, numero final de assercoes e comandos de validacao. Registrar no ledger o RED e o GREEN de cada task e os commits nominais.

- [ ] **Step 2: Sincronizar a copia de conferencia**

Copiar `prototipo-cidade.html` para `.superpowers/sdd/2026-11-28-cidade-npcs-evolucao/prototipo-cidade.html` e confirmar SHA-256 identico.

- [ ] **Step 3: Validar**

Run (todos devem passar):

```powershell
node tools\test_cidade_prototipo.cjs
Get-ChildItem tools\test_*.cjs | ForEach-Object { node $_.FullName }
node --check tools\test_cidade_prototipo.cjs
git diff --check
```

Expected: assercoes nomeadas da cidade verdes, suite verde, checks limpos e nenhuma alteracao em `src/` nos commits da rodada.

- [ ] **Step 4: Commit**

```bash
git add -- CHANGELOG.md docs/superpowers/specs/2026-11-28-kecleon-catalogo-canonico-design.md
git commit -m "docs: registra o catalogo canonico do Kecleon"
```

- [ ] **Step 5: Pedir teste ao dono**

Perguntar se ele consegue abrir `F:\POMD IDLE\prototipo-cidade.html` no navegador e conferir a Buy com o catalogo gerado; nao encerrar a rodada sem essa pergunta.
