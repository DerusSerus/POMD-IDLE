# Plano de implementacao - Cidade com quatro NPCs canonicos

> **Para agentes:** REQUISITO: usar superpowers:executing-plans (metodo preservado pelo dono: execucao inline, sem subagente por task). Passos usam caixa de selecao (`- [ ]`).

**Objetivo:** Substituir os tres balcoes do prototipo pelos quatro atendentes da primeira cidade do PMDO, com regras canonicas de loja, tutor, troca e avaliacao, mantendo a Area Luminosa.

**Arquitetura:** Um unico HTML descartavel com dois scripts: `logica-cidade`, que expoe a API pura em `window.__cidade`, e um segundo script que desenha o canvas e traduz cliques em chamadas dessa API. As regras sao funcoes puras sobre um estado simples; a tela so le estado e registro. Nenhum arquivo de `src/` e tocado.

**Tecnologias:** HTML unico, JavaScript ES6, canvas 2D, Node.js para o teste headless com stub de canvas.

**Spec:** `docs/superpowers/specs/2026-11-28-cidade-quatro-npcs-design.md`

## Restricoes gerais

- PT-BR em mensagens, comentarios e documentacao; zero emojis ou simbolos decorativos.
- Nenhuma alteracao em `src/`.
- Nenhum `git push`; `git add` sempre nominal, nunca `git add .` ou `git add -A`.
- Preservar os arquivos sujos ja existentes no checkout principal; revisar `git status` antes de cada commit.
- Toda correcao ou funcionalidade nova: escrever teste com RED observado antes do codigo (GREEN).
- Validacao final: teste nomeado, suita completa de testes, `node --check`, `git diff --check`, SHA-256 identico entre o HTML e a copia de conferencia.
- O dono nao pode testar no navegador nesta rodada; validacao headless com stub de canvas substitui o smoke.

## Foco da revisao

- Golpe fora da lista do tutor ou sem escalas: recusar sem debitar ouro nem escalas. Teste em Task 2.
- Receita de troca incompleta ou ouro insuficiente: recusar sem consumir tributo nem ouro. Teste em Task 3.
- Caixa sem ouro ou indice invalido: recusar sem debitar e sem entregar conteudo. Teste em Task 4.
- Clique na moldura de janela aberta: nao pode atravessar para a Area Luminosa nem para outro balcao. Teste em Task 5.
- Estado com itens outdateados da versao anterior (`BOOSTS`, `TMS`, `tms`): nao podem aparecer na API nem na tela. Testes em Task 1 e Task 5.

---

### Task 1: Estado dos quatro NPCs e limpeza da API antiga

**Arquivos:**
- Modificar: `prototipo-cidade.html:23-36` (`criarEstado`), `:91-129` (remover `BOOSTS`/`TMS`/`regraMisturarSuco`/`regraComprarTm`), `:165-169` (exportacao)
- Teste: `tools/test_cidade_prototipo.cjs`

**Interfaces:**
- Consome: `criarEstado`, `registrar`, `alternarCena`, `PRECOS`, `regraComprarItem`, `regraVenderItem`, `regraEvoluir` da versao atual.
- Produz: `criarEstado()` com `bolsa.loot_heart_scale`, `bolsa.xcl_element_*`, `caixas` e `time[].golpes`/`time[].esquecidos`; API sem `BOOSTS`, `TMS`, `regraMisturarSuco`, `regraComprarTm`.

- [ ] **Etapa 1: Escrever o teste que falha**

Em `tools/test_cidade_prototipo.cjs`, substituir o bloco de sucos e TM por asserções nomeadas:

```js
assert(estado.bolsa.loot_heart_scale === 6, 'o estado comeca com seis escalas de coracao');
assert(Array.isArray(estado.caixas) && estado.caixas.length === 3, 'ha tres caixas para avaliar');
assert(estado.time[0].golpes.length === 2 && estado.time[0].esquecidos.length === 1,
    'o time traz golpes atuais e esquecidos');
assert(window.__cidade.BOOSTS === undefined && window.__cidade.TMS === undefined,
    'sucos e TM generico sairam da API');
assert(typeof window.__cidade.regraMisturarSuco !== 'function'
    && typeof window.__cidade.regraComprarTm !== 'function',
    'as regras antigas de suco e TM sairam da API');
```

