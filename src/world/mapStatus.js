// =========================================================================
// MOTOR DE MAP STATUS / CLIMA (canonico PMDO - multiplos status simultaneos)
// Equivalente a Map.Status (Dictionary<string, MapStatus>) do RogueEssence/PMDC.
//
// Regras canonicas:
// - Status do grupo MapWeatherState (clima e terrenos) substituem apenas uns aos outros
//   (ReplaceStatusGroupEvent), mas coexistem com Gravity, Rooms (Trick/Wonder/Magic),
//   Inverse, Scanner, Shopping, ShopSecurity, Thief, IntrusionCheck, MonsterMansion etc.
// - MapCountDownState.Counter = 50 por padrao; MapTickState.Counter anda (n+1)%10 por rodada
//   e WeatherDamage/WeatherHeal atuam quando tickDaRodada % 5 === 0 (MaxHP/12).
// - Defog (limpar()) remove apenas MapWeatherState; limpar({ tudo: true }) limpa o andar inteiro.
// =========================================================================

const MAP_STATUS_DEF = Object.freeze({
  sunny: { nomePt: 'Ensolarado', tint: 'rgba(255, 220, 90, 0.12)', icone: '' },
  rain: { nomePt: 'Chuva', tint: 'rgba(80, 140, 255, 0.13)', icone: '' },
  sandstorm: { nomePt: 'Tempestade de Areia', icone: '', tint: 'rgba(190, 150, 60, 0.16)' },
  hail: { nomePt: 'Granizo', tint: 'rgba(150, 200, 255, 0.14)', icone: '' },
  snow: { nomePt: 'Neve', tint: 'rgba(190, 225, 255, 0.14)', icone: '' },
  // Canonico (Data/MapStatus/fog.json): OverlayEmitter AnimIndex "Fog",
  // Color 51,51,51,102 (0.4), Layer 4 (Topo), FrameTime 3, 50 turnos.
  fog: { nomePt: 'Neblina', tint: 'rgba(51, 51, 51, 0.4)', icone: '', overlay: 'fog' },
  gravity: { nomePt: 'Gravidade', tint: 'rgba(150, 150, 150, 0.12)', icone: '' },
  electric_terrain: { nomePt: 'Terreno Eletrico', tint: 'rgba(255, 240, 120, 0.12)', icone: '' },
  grassy_terrain: { nomePt: 'Terreno Grama', tint: 'rgba(120, 220, 120, 0.12)', icone: '' },
  misty_terrain: { nomePt: 'Terreno Nevoa', tint: 'rgba(255, 150, 220, 0.12)', icone: '' },
  psychic_terrain: { nomePt: 'Terreno Psiquico', tint: 'rgba(180, 120, 255, 0.12)', icone: '' },
  magic_room: { nomePt: 'Sala Magica', tint: 'rgba(120, 240, 255, 0.10)', icone: '' },
  trick_room: { nomePt: 'Sala Trick', tint: 'rgba(220, 120, 255, 0.12)', icone: '' },
  wonder_room: { nomePt: 'Sala Maravilha', tint: 'rgba(170, 120, 255, 0.12)', icone: '' },
  // Canonico (Data/MapStatus/inverse.json): InverseEvent inverte a efetividade de tipos.
  inverse: { nomePt: 'Inversao', tint: 'rgba(76, 76, 76, 0.30)', icone: '' },
  // Canonico (MapStatusInfo.cs ii==41): Scanner da visao total a Faction.Player.
  scanner: { nomePt: 'Scanner', tint: 'rgba(0, 0, 0, 0)', icone: '' }
});
window.MAP_STATUS_DEF = MAP_STATUS_DEF;

// MapWeatherState do dump: identifica os MapStatus que ReplaceStatusGroupEvent (Defog/Clear) remove.
const MAP_WEATHER_IDS = new Set([
  'sunny', 'rain', 'sandstorm', 'hail', 'snow', 'fog',
  'electric_terrain', 'grassy_terrain', 'misty_terrain', 'psychic_terrain'
]);
// RepeatMethod MapStatusToggleEvent: usar a sala de novo desliga o efeito.
const MAP_TOGGLE_IDS = new Set(['trick_room', 'wonder_room', 'magic_room']);
// Status de sistema/andar sem expiracao curta padrao (loja, roubo, monster mansion).
const MAP_PERSISTENT_IDS = new Set(['thief', 'shopping', 'shop_security', 'intrusion_check', 'monster_mansion']);
// MapStatusData de clima/terreno: MapCountDownState.Counter = 50.
const MAP_STATUS_TURNOS_PADRAO = 50;

