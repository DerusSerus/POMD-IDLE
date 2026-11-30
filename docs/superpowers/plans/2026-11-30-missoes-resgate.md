# Plano de execucao: missoes de resgate e correcao do LIBERAR

Data: 2026-11-30
Desenho aprovado: `docs/superpowers/specs/2026-11-30-missoes-resgate-design.md`
Autoridade: conversa com o dono em 2026-11-30 ("agora pode implementa o plano").

## Contexto para quem executa

- Projeto ativo: `F:\POMD IDLE`. Servidor unico autorizado: `http://127.0.0.1:8001/jogo.html`. Nao abrir outro.
- Antes de cada commit: `git diff --cached --name-only` conferido; incluir somente os arquivos da fatia.
- Nao tocar nos arquivos em edicao do dono (31 arquivos em `git status --short --untracked-files=no`): `assets/particle/particles-manifest.js`, `assets/ui/type_icons/*.png`, `data/auditoria_fx.json`, `data/monster_gen1_auto.json`, `data/skills_emitter_fx_data.js`, `data/skills_hitbox_full.json`, `data/terrenos_zone.json`, `src/combat/attackArea.js`, `src/debug/dev.js`, `src/ui/menuHabilidades.js`, `src/ui/organizacaoEquipe.js`, `src/wiki/wiki.js`, `wiki.html`. Leitura e permitida; edicao, nao.
- TDD RED/GREEN por fatia: escrever o teste primeiro, rodar e ver `FALHA`, so depois implementar.
- Cache-busting: toda vez que um JS for tocado, trocar a `?v=` dele em `jogo.html` e em qualquer teste que compare a string antiga.
- Validacao final de cada fatia: `node tools/test_*_headless.cjs` (todos) e `node tools/test_traps.js`. Ao final, perguntar ao dono se consegue testar no 8001 com Ctrl+F5.
- Texto PT-BR, sem emojis ou simbolos decorativos Unicode.

## Interfaces ja confirmadas (nao precisam ser redescobertas)

- Save: `src/core/saveSystem.js` `_coletar()` serializa `data.global` (linhas 228-249); `_migrar()` normaliza campos novos (linhas 265-310); `carregar()` devolve o envelope. Adicionar `missoes` em `data.global` e normalizar em `_migrar`.
- Fama: `src/core/rankSystem.js:55` `definirFama(valor)` so recebe valor absoluto e chama `saveSystem.salvar('rank')`.
- Itens: `src/world/itensChao.js:332` `adicionarAoInventario(id, qtd)` empilha por id e retorna false se a bolsa estiver cheia. Ids `berry_oran` e `berry_leppa` existem em `src/data/itensPmdo.js`.
- Ouro: `window.ouro`.
- Relatorio: `jogo.html:703` `snapshotDungeon.finalizar(motivoRelatorio)` gera o relatorio passado a `telaResultadoDungeon.abrir(relatorio, callback)`; `motivoRelatorio` e `escapou` para fuga sem penalidade.
- Zonas: `src/data/ZoneLoader.js` `jornada()`, `sortearEspecie(zona)` e `sortearEspecieDoAndar(zona, andar)` devolvem entradas `{ especie, nome, dex, alcanceMin, alcanceMax, nivelMin, rate, ... }`. `nivelPMDO` por zona em `data/zone_spawns.json` (valores 5 a 100; zonas de teste tem -1).
- Retrato: `SpriteCollab/portrait/<dex>/Normal.png`, com dex resolvido por `animDataLoader.obterCaminho(nome)` (mesmo padrao de `src/ui/telaResultadoDungeon.js:71-99`).
- Spawn: `src/debug/dev.js:31` `executarCheatSpawnMob(especie, x, y, tatica, nivel)`Cria `InimigoSelvagem` e empurra em `window.listaInimigos`; `window.DevSandbox.adicionar(...)` e um alias. Tatica `slow_wander` ja existe em `src/entities/pokemonai.js:1587` (WaitPeriodPlan, FollowLeaderPlan, ExplorePlan, WaitPlan, sem ataque).
- Reposicao: `src/world/respawn.js:56` `inimigosVivos()` conta `window.listaInimigos`; `tilesLivresForaDaVisao()` da as ancoras.
- Tecla F: `src/input/controles.js:361` e `executarAtaqueBasicoDirecional()` (linha 605); o vetor do olhar e calculado em 651-657 e o tratamento de Kecleon comeca em 660. Inserir o resgate entre 657 e 660.
- IA inimiga: `src/entities/pokemonai.js:1382` `_alvosFoesVisiveis()` varre `window.listaInimigos`.
- Cena da casa: `jogo.html:531-577` monta lider/time/base e chama `LobbyCena.definirEquipe(...)`; `unirBaseComSave()` esta em `src/world/cidadeEstado.js:282`.
- Quadro do lobby: `src/ui/lobby.js:354` desenha `Mission_Board.png` em `(520,14)`, 72x72; o handler de `pointerdown` esta em 113-134 e so trata o bau.
- Container HTML: `#tela-lobby` em `jogo.html` (linha 407); `#tela-resultado` ja existe com `#resultado-canvas`.

