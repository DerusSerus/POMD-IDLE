# Plano de Correções Visuais e de Layout dos Menus (2026-12-02)

Este plano consolida todos os problemas de corte de texto, sobreposição, alinhamento e contraste identificados na inspeção visual de `http://localhost:8001/jogo.html`, organizando as correções em etapas incrementais e seguras.

---

## Etapa 1 — Menus de Gameplay (`Esc`, `I`, `Q`)

Prioridade alta por afetarem diretamente a jogabilidade em dungeon. Itens abaixo são **[a confirmar visualmente]** salvo indicação contrária.

### 1.1 Menu de Pausa (`src/ui/menuPausa.js`)
- **[a confirmar visualmente] Caixa `INFO` cortada na base:** aumentar a altura da caixa inferior em ~16–20px (ou ajustar o offset Y das duas linhas de instrução) para que `ENTER/F: OK ESC: VOLTAR` não seja cortado pela borda inferior. **[confirmado no código]** As strings `ENTER/F: OK` e `ESC: VOLTAR` existem em `menuPausa.js`.
- **[a confirmar visualmente] Cursor `>` sobrepondo a borda esquerda:** adicionar padding interno esquerdo (+8–10px) nos painéis `MENU`, `EQUIPE` e `TATICAS` antes de desenhar o cursor.
- **[a confirmar visualmente] Submenu `OUTROS` (Opções):**
  - Alargar a janela (+60–80px) para que `BORDA: VERDE CLASSICO` caiba com folga na direita. **[confirmado no código]** Opção `BORDA: ${this._nomeBordaAtual()}` existe em `menuPausa.js` (~linha 98).
  - Padronizar `Idioma: PT` para caixa alta (`IDIOMA: PT`), mantendo consistência com os demais itens. **[confirmado no código]** Opção `Idioma: PT/EN` existe em `menuPausa.js` (~linha 97).
- **[a confirmar visualmente] Submenu `EQUIPE`:**
  - Alargar a janela (+70–90px) para evitar truncamento precoce (ex.: `LIDER PIKACHU` virando `LIDER P...`).
  - Unificar nomenclatura entre o título (`EQUIPE`) e a descrição em `INFO` (que hoje cita `TIME`). **[confirmado no código]** As strings `EQUIPE` e `TIME` existem em `menuPausa.js`.
- **[a confirmar visualmente] Submenu `TATICAS`:** alinhar o padrão de caixa alta (ou Title Case consistente) e afastar a seta esquerda da borda.
- **[confirmado no código] HUD de topo na dungeon (`src/ui/hud.js`):** `MOEDAS OURO`/andar/turno são desenhados com `textBaseline = "middle"` em `y = 12` (~linhas 389-410), o que justifica ajustar margem superior (~4–6px para baixo) para evitar corte/encosto na borda superior. **[a confirmar visualmente]** O corte real no canvas.

### 1.2 Bolsa (`src/ui/menuBolsa.js`)
- **[confirmado no código / a confirmar visualmente] Grade de 3 para 2 colunas:** o código tem estado de paginação por colunas (`this.primeiraColuna = 0`, navegação por colunas; ver comentários iniciais e lógica de cursor em `menuBolsa.js`). Reduzir de 3 para 2 colunas mais largas para exibir os nomes completos dos itens em português sem truncar (ex.: `Semente do Sono x1`). **Risco:** revisar cálculo de colunas visíveis, navegação ←/→, hitboxes e testes headless.
- **[a confirmar visualmente] Submenu de ações (`Comer / Dar / Lançar / Largar`):**
  - Adicionar padding esquerdo antes do cursor `>` para não sobrepor a borda.
  - Posicionar o popup de ações de forma a não cobrir o nome do item selecionado. **[confirmado no código]** Ações `Comer/Dar/Lançar/Largar` existem em `menuBolsa.js`.

