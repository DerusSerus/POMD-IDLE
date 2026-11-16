// Entidades do jogo (reconstrução funcional de base após perda de arquivo)
// Mantém APIs principais usadas por player, IA, turnos, render, combate e SkillLogic.

class Personagem {
  constructor(gx, gy, nome, configFunc) {
    this.gridX = Number(gx) || 0;
    this.gridY = Number(gy) || 0;
    this.nome = nome || "Pokemon";
    this.configFunc = (typeof configFunc === "function") ? configFunc : () => (configFunc || {});
    this.config = null;
    this._aplicarConfig(this.configFunc());

    this.pixelX = this.gridX * 24;
    this.pixelY = this.gridY * 24;

    this.nivel = 1;
    this.vidaMaximaBase = 20;
    this.vidaMaximaExtra = 0;
    this.hpAtual = this.obterVidaMaxima();
    this.estaMorrendo = false;
    this.dead = false;

    // Estado visual/animação
    this.direcao = "Down";
    this.linha = 0; // índice de direção no sheet
    this.coluna = 0;
    this.acaoAtual = "Idle";
    this.sheetAtual = null;
    this.animacaoLoop = true;
    this.animacaoConcluida = true;
    this.contadorDuracaoFrame = 0;
    this._frameTicks = 8;

    // Combate/turno
    this.travadoNoAtaque = false;
    this.ataquePendente = null;
    this.emoticonBumpAlvos = null;
    this.emoticonBumpUntil = 0;

    // Movimento/investida
    this.alvoMovimentoX = this.pixelX;
    this.alvoMovimentoY = this.pixelY;
    this.velocidadeMovimento = 1.5;
    this.movendo = false;
    this.rushPendente = null;
    this._investida = null;
    this.alturaVoo = 0;

    // Status e modificadores básicos
    this.statusAtual = null;
    this.statusCount = 0;
    this.statusTickCount = 0;
    this.statusAttackedThisTurn = false;
    this.statusWalkedThisTurn = false;
    this.paralyzeRecent = false;
    this.tiposElementais = ["NORMAL"];
    this.atkFisicoUsuario = 10;
    this.atkMagicoUsuario = 10;
    this.defFisicaAlvo = 10;
    this.defMagicaAlvo = 10;
    this.expYield = 0;

    // Atributos auxiliares usados por sistemas diversos
    this.offsetSheets = {};
    this.shadowSheets = {};
    this.sheets = {};
    this._animTimers = {};

    this._carregarSheetsBasicos();
  }

  _aplicarConfig(cfg) {
    this.config = cfg || {};
    if (this.config.ShadowSize != null) this.shadowSize = Number(this.config.ShadowSize);
    // Dimensões padrão; podem ser sobrescritas por dados de sheet
    if (!this.fw) this.fw = 24;
    if (!this.fh) this.fh = 24;
  }

  _carregarSheetsBasicos() {
    // Tenta carregar sheets simples por convenção (Idle/Walk/Attack/Hurt) se existirem em assets
    const base = String(this.nome || "").toLowerCase();
    const tryLoad = (acao, path) => {
      try {
        const img = new Image();
        img.src = path;
        this.sheets[acao] = img;
      } catch (_) {}
    };
    // Convenções comuns do projeto; se não existir, render pode lidar com null
    tryLoad("Idle", `SpriteCollab/sprite/${base}/Idle-Anim.png`);
    tryLoad("Walk", `SpriteCollab/sprite/${base}/Walk-Anim.png`);
    tryLoad("Attack", `SpriteCollab/sprite/${base}/Attack-Anim.png`);
    tryLoad("Hurt", `SpriteCollab/sprite/${base}/Hurt-Anim.png`);
    if (this.sheets.Idle) this.sheetAtual = this.sheets.Idle;
  }

  obterVidaMaxima() {
    return Math.max(1, (Number(this.vidaMaximaBase) || 1) + (Number(this.vidaMaximaExtra) || 0));
  }

  _hpAtualDe(ent) {
    if (!ent) return 0;
    if (typeof ent.hpAtual === "number") return ent.hpAtual;
    if (typeof window !== "undefined" && ent === window.player && typeof window.heroiHP === "number") return window.heroiHP;
    return 0;
  }