## Fatia A — LIBERAR remove de vez

Objetivo: o botao LIBERAR do Gerenciador remove o Pokemon de vez: sai do time, nao entra na base, nao aparece na casa e nao volta no save. Causa raiz confirmada: `_confirmarLiberar()` faz `push` em `window.baseAliados` depois de salvar e a cena da casa nao e remontada.

- [ ] **Step 1: RED do LIBERAR**

Reescrever `tools/test_gerenciador_liberar_headless.cjs` para o novo contrato. Manter o cenario atual (lider pikachu, time bulbasaur/charmander, base rattata/eevee), mas trocar as asserções das linhas 98-113 por:

- `salvo.aliados` nao contem `bulbasaur` e `salvo.baseAliados` tambem nao contem;
- `window.listaAliados` e `window.baseAliados` nao contem `bulbasaur` (nenhuma duplicata);
- `g.entradas` tem 4 itens e nenhum se chama `bulbasaur`;
- `g.aviso` contem `removido` e nao contem `base`;
- `g.dialogo` e nulo e a selecao continua dentro de `g.entradas`.

Rodar `node tools/test_gerenciador_liberar_headless.cjs`. Esperado: pelo menos 3 `[FALHA]` e `process.exitCode` 1. Registrar a contagem RED.

- [ ] **Step 2: GREEN do LIBERAR**

Em `src/ui/gerenciadorAliados.js`:

- `_desenharModalLiberar()` (607-616): trocar as duas linhas de texto por `Remover NAME de vez?` e `O Pokemon nao volta para a equipe nem para a base.`; manter os mesmos botoes e regioes.
- `_confirmarLiberar()` (656-689): guardar `alvoTime = a.origem === 'time'`, `indice = a.indice` e `nome` antes de mexer em `this.entradas`; remover `a` de `this.entradas` com `splice`; chamar `_persistir()`; se falhar, reinserir `a` na posicao original e restaurar `aviso` antigo; se gravar, remover da memoria viva pelo par `(origem, indice)` com verificacao de nome em minusculas — `window.listaAliados[indice]` para time e `window.baseAliados[indice]` para base — com fallback para `findIndex` por nome apenas se o indice nao coincidir; nao fazer `push` em nenhuma lista; chamar `window.sincronizarCasaComEstado?.()` sem await (best-effort); aviso `nome + ' foi removido da equipe.'`.
- Manter a regra atual de lider/favorito em `_abrirLiberar()` e `_confirmarLiberar()`.

Em `jogo.html`:

- Extrair as linhas 531-577 de `mostrarLobby()` para `window.sincronizarCasaComEstado = async function() { ... }`, preservando a leitura do save, `sincronizarTimeComSave`, `unirBaseComSave`, `definirEquipe`, `atualizarRetratos` e `lobbyCena.iniciar()`; `mostrarLobby()` passa a chamar `await window.sincronizarCasaComEstado()` no lugar do bloco extraido. Nao duplicar `unirBaseComSave`.
- Cache-busting: `src/ui/gerenciadorAliados.js?v=20261130_liberar_remocao` e `src/ui/lobby.js?v=20261130_liberar_remocao` (lobby sera tocado de novo na fatia C; usar a versao final la).

