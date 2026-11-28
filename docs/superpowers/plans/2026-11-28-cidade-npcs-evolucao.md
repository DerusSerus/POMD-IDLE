> **Substituido em 2026-11-28:** este plano foi substituido por `docs/superpowers/plans/2026-11-28-cidade-quatro-npcs.md`. A execucao entregou os quatro atendentes canonicos (Kecleon, Blaziken, Sableye e Voltorb), sem Juice Shop e sem vendedor de TM.

# Cidade com NPCs de venda e cena de evolucao - Plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Objetivo:** Entregar um prototipo HTML descartavel de uma cidade com Kecleon de itens, Kecleon de sucos, vendedor de TM e uma segunda cena de evolucao, com regras tiradas do PMDO.

**Arquitetura:** Um unico HTML em `F:\POMD IDLE\prototipo-cidade.html` com dois blocos: `<script id="logica-cidade">`, que contem apenas regras puras e o estado, e um segundo `<script>` que desenha no canvas e liga os cliques. O teste headless le o HTML, extrai o bloco de logica e o executa com stubs minimos de `window`, sem carregar o motor.

**Tecnologias:** HTML, CSS, JavaScript ES6, canvas 2D, Node.js para o teste headless.

**Spec:** `docs/superpowers/specs/2026-11-28-cidade-npcs-evolucao-design.md`

## Restrições gerais

- Arquivo unico: `F:\POMD IDLE\prototipo-cidade.html`; nada em `src/` e nada no motor e alterado.
- Copia executavel fica no proprio caminho acima; uma copia de conferencia vai em `.superpowers/sdd/2026-11-28-cidade-npcs-evolucao/`.
- Texto em pt-BR, sem emojis, emoticons ou simbolos decorativos.
- Canvas 640x480, grade de tiles de 24 px, janela centralizada com moldura verde.
- Cena inicial e o lobby; a cidade tem tres balcoes e a entrada da Area Luminosa.
- Ouro inicial: 5000. Bolsa inicial: `food_apple: 2`, `food_apple_big: 1`, `berry_oran: 1`.
- Precos em `src/data/precosItensPmdo.js`: `food_apple=10`, `food_apple_big=30`, `berry_oran=50`, `evo_fire_stone=1000`, `evo_harmony_scarf=2500`.
- Boosts em `base_camp_2_juice.lua:98-100`: `food_apple=100 EXP`, `food_apple_big=300 EXP`, `food_apple_huge=2500 EXP`, `food_apple_perfect=25000 EXP`.
- TMs em `common_tutor.lua`: `swift` custa 5, `bite` custa 3, `metal_claw` custa 2.
- Aliados iniciais: `Charmander` nivel 16 para `Charmeleon` (nivel 16); `Eevee` nivel 20 para `Flareon` (`evo_fire_stone`); `Rattata` nivel 10 para `Raticate` (nivel 20).
- `evo_harmony_scarf` equipado bloqueia a evolucao, conforme `ExceptionItem` em `tile_evo.json:69`.
- TDD obrigatorio: rodar o teste e observar RED antes de cada implementacao; GREEN com assercoes nomeadas.
- `git diff --check` limpo; `node --check` limpo no teste; `git add` sempre nominal; sem push.

## Foco da revisão

- Compra sem ouro: nao debita e nao adiciona item; teste `compra sem ouro nao altera estado` na Task 2.
- Venda de item que nao esta na bolsa: nao credita e registra motivo; teste `venda sem item nao credita` na Task 2.
- Suco com item fora da tabela: recusado, sem boost e sem consumo; teste `item fora da tabela de sucos e recusado` na Task 3.
- TM sem ouro: nao debita e nao adiciona o golpe; teste `compra de TM sem ouro nao altera estado` na Task 4.
- Evolucao bloqueada: nivel faltante ou scarf equipado nao consome item; testes `nivel insuficiente nao evolui` e `scarf bloqueia evolucao` na Task 5.
- Volta da Area Luminosa: ouro, bolsa e time permanecem identicos; teste `voltar da area preserva estado` na Task 1 e reforco na Task 5.

---

