# Plano de Implementacao das Recompensas Empilhadas do Board

> **Para agentes:** SUB-SKILL OBRIGATORIO: Use superpowers:subagent-driven-development (recomendado) ou superpowers:executing-plans para implementar este plano tarefa por tarefa. Os passos usam caixas de selecao (`- [ ]`).

**Objetivo:** Remover a faixa de andares do card, empilhar as recompensas com os icones dos itens, manter tudo dentro do card e fazer o ESC fechar o balao do Board.

**Arquitetura:** O balao e um `div` estilizado em `jogo.html`; os cards e as recompensas sao montados por `src/ui/quadroMissoes.js`. O ESC sera tratado no proprio modulo, com listener de captura em `window`, para ter prioridade sobre o menu de pausa. Nenhuma regra de missoes e alterada.

**Stack tecnologica:** HTML/CSS inline, JavaScript ES6 IIFE, Node headless com DOM falso, PowerShell/git no Windows.

**Spec:** `docs/superpowers/specs/2026-11-30-board-balao-ampliado-design.md`

## Restricoes globais

- Projeto ativo `F:\POMD IDLE\`; dono testa em `http://127.0.0.1:8001/jogo.html` com Ctrl-F5.
- Nao editar `src/debug/dev.js` nem `src/ui/organizacaoEquipe.js`.
- TDD: teste falhando antes de cada mudanca de producao.
- Cache-busting de `quadroMissoes.js` passa a `?v=20261130_board_v4` na Task 1 e permanece assim nas demais; o dono valida o conjunto ao final.
- Rodar `node tools/test_quadro_missoes_headless.cjs`, toda a suite `tools/test_*_headless.cjs` e `node tools/test_traps.js` antes de publicar.
- `git diff --cached --name-only` antes de cada commit; `CHANGELOG.md` atualizado.
- Texto em PT-BR, sem emojis; antes de encerrar, perguntar se o dono consegue testar no navegador.

## Foco de revisao

- Nome de dungeon longo nao pode estourar o card: cada linha limita a largura e quebra/recorta o texto.
- Card concluido nao pode mostrar dungeon amarela nem botao, mas mantem a mesma altura.
- Recompensa com quatro linhas nao pode passar do botao fixo na base do card.
- ESC com o Board aberto fecha o Board e nao abre o menu de pausa; ESC com o Board fechado nao altera outros menus.
- Ícones devem apontar para arquivos existentes e nao podem transformar a recompensa em uma linha unica com separadores.

---

### Task 1: Dungeon sem faixa de andares e card entregue cinza

**Arquivos:**
- Modify: `src/ui/quadroMissoes.js` (montagem do `destino`)
- Modify: `jogo.html` (cache-busting para `?v=20261130_board_v4`)
- Modify: `CHANGELOG.md`
- Test: `tools/test_quadro_missoes_headless.cjs`

**Interfaces:**
- Consumes: `card.zonaNome`, `card.andarInicio`, `card.andarFim`, `card.concluido` e o estilo do card da spec anterior.
- Produces: elemento de dungeon sem faixa de andares, sem cor amarela em card concluido.

- [ ] **Passo 1: escrever os testes que falham**

Em `tools/test_quadro_missoes_headless.cjs`, trocar a asserção que exige `B1F-B3F` por:

```js
check(textos.includes('ZONA A') && !textos.includes('B1F') && !textos.includes('B3F'),
    'o card mostra so o nome da dungeon, sem faixa de andares');
```

Manter o teste `a dungeon do card entregue nao fica amarela` escrito na revisao anterior. Trocar a asserção de cache-busting para `?v=20261130_board_v4`.

- [ ] **Passo 2: rodar e confirmar RED**

Run: `node tools/test_quadro_missoes_headless.cjs`
Expected: falham `o card mostra so o nome da dungeon`, `a dungeon do card entregue nao fica amarela` e `o cache-busting do quadro foi atualizado`.

