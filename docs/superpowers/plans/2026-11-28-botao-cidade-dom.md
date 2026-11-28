# Plano: botao ENTRAR NA CIDADE como botao DOM

Base: spec `docs/superpowers/specs/2026-11-28-botao-cidade-dom-design.md` (aprovada).
Convencao: TDD com RED observado antes de cada GREEN; commits nominais; push so com autorizacao.

## Tarefa 1 — RED: expectativas do botao DOM

Arquivos: `tools/test_lobby_controles_modo_headless.cjs`, `tools/test_cidade_lobby_headless.cjs`.

1. Em `test_lobby_controles_modo_headless.cjs`, adicionar `btn-entrar-cidade` ao DOM falso (`style`, `className: 'btn-poke'`, `onclick`).
2. Trocar ``const gerenciar = ...`` por duas funcoes: `gerenciar()` e `botaoCidade()`, ambas testando `style.display !== 'none'`.
3. Acrescentar assercoes:
   - no modo equipe os dois botoes ficam visiveis;
   - `entrarCidade()` esconde os dois;
   - clique na Area Luminosa mantem os dois escondidos;
   - `voltarAoLobby()` e o botao VOLTAR AO LOBBY restauram os dois;
   - `jogo.html` contem `id="btn-entrar-cidade"`, `class="btn-poke"`, `window.lobbyCena?.entrarCidade?.()`, o botao antes de `ABRIR MAPAS` dentro de `#lobby-acoes`;
   - `src/ui/lobby.js` nao contem `_desenharBotaoCidade`, `ENTRAR NA CIDADE` nem o bloco de clique `208/232/276`;
   - cache-busting `src/ui/lobby.js?v=20261128_cidade_botao_dom`.
4. Em `test_cidade_lobby_headless.cjs`, trocar a assercao de texto `ENTRAR NA CIDADE` no canvas pela presenca do botao no HTML e substituir `clicarCanvas(320, 254)` pela chamada ao `onclick` do botao DOM. Atualizar o cache-busting esperado.
5. Rodar os dois testes e registrar as falhas RED.

## Tarefa 2 — GREEN: markup e cache-busting

Arquivo: `jogo.html`.

1. Dentro de `<div id="lobby-acoes">`, antes do botao `ABRIR MAPAS`, inserir:
   `<button id="btn-entrar-cidade" class="btn-poke" onclick="window.lobbyCena?.entrarCidade?.()">ENTRAR NA CIDADE</button>`
2. Trocar `src/ui/lobby.js?v=20261128_cidade_controles` por `src/ui/lobby.js?v=20261128_cidade_botao_dom`.
3. Nao alterar `GERENCIAR`, `#gerenciador-canvas` nem `#lobby-rodape`.

## Tarefa 3 — GREEN: cena do lobby

Arquivo: `src/ui/lobby.js`.

1. Generalizar `_setControleGerenciadorVisivel(visivel)` para `_setControlesSalaVisiveis(visivel)`, cobrindo `btn-gerenciador-mesa` e `btn-entrar-cidade`.
2. Atualizar as chamadas em `entrarCidade()` (`false`) e `voltarAoLobby()` (`true`).
3. Remover o bloco de clique em `208..432 / 232..276` de `_instalarInteracaoBaus()`.
4. Remover `_desenharBotaoCidade()` e a chamada `this._desenharBotaoCidade()` em `desenhar()`.
5. Nao mexer nas regras da cidade, na ponte de estado nem na loja.

## Tarefa 4 — Validacao

1. Rodar suite headless completa e `node --check` dos arquivos alterados.
2. Recarregar `http://127.0.0.1:8010/jogo.html` com `ignoreCache`; conferir no navegador:
   - botao DOM visivel no lobby, ao lado de ABRIR MAPAS;
   - clique abre a cidade e esconde o botao e GERENCIAR;
   - ABRIR MAPAS continua disponivel na cidade;
   - VOLTAR AO LOBBY e o retorno dos mapas restauram os dois botoes;
   - zero erros de console.
3. Atualizar `CHANGELOG.md` e o ledger `.superpowers/sdd/2026-11-28-cidade-integracao-jogo/progress.md`.

## Tarefa 5 — Entrega

1. `git diff --check` e `git add` nominal (somente os arquivos desta rodada).
2. Commit em pt-BR; pedir autorizacao antes do `git push`.
