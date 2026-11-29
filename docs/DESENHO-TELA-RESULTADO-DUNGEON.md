# Desenho: Tela de Resultado da Dungeon (R2 3.1)

## 1. Objetivo

Substituir o retorno direto ao lobby por uma tela de resultado ao final da dungeon. A tela deve mostrar:

- Itens adquiridos na dungeon, inclusive os que foram usados ou vendidos depois.
- Diferença de EXP, nível e ouro entre a entrada e a saída.
- Diferença de rank/fama entre a entrada e a saída.
- Um ganho de fama/rank ao final da tela, quando aplicável.
- Um espaço reservado para o Supply Analysis (grafico de gasto e EXP ganha por turno), a ser implementado em fatia posterior.

## 2. Regra canonica consultada

- `third_party/PMDC/RogueEssence/RogueEssence/Data/GameProgress.cs:1202` (`EndGame`) usa `Cleared`, `Escaped`, `GaveUp` e abre os menus de resultado.
- `third_party/PMDC/RogueEssence/RogueEssence/Menu/Records/FinalResultsMenu.cs` mostra totais; a diferenca pedida aqui e uma extensao do POMD IDLE, nao uma regra canonica.
- `src/core/rankSystem.js` recebe fama absoluta via `definirFama()` e promove quando o limiar `FameToNext` e cruzado. O projeto nao concede fama automaticamente hoje. Decisao do dono em 29/11/2026: nesta fatia a tela concede `+100` de fama somente em conclusao de dungeon (extensao do POMD IDLE, nao regra canonica); fuga e derrota nao concedem.
- "Supply Analysis" nao existe no PMDO canonico; sera um grafico local de gasto/EXP por turno, conforme definido pelo dono do jogo.

## 3. Fluxo

1. `iniciarPartidaComDungeon()` (`jogo.html:707`) tira um snapshot de entrada com `ouro`, `inventarioJogador`, `nivel`, `expAtual`, `rank` e `fama`.
2. `adicionarAoInventario()` (`src/world/itensChao.js:332`) registra cada item adquirido em um acumulador da sessao, inclusive compras e itens de missao. O registro e por id e quantidade.
3. `sairDaDungeon(motivo)` (`jogo.html:1097`) salva o checkpoint como hoje, pausa/para a musica da dungeon (que hoje continua tocando ate entrar em outra dungeon) e, antes de `mostrarLobby()`, chama a nova tela com o motivo normalizado (`concluida`, `escapou`, `desistiu`, `derrota`).
4. A tela calcula o delta de nivel/EXP/ouro/rank usando o snapshot de entrada e o estado atual, exibe a lista de itens registrados e, ao ser fechada, chama `mostrarLobby()`.
5. Derrota por HP zero (`src/turns/turnos.js:486`) tambem deve chegar a `sairDaDungeon('derrota')` para que a regra "sempre" seja respeitada.
6. Se nao houver snapshot (save antigo, carga direta), a tela mostra os totais atuais e marca o delta como indisponivel, sem quebrar o fluxo.

## 4. Modulos

- Novo: `src/ui/telaResultadoDungeon.js`. Desenho em canvas, seguindo o padrao de `src/ui/resumoEquipe.js` e `src/ui/hud.js`: fundo, moldura, titulo por motivo, coluna de itens, coluna de ganhos e botao "Continuar".
- Novo: `src/core/snapshotDungeon.js`. Guarda o snapshot de entrada, o acumulador de itens e a serie de turnos. Exposto como `window.snapshotDungeon`.
- Alterado: `jogo.html` (entrada, saida, ligacao da tela e `window.audio?.pararBGM()` na saida), `src/world/itensChao.js` (registro de coleta), `src/turns/turnos.js` (derrota), `src/core/rankSystem.js` (ganho de fama no fechamento, se o dono confirmar valor). `src/audio/audioManager.js` nao precisa mudar: `pararBGM(fadeMs = 500)` ja existe na linha 406.
- `src/core/saveSystem.js` nao e alterado: o snapshot e somente da sessao; o save principal ja e gravado em `sairDaDungeon`.

## 5. Dados exibidos

| Bloco | Origem | Calculo |
| --- | --- | --- |
| Itens | acumulador de `adicionarAoInventario` | soma por id |
| EXP | `player.expAtual` e nivel | delta de EXP total (nivel * limiar + expAtual, quando disponivel) |
| Nivel | `player.nivel` | `nivelSaida - nivelEntrada` |
| Ouro | `window.ouro` | `ouroSaida - ouroEntrada` |
| Rank | `window.rankSystem.rank` e `fame` | `famaSaida - famaEntrada` e promocoes cruzadas |
| Supply Analysis | serie por turno | reservado, sem dados nesta fatia |

## 6. Fora de escopo nesta fatia

- Implementacao do grafico Supply Analysis (sera fatia separada, com registro por turno).
- Mudanca na regra de concessao de fama do jogo (apenas o ganho extra a serconfirmado pelo dono).
- Persistencia do historico de dungeons entre sessoes.
- Alteracoes nos 30 arquivos atualmente modificados pelo dono.

## 7. Validacao

- Teste headless novo: snapshot, acumulo de itens, delta com nivel/EXP/ouro/rank e fallback sem snapshot.
- `node tools/test_*_headless.cjs` e `node tools/test_traps.js`.
- Cache-busting em todos os JS tocados.
- Validacao no navegador com o servidor do dono na porta 8001, sem iniciar outro servidor.
