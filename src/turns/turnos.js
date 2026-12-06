// --- COORDENADOR CENTRAL DE TURNOS (TURNOS.JS) ---
// N?cleo inspirado no can?nico RogueEssence/PMDO:
// - TurnOrder { turnTier, faction, turnIndex }
// - TurnState { currentOrder, turnToChar }
// - elegibilidade por tier/velocidade (MovementSpeed/TurnWait)
// - ciclo de fac??es (Player -> Friend -> Foe) por tier
// - fechamento de rodada (ProcessMapTurnEnd-like): ticks/reposi??o -> avan?o do contador -> reset
// Implementa??o h?brida: ordem/fila can?nica com execu??o compat?vel com anima??es e APIs existentes.

class TurnManager {
  static Faction = Object.freeze({ NONE: -1, PLAYER: 0, FRIEND: 1, FOE: 2 });
  static TurnTier = Object.freeze({
    TIER_0: 0,
    TIER_1_4: 1,
    TIER_1_3: 2,
    TIER_1_2: 3,
    TIER_2_3: 4,
    TIER_3_4: 5
  });

  constructor() {
    this.estadoAtual = "AGUARDANDO_PLAYER";
    this.numeroRodada = 1; // equivalente pr?tico ao (MapTurns + 1) exibido
    this.totalTurns = 0; // total persistido no checkpoint (SaveSystem global.totalTurns)
    this._totalTurnsCarregado = false;

    this.turnState = {
      currentOrder: { turnTier: TurnManager.TurnTier.TIER_0, faction: TurnManager.Faction.PLAYER, turnIndex: 0 },
      turnToChar: []
    };
    this._roundPhase = "idle"; // idle | actor_turn | waiting_action | map_turn_end
    this._processing = false;
    this._waitingActor = null;
    this._waitTicks = 0;
    this._waitKind = null; // player_action | npc_action | npc_move
    this._waitSince = 0;
    this._npcActionStarted = false;

    // Compatibilidade legada
    this.listaAtacantesInimigos = [];
    this.indiceInimigoAtual = 0;

    this._bootstrapped = false;
    this._turnosIniciados = false;

    // Fase do jogador com a equipe inteira: snapshot da opcao por rodada.
    this._equipeNaRodada = false;
    this._ultimoAtorControlado = null;
  }

  _ensureBootstrap() {
    if (this._bootstrapped) return;
    this._bootstrapped = true;
    this.resetRound();
  }

  _jogoPronto() {
    // O balao de recrutamento com equipe cheia congela os turnos ate a escolha.
    return !!(window.jogoIniciado && window.player && !window.promptRecrutamentoAberto);
  }

  _garantirInicioSePronto() {
    if (!this._jogoPronto()) return false;
    if (!this._turnosIniciados) {
      this._turnosIniciados = true;
      this.numeroRodada = 1;
      this.resetRound();
    }
    return true;
  }

  _log(msg) {
    if (this._ultimoLogDev === msg) return;
    this._ultimoLogDev = msg;
    if (window.DevSandbox && typeof window.DevSandbox.enviarMensagemDevLog === "function") {
      window.DevSandbox.enviarMensagemDevLog(msg);
    }
  }

  estaEmCombate() {
    const heroi = window.player;
    if (!heroi || !Array.isArray(window.listaInimigos) || window.listaInimigos.length === 0) return false;
    for (let i = 0; i < window.listaInimigos.length; i++) {
      const e = window.listaInimigos[i];
      if (!e || e.estaMorrendo) continue;
      const dist = Math.max(Math.abs(heroi.gridX - e.gridX), Math.abs(heroi.gridY - e.gridY));
      if (dist <= 5) return true;
    }
    return false;
  }

  _distChebyshev(a, b) {
    if (!a || !b) return Infinity;
    return Math.max(Math.abs((a.gridX|0) - (b.gridX|0)), Math.abs((a.gridY|0) - (b.gridY|0)));
  }

  _menorDistInimigoAoPlayer() {
    const heroi = window.player;
    if (!heroi || !Array.isArray(window.listaInimigos)) return Infinity;
    let menor = Infinity;
    for (let i = 0; i < window.listaInimigos.length; i++) {
      const e = window.listaInimigos[i];
      if (!e || e.estaMorrendo) continue;
      const d = this._distChebyshev(heroi, e);
      if (d < menor) menor = d;
    }
    return menor;
  }

  _podeAvancoRapidoGlobal() {
    // Inspirado no PMDO: fora de perigo imediato/combate visível, o fluxo anda livremente.
    const heroi = window.player;
    if (!heroi || heroi.estaMorrendo) return false;
    if (Array.isArray(window.listaInimigos) && window.listaInimigos.some(e => e && !e.estaMorrendo && (e.travadoNoAtaque || e.acaoAtual === "Attack"))) return false;
    const menor = this._menorDistInimigoAoPlayer();
    return !Number.isFinite(menor) || menor > 2; // sem inimigo adjacente/muito próximo
  }

  _semInimigosPorPerto() {
    const menor = this._menorDistInimigoAoPlayer();
    return !Number.isFinite(menor) || menor > 6;
  }

  // Aliados ficam colados na camera (o lider e o centro da tela): o motor de
  // turnos nao pode "teleportar" o sprite deles para acelerar o loop.
  _ehAliado(ator) {
    return !!ator && Array.isArray(window.listaAliados) && window.listaAliados.includes(ator);
  }

  _npcEhRelevanteVisualmente(ator, info = {}) {
    if (!ator) return false;
    // FRIEND esta sempre no enquadramento do lider.
    if (this._ehAliado(ator)) return true;
    const heroi = window.player;
    const dist = heroi ? this._distChebyshev(heroi, ator) : Infinity;
    // Perto do jogador/c?mera ou em a??o de combate pr?xima: manter sincroniza??o visual.
    if (dist <= 8) return true;
    if (info.action && dist <= 10) return true;
    if (ator.travadoNoAtaque || ator.acaoAtual === "Attack" || ator.acaoAtual === "Hurt" || ator.acaoAtual === "Pain") return true;
    return false;
  }

  _snapMovimentoAtor(ator) {
    if (!ator) return;
    if (Number.isFinite(ator.destinoPixelX)) ator.pixelX = ator.destinoPixelX;
    if (Number.isFinite(ator.destinoPixelY)) ator.pixelY = ator.destinoPixelY;
    ator.estaAndando = false;
  }

  mudarEstado(novoEstado, msgDebug, opts = {}) {
    this.estadoAtual = novoEstado;
    if (opts && opts.silent) return;
    const tier = this.turnState?.currentOrder?.turnTier ?? 0;
    const fac = this.turnState?.currentOrder?.faction ?? 0;
    const idx = this.turnState?.currentOrder?.turnIndex ?? 0;
    const msg = ` <span style="color: #66ccff;">[R${this.numeroRodada} T${tier} F${fac} I${idx}] ${novoEstado}</span><span style="color: #aaa;"> ${msgDebug || ""}</span>`;
    if (this._ultimoLogEstado === msg) return;
    this._ultimoLogEstado = msg;
    this._log(msg);
  }

  obterResumoTurno() {
    const heroi = window.player;
    const atual = this.getCurrentTurnChar();
    return {
      rodada: this.numeroRodada,
      estado: this.estadoAtual,
      roundPhase: this._roundPhase,
      order: { ...this.turnState.currentOrder },
      filaAtual: (this.turnState.turnToChar || []).map(a => a?.nome || a?.id || "ator"),
      atorAtual: atual ? { nome: atual.nome, faction: this.getFactionOfActor(atual), speed: this.getMovementSpeed(atual), acted: Number(atual._turnsActedThisRound)||0 } : null,
      lider: heroi ? {
        nome: heroi.nome,
        turnUsed: !!heroi.turnUsed,
        turnWait: Number(heroi.turnWait) || 0,
        movementSpeed: this.getMovementSpeed(heroi),
        acted: Number(heroi._turnsActedThisRound) || 0,
        slots: this.getTotalTurnSlots(heroi)
      } : null
    };
  }

  ensureTurnProps(ator) {
    if (!ator || typeof ator !== "object") return null;
    if (!Number.isFinite(ator.turnWait)) ator.turnWait = 0;
    if (typeof ator.turnUsed !== "boolean") ator.turnUsed = false;
    if (!Number.isFinite(ator.movementSpeed)) ator.movementSpeed = 0;
    if (!Number.isFinite(ator._turnsActedThisRound)) ator._turnsActedThisRound = 0;
    return ator;
  }

