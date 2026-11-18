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

// Linha de visao (Bresenham) de mapa inteiro: paredes e tiles fora do mapa bloqueiam
// a deteccao. Nao ha raio de visao arbitrario (wander_normal: AttackRange=0 = mapa inteiro).
// PMDO canonico: o inimigo percebe o alvo enquanto houver linha reta livre entre eles
// (salas privadas nao revelam o lider; corredores abertos revelam o mapa todo).
function _temLinhaDeVisao(dungeon, x1, y1, x2, y2) {
 const dx = Math.abs(x2 - x1);
 const dy = Math.abs(y2 - y1);
if (!dungeon || typeof dungeon.isChao !== 'function') return true;
 let err = dx - dy;
 let x = x1, y = y1;
 let seguranca = dx + dy + 4;
 while (seguranca-- > 0) {
 if (x === x2 && y === y2) return true;
 const e2 = 2 * err;
 if (e2 > -dy) { err -= dy; x += (x1 < x2 ? 1 : -1); }
 if (e2 < dx) { err += dx; y += (y1 < y2 ? 1 : -1); }
 if (x === x2 && y === y2) return true; // o tile do alvo conta como visível mesmo sendo parede ara
 if (!dungeon.isChao(x, y)) return false; // parede no meio do caminho: sem detecção
 }
 return true;
}

// "Viu o alvo?" - mesma decisão para detecção de todos os planos de combate.
function _mesmaSala(ator, alvo) {
 if (!ator || !alvo) return true;
 return _temLinhaDeVisao(window.dungeon, ator.gridX, ator.gridY, alvo.gridX, alvo.gridY);
}

// Alinhamento em uma das 8 vias puras (cardinal ou diagonal perfeita):
// o alvo precisa estar na MESMA linha horizontal, vertical ou diagonal do ator;
// qualquer outra posição não é uma reta do ator.
function _estaAlinhado(ator, alvo) {
 if (!ator || !alvo) return false;
 const dx = Math.abs(alvo.gridX - ator.gridX);
 const dy = Math.abs(alvo.gridY - ator.gridY);
 return dx === 0 || dy === 0 || dx === dy;
}

// =========================================================================
// PLANOS DE IA CANÃ”NICOS (PMDO / ROGUEESSENCE)
// =========================================================================

class AttackFoesPlan {
 constructor(config = {}) {
  // AttackPattern (canônico, AIPlan.cs enum AttackChoice):
  //  0 = StandardAttack (só Attack), 1 = DumbAttack (pesos, Attack x2),
  //  2 = RandomAttack (pesos), 3 = StatusAttack (prioriza Status), 4 = SmartAttack (melhor)
  this.attackPattern = config.attackPattern ?? 1;
  // PositionPattern (canônico, AIPlan.cs enum PositionChoice):
  //  0 = Approach (move in mesmo fora de alcance), 1 = Close (fecha dentro do alcance), 2 = Avoid (mantem distancia)
  this.positionPattern = config.positionPattern ?? 1;
  // AttackRange/StatusRange/SelfStatusRange: alcance MAXIMO (em Dist8) para
  // atacar/debuffar/self-buffar (relacao com o foe mais proximo; abandonado se foi alvo)
  this.attackRange = config.attackRange ?? 0;
  this.statusRange = config.statusRange ?? 0;
  this.selfStatusRange = config.selfStatusRange ?? 0;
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
  // Hustle (canonico AddRangeEvent Range=-1): -1 de alcance quando a habilidade presente
  if (String(ator.intrinsic || '') === 'hustle') m = Math.max(1, m - 1);
  // Compound Eyes (canonico AddRangeEvent Range=+1): +1 de alcance quando a habilidade presente
  if (String(ator.intrinsic || '') === 'compound_eyes') m = m + 1;
 return m;
 }