Valores fixos do estado inicial: `ouro: 5000`; `bolsa` com `food_apple: 2`, `food_apple_big: 1`, `berry_oran: 1`, `evo_fire_stone: 0`, `evo_harmony_scarf: 0`, `loot_heart_scale: 6`, `xcl_element_fire_silk: 1`, `xcl_element_fire_dust: 1`, `xcl_element_fire_gem: 0`, `xcl_element_water_silk: 1`, `xcl_element_water_dust: 1`, `xcl_element_water_gem: 0`; `caixas` com tres `box_deluxe` (conteudos `xcl_element_fire_gem`, `xcl_element_water_gem`, `xcl_element_fire_globe`; a terceira com `portador: 1` e `time[1].item: 'box_deluxe'`); `time[0]` Charmander com `golpes: ['ember','scratch']` e `esquecidos: ['bite']`; `time[1]` Eevee com `golpes: ['tackle','tail_whip']`; `time[2]` Rattata com `golpes: ['tackle']`.

- [ ] **Etapa 2: Rodar o teste e confirmar RED**

`node tools/test_cidade_prototipo.cjs` deve falhar nas asserções acima.

- [ ] **Etapa 3: Implementar o estado e remover a API antiga**

Em `prototipo-cidade.html`, aplicar os valores fixos da Etapa 1, remover `BOOSTS`, `TMS`, `regraMisturarSuco`, `regraComprarTm` e sua exportacao. Manter `regraComprarItem`, `regraVenderItem` e `regraEvoluir` inalterados.

- [ ] **Etapa 4: Rodar o teste e confirmar GREEN**

`node tools/test_cidade_prototipo.cjs` deve passar nas asserções desta task; as demais asserções antigas de suco e TM devem ter sido removidas.

- [ ] **Etapa 5: Commit nominal**

```bash
git add prototipo-cidade.html tools/test_cidade_prototipo.cjs
git commit -m "refactor: prepara o prototipo para os quatro atendentes"
```

### Task 2: Blaziken - relembrar, esquecer e ensinar

**Arquivos:**
- Modificar: `prototipo-cidade.html` (apos `regraVenderItem`)
- Teste: `tools/test_cidade_prototipo.cjs`

**Interfaces:**
- Consome: `criarEstado`, `registrar`, o estado da Task 1.
- Produz: `TUTOR = { bite: 3, metal_claw: 2, swift: 5 }` (custo em `loot_heart_scale`); `regraRelembrar(estado, indice, golpe) -> boolean`; `regraEsquecer(estado, indice, golpe) -> boolean`; `regraEnsinar(estado, indice, golpe) -> boolean`.

- [ ] **Etapa 1: Escrever o teste que falha**

```js
const t = window.__cidade.criarEstado();
assert(window.__cidade.regraRelembrar(t, 0, 'bite') === true, 'relembrar bite custa 250 e funciona');
assert(t.ouro === 4750 && t.time[0].golpes.includes('bite')
    && !t.time[0].esquecidos.includes('bite'), 'relembrar debita 250 e move o golpe');
assert(window.__cidade.regraRelembrar(t, 1, 'swift') === false, 'nao relembra golpe nao esquecido');
assert(t.ouro === 4750, 'relembrar recusado nao debita ouro');
assert(window.__cidade.regraEsquecer(t, 0, 'ember') === true, 'esquecer ember e gratuito');
assert(t.ouro === 4750 && t.time[0].esquecidos.includes('ember'), 'esquecer nao cobra e registra o golpe');
assert(window.__cidade.regraEsquecer(t, 2, 'tackle') === false, 'nao esquece o ultimo golpe');
assert(window.__cidade.regraEnsinar(t, 1, 'swift') === true, 'ensinar swift consome cinco escalas');
assert(t.bolsa.loot_heart_scale === 1 && t.time[1].golpes.includes('swift'),
    'o custo do tutor e pago em escalas de coracao');
t.ouro = 100;
assert(window.__cidade.regraRelembrar(t, 0, 'ember') === false, 'relembrar sem ouro e recusado');
assert(t.ouro === 100, 'relembrar sem ouro nao altera o ouro');
assert(window.__cidade.regraEnsinar(t, 0, 'metal_claw') === false, 'ensinar sem escalas e recusado');
assert(window.__cidade.regraEnsinar(t, 0, 'golpe_inventado') === false, 'golpe fora do tutor e recusado');
```