class MapStatusEngine {
  constructor() {
    console.log(' [MAPSTATUS] Motor de clima/terreno inicializado (multi-status canonico).');
    this.ativos = new Map();
    this._idPrincipal = null;
    this._fogTile = null;
    if (typeof window !== 'undefined' && typeof Image !== 'undefined') {
      const img = new Image();
      img.onload = () => {
        const off = document.createElement('canvas');
        off.width = 128;
        off.height = 128;
        const offCtx = off.getContext('2d');
        if (!offCtx) return;
        offCtx.drawImage(img, 0, 0, 128, 128);
        offCtx.globalCompositeOperation = 'source-in';
        offCtx.fillStyle = 'rgb(51, 51, 51)';
        offCtx.fillRect(0, 0, 128, 128);
        this._fogTile = off;
      };
      img.src = 'assets/particle/Fog.png';
    }
  }

  // Retrocompatibilidade para leituras/escritas legadas de window.mapStatus.id e .turns
  get id() {
    const clima = this.obterClima();
    if (clima) return clima;
    if (this._idPrincipal && this.ativos.has(this._idPrincipal)) return this._idPrincipal;
    for (const k of this.ativos.keys()) return k;
    return null;
  }

  set id(valor) {
    if (!valor) {
      this.ativos.clear();
      this._idPrincipal = null;
      return;
    }
    const k = String(valor);
    if (!this.ativos.has(k)) {
      this.ativos.set(k, {
        id: k,
        turns: MAP_PERSISTENT_IDS.has(k) ? 9999 : MAP_STATUS_TURNOS_PADRAO,
        tickCounter: 0,
        tickDaRodada: 0,
        ultimaRodada: -1
      });
    }
    this._idPrincipal = k;
  }

  get turns() {
    const k = this.id;
    const st = k ? this.ativos.get(k) : null;
    return st ? st.turns : 0;
  }

  set turns(valor) {
    const k = this.id;
    const st = k ? this.ativos.get(k) : null;
    if (st) st.turns = Math.max(0, Number(valor) || 0);
  }

  get tickCounter() {
    const k = this.id;
    const st = k ? this.ativos.get(k) : null;
    return st ? st.tickCounter : 0;
  }

  set tickCounter(valor) {
    const k = this.id;
    const st = k ? this.ativos.get(k) : null;
    if (st) st.tickCounter = Number(valor) || 0;
  }

  get tickDaRodada() {
    const k = this.id;
    const st = k ? this.ativos.get(k) : null;
    return st ? st.tickDaRodada : 0;
  }

  set tickDaRodada(valor) {
    const k = this.id;
    const st = k ? this.ativos.get(k) : null;
    if (st) st.tickDaRodada = Number(valor) || 0;
  }

  get ultimaRodada() {
    const k = this.id;
    const st = k ? this.ativos.get(k) : null;
    return st ? st.ultimaRodada : -1;
  }

  set ultimaRodada(valor) {
    const k = this.id;
    const st = k ? this.ativos.get(k) : null;
    if (st) st.ultimaRodada = Number(valor);
  }

  obterClima() {
    for (const k of this.ativos.keys()) {
      if (MAP_WEATHER_IDS.has(k)) return k;
    }
    return null;
  }

  obterAtivos() {
    return Array.from(this.ativos.keys());
  }

  temGravidade() { return this.ativos.has('gravity'); }
  temMagicRoom() { return this.ativos.has('magic_room'); }
  temWonderRoom() { return this.ativos.has('wonder_room'); }
  temTrickRoom() { return this.ativos.has('trick_room'); }
  temFog() { return this.ativos.has('fog'); }