 executar(ator, alvo, ai) {
  if (!alvo || !window.dungeon) return null;

  // Linha de visao (LoS/Bresenham): parede bloqueia a deteccao.
  // targetLoc canonico: atualiza a memoria do ultimo local conhecido;
  // sem visao, anda ate o ultimo local visto (nao vazia).
  const veAlvo = _mesmaSala(ator, alvo);
  if (veAlvo) {
   ator._lastSeenTargetLoc = { x: alvo.gridX, y: alvo.gridY };
  } else if (ator._lastSeenTargetLoc && ator._lastSeenTargetLoc.x === ator.gridX && ator._lastSeenTargetLoc.y === ator.gridY) {
   // ja chegou no ultimo local visto
   ator._lastSeenTargetLoc = null;
  } else if (ator._lastSeenTargetLoc) {
   // sem visao, sem chegar ainda: anda ate o ultimo local visto
   const alvoMemoria = { gridX: ator._lastSeenTargetLoc.x, gridY: ator._lastSeenTargetLoc.y, nome: "alvo", ehLider: false, estaMorrendo: false };
   const passoMemo = ai.calcularProximoPasso(ator, alvoMemoria, 0);
   if (passoMemo && passoMemo.x !== undefined && (passoMemo.x !== ator.gridX || passoMemo.y !== ator.gridY)) {
    return {
     tipo: "MOVE",
     x: passoMemo.x,
     y: passoMemo.y,
     dx: passoMemo.dx,
     dy: passoMemo.dy
    };
   }
   // sem caminho ou terminou
   ator._lastSeenTargetLoc = null;
  }

  // Nao ve o alvo agora (ou chegou e esqueceu): retorna para o fallback (ExplorePlan)
  if (!veAlvo) return null;

 const dist = ai.distanciaChebyshev(ator.gridX, ator.gridY, alvo.gridX, alvo.gridY);


  // Alcance maximo do moveset (ex.: String Shot range 6)
  const rangeMov = AttackFoesPlan._rangeAtaqueOfensiva(ator);
  const alcance = Math.max(this.attackRange, rangeMov);

  // Se o alvo estiver fora do alcance de caça configurado:
  if (this.attackRange > 0 && dist > alcance) {
   return null;
  }

  // AbandonRangeOnHit (canônico): foi alvo de ataque -> ignora os ranges
  const abandon = this.abandonRangeOnHit && !!ator.foiAlvejado;
  const ranges = { attackRange: this.attackRange, statusRange: this.statusRange, selfStatusRange: this.selfStatusRange };
  const cantWalk = !!(window.statusEngine && typeof window.statusEngine.naoPodeAndar === 'function'
   ? window.statusEngine.naoPodeAndar(ator)
   : (window.statusEngine && typeof window.statusEngine.ehCharge === 'function' && window.statusEngine.ehCharge(ator)));

  // CantWalk (canônico: usa move no lugar de andar)
  if (cantWalk && typeof window !== 'undefined' && window.AIChoiceEngine && _estaAlinhado(ator, alvo)) {
   const choice = window.AIChoiceEngine.escolher(this.attackPattern, ator, alvo, ranges, abandon);
   if (choice) return {
    tipo: "ATTACK",
    alvo: alvo,
    direcao: { dx: alvo.gridX - ator.gridX, dy: alvo.gridY - ator.gridY },
    skillId: choice.skillId
   };
   return null;
  }

  // Sem move ofensivo direta ao alcance do alvo: NAO ataca spam de debuffs que nunca termina.
  // Deixa o plano continuar para o passo de aproximacao (MOVE) ate entrar no range da move direta.
  const temMoveOfensiva = AIChoiceEngine.canAttackTarget(ator, alvo);
  if (!temMoveOfensiva) {
   // Aproximacao direta; usa posicionamento (nao topa ataque)
   const passoAp = ai.calcularProximoPasso(ator, alvo, this.positionPattern);
   if (passoAp) {
    return { tipo: "MOVE", x: passoAp.x, y: passoAp.y, dx: passoAp.dx, dy: passoAp.dy };
   }
   return null;
  }
  // Tenta usar move (com os range/alinhamento canonicos) antes de se mover
  const choiceAtaque = (typeof window !== 'undefined' && window.AIChoiceEngine && _estaAlinhado(ator, alvo))
   ? window.AIChoiceEngine.escolher(this.attackPattern, ator, alvo, ranges, abandon) : null;
  if (choiceAtaque) {
   return {
    tipo: "ATTACK",
    alvo: alvo,
    direcao: { dx: alvo.gridX - ator.gridX, dy: alvo.gridY - ator.gridY },
    skillId: choiceAtaque.skillId
   };
  }
  const position = Number(this.positionPattern) || 1;
  if (position >= 2) {
   // Avoid (can�nico "move as far as possible within range"): se ja esta dentro
   // do alcance maximo mas perto demais, recua para o tile livre mais longe possivel
   // (mantendo-se ao alcance); senao, aproxima ate entrar no alcance.
   const alcanceAvoid = Math.max(1, Number(alcance) || 1);
   if (dist < alcanceAvoid) {
    let melhor = null, melhorDist = dist;
    for (const dir of DIRECOES_PMD) {
     const nx = ator.gridX + dir.x;
     const ny = ator.gridY + dir.y;
     if (!window.dungeon || typeof window.dungeon.verificarChaoCaminhavel !== 'function') continue;
     if (!window.dungeon.verificarChaoCaminhavel(nx, ny, ator)) continue;
     const nd = ai.distanciaChebyshev(nx, ny, alvo.gridX, alvo.gridY);
     if (nd > melhorDist && nd <= alcanceAvoid) {
      melhorDist = nd;
      melhor = { x: nx, y: ny, dx: dir.x, dy: dir.y };
     }
    }
    if (melhor) {
     return {
      tipo: "MOVE",
      x: melhor.x,
      y: melhor.y,
      dx: melhor.dx,
      dy: melhor.dy
     };
    }
   }
   // Fora do alcance: aproxima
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
  // Se o alvo nao esta em alinhamento/alcance ainda, aproxima-se buscando
  // o tile onde a habilidade pode ser usada com maior valor (canonico FillRangeTargets).
  const tentativaAtacar = this.positionPattern < 2; // Approach/Close tenta posicionar melhor antes de atacar
  if (tentativaAtacar && typeof window !== 'undefined' && window.AIRangeCalculator && !_estaAlinhado(ator, alvo)) {
   try {
    const hash = window.AIRangeCalculator.fillRangeTargets(ator, alvo);
    const melhorTile = window.AIRangeCalculator.bestAttackTile(hash, ator.gridX, ator.gridY);
    if (melhorTile && (melhorTile.x !== ator.gridX || melhorTile.y !== ator.gridY)) {
     // no locomotion tiles we cannot into (wall): fallback to straight chase
     if (!window.dungeon || typeof window.dungeon.verificarChaoCaminhavel !== 'function' || window.dungeon.verificarChaoCaminhavel(melhorTile.x, melhorTile.y, ator)) {
      const passo = ai.calcularProximoPasso(ator, { gridX: melhorTile.x, gridY: melhorTile.y, nome: 'tile', estaMorrendo: false }, 0);
      if (passo) {
       return { tipo: 'MOVE', x: passo.x, y: passo.y, dx: passo.dx, dy: passo.dy };
      }
     }
    }
   } catch (_) { /* silencioso: usa comportamento atual */ }
  }

  // Approach/Close: aproxima ate entrar no alcance do moveset e entao ataca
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
// PLANOS ADICIONAIS (PMDO / PMDC - Data/AI/*.json)
// =========================================================================

// PreparePlan (turret.json / wait_attack.json): o monstro permanece IMOvel e
// so ataca quando o alvo entra no alcance do moveset (AttackPattern aleatÃ³rio).
class PreparePlan {
 constructor(config = {}) {
 this.attackPattern = config.attackPattern ?? 2;
 }

 executar(ator, alvo, ai) {
 if (!alvo) return null;
 if (!_mesmaSala(ator, alvo)) return { tipo: "WAIT" };
 const dist = ai.distanciaChebyshev(ator.gridX, ator.gridY, alvo.gridX, alvo.gridY);
 const alcance = Math.max(1, AttackFoesPlan._rangeAtaqueOfensiva(ator));
 if (dist <= alcance) {
 return {
 tipo: "ATTACK",
 alvo: alvo,
 direcao: { dx: alvo.gridX - ator.gridX, dy: alvo.gridY - ator.gridY }
 };
 }
 return { tipo: "WAIT" };
 }
}

// ExploreIfSeenPlan (wait_and_see.json / weird_tree.json):
//  Negate = false -> sÃ³ vagueia quando estÃ¡ VENDO o alvo
//  Negate = true  -> sÃ³ vagueia quando NÃƒO estÃ¡ vendo o alvo
// Fora da condiÃ§Ã£o devolve null (o plano seguinte decide: WAIT).
class ExploreIfSeenPlan {
 constructor(config = {}) {
 this.negate = !!(config && config.negate);
 this._interno = new ExplorePlan();
 }

 executar(ator, alvo, ai) {
 const visto = _mesmaSala(ator, alvo);
 const ativo = this.negate ? !visto : visto;
 if (!ativo) return null;
 return this._interno.executar(ator, alvo, ai);
 }
}

// WaitUntilAttackedPlan (weird_tree.json, StatusIndex "last_targeted_by"):
// o monstro espera IMOvel atÃ© ser alvo de um ataque; depois libera os prÃ³ximos
// planos (AttackFoesPlan) para agir.
class WaitUntilAttackedPlan {
 constructor() {}

 executar(ator, alvo, ai) {
 if (ator && ator.foiAlvejado) return null;
 return { tipo: "WAIT" };
 }
}

// SpamAttackPlan (spam_attack.json / moon_dance.json): usa a primeira skill disponivel no moveset.
class SpamAttackPlan extends WaitPlan {
 constructor() { super(); }

 executar(ator, alvo, ai) {
  if (!alvo) return null;
  const equipadas = (Array.isArray(ator.equipadas) ? ator.equipadas : [])
   .filter(e => e !== null && e !== undefined).map(Number);
  if (equipadas.length === 0) return null;
  return {
   tipo: "ATTACK",
   alvo: alvo,
   direcao: { dx: alvo.gridX - ator.gridX, dy: alvo.gridY - ator.gridY },
   skillId: equipadas[0]
  };
 }
}

// BossPlan (staged_boss.json): AttackFoesPlan Pattern 4 (smart) Position 2 (avoid).
// No PMDC, a menos de 50% de HP destrava moves seladas; nosso motor nao tem
// moves seladas: a flag _bossUnlockAllMoves e marcada (para quando houver).
class BossPlan extends AttackFoesPlan {
 constructor(config = {}) {
  super(Object.assign({ attackPattern: 4, positionPattern: 2 }, config || {}));
 }

 executar(ator, alvo, ai) {
  if (ator && typeof ator.hpAtual === 'number' && typeof ator.obterVidaMaxima === 'function') {
   if (ator.hpAtual * 2 < ator.obterVidaMaxima()) ator._bossUnlockAllMoves = true;
  }
  return super.executar(ator, alvo, ai);
 }
}

// RetreaterPlan (retreater.json / retreater_itemless.json, Factor):
// monstro que mantÃ©m distÃ¢ncia: recua quando o alvo chega perto (dist <= factor).
class RetreaterPlan {
 constructor(config = {}) {
 this.factor = config.factor ?? 3;
 }

 executar(ator, alvo, ai) {
 if (!alvo || !window.dungeon) return null;
 const dist = ai.distanciaChebyshev(ator.gridX, ator.gridY, alvo.gridX, alvo.gridY);
 if (dist > this.factor) return null; // longe o suficiente: deixa o prÃ³ximo plano agir
 let melhores = [];
 let melhorDist = dist;
 for (const dir of DIRECOES_PMD) {
 const nx = ator.gridX + dir.x;
 const ny = ator.gridY + dir.y;
 if (typeof window.dungeon.verificarChaoCaminhavel !== 'function') continue;
 if (!window.dungeon.verificarChaoCaminhavel(nx, ny, ator)) continue;
 const nd = ai.distanciaChebyshev(nx, ny, alvo.gridX, alvo.gridY);
 if (nd > melhorDist) { melhorDist = nd; melhores = [{ x: nx, y: ny, dx: dir.x, dy: dir.y }]; }
 else if (nd === melhorDist && melhorDist > dist) { melhores.push({ x: nx, y: ny, dx: dir.x, dy: dir.y }); }
 }
 if (melhores.length === 0) return null;
 const escolhido = melhores[Math.floor(Math.random() * melhores.length)];
 return { tipo: "MOVE", x: escolhido.x, y: escolhido.y, dx: escolhido.dx, dy: escolhido.dy };
 }
}

// FindItemPlan (item_finder.json): vai atÃ© o item de chÃ£o mais prÃ³ximo e o coleta
// (o item some do chÃ£o e vai para a "posse" do inimigo; no PMDO ele o usa depois).
class FindItemPlan {
 constructor(config = {}) {
  this.includeMoney = !!(config && config.includeMoney);
 }

 executar(ator, alvo, ai) {
  if (!window.dungeon) return null;
  // DontWantItem can�nico: se o NPC j� tem item equipado, n�o coleta outro
  if (ator && ator.equipadoItem) return null;
  const itens = Array.isArray(window.itensNoChao) ? window.itensNoChao : [];
  if (itens.length === 0) return null;
  // Item mais pr�ximo (Chebyshev)
  let alvoItem = null, melhor = Infinity;
  for (const it of itens) {
   if (!it) continue;
   const d = ai.distanciaChebyshev(ator.gridX, ator.gridY, it.x, it.y);
   if (d < melhor) { melhor = d; alvoItem = it; }
  }
  if (!alvoItem) return null;
  if (melhor === 0) {
   const remover = (window.itensChaoManager && typeof window.itensChaoManager.removerDoChao === 'function')
    ? () => window.itensChaoManager.removerDoChao(alvoItem)
    : () => { const idx = itens.indexOf(alvoItem); if (idx >= 0) itens.splice(idx, 1); };
   if (remover()) {
    // NPC equipa o item que pegou (canonico: EquippedItem nao vazio depois do PickUp)
    ator.equipadoItem = String(alvoItem.id);
    const db = window.ITENS_PMDO && window.ITENS_PMDO[alvoItem.id];
    const nomeItem = (db && ((db.nomePt && db.nomePt.trim()) || db.nomeEn)) || alvoItem.id;
    console.log('[IA] ' + String(ator.nome || 'inimigo').toUpperCase() + ' equipou ' + String(nomeItem).toUpperCase());
    if (window.hud && typeof window.hud.enviarMensagemLog === 'function') {
     window.hud.enviarMensagemLog(' <b>' + String(ator.nome || 'inimigo').toUpperCase() + '</b> pegou <b>' + nomeItem + '</b>!');
    }
    return { tipo: "WAIT" };
   }
   return null;
  }
  // Caminha em dire��o ao item (reusa o BFS com alvo item-like)
  const passo = ai.calcularProximoPasso(ator, { gridX: alvoItem.x, gridY: alvoItem.y }, 0);
  if (passo) {
   return { tipo: "MOVE", x: passo.x, y: passo.y, dx: passo.dx, dy: passo.dy };
  }
  return null;
 }
}

// ThiefPlan (thief.json - transcri�ao fiel de ThiefPlan.cs/AvoidPlan.cs/DumbAvoid):
// o ladrao segura um item e FOGE somando a distancia^2 a todos os inimigos vistos;
// escolhe a direcao que maximiza o total; encurralado, fica parado (AbortIfCornered).
// Visibilidade canonica: GetSeenCharacters -> LoS Bresenham (substituicao equivalente do nosso motor).
class ThiefPlan {
  constructor(config = {}) {
    this.factor = config && config.factor != null ? Number(config.factor) : 0;
  }
  executar(ator, alvo, ai) {
    if (!ator || ator.estaMorrendo || !window.dungeon) return null;
    if (!ator.equipadoItem) return null; // sem item: nenhuma fuga a executar
    const foes = [];
    const linhaDeVisao = (x1, y1, x2, y2) => (typeof _temLinhaDeVisao === 'function' ? _temLinhaDeVisao(window.dungeon, x1, y1, x2, y2) : true);
    const considera = (ent) => { if (ent && !ent.estaMorrendo && linhaDeVisao(ator.gridX, ator.gridY, ent.gridX, ent.gridY)) foes.push(ent); };
    if (window.player && !window.player.estaMorrendo) considera(window.player);
    for (const al of (Array.isArray(window.listaAliados) ? window.listaAliados : [])) considera(al);
    if (foes.length === 0) return null; // ninguem nos vigiando: sem fuga
    let melhor = { dist: -1, dir: null };
    let alternativas = [];
    for (const dir of DIRECOES_PMD) {
      const nx = ator.gridX + dir.x;
      const ny = ator.gridY + dir.y;
      if (typeof window.dungeon.verificarChaoCaminhavel === 'function' && !window.dungeon.verificarChaoCaminhavel(nx, ny, ator)) continue;
      let d = 0;
      for (const f of foes) { const dx = nx - f.gridX; const dy = ny - f.gridY; d += dx * dx + dy * dy; }
      if (d > melhor.dist) { melhor = { dist: d, dir }; alternativas = [dir]; }
      else if (d === melhor.dist) { alternativas.push(dir); }
    }
    if (alternativas.length === 0) return null; // sem direcao viavel (AbortIfCornered)
    const escolhido = alternativas[Math.floor(Math.random() * alternativas.length)];
    return { tipo: "MOVE", x: ator.gridX + escolhido.x, y: ator.gridY + escolhido.y, dx: escolhido.x, dy: escolhido.y };
  }
}


// =========================================================================
// TÃTICA DE IA (AITACTIC - ROGUEESSENCE COMPATIBLE)
// =========================================================================

// PrepareWithLeaderPlan.cs:54-99 (tatica padrao stick_together do PMDO):
// segue o lider; quando nao ha para onde avancar, ataca um inimigo alcancavel
// a partir de onde esta (SmartAttack / AttackChoice 4, fallback StandardAttack).
class PrepareWithLeaderPlan {
 constructor(config = {}) {
  this.follow = new FollowLeaderPlan({ distanciaIdeal: config.distanciaIdeal ?? 1 });
  this.attackPattern = config.attackPattern ?? 4;
 }

 executar(ator, lider, ai) {
  if (!lider) return null;
  const seguir = this.follow.executar(ator, lider, ai);
  if (seguir && seguir.tipo !== "WAIT") return seguir;

  const foe = this._foeMaisProximo(ator, ai);
  if (foe && _mesmaSala(ator, foe) && _estaAlinhado(ator, foe)) {
   const ranges = { attackRange: 0, statusRange: 0, selfStatusRange: 4, abandonRangeOnHit: true };
   const escolher = (window.AIChoiceEngine && typeof window.AIChoiceEngine.escolher === 'function')
     ? window.AIChoiceEngine.escolher.bind(window.AIChoiceEngine) : null;
   const choice = escolher
     ? (escolher(this.attackPattern, ator, foe, ranges, !!ator.foiAlvejado)
        || escolher(0, ator, foe, ranges, !!ator.foiAlvejado))
     : null;
   if (choice) {
    return {
     tipo: "ATTACK",
     alvo: foe,
     skillId: choice.skillId,
     direcao: { dx: foe.gridX - ator.gridX, dy: foe.gridY - ator.gridY }
    };
   }
  }
  return seguir || { tipo: "WAIT" };
 }

 _foeMaisProximo(ator, ai) {
  let melhor = null, menor = Infinity;
  for (const foe of (window.listaInimigos || [])) {
   if (!foe || foe.estaMorrendo) continue;
   const d = ai.distanciaChebyshev(ator.gridX, ator.gridY, foe.gridX, foe.gridY);
   if (d < menor) { menor = d; melhor = foe; }
  }
  return melhor;
 }
}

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
 new AttackFoesPlan({ attackPattern: 1, positionPattern: 0, attackRange: 4, statusRange: 4, selfStatusRange: 3, abandonRangeOnHit: true }),
 new ExplorePlan(),
 new WaitPlan()
]);

AITactic.WANDER_NORMAL = new AITactic("wander_normal", "Normal Wander", [
 new AttackFoesPlan({ attackPattern: 2, positionPattern: 1, attackRange: 0, abandonRangeOnHit: true }),
 new ExplorePlan(),
 new WaitPlan()
]);

// stick_together.json: tatica padrao do aliado da equipe (DefaultAI do PMDO).
// Ordem canonica: PrepareWithLeaderPlan -> AttackFoesPlan -> FindItemPlan ->
// ExplorePlan -> WaitPlan.
AITactic.STICK_TOGETHER = new AITactic("stick_together", "Stick Together", [
  new PrepareWithLeaderPlan({ attackPattern: 4 }),
  new AttackFoesPlan({ attackPattern: 4, positionPattern: 1, attackRange: 0, abandonRangeOnHit: true }),
  new FindItemPlan({ includeMoney: false }),
  new ExplorePlan(),
  new WaitPlan()
]);

AITactic.WAIT_ONLY = new AITactic("wait_only", "Wait Only", [
 new WaitPlan()
]);

// TÃ¡ticas canÃ´nicas adicionais (PMDO / PMDC - Data/AI/*.json), usadas pelos
// spawns de geraÃ§Ã£o 1. A ordem dos planos segue o JSON canÃ´nico.
// FollowLeaderPlan nÃ£o Ã© incluÃ­do: no canÃ´nico ele segue o lÃ­der do PRÃ“PRIO
// grupo do ator; para monstros selvagens (grupo de 1) Ã© um no-op, entÃ£o omiti-lo
// preserva o comportamento sem seguir o jogador por engano.
AITactic.WANDER_NORMAL_ITEMLESS = AITactic.WANDER_NORMAL;
AITactic.WANDER_DUMB_ITEMLESS = AITactic.WANDER_DUMB;

// wait_and_see.json: ataca de perto (Approach, alcance 4) quando vÃª; vagueia
// apenas se vÃª o alvo; senÃ£o espera parado.
AITactic.WAIT_AND_SEE = new AITactic("wait_and_see", "Wait and See", [
 new AttackFoesPlan({ attackPattern: 1, positionPattern: 0, attackRange: 4, statusRange: 4, selfStatusRange: 3, abandonRangeOnHit: true }),
 new ExploreIfSeenPlan({ negate: false }),
 new WaitPlan()
]);

// turret.json / wait_attack.json: parado, ataca quando o alvo entra no alcance.
AITactic.TURRET = new AITactic("turret", "Turret", [
 new PreparePlan({ attackPattern: 2 }),
 new WaitPlan()
]);
AITactic.WAIT_ATTACK = AITactic.TURRET;

// retreater.json / retreater_itemless.json: recua quando o alvo chega perto.
AITactic.RETREATER = new AITactic("retreater", "Retreater", [
 new RetreaterPlan({ factor: 3 }),
 new AttackFoesPlan({ attackPattern: 2, positionPattern: 1, attackRange: 0, abandonRangeOnHit: true }),
 new ExplorePlan(),
 new WaitPlan()
]);
AITactic.RETREATER_ITEMLESS = AITactic.RETREATER;

// weird_tree.json: vagueia quando NÃƒO vÃª o alvo; parado ao vÃª-lo;
// sÃ³ revida depois de ser alvejado por um ataque.
AITactic.WEIRD_TREE = new AITactic("weird_tree", "Weird Tree", [
 new ExploreIfSeenPlan({ negate: true }),
 new WaitUntilAttackedPlan(),
 new AttackFoesPlan({ attackPattern: 2, positionPattern: 1, attackRange: 0, abandonRangeOnHit: true }),
 new WaitPlan()
]);

// item_finder.json: ataca (Approach/Random) e, fora de combate, vai pegar o
// item mais prÃ³ximo do chÃ£o.
AITactic.ITEM_FINDER = new AITactic("item_finder", "Item Finder", [
 new AttackFoesPlan({ attackPattern: 2, positionPattern: 1, attackRange: 0, abandonRangeOnHit: true }),
 new FindItemPlan({ includeMoney: false }),
 new ExplorePlan(),
 new WaitPlan()
]);

// thief.json: rouba o item mais prÃ³ximo do chÃ£o; fora de combate ataca.
AITactic.THIEF = new AITactic("thief", "Thief", [
 new ThiefPlan(),
 new AttackFoesPlan({ attackPattern: 2, positionPattern: 1, attackRange: 0, abandonRangeOnHit: true }),
 new ExplorePlan(),
 new WaitPlan()
]);

// Registro canÃ´nico: id do spawn (data/zone_spawns.json) -> tÃ¡tica.
// spam_attack.json: cultura  responde sempre com a primeira skill do moveset
AITactic.SPAM_ATTACK = new AITactic("spam_attack", "Spam Attack", [
 new SpamAttackPlan(),
 new AttackFoesPlan({ attackPattern: 2, positionPattern: 1, attackRange: 0 }),
 new ExplorePlan(),
 new WaitPlan()
]);

// staged_boss.json: chefe roteirizado (AttackPattern 4 SmartAttack + Avoid)
AITactic.STAGED_BOSS = new AITactic("staged_boss", "Staged Boss", [
 new BossPlan({ attackPattern: 4, positionPattern: 2, attackRange: 0, statusRange: 0, selfStatusRange: 0, abandonRangeOnHit: true }),
 new WaitPlan()
]);

AITactic.POR_ID = {
 wander_normal: AITactic.WANDER_NORMAL,
 wander_normal_itemless: AITactic.WANDER_NORMAL,
 wander_dumb: AITactic.WANDER_DUMB,
 wander_dumb_itemless: AITactic.WANDER_DUMB,
 wait_and_see: AITactic.WAIT_AND_SEE,
 turret: AITactic.TURRET,
 wait_attack: AITactic.WAIT_ATTACK,
 retreater: AITactic.RETREATER,
 retreater_itemless: AITactic.RETREATER,
 weird_tree: AITactic.WEIRD_TREE,
 item_finder: AITactic.ITEM_FINDER,
 thief: AITactic.THIEF,
 spam_attack: AITactic.SPAM_ATTACK,
 staged_boss: AITactic.STAGED_BOSS,
 stick_together: AITactic.STICK_TOGETHER
};

// Resolve a tÃ¡tica a partir do id usado no PMDO/zone_spawns. Desconhecida -> null
AITactic.obter = function (id) {
 if (!id) return null;
 return AITactic.POR_ID[String(id).toLowerCase()] || null;
};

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
 // Skill escolhida pela IA (AttackPattern): o turno do NPC usa esta (fallback: sorteio)
 inimigo.ultimaSkillIA = (acao.skillId !== undefined && acao.skillId !== null) ? acao.skillId : null;
 // Flag para o turnos.js saber que a IA decidiu atacar (independentemente da distância)
 inimigo.ultimaAcaoIA = "ATTACK";
 inimigo.ultimaDirecaoIA = { dx: Number(acao.direcao && acao.direcao.dx) || 0, dy: Number(acao.direcao && acao.direcao.dy) || 0 };
 inimigo.atualizarDirecaoOlhar(acao.direcao.dx, acao.direcao.dy);
 } else if (acao.tipo === "MOVE") {
  if (inimigo.contaVinculo || inimigo.acumulaBiding || (window.statusEngine && typeof window.statusEngine.naoPodeAndar === 'function' ? window.statusEngine.naoPodeAndar(inimigo) : (window.statusEngine && typeof window.statusEngine.ehCharge === 'function' && window.statusEngine.ehCharge(inimigo)))) return; // Imobilizado: nao pode andar
 inimigo.atualizarDirecaoOlhar(acao.dx, acao.dy);
 // Confuso (MovementScrambleEvent): o passo vira erratico.
 let dxPasso = Math.sign(acao.x - inimigo.gridX);
 let dyPasso = Math.sign(acao.y - inimigo.gridY);
 if (window.statusEngine && typeof window.statusEngine.embaralharPasso === 'function') {
  const passo = window.statusEngine.embaralharPasso(inimigo, dxPasso, dyPasso);
  dxPasso = passo.dx; dyPasso = passo.dy;
 }
 inimigo.atualizarDirecaoOlhar(dxPasso, dyPasso);
 inimigo.definirDestinoGrid(inimigo.gridX + dxPasso, inimigo.gridY + dyPasso);
 } else if (acao.tipo === "WAIT") {
 // Repouso seguro sem interrupÃ§Ã£o de turnos
 }
 }

 // Aliado da equipe (DefaultAI stick_together): segue o lider e, sem passo
 // disponivel, ataca um inimigo alcancavel. Mesma API de acao do NPC.
 processarIAAliado(aliado) {
  if (!aliado || aliado.estaMorrendo) return;
  // OccupiedwithAction: um Walk em andamento nao pode ser reiniciado, senao
  // o sprite salta entre SQMs (o destino e recalculado a partir do grid).
  if (aliado.estaAndando || aliado.movendo) return;
  const lider = window.player || this.player;
  if (!lider || window.heroiHP <= 0) return;
  const tatica = aliado.tatica || AITactic.STICK_TOGETHER;
  const acao = tatica.processarTurno(aliado, lider, this);

  if (acao.tipo === "ATTACK") {
   aliado.ultimaSkillIA = (acao.skillId !== undefined && acao.skillId !== null) ? acao.skillId : null;
   aliado.ultimaAcaoIA = "ATTACK";
   aliado.ultimoAlvoIA = acao.alvo || null;
   aliado.ultimaDirecaoIA = { dx: Number(acao.direcao && acao.direcao.dx) || 0, dy: Number(acao.direcao && acao.direcao.dy) || 0 };
   if (acao.direcao) aliado.atualizarDirecaoOlhar(acao.direcao.dx, acao.direcao.dy);
  } else if (acao.tipo === "MOVE") {
   if (aliado.contaVinculo || aliado.acumulaBiding || (window.statusEngine && typeof window.statusEngine.naoPodeAndar === 'function' ? window.statusEngine.naoPodeAndar(aliado) : (window.statusEngine && typeof window.statusEngine.ehCharge === 'function' && window.statusEngine.ehCharge(aliado)))) return;
   aliado.atualizarDirecaoOlhar(acao.dx, acao.dy);
   // Confuso (MovementScrambleEvent): mesmo sorteio de [direcao, +45, -45].
   let dxPasso = Math.sign(acao.x - aliado.gridX);
   let dyPasso = Math.sign(acao.y - aliado.gridY);
   if (window.statusEngine && typeof window.statusEngine.embaralharPasso === 'function') {
    const passo = window.statusEngine.embaralharPasso(aliado, dxPasso, dyPasso);
    dxPasso = passo.dx; dyPasso = passo.dy;
   }
   aliado.atualizarDirecaoOlhar(dxPasso, dyPasso);
   aliado.definirDestinoGrid(aliado.gridX + dxPasso, aliado.gridY + dyPasso);
  }
 }
}

window.AttackFoesPlan = AttackFoesPlan;
window.PrepareWithLeaderPlan = PrepareWithLeaderPlan;
window.FollowLeaderPlan = FollowLeaderPlan;
window.ExplorePlan = ExplorePlan;
window.WaitPlan = WaitPlan;
window.PreparePlan = PreparePlan;
window.ExploreIfSeenPlan = ExploreIfSeenPlan;
window.WaitUntilAttackedPlan = WaitUntilAttackedPlan;
window.SpamAttackPlan = SpamAttackPlan;
window.BossPlan = BossPlan;
window.RetreaterPlan = RetreaterPlan;
window.FindItemPlan = FindItemPlan;
window.ThiefPlan = ThiefPlan;
window.AITactic = AITactic;
window.PokemonAI = PokemonAI;
