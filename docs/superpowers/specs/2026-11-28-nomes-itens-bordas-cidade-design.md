# Nomes dos itens e borda dos baloes da cidade

## Intencao

Corrigir a exibicao de IDs crus (`seed_reviver`, `food_banana`, etc.) nas
janelas da cidade e aplicar, nos baloes indicados pelo dono, **a mesma borda
usada pela bolsa e pelos moves**: o 9-patch canonico de `MenuBorder.png` do
PMDO, na variante escolhida no menu (`bordaEstilo`/`bordaFlash`).

## Objetivos

- Toda linha que hoje mostra um ID de item na cidade passa a mostrar o nome
  legivel: compra, venda, requisitos de troca, caixas do Voltorb e item de
  evolucao na Area Luminosa.
- O nome vem de `window.obterNomeItemPorIdioma(id)` (funcao canonica do
  projeto, em `src/ui/menuBolsa.js`), com fallback para `nomePt`/`nomeEn` de
  `window.ITENS_PMDO` e, por ultimo, o proprio id. Assim `seed_reviver` vira
  `Semente Reviver` em portugues.
- As quatro faixas (LOJA/TUTOR/TROCA/AVALIACAO) e a moldura externa das
  janelas recebem a borda 9-patch da bolsa/moves, desenhada por cima de todo o
  conteudo, como manda `MenuBase.Draw`.
- Cache-busting de `cidadeModo.js` atualizado para
  `?v=20261128_nomes_bordas`, com o teste que o verifica.

## Nao objetivos

- Nao alterar ids, precos, estoque, regras de troca, tutor, avaliacao ou
  evolucao; apenas a exibicao e a moldura.
- Nao mudar a UI DOM antiga da loja (`kecleonCidade.js`), que ja mostra nomes
  corretos, nem `shopSystem.js`.
- Nao acrescentar borda a cada botao interno das janelas, nem aos baloes do
  seletor de mapas.

## Restricoes

- A cidade continua desenhada no canvas do `LobbyCena`, sem novo canvas.
- A borda deve ser a mesma da bolsa e dos moves, nao uma borda nova: reapro-
  veitar `desenhar9Patch` e a variante de `window.menuBolsa` evita duplicar a
  rotina e mantem a sincronizacao com o seletor de borda do menu de pausa.
- As areas de clique (`area(x,y,w,h,acao)`) permanecem exatamente nas mesmas
  coordenadas; a borda e desenhada por cima, sem alterar geometria.

## Abordagens consideradas

1. **Helper local `nomeItem(id)` em `cidadeModo.js` usando o helper canonico
   (escolhida)**: resolve a exibicao no ponto onde o texto e gerado, mantem o
   fallback para testes headless e respeita o idioma configurado.
2. Exportar `nomeItem()` de `kecleonCidade.js`: reutilizaria codigo, mas criaria
   acoplamento entre a cena e a loja para uma funcao de dois passos.
3. Usar `ITENS_PMDO[id].nomePt` diretamente: ignoraria o idioma escolhido.

Para a borda, a abordagem escolhida e reaproveitar a rotina e a imagem ja
usadas por `menuBolsa.js`, `menuHabilidades.js` e `skillWheel.js`. Desenhar
retangulos proprios criaria uma moldura diferente da que o dono pediu.

## Decisoes de implementacao (minhas, salvo o dono pedir outro)

- Fonte da borda, na mesma ordem de `organizacaoEquipe.js`:
  `window.menuBolsa || window.menuHabilidades || window.menuBau`.
- Variante: `estilo = clamp(bordaEstilo, 0, 4)` e `flash = clamp(bordaFlash, 0, 2)`;
  origem no sheet = `(estilo * 24, flash * 24)`, tiles de 8 px.
- Se a imagem `img.borda` estiver pronta e a fonte tiver `desenhar9Patch`,
  chamar `fonte.desenhar9Patch(ctx, imagem, x, y, w, h, estilo*24, flash*24)`.
- Fallback identico ao da bolsa/moves quando a imagem nao carregar:
  `strokeStyle = '#2fa84f'`, `lineWidth = 2`,
  `strokeRect(x + 1, y + 1, w - 2, h - 2)`.
- Aplicacao da borda: uma chamada em `molduraJanela()` para a janela
  `(112,72,416,336)` e uma chamada por faixa em `desenharCidade()`
  `(v.x,v.y,280,72)`, sempre apos desenhar fundo, portrait e texto.

## Escopo restante

Implementar com RED antes do GREEN, atualizar o `CHANGELOG.md`, validar no
navegador, commitar e fazer push somente com autorizacao explicita.