- [ ] **Passo 3: alterar o destino e o cache-busting**

Em `src/ui/quadroMissoes.js`, montar `destino.textContent` somente com `String(card.zonaNome || 'Jornada').toUpperCase()` e usar `destino.style.cssText = (concluido ? '' : 'color:#ffe6a8;') + 'margin:4px 0;'`. Em `jogo.html`, trocar `quadroMissoes.js?v=20261130_board_v3` por `?v=20261130_board_v4`.

- [ ] **Passo 4: rodar e confirmar GREEN**

Run: `node tools/test_quadro_missoes_headless.cjs`
Expected: `TOTAL ... FALHOU 0`.

- [ ] **Passo 5: commit**

```bash
git add src/ui/quadroMissoes.js jogo.html tools/test_quadro_missoes_headless.cjs CHANGELOG.md
git commit -m "style: dungeon sem faixa de andares e card entregue cinza"
```

### Task 2: Recompensas empilhadas com icones e contencao

**Arquivos:**
- Modify: `src/ui/quadroMissoes.js` (montagem do `pagamento` e do botao)
- Test: `tools/test_quadro_missoes_headless.cjs`

**Interfaces:**
- Consumes: `window.missoes.recompensa(card)` com `{ poke, oran, leppa, fama }`.
- Produces: `pagamento.children` com quatro `div`, cada um com `style.cssText` contendo `max-width:100%;box-sizing:border-box;overflow:hidden`, e icones `<img>` para moeda, Oran e Lepa.

- [ ] **Passo 1: escrever os testes que falham**

Trocar a asserção `a recompensa mantem os valores sem escrever POKE` por:

```js
const linhas = pagamento.children;
check(linhas.length === 4 && linhas.every(l => l.tagName === 'DIV'
    && (l.style.cssText || '').includes('max-width:100%')
    && (l.style.cssText || '').includes('box-sizing:border-box')
    && (l.style.cssText || '').includes('overflow:hidden')),
    'as quatro recompensas ficam em linhas separadas e contidas');
check(!textoPagamento.includes('|') && !textoPagamento.includes('POKE')
    && linhas[0].textContent.includes('200')
    && linhas[1].textContent.includes('1 ORAN')
    && linhas[2].textContent.includes('1 LEPA')
    && linhas[3].textContent.includes('20 FAMA'),
    'cada recompensa mostra nome e quantidade sem separadores');
check(linhas.slice(0, 3).every(l => {
    const icone = l.children.find(c => c.tagName === 'IMG');
    return !!icone && (icone.style.cssText || '').includes('image-rendering:pixelated');
}), 'moeda, Oran e Lepa mostram o icone pixelado');
check(linhas[1].children.some(c => c.tagName === 'IMG'
    && c.src === 'assets/itens/Oran_Berry.png')
    && linhas[2].children.some(c => c.tagName === 'IMG'
    && c.src === 'assets/itens/Leppa_Berry.png'),
    'os icones dos itens usam os sprites do projeto');
```

Acrescentar ao teste do botao:

```js
check(cssBotao.includes('padding:0 4px') && cssBotao.includes('line-height:16px'),
    'o botao nao aumenta de altura por causa do padding global');
```

- [ ] **Passo 2: rodar e confirmar RED**

Run: `node tools/test_quadro_missoes_headless.cjs`
Expected: falham as quatro asserções novas de recompensa e a do botao.

- [ ] **Passo 3: montar as linhas de recompensa**

