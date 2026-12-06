// --- TOOLKIT SANDBOX DO DESENVOLVEDOR (DEV.JS) ---
class DeveloperSandbox {
 constructor() {
 console.log("️ [DEV TOOLKIT] Painel de ferramentas sandbox sincronizado com o jogo.html.");
 }

 enviarMensagemDevLog(texto) {
  try {
    const msg = String(texto ?? "").replace(/<[^>]*>/g, "").trim();
    if (msg) console.log("[DEV]", msg);
  } catch (_) {}
 }

 executarSalvarCheckpoint() {
  if (!window.saveSystem) { this.enviarMensagemDevLog("SaveSystem indisponivel."); return; }
  if (!window.player) { this.enviarMensagemDevLog("Sem partida ativa para salvar."); return; }
  const ok = window.saveSystem.salvar("manual");
  this.enviarMensagemDevLog(ok ? "Checkpoint salvo na entrada do andar." : "Falha ao salvar checkpoint.");
 }

 executarApagarSave() {
  if (!window.saveSystem) { this.enviarMensagemDevLog("SaveSystem indisponivel."); return; }
  if (!window.confirm("Apagar o checkpoint e o lider salvo? Esta acao nao pode ser desfeita.")) return;
  const ok = window.saveSystem.apagar();
  this.enviarMensagemDevLog(ok ? "Checkpoint e lider salvo apagados." : "Falha ao apagar checkpoint.");
 }

 // =========================================================================
 // INVOCADOR ORIGINAL DE CHEATS: Conectado diretamente à linha 90 do jogo.html
 // =========================================================================
 async executarCheatSpawnMob(nomeEspecie = null, gridX = null, gridY = null, tatica = null, nivel = null, specifiedSkills = null, intrinsic = null, spawnFeatures = null, itemSpawn = null) {
 if (!window.listaInimigos) window.listaInimigos = [];

 // Sem SQM explícito (botão "+1 MOB"): nasce AO LADO do personagem numa
 // casa livre e caminhável, sorteada na vizinhança (até 3 SQM de raio).
 if (gridX === null || gridY === null) {
 const aoLado = this._casaAoLadoDoPersonagem();
 gridX = aoLado ? aoLado.x : 8;
 gridY = aoLado ? aoLado.y : 8;
 }

 // O botão do painel não passa uma espécie; escolhe uma das espécies
 // suportadas (todos os 151 da Geração 1 + Cyndaquil).
 if (!nomeEspecie) {
 const especies = [
 "Bulbasaur","Ivysaur","Venusaur","Charmander","Charmeleon","Charizard","Squirtle","Wartortle","Blastoise",
 "Caterpie","Metapod","Butterfree","Weedle","Kakuna","Beedrill","Pidgey","Pidgeotto","Pidgeot",
 "Rattata","Raticate","Spearow","Fearow","Ekans","Arbok","Pikachu","Raichu","Sandshrew","Sandslash",
 "Nidoran","Nidorina","Nidoqueen","Nidoran_Halo","Nidorino","Nidoking","Clefairy","Clefable",
 "Vulpix","Ninetales","Jigglypuff","Wigglytuff","Zubat","Golbat","Oddish","Gloom","Vileplume",
 "Paras","Parasect","Venonat","Venomoth","Diglett","Dugtrio","Meowth","Persian",
 "Psyduck","Golduck","Mankey","Primeape","Growlithe","Arcanine","Polywag","Poliwhirl","Poliwrath",
 "Abra","Kadabra","Alakazam","Machop","Machoke","Machamp","Bellsprout","Weepinbell","Victreebel",
 "Tentacool","Tentacruel","Geodude","Graveler","Golem","Ponyta","Rapidash","Slowpoke","Slowbro",
 "Magnemite","Magnetron","Farfetchd","Dudodo","Dodrio","Seel","Dewgong","Grimer","Muk",
 "Shellder","Cloyster","Gastly","Haunter","Gengar","Onix","Drowzee","Hypno",
 "Krabby","Kingler","Voltorb","Electrode","Exeggcute","Exeggutor","Cubone","Marowak",
 "Hitmonlee","Hitmonchan","Lickitung","Koffing","Weezing","Rhyhorn","Rhydon","Chansey","Tangela","Kangaskhan",
 "Horsea","Seadra","Goldeen","Seaking","Staryu","Starmie","Mrmime","Scyther","Jynx","Electabuzz",
 "Magmar","Pinsir","Tauros","Magikarp","Gyarados","Lapas","Ditto","Eevee","Vaporeon","Jolteon","Flareon",
 "Porygon","Omanyte","Omastar","Kabuto","Kabutops","Aerodactyl","Snorlax","Articuno","Zapdos","Moltres",
 "Dratini","Dragonair","Dragonite","Mewtwo","Mew",
 "Cyndaquil"
 ];
 nomeEspecie = especies[Math.floor(Math.random() * especies.length)];
 }
 // Se o SQM solicitado estiver ocupado, busca uma casa livre em espiral para nao empilhar mobs
 if (window.dungeon && !window.dungeon.verificarChaoCaminhavel(gridX, gridY)) {
 let achouLivre = false;
 for (let r = 1; r <= 6 && !achouLivre; r++) {
 for (let dy = -r; dy <= r && !achouLivre; dy++) {
 for (let dx = -r; dx <= r && !achouLivre; dx++) {
 let cx = gridX + dx;
 let cy = gridY + dy;
 if (window.dungeon.verificarChaoCaminhavel(cx, cy)) {
 gridX = cx;
 gridY = cy;
 achouLivre = true;
 }
 }
 }
 }
 }

 let config = null;
 try {
 if (window.animDataLoader) {
 config = await window.animDataLoader.carregar(nomeEspecie);
 }
 } catch (erro) {
 console.error(`[AnimData] Erro ao carregar AnimData.xml para ${nomeEspecie}:`, erro);
 return;
 }

 if (!config) return;

 try {
 // Cria o monstro estendendo a classe Personagem do entidades.js
 let novoInimigo = new InimigoSelvagem(gridX, gridY, nomeEspecie, () => config, tatica, nivel, specifiedSkills, intrinsic, spawnFeatures, itemSpawn);
 
 // Força a pose inicial Idle parada
 if (novoInimigo.config && novoInimigo.config.Idle) {
 novoInimigo.fw = novoInimigo.config.Idle.width;
 novoInimigo.fh = novoInimigo.config.Idle.height;
 novoInimigo.maxFrames = novoInimigo.config.Idle.frames;
 }

 if (window.turnos && !Number.isFinite(novoInimigo._ordemSpawnTurno)) {
 if (!Number.isFinite(window.turnos._nextSpawnOrder)) window.turnos._nextSpawnOrder = 1;
 novoInimigo._ordemSpawnTurno = window.turnos._nextSpawnOrder++;
 }
 window.listaInimigos.push(novoInimigo);

 const rotuloTatica = novoInimigo.taticaId ? ` [${String(novoInimigo.taticaId).toUpperCase()}]` : '';
 this.enviarMensagemDevLog(` SPAWN: ${nomeEspecie.toUpperCase()} NO GRID [${gridX}, ${gridY}]${rotuloTatica}`);
 } catch (erro) {
 console.error(` Erro ao invocar o mob ${nomeEspecie}:`, erro);
 }
 }