  // Aplica (ou estende/alterna) um MapStatus — GiveMapStatusEvent canonico.
  aplicar(id, turnos, opcoes = {}) {
    const chave = String(id || '').trim();
    if (!chave) return { ok: false };
    const silencioso = !!(opcoes && opcoes.silencioso);

    if (MAP_PERSISTENT_IDS.has(chave)) {
      const duracao = (turnos != null) ? Math.max(1, turnos | 0) : 9999;
      const rodada = (typeof window !== 'undefined' && window.turnos) ? window.turnos.numeroRodada : 1;
      this.ativos.set(chave, {
        id: chave,
        turns: duracao,
        tickCounter: 0,
        tickDaRodada: 0,
        ultimaRodada: rodada
      });
      if (!this._idPrincipal) this._idPrincipal = chave;
      return { ok: true, persistente: true };
    }

    const total = Math.max(1, Number(turnos) || MAP_STATUS_TURNOS_PADRAO);

    // Toggle (Trick/Wonder/Magic Room): reaplicar desliga apenas essa sala.
    if (this.ativos.has(chave) && MAP_TOGGLE_IDS.has(chave)) {
      const defToggle = MAP_STATUS_DEF[chave];
      this.ativos.delete(chave);
      if (this._idPrincipal === chave) this._idPrincipal = null;
      if (!silencioso) window.hud?.enviarMensagemLog(` <b>${defToggle ? defToggle.nomePt : chave}</b> terminou.`);
      return { ok: true, desligado: true };
    }

    // MapStatusRefreshEvent: um novo status do mesmo tipo apenas estende o contador.
    if (this.ativos.has(chave)) {
      const existente = this.ativos.get(chave);
      existente.turns = Math.max(existente.turns, total);
      return { ok: true, estendido: true };
    }

    // ReplaceStatusGroupEvent(MapWeatherState): clima/terreno substitui apenas outro clima/terreno.
    if (MAP_WEATHER_IDS.has(chave)) {
      for (const k of Array.from(this.ativos.keys())) {
        if (MAP_WEATHER_IDS.has(k)) this.ativos.delete(k);
      }
    }

    const def = MAP_STATUS_DEF[chave];
    this.ativos.set(chave, {
      id: chave,
      turns: total,
      tickCounter: 0,
      tickDaRodada: 0,
      ultimaRodada: -1
    });
    this._idPrincipal = chave;

    // Sincroniza climaEngine sem loop infinito
    if (!opcoes.origemClimaEngine && typeof window !== 'undefined' && window.climaEngine
      && window.climaEngine.CLIMAS && window.climaEngine.CLIMAS[chave]) {
      try { window.climaEngine.aplicar(chave, { silencioso: true, origemMapStatus: true }); } catch (_) {}
    }

    if (!def) return { ok: true, generico: true };
    if (!silencioso) {
      if (chave === 'fog') {
        window.hud?.enviarMensagemLog(' <span style="color:#c8c8c8"><b>NEBLINA</b></span> envolveu o andar!');
      } else {
        window.hud?.enviarMensagemLog(` <span style="color:#ffd76a"><b>${def.icone} ${def.nomePt.toUpperCase()}</b></span> surgiu no andar!`);
      }
    }
    return { ok: true };
  }

  remover(id, opcoes = {}) {
    const chave = String(id || '').trim();
    if (!chave || !this.ativos.has(chave)) return false;
    this.ativos.delete(chave);
    if (this._idPrincipal === chave) this._idPrincipal = null;
    if (!opcoes.origemClimaEngine && typeof window !== 'undefined' && window.climaEngine
      && window.climaEngine.get && window.climaEngine.get() === chave) {
      try { window.climaEngine.limpar({ silencioso: true, origemMapStatus: true }); } catch (_) {}
    }
    return true;
  }

  _tiposDe(ator) {
    if (window.statusEngine && typeof window.statusEngine._tiposDe === 'function') return window.statusEngine._tiposDe(ator);
    return [];
  }

  // Dano por rodada canonico: WeatherDamageEvent usa MaxHP/12 quando MapTickState.Counter % 5 === 0.
  // Sandstorm: rocha/terra/metal imunes | Hail: gelo imune.
  danoAlvo(alvo, statusId) {
    if (!alvo || alvo.estaMorrendo) return 0;
    const clima = statusId || this.obterClima();
    if (!clima) return 0;
    const maxHP = (typeof alvo.obterVidaMaxima === 'function') ? alvo.obterVidaMaxima() : (alvo.hpMaximo || 45);
    const tipos = this._tiposDe(alvo);
    let imune = false;
    if (clima === 'sandstorm') imune = tipos.includes('rock') || tipos.includes('ground') || tipos.includes('steel');
    else if (clima === 'hail') imune = tipos.includes('ice');
    else return 0;
    if (imune) return 0;
    const dano = Math.max(1, Math.floor(maxHP / 12));
    if (typeof alvo.receberDano === 'function') alvo.receberDano(dano);
    window.hud?.enviarMensagemLog(` <b>${alvo.nome}</b> sofreu <span style="color:#ff8888">${dano} de dano</span> do clima!`);
    return dano;
  }