  _setHpAtual(ent, valor) {
    if (!ent) return;
    const v = Math.max(0, Number(valor) || 0);
    if (typeof window !== "undefined" && ent === window.player) {
      window.heroiHP = v;
      ent.hpAtual = v;
    } else {
      ent.hpAtual = v;
    }
  }

  registrarDanoRecebido(_qtd) { /* hook para sistemas futuros */ }

  receberDano(quantidade) {
    if (this.estaMorrendo) return;
    const dano = Math.max(0, Number(quantidade) || 0);
    if (typeof window !== "undefined" && this === window.player) {
      window.heroiHP = Math.max(0, (Number(window.heroiHP) || 0) - dano);
      this.hpAtual = window.heroiHP;
    } else {
      this.hpAtual = Math.max(0, (Number(this.hpAtual) || 0) - dano);
    }
    this.registrarDanoRecebido(dano);
    this.definirAnimacao("Hurt", { loop: false });
    if (this.hpAtual <= 0) this.morrer();
  }

  curar(quantidade) {
    const q = Math.max(0, Number(quantidade) || 0);
    if (q <= 0) return;
    const max = this.obterVidaMaxima();
    const atual = (typeof window !== "undefined" && this === window.player && typeof window.heroiHP === "number") ? window.heroiHP : (Number(this.hpAtual) || 0);
    const novo = Math.min(max, atual + q);
    this._setHpAtual(this, novo);
  }

  morrer() {
    if (this.estaMorrendo) return;
    this.estaMorrendo = true;
    this.dead = true;
    this.travadoNoAtaque = false;
    this.ataquePendente = null;
    // Remoção de listas é tratada por outros sistemas (turnos/respawn/UI) quando detectam estaMorrendo
  }

  atualizarDirecaoOlhar(dx, dy) {
    const adx = Math.abs(Number(dx) || 0), ady = Math.abs(Number(dy) || 0);
    let dir = this.direcao || "Down";
    if (adx === 0 && ady === 0) return;
    if (ady > adx) dir = dy < 0 ? "Up" : "Down";
    else if (adx > ady) dir = dx < 0 ? "Left" : "Right";
    else {
      // diagonal: prioriza vertical para mapa de 8 direções simplificado
      dir = dy < 0 ? "Up" : "Down";
    }
    this.direcao = dir;
    const mapa = { Down: 0, DownRight: 1, Right: 2, UpRight: 3, Up: 4, UpLeft: 5, Left: 6, DownLeft: 7 };
    if (mapa[dir] != null) this.linha = mapa[dir];
  }

  definirAnimacao(nome, opcoes = {}) {
    const acao = String(nome || "Idle");
    this.acaoAtual = acao;
    const sheet = this.sheets && this.sheets[acao] ? this.sheets[acao] : (this.sheets && this.sheets.Idle ? this.sheets.Idle : this.sheetAtual);
    if (sheet) this.sheetAtual = sheet;
    this.animacaoLoop = !!opcoes.loop || acao === "Idle" || acao === "Walk";
    this.animacaoConcluida = (acao === "Idle" || acao === "Walk");
    this.coluna = Number(opcoes.frameInicial) || 0;
    this.contadorDuracaoFrame = 0;
    return true;
  }

  definirAnimacaoParaGolpe(actionType, opcoes = {}) {
    // Mapeamento simplificado; sistemas mais completos podem sobrescrever
    const at = Number(actionType);
    let nome = "Attack";
    if (at === 6) nome = "Charge";
    else if (at === 42) nome = "Rotate";
    else if (at === 5 || at === 8) nome = "Attack";
    else if (at === 17 || at === 18) nome = "Shoot";
    return this.definirAnimacao(nome, opcoes);
  }

