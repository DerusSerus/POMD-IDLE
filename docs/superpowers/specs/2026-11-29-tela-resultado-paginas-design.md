# Design: tela de resultado da dungeon em paginas

Data: 2026-11-29
Status: aprovado para execucao pelo dono ("pode seguir")

## Intencao

A tela de resultado da dungeon hoje mostra tudo em uma unica pagina de canvas.
O dono pediu duas abas: uma para fama com barra de progresso de rank e outra
para os cards da equipe com a evolucao de EXP e os itens coletados.

## Metas

- Aba FAMA: fama anterior, fama ganha, rank antes/depois, ouro ganho e uma
  barra com quanto falta para o proximo rank.
- Aba EQUIPE: um card por Pokemon do time com nivel e EXP de entrada, nivel e
  EXP final, a diferenca, e os itens obtidos na dungeon no rodape.
- Navegacao entre abas por clique no topo e pelas teclas SetaEsquerda/
  SetaDireita; CONTINUAR/Enter/Escape continua fechando e voltando ao lobby.
- O retrato do lider e os cards laterais continuam visiveis durante a tela.

## Nao metas

- Nao alterar a regra canonica de fama: a concessao de +100 por conclusao
  continua sendo extensao local decidida pelo dono na fatia anterior.
- Nao atribuir itens a um Pokemon especifico: a lista e geral da dungeon.
- Nao implementar o grafico do Supply Analysis nesta fatia; a serie de turnos
  continua registrada para a fatia seguinte.
- Nao mudar o motor da dungeon nem a tabela de ranks.

## Restricoes descobertas

- `src/core/snapshotDungeon.js` captura apenas `window.player`. Para comparar
  a EXP de entrada de cada membro e preciso capturar tambem `window.listaAliados`.
- `window.expAcumulada(nivel, expAtual, fnNecessaria)` ja existe. O lider usa
  `calcularExpNecessaria(lv)` e os aliados usam
  `calcularExpNecessariaAliado(lv)`; cada membro precisa da sua funcao.
- `window.RANKS_PMDO[id]` traz `fameToNext` e `next`. A fama e acumulada e
  absoluta: `rankSystem.definirFama(101)` promove e preserva `fame === 101`
  (confirmado em `tools/test_ranks_headless.cjs`). Logo, falta
  `max(0, fameToNext - fame)` para o proximo rank; em `grandmaster`, sem
  proximo, a barra e exibida como completa e o texto diz MAXIMO.
- `src/ui/resumoEquipe.js` ja mostra como desenhar retratos em canvas proprio
  via `window.portraitRend.desenharRetrato(mini, membro)`, com fallback de
  letra inicial quando a folha de sprite nao esta pronta.

## Abordagens consideradas

1. **Duas abas, resumo distribuido (escolhida).** O dono pediu duas paginas.
   Ouro entra na aba de Fama; niveis entram nos cards da Equipe; a lista de
   itens vai no rodape da aba de Equipe. Nao ha terceira pagina de resumo.
   Custo: o titulo e o motivo continuam no cabecalho fixo, visiveis nas duas.
2. **Tres abas (Resumo, Fama, Equipe).** Preserva o layout atual intacto, mas
   contraria o pedido explicito de duas paginas e adiciona navegacao extra.
3. **Rolar uma pagina unica.** Menos codigo de navegacao, mas o dono pediu
   abas e a leitura dos cards ficaria mais longa.

## Decisoes tomadas (minhas, nao do dono)

- Navegacao: duas abas clicaveis no topo, mais SetaEsquerda/SetaDireita.
  Continuo usando os listeners com `capture: true` e o mesmo botao CONTINUAR.
- Ordem das abas: FAMA primeiro, EQUIPE segundo.
- Itens: lista geral no rodape da aba EQUIPE, com nome e quantidade, mantendo
  a captura de entrada + registro de cada coleta ja implementada.
- Cards: ate quatro membros (lider + tres aliados), com retrato de 48x48,
  nome, nivel antes/depois e EXP antes/final/delta.
- Minimapa: o pedido anterior ("resetar o mini mapa quando termina a dungeon")
  sera atendido chamando `window.minimap?.reiniciar?.()` em `sairDaDungeon`.
  Isso limpa a nevoa e recalibra as dimensoes, sem esconder o painel: o
  comportamento de "reiniciar" no projeto ja e esse, usado na entrada e na
  troca de andar. Nao ha nova regra canonica aqui.

## Efeito nos arquivos

- `src/core/snapshotDungeon.js`: captura da equipe e montagem de
  `relatorio.equipe`.
- `src/ui/telaResultadoDungeon.js`: abas, barra de fama e cards da equipe.
- `jogo.html`: chamada ao minimapa na saida (e cache-busting se um JS tocado
  mudar).
- `CHANGELOG.md`: registro das duas mudancas.
- Testes headless correspondentes, com RED/GREEN por tarefa.

## Fora do escopo desta fatia

- Grafico de gasto e EXP por turno (Supply Analysis).
- Atribuicao de itens por Pokemon.
- Mudanca na concessao de fama ou na tabela de ranks.