Rodar `node tools/test_gerenciador_liberar_headless.cjs`. Esperado: `FALHOU 0`.

- [ ] **Step 3: registrar a fatia A**

`CHANGELOG.md`: entrada curta em pt-BR com a correcao e o teste. Rodar a suite completa e `test_traps.js`. Conferir staged, commitar (`fix: LIBERAR remove aliado da equipe`) e conferir `git status`.

## Fatia B — estado, sorteo e recompensa das missoes

- [ ] **Step 1: RED do estado**

Criar `tools/test_missoes_estado_headless.cjs` com `global.window = globalThis`, `localStorage` em Map e stubs minimos de `zoneLoader` (`jornada()`, `sortearEspecie()`, `maxAndarDaZona()`), carregar `src/core/saveSystem.js` e o novo `src/core/missoes.js`. Contrato:

- `inicializar()` com save vazio gera 4 cards, nenhuma ativa, contador 0 e `resgatada === false`;
- `aceitar(id)` com id valido marca uma ativa e `aceitar(outroId)` devolve false sem trocar;
- `registrarResgate()` so marca `resgatada` quando ha ativa;
- `dificuldade()` do card = `Math.max(1, Math.ceil(nivelPMDO / 10))` (valor escolhido aqui, dentro dos numeros do desenho);
- `recompensa()` = `{ poke: 100 * tier, oran: 1, leppa: 1, fama: 10 * tier }`;
- `registrarFimDungeon('concluida')`, `'fugir'`, `'escapou'` e `'derrota'` com resgate pagam recompensa cheia e incrementam o contador; sem resgate nao pagam, mas incrementam o contador;
- ao atingir 8 dungeons, `resetSeNecessario()` reorderna os 4 cards e zera o contador somente sem missao ativa pendente;
- o estado sobrevive a `saveSystem.salvar()` + `carregar()` e saves antigos sem `global.missoes` sao normalizados.

Rodar o teste. Esperado: falha por modulo ausente. Registrar RED.

- [ ] **Step 2: GREEN do estado**

Criar `src/core/missoes.js` com `class Missoes` e `window.missoes = new Missoes()`. API: `inicializar()`, `estado()`, `carregarDoSave(dados)`, `aceitar(id)`, `alvoAtivo()`, `registrarResgate(alvo)`, `registrarFimDungeon(motivo)`, `resetSeNecessario()`, `dificuldade(card)`, `recompensa()`. Constantes: `TOTAL_CARDS = 4`, `MAX_DUNGEONS = 8`, `CHANCE_SPAWN = 0.25`, `FAIXA_ANDARES = 3`.

Regras de implementacao:

- `gerarCards()` usa `zoneLoader.jornada()` e, para cada card, sortea uma zona e uma especie com retrato disponivel (dex diferente de `0000`); computes `andarInicio = 1 + Math.floor(Math.random() * Math.max(1, maxAndar - 2))`, `andarFim = andarInicio + 2`; id do card = `zona.id + ':' + especie + ':' + andarInicio`. Sem zoneLoader, usar quatro cards de fallback deterministicos para nao travar o jogo.
- `resgatada` e por corrida; `inicializar()` e `carregarDoSave()` normalizam o objeto vindo do save sem confiar em tipo.
- `registrarFimDungeon()` aceita apenas `concluida`, `fugir`, `escapou`, `derrota`; outros motivos retornam `{ concluida: false, motivo }` sem contar. Ao pagar, retornar `{ concluida: true, recompensa, especie, dungeon, ... }` e limpar `ativaId`/`resgatada` antes de persistir.
- `persistir()` chama `window.saveSystem?.salvar?.('missoes')`.

Em `src/core/saveSystem.js`: incluir `missoes: (globais.missoes && typeof globais.missoes.estado === 'function') ? globais.missoes.estado() : null` em `data.global` e normalizar em `_migrar()` (`null` quando ausente).