  getMovementSpeed(ator) {
    this.ensureTurnProps(ator);
    if (!ator) return 0;
    const bonusHeld = (window.HeldSystem && typeof window.HeldSystem.bonusVelocidade === 'function')
      ? window.HeldSystem.bonusVelocidade(ator)
      : (Number(ator.heldSpeedBonus) || 0);
    let speed = Math.trunc(Number(ator.movementSpeed) || 0) + bonusHeld;
    try {
      if (window.statStageEngine && typeof window.statStageEngine.obterEstagio === "function") {
        const st = Number(window.statStageEngine.obterEstagio(ator, "spd")) || 0;
        if (st >= 3) speed = Math.max(speed, 3);
        else if (st === 2) speed = Math.max(speed, 2);
        else if (st === 1) speed = Math.max(speed, 1);
        else if (st <= -3) speed = Math.min(speed, -3);
        else if (st === -2) speed = Math.min(speed, -2);
        else if (st === -1) speed = Math.min(speed, -1);
      }
    } catch (_) { /* noop */ }
    if (speed > 3) speed = 3;
    if (speed < -3) speed = -3;
    return speed;
  }

  canCharacterMoveOnTier(ator, turnTier) {
    if (!ator) return false;
    this.ensureTurnProps(ator);
    if (ator.estaMorrendo || ator.dead) return false;
    const speed = this.getMovementSpeed(ator);
    switch (turnTier) {
      case TurnManager.TurnTier.TIER_0:
        // TurnState.cs:141: MovementSpeed >= 0 || TurnWait <= 0.
        // Divergencia aceita pelo dono do jogo: a faixa neutra local inclui -1.
        // Assim +2/+3 nao perdem o TIER_0 apos agir sem andar (turnWait = 1).
        if (speed >= -1) return true;
        return (Number(ator.turnWait) || 0) <= 0;
      case TurnManager.TurnTier.TIER_1_4:
      case TurnManager.TurnTier.TIER_3_4:
        return speed === 3;
      case TurnManager.TurnTier.TIER_1_3:
      case TurnManager.TurnTier.TIER_2_3:
        return speed === 2;
      case TurnManager.TurnTier.TIER_1_2:
        return speed === 3; // Velocidade +1 agora faz parte da faixa neutra do TIER_0
      default:
        return false;
    }
  }

  getEligibleTierList(ator) {
    if (!ator) return [];
    const tiers = [];
    for (let tier = TurnManager.TurnTier.TIER_0; tier <= TurnManager.TurnTier.TIER_3_4; tier++) {
      if (this.canCharacterMoveOnTier(ator, tier)) tiers.push(tier);
    }
    return tiers;
  }

  getTotalTurnSlots(ator) { return this.getEligibleTierList(ator).length; }

  canActorTakeAnotherTurnThisRound(ator) {
    if (!ator) return false;
    this.ensureTurnProps(ator);
    if (ator.estaMorrendo || ator.dead) return false;
    const acted = Number(ator._turnsActedThisRound) || 0;
    const slots = this.getTotalTurnSlots(ator);
    return acted < slots;
  }

  isEligibleToMove(ator) {
    if (!ator) return false;
    this.ensureTurnProps(ator);
    if (ator.estaMorrendo || ator.dead) return false;
    if (ator.turnUsed) return false;
    return this.canCharacterMoveOnTier(ator, this.turnState.currentOrder.turnTier);
  }

  consumirTurnoAtor(ator, opts = {}) {
    if (!ator) return;
    this.ensureTurnProps(ator);
    const walked = !!opts.walked;
    const action = opts.action !== false;
    // Preservar turno (action === false) apenas desmarca turnUsed: nao conta
    // acao na rodada e nao altera turnWait (TurnState.cs: consumir turno).
    ator.turnUsed = !!action;
    if (action) {
      ator.turnWait = (walked ? -this.getMovementSpeed(ator) : 0) + 1;
      ator._turnsActedThisRound = (Number(ator._turnsActedThisRound) || 0) + 1;
    }
  }

  getFactionOfActor(ator) {
    if (!ator) return TurnManager.Faction.NONE;
    if (ator === (window.player)) return TurnManager.Faction.PLAYER;
    // TeamMode: os membros controlados pelo jogador deixam de ser uma facao NPC.
    if (this.usandoEquipe() && Array.isArray(window.listaAliados) && window.listaAliados.includes(ator)) return TurnManager.Faction.PLAYER;
    if (Array.isArray(window.listaAliados) && window.listaAliados.includes(ator)) return TurnManager.Faction.FRIEND;
    if (Array.isArray(window.listaInimigos) && window.listaInimigos.includes(ator)) return TurnManager.Faction.FOE;
    if (ator.ehAliado || ator.faction === "friend" || ator.faccao === "friend") return TurnManager.Faction.FRIEND;
    return TurnManager.Faction.FOE;
  }

  _collectActorsByFaction(faction) {
    const player = window.player;
    if (faction === TurnManager.Faction.PLAYER) {
      if (this.usandoEquipe()) {
        return [player, ...(Array.isArray(window.listaAliados) ? window.listaAliados : [])]
          .filter(a => a && !a.estaMorrendo && !a.dead);
      }
      return player && !player.estaMorrendo ? [player] : [];
    }
    if (faction === TurnManager.Faction.FRIEND) {
      if (this.usandoEquipe()) return [];
      return Array.isArray(window.listaAliados) ? window.listaAliados.filter(a => a && !a.estaMorrendo) : [];
    }
    if (faction === TurnManager.Faction.FOE) return Array.isArray(window.listaInimigos) ? window.listaInimigos.filter(a => a && !a.estaMorrendo) : [];
    return [];
  }

  regenerateTurnMap() {
    const faction = this.turnState.currentOrder.faction;
    const actors = this._collectActorsByFaction(faction);
    if (!Number.isFinite(this._nextSpawnOrder)) this._nextSpawnOrder = 1;
    for (let i = 0; i < actors.length; i++) {
      const a = actors[i];
      if (a && !Number.isFinite(a._ordemSpawnTurno)) a._ordemSpawnTurno = this._nextSpawnOrder++;
    }
    let fila = actors.filter(a => {
      this.ensureTurnProps(a);
      if (a.estaMorrendo || a.dead) return false;
      if (a.turnUsed) return false; // j? agiu neste tier/fac??o
      if (!this.canActorTakeAnotherTurnThisRound(a)) return false;
      return this.canCharacterMoveOnTier(a, this.turnState.currentOrder.turnTier);
    });
    // Canônico PMDO: ordem estável por time/membro. Sem MapTeams explícitos para
    // inimigos selvagens, usamos ordem de spawn/cadastro como aproximação determinística.
    if (faction === TurnManager.Faction.FOE || faction === TurnManager.Faction.FRIEND) {
      fila = fila.slice().sort((a, b) => (Number(a._ordemSpawnTurno) || 0) - (Number(b._ordemSpawnTurno) || 0));
    }
    this.turnState.turnToChar = fila;
    if (this.turnState.currentOrder.turnIndex >= this.turnState.turnToChar.length) {
      this.turnState.currentOrder.turnIndex = 0;
    }
  }

  getCurrentTurnChar() {
    const list = this.turnState.turnToChar || [];
    const idx = this.turnState.currentOrder.turnIndex || 0;
    if (idx < 0 || idx >= list.length) return null;
    return list[idx] || null;
  }

  usandoEquipe() { return !!this._equipeNaRodada; }

  obterAtorControlado() {
    if (!this.usandoEquipe()) return window.player;
    const atual = this.getCurrentTurnChar();
    const membros = [window.player, ...(Array.isArray(window.listaAliados) ? window.listaAliados : [])];
    return atual && membros.includes(atual) ? atual : window.player;
  }

  _desarmarMira() {
    const membros = [window.player, ...(Array.isArray(window.listaAliados) ? window.listaAliados : [])];
    for (const ator of membros) {
      if (ator && typeof ator === 'object') ator.segurandoMira = false;
    }
    window.alvoMiraAtual = null;
    if (window.engineControles) window.engineControles.indiceAlvoMira = null;
  }

  _resetActorsForRoundStart() {
    const all = [
      window.player,
      ...(Array.isArray(window.listaAliados) ? window.listaAliados : []),
      ...(Array.isArray(window.listaInimigos) ? window.listaInimigos : [])
    ].filter(Boolean);
    const seen = new Set();
    for (const a of all) {
      if (seen.has(a)) continue;
      seen.add(a);
      this.ensureTurnProps(a);
      a.turnUsed = false;
      a._turnsActedThisRound = 0;
      const speed = this.getMovementSpeed(a);
      if (speed < 0) a.turnWait = Math.max(0, (Number(a.turnWait) || 0) - 1);
      else a.turnWait = 0;
    }
  }

  // DSceneZone.cs:920 chama ResetRound() antes de ProcessMapTurnEnd(). O
  // equivalente local limpa apenas ordem e fila nesse ponto: contadores de ator
  // e turnWait continuam intactos ate o reinicio da proxima rodada.
  _resetOrderForMapTurnEnd() {
    this._ensureBootstrapState();
    this.turnState.currentOrder = {
      turnTier: TurnManager.TurnTier.TIER_0,
      faction: TurnManager.Faction.PLAYER,
      turnIndex: 0
    };
    this.turnState.turnToChar = [];
    this._turnMapKey = null;
  }

