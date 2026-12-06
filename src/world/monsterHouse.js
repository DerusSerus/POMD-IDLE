// Monster House (B3/B5) - adaptacao canonicamente orientada por dados.
// Fonte dos dados: SpreadHouseZoneStep (PMDC.LevelGen.SpreadHouseZoneStep) no Zone JSON.
// Fonte do comportamento base: PMDC.LevelGen.MonsterHouseStep / MonsterHallStep / MonsterHouseTheme.
// Inclui ItemTheme/MobTheme canonicos, MapStatus intrusion_check e warning tiles.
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
    const base = Array.isArray(sala.tiles) && sala.tiles.length ? sala.tiles : null;
    if (base) {
      for (const p of base) {
        if (!p || evitarSet.has(p.x + ',' + p.y)) continue;
        const t = mapa && mapa.matriz && mapa.matriz[p.y] ? mapa.matriz[p.y][p.x] : 1;
        if (t !== 0) continue;
        out.push({ x: p.x, y: p.y });
      }
      return out;
    }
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

  function escolherSala(mapa, spawnLider, escada, houseType) {
    const salas = (mapa && Array.isArray(mapa.salas)) ? mapa.salas : [];
    const minDim = houseType === 'MonsterHallStep' ? 2 : 3;
    const candidatas = salas.filter((s) => {
      if (!s || s.w < minDim || s.h < minDim) return false;
      if (s.ehVault || s.ehBoss || s.ehShop) return false;
      if (spawnLider && salaContem(s, spawnLider.x, spawnLider.y)) return false;
      if (escada && salaContem(s, escada.x, escada.y)) return false;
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

  function _poolItensDoAndar(zonaId, floorIdx0) {
    const out = [];
    try {
      const sp = window.zoneLoader && typeof window.zoneLoader.itemSpawnsDoAndar === 'function'
        ? window.zoneLoader.itemSpawnsDoAndar({ id: zonaId }, floorIdx0 + 1) : null;
      const cats = sp && sp.itemStep && sp.itemStep.cats ? sp.itemStep.cats : null;
      if (!cats) return out;
      for (const catData of Object.values(cats)) {
        for (const it of (catData && Array.isArray(catData.items) ? catData.items : [])) {
          if (!it || !it.id) continue;
          const min = num(it.min, 0), max = num(it.max, 99);
          if (floorIdx0 >= min && floorIdx0 <= max) {
            out.push({ value: it.id, amount: num(it.amount, 0), rate: num(it.rate, 1) });
          }
        }
      }
    } catch (_) {}
    return out;
  }

  function _itemBateUseType(id, useType) {
    const cl = (typeof window !== 'undefined' && window.ITENS_CLASSIFICACAO_PMDO && window.ITENS_CLASSIFICACAO_PMDO[id]) || null;
    if (cl && Number.isFinite(Number(cl.useType))) return Number(cl.useType) === Number(useType);
    const db = (typeof window !== 'undefined' && window.ITENS_PMDO && window.ITENS_PMDO[id]) || null;
    if (!db) return false;
    if (useType === 4) return id.startsWith('berry_') || id.startsWith('seed_') || id.startsWith('food_') || id.startsWith('gummi_') || id.startsWith('herb_');
    if (useType === 3) return id.startsWith('medicine_') || id.startsWith('elixir') || id.startsWith('max_elixir');
    if (useType === 2) return id.startsWith('wand_') || id.startsWith('ammo_');
    if (useType === 1) return id.startsWith('orb_') || id.startsWith('tm_');
    return false;
  }

  function _itemBateStateType(id, stateType) {
    const st = String(stateType || '');
    if (st === 'BerryState') return id.startsWith('berry_');
    if (st === 'SeedState') return id.startsWith('seed_');
    if (st === 'WandState') return id.startsWith('wand_');
    if (st === 'AmmoState') return id.startsWith('ammo_');
    if (st === 'OrbState') return id.startsWith('orb_');
    if (st === 'FoodState' || st === 'EdibleState') return id.startsWith('food_') || id.startsWith('gummi_');
    if (st === 'GummiState') return id.startsWith('gummi_');
    if (st === 'TMState') return id.startsWith('tm_');
    if (st === 'ApricornState') return id.startsWith('apricorn_');
    if (st === 'HoldState' || st === 'EquipState') return id.startsWith('held_');
    return true;
  }

  function _gerarPorItemTheme(theme, specialPool, mapPool, maxItens) {
    if (!theme) return null;
    const t = String(theme.type || '');
    if (t === 'ItemThemeMultiple') {
      const acc = [];
      for (const sub of (Array.isArray(theme.themes) ? theme.themes : [])) {
        const res = _gerarPorItemTheme(sub, specialPool, mapPool, maxItens - acc.length);
        if (Array.isArray(res)) acc.push(...res);
        if (acc.length >= maxItens) break;
      }
      return acc.slice(0, maxItens);
    }
    const amt = theme.amount || { min: 2, max: 5 };
    const qtd = Math.min(maxItens, randRange(amt.min || 1, Math.max(amt.min || 1, amt.max || 4)));
    const out = [];

    if (t === 'ItemThemeDirect') {
      const list = Array.isArray(theme.directList) ? theme.directList : [];
      for (let i = 0; i < qtd && list.length > 0; i++) {
        const esc = sortearPorRate(list);
        if (esc) out.push(esc.isMoney ? { id: 'money', isMoney: true, amount: Math.max(10, esc.amount || 100) } : { id: esc.value, amount: num(esc.amount, 0) });
      }
      return out;
    }
    if (t === 'ItemThemeMoney') {
      const mult = Math.max(10, num(theme.multiplier, 100));
      for (let i = 0; i < qtd; i++) {
        out.push({ id: 'money', isMoney: true, amount: Math.max(50, Math.round(150 * (mult / 100))) });
      }
      return out;
    }
    if (t === 'ItemThemeNone') {
      const ratio = num(theme.specialRatio, 50);
      for (let i = 0; i < qtd; i++) {
        const usarEsp = specialPool.length > 0 && (mapPool.length === 0 || Math.random() * 100 < ratio);
        const esc = sortearPorRate(usarEsp ? specialPool : mapPool) || sortearPorRate(specialPool);
        if (esc) out.push({ id: esc.value, amount: num(esc.amount, 0) });
      }
      return out;
    }
    if (t === 'ItemThemeType' || t === 'ItemStateType' || t === 'ItemThemeRange') {
      const cand = [];
      if (theme.useSpecialItems !== false) cand.push(...specialPool);
      if (theme.useMapItems) cand.push(...mapPool);
      const filtrados = cand.filter((it) => {
        if (!it || !it.value || it.isMoney) return false;
        if (t === 'ItemThemeType') return _itemBateUseType(it.value, theme.useType);
        if (t === 'ItemStateType') return _itemBateStateType(it.value, theme.stateType);
        if (t === 'ItemThemeRange') return Array.isArray(theme.range) && theme.range.includes(it.value);
        return true;
      });
      const base = filtrados.length ? filtrados : specialPool;
      for (let i = 0; i < qtd && base.length > 0; i++) {
        const esc = sortearPorRate(base);
        if (esc) out.push({ id: esc.value, amount: num(esc.amount, 0) });
      }
      return out;
    }
    return null;
  }

  function escolherItens(passosHouse, zonaId, floorIdx0, maxItens) {
    const itens = [];
    const mapPool = _poolItensDoAndar(zonaId, floorIdx0);
    for (const passo of passosHouse) {
      const pool = filtrarPoolPorRange(passo && passo.itemPool, floorIdx0);
      const themes = filtrarPoolPorRange(passo && passo.itemThemes, floorIdx0);
      if (themes.length > 0) {
        const escolhido = sortearPorRate(themes);
        const viaTheme = escolhido && escolhido.theme
          ? _gerarPorItemTheme(escolhido.theme, pool, mapPool, maxItens - itens.length)
          : null;
        if (Array.isArray(viaTheme) && viaTheme.length > 0) {
          itens.push(...viaTheme);
          if (itens.length >= maxItens) break;
          continue;
        }
      }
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

  function _tiposDaEspecie(species) {
    const k = String(species || '').toLowerCase();
    const sd = (typeof window !== 'undefined' && window.SPECIES_DATA && window.SPECIES_DATA[k]) || null;
    if (sd && Array.isArray(sd.types)) return sd.types.map(t => String(t).toLowerCase());
    const m = (typeof window !== 'undefined' && window.MONSTERS_GEN1 && window.MONSTERS_GEN1[k]) || null;
    if (m && Array.isArray(m.tipos)) return m.tipos.map(t => String(t).toLowerCase());
    return [];
  }

  function _especieSuportada(species) {
    const k = String(species || '').trim().toLowerCase();
    if (!k) return false;
    if (typeof window !== 'undefined' && window.animDataLoader && window.animDataLoader.pastas) {
      return !!window.animDataLoader.pastas[k];
    }
    return true;
  }

  function _poolMobsDoAndar(zonaId, floorIdx0) {
    try {
      const zona = window.zoneLoader && typeof window.zoneLoader.obterZonaPorId === 'function'
        ? window.zoneLoader.obterZonaPorId(zonaId) : null;
      if (!zona || !Array.isArray(zona.equipe)) return [];
      const doPiso = zona.equipe.filter(e =>
        e && (!window.zoneLoader._estaAtiva || window.zoneLoader._estaAtiva(e))
        && Number(e.alcanceMin) <= floorIdx0 && floorIdx0 <= Number(e.alcanceMax)
        && _especieSuportada(e.especie || e.chave)
      );
      const base = doPiso.length ? doPiso : zona.equipe.filter(e =>
        e && (!window.zoneLoader._estaAtiva || window.zoneLoader._estaAtiva(e))
        && _especieSuportada(e.especie || e.chave)
      );
      return base.map(e => ({
        species: e.especie || e.chave,
        levelMin: num(e.nivelMin, 1),
        levelMax: num(e.nivelMax, num(e.nivelMin, 1)),
        rate: num(e.rate, 1),
        tactic: e.tatica || null,
        intrinsic: e.intrinsic || null
      }));
    } catch (_) { return []; }
  }

  function escolherMobs(passosHouse, zonaId, floorIdx0, maxMobs) {
    const mobs = [];
    const mapMobs = _poolMobsDoAndar(zonaId, floorIdx0);
    for (const passo of passosHouse) {
      const poolBruta = filtrarPoolPorRange(passo && passo.mobPool, floorIdx0);
      const poolSuportada = poolBruta.filter(m => m && _especieSuportada(m.species));
      const pool = poolSuportada.length ? poolSuportada : (mapMobs.length ? mapMobs : poolBruta);
      const themes = filtrarPoolPorRange(passo && passo.mobThemes, floorIdx0);
      if (themes.length > 0 && (pool.length > 0 || mapMobs.length > 0)) {
        const chosenTheme = sortearPorRate(themes);
        const th = chosenTheme && chosenTheme.theme;
        if (th) {
          const amt = th.amount || { min: 3, max: maxMobs };
          const qtd = Math.max(1, Math.min(maxMobs - mobs.length, randRange(amt.min || 2, Math.max(amt.min || 2, amt.max || maxMobs))));
          if (th.type === 'MobThemeNone') {
            const ratio = num(th.specialRatio, 50);
            for (let i = 0; i < qtd; i++) {
              const usarEsp = poolSuportada.length > 0 && (mapMobs.length === 0 || Math.random() * 100 < ratio);
              const esc = sortearPorRate(usarEsp ? poolSuportada : mapMobs) || sortearPorRate(pool);
              if (esc) mobs.push(Object.assign({}, esc));
            }
            if (mobs.length >= maxMobs) break;
            continue;
          }
          if (th.type === 'MobThemeTypingSeeded' || th.type === 'MobThemeTypingChosen') {
            let tiposAlvo = Array.isArray(th.types) ? th.types.map(t => String(t).toLowerCase()) : [];
            if (!tiposAlvo.length) {
              const freq = {};
              for (const mm of (mapMobs.length ? mapMobs : pool)) {
                for (const tp of _tiposDaEspecie(mm.species)) freq[tp] = (freq[tp] || 0) + 1;
              }
              tiposAlvo = Object.entries(freq).sort((a, b) => b[1] - a[1]).slice(0, 3).map(x => x[0]);
            }
            const todos = [...poolSuportada, ...mapMobs];
            const filtrados = todos.filter(mm => _especieSuportada(mm.species) && _tiposDaEspecie(mm.species).some(tp => tiposAlvo.includes(tp)));
            const base = filtrados.length ? filtrados : (mapMobs.length ? mapMobs : pool);
            for (let i = 0; i < qtd && base.length > 0; i++) {
              const esc = sortearPorRate(base);
              if (esc) mobs.push(Object.assign({}, esc));
            }
            if (mobs.length >= maxMobs) break;
            continue;
          }
        }
      }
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
    const chances = passosHouse.map(p => num(p && p.chance, NaN)).filter(n => Number.isFinite(n));
    if (chances.length === 0) return true;
    const chance = Math.max(0, Math.min(100, chances[0]));
    return Math.random() * 100 < chance;
  }

  const MonsterHouse = {
    estado: null,

    limpar() {
      this.estado = null;
      if (typeof window !== 'undefined') {
        window.__monsterHouseAtual = null;
        window.__intrusionChecks = [];
      }
    },

    planejar({ andar, zonaId, mapa } = {}) {
      this.limpar();
      const floor = Math.max(1, num(andar, 1));
      const floorIdx0 = floor - 1;
      const zfp = (typeof window !== 'undefined') ? window.zoneFloorPlan : null;
      const passos = (zfp && typeof zfp.obterPassos === 'function') ? zfp.obterPassos(zonaId, floor, 0) : [];
      const passosHouse = passoHouseAplicavel(passos, floorIdx0);
      if (passosHouse.length === 0) return null;
      if (!rolarChance(passosHouse)) {
        window.DevSandbox?.enviarMensagemDevLog?.(` MONSTER_HOUSE B${floor}F (${zonaId}): chance falhou (passo presente).`);
        return null;
      }

      const houseType = (passosHouse[0] && passosHouse[0].houseType) || 'MonsterHouseStep';
      const sala = escolherSala(mapa, mapa && mapa.spawnLider, mapa && mapa.escada, houseType);
      if (!sala) return null;

      const evitar = [];
      if (mapa && mapa.spawnLider) evitar.push(mapa.spawnLider);
      if (mapa && mapa.escada) evitar.push(mapa.escada);
      const livres = embaralhar(tilesLivresDaSala(mapa, sala, evitar));
      if (livres.length < 4) return null;

      const maxItens = Math.max(0, Math.min(livres.length >> 1, 8));
      const maxMobs = Math.max(1, Math.min(Math.floor(livres.length / 3), 6));

      const itens = escolherItens(passosHouse, zonaId, floorIdx0, maxItens);
      const mobs = escolherMobs(passosHouse, zonaId, floorIdx0, maxMobs);
      if (mobs.length === 0) return null;

      const itemTiles = livres.slice(0, itens.length);
      const mobTiles = livres.slice(itens.length);

      for (let i = 0; i < itens.length; i++) {
        const it = itens[i];
        const tile = itemTiles[i];
        if (!it || !tile || !window.itensChaoManager) continue;
        try {
          if (it.isMoney) {
            const entry = { id: 'money', isMoney: true, amount: it.amount || 100, sprite: 'Money_Yellow', nome: 'Poke', x: tile.x, y: tile.y, gridX: tile.x, gridY: tile.y };
            window.itensChaoManager.itens?.push(entry);
          } else if (typeof window.itensChaoManager.adicionarAoChao === 'function') {
            window.itensChaoManager.adicionarAoChao(it.id, tile.x, tile.y, { amount: it.amount || 0 });
          } else if (Array.isArray(window.itensNoChao)) {
            window.itensNoChao.push({ id: it.id, x: tile.x, y: tile.y, amount: it.amount || 0 });
          }
        } catch (_) {}
      }

      // Registra intrusion_check canônico e marca warning tiles na sala
      const warningTiles = (Array.isArray(sala.tiles) && sala.tiles.length ? sala.tiles : [])
        .map(p => ({ x: p.x, y: p.y }));
      sala.ehMonsterHouse = true;

      this.estado = {
        ativa: false,
        disparada: false,
        houseType,
        zonaId: zonaId || null,
        andar: floor,
        sala: { x: sala.x, y: sala.y, w: sala.w, h: sala.h },
        warningTiles,
        mobsPendentes: mobs,
        tilesMob: mobTiles,
        itensColocados: itens.length
      };
      if (typeof window !== 'undefined') {
        window.__monsterHouseAtual = this.estado;
        window.__intrusionChecks = [{ tipo: 'monster_house', bounds: this.estado.sala, dispara: () => this.checarEntrada }];
      }
      window.DevSandbox?.enviarMensagemDevLog?.(` MONSTER_HOUSE B${floor}F (${zonaId}, ${houseType}): armada sala ${sala.x},${sala.y} ${sala.w}x${sala.h} (${mobs.length} mobs, ${itens.length} itens).`);
      return this.estado;
    },

    async checarEntrada(jogadorX, jogadorY) {
      const e = this.estado;
      if (!e || e.disparada) return false;
      if (!salaContem(e.sala, jogadorX, jogadorY)) return false;
      e.disparada = true;
      e.ativa = true;
      e.warningTiles = [];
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
        const nivel = mob.levelScale
          ? Math.max(1, num(mob.levelScale.minLevel, 1) + Math.floor((e.andar * num(mob.levelScale.num, 1)) / Math.max(1, num(mob.levelScale.den, 1))))
          : (nivelMin + randInt((nivelMax - nivelMin) + 1));
        const spawnFeatures = [];
        if (mob.movesOffStartAt != null) spawnFeatures.push('MobSpawnMovesOff');
        if (mob.unrecruitable) spawnFeatures.push('MobSpawnUnrecruitable');
        if (mob.weak) spawnFeatures.push('MobSpawnWeak');
        try {
          const antes = Array.isArray(window.listaInimigos) ? window.listaInimigos.length : 0;
          await window.DevSandbox.adicionar(chave, pos.x, pos.y, mob.tactic || null, nivel, null, mob.intrinsic || null, spawnFeatures.length ? spawnFeatures : null, null);
          const depois = Array.isArray(window.listaInimigos) ? window.listaInimigos.length : 0;
          if (depois > antes || antes === 0 && !Array.isArray(window.listaInimigos)) spawnados++;
        } catch (_) {}
      }
      window.DevSandbox?.enviarMensagemDevLog?.(` MONSTER_HOUSE ativada: ${spawnados}/${mobs.length} mobs.`);
      return true;
    }
  };

  window.MonsterHouse = MonsterHouse;
})();