## Estrutura de arquivos

- Criar `F:\POMD IDLE\prototipo-cidade.html`: HTML, estilos, bloco `logica-cidade` e bloco de tela.
- Criar `F:\POMD IDLE\tools\test_cidade_prototipo.cjs`: le o HTML, extrai `#logica-cidade`, instala stubs e roda as assercoes nomeadas.
- Criar `.superpowers/sdd/2026-11-28-cidade-npcs-evolucao/prototipo-cidade.html`: copia de conferencia por SHA-256.
- Modificar `F:\POMD IDLE\CHANGELOG.md`: registro da entrega na Task 5.

### Task 1: Estado da cidade e navegacao entre cenas

**Arquivos:**
- Create: `F:\POMD IDLE\prototipo-cidade.html`
- Create: `F:\POMD IDLE\tools\test_cidade_prototipo.cjs`

**Interfaces:**
- Consumes: nada.
- Produces: `window.__cidade.criarEstado()` devolve `{ cena, ouro, bolsa, time, registro }`; `window.__cidade.alternarCena(estado, destino)` aceita `"lobby"`, `"cidade"`, `"area"` e devolve a cena; `window.__cidade.registrar(estado, mensagem)` acrescenta ao array `registro`.

- [ ] **Etapa 1: Escrever o teste que falta**

Em `tools/test_cidade_prototipo.cjs`, usar o padrao de `test_fome_headless.cjs`: `assert(condicao, mensagem)` com `process.exitCode = 1`, ler o HTML, extrair o conteudo entre `<script id="logica-cidade">` e `</script>`, avaliar com `(0, eval)(codigo + '\n//# sourceURL=prototipo-cidade.html')` e stubs de `window`/`document`. Acrescentar:

```js
assert(typeof window.__cidade.criarEstado === 'function', 'a API da cidade carregou');
const e = window.__cidade.criarEstado();
assert(e.cena === 'lobby' && e.ouro === 5000, 'o jogo comeca no lobby com 5000 de ouro');
assert(window.__cidade.alternarCena(e, 'cidade') === 'cidade', 'entrar na cidade muda a cena');
assert(window.__cidade.alternarCena(e, 'area') === 'area', 'entrar na area luminosa muda a cena');
const antes = JSON.stringify({ ouro: e.ouro, bolsa: e.bolsa, time: e.time });
window.__cidade.alternarCena(e, 'cidade');
assert(JSON.stringify({ ouro: e.ouro, bolsa: e.bolsa, time: e.time }) === antes, 'voltar da area preserva estado');
```

- [ ] **Etapa 2: Rodar o teste e confirmar RED**

Executar: `node tools/test_cidade_prototipo.cjs`
Esperado: FAIL com `a API da cidade carregou`.

- [ ] **Etapa 3: Implementar o minimo no HTML**

Criar `prototipo-cidade.html` com o canvas, um `<script id="logica-cidade">` que define `criarEstado`, `registrar` e `alternarCena` em `window.__cidade`, e um segundo `<script>` com o desenho inicial das tres cenas e os cliques de navegacao. `alternarCena` so muda `estado.cena` e registra a passagem.

- [ ] **Etapa 4: Rodar o teste e confirmar GREEN**

Executar: `node tools/test_cidade_prototipo.cjs`
Esperado: PASS com as cinco assercoes nomeadas da Task 1.

- [ ] **Etapa 5: Commit**

```bash
git add prototipo-cidade.html tools/test_cidade_prototipo.cjs
git commit -m "feat: cria prototipo da cidade com navegacao entre cenas"
```

### Task 2: Balcao do Kecleon de itens

**Arquivos:**
- Modify: `F:\POMD IDLE\prototipo-cidade.html`
- Modify: `F:\POMD IDLE\tools\test_cidade_prototipo.cjs`

**Interfaces:**
- Consumes: `criarEstado`, `registrar`.
- Produces: `window.__cidade.regraComprarItem(estado, id)` e `window.__cidade.regraVenderItem(estado, id)`, ambos devolvendo `true` no sucesso e `false` na negativa; catalogo `window.__cidade.PRECOS` com os cinco itens dos Restrições gerais.

