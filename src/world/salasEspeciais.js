// =========================================================================
// SALAS ESPECIAIS CANONICAS PMDO (B5):
// - SpreadVaultZoneStep (SwitchSealStep / KeySealStep / GuardSealStep)
// - SpreadBossZoneStep (AddBossRoomStep / RoomGenLoadBoss / BossSealStep)
// - SpreadRoomZoneStep (RoomGenLoadEvo -> tile_evo)
// =========================================================================
(function () {
  'use strict';

  function num(v, def = 0) {
    const n = Number(v);
    return Number.isFinite(n) ? n : def;
  }

  function randInt(max) {
    return Math.floor(Math.random() * Math.max(1, max));
  }

  function randRange(min, max) {
    const lo = Math.floor(num(min, 0));
    const hi = Math.max(lo, Math.floor(num(max, lo)));
    return lo + randInt((hi - lo) + 1);
  }

  function dentroRange(range, floorIdx0) {
    if (!range) return true;
    const min = num(range.min, 0);
    const max = num(range.max, min);
    return floorIdx0 >= min && floorIdx0 <= max;
  }

  function sortearPorRate(pool) {
    const lista = (Array.isArray(pool) ? pool : []).filter(e => e && num(e.rate, 1) > 0);
    if (!lista.length) return null;
    let total = 0;
    for (const e of lista) total += Math.max(0, num(e.rate, 1));
    let r = Math.random() * total;
    for (const e of lista) {
      r -= Math.max(0, num(e.rate, 1));
      if (r <= 0) return e;
    }
    return lista[lista.length - 1];
  }

  function resolverQuantidadeRange(rangeNodes, floorIdx0, defMin = 2, defMax = 4) {
    for (const n of (Array.isArray(rangeNodes) ? rangeNodes : [])) {
      if (dentroRange(n && n.range, floorIdx0)) {
        return randRange(num(n.min, defMin), num(n.max, defMax));
      }
    }
    return randRange(defMin, defMax);
  }

  function salaContem(sala, x, y) {
    return !!sala && x >= sala.x && x < sala.x + sala.w && y >= sala.y && y < sala.y + sala.h;
  }

  function chanceDoPasso(passo, fallback = 30) {
    if (!passo) return 0;
    if (Number.isFinite(Number(passo.chance))) return Math.max(0, Math.min(100, Number(passo.chance)));
    if (Number.isFinite(Number(passo.quotaMax))) {
      const r = passo.range;
      const span = r ? Math.max(1, (num(r.max, 0) - num(r.min, 0)) + 1) : 10;
      return Math.max(15, Math.min(55, (Number(passo.quotaMax) / span) * 100));
    }
    return fallback;
  }

  function tilesDaSala(mapa, sala, evitarSet) {
    const out = [];
    const base = Array.isArray(sala.tiles) && sala.tiles.length ? sala.tiles : null;
    if (base) {
      for (const p of base) {
        if (!p || (evitarSet && evitarSet.has(p.x + ',' + p.y))) continue;
        if (mapa?.matriz?.[p.y]?.[p.x] === 0) out.push({ x: p.x, y: p.y });
      }
      return out;
    }
    for (let y = sala.y; y < sala.y + sala.h; y++) {
      for (let x = sala.x; x < sala.x + sala.w; x++) {
        if (evitarSet && evitarSet.has(x + ',' + y)) continue;
        if (mapa?.matriz?.[y]?.[x] === 0) out.push({ x, y });
      }
    }
    return out;
  }

  // Encontra todos os tiles de chao adjacentes externos a caixa da sala (entradas/corredores)
  function entradasDaSala(mapa, sala) {
    const entradas = [];
    const seen = new Set();
    if (!mapa || !mapa.matriz || !sala) return entradas;
    const h = mapa.altura || mapa.matriz.length;
    const w = mapa.largura || (mapa.matriz[0] ? mapa.matriz[0].length : 0);
    const dentro = (x, y) => salaContem(sala, x, y);
    for (let y = sala.y; y < sala.y + sala.h; y++) {
      for (let x = sala.x; x < sala.x + sala.w; x++) {
        if (mapa.matriz[y]?.[x] !== 0) continue;
        for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
          const nx = x + dx, ny = y + dy;
          if (nx <= 0 || nx >= w - 1 || ny <= 0 || ny >= h - 1) continue;
          if (dentro(nx, ny)) continue;
          if (mapa.matriz[ny]?.[nx] !== 0) continue;
          const k = nx + ',' + ny;
          if (!seen.has(k)) { seen.add(k); entradas.push({ x: nx, y: ny }); }
        }
      }
    }
    return entradas;
  }

  function especieTemSprite(species) {
    const k = String(species || '').toLowerCase();
    if (!k) return false;
    if (typeof window !== 'undefined' && window.MONSTERS_GEN1 && window.MONSTERS_GEN1[k]) return true;
    return false;
  }

  function colocarItemNoChao(id, x, y, amount = 0, extra = {}) {
    if (!id || !window.itensChaoManager) return false;
    try {
      if (typeof window.itensChaoManager.adicionarAoChao === 'function') {
        return !!window.itensChaoManager.adicionarAoChao(id, x, y, Object.assign({ amount: amount || 0 }, extra));
      }
      const db = (window.ITENS_PMDO && window.ITENS_PMDO[id]) || {};
      const item = Object.assign({ id, sprite: db.sprite || '', x, y, gridX: x, gridY: y, amount: amount || 0 }, extra);
      window.itensChaoManager.itens?.push(item);
      return true;
    } catch (_) { return false; }
  }

  class SalasEspeciaisManager {
    constructor() {
      this.limpar();
      this._imgs = {};
    }

    limpar() {
      this.vault = null;
      this.boss = null;
      this.evoAltar = null;
      this.sealedTiles = new Map(); // "x,y" -> { x, y, tipo: 'switch'|'key'|'boss', aberto: false }
      this.switches = new Map();    // "x,y" -> { x, y, pressionado: false }
      this.keyDoors = new Map();    // "x,y" -> { x, y, aberto: false }
      this.bossUids = new Set();
    }

    ehTileBloqueado(x, y) {
      const k = x + ',' + y;
      const st = this.sealedTiles.get(k);
      if (st && !st.aberto) return true;
      return false;
    }

    _escolherSalaElegivel(mapa, minW = 3, minH = 3) {
      const salas = (mapa && Array.isArray(mapa.salas)) ? mapa.salas : [];
      const esc = mapa && mapa.escada;
      const lid = mapa && mapa.spawnLider;
      const cand = salas.filter(s => {
        if (!s || s.w < minW || s.h < minH) return false;
        if (s.ehMonsterHouse || s.ehShop || s.ehVault || s.ehBoss || s.ehEvoAltar) return false;
        if (lid && salaContem(s, lid.x, lid.y)) return false;
        if (esc && salaContem(s, esc.x, esc.y)) return false;
        return true;
      });
      if (!cand.length) return null;
      return cand[randInt(cand.length)];
    }

    async planejar({ andar, zonaId, mapa } = {}) {
      this.limpar();
      if (!mapa || !zonaId) return null;
      const floor = Math.max(1, num(andar, 1));
      const floorIdx0 = floor - 1;
      const zfp = (typeof window !== 'undefined') ? window.zoneFloorPlan : null;
      if (!zfp || typeof zfp.obterPassosEspeciais !== 'function') return null;

      const esp = zfp.obterPassosEspeciais(zonaId, floor, 0);
      const evitar = new Set();
      if (mapa.spawnLider) evitar.add(mapa.spawnLider.x + ',' + mapa.spawnLider.y);
      if (mapa.escada) evitar.add(mapa.escada.x + ',' + mapa.escada.y);

      // 1) SpreadVaultZoneStep
      if (Array.isArray(esp.vaults) && esp.vaults.length > 0) {
        const passoVault = esp.vaults[randInt(esp.vaults.length)];
        const chance = chanceDoPasso(passoVault, 30);
        if (Math.random() * 100 < chance) {
          await this._planejarVault(passoVault, mapa, floorIdx0, evitar);
        }
      }

      // 2) SpreadBossZoneStep
      if (Array.isArray(esp.bosses) && esp.bosses.length > 0) {
        const passoBoss = esp.bosses[randInt(esp.bosses.length)];
        const chance = chanceDoPasso(passoBoss, 20);
        if (Math.random() * 100 < chance) {
          await this._planejarBoss(passoBoss, mapa, floor, floorIdx0, zonaId, evitar);
        }
      }

      // 3) SpreadRoomZoneStep (Altar de Evolucao tile_evo)
      if (Array.isArray(esp.specialRooms) && esp.specialRooms.length > 0) {
        const passoRoom = esp.specialRooms[randInt(esp.specialRooms.length)];
        const evoRoom = (passoRoom.rooms || []).find(r => r && r.type === 'RoomGenLoadEvo');
        if (evoRoom) {
          const chance = chanceDoPasso(passoRoom, 25);
          if (Math.random() * 100 < chance) {
            const salaEvo = this._escolherSalaElegivel(mapa, 3, 3);
            if (salaEvo) {
              salaEvo.ehEvoAltar = true;
              this.evoAltar = { x: salaEvo.centroX, y: salaEvo.centroY, mapId: evoRoom.mapId || 'room_evo_altar_normal', ativado: false };
              window.DevSandbox?.enviarMensagemDevLog?.(` ALTAR DE EVOLUCAO B${floor}F (${zonaId}): em [${this.evoAltar.x}, ${this.evoAltar.y}]`);
            }
          }
        }
      }

      return { vault: this.vault, boss: this.boss, evoAltar: this.evoAltar };
    }

    async _planejarVault(passo, mapa, floorIdx0, evitar) {
      const sala = this._escolherSalaElegivel(mapa, 3, 3);
      if (!sala) return null;

      const sealType = String(passo.sealType || 'SwitchSealStep');
      const entradas = entradasDaSala(mapa, sala).filter(e => !evitar.has(e.x + ',' + e.y));
      // Para selo fisico (Switch ou Key), precisa de pelo menos 1 entrada e de sala fora para o switch
      let switchPos = null;
      if (sealType === 'SwitchSealStep') {
        const salasFora = (mapa.salas || []).filter(s => s !== sala && !s.ehVault && s.w >= 3 && s.h >= 3);
        if (!salasFora.length || !entradas.length) return null;
        const sSw = salasFora[randInt(salasFora.length)];
        const livresSw = tilesDaSala(mapa, sSw, evitar);
        if (!livresSw.length) return null;
        switchPos = livresSw[randInt(livresSw.length)];
        this.switches.set(switchPos.x + ',' + switchPos.y, { x: switchPos.x, y: switchPos.y, pressionado: false });
      }

      sala.ehVault = true;
      sala.semEscada = true;

      if ((sealType === 'SwitchSealStep' || sealType === 'KeySealStep') && entradas.length > 0) {
        if (sealType === 'KeySealStep') {
          const idxDoor = randInt(entradas.length);
          const porta = entradas[idxDoor];
          this.keyDoors.set(porta.x + ',' + porta.y, { x: porta.x, y: porta.y, aberto: false });
          this.sealedTiles.set(porta.x + ',' + porta.y, { x: porta.x, y: porta.y, tipo: 'key', aberto: false });
          for (let i = 0; i < entradas.length; i++) {
            if (i === idxDoor) continue;
            const e = entradas[i];
            this.sealedTiles.set(e.x + ',' + e.y, { x: e.x, y: e.y, tipo: 'key', aberto: false });
          }
        } else {
          for (const e of entradas) {
            this.sealedTiles.set(e.x + ',' + e.y, { x: e.x, y: e.y, tipo: 'switch', aberto: false });
          }
        }
      }

      // Coloca itens do tesouro dentro da Vault
      const livres = tilesDaSala(mapa, sala, evitar);
      const itemPool = (passo.itemPool || []).filter(it => it && dentroRange(it.range, floorIdx0));
      const qtdItens = Math.min(livres.length, resolverQuantidadeRange(passo.itemAmount, floorIdx0, 3, 5));
      let itensColocados = 0;
      for (let i = 0; i < qtdItens && itemPool.length > 0; i++) {
        const esc = sortearPorRate(itemPool);
        const pos = livres[i];
        if (!esc || !pos) continue;
        if (colocarItemNoChao(esc.value, pos.x, pos.y, esc.amount || 0, { vaultItem: true })) itensColocados++;
      }

      // Coloca guardioes da Vault (se mobPool existir)
      const mobPool = (passo.mobPool || []).filter(m => m && dentroRange(m.range, floorIdx0));
      const qtdMobs = Math.min(Math.max(0, livres.length - itensColocados), resolverQuantidadeRange(passo.mobAmount, floorIdx0, 1, 2));
      let mobsColocados = 0;
      if (mobPool.length > 0 && qtdMobs > 0 && window.DevSandbox?.adicionar) {
        for (let i = 0; i < qtdMobs; i++) {
          const m = sortearPorRate(mobPool);
          const pos = livres[itensColocados + i];
          if (!m || !pos) continue;
          const espStr = String(m.species || '');
          const chave = espStr.charAt(0).toUpperCase() + espStr.slice(1);
          const lv = m.levelScale
            ? Math.max(1, m.levelScale.minLevel + Math.floor(((floorIdx0 + 1) * m.levelScale.num) / Math.max(1, m.levelScale.den)))
            : randRange(m.levelMin || 1, m.levelMax || m.levelMin || 1);
          try {
            await window.DevSandbox.adicionar(chave, pos.x, pos.y, m.tactic || 'loot_guard', lv, null, m.intrinsic || null, ['MobSpawnUnrecruitable'], null);
            mobsColocados++;
          } catch (_) {}
        }
      }

      this.vault = {
        sala: { x: sala.x, y: sala.y, w: sala.w, h: sala.h },
        sealType,
        aberto: !(sealType === 'SwitchSealStep' || sealType === 'KeySealStep'),
        switchPos,
        itensColocados,
        mobsColocados
      };
      window.DevSandbox?.enviarMensagemDevLog?.(` VAULT B${floorIdx0 + 1}F (${sealType}): ${itensColocados} tesouros, ${mobsColocados} guardas.`);
      return this.vault;
    }

    async _planejarBoss(passo, mapa, floor, floorIdx0, zonaId, evitar) {
      const sala = this._escolherSalaElegivel(mapa, 4, 4);
      if (!sala) return null;
      const pool = (passo.bossPool || []).filter(b => b && dentroRange(b.range, floorIdx0));
      if (!pool.length) return null;

      // Prefere encontros cujos bosses tenham sprite ativo no SpriteCollab
      const ativos = pool.filter(b => Array.isArray(b.bosses) && b.bosses.some(m => especieTemSprite(m.species)));
      const encontro = sortearPorRate(ativos.length ? ativos : pool);
      if (!encontro) return null;

      sala.ehBoss = true;
      sala.semEscada = true;
      const livres = tilesDaSala(mapa, sala, evitar);
      if (!livres.length) return null;

      const spawned = [];
      const listaBosses = Array.isArray(encontro.bosses) ? encontro.bosses : [];
      for (let i = 0; i < listaBosses.length && i < livres.length; i++) {
        const b = listaBosses[i];
        const pos = livres[i];
        let espNome = b.species;
        if (!especieTemSprite(espNome)) {
          const fallback = window.zoneLoader?.sortearEspecieDoAndar?.({ id: zonaId, equipe: window.zoneLoader.obterZonaPorId(zonaId)?.equipe || [] }, floor);
          if (fallback) espNome = fallback.especie || fallback.chave;
        }
        if (!espNome || !window.DevSandbox?.adicionar) continue;
        const chave = String(espNome).charAt(0).toUpperCase() + String(espNome).slice(1);
        const lv = encontro.levelScale
          ? Math.max(1, encontro.levelScale.minLevel + Math.floor((floor * encontro.levelScale.num) / Math.max(1, encontro.levelScale.den)))
          : Math.max(5, floor * 2);
        try {
          const antes = Array.isArray(window.listaInimigos) ? window.listaInimigos.length : 0;
          const bossTatica = b.tactic || 'boss';
          const bossFeatures = ['MobSpawnUnrecruitable'];
          if (bossTatica === 'staged_boss') bossFeatures.push('MobSpawnMovesOff');
          const bossSkills = (Array.isArray(b.skills) && b.skills.length) ? b.skills.slice() : null;
          await window.DevSandbox.adicionar(chave, pos.x, pos.y, bossTatica, lv, bossSkills, b.intrinsic || null, bossFeatures, null);
          const depois = Array.isArray(window.listaInimigos) ? window.listaInimigos : [];
          if (depois.length > antes) {
            const mob = depois[depois.length - 1];
            if (mob) {
              mob._ehBossSala = true;
              if (mob.uid) this.bossUids.add(mob.uid);
              spawned.push(mob);
            }
          }
        } catch (_) {}
      }

      // Coloca itens de recompensa do Boss (SpreadBossZoneStep)
      const itemPool = (passo.itemPool || []).filter(it => it && dentroRange(it.range, floorIdx0));
      const qtdRecomp = Math.min(Math.max(0, livres.length - spawned.length), resolverQuantidadeRange(passo.itemAmount, floorIdx0, 1, 3));
      let recompColocadas = 0;
      for (let i = 0; i < qtdRecomp && itemPool.length > 0; i++) {
        const esc = sortearPorRate(itemPool);
        const pos = livres[spawned.length + i];
        if (!esc || !pos) continue;
        if (colocarItemNoChao(esc.value, pos.x, pos.y, esc.amount || 0, { bossReward: true })) recompColocadas++;
      }

      this.boss = {
        mapId: encontro.mapId,
        sala: { x: sala.x, y: sala.y, w: sala.w, h: sala.h },
        bosses: spawned.length,
        recompColocadas,
        derrotado: false
      };
      window.DevSandbox?.enviarMensagemDevLog?.(` BOSS ROOM B${floor}F (${encontro.mapId}): ${spawned.length} chefes, ${recompColocadas} recompensas.`);
      return this.boss;
    }

    aoPisarTile(x, y, ator) {
      if (!ator || ator !== window.player) return false;
      const k = x + ',' + y;

      // 1) Switch da Vault
      const sw = this.switches.get(k);
      if (sw && !sw.pressionado) {
        sw.pressionado = true;
        const todos = Array.from(this.switches.values()).every(s => s.pressionado);
        if (todos) {
          for (const st of this.sealedTiles.values()) {
            if (st.tipo === 'switch') st.aberto = true;
          }
          if (this.vault && this.vault.sealType === 'SwitchSealStep') this.vault.aberto = true;
          window.hud?.enviarMensagemLog?.(' <span style="color:#7ef5a6; font-weight:bold;">INTERRUPTOR!</span> A sala secreta foi destrancada!');
        } else {
          window.hud?.enviarMensagemLog?.(' Interruptor pressionado.');
        }
        return true;
      }

      // 2) Porta com Chave adjacente (permite abrir ao encostar/tentar entrar)
      for (const [dx, dy] of [[0,0],[1,0],[-1,0],[0,1],[0,-1]]) {
        const kd = this.keyDoors.get((x + dx) + ',' + (y + dy));
        if (kd && !kd.aberto) {
          const inv = Array.isArray(window.inventarioJogador) ? window.inventarioJogador : [];
          const idxKey = inv.findIndex(it => it && it.id === 'key' && Number(it.qtd || 1) > 0);
          if (idxKey >= 0) {
            if (Number(inv[idxKey].qtd || 1) > 1) inv[idxKey].qtd--;
            else inv.splice(idxKey, 1);
            kd.aberto = true;
            for (const st of this.sealedTiles.values()) {
              if (st.tipo === 'key') st.aberto = true;
            }
            if (this.vault && this.vault.sealType === 'KeySealStep') this.vault.aberto = true;
            window.hud?.enviarMensagemLog?.(' <span style="color:#ffd76a; font-weight:bold;">CHAVE USADA!</span> A porta da sala do tesouro abriu!');
            return true;
          } else {
            window.hud?.enviarMensagemLog?.(' Porta trancada! Voce precisa de uma Chave para abrir.');
          }
        }
      }

      // 3) Altar de Evolucao (tile_evo)
      if (this.evoAltar && !this.evoAltar.ativado && this.evoAltar.x === x && this.evoAltar.y === y) {
        this.evoAltar.ativado = true;
        window.hud?.enviarMensagemLog?.(' <span style="color:#a8e6ff; font-weight:bold;">NASCENTE LUMINOSA!</span> Voce encontrou um Altar de Evolucao.');
        return true;
      }

      return false;
    }

    aoDerrotarInimigo(inimigo) {
      if (!inimigo || !inimigo._ehBossSala) return false;
      if (inimigo.uid) this.bossUids.delete(inimigo.uid);
      const vivos = (window.listaInimigos || []).filter(e => e && !e.estaMorrendo && e._ehBossSala);
      if (vivos.length === 0 && this.boss && !this.boss.derrotado) {
        this.boss.derrotado = true;
        for (const st of this.sealedTiles.values()) {
          if (st.tipo === 'boss') st.aberto = true;
        }
        window.hud?.enviarMensagemLog?.(' <span style="color:#ffd76a; font-weight:bold;">CHEFE DERROTADO!</span> Os tesouros da sala estao livres.');
        return true;
      }
      return false;
    }

    _obterImg(arquivo) {
      if (!arquivo || typeof Image !== 'function') return null;
      if (!this._imgs[arquivo]) {
        const img = new Image();
        img.src = 'assets/object/' + arquivo + '.png';
        this._imgs[arquivo] = img;
      }
      const im = this._imgs[arquivo];
      return (im.complete && im.naturalWidth > 0) ? im : null;
    }

    desenhar(ctx, tb = 24) {
      if (!ctx) return;
      ctx.save();
      // Switches
      for (const sw of this.switches.values()) {
        const img = this._obterImg('Tile_Switch');
        if (img) ctx.drawImage(img, sw.x * tb, sw.y * tb, tb, tb);
        else {
          ctx.fillStyle = sw.pressionado ? '#55cc77' : '#e6c84d';
          ctx.fillRect(sw.x * tb + 4, sw.y * tb + 4, tb - 8, tb - 8);
        }
      }
      // Altar de Evolucao
      if (this.evoAltar) {
        const img = this._obterImg('Evolution');
        if (img) ctx.drawImage(img, this.evoAltar.x * tb, this.evoAltar.y * tb, tb, tb);
        else {
          ctx.fillStyle = '#70d6ff';
          ctx.fillRect(this.evoAltar.x * tb + 3, this.evoAltar.y * tb + 3, tb - 6, tb - 6);
        }
      }
      // Barreiras seladas / portas
      for (const st of this.sealedTiles.values()) {
        if (st.aberto) continue;
        const arquivo = (st.tipo === 'key') ? 'Locked_Stairs' : 'Block_Vault';
        const img = this._obterImg(arquivo) || this._obterImg('Block_Vault');
        if (img) ctx.drawImage(img, st.x * tb, st.y * tb, tb, tb);
        else {
          ctx.fillStyle = '#8a683a';
          ctx.fillRect(st.x * tb + 1, st.y * tb + 1, tb - 2, tb - 2);
        }
      }
      ctx.restore();
    }
  }

  window.SalasEspeciaisManager = SalasEspeciaisManager;
  window.salasEspeciais = new SalasEspeciaisManager();
})();