  podeMoverPara(nx, ny) {
    if (typeof window === "undefined" || !window.dungeon) return true;
    try {
      if (typeof window.dungeon.verificarChaoCaminhavel === "function" && !window.dungeon.verificarChaoCaminhavel(nx, ny)) return false;
    } catch (_) {}
    // colisão simples com entidades
    const todos = [];
    if (window.player) todos.push(window.player);
    if (Array.isArray(window.listaInimigos)) todos.push(...window.listaInimigos);
    if (Array.isArray(window.listaAliados)) todos.push(...window.listaAliados);
    for (const e of todos) {
      if (!e || e === this || e.estaMorrendo) continue;
      if (e.gridX === nx && e.gridY === ny) return false;
    }
    return true;
  }

  moverPara(nx, ny, opcoes = {}) {
    const x = Number(nx), y = Number(ny);
    if (!Number.isFinite(x) || !Number.isFinite(y)) return false;
    if (!opcoes.forcar && !this.podeMoverPara(x, y)) return false;
    const dx = x - this.gridX, dy = y - this.gridY;
    this.atualizarDirecaoOlhar(dx, dy);
    this.gridX = x; this.gridY = y;
    this.alvoMovimentoX = x * 24;
    this.alvoMovimentoY = y * 24;
    this.movendo = true;
    this.definirAnimacao("Walk", { loop: true });
    return true;
  }

  iniciarInvestida(tx, ty, _afterImage) {
    const x = Number(tx), y = Number(ty);
    if (!Number.isFinite(x) || !Number.isFinite(y)) return false;
    this._investida = { tx: x, ty: y };
    return this.moverPara(x, y, { forcar: true });
  }

  _atualizarMovimento() {
    const dx = this.alvoMovimentoX - this.pixelX;
    const dy = this.alvoMovimentoY - this.pixelY;
    const dist = Math.hypot(dx, dy);
    if (dist <= this.velocidadeMovimento) {
      this.pixelX = this.alvoMovimentoX;
      this.pixelY = this.alvoMovimentoY;
      this.movendo = false;
      if (this._investida) {
        this._investida = null;
        // aterrissagem de dash/investida: SkillLogic pode tratar via callbacks próprios; aqui apenas sinaliza idle
      }
      if (this.acaoAtual === "Walk") this.definirAnimacao("Idle", { loop: true });
      return;
    }
    this.pixelX += (dx / dist) * this.velocidadeMovimento;
    this.pixelY += (dy / dist) * this.velocidadeMovimento;
    this.movendo = true;
  }

  obterTicksFrameAtual(_configAtual, duracoes) {
    if (Array.isArray(duracoes) && duracoes.length) {
      const v = Number(duracoes[Math.min(this.coluna || 0, duracoes.length - 1)]);
      if (Number.isFinite(v) && v > 0) return v;
    }
    if (this.acaoAtual === "Walk" && this.movendo) return 4; // aproximação
    return 8;
  }

  _avancarAnimacao() {
    // Avanço simples de frames; sistemas específicos (AnimDataLoader) podem refinar
    this.contadorDuracaoFrame = (this.contadorDuracaoFrame || 0) + 1;
    const ticks = this.obterTicksFrameAtual(null, null);
    if (this.contadorDuracaoFrame < ticks) return;
    this.contadorDuracaoFrame = 0;

    // Sem metadados detalhados de frames, usa heurística por ação
    const maxFramesPorAcao = { Idle: 4, Walk: 6, Attack: 6, Hurt: 4, Charge: 4, Rotate: 4, Shoot: 4 };
    const max = maxFramesPorAcao[this.acaoAtual] || 4;
    this.coluna = (this.coluna || 0) + 1;
    if (this.coluna >= max) {
      if (this.animacaoLoop || this.acaoAtual === "Idle" || this.acaoAtual === "Walk") {
        this.coluna = 0;
        this.animacaoConcluida = (this.acaoAtual === "Idle" || this.acaoAtual === "Walk");
      } else {
        this.coluna = Math.max(0, max - 1);
        this.animacaoConcluida = true;
        // fim de ação não-loop: retorna a idle se não houver ataque pendente ativo
        if (!this.ataquePendente || this.ataquePendente.aplicado) {
          if (this.acaoAtual === "Hurt" || this.acaoAtual === "Attack" || this.acaoAtual === "Shoot" || this.acaoAtual === "Rotate") {
            this.definirAnimacao(this.movendo ? "Walk" : "Idle", { loop: true });
          }
        }
      }
    }
  }

