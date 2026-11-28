# Plano: nomes legíveis e borda da bolsa/moves na cidade

## Contexto

Spec aprovada: `docs/superpowers/specs/2026-11-28-nomes-itens-bordas-cidade-design.md`.
A cena da cidade (`src/ui/cidadeModo.js`) desenha IDs crus de itens nas janelas e
retângulos sem borda nas quatro faixas e nas molduras. O dono pediu nomes
corretos e a mesma borda da bolsa e dos moves.

## Task 1 - RED: nomes e borda nos testes headless

Arquivo: `tools/test_cidade_modo_headless.cjs`.

1. Na linha 38, troque o stub de `window.ITENS_PMDO` para incluir nomes:
   `Object.fromEntries(idsLoja.map(id => [id, { sprite: id, nomePt: 'Nome ' + id }]))`.
   Isso simula o catálogo real sem depender de `menuBolsa.js`.
2. No ctx falso (linha 69), acrescente espiões:
   - `strokeRect(x, y, w, h) { bordas.push({ tipo: 'stroke', x, y, w, h, cor: ctx.strokeStyle, largura: ctx.lineWidth }); }`
   - `drawImage` atual continua registrando em `imagens`; para borda 9-patch,
     o testo verificará as chamadas via spy de `desenhar9Patch` (item 4).
   - declare `let bordas = []` ao lado de `textos`/`imagens` e limpe em `limpar()`.
3. Acrescente asserções de nome (devem falhar antes da implementacao):
   - abrir a janela `itens` (clique em `94,140`) e verificar que aparece
     `Nome food_apple` e que **nao** aparece texto igual a `food_apple x1 50`;
   - na aba `sell`, com `estado.bolsa` contendo um item, verificar o mesmo;
   - na janela `troca`, verificar que o requisito mostra `Nome ...` em vez do ID;
   - na janela `avaliacao`, verificar que o rótulo da caixa mostra `Nome ...`;
   - na Area Luminosa, verificar que o requisito de item aparece como `Nome evo_harmony_scarf`.
4. Acrescente asserções de borda (devem falhar antes da implementacao):
   - com `window.menuBolsa` ausente e `ctx.strokeRect` presente, desenhar a cidade
     e verificar 4 chamadas `stroke` nas faixas `(24,112,280,72)`,
     `(336,112,280,72)`, `(24,192,280,72)`, `(336,192,280,72)` com
     `cor === '#2fa84f'` e `largura === 2`, mais 1 chamada na janela
     `(112,72,416,336)` ao abrir qualquer janela;
   - injetar `window.menuBolsa = { bordaEstilo: 2, bordaFlash: 1,
     tamanhoTileUI: 8, img: { borda: { src: 'MenuBorder.png' } },
     desenhar9Patch(ctx, img, x, y, w, h, ox, oy) { chamadas.push({x,y,w,h,ox,oy}); } }`;
     redesenhar e verificar que as 4 faixas e a janela chamaram o 9-patch com
     `ox === 48` (`2*24`) e `oy === 24` (`1*24`), e que `img === window.menuBolsa.img.borda`.
     Remover o stub de `menuBolsa` depois.
5. Rodar `node tools/test_cidade_modo_headless.cjs` e registrar a contagem
   exata de falhas antes de qualquer alteracao no codigo de producao.

## Task 2 - GREEN: helper de nome em `cidadeModo.js`

1. Dentro de `criar()`, ao lado de `ponte()`, adicionar:

   ```js
   function nomeItem(id) {
     const texto = String(id || '');
     if (typeof window !== 'undefined' && typeof window.obterNomeItemPorIdioma === 'function') {
       const nome = window.obterNomeItemPorIdioma(texto);
       if (nome) return nome;
     }
     const ficha = typeof window !== 'undefined' && window.ITENS_PMDO
       ? window.ITENS_PMDO[texto] : null;
     return (ficha && (ficha.nomePt || ficha.nomeEn)) || texto;
   }
   ```

   Nao exportar nada: modulo continua com a mesma API.