 // Recruta um aliado real (Faction Friend no motor): cria pela mesma rotina
 // do spawn, mas move a entidade para window.listaAliados com a tatica
 // canonica stick_together (DefaultAI do PMDO).
 async adicionarAliado(nomeEspecie = "Bulbasaur", gridX = null, gridY = null, tatica = null, nivel = null) {
 if (!Array.isArray(window.listaAliados)) window.listaAliados = [];
 const vivos = window.listaAliados.filter(a => a && !a.estaMorrendo);
 if (!Array.isArray(window.baseAliados)) window.baseAliados = [];
 const totalAliados = vivos.length + window.baseAliados.length;
 const maxAliados = 3; // lider + 3 aliados no time (ExplorerTeam.MAX_TEAM_SLOTS = 4)
 if (totalAliados >= 10) {
  this.enviarMensagemDevLog(' EQUIPE: limite de 10 aliados entre time e base atingido.');
  return null;
 }
 const destinoBase = vivos.length >= maxAliados;
 const antes = Array.isArray(window.listaInimigos) ? window.listaInimigos.length : 0;
 const taticaAliado = tatica || (window.AITactic && window.AITactic.STICK_TOGETHER) || null;
 // O construtor de InimigoSelvagem so resolve tatica por STRING (AITactic.obter);
 // o objeto da tatica e aplicado depois de retirar a entidade da lista de inimigos.
 await this.executarCheatSpawnMob(nomeEspecie, gridX, gridY, null, nivel);
 const lista = window.listaInimigos || [];
 if (lista.length <= antes) return null;
 const aliado = lista.pop();
 aliado.ehInimigo = false;
 aliado.ehAliado = true;
 aliado.aliado = true;
 aliado.ehLider = false;
 aliado.taticaId = taticaAliado ? taticaAliado.id : 'stick_together';
 aliado.tatica = taticaAliado;
 // FindItemPlan do stick_together pega/equipa o item do chao (TeamPartner).
 aliado.podePegarItens = true;
 if (destinoBase) {
  window.baseAliados.push(typeof aliado.toSaveDTO === 'function' ? aliado.toSaveDTO() : aliado);
  this.enviarMensagemDevLog(` BASE: ${String(nomeEspecie).toUpperCase()} foi para a base.`);
 } else {
  window.listaAliados.push(aliado);
  this.enviarMensagemDevLog(` ALIADO: ${String(nomeEspecie).toUpperCase()} juntou-se a equipe em [${aliado.gridX}, ${aliado.gridY}]`);
 }
 return aliado;
 }