### 1.3 Moves / Habilidades (`src/ui/menuHabilidades.js`)
- **[a confirmar visualmente] Rodapé cortado na direita:** reduzir levemente o espaçamento entre atalhos (ou 1px da fonte do rodapé) para que `Q/ESC: FECHAR` não corte o `R` final. **[confirmado no código]** Rodapé/atalhos existem no menu de habilidades.
- **[a confirmar visualmente] Truncamento na coluna `EQUIPADAS`:** ampliar a largura útil do nome antes do contador de PP (`22/22`) para exibir `Chicote de Cauda` e `Trovoada de Choques` por inteiro. **[confirmado no código]** Painéis `EQUIPADAS`/`APRENDIDAS` existem (`menuHabilidades.js`).
- **[a confirmar visualmente] Sobreposição no divisor central (`APRENDIDAS`):** deslocar o início da coluna direita ~10–12px para a direita para que o cursor amarelo não encoste na linha divisória vertical.
- **[a confirmar visualmente] Painel de detalhes:**
  - Adicionar espaçamento de 6–8px entre o ícone de tipo/categoria e o título (ex.: `CHICOTE DE CAUDA`).
  - Formatar `PRECISÃO -1` como `--` (golpes que nunca erram ou sem precisão numérica).
  - Aumentar o contraste de slots vazios (`4 - vazio -`).

---

## Etapa 2 — Telas de Navegação (`Seletor de Mapas`, `Cidade`, `Lobby`)

### 2.1 Seletor de Mapas (`src/ui/seletorMapas.js`)
- **[confirmado no código] Título superior cortado:** `SELECAO DE JORNADA` é desenhado em `y = 12` com `textBaseline = 'top'` (`seletorMapas.js` ~linhas 96, 374). **[a confirmar visualmente]** Descer ~10–14px para não cortar na borda do canvas.
- **[confirmado no código] Centralização vertical de textos em botões e cards:** botões `ANTERIOR/PROXIMA/ENTRAR/JORNADA/VOLTAR` são desenhados com Y fixo (ex.: botões em `y=424,h=32`, texto em `y=432/14`) (`seletorMapas.js` ~linhas 420-434). **[a confirmar visualmente]** Usar `textBaseline = 'middle'` no centro vertical (`y + altura / 2`) para alinhar corretamente.

### 2.2 Cidade (`src/ui/cidadeModo.js`)
- **[confirmado no código / a confirmar visualmente] Card do Sableye cortado à direita:** `TROCA DE TESOURO DO SABLEYE` existe em `cidadeModo.js` (~linha 371). Validar visualmente se o card corta à direita e ajustar largura/fonte/quebra.
- **[confirmado parcialmente] Contraste nos cards escuros:** os textos `TUTOR DO BLAZIKEN` (~333) e `TROCA DE TESOURO DO SABLEYE` (~371) usam cor `#ffe6a8` (clara) no código atual; a descrição “textos escuros” pode estar desatualizada. **[a confirmar visualmente]** Conferir contraste real contra os fundos roxo/laranja no render e ajustar para branco com contorno/sombra se necessário.
- **[confirmado no código / a confirmar visualmente] Botão `VOLTAR AO LOBBY` e grade de fundo:** `VOLTAR AO LOBBY` existe em `cidadeModo.js` (~linha 434). **[a confirmar visualmente]** Centralizar texto do botão e estender o grid de fundo até a base do canvas.

### 2.3 Lobby (`jogo.html`, `src/ui/lobby.js`)
- **Sobreposição do botão `GERENCIAR`:** o botão é um elemento DOM `<button id="btn-gerenciador-mesa">` definido em `jogo.html` (CSS ~linha 143, markup na linha longa do body), com posição absoluta `left:288px; top:200px`. Reposicioná-lo para a barra fixa inferior/lateral junto de `ENTRAR NA CIDADE` e `ABRIR MAPAS`, evitando flutuar sobre o NPC/objeto do mapa. Ajustar CSS/markup em `jogo.html`; só tocar `src/ui/lobby.js` se houver lógica de layout/visibilidade acoplada.
- **Rótulo de nome sobre `BAU`:** ajustar offset Z/Y do rótulo do líder ou camada de desenho para evitar sobreposição direta no texto do `BAU`. Confirmar no código se o rótulo vem de `src/ui/lobby.js`, `src/ui/PortraitRend.js` ou outro renderizador.

