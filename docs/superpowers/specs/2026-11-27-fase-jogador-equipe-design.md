# Spec: fase do jogador com a equipe inteira

Data: 2026-11-27
Status: aprovada pelo dono do jogo em 2026-11-27

## 1. Objetivo

Adicionar uma opcao liga/desliga que, quando ativada, faz a fase do jogador percorrer os quatro membros da equipe em ordem fixa. Cada membro recebe seu proprio turno com input manual, os aliados nao agem por IA e o turno inimigo so comeca depois que o quarto membro age. Com a opcao desligada, o jogo permanece exatamente como hoje.

## 2. Base canonica

A regra existe no PMDO como **TeamMode**, distinta de LeaderSwap:

- `third_party/PMDC/RogueEssence/RogueEssence/Dungeon/DungeonScene.cs:643-679` — `TeamMode` controla o time inteiro, um membro por turno.
- `third_party/PMDC/RogueEssence/RogueEssence/Settings.cs:278` — tecla `C` alterna o modo no original.
- `third_party/PMDC/RogueEssence/RogueEssence/Dungeon/DungeonScene.cs:52-56,958-961` — `FocusedCharacter` / `ReloadFocusedPlayer()` definem o foco da camera.
- `third_party/PMDC/RogueEssence/RogueEssence/Dungeon/Turns/TurnState.cs:234-290` — `AdjustLeaderSwap()` mostra como a fila de turnos e reordenada.
- `third_party/PMDC/RogueEssence/RogueEssence/Dungeon/DSceneZone.cs:159-170` — `IsPlayerTurn()` retorna verdadeiro para qualquer membro quando `Save.TeamMode` esta ligado.
- `third_party/PMDC/RogueEssence/RogueEssence/Dungeon/DSceneAction.cs:73-84` — `ProcessUseItem()` resolve o alvo do item como o personagem em turno.
- `third_party/PMDC/PMDC/Dungeon/GameEffects/SingleCharEvent.cs:1177` — efeito de item aplica em `context.Target = context.User`.
- `third_party/PMDC/RogueEssence/RogueEssence/Menu/Items/ItemChosenMenu.cs:25-33,98-123,145-163` — distincao entre lider e foco, e acoes de usar em si, dar e pegar.

Antes de escrever codigo, a implementacao deve reler esses pontos e transpor apenas o comportamento aqui descrito. Nao inventar regra nova.

## 3. Decisoes aprovadas pelo dono do jogo

| Decisao | Escolha |
|---|---|
| Forma da fase | Fase do jogador estendida: os 4 viram turnos do jogador, com `SUA VEZ` e input manual |
| Ordem | Fixa: lider, aliado 1, aliado 2, aliado 3 |
| Ativacao | Opcao liga/desliga em `OPCOES` do menu de pausa |
| Persistencia da opcao | Nenhuma: volta desligada ao recarregar a pagina |
| Identidade do lider | Nao muda: `window.player` continua o lider para save, checkpoint e organizacao de equipe |
| Taticas T/Y | Sem efeito enquanto a opcao estiver ligada; voltam a valer ao desligar |
| Tela durante o turno de um aliado | Camera **e mira** seguem o ator. Card principal, retrato e HP continuam no lider |
| Itens da bolsa | Seguem o ator, conforme o TeamMode canonico: com a opcao ligada, itens aplicam no aliado controlado, e nao no lider |
| Teclas 1 a 4 | Nao usadas nesta mecanica, pois a ordem e automatica |

### Limitacoes assumidas

O card principal e a barra de HP continuam no lider, entao durante o turno de um aliado o HUD nao mostrara o HP desse aliado. A orientacao visual vem da camera centralizada e da mira no ator. O dono do jogo aceitou essa troca explicitamente.

A mira, por ser tatica e nao um cursor de mouse, e composta por grade amarela, feixe vermelho, retículo de alvo travado e barras de vida dos inimigos. Todas essas partes seguem o ator da vez, e nao apenas o desenho.

A bolsa seguir o ator e **regra canonica do TeamMode**, nao adaptacao. No PMDO, o menu gera `UseItem` com `teamSlot = -1` (usar em si) e `ProcessUseItem` resolve `target = character`, onde `character` e o `CurrentCharacter` do turno (`DSceneAction.cs:73-84`). O efeito curativo aplica em `context.Target = context.User` (`SingleCharEvent.cs:1177`). O lider so tem o privilegio extra de escolher outro membro no submenu de alvo (`ItemTargetMenu.cs:30-36`); fora isso, itens da bolsa seguem quem esta controlado.

O comentario em `itensChao.js:697` ("aliados usam apenas o item equipado/segurado") vale para aliados controlados por IA (`AIPlan.cs:824-825,918-919,981-982`), nao para o jogador humano em TeamMode (`ItemChosenMenu.cs:35-40,207-230`).

## 4. Comportamento detalhado

### 4.1 Opcao desligada (padrao)

