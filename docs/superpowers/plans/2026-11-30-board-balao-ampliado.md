# Plano de Implementacao do Balao do Board Ampliado

> **Para agentes:** SUB-SKILL OBRIGATORIO: Use superpowers:subagent-driven-development (recomendado) ou superpowers:executing-plans para implementar este plano tarefa por tarefa. Os passos usam caixas de selecao (`- [ ]`).

**Objetivo:** Ampliar e centralizar o balao do Board, deixar os quatro cards identicos com botao fixo na base, pintar a dungeon de amarelo e usar o glifo de dinheiro no lugar da palavra POKE.

**Arquitetura:** O balao e um `div` com estilo inline em `jogo.html`; os cards sao criados por `src/ui/quadroMissoes.js`. A mudanca altera apenas esses dois pontos de apresentacao, sem tocar no estado das missoes. O glifo e um PNG local exibido como `<img>`, porque a fonte Press Start 2P nao contem o caractere privado mapeado.

**Stack tecnologica:** HTML/CSS inline, JavaScript ES6 IIFE, Node headless com DOM falso, PowerShell/git no Windows.

**Spec:** `docs/superpowers/specs/2026-11-30-board-balao-ampliado-design.md`

## Global Constraints

- Trabalhar no projeto ativo `F:\POMD IDLE\`; dono testa em `http://127.0.0.1:8001/jogo.html` com Ctrl-F5.
- Nao editar `src/debug/dev.js` nem `src/ui/organizacaoEquipe.js`; tratar outras alteracoes do working tree como trabalho do dono.
- TDD: teste falhando antes de cada mudanca de producao.
- Cache-busting em todo JS tocado; versao atual de `quadroMissoes.js` e `?v=20261130_board_v2`.
- Rodar `node tools/test_quadro_missoes_headless.cjs`, toda a suite `tools/test_*_headless.cjs` e `node tools/test_traps.js` antes de publicar.
- `git diff --cached --name-only` antes de cada commit; `CHANGELOG.md` atualizado.
- Texto em PT-BR, sem emojis; antes de encerrar, perguntar se o dono consegue testar no navegador.

## Review Focus

- Balao maior nao pode vazar do lobby de 640x480: `left + largura <= 640`; teste estatico na Task 1.
- Card concluido nao tem botao, mas precisa manter a mesma altura dos demais: teste na Task 2.
- Nome de dungeon longo nao pode estourar o card: exigir `overflow-wrap:anywhere` no estilo do card, teste na Task 2.
- Glifo precisa apontar para `assets/ui/font_glyphs/Icon_Dinheiro.png` e nao pode coexistir com a palavra POKE: teste na Task 2.
- Cache do navegador nao pode servir o JS antigo: teste estatico da versao `?v=20261130_board_v3` na Task 2.

---

### Task 1: Balao ampliado e centralizado

**Arquivos:**
- Modify: `jogo.html` (estilo inline do `div#quadro-missoes`, perto da linha 407)
- Test: `tools/test_quadro_missoes_headless.cjs`

**Interfaces:**
- Consumes: nenhuma.
- Produces: estilo estatico do balao com `width:560px;left:40px;top:40px;padding:12px;box-sizing:border-box;text-align:center`.

- [ ] **Passo 1: Escrever o teste que falha**

Adicionar no inicio de `tools/test_quadro_missoes_headless.cjs`, depois do `load('src/ui/quadroMissoes.js')`, uma leitura de `jogo.html` e um helper `estiloBalao()` que extrai o conteudo entre `<div id="quadro-missoes"` e o `>` seguinte. Assercoes:

```js
check(estiloBalao().includes('width:560px'), 'o balao do Board fica mais largo');
check(estiloBalao().includes('left:40px') && estiloBalao().includes('top:40px'),
    'o balao fica centralizado no lobby');
check(estiloBalao().includes('box-sizing:border-box')
    && estiloBalao().includes('padding:12px'),
    'o balao usa largura total com padding interno');
check(estiloBalao().includes('text-align:center'), 'o balao centraliza titulo e botao');
```

- [ ] **Passo 2: Rodar e confirmar RED**

Run: `node tools/test_quadro_missoes_headless.cjs`
Expected: as quatro assercoes acima falham; as demais continuam passando.

- [ ] **Passo 3: Alterar o estilo inline do balao**

Em `jogo.html`, manter `display:none; position:absolute; z-index:5; background:#101d2b; border:2px solid #3c6f9c;` e trocar o trecho de posicao/tamanho para `left:40px; top:40px; width:560px; padding:12px; box-sizing:border-box; text-align:center;`. Nao alterar o conteudo interno.

- [ ] **Passo 4: Rodar e confirmar GREEN**

Run: `node tools/test_quadro_missoes_headless.cjs`
Expected: `TOTAL ... FALHOU 0`.

- [ ] **Passo 5: Commit**

```bash
git add jogo.html tools/test_quadro_missoes_headless.cjs
git commit -m "style: amplia e centraliza o balao do Board"
```

### Task 2: Cards simetricos, dungeon amarela e glifo da moeda

**Arquivos:**
- Modify: `src/ui/quadroMissoes.js` (`_renderizar`, linhas 68-120)
- Modify: `jogo.html` (cache-busting de `quadroMissoes.js`)
- Modify: `CHANGELOG.md`
- Test: `tools/test_quadro_missoes_headless.cjs`