2. Substituir apenas os textos que representam itens:
   - linha 93: `nomeItem(linha.id) + ' x' ...`;
   - linha 110: `nomeItem(id) + ' x' ...`;
   - linha 176: `nomeItem(id)`;
   - linha 177: `troca.req.map(nomeItem).join(' + ') + '  custo ' + troca.custo`;
   - linha 197: `nomeItem(caixa.id)`;
   - linha 258: `nomeItem(req.item) + ' -> ' + req.destino`.
3. Nao alterar ids usados em cliques, chaves de `bolsa`, estoque ou regras.

## Task 3 - GREEN: borda 9-patch em `cidadeModo.js`

1. Adicionar, ao lado de `area()`:

   ```js
   function aplicarBorda(x, y, w, h) {
     const fonte = typeof window !== 'undefined'
       ? (window.menuBolsa || window.menuHabilidades || window.menuBau) : null;
     const imagem = fonte && fonte.img && fonte.img.borda;
     if (imagem && imagem.complete !== false && typeof fonte.desenhar9Patch === 'function') {
       const estilo = Math.max(0, Math.min(4, Math.trunc(Number(fonte.bordaEstilo) || 0)));
       const flash = Math.max(0, Math.min(2, Math.trunc(Number(fonte.bordaFlash) || 0)));
       fonte.desenhar9Patch(ctx, imagem, x, y, w, h, estilo * 24, flash * 24);
       return;
     }
     if (typeof ctx.strokeRect === 'function') {
       ctx.strokeStyle = '#2fa84f';
       ctx.lineWidth = 2;
       ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
     }
   }
   ```

   `imagem.complete !== false` aceita o stub sem `complete` (teste headless).
2. Chamar `aplicarBorda` em `molduraJanela()`, depois dos dois `retangulo`
   (linhas 62-63), com `(112,72,416,336)`.
3. Chamar `aplicarBorda(v.x, v.y, 280, 72)` no loop de `desenharCidade()`
   (linhas 219-224), depois do `texto(v.nome, ...)`.
4. Nao mudar areas de clique: a borda e desenhada, nao redimensiona nada.
5. Rodar o teste da Task 1 ate GREEN.

## Task 4 - Cache-busting

1. Em `jogo.html`, trocar `src/ui/cidadeModo.js?v=20261128_cidade_jogo` por
   `src/ui/cidadeModo.js?v=20261128_nomes_bordas`.
2. Em `tools/test_cidade_lobby_headless.cjs` linha 154, atualizar a string
   esperada para o mesmo valor.
3. Rodar o teste; antes da alteração ele deve falhar (RED local).

## Task 5 - Registro e validacao

1. Adicionar secao no topo de `CHANGELOG.md` sob `[Nao Lancado]` descrevendo
   nomes legiveis, borda 9-patch da bolsa/moves, cache-busting e testes.
2. Rodar a suite completa de testes headless usada na rodada anterior
   (35 arquivos / 173 asserções, mais as novas) e anotar o total final.
3. Rodar `node --check` nos arquivos JS alterados e `git diff --check`.
4. Abrir `jogo.html` no navegador com `ignoreCache`, entrar na cidade, abrir as
   quatro janelas e conferir: nomes legiveis, borda visivel nas faixas e janelas,
   zero erros de console. Capturas se necessario.
5. `git status`, `git diff` e `git add` nominal dos arquivos desta rodada;
   commits em pt-BR. Push somente com autorizacao explicita do dono.

## Fim

Criterio de pronto: testes verdes, `node --check` e `git diff --check` limpos,
validacao no navegador relatada e commit nominal feito. Nenhuma alteracao em
`src/world/shopSystem.js`, `kecleonCidade.js` (codigo) ou regras de evolucao.