Nenhuma mudanca. `window.player` e a unica faccao `PLAYER`; `window.listaAliados` permanece em `FRIEND` com IA; a ordem e `PLAYER -> FRIEND -> FOE`. A mira continua ancorada somente no lider.

### 4.2 Opcao ligada

1. A faccao `PLAYER` passa a conter `[window.player, ...window.listaAliados]`, ignorando membros mortos ou em processo de morte, na ordem da equipe.
2. A faccao `FRIEND` fica vazia e e pulada no avanco de turno: `PLAYER -> FOE`.
3. Cada um dos quatro entra em `AGUARDANDO_PLAYER` quando chega sua vez. O input de movimento, ataque, espera, habilidades e itens mira o ator da vez, nao sempre `window.player`.
4. Enquanto a opcao estiver ligada, `processarIAAliado()` nao e chamado para os membros da fase do jogador.
5. As teclas T/Y continuam alterando `taticaId` normalmente, mas a tatica nao tera efeito pratico ate a opcao ser desligada.
6. A camera centraliza o ator da vez.
7. O card principal, o retrato, o nome, o item equipado e a barra de HP do HUD continuam mostrando o lider.
8. Ao sair da dungeon ou recarregar a pagina, a opcao volta ao estado padrao desligado. Nenhum campo novo entra no checkpoint.

### 4.3 Itens da bolsa seguindo o ator

Com a opcao ligada, `usarItemDoInventario()` deixa de ancorar sempre em `window.player`/`window.heroiHP` e passa a usar o ator da vez:

1. A verificacao de desmaio, paralisia (`PreventItemParalysisEvent`) e os avisos no log usam o ator da vez.
2. Orbes, wands, sementes, TMs, caixas, itens equipaveis e consumiveis gerais aplicam seus efeitos no ator da vez.
3. Curas de HP usam a vida maxima e a vida atual do ator, e nao `window.heroiHP`. A funcao de curacao precisa aceitar o ator como alvo.
4. Restauracao de PP atua nas skills equipadas do ator da vez.
5. `consumirItemDoChao()` e `menuGround.js` tambem passam a mirar o ator da vez quando a opcao estiver ligada.
6. O comando `Dar item` do menu (`menuBolsa.js:397-423`) continua funcionando como hoje, escolhendo o aliado destinatario no proprio menu.
7. Com a opcao desligada, toda a logica de itens volta exatamente ao comportamento atual, ancorada no lider.

### 4.4 Mira tatica seguindo o ator

A mira e o proprio ataque precisam mudar juntos, para o retículo nao apontar um inimigo enquanto o golpe acerta outro.

1. A origem da grade e do feixe passa a ser `gridX`/`gridY` do ator da vez, e a direcao vem de `linha` desse ator (`hud.js:155-255`). A sala usada no calculo e a do ator, nao a do lider.
2. `segurandoMira` deixa de ser exclusivo de `Player` (`player.js:19-20`) e passa a existir nos quatro atores. So o ator da vez pode estar com a mira armada.
3. Shift arma a mira do ator da vez; Shift + WASD/setas apenas vira o ator; soltar Shift desarma. As funcoes `_elegiveisMira()`, `ciclarAlvoMaisProximo()` e `retravarAlvoNaDirecao()` calculam candidatos e distancias a partir do ator da vez.
4. O alvo travado `window.alvoMiraAtual` e o indice `engineControles.indiceAlvoMira` sao recalculados para o ator da vez. Ao passar a vez para outro membro, a mira e desarmada, `alvoMiraAtual` e `indiceAlvoMira` sao limpos; para mirar novamente, basta pressionar Shift de novo.
5. O ataque disparado por F ou Alt+WASD usa o ator da vez como atacante em todo o caminho: `alvoNaVisaoDoOlhar(ator)`, `atacanteRef`, `calcularEExecutarAtaque()` e `registrarAcaoJogador()`. O golpe continua resolvendo o alvo pela linha de visao do atacante, e nao por `alvoMiraAtual`, como hoje.
6. A roda de habilidades (Alt) e as teclas Alt+WASD leem as skills equipadas do ator da vez, nao as do lider.
7. As barras de vida dos inimigos na visao da mira continuam aparecendo somente com a mira armada, agora centradas no ator da vez.
8. A limpeza da mira na morte do alvo travado (`entidades.js:1677-1680`) e no reancoramento da equipe (`jogo.html:600-601`) continua valendo para qualquer ator.
9. `window.alvoMiraAtual` continua alimentando a coordinacao de fogo concentrado da IA (`pokemonai.js:2132-2176`). Como a IA dos aliados esta inibida com a opcao ligada, isso nao tera efeito pratico nesse modo.

### 4.5 Condicoes de contorno

- Membro morto nao recebe turno; a fila pula para o proximo vivo.
- Se todos os membros estiverem incapazes de agir, a rodada avanca para o inimigo normalmente.
- Alternar a opcao com o menu de pausa aberto nao consome turno e nao altera a fila em andamento; a mudanca vale a partir da proxima rodada.
- Abrir qualquer menu (bolsa, habilidades, organizacao) continua travando o input como hoje.
- Trocar de ator sempre desarma a mira, mesmo que Shift esteja pressionado; o repeat do Shift nao deve rearma-la automaticamente.