**Interfaces:**
- Consumes: estilo do balao da Task 1; `card.nome`, `card.zonaNome`, `card.andarInicio`, `card.andarFim` e `window.missoes.recompensa(card)`.
- Produces: cada card com `style.cssText` contendo `display:flex;flex-direction:column;flex:1 1 0;height:260px;box-sizing:border-box;overflow-wrap:anywhere`; botao com `margin-top:auto;width:100%;height:24px`; elemento de dungeon com `color:#ffe6a8`; elemento de pagamento com `<img>` do glifo e sem texto POKE.

- [ ] **Passo 1: Escrever os testes que falham**

Acrescentar ao teste existente:

```js
const textoRecursivo = el => [el.textContent || '',
    ...(el.children || []).map(textoRecursivo)].join(' ');
check([0,1,2,3].every(i => {
    const css = elementos['quadro-missoes-cards'].children[i].style.cssText;
    return css.includes('flex:1 1 0') && css.includes('height:260px')
        && css.includes('display:flex') && css.includes('flex-direction:column')
        && css.includes('box-sizing:border-box') && css.includes('overflow-wrap:anywhere');
}), 'os quatro cards tem a mesma largura, altura e quebra de texto');
```

```js
const cssBotao = primeiro.children.find(c => c.tagName === 'BUTTON').style.cssText;
check(cssBotao.includes('margin-top:auto') && cssBotao.includes('width:100%')
    && cssBotao.includes('height:24px'),
    'o botao fica fixo na base do card');
```

```js
const dungeon = primeiro.children.find(c => c.style.cssText
    && c.style.cssText.includes('color:#ffe6a8'));
check(!!dungeon && textoRecursivo(dungeon).includes('ZONA A')
    && textoRecursivo(dungeon).includes('B1F-B3F'),
    'a dungeon e a faixa aparecem em amarelo');
```

```js
const pagamento = primeiro.children.find(c => (c.children || []).some(f => f.tagName === 'IMG'));
const moeda = pagamento && pagamento.children.find(c => c.tagName === 'IMG');
check(!!moeda && moeda.src === 'assets/ui/font_glyphs/Icon_Dinheiro.png',
    'a recompensa usa o glifo de dinheiro');
check(!textoRecursivo(pagamento).includes('POKE')
    && textoRecursivo(pagamento).includes('200')
    && textoRecursivo(pagamento).includes('ORAN')
    && textoRecursivo(pagamento).includes('LEPA')
    && textoRecursivo(pagamento).includes('FAMA'),
    'a recompensa mantem os valores sem escrever POKE');
```

```js
const cssConcluido = cartaoConcluido.style.cssText;
check(cssConcluido.includes('height:260px')
    && !cartaoConcluido.children.some(c => c.tagName === 'BUTTON'),
    'o card concluido mantem a altura sem botao');
```

E, no teste estatico do HTML:

```js
check(fs.readFileSync(path.join(ROOT, 'jogo.html'), 'utf8')
    .includes('src/ui/quadroMissoes.js?v=20261130_board_v3'),
    'o cache-busting do quadro foi atualizado');
```

- [ ] **Passo 2: Rodar e confirmar RED**

Run: `node tools/test_quadro_missoes_headless.cjs`
Expected: falhas apenas nas assercoes novas; a logica de aceitar/concluir continua verde.

- [ ] **Passo 3: Reescrever apenas a montagem visual dos cards**

Em `src/ui/quadroMissoes.js`, dentro de `_renderizar()`, manter `this._retrato(card)` e os listeners atuais. Trocar o `cssText` do cartao para conter `display:flex;flex-direction:column;flex:1 1 0;height:260px;box-sizing:border-box;overflow-wrap:anywhere`, mantendo borda/background/opacidade de ativo e concluido. Criar o elemento de dungeon como um `div` proprio com `style.cssText` contendo `color:#ffe6a8`, texto `ZONA B1F-B3F`. Criar o pagamento como um `div` com: `<img>` do glifo (`width:16px;height:16px;image-rendering:pixelated;margin-right:2px`) e quatro `span` com `200`, `1 ORAN`, `1 LEPA`, `20 FAMA`, sem a palavra POKE. Criar o botao com `style.cssText` contendo `margin-top:auto;width:100%;height:24px;flex:0 0 24px`. Para card concluido, nao criar botao e manter os demais elementos.

- [ ] **Passo 4: Atualizar cache-busting e CHANGELOG**

Em `jogo.html`, trocar `src/ui/quadroMissoes.js?v=20261130_board_v2` por `src/ui/quadroMissoes.js?v=20261130_board_v3`. Em `CHANGELOG.md`, adicionar entrada curta em `## [Nao Lancado]` descrevendo balao ampliado, cards simetricos com botao fixo, dungeon amarela, glifo da moeda e o novo teste.

- [ ] **Passo 5: Validar**

Run: `node tools/test_quadro_missoes_headless.cjs`
Expected: `TOTAL ... FALHOU 0`.

Run: script da suite `tools/test_*_headless.cjs` e `node tools/test_traps.js`
Expected: zero falhas nos dois.

- [ ] **Passo 6: Commit e push**

```bash
git add src/ui/quadroMissoes.js jogo.html CHANGELOG.md tools/test_quadro_missoes_headless.cjs docs/superpowers/specs/2026-11-30-board-balao-ampliado-design.md docs/superpowers/plans/2026-11-30-board-balao-ampliado.md
git diff --cached --name-only
git commit -m "style: Board simetrico com dungeon amarela e glifo da moeda"
git push origin main
```
