// --- INTELIGÃŠNCIA ARTIFICIAL DOS MONSTROS DA MASMORRA (POKEMONAI.JS) ---
// Arquitetura formal espelhada no RogueEssence / PMDO (Data/AI/ e AIInfo.cs):
// Implementa AITactic, AttackFoesPlan, FollowLeaderPlan, ExplorePlan e WaitPlan.
// Garante resoluÃ§Ã£o de passos em 8 direÃ§Ãµes, flanqueamento anti-travamento e cerco tÃ¡tico.
// HeurÃ­stica de direÃ§Ã£o: Chebyshev estrito (retas e diagonais equivalente â€” sem viÃ©s
// sistemÃ¡tico para diagonais). Empates sÃ£o quebrados aleatoriamente para nivelar
// a escolha entre as 8 direÃ§Ãµes, conforme comportamento 8-vias do grid PMDO.

// Retorna uma cÃ³pia embaralhada (Fisher-Yates) das direÃ§Ãµes, para quebrar empates
// de forma neutra entre retas e diagonais.
function embaralharDirecoes(base) {
    const a = [...base];
    for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const tmp = a[i]; a[i] = a[j]; a[j] = tmp;
    }
    return a;
}

const DIRECOES_PMD = [
 { x: 0, y: 1, linha: 0, nome: "Sul" },
 { x: 1, y: 1, linha: 1, nome: "Sudeste" },
 { x: 1, y: 0, linha: 2, nome: "Leste" },
 { x: 1, y: -1, linha: 3, nome: "Nordeste" },
 { x: 0, y: -1, linha: 4, nome: "Norte" },
 { x: -1, y: -1, linha: 5, nome: "Noroeste" },
 { x: -1, y: 0, linha: 6, nome: "Oeste" },
 { x: -1, y: 1, linha: 7, nome: "Sudoeste" }
];

// =========================================================================
// PLANOS DE IA CANÃ”NICOS (PMDO / ROGUEESSENCE)
// =========================================================================

class AttackFoesPlan {
 constructor(config = {}) {
 // AttackPattern: 1 (DumbAttack - bÃ¡sico), 2 (RandomAttack - aleatÃ³rio), 3 (SmartAttack - fraquezas)
 this.attackPattern = config.attackPattern ?? 1;
 // PositionPattern: 0 (Approach - direto), 1 (Close - aproximaÃ§Ã£o tÃ¡tica com cobertura), 2 (Avoid - projÃ©teis)
 this.positionPattern = config.positionPattern ?? 1;
 // AttackRange: raio de percepÃ§Ã£o (0 = sala inteira; 4 = dumb wander)
 this.attackRange = config.attackRange ?? 5;
 this.abandonRangeOnHit = config.abandonRangeOnHit ?? true;
 }

 // Alcance maximo de uma skill ofensiva no moveset (ex.: String Shot range 6)
 static _rangeAtaqueOfensiva(ator) {
 const equipadas = (ator && ator.equipadas ? ator.equipadas : []).filter(e => e !== null && e !== undefined).map(Number);
 let m = 1;
 for (const id of equipadas) {
 const ficha = (typeof window !== 'undefined' && window.skillDataBank && typeof window.skillDataBank.obterFichaTecnica === 'function')
 ? window.skillDataBank.obterFichaTecnica(id) : null;
 if (!ficha) continue;
 const r = Number(ficha.range) || 1;
 if (r > m) m = r;
 }
 return m;
 }