  // API de ataque usada por SkillLogic/turnos/combate
  dispararAtaque(alvo, danoOuInfo) {
    let info = danoOuInfo;
    if (typeof danoOuInfo === "number") info = { dano: danoOuInfo, alvos: alvo ? [alvo] : [] };
    info = info && typeof info === "object" ? info : {};
    const alvos = Array.isArray(info.alvos) ? info.alvos.filter(a => a && !a.estaMorrendo) : (alvo ? [alvo] : []);
    const danosPorAlvo = Array.isArray(info.danosPorAlvo) ? info.danosPorAlvo.slice() : alvos.map(() => Number(info.dano) || 0);
    const strikes = Math.max(1, Number(info.strikes) || 1);
    const fila = [];
    for (let s = 1; s <= strikes; s++) {
      for (let i = 0; i < Math.max(1, alvos.length || 1); i++) {
        fila.push({ strike: s, alvoIndex: alvos.length ? i : -1, aplicado: false });
      }
    }
    this.ataquePendente = {
      aplicado: false,
      idSkill: info.idSkill != null ? Number(info.idSkill) : 0,
      alvo: alvos[0] || null,
      alvos,
      danosPorAlvo,
      dano: Number(info.dano) || 0,
      strikes,
      fila,
      _filaIndex: 0,
      _faseStrike: null,
      _atrasoRestante: 0,
      atrasoDanoTicks: Number(info.atrasoDanoTicks) || 0,
      elementoSkill: info.elementoSkill || null,
      statusExtra: info.statusExtra || null,
      hitboxType: info.hitboxType || null,
      categoriaAtaque: info.categoriaAtaque,
      tipoAtaque: info.tipoAtaque,
      statusAplicado: false
    };
    this.travadoNoAtaque = true;
    this.animacaoConcluida = false;
    if (this.acaoAtual === "Idle" || this.acaoAtual === "Walk") this.definirAnimacao("Attack", { loop: false });
  }

  dispararVfxDeStrike(_skillId, _alvo) { /* compatibilidade: VFX tratado por SkillLogic/effectManager */ }

  reaplicarPoseDeStrike(_strikeIndex, _totalStrikes) {
    // Heurística: reinicia pose de ataque para multi-hit
    if (this.acaoAtual !== "Hurt") this.definirAnimacao("Attack", { loop: false });
  }