 // Encontra uma casa livre e caminhável na vizinhança do personagem
 // (8 direções primeiro, depois anéis de 2 e 3 SQM). Devolve null se o
 // personagem não estiver no mapa ou a vizinhança estiver lotada/bloqueada.
 _casaAoLadoDoPersonagem() {
 if (!window.player || !window.dungeon
 || typeof window.dungeon.verificarChaoCaminhavel !== "function") {
 return null;
 }
 const px = window.player.gridX, py = window.player.gridY;
 // Anel 1: as 8 casas vizinhas, embaralhadas
 const vizinhos = [];
 for (let dy = -1; dy <= 1; dy++) {
 for (let dx = -1; dx <= 1; dx++) {
 if (dx === 0 && dy === 0) continue;
 vizinhos.push({ x: px + dx, y: py + dy });
 }
 }
 for (let i = vizinhos.length - 1; i > 0; i--) {
 const j = Math.floor(Math.random() * (i + 1));
 const tmp = vizinhos[i];
 vizinhos[i] = vizinhos[j];
 vizinhos[j] = tmp;
 }
 for (const casa of vizinhos) {
 if (window.dungeon.verificarChaoCaminhavel(casa.x, casa.y)) return casa;
 }
 // Anéis maiores (2 e 3 SQM), caso o personagem esteja encostado em paredes
 for (let r = 2; r <= 3; r++) {
 for (let dy = -r; dy <= r; dy++) {
 for (let dx = -r; dx <= r; dx++) {
 if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
 const x = px + dx, y = py + dy;
 if (window.dungeon.verificarChaoCaminhavel(x, y)) return { x, y };
 }
 }
 }
 return null;
 }

 // Força a reposição de inimigos do andar (botão " REPOSIÇÃO" do painel).
 // Ignora o intervalo de rodadas; respeita só a cota MaxFoes do piso.
 async executarCheatReposicao() {
 if (window.respawnInimigos && typeof window.respawnInimigos.forcarReposicao === "function") {
 await window.respawnInimigos.forcarReposicao();
 } else {
 this.enviarMensagemDevLog(" REPOSIÇÃO: módulo respawn.js não carregado.");
 }
 }

 // Cria o DUMMY DE TESTE (Substitute, sprite do PMDO em SpriteCollab/sprite/0000 (Substitute)):
 // vida infinita (nunca desce de 1 HP, teto de 999999 PS), parado (espera) e
 // usa Restore (id 105) todo turno com PP infinito. Serve para auditoria de VFX/
 // dano/efetividade de skills sem risco de batalha terminar.
 // faccao = 'INIMIGO' (hostil, entra na mira do líder) | 'ALIADO' (facção do jogador)
 async executarCheatSpawnDummy(faccao) {
 if (!window.jogoIniciado || !(window.player || window.player)) {
 this.enviarMensagemDevLog("DUMMY: inicie o jogo para invocar o dummy.");
 return;
 }
 const px = window.player.gridX;
 const py = window.player.gridY;
 const candidatos = [{ x: px, y: py + 1 }, { x: px - 1, y: py + 1 }, { x: px + 1, y: py + 1 }];
 let casa = null;
 if (window.dungeon && typeof window.dungeon.verificarChaoCaminhavel === "function") {
   casa = candidatos.find(c => window.dungeon.verificarChaoCaminhavel(c.x, c.y)) || null;
 }
 if (!casa) casa = this._casaAoLadoDoPersonagem();
 if (!casa) {
 this.enviarMensagemDevLog("DUMMY: sem tile livre abaixo/ao redor do líder.");
 return;
 }
 let config = null;
 try {
 if (window.animDataLoader) {
 config = await window.animDataLoader.carregar('substitute');
 }
 } catch (erro) {
 console.error("[AnimData] Erro ao carregar Substitute:", erro);
 this.enviarMensagemDevLog("DUMMY: falha ao ler SpriteCollab/sprite/0000/AnimData.xml (Substitute).");
 return;
 }
 if (!config) {
 this.enviarMensagemDevLog("DUMMY: config de sprite não encontrada.");
 return;
 }
 try {
 const dummy = new InimigoSelvagem(casa.x, casa.y, 'Substitute', () => config);
 // Vida infinita: HP astronômico + clamp de 1 HP em Personagem.receberDano
 dummy.nivel = 99;
 dummy.hpMaximo = 999999;
 dummy.hp = 999999;
 dummy.atkFisicoUsuario = 0;
 dummy.atkMagicoUsuario = 0;
 dummy.defFisicaAlvo = 0;
 dummy.defMagicaAlvo = 0;
 dummy.expRecompensa = 0;
 dummy.dummyRestoreInfinito = true;
 dummy.ppInfinito = true;
 dummy.vidaInfinita = true;
 dummy.movementSpeed = -6;
 try { window.statStageEngine?.aplicarEstagio?.(dummy, 'spd', -3, { silencioso: true }); } catch (_) {}
 // Inicializa HP astronomico no momento da zvaga; antes, o constructor calculava vidaMaximaBase+Extra (=20), ignorando o vidaInfinita
 dummy.hpAtual = dummy.obterVidaMaxima();
 dummy.tatica = AITactic.WAIT_ONLY;
 dummy.nome = 'SUBSTITUTE';
 if (faccao === 'aliado' || faccao === 'ALIADO') {
 dummy.aliado = true;
 if (!Array.isArray(window.listaAliados)) window.listaAliados = [];
 window.listaAliados.push(dummy);
 this.enviarMensagemDevLog(`DUMMY ALIADO invocado em [${casa.x}, ${casa.y}] — usa Restore todo turno, PP infinito, vida infinita.`);
 } else {
 window.listaInimigos.push(dummy);
 this.enviarMensagemDevLog(`DUMMY INIMIGO invocado em [${casa.x}, ${casa.y}] — usa Restore todo turno, PP infinito, vida infinita.`);
 }
 } catch (erro) {
 console.error("DUMMY: erro ao invocar:", erro);
 this.enviarMensagemDevLog("DUMMY: falha ao invocar (ver console).");
 }
 }

