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

// AIFlags canonicas (PMDC/PMDC/Dungeon/AI/AIPlan.cs). O modulo aiFlags.js e
// carregado antes deste script; sem ele as flags sao zero e o motor segue o
// comportamento da T1. Planos carregam suas proprias flags; atores usam as da
// tatica ativa.
function flagsCanonicasIA(ator) {
    const F = window.AIFlags;
    if (!ator || !F || typeof F.tem !== 'function') return 0;
    let flags = 0;
    if (ator.flags != null) flags = Number(ator.flags) || 0;
    else {
        const tatica = ator.tatica || (window.AITactic && typeof window.AITactic.obter === 'function'
            ? window.AITactic.obter(ator.taticaId) : null);
        flags = tatica && tatica.flags != null ? Number(tatica.flags) || 0 : 0;
    }
    // IQ Skills podem ligar flags canonicas ja existentes (ex.: ItemMaster).
    const contextoIq = { flags };
    if (window.iqSkillsHooks && typeof window.iqSkillsHooks.aplicar === 'function') {
        window.iqSkillsHooks.aplicar('flagsIA', ator, contextoIq);
    }
    return Number(contextoIq.flags) || 0;
}

function iaTemFlag(flags, bit) {
    const F = window.AIFlags;
    return !!(F && bit && typeof F.tem === 'function' && F.tem(flags, bit));
}