Em `src/ui/quadroMissoes.js`, dentro de `_renderizar()`, trocar o `pagamento` por um `div` com quatro filhos `div`. Cada linha recebe `style.cssText` com `display:flex;align-items:center;max-width:100%;box-sizing:border-box;overflow:hidden;margin:2px 0;`. A primeira linha usa `<img>` de `assets/ui/font_glyphs/Icon_Dinheiro.png` e um `span` com `String(Number(recompensa.poke))`; a segunda usa `assets/itens/Oran_Berry.png` e `1 ORAN`; a terceira usa `assets/itens/Leppa_Berry.png` e `1 LEPA`; a quarta nao tem imagem e mostra `+` + `Number(recompensa.fama)` + ` FAMA`. Todos os `<img>` usam `width:16px;height:16px;image-rendering:pixelated;flex:0 0 16px;margin-right:4px` e os textos usam `overflow:hidden;text-overflow:ellipsis`. Incluir `padding:0 4px;line-height:16px` no `cssText` do botao.

- [ ] **Passo 4: rodar e confirmar GREEN**

Run: `node tools/test_quadro_missoes_headless.cjs`
Expected: `TOTAL ... FALHOU 0`.

- [ ] **Passo 5: commit**

```bash
git add src/ui/quadroMissoes.js tools/test_quadro_missoes_headless.cjs CHANGELOG.md
git commit -m "style: recompensas empilhadas com icones no Board"
```

### Task 3: ESC fecha o balao do Board

**Arquivos:**
- Modify: `src/ui/quadroMissoes.js` (`inicializar()` e novo metodo `_aoTeclado`)
- Test: `tools/test_quadro_missoes_headless.cjs`

**Interfaces:**
- Consumes: `document.getElementById('quadro-missoes')` e `this.fechar()`.
- Produces: listener de `keydown` registrado em `window` com captura `true`; quando o balao esta aberto, ESC chama `fechar()`, `preventDefault()` e `stopPropagation()`.

- [ ] **Passo 1: escrever os testes que falham**

No DOM falso de `tools/test_quadro_missoes_headless.cjs`, guardar os listeners de `window.addEventListener` num objeto e expor um disparador `teclar(chave)`. Acrescentar:

```js
q.abrir();
let preventDefault = 0;
let stopPropagation = 0;
teclar('Escape', { preventDefault: () => preventDefault++, stopPropagation: () => stopPropagation++ });
check(elementos['quadro-missoes'].style.display === 'none',
    'ESC fecha o balao do Board');
check(preventDefault === 1 && stopPropagation === 1,
    'ESC consome o evento e nao abre o menu de pausa');
teclar('Escape', { preventDefault: () => preventDefault++, stopPropagation: () => stopPropagation++ });
check(preventDefault === 1 && stopPropagation === 1,
    'ESC com o balao fechado nao interfere em outros menus');
```

- [ ] **Passo 2: rodar e confirmar RED**

Run: `node tools/test_quadro_missoes_headless.cjs`
Expected: falham as tres asserções do ESC.

- [ ] **Passo 3: registrar o listener de teclado**

Em `src/ui/quadroMissoes.js`, dentro do bloco `if (botao && !this.iniciado)`, registrar `window.addEventListener('keydown', evento => this._aoTeclado(evento), true)`. Implementar `_aoTeclado(evento)` que retorna cedo se `evento.key !== 'Escape'` ou se `quadro.style.display === 'none'`; caso contrario chama `evento.preventDefault()`, `evento.stopPropagation()` e `this.fechar()`.

- [ ] **Passo 4: rodar e confirmar GREEN**

Run: `node tools/test_quadro_missoes_headless.cjs`
Expected: `TOTAL ... FALHOU 0`.

- [ ] **Passo 5: validar e publicar**

Run: suite `tools/test_*_headless.cjs` e `node tools/test_traps.js`; expected zero falhas. Depois:

```bash
git add src/ui/quadroMissoes.js tools/test_quadro_missoes_headless.cjs CHANGELOG.md docs/superpowers/specs/2026-11-30-board-balao-ampliado-design.md docs/superpowers/plans/2026-11-30-board-recompensas-empilhadas.md
git diff --cached --name-only
git commit -m "feat: ESC fecha o Board e recompensas com icones"
git push origin main
```