 _obterEntradasEspeciesDev() {
  const mapa = new Map();
  const normalizarChave = (v) => String(v || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");
  const add = (nome, idInterno) => {
    const n = String(nome || "").trim();
    if (!n) return;
    const id = String(idInterno || n).trim();
    const k = normalizarChave(id) || normalizarChave(n);
    if (!k || mapa.has(k)) return;
    mapa.set(k, { id, nome: n, chave: k });
  };

  // Preferir dados reais carregados; fallback para lista do loader.
  const stats = (typeof window !== "undefined" && window.MONSTER_STATS) ? window.MONSTER_STATS : null;
  if (stats && typeof stats === "object") {
    for (const k of Object.keys(stats)) {
      const d = stats[k] || {};
      add(d.speciesFile || d.nome || d.name || k, d.speciesFile || k);
    }
  }
  const gen1 = (typeof window !== "undefined" && window.MONSTERS_GEN1) ? window.MONSTERS_GEN1 : null;
  if (gen1 && typeof gen1 === "object") {
    for (const k of Object.keys(gen1)) {
      const d = gen1[k] || {};
      add(d.speciesFile || d.nome || d.name || k, d.speciesFile || k);
    }
  }
  if (typeof window !== "undefined" && window.animDataLoader && typeof window.animDataLoader.obterPokemonDisponiveis === "function") {
    try {
      for (const nome of window.animDataLoader.obterPokemonDisponiveis()) add(nome, nome);
    } catch (_) {}
  }
  // Fallback mínimo
  ["Bulbasaur","Charmander","Squirtle","Pikachu","Cyndaquil"].forEach(n => add(n, n));
  return Array.from(mapa.values()).sort((a, b) => a.nome.localeCompare(b.nome));
 }

 popularSeletorMob() {
  const input = document.getElementById("dev-mob-search");
  const lista = document.getElementById("dev-mob-list");
  if (!input || !lista) return;
  const entradas = this._obterEntradasEspeciesDev();
  window.__devMobsEntradas = entradas;
  window.__devMobSelecionado = null;
  const normalizar = t => String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const selecionar = (entry) => {
    window.__devMobSelecionado = entry;
    input.value = entry.nome;
    lista.style.display = "none";
    this.enviarMensagemDevLog(`Pokemon selecionado: <b>${entry.nome}</b>. Clique em SPAWN MOB.`);
  };
  const renderSugestoes = (termo) => {
    const t = normalizar(termo);
    const filtradas = !t ? entradas.slice(0, 80) : entradas.filter(e =>
      normalizar(e.nome).includes(t) || normalizar(e.id).includes(t)
    ).slice(0, 80);
    if (filtradas.length === 0) {
      lista.innerHTML = '<div style="padding: 6px 8px; opacity: 0.8;">(nenhum pokemon encontrado)</div>';
      lista.style.display = "block";
      return;
    }
    lista.innerHTML = filtradas.map(e => '<button class="dev-mob-sugestao" data-id="' + e.id + '" style="display:block;width:100%;padding:6px 8px;background:transparent;color:#fff;border:none;text-align:left;cursor:pointer;font-family:inherit;font-size:7px;">' + e.nome + '</button>').join("");
    lista.style.display = "block";
    lista.querySelectorAll(".dev-mob-sugestao").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = String(btn.getAttribute("data-id"));
        const hit = entradas.find(x => x.id === id);
        if (hit) selecionar(hit);
      });
      btn.addEventListener("mouseenter", () => { btn.style.background = "#66ccff"; btn.style.color = "#000"; });
      btn.addEventListener("mouseleave", () => { btn.style.background = "transparent"; btn.style.color = "#fff"; });
    });
  };
  input.addEventListener("focus", () => renderSugestoes(input.value || ""));
  input.addEventListener("input", () => renderSugestoes(input.value));
  input.addEventListener("blur", () => setTimeout(() => { lista.style.display = "none"; }, 200));
  this.enviarMensagemDevLog(`Buscar pokemon: <b>${entradas.length}</b> espécies disponíveis.`);
 }

 executarCheatSpawnMobSelecionado() {
  if (!window.jogoIniciado || !(window.player || window.player)) {
    this.enviarMensagemDevLog("MOB: inicie o jogo para invocar.");
    return;
  }
  const sel = (typeof window !== "undefined") ? window.__devMobSelecionado : null;
  const nome = sel ? String(sel.id || sel.nome || "") : "";
  if (!nome) { this.enviarMensagemDevLog("Selecione um pokemon na lista antes de spawnar."); return; }
  this.executarCheatSpawnMob(nome);
 }

 popularSeletorItens() {
  const input = document.getElementById("dev-item-search");
  const lista = document.getElementById("dev-item-list");
  if (!input || !lista) return;
  const db = (typeof window !== "undefined" && window.ITENS_PMDO) || null;
  if (!db || typeof db !== "object") { this.enviarMensagemDevLog("DevTool: ITENS_PMDO vazio."); return; }
  const entradas = Object.keys(db).sort().map(id => {
    const d = db[id] || {};
    const nome = window.obterNomeItemPorIdioma ? window.obterNomeItemPorIdioma({ id: String(id), ...d }) : String(d.nomeEn || d.nomePt || id);
    return { id: String(id), nome, categoria: String(d.categoria || "") };
  });
  window.__devItensEntradas = entradas;
  window.__devItemSelecionado = null;
  const normalizar = t => String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const selecionar = (entry) => {
    window.__devItemSelecionado = entry;
    input.value = entry.nome;
    lista.style.display = "none";
    this.enviarMensagemDevLog(`Item selecionado: <b>${entry.nome}</b> (${entry.id}).`);
  };
  const renderSugestoes = (termo) => {
    const t = normalizar(termo);
    const filtradas = !t ? entradas.slice(0, 60) : entradas.filter(e =>
      normalizar(e.nome).includes(t) || normalizar(e.id).includes(t) || normalizar(e.categoria).includes(t)
    ).slice(0, 60);
    if (filtradas.length === 0) {
      lista.innerHTML = '<div style="padding: 6px 8px; opacity: 0.8;">(nenhum item encontrado)</div>';
      lista.style.display = "block";
      return;
    }
    lista.innerHTML = filtradas.map(e => '<button class="dev-item-sugestao" data-id="' + e.id + '" style="display:block;width:100%;padding:6px 8px;background:transparent;color:#fff;border:none;text-align:left;cursor:pointer;font-family:inherit;font-size:7px;">' + e.nome + ' <span style="color:#8ab4d8;">(' + e.id + ')</span></button>').join("");
    lista.style.display = "block";
    lista.querySelectorAll(".dev-item-sugestao").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = String(btn.getAttribute("data-id"));
        const hit = entradas.find(x => x.id === id);
        if (hit) selecionar(hit);
      });
      btn.addEventListener("mouseenter", () => { btn.style.background = "#66ccff"; btn.style.color = "#000"; });
      btn.addEventListener("mouseleave", () => { btn.style.background = "transparent"; btn.style.color = "#fff"; });
    });
  };
  input.addEventListener("focus", () => renderSugestoes(input.value || ""));
  input.addEventListener("input", () => renderSugestoes(input.value));
  input.addEventListener("blur", () => setTimeout(() => { lista.style.display = "none"; }, 200));
  this.enviarMensagemDevLog(`Buscar item: <b>${entradas.length}</b> registrados.`);
 }

 executarCheatSpawnItemSelecionado() {
  if (!window.jogoIniciado || !(window.player || window.player)) {
    this.enviarMensagemDevLog(" ITEM: inicie o jogo para gerar itens no chao.");
    return;
  }
  const sel = (typeof window !== "undefined") ? window.__devItemSelecionado : null;
  const id = sel ? String(sel.id) : "";
  if (!id) { this.enviarMensagemDevLog("Selecione um item na lista antes de spawnar."); return; }
  if (!window.itensChaoManager || typeof window.itensChaoManager.spawnEspecificoAoLadoDoLider !== "function") {
    this.enviarMensagemDevLog(" ITEM: spawnEspecificoAoLadoDoLider indisponivel em itensChao.js.");
    return;
  }
  const res = window.itensChaoManager.spawnEspecificoAoLadoDoLider(id);
  if (!res) { this.enviarMensagemDevLog(" ITEM: nao foi possivel gerar (tile livre/database)."); return; }
  this.enviarMensagemDevLog(` ITEM NO CHAO: <b>${res.nome}</b> em [${res.item.x}, ${res.item.y}].`);
 }

 // Gera um item aleatório do database do PMDO no chão, ao lado do personagem
 executarCheatSpawnItemAleatorio() {
 if (!window.jogoIniciado || !(window.player || window.player)) {
 this.enviarMensagemDevLog(" ITEM: inicie o jogo para gerar itens no chão.");
 return;
 }
 if (!window.itensChaoManager || typeof window.itensChaoManager.spawnAleatorioAoLadoDoLider !== "function") {
 this.enviarMensagemDevLog(" ITEM: módulo itensChao.js não carregado.");
 return;
 }
 const res = window.itensChaoManager.spawnAleatorioAoLadoDoLider();
 if (!res) {
 this.enviarMensagemDevLog(" ITEM: não foi possível gerar (sem tile livre ou database indisponível).");
 return;
 }
 this.enviarMensagemDevLog(` ITEM NO CHÃO: <b>${res.nome}</b> em [${res.item.x}, ${res.item.y}] - pise nele para coletar.`);
 }

 // Populador do "busca de skills" DEV: filtra dinamicamente pelo texto

 popularSeletorSkills() {
  const input = document.getElementById("dev-skill-search");
  const lista = document.getElementById("dev-skill-list");
  if (!input || !lista) { this.enviarMensagemDevLog("DevTool: dev-skill-search não carregado."); return; }
  const auto = (typeof window !== "undefined" && window.SKILLS_AUTO) || null;
  if (!auto || typeof auto !== "object") { this.enviarMensagemDevLog("DevTool: SKILLS_AUTO vazio."); return; }
  const entradas = Object.values(auto).filter(d => d && d.id != null)
    .sort((a, b) => String(a.nome || '').localeCompare(String(b.nome || '')))
    .map(d => ({ id: Number(d.id), nome: String(d.nome || ""), nomePt: String(d.nomePt || ""), element: d.element || "", isReleased: !!d.isReleased }));

  window.__devSkillsEntradas = entradas;
  window.__devSkillSelecionada = null;
  if (entradas.length === 0) { this.enviarMensagemDevLog("DevTool: nenhuma skill encontrada."); return; }
  const selecionar = (entry) => {
    window.__devSkillSelecionada = entry;
    input.value = `#${entry.id} ${entry.nome}`;
    lista.style.display = "none";
    this.enviarMensagemDevLog(`Skill selecionada: <b>#${entry.id} ${entry.nome}</b>. Clique em USAR SKILL.`);
  };
  const normalizar = t => String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const renderSugestoes = (termo) => {
    const t = normalizar(termo);
    const filtradas = !t ? entradas.slice(0, 40) : entradas.filter(e =>
      normalizar(e.nome).includes(t) || normalizar(e.nomePt).includes(t) || String(e.id).includes(t)
    ).slice(0, 40);
    if (filtradas.length === 0) {
      lista.innerHTML = '<div style="padding: 6px 8px; opacity: 0.8;">(nenhuma skill encontrada)</div>';
      lista.style.display = "block";
      return;
    }
    lista.innerHTML = filtradas.map(e => '<button class="dev-skill-sugestao" data-id="' + e.id + '" style="display: block; width: 100%; padding: 6px 8px; background: transparent; color: #fff; border: none; text-align: left; cursor: pointer; font-family: inherit; font-size: 7px;">#' + e.id + ' ' + e.nome + (e.element ? ' <span style="color: #8ab4d8;">(' + e.element + ')</span>' : '') + (!e.isReleased ? ' <span style="color:#ffcc66;">[unreleased]</span>' : '') + '</button>').join("");
    lista.style.display = "block";
    lista.querySelectorAll(".dev-skill-sugestao").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = Number(btn.getAttribute("data-id"));
        const hit = entradas.find(x => x.id === id);
        if (hit) selecionar(hit);
      });
      btn.addEventListener("mouseenter", () => { btn.style.background = "#66ccff"; btn.style.color = "#000"; });
      btn.addEventListener("mouseleave", () => { btn.style.background = "transparent"; btn.style.color = "#fff"; });
    });
    window.__devSkillSugestoesAtuais = filtradas;
    window.__devSkillSugestaoIndex = 0;
  };

  input.addEventListener("focus", () => renderSugestoes(input.value || ""));
  input.addEventListener("input", () => renderSugestoes(input.value));
  input.addEventListener("keydown", (e) => {
    const cur = window.__devSkillSugestoesAtuais || [];
    const idx = window.__devSkillSugestaoIndex || 0;
    if (e.key === "ArrowDown") { e.preventDefault(); window.__devSkillSugestaoIndex = Math.min(cur.length - 1, idx + 1); }
    else if (e.key === "ArrowUp") { e.preventDefault(); window.__devSkillSugestaoIndex = Math.max(0, idx - 1); }
    else if (e.key === "Enter") {
      e.preventDefault();
      const alvo = cur[window.__devSkillSugestaoIndex || 0];
      if (alvo) selecionar(alvo);
      return;
    } else if (e.key === "Escape") { lista.style.display = "none"; return; }
    if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      const alvo = cur[window.__devSkillSugestaoIndex];
      if (alvo) {
        const btn = lista.querySelector('button[data-id="' + alvo.id + '"]');
        btn && btn.focus();
      }
    }
  });
  input.addEventListener("blur", () => setTimeout(() => { lista.style.display = "none"; }, 200));
  this.enviarMensagemDevLog(`Buscar skill: <b>${entradas.length}</b> registradas. Digite qualquer parte do nome.`);
 }

 // Executa a skill selecionada no autocomplete do DevToolkit
 executarCheatSkillDoSeletor() {
 const sel = (typeof window !== "undefined") ? window.__devSkillSelecionada : null;
 const id = sel ? Number(sel.id) : NaN;
 if (!Number.isFinite(id)) {
 this.enviarMensagemDevLog("Busque a skill pelo nome e selecione na lista antes de usar.");
 return;
 }
 this._usarSkillReal(id);
 }

 // (executarCheatFlamethrower removido — usar o seletor de skills)
 // (executarCheatThunderShock removido — usar o seletor de skills)
 // (executarCheatMetronome removido — testar skills pelo seletor)

 // Cheat de status — aplica/remove no líder (item 6, útil para testar a Fruta Pecha)
 executarCheatInfligirStatusSelecionado() {
  const sel = document.getElementById("dev-status-select");
  const id = sel ? String(sel.value || "") : "";
  if (!id) { this.enviarMensagemDevLog("Selecione um status."); return; }
  this.executarCheatInfligirStatus(id);
 }

 executarCheatInfligirStatus(id) {
 const lider = window.player || window.player;
 if (!lider) { this.enviarMensagemDevLog("Sem líder ativo."); return; }
 if (!window.statusEngine) { this.enviarMensagemDevLog("statusEngine não carregado."); return; }
 const r = window.statusEngine.aplicarStatus(lider, id);
 this.enviarMensagemDevLog(r.ok
 ? ` STATUS APLICADO: <b>${String(id).toUpperCase()}</b> no líder.`
 : ` STATUS NÃO APLICADO (${r.motivo || "falha"}).`);
 }

 executarCheatCuraStatus() {
 const lider = window.player || window.player;
 if (!lider || !window.statusEngine) { this.enviarMensagemDevLog("Sem líder ativo / engine."); return; }
 const ok = window.statusEngine.removerStatus(lider, lider.statusAtual);
 this.enviarMensagemDevLog(ok ? " STATUS CURADO (limpar estado do líder)." : "Líder não tinha status.");
 }

 // Inimigo vivo mais próximo do líder
 _alvoMaisProximo() {
 const lider = window.player || window.player;
 if (!lider) return null;
 const inimigos = (window.listaInimigos || []).filter(e => !e.estaMorrendo);
 let alvo = null, melhor = Infinity;
 for (const e of inimigos) {
 const d = Math.max(Math.abs(e.gridX - lider.gridX), Math.abs(e.gridY - lider.gridY));
 if (d < melhor) { melhor = d; alvo = e; }
 }
 return alvo;
 }

 // Dispara uma skill real do PMDO (VFX + SFX + pose de golpe) no inimigo que está NA FRENTE do líder,
 // respeitando a direção de olhar — usa o MESMO checador do teclado F (fluxo principal "executarAtaqueBasicoDirecional").
 // Sem inimigo na frente → dispara sem alvo (VFX/pose sem dano). É independente do DevTool — pode ser removido sem deixar código morto.
 _usarSkillReal(idSkill) {
 const lider = window.player || window.player;
 if (!lider) {
 this.enviarMensagemDevLog(" SKILL: inicie o jogo para usar.");
 return;
 }
 if (!window.skillLogicEngine || typeof window.skillLogicEngine.calcularEExecutarAtaque !== "function") {
 this.enviarMensagemDevLog(" SKILL: motor de skills (SkillLogic.js) não carregado.");
 return;
 }
 const dados = window.skillDataBank ? window.skillDataBank.obterFichaTecnica(idSkill) : null;
 const alvo = (typeof window.alvoNaVisaoDoOlhar === "function")
  ? window.alvoNaVisaoDoOlhar(lider, dados ? dados.targetAlignments : 4)
  : null;
 if (!dados) {
 this.enviarMensagemDevLog(` SKILL: skill ${idSkill} não encontrada no banco.`);
 return;
 }
 // Alcance só bloqueia se houve um alvo válido fora de alcance (teste livre para VFX quando alvo=null);
 // estilos de teste: livre para qualquer setup, inclusive sem inimigo por perto.
 if (alvo) {
 const dist = Math.max(Math.abs(lider.gridX - alvo.gridX), Math.abs(lider.gridY - alvo.gridY));
 if (dist > (dados.range || 1)) {
 // Ainda assima dispara sem alvo (útil para testar VFX de golpes de longe sem mexer no mapa)
 window.skillLogicEngine.calcularEExecutarAtaque(idSkill, lider, null);
 this.enviarMensagemDevLog(` SKILL: <b>${dados.nome.toUpperCase()}</b> (sem alvo em alcance — VFX/pose disparadas sem dano).`);
 return;
 }
 }
 // Alvo existe e está no alcance (ou ausente) → dispara direto
 window.skillLogicEngine.calcularEExecutarAtaque(idSkill, lider, alvo);
 this.enviarMensagemDevLog(` SKILL: <b>${dados.nome.toUpperCase()}</b> (VFX+SFX)${alvo ? ` usada em ${alvo.nome || 'inimigo'}.` : ' disparada sem alvo.'}`);
 }

 // Cicla a borda do menu de itens pelas 15 variantes do MenuBorder.png
 // (5 estilos × 3 flashes — addX = 3*BorderStyle, addY = 3*BorderFlash no MenuBase.cs).
 executarCheatCiclarBorda() {
 if (!window.menuBolsa || typeof window.menuBolsa.ciclarBorda !== "function") {
 this.enviarMensagemDevLog(" BORDA: módulo menuBolsa.js não carregado.");
 return;
 }
 const info = window.menuBolsa.ciclarBorda();
 this.enviarMensagemDevLog(` BORDA DO MENU: ${info.nome.toUpperCase()} (estilo ${info.estilo}, flash ${info.flash})`);
 const btn = document.getElementById("btn-borda-menu");
 if (btn) btn.textContent = ` BORDA: ${info.nome.toUpperCase()}`;
 }

 // Método alternativo para manter a retrocompatibilidade
 async adicionar(nomeEspecie, gridX, gridY, tatica, nivel, specifiedSkills, intrinsic, spawnFeatures, itemSpawn) {
 return this.executarCheatSpawnMob(nomeEspecie, gridX, gridY, tatica, nivel, specifiedSkills, intrinsic, spawnFeatures, itemSpawn);
 }

 // Botão de cura rápida do Dev Toolkit da direita
 curarMestre() {
 if (window.player) {
 window.heroiHP = window.player.obterVidaMaxima();
 if (window.hud) window.hud.atualizarHPDisplay();
 this.enviarMensagemDevLog("️ REGENERADO: HP COMPLETAMENTE RESTAURADO!");
 }
 }

 executarCheatCurarHeroi() {
 this.curarMestre();
 }

 // Botão de EXP rápida para testes de progressão e Level Up
 executarCheatGanharExp(qtd = 50) {
 if (window.player && typeof window.player.ganharExp === "function") {
 window.player.ganharExp(qtd);
 this.enviarMensagemDevLog(` CHEAT EXP: +${qtd} EXP CONCEDIDA AO HERÓI!`);
 }
 }

  async executarCheatProximoAndar() {
    if (typeof window.usarEscada !== 'function') {
      this.enviarMensagemDevLog(' PROXIMO ANDAR: usarEscada indisponivel.');
      return;
    }
    if (!window.jogoIniciado) {
      this.enviarMensagemDevLog(' PROXIMO ANDAR: entre em uma dungeon primeiro.');
      return;
    }
    const andarAntes = window.andarAtual;
    await window.usarEscada();
    const zona = window.zoneLoader?.obterDungeonSelecionada?.();
    const maxAndar = zona ? window.zoneLoader.maxAndarDaZona(zona) : 0;
    const rot = (n) => window.rotuloAndarPMD ? window.rotuloAndarPMD(n) : `B${n}F`;
    if (maxAndar > 0 && window.andarAtual >= maxAndar) {
      this.enviarMensagemDevLog(` PROXIMO ANDAR: ${rot(andarAntes)} -> ${rot(window.andarAtual)} (ultimo andar; a proxima escada conclui).`);
    } else {
      this.enviarMensagemDevLog(` PROXIMO ANDAR: ${rot(andarAntes)} -> ${rot(window.andarAtual)}.`);
    }
  }

  async executarCheatMapaDebug30() {
    if (!window.dungeon || typeof window.dungeon.gerarMapaDebugSalaUnica !== 'function') {
      this.enviarMensagemDevLog(' DEBUG MAPA: dungeon.js sem gerarMapaDebugSalaUnica.');
      return;
    }
    window.mapaDebugSemCriaturas = true;
    window.andarAtual = 1;
    window.listaInimigos = [];
    if (window.respawnInimigos && typeof window.respawnInimigos.resetarAndar === 'function') window.respawnInimigos.resetarAndar(1);
    const novoMapa = window.dungeon.gerarMapaDebugSalaUnica(30);
    const spawn = (novoMapa && novoMapa.spawnLider) ? novoMapa.spawnLider : { x: 15, y: 15 };
    if (window.player) {
      const p = window.player;
      p.gridX = spawn.x; p.gridY = spawn.y; p.pixelX = spawn.x * 24; p.pixelY = spawn.y * 24;
      p.destinoPixelX = p.pixelX; p.destinoPixelY = p.pixelY;
      p.estaAndando = false; p.movendo = false; p.travadoNoAtaque = false; p.pendentePerguntaEscada = false;
      if (typeof p.definirAnimacao === 'function') p.definirAnimacao(p.idleAnimName || 'Idle', { loop: true });
    }
    if (Array.isArray(window.listaAliados)) {
      for (let k = 0; k < window.listaAliados.length; k++) {
        const a = window.listaAliados[k]; if (!a || a.estaMorrendo) continue;
        a.gridX = Math.max(1, spawn.x - 1 - k); a.gridY = spawn.y;
        a.pixelX = a.gridX * 24; a.pixelY = a.gridY * 24; a.destinoPixelX = a.pixelX; a.destinoPixelY = a.pixelY;
        a.estaAndando = false; a.movendo = false;
      }
    }
    if (window.minimap && typeof window.minimap.resetarFog === 'function') window.minimap.resetarFog();
    if (window.itensChaoManager && typeof window.itensChaoManager.limpar === 'function') window.itensChaoManager.limpar();
    if (window.hud && typeof window.hud.enviarMensagemLog === 'function') window.hud.enviarMensagemLog(' <b>DEBUG:</b> mapa 30x30 com 1 sala, sem criaturas.');
    this.enviarMensagemDevLog(' DEBUG: mapa 30x30 gerado (1 sala, sem criaturas).');
  }
}

// Vincula a ferramenta globalmente na aba do navegador
window.DevSandbox = new DeveloperSandbox();
// Popular o seletor de skills no DevTool assim que a janela carregar (SKILLS_AUTO já disponível)
if (typeof window !== "undefined") {
 window.addEventListener("load", () => { try { window.DevSandbox.popularSeletorSkills(); } catch (e) { console.warn("[DEV] popularSeletorSkills falhou:", e); } try { window.DevSandbox.popularSeletorItens(); } catch (e) { console.warn("[DEV] popularSeletorItens falhou:", e); } try { window.DevSandbox.popularSeletorMob(); } catch (e) { console.warn("[DEV] popularSeletorMob falhou:", e); } });
}
