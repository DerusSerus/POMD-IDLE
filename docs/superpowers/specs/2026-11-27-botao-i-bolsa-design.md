# Prototipo: bolsa sob demanda e botao I

## Intencao

Tirar a bolsa do canto inferior direito da cena de dungeon e fazer ela aparecer somente quando o jogador acionar o I, como no jogo real. O prototipo continua descartavel e fora do motor.

## O que o jogo real faz (recon)

- `src/input/controles.js:196-203` e `:278-282`: a tecla I alterna a bolsa (abre/fecha).
- `src/input/controles.js:205-215`: ESC fecha a bolsa ou volta do submenu de acoes/destinatario.
- `src/input/controles.js:274-276`: com a bolsa aberta, ataque, espera e escada ficam bloqueados.
- `src/ui/menuBolsa.js:461-465`: a janela e centralizada no canvas, com cerca de 384 px de largura e 330 px de altura.

## Abordagens

- A (escolhida): botao `I - BOLSA` clicavel no topo da cena, mais teclas I e ESC. Janela centralizada sobre o mapa; o botao passa a `FECHAR` com a bolsa aberta. Cobre mouse e teclado.
- B: apenas a tecla I, sem botao visivel. Mais fiel, porem quem so clica nao descobre como abrir. Descartada porque o prototipo e para clicar.

## Design

- Estado novo: `bolsaAberta` (comeca `false`). `renderBolsa()` esconde/mostra o painel; o botao `#btnBolsa` mostra `I - BOLSA` ou `FECHAR` conforme o estado.
- A bolsa deixa de ser um painel fixo no canto e passa a ser uma janela centralizada sobre o mapa, com dimensao proxima a do menu real. O mapa permanece visivel ao redor.
- Clique no botao ou tecla I alterna `bolsaAberta`; ESC fecha. Enquanto aberta, cliques em membros, teia e golpes sao ignorados e registram nada no log.
- Clique em um item da bolsa troca a janela para a lista de destinatarios (como o submenu `Dar` do jogo). O clique no destinatario equipa e fecha a bolsa, como hoje. ESC nesse submenu volta para a lista de itens.
- Correcao do achado menor da revisao final: `equipar(indice, id)` passa a recusar itens com quantidade `<= 0`, registrando bloqueio no log. Isso impede que `held_black_belt` (x0, ja equipado no Cyndaquil) seja equipado em segundo membro e que a bolsa mostre x-1.
- Orbe Purificador ja consome a quantidade via `orbeUsado`; continua funcionando com a nova janela.

## Nao objetivos

- Nao alterar `src/`, nem o motor, nem as regras canonicas de held ja validadas.
- Nao reproduzir sprites reais do menu; a janela e simplified em HTML/CSS.

## Restricoes

- Mesmo arquivo: `prototipo-held-equipar.html` no worktree, copiado para `F:\\POMD IDLE\\prototipo-held-equipar.html`.
- Texto em pt-BR, sem emojis, sem simbolos decorativos Unicode.
- TDD no navegador (RED antes do GREEN), `git diff --check`, suites headless existentes e sem erros de console.

## Pendente para o implementador

- Nenhuma decisao de produto em aberto. Ajustes visuais locais nao exigem nova aprovacao.