 executar(ator, alvo, ai) {
 if (!alvo || !window.dungeon) return null;
 const dist = ai.distanciaChebyshev(ator.gridX, ator.gridY, alvo.gridX, alvo.gridY);

 // Alcance maximo do moveset (ex.: String Shot range 6)
 const rangeMov = AttackFoesPlan._rangeAtaqueOfensiva(ator);
 const alcance = Math.max(this.attackRange, rangeMov);

 // Se o alvo estiver fora do alcance de caça configurado:
 if (this.attackRange > 0 && dist > alcance) {
 return null;
 }

 // PositionPattern (canônico PMDC, AttackFoesPlan.cs):
 //  0 = Approach (investir), 1 = Close (aproximar-se), 2 = Avoid (evitar proximidade)
 //  0/1: o inimigo AVANÇA em direção ao alvo até estar no alcance para bater
 //   (corpo a corpo, dist 1) - só então ataca. Evita o "ficar parado atirando".
 const position = Number(this.positionPattern) || 1;
 if (position >= 2) {
  // Avoid: ataca de longe quando pode; senão aproxima
  if (dist <= alcance) {
   return {
    tipo: "ATTACK",
    alvo: alvo,
    direcao: { dx: alvo.gridX - ator.gridX, dy: alvo.gridY - ator.gridY }
   };
  }
 } else {
  // Approach/Close: aproxima-se até dist 1
  if (dist > 1) {
   const passo = ai.calcularProximoPasso(ator, alvo, this.positionPattern);
   if (passo) {
    return {
     tipo: "MOVE",
     x: passo.x,
     y: passo.y,
     dx: passo.dx,
     dy: passo.dy
    };
   }
   if (dist <= alcance) {
    return {
     tipo: "ATTACK",
     alvo: alvo,
     direcao: { dx: alvo.gridX - ator.gridX, dy: alvo.gridY - ator.gridY }
    };
   }
   return null;
  }
  return {
   tipo: "ATTACK",
   alvo: alvo,
   direcao: { dx: alvo.gridX - ator.gridX, dy: alvo.gridY - ator.gridY }
  };
 }

 // Avoid longe demais: aproxima
 const passo = ai.calcularProximoPasso(ator, alvo, this.positionPattern);
 if (passo) {
  return {
   tipo: "MOVE",
   x: passo.x,
   y: passo.y,
   dx: passo.dx,
   dy: passo.dy
  };
 }
 return null;
}
}

class FollowLeaderPlan {
 constructor(config = {}) {
 this.distanciaIdeal = config.distanciaIdeal ?? 2;
 }

 executar(ator, lider, ai) {
 if (!lider || lider === ator || !window.dungeon) return null;
 const dist = ai.distanciaChebyshev(ator.gridX, ator.gridY, lider.gridX, lider.gridY);
 if (dist > this.distanciaIdeal) {
 const passo = ai.calcularProximoPasso(ator, lider, 0);
 if (passo) {
 return {
 tipo: "MOVE",
 x: passo.x,
 y: passo.y,
 dx: passo.dx,
 dy: passo.dy
 };
 }
 }
 return null;
 }
}

class ExplorePlan {
 constructor() {}

 executar(ator, alvo, ai) {
 const passo = ai.obterPassoVadiagem(ator);
 if (passo) {
 return {
 tipo: "MOVE",
 x: passo.x,
 y: passo.y,
 dx: passo.dx,
 dy: passo.dy
 };
 }
 return null;
 }
}

class WaitPlan {
 constructor() {}

 executar(ator, alvo, ai) {
 return { tipo: "WAIT" };
 }
}

// =========================================================================
// TÃTICA DE IA (AITACTIC - ROGUEESSENCE COMPATIBLE)
// =========================================================================

class AITactic {
 constructor(id, nome, planos = []) {
 this.id = id;
 this.nome = nome;
 this.planos = planos;
 }

 processarTurno(ator, alvo, ai) {
 for (const plano of this.planos) {
 const acao = plano.executar(ator, alvo, ai);
 if (acao) return acao;
 }
 return { tipo: "WAIT" };
 }
}

// TÃ¡ticas predefinidas conforme PMDO (Data/AI/*.json)
AITactic.WANDER_DUMB = new AITactic("wander_dumb", "Dumb Wander", [
 new AttackFoesPlan({ attackPattern: 1, positionPattern: 0, attackRange: 4, abandonRangeOnHit: true }),
 new ExplorePlan(),
 new WaitPlan()
]);

AITactic.WANDER_NORMAL = new AITactic("wander_normal", "Normal Wander", [
 new AttackFoesPlan({ attackPattern: 2, positionPattern: 1, attackRange: 0, abandonRangeOnHit: true }),
 new ExplorePlan(),
 new WaitPlan()
]);

