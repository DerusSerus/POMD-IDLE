# Fundo da Area Luminosa com o ground do Luminous Spring

## Intencao

Trocar o fundo da Area Luminosa (hoje um 9-patch do MenuBG) pelo ground canonico que a area representa, `luminous_spring.rsground`, reaproveitando o PNG que o prototipo descartavel `prototipo-guild-hut-mapa.html` ja renderizou a partir dos tiles do PMDO v0.8.12. O objetivo e fidelidade visual ao mapa da fonte, mantendo a interface de evolucao legivel.

## Goals

- Fundo da Area Luminosa passa a ser o `luminous_spring` (25x25 tiles de 24 px, 600x600 px).
- O PNG de origem vira um arquivo de asset versionavel, sem depender do HTML do prototipo em runtime.
- Enquadramento proporcional, sem distorcer os tiles, com véu escuro leve para preservar o contraste dos cards e botoes.
- MenuBG continua como fallback se a imagem do ground nao carregar.

## Nao-goals / anti-goals

- Nao mexer nas regras de evolucao, nos cards, nas regioes de clique nem no gerenciador de aliados.
- Nao alterar a cidade, os balcoes nem o lobby.
- Nao distorcer nem reamostrar os tiles a ponto de perder o desenho canonico do ground.
- Nao transformar o prototipo descartavel em parte do jogo.

## Constraints

- A area e desenhada por `desenharArea()` em `src/ui/cidadeModo.js`, usando o mesmo canvas do lobby.
- A faixa do fundo e `(x=0, y=64, w=640, h=344)`; o titulo fica em `y=40` e o botao VOLTAR A CIDADE em `y=424`.
- O prototipo guarda dois mapas em base64; o da area e o segundo, `luminous_spring.rsground`, com duas camadas na mesma ordem do arquivo.
- O jogo ja usa `new Image()` com `onload -> desenhar()` para retratos e para o MenuBG; a integracao deve seguir esse padrao.
- Mudancas em `src/ui/cidadeModo.js` exigem atualizar o cache-busting em `jogo.html` e nos testes headless que conferem a tag.

## Approaches

1. **Recorte central proporcional + veu (escolhido pelo dono do jogo).** Extrair o PNG do prototipo para `assets/grounds/luminous_spring.png`; desenhar com `cover` central na faixa 640x344 e aplicar um véu escuro translucido. Preenche a janela sem distorcer e mantem texto e botoes legíveis. Custo: parte do mapa fica fora da janela; o véu precisa ser calibrado olhando o resultado.
2. **Escala 1:1 fiel.** Manter os tiles de 24 px e centralizar o mapa de 600x600 na janela. Mais fiel ao pixel do prototipo, mas mostra apenas uma faixa horizontal do mapa e deixa areas vazias ou cortes bruscos.
3. **Esticar para caber.** `drawImage` direto em 640x344. Ocupa tudo, mas cria tiles retangulares e se afasta do ground canonico; descartado.

## Partes decididas

- Arquivo de origem: o PNG `luminous_spring` embutido em `prototipo-guild-hut-mapa.html`, sem re-renderizar os tiles.
- Destino: `assets/grounds/luminous_spring.png`.
- Carregamento: `new Image()` em `criar()`, com `onload` redesenhando a cena; fallback para o MenuBG atual enquanto nao ha imagem ou se falhar.
- Desenho: recorte central proporcional (`cover`) dentro de `(0, 64, 640, 344)`, seguido de véu escuro translucido antes de titulo, cards e botoes.
- Validacao: teste headless RED/GREEN conferindo o asset, o `src` da imagem, o cover e o veu; suite completa; `node --check` e `git diff --check`; conferencia no navegador com cache-busting novo.

## O que fica para o builder

- Extrair exatamente o PNG do `luminous_spring` do prototipo e conferir dimensoes 600x600.
- Calibrar a opacidade do véu olhando o canvas da Area Luminosa.
- Atualizar `jogo.html`, os testes headless e o `CHANGELOG.md`, e publicar o commit.
