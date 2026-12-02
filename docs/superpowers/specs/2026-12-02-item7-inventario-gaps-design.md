# Item 7 — Fechamento de gaps do inventário/consumíveis

Data: 2026-12-02  
Status: Proposto, aguardando aprovação do dono

## Intenção

Terminar o item 7 do `ROADMAP.md` (“Inventário completo + consumíveis variados”) fechando os gaps remanescentes já identificados, sem reescrever o subsistema de inventário.

## Escopo aprovado

- **Inclui**: gaps remanescentes do item 7 (atalhos 1-4, berries element, comportamento de machines/wand, testes, docs).
- **Exclui**: reescrita de `menuBolsa.js`/`saveSystem.js`; paridade completa de todos os casos/categorias além dos gaps; UI canônica completa de storage/assembly/recall/ability.
- **Abordagem**: A — manter arquitetura atual.

## Estado atual (confirmado)

- ✅ MAXSTACK canônico aplicado em `src/world/itensChao.js`; `tools/test_inventario_gaps_headless.cjs` 8/8 passa.
- ✅ `src/core/saveSystem.js` persiste `atalhosItens`.
- ✅ `src/ui/menuBolsa.js` já tem referências a atalho.
- ⚠️ `src/input/controles.js` não trata teclas 1-4 para atalho de item.
- ⚠️ `src/world/itensChao.js` não expõe `definirAtalhoItem/obterAtalhoItem/usarAtalhoItem`.
- ⚠️ Berries element (`tipo: element` / ChangeToElementEvent) sem handler canônico no fluxo de uso.
- ⚠️ `machine_*` genérico bloqueia e não consome; `machine_ability_capsule` e `recall_box` são placeholders; `assembly_box` ausente; `wand_totter` passa por `usarWand()` e não segue o bloqueio “mensagem clara, não consome”.
- ✅ `recall_box` teve bug de posicionamento corrigido (fora do bloco `machine_`), mas continua placeholder.

## Design

### 1. Atalhos 1-4
- Adicionar em `src/world/itensChao.js`: `definirAtalhoItem(slot, itemId)`, `obterAtalhoItem(slot)`, `usarAtalhoItem(slot)`. `window.atalhosItens` formato `{1:null,2:null,3:null,4:null}`.
- Em `src/input/controles.js`: `Digit1-4`/`1-4`. Bolsa fechada: usa atalho. Bolsa aberta: define atalho para item selecionado. Respeitar contexto de turno/uso existente.
- Em `src/ui/menuBolsa.js`: badge `[1]-[4]` no item vinculado (corrigir lookup para mapear slot→itemId).
- Persistência já existe em `saveSystem.js`; garantir load/save round-trip.

### 2. Berries element
- Em `src/world/itensChao.js`, no fluxo `usarItemDoInventario`, tratar berries element com mapeamento canônico (PMDO item data) para `ChangeToElementEvent`.
- Se Pokémon já tem o tipo: não consumir, mensagem PT-BR clara.
- Se mudar tipo: aplicar no alvo, consumir, mensagem PT-BR.
- Berries sem mapeamento canônico confirmado: não consumir, mensagem clara.

### 3. Machines / wands
- `machine_ability_capsule`: placeholder claro, não consome, mensagem PT-BR (manter/ajustar).
- `recall_box`: placeholder claro, lista egg moves se `ator.eggMoves` existir, não consome (já corrigido posicionamento).
- `assembly_box`: adicionar tratamento explícito como placeholder claro, não consome, mensagem PT-BR.
- `wand_totter`: bloquear com mensagem clara, não consumir (não passar por `usarWand`).
- Outros `machine_*` genéricos: manter bloqueio sem consumir.

### 4. Testes
- TDD por fatia. Estender `tools/test_inventario_gaps_headless.cjs` ou criar teste focado para: atalhos 1-4 (definir/usar/persistência), berries element (muda tipo, já tem tipo não consome, não mapeada não consome), machines/assembly_box/wand_totter (não consome + mensagem/bloqueio).
- Rodar `node --check` nos JS tocados e suíte headless relevante.

### 5. Docs/verificação
- Atualizar `ROADMAP.md` (item 7 status real) e `CHANGELOG.md`.
- Cache-busting em `jogo.html` para JS tocados.
- Perguntar ao dono se consegue testar no navegador em `http://127.0.0.1:8001/jogo.html` com `Ctrl+F5`.

## Critérios de aceite

- Atalhos 1-4 funcionam: definir na bolsa, usar com bolsa fechada, persistir no save.
- Berry element canônica altera tipo e consome; caso já-tipo/não-mapeada não consome com mensagem clara.
- `assembly_box`, `wand_totter` e machines genéricas não consomem e dão feedback claro; `machine_ability_capsule`/`recall_box` permanecem placeholders claros.
- Testes headless novos passam; testes existentes relevantes não regridem.
- Docs atualizados.