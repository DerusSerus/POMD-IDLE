# Botao ENTRAR NA CIDADE como botao DOM do lobby

## Intencao

Substituir o retangulo desenhado no canvas por um botao DOM com a mesma classe
e o mesmo estilo de `GERENCIAR` e `ABRIR MAPAS`, colocado ao lado de
`ABRIR MAPAS` na base da sala. O dono pediu explicitamente a opcao 1 em
28/11/2026.

## Objetivos

- O botao `ENTRAR NA CIDADE` usa `class="btn-poke"` e o estilo ja aplicado a
  `#lobby-acoes .btn-poke` (fonte 8px, padding 10px 14px).
- Ele fica dentro de `#lobby-acoes`, antes do botao `ABRIR MAPAS`.
- O clique passa a ser do botao DOM; o desenho e a area de clique antigos no
  canvas (`208,232,224,44`) sao removidos.
- O botao aparece somente no modo equipe, como `GERENCIAR`: some quando a
  cidade, a Area Luminosa, o menu do bau ou os mapas estao ativos.

## Nao objetivos

- Nao alterar regras, janelas, precos ou recompensas da cidade.
- Nao mudar a posicao de `GERENCIAR` nem de `ABRIR MAPAS`.
- Nao criar outro canvas nem iframe.

## Restricoes

- A cidade continua sendo um modo de `LobbyCena` no mesmo canvas.
- `#tela-lobby` continua visivel quando a cidade e desenhada; por isso a
  visibilidade do novo botao precisa ser acoplada ao modo da cena, e nao so
  ao `style.display` do container.
- Cache-busting de `jogo.html`, `lobby.js` e do teste headless deve ser
  atualizado para a nova versao.

## Abordagens consideradas

1. **Botao DOM em `#lobby-acoes` (escolhida)**: reaproveita o estilo e o
   posicionamento flex dos botoes existentes. Um unico caminho de clique e
   visibilidade; exige atualizar os testes que hoje clicam no canvas.
2. Botao DOM sobreposto em `208,232,224,44`: preserva a posicao do prototipo,
   mas cria uma excecao de posicionamento e mantem um botao "solto" no meio
   da sala.
3. Apenas redesenhar o retangulo no canvas: nao e um botao de verdade e deixa
   a logica de clique duplicada.

A opcao 1 foi escolhida por ser a que mais se aproxima do pedido e do padrao
ja usado no lobby.

## Decisoes de implementacao

- Em `jogo.html`: incluir
  `<button id="btn-entrar-cidade" class="btn-poke" onclick="window.lobbyCena?.entrarCidade?.()">ENTRAR NA CIDADE</button>`
  dentro de `#lobby-acoes`, antes de `ABRIR MAPAS`.
- Em `src/ui/lobby.js`: remover `_desenharBotaoCidade()` e o bloco de clique
  em `208,232,224,44`; estender o controle de visibilidade para cobrir
  `btn-gerenciador-mesa` e `lobby-acoes` conforme o modo.
- Nos testes headless: trocar a assercao de texto no canvas e o clique em
  `(320,254)` pelo clique no botao DOM.
- Cache-busting: `?v=20261128_cidade_botao_dom` para `lobby.js`.

## Escopo restante

Implementar com RED antes do GREEN, atualizar o CHANGELOG, validar no
navegador, commitar e fazer push somente com autorizacao explicita.
