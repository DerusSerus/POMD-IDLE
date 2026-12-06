// =================================================================================
// REPOSIÇÃO DE INIMIGOS (RespawnInimigos) — canônico ProcessMapTurnEnd +
// RespawnFromEligibleEvent do PMDO.
//
// No PMDO o andar nunca "acaba" porque a cada RespawnTime rodadas (fim do
// ProcessMapTurnEnd, ANTES do MapTurns++) o mapa verifica a cota: se houver
// menos de MaxFoes inimigos VIVOS (times em MapTeams; o time do jogador não
// conta), entra UM time novo sorteado do MESMO pool do andar (TeamSpawns,
// já filtrado pelo piso), ancorado num tile livre FORA da visão do líder.
//
// Fidelidade no Test Dungeon:
// - rodada = window.turnos.numeroRodada (reseta para 1 a cada andar, como
// o MapTurns do PMDO);
// - cota e intervalo vêm de data/zone_spawns.json (reposicao do DATA/ZONE,
// lida por piso — B1F = piso 0);
// - pool de espécies respeita a GERAÇÃO ATIVA e é filtrado pelo Range do
// piso (alcanceMin/alcanceMax), com fallback para o pool da zona;
// - âncora de spawn: tile de chão livre (caminhável, sem ator), fora da
// janela de visão do líder mais 2 SQMs de margem (±11x/±9y, a mesma do
// mapGenerator e do HUD) e nunca na escada — por isso o monstro "surge das
// sombras" fora dos olhos do jogador, igual ao PMDO.
// - spec: 1 mob por checagem (o jogo não tem times multi-membro; o PMDO
// repõe 1 time por checagem).
// =================================================================================
class RespawnInimigos {
 // Limite da janela de visão do líder (SQMs) + 2 SQMs de margem de segurança.
 // Mantém os monstros escondidos até estarem 2 SQMs fora do campo de visão
 // do líder, tanto na tela quanto no minimapa. Idêntico ao mapGenerator/HUD.
 static VISAO_X = 11;
 static VISAO_Y = 9;

 constructor() {
 this.emCurso = false;
 }

 // Tiles livres fora do campo de visão do líder (âncora de reposição)
 tilesLivresForaDaVisao(opcoes = {}) {
 const player = window.player || window.player;
 const dungeon = window.dungeon;
 if (!player || !dungeon || !dungeon.mapaAtual) return [];
 const escada = (dungeon.mapaAtual.escada) || window.escadaGrid || null;
 const salas = Array.isArray(dungeon.mapaAtual.salas) ? dungeon.mapaAtual.salas : [];
 const salasReservadas = salas.filter(s => s && (s.ehVault || s.ehBoss || s.ehShop));
 const emSalaReservada = (x, y) => salasReservadas.some(s => x >= s.x && x < s.x + s.w && y >= s.y && y < s.y + s.h);
 const raioMax = (opcoes && Number(opcoes.respawnRadius) > 0) ? Number(opcoes.respawnRadius) : 0;
 const livres = [];
 const dentroRaio = [];
 const cols = (dungeon.mapaAtual && dungeon.mapaAtual.largura) || dungeon.colunasGrid || 0;
 const linhas = (dungeon.mapaAtual && dungeon.mapaAtual.altura) || dungeon.linhasGrid || 0;
 for (let y = 0; y < linhas; y++) {
 for (let x = 0; x < cols; x++) {
 if (dungeon.ehEscada && dungeon.ehEscada(x, y)) continue;
 if (escada && escada.x === x && escada.y === y) continue;
 if (emSalaReservada(x, y)) continue;
 const dx = Math.abs(x - player.gridX);
 const dy = Math.abs(y - player.gridY);
 if (dx <= RespawnInimigos.VISAO_X && dy <= RespawnInimigos.VISAO_Y) continue;
 if (!dungeon.verificarChaoCaminhavel(x, y)) continue;
 const pos = { x, y };
 livres.push(pos);
 if (raioMax > 0 && Math.max(dx, dy) <= raioMax) dentroRaio.push(pos);
 }
 }
 return (raioMax > 0 && dentroRaio.length > 0) ? dentroRaio : livres;
 }

 inimigosVivos() {
 // O alvo de resgate e neutro: nao entra na cota de reposicao de inimigos.
 return (window.listaInimigos || []).filter(e => e && !e.estaMorrendo && !e.alvoMissao).length;
 }

 // Checagem canônica do fim da rodada (roda ANTES do numeroRodada++,
 // como o ProcessMapTurnEnd checa (MapTurns + 1) % RespawnTime == 0).
 async verificarReposicao(rodada) {
 if (this.emCurso) return;
 if (window.mapaDebugSemCriaturas) return;
 if (!window.jogoIniciado || !window.player) return;
 if (Number(window.heroiHP) <= 0) return;
 const rodadaAtual = Number(rodada)
 || (window.turnos ? Number(window.turnos.numeroRodada) : 1);

 const dadosZona = window.zoneLoader ? await window.zoneLoader.carregar() : null;
 if (!dadosZona) return;
 const zona = window.zoneLoader.zonaDoAndar(window.andarAtual);
 if (!zona) return;
 const conf = window.zoneLoader.reposicaoDoAndar(zona, window.andarAtual);
 if (conf.respawnTime <= 0) return;
 if (rodadaAtual % conf.respawnTime !== 0) return;

 const vivos = this.inimigosVivos();
 if (vivos >= conf.maxFoes) return;

 this.emCurso = true;
 try {
 await this._spawnReposicao(zona, vivos + 1, conf);
 } finally {
 this.emCurso = false;
 }
 }

