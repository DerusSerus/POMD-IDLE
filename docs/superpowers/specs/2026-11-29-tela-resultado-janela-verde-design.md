# Design: janela verde e icones na tela de resultado

Data: 2026-11-29
Status: aprovado para execucao pelo dono ("Sim, pode seguir (Recomendado)")

## Intencao

O dono pediu duas mudancas visuais na tela de resultado da dungeon:
colocar os icones dos itens obtidos e trocar o desenho atual por uma janela
com a borda verde igual a da bolsa.

## Metas

- A tela de resultado usa os mesmos sprites canonicos da bolsa:
  `assets/ui/pmdo/MenuBG.png` (fundo 9-patch translucido) e
  `assets/ui/pmdo/MenuBorder.png` (borda, estilo 0/flash 0 = verde classico).
- Se as imagens nao estiverem prontas, a janela cai no mesmo fallback da
  bolsa: fundo `rgba(32, 32, 32, 0.78)` e `strokeRect` verde `#2fa84f`.
- No rodape da aba EQUIPE, cada item obtido mostra o icone 16x16 ao lado do
  nome e da quantidade, carregado de `assets/itens/<sprite>.png`.
- Abas, teclado, clique, CONTINUAR e o retrato do lider continuam como estao.

## Nao metas

- Nao mudar o catalogo de itens, a tabela de ranks nem a regra de fama.
- Nao alterar o menu da bolsa; apenas reutilizar os mesmos assets e padroes.
- Nao atribuir itens a um Pokemon especifico.

## Restricoes descobertas

- `src/ui/menuBolsa.js:263-289` define `desenhar9Patch` (4 cantos, 4 arestas,
  centro; tile 8) e `desenharJanelaFallback` com a borda `#2fa84f`.
- `src/ui/menuBolsa.js:766-771` desenha a borda por cima de tudo, com
  `origemX = bordaEstilo * 24` e `origemY = bordaFlash * 24`; o padrao e 0/0.
- `src/ui/menuBolsa.js:83-91` carrega icones sob demanda com cache por sprite.
- `src/data/itensPmdo.js` traz `sprite` por id (ex.: `berry_oran` ->
  `Berry_Oran`, `berry_pecha` -> `Pecha_Berry`). O relatorio da tela traz
  `id`, `nome` e `qtd` — o sprite precisa ser resolvido pelo id.
- Os testes headless usam um mock de `Image` e um ctx com `drawImage` vazio;
  as novas verificacoes precisam instrumentar esses dois pontos.

## Abordagens consideradas

1. **Reusar os sprites da bolsa com fallback (escolhida).** Copia o desenho
   9-patch e o fallback para o canvas da tela de resultado, e carrega os
   icones de item pelo mesmo padrao da bolsa. Fica visualmente identico e
   funciona mesmo sem as sprites. Custo: um pouco mais de codigo de desenho.
2. **So trocar a cor da moldura.** Menos codigo, mas nao reproduz o fundo
   translucido nem a moldura origem; foi descartada porque o dono pediu
   ("que nem da bolsa") a janela da bolsa.

## Decisoes tomadas (minhas, nao do dono)

- Janela ocupa `x=16, y=16`, com 16px de margem em relacao ao canvas 640x480.
- Fundo 9-patch com `globalAlpha=0.78`, borda desenhada depois de todo o
  conteudo, exatamente como `MenuBase.Draw` na bolsa.
- Icones de 16x16, duas colunas de tres itens por linha no rodape da aba
  EQUIPE, com fallback de quadrado escuro quando a imagem nao carregar.
- Cache de imagens por sprite dentro da instancia da tela.

## Efeito nos arquivos

- `src/ui/telaResultadoDungeon.js`: 9-patch, fallback verde, icones.
- `tools/test_tela_resultado_paginas_headless.cjs` e
  `tools/test_tela_resultado_dungeon_headless.cjs`: mocks e assertions.
- `jogo.html` e `tools/test_integracao_resultado_dungeon_headless.cjs`:
  cache-busting `?v=20261129_r2_3_4_janela_verde`.
- `CHANGELOG.md`: registro da mudanca.

## Fora do escopo

- Grafico do Supply Analysis.
- Mudancas nas abas de Fama/EQUIPE ou nos dados do relatorio.