AITactic.WAIT_ONLY = new AITactic("wait_only", "Wait Only", [
 new WaitPlan()
]);

// =========================================================================
// MOTOR CENTRAL DE IA (POKEMON AI ENGINE)
// =========================================================================

class PokemonAI {
 constructor(referenciaPlayer, isLider = false) {
 this.player = referenciaPlayer || window.player;
 this.isLider = isLider;
 console.log(" [IA PMD] Motor TÃ¡tico PMDO (Plans + Flanking BFS + 8 DireÃ§Ãµes) carregado.");
 }

 distanciaChebyshev(x1, y1, x2, y2) {
 return Math.max(Math.abs(x1 - x2), Math.abs(y1 - y2));
 }

 distanciaEuclidianaSq(x1, y1, x2, y2) {
 const dx = x1 - x2;
 const dy = y1 - y2;
 return dx * dx + dy * dy;
 }

 obterLinhaDirecao(dx, dy) {
 const sx = Math.sign(dx);
 const sy = Math.sign(dy);
 if (sx === 0 && sy === 1) return 0; // Sul
 if (sx === 1 && sy === 1) return 1; // Sudeste
 if (sx === 1 && sy === 0) return 2; // Leste
 if (sx === 1 && sy === -1) return 3; // Nordeste
 if (sx === 0 && sy === -1) return 4; // Norte
 if (sx === -1 && sy === -1) return 5; // Noroeste
 if (sx === -1 && sy === 0) return 6; // Oeste
 if (sx === -1 && sy === 1) return 7; // Sudoeste
 return 0;
 }

 obterTilesAdjacentesLivres(alvo, atorAtual) {
 if (!alvo || !window.dungeon) return [];
 const livres = [];

 for (const dir of DIRECOES_PMD) {
 const tx = alvo.gridX + dir.x;
 const ty = alvo.gridY + dir.y;

 if (!window.dungeon.isChao(tx, ty)) continue;

 const ocupante = window.dungeon.obterAtorEm ? window.dungeon.obterAtorEm(tx, ty, atorAtual) : null;
 if (!ocupante) {
 livres.push({ x: tx, y: ty, dist: this.distanciaEuclidianaSq(atorAtual.gridX, atorAtual.gridY, tx, ty) });
 }
 }

 return livres.sort((a, b) => a.dist - b.dist);
 }

 obterTilesDistanciaLivres(alvo, raio, atorAtual) {
 if (!alvo || !window.dungeon) return [];
 const livres = [];

 for (let dy = -raio; dy <= raio; dy++) {
 for (let dx = -raio; dx <= raio; dx++) {
 if (Math.max(Math.abs(dx), Math.abs(dy)) !== raio) continue;
 const tx = alvo.gridX + dx;
 const ty = alvo.gridY + dy;

 if (!window.dungeon.isChao(tx, ty)) continue;

 const ocupante = window.dungeon.obterAtorEm ? window.dungeon.obterAtorEm(tx, ty, atorAtual) : null;
 if (!ocupante) {
 livres.push({ x: tx, y: ty, dist: this.distanciaEuclidianaSq(atorAtual.gridX, atorAtual.gridY, tx, ty) });
 }
 }
 }

 return livres.sort((a, b) => a.dist - b.dist);
 }