## 5. Pontos de toque no motor

| Arquivo | Mudanca | Risco |
|---|---|---|
| `jogo.html` | Declarar `window.controlarEquipe = false` ao lado de `window.modoAutomatico`; centralizar a camera no ator controlado; manter a limpeza global da mira ao reancorar; atualizar cache-busting dos scripts alterados | Alto: camera e inicializacao global |
| `src/turns/turnos.js` | Faccao `PLAYER` incluir os quatro quando ligado; `FRIEND` vazio; avanco `PLAYER -> FOE`; sincronizar estado e registrar a acao com o ator da vez | Alto: coracao da fila de turnos |
| `src/input/controles.js` | Resolver o ator controlado e mirar nele movimento, ataque, espera, habilidades, itens, Shift, ciclo de alvo e validacoes de HP e prontidao | Alto: 93 referencias a `window.player` no arquivo |
| `src/ui/hud.js` | Grade, feixe, retículo e barras de vida da mira passam a usar o ator da vez | Alto: origem, sala, raio e direcao hoje vem do lider |
| `src/world/itensChao.js` | `usarItemDoInventario()`, `consumirItemDoChao()` e curas/PP passam a mirar o ator da vez quando ligado | Alto: HP global `window.heroiHP` marca hoje os efeitos no lider |
| `src/ui/menuGround.js` | Itens do chao/grupo miram o ator da vez quando ligado | Medio |
| `src/entities/player.js` e `src/entities/entidades.js` | `segurandoMira` disponivel nos quatro atores; virada pendente e limpeza na morte continuam genericas | Medio |
| `src/combat/attackArea.js` | `alvoNaVisaoDoOlhar()` ja recebe o atacante; garantir que o chamador passe o ator da vez | Medio |
| `src/combat/SkillLogic.js` | Faccoes dos aliados controlados continuam sendo tratadas como time do jogador | Medio |
| `src/ui/skillWheel.js` | Roda de habilidades mostra as skills do ator da vez | Medio |
| `src/entities/pokemonai.js` | Inibir IA dos aliados enquanto a opcao estiver ligada; fogo concentrado segue `alvoMiraAtual` do ator | Medio-alto |
| `src/ui/menuPausa.js` | Nova linha em `OPCOES`, ramo em `confirmar()`, descricao do menu principal atualizada | Baixo |
| `src/core/saveSystem.js` | Nenhuma mudanca: opcao e mira nao sao serializadas | Nenhum |
| `tools/test_menu_pausa_headless.cjs` | Atualizar asserts da ordem de `OPCOES` e navegacao | Baixo |
| `tools/test_fase_jogador_equipe_headless.cjs` | Teste novo da mecanica e da mira | Baixo |
| `CHANGELOG.md` | Entrada da nova opcao | Baixo |

## 6. Validacao planejada

1. Teste headless novo: ordem dos quatro turnos, nenhum turno `FRIEND`, ator do input, inibicao da IA, camera no ator, opcao desligada mantendo comportamento atual, membro morto pulado, tatica sem efeito enquanto ligada.
2. Teste headless da mira: origem da grade e do feixe no ator da vez, retículo calculado a partir dele, ataque com `atacanteRef` e `alvoNaVisaoDoOlhar` do ator, roda de skills do ator, limpeza de `alvoMiraAtual` e `indiceAlvoMira` ao trocar de ator.
3. Teste headless da bolsa: cura, PP, status, orbes e itens equipaveis aplicam no ator controlado; HP do lider permanece intacto; com a opcao desligada, os itens voltam a aplicar no lider.
4. Teste de menu de pausa existente atualizado e verde.
5. Suite headless completa, comparando as falhas com a linha de base conhecida (`test_menu_pausa_headless.cjs` e `test_temas.js` ja falhavam antes desta mudanca).
6. Validacao no navegador pelo assistente, servindo o checkout com cache-busting: ligar a opcao, percorrer os quatro turnos, confirmar que o inimigo so entra depois do quarto, confirmar que camera e mira acompanham o ator, que o golpe acerta o alvo indicado pela mira e que um item curativo aplica no ator controlado, e desligar voltando ao comportamento original.
7. Confirmar que nenhum campo novo aparece no checkpoint e que o lider salvo permanece o mesmo.

## 7. Fora de escopo

- Trocar a identidade de `window.player` ou reordenar a equipe salva.
- Usar teclas 1 a 4 ou ombros do gamepad.
- Mostrar HP/retrato do aliado no card principal.
- Persistir a opcao no save.
- Implementar `MapNoSwitchEvent` / bloqueios de mapa do PMDO.
- Mira por mouse/ponteiro no mapa.
- Modificar regras de dano, status, itens ou taticas além da inibicao necessaria.
