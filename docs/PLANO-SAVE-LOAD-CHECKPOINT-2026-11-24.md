# Plano de Save/Load como checkpoint de entrada de andar

Data: 2026-11-24
Status: checkpoint de entrada de andar entregue e validado; lobby visual preservado

## 1. Modelo mental

O save não é "suspender a run". É um checkpoint tirado no instante em que o jogo está prestes a gerar um mapa.

Regra: tudo que pertence ao andar atual é descartado; tudo que pertence ao progresso do jogador é salvo.

Na volta, o jogo gera um mapa novo para o andar salvo e reaplica o progresso. O jogador entra no andar pelo spawn, como se tivesse acabado de descer a escada.

Consequência aceita: se o jogador fechar o navegador no meio de B5F, volta para o início de B5F com o progresso que tinha ao entrar em B5F. Itens do chão, inimigos, armadilhas, loja, dano sofrido e turnos dentro de B5F não voltam.

## 2. Decisões do dono do jogo

1. Não salvar o mapa inteiro.
2. Não salvar a fog of war, já que o mapa não é salvo.
3. O ponto de âncora é sempre antes de entrar no mapa.
4. Botão de apagar save fica no DevToolkit.
5. Manter todos os arquivos de teste no repositório; apenas não deixar resíduos (código morto, log temporário, arquivo temporário) no código criado.

## 3. Mudanças em relação ao plano de suspensão de run

| Item | Plano anterior | Agora |
|---|---|---|
| Mapa | Salvar matriz 42x32 | Não salvar; gerarNovoMapa na carga |
| Fog | Salvar névoa | Não salvar; minimap.reiniciar na carga |
| Inimigos do andar | Salvar DTOs | Não salvar; povoarAndar recria |
| Itens no chão | Salvar | Não salvar; spawnDoAndar recria |
| Armadilhas/loja | Salvar | Não salvar; gerar recria |
| Turnos | Salvar rodada | Não salvar; reset para AGUARDANDO_PLAYER |
| Ponto de gravacao | Varios (escada, timer, unload) | So antes de gerar mapa |
| Botao apagar | DevToolkit | DevToolkit, com confirmacao |

## 4. Estrutura do save

Chave: pomd_idle_save_v1

```js
{
  saveVersion: 1,
  gameVersion: "05931f05",
  savedAt: "2026-11-24T...Z",
  motivo: "inicio" | "escada" | "continuar" | "manual",
  data: {
    player: { /* DTO do lider */ },
    aliados: [ /* DTOs dos aliados vivos */ ],
    global: {
      andarAtual: 3,
      ouro: 120,
      dungeonId: null,
      inventario: [{ id, sprite, qtd }],
      modoAutomatico: false,
      _aliadoInicialCriado: true,
      mapaDebugSemCriaturas: false
    }
  }
}
```

### DTO de ator (lider e aliados)

```js
{
  nome, nivel, expAtual, expProximoNivel,
  hpAtual, hpRemainder, vidaMaximaBase, vidaMaximaExtra,
  atkFisicoUsuario, atkMagicoUsuario, defFisicaAlvo, defMagicaAlvo, velocidade,
  tiposElementais: ["ELÉTRICO"],
  intrinsic: "static",

  statusAtual, statusCount, statusTickCount,
  statusAttackedThisTurn, statusWalkedThisTurn, paralyzeRecent,

  learnedSkillIds: [/* ids numericos */],
  equipadas: [id, id, null, null],
  skillCharges: { "30": 12 },
  skillInstances: { "30": { enabled, sealed, charges, maxCharges } },

  gridX, gridY, linha,
  turnUsed, turnWait, movementSpeed,
  estaMorrendo: false, dead: false
}
```

Campos extras de aliados:

```js
{
  taticaId: "stick_together",
  podePegarItens: true,
  equipadoItem: null,
  specifiedSkills: null,
  spawnIntrinsic: null,
  spawnFeatures: null,
  itemSpawn: null,
  ehAliado: true, aliado: true, ehInimigo: false
}
```

Regras do DTO:
- window.heroiHP e restaurado a partir de hpAtual, com clamp em obterVidaMaxima.
- skillInstances e a fonte de verdade dos PP; skillCharges e espelhado.
- Aliados com estaMorrendo, dead ou HP zero sao filtrados na coleta.
- Inimigos nao entram no save.

## 5. Pontos exatos de gravacao

### Partida nova

Dentro de iniciarPartidaComDungeon:

```js
window.andarAtual = 1;
if (window.zoneLoader?.carregar) await window.zoneLoader.carregar();
window.zoneLoader.definirDungeonSelecionada(dungeonId || null);
window._dungeonSelecionadaId = dungeonId || null;

// criar lider + aplicar estado (se vier de save)

window.saveSystem.salvar("inicio"); // ANCORA: ainda antes de gerar mapa

const novoMapa = window.dungeon.gerarNovoMapa(42, 32);
```