  resetRound() {
    this._ensureBootstrapState();
    // A opcao vale somente a partir da proxima rodada: congelamos o valor aqui.
    this._equipeNaRodada = !!window.controlarEquipe;
    // Com a opcao desligada o comportamento atual e preservado: a mira nao e tocada.
    if (this.usandoEquipe()) this._desarmarMira();
    this.turnState.currentOrder = { turnTier: TurnManager.TurnTier.TIER_0, faction: TurnManager.Faction.PLAYER, turnIndex: 0 };
    this.turnState.turnToChar = [];
    this._roundPhase = "idle";
    this._waitingActor = null;
    this._waitTicks = 0;
    this._waitKind = null;
    this._npcActionStarted = false;
    this._waitSince = 0;
    this._resetActorsForRoundStart();
    this._processTurnStartForFaction();
    this.regenerateTurnMap();
    const order = this.turnState.currentOrder || { faction: TurnManager.Faction.PLAYER, turnTier: TurnManager.TurnTier.TIER_0 };
    this._turnMapKey = `${Number(this.numeroRodada) || 0}|${order.faction}|${order.turnTier}`;
    this._syncStateWithCurrentActor();
  }

  _ensureBootstrapState() {
    if (!this.turnState || !this.turnState.currentOrder) {
      this.turnState = { currentOrder: { turnTier: TurnManager.TurnTier.TIER_0, faction: TurnManager.Faction.PLAYER, turnIndex: 0 }, turnToChar: [] };
    }
    // O total de turnos e restaurado uma unica vez do checkpoint; depois disso
    // as rodadas passam a incrementar o valor em memoria.
    if (!this._totalTurnsCarregado) {
      this._totalTurnsCarregado = true;
      try {
        const salvo = (window.saveSystem && typeof window.saveSystem.carregar === 'function')
          ? window.saveSystem.carregar() : null;
        const total = salvo && salvo.data && salvo.data.global
          ? Number(salvo.data.global.totalTurns) : 0;
        if (Number.isInteger(total) && total >= 0) this.totalTurns = total;
      } catch (_) { /* silencioso em headless */ }
    }
  }

  // Ordem inicial de uma maquina nova (fresh turn do RogueEssence).
  obterTurnoInicial() {
    return {
      faction: TurnManager.Faction.PLAYER,
      turnTier: TurnManager.TurnTier.TIER_0,
      turnIndex: 0
    };
  }

  _advanceOrderPastCurrentFactionTier() {
    const order = this.turnState.currentOrder;
    if (order.faction === TurnManager.Faction.PLAYER) {
      // Com a equipe inteira na fase do jogador, a facao FRIEND fica vazia: PLAYER -> FOE.
      order.faction = this.usandoEquipe() ? TurnManager.Faction.FOE : TurnManager.Faction.FRIEND;
      order.turnIndex = 0;
      return "faction";
    }
    if (order.faction === TurnManager.Faction.FRIEND) { order.faction = TurnManager.Faction.FOE; order.turnIndex = 0; return "faction"; }
    if (order.faction === TurnManager.Faction.FOE) {
      if (order.turnTier < TurnManager.TurnTier.TIER_3_4) { order.turnTier += 1; order.faction = TurnManager.Faction.PLAYER; order.turnIndex = 0; return "tier"; }
      return "round_end";
    }
    order.faction = TurnManager.Faction.PLAYER; order.turnIndex = 0; return "faction";
  }

  _processTurnStartForFaction() {
    const faction = this.turnState.currentOrder.faction;
    const tier = this.turnState.currentOrder.turnTier;
    const actors = this._collectActorsByFaction(faction).filter(a => this.canCharacterMoveOnTier(a, tier) && this.canActorTakeAnotherTurnThisRound(a));
    for (const a of actors) { this.ensureTurnProps(a); a.turnUsed = false; }
  }

  _finishActorTurn(ator, opts = {}) {
    if (!ator) return;
    this.consumirTurnoAtor(ator, opts);
    // O turno consumido muda turnUsed sem mudar a chave rodada/facao/tier.
    // Sem invalidar o cache, moveToUsableTurn reaproveitaria uma fila obsoleta.
    this._turnMapKey = null;
    // N?o incrementa ?ndice: regenerateTurnMap remove atores com turnUsed/ineleg?veis,
    // ent?o o pr?ximo ator da mesma fac??o/tier ocupa a mesma posi??o.
  }

  moveToUsableTurn(maxSteps = 512) {
    this._ensureBootstrap();
    if (!this._jogoPronto()) {
      this._roundPhase = "idle";
      this.turnState.turnToChar = [];
      this._turnMapKey = null;
      return null;
    }
    let steps = 0;
    while (steps++ < maxSteps) {
      if (window.heroiHP <= 0) {
        // Canonico (AutoReviveEvent): tenta consumir seed_reviver antes de declarar derrota.
        const revLider = window.itensChaoManager?.tentarAutoReviverLiderSync?.(window.player, { autoAceitar: true });
        if (revLider && revLider.revived && window.heroiHP > 0) {
          continue;
        }
        if (window.jogoIniciado && !window._resultadoDerrotaDisparado) {
          window._resultadoDerrotaDisparado = true;
          window.sairDaDungeon?.('derrota');
        }
        this.mudarEstado("AGUARDANDO_PLAYER", "Heroi derrotado");
        return null;
      }
      const order = this.turnState.currentOrder || { faction: TurnManager.Faction.PLAYER, turnTier: TurnManager.TurnTier.TIER_0, turnIndex: 0 };
      const turnMapKey = `${Number(this.numeroRodada) || 0}|${order.faction}|${order.turnTier}`;
      if (this._turnMapKey !== turnMapKey || !Array.isArray(this.turnState.turnToChar)) {
        this.regenerateTurnMap();
        this._turnMapKey = turnMapKey;
      }
      const list = this.turnState.turnToChar || [];
      if (list.length === 0) {
        const adv = this._advanceOrderPastCurrentFactionTier();
        if (adv === "round_end") {
          this._turnMapKey = null;
          const acionouAuto = this._finalizarRodadaInterna();
          if (acionouAuto) return null;
          continue;
        }
        this._processTurnStartForFaction();
        this._turnMapKey = null;
        continue;
      }

      while (this.turnState.currentOrder.turnIndex < list.length) {
        const ator = list[this.turnState.currentOrder.turnIndex];
        if (ator && !ator.estaMorrendo && this.canCharacterMoveOnTier(ator, this.turnState.currentOrder.turnTier) && this.canActorTakeAnotherTurnThisRound(ator)) {
          if (window.abilities && typeof window.abilities.onTurnStarts === 'function') {
            try { window.abilities.onTurnStarts(ator, { rodada: this.numeroRodada }); } catch (_) { /* silencioso */ }
          }
          if (window.statusEngine && typeof window.statusEngine.tickInicioDeTurno === 'function') {
            window.statusEngine.tickInicioDeTurno(ator);
            // OnTurnStarts pode encerrar o status que bloqueava a acao; quando
            // ainda bloqueia, o ator nao entra na fila de acao desta vez.
            if (typeof window.statusEngine.podeAgir === 'function'
                && window.statusEngine.podeAgir(ator, { silencioso: true }).pode === false) {
              this.turnState.currentOrder.turnIndex++;
              continue;
            }
          }
          if (window.futureAttacks && typeof window.futureAttacks.processarInicioDeTurno === 'function') {
            window.futureAttacks.processarInicioDeTurno(ator);
            if (ator.dead || ator.estaMorrendo) { this.turnState.currentOrder.turnIndex++; continue; }
          }
          this._syncStateWithCurrentActor(ator);
          return ator;
        }
        this.turnState.currentOrder.turnIndex++;
      }

      this.turnState.currentOrder.turnIndex = 0;
      const adv = this._advanceOrderPastCurrentFactionTier();
      if (adv === "round_end") {
        this._turnMapKey = null;
        const acionouAuto = this._finalizarRodadaInterna();
        if (acionouAuto) return null;
      } else {
        this._processTurnStartForFaction();
        this._turnMapKey = null;
      }
    }
    return null;
  }