 buscarCaminhoBFS(origemX, origemY, alvosObjetivo, atorAtual) {
 if (!alvosObjetivo || alvosObjetivo.length === 0 || !window.dungeon) return null;

 // Dijkstra com custos de passo: reta = 1, diagonal = 2.5.
 // A diagonal deliberadamente custa mais do que duas casas ortogonais (2 SQMs),
 // entao o inimigo anda reto sempre que possivel e so usa a diagonal quando
 // nao ha caminho reto viavel.
 const CUSTO_DIAGONAL = 2.5;
 const custoPasso = (dx, dy) => (dx !== 0 && dy !== 0 ? CUSTO_DIAGONAL : 1);

 // Heap binaria minima por custo acumulado
 const heap = [];
 const heapPush = (no) => {
 heap.push(no);
 let i = heap.length - 1;
 while (i > 0) {
 const pai = (i - 1) >> 1;
 if (heap[pai].custo <= heap[i].custo) break;
 const tmp = heap[pai]; heap[pai] = heap[i]; heap[i] = tmp;
 i = pai;
 }
 };
 const heapPop = () => {
 if (heap.length === 0) return null;
 const topo = heap[0];
 const ultimo = heap.pop();
 if (heap.length > 0) {
 heap[0] = ultimo;
 let i = 0;
 for (;;) {
 const esq = 2 * i + 1, dir = 2 * i + 2;
 let menor = i;
 if (esq < heap.length && heap[esq].custo < heap[menor].custo) menor = esq;
 if (dir < heap.length && heap[dir].custo < heap[menor].custo) menor = dir;
 if (menor === i) break;
 const tmp = heap[menor]; heap[menor] = heap[i]; heap[i] = tmp;
 i = menor;
 }
 }
 return topo;
 };

 const alvosSet = new Set(alvosObjetivo.map(t => `${t.x},${t.y}`));
 if (alvosSet.has(`${origemX},${origemY}`)) {
 return [];
 }

 const melhorCusto = new Map([[`${origemX},${origemY}`, 0]]);
 const predecessor = new Map();
 heapPush({ x: origemX, y: origemY, custo: 0 });

 const maxPassos = 300;
 let passos = 0;

 while (heap.length > 0 && passos < maxPassos) {
 passos++;
 const atual = heapPop();

 const chaveAtual = `${atual.x},${atual.y}`;
 if (atual.custo > (melhorCusto.get(chaveAtual) ?? Infinity)) continue; // entrada velha do heap

 if (alvosSet.has(chaveAtual)) {
 // Reconstroi o caminho a partir dos predecessores
 const caminho = [];
 let cur = chaveAtual;
 while (predecessor.has(cur)) {
 const passo = predecessor.get(cur);
 caminho.push(passo.passo);
 cur = passo.de;
 }
 caminho.reverse();
 return caminho;
 }

 for (const dir of DIRECOES_PMD) {
 const nx = atual.x + dir.x;
 const ny = atual.y + dir.y;
 const chave = `${nx},${ny}`;
 const novoCusto = atual.custo + custoPasso(dir.x, dir.y);

 if (novoCusto >= (melhorCusto.get(chave) ?? Infinity)) continue;
 if (!window.dungeon.isChao(nx, ny)) continue;

 if (window.player && nx === window.player.gridX && ny === window.player.gridY) continue;

 const ocupante = window.dungeon.obterAtorEm ? window.dungeon.obterAtorEm(nx, ny, atorAtual) : null;
 if (ocupante && !ocupante.estaMorrendo) continue;

 if (dir.x !== 0 && dir.y !== 0) {
 const parede1 = !window.dungeon.isChao(atual.x + dir.x, atual.y);
 const parede2 = !window.dungeon.isChao(atual.x, atual.y + dir.y);
 if (parede1 && parede2) continue;
 }

 melhorCusto.set(chave, novoCusto);
 predecessor.set(chave, { de: chaveAtual, passo: { x: nx, y: ny, dx: dir.x, dy: dir.y } });
 heapPush({ x: nx, y: ny, custo: novoCusto });
 }
 }

 return null;
 }

