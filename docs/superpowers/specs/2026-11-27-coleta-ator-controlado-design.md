# Design: coleta de item do chão pelo ator controlado

## Intenção

Quando `CONTROLAR EQUIPE` estiver ligada, o membro controlado pelo jogador deve coletar ao pisar em um item do chão, exatamente como o líder faz hoje. O item entra na bolsa compartilhada da equipe. Isso fecha a lacuna entre a spec aprovada da fase do jogador com a equipe ("itens do chão seguem o ator da vez") e o comportamento atual.

## Por que

O dono do jogo apontou que o Pokémon controlado que não é o líder não coleta item ao pisar. No cânone (`DSceneMap.cs:207-275` de `third_party/PMDC/RogueEssence/RogueEssence/Dungeon/`), `ArriveOnTile` chama `PickupItem(character, itemSlot)` para qualquer membro da `ExplorerTeam`; o prompt de bolsa cheia ou loja é exclusivo do líder (`:260`). Hoje o projeto chama `tentarColetarNo()` somente para `window.player` em `src/entities/entidades.js:1124`.

## Goals

- Com a opção ligada, o ator controlado (líder ou aliado) coleta ao chegar no tile com item.
- O item vai para `window.inventarioJogador`, a bolsa da equipe.
- Com a opção desligada, nada muda: apenas o líder coleta.
- Dinheiro no chão continua coletado por qualquer membro, como já é.
- Aliados NPC com `podePegarItens` continuam equipando o item ao pisar, comportamento fora de escopo.

## Non-goals e anti-goals

- Não criar bolsa individual por aliado.
- Não abrir menu GROUND nem prompt para aliado controlado com bolsa cheia ou item de loja.
- Não alterar arremessos, uso de itens da bolsa, menu GROUND, checkpoint ou DTO.
- Não trocar a identidade de `window.player`, que segue sendo o líder.

## Constraints

- Regra canônica consultada antes do código: `ArriveOnTile` e `PickupItem` em `DSceneMap.cs`.
- Implementação em worktree isolado; o checkout `F:\POMD IDLE` segue com milhares de entradas sujas.
- Texto, comentários e documentação em PT-BR, sem emojis ou símbolos decorativos.
- Validação por teste headless; falha pré-existente de `tools/test_temas.js` é a linha de base.

## Abordagens

1. **Trocar a condição em `entidades.js:1124` (escolhida)** — usar `window.obterAtorControlado?.() || window.player` no lugar de `window.player` e passar opção de não abrir prompt quando o ator não for o líder. Um arquivo de produção; o fallback preserva o comportamento legado quando a opção está desligada.
2. **Centralizar a decisão em `tentarColetarNo(x, y, { ator })`** — mais limpo conceitualmente, mas mexe em dois módulos e em todos os chamadores do menu GROUND.
3. **Aplicar somente quando a opção estiver ligada** — equivalente à opção 1 na prática, porque com a opção desligada o ator controlado já é o líder; não traz benefício extra.

## Decisões

- Abordagem 1.
- `shopSystem.onLiderMove()` continua chamado apenas para o líder.
- Prompt de bolsa cheia ou loja continua exclusivo do líder; ator aliado não abre prompt e o item permanece no chão.
- A resolução do ator usa `window.obterAtorControlado?.() || window.player` para não depender da ordem de carregamento dos scripts.

## Fica para o builder

- Teste headless novo, com asserções que falham antes da correção: aliado controlado coleta para a bolsa; lider inalterado; opção desligada sem mudança; dinheiro intacto; nenhum prompt aberto para o aliado.
- Atualizar `CHANGELOG.md` e o cache-busting de `jogo.html` para os arquivos de runtime alterados.
- Rodar a suíte completa e comparar com a linha de base.