- [ ] **Etapa 1: Escrever os testes que faltam**

```js
const c = window.__cidade.criarEstado();
const ouroAntes = c.ouro;
assert(window.__cidade.regraComprarItem(c, 'evo_fire_stone') === true, 'comprar pedra de fogo e permitido');
assert(c.ouro === ouroAntes - 1000 && c.bolsa.evo_fire_stone === 1, 'compra debita 1000 e acrescenta a pedra');
assert(window.__cidade.regraVenderItem(c, 'evo_fire_stone') === true, 'vender pedra de fogo e permitido');
assert(c.bolsa.evo_fire_stone === 0 && c.ouro === ouroAntes, 'venda credita Price * Amount e remove o item');
c.ouro = 5;
const bolsaAntes = JSON.stringify(c.bolsa);
assert(window.__cidade.regraComprarItem(c, 'berry_oran') === false, 'compra sem ouro e recusada');
assert(JSON.stringify(c.bolsa) === bolsaAntes && c.ouro === 5, 'compra sem ouro nao altera estado');
assert(window.__cidade.regraVenderItem(c, 'food_apple_huge') === false, 'venda sem item e recusada');
assert(c.registro.some(m => /item/.test(m) || /ouro/.test(m)), 'negativas registram o motivo');
```

- [ ] **Etapa 2: Rodar o teste e confirmar RED**

Executar: `node tools/test_cidade_prototipo.cjs`
Esperado: FAIL com `comprar pedra de fogo e permitido` (funcao ausente).

- [ ] **Etapa 3: Implementar as duas regras**

`regraComprarItem`: se `estado.ouro < PRECOS[id]`, registrar razao e devolver `false`; senao debitar, somar 1 na bolsa e registrar. `regraVenderItem`: se `bolsa[id] <= 0`, registrar e devolver `false`; senao remover 1 e creditar `PRECOS[id] * 1`, conforme `Price * Amount`. Ligar as regras aos botoes Comprar e Vender da janela do Kecleon de itens.

- [ ] **Etapa 4: Rodar o teste e confirmar GREEN**

Executar: `node tools/test_cidade_prototipo.cjs`
Esperado: PASS com todas as assercoes da Task 2.

- [ ] **Etapa 5: Commit**

```bash
git add prototipo-cidade.html tools/test_cidade_prototipo.cjs
git commit -m "feat: adiciona compra e venda ao Kecleon de itens"
```

### Task 3: Balcao do Kecleon de sucos

**Arquivos:**
- Modify: `F:\POMD IDLE\prototipo-cidade.html`
- Modify: `F:\POMD IDLE\tools\test_cidade_prototipo.cjs`

**Interfaces:**
- Consumes: `registrar`, `PRECOS`.
- Produces: `window.__cidade.BOOSTS` com os quatro valores de `base_camp_2_juice.lua`, e `window.__cidade.regraMisturarSuco(estado, id)` devolvendo o EXP gerado ou `0` na recusa.

- [ ] **Etapa 1: Escrever os testes que faltam**

```js
const s = window.__cidade.criarEstado();
assert(window.__cidade.regraMisturarSuco(s, 'food_apple') === 100, 'maca gera 100 EXP');
assert(window.__cidade.regraMisturarSuco(s, 'food_apple_big') === 300, 'maca grande gera 300 EXP');
assert(s.bolsa.food_apple === 1 && s.bolsa.food_apple_big === 0, 'a mistura consome os itens usados');
const antes = JSON.stringify(s.bolsa);
assert(window.__cidade.regraMisturarSuco(s, 'berry_oran') === 0, 'item fora da tabela e recusado');
assert(JSON.stringify(s.bolsa) === antes, 'item recusado nao e consumido');
assert(window.__cidade.regraMisturarSuco(s, 'food_apple') === 0, 'sem item na bolsa nao gera boost');
```

- [ ] **Etapa 2: Rodar o teste e confirmar RED**

Executar: `node tools/test_cidade_prototipo.cjs`
Esperado: FAIL com `maca gera 100 EXP`.