  _aplicarDanoPendente() {
    const pend = this.ataquePendente;
    if (!pend || pend.aplicado) return;
    if (!Array.isArray(pend.fila) || pend.fila.length === 0) {
      this._finalizarAtaquePendente();
      return;
    }

    // atraso global antes do primeiro dano (projétil/arremesso)
    if (Number(pend._atrasoRestante) > 0) {
      pend._atrasoRestante -= 1;
      return;
    }

    const idx = Number(pend._filaIndex) || 0;
    if (idx >= pend.fila.length) {
      this._finalizarAtaquePendente();
      return;
    }
    const item = pend.fila[idx];
    if (!item || item.aplicado) {
      pend._filaIndex = idx + 1;
      return;
    }

    const t = (item.alvoIndex >= 0 && Array.isArray(pend.alvos)) ? pend.alvos[item.alvoIndex] : (pend.alvo || null);
    const idPendenteSkill = pend.idSkill;
    const fichaPendente = (typeof window !== "undefined" && window.skillDataBank && typeof window.skillDataBank.obterFichaTecnica === "function")
      ? window.skillDataBank.obterFichaTecnica(idPendenteSkill)
      : (pend.ficha || null);
    const strikes = Math.max(1, Number(pend.strikes) || 1);
    const multiStrike = strikes > 1;
    const tipoHitboxPendente = String(pend.hitboxType || "");
    const projetilMulti = multiStrike && (tipoHitboxPendente === "ProjectileAction" || tipoHitboxPendente === "ThrowAction");

    // Reaplica pose em strikes seguintes
    if (multiStrike && Number(item.strike) > 1 && pend._faseStrike !== item.strike) {
      this.reaplicarPoseDeStrike(Number(item.strike), strikes);
      pend._faseStrike = item.strike;
    }

    // Disparo visual por strike para projéteis multi-hit (quando aplicável)
    const arremessoJaReaplicado = tipoHitboxPendente === "ThrowAction" && Number(item.strike) > 1;
    if (projetilMulti && !arremessoJaReaplicado && typeof window !== "undefined" && window.skillLogicEngine && typeof window.skillLogicEngine.dispararVfxDeStrike === "function") {
      try { window.skillLogicEngine.dispararVfxDeStrike(this, idPendenteSkill, t); } catch (_) {}
    }

    // Fase A (impacto visual) multi-hit corpo a corpo
    if (multiStrike && !projetilMulti && t && !t.estaMorrendo && typeof window !== "undefined" && window.effectManager) {
      try {
        if (typeof window.effectManager.playSkillTileFx === "function") window.effectManager.playSkillTileFx(Number(idPendenteSkill), [t], this);
        if (typeof window.effectManager.playSkillHitFx === "function") window.effectManager.playSkillHitFx(Number(idPendenteSkill), [t], this);
      } catch (_) {}
    }

    // Dano deste alvo/strike
    let danoDoAlvo = 0;
    if (item.alvoIndex >= 0 && Array.isArray(pend.danosPorAlvo) && Number.isFinite(Number(pend.danosPorAlvo[item.alvoIndex]))) {
      danoDoAlvo = Number(pend.danosPorAlvo[item.alvoIndex]) || 0;
    } else {
      danoDoAlvo = Number(pend.dano) || 0;
    }

    // TileFX/HitFX no impacto de projétil multi-hit
    if (projetilMulti && t && !t.estaMorrendo && Number.isFinite(Number(idPendenteSkill)) && typeof window !== "undefined" && window.effectManager) {
      try {
        if (typeof window.effectManager.playSkillTileFx === "function") window.effectManager.playSkillTileFx(Number(idPendenteSkill), [t], this);
        if (typeof window.effectManager.playSkillHitFx === "function") window.effectManager.playSkillHitFx(Number(idPendenteSkill), [t], this);
      } catch (_) {}
    }

    // Fase 5 (onda 2): BEFORE_HITS por strike/alvo.
    if (typeof window !== "undefined" && window.battleEventDispatcher && typeof window.battleEventDispatcher.despacharFase === "function") {
      try {
        const _ctxBH = window.battleEventDispatcher.criarContexto({ atacante: this, alvo: t, alvos: t ? [t] : [], ficha: fichaPendente, skillId: Number(idPendenteSkill), strikeIndex: Number(item && item.strike) || 1, strikes: strikes, dano: danoDoAlvo, tile: (t ? { x: t.gridX, y: t.gridY } : null) });
        window.battleEventDispatcher.despacharFase(window.battleEventDispatcher.FASES.BEFORE_HITS, _ctxBH);
      } catch (_) {}
    }

    // Acerto simplificado
    let acertou = true;
    try {
      if (fichaPendente && fichaPendente.hitbox && Number(fichaPendente.hitbox.hitRate) === 0) acertou = true; // fallback permissivo
    } catch (_) {}

    // Aplica dano
    if (acertou && t && !t.estaMorrendo && danoDoAlvo > 0) {
      try {
        if (typeof t.receberDano === "function") t.receberDano(danoDoAlvo);
        else if (typeof t.hpAtual === "number") t.hpAtual = Math.max(0, t.hpAtual - danoDoAlvo);
      } catch (_) {}

      // Número flutuante
      try {
        if (typeof window !== "undefined" && Array.isArray(window.danosFlutuantes)) {
          window.danosFlutuantes.push({
            x: (t.pixelX || 0) + 12,
            y: (t.pixelY || 0) - 2,
            texto: String(danoDoAlvo),
            cor: "#ffffff",
            opacidade: 1,
            vidaMaximaTicks: 60
          });
        }
      } catch (_) {}
    }

    // Efeitos por alvo (skillEffects/statusExtra) no acerto
    if (acertou && t && !t.estaMorrendo) {
      try {
        if (typeof window !== "undefined" && window.skillEffects && Number.isFinite(Number(idPendenteSkill)) && typeof window.skillEffects.aplicarEm === "function") {
          window.skillEffects.aplicarEm(this, t, Number(idPendenteSkill), danoDoAlvo);
        } else if (typeof window !== "undefined" && window.statusEngine && pend.statusExtra && typeof window.statusEngine.rolarStatusEmHit === "function") {
          window.statusEngine.rolarStatusEmHit(this, t, pend.statusExtra);
        }
      } catch (_) {}
    }

    // TileFX/HitFX para golpes não multi-hit
    if (acertou && !multiStrike && t && !t.estaMorrendo && Number.isFinite(Number(idPendenteSkill)) && typeof window !== "undefined" && window.effectManager) {
      try {
        if (typeof window.effectManager.playSkillTileFx === "function") window.effectManager.playSkillTileFx(Number(idPendenteSkill), [t], this);
        if (typeof window.effectManager.playSkillHitFx === "function") window.effectManager.playSkillHitFx(Number(idPendenteSkill), [t], this);
      } catch (_) {}
    }

    // Explosão por alvo/tile
    if (t && Number.isFinite(Number(idPendenteSkill)) && typeof window !== "undefined" && window.effectManager
      && String(pend.hitboxType || "") !== "ThrowAction"
      && Number(item && item.strike || 1) === 1
      && typeof window.effectManager.playSkillExplosao === "function") {
      if (typeof window.battleEventDispatcher !== "undefined" && window.battleEventDispatcher && typeof window.battleEventDispatcher.despacharFase === "function") {
        try {
          const _ctxExp = window.battleEventDispatcher.criarContexto({ atacante: this, alvo: t, alvos: t ? [t] : [], ficha: fichaPendente, skillId: Number(idPendenteSkill), strikeIndex: Number(item && item.strike) || 1, strikes: strikes, tile: { x: t.gridX, y: t.gridY } });
          window.battleEventDispatcher.despacharFase(window.battleEventDispatcher.FASES.BEFORE_EXPLOSIONS, _ctxExp);
          window.battleEventDispatcher.despacharFase(window.battleEventDispatcher.FASES.ON_HIT_TILES, _ctxExp);
        } catch (_) {}
      }
      try { window.effectManager.playSkillExplosao(Number(idPendenteSkill), t, this); } catch (_) {}
    }

    // Fase 5 (onda 2/7): ON_HITS e ELEMENT_EFFECTS por strike/alvo.
    if (typeof window !== "undefined" && window.battleEventDispatcher && typeof window.battleEventDispatcher.despacharFase === "function") {
      try {
        const _ctxOH = window.battleEventDispatcher.criarContexto({ atacante: this, alvo: t, alvos: t ? [t] : [], ficha: fichaPendente, skillId: Number(idPendenteSkill), strikeIndex: Number(item && item.strike) || 1, strikes: strikes, dano: danoDoAlvo, tile: (t ? { x: t.gridX, y: t.gridY } : null), flags: { acertou: !!acertou } });
        window.battleEventDispatcher.despacharFase(window.battleEventDispatcher.FASES.ON_HITS, _ctxOH);
        window.battleEventDispatcher.despacharFase(window.battleEventDispatcher.FASES.ELEMENT_EFFECTS, _ctxOH);
      } catch (_) {}
    }

    // Marca strike como aplicado e avança fila
    item.aplicado = true;
    pend._filaIndex = idx + 1;

    // Pequena pausa entre strikes (heurística)
    if (pend._filaIndex < pend.fila.length) {
      pend._atrasoRestante = 6;
    } else {
      this._finalizarAtaquePendente();
    }
  }