### Descida de escada

Dentro de descerAndar:

```js
window.andarAtual = proxAndar;

window.saveSystem.salvar("escada"); // ANCORA: ainda antes de gerar mapa

const novoMapa = window.dungeon.gerarNovoMapa(42, 32);
```

### Continuar

Depois de aplicar os DTOs e antes de gerar o mapa:

```js
window.saveSystem.salvar("continuar");
```

### O que nao grava

Nao ha visibilitychange, beforeunload nem timer automatico. Gravar fora da ancora viola a decisao 3.

## 6. Lobby (antes de escolher o mapa)

Fluxo alvo:

```text
carregamento -> selecao de lider -> CASA / LOBBY -> selecao de dungeon -> mapa
carregamento com checkpoint -> CASA / LOBBY (lider e aliados salvos) -> CONTINUAR -> mapa do andar salvo
```

O lobby nao e um menu estatico. E uma casa no estilo PMD: piso de madeira, mesa de toco, cadeiras, quadro de missoes, baú, vasos e a casa da equipe ao fundo. No inicio so o lider escolhido fica andando pela sala, com sprite e animacao reais. Aliados vivos presentes em window.listaAliados tambem entram na cena. Com checkpoint e sem sessao ativa, a casa usa o lider e os aliados salvos, sem pedir a escolha de lider novamente (login de jogo online). O cache `pomd_idle_lider_v1` e gravado no instante da escolha e lido antes da tela de selecao: recarregar abre o lobby com o lider escolhido mesmo sem ter entrado na dungeon. Sem nenhum dado salvo, a selecao de lider permanece como antes.

Botoes do lobby:

- CONTINUAR: le o save, usa a equipe salva e entra no mapa do andar salvo. Desabilitado quando nao ha checkpoint.
- ABRIR MAPAS: esconde a casa e chama a selecao de dungeon existente; escolher dungeon comeca partida nova e sobrescreve o save na ancora.
- VOLTAR: volta para a selecao de lider.

Validacao headless da cena visual (2026-11-24): nova partida com somente o lider; recrutamento de Bulbasaur no mapa; retorno ao lobby com lider e aliado andando; 0 erros no console.

Validacao do checkpoint (2026-11-24): `tools/test_save_headless.cjs` cobre DTOs reais, PP em skillInstances, slots, status, window.heroiHP, aliados, globais, cache do lider e casos negativos. Smoke test no navegador: save `inicio` ao entrar na dungeon, `escada` ao descer para B2F, recarga com CONTINUAR habilitado e restaurando andar/dungeon/HP, motivo `continuar` no envelope, entrada automatica no lobby com o lider salvo (tela de lider oculta), escolha de lider seguida de recarga abrindo o lobby direto via cache sem checkpoint, CONTINUAR iniciando jornada no B1F, APAGAR SAVE removendo as duas chaves, SALVAR/APAGAR no DevToolkit com confirmacao, 0 erros e 0 avisos no console.

Apagar save permanece no DevToolkit, com confirmacao.

## 7. Fluxo de carregamento

```js
async function iniciarPartidaComDungeon(dungeonId, save = null) {
  // 1. Zona
  await window.zoneLoader.carregar();
  const idFinal = save ? save.data.global.dungeonId : dungeonId;
  window.zoneLoader.definirDungeonSelecionada(idFinal);
  window._dungeonSelecionadaId = idFinal || null;
  window.andarAtual = save ? save.data.global.andarAtual : 1;

  // 2. Lider: o nome vem do save, nao da tela de selecao
  const nome = save ? save.data.player.nome : window._liderSelecionado.nome;
  const xmlConfig = save
    ? await window.animDataLoader.carregar(nome)
    : window._liderSelecionado.xmlConfig;
  window.player = new Player(0, 0, nome, xmlConfig);
  if (save) window.player.aplicarSaveDTO(save.data.player);
  window.aiLider = new PokemonAI(window.player, true);
  window.aiInimigo = new PokemonAI(window.player, false);

  // 3. Progresso global
  window.ouro = save.data.global.ouro;
  window.inventarioJogador = save.data.global.inventario.map(copia);
  window.modoAutomatico = save.data.global.modoAutomatico;
  window._aliadoInicialCriado = save.data.global._aliadoInicialCriado;

  // 4. Aliados: construtor real + aplicacao do DTO
  for (const dto of save.data.aliados) {
    const xml = await window.animDataLoader.carregar(dto.nome);
    const a = new InimigoSelvagem(0, 0, dto.nome, () => xml,
      dto.taticaId, dto.nivel, dto.specifiedSkills, dto.spawnIntrinsic,
      dto.spawnFeatures, dto.itemSpawn);
    a.aplicarSaveDTO(dto);
    a.ehInimigo = false; a.ehAliado = true; a.aliado = true;
    window.listaAliados.push(a);
  }

  // 5. ANCORA
  window.saveSystem.salvar("continuar");

  // 6. Mapa novo do andar salvo
  const novoMapa = window.dungeon.gerarNovoMapa(42, 32);
  reancorarEquipeNoSpawn(novoMapa.spawnLider);

  // 7. Conteudo do andar (sempre regenerado)
  await povoarAndar(novoMapa.spawnsInimigos);
  window.itensChaoManager.spawnDoAndar(window.andarAtual);
  window.trapEngine.gerar(window.dungeon, window.andarAtual);
  window.shopSystem.gerarLojaNoAndar(window.andarAtual, window.dungeon.mapaAtual);
  window.minimap.reiniciar();
  window.turnos.numeroRodada = 1;
  window.turnos.mudarEstado("AGUARDANDO_PLAYER", "Checkpoint restaurado");

  // 8. HUD e loop
  window.hud.atualizarHPDisplay();
  window.jogoIniciado = true;
  canvas.focus();
  desenhoCompletoLoop();
}
```