Em `jogo.html`: adicionar a tag `<script src="src/core/missoes.js?v=20261130_missoes_v1"></script>` depois de `saveSystem.js`; no `iniciar()`, chamar `await window.missoes?.inicializar?.()` logo antes de `window.mostrarLobby()` (linha 1513). Atualizar a versao de `saveSystem.js` para `?v=20261130_missoes_v1`.

Rodar o teste. Esperado: `FALHOU 0`.

- [ ] **Step 3: registrar a fatia B**

CHANGELOG, suite completa, `test_traps.js`, staged, commit (`feat: estado e recompensa das missoes de resgate`).

## Fatia C — quadro de missoes no lobby

- [ ] **Step 1: RED do quadro**

Criar `tools/test_quadro_missoes_headless.cjs` com DOM falso (`getElementById`, `createElement`, `innerHTML`, `appendChild`, `addEventListener`), stub de `window.missoes` com 4 cards e `aceitar()` espiado, e `global.Image`.Carregar `src/ui/quadroMissoes.js`. Contrato:

- `abrir()` cria 4 cards no container, cada um com `<img>` de retrato, nome, dungeon/faixa e linha de recompensa;
- `aceitar(index)` chama `missoes.aceitar(id)` e fecha o quadro quando aceita;
- com missao ativa, um segundo `aceitar()` nao troca a ativa (o modulo de estado ja impede; o teste confirma o estado);
- `fechar()` esconde o container.

Rodar. Esperado: falha por modulo ausente. Registrar RED.

- [ ] **Step 2: GREEN do quadro**

Criar `src/ui/quadroMissoes.js` com `class QuadroMissoes` e `window.quadroMissoes`. Usar DOM (nao canvas). Metodos: `inicializar()`, `abrir()`, `fechar()`, `_renderizar()`, `aceitar(indice)`, `_retrato(card)`. Retrato via `window.animDataLoader.obterCaminho(nome)`, extraindo os 4 digitos finais; `img.src = 'SpriteCollab/portrait/<dex>/Normal.png'`; `onerror` esconde a imagem sem quebrar o card. Texto dos cards em PT-BR sem emoji: `NOME`, `<DUNGEON> B<inicio>F-B<fim>F`, `+<poke> POKE | 1 ORAN | 1 LEPA | +<fama> FAMA`, botao `ACEITAR`; card ativo recebe a classe `ativo` e o rotulo `ATIVA`.

Em `jogo.html`: adicionar dentro de `#tela-lobby` o container:

```
<div id="quadro-missoes" style="display:none; position:absolute; left:120px; top:56px; width:400px; z-index:5; background:#101d2b; border:2px solid #3c6f9c; padding:8px;">
  <div id="quadro-missoes-titulo">QUADRO DE MISSOES</div>
  <div id="quadro-missoes-cards" style="display:flex; gap:6px;"></div>
  <button id="quadro-missoes-fechar" class="btn-poke">FECHAR</button>
</div>
```

CSS inline dos cards: largura 88px, retrato 72x72 no topo, texto em fonte pequena, botao ACEITAR por ultimo. Nao alterar arquivos de estilo separados.

Em `src/ui/lobby.js`: no `pointerdown` do modo equipe (antes do bau), se o ponto estiver em `x >= 520 && x <= 592 && y >= 14 && y <= 86`, chamar `window.quadroMissoes?.abrir?.()` e `preventDefault`; no `pointermove`, mostrar cursor `pointer` sobre a mesma regiao quando nenhum menu estiver aberto. Nao mexer no modo cidade.

Cache-busting: `src/ui/quadroMissoes.js?v=20261130_missoes_v1`, `src/ui/lobby.js?v=20261130_quadro_v1` e o `gerenciadorAliados.js` mantem `?v=20261130_liberar_remocao`.

Rodar o teste. Esperado: `FALHOU 0`.

- [ ] **Step 3: registrar a fatia C**

CHANGELOG, suite, `test_traps.js`, staged, commit (`feat: quadro de missoes no lobby`).