  _finalizarAtaquePendente() {
    const pend = this.ataquePendente;
    if (!pend || pend.aplicado) {
      this.travadoNoAtaque = false;
      return;
    }

    // Fase 5 (onda 2): AFTER_ACTIONS ao finalizar a sequência de ação/ataque.
    if (typeof window !== "undefined" && window.battleEventDispatcher && typeof window.battleEventDispatcher.despacharFase === "function") {
      try {
        const fichaPend = (window.skillDataBank && typeof window.skillDataBank.obterFichaTecnica === "function") ? window.skillDataBank.obterFichaTecnica(Number(pend.idSkill)) : null;
        const _ctxAA = window.battleEventDispatcher.criarContexto({ atacante: this, alvo: pend.alvo || null, alvos: Array.isArray(pend.alvos) ? pend.alvos : (pend.alvo ? [pend.alvo] : []), ficha: fichaPend, skillId: Number(pend.idSkill), strikes: Number(pend.strikes) || 1 });
        window.battleEventDispatcher.despacharFase(window.battleEventDispatcher.FASES.AFTER_ACTIONS, _ctxAA);
      } catch (_) {}
    }

    // Aplica efeitos "user" finais apenas uma vez
    if (typeof window !== "undefined" && window.skillEffects && Number.isFinite(Number(pend.idSkill)) && typeof window.skillEffects.executarEfeitosFinaisAtaque === "function") {
      try { window.skillEffects.executarEfeitosFinaisAtaque(this, Number(pend.idSkill)); } catch (_) {}
    }

    pend.aplicado = true;
    this.travadoNoAtaque = false;

    // Emoticon bump nos alvos
    if (Array.isArray(pend.alvos)) {
      const ate = Date.now() + 1600;
      for (const a of pend.alvos) {
        if (a && !a.estaMorrendo) a.emoticonBumpUntil = ate;
      }
    }

    // Retorna a idle/walk
    if (!this.movendo) this.definirAnimacao("Idle", { loop: true });
    else this.definirAnimacao("Walk", { loop: true });
    this.animacaoConcluida = true;
  }