reancorarEquipeNoSpawn(spawn) sera extraido do bloco atual de descerAndar (linhas 552-618) para evitar duplicacao.

## 8. Arquivos e funcoes

### Novo: src/core/saveSystem.js

| Metodo | Responsabilidade |
|---|---|
| static KEY, static VERSION | pomd_idle_save_v1, 1 |
| temSave() | checa existencia no localStorage |
| salvar(motivo) | coleta DTOs, monta envelope, setItem com try/catch |
| carregar() | getItem, JSON.parse, validar, migrar |
| apagar() | remove apenas a chave do save |
| _coletar() | chama toSaveDTO de player/aliados e le globais |
| _validar(save) | tipos, limites, saveVersion, nome do lider, andar |
| _migrar(save) | preenchimento de defaults; hoje so placeholder |
| _preservarCorrompido(raw) | grava pomd_idle_save_corrupt_<timestamp> sem apagar o original |

Carregado em jogo.html depois de src/debug/dev.js, com cache-bust v=20261124_save_v1.

### src/entities/entidades.js

- Personagem.prototype.toSaveDTO()
- Personagem.prototype.aplicarSaveDTO(dto)
- InimigoSelvagem.prototype.toSaveDTO()
- InimigoSelvagem.prototype.aplicarSaveDTO(dto)

### src/entities/player.js

- Player.prototype.toSaveDTO()
- Player.prototype.aplicarSaveDTO(dto): reaplica e sincroniza window.heroiHP
- Nao recalcular learnset na carga

### jogo.html

- script do save system
- tela #tela-lobby entre lider e selecao de dungeon
- iniciarPartidaComDungeon(dungeonId, save = null)
- reancorarEquipeNoSpawn(spawn)
- saveSystem.salvar("escada") em descerAndar
- window.continuarSave() e window.novaPartida()
- cache-bust nos arquivos alterados

### src/debug/dev.js e painel em jogo.html

Nova secao Save no #dev-toolkit-panel:

- SALVAR CHECKPOINT
- APAGAR SAVE (com window.confirm)

## 9. Validacao e testes

Arquivos de teste existentes permanecem. Novo arquivo: tools/test_save_headless.cjs, tambem mantido no repositorio.

Cobertura:
1. Montar lider Pikachu nivel 12, dois aliados, bolsa com 3 itens, ouro 120, andar 4, dungeon id.
2. salvar() e ler JSON de um localStorage simulado.
3. Zerar globais.
4. carregar() e aplicar DTOs.
5. Asserts de nivel, EXP, window.heroiHP, PP, slots, status, aliados, bolsa, ouro, andar, dungeon id.
6. Casos negativos: JSON invalido, saveVersion futura, ID de skill desconhecido, save corrompido preservado.

Estatica:
- node --check em saveSystem.js, entidades.js, player.js, dev.js
- git diff --check

Navegador:
- Ctrl+F5, nova partida, ganhar EXP, coletar item, descer andar, recarregar, Continuar no lobby
- Conferir nivel/HP/PP/slots/bolsa/ouro/andar/dungeon/aliados e mapa recem-gerado

## 10. Limitacoes documentadas

- Checkpoint, nao suspensao: inimigos, itens no chao, armadilhas, loja, fog e turnos do andar corrente nao voltam.
- So grava na ancora: fechar no meio do andar preserva o ultimo checkpoint.
- Aliados mortos nao retornam.
- Escolher outra dungeon comeca partida nova e sobrescreve o save.
- Save corrompido nunca e apagado automaticamente; uma copia e preservada.
- Saida antecipada (Menu de pausa, 2026-11-24): `FUGIR` consome 1 Orbe de Fuga e `SAIR` pede confirmacao; ambos voltam ao lobby sem apagar o checkpoint. `CONTINUAR` retoma o mesmo andar e regera o mapa. O nome da dungeon/zona e o andar aparecem no Menu e no HUD para identificar o mapa escolhido.