- [ ] **Etapa 3: Implementar a regra e a janela**

Definir `BOOSTS` com `food_apple:100`, `food_apple_big:300`, `food_apple_huge:2500`, `food_apple_perfect:25000`. `regraMisturarSuco` exige `bolsa[id] > 0`, consome uma unidade, devolve o EXP e registra. A janela do Juice_Owner mostra a lista de itens aceptos e o resultado da mistura.

- [ ] **Etapa 4: Rodar o teste e confirmar GREEN**

Executar: `node tools/test_cidade_prototipo.cjs`
Esperado: PASS com todas as assercoes da Task 3.

- [ ] **Etapa 5: Commit**

```bash
git add prototipo-cidade.html tools/test_cidade_prototipo.cjs
git commit -m "feat: adiciona Juice Shop com boosts canonicos"
```

### Task 4: Balcao de TM

**Arquivos:**
- Modify: `F:\POMD IDLE\prototipo-cidade.html`
- Modify: `F:\POMD IDLE\tools\test_cidade_prototipo.cjs`

**Interfaces:**
- Consumes: `registrar`.
- Produces: `window.__cidade.TMS` com `swift:5`, `bite:3`, `metal_claw:2`, e `window.__cidade.regraComprarTm(estado, golpe)` devolvendo `true` no sucesso e `false` na negativa; o golpe comprado entra em `estado.tms`.

- [ ] **Etapa 1: Escrever os testes que faltam**

```js
const t = window.__cidade.criarEstado();
const ouroInicial = t.ouro;
assert(window.__cidade.regraComprarTm(t, 'swift') === true, 'comprar TM Swift e permitido');
assert(t.ouro === ouroInicial - 5 && t.tms.swift === 1, 'TM Swift custa 5 e entra na lista');
assert(window.__cidade.regraComprarTm(t, 'metal_claw') === true, 'comprar TM Metal Claw e permitido');
assert(t.ouro === ouroInicial - 7 && t.tms.metal_claw === 1, 'TM Metal Claw custa 2');
t.ouro = 0;
assert(window.__cidade.regraComprarTm(t, 'bite') === false, 'compra de TM sem ouro e recusada');
assert(!t.tms.bite && t.ouro === 0, 'compra de TM sem ouro nao altera estado');
```

- [ ] **Etapa 2: Rodar o teste e confirmar RED**

Executar: `node tools/test_cidade_prototipo.cjs`
Esperado: FAIL com `comprar TM Swift e permitido`.

- [ ] **Etapa 3: Implementar a regra e a janela**

Definir `TMS` com os tres custos de `common_tutor.lua`. `regraComprarTm` debita `TMS[golpe]`, soma 1 em `estado.tms[golpe]` e registra; sem ouro, registra e devolve `false`. A janela do vendedor mostra golpe, custo e motivo de negativa.

- [ ] **Etapa 4: Rodar o teste e confirmar GREEN**

Executar: `node tools/test_cidade_prototipo.cjs`
Esperado: PASS com todas as assercoes da Task 4.

- [ ] **Etapa 5: Commit**

```bash
git add prototipo-cidade.html tools/test_cidade_prototipo.cjs
git commit -m "feat: adiciona vendedor de TM com custos do tutor"
```

### Task 5: Area Luminosa, evolucao e entrega

**Arquivos:**
- Modify: `F:\POMD IDLE\prototipo-cidade.html`
- Modify: `F:\POMD IDLE\tools\test_cidade_prototipo.cjs`
- Modify: `F:\POMD IDLE\CHANGELOG.md`

**Interfaces:**
- Consumes: `alternarCena`, `registrar`, `criarEstado`.
- Produces: `window.__cidade.regraEvoluir(estado, indice)` devolvendo `true` no sucesso e `false` na negativa; o time e um array mutavel com `nome`, `nivel` e `req`.

- [ ] **Etapa 1: Escrever os testes que faltam**