 // Força a reposição na hora (cheat/botão do DevKit), ignorando o
 // intervalo de rodadas — respeita só a cota MaxFoes.
 async forcarReposicao() {
 if (this.emCurso) return;
 if (window.mapaDebugSemCriaturas) {
  window.DevSandbox?.enviarMensagemDevLog?.(" DEBUG: reposição desativada no Mapa Debug sem criaturas.");
  return;
 }
 if (!window.jogoIniciado || !window.player) return;
 const dadosZona = window.zoneLoader ? await window.zoneLoader.carregar() : null;
 if (!dadosZona) {
 window.DevSandbox?.enviarMensagemDevLog?.(" REPOSIÇÃO: data/zone_spawns.json indisponível.");
 return;
 }
 const zona = window.zoneLoader.zonaDoAndar(window.andarAtual);
 if (!zona) return;
 const conf = window.zoneLoader.reposicaoDoAndar(zona, window.andarAtual);
 const vivos = this.inimigosVivos();
 if (vivos >= conf.maxFoes) {
 window.DevSandbox?.enviarMensagemDevLog?.(` REPOSIÇÃO: andar no teto (${vivos}/${conf.maxFoes} mobs vivos).`);
 return;
 }
 this.emCurso = true;
 try {
 await this._spawnReposicao(zona, vivos + 1, conf);
 } finally {
 this.emCurso = false;
 }
 }

 async _spawnReposicao(zona, ocupacaoApos, conf) {
 const floorDef = (zona && window.zoneFloorPlan && typeof window.zoneFloorPlan.obterFloorDef === 'function')
  ? window.zoneFloorPlan.obterFloorDef(zona.id, window.andarAtual || 1, 0) : null;
 const livrosOpts = (floorDef && floorDef.respawnType === 'RespawnFromRandomEvent' && floorDef.respawnRadius > 0)
  ? { respawnRadius: floorDef.respawnRadius } : {};
 const livres = this.tilesLivresForaDaVisao(livrosOpts);
 if (livres.length === 0) {
 window.DevSandbox?.enviarMensagemDevLog?.(" REPOSIÇÃO: nenhum tile livre fora da visão — nada renasceu.");
 return;
 }
 const ancora = livres[Math.floor(Math.random() * livres.length)];
 const escolha = window.zoneLoader.sortearEspecieDoAndar(zona, window.andarAtual);
 const chaveEspecie = escolha ? String(escolha.especie || escolha.chave || '') : '';
 const especie = chaveEspecie
 ? chaveEspecie.charAt(0).toUpperCase() + chaveEspecie.slice(1)
 : (Math.random() < 0.5 ? "Bulbasaur" : "Squirtle");
 const taticaReposicao = (escolha && escolha.tatica) ? escolha.tatica : null;
 const nivelEscolha = (escolha && escolha.nivelMin) ? Math.max(1, Number(escolha.nivelMin) || 1) : null;
 const especif = (escolha && Array.isArray(escolha.specifiedSkills) && escolha.specifiedSkills.length) ? escolha.specifiedSkills.map(Number) : null;
 const instr = (escolha && typeof escolha.intrinsic === 'string' && escolha.intrinsic.trim()) ? escolha.intrinsic.trim().toLowerCase() : null;
 const feats = (escolha && Array.isArray(escolha.spawnFeatures) && escolha.spawnFeatures.length) ? escolha.spawnFeatures.map(String) : null;
 const spawnItens = (escolha && Array.isArray(escolha.itemSpawn) && escolha.itemSpawn.length) ? escolha.itemSpawn.map(it => ({ id: String(it && it.id), rate: Number(it && it.rate) || 0 })) : null;
 if (window.DevSandbox) {
 await window.DevSandbox.adicionar(especie, ancora.x, ancora.y, taticaReposicao, nivelEscolha, especif, instr, feats, spawnItens);
 }
 if (window.hud) {
 window.hud.enviarMensagemLog(
 ` <span style="color:#8fd3ff">REPOSIÇÃO:</span><b>${especie.toUpperCase()}</b> surgiu das sombras ` +
 `<span style="color:#666">(${ocupacaoApos}/${conf.maxFoes} mobs no andar)</span>`
 );
 }
 if (window.DevSandbox && typeof window.DevSandbox.enviarMensagemDevLog === "function") {
 window.DevSandbox.enviarMensagemDevLog(
 ` REPOSIÇÃO PMDO: ${especie} em [${ancora.x}, ${ancora.y}] ` +
 `(rodada atual, cota ${ocupacaoApos}/${conf.maxFoes}, 1 a cada ${conf.respawnTime} rodadas)`
 );
 }
 }
}

window.respawnInimigos = new RespawnInimigos();
