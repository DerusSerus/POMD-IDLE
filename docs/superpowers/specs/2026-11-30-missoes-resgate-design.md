# Missoes de resgate no POMD Idle e correcao do Gerenciar — desenho

Data: 2026-11-30
Item do roadmap: 13 (Missões de Resgate), hoje pendente.
Autoridade: conversa com o dono do jogo em 2026-11-30.
Escopo ampliado a pedido do dono: inclui a correcao do botao LIBERAR do Gerenciador da equipe.

## Intenção

Trazer para o IDLE uma versão jogável de missão de resgate, sem correio e sem combate. O dono pediu: missões aleatórias, um Pokémon sorteado que aparece com chance em certos andares, o jogador interage com ele apertando F olhando na direção dele, o alvo sai da dungeon e não aparece mais, e ao fim da corrida aparece o aviso de concluída com recompensa. O board mostra quatro cards verticais com retrato do Pokémon, dungeon e recompensa; só uma missão pode estar ativa; os quatro cards só são sorteados de novo depois de uma quantidade fixa de dungeons concluídas. No meio desse escopo o dono pediu também para ajustar o LIBERAR do Gerenciador da equipe, que hoje não remove o Pokémon de vez.

## Por que

É o item 13 do roadmap e completa o ciclo de "mundo vivo" depois de recrutamento, aliado seguidor e save. A versão canônica do PMDO (correio SOS/A-OK, `BaseRescueMail`, `RescueEvent`) depende de outro jogador, o que não existe aqui. A adaptação descrita pelo dono preserva a ideia de resgatar um Pokémon perdido dentro da masmorra.

## Objetivos

- Board com 4 cards sorteados, cada um com retrato, nome do Pokémon, dungeon/faixa de andar e recompensa.
- Uma missão ativa por vez; aceitar um card impede aceitar outro até a conclusão.
- Alvo da missão aparece só em andares elegíveis, com chance, e vaga pelo andar como NPC.
- Sem batalha com o alvo: F olhando para ele resolve o resgate e o remove da dungeon para sempre naquela corrida.
- Fim da dungeon com resgate bem-sucedido: aviso de missão concluída, Poké, berries básicas e fama progressiva conforme a dificuldade do mapa.
- Contador de dungeons concluídas; ao atingir o limite, os 4 cards são sorteados de novo.
- LIBERAR no Gerenciador remove o Pokémon de vez: sai do time, não entra na base, não aparece na casa e não volta no save.

## Não objetivos

- Correio SOS/A-OK, `RESCUE/INBOX`, `RESCUE/OUTBOX`, menús de correio do RogueEssence e multijogador.
- Combate, captura ou recrutamento do alvo.
- Novos sprites: usar retratos existentes via `PortraitRend.js` e `Tile_Rescue.png`, já presentes.
- Sistema de pontos de resgate/Paradise Points da Bulbapedia: a progressão pedida pelo dono é de fama/rank, não desses pontos.

## Antiobjetivos (o que seria falha mesmo funcionando)

- O alvo reaparecer por reposição de inimigos ou em outro andar da mesma dungeon.
- O jogador poder aceitar duas missões ao mesmo tempo.
- O resgate acontecer sem o jogador olhar para o alvo e apertar F.
- Inventar uma regra canônica de recompensa e apresentá-la como se viesse do PMDO.

## Restrições e referências