- [ ] **Etapa 2: Rodar o teste e confirmar RED**

`node tools/test_cidade_prototipo.cjs` deve falhar nas asserções acima.

- [ ] **Etapa 3: Implementar as tres regras**

`regraRelembrar`: exige golpe em `esquecidos`, `golpes.length < 4` (fonte `common.lua:480` e `ScriptGameCharacters.cs:92-100`) e `ouro >= 250`; debita 250; move o golpe. `regraEsquecer`: exige golpe em `golpes` e `golpes.length > 1` (fonte `ScriptGameCharacters.cs:77-85`); sem custo; move o golpe para `esquecidos`. `regraEnsinar`: exige golpe em `TUTOR`, ausente em `golpes`, `golpes.length < 4` e `bolsa.loot_heart_scale >= TUTOR[golpe]`; debita escalas, nao ouro (fonte `base_camp_2_tutor.lua:178-190`). Toda negativa chama `registrar` com o motivo e nao altera estado. Exportar as tres funcoes e `TUTOR`.

- [ ] **Etapa 4: Rodar o teste e confirmar GREEN**

`node tools/test_cidade_prototipo.cjs` deve passar nas asserções desta task.

- [ ] **Etapa 5: Commit nominal**

```bash
git add prototipo-cidade.html tools/test_cidade_prototipo.cjs
git commit -m "feat: adiciona as regras do tutor blaziken"
```

### Task 3: Sableye - Troca de Tesouro

**Arquivos:**
- Modificar: `prototipo-cidade.html` (apos as regras do tutor)
- Teste: `tools/test_cidade_prototipo.cjs`

**Interfaces:**
- Consome: `criarEstado`, `registrar`, bolsa e `time[].item` da Task 1.
- Produz: `TROCAS` (tres entradas) e `regraTrocar(estado, id) -> boolean`.

- [ ] **Etapa 1: Escrever o teste que falha**

```js
const s = window.__cidade.criarEstado();
assert(window.__cidade.regraTrocar(s, 'xcl_element_fire_gem') === true,
    'troca de fogo entrega a gema');
assert(s.bolsa.xcl_element_fire_silk === 0 && s.bolsa.xcl_element_fire_dust === 0
    && s.bolsa.xcl_element_fire_gem === 1 && s.ouro === 0,
    'a troca consome seda e po e cobra 5000 pela gema de raridade 2');
const falha = window.__cidade.criarEstado();
assert(window.__cidade.regraTrocar(falha, 'xcl_element_fire_globe') === false,
    'globe sem a gema exigida e recusado');
assert(falha.ouro === 5000 && falha.bolsa.xcl_element_fire_silk === 1,
    'troca recusada nao consome tributo nem ouro');
const equip = window.__cidade.criarEstado();
equip.bolsa.xcl_element_water_silk = 0;
equip.time[0].item = 'xcl_element_water_silk';
assert(window.__cidade.regraTrocar(equip, 'xcl_element_water_gem') === true,
    'tributo equipado satisfaz a troca');
assert(equip.time[0].item === null, 'o tributo equipado e consumido');
```

- [ ] **Etapa 2: Rodar o teste e confirmar RED**

`node tools/test_cidade_prototipo.cjs` deve falhar nas asserções acima.

- [ ] **Etapa 3: Implementar a troca**

`TROCAS` com `xcl_element_fire_gem` (`req: ['xcl_element_fire_silk','xcl_element_fire_dust']`, `custo: 5000`), `xcl_element_water_gem` (req e custo analogos) e `xcl_element_fire_globe` (`req: ['xcl_element_fire_silk','xcl_element_fire_dust','xcl_element_fire_gem']`, `custo: 25000`). `regraTrocar` exige todos os tributos na bolsa ou em `time[].item` (fonte `init.lua:1212-1221`), consome bolsa primeiro, depois equipado, exige `ouro >= custo` (tabela `init.lua:1114` e raridade confirmada nos JSONs) e entrega o item recebido. Negativa registra motivo e nao altera estado. Exportar `TROCAS` e `regraTrocar`.

