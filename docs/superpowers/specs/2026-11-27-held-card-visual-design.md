# Design: item equipado visivel no card (HELD)

Data: 2026-11-27
Classificacao: mudanca pequena (desenho curto)

## Intencao e why

Quando o jogador escolhe "Usar" em um item segurado, o backend equipa corretamente e
remove o item da bolsa, mas nenhum elemento da interface mostra o resultado. O item
parece ter sumido. O Assault Vest foi o caso que disparou o relato. A intencao e
trazer para o motor o visual ja aprovado no prototipo `prototipo-held-equipar.html`:
um quadradinho com o sprite real do item sobre o retrato.

## Metas

- Mostrar o item equipado no card do lider e nos 3 cards de aliados.
- Usar o sprite real em `assets/itens/<sprite>.png`, resolvido por
  `window.ITENS_PMDO[id].sprite`.
- Borda laranja (`#f5a742`) para item normal; borda vermelha (`#ef6c6c`) quando o
  item esta preso/cursed.
- Tooltip nativo com nome do item e o sufixo `[PRESO]` quando aplicavel.
- Atualizar automaticamente junto com o retrato, sem acao extra do jogador.

## Nao metas

- Nao alterar regras de equipamento, AutoCurse, MoveLock ou multiplicadores do HeldSystem.
- Nao implementar o TauntEvent (restricao de golpes de status) nesta rodada.
- Nao alterar os cards da aba de organizacao de equipe; o foco e o HUD lateral.
- Nao criar um novo prototipo: o visual ja foi aprovado no prototipo existente.

## Restricoes

- Os retratos sao canvas de 44x52 px dentro de `.caixa-mini-avatar`, que ja tem
  `position: relative` e `overflow: hidden`.
- IDs, barras e texto dos cards nao podem mudar (compatibilidade com HUD e jogo.html).
- `window.portraitRend.atualizarMiniaturaLider()` ja e chamado a cada frame do loop
  de renderizacao em `jogo.html`, e tambem dispara `_atualizarCardAliadoSlot`.
- Projeto exige PT-BR e zero emojis em codigo, UI e documentacao.

## Abordagens consideradas

1. **Overlay DOM dentro de `.caixa-mini-avatar` (escolhida).** Reaproveita o CSS e
   o tooltip `title` do prototipo, respeita o `overflow: hidden` da caixa e nao
   mexe no desenho do canvas. Custo: um `span` por card e um helper de atualizacao.
2. **Desenho dentro do canvas 44x52.** Mantem tudo em um unico canvas, mas exige
   cache de `Image`, tratamento de carregamento assincrono e tooltip manual.
3. **So mensagem no log/HUD.** Barato, mas nao resolve o "sumiu" visualmente.

A abordagem 1 foi escolhida porque entrega exatamente o visual aprovado com a menor
superficie de mudanca e sem risco de quebrar o recorte do retrato.

## Detalhes da implementacao (decisoes do builder)

- Em `src/ui/PortraitRend.js`, acrescentar ao bloco de estilo injetado
  `estilo-card-portatil-pmd` as regras de `.quadro-item-held`, `.preso` e `img`,
  com o mesmo tamanho e cores do prototipo (16x16 externo, 14x14 interno).
- Acrescentar `<span class="quadro-item-held" hidden><img alt=""></span>` dentro da
  `.caixa-mini-avatar` do lider e de cada slot de aliado.
- Criar helper `_atualizarQuadroItem(caixa, entidade)`:
  - resolve o id via `HeldSystem.getHeldId(ent)`, com fallback para string legada em
    `ent.equipadoItem`;
  - sem id ou sem sprite catalogado: esconde o quadradinho e limpa o `src`;
  - com id: resolve `ITENS_PMDO[id]`, define `img.src`, `title`, e alterna a classe
    `preso` conforme `HeldSystem.isHeldCursed(ent)`;
  - guarda o sprite em `dataset.sprite` para nao reatribuir `src` a cada frame.
- Chamar o helper em `atualizarMiniaturaLider()` (lider) e em
  `_atualizarCardAliadoSlot()` (aliado), inclusive no ramo de slot vazio para
  esconder o quadradinho.
- Em `jogo.html`, atualizar o cache-busting de `PortraitRend.js` para
  `?v=20261127_held_card_visual`.
- Atualizar `CHANGELOG.md` com a mudanca.

## Verificacao

- No navegador: equipar `held_assault_vest` via "Usar"; conferir quadradinho visivel,
  sprite `Assault_Vest.png`, borda vermelha (AutoCurse) e tooltip.
- Conferir que o quadradinho desaparece ao trocar/tirar o item e que aparece quando
  o item e dado a um aliado pelo menu "Dar".
- Conferir ausencia de 404 de sprite e de erros de console.
- Rodar a suite headless e comparar com a linha de base (14/16 arquivos; as duas
  falhas conhecidas de `test_menu_pausa_headless.cjs` e `test_temas.js`).
- Validar `git diff --check` antes de commitar.
