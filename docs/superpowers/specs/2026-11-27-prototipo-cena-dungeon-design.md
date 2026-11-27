# Prototipo de cena de dungeon com bolsa e slot de held

## Intencao

Substituir a vitrine isolada de held por uma cena que simula parte do jogo dentro de uma dungeon. O primeiro fluxo e o pedido do dono do jogo: abrir a bolsa, escolher um held, escolher qual dos 4 membros do time recebe e ver o item no slot.

## Objetivos

- Cena unica: time com 4 portraits simplificados a esquerda, mapa de dungeon ao centro (tiles de 24 px), bolsa sobreposta ao mapa.
- abrir bolsa -> clicar item -> aparecem os 4 membros como destinatarios -> clicar membro -> item entra no `held` dele.
- Held preso (`cursed`) bloqueia a substituicao com mensagem. Orbe Purificador na bolsa limpa o Cursed do time (CleanseTeamEvent) e nao e um botao separado.
- Manter as regras ja validadas: MoveLock so registra apos o primeiro golpe usado; TEIA gruda o item do membro selecionado; locks e velocidade pertencem ao portador.

## Nao objetivos

- Integrar ao motor do jogo, reproduzir sprites reais ou implementar economia/aquisicao de itens.
- Refazer os testes headless do backend: a mudanca e apenas no HTML descartavel.

## Restricoes

- Arquivo: `prototipo-held-equipar.html` no worktree, com copia sincronizada em `F:\POMD IDLE\prototipo-held-equipar.html`.
- Sem emojis; texto em pt-BR; sem mudanca em `src/`.
- Validacao com TDD no navegador (RED antes do GREEN), `git diff --check` e suites headless existentes.

## Abordagens

- A (escolhida): refazer como cena de dungeon com bolsa sobreposta e selecao explicita de destinatario. Trade-off: mais trabalho de HTML/CSS, mas responde ao caso real que o dono do jogo descreveu.
- B: manter os paineis de laboratorio e acrescentar a bolsa. Trade-off: mais barato, porem continua parecendo ferramenta, nao jogo.

## Detalhes da cena

- Esquerda: 4 linhas com sigla, nome e slot HELD (com `[PRESO]` quando cursed). Clicar seleciona o membro.
- Centro: canvas com grade simples de piso/parede, um heroi e um inimigo; uma armadilha de teia clicavel aplica SEIA/Cursed ao membro selecionado.
- Bolsa: itens com quantidade; itens de escolha, black belt etc. Clicar item aberto mostra a lista de destinatarios; clicar destinatario equipa. Orbe Purificador tem fluxo de uso proprio.
- Rodape compacto: golpes do membro selecionado (clicaveis para registrar MoveLock) e registro das acoes.

## Pendente para o implementador

- Nenhuma decisao de produto em aberto; ajustes visuais sao locais e nao precisam de nova aprovacao.