 calcularProximoPasso(ator, alvo, positionPattern = 1) {
 if (!ator || !alvo || !window.dungeon) return null;

 const dist = this.distanciaChebyshev(ator.gridX, ator.gridY, alvo.gridX, alvo.gridY);
 if (dist <= 1) return null;

 // Anel 1: 8 casas adjacentes ao redor do alvo
 const alvosAdjacentes = this.obterTilesAdjacentesLivres(alvo, ator);
 if (alvosAdjacentes.length > 0) {
 const caminho = this.buscarCaminhoBFS(ator.gridX, ator.gridY, alvosAdjacentes, ator);
 if (caminho && caminho.length > 0) {
 return {
 x: caminho[0].x,
 y: caminho[0].y,
 dx: caminho[0].x - ator.gridX,
 dy: caminho[0].y - ator.gridY
 };
 }
 }

 // Anel 2: Se adjacÃªncias estiverem bloqueadas/ocupadas, busca posiÃ§Ã£o a 2 SQMs
 const anel2 = this.obterTilesDistanciaLivres(alvo, 2, ator);
 if (anel2.length > 0) {
 const caminho2 = this.buscarCaminhoBFS(ator.gridX, ator.gridY, anel2, ator);
 if (caminho2 && caminho2.length > 0) {
 return {
 x: caminho2[0].x,
 y: caminho2[0].y,
 dx: caminho2[0].x - ator.gridX,
 dy: caminho2[0].y - ator.gridY
 };
 }
 }

 // Anel 3: Se atÃ© o 2Âº anel estiver congestionado por aliados, busca posiÃ§Ã£o a 3 SQMs
 const anel3 = this.obterTilesDistanciaLivres(alvo, 3, ator);
 if (anel3.length > 0) {
 const caminho3 = this.buscarCaminhoBFS(ator.gridX, ator.gridY, anel3, ator);
 if (caminho3 && caminho3.length > 0) {
 return {
 x: caminho3[0].x,
 y: caminho3[0].y,
 dx: caminho3[0].x - ator.gridX,
 dy: caminho3[0].y - ator.gridY
 };
 }
 }

 // Fallback HeurÃ­stico Guloso com Fluidez DinÃ¢mica
 let melhorDirecao = null;

 // Fase 1: Casas que reduzem ou mantÃªm a distÃ¢ncia. Entre candidatas com mesmo Chebyshev,
 // prefere o passo de menor custo (reta primeiro; diagonal sÃ³ quando nÃ£o hÃ¡ reta equivalente).
 let candidatas = [];
 let menorDist = Infinity;
 for (const dir of embaralharDirecoes(DIRECOES_PMD)) {
 const px = ator.gridX + dir.x;
 const py = ator.gridY + dir.y;

 if (!window.dungeon.verificarChaoCaminhavel(px, py, ator)) continue;

 const dCheb = this.distanciaChebyshev(px, py, alvo.gridX, alvo.gridY);

 if (dCheb <= dist) {
 if (dCheb < menorDist) {
 menorDist = dCheb;
 candidatas = [{ x: px, y: py, dx: dir.x, dy: dir.y }];
 } else if (dCheb === menorDist) {
 candidatas.push({ x: px, y: py, dx: dir.x, dy: dir.y });
 }
 }
 }
 if (candidatas.length > 0) {
 // Retas (custo 1) tÃªm preferÃªncia sobre diagonais (custo 2.5) dentro do mesmo Chebyshev
 const custoDe = (c) => (c.dx !== 0 && c.dy !== 0 ? 2.5 : 1);
 let menorCusto = Infinity;
 let retasOuBaratos = [];
 for (const c of candidatas) {
 const custo = custoDe(c);
 if (custo < menorCusto) { menorCusto = custo; retasOuBaratos = [c]; }
 else if (custo === menorCusto) { retasOuBaratos.push(c); }
 }
 melhorDirecao = retasOuBaratos[Math.floor(Math.random() * retasOuBaratos.length)];
 }

 // Fase 2: Se encurralado por aliados na frente, permite desvio lateral/contorno
 // (escolhe entre as casas mais prÃ³ximas em euclidiana, sorteando empates para nÃ£o enviesar)
 if (!melhorDirecao) {
 let menorEuclidGeral = Infinity;
 let candidatasFase2 = [];
 for (const dir of embaralharDirecoes(DIRECOES_PMD)) {
 const px = ator.gridX + dir.x;
 const py = ator.gridY + dir.y;

 if (!window.dungeon.verificarChaoCaminhavel(px, py, ator)) continue;

 const dEucl = this.distanciaEuclidianaSq(px, py, alvo.gridX, alvo.gridY);
 if (dEucl < menorEuclidGeral) {
 menorEuclidGeral = dEucl;
 candidatasFase2 = [{ x: px, y: py, dx: dir.x, dy: dir.y }];
 } else if (dEucl === menorEuclidGeral) {
 candidatasFase2.push({ x: px, y: py, dx: dir.x, dy: dir.y });
 }
 }
 if (candidatasFase2.length > 0) {
 melhorDirecao = candidatasFase2[Math.floor(Math.random() * candidatasFase2.length)];
 }
 }

 return melhorDirecao;
 }