## Fatia D — spawn e resgate do alvo

- [ ] **Step 1: RED do spawn e da interacao**

Criar `tools/test_missao_spawn_headless.cjs` com `Math.random` controlado, stubs de `window.respawnInimigos.tilesLivresForaDaVisao()`, `window.DevSandbox.adicionar()` (empurra entidade em `listaInimigos`) e `window.missoes` com uma ativa. Carregar `src/world/missaoSpawn.js`. Contrato:

- `limpar()` tira a entidade antiga de `listaInimigos` e zera `window.missaoAlvo`;
- `tentarSpawn()` com `Math.random() >= 0.25` nao cria nada; com `< 0.25` cria uma entidade com `alvoMissao === true`, `taticaId === 'slow_wander'` e posicao escolhida entre os tiles livres;
- `inimigosVivos()` de `respawn.js` nao conta o alvo;
- F sobre o alvo (simular `controles.executarAtaqueBasicoDirecional()` com `vetorDoOlhar` apontando para ele) chama `missoes.registrarResgate()` e remove a entidade sem chamar `skillLogicEngine`; F sem alvo na frente mantem o ataque.

Rodar. Esperado: falha por modulo ausente. Registrar RED.

- [ ] **Step 2: GREEN do spawn e da interacao**

Criar `src/world/missaoSpawn.js` com `class SpawnMissao` e `window.missaoSpawn`. Metodos: `limpar()`, `tentarSpawn()`, `alvoVivo()`, `resgatar(alvo)`.

Regras:

- `tentarSpawn()`: se nao ha `missoes.alvoAtivo()` ou `resgatada`, ou se ja ha `alvoVivo()`, retorna null; verificar `andarAtual` entre `andarInicio` e `andarFim` do card ativo e `zoneLoader.zonaDoAndar(andarAtual).id === card.zonaId`; sortear `Math.random() < 0.25`; escolher `tilesLivresForaDaVisao()`; chamar `DevSandbox.adicionar(especie, x, y, 'slow_wander', nivel, null, null, null, null)`; localizar a entidade recem-criada em `listaInimigos` e marcar `alvoMissao = true`, `ehAlvoMissao = true`, `taticaId = 'slow_wander'`; aviso no log `ALVO DE RESGATE: <NOME> apareceu no andar.`; nao criar guarda de dano em `receberDano`.
- `limpar()`: remove qualquer entidade com `alvoMissao` de `window.listaInimigos` e zera a referencia.
- `resgatar(alvo)`: valida `alvo === window.missaoAlvo`, chama `missoes.registrarResgate(alvo)`, remove do mapa, escreve log curto e consome o turno com `window.turnos.registrarAcaoJogador(false, { walked: false, action: true })`.

Integracoes:

- `src/world/respawn.js:56`: `inimigosVivos()` filtra `!e.alvoMissao`.
- `src/entities/pokemonai.js:1384`: `_alvosFoesVisiveis()` ignora `foe.alvoMissao`.
- `src/input/controles.js:657`: antes do bloco do Kecleon, se `window.missaoSpawn?.alvoVivo()` estiver exatamente em `(alvoX, alvoY)` e nao houver item de loja na mao, chamar `window.missaoSpawn.resgatar(alvo)` e retornar; caso contrario manter o fluxo atual.
- `jogo.html`: chamar `await window.missaoSpawn?.limpar?.()` e `await window.missaoSpawn?.tentarSpawn?.()` logo apos `povoarAndar(...)` nos dois pontos (linhas 853 e 1031). Nao spawnar em `mapaDebugSemCriaturas`.
- Cache-busting dos quatro JS tocados mais `jogo.html` (HTML nao tem versao, mas os scripts tem).

Rodar o teste. Esperado: `FALHOU 0`.

- [ ] **Step 3: registrar a fatia D**

CHANGELOG, suite, `test_traps.js`, staged, commit (`feat: alvo de resgate neutro e interacao com F`).

## Fatia E — conclusao, recompensa e tela de resultado

- [ ] **Step 1: RED da conclusao**

