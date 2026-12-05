// Monster House (B3/B5) - adaptacao canonicamente orientada por dados.
// Fonte dos dados: SpreadHouseZoneStep (PMDC.LevelGen.SpreadHouseZoneStep) no Zone JSON.
// Fonte do comportamento base: PMDC.LevelGen.MonsterHouseStep / MonsterHouseBaseStep.
// Adaptacao IDLE: sem MapStatus intrusion_check/EffectTile warning; usa bounds da sala
// e dispara ao jogador entrar. Itens/mobs vem das pools do passo filtradas por range.
(function () {
  'use strict';

  function num(v, def = 0) {
    const n = Number(v);
    return Number.isFinite(n) ? n : def;
  }

  function randInt(max) {
    return Math.floor(Math.random() * Math.max(1, max));
  }

  function embaralhar(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = randInt(i + 1);
      const tmp = a[i]; a[i] = a[j]; a[j] = tmp;
    }
    return a;
  }

  function dentroRange(range, floorIdx0) {
    if (!range) return true;
    const min = num(range.min, 0);
    const max = num(range.max, min);
    return floorIdx0 >= min && floorIdx0 <= max;
  }

  function tilesLivresDaSala(mapa, sala, evitar) {
    const out = [];
    const evitarSet = new Set((evitar || []).map(p => p.x + ',' + p.y));
    for (let y = sala.y; y < sala.y + sala.h; y++) {
      for (let x = sala.x; x < sala.x + sala.w; x++) {
        if (evitarSet.has(x + ',' + y)) continue;
        const t = mapa && mapa.matriz && mapa.matriz[y] ? mapa.matriz[y][x] : 1;
        if (t !== 0) continue;
        out.push({ x, y });
      }
    }
    return out;
  }

  function salaContem(sala, x, y) {
    return !!sala && x >= sala.x && x < sala.x + sala.w && y >= sala.y && y < sala.y + sala.h;
  }

  function escolherSala(mapa, spawnLider) {
    const salas = (mapa && Array.isArray(mapa.salas)) ? mapa.salas : [];
    const candidatas = salas.filter((s) => {
      if (!s || s.w < 3 || s.h < 3) return false;
      if (spawnLider && salaContem(s, spawnLider.x, spawnLider.y)) return false;
      return true;
    });
    if (candidatas.length === 0) return null;
    return candidatas[randInt(candidatas.length)];
  }

  function filtrarPoolPorRange(pool, floorIdx0) {
    return (Array.isArray(pool) ? pool : []).filter((e) => dentroRange(e && e.range, floorIdx0));
  }

  function sortearPorRate(pool) {
    const lista = (Array.isArray(pool) ? pool : []).filter(e => e && num(e.rate, 1) > 0);
    if (lista.length === 0) return null;
    let total = 0;
    for (const e of lista) total += Math.max(0, num(e.rate, 1));
    let r = Math.random() * total;
    for (const e of lista) {
      r -= Math.max(0, num(e.rate, 1));
      if (r <= 0) return e;
    }
    return lista[lista.length - 1];
  }

  function escolherItens(passosHouse, floorIdx0, maxItens) {
    const itens = [];
    for (const passo of passosHouse) {
      const pool = filtrarPoolPorRange(passo && passo.itemPool, floorIdx0);
      // Canônico: usa themes para escolher; adaptação: sorteia da pool por rate.
      const limite = Math.max(0, Math.min(maxItens - itens.length, pool.length));
      const copia = pool.slice();
      for (let i = 0; i < limite; i++) {
        const escolhido = sortearPorRate(copia);
        if (!escolhido) break;
        itens.push({ id: escolhido.value, amount: num(escolhido.amount, 0) });
        const idx = copia.indexOf(escolhido);
        if (idx >= 0) copia.splice(idx, 1);
      }
      if (itens.length >= maxItens) break;
    }
    return itens.slice(0, maxItens);
  }

  function escolherMobs(passosHouse, floorIdx0, maxMobs) {
    const mobs = [];
    for (const passo of passosHouse) {
      const pool = filtrarPoolPorRange(passo && passo.mobPool, floorIdx0);
      for (let i = 0; i < maxMobs - mobs.length; i++) {
        const escolhido = sortearPorRate(pool);
        if (!escolhido) break;
        mobs.push(Object.assign({}, escolhido));
      }
      if (mobs.length >= maxMobs) break;
    }
    return mobs.slice(0, maxMobs);
  }

  function passoHouseAplicavel(passos, floorIdx0) {
    return (Array.isArray(passos) ? passos : []).filter((s) => {
      if (!s || s.type !== 'SpreadHouseZoneStep') return false;
      return dentroRange(s.range, floorIdx0);
    });
  }

  function rolarChance(passosHouse) {
    // Se qualquer passo tiver chance definida, usa a menor chance positiva (conservador).
    const chances = passosHouse.map(p => num(p && p.chance, NaN)).filter(n => Number.isFinite(n));
    if (chances.length === 0) return true;
    const chance = Math.max(0, Math.min(100, chances[0]));
    return Math.random() * 100 < chance;
  }

  const MonsterHouse = {
    estado: null,

    limpar() { this.estado = null; window.__monsterHouseAtual = null; },

    planejar({ andar, zonaId, mapa, spawns } = {}) {
      this.limpar();
      const floor = Math.max(1, num(andar, 1));
      const floorIdx0 = floor - 1;
      const zfp = window.zoneFloorPlan;
      const passos = (zfp && typeof zfp.obterPassos === 'function') ? zfp.obterPassos(zonaId, floor, 0) : [];
      const passosHouse = passoHouseAplicavel(passos, floorIdx0);
      if (passosHouse.length === 0) return null;
      if (!rolarChance(passosHouse)) {
        window.DevSandbox?.enviarMensagemDevLog?.(` MONSTER_HOUSE B${floor}F (${zonaId}): chance falhou (passo presente).`);
        return null;
      }

      const sala = escolherSala(mapa, mapa && mapa.spawnLider);
      if (!sala) return null;

      const evitar = [];
      if (mapa && mapa.spawnLider) evitar.push(mapa.spawnLider);
      if (mapa && mapa.escada) evitar.push(mapa.escada);
      const livres = embaralhar(tilesLivresDaSala(mapa, sala, evitar));
      if (livres.length < 4) return null;

      // Limite adaptado (canônico usa 1/2 dos tiles livres; IDLE usa limite conservador).
      const maxItens = Math.max(0, Math.min(livres.length >> 1, 8));
      const maxMobs = Math.max(1, Math.min(Math.floor(livres.length / 3), 6));

      const itens = escolherItens(passosHouse, floorIdx0, maxItens);
      const mobs = escolherMobs(passosHouse, floorIdx0, maxMobs);
      if (mobs.length === 0) return null;

      const itemTiles = livres.slice(0, itens.length);
      const mobTiles = livres.slice(itens.length);

      // Coloca itens canônicos da house no chão (adaptação: sem tema visual de warning tile).
      for (let i = 0; i < itens.length; i++) {
        const it = itens[i];
        const tile = itemTiles[i];
        if (!it || !tile || !window.itensChaoManager) continue;
        try {
          if (typeof window.itensChaoManager.adicionarAoChao === 'function') {
            window.itensChaoManager.adicionarAoChao(it.id, tile.x, tile.y, { amount: it.amount || 0 });
          } else if (Array.isArray(window.itensNoChao)) {
            window.itensNoChao.push({ id: it.id, x: tile.x, y: tile.y, amount: it.amount || 0 });
          }
        } catch (_) {}
      }

      this.estado = {
        ativa: false,
        disparada: false,
        zonaId: zonaId || null,
        andar: floor,
        sala: { x: sala.x, y: sala.y, w: sala.w, h: sala.h },
        mobsPendentes: mobs,
        tilesMob: mobTiles,
        itensColocados: itens.length
      };
      window.__monsterHouseAtual = this.estado;
      window.DevSandbox?.enviarMensagemDevLog?.(` MONSTER_HOUSE B${floor}F (${zonaId}): armada sala ${sala.x},${sala.y} ${sala.w}x${sala.h} (${mobs.length} mobs, ${itens.length} itens).`);
      return this.estado;
    },

    async checarEntrada(jogadorX, jogadorY) {
      const e = this.estado;
      if (!e || e.disparada) return false;
      if (!salaContem(e.sala, jogadorX, jogadorY)) return false;
      e.disparada = true;
      e.ativa = true;
      window.hud?.enviarMensagemLog?.(' - <span style="color:#ff9d5c; font-weight:bold;">MONSTER HOUSE!</span>');
      try { if (window.audio && typeof window.audio.tocarBGMPorArquivo === 'function') window.audio.tocarBGMPorArquivo('Monster House.ogg'); } catch (_) {}

      const mobs = Array.isArray(e.mobsPendentes) ? e.mobsPendentes : [];
      const tiles = embaralhar(Array.isArray(e.tilesMob) ? e.tilesMob : []);
      let spawnados = 0;
      for (let i = 0; i < mobs.length; i++) {
        const mob = mobs[i];
        const pos = tiles[i];
        if (!mob || !pos || !window.DevSandbox || typeof window.DevSandbox.adicionar !== 'function') continue;
        const especie = String(mob.species || '').trim();
        if (!especie) continue;
        const chave = especie.charAt(0).toUpperCase() + especie.slice(1);
        const nivelMin = Math.max(1, num(mob.levelMin, 1));
        const nivelMax = Math.max(nivelMin, num(mob.levelMax, nivelMin));
        const nivel = nivelMin + randInt((nivelMax - nivelMin) + 1);
        const skills = Array.isArray(mob.skills) && mob.skills.length ? mob.skills.map((_, idx) => idx) : null;
        const spawnFeatures = [];
        if (mob.movesOffStartAt != null) spawnFeatures.push({ type: 'MobSpawnMovesOff', startAt: mob.movesOffStartAt, remove: !!mob.movesOffRemove });
        if (mob.unrecruitable) spawnFeatures.push({ type: 'MobSpawnUnrecruitable' });
        if (mob.weak) spawnFeatures.push({ type: 'MobSpawnWeak' });
        try {
          await window.DevSandbox.adicionar(chave, pos.x, pos.y, mob.tactic || null, nivel, skills, mob.intrinsic || null, spawnFeatures.length ? spawnFeatures : null, null);
          spawnados++;
        } catch (_) {}
      }
      window.DevSandbox?.enviarMensagemDevLog?.(` MONSTER_HOUSE ativada: ${spawnados}/${mobs.length} mobs.`);
      return true;
    }
  };

  window.MonsterHouse = MonsterHouse;
})();