  _syncStateWithCurrentActor(ator = this.getCurrentTurnChar(), opts = {}) {
    const silent = !!(opts && opts.silent);
    // TeamMode: trocar de ator controlado desarma a mira. Com a opcao desligada
    // o lider e sempre o mesmo, entao o comportamento legado fica intacto.
    if (this.usandoEquipe()) {
      const controlado = this.obterAtorControlado();
      if (controlado !== this._ultimoAtorControlado) {
        this._desarmarMira();
        this._ultimoAtorControlado = controlado;
      }
    }
    if (!ator) { if (!this._waitingActor) this.mudarEstado("AGUARDANDO_PLAYER", "Sem ator eleg?vel", { silent }); return; }
    const faction = this.getFactionOfActor(ator);
    if (faction === TurnManager.Faction.PLAYER) { if (!this._waitingActor) this.mudarEstado("AGUARDANDO_PLAYER", `${ator.nome || "Player"} pronto`, { silent }); }
    else if (faction === TurnManager.Faction.FRIEND) this.mudarEstado("EXECUTANDO_ALIADOS", `${ator.nome || "Aliado"} agindo`, { silent });
    else this.mudarEstado("EXECUTANDO_INIMIGOS", `${ator.nome || "Inimigo"} agindo`, { silent });
  }

  _contextoFastBatchNpc() {
    // Canônico (PMDO): fora de perigo/combate/relevância, movimentos/esperas triviais
    // resolvem em lote no mesmo ciclo; pausa só para jogador ou ação/efeito relevante.
    if (this._waitingActor) return false;
    if (!this._podeAvancoRapidoGlobal()) return false;
    return true;
  }

  _npcTemAcaoOuResolucaoPendente(ator) {
    if (!ator) return false;
    const pendente = !!(ator && ((typeof ator.temResolucaoAcaoPendente === 'function' ? ator.temResolucaoAcaoPendente() : ((Number(ator._resolucoesAcaoPendentes) || 0) > 0)) || (ator.action && !ator.action.aplicado)));
    if (pendente || !!ator.travadoNoAtaque || ator.acaoAtual === "Attack" || !!ator.rushPendente) return true;
    if (Number.isFinite(ator.acaoChargePendente)) {
      // Charge j? aplicado (ex.: Flying oculto): turno 1 conclu?do; o release ocorre no pr?ximo turno.
      const st = ator.acaoChargeStatus || ator.pendenteOcultoCharge;
      const aplicado = !!(st && typeof window !== 'undefined' && window.statusEngine && typeof window.statusEngine.temStatus === 'function' && window.statusEngine.temStatus(ator, st));
      if (aplicado) return false;
      return true;
    }
    return false;
  }

  _concluirNpcImediato(ator, info = {}) {
    const moved = !!info.moved;
    const aliado = this._ehAliado(ator);
    // Movimento puro sem combate: turno concluído logicamente em lote (rápido).
    // - Aliado: nunca snapado (walk visual em paralelo).
    // - Inimigo visível/relevante: mantém animação de walk em paralelo (não segura o turno).
    // - Inimigo fora de relevância visual: snap imediato para não gastar tempo com animação oculta.
    if (moved && !aliado) {
      const relevante = this._npcEhRelevanteVisualmente(ator, { action: false });
      if (!relevante) this._snapMovimentoAtor(ator);
    }
    // Limpa estado de espera/monitoramento: turno já foi consumido e concluído logicamente.
    this._waitingActor = null;
    this._waitKind = null;
    this._waitTicks = 0;
    this._npcActionStarted = false;
    this._waitSince = 0;
  }

  registrarAcaoJogador(atacou, opts = {}) {
    this._ensureBootstrap();
    const current = this.getCurrentTurnChar();
    const ator = this.obterAtorControlado();
    const playerTurn = current === ator || this.estadoAtual === "AGUARDANDO_PLAYER" || this.estadoAtual === "EXECUTANDO_PLAYER";
    if (!ator || !playerTurn) return;

    const actionConsumes = (opts && opts.preservarTurno === true)
      ? false
      : ((opts && Object.prototype.hasOwnProperty.call(opts, "action"))
        ? !!opts.action
        : (!!atacou || !!(opts && (opts.walked || opts.move || opts.wait || opts.blocked))));

    if (current !== ator) {
      this.regenerateTurnMap();
      const order = this.turnState.currentOrder || { faction: TurnManager.Faction.PLAYER, turnTier: TurnManager.TurnTier.TIER_0 };
      this._turnMapKey = `${Number(this.numeroRodada) || 0}|${order.faction}|${order.turnTier}`;
      const idx = (this.turnState.turnToChar || []).indexOf(ator);
      if (idx >= 0) this.turnState.currentOrder.turnIndex = idx;
    }

    if (!atacou) {
      this._waitingActor = ator; this._waitKind = "player_action"; this._waitTicks = 0; this._waitSince = Date.now();
      this.mudarEstado("EXECUTANDO_PLAYER", `${ator.nome || "Player"}${opts && opts.walked ? " (movimento)" : " (espera)"}`);
      this._finishActorTurn(ator, { action: actionConsumes, walked: !!opts.walked });
      if (opts && (opts.walked || opts.move)) this._monitorPlayerMove(ator);
      else if (actionConsumes) this._monitorPlayerAction(ator);
      else setTimeout(() => this._afterPlayerActionResolved(), 0);
      return;
    }

    this._waitingActor = ator; this._waitKind = "player_action"; this._waitTicks = 0; this._waitSince = Date.now();
    if (ator) ator.animacaoConcluida = false;
    this.mudarEstado("EXECUTANDO_PLAYER", ator.nome || "Player");
    this._finishActorTurn(ator, { action: actionConsumes, walked: !!opts.walked });
    this._monitorPlayerAction(ator);
  }