- [ ] **Etapa 4: Rodar o teste e confirmar GREEN**

`node tools/test_cidade_prototipo.cjs` deve passar nas asserções desta task.

- [ ] **Etapa 5: Commit nominal**

```bash
git add prototipo-cidade.html tools/test_cidade_prototipo.cjs
git commit -m "feat: adiciona a troca de tesouro do sableye"
```

### Task 4: Voltorb - avaliacao de caixas

**Arquivos:**
- Modificar: `prototipo-cidade.html` (apos a troca)
- Teste: `tools/test_cidade_prototipo.cjs`

**Interfaces:**
- Consome: `criarEstado`, `registrar`, `caixas` e `time[].item` da Task 1.
- Produz: `PRECO_AVALIACAO = 150` e `regraAvaliar(estado, indice) -> boolean`.

- [ ] **Etapa 1: Escrever o teste que falha**

```js
const v = window.__cidade.criarEstado();
assert(window.__cidade.regraAvaliar(v, 0) === true, 'avaliar uma caixa e permitido');
assert(v.ouro === 4850 && v.bolsa.xcl_element_fire_gem === 1 && v.caixas.length === 2,
    'a avaliacao cobra 150, entrega o conteudo e remove a caixa');
assert(window.__cidade.regraAvaliar(v, 99) === false, 'indice de caixa invalido e recusado');
const eq = window.__cidade.criarEstado();
assert(window.__cidade.regraAvaliar(eq, 2) === true, 'caixa equipada pode ser avaliada');
assert(eq.time[1].item === null && eq.bolsa.xcl_element_fire_globe === 1,
    'a caixa equipada e substituida pelo conteudo');
const pobre = window.__cidade.criarEstado();
pobre.ouro = 149;
assert(window.__cidade.regraAvaliar(pobre, 0) === false, 'avaliar sem ouro e recusado');
assert(pobre.caixas.length === 3 && pobre.ouro === 149,
    'avaliacao recusada nao consome caixa nem ouro');
```

- [ ] **Etapa 2: Rodar o teste e confirmar RED**

`node tools/test_cidade_prototipo.cjs` deve falhar nas asserções acima.

- [ ] **Etapa 3: Implementar a avaliacao**

`regraAvaliar` exige indice valido em `estado.caixas` e `ouro >= 150`; debita 150; entrega `conteudo` na bolsa; remove a caixa do array; se `portador !== null`, limpa `time[portador].item` (fonte `init.lua:909-931`). Negativa registra motivo e nao altera estado. Exportar `PRECO_AVALIACAO` e `regraAvaliar`.

- [ ] **Etapa 4: Rodar o teste e confirmar GREEN**

`node tools/test_cidade_prototipo.cjs` deve passar nas asserções desta task.

- [ ] **Etapa 5: Commit nominal**

```bash
git add prototipo-cidade.html tools/test_cidade_prototipo.cjs
git commit -m "feat: adiciona a avaliacao de caixas do voltorb"
```

### Task 5: Tela com quatro balcoes e janelas

**Arquivos:**
- Modificar: `prototipo-cidade.html:184-257` (janelas), `:282-311` (cidade), `:364-376` (`desenhar`)
- Teste: `tools/test_cidade_prototipo.cjs`

**Interfaces:**
- Consome: todas as funcoes exportadas nas Tasks 1-4 e `regraEvoluir`.
- Produz: janelas `itens`, `tutor`, `troca`, `avaliacao`; quatro regioes de clique na cidade; comportamento de janela bloqueando cliques da cena.

- [ ] **Etapa 1: Escrever o teste que falha**

Na secao de cliques com stub de canvas, substituir as asserções da Juice Shop e do vendedor de TM:

```js
assert(contem('KECLEON') && contem('BLAZIKEN') && contem('SABLEYE') && contem('VOLTORB'),
    'a cidade mostra os quatro atendentes');
assert(!contem('SUCOS'), 'a Juice Shop nao aparece');
clicar(246, 150);
assert(contem('TUTOR DO BLAZIKEN'), 'a janela do tutor abre');
clicar(320, 310);
assert(contem('TUTOR DO BLAZIKEN') && !contem('REQUISITOS'),
    'clique na moldura do tutor nao atravessa para a area');
clicar(320, 360);
clicar(398, 150);
assert(contem('TROCA DE TESOURO DO SABLEYE'), 'a janela da troca abre');
clicar(320, 360);
clicar(550, 150);
assert(contem('AVALIACAO DO VOLTORB'), 'a janela da avaliacao abre');
```