  atualizarEAnimar() {
    if (this.estaMorrendo) return;

    // Processa movimento/investida
    this._atualizarMovimento();

    // Processa ataque pendente (fila/atrasos) durante animação/tempo
    if (this.ataquePendente && !this.ataquePendente.aplicado) {
      // inicia atraso global se configurado
      if (Number(this.ataquePendente.atrasoDanoTicks) > 0 && !Number.isFinite(this.ataquePendente._atrasoRestante)) {
        this.ataquePendente._atrasoRestante = this.ataquePendente.atrasoDanoTicks;
      }
      // aplica passo(s) do pendente; para simplificar, tenta uma vez por tick
      this._aplicarDanoPendente();
    } else {
      this.travadoNoAtaque = !!(this.ataquePendente && !this.ataquePendente.aplicado);
    }

    // Avança animação
    this._avancarAnimacao();

    // Se animação terminou e há ataque pendente ainda não finalizado por fila (fallback)
    if (this.animacaoConcluida && this.ataquePendente && !this.ataquePendente.aplicado) {
      // tenta finalizar se fila já acabou
      const pend = this.ataquePendente;
      if (Array.isArray(pend.fila) && (Number(pend._filaIndex) || 0) >= pend.fila.length) {
        this._finalizarAtaquePendente();
      }
    }

    // Se não há ataque pendente, idle/walk coerente
    if (!this.ataquePendente || this.ataquePendente.aplicado) {
      this.travadoNoAtaque = false;
      if (!this.movendo && (this.acaoAtual === "Walk" || this.acaoAtual === "Attack" || this.acaoAtual === "Shoot")) {
        // mantém idle para estados de repouso
        if (this.acaoAtual === "Attack" || this.acaoAtual === "Shoot") this.definirAnimacao("Idle", { loop: true });
      }
    }
  }
}

class InimigoSelvagem extends Personagem {
  constructor(gx, gy, nome, configFunc) {
    super(gx, gy, nome, configFunc);
    this.ehInimigo = true;
    this.nivel = 1;
    // Stats básicos iniciais (podem ser ajustados por sistemas de spawn/species)
    this.vidaMaximaBase = 20;
    this.hpAtual = this.obterVidaMaxima();
    this.expYield = 10;
  }
}

if (typeof window !== "undefined") {
  window.Personagem = Personagem;
  window.InimigoSelvagem = InimigoSelvagem;
}