- Projeto ativo: `F:\POMD IDLE`, branch `main`, servidor do dono em `http://127.0.0.1:8001/jogo.html`. Não abrir outro servidor.
- Arquivos em edição do dono que não podem ser tocados nesta fatia: `src/debug/dev.js`, `src/ui/organizacaoEquipe.js`, `src/ui/menuHabilidades.js`, `src/wiki/wiki.js`, `wiki.html`, `src/combat/attackArea.js`, `assets/particle/particles-manifest.js`, `assets/ui/type_icons/*.png`, `data/auditoria_fx.json`, `data/monster_gen1_auto.json`, `data/skills_emitter_fx_data.js`, `data/skills_hitbox_full.json`, `data/terrenos_zone.json`, mais os diretórios `SpriteCollab/` não rastreados. Conferir `git status` antes de editar.
- Fluxo obrigatório: TDD RED/GREEN por fatia, cache-busting em todo JS tocado, suíte completa `tools/test_*_headless.cjs` + `tools/test_traps.js`, texto PT-BR sem emojis, pergunta ao dono ao final se consegue testar no navegador.
- Recompensa canônica consultada: `RogueEssence/RogueEssence/Menu/Rescue/SendHelpMenu.cs:159-166` (dinheiro vai para o banco; item volta para o inventário) e `RescueMenu.cs:129-145` (oferecer dinheiro ou item). Bulbapedia, página Rescue Team ranks: recompensa em Poké por rank começando em 100 no E e subindo de 100 em 100. Isso justifica Poké + item como recompensa; a conversão em fama é pedido explícito do dono, não regra canônica.
- Estado canônico do NPC andante: `MakeNeutralEvent` (`third_party/PMDC/PMDC/Dungeon/GameEffects/BattleEvent/BattleEvent.cs:470-517`) transforma o mob em facção neutra (`Faction.Friend`), aplica a tática `slow_wander` (`third_party/PMDOSetup/PMDO/Data/AI/slow_wander.json`: WaitPeriodPlan, FollowLeaderPlan, ExplorePlan, WaitPlan, todos com alcance de ataque/status zero e `AbandonRangeOnHit: false`), limpa os eventos e instala o script de interação. `MobSpawnInteractable` (`MobSpawnExtra.cs:787-823`) instala esses eventos na spawn e o comentário canônico diz que só se aplica a aliados ou mobs neutros. A interação segue `ProcessAllyInteract` (`DSceneMap.cs:612-627`), que dispara os eventos do alvo sem atacar. Isso substitui qualquer guarda de imunidade inventada.
- Referência adicional: `mission_target` existe como tática canônica em `Data/AI/mission_target.json` e em `src/entities/pokemonai.js:1652` (WaitPeriodPlan + ExplorePlan + WaitPlan); porém o comportamento de NPC neutro que não luta é o de `slow_wander`, usado pelo `MakeNeutralEvent`.
- Dados do motor: `data/zone_spawns.json` tem `nivelPMDO` por zona (fonte de dificuldade disponível); `src/data/itensPmdo.js` tem `berry_oran` e `berry_leppa` (grafia do nosso dataset para a Lepa Berry); `src/entities/aiFlags.js:42` tem `mission_target`; `src/core/rankSystem.js` expõe `definirFama()`; `src/core/saveSystem.js` serializa `data.global`.
- Hoje F é ataque básico em `src/input/controles.js:382`, com prioridade de menus acima dele; a interceptação do resgate precisa respeitar essa prioridade.

## Abordagens consideradas

1. **Alvo como NPC neutro que vaga, resgate por F olhando (escolhida).** Aproveita o estado canônico de mob neutro com `slow_wander` e eventos de interação, retratos, save e tela de resultado. Custo: criar a interação por tecla e manter o alvo fora da cota de reposição. É a única que corresponde ao que o dono descreveu.
2. **Marcador `tile_rescue` canônico.** O `RescueSpawner.cs` do PMDO coloca o tile mais uma Monster House. Aqui o motor só trata tiles como armadilhas e map statuses; daria trabalho novo de pipeline de tile e não haveria o Pokémon para interagir. Descartada.
3. **Resgate ao derrotar o alvo.** Mais barata, mas contradiz "sem batalha" e "aperta F olhando para ele". Descartada.

## Como ficou decidido

### Estado e persistência

