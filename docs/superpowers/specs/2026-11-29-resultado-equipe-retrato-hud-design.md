# Aba EQUIPE da tela de resultado - retrato HUD e linhas enxutas

Data: 2026-11-29

## Intencao

O dono quer que os cards da aba EQUIPE da tela `DUNGEON CONCLUIDA` mostrem o retrato canonico de cada Pokemon (pasta `SpriteCollab/portrait`), com o fundo amarelo da HUD, em vez da sprite Idle recortada. Tambem quer menos texto: nivel so quando ha progresso, uma unica linha de EXP e nada de `SUPPLY ANALYSIS - EM PREPARACAO`. Os nomes dos Pokemon devem usar a mesma fonte do retrato da esquerda (`Press Start 2P`).

## O que foi constatado

- `src/ui/telaResultadoDungeon.js:324-331` desenha hoje `NIVEL: antes -> depois`, `EXP ANTES`, `EXP FINAL` e `EXP: +sinal`.
- `src/ui/telaResultadoDungeon.js:354-355` desenha o retangulo e o texto `SUPPLY ANALYSIS - EM PREPARACAO`.
- `src/ui/telaResultadoDungeon.js:41-45` usa `Consolas, monospace`; o HUD do lobby usa `Press Start 2P` (`src/ui/PortraitRend.js:100,108`).
- Existe retrato canonico em `SpriteCollab/portrait/<dex 4 digitos>/Normal.png`, 40x40 opaco, o mesmo padrao ja usado por `src/ui/cidadeModo.js:107-129`, `src/ui/gerenciadorAliados.js:279-313` e `src/ui/seletorMapas.js:333-358`. Onix e `0095/Normal.png`.
- `window.animDataLoader.obterCaminho(nome)` resolve o Pokemon para `SpriteCollab/sprite/<dex>`; o dex e extraido pelo regex `/(\\d{4,})$/`, igual ao codigo existente.
- `PortraitRend` nao serve: ele recorta a folha Idle em canvas 44x52 e nao le a pasta de retratos.
- A fonte `Press Start 2P` esta carregada no navegador (`document.fonts.check` retornou verdadeiro).
- `sinal(0)` ja devolve `0`, entao `EXP: +0` so depende de remover as duas linhas antigas.

## Objetivos

- Substituir o recorte da folha Idle pelo retrato `SpriteCollab/portrait/<dex>/Normal.png`, desenhado em 40x40 dentro do card de 48x48.
- Desenhar fundo amarelo de HUD (gradiente `#ffebaa` a `#ffb84d`) com moldura clara ao redor do retrato, mantendo o visual do retrato da esquerda.
- Mostrar `NIVEL: antes` em todos os cards e acrescentar ` -> depois` somente quando `nivelDepois > nivelAntes`; corrigido em R2 3.8 apos o dono pedir que o nivel continuasse visivel sem progresso.
- Mostrar somente `EXP: +<delta>` (com `+0` quando o delta e zero).
- Remover o retangulo e o texto de `SUPPLY ANALYSIS - EM PREPARACAO`.
- Usar `Press Start 2P` no nome do Pokemon do card.

## Nao objetivos

- Nao alterar o snapshot, o `AnimDataLoader`, as folhas Idle, o `PortraitRend`, o HUD do lobby, a cidade ou a organizacao de equipe.
- Nao alterar a logica de niveis, EXP, itens, rank ou navegacao da tela.
- Nao alterar o limite de quatro membros.

## Restricoes

- O dex deve vir de `window.animDataLoader.obterCaminho(nome)`, com fallback para `window.__animDataLoader`, sem inventar tabela de nomes.
- Sem dex ou sem imagem pronta, manter o cartao de texto com a inicial, como hoje.
- O retrato e 40x40 e nao deve ser esticado; o fundo amarelo fica visivel como borda ao redor dele.
- A fonte do nome deve ser a mesma do HUD: `'Press Start 2P', monospace`.
- Testes headless devem conferir o caminho da imagem, o tamanho 40x40, a ausencia das linhas removidas e a fonte do nome.

## Abordagens consideradas

1. **Retrato canonico da pasta (escolhida)** - usa a imagem pronta de 40x40, cabe inteira inclusive no Onix e da o fundo amarelo pedido. Custo: nova logica de carregamento de imagem no modulo da tela de resultado.
2. **PortraitRend com escala** - manteria o recorte da folha Idle com moldura amarela, mas o dono pediu explicitamente o retrato da pasta, nao a sprite.
3. **Retrato sem fundo amarelo** - contraria o pedido da HUD amarela.

## Como sera implementado

- Em `src/ui/telaResultadoDungeon.js`, trocar `desenharRetrato` por uma versao que recebe o nome do membro, resolve o dex e desenha `SpriteCollab/portrait/<dex>/Normal.png` em 40x40 sobre fundo amarelo com moldura.
- Manter um cache local de imagens por dex (`Map`), com `onload`/`onerror` para redesenhar quando a imagem chegar.
- Ajustar `_desenharEquipe`: nome com `Press Start 2P`, linha de nivel condicional, unica linha de EXP, remocao do rodapé.
- Teste RED/GREEN em `tools/test_tela_resultado_paginas_headless.cjs`; atualizar cache-busting, integracao e CHANGELOG; suite completa e validacao em `http://127.0.0.1:8001/jogo.html`.