  // Tick por ator por rodada para TODOS os MapStatus ativos simultaneamente.
  tickAlvo(alvo) {
    if (this.ativos.size === 0) return;
    const rodada = (window.turnos && Number(window.turnos.numeroRodada)) || 0;

    for (const [idAtual, st] of Array.from(this.ativos.entries())) {
      if (rodada !== st.ultimaRodada) {
        st.ultimaRodada = rodada;
        st.tickDaRodada = st.tickCounter;
        st.tickCounter = (st.tickCounter + 1) % 10;
        if (!MAP_PERSISTENT_IDS.has(idAtual) || st.turns < 9000) {
          st.turns--;
          if (st.turns <= 0) {
            const def = MAP_STATUS_DEF[idAtual];
            window.hud?.enviarMensagemLog(idAtual === 'fog'
              ? ' A neblina se dissipou.'
              : ` O efeito de mapa <b>${def ? def.nomePt : idAtual}</b> acabou.`);
            this.remover(idAtual);
            continue;
          }
        }
      }
      if (st.tickDaRodada % 5 !== 0) continue;

      if (idAtual === 'grassy_terrain' && alvo && !alvo.estaMorrendo) {
        const tipos = this._tiposDe(alvo);
        const temGrav = this.temGravidade();
        if (temGrav || !tipos.includes('flying')) {
          const ehLider = (alvo === window.player);
          const maxHP = (typeof alvo.obterVidaMaxima === 'function') ? alvo.obterVidaMaxima() : (alvo.hpMaximo || 45);
          const hpAtual = ehLider ? (Number(window.heroiHP) || 0) : (Number(alvo.hp) || 0);
          if (hpAtual < maxHP && window.statusEngine && typeof window.statusEngine.curarAlvo === 'function') {
            const q = Math.max(1, Math.floor(maxHP / 12));
            window.statusEngine.curarAlvo(alvo, q);
          }
        }
      }
      if (idAtual === 'sandstorm' || idAtual === 'hail') {
        this.danoAlvo(alvo, idAtual);
      }
    }
  }

  // Retorna true se algum terreno ativo impede aplicar o status no ator.
  terrainBlocksStatusApply(statusId, alvo) {
    if (this.ativos.size === 0) return false;
    if (this.ativos.has('misty_terrain') && ['poison', 'poison_toxic', 'burn', 'paralyze', 'sleep', 'freeze'].includes(statusId)) return true;
    if ((this.ativos.has('electric_terrain') || this.ativos.has('psychic_terrain')) && statusId === 'sleep') return true;
    return false;
  }

  isStatusAtivo(id) {
    if (!id) return this.ativos.size > 0;
    return this.ativos.has(String(id));
  }

  obterId() { return this.id; }

  // Defog (Clear): remove apenas MapWeatherState (clima/terrenos); Gravity/Rooms/Thief permanecem.
  // Com opcoes.tudo = true (troca de andar / saida da dungeon), limpa todos os MapStatus.
  limpar(opcoes = {}) {
    if (this.ativos.size === 0) return false;
    if (opcoes && opcoes.tudo) {
      this.ativos.clear();
      this._idPrincipal = null;
      if (!opcoes.origemClimaEngine && typeof window !== 'undefined' && window.climaEngine && typeof window.climaEngine.limpar === 'function') {
        try { window.climaEngine.limpar({ silencioso: true, origemMapStatus: true }); } catch (_) {}
      }
      return true;
    }
    const removidos = [];
    for (const k of Array.from(this.ativos.keys())) {
      if (MAP_WEATHER_IDS.has(k)) {
        this.remover(k, { origemClimaEngine: opcoes.origemClimaEngine });
        removidos.push(k);
      }
    }
    if (!removidos.length) {
      if (!opcoes.silencioso) window.hud?.enviarMensagemLog(' Defog nao afeta Gravidade nem Salas.');
      return false;
    }
    if (!opcoes.silencioso) {
      const idAtual = removidos[0];
      const def = MAP_STATUS_DEF[idAtual];
      window.hud?.enviarMensagemLog(idAtual === 'fog'
        ? ' A neblina se dissipou.'
        : ` O clima <b>${def ? def.nomePt : idAtual}</b> foi dissipado!`);
    }
    return true;
  }

  // Tint/overlay de todos os MapStatus ativos
  desenhar(ctx) {
    if (this.ativos.size === 0 || !ctx) return;
    for (const idAtual of this.ativos.keys()) {
      const def = MAP_STATUS_DEF[idAtual];
      if (!def) continue;
      if (idAtual === 'fog' && this._fogTile && ctx.createPattern) {
        const pattern = ctx.createPattern(this._fogTile, 'repeat');
        if (pattern) {
          ctx.save();
          ctx.globalAlpha = 102 / 255;
          ctx.fillStyle = pattern;
          ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
          ctx.restore();
          continue;
        }
      }
      if (def.tint && def.tint !== 'rgba(0, 0, 0, 0)') {
        ctx.save();
        ctx.fillStyle = def.tint;
        ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
        ctx.restore();
      }
    }
  }
}
window.mapStatus = new MapStatusEngine();