- Novo módulo `src/core/missoes.js`, exposto em `window.missoes`, com: `inicializar()`, `estado()`, `aceitar(id)`, `resgatar(alvo)`, `registrarFimDungeon()`, `resetSeNecessario()`.
- Estado serializado em `saveSystem` dentro de `data.global.missoes`: cards atuais (4), missão ativa (ou null), contador de dungeons concluídas e sinal de resgate na corrida atual. Save antigo sem o campo é normalizado para o estado inicial.
- Só uma missão ativa. Aceitar outro card enquanto houver ativa é recusado com mensagem curta no log.
- Decisão do autor do desenho: o contador de dungeons concluídas avança para qualquer dungeon que termina, não só para a zona da missão.
- Decisão do autor do desenho: se o limite de 8 for atingido enquanto ainda houver missão ativa não resgatada, o reset fica pendente e só acontece quando essa missão for resolvida; nunca se cria uma missão órfã.

### Board

- Novo `src/ui/quadroMissoes.js` mais um container em `jogo.html`, dentro do lobby, sem tocar em `src/ui/lobby.js` além do necessário para abrir o quadro.
- Ponto de entrada único: o quadro `Mission_Board.png` que o lobby já desenha em `src/ui/lobby.js:76`; não é preciso adicionar interação no modo cidade.
- Quatro cards verticais lado a lado: retrato em cima, nome do Pokémon, dungeon e faixa de andar embaixo, linha de recompensa com Poké, berries e fama, e botão ACEITAR.
- Card concluído/ativo recebe destaque textual simples, sem emoji.
- Decisão do autor do desenho: as espécies vêm do pool da zona sorteada em `data/zone_spawns.json`, filtradas por retrato disponível, com fallback para outra espécie da mesma zona se não houver retrato. Isso mantém coerência entre card, dungeon e faixa de andar.

### Spawn e comportamento do alvo

- No acesso a um andar elegível da missão ativa, uma chance sorteia a aparição do alvo em tile livre, preferencialmente fora do campo de visão inicial, como faz `RespawnInimigos`.
- O alvo entra como mob neutro, equivalente ao `MakeNeutralEvent` do PMDO: time de facção amiga, tática `slow_wander` (espera, segue o líder, explora e espera, sem alcance de ataque ou status), e evento de interação instalado como em `MobSpawnInteractable`. No motor, isso vira a flag `alvoMissao: true` e um `taticaId` de ambiente neutro; não se cria guarda de imunidade em `receberDano`.
- Consequência do pedido "não vai ter batalha": por ser neutro, o alvo não entra na seleção de alvos de ataque da IA nem na cota de mobs inimigos; a tecla F sobre ele dispara o evento de resgate em vez do ataque básico.
- Enquanto `alvoMissao` estiver vivo, a reposição de inimigos deve ignorá-lo no cálculo da cota, para não duplicar o alvo.
- Se o jogador trocar de andar sem resgatar, o alvo não reaparece em outro andar; a missão continua ativa para tentativa na próxima entrada da mesma faixa.

### Interação

- Em `src/input/controles.js`, antes da chamada de `executarAtaqueBasicoDirecional()`, se houver missão ativa e um alvo com `alvoMissao` exatamente no tile à frente, na direção do olhar do líder, a tecla F resolve o resgate e consome a ação do turno; caso contrário, o fluxo atual de ataque continua igual.
- Resgate remove a entidade da dungeon, marca a missão como resgatada e escreve mensagem curta no log.

### Conclusão e recompensa