```js
const v = window.__cidade.criarEstado();
assert(window.__cidade.regraEvoluir(v, 0) === true, 'Charmander nivel 16 evolui');
assert(v.time[0].nome === 'Charmeleon', 'a especie mudou para Charmeleon');
v.bolsa.evo_fire_stone = 1;
assert(window.__cidade.regraEvoluir(v, 1) === true, 'Eevee evolui com pedra de fogo');
assert(v.time[1].nome === 'Flareon' && v.bolsa.evo_fire_stone === 0, 'a pedra e consumida na evolucao');
assert(window.__cidade.regraEvoluir(v, 2) === false, 'Rattata nivel 10 nao evolui');
assert(v.time[2].nome === 'Rattata', 'requisito faltante nao muda o aliado');
v.time[0] = { nome: 'Eevee', nivel: 20, req: { tipo: 'item', item: 'evo_fire_stone', destino: 'Flareon' }, item: 'evo_harmony_scarf' };
v.bolsa.evo_fire_stone = 1;
assert(window.__cidade.regraEvoluir(v, 0) === false, 'scarf bloqueia a evolucao');
assert(v.bolsa.evo_fire_stone === 1, 'scarf bloqueado nao consome o item');
assert(window.__cidade.alternarCena(v, 'cidade') === 'cidade', 'a area devolve para a cidade');
```

- [ ] **Etapa 2: Rodar o teste e confirmar RED**

Executar: `node tools/test_cidade_prototipo.cjs`
Esperado: FAIL com `Charmander nivel 16 evolui`.

- [ ] **Etapa 3: Implementar as regras e a cena**

`regraEvoluir`: bloquear se `aliado.item === 'evo_harmony_scarf'`; para `req.tipo === 'nivel'`, exigir `nivel >= req.valor`; para `req.tipo === 'item'`, exigir `bolsa[req.item] > 0`, consumir uma unidade e trocar `nome` por `req.destino`. Registrar cada resultado. Desenhar a Area Luminosa com o circulo central, a lista de aliados clicaveis e o painel de requisitos; ligar o clique em cada aliado a `regraEvoluir`.

- [ ] **Etapa 4: Rodar o teste e confirmar GREEN**

Executar: `node tools/test_cidade_prototipo.cjs`
Esperado: PASS com todas as assercoes das cinco tasks.

- [ ] **Etapa 5: Revisao final e sincronizacao**

Rodar `node --check tools/test_cidade_prototipo.cjs`, `git diff --check` e a suíte completa de 27 arquivos. Abrir o HTML no navegador, checar console limpo e as quatro cenas (lobby, cidade, janela, area). Copiar o HTML para `.superpowers/sdd/2026-11-28-cidade-npcs-evolucao/prototipo-cidade.html` e conferir SHA-256 igual. Atualizar `CHANGELOG.md` com a entrada da entrega.

- [ ] **Etapa 6: Commit**

```bash
git add prototipo-cidade.html tools/test_cidade_prototipo.cjs CHANGELOG.md
git commit -m "feat: conclui prototipo da cidade com area de evolucao"
```

## Correções após revisão independente (2026-11-28)

A revisão dos cinco commits apontou defeitos reais e divergências documentais. Cada defeito recebeu teste com RED antes da correção:

- `prototipo-cidade.html`: `regraVenderItem` valida o catálogo antes de creditar, eliminando o `NaN` no ouro para itens fora da lista.
- `prototipo-cidade.html`: `regraEvoluir` aceita o item equipado fora de dungeon e o consome antes da bolsa, conforme `PromoteBranch.cs:45-52` e `:66-77`.
- `prototipo-cidade.html`: janelas limpam as regiões de clique da cena e qualquer clique redesenha, impedindo que um clique na moldura abra a Área Luminosa.
- `tools/test_cidade_prototipo.cjs`: 50 asserções, incluindo a camada de tela com stub de canvas; as quatro correções foram RED antes do GREEN.
- Cópia de conferência criada em `F:\POMD IDLE\.superpowers\sdd\2026-11-28-cidade-npcs-evolucao\prototipo-cidade.html`, com SHA-256 igual ao HTML.
- Referências de TM corrigidas para `common_tutor.lua:19`, `:25` e `:278`; contagem da suíte corrigida para 27 arquivos.