Criar `tools/test_missao_conclusao_headless.cjs` com stubs de `window.ouro`, `inventarioJogador`, `itensChaoManager.adicionarAoInventario`, `rankSystem.definirFama`, `missoes.registrarFimDungeon` espiado e `hud.enviarMensagemLog`. Contrato:

- `concluirMissaoNaSaida(motivo)` so paga quando `missoes.registrarFimDungeon(motivo)` devolve `concluida: true`;
- credita `recompensa.poke` em `window.ouro`, chama `adicionarAoInventario` para `berry_oran` e `berry_leppa`, chama `definirFama(fameAtual + recompensa.fama)`;
- devolve um objeto `missao` para o relatorio com `{ concluida: true, especie, dungeon, recompensa }`;
- `concluida`, `fugir`, `escapou` e `derrota` pagam o valor cheio; `outro` nao paga;
- `telaResultadoDungeon` desenha o aviso quando `relatorio.missao.concluida` (teste de texto via ctx falso que registra `fillText`).

Rodar. Esperado: falha por funcao ausente. Registrar RED.

- [ ] **Step 2: GREEN da conclusao**

Em `jogo.html`:

- Criar `window.concluirMissaoNaSaida = function(motivo) { ... }`: normalizar `motivo` (`fugir` com penalidade continua `fugir`); chamar `window.missoes.registrarFimDungeon(motivo)`; se nao concluiu, retornar null; creditar ouro, itens (respeitando `adicionarAoInventario`, que ja protege a bolsa), fama via `definirFama(Number(window.fame || 0) + ganho)` e log `MISSAO CONCLUIDA - <ESPECIE> resgatada em <DUNGEON>.`; retornar o objeto para o relatorio.
- Em `sairDaDungeon()`, chamar `const missao = window.concluirMissaoNaSaida(motivoNormalizado)` antes de `snapshotDungeon.finalizar(motivoRelatorio)` e atribuir `relatorio.missao = missao` quando existir. A recompensa entra antes do snapshot para o relatorio mostrar o ouro ganho; a penalidade de fuga normal continua aplicada antes disso e nao reduz a recompensa.
- Em `registrarSaidaPorRecarga()`, garantir que o motivo `fugir` tambem passe por `concluirMissaoNaSaida` (mesmo caminho de `sairDaDungeon` ja cobre; se a recarga chamar direto `penalidadeSaida`, adicionar a chamada).

Em `src/ui/telaResultadoDungeon.js`: em `_desenharFama()`, apos o bloco de promocoes, se `dados.missao && dados.missao.concluida`, desenhar retangulo e duas linhas: `MISSAO DE RESGATE CONCLUIDA` e `+<poke> POKE | 1 ORAN | 1 LEPA | +<fama> FAMA`. Usar as funcoes `retangulo()` e `texto()` locais e as cores existentes. Cache-busting: `?v=20261130_missoes_v1`.

Rodar o teste. Esperado: `FALHOU 0`.

- [ ] **Step 3: validacao final e publicacao**

- Rodar todos os testes headless e `tools/test_traps.js`; anotar contagem final (baseline antes da fatia B: 67 arquivos headless, 2027 verificacoes, 0 falhas).
- Atualizar `CHANGELOG.md` e o item 13 do roadmap (se existir entrada).
- `git status`, `git diff --cached --name-only`, commit final e `git push` (se autenticacao permitir; se falhar, informar).
- Perguntar ao dono: consegue testar no navegador `http://127.0.0.1:8001/jogo.html` com Ctrl+F5? Roteiro: abrir lobby, clicar no quadro no canto superior direito da sala, aceitar um card, entrar na dungeon, procurar o alvo, apertar F olhando para ele, sair e conferir a recompensa na tela de resultado. Testar tambem LIBERAR e conferir que o Pokemon nao volta na casa.

## Fora de escopo

- Correio SOS, multijogador, tile_rescue, fanfare `missaoCompleta` (opcional, nao exigida).
- Edicao dos 31 arquivos em poder do dono.
- Criar novos sprites ou alterar tabelas de especies.
