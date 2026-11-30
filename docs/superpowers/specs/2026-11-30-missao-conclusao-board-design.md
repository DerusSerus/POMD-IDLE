# Entrega da missao de resgate pelo Board — desenho curto (2026-11-30, revisado)

## Intencao

O dono quer que a recompensa da missao de resgate seja recebida ao abrir o quadro do lobby e apertar CONCLUIR. O pagamento automatico no final da dungeon sai. Depois de entregar, o card fica cinza no quadro e so troca quando completam 8 dungeons.

## Objetivos

- O resgate continua acontecendo na dungeon com F olhando para o alvo, sem batalha obrigatoria.
- Ao voltar para a casa, o jogador abre o Board e entrega a missao com o botao CONCLUIR.
- O pagamento acontece uma unica vez, no clique, e o save registra ouro, itens, fama e o card ja entregue.
- O card entregue fica cinza e permanece visivel; os outros cards podem ser aceitos na hora.
- Os 4 cards so sao substituidos ao completar 8 dungeons.
- O card traz a dungeon onde o alvo aparece. A chance e baixa nos primeiros andares e chega a 100% perto dos ultimos.

## Nao objetivos

- Nenhum pagamento em `sairDaDungeon`, na tela de resultado ou na saida por recarga.
- Correio SOS, `tile_rescue`, prazo ou penalidade por nao entregar.
- Mudanca nos valores da recompensa ja aprovados.
- Edicao dos arquivos que estao em poder do dono.

## Restricoes

- Texto em PT-BR, sem emojis, sem regra canonica inventada.
- Todo JS tocado recebe cache-busting novo e os testes headless correspondentes sao ajustados.
- Validacao com suite headless completa e `node tools/test_traps.js` antes de publicar.

## Regras do quadro

1. `registrarFimDungeon(motivo)` so valida o motivo, conta a dungeon e aplica o reset; nao paga e nao limpa a missao.
2. `concluirNoBoard()` exige `ativaId`, `resgatada` e card ativo. Devolve `{ concluida: true, especie, nome, dungeon, recompensa }`, marca `concluido: true` no card, limpa `ativaId`, `resgatada` e `alvoResgatado`, e persiste.
3. Clique duplo em CONCLUIR nao paga duas vezes porque o segundo chamado nao encontra `ativaId`.
4. Com o card entregue cinza, `aceitar(id)` continua funcionando nos outros cards.
5. `resetSeNecessario()` troca os 4 cards quando `dungeonsDesdeReset` chega a 8, mesmo havendo card entregue. Nao troca enquanto existe missao ativa.

## Regra do alvo

- `gerarCards()` grava no card a zona sorteada (`zonaId`, `zonaNome`) e `maxAndar` via `zoneLoader.maxAndarDaZona()`. O card passa a cobrir `andarInicio = 1` ate `andarFim = maxAndar`, e o quadro mostra essa dungeon.
- O spawn so acontece se `zoneLoader.zonaDoAndar(andar).id === card.zonaId` e `andar <= card.maxAndar`.
- A chance por andar e: `100%` quando faltam 2 andares ou menos para `maxAndar`; nos demais, `0.25 + 0.75 * (andar - 1) / max(1, maxAndar - 3)`, limitada a 1. Exemplo com 20 andares: 25% no andar 1, cerca de 96% no andar 17 e 100% nos andares 18, 19 e 20.
- `DevSandbox` nao participa do spawn do alvo; ele continua sendo apenas ferramenta de debug. O alvo e criado pelo caminho de gameplay, no próprio `missaoSpawn.js`, espelhando o padrão já usado por `shopSystem.js` para NPCs neutros.
- Os dois chamadores em `jogo.html` passam os tiles candidatos do gerador (`novoMapa.spawnsInimigos`) para `tentarSpawn(candidatos)`. O modulo escolhe um tile livre, carrega o AnimData com `animDataLoader.carregar()`, cria `new InimigoSelvagem(...)` com a tatica `slow_wander`, aplica as marcas de alvo e empurra em `listaInimigos`. Se nao receber candidatos, usa `respawnInimigos.tilesLivresForaDaVisao()`, que tambem e modulo de gameplay.
- `tentarSpawn()` passa a ser assincrono porque o carregamento do AnimData e assincrono; os chamadores em `jogo.html` ja usam `await`.

## Como fica

- `src/core/missoes.js`: novo `concluirNoBoard()`, `concluido` no card e no save, `registrarFimDungeon()` simplificado e `resetSeNecessario()` ajustado.
- `jogo.html`: `concluirMissaoNaSaida` vira `concluirMissaoNoBoard`, chamado pelo Board. Credito em um unico ponto: ouro, `berry_oran`, `berry_leppa`, `definirFama(famaAtual + ganho)`, log curto e `saveSystem.salvar('missao_concluida')` depois dos creditos. Saida e recarga chamam somente `registrarFimDungeon(...)`.
- `src/ui/quadroMissoes.js`: card entregue fica cinza e sem botao de aceitar; card ativo resgatado mostra CONCLUIR; os demais mantem ACEITAR.
- `src/ui/telaResultadoDungeon.js`: sai o bloco que desenhava o aviso de missao concluida.
- `src/world/missaoSpawn.js`: chance crescente por andar e fabrica própria de spawn, sem DevSandbox. `jogo.html` passa os candidatos do gerador nos dois pontos de entrada de andar.
- `src/ui/gerenciadorAliados.js`: LIBERAR passa a remover apenas da lista indicada por `origem`, para nao apagar aliado com mesmo nome na outra lista.
- Motivos `concluida`, `fugir`, `escapou` e `derrota` continuam contando como dungeon, mas nao pagam automaticamente.