---

## Etapa 3 — Layout Geral, Painel Lateral e Encoding

### 3.1 `DEV TOOLKIT PANEL` e Página (`jogo.html`, `src/debug/dev.js`)
- **[confirmado no código] Moldura e scroll horizontal:** `#dev-toolkit-panel` em `jogo.html` tem `height: 480px` e sem `overflow-y` (~linhas 328-341); o painel contém `MAPA DEBUG 30x30` e `APPLY STATUS` no markup. `overflow-x: hidden` existe em `#log` (~linha 278), mas **não** no `body/html`. **[a confirmar visualmente]** Ajustar altura/flex/overflow do painel para englobar todos os botões, corrigir corte lateral do dropdown `STATUS` e remover barra de rolagem horizontal da página se ocorrer.
- **[confirmado no código / a confirmar visualmente] Contraste de botões:** o botão `+100 GOLD` existe no markup de `jogo.html`. **[a confirmar visualmente]** Clarear o texto para contrastar com o fundo escuro.

### 3.2 Painel de Equipe, Rodapé e Encoding (`src/ui/PortraitRend.js`, `src/ui/hud.js`, `jogo.html`, `src/world/itensChao.js`)
- **Barra/HP do líder no Lobby (confirmado):** o portrait do líder é renderizado por `src/ui/PortraitRend.js` (markup `hud-txt-hp-atual`/`hud-txt-hp-max` e `hud-barra-hp-fill`) e atualizado por `src/ui/hud.js` (`atualizarHPDisplay()`). Quando o líder está no lobby sem estado de dungeon válido e aparece `HP 0/0`, não exibir valor enganoso nem barra preenchida indevidamente; definir comportamento esperado (ex.: ocultar barra, mostrar `--/--`, ou usar HP real da equipe fora da dungeon) antes de implementar.
- **Quebra do rodapé do log (a confirmar dono real):** agrupar cada atalho em blocos (`nowrap` / separadores claros) para não quebrar expressões no meio. Verificar primeiro onde o rodapé é montado/renderizado (`#faixa-comandos`/`#log` em `jogo.html` e/ou lógica em `src/ui/hud.js`).
- **Encoding de texto (parcialmente confirmado):** corrigir strings com caracteres corrompidos. Confirmado: `"no ch?o deste andar!"` em `src/world/itensChao.js:296`. A confirmar: localizar linha/arquivo exato de qualquer `console.log` de inicialização com mojibake antes de editar.

---

## Etapa 4 — Validação e Entrega

> **Legenda de status:** **[confirmado no código]** = evidência encontrada no código atual; **[a confirmar visualmente]** = depende de inspeção no navegador/render; **[confirmado parcialmente]** = parte confirmada, parte ainda incerta.

1. **Sintaxe e testes headless existentes:**
   - Rodar `node --check` em todos os arquivos editados.
   - Rodar a suíte de testes em `tools/` (incluindo `test_resumo_equipe_headless.cjs`, `test_quadro_missoes_headless.cjs`, `test_inventario_gaps_headless.cjs`, `test_cidade_lobby_headless.cjs`, `test_integracao_resultado_dungeon_headless.cjs`).
2. **Cache-busting:** atualizar `?v=...` em `jogo.html` e nos testes headless que referenciam os arquivos modificados. Conferir também loaders/imports dinâmicos que referenciem os arquivos tocados.
3. **Validação visual no navegador:** reabrir `http://localhost:8001/jogo.html` e confirmar que nenhum texto está cortado, sobreposto ou ilegível. Cobrir cenários: pausa/OUTROS/EQUIPE/TÁTICAS, bolsa com muitos itens, menu de habilidades, seletor de mapas, cidade, lobby (portrait/HP/GERENCIAR/BAU) e Dev Toolkit.
4. **Registro:** atualizar `CHANGELOG.md` e commitar as alterações.