- No fluxo de fim de dungeon de `jogo.html`, se a missão ativa estiver resgatada: creditar Poké em `window.ouro`, adicionar `berry_oran` e `berry_leppa` ao inventário respeitando capacidade, chamar `rankSystem.definirFama(fame + ganho)`, escrever aviso de missão concluída e incrementar o contador.
- Decisão do dono: depois do resgate, qualquer uma das três formas de saída conclui a missão e paga a recompensa cheia, sem redução. As formas são `concluida`, `fugir`/`escapou` (inclui Orbe de Fuga e recarga da página) e `derrota`. A penalidade de abandono do motor continua valendo para o inventário e o ouro normais, mas nunca reduz a recompensa da missão.
- A recompensa de fama cresce com a dificuldade do mapa, medida pelo `nivelPMDO` da zona da missão. Esta é uma decisão do dono; o motor de rank apenas recebe o valor absoluto, como documentado em `rankSystem.js`.
- A contagem de dungeons para o reset só avança quando a dungeon termina; resgatar dentro dela não basta para trocar os cards.
- O filtro de `registrarFimDungeon()` aceita os três motivos de saída acima e não distingue fuga com ou sem penalidade para a recompensa da missão.

### Correcao do Gerenciar: LIBERAR remove de vez (incluida no mesmo plano)

Causa raiz confirmada no navegador 8001 e no teste headless: `_confirmarLiberar()` marca a entrada como base, chama `_persistir()` e depois faz `window.baseAliados.push(dtoLiberado)`. Com isso o save guarda uma copia na base, a memoria viva guarda outra e `unirBaseComSave()` conta por nome, fazendo o Pokemon aparecer duas vezes na casa. Alem disso, a cena do lobby nao e remontada no momento da liberacao.

Decisao do dono: LIBERAR remove o Pokemon de vez. Nao entra na base, nao aparece na casa e nao volta no save.

- Texto do modal: trocar "Liberar ... para a base? O progresso do aliado sera mantido." por aviso curto de remocao permanente, sem prometer base.
- `_confirmarLiberar()`: remover a entrada de `this.entradas` antes de `_persistir()`, para que `salvarOrganizacao()` grave o time e a base sem aquele Pokemon. Nao fazer `push` em `window.baseAliados`.
- O comando vale para o Pokemon que estiver no time ou na base; lider e favorito continuam bloqueados, como hoje.
- Remover da memoria viva sem depender apenas do nome, porque nomes repetidos sao individuos distintos; usar a referencia da entrada quando possivel.
- Depois de remover e salvar, atualizar a cena da casa reaproveitando a rotina que monta o elenco em `mostrarLobby()` (`LobbyCena.definirEquipe`), sem duplicar a logica de `unirBaseComSave()`.
- Cache-busting nos JS tocados e suite completa antes de publicar.
- TDD: reescrever `tools/test_gerenciador_liberar_headless.cjs` para o novo contrato. O teste atual espera que o Pokemon va para a base e deve falhar (RED) antes da correcao. O contrato GREEN cobre: saida do time, nenhuma entrada na base, save sem o Pokemon, memoria viva sem duplicata e aviso de remocao permanente.

### Números iniciais (decisões do autor do desenho, ajustáveis pelo dono)

- Cards sorteados: 4; missões ativas simultâneas: 1.
- Reset dos cards: após 8 dungeons concluídas.
- Chance de aparição por andar elegível: 25%.
- Faixa de andar por card: 3 andares consecutivos dentro da zona sorteada.
- Recompensa base: 100 Poké por nível de dificuldade; 1 Oran Berry e 1 Lepa Berry; 10 de fama por nível de dificuldade.
- "Nível de dificuldade" é um tier derivado de `nivelPMDO`, não um campo novo inventado no dado canônico.

## O que fica para quem for implementar

- Definir o tier exato a partir de `nivelPMDO` e a fórmula final dos valores, preservando os números acima como ponto de partida.
- Escolher a posição exata do container do quadro no HTML e o CSS dos cards, usando os padrões visuais já existentes.
- Decidir se a fanfare `missaoCompleta` de `src/audio/audioManager.js`, hoje inativa, será ativada na conclusão.
- Ajustar o desenho do retrato e da borda para caber nos quatro cards sem alterar arquivos em edição do dono.
- Escrever o plano de execução com fatias TDD e cache-busting antes de tocar no código.