 obterPassoVadiagem(ator) {
 if (!ator || !window.dungeon) return null;

 const dirAtual = DIRECOES_PMD[ator.linha] || DIRECOES_PMD[0];
 const frenteX = ator.gridX + dirAtual.x;
 const frenteY = ator.gridY + dirAtual.y;

 if (Math.random() < 0.65 && window.dungeon.verificarChaoCaminhavel(frenteX, frenteY, ator)) {
 return { x: frenteX, y: frenteY, dx: dirAtual.x, dy: dirAtual.y };
 }

 const direcoesLivres = DIRECOES_PMD.filter(d => {
 const sx = ator.gridX + d.x;
 const sy = ator.gridY + d.y;
 return window.dungeon.verificarChaoCaminhavel(sx, sy, ator);
 });

 if (direcoesLivres.length > 0) {
 const sorteada = direcoesLivres[Math.floor(Math.random() * direcoesLivres.length)];
 return {
 x: ator.gridX + sorteada.x,
 y: ator.gridY + sorteada.y,
 dx: sorteada.x,
 dy: sorteada.y
 };
 }

 return null;
 }

 processarIAInimigo(inimigo) {
 if (!inimigo || inimigo.estaMorrendo) return;
 // Dummy de teste (Sprite Substitute, "vida infinita"): permanece parado e
 // executa o Restore (id 105) todo turno com PP infinito. Usado para auditoria
 // de skills (VFX/dano/efetividade) sem precisar reiniciar a batalha.
 if (inimigo.dummyRestoreInfinito) {
 // Restore (id 105) executado pelo motor normal (VFX/eficÃ¡cia canÃ´nica)
 const motor = window.skillLogicEngine || window.skillLogic;
 if (motor && typeof motor.calcularEExecutarAtaque === 'function') {
 motor.calcularEExecutarAtaque(105, inimigo, inimigo);
 }
 return;
 }
 const alvo = window.player || this.player;
 if (!alvo || window.heroiHP <= 0) return;
 // CanÃ´nico ChargeOrReleaseEvent: o PokÃ©mon oculto nÃ£o pode ser atingido pelos inimigos.
 const alvoOculto = alvo.statusAtual && window.STATUS_PMDO && window.STATUS_PMDO[alvo.statusAtual] && window.STATUS_PMDO[alvo.statusAtual].oculto;
 if (alvoOculto) return;

 // Resolve a tÃ¡tica do monstro: WANDER_NORMAL (padrÃ£o) ou WANDER_DUMB
 const tatica = inimigo.tatica || AITactic.WANDER_NORMAL;
 const acao = tatica.processarTurno(inimigo, alvo, this);

 if (acao.tipo === "ATTACK") {
 inimigo.atualizarDirecaoOlhar(acao.direcao.dx, acao.direcao.dy);
 } else if (acao.tipo === "MOVE") {
  if (inimigo.contaVinculo || inimigo.acumulaBiding || (window.statusEngine && typeof window.statusEngine.ehCharge === 'function' && window.statusEngine.ehCharge(inimigo))) return; // Imobilizado/biding/charge: nao pode andar
 inimigo.atualizarDirecaoOlhar(acao.dx, acao.dy);
 inimigo.definirDestinoGrid(acao.x, acao.y);
 } else if (acao.tipo === "WAIT") {
 // Repouso seguro sem interrupÃ§Ã£o de turnos
 }
 }
}

window.AttackFoesPlan = AttackFoesPlan;
window.FollowLeaderPlan = FollowLeaderPlan;
window.ExplorePlan = ExplorePlan;
window.WaitPlan = WaitPlan;
window.AITactic = AITactic;
window.PokemonAI = PokemonAI;