Manter as asserções existentes de lobby, janela de itens, Area Luminosa, evolucao na tela e volta. Posicoes dos balcoes: `x = 24, 176, 328, 480`, `y = 120`, `largura = 140`, `altura = 88`; centros de clique em `x = 94, 246, 398, 550`, `y = 150`.

- [ ] **Etapa 2: Rodar o teste e confirmar RED**

`node tools/test_cidade_prototipo.cjs` deve falhar nas asserções acima.

- [ ] **Etapa 3: Implementar a tela**

Substituir `abrirJanelaSucos`/`desenharJanelaSucos` e `abrirJanelaTm`/`desenharJanelaTm` por `abrirJanelaTutor`/`desenharJanelaTutor`, `abrirJanelaTroca`/`desenharJanelaTroca`, `abrirJanelaAvaliacao`/`desenharJanelaAvaliacao`. Cada janela mostra o titulo exigido, a regra e botoes que chamam as funcoes das Tasks 2-4. Quatro balcoes com titulos `KECLEON`, `BLAZIKEN`, `SABLEYE`, `VOLTORB`. `desenhar()` continua limpando `regioes` quando `janela` esta aberta e o manipulador de clique continua redesenhando apos qualquer clique. Toda acao de janela chama `registrar`.

- [ ] **Etapa 4: Rodar o teste e confirmar GREEN**

`node tools/test_cidade_prototipo.cjs` deve passar com todas as asserções.

- [ ] **Etapa 5: Commit nominal**

```bash
git add prototipo-cidade.html tools/test_cidade_prototipo.cjs
git commit -m "feat: mostra os quatro atendentes na cidade do prototipo"
```

### Task 6: Documentacao, copia de conferencia e validacao final

**Arquivos:**
- Modificar: `CHANGELOG.md`; `docs/superpowers/specs/2026-11-28-cidade-npcs-evolucao-design.md` (nota de substituicao); `docs/superpowers/plans/2026-11-28-cidade-npcs-evolucao.md` (nota de substituicao)
- Criar/atualizar: `F:\POMD IDLE\.superpowers\sdd\2026-11-28-cidade-npcs-evolucao\prototipo-cidade.html`
- Teste: nenhum novo; revalidacao de todo o conjunto

**Interfaces:**
- Consome: HTML e teste aprovados nas Tasks 1-5.
- Produz: entrada no `CHANGELOG.md`, copia com SHA-256 identico, worktree com ledger atualizado.

- [ ] **Etapa 1: Atualizar documentacao**

No `CHANGELOG.md`, registrar a substituicao dos tres balcoes pelos quatro atendentes, com fontes: `base_camp_2.rsground`, `init.lua:651/828/1097/1427`, `base_camp_2_tutor.lua:203-288`, `common_tutor.lua:19/25/278`, `PromoteBranch.cs:16-80`. Nas spec e plano antigos, acrescentar no topo que foram substituidos pelos arquivos `2026-11-28-cidade-quatro-npcs-*`.

- [ ] **Etapa 2: Atualizar a copia de conferencia e o ledger**

Copiar `prototipo-cidade.html` para `.superpowers\sdd\2026-11-28-cidade-npcs-evolucao\prototipo-cidade.html`; conferir SHA-256. Atualizar o ledger da worktree `canonicidade-turnos` com as decisoes e os commits desta rodada.

- [ ] **Etapa 3: Validar tudo**

```bash
node tools/test_cidade_prototipo.cjs
node --check tools/test_cidade_prototipo.cjs
git diff --check
```

Tambem executar todos os `tools/test_*` e conferir que estao verdes; conferir `git status --short -- src/` vazio; conferir SHA-256 identico entre HTML e copia.

- [ ] **Etapa 4: Commit nominal**

```bash
git add CHANGELOG.md docs/superpowers/specs/2026-11-28-cidade-npcs-evolucao-design.md docs/superpowers/plans/2026-11-28-cidade-npcs-evolucao.md
git commit -m "docs: registra a cidade com quatro atendentes canonicos"
```