// IQ de cada plano por tatica (Data/AI/*.json, campo "IQ" = bitmask AIFlags do
// plano em AIPlan.cs). O IQ e por plano, nao por tatica: durante a execucao de
// um plano valem apenas as flags daquele plano. Ordem = ordem canonica dos planos.
const FLAGS_PLANOS_CANONICOS = {
 avoid_trouble: [413, 413, 413, 413, 413],
 boss: [253, 253, 253, 253],
 fleeing: [192, 64, 192, 192],
 fleeing_legendary: [192, 64, 192, 192],
 get_away: [413, 413, 413],
 go_after_foes: [413, 413, 413, 413, 413],
 item_finder: [44, 172, 172, 172, 172],
 lead_boss: [253, 253, 253],
 loot_guard: [96, 224, 224, 224],
 lurker: [96, 224, 224, 224],
 mission_target: [128, 128, 128],
 moon_dance: [228, 100, 228, 228, 228],
 patrol: [0, 128, 128, 128],
 retreater: [160, 68, 196, 196, 196],
 retreater_itemless: [160, 64, 192, 192, 192],
 shopkeeper: [157, 157, 157, 157, 157, 157],
 shuckle: [157, 157, 157, 157, 157, 157],
 slow_patrol: [128, 128, 128, 128],
 slow_wander: [128, 128, 128, 128],
 split_up: [413, 413, 413, 413],
 staged_boss: [253, 253],
 stalker: [96, 224, 224, 224],
 stick_together: [413, 413, 413, 413, 413],
 super_flee_stairs: [128, 128],
 thief: [32, 32, 160, 160],
 tit_for_tat: [224, 96, 224],
 turret: [128, 128],
 wait_and_see: [32, 160, 160, 160],
 wait_attack: [128, 128],
 wait_only: [400],
 wait_there: [413, 413],
 wander_dumb: [36, 164, 164, 164],
 wander_dumb_itemless: [32, 160, 160, 160],
 wander_normal: [100, 228, 228, 228],
 wander_normal_itemless: [96, 224, 224, 224],
 wander_smart: [108, 108, 236, 236, 236],
 weird_tree: [128, 128, 0, 128]
};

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
// Com visão limitada (MapDataStep.CharSight = Dark), usa o FOV canonico;
// sem modulo de visao ou com CharSight = Clear, preserva a linha reta legada.
function _mesmaSala(ator, alvo) {
 if (!ator || !alvo) return true;
 if (window.visao && typeof window.visao.podeVer === 'function') {
  return window.visao.podeVer(ator, alvo, 'char');
 }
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

// Direcao mais proxima entre as 8 (DirExt.ApproximateDir8 / GetClosestDir8).
// Setores de ~22.5 graus: tan(22.5°) ~= 0.4142.
function _dir8Aproximada(dx, dy) {
 const adx = Math.abs(dx), ady = Math.abs(dy);
 if (adx === 0 && ady === 0) return null;
 let sx = dx === 0 ? 0 : (dx > 0 ? 1 : -1);
 let sy = dy === 0 ? 0 : (dy > 0 ? 1 : -1);
 if (adx !== 0 && ady !== 0) {
  if (ady * 100 <= adx * 41) sy = 0;
  else if (adx * 100 <= ady * 41) sx = 0;
 }
 return DIRECOES_PMD.find(d => d.x === sx && d.y === sy) || null;
}

// DirExt.AddAngles: avanca passos de 45 graus na ordem canonica Dir8
// (Down=0, DownRight=1, Right=2, UpRight=3, Up=4, UpLeft=5, Left=6, DownLeft=7).
function _girarDir8IA(dir, passos) {
 if (!dir) return null;
 const idx = DIRECOES_PMD.findIndex(d => d.x === dir.x && d.y === dir.y);
 if (idx < 0) return null;
 const n = DIRECOES_PMD.length;
 const ni = ((idx + passos) % n + n) % n;
 return DIRECOES_PMD[ni];
}

// GetStatusEffect canonico (PMDC): no motor um status pode estar no statusAtual,
// nos volateis ou no espelho de last_used_move_slot aplicado pelo PreActionEvent
// (o motor nao registra slots como StatusEffect; _ultimoSlotUsado e a aproximacao).
function _temStatusIA(ator, id) {
 if (!ator || !id) return false;
 const chave = String(id);
 if (String(ator.statusAtual || '') === chave) return true;
 if (ator.volateis && ator.volateis[chave]) return true;
 if (chave === 'last_used_move_slot') {
  if (ator._ultimoSlotUsado !== undefined && ator._ultimoSlotUsado !== null) return true;
  if (ator.last_used_move_slot !== undefined && ator.last_used_move_slot !== null) return true;
 }
 return false;
}

// CantInteract canonico (RetreaterPlan/LeadSkillPlan): o motor nao tem o campo.
// Usa o hook explicito, a flag do ator e os volateis que aplicam AttackOnlyEvent
// (thrash/outrage/petal_dance em statusEngine). Aproximacao conservadora.
function _cantInteractIA(ator) {
 if (!ator) return false;
 if (ator.cantInteract || ator._cantInteract) return true;
 if (typeof window !== 'undefined' && window.statusEngine
  && typeof window.statusEngine.cantInteract === 'function') {
  try { if (window.statusEngine.cantInteract(ator)) return true; } catch (_) {}
 }
 const vol = ator.volateis || {};
 return !!(vol.thrash || vol.outrage || vol.petal_dance);
}

// AttackFoesPlan.cs 83-85: GetRemainingTurns(controlledChar) - 1. O TurnManager
// local expoe os slots da rodada e quantos ja foram gastos; o resto e o que
// falta para este ator agir de novo nesta rodada.
function _turnosExtrasIA(ator) {
 try {
  const tm = (typeof window !== 'undefined') ? window.turnos : null;
  if (!tm || typeof tm.getTotalTurnSlots !== 'function') return 0;
  const slots = Number(tm.getTotalTurnSlots(ator)) || 0;
  const gastos = Number(ator && ator._turnsActedThisRound) || 0;
  return Math.max(0, slots - gastos - 1);
 } catch (_) { return 0; }
}

// GetSeenCharacters(Alignment.Foe) para um ator do motor: o ator inimigo ve o
// lider e os aliados; o aliado/lider ve os inimigos. A visao de A3 (CharSight)
// decide cada candidato.
function _inimigosVistosIA(ator) {
 if (!ator || typeof window === 'undefined') return [];
 const ehAliado = ator === window.player
  || (Array.isArray(window.listaAliados) && window.listaAliados.includes(ator));
 const candidatos = [];
 if (ehAliado) {
  if (Array.isArray(window.listaInimigos)) candidatos.push(...window.listaInimigos);
 } else {
  if (window.player) candidatos.push(window.player);
  if (Array.isArray(window.listaAliados)) candidatos.push(...window.listaAliados);
 }
 return candidatos.filter(c => c && c !== ator && !c.estaMorrendo && _mesmaSala(ator, c));
}

// MemberTeam.Players do ator (inclui ele mesmo), na ordem de rank do motor.
function _timeDoAtorIA(ator) {
 if (!ator || typeof window === 'undefined') return [ator].filter(Boolean);
 const ehAliado = ator === window.player
  || (Array.isArray(window.listaAliados) && window.listaAliados.includes(ator));
 let time;
 if (ehAliado) time = [window.player, ...(Array.isArray(window.listaAliados) ? window.listaAliados : [])];
 else if (Array.isArray(window.listaInimigos) && window.listaInimigos.includes(ator)) time = window.listaInimigos.slice();
 else time = [ator];
 return time.filter((m, i) => m && time.indexOf(m) === i);
}

// IsSkillUsable do PMDC para um slot: consulta a usabilidade canonica do
// skillSchema (status/volateis + enabled/sealed/released + PP) e, sem ele,
// cai para cargas/volateis.
function _skillUsavelIA(ator, id) {
 if (!ator || id === null || id === undefined) return false;
 const num = Number(id);
 if (!Number.isFinite(num) || num < 0) return false;
 if (typeof window !== 'undefined' && window.skillSchema
  && typeof window.skillSchema.skillUsavelPorAtacante === 'function') {
  try {
   const r = window.skillSchema.skillUsavelPorAtacante(ator, num, { paraIA: true });
   return !!(r && r.ok);
  } catch (_) { }
 }
 if (typeof window !== 'undefined' && window.AIChoiceEngine
  && typeof window.AIChoiceEngine._bloqueadoPorVolatil === 'function'
  && window.AIChoiceEngine._bloqueadoPorVolatil(ator, num)) return false;
 const slot = (typeof window !== 'undefined' && window.skillSchema
  && typeof window.skillSchema.obterSlotSkill === 'function')
  ? window.skillSchema.obterSlotSkill(ator, num) : null;
 const charges = slot ? Number(slot.charges)
  : (ator.skillCharges ? Number(ator.skillCharges[num]) : NaN);
 const ficha = (typeof window !== 'undefined' && window.AIChoiceEngine
  && typeof window.AIChoiceEngine._ficha === 'function') ? window.AIChoiceEngine._ficha(num) : null;
 const max = ficha ? Number(ficha.charges) || 0 : 0;
 if (Number.isFinite(charges) && charges <= 0 && max > 0) return false;
 return true;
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
  this.restrictedMobilityTypes = Number(config.restrictedMobilityTypes ?? config.RestrictedMobilityTypes ?? 0) || 0;
  this.restrictMobilityPassable = !!(config.restrictMobilityPassable ?? config.RestrictMobilityPassable);
  this.flags = Number(config.flags ?? 0) || 0;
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

 executar(ator, alvo, ai, extra) {
  if (!alvo || !window.dungeon) return null;

  // GetPaths(..., respectPeers: !preThink) do AttackFoesPlan.cs: no preThink
  // pares/inimigos nao bloqueiam o grafo (a fila se organiza); na acao real
  // qualquer personagem no destino bloqueia.
  const preThink = !!(extra && extra.preThink);
  const optsCaminho = { respectPeers: !preThink };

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
   const passoMemo = ai.calcularProximoPasso(ator, alvoMemoria, 0, this, optsCaminho);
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

 // AttackFoesPlan.cs 83-106: com mais de um turno sobrando na rodada o ator
 // usa este turno para reposicionar (PositionChoice.Avoid) e nao ataca.
 // DumbAttack ignora a regra e sempre tenta atacar.
 let extraTurns = _turnosExtrasIA(ator);
 if (Number(this.attackPattern) === 1) extraTurns = 0;
 const pularAtaqueAgora = extraTurns > 0;

 const dist = ai.distanciaChebyshev(ator.gridX, ator.gridY, alvo.gridX, alvo.gridY);

 // AIFlags canonicas: KnowsMatchups usa SmartAttack, WontDisturb/PlayerSense
 // esperam alvos dormindo/congelados e AttackToEscape usa teleport quando ferido.
 const F = window.AIFlags || {};
 const flags = Number(this.flags) || 0;
 const statusAlvo = String(alvo.statusAtual || '').toLowerCase();
 if ((statusAlvo === 'sleep' || statusAlvo === 'freeze')
     && (iaTemFlag(flags, F.WontDisturb) || iaTemFlag(flags, F.PlayerSense)
         || iaTemFlag(flags, F.TeamPartner))) {
  return { tipo: 'WAIT' };
 }
 const pattern = iaTemFlag(flags, F.KnowsMatchups) ? 4 : this.attackPattern;
 // AttackFoesPlan.cs 104-119: extraTurns forca Avoid; CantInteract e flinch
 // sem PlayerSense forcam Approach. O posicionamento vale para todo o
 // deslocamento deste turno, nao so para o bloco final de escolha de tile.
 let position = Number(this.positionPattern) || 1;
 if (extraTurns > 0) position = 2;
 if (_cantInteractIA(ator)) position = 0;
 if (!iaTemFlag(flags, F.PlayerSense) && _temStatusIA(ator, 'flinch')) position = 0;
 const vidaMax = Number(ator.obterVidaMaxima ? ator.obterVidaMaxima() : (ator.hpMaximo || ator.hpAtual));
 if (iaTemFlag(flags, F.AttackToEscape) && Number(ator.hpAtual) < vidaMax
     && Array.isArray(ator.equipadas) && ator.equipadas.map(Number).includes(100)) {
  return {
   tipo: 'ATTACK',
   alvo: alvo,
   direcao: { dx: alvo.gridX - ator.gridX, dy: alvo.gridY - ator.gridY },
   skillId: 100
  };
 }

  // Alcance maximo do moveset (ex.: String Shot range 6)
  const rangeMov = AttackFoesPlan._rangeAtaqueOfensiva(ator);
  const alcance = Math.max(this.attackRange, rangeMov);

  // Se o alvo estiver fora do alcance de caça configurado:
  if (this.attackRange > 0 && dist > alcance) {
   return null;
  }

  // AbandonRangeOnHit (canônico): foi alvo de ataque -> ignora os ranges
  const abandon = this.abandonRangeOnHit && !!ator.foiAlvejado;
  // Prankster (canonico CategoryAddRangeEvent Category=3 Range=2): +2 no alcance de status.
  const bonusStatus = (typeof window !== 'undefined' && window.abilities && typeof window.abilities.statusRangeBonus === 'function')
   ? window.abilities.statusRangeBonus(ator) : 0;
  const ranges = { attackRange: this.attackRange, statusRange: this.statusRange + bonusStatus, selfStatusRange: this.selfStatusRange };
  const cantWalk = !!(window.statusEngine && typeof window.statusEngine.naoPodeAndar === 'function'
   ? window.statusEngine.naoPodeAndar(ator)
   : (window.statusEngine && typeof window.statusEngine.ehCharge === 'function' && window.statusEngine.ehCharge(ator)));

  // CantWalk (canônico: usa move no lugar de andar) - tenta qualquer move utilizavel agora
  if (cantWalk) {
   if (pularAtaqueAgora) return null;
   const choice = (typeof window !== 'undefined' && window.AIChoiceEngine)
    ? window.AIChoiceEngine.escolher(pattern, ator, alvo, ranges, abandon) : null;
   if (choice) return {
    tipo: "ATTACK",
    alvo: alvo,
    direcao: { dx: alvo.gridX - ator.gridX, dy: alvo.gridY - ator.gridY },
    skillId: choice.skillId
   };
   return null;
  }

  const temPotencialOfensivo = !!(window.AIChoiceEngine && typeof window.AIChoiceEngine.hasOffensivePotential === 'function'
    ? window.AIChoiceEngine.hasOffensivePotential(ator, alvo)
    : window.AIChoiceEngine && window.AIChoiceEngine.canAttackTarget(ator, alvo));
  // Tenta usar move utilizavel agora (ofensiva ou status util) antes de se mover.
  const choiceAgora = (!pularAtaqueAgora && typeof window !== 'undefined' && window.AIChoiceEngine)
   ? window.AIChoiceEngine.escolher(pattern, ator, alvo, ranges, abandon) : null;
  const soStatusSemDano = !!(window.AIChoiceEngine && typeof window.AIChoiceEngine.choiceEhStatusSemDano === 'function'
   ? window.AIChoiceEngine.choiceEhStatusSemDano(choiceAgora) : false);

  // Sem potencial ofensivo alcancavel: prioriza aproximacao em vez de repetir
  // status puro (Leer/Growl/Focus Energy) de longe.
  if (!temPotencialOfensivo) {
   if (choiceAgora && !soStatusSemDano) {
    return {
     tipo: "ATTACK",
     alvo: alvo,
     direcao: { dx: alvo.gridX - ator.gridX, dy: alvo.gridY - ator.gridY },
     skillId: choiceAgora.skillId
    };
   }
   const passoAp = ai.calcularProximoPasso(ator, alvo, position, this, optsCaminho);
   if (passoAp) {
    return { tipo: "MOVE", x: passoAp.x, y: passoAp.y, dx: passoAp.dx, dy: passoAp.dy, posicaoDesejada: { x: passoAp.x, y: passoAp.y } };
   }
   if (choiceAgora) {
    return {
     tipo: "ATTACK",
     alvo: alvo,
     direcao: { dx: alvo.gridX - ator.gridX, dy: alvo.gridY - ator.gridY },
     skillId: choiceAgora.skillId
    };
   }
   return null;
  }
  // Ha ataque ofensivo disponivel: prefere dano a status sem dano (ex.: Leer no Spearow).
  if (soStatusSemDano) {
   const soAtaque = (typeof window !== 'undefined' && window.AIChoiceEngine)
    ? window.AIChoiceEngine.escolher(pattern, ator, alvo, ranges, abandon, true) : null;
   if (soAtaque) {
    return {
     tipo: "ATTACK",
     alvo: alvo,
     direcao: { dx: alvo.gridX - ator.gridX, dy: alvo.gridY - ator.gridY },
     skillId: soAtaque.skillId
    };
   }
  }
  // Se pode atacar agora, prioriza o ataque (evita desperdic ar turno de acerto valido).
  if (choiceAgora) {
   return {
    tipo: "ATTACK",
    alvo: alvo,
    direcao: { dx: alvo.gridX - ator.gridX, dy: alvo.gridY - ator.gridY },
    skillId: choiceAgora.skillId
   };
  }

  // Sem ataque utilizavel agora: posiciona para viabilizar skill (linha/alcance/area) ou aproxima.
  if (typeof window !== 'undefined' && window.AIRangeCalculator) {
   try {
    const hash = window.AIRangeCalculator.fillRangeTargets(ator, alvo);
    // PositionChoice (AttackFoesPlan.comparePathValues): Avoid pega o tile mais
    // distante do alvo, Close o mais proximo; Approach nao desvia.
    const melhorTile = typeof window.AIRangeCalculator.escolherTileParaPosicao === 'function'
     ? window.AIRangeCalculator.escolherTileParaPosicao(hash, ator, alvo, position)
     : window.AIRangeCalculator.bestAttackTile(hash, ator.gridX, ator.gridY);
    if (melhorTile && (melhorTile.x !== ator.gridX || melhorTile.y !== ator.gridY)) {
     const caminhar = ai ? ai.podePisarTileIA(melhorTile.x, melhorTile.y, ator, this, optsCaminho) : true;
     if (caminhar) {
      const passoTile = ai.calcularProximoPasso(ator, { gridX: melhorTile.x, gridY: melhorTile.y, nome: 'tile', estaMorrendo: false }, 0, this, optsCaminho);
      if (passoTile) return { tipo: 'MOVE', x: passoTile.x, y: passoTile.y, dx: passoTile.dx, dy: passoTile.dy, posicaoDesejada: { x: melhorTile.x, y: melhorTile.y } };
     }
    }
   } catch (_) { /* silencioso: usa comportamento atual */ }
  }

  // Aproxima ate entrar em posicao de ataque (positionPattern orienta o pathfinding).
  const passo = ai.calcularProximoPasso(ator, alvo, position, this, optsCaminho);
  if (passo) {
   return {
    tipo: "MOVE",
    x: passo.x,
    y: passo.y,
    dx: passo.dx,
    dy: passo.dy,
    posicaoDesejada: { x: passo.x, y: passo.y }
   };
  }
  return null;
 }


}
class FollowLeaderPlan {
  constructor(config = {}) {
   this.restrictedMobilityTypes = Number(config.restrictedMobilityTypes ?? config.RestrictedMobilityTypes ?? 0) || 0;
   this.restrictMobilityPassable = !!(config.restrictMobilityPassable ?? config.RestrictMobilityPassable);
  }

  // PMDC FollowLeaderPlan.Think (FollowLeaderPlan.cs 19-107): percorre a equipe
  // em ordem de rank e gravitita para o primeiro companheiro visivel alcancavel.
  // preThink e a decisao simultanea do RogueEssence: so ranks superiores entram
  // na lista e os pares nao bloqueiam, para a fila andar junta. Na fase de acao
  // os pares bloqueiam e companheiros de rank inferior tambem podem ser alvo.
  executar(ator, alvo, ai, extra) {
   const preThink = !!(extra && extra.preThink);
   // Canonico: segue o lider do PROPRIO time. O alvo de combate nunca e lider;
   // sem lider explicito (@extra.lider) a lista de aliados/inimigos decide.
   const lider = (extra && extra.lider) || null;
   if (!ator || !window.dungeon) return null;
   if (ator.estaAndando || ator.movendo) return null;
   if (window.statusEngine && typeof window.statusEngine.naoPodeAndar === 'function'
    && window.statusEngine.naoPodeAndar(ator)) return null;

   for (const companheiro of this._companheirosPorRank(ator, lider, preThink)) {
    const dirCaminho = this._obterDirecaoPara(ator, companheiro, ai);
    if (!dirCaminho) continue;

    const tentativa = this._tentarDir(ator, companheiro, dirCaminho, ai, !preThink);
    if (tentativa) return tentativa;

    // Mesma ordem de tentativas do canonico: componentes da diagonal ou offsets
    // de 45 graus; se nada der, passa para o proximo companheiro da lista.
    if (dirCaminho.x !== 0 && dirCaminho.y !== 0) {
     const diffX = companheiro.gridX - ator.gridX;
     const diffY = companheiro.gridY - ator.gridY;
     const horiz = { x: dirCaminho.x, y: 0 };
     const vert = { x: 0, y: dirCaminho.y };
     const primeiro = (Math.abs(diffX) < Math.abs(diffY)) ? vert : horiz;
     const segundo = (primeiro === vert) ? horiz : vert;
     const t1 = this._tentarDir(ator, companheiro, primeiro, ai, !preThink);
     if (t1) return t1;
     const t2 = this._tentarDir(ator, companheiro, segundo, ai, !preThink);
     if (t2) return t2;
    } else {
     const d1 = this._girarDir8(dirCaminho, 1);
     const d2 = this._girarDir8(dirCaminho, -1);
     if (d1) {
      const t1 = this._tentarDir(ator, companheiro, d1, ai, !preThink);
      if (t1) return t1;
     }
     if (d2) {
      const t2 = this._tentarDir(ator, companheiro, d2, ai, !preThink);
      if (t2) return t2;
     }
    }
   }
   return null;
  }

  // IterateByRank(): lider, aliado 1, aliado 2... CanSeeScreenLoc limita a
  // lista a janela global de 7x5 tiles (Character.GetGlobalSightDims).
  _companheirosPorRank(ator, lider, preThink) {
   let time;
   if (ator === window.player || (Array.isArray(window.listaAliados) && window.listaAliados.includes(ator))) {
    time = [window.player, ...(Array.isArray(window.listaAliados) ? window.listaAliados : [])];
   } else if (Array.isArray(window.listaInimigos) && window.listaInimigos.includes(ator)) {
    time = window.listaInimigos.slice();
   } else {
    time = lider ? [lider] : [];
   }

   const visivel = (m) => m && m !== ator && !m.estaMorrendo
    && Number.isFinite(m.gridX) && Number.isFinite(m.gridY)
    && Math.abs(m.gridX - ator.gridX) <= 7
    && Math.abs(m.gridY - ator.gridY) <= 5;

   const superiores = [];
   const inferiores = [];
   let passouPeloAtor = false;
   for (const membro of time) {
    if (membro === ator) { passouPeloAtor = true; continue; }
    if (!visivel(membro)) continue;
    if (!passouPeloAtor) superiores.push(membro);
    else inferiores.push(membro);
   }
   if (preThink) return superiores;
   // Fase de acao: so considera inferiores se algum superior estava visivel.
   return superiores.length ? superiores.concat(inferiores) : [];
  }

  _obterDirecaoPara(ator, companheiro, ai) {
   const caminho = this._buscarCaminhoPara(ator, companheiro, ai, this);
   if (caminho && caminho.length > 0) {
    const passo = caminho[0];
    const dx = Math.sign((passo.x - ator.gridX) || passo.dx || 0);
    const dy = Math.sign((passo.y - ator.gridY) || passo.dy || 0);
    if (dx !== 0 || dy !== 0) return { x: dx, y: dy };
   }
   // Sem caminho util: GetClosestDir8 direto para o companheiro.
   if (typeof _dir8Aproximada === 'function') {
    const d = _dir8Aproximada(companheiro.gridX - ator.gridX, companheiro.gridY - ator.gridY);
    if (d) return { x: d.x, y: d.y };
   }
   const dx = Math.sign(companheiro.gridX - ator.gridX);
   const dy = Math.sign(companheiro.gridY - ator.gridY);
   if (dx === 0 && dy === 0) return null;
   return { x: dx, y: dy };
  }

  _tentarDir(ator, companheiro, dir, ai, respectPeers) {
   if (!dir) return null;
   const dx = Math.sign(dir.x || 0);
   const dy = Math.sign(dir.y || 0);
   if (dx === 0 && dy === 0) return null;
   const endX = ator.gridX + dx;
   const endY = ator.gridY + dy;

   // tryDir: chegar ao tile do companheiro escolhido e Wait, nunca pisa nele.
   if (endX === companheiro.gridX && endY === companheiro.gridY) return { tipo: "WAIT" };

   if (!this._podeMoverPara(ator, endX, endY, dx, dy, ai, respectPeers)) return null;
   return { tipo: "MOVE", x: endX, y: endY, dx, dy };
  }

  _podeMoverPara(ator, nx, ny, dx, dy, ai = null, respectPeers = true) {
   if (!window.dungeon || typeof window.dungeon.isChao !== 'function') return false;
   const ctxTerreno = {
    tipo: typeof window.dungeon.terrenoTipo === 'function'
      ? window.dungeon.terrenoTipo(nx, ny) : null,
    podePassar: window.dungeon.isChao(nx, ny)
   };
   if (typeof window.iqSkillsHooks !== 'undefined'
    && typeof window.iqSkillsHooks.aplicar === 'function') {
    window.iqSkillsHooks.aplicar('terrenoPassagem', ator, ctxTerreno);
   }
   if (!ctxTerreno.podePassar) return false;
   const trap = window.dungeon.obterArmadilha ? window.dungeon.obterArmadilha(nx, ny) : null;
   if (trap) {
    const ctxTrap = { permitido: true, armadilha: trap };
    if (typeof window.iqSkillsHooks !== 'undefined'
     && typeof window.iqSkillsHooks.aplicar === 'function') {
     window.iqSkillsHooks.aplicar('evitarArmadilha', ator, ctxTrap);
    }
    if (!ctxTrap.permitido) return false;
   }
   // No preThink o RogueEssence nao chama canPassChar: pares e inimigos sao
   // ignorados no tryDir. Na fase de acao qualquer ator no destino bloqueia.
   if (respectPeers) {
    const ocupante = window.dungeon.obterAtorEm ? window.dungeon.obterAtorEm(nx, ny, ator) : null;
    if (ocupante && !ocupante.estaMorrendo) return false;
   }
   // Evita "cortar quina" em diagonal quando ambos os lados adjacentes sao parede.
   if (dx !== 0 && dy !== 0) {
    const parede1 = !window.dungeon.isChao(ator.gridX + dx, ator.gridY);
    const parede2 = !window.dungeon.isChao(ator.gridX, ator.gridY + dy);
    if (parede1 && parede2) return false;
   }
   return true;
  }

  _girarDir8(dir, passos) {
   const dirs = [
    { x: 0, y: 1 }, { x: 1, y: 1 }, { x: 1, y: 0 }, { x: 1, y: -1 },
    { x: 0, y: -1 }, { x: -1, y: -1 }, { x: -1, y: 0 }, { x: -1, y: 1 }
   ];
   const idx = dirs.findIndex(d => d.x === dir.x && d.y === dir.y);
   if (idx < 0) return null;
   const n = dirs.length;
   const ni = ((idx + passos) % n + n) % n;
   return dirs[ni];
  }

  // GetPaths (AIPlan.cs:495-518) so chama BlockedByChar quando respectPeers e
  // true; FollowLeaderPlan sempre passa false. O grafo ignora TODOS os atores:
  // so parede, armadilha revelada e restricao de mobilidade bloqueiam. Usar
  // ai.podePisarTileIA aqui transformaria companheiros em obstaculos e faria o
  // aliado procurar via paralela ao entrar no corredor.
  _tileCaminhavelSemAtores(ai, x, y, ator, plan) {
   if (!window.dungeon || typeof window.dungeon.isChao !== 'function') return false;
   if (!window.dungeon.isChao(x, y)) return false;
   if (ai && typeof ai.tileBloqueadoPorArmadilhaRevelada === 'function'
    && ai.tileBloqueadoPorArmadilhaRevelada(x, y)) return false;
   if (ai && typeof ai.tileBloqueadoPorRestricaoMobility === 'function'
    && ai.tileBloqueadoPorRestricaoMobility(x, y, ator, plan)) return false;
   return true;
  }

  _buscarCaminhoPara(ator, companheiro, ai, plan = null) {
   // GetPaths(..., freeGoal: true, respectPeers: false): pares nao bloqueiam o
   // grafo; o tile do companheiro e aceito como objetivo terminal.
   if (!ator || !companheiro || !window.dungeon) return null;
   const ox = ator.gridX, oy = ator.gridY;
   const tx = companheiro.gridX, ty = companheiro.gridY;
   if (ox === tx && oy === ty) return [];

   const dirs = [
    { x: 0, y: 1 }, { x: 1, y: 1 }, { x: 1, y: 0 }, { x: 1, y: -1 },
    { x: 0, y: -1 }, { x: -1, y: -1 }, { x: -1, y: 0 }, { x: -1, y: 1 }
   ];
   const chave = (x, y) => `${x},${y}`;
   const h = (x, y) => Math.max(Math.abs(x - tx), Math.abs(y - ty));
   const he = (x, y) => { const dx = x - tx, dy = y - ty; return dx * dx + dy * dy; };

   const heap = [];
   const push = (no) => {
    heap.push(no);
    let i = heap.length - 1;
    while (i > 0) {
     const p = (i - 1) >> 1;
     const a = heap[i], b = heap[p];
     if (b.f < a.f || (b.f === a.f && (b.h < a.h || (b.h === a.h && b.he <= a.he)))) break;
     heap[p] = a; heap[i] = b; i = p;
    }
   };
   const pop = () => {
    if (!heap.length) return null;
    const top = heap[0];
    const last = heap.pop();
    if (heap.length) {
     heap[0] = last;
     let i = 0;
     for (;;) {
      const l = 2 * i + 1, r = 2 * i + 2; let m = i;
      if (l < heap.length) { const e = heap[l], mm = heap[m]; if (e.f < mm.f || (e.f === mm.f && (e.h < mm.h || (e.h === mm.h && e.he < mm.he)))) m = l; }
      if (r < heap.length) { const d = heap[r], mm = heap[m]; if (d.f < mm.f || (d.f === mm.f && (d.h < mm.h || (d.h === mm.h && d.he < mm.he)))) m = r; }
      if (m === i) break;
      const tmp = heap[m]; heap[m] = heap[i]; heap[i] = tmp; i = m;
     }
    }
    return top;
   };

   const melhor = new Map([[chave(ox, oy), 0]]);
   const prev = new Map();
   push({ x: ox, y: oy, g: 0, h: h(ox, oy), he: he(ox, oy), f: h(ox, oy) });
   let fim = null;
   let iter = 0;
   while (heap.length && iter < 1500) {
    iter++;
    const cur = pop();
    if (!cur) break;
    const ck = chave(cur.x, cur.y);
    const bg = melhor.get(ck);
    if (bg !== undefined && cur.g > bg) continue;
    if (ck === chave(tx, ty)) { fim = ck; break; }

    for (const dir of dirs) {
     const nx = cur.x + dir.x;
     const ny = cur.y + dir.y;
     const nk = chave(nx, ny);
     const ng = cur.g + 1;
     if (ng >= (melhor.get(nk) ?? Infinity)) continue;
     const ehAlvo = (nx === tx && ny === ty);

     if (!ehAlvo) {
      const pode = this._tileCaminhavelSemAtores(ai, nx, ny, ator, plan);
      if (!pode) continue;
     }

     if (dir.x !== 0 && dir.y !== 0) {
      const parede1 = !window.dungeon.isChao(cur.x + dir.x, cur.y);
      const parede2 = !window.dungeon.isChao(cur.x, cur.y + dir.y);
      if (parede1 && parede2) continue;
     }

     melhor.set(nk, ng);
     prev.set(nk, { de: ck, passo: { x: nx, y: ny, dx: dir.x, dy: dir.y } });
     const nh = h(nx, ny), nhe = he(nx, ny);
     push({ x: nx, y: ny, g: ng, h: nh, he: nhe, f: ng + nh });
    }
   }

   if (!fim && melhor.has(chave(tx, ty))) fim = chave(tx, ty);
   if (!fim) return null;

   const caminho = [];
   let curK = fim;
   let guard = 0;
   while (curK && curK !== chave(ox, oy) && guard++ < 2000) {
    const info = prev.get(curK);
    if (!info) break;
    caminho.unshift(info.passo);
    curK = info.de;
   }
   return caminho;
  }
}

class ExplorePlan {
 constructor(config = {}) {
  this.restrictedMobilityTypes = Number(config.restrictedMobilityTypes ?? config.RestrictedMobilityTypes ?? 0) || 0;
  this.restrictMobilityPassable = !!(config.restrictMobilityPassable ?? config.RestrictMobilityPassable);
 }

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
 constructor(config = {}) {
  this.restrictedMobilityTypes = Number(config.restrictedMobilityTypes ?? config.RestrictedMobilityTypes ?? 0) || 0;
  this.restrictMobilityPassable = !!(config.restrictMobilityPassable ?? config.RestrictMobilityPassable);
 }

 executar(ator, alvo, ai) {
  return { tipo: "WAIT" };
 }
}

// =========================================================================
// PLANOS ADICIONAIS (PMDO / PMDC - Data/AI/*.json)
// =========================================================================

// PreparePlan (turret.json / wait_attack.json): o monstro permanece imo vel e
// so ataca quando consegue acertar o alvo a partir da posicao atual.
class PreparePlan {
 constructor(config = {}) {
 this.attackPattern = config.attackPattern ?? 2;
 }

 executar(ator, alvo, ai) {
  if (!alvo || !_mesmaSala(ator, alvo)) return null;
  const ranges = { attackRange: 0, statusRange: 0, selfStatusRange: 0 };
  const engine = (typeof window !== 'undefined') ? window.AIChoiceEngine : null;
  const tentar = (pattern) => (engine && typeof engine.escolher === 'function')
   ? engine.escolher(pattern, ator, alvo, ranges, !!ator.foiAlvejado) : null;
  // PreparePlan.Think: tenta o AttackPattern e, se ele nao produzir acao,
  // cai para AttackChoice.StandardAttack antes de devolver null.
  let choice = tentar(this.attackPattern);
  if (!choice) choice = tentar(0);
  if (!choice) return null;
  return {
   tipo: "ATTACK",
   alvo: alvo,
   direcao: { dx: alvo.gridX - ator.gridX, dy: alvo.gridY - ator.gridY },
   skillId: choice.skillId
  };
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

// WaitUntilAttackedPlan (PMDC: StatusIndex). Suporta:
// - last_targeted_by: foi alvo/atingido por ataque (foiAlvejado) - weird_tree.
// - was_hurt_last_turn: sofreu dano no turno anterior - tit_for_tat.
class WaitUntilAttackedPlan {
 constructor(config = {}) {
  const status = (config && typeof config === "object") ? config.statusIndex : config;
  this.statusIndex = String(status || "last_targeted_by");
 }

 executar(ator, alvo, ai) {
  if (!ator) return { tipo: "WAIT" };
  if (this.statusIndex === "was_hurt_last_turn") {
   if (ator._foiFeridoUltimoTurno) return null;
   return { tipo: "WAIT" };
  }
  // last_targeted_by (padrao/canonico)
  if (ator.foiAlvejado) return null;
  return { tipo: "WAIT" };
 }
}

// WaitPeriodPlan (PMDC): age quando rodada % Turns == 0; caso contrario espera.
class WaitPeriodPlan {
 constructor(config = {}) {
  this.turns = Math.max(1, Number(config.turns) || 2);
  this.restrictedMobilityTypes = Number(config.restrictedMobilityTypes ?? config.RestrictedMobilityTypes ?? 0) || 0;
  this.restrictMobilityPassable = !!(config.restrictMobilityPassable ?? config.RestrictMobilityPassable);
 }

 executar(ator, alvo, ai) {
  const rodada = (typeof window !== "undefined" && window.turnos && Number.isFinite(Number(window.turnos.numeroRodada)))
   ? Number(window.turnos.numeroRodada) : 0;
  if (rodada % this.turns === 0) return null;
  return { tipo: "WAIT" };
 }
}

// StayInRangePlan (PMDC): mantem-se dentro de MAX_RANGE (4) da ancora/home.
class StayInRangePlan {
 constructor(config = {}) {
  this.maxRange = Math.max(1, Number(config.maxRange) || 4);
  this.restrictedMobilityTypes = Number(config.restrictedMobilityTypes ?? config.RestrictedMobilityTypes ?? 0) || 0;
  this.restrictMobilityPassable = !!(config.restrictMobilityPassable ?? config.RestrictMobilityPassable);
 }

 _home(ator) {
  if (ator && ator._iaHomeGrid && Number.isFinite(ator._iaHomeGrid.x) && Number.isFinite(ator._iaHomeGrid.y)) return ator._iaHomeGrid;
  if (ator) {
   ator._iaHomeGrid = { x: ator.gridX, y: ator.gridY };
   return ator._iaHomeGrid;
  }
  return null;
 }

 executar(ator, alvo, ai) {
  if (!ator || !ai || ator.estaMorrendo || !window.dungeon) return null;
  if (ator.estaAndando || ator.movendo) return null;
  const home = this._home(ator);
  if (!home) return null;
  const distHome = ai.distanciaChebyshev(ator.gridX, ator.gridY, home.x, home.y);
  if (distHome > this.maxRange) {
   const passo = ai.calcularProximoPasso(ator, { gridX: home.x, gridY: home.y, estaMorrendo: false }, 1, this);
   if (passo) return { tipo: "MOVE", x: passo.x, y: passo.y, dx: passo.dx, dy: passo.dy };
   let melhor = null, melhorD = Infinity;
   for (const dir of DIRECOES_PMD) {
    const nx = ator.gridX + dir.x, ny = ator.gridY + dir.y;
    if (ai.podePisarTileIA && !ai.podePisarTileIA(nx, ny, ator, this)) continue;
    const nd = ai.distanciaChebyshev(nx, ny, home.x, home.y);
    if (nd < melhorD) { melhorD = nd; melhor = dir; }
   }
   if (melhor) return { tipo: "MOVE", x: ator.gridX + melhor.x, y: ator.gridY + melhor.y, dx: melhor.x, dy: melhor.y };
   return null;
  }
  const candidatos = [];
  for (const dir of embaralharDirecoes(DIRECOES_PMD)) {
   const nx = ator.gridX + dir.x, ny = ator.gridY + dir.y;
   if (ai.podePisarTileIA && !ai.podePisarTileIA(nx, ny, ator, this)) continue;
   if (ai.distanciaChebyshev(nx, ny, home.x, home.y) <= this.maxRange) candidatos.push(dir);
  }
  if (candidatos.length === 0) return null;
  const d = candidatos[Math.floor(Math.random() * candidatos.length)];
  return { tipo: "MOVE", x: ator.gridX + d.x, y: ator.gridY + d.y, dx: d.x, dy: d.y };
 }
}

// PreBuffPlan (PMDC/Dungeon/AI/PreparePlan.cs, PreBuffPlan):
// usa status de "primeira acao" (FirstMoveStatus) como marcador unico; enquanto
// ele nao existe, tenta AttackChoice.StatusAttack contra o primeiro alvo visto.
class PreBuffPlan {
 constructor(config = {}) {
  this.attackPattern = config.attackPattern ?? 4;
  this.firstMoveStatus = config.firstMoveStatus || "last_used_move_slot";
  this.attackRange = Number(config.attackRange ?? 0) || 0;
  this.statusRange = Number(config.statusRange ?? 0) || 0;
  this.selfStatusRange = Number(config.selfStatusRange ?? 0) || 0;
  this.restrictedMobilityTypes = Number(config.restrictedMobilityTypes ?? config.RestrictedMobilityTypes ?? 0) || 0;
  this.restrictMobilityPassable = !!(config.restrictMobilityPassable ?? config.RestrictMobilityPassable);
 }

 executar(ator, alvo, ai) {
  if (!ator) return null;
  // Canonico: o one-shot e o StatusEffect FirstMoveStatus, nao uma flag propria.
  if (_temStatusIA(ator, this.firstMoveStatus)) return null;
  if (!alvo || !_mesmaSala(ator, alvo)) return null;
  const engine = (typeof window !== 'undefined') ? window.AIChoiceEngine : null;
  if (!engine || typeof engine.escolher !== 'function') return null;
  const ranges = {
   attackRange: this.attackRange,
   statusRange: this.statusRange,
   selfStatusRange: this.selfStatusRange,
   abandonRangeOnHit: true
  };
  const choice = engine.escolher(3, ator, alvo, ranges, !!ator.foiAlvejado);
  if (!choice || choice.skillId === null || choice.skillId === undefined) return null;
  return {
   tipo: "ATTACK",
   alvo: alvo,
   skillId: choice.skillId,
   direcao: { dx: alvo.gridX - ator.gridX, dy: alvo.gridY - ator.gridY }
  };
 }
}

// LeadSkillPlan (PMDC/PreparePlan.cs): usa o slot 0 (primeira skill) quando o
// FirstMoveStatus ainda nao foi aplicado e o ator pode interagir.
class LeadSkillPlan extends PreBuffPlan {
 constructor(config = {}) { super(config); }

 executar(ator, alvo, ai) {
  if (!ator) return null;
  if (_temStatusIA(ator, this.firstMoveStatus)) return null;
  if (_cantInteractIA(ator)) return null;
  const equipadas = (Array.isArray(ator.equipadas) ? ator.equipadas : [])
   .filter(e => e !== null && e !== undefined).map(Number);
  if (equipadas.length === 0) return null;
  const skillId = equipadas[0];
  if (!_skillUsavelIA(ator, skillId)) return null;
  return {
   tipo: "ATTACK",
   alvo: alvo || ator,
   skillId,
   direcao: alvo ? { dx: alvo.gridX - ator.gridX, dy: alvo.gridY - ator.gridY } : { dx: 0, dy: 1 }
  };
 }
}

// StalkerPlan (PMDC/Dungeon/AI/StalkerPlan.cs):
// - suspeita: status StatusIndex com CountDownState.Counter < 10; no motor o
//   last_targeted_by e aproximado por foiAlvejado/ferido no turno.
// - sem suspeita, o canonico so age em escuridao (as 9 casas ao redor e o
//   destino precisam de Tile.BlockLight). O motor ainda nao tem
//   TerrainData.BlockLight; a checagem fica pendente (ruling A4) e o plano
//   segue perseguindo como antes.
// - alvo: membro do time ativo (player + aliados) de menor Dist8, exigindo
//   Dist8 < DarkRange + 1 (ou < 80 quando suspeito). IterateByRank.
// - tenta a direcao aproximada; se diagonal falhar, componentes na ordem da
//   maior diferenca; se cardinal falhar, DownLeft e depois DownRight.
//   respectPeers = !preThink (canonico).
class StalkerPlan {
 constructor(config = {}) {
  this.statusIndex = String(config.statusIndex || "last_targeted_by");
  this.darkRange = Number(config.darkRange);
  if (!Number.isFinite(this.darkRange)) this.darkRange = 0;
  this.restrictedMobilityTypes = Number(config.restrictedMobilityTypes ?? config.RestrictedMobilityTypes ?? 0) || 0;
  this.restrictMobilityPassable = !!(config.restrictMobilityPassable ?? config.RestrictMobilityPassable);
 }

 _suspeito(ator) {
  if (!ator) return false;
  if (this.statusIndex === "was_hurt_last_turn") return !!ator._foiFeridoUltimoTurno || !!ator._foiFeridoNesteTurno;
  return !!ator.foiAlvejado || !!ator._foiFeridoUltimoTurno || !!ator._foiFeridoNesteTurno;
 }

 _alvosAtivos() {
  const lista = [];
  if (typeof window === "undefined") return lista;
  if (window.player) lista.push(window.player);
  if (Array.isArray(window.listaAliados)) lista.push(...window.listaAliados);
  return lista.filter((m, i) => m && !m.estaMorrendo && lista.indexOf(m) === i);
 }

 _alvoStalker(ator, ai, minRange) {
  let melhor = null;
  let melhorD = minRange;
  for (const c of this._alvosAtivos()) {
   const d = ai.distanciaChebyshev(ator.gridX, ator.gridY, c.gridX, c.gridY);
   if (d < melhorD) { melhorD = d; melhor = c; }
  }
  return melhor;
 }

 _terrenoBloqueado(ator, x, y) {
  const mapa = window.dungeon;
  if (!mapa) return true;
  if (typeof mapa.verificarChaoCaminhavel === 'function') {
   return !mapa.verificarChaoCaminhavel(x, y, ator, true);
  }
  if (typeof mapa.isChao === 'function') return !mapa.isChao(x, y);
  return false;
 }

 _tentarDir(ator, alvo, dir, respectPeers, ai) {
  if (!dir) return null;
  const dx = Math.sign(dir.x || 0);
  const dy = Math.sign(dir.y || 0);
  if (dx === 0 && dy === 0) return null;
  const nx = ator.gridX + dx;
  const ny = ator.gridY + dy;
  // Grid.IsDirBlocked: diagonal testa os dois ortogonais com checkDiagBlock
  // (so terreno) antes do destino.
  if (dx !== 0 && dy !== 0) {
   if (this._terrenoBloqueado(ator, ator.gridX + dx, ator.gridY)) return null;
   if (this._terrenoBloqueado(ator, ator.gridX, ator.gridY + dy)) return null;
  }
  if (nx === alvo.gridX && ny === alvo.gridY) {
   // CanPassChar e ignorado no tile do alvo; o terreno ainda precisa passar.
   const ok = (ai && typeof ai.podePisarTileIA === 'function')
    ? ai.podePisarTileIA(nx, ny, ator, this, { respectPeers: false }) : !this._terrenoBloqueado(ator, nx, ny);
   return ok ? { tipo: "WAIT" } : null;
  }
  if (ai && typeof ai.podePisarTileIA === 'function') {
   if (!ai.podePisarTileIA(nx, ny, ator, this, { respectPeers })) return null;
  } else if (this._terrenoBloqueado(ator, nx, ny)) {
   return null;
  }
  return { tipo: "MOVE", x: nx, y: ny, dx, dy };
 }

 executar(ator, alvo, ai, extra) {
  if (!ator || !ai || ator.estaMorrendo || !window.dungeon) return null;
  if (ator.estaAndando || ator.movendo) return null;
  if (window.statusEngine && typeof window.statusEngine.naoPodeAndar === 'function'
   && window.statusEngine.naoPodeAndar(ator)) return null;
  const suspeito = this._suspeito(ator);
  const minRange = suspeito ? 80 : this.darkRange + 1;
  const alvoStalk = this._alvoStalker(ator, ai, minRange);
  if (!alvoStalk) return { tipo: "WAIT" };
  const preThink = !!(extra && extra.preThink);
  const respectPeers = !preThink;
  const dir = _dir8Aproximada(alvoStalk.gridX - ator.gridX, alvoStalk.gridY - ator.gridY);
  if (!dir) return { tipo: "WAIT" };

  let acao = this._tentarDir(ator, alvoStalk, dir, respectPeers, ai);
  if (acao) return acao;

  if (dir.x !== 0 && dir.y !== 0) {
   const diffX = ator.gridX - alvoStalk.gridX;
   const diffY = ator.gridY - alvoStalk.gridY;
   const horiz = { x: dir.x, y: 0 };
   const vert = { x: 0, y: dir.y };
   const ordem = Math.abs(diffX) < Math.abs(diffY) ? [vert, horiz] : [horiz, vert];
   for (const d of ordem) {
    acao = this._tentarDir(ator, alvoStalk, d, respectPeers, ai);
    if (acao) return acao;
   }
  } else {
   // Canonico: DownLeft (-1) e depois DownRight (+1).
   for (const passo of [-1, 1]) {
    const d = _girarDir8IA(dir, passo);
    acao = this._tentarDir(ator, alvoStalk, d, respectPeers, ai);
    if (acao) return acao;
   }
  }
  return { tipo: "WAIT" };
 }
}

// FleeStairsPlan (PMDC): foge para escadas quando HP*Factor < MaxHP.
class FleeStairsPlan {
 constructor(config = {}) {
  this.factor = Math.max(1, Number(config.factor) || 1);
  this.omniscient = !!config.omniscient;
  this.stairIds = Array.isArray(config.stairIds) ? config.stairIds.map(String) : (config.StairIds ? Array.from(config.StairIds).map(String) : null);
  this.restrictedMobilityTypes = Number(config.restrictedMobilityTypes ?? config.RestrictedMobilityTypes ?? 0) || 0;
  this.restrictMobilityPassable = !!(config.restrictMobilityPassable ?? config.RestrictMobilityPassable);
 }

 _visivel(ator, esc) {
  if (this.omniscient) return true;
  if (!ator || !window.dungeon) return true;
  // Canonico (FleeStairsPlan.cs): CanSeeTileLoc. Com TileSight = Dark,
  // a escada so e considerada visivel dentro do FOV do ator.
  if (window.visao && typeof window.visao.podeVer === 'function') {
   return window.visao.podeVer(ator, { gridX: esc.x, gridY: esc.y }, 'tile');
  }
  try {
   if (typeof window.dungeon.obterSalaEm === 'function') {
    const sa = window.dungeon.obterSalaEm(ator.gridX, ator.gridY);
    const se = window.dungeon.obterSalaEm(esc.x, esc.y);
    if (sa && se && sa === se) return true;
   }
   if (typeof _temLinhaDeVisao === 'function' && _temLinhaDeVisao(window.dungeon, ator.gridX, ator.gridY, esc.x, esc.y)) return true;
  } catch (_) {}
  // Sem sight-map dedicado no motor: escada do andar atual e tratada como conhecida (aprox.).
  return true;
 }

 _posEscada(ator) {
  if (typeof window === 'undefined') return null;
  const cand = [];
  if (window.escadaGrid && Number.isFinite(window.escadaGrid.x) && Number.isFinite(window.escadaGrid.y)) cand.push({ x: window.escadaGrid.x, y: window.escadaGrid.y });
  const m = window.dungeon && window.dungeon.mapaAtual;
  if (m && m.escada && Number.isFinite(m.escada.x) && Number.isFinite(m.escada.y)) {
   const e = m.escada;
   if (!cand.some(c => c.x === e.x && c.y === e.y)) cand.push({ x: e.x, y: e.y });
  }
  for (const esc of cand) {
   if (this._visivel(ator, esc)) return esc;
  }
  return null;
 }

 executar(ator, alvo, ai) {
  if (!ator || !ai || ator.estaMorrendo) return null;
  if (ator.estaAndando || ator.movendo) return null;
  const max = (typeof ator.obterVidaMaxima === 'function') ? ator.obterVidaMaxima() : Math.max(1, Number(ator.hpMaximo) || 1);
  const hp = Number(ator.hpAtual) || 0;
  if (hp * this.factor >= max) return null;
  const esc = this._posEscada(ator);
  if (!esc) return null;
  if (ator.gridX === esc.x && ator.gridY === esc.y) return { tipo: "WAIT" };
  const passo = ai.calcularProximoPasso(ator, { gridX: esc.x, gridY: esc.y, estaMorrendo: false }, 1, this);
  if (passo) return { tipo: "MOVE", x: passo.x, y: passo.y, dx: passo.dx, dy: passo.dy };
  return null;
 }
}

// WaitUntilMapStatusPlan (PMDC): espera map status (ex.: thief). Aproximacao:
// suporta window.mapStatus.id (incl. generico via aplicar, ex.: thief), flags e API eventual.
// Sem suporte real do status no motor, nao trava a IA.
class WaitUntilMapStatusPlan {
 constructor(config = {}) {
  this.statusIndex = String((config && config.statusIndex) || "");
 }

 _ativo() {
  if (!this.statusIndex || typeof window === 'undefined') return false;
  const id = this.statusIndex;
  if (window.mapStatus) {
   if (String(window.mapStatus.id || "") === id) return true;
   if (typeof window.mapStatus.isStatusAtivo === 'function' && window.mapStatus.isStatusAtivo(id)) return true;
   if (typeof window.mapStatus.obterId === 'function' && String(window.mapStatus.obterId() || "") === id) return true;
  }
  if (window.mapStatusFlags && window.mapStatusFlags[id]) return true;
  if (window.mapStatusAtivo && String(window.mapStatusAtivo) === id) return true;
  return false;
 }

 executar(ator, alvo, ai) {
  // Canônico "WaitUntilMapStatus": enquanto o status não está ativo, espera.
   if (!this._ativo()) return { tipo: "WAIT" };
   return null;
 }
}

// CultDancePlan (PMDC/Dungeon/AI/CultDancePlan.cs):
// danca em volta do item-ancora (evo_moon_stone) ate o item sumir ou algum
// membro do PROPRIO time receber o StatusIndex (last_targeted_by). O item so
// conta se estiver dentro do alcance de visao de tile (GetTileSightDims).
class CultDancePlan {
 constructor(config = {}) {
  this.itemIndex = String((config && config.itemIndex) || "");
  this.statusIndex = String((config && config.statusIndex) || "last_targeted_by");
  this.restrictedMobilityTypes = Number(config.restrictedMobilityTypes ?? config.RestrictedMobilityTypes ?? 0) || 0;
  this.restrictMobilityPassable = !!(config.restrictMobilityPassable ?? config.RestrictMobilityPassable);
 }

 _alguemAlvejado(ator) {
  // MemberTeam.Players: inclui o proprio controlado.
  for (const c of _timeDoAtorIA(ator)) {
   if (!c || c.estaMorrendo) continue;
   if (this.statusIndex === "was_hurt_last_turn") {
    if (c._foiFeridoUltimoTurno || c._foiFeridoNesteTurno) return true;
   } else if (_temStatusIA(c, this.statusIndex)) {
    return true;
   } else if (this.statusIndex === "last_targeted_by" && c.foiAlvejado) {
    // Aproximacao do motor para o StatusEffect last_targeted_by.
    return true;
   }
  }
  return false;
 }

 _itemVisivel(ator, it) {
  if (typeof window !== 'undefined' && window.visao && typeof window.visao.podeVer === 'function') {
   return window.visao.podeVer(ator, { gridX: it.x, gridY: it.y }, 'tile');
  }
  // Sem modulo de visao: janela global do PMDO (GetGlobalSightDims 7x5).
  return Math.abs(it.x - ator.gridX) <= 7 && Math.abs(it.y - ator.gridY) <= 5;
 }

 _itemAlvo(ator) {
  if (!this.itemIndex || typeof window === "undefined") return null;
  const itens = Array.isArray(window.itensNoChao) ? window.itensNoChao : [];
  for (const it of itens) {
   if (!it) continue;
   if (String(it.id) !== this.itemIndex) continue;
   if (this._itemVisivel(ator, it)) return it;
  }
  return null;
 }

 _terrenoBloqueado(ator, x, y) {
  const mapa = window.dungeon;
  if (!mapa) return true;
  if (typeof mapa.verificarChaoCaminhavel === 'function') {
   return !mapa.verificarChaoCaminhavel(x, y, ator, true);
  }
  if (typeof mapa.isChao === 'function') return !mapa.isChao(x, y);
  return false;
 }

 _canWalk(ator, respectPeers, item, dir, ai) {
  if (!dir) return false;
  const nx = ator.gridX + dir.x;
  const ny = ator.gridY + dir.y;
  // Grid.IsDirBlocked: diagonal testa os dois ortogonais com checkDiagBlock
  // (so terreno) antes do destino.
  if (dir.x !== 0 && dir.y !== 0) {
   if (this._terrenoBloqueado(ator, ator.gridX + dir.x, ator.gridY)) return false;
   if (this._terrenoBloqueado(ator, ator.gridX, ator.gridY + dir.y)) return false;
  }
  // CanWalk nunca pisa no tile do item.
  if (nx === item.x && ny === item.y) return false;
  if (ai && typeof ai.podePisarTileIA === 'function') {
   return ai.podePisarTileIA(nx, ny, ator, this, { respectPeers });
  }
  if (this._terrenoBloqueado(ator, nx, ny)) return false;
  if (respectPeers && window.dungeon && typeof window.dungeon.obterAtorEm === 'function') {
   const ocupante = window.dungeon.obterAtorEm(nx, ny, ator);
   if (ocupante && !ocupante.estaMorrendo) return false;
  }
  return true;
 }

 executar(ator, alvo, ai, extra) {
  if (!ator || !ai || ator.estaMorrendo || !window.dungeon) return null;
  if (this._alguemAlvejado(ator)) return null;
  const item = this._itemAlvo(ator);
  if (!item) return null;
  const preThink = !!(extra && extra.preThink);
  const respectPeers = !preThink;
  let moveDir = _dir8Aproximada(item.x - ator.gridX, item.y - ator.gridY);
  if (!moveDir) return { tipo: "WAIT" };
  // dance(): direcao aproximada e, a cada falha, AddAngles(DownRight) (+45).
  for (let i = 0; i < 8; i++) {
   if (this._canWalk(ator, respectPeers, item, moveDir, ai)) {
    return {
     tipo: "MOVE",
     x: ator.gridX + moveDir.x,
     y: ator.gridY + moveDir.y,
     dx: moveDir.x,
     dy: moveDir.y
    };
   }
   moveDir = _girarDir8IA(moveDir, 1);
  }
  return { tipo: "WAIT" };
 }
}
// SpamAttackPlan (spam_attack.json / moon_dance.json): prioriza a primeira skill do moveset que pode ser usada agora.
class SpamAttackPlan extends WaitPlan {
 constructor() { super(); }

 executar(ator, alvo, ai) {
  if (!alvo) return null;
  const equipadas = (Array.isArray(ator.equipadas) ? ator.equipadas : [])
   .filter(e => e !== null && e !== undefined).map(Number);
  if (equipadas.length === 0) return null;
  let skillId = equipadas[0];
  if (typeof window !== 'undefined' && window.AIChoiceEngine) {
   for (const id of equipadas) {
    const ficha = window.AIChoiceEngine._ficha(id);
    if (!ficha) continue;
    if (window.AIChoiceEngine._bloqueadoPorVolatil(ator, id)) continue;
    if (window.skillSchema && typeof window.skillSchema.skillUsavelPorAtacante === 'function') {
     if (!window.skillSchema.skillUsavelPorAtacante(ator, id, { paraIA: true }).ok) continue;
    } else { const _ss=window.skillSchema&&window.skillSchema.obterSlotSkill?window.skillSchema.obterSlotSkill(ator,id):null; const _c=_ss?_ss.charges:(ator&&ator.skillCharges?Number(ator.skillCharges[id]):NaN); if (Number.isFinite(_c) && _c<=0 && (Number(ficha.charges)||0)>0) continue; }
    if (window.AIChoiceEngine.podeAtingirAgora(ator, alvo, ficha, id)) { skillId = id; break; }
   }
  }
  return {
   tipo: "ATTACK",
   alvo: alvo,
   direcao: { dx: alvo.gridX - ator.gridX, dy: alvo.gridY - ator.gridY },
   skillId: skillId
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

// FindItemPlan (item_finder.json): vai atÃ© o item de chÃ£o mais prÃ³ximo e o coleta
// (o item some do chÃ£o e vai para a "posse" do inimigo; no PMDO ele o usa depois).
class FindItemPlan {
 constructor(config = {}) {
  this.includeMoney = !!(config && config.includeMoney);
  this.restrictedMobilityTypes = Number(config.restrictedMobilityTypes ?? config.RestrictedMobilityTypes ?? 0) || 0;
  this.restrictMobilityPassable = !!(config.restrictMobilityPassable ?? config.RestrictMobilityPassable);
  this.flags = Number(config.flags ?? 0) || 0;
 }

 executar(ator, alvo, ai) {
  if (!window.dungeon) return null;
  // ItemGrabber canonico (AIPlan.cs): sem a flag o NPC nao coleta item.
  if (!iaTemFlag(this.flags, (window.AIFlags || {}).ItemGrabber)) return null;
  // DontWantItem can�nico: se o NPC j� tem item equipado, n�o coleta outro
  if (ator && ator.equipadoItem) return null;
  const itens = Array.isArray(window.itensNoChao) ? window.itensNoChao : [];
  if (itens.length === 0) return null;
  // Item mais pr�ximo (Chebyshev)
  let alvoItem = null, melhor = Infinity;
  for (const it of itens) {
   if (!it) continue;
   // FindItemPlan.GetDestinations (FindItemPlan.cs 66-83): dinheiro so entra
   // com IncludeMoney; item de loja (Price > 0) nunca e destino da IA.
   if (it.isMoney) {
    if (!this.includeMoney) continue;
   } else {
    const preco = Number(it.price ?? it.preco ?? it.shopPrice ?? 0) || 0;
    if (preco > 0) continue;
   }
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
  const passo = ai.calcularProximoPasso(ator, { gridX: alvoItem.x, gridY: alvoItem.y }, 0, this);
  if (passo) {
   return { tipo: "MOVE", x: passo.x, y: passo.y, dx: passo.dx, dy: passo.dy };
  }
  return null;
 }
}

// =========================================================================
// TÃTICA DE IA (AITACTIC - ROGUEESSENCE COMPATIBLE)
// =========================================================================

// Lado do ator no motor (Alignment): NPC inimigo quando a flag esta ligada ou
// quando o ator pertence a window.listaInimigos.
function _atorEhInimigoIA(ator) {
 if (!ator) return false;
 if (ator.ehInimigo) return true;
 return typeof window !== 'undefined' && Array.isArray(window.listaInimigos)
  && window.listaInimigos.includes(ator);
}

// GetSeenCharacters(alignment) do PMDC: Friend = membros do proprio time,
// Foe = time adversario. A visao de A3 (visao.podeVer char) decide cada um.
function _personagensVistosIA(ator, incluirAmigos, incluirInimigos) {
 const vistos = [];
 const push = (c) => {
  if (!c || c === ator || c.estaMorrendo) return;
  if (vistos.includes(c)) return;
  if (typeof _mesmaSala === 'function' && !_mesmaSala(ator, c)) return;
  vistos.push(c);
 };
 if (typeof window === 'undefined') return vistos;
 const ehInimigo = _atorEhInimigoIA(ator);
 if (incluirAmigos) {
  if (ehInimigo) {
   for (const c of (Array.isArray(window.listaInimigos) ? window.listaInimigos : [])) push(c);
  } else {
   if (window.player) push(window.player);
   for (const c of (Array.isArray(window.listaAliados) ? window.listaAliados : [])) push(c);
  }
 }
 if (incluirInimigos) {
  if (ehInimigo) {
   if (window.player) push(window.player);
   for (const c of (Array.isArray(window.listaAliados) ? window.listaAliados : [])) push(c);
  } else {
   for (const c of (Array.isArray(window.listaInimigos) ? window.listaInimigos : [])) push(c);
  }
 }
 return vistos;
}

// AvoidPlan (PMDC/Dungeon/AI/AvoidPlan.cs - DumbAvoid):
// Escolhe a direcao que maximiza a soma das distancias euclidianas aos
// personagens a evitar. Diferente do legado, NAO descarta direcoes bloqueadas
// antes de ordenar: a fila canonica e percorrida da mais atrativa a menos
// atrativa, parando ao chegar em Dir8.None (AbortIfCornered decide null/Wait).
class AvoidPlan {
 constructor(config = {}) {
  this.runFromAllies = !!config.runFromAllies;
  this.runFromFoes = config.runFromFoes !== false;
  this.abortIfCornered = !!config.abortIfCornered;
 }

 // TileBlocked(loc, mobility, diagonal): terreno (parede) e mobilidade.
 // Sem personagens: "enemy/ally blockings don't matter for diagonals".
 _tileTerrenoBloqueadoIA(ator, x, y) {
  const mapa = window.dungeon;
  if (!mapa) return true;
  if (typeof mapa.verificarChaoCaminhavel === 'function') {
   return !mapa.verificarChaoCaminhavel(x, y, ator, true);
  }
  if (typeof mapa.isChao === 'function') return !mapa.isChao(x, y);
  return false;
 }

 // checkBlock canonico: terreno + TrapAvoider (dentro de podePisarTileIA) +
 // BlockedByChar quando respectPeers.
 _tileBloqueadoIA(ator, x, y, respectPeers, ai) {
  if (ai && typeof ai.podePisarTileIA === 'function') {
   return !ai.podePisarTileIA(x, y, ator, this, { respectPeers: !!respectPeers });
  }
  return this._tileTerrenoBloqueadoIA(ator, x, y);
 }

 // Grid.IsDirBlocked: diagonal testa os dois ortogonais com checkDiagBlock
 // (so terreno) e depois o destino com checkBlock.
 _dirBloqueadaIA(ator, dir, respectPeers, ai) {
  if (!dir) return false;
  if (dir.x !== 0 && dir.y !== 0) {
   if (this._tileTerrenoBloqueadoIA(ator, ator.gridX + dir.x, ator.gridY)) return true;
   if (this._tileTerrenoBloqueadoIA(ator, ator.gridX, ator.gridY + dir.y)) return true;
  }
  return this._tileBloqueadoIA(ator, ator.gridX + dir.x, ator.gridY + dir.y, respectPeers, ai);
 }

 executar(ator, alvo, ai, extra) {
  if (!ator || ator.estaMorrendo || !window.dungeon) return null;
  if (ator.estaAndando || ator.movendo) return null;
  if (window.statusEngine && typeof window.statusEngine.naoPodeAndar === 'function'
   && window.statusEngine.naoPodeAndar(ator)) return null;

  // Think: Alignment = Friend (RunFromAllies) | Foe (RunFromFoes).
  const vistos = _personagensVistosIA(ator, this.runFromAllies, this.runFromFoes);
  if (vistos.length === 0) return null;

  // DumbAvoid pre-filter: quando so foge de aliados, ignora ranks inferiores
  // (CharIndex maior) e membros de mesmo rank com indice maior; o lider do
  // time nunca e removido. Ordem do time = ordem canonica do motor.
  if (this.runFromAllies && !this.runFromFoes) {
   const time = _timeDoAtorIA(ator);
   const ownIndex = time.indexOf(ator);
   for (let i = vistos.length - 1; i >= 0; i--) {
    const idx = time.indexOf(vistos[i]);
    if (idx < 0 || ownIndex < 0) continue;
    if (idx > ownIndex) vistos.splice(i, 1);
   }
  }

  const preThink = !!(extra && extra.preThink);
  const respectPeers = !preThink;

  // StablePriorityQueue<double, Dir8>: None (-1) primeiro na insercao e,
  // em empate de distancia, tem prioridade sobre as demais direcoes.
  const candidatos = [];
  const posicoes = [{ dir: null }];
  for (const dir of DIRECOES_PMD) posicoes.push({ dir });
  for (const pos of posicoes) {
   const px = ator.gridX + (pos.dir ? pos.dir.x : 0);
   const py = ator.gridY + (pos.dir ? pos.dir.y : 0);
   let soma = 0;
   for (const c of vistos) {
    const dx = px - c.gridX;
    const dy = py - c.gridY;
    soma += Math.sqrt(dx * dx + dy * dy);
   }
   if (soma > 0) candidatos.push({ dir: pos.dir, soma });
  }
  if (candidatos.length === 0) return null;
  // Prioridade -soma: menor prioridade sai primeiro (soma maior primeiro).
  candidatos.sort((a, b) => (b.soma - a.soma));

  for (const cand of candidatos) {
   if (!cand.dir) {
    return this.abortIfCornered ? null : { tipo: "WAIT" };
   }
   if (!this._dirBloqueadaIA(ator, cand.dir, respectPeers, ai)) {
    return {
     tipo: "MOVE",
     x: ator.gridX + cand.dir.x,
     y: ator.gridY + cand.dir.y,
     dx: cand.dir.x,
     dy: cand.dir.y
    };
   }
  }

  return this.abortIfCornered ? null : { tipo: "WAIT" };
 }
}

class AvoidFoesPlan extends AvoidPlan {
 constructor(config = {}) {
  super({ ...config, runFromAllies: false, runFromFoes: true, abortIfCornered: false });
 }
}

class AvoidAllPlan extends AvoidPlan {
 constructor(config = {}) {
  super({ ...config, runFromAllies: true, runFromFoes: true, abortIfCornered: false });
 }
}


// AvoidFoesCornerPlan (PMDC: AvoidFoesAbortPlan com AbortIfCornered=true).
class AvoidFoesCornerPlan extends AvoidPlan {
 constructor(config = {}) {
  super({ ...config, runFromAllies: false, runFromFoes: true, abortIfCornered: true });
 }
}

// AvoidAlliesPlan (PMDC): evita aliados da mesma faccao.
class AvoidAlliesPlan extends AvoidPlan {
 constructor(config = {}) {
  super({ ...config, runFromAllies: true, runFromFoes: false, abortIfCornered: false });
 }
}

// RetreaterPlan (PMDC/RetreaterPlan.cs): quando HP * Factor < MaxHP e ha
// inimigo visto, usa Teleport (slot cujo SkillNum == "teleport") se puder
// interagir; senao delega ao DumbAvoid canonico (foge de foes, aborta
// encurralado). Note que o limiar canonico e HP*Factor >= MaxHP -> null.
class RetreaterPlan extends AvoidPlan {
 constructor(config = {}) {
  super({ ...config, runFromAllies: false, runFromFoes: true, abortIfCornered: true });
  this.factor = config.factor ?? 3;
 }

 _ehTeleporte(id) {
  if (Number(id) === 100) return true;
  const dados = (typeof window !== 'undefined' && window.SKILLS_BATTLE_DATA)
   ? window.SKILLS_BATTLE_DATA[Number(id)] : null;
  if (!dados) return false;
  const interno = String((dados.data && dados.data.internalName) || dados.internalName || '');
  return interno.toLowerCase() === 'teleport';
 }

 executar(ator, alvo, ai, extra) {
  if (!ator) return null;
  const hp = Number(ator.hpAtual);
  const max = (typeof ator.obterVidaMaxima === 'function') ? Number(ator.obterVidaMaxima()) : Number(ator.vidaMaxima);
  if (Number.isFinite(hp) && Number.isFinite(max) && hp * this.factor >= max) return null;
  // GetSeenCharacters(Alignment.Foe): sem inimigo visto o plano nao age.
  const vistos = _personagensVistosIA(ator, false, true);
  if (vistos.length === 0) return null;
  // Teleport especializado: Skills[ii] com Charges>0, Enabled e !Sealed.
  if (!_cantInteractIA(ator)) {
   const equipadas = (Array.isArray(ator.equipadas) ? ator.equipadas : [])
    .filter(id => id !== null && id !== undefined);
   for (const id of equipadas) {
    if (!this._ehTeleporte(id)) continue;
    if (!_skillUsavelIA(ator, id)) continue;
    return { tipo: "ATTACK", alvo: ator, skillId: Number(id), direcao: { dx: 0, dy: 0 } };
   }
  }
  return super.executar(ator, alvo, ai, extra);
 }
}

// ThiefPlan (PMDC/ThiefPlan.cs): captura o item original em Initialize e so
// foge quando o item equipado mudou para outro nao vazio; a fuga e o DumbAvoid
// canonico (foge de foes, aborta encurralado).
class ThiefPlan extends AvoidPlan {
 constructor(config = {}) {
  super({ ...config, runFromAllies: false, runFromFoes: true, abortIfCornered: true });
 }

 _origItem(ator) {
  if (!ator) return "";
  if (ator._thiefOrigItem === undefined) this.initialize(ator);
  return String(ator._thiefOrigItem || "");
 }

 initialize(ator) {
  if (!ator) return;
  ator._thiefOrigItem = (ator.equipadoItem != null && ator.equipadoItem !== "")
   ? String(ator.equipadoItem) : "";
 }

 executar(ator, alvo, ai, extra) {
  if (!ator) return null;
  const atual = (ator.equipadoItem != null && ator.equipadoItem !== "")
   ? String(ator.equipadoItem) : "";
  // EquippedItem.ID != origItem && !empty.
  if (!atual || atual === this._origItem(ator)) return null;
  return super.executar(ator, alvo, ai, extra);
 }
}

// PrepareWithLeaderPlan (PMDC): segue o lider; se nao pode avancar, ataca um inimigo de onde esta.
class PrepareWithLeaderPlan {
 constructor(config = {}) {
  this.follow = new FollowLeaderPlan();
  this.attackPattern = config.attackPattern ?? 4;
 }

 executar(ator, alvo, ai, extra) {
  const lider = (extra && extra.lider) || alvo || (typeof window !== 'undefined' ? window.player : null);
  if (!lider) return null;
  const baseAction = this.follow.executar(ator, lider, ai, extra);
  if (baseAction && baseAction.tipo !== "WAIT") return baseAction;

  const foe = this._foeMaisProximo(ator, ai);
  if (foe && _mesmaSala(ator, foe)) {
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
  // Canonico: retorna a acao base (WAIT quando adjacente/sem passo, ou null para seguir com outros planos).
  return baseAction || null;
 }

 _foeMaisProximo(ator, ai) {
  const alvos = this._alvosFoesVisiveis(ator, ai);
  return alvos.length ? alvos[0].alvo : null;
 }

 _alvosFoesVisiveis(ator, ai) {
  const lista = [];
  for (const foe of (window.listaInimigos || [])) {
   if (!foe || foe.estaMorrendo) continue;
   if (foe.alvoMissao) continue; // alvo neutro nao e considerado inimigo pela IA
   if (typeof _mesmaSala === 'function' && !_mesmaSala(ator, foe)) continue;
   const dist = ai.distanciaChebyshev(ator.gridX, ator.gridY, foe.gridX, foe.gridY);
   let atacavel = false;
   try {
    if (typeof window !== 'undefined' && window.AIChoiceEngine) {
     const ranges = { attackRange: 0, statusRange: 0, selfStatusRange: 0, abandonRangeOnHit: true };
     const choice = window.AIChoiceEngine.escolher(4, ator, foe, ranges, !!ator.foiAlvejado);
     atacavel = !!(choice && choice.skillId !== null && choice.skillId !== undefined);
    }
   } catch (_) { atacavel = false; }
   lista.push({ alvo: foe, dist, atacavel: atacavel ? 1 : 0 });
  }
  lista.sort((a, b) => (b.atacavel - a.atacavel) || (a.dist - b.dist));
  return lista;
 }
}

class AITactic {
 constructor(id, nome, planos = [], flags = 0) {
 this.id = id;
 this.nome = nome;
 this.planos = planos;
 this.flags = Number(flags) || 0;
 const flagsDoPlano = FLAGS_PLANOS_CANONICOS[id] || null;
 for (let i = 0; i < planos.length; i++) {
  const plano = planos[i];
  if (!plano) continue;
  // Ordem de precedencia: flags explicitas no plano, tabela canonica do JSON,
  // flags da tatica. Planos reais nascem com flags 0, entao o 0 e "sem flags".
  if (!Number(plano.flags)) {
   const canonica = flagsDoPlano && flagsDoPlano[i] != null ? Number(flagsDoPlano[i]) : NaN;
   plano.flags = Number.isFinite(canonica) ? canonica : this.flags;
  }
 }
 }

 processarTurno(ator, alvo, ai, extra) {
 // Canonico (AI.cs GetNextMove/AttemptPlan): varre todos os planos a cada
 // turno; o plano ativo e chamado direto, sem SwitchedIn, quando o tipo
 // coincide. So nenhuma acao limpa o plano ativo.
 const planos = this.planos || [];
 const anterior = ator && ator._planoIAAtual;
 for (const plano of planos) {
 const continuo = !!(anterior && plano && plano.constructor === anterior.constructor);
 if (!continuo && typeof plano.switchedIn === "function") {
 try { plano.switchedIn(anterior || null); } catch (_) {}
 }
 const acao = plano.executar(ator, alvo, ai, extra);
 if (acao) {
 if (ator) ator._planoIAAtual = plano;
 return acao;
 }
 }
 if (ator) ator._planoIAAtual = null;
 return { tipo: "WAIT" };
 }
}

// TÃ¡ticas predefinidas conforme PMDO (Data/AI/*.json)
AITactic.WANDER_DUMB = new AITactic("wander_dumb", "Dumb Wander", [
 new AttackFoesPlan({ attackPattern: 1, positionPattern: 0, attackRange: 4, statusRange: 4, selfStatusRange: 3, abandonRangeOnHit: true }),
 new FollowLeaderPlan(),
 new ExplorePlan(),
 new WaitPlan()
]);

// Canônico PMDO (Data/AI/wander_normal.json): SelfStatusRange 4 — self-buffs (ex.: Harden)
// só são considerados quando há oponente próximo (<= 4) ou após ser alvejado (AbandonRangeOnHit).
AITactic.WANDER_NORMAL = new AITactic("wander_normal", "Normal Wander", [
 new AttackFoesPlan({ attackPattern: 2, positionPattern: 1, attackRange: 0, statusRange: 0, selfStatusRange: 4, abandonRangeOnHit: true }),
 new FollowLeaderPlan(),
 new ExplorePlan(),
 new WaitPlan()
]);

// stick_together.json: tatica padrao do aliado da equipe (DefaultAI do PMDO).
// Taticas atribuidas a aliados/equipe (Data/AI/*.json, PMDO 0.8.12).
AITactic.STICK_TOGETHER = new AITactic("stick_together", "Stick Together", [
  new PrepareWithLeaderPlan({ attackPattern: 4 }),
  new AttackFoesPlan({ attackPattern: 4, positionPattern: 2, attackRange: 0, statusRange: 0, selfStatusRange: 0, abandonRangeOnHit: true }),
  new FindItemPlan({ includeMoney: true }),
  new ExplorePlan(),
  new WaitPlan()
]);

AITactic.GO_AFTER_FOES = new AITactic("go_after_foes", "Go After Foes", [
  new AttackFoesPlan({ attackPattern: 4, positionPattern: 2, attackRange: 0, statusRange: 0, selfStatusRange: 0, abandonRangeOnHit: true }),
  new FollowLeaderPlan(),
  new FindItemPlan({ includeMoney: true }),
  new ExplorePlan(),
  new WaitPlan()
]);

AITactic.AVOID_TROUBLE = new AITactic("avoid_trouble", "Avoid Trouble", [
  new AvoidFoesPlan(),
  new FollowLeaderPlan(),
  new FindItemPlan({ includeMoney: true }),
  new ExplorePlan(),
  new WaitPlan()
]);

AITactic.GET_AWAY = new AITactic("get_away", "Get Away", [
  new AvoidAllPlan(),
  new ExplorePlan(),
  new WaitPlan()
]);

AITactic.SPLIT_UP = new AITactic("split_up", "Split Up", [
  new AttackFoesPlan({ attackPattern: 4, positionPattern: 2, attackRange: 0, statusRange: 0, selfStatusRange: 0, abandonRangeOnHit: true }),
  new FindItemPlan({ includeMoney: true }),
  new ExplorePlan(),
  new WaitPlan()
]);

AITactic.WAIT_THERE = new AITactic("wait_there", "Wait There", [
  new PreparePlan({ attackPattern: 4 }),
  new WaitPlan()
]);

AITactic.WAIT_ONLY = new AITactic("wait_only", "Wait Only", [
 new WaitPlan()
]);

// Taticas canonicas adicionais (PMDO / PMDC - Data/AI/*.json), usadas pelos
// spawns de geracao 1. A ordem dos planos segue o JSON canonico.
// Variantes "itemless" repetem a sequencia da tatica base; o que muda e o IQ
// por plano (tabela FLAGS_PLANOS_CANONICOS), por isso sao instancias proprias.
AITactic.WANDER_NORMAL_ITEMLESS = new AITactic("wander_normal_itemless", "Itemless Normal Wander", [
 new AttackFoesPlan({ attackPattern: 2, positionPattern: 1, attackRange: 0, statusRange: 0, selfStatusRange: 4, abandonRangeOnHit: true }),
 new FollowLeaderPlan(),
 new ExplorePlan(),
 new WaitPlan()
]);
AITactic.WANDER_DUMB_ITEMLESS = new AITactic("wander_dumb_itemless", "Itemless Dumb Wander", [
 new AttackFoesPlan({ attackPattern: 1, positionPattern: 0, attackRange: 4, statusRange: 4, selfStatusRange: 3, abandonRangeOnHit: true }),
 new FollowLeaderPlan(),
 new ExplorePlan(),
 new WaitPlan()
]);

// wait_and_see.json: ataca de perto (Approach, alcance 4) quando vÃª; vagueia
// apenas se vÃª o alvo; senÃ£o espera parado.
AITactic.WAIT_AND_SEE = new AITactic("wait_and_see", "Wait and See", [
 new AttackFoesPlan({ attackPattern: 1, positionPattern: 0, attackRange: 4, statusRange: 4, selfStatusRange: 3, abandonRangeOnHit: true }),
 new FollowLeaderPlan(),
 new ExploreIfSeenPlan({ negate: false }),
 new WaitPlan()
]);

// turret.json / wait_attack.json: parado, ataca quando o alvo entra no alcance.
AITactic.TURRET = new AITactic("turret", "Turret", [
 new PreparePlan({ attackPattern: 2 }),
 new WaitPlan()
]);
AITactic.WAIT_ATTACK = new AITactic("wait_attack", "Wait Attack", [
 new PreparePlan({ attackPattern: 2 }),
 new WaitPlan()
]);

// retreater.json / retreater_itemless.json: recua quando o alvo chega perto.
AITactic.RETREATER = new AITactic("retreater", "Retreater", [
 new RetreaterPlan({ factor: 3 }),
 new AttackFoesPlan({ attackPattern: 2, positionPattern: 1, attackRange: 0, selfStatusRange: 4, abandonRangeOnHit: true }),
 new FollowLeaderPlan(),
 new ExplorePlan(),
 new WaitPlan()
]);
AITactic.RETREATER_ITEMLESS = new AITactic("retreater_itemless", "Itemless Retreater", [
 new RetreaterPlan({ factor: 3 }),
 new AttackFoesPlan({ attackPattern: 2, positionPattern: 1, attackRange: 0, selfStatusRange: 4, abandonRangeOnHit: true }),
 new FollowLeaderPlan(),
 new ExplorePlan(),
 new WaitPlan()
]);

// weird_tree.json: vagueia quando NÃƒO vÃª o alvo; parado ao vÃª-lo;
// sÃ³ revida depois de ser alvejado por um ataque.
AITactic.WEIRD_TREE = new AITactic("weird_tree", "Weird Tree", [
 new ExploreIfSeenPlan({ negate: true }),
 new WaitUntilAttackedPlan({ statusIndex: 'last_targeted_by' }),
 new AttackFoesPlan({ attackPattern: 2, positionPattern: 1, attackRange: 0, selfStatusRange: 4, abandonRangeOnHit: true }),
 new WaitPlan()
]);

// item_finder.json: ataca (Approach/Random) e, fora de combate, vai pegar o
// item mais proximo do chao.
AITactic.ITEM_FINDER = new AITactic("item_finder", "Item Finder", [
 new AttackFoesPlan({ attackPattern: 2, positionPattern: 1, attackRange: 0, selfStatusRange: 4, abandonRangeOnHit: true }),
 new FindItemPlan({ includeMoney: false }),
 new FollowLeaderPlan(),
 new ExplorePlan(),
 new WaitPlan()
]);

// thief.json: rouba o item mais proximo do chao; fora de combate ataca.
AITactic.THIEF = new AITactic("thief", "Thief", [
 new ThiefPlan(),
 new AttackFoesPlan({ attackPattern: 2, positionPattern: 1, attackRange: 0, selfStatusRange: 4, abandonRangeOnHit: true }),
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

// boss.json: boss genérico (diferente de staged_boss) — ataca/segue/explora/espera.
AITactic.BOSS = new AITactic("boss", "Boss", [
 new AttackFoesPlan({ attackPattern: 4, positionPattern: 2, attackRange: 0, statusRange: 0, selfStatusRange: 4, abandonRangeOnHit: true }),
 new FollowLeaderPlan(),
 new ExplorePlan(),
 new WaitPlan()
]);

AITactic.WANDER_SMART = new AITactic("wander_smart", "Smart Wander", [
 new PreBuffPlan({ attackPattern: 4, firstMoveStatus: 'last_used_move_slot' }),
 new AttackFoesPlan({ attackPattern: 4, positionPattern: 2, attackRange: 0, statusRange: 0, selfStatusRange: 4, abandonRangeOnHit: true }),
 new FollowLeaderPlan(),
 new ExplorePlan(),
 new WaitPlan()
]);

AITactic.SLOW_WANDER = new AITactic("slow_wander", "Slow Wander", [
 new WaitPeriodPlan({ turns: 2 }),
 new FollowLeaderPlan(),
 new ExplorePlan(),
 new WaitPlan()
]);

AITactic.PATROL = new AITactic("patrol", "Patrol", [
 new AttackFoesPlan({ attackPattern: 2, positionPattern: 1, attackRange: 0, statusRange: 0, selfStatusRange: 4, abandonRangeOnHit: true }),
 new StayInRangePlan({ maxRange: 4 }),
 new ExplorePlan(),
 new WaitPlan()
]);

AITactic.SLOW_PATROL = new AITactic("slow_patrol", "Slow Patrol", [
 new WaitPeriodPlan({ turns: 2 }),
 new StayInRangePlan({ maxRange: 4 }),
 new ExplorePlan(),
 new WaitPlan()
]);

AITactic.FLEEING = new AITactic("fleeing", "Fleeing", [
 new AvoidFoesCornerPlan(),
 new AttackFoesPlan({ attackPattern: 2, positionPattern: 1, attackRange: 0, statusRange: 0, selfStatusRange: 4, abandonRangeOnHit: true }),
 new ExplorePlan(),
 new WaitPlan()
]);

AITactic.FLEEING_LEGENDARY = new AITactic("fleeing_legendary", "Fleeing Legendary", [
 new FleeStairsPlan({ factor: 2, omniscient: true, stairIds: ['stairs_back_down', 'stairs_back_up', 'stairs_exit_down', 'stairs_exit_up', 'stairs_go_up', 'stairs_go_down'] }),
 new AttackFoesPlan({ attackPattern: 2, positionPattern: 1, attackRange: 0, statusRange: 0, selfStatusRange: 4, abandonRangeOnHit: true }),
 new ExplorePlan(),
 new WaitPlan()
]);

AITactic.SUPER_FLEE_STAIRS = new AITactic("super_flee_stairs", "Super Flee Stairs", [
 new FleeStairsPlan({ factor: 1, omniscient: false, stairIds: ['stairs_back_down', 'stairs_back_up', 'stairs_exit_down', 'stairs_exit_up', 'stairs_go_up', 'stairs_go_down'] }),
 new ExplorePlan({ restrictedMobilityTypes: 14 })
]);

AITactic.LURKER = new AITactic("lurker", "Lurker", [
 new AttackFoesPlan({ attackPattern: 2, positionPattern: 1, attackRange: 0, statusRange: 0, selfStatusRange: 4, abandonRangeOnHit: true }),
 new StalkerPlan({ statusIndex: 'last_targeted_by', darkRange: 0 }),
 new ExplorePlan(),
 new WaitPlan()
]);

AITactic.STALKER = new AITactic("stalker", "Stalker", [
 new AttackFoesPlan({ attackPattern: 2, positionPattern: 1, attackRange: 0, statusRange: 0, selfStatusRange: 4, abandonRangeOnHit: true }),
 new StalkerPlan({ statusIndex: 'last_targeted_by', darkRange: 10 }),
 new ExplorePlan(),
 new WaitPlan()
]);

// loot_guard.json (canônico): sem FindItemPlan; guarda loot/posição.
AITactic.LOOT_GUARD = new AITactic("loot_guard", "Loot Guard", [
 new AttackFoesPlan({ attackPattern: 2, positionPattern: 1, attackRange: 0, statusRange: 0, selfStatusRange: 4, abandonRangeOnHit: true }),
 new FollowLeaderPlan(),
 new ExplorePlan(),
 new WaitPlan()
]);

// mission_target.json (canonico): espera em periodos e vagueia; restricao de
// mobilidade 14 (paredes/agua profunda etc.) vale nos tres planos.
AITactic.MISSION_TARGET = new AITactic("mission_target", "Mission Target", [
 new WaitPeriodPlan({ turns: 2, restrictedMobilityTypes: 14 }),
 new ExplorePlan({ restrictedMobilityTypes: 14 }),
 new WaitPlan({ restrictedMobilityTypes: 14 })
]);

// lead_boss.json: LeadSkillPlan + BossPlan + WaitPlan.
AITactic.LEAD_BOSS = new AITactic("lead_boss", "Lead Boss", [
 new LeadSkillPlan({ firstMoveStatus: 'last_used_move_slot' }),
 new BossPlan({ attackPattern: 4, positionPattern: 2, attackRange: 0, statusRange: 0, selfStatusRange: 0, abandonRangeOnHit: true }),
 new WaitPlan()
]);

// shuckle.json: espera status thief (aproximação), lidera skill, ataca, evita aliados, explora.
AITactic.SHUCKLE = new AITactic("shuckle", "Shuckle", [
 new WaitUntilMapStatusPlan({ statusIndex: 'thief' }),
 new LeadSkillPlan({ firstMoveStatus: 'last_used_move_slot' }),
 new AttackFoesPlan({ attackPattern: 2, positionPattern: 2, attackRange: 0, statusRange: 0, selfStatusRange: 4, abandonRangeOnHit: true }),
 new AvoidAlliesPlan(),
 new ExplorePlan(),
 new WaitPlan()
]);

// tit_for_tat.json: só revida após ser ferido no turno anterior (was_hurt_last_turn).
AITactic.TIT_FOR_TAT = new AITactic("tit_for_tat", "Tit for Tat", [
 new WaitUntilAttackedPlan({ statusIndex: 'was_hurt_last_turn' }),
 new AttackFoesPlan({ attackPattern: 2, positionPattern: 1, attackRange: 0, statusRange: 0, selfStatusRange: 4, abandonRangeOnHit: true }),
 new WaitPlan()
]);

// shopkeeper.json: aproximação (sem economia/loja). Mantém gatilho thief defensivo,
// pre-buff e ataque/evita aliados.
AITactic.SHOPKEEPER = new AITactic("shopkeeper", "Shopkeeper", [
 new WaitUntilMapStatusPlan({ statusIndex: 'thief' }),
 new PreBuffPlan({ firstMoveStatus: 'last_used_move_slot' }),
 new AttackFoesPlan({ attackPattern: 2, positionPattern: 1, attackRange: 0, statusRange: 0, selfStatusRange: 4, abandonRangeOnHit: true }),
 new AvoidAlliesPlan(),
 new ExplorePlan(),
 new WaitPlan()
]);

// moon_dance.json: CultDancePlan ao redor de evo_moon_stone; sem item, cai para ataque normal.
AITactic.MOON_DANCE = new AITactic("moon_dance", "Moon Dance", [
 new CultDancePlan({ itemIndex: 'evo_moon_stone', statusIndex: 'last_targeted_by' }),
 new AttackFoesPlan({ attackPattern: 2, positionPattern: 1, attackRange: 0, statusRange: 0, selfStatusRange: 4, abandonRangeOnHit: true }),
 new FollowLeaderPlan(),
 new ExplorePlan(),
 new WaitPlan()
]);

// Aplica as flags canonicas (AIInfo.cs) a todas as tacticas predefinidas ja
// construidas. Aliases apontam para o mesmo objeto e sao processados uma vez.
(function aplicarFlagsCanonicas() {
 const mapa = window.TATICAS_AI_CANONICAS || {};
 const vistos = new Set();
 for (const tatica of Object.values(AITactic)) {
  if (!(tatica instanceof AITactic) || vistos.has(tatica)) continue;
  vistos.add(tatica);
  const canonica = mapa[tatica.id];
  if (!canonica) continue;
  tatica.flags = Number(canonica.flags) || 0;
  for (const plano of (tatica.planos || [])) {
   if (plano && plano.flags == null) plano.flags = tatica.flags;
  }
 }
})();

AITactic.POR_ID = {
 wander_normal: AITactic.WANDER_NORMAL,
 wander_normal_itemless: AITactic.WANDER_NORMAL_ITEMLESS,
 wander_dumb: AITactic.WANDER_DUMB,
 wander_dumb_itemless: AITactic.WANDER_DUMB_ITEMLESS,
 wander_smart: AITactic.WANDER_SMART,
 slow_wander: AITactic.SLOW_WANDER,
 patrol: AITactic.PATROL,
 slow_patrol: AITactic.SLOW_PATROL,
 fleeing: AITactic.FLEEING,
 fleeing_legendary: AITactic.FLEEING_LEGENDARY,
 super_flee_stairs: AITactic.SUPER_FLEE_STAIRS,
 lurker: AITactic.LURKER,
 stalker: AITactic.STALKER,
 loot_guard: AITactic.LOOT_GUARD,
 mission_target: AITactic.MISSION_TARGET,
 lead_boss: AITactic.LEAD_BOSS,
 boss: AITactic.BOSS,
 shuckle: AITactic.SHUCKLE,
 tit_for_tat: AITactic.TIT_FOR_TAT,
 shopkeeper: AITactic.SHOPKEEPER,
 moon_dance: AITactic.MOON_DANCE,
 wait_and_see: AITactic.WAIT_AND_SEE,
 turret: AITactic.TURRET,
 wait_attack: AITactic.WAIT_ATTACK,
 wait_only: AITactic.WAIT_ONLY,
 retreater: AITactic.RETREATER,
 retreater_itemless: AITactic.RETREATER_ITEMLESS,
 weird_tree: AITactic.WEIRD_TREE,
 item_finder: AITactic.ITEM_FINDER,
 thief: AITactic.THIEF,
 spam_attack: AITactic.SPAM_ATTACK,
 staged_boss: AITactic.STAGED_BOSS,
 led_by_leader: AITactic.STICK_TOGETHER,
 follow_leader: AITactic.STICK_TOGETHER,
 stick_together: AITactic.STICK_TOGETHER,
 go_after_foes: AITactic.GO_AFTER_FOES,
 avoid_trouble: AITactic.AVOID_TROUBLE,
 get_away: AITactic.GET_AWAY,
 split_up: AITactic.SPLIT_UP,
 wait_there: AITactic.WAIT_THERE
};

// Resolve a tatica a partir do id usado no PMDO/zone_spawns. Desconhecida -> null
AITactic.obter = function (id) {
 if (!id) return null;
 return AITactic.POR_ID[String(id).toLowerCase()] || null;
};
AITactic.obterPorId = AITactic.obter;

// Taticas atribuidas a aliados (troca em runtime). Ordem estavel para ciclagem.
AITactic.TATICAS_EQUIPE = [
 { id: "stick_together", nome: "Fiquem juntos", tatica: AITactic.STICK_TOGETHER },
 { id: "go_after_foes", nome: "Vao atras dos inimigos", tatica: AITactic.GO_AFTER_FOES },
 { id: "avoid_trouble", nome: "Evitem problemas", tatica: AITactic.AVOID_TROUBLE },
 { id: "get_away", nome: "Fujam", tatica: AITactic.GET_AWAY },
 { id: "split_up", nome: "Separar", tatica: AITactic.SPLIT_UP },
 { id: "wait_there", nome: "Esperem ai", tatica: AITactic.WAIT_THERE }
];
AITactic.obterTaticaEquipe = function (id) {
 const key = String(id || "").toLowerCase();
 return AITactic.TATICAS_EQUIPE.find(t => t.id === key) || AITactic.TATICAS_EQUIPE[0];
};
AITactic.ciclarTaticaEquipe = function (idAtual, delta) {
 const dir = Number(delta) >= 0 ? 1 : -1;
 const lista = AITactic.TATICAS_EQUIPE;
 let idx = lista.findIndex(t => t.id === String(idAtual || "").toLowerCase());
 if (idx < 0) idx = 0;
 idx = (idx + dir + lista.length) % lista.length;
 return lista[idx];
};

// =========================================================================
// MOTOR CENTRAL DE IA (POKEMON AI ENGINE)
// =========================================================================

// Equivalente do GetMatchup canonico (DSceneAction.cs:676-711): ate o roubo, o
// lojista pertence a Faction.Friend, entao Alignment.Friend e a IA nunca o vê
// como alvo. SetShopkeeperHostile (event_misc.lua:28-45) move o lojista para
// Faction.Foe ao ativar thief. O Kecleon da cidade e GroundChar: nao tem
// Faction, Alignment ou Tatica de batalha e nunca entra nas listas de combate.
function ehAlvoHostilParaIA(ator, alvo) {
  if (!alvo || alvo === ator) return false;
  if (alvo._lojistaCidade) return false;
  if (alvo._shopkeeper && !(window.shopSystem && window.shopSystem.thief)) return false;
  return true;
}

class PokemonAI {
 constructor(referenciaPlayer, isLider = false) {
 this.player = referenciaPlayer || window.player;
 this.isLider = isLider;
 console.log(" [IA PMD] Motor TÃ¡tico PMDO (Plans + Flanking BFS + 8 DireÃ§Ãµes) carregado.");
 }
  _mobilityFlagsDeTile(x, y) {
   try {
    const mapa = window.dungeon;
    if (!mapa) return 0;
    // BlockType canonico de Data/Terrain (R2 2.2 F2): 1 agua, 2 lava, 4 abismo.
    if (typeof window !== "undefined" && window.terreno
        && typeof window.terreno.blockTypeEm === "function") {
     const bt = window.terreno.blockTypeEm(x, y);
     if (bt === 1) return 2;
     if (bt === 2) return 4;
     if (bt === 4) return 8;
    }
    if (typeof mapa.obterMobilityTile === 'function') return Number(mapa.obterMobilityTile(x, y)) || 0;
    if (typeof mapa.obterTipoTerreno === 'function') {
     const t = String(mapa.obterTipoTerreno(x, y) || '').toLowerCase();
     if (t === 'water' || t === 'agua') return 2;
     if (t === 'lava') return 4;
     if (t === 'abyss' || t === 'void') return 8;
    }
    const tile = (typeof mapa.getTile === 'function') ? mapa.getTile(x, y) : null;
    if (tile) {
     const data = tile.terrainData || tile.data || tile;
     const bt = Number(data.blockType ?? data.BlockType ?? data.mobility ?? data.Mobility ?? 0);
     if (Number.isFinite(bt) && bt > 0) return bt;
    }
   } catch (_) {}
   return 0; // passable/floor default
  }

  tileBloqueadoPorRestricaoMobility(x, y, ator, plan) {
   try {
    if (!plan) return false;
    const restritos = Number(plan.restrictedMobilityTypes ?? plan.RestrictedMobilityTypes ?? 0) || 0;
    const restringePassavel = !!(plan.restrictMobilityPassable ?? plan.RestrictMobilityPassable);
    if (!restritos && !restringePassavel) return false;
    const mob = this._mobilityFlagsDeTile(x, y);
    if (restritos && (mob & restritos) !== 0) return true;
    if (restringePassavel && mob === 0) return true;
   } catch (_) {}
   return false;
  }

  tileBloqueadoPorArmadilhaRevelada(x, y) {
   try {
    const mapa = window.dungeon;
    const trap = mapa && typeof mapa.obterArmadilha === 'function' ? mapa.obterArmadilha(x, y) : null;
    if (trap && (trap.revelada || trap.visivel || trap.exposta)) return true;
   } catch (_) {}
   return false;
  }

  podePisarTileIA(x, y, ator, plan = null, opts = null) {
   try {
    const mapa = window.dungeon;
    if (!mapa || typeof mapa.verificarChaoCaminhavel !== 'function') return false;
    // GetPaths(..., respectPeers) do AIPlan.cs: quando false, so o terreno conta.
    const respeitarPersonagens = !(opts && opts.respectPeers === false);
    if (!mapa.verificarChaoCaminhavel(x, y, ator, !respeitarPersonagens)) return false;
    if (this.tileBloqueadoPorArmadilhaRevelada(x, y)) return false;
    // TrapAvoider canonico (AIPlan.cs BlockedByTrap): armadilhas nao reveladas
    // e terrenos perigosos bloqueiam o passo quando a tatica tem a flag.
    const flags = plan && plan.flags != null ? Number(plan.flags) : flagsCanonicasIA(ator);
    if (iaTemFlag(flags, (window.AIFlags || {}).TrapAvoider)) {
     const trap = typeof mapa.obterArmadilha === 'function' ? mapa.obterArmadilha(x, y) : null;
     if (trap && !trap.revelada && !trap.visivel && !trap.exposta) return false;
     const tipo = typeof mapa.obterTipoTerreno === 'function'
      ? String(mapa.obterTipoTerreno(x, y) || '').toLowerCase() : '';
     const elemento = String(ator && (ator.intrinsic || ator.tipo) || '').toLowerCase();
     if (tipo === 'lava' && elemento !== 'fire') return false;
     if (tipo === 'water_poison' && elemento !== 'poison' && elemento !== 'steel') return false;
    }
    if (this.tileBloqueadoPorRestricaoMobility(x, y, ator, plan)) return false;
    return true;
   } catch (_) { return false; }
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

 obterTilesAdjacentesLivres(alvo, atorAtual, plan = null, opts = null) {
 if (!alvo || !window.dungeon) return [];
 const livres = [];

 for (const dir of DIRECOES_PMD) {
 const tx = alvo.gridX + dir.x;
 const ty = alvo.gridY + dir.y;

  if (!this.podePisarTileIA(tx, ty, atorAtual, plan, opts)) continue;
  const respeitarPersonagens = !(opts && opts.respectPeers === false);
  const ocupante = respeitarPersonagens && window.dungeon.obterAtorEm ? window.dungeon.obterAtorEm(tx, ty, atorAtual) : null;
 if (!ocupante) {
 livres.push({ x: tx, y: ty, dist: this.distanciaEuclidianaSq(atorAtual.gridX, atorAtual.gridY, tx, ty) });
 }
 }

 return livres.sort((a, b) => a.dist - b.dist);
 }

 obterTilesDistanciaLivres(alvo, raio, atorAtual, plan = null, opts = null) {
 if (!alvo || !window.dungeon) return [];
 const livres = [];

 for (let dy = -raio; dy <= raio; dy++) {
 for (let dx = -raio; dx <= raio; dx++) {
 if (Math.max(Math.abs(dx), Math.abs(dy)) !== raio) continue;
 const tx = alvo.gridX + dx;
 const ty = alvo.gridY + dy;

  if (!this.podePisarTileIA(tx, ty, atorAtual, plan, opts)) continue;
  const respeitarPersonagens = !(opts && opts.respectPeers === false);
  const ocupante = respeitarPersonagens && window.dungeon.obterAtorEm ? window.dungeon.obterAtorEm(tx, ty, atorAtual) : null;
 if (!ocupante) {
 livres.push({ x: tx, y: ty, dist: this.distanciaEuclidianaSq(atorAtual.gridX, atorAtual.gridY, tx, ty) });
 }
 }
 }

 return livres.sort((a, b) => a.dist - b.dist);
 }

 buscarCaminhoBFS(origemX, origemY, alvosObjetivo, atorAtual, plan = null, opts = null) {
  if (!window.dungeon || !alvosObjetivo || alvosObjetivo.length === 0) return null;

  // GetPathsPermissive (AIPlan.cs): quando respectPeers=false, personagens nao
  // entram no grafo; so paredes/diagonais bloqueadas continuam valendo.
  const respeitarPersonagens = !(opts && opts.respectPeers === false);

  // Caminho em grid 8-vias (PMD): cada passo custa 1 turno, reto ou diagonal.
  // A* com heuristica Chebyshev e desempate euclidiano para trajetos mais diretos.
  const custoPasso = () => 1;

  const heuristicaMin = (x, y) => {
   let m = Infinity;
   for (let i = 0; i < alvosObjetivo.length; i++) {
    const t = alvosObjetivo[i];
    const d = Math.max(Math.abs(x - t.x), Math.abs(y - t.y));
    if (d < m) m = d;
    if (m === 0) return 0;
   }
   return m === Infinity ? 0 : m;
  };
  const heuristicaEuclMin = (x, y) => {
   let m = Infinity;
   for (let i = 0; i < alvosObjetivo.length; i++) {
    const t = alvosObjetivo[i];
    const dx = x - t.x, dy = y - t.y;
    const d = dx * dx + dy * dy;
    if (d < m) m = d;
    if (m === 0) return 0;
   }
   return m === Infinity ? 0 : m;
  };

  const heap = [];
  const heapPush = (no) => {
   heap.push(no);
   let i = heap.length - 1;
   while (i > 0) {
    const pai = (i - 1) >> 1;
    const a = heap[i], b = heap[pai];
    if (b.f < a.f || (b.f === a.f && (b.h < a.h || (b.h === a.h && b.he <= a.he)))) break;
    heap[pai] = a; heap[i] = b;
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
     if (esq < heap.length) {
      const e = heap[esq], m = heap[menor];
      if (e.f < m.f || (e.f === m.f && (e.h < m.h || (e.h === m.h && e.he < m.he)))) menor = esq;
     }
     if (dir < heap.length) {
      const d = heap[dir], m = heap[menor];
      if (d.f < m.f || (d.f === m.f && (d.h < m.h || (d.h === m.h && d.he < m.he)))) menor = dir;
     }
     if (menor === i) break;
     const tmp = heap[menor]; heap[menor] = heap[i]; heap[i] = tmp;
     i = menor;
    }
   }
   return topo;
  };

  const alvosSet = new Set(alvosObjetivo.map(t => `${t.x},${t.y}`));
  const chaveOrigem = `${origemX},${origemY}`;
  if (alvosSet.has(chaveOrigem)) return [];

  const h0 = heuristicaMin(origemX, origemY);
  const he0 = heuristicaEuclMin(origemX, origemY);
  const melhorCusto = new Map([[chaveOrigem, 0]]);
  const predecessor = new Map();
  heapPush({ x: origemX, y: origemY, g: 0, h: h0, he: he0, f: h0 });

  let chaveAlcancada = null;
  const maxIter = 1500;
  let iter = 0;

  while (heap.length > 0 && iter < maxIter) {
   iter++;
   const atual = heapPop();
   if (!atual) break;
   const chaveAtual = `${atual.x},${atual.y}`;
   const gAtual = melhorCusto.get(chaveAtual);
   if (gAtual !== undefined && atual.g > gAtual) continue;

   if (alvosSet.has(chaveAtual)) {
    chaveAlcancada = chaveAtual;
    break;
   }

   for (const dir of DIRECOES_PMD) {
    const nx = atual.x + dir.x;
    const ny = atual.y + dir.y;
    const chave = `${nx},${ny}`;
    const novoG = atual.g + custoPasso(dir.x, dir.y);

    if (novoG >= (melhorCusto.get(chave) ?? Infinity)) continue;
    if (!window.dungeon.isChao(nx, ny)) continue;
    if (respeitarPersonagens && window.player && nx === window.player.gridX && ny === window.player.gridY) continue;

    if (respeitarPersonagens) {
     const ocupante = window.dungeon.obterAtorEm ? window.dungeon.obterAtorEm(nx, ny, atorAtual) : null;
     if (ocupante && !ocupante.estaMorrendo) continue;
    }

    if (dir.x !== 0 && dir.y !== 0) {
     const parede1 = !window.dungeon.isChao(atual.x + dir.x, atual.y);
     const parede2 = !window.dungeon.isChao(atual.x, atual.y + dir.y);
     if (parede1 && parede2) continue;
    }

    const h = heuristicaMin(nx, ny);
    const he = heuristicaEuclMin(nx, ny);
    melhorCusto.set(chave, novoG);
    predecessor.set(chave, { de: chaveAtual, passo: { x: nx, y: ny, dx: dir.x, dy: dir.y } });
    heapPush({ x: nx, y: ny, g: novoG, h, he, f: novoG + h });
   }
  }

  if (!chaveAlcancada) return null;

  const caminho = [];
  let cur = chaveAlcancada;
  while (cur && cur !== chaveOrigem) {
   const passo = predecessor.get(cur);
   if (!passo) break;
   caminho.unshift(passo.passo);
   cur = passo.de;
  }
  return caminho;
 }


 calcularProximoPasso(ator, alvo, positionPattern = 1, plan = null, opts = null) {
 if (!ator || !alvo || !window.dungeon) return null;

 const dist = this.distanciaChebyshev(ator.gridX, ator.gridY, alvo.gridX, alvo.gridY);
 if (dist <= 1) return null;

 // Anel 1: 8 casas adjacentes ao redor do alvo
 const alvosAdjacentes = this.obterTilesAdjacentesLivres(alvo, ator, plan, opts);
 if (alvosAdjacentes.length > 0) {
 const caminho = this.buscarCaminhoBFS(ator.gridX, ator.gridY, alvosAdjacentes, ator, plan, opts);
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
 const anel2 = this.obterTilesDistanciaLivres(alvo, 2, ator, plan, opts);
 if (anel2.length > 0) {
 const caminho2 = this.buscarCaminhoBFS(ator.gridX, ator.gridY, anel2, ator, plan, opts);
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
 const anel3 = this.obterTilesDistanciaLivres(alvo, 3, ator, plan, opts);
 if (anel3.length > 0) {
 const caminho3 = this.buscarCaminhoBFS(ator.gridX, ator.gridY, anel3, ator, plan, opts);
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

  if (!this.podePisarTileIA(px, py, ator, plan, opts)) continue;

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
  melhorDirecao = candidatas[Math.floor(Math.random() * candidatas.length)];
 }

 // Fase 2: Se encurralado por aliados na frente, permite desvio lateral/contorno
 // (escolhe entre as casas mais prÃ³ximas em euclidiana, sorteando empates para nÃ£o enviesar)
 if (!melhorDirecao) {
 let menorEuclidGeral = Infinity;
 let candidatasFase2 = [];
 for (const dir of embaralharDirecoes(DIRECOES_PMD)) {
 const px = ator.gridX + dir.x;
 const py = ator.gridY + dir.y;

  if (!this.podePisarTileIA(px, py, ator, plan, opts)) continue;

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

 obterPassoVadiagem(ator, plan = null) {
 if (!ator || !window.dungeon) return null;

 const dirAtual = DIRECOES_PMD[ator.linha] || DIRECOES_PMD[0];
 const frenteX = ator.gridX + dirAtual.x;
 const frenteY = ator.gridY + dirAtual.y;
  // Priorizar andar para a escada se ela estiver perto
  const escadaPos = window.escadaGrid;
  if (escadaPos) {
    const dxEscada = escadaPos.x - ator.gridX;
    const dyEscada = escadaPos.y - ator.gridY;
    const distEscada = Math.max(Math.abs(dxEscada), Math.abs(dyEscada));
    // Se a escada estiver a 2 ou 3 tiles de distancia, tentar caminhar nessa direcao
    if (distEscada > 0 && distEscada <= 3) {
      // Verificar se tem livre na direcao da escada
      const dirEscada = DIRECOES_PMD.find(d => d.x === Math.sign(dxEscada) || d.x === 0) || DIRECOES_PMD[0];
      const testeX = ator.gridX + dirEscada.x;
      const testeY = ator.gridY + dirEscada.y;
      if (this.podePisarTileIA(testeX, testeY, ator, plan)) {
        return { x: testeX, y: testeY, dx: dirEscada.x, dy: dirEscada.y };
      }
    }
  }
if (Math.random() < 0.65 && this.podePisarTileIA(frenteX, frenteY, ator, plan)) {
 return { x: frenteX, y: frenteY, dx: dirAtual.x, dy: dirAtual.y };
 }

 const direcoesLivres = DIRECOES_PMD.filter(d => {
 const sx = ator.gridX + d.x;
 const sy = ator.gridY + d.y;
 return this.podePisarTileIA(sx, sy, ator, plan);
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


 obterAlvosAceitaveis(ator) {
  const lider = window.player || this.player;
  const ehFoe = this._ehFoe(ator);
  const flags = flagsCanonicasIA(ator);
  const F = window.AIFlags || {};
  const canibal = iaTemFlag(flags, F.Cannibal);
  const candidatos = ehFoe
   ? [lider, ...(Array.isArray(window.listaAliados) ? window.listaAliados : []),
      ...(canibal && Array.isArray(window.listaInimigos) ? window.listaInimigos : [])]
   : (Array.isArray(window.listaInimigos) ? window.listaInimigos : []);
  const vivos = [];
  for (const c of candidatos) {
   if (!c || c === ator || c.estaMorrendo) continue;
   // GetMatchup canonico: lojista pacifico e Faction.Friend (nao e alvo); o da cidade e GroundChar.
   // vende itens e so reage quando shopSystem.thief e ativado. Mesmo padrao
   // de controles.js, turnos.js e entidades.js:receberDano.
   if (!ehAlvoHostilParaIA(ator, c)) continue;
   // TeamPartner canonico: nao atacar companheiros da propria faccao; Cannibal
   // e a excecao explicita que os torna alvos.
   if (!canibal && iaTemFlag(flags, F.TeamPartner)
       && Array.isArray(window.listaInimigos) && window.listaInimigos.includes(c)) continue;
   // PlayerSense canonico (playerSensibleToAttack): ignora alvo passivo que
   // ainda nao atacou ninguem e alvo dormindo/congelado com mais de um turno.
   if (iaTemFlag(flags, F.PlayerSense)) {
    const taticaAlvo = String(c.taticaId || (c.tatica && c.tatica.id) || '').toLowerCase();
    const marcouAlvo = !!(c.volateis && c.volateis.last_targeted_by);
    if (taticaAlvo === 'weird_tree' && !marcouAlvo) continue;
    const statusAlvo = String(c.statusAtual || '').toLowerCase();
    if (statusAlvo === 'sleep' || statusAlvo === 'freeze') {
     const vol = (c.volateis && (c.volateis[statusAlvo] || c.volateis[statusAlvo + 'Counter'])) || null;
     const contador = vol ? Number(vol._contador ?? vol.contador ?? vol.Counter ?? 0) : 0;
     if (contador > 1) continue;
    }
   }
   if (ehFoe) {
    if (c === lider && (Number(window.heroiHP) <= 0)) continue;
    const oculto = c.statusAtual && window.STATUS_PMDO && window.STATUS_PMDO[c.statusAtual] && window.STATUS_PMDO[c.statusAtual].oculto;
    if (oculto) continue;
   }
   if (typeof _mesmaSala === 'function' && !_mesmaSala(ator, c)) continue;
   vivos.push(c);
  }
  return vivos;
 }

 _ehFoe(ator) {
  return Array.isArray(window.listaInimigos) && window.listaInimigos.includes(ator);
 }

 // Shopkeeper pacifico (loja ativa, sem roubo) nao e alvo hostil para a IA.
 // Mesmo criterio de controles.js, turnos.js e entidades.js:receberDano.
 _ehAlvoHostil(ator) {
  if (!this._ehFoe(ator)) return false;
  return !(ator._shopkeeper && window.shopSystem && !window.shopSystem.thief);
 }

 escolherAlvoFoe(ator) {
  const alvos = this.obterAlvosAceitaveis(ator);
  if (!alvos.length) return null;
  const lider = window.player || this.player;
  const ehAliado = Array.isArray(window.listaAliados) && window.listaAliados.includes(ator);
  const alvoLider = (typeof window !== 'undefined') ? window.alvoMiraAtual : null;
  const scored = [];
  for (const alvo of alvos) {
   const dist = this.distanciaChebyshev(ator.gridX, ator.gridY, alvo.gridX, alvo.gridY);
   let atacavel = 0;
   let valor = 0;
   let potencial = 0;
   try {
    if (typeof window !== 'undefined' && window.AIChoiceEngine) {
     const tatica = ator.tatica || AITactic.obter(ator.taticaId) || AITactic.WANDER_NORMAL;
     const plano = (tatica && Array.isArray(tatica.planos)) ? tatica.planos.find(p => p && p.attackPattern !== undefined) : null;
     const pattern = plano ? Number(plano.attackPattern) : 2;
     const ranges = { attackRange: plano ? (Number(plano.attackRange) || 0) : 0, statusRange: plano ? (Number(plano.statusRange) || 0) : 0, selfStatusRange: plano ? (Number(plano.selfStatusRange) || 0) : 0 };
     const abandon = !!(plano && plano.abandonRangeOnHit && ator.foiAlvejado);
     const choice = window.AIChoiceEngine.escolher(pattern, ator, alvo, ranges, abandon);
     if (choice && choice.skillId !== null && choice.skillId !== undefined) {
      atacavel = 1;
      valor = Number(choice.valor) || 0;
     }
     if (!atacavel) {
      if (window.AIChoiceEngine.hasOffensivePotential && window.AIChoiceEngine.hasOffensivePotential(ator, alvo)) potencial = 1;
      else if (window.AIChoiceEngine.canAttackTarget && window.AIChoiceEngine.canAttackTarget(ator, alvo)) potencial = 1;
     }
    }
   } catch (_) { }
   let coord = 0;
   if (ehAliado) {
    // Coordenacao: prioriza foco do lider e fogo concentrado da equipe.
    if (alvoLider && alvo === alvoLider) coord += 120;
    const aliados = Array.isArray(window.listaAliados) ? window.listaAliados : [];
    for (const outro of aliados) {
     if (!outro || outro === ator || outro.estaMorrendo) continue;
     if (outro.ultimoAlvoIA === alvo) coord += 35;
    }
    if (lider && !lider.estaMorrendo) {
     const distLider = this.distanciaChebyshev(lider.gridX, lider.gridY, alvo.gridX, alvo.gridY);
     if (distLider <= 1) coord += 40;
     else if (distLider <= 3) coord += 15;
    }
    if (ator.ultimoAlvoIA && ator.ultimoAlvoIA === alvo && !alvo.estaMorrendo) coord += 20;
   }
   let efetividade = 1;
   try {
    for (const id of (Array.isArray(ator.equipadas) ? ator.equipadas : [])) {
     const ficha = window.AIChoiceEngine._ficha(id);
     if (!ficha) continue;
     efetividade = Math.max(efetividade, window.AIChoiceEngine.efetividade(ficha, alvo));
    }
   } catch (_) { }
   const hpFrac = (typeof alvo.obterVidaMaxima === 'function' && alvo.hpAtual !== undefined)
    ? (Math.max(0, alvo.hpAtual) / Math.max(1, alvo.obterVidaMaxima())) : 1;
   const contextoIq = {
    ator, alvo, hpFrac, efetividade,
    expYield: Number(alvo.expYield) || 0, criterios: []
   };
   if (window.iqSkillsHooks && typeof window.iqSkillsHooks.aplicar === 'function') {
    window.iqSkillsHooks.aplicar('pontuarAlvo', ator, contextoIq);
   }
   scored.push({ alvo, dist, atacavel, valor, potencial, coord, hpFrac, criterios: contextoIq.criterios });
  }
  scored.sort((a, b) => {
   if (b.atacavel !== a.atacavel) return b.atacavel - a.atacavel;
   if (a.atacavel && b.valor !== a.valor) return b.valor - a.valor;
   // IQ Skills so trocam a ordem quando o criterio classico esta desbloqueado.
   for (const chave of ['menorHp', 'tipoFraco', 'maisExp']) {
    const va = a.criterios.find(c => c.chave === chave);
    const vb = b.criterios.find(c => c.chave === chave);
    if (va && vb && vb.valor !== va.valor) return vb.valor - va.valor;
   }
   if (b.coord !== a.coord) return b.coord - a.coord;
   if (b.potencial !== a.potencial) return b.potencial - a.potencial;
   if (a.dist !== b.dist) return a.dist - b.dist;
   return a.hpFrac - b.hpFrac;
  });
  let alvoEscolhido = scored[0].alvo;
  // bodyguard: um companheiro adjacente e com HP baixo intercepta o ataque.
  if (typeof window !== 'undefined' && window.iqSkillsHooks
   && typeof window.iqSkillsHooks.aplicar === 'function' && Array.isArray(window.listaAliados)) {
   const ctxGuarda = { alvo: alvoEscolhido, alvos };
   for (const guarda of window.listaAliados) {
    if (!guarda || guarda === alvoEscolhido || guarda.estaMorrendo) continue;
    window.iqSkillsHooks.aplicar('redirecionarAlvo', guarda, ctxGuarda);
   }
   alvoEscolhido = ctxGuarda.alvo;
  }
  return alvoEscolhido;
 }

 _aplicarAcaoIA(ator, acao) {
  if (!ator || !acao) return;
  if (acao.tipo === "ITEM") {
   ator.ultimaAcaoIA = "ITEM";
   ator.ultimaSkillIA = null;
   ator.ultimoAlvoIA = acao.alvo || ator.ultimoAlvoIA || null;
   ator.ultimaPosicaoDesejadaIA = null;
   return;
  }
  if (acao.tipo === "ATTACK") {
   ator.ultimaSkillIA = (acao.skillId !== undefined && acao.skillId !== null) ? acao.skillId : null;
   ator.ultimaAcaoIA = "ATTACK";
   ator.ultimoAlvoIA = acao.alvo || null;
   const dir = acao.direcao || (acao.alvo ? { dx: acao.alvo.gridX - ator.gridX, dy: acao.alvo.gridY - ator.gridY } : { dx: 0, dy: 0 });
   ator.ultimaDirecaoIA = { dx: Number(dir.dx) || 0, dy: Number(dir.dy) || 0 };
   ator.ultimaPosicaoDesejadaIA = acao.posicaoDesejada || null;
   if (dir && (dir.dx || dir.dy)) ator.atualizarDirecaoOlhar(dir.dx, dir.dy);
   return;
  }
  if (acao.tipo === "MOVE") {
   ator.ultimaAcaoIA = "MOVE";
   ator.ultimaSkillIA = null;
   ator.ultimoAlvoIA = acao.alvo || ator.ultimoAlvoIA || null;
   ator.ultimaPosicaoDesejadaIA = acao.posicaoDesejada || (acao.x !== undefined && acao.y !== undefined ? { x: acao.x, y: acao.y } : null);
   if (ator.contaVinculo || ator.acumulaBiding || (window.statusEngine && typeof window.statusEngine.naoPodeAndar === 'function' ? window.statusEngine.naoPodeAndar(ator) : (window.statusEngine && typeof window.statusEngine.ehCharge === 'function' && window.statusEngine.ehCharge(ator)))) return;
   ator.atualizarDirecaoOlhar(acao.dx, acao.dy);
   let dxPasso = Math.sign(acao.x - ator.gridX);
   let dyPasso = Math.sign(acao.y - ator.gridY);
   if (window.statusEngine && typeof window.statusEngine.embaralharPasso === 'function') {
    const passo = window.statusEngine.embaralharPasso(ator, dxPasso, dyPasso);
    dxPasso = passo.dx; dyPasso = passo.dy;
   }
   ator.atualizarDirecaoOlhar(dxPasso, dyPasso);
   ator.definirDestinoGrid(ator.gridX + dxPasso, ator.gridY + dyPasso);
   return;
  }
  ator.ultimaAcaoIA = "WAIT";
  ator.ultimaSkillIA = null;
  ator.ultimaPosicaoDesejadaIA = null;
 }

 processarIAInimigo(inimigo) {
  if (!inimigo || inimigo.estaMorrendo) return;
  // Dummy de teste (Sprite Substitute, "vida infinita"): permanece parado e
  // executa o Restore (id 105) todo turno com PP infinito. Usado para auditoria
  // de skills (VFX/dano/efetividade) sem precisar reiniciar a batalha.
  if (inimigo.dummyRestoreInfinito) {
   // Restore (id 105) executado pelo motor normal (VFX/eficacia canonica)
   const motor = window.skillLogicEngine || window.skillLogic;
   if (motor && typeof motor.calcularEExecutarAtaque === 'function') {
    motor.calcularEExecutarAtaque(105, inimigo, inimigo);
   }
   return;
  }
  const alvo = this.escolherAlvoFoe(inimigo);
  inimigo.ultimoAlvoIA = alvo || null;

  // Resolve a tatica do monstro: WANDER_SMART usa SmartAttack (pattern 4)
  // para escolher a melhor skill por valor em vez de ataque basico.
  // WANDER_NORMAL usa ataque aleatorio, WANDER_DUMB usa ataque basico com peso x2.
  const tatica = inimigo.tatica || AITactic.WANDER_SMART;
  const acao = tatica.processarTurno(inimigo, alvo, this);
  this._aplicarAcaoIA(inimigo, acao);
 }



 _temStatusContraMiniCounter(ator) {
  if (!ator) return false;
  const st = String(ator.statusAtual || '').toLowerCase();
  if (st === 'mini_counter') return true;
  return !!(ator.volateis && (ator.volateis.mini_counter || ((Number(ator.volateis.mini_counterCounter) || 0) > 0)));
 }

 _hpFracao(ator) {
  if (!ator) return 1;
  const atual = (typeof ator._hpAtualDe === 'function') ? ator._hpAtualDe(ator) : (Number(ator.hpAtual) || Number(window.heroiHP) || 0);
  const max = (typeof ator.obterVidaMaxima === 'function') ? ator.obterVidaMaxima() : Math.max(1, Number(ator.hpMaximo) || Number(ator.vidaMaximaBase) || 1);
  return Math.max(0, atual) / Math.max(1, max);
 }

 _aliadosVivos() {
  return Array.isArray(window.listaAliados) ? window.listaAliados.filter(a => a && !a.estaMorrendo) : [];
 }

 _temAlvoNaLinhaArremesso(aliado) {
  if (!aliado) return false;
  let dx = 0, dy = 1;
  if (typeof aliado.obterVetorFrente === 'function') {
   const v = aliado.obterVetorFrente() || {};
   dx = Math.sign(v.x || 0); dy = Math.sign(v.y || 0);
  } else if (typeof aliado.vetorDoOlhar === 'function') {
   const v = aliado.vetorDoOlhar() || {};
   dx = Math.sign(v.dx || v.x || 0); dy = Math.sign(v.dy || v.y || 0);
  } else {
   dx = Math.sign(aliado.dirX || 0); dy = Math.sign(aliado.dirY || 0);
  }
  if (dx === 0 && dy === 0) dy = 1;
  const alcanceMax = 10;
  for (let i = 1; i <= alcanceMax; i++) {
   const gx = (aliado.gridX || 0) + dx * i;
   const gy = (aliado.gridY || 0) + dy * i;
   if (window.dungeon && typeof window.dungeon.isChao === 'function' && !window.dungeon.isChao(gx, gy)) return false;
   let ator = null;
   if (window.dungeon && typeof window.dungeon.obterAtorEm === 'function') ator = window.dungeon.obterAtorEm(gx, gy);
   if (!ator && Array.isArray(window.listaInimigos)) ator = window.listaInimigos.find(e => e && !e.estaMorrendo && e.gridX === gx && e.gridY === gy) || null;
   if (!ator && Array.isArray(window.listaAliados)) ator = window.listaAliados.find(e => e && e !== aliado && !e.estaMorrendo && e.gridX === gx && e.gridY === gy) || null;
   if (!ator && window.player && !window.player.estaMorrendo && window.player.gridX === gx && window.player.gridY === gy) ator = window.player;
   if (ator) {
    if (ator === aliado) continue;
    const ehFoe = this._ehAlvoHostil(ator);
    return ehFoe; // anti-desperdicio: so arremessa se o primeiro atingido for inimigo hostil
   }
  }
  return false;
 }

 _tentarUsarItemTatico(aliado, lider, foe) {
  if (!aliado || aliado.estaMorrendo) return null;
  // ItemMaster canonico (SingleCharEvent.cs): sem a flag o ator nao usa item
  // tatico por iniciativa propria.
  if (!iaTemFlag(flagsCanonicasIA(aliado), (window.AIFlags || {}).ItemMaster)) return null;
  if (!window.itensChaoManager || typeof window.itensChaoManager.usarItemEquipado !== 'function') return null;
  // PMDO: aliados usam apenas o item equipado/segurado por eles (nao a bolsa da equipe).
  const itemId = String(aliado.equipadoItem || '');
  if (!itemId) return null;

  // Orbs nao entram na classificacao canonica de uso/arremesso (AIPlan.cs).
  // O comportamento tatico de orb_rebound aprovado no motor e preservado.
  if (itemId === 'orb_rebound') {
   const taticaId = String(aliado.taticaId || (aliado.tatica && aliado.tatica.id) || 'stick_together').toLowerCase();
   const cauteloso = taticaId === 'avoid_trouble' || taticaId === 'get_away' || taticaId === 'wait_there';
   const hpAliado = this._hpFracao(aliado);
   const inimigos = this._inimigosVivos();
   let inimigosProximos = 0;
   for (const e of inimigos) {
    const dA = this.distanciaChebyshev(aliado.gridX, aliado.gridY, e.gridX, e.gridY);
    const dL = lider ? this.distanciaChebyshev(lider.gridX, lider.gridY, e.gridX, e.gridY) : 99;
    if (dA <= 2 || dL <= 3) inimigosProximos++;
   }
   const protegidoAliado = this._temStatusContraMiniCounter(aliado);
   const protegidoLider = this._temStatusContraMiniCounter(lider);
   const semProtecaoUtil = !protegidoAliado || (lider && !protegidoLider && this.distanciaChebyshev(aliado.gridX, aliado.gridY, lider.gridX, lider.gridY) <= 5);
   // Anti-desperdicio: usa o orbe equipado apenas com pressao real e sem protecao suficiente.
   const valeOrb = semProtecaoUtil && (inimigosProximos >= 2 || (inimigosProximos >= 1 && (hpAliado <= 0.6 || (lider && this._hpFracao(lider) <= 0.6) || cauteloso)));
   if (valeOrb) {
    const ok = window.itensChaoManager.usarItemEquipado(aliado, itemId);
    if (ok) return { tipo: 'ITEM', itemId: itemId };
   }
   return null;
  }

  const C = window.AIItensCanonicos;
  if (!C || typeof C.classificar !== 'function' || !C.classificar(itemId)) return null;

  // Uso em si: somente itens sem efeito negativo/ofensivo (o valor do canone
  // descartaria um efeito que prejudica o proprio usuario).
  const negativo = C.ehDebuff(itemId) || C.ehOfensivo(itemId);
  if (!negativo && C.podeUsar(itemId)) {
   for (const efeito of C.efeitosDeUso(itemId)) {
    if (!this._itemUsoVale(aliado, efeito)) continue;
    const ok = window.itensChaoManager.usarItemEquipado(aliado, itemId, { modo: 'usar' });
    if (ok) return { tipo: 'ITEM', itemId: itemId };
    break;
   }
  }

  // Wands uteis: UseAction ProjectileAction, usadas na direcao do inimigo.
  if (C.ehWandUtil(itemId)) {
   const alvoLinha = this._inimigoNaLinha(aliado, 8);
   if (alvoLinha) {
    this._virarPara(aliado, alvoLinha.dx, alvoLinha.dy);
    const ok = window.itensChaoManager.usarItemEquipado(aliado, itemId, { modo: 'usar' });
    if (ok) return { tipo: 'ITEM', itemId: itemId, alvo: alvoLinha.alvo };
   }
   return null;
  }

  // Arremesso canonico (Berry/Seed/Ammo) em inimigo na linha.
  if (C.ehArremessoUtil(itemId)) {
   const alvoLinha = this._inimigoNaLinha(aliado, 8);
   if (alvoLinha) {
    this._virarPara(aliado, alvoLinha.dx, alvoLinha.dy);
    const ok = window.itensChaoManager.usarItemEquipado(aliado, itemId, { modo: 'arremessar' });
    if (ok) return { tipo: 'ITEM', itemId: itemId, alvo: alvoLinha.alvo };
   }
  }
  return null;
 }

 // Valor de uso do item em si, aproximando GetActionDirValue do AIPlan.cs.
 _itemUsoVale(aliado, efeito) {
  if (!aliado) return false;
  if (efeito === 'cura_status') return !!aliado.statusAtual;
  if (efeito === 'cura_hp') return this._hpFracao(aliado) <= 0.7;
  if (efeito === 'cura_pp') return this._ppFracao(aliado) <= 0.25;
  if (efeito === 'comida') return this._fomeDe(aliado) <= 30;
  if (efeito === 'buff') return this._inimigosVivos().length > 0;
  return false;
 }

 _ppFracao(ator) {
  const slots = Array.isArray(ator && ator.skillsEquipadas) ? ator.skillsEquipadas
   : (Array.isArray(ator && ator.moves) ? ator.moves : []);
  let atual = 0, maximo = 0;
  for (const s of slots) {
   if (!s) continue;
   atual += Number(s.ppAtual != null ? s.ppAtual : s.charges) || 0;
   maximo += Number(s.ppMax != null ? s.ppMax : s.baseCharges) || 0;
  }
  if (maximo <= 0) return 1;
  return atual / maximo;
 }

 _fomeDe(ator) {
  const v = Number(ator && ator.belly != null ? ator.belly : ator && ator.barriga);
  return Number.isFinite(v) ? v : 100;
 }

 _inimigosVivos() {
  return Array.isArray(window.listaInimigos)
   ? window.listaInimigos.filter(e => e && !e.estaMorrendo && this._ehAlvoHostil(e)) : [];
 }

 _virarPara(ator, dx, dy) {
  if (!ator) return;
  const sx = Math.sign(Number(dx) || 0), sy = Math.sign(Number(dy) || 0);
  if ((sx || sy) && typeof ator.atualizarDirecaoOlhar === 'function') ator.atualizarDirecaoOlhar(sx, sy);
 }

 // Inimigo mais proximo em linha reta (8 direcoes); a linha para em parede/ator.
 _inimigoNaLinha(aliado, alcanceMax) {
  if (!aliado) return null;
  const alcance = Math.max(1, Number(alcanceMax) || 8);
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  let melhor = null;
  for (const [dx, dy] of dirs) {
   for (let i = 1; i <= alcance; i++) {
    const x = (aliado.gridX || 0) + dx * i;
    const y = (aliado.gridY || 0) + dy * i;
    if (window.dungeon && typeof window.dungeon.isChao === 'function' && !window.dungeon.isChao(x, y)) break;
    let ator = null;
    if (window.dungeon && typeof window.dungeon.obterAtorEm === 'function') {
     try { ator = window.dungeon.obterAtorEm(x, y); } catch (_) { ator = null; }
    }
    if (!ator) ator = this._inimigosVivos().find(e => e.gridX === x && e.gridY === y) || null;
    if (!ator) {
     const aliados = Array.isArray(window.listaAliados) ? window.listaAliados : [];
     ator = aliados.find(e => e && e !== aliado && !e.estaMorrendo && e.gridX === x && e.gridY === y) || null;
    }
    if (!ator && window.player && window.player !== aliado && !window.player.estaMorrendo
     && window.player.gridX === x && window.player.gridY === y) ator = window.player;
    if (!ator || ator === aliado) continue;
    if (this._ehAlvoHostil(ator)) {
     if (!melhor || i < melhor.d) melhor = { alvo: ator, dx, dy, d: i };
    }
    break;
   }
  }
  return melhor;
 }


 processarIAAliado(aliado) {
  if (!aliado || aliado.estaMorrendo) return;
  // OccupiedwithAction: um Walk em andamento nao pode ser reiniciado.
  if (aliado.estaAndando || aliado.movendo) return;
  const lider = window.player || this.player;
  if (!lider || window.heroiHP <= 0) return;
  aliado.ultimaAcaoIA = null;
  aliado.ultimaSkillIA = null;
  aliado.ultimoItemIA = null;
  const tatica = AITactic.obter(aliado.taticaId) || aliado.tatica || AITactic.STICK_TOGETHER;
  aliado.tatica = tatica; // mantem objeto sincronizado com taticaId (troca em runtime)
  const foe = this.escolherAlvoFoe(aliado);
  aliado.ultimoAlvoIA = foe || null;

  // Uso tatico de itens/orbes pela IA (consome turno ao usar com sucesso).
  const itemAcao = this._tentarUsarItemTatico(aliado, lider, foe);
  if (itemAcao) {
   aliado.ultimoItemIA = itemAcao.itemId || null;
   this._aplicarAcaoIA(aliado, itemAcao);
   return;
  }

  const extra = { lider, foe };
  // RogueEssence DSceneZone.cs:1014 (OrganizeAIMovement) ja puxou para a
  // frente da fila quem ocupava o tile do proximo passo. Esta e a fase de
  // acao (preThink=false). Reavaliar com preThink=true e desistir da fila
  // para procurar rota alternativa seria exatamente o comportamento que o
  // canonico evita ao reordenar os turnos antes do ProcessAI.
  const acao = tatica.processarTurno(aliado, foe, this, extra);
  this._aplicarAcaoIA(aliado, acao);
 }
}

window.AttackFoesPlan = AttackFoesPlan;
window.PrepareWithLeaderPlan = PrepareWithLeaderPlan;
window.FollowLeaderPlan = FollowLeaderPlan;
window.AvoidPlan = AvoidPlan;
window.AvoidFoesPlan = AvoidFoesPlan;
window.AvoidAllPlan = AvoidAllPlan;
window.AvoidFoesCornerPlan = AvoidFoesCornerPlan;
window.AvoidAlliesPlan = AvoidAlliesPlan;
window.ExplorePlan = ExplorePlan;
window.WaitPlan = WaitPlan;
window.WaitPeriodPlan = WaitPeriodPlan;
window.StayInRangePlan = StayInRangePlan;
window.PreparePlan = PreparePlan;
window.PreBuffPlan = PreBuffPlan;
window.LeadSkillPlan = LeadSkillPlan;
window.StalkerPlan = StalkerPlan;
window.FleeStairsPlan = FleeStairsPlan;
window.WaitUntilMapStatusPlan = WaitUntilMapStatusPlan;
window.CultDancePlan = CultDancePlan;
window.ExploreIfSeenPlan = ExploreIfSeenPlan;
window.WaitUntilAttackedPlan = WaitUntilAttackedPlan;
window.SpamAttackPlan = SpamAttackPlan;
window.BossPlan = BossPlan;
window.RetreaterPlan = RetreaterPlan;
window.FindItemPlan = FindItemPlan;
window.ThiefPlan = ThiefPlan;
window.AITactic = AITactic;
window.PokemonAI = PokemonAI;
window.ehAlvoHostilParaIA = ehAlvoHostilParaIA;

// --- Troca de tatica em runtime por aliado (Ponto 4) ---
(function registrarControleTaticaAliado() {
 if (typeof window === 'undefined') return;
 window.indiceAliadoTaticaSelecionado = 0;
 window._aliadosVivosTatica = function () {
  return Array.isArray(window.listaAliados) ? window.listaAliados.filter(a => a && !a.estaMorrendo) : [];
 };
 window._obterAliadoTaticaAlvo = function () {
  const vivos = window._aliadosVivosTatica();
  if (!vivos.length) return null;
  let idx = Number(window.indiceAliadoTaticaSelecionado) || 0;
  if (idx < 0) idx = 0;
  if (idx >= vivos.length) idx = vivos.length - 1;
  window.indiceAliadoTaticaSelecionado = idx;
  return vivos[idx];
 };
 window._nomeTaticaAliado = function (aliado) {
  const id = aliado && (aliado.taticaId || (aliado.tatica && aliado.tatica.id)) || 'stick_together';
  const info = (window.AITactic && typeof window.AITactic.obterTaticaEquipe === 'function')
   ? window.AITactic.obterTaticaEquipe(id)
   : null;
  return info ? info.nome : String(id);
 };
 window.selecionarProximoAliadoTatica = function () {
  const vivos = window._aliadosVivosTatica();
  if (!vivos.length) {
   window.hud?.enviarMensagemLog(' Nenhum aliado na equipe para selecionar tatica.');
   return null;
  }
  window.indiceAliadoTaticaSelecionado = ((Number(window.indiceAliadoTaticaSelecionado) || 0) + 1) % vivos.length;
  const alvo = vivos[window.indiceAliadoTaticaSelecionado];
  window.hud?.enviarMensagemLog(` Tatica alvo: <b>${alvo.nome}</b> [${window._nomeTaticaAliado(alvo)}] (T: proximo aliado, Y: trocar tatica)`);
  return alvo;
 };
 window.ciclarTaticaAliado = function (delta) {
  const vivos = window._aliadosVivosTatica();
  if (!vivos.length) {
   window.hud?.enviarMensagemLog(' Nenhum aliado na equipe para trocar tatica.');
   return null;
  }
  let idx = Number(window.indiceAliadoTaticaSelecionado) || 0;
  if (idx < 0 || idx >= vivos.length) idx = 0;
  window.indiceAliadoTaticaSelecionado = idx;
  const alvo = vivos[idx];
  const idAtual = alvo.taticaId || (alvo.tatica && alvo.tatica.id) || 'stick_together';
  const prox = (window.AITactic && typeof window.AITactic.ciclarTaticaEquipe === 'function')
   ? window.AITactic.ciclarTaticaEquipe(idAtual, delta)
   : null;
  if (!prox) return null;
  alvo.taticaId = prox.id;
  alvo.tatica = prox.tatica || (window.AITactic && window.AITactic.obter ? window.AITactic.obter(prox.id) : alvo.tatica);
  alvo.ultimaAcaoIA = null;
  window.hud?.enviarMensagemLog(` Tatica de <b>${alvo.nome}</b>: <b>${prox.nome}</b>`);
  return prox;
 };
 window.definirTaticaAliado = function (alvoRef, taticaId) {
  const vivos = window._aliadosVivosTatica();
  let alvo = null;
  if (typeof alvoRef === 'number') alvo = vivos[alvoRef] || null;
  else if (typeof alvoRef === 'string') alvo = vivos.find(a => String(a.nome || '').toLowerCase() === alvoRef.toLowerCase()) || null;
  else alvo = alvoRef || window._obterAliadoTaticaAlvo();
  if (!alvo || alvo.estaMorrendo) return false;
  const info = (window.AITactic && typeof window.AITactic.obterTaticaEquipe === 'function')
   ? window.AITactic.obterTaticaEquipe(taticaId)
   : null;
  if (!info) return false;
  alvo.taticaId = info.id;
  alvo.tatica = info.tatica || (window.AITactic && window.AITactic.obter ? window.AITactic.obter(info.id) : alvo.tatica);
  window.hud?.enviarMensagemLog(` Tatica de <b>${alvo.nome}</b>: <b>${info.nome}</b>`);
  return true;
 };
})();