  _monitorPlayerMove(ator) {
    const self = this;
    function step() {
      const p = ator;
      self._waitTicks++;
      if (!p) { self._afterPlayerActionResolved(); return; }
      const andando = !!p.estaAndando;
      const distPx = Math.abs((p.pixelX || 0) - (p.destinoPixelX || 0)) + Math.abs((p.pixelY || 0) - (p.destinoPixelY || 0));
      if (!andando && distPx <= 1.5) {
        const rapido = self._semInimigosPorPerto() || self._podeAvancoRapidoGlobal();
        setTimeout(() => self._afterPlayerActionResolved(), rapido ? 0 : 30);
        return;
      }
      if (self._waitTicks > 240) { p.pixelX = p.destinoPixelX; p.pixelY = p.destinoPixelY; p.estaAndando = false; self._afterPlayerActionResolved(); return; }
      requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  _monitorPlayerAction(ator) {
    const self = this;
    function step() {
      self._waitTicks++;
      if (self._waitTicks < 3) { requestAnimationFrame(step); return; }
      const p = ator;
      const acaoPendente = !!(p && ((typeof p.temResolucaoAcaoPendente === 'function' ? p.temResolucaoAcaoPendente() : ((Number(p._resolucoesAcaoPendentes) || 0) > 0)) || (p.action && !p.action.aplicado)));
      const playerLivre = !p || (
        (p.animacaoConcluida || p.acaoAtual === "Idle" || !p.travadoNoAtaque)
        && !acaoPendente
      );
      const alvo = p ? p.alvoParaDarDano : null;
      const alvoEmHurt = alvo && (alvo.acaoAtual === "Hurt" || alvo.acaoAtual === "Pain") && !alvo.animacaoConcluida && !alvo.estaMorrendo;
      if (playerLivre && !alvoEmHurt) {
        const rapido = self._semInimigosPorPerto() || self._podeAvancoRapidoGlobal();
        setTimeout(() => self._afterPlayerActionResolved(), rapido ? 0 : 30);
      } else if (self._waitTicks > 600 && !playerEmHurtSafe()) { self._afterPlayerActionResolved(); }
      else requestAnimationFrame(step);

      function playerEmHurtSafe() {
        const pl = ator;
        return pl && (pl.acaoAtual === "Hurt" || pl.acaoAtual === "Pain") && !pl.animacaoConcluida && !pl.estaMorrendo;
      }
    }
    requestAnimationFrame(step);
  }

  _afterPlayerActionResolved() {
    this._waitingActor = null; this._waitKind = null; this._waitTicks = 0; this._waitSince = 0;
    setTimeout(() => this.processNext(), 0);
  }

  _actorCanActNow(ator) {
    if (!ator || ator.estaMorrendo) return false;
    if (window.statusEngine && typeof window.statusEngine.podeAgir === "function") {
      const res = window.statusEngine.podeAgir(ator, { silencioso: false });
      if (!res || res.pode === false) return false;
    }
    return true;
  }

  _startNpcAction(ator, opts = {}) {
    const tentarImediato = !!(opts && opts.immediate) && this._contextoFastBatchNpc();
    this.ensureTurnProps(ator);
    this._waitingActor = ator; this._waitTicks = 0; this._npcActionStarted = false; this._waitSince = Date.now();

    if (ator.dummyRestoreInfinito) {
      const motor = window.skillLogicEngine || window.skillLogic;
      if (motor && typeof motor.calcularEExecutarAtaque === 'function') {
        try { motor.calcularEExecutarAtaque(105, ator, ator); } catch (_) {}
      }
      this._waitKind = "npc_action";
      this._finishActorTurn(ator, { action: true, walked: false });
      this._monitorNpcCompletion(ator, { action: true, moved: false });
      return { completed: false, needsWait: true, action: true, moved: false };
    }

    if (!this._actorCanActNow(ator)) {
      // Turno consumido sem iniciar ação de combate; pode concluir imediatamente em contexto seguro.
      this._finishActorTurn(ator, { action: true, walked: false, blocked: true });
      if (tentarImediato) {
        this._concluirNpcImediato(ator, { moved: false, blocked: true });
        return { completed: true, needsWait: false, action: true, moved: false, blocked: true };
      }
      setTimeout(() => this.processNext(), (this._semInimigosPorPerto() || this._podeAvancoRapidoGlobal()) ? 0 : 60);
      return { completed: false, needsWait: true, action: true, moved: false, blocked: true };
    }

    const faction = this.getFactionOfActor(ator);
    let acted = false, moved = false;
    try {
      if (faction === TurnManager.Faction.FOE) {
        const before = { x: ator.gridX, y: ator.gridY };
        if (window.aiInimigo && typeof window.aiInimigo.processarIAInimigo === "function") window.aiInimigo.processarIAInimigo(ator);
        moved = !!ator.estaAndando || ator.gridX !== before.x || ator.gridY !== before.y;
        acted = true;
        // Fase 2: nao sobrescrever uma acao ainda nao aplicada (OccupiedwithAction canonico).
        if (!ator.travadoNoAtaque && !ator.estaAndando && !(typeof ator.OccupiedwithAction === "function" && ator.OccupiedwithAction())) {
          const iaDecidiuAtaque = ator.ultimaAcaoIA === "ATTACK";
          const ehShopkeeperPacifico = !!(ator._shopkeeper && window.shopSystem && !window.shopSystem.thief);
          let alvo = (ator.ultimoAlvoIA && !ator.ultimoAlvoIA.estaMorrendo) ? ator.ultimoAlvoIA : null;
          if (alvo && alvo === window.player && Number(window.heroiHP) <= 0) alvo = null;
          if (!alvo) {
            const heroi = window.player;
            const aliadosVivos = (window.listaAliados || []).filter(a => a && !a.estaMorrendo);
            if (heroi && !heroi.estaMorrendo) alvo = heroi;
            else if (aliadosVivos.length) alvo = aliadosVivos[0];
          }
          if (alvo) {
            // Canonico DSceneZone.cs:149: executa estritamente a acao decidida pela IA
            // (nao forca ataque melee quando a tatica decidiu WAIT/MOVE).
            if (iaDecidiuAtaque && !ehShopkeeperPacifico) {
              this._performNpcMeleeAttack(ator, alvo);
              this._waitKind = "npc_action";
              this._finishActorTurn(ator, { action: true, walked: false });
              this._monitorNpcCompletion(ator, { action: true, moved: false });
              ator.ultimaAcaoIA = null;
              ator.ultimaSkillIA = null;
              ator.ultimoAlvoIA = alvo;
              return { completed: false, needsWait: true, action: true, moved: false, attack: true };
            }
          }
          if (!iaDecidiuAtaque) ator.ultimoAlvoIA = alvo || null;
          ator.ultimaAcaoIA = null;
          ator.ultimaSkillIA = null;
        }
      } else if (faction === TurnManager.Faction.FRIEND) {
        const heroi = window.player;
        // TeamMode: membros da equipe agem por input; apenas aliados NPC usam IA.
        if (!this.usandoEquipe() && heroi && window.aiInimigo && typeof window.aiInimigo.processarIAAliado === "function") {
          const antes = { x: ator.gridX, y: ator.gridY };
          window.aiInimigo.processarIAAliado(ator);
          moved = !!ator.estaAndando || ator.gridX !== antes.x || ator.gridY !== antes.y;
          if (ator.ultimaAcaoIA === "ITEM") {
            ator.ultimaAcaoIA = null;
            ator.ultimaSkillIA = null;
            ator.ultimoItemIA = null;
            this._waitKind = "npc_action";
            this._finishActorTurn(ator, { action: true, walked: false });
            this._monitorNpcCompletion(ator, { action: true, moved: false });
            return { completed: false, needsWait: true, action: true, moved: false, item: true };
          }
          if (ator.ultimaAcaoIA === "ATTACK") {
            // Canonico DSceneAction.cs:676-711: lojista pacifico e Faction.Friend,
            // logo GetMatchup devolve Friend e a IA nao o escolhe como alvo.
            // So vira Foe quando SetShopkeeperHostile dispara (shopSystem.thief).
            const ehAlvoPermitido = (e) => {
              if (!e || e.estaMorrendo) return false;
              if (typeof window.ehAlvoHostilParaIA === 'function') return window.ehAlvoHostilParaIA(ator, e);
              return !(e._shopkeeper && window.shopSystem && !window.shopSystem.thief);
            };
            const alvo = (ator.ultimoAlvoIA && ehAlvoPermitido(ator.ultimoAlvoIA))
              ? ator.ultimoAlvoIA
              : (window.listaInimigos || []).find(ehAlvoPermitido);
            if (alvo) {
              this._performNpcMeleeAttack(ator, alvo);
              ator.ultimaAcaoIA = null;
              ator.ultimaSkillIA = null;
              ator.ultimoAlvoIA = null;
              ator.ultimoItemIA = null;
              this._waitKind = "npc_action";
              this._finishActorTurn(ator, { action: true, walked: false });
              this._monitorNpcCompletion(ator, { action: true, moved: false });
              return { completed: false, needsWait: true, action: true, moved: false, attack: true };
            }
            ator.ultimaAcaoIA = null;
            ator.ultimoAlvoIA = null;
          }
        }
        acted = true;
      } else {
        acted = true;
      }
    } catch (e) {
      this._log(` <span style="color:#f88;">[TURNO] Erro NPC ${ator?.nome || "?"}: ${e?.message || e}</span>`);
      acted = true;
    }

    this._waitKind = moved ? "npc_move" : "npc_action";
    this._finishActorTurn(ator, { action: !!acted, walked: !!moved });

    // Canônico (fast-batch): movimento/espera sem skill/ataque e sem resolução pendente
    // conclui no mesmo ciclo quando seguro; não entra em monitor/raf/timeout por ator.
    if (tentarImediato && !this._npcTemAcaoOuResolucaoPendente(ator)) {
      this._concluirNpcImediato(ator, { moved: !!moved, action: !!acted });
      return { completed: true, needsWait: false, action: !!acted, moved: !!moved, trivial: true };
    }

    this._monitorNpcCompletion(ator, { action: !!acted, moved: !!moved });
    return { completed: false, needsWait: true, action: !!acted, moved: !!moved };
  }

  _performNpcMeleeAttack(inimigo, alvo) {
    if (!inimigo || !alvo || inimigo.estaMorrendo || alvo.estaMorrendo) return;
    // Fase 7 (PLANO-INIMIGOS): inimigos usam o moveset real (learnset + base power)
    // em vez do melee fixo de 40 de poder; cai no fallback melee se a skill falhar.
    if (typeof inimigo._escolherSkillDeCombate === "function" && window.skillLogicEngine && typeof window.skillLogicEngine.calcularEExecutarAtaque === 'function') {
      const idSkill = (inimigo.ultimaSkillIA !== undefined && inimigo.ultimaSkillIA !== null)
          ? inimigo.ultimaSkillIA
          : inimigo._escolherSkillDeCombate(alvo);
      inimigo.ultimaSkillIA = null; // consumida: proximo turno decide de novo
      if (idSkill !== null && idSkill !== undefined) {
        // Garante que o inimigo olha para o alvo antes do golpe (cobre skill path;
        // fallback já faz isso em 873-874). Evita AttackAction frontal falhar silenciosamente.
        let direcaoXAtk = Math.sign(alvo.gridX - inimigo.gridX), direcaoYAtk = Math.sign(alvo.gridY - inimigo.gridY);
        if (typeof inimigo.atualizarDirecaoOlhar === "function") inimigo.atualizarDirecaoOlhar(direcaoXAtk, direcaoYAtk);
        // Console.log da skill usada pelo inimigo (can"nico: LogMsg s" imprime
        // na HUD quando a ficha esgota a carga; para depura"ao, sempre printamos)
        const fichaIa = (window.skillDataBank && typeof window.skillDataBank.obterFichaTecnica === 'function')
          ? window.skillDataBank.obterFichaTecnica(idSkill) : null;
        const nomeIa = (fichaIa && (fichaIa.nomePt || fichaIa.nome))
          || (typeof inimigo._nomeSkill === 'function' ? inimigo._nomeSkill(idSkill) : null)
          || ('#' + idSkill);
        console.log('[IA] ' + String(inimigo.nome || 'inimigo').toUpperCase() + ' usou ' + String(nomeIa).toUpperCase() + ' (id ' + idSkill + ')');
        const ret = window.skillLogicEngine.calcularEExecutarAtaque(idSkill, inimigo, alvo);
        if (ret) return;
        // Skill nao pode atingir o alvo (range/reta/alcance): NAO cair no
        // fallback melee (acertaria o lider mesmo fora da reta) - desistir
        inimigo.ultimaAcaoIA = null;
        inimigo.ultimaSkillIA = null;
        return;
      }
    }
    // Fase 2 (PLANO-INIMIGOS): fallback canonico = ataque basico (skill 0) pela
    // MESMA API usada pelo player. A ficha 0 tem BasePowerState 30,
    // DamageFormulaEvent e baseCharges 0 (ilimitado), no lugar do poder 40 e
    // do dano fixo 5 do legado. O veneno 30% do antigo fallback era invencao
    // do motor e foi removido (o ataque basico nao aplica status).
    let direcaoX = Math.sign(alvo.gridX - inimigo.gridX), direcaoY = Math.sign(alvo.gridY - inimigo.gridY);
    if (typeof inimigo.atualizarDirecaoOlhar === "function") inimigo.atualizarDirecaoOlhar(direcaoX, direcaoY);
    const motorFallback = window.skillLogicEngine || window.skillLogic;
    if (motorFallback && typeof motorFallback.calcularEExecutarAtaque === "function") {
        if (motorFallback.calcularEExecutarAtaque(0, inimigo, alvo, { pularCustoPP: true })) return;
    }

    // Ultimo recurso: apenas se a API de skills nao estiver carregada.
    inimigo.animacaoConcluida = false; inimigo.coluna = 0; inimigo.contadorDuracaoFrame = 0;
    if (typeof window !== "undefined") window.ultimoMultiplicadorCombate = 1.0;
    if (typeof window !== "undefined") window.ultimoCriticoCombate = false;
    let danoInimigo = 5;
    if (window.combate && alvo) {
      const tiposLider = Array.isArray(alvo.tiposElementais) ? alvo.tiposElementais : [alvo.tipoElemental || "NORMAL"];
      const multInimigo = window.combate.calcularDanoFinal({
        atacanteRef: inimigo, alvoRef: alvo,
        nivelAtacante: inimigo.nivel || 1, nivelDefensor: alvo.nivel || 1, poderMagia: 40, tipoAtaque: "NORMAL", categoriaAtaque: 1,
        queimado: inimigo.statusAtual === "burn", tipo1Alvo: (tiposLider[0] || "NORMAL"), tipo2Alvo: (tiposLider[1] || "NENHUM"),
        atkFisicoUsuario: inimigo.atkFisicoUsuario, defFisicaAlvo: alvo.defFisicaAlvo,
        estagioAtk: window.statStageEngine ? window.statStageEngine.obterEstagio(inimigo, 'atk') : 0,
        estagioSpAtk: window.statStageEngine ? window.statStageEngine.obterEstagio(inimigo, 'spAtk') : 0,
        estagioDef: window.statStageEngine ? window.statStageEngine.obterEstagio(alvo, 'def') : 0,
        estagioSpDef: window.statStageEngine ? window.statStageEngine.obterEstagio(alvo, 'spDef') : 0
      });
      danoInimigo = Math.max(1, multInimigo.valorDano);
      window.ultimoMultiplicadorCombate = multInimigo.multiplicador;
    }
    // tipoAnimacao=5 (Attack/AttackAction): sem o parametro, o inimigo nunca tocava a pose de ataque.
    if (typeof inimigo.dispararAtaque === "function") inimigo.dispararAtaque(alvo, danoInimigo, 5, 0);
  }

  _monitorNpcCompletion(ator, info = {}) {
    const self = this;
    const moved = !!info.moved;
    // Fase 2: charge e dash de NPC tambem sao acao em andamento.
    const emChargeAgora = () => !!ator && Number.isFinite(ator.acaoChargePendente);
    const emDashAgora = () => !!ator && (!!ator.rushPendente || !!ator.estaAndando);
    const emCharge = emChargeAgora();
    const emDash = emDashAgora();
    const semPerto = this._semInimigosPorPerto();
    const rapidoGlobal = this._podeAvancoRapidoGlobal();
    const aliado = this._ehAliado(ator);
    // Aliado continua relevante mesmo sem inimigos por perto: ele anda na tela.
    const relevante = semPerto ? aliado : this._npcEhRelevanteVisualmente(ator, { action: !moved });

    const resolucaoPendenteAgora = () => !!(ator && ((typeof ator.temResolucaoAcaoPendente === 'function' ? ator.temResolucaoAcaoPendente() : ((Number(ator._resolucoesAcaoPendentes) || 0) > 0)) || (ator.action && !ator.action.aplicado)));
    const acaoCombateAgora = () => !!(emChargeAgora() || emDashAgora() || resolucaoPendenteAgora() || ator?.travadoNoAtaque || ator?.acaoAtual === "Attack" || ator?.rushPendente);

    function delayNext() {
      if (aliado) {
        if (semPerto) return 0;
        return moved ? 30 : 40;
      }
      if (semPerto || (rapidoGlobal && !relevante)) return 0;
      if (moved) return relevante ? 40 : 0;
      return relevante ? 60 : 0;
    }
    function done() {
      self._waitingActor = null; self._waitKind = null; self._waitTicks = 0; self._npcActionStarted = false; self._waitSince = 0;
      const d = delayNext();
      // sempre deferir para evitar reentrância em processNext (_processing guard)
      setTimeout(() => self.processNext(), d > 0 ? d : 0);
    }

    // Aliado: manter o walk animado em paralelo (sem snap), mas NUNCA liberar o turno
    // antes da resolução completa de ataques/projéteis/hits (ex.: String Shot).
    // Movimento/wait sem ação de combate: conclui imediatamente (turno rápido).
    if (aliado && moved && !acaoCombateAgora()) { done(); return; }
    if (aliado && !moved && !acaoCombateAgora()) { done(); return; }

    // Movimento puro (sem skill/ataque/resolução pendente): fora de combate/ameaça imediata
    // o turno deve passar em milissegundos (lógico), como no PMDO. A animação de walk pode
    // continuar em paralelo quando o inimigo é visível/relevante; fora de relevância, faz snap.
    if (!aliado && moved && !acaoCombateAgora() && (semPerto || rapidoGlobal)) {
      if (!relevante) this._snapMovimentoAtor(ator);
      done();
      return;
    }

    // Sem inimigos por perto ou contexto rápido/distante: resolve imediatamente,
    // exceto quando ainda há resolução de ação/hit pendente.
    if (!aliado && !acaoCombateAgora() && (semPerto || (rapidoGlobal && !relevante))) {
      if (moved) this._snapMovimentoAtor(ator);
      done();
      return;
    }

    // Fora de foco: não desperdiçar tempo, desde que não haja combate/resolução pendente.
    if (!aliado && !acaoCombateAgora() && moved && !relevante) {
      this._snapMovimentoAtor(ator);
      done();
      return;
    }
    if (!aliado && !acaoCombateAgora() && !moved && !relevante) {
      done();
      return;
    }

    let finished = false;
    const safeDone = () => { if (finished) return; finished = true; done(); };
    const hardTimeoutMs = (relevante || emCharge || emDash || aliado || acaoCombateAgora()) ? 4000 : 300;
    const hardTimeout = setTimeout(() => {
      // fallback de segurança: não prender turno indefinidamente; aliado e inimigo visível mantêm walk visual
      if (moved && !aliado && !self._npcEhRelevanteVisualmente(ator, { action: false })) self._snapMovimentoAtor(ator);
      safeDone();
    }, hardTimeoutMs);

    function step() {
      if (finished) return;
      if (!ator || ator.estaMorrendo) { clearTimeout(hardTimeout); safeDone(); return; }
      self._waitTicks++;

      const player = window.player;
      const playerEmHurt = player && (player.acaoAtual === "Hurt" || player.acaoAtual === "Pain") && !player.animacaoConcluida && window.heroiHP > 0;
      const pendenteAgora = resolucaoPendenteAgora();
      const chargeAgora = emChargeAgora();
      const dashAgora = emDashAgora();

      if (moved) {
        const andando = !!ator.estaAndando;
        const distPx = Math.abs((ator.pixelX || 0) - (ator.destinoPixelX || 0)) + Math.abs((ator.pixelY || 0) - (ator.destinoPixelY || 0));
        const movimentoLogicoConcluido = !andando && distPx <= 1.5;
        const semResolucaoCombate = !pendenteAgora && !chargeAgora && !dashAgora && !(ator.action && !ator.action.aplicado);
        const rapidoSeguro = self._semInimigosPorPerto() || self._podeAvancoRapidoGlobal();

        if (movimentoLogicoConcluido && semResolucaoCombate) {
          clearTimeout(hardTimeout); safeDone(); return;
        }

        // Movimento puro sem combate: resolver rápido (milissegundos) quando seguro, como no PMDO.
        // Turno conclui na hora; a animação de walk continua em paralelo se o inimigo for visível/relevante.
        // Snap apenas para inimigos fora de relevância visual (aliado nunca é snapado).
        if (semResolucaoCombate && rapidoSeguro) {
          if (!aliado && !self._npcEhRelevanteVisualmente(ator, { action: false })) self._snapMovimentoAtor(ator);
          clearTimeout(hardTimeout); safeDone(); return;
        }

        // acelera se sair de relevância em contexto seguro (aliado nunca é snapado)
        if (!aliado && semResolucaoCombate && !self._npcEhRelevanteVisualmente(ator, { action: false }) && (self._podeAvancoRapidoGlobal() || self._waitTicks > 4)) {
          self._snapMovimentoAtor(ator); clearTimeout(hardTimeout); safeDone(); return;
        }
        if (!aliado && semResolucaoCombate && self._waitTicks > 30) {
          if (!self._npcEhRelevanteVisualmente(ator, { action: false })) self._snapMovimentoAtor(ator);
          clearTimeout(hardTimeout); safeDone(); return;
        }
        if (self._waitTicks > 4000) { if (!aliado) self._snapMovimentoAtor(ator); clearTimeout(hardTimeout); safeDone(); return; }
        requestAnimationFrame(step); return;
      }

      if (ator.travadoNoAtaque || ator.acaoAtual === "Attack" || chargeAgora || dashAgora || pendenteAgora) self._npcActionStarted = true;
      const acaoAplicadaOuInexistente = !(ator.action && !ator.action.aplicado);
      const atacanteLivre = !chargeAgora && !dashAgora && !ator.rushPendente && !pendenteAgora && acaoAplicadaOuInexistente && (
        (self._npcActionStarted && (ator.animacaoConcluida || ator.acaoAtual === "Idle"))
        || (!ator.travadoNoAtaque && (ator.acaoAtual === "Idle" || ator.acaoAtual === "Walk" || ator.acaoAtual === undefined || ator.acaoAtual === null) && self._waitTicks > 4));

      // Se o player não está sofrendo hit, ações relevantes podem concluir assim que
      // a animação e TODA a resolução do efeito (projétil/hit/onLanding) terminarem.
      if (atacanteLivre && !playerEmHurt) { clearTimeout(hardTimeout); safeDone(); return; }
      // Fora de perigo/próximo seguro, acelerar a progressão assim que a ação/efeito terminar.
      if (!playerEmHurt && !pendenteAgora && acaoAplicadaOuInexistente && self._podeAvancoRapidoGlobal() && self._waitTicks > (semPerto ? 0 : 6)) { clearTimeout(hardTimeout); safeDone(); return; }
      // Timeout de segurança para ações sem resolução pendente explícita; com resolução
      // pendente, aguardar mais (projéteis/arremessos podem demorar a pousar).
      if (!pendenteAgora && acaoAplicadaOuInexistente && self._waitTicks > (semPerto ? 20 : (relevante ? 120 : 60))) { clearTimeout(hardTimeout); safeDone(); return; }
      if (self._waitTicks > 4000) { clearTimeout(hardTimeout); safeDone(); return; }
      requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  // RogueEssence DSceneZone.cs:1014-1049 (OrganizeAIMovement).
  // A intencao de movimento (preThink) pode mirar o tile de um companheiro
  // que ainda vai agir nesta rodada. Puxa esse bloqueador para a frente da
  // fila, recursivamente, para que a fila ande junta no corredor e ninguem
  // procure rota alternativa.
  _organizarMovimentoIA(depth = 0) {
   if (depth > 16) return;
   const atual = this.getCurrentTurnChar();
   if (!atual || this.getFactionOfActor(atual) === TurnManager.Faction.PLAYER) return;
   const tatica = (window.AITactic && typeof window.AITactic.obter === 'function'
    ? window.AITactic.obter(atual.taticaId) : null) || atual.tatica || null;
   if (!tatica || typeof tatica.processarTurno !== 'function') return;
   // PrepareWithLeaderPlan consulta ai.distanciaChebyshev mesmo quando apenas a
   // intencao de seguir o lider esta sendo avaliada. Se o turno disparar antes
   // do init (window.aiInimigo ainda nulo), mantem um motor local em cache.
   const ai = window.aiInimigo || this._aiOrganizacao
    || (this._aiOrganizacao = (window.PokemonAI && window.player ? new window.PokemonAI(window.player, false) : null));
   const acao = tatica.processarTurno(atual, null, ai, { lider: window.player, preThink: true });
   if (!acao || acao.tipo !== 'MOVE') return;
   const dest = window.dungeon && typeof window.dungeon.obterAtorEm === 'function'
    ? window.dungeon.obterAtorEm(acao.x, acao.y, atual) : null;
   if (!dest || dest.estaMorrendo) return;
   // IsEligibleToMove (DSceneZone.cs:1023): so puxa quem ainda pode agir neste
   // tier/faccao nesta rodada; ator que ja agiu nao deve ser reposicionado.
   this.ensureTurnProps(dest);
   if (dest.turnUsed || !this.canActorTakeAnotherTurnThisRound(dest)
    || !this.canCharacterMoveOnTier(dest, this.turnState.currentOrder.turnTier)) return;
   const list = this.turnState.turnToChar || [];
   const idxAtual = this.turnState.currentOrder.turnIndex || 0;
   const idxBloqueador = list.indexOf(dest);
   if (idxBloqueador > idxAtual + depth) {
    list.splice(idxBloqueador, 1);
    list.splice(idxAtual, 0, dest);
    this._organizarMovimentoIA(depth + 1);
   }
  }

  processNext() {
    if (this._processing) return;
    this._processing = true;
    try {
      this._ensureBootstrap();
      if (!this._garantirInicioSePronto()) {
        this._waitingActor = null; this._waitKind = null; this._waitTicks = 0; this._npcActionStarted = false; this._waitSince = 0;
        this._roundPhase = "idle";
        this.mudarEstado("AGUARDANDO_PLAYER", "Aguardando in?cio do jogo");
        return;
      }
      if (this._waitingActor) {
        const w = this._waitingActor;
        const waitedMs = this._waitSince ? (Date.now() - this._waitSince) : 0;
        const atorControlado = this.obterAtorControlado();
        const playerEmHurt = atorControlado && (atorControlado.acaoAtual === "Hurt" || atorControlado.acaoAtual === "Pain") && !atorControlado.animacaoConcluida && window.heroiHP > 0;
        // O guard adicional preserva o legado: com a opcao desligada, aliados NPC
        // continuam protegidos do timeout que so vale para atores nao controlados.
        if (w !== atorControlado && this.getFactionOfActor(w) !== TurnManager.Faction.PLAYER
            && (this.usandoEquipe() || !this._ehAliado(w))
            && (this._semInimigosPorPerto() || waitedMs > 1500)) {
          if (w && w.estaAndando) this._snapMovimentoAtor(w);
          this._waitingActor = null; this._waitKind = null; this._waitTicks = 0; this._npcActionStarted = false; this._waitSince = 0;
        } else if (w === atorControlado && waitedMs > 5000 && !playerEmHurt) {
          this._waitingActor = null; this._waitKind = null; this._waitTicks = 0; this._npcActionStarted = false; this._waitSince = 0;
        } else {
          return;
        }
      }

      let guard = 0;
      let resolveuRapido = 0;
      while (guard++ < 500) {
        const ator = this.moveToUsableTurn();
        if (!ator) return;

        const faction = this.getFactionOfActor(ator);
        if (faction === TurnManager.Faction.PLAYER) {
          this._syncStateWithCurrentActor(ator, { silent: resolveuRapido > 0 });
          return;
        }

        this._organizarMovimentoIA(0);
        const atorAtual = this.getCurrentTurnChar() || ator;

        const podeBatch = this._contextoFastBatchNpc();
        if (!podeBatch) {
          this._syncStateWithCurrentActor(atorAtual);
          this._startNpcAction(atorAtual, { immediate: false });
          return;
        }

        // Fast-batch canônico: resolve movimento/espera trivial de NPCs no mesmo ciclo,
        // sem monitor/RAF/setTimeout por ator. Para ao encontrar ação que exige espera
        // (skill/ataque/projétil/resolução pendente/charge/dash) ou ao chegar no jogador.
        this._syncStateWithCurrentActor(atorAtual, { silent: true });
        const res = this._startNpcAction(atorAtual, { immediate: true });
        if (!res || !res.completed) {
          // Entrou no fluxo normal de espera/monitoramento para este ator.
          return;
        }
        resolveuRapido++;

        // Segurança: cede ao event loop periodicamente para não travar o frame
        // caso haja muitos atores; o próximo tick continua o avanço rápido se ainda seguro.
        if (resolveuRapido % 40 === 0) {
          setTimeout(() => this.processNext(), 0);
          return;
        }
      }

      // Limite de segurança atingido: continua de forma assíncrona.
      setTimeout(() => this.processNext(), 0);
    } finally {
      this._processing = false;
    }
  }

  iniciarTurnoInimigos() { this.processNext(); }
  executarProximoAtaqueInimigo() { this.processNext(); }

  _finalizarRodadaInterna() {
    this._roundPhase = "map_turn_end";
    this._resetOrderForMapTurnEnd();

    if (window.statusEngine && typeof window.statusEngine.tickFimDaRodada === "function") {
      const alvos = [window.player, ...(window.listaInimigos || []), ...(window.listaAliados || [])];
      const seen = new Set();
      for (const ator of alvos) {
        if (!ator || seen.has(ator) || ator.estaMorrendo || ator.dead) continue;
        seen.add(ator);
        this.ensureTurnProps(ator);
        window.statusEngine.tickFimDaRodada(ator);
        // Canonico (Universal.json -> NaturalHungerEvent): 80/1000 por rodada apenas no lider.
        if (ator === window.player && window.fome && typeof window.fome.tickRodada === 'function') {
          try { window.fome.tickRodada(ator, { apenasLider: true }); } catch (_) { /* silencioso */ }
        }
        if (window.mapStatus && typeof window.mapStatus.tickAlvo === "function") window.mapStatus.tickAlvo(ator);
        if (ator === (window.player || window.player) && window.shopSystem && typeof window.shopSystem.tickFimRodada === 'function') {
          try { window.shopSystem.tickFimRodada(); } catch (_) {}
        }
        if (window.statStageEngine && typeof window.statStageEngine.tickVelocidade === "function") {
          // mod_speed.json canônico: CountDownState 20 — o estágio de Velocidade dura 20 turnos de mapa
          try { window.statStageEngine.tickVelocidade(ator); } catch (_) { /* silencioso */ }
        }
        if (window.REPEAT_HIT && ator._ultimaSkillRepetida != null && !ator._usouSkillNestaRodada) {
          const cfg = window.REPEAT_HIT[Number(ator._ultimaSkillRepetida)];
          if (cfg && cfg.everyTurn) { ator._repeticaoSkill = 0; ator._ultimaSkillRepetida = null; }
        }
        ator._usouSkillNestaRodada = false;
        // Rotação canônica de dano por turno: was_hurt_last_turn (tit_for_tat).
        // last_targeted_by (foiAlvejado) permanece "sticky" até lógica específica consumir/resetar.
        ator._foiFeridoUltimoTurno = !!ator._foiFeridoNesteTurno;
        ator._foiFeridoNesteTurno = false;
        if (ator.volateis && ator.volateis.last_targeted_by && typeof ator.volateis.last_targeted_by === 'object') {
          ator.volateis.last_targeted_by.contador = (Number(ator.volateis.last_targeted_by.contador) || 0) + 1;
        }
      }
    }

    if (window.regen && typeof window.regen.aplicarRegeneracaoRodada === "function") window.regen.aplicarRegeneracaoRodada();
    // Regenerator/Natural Cure (Data/Intrinsic): quando a contagio abaixa/HP cheio, o NPC e lider sentem o efeito no fim da rodada
    if (typeof window !== 'undefined' && window.abilities) {
      const alvosRg = [window.player]
        .concat(Array.isArray(window.listaAliados) ? window.listaAliados : [])
        .concat(Array.isArray(window.listaInimigos) ? window.listaInimigos : [])
        .filter(a => a && !a.estaMorrendo && !a.dead);
      for (const a of alvosRg) {
        // OnTurnEnds unificado em abilities.js: tickEndTurn (Dry Skin 1/8,
        // Slush Rush, clima) e tickRegenerator uma vez cada. Nao replicar
        // efeitos aqui, sob pena de dano/cura duplos.
        try { if (typeof window.abilities.onTurnEnds === 'function') window.abilities.onTurnEnds(a, { rodada: this.numeroRodada }); } catch (_) { /* silencioso */ }
      }
    }
    if (window.hud && typeof window.hud.atualizarHPDisplay === "function") window.hud.atualizarHPDisplay();
    if (window.respawnInimigos && typeof window.respawnInimigos.verificarReposicao === "function") window.respawnInimigos.verificarReposicao(this.numeroRodada);

    // TimeLimit e uma regra do mapa por andar, nao da campanha: tick antes de
    // avancar a rodada, sem confundir com totalTurns (persistido no save).
    if (window.timeLimit && typeof window.timeLimit.tick === "function") window.timeLimit.tick();
    this.numeroRodada++;
    this.totalTurns++;
    this.resetRound();
    this._roundPhase = "idle";
    this.mudarEstado("AGUARDANDO_PLAYER", "A??o do jogador liberada");

    // Fase 2: charge pendente vale para qualquer combatente (antes so o lider).
    const atoresPendentes = [];
    if (window.player) atoresPendentes.push(window.player);
    for (const lista of [window.listaAliados, window.listaInimigos]) {
      if (!Array.isArray(lista)) continue;
      for (const ator of lista) if (ator && !atoresPendentes.includes(ator)) atoresPendentes.push(ator);
    }
    const motor = window.skillLogicEngine || window.skillLogic;
    if (motor && typeof motor.calcularEExecutarAtaque === "function") {
      for (const atorPend of atoresPendentes) {
        if (atorPend.estaMorrendo || !Number.isFinite(atorPend.acaoChargePendente)) continue;
        const pendId = atorPend.acaoChargePendente;
        atorPend.acaoChargePendente = null;
        let alvoReal = null;
        if (atorPend === window.player) {
          if (typeof window.alvoNaVisaoDoOlhar === "function") alvoReal = window.alvoNaVisaoDoOlhar(atorPend);
          if (!alvoReal && Array.isArray(window.listaInimigos)) alvoReal = window.listaInimigos.find(e => e && !e.estaMorrendo) || null;
        } else {
          alvoReal = (window.player && !window.player.estaMorrendo) ? window.player : null;
        }
        motor.calcularEExecutarAtaque(pendId, atorPend, alvoReal, { pularCustoPP: true });
        if (atorPend === window.player) {
          this.registrarAcaoJogador(true, { autoCharge: true });
          return true;
        }
      }
    }
    return false;
  }

  processMapTurnEnd() { this.finalizarRodadaCompleta(); }

  finalizarRodadaCompleta() {
    const acionouAuto = this._finalizarRodadaInterna();
    if (!acionouAuto) this.processNext();
  }
}

window.turnos = new TurnManager();
window.obterAtorControlado = () => (window.turnos && typeof window.turnos.obterAtorControlado === 'function' ? window.turnos.obterAtorControlado() : window.player);
setTimeout(() => {
  try { window.turnos?._ensureBootstrap?.(); window.turnos?.processNext?.(); } catch (_) {}
}, 0);
setInterval(() => {
  try {
    const tm = window.turnos;
    if (!tm) return;
    if (!tm._jogoPronto || !tm._jogoPronto()) return;
    if (!tm._waitingActor) return;
    const waitedMs = tm._waitSince ? (Date.now() - tm._waitSince) : 0;
    const ocupadoCharge = tm._waitingActor && (Number.isFinite(tm._waitingActor.acaoChargePendente) || !!tm._waitingActor.rushPendente);
    if (waitedMs < (ocupadoCharge ? 2400 : 1200)) return;
    const player = window.player;
    if (tm._waitingActor !== player) {
      if (tm._waitingActor.estaAndando) tm._snapMovimentoAtor(tm._waitingActor);
      tm._waitingActor = null; tm._waitKind = null; tm._waitTicks = 0; tm._npcActionStarted = false; tm._waitSince = 0;
      tm.processNext();
    } else if (waitedMs > 6000) {
      tm._waitingActor = null; tm._waitKind = null; tm._waitTicks = 0; tm._npcActionStarted = false; tm._waitSince = 0;
      tm.processNext();
    }
  } catch (_) {}
}, 500);
// Se o jogo iniciar depois, garante que o sistema de turnos comece sem precisar de a??o pr?via
setInterval(() => {
  try {
    const tm = window.turnos;
    if (!tm || !tm._jogoPronto || !tm._jogoPronto()) return;
    if (!tm._turnosIniciados) { tm.processNext(); return; }
    if (!tm._waitingActor && !tm._processing && tm.estadoAtual === "AGUARDANDO_PLAYER") {
      // sem for?ar spam; processNext ? idempotente quando j? est? no turno do jogador
      // mas se por algum motivo a fila n?o estiver pronta, processa
      const atual = tm.getCurrentTurnChar ? tm.getCurrentTurnChar() : null;
      if (!atual) tm.processNext();
    }
  } catch (_) {}
}, 300);
