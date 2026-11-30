# Balao do Board ampliado e simetrico — desenho curto (2026-11-30)

## Intencao

O dono quer que o balao aberto pelo mural de missoes na casa fique maior e simetrico. A linha da dungeon deve aparecer em amarelo e a palavra "POKE" deve dar lugar ao glifo de dinheiro ja presente no projeto.

## Objetivos

- Ampliar o balao do Board dentro do lobby de 640x480, mantendo-o centralizado.
- Quatro cards de mesma largura, mesmo espacamento, retratos alinhados, titulo e botao FECHAR centralizados.
- Dungeon do card em amarelo, com a faixa de andares logo ao lado.
- Valor da recompensa precedido pelo PNG `assets/ui/font_glyphs/Icon_Dinheiro.png`, sem escrever PokeDollar ou POKE.
- Nenhuma mudanca nas regras de aceitar, concluir, resetar cards ou pagar recompensa.

## Nao objetivos

- Reformular o lobby, os outros menus ou a tela de resultado.
- Criar fonte nova ou usar o caractere privado `U+E024`; a fonte local nao o contem.
- Alterar `src/debug/dev.js` nem `src/ui/organizacaoEquipe.js`.
- Mudar textos de recompensa que nao sejam a moeda.

## Restricoes

- O balao e um `div` com estilo inline em `jogo.html`, dentro de `#tela-lobby` (640x480, `overflow:hidden`).
- Os cards sao montados por `src/ui/quadroMissoes.js`, tambem com estilo inline.
- O glifo e um PNG RGBA de 10x10 com fundo transparente; deve ser escalado com `image-rendering:pixelated`.
- Projeto exige PT-BR, sem emojis, cache-busting em JS tocado e validacao headless antes de publicar.

## Abordagens consideradas

1. **Balao unico ampliado, quatro cards em uma fileira**: painel de cerca de 560 px, cards de cerca de 124 px, retrato de 96 px. Mantem o padrao atual e a simetria horizontal. **Escolhida.**
2. **Grade 2x2**: cards maiores, mas quebra a leitura em fileira unica e deixa o balao mais alto.
3. **Cards empilhados verticalmente**: mais espaco para texto, porem menos simetrico em largura e mais distante do pedido.

## Desenho aprovado

```
            QUADRO DE MISSOES
   +---------+---------+---------+---------+
   | retrato | retrato | retrato | retrato |
   |  NOME   |  NOME   |  NOME   |  NOME   |
   | CAVE B1-B12  (amarelo)               |
   | [moeda] 100 | ORAN 1 | LEPA 1 | FAMA 2|
   | ACEITAR | ACEITAR | ACEITAR | ATIVA   |
   +---------+---------+---------+---------+
                  [ FECHAR ]
```

- Painel centralizado: largura ~560 px, left ~40 px, top ~40 px, padding ~12 px, borda azul existente.
- Cards: `flex:1 1 0`, mesma largura e mesma altura, gap ~10 px, retrato 96x96 centralizado, texto centralizado.
- Botao ACEITAR/CONCLUIR/ATIVA fixo na base de cada card, com `margin-top:auto` e altura igual; card concluido nao mostra botao, mas mantem a mesma altura.
- Dungeon: cor `#ffe6a8`, com a faixa `B...F-B...F` no mesmo destaque.
- Moeda: `<img>` do PNG do glifo, cerca de 16x16, antes do numero; o restante da recompensa continua em texto curto.
- Card concluido continua cinza; card ativo continua com borda clara.

## Decisoes do construtor

- Manter o estilo do balao em `jogo.html`, onde ele ja vive, e o estilo dos cards em `quadroMissoes.js`, para nao afetar outras telas.
- Quebrar a recompensa em duas linhas dentro do card se uma unica linha nao couber; o importante e manter os quatro cards identicos.
- Usar `image-rendering:pixelated` no glifo para ele nao ficar borrado quando ampliado.
