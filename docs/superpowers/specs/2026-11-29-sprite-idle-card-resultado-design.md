# Sprite idle no card da tela de resultado - projeto curto

Data: 2026-11-29

## Intencao

A sprite dos cards da aba EQUIPE da tela de resultado esta torta e, no Onix, a cabeca fica cortada. O dono quer que caiba num quadrado de ate 40x40, mantendo a proporcao original e sem cortar a cabeca.

## O que foi constatado

- `src/ui/PortraitRend.js:279-316` forca canvas 44x52 e desenha o quadro `fw x fh` em tamanho nativo, centralizado. Quadros mais altos que 52 px (Mewtwo 32x64, Onix 96x104) tem o topo cortado (`posY` negativo).
- `src/ui/telaResultadoDungeon.js:57-71` cria canvas 48x48, chama `desenharRetrato` (que o redimensiona para 44x52) e depois faz `drawImage(mini, x, y, 48, 48)`. Isso estica a largura e comprime a altura em cerca de 18%.
- O tile do jogo e 24x24 (pitch 25), mas o dono escolheu o limite de 40x40 para manter o Onix legivel.
- `config.Idle` vem do `AnimData.xml` canonico (`FrameWidth`, `FrameHeight`, `Durations`), carregado por `src/data/AnimDataLoader.js:456-467`. Onix (`SpriteCollab/sprite/0095/AnimData.xml`) tem Idle 96x104.
- A equipe tem no maximo 4 membros (`ExplorerTeam.MAX_TEAM_SLOTS = 4`); a quantidade nao muda nesta fatia.

## Objetivos

- Desenhar o quadro Idle diretamente no canvas da tela de resultado com `drawImage` de 9 argumentos, recortando `fw x fh` da folha e escalando de forma uniforme.
- Limite de destino: 40x40. Escala = `min(40 / fw, 40 / fh)`. Centralizar o resultado dentro dos 48x48 do card, sem esticar.
- Manter a coluna do frame Idle quando o personagem esta em Idle com a folha correspondente; caso contrario, usar a coluna 0, como hoje.
- Manter o fundo escuro do card e o fallback de cartao com a inicial quando nao ha folha pronta ou `portraitRend` ausente.

## Nao objetos

- Nao alterar `PortraitRend.js`, o HUD do lobby nem os cards da cidade.
- Nao alterar o limite de quatro membros da equipe nem o snapshot.
- Nao trocar sprites, folhas ou o `AnimDataLoader`.

## Restricoes

- `fw`, `fh` e `frames` devem vir de `config.Idle`, com fallback para `personagem.fw/fh` e depois 24/32, sem inventar regra canonica.
- `naturalWidth`/`naturalHeight` da imagem precisam ser usados para limitar coluna e linha, evitando recorte fora da folha.
- Sem `complete` ou com `naturalWidth === 0`, usar o cartao de texto atual.
- Testes headless devem conferir os argumentos do `drawImage` (proporcao e limites 40x40), incluindo Onix 96x104.

## Abordagens consideradas

1. **Desenho direto na tela de resultado (escolhida)** - recortar e escalar no proprio canvas do card; isola a mudanca e nao risco de mexer no retrato do lobby que ja funciona. Custo: duplica some logica de recorte do `PortraitRend`.
2. **Ensinar o `PortraitRend` a escalar** - mais canonico, porem altera tambem o HUD e os cards da cidade, que hoje estao corretos. Custo: maior area de impacto.
3. **Trocar apenas o destino final** - remove a distorcao de 48x48, mas nao evita o corte da cabeca do Onix. Custo: nao atende ao pedido.

## Como sera implementado

- Em `src/ui/telaResultadoDungeon.js`, substituir o helper `desenharRetrato` por uma versao que recebe o membro resolvido e desenha no `ctx` principal.
- Resolver a entidade com folha como ja feito na R2 3.5 (`lobbyCena.atores`, `player`, `listAliados`).
- Calcular `escala = Math.min(40 / fw, 40 / fh)`, `largura = Math.round(fw * escala)`, `altura = Math.round(fh * escala)`, e destino centralizado em `x + (48 - largura) / 2`, `y + (48 - altura) / 2`.
- Seguir com `ctx.imageSmoothingEnabled = false` para manter o pixel art nitido.
- Teste RED/GREEN em `tools/test_tela_resultado_paginas_headless.cjs`; suite completa e validacao em `http://127.0.0.1:8001/jogo.html`.
- Cache-busting novo em `telaResultadoDungeon.js`, com entrada no CHANGELOG.
