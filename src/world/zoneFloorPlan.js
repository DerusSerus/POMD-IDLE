// Plano de GenSteps por zona/andar (B2): dados canonicos pre-extraidos de Data/Zone.
// Fonte: data/zone_floor_plan.json gerado por tools/gerar_zone_floor_plan.cjs.
// Objetivo: expor pipeline orientado por dados (quais passos existem por zona/segmento)
// sem reimplementar o executor RogueEssence completo.
class ZoneFloorPlan {
  constructor() {
    this.dados = null;
    this.porZona = {};
    this.carregando = null;
  }

  async carregar() {
    if (this.dados) return this.dados;
    if (!this.carregando) this.carregando = this._ler();
    return this.carregando;
  }

  async _ler() {
    try {
      const r = await fetch('data/zone_floor_plan.json?v=20261206_pattern_terrain_v1');
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      this.dados = await r.json();
      const mapa = {};
      for (const z of (this.dados && this.dados.zonas) || []) mapa[z.id] = z;
      this.porZona = mapa;
    } catch (e) {
      console.error('[ZoneFloorPlan] Falha ao ler data/zone_floor_plan.json:', e);
      this.dados = this.dados || { zonas: [] };
    }
    return this.dados;
  }

  obterZona(zoneId) {
    if (!zoneId) return null;
    return this.porZona[String(zoneId)] || null;
  }

  obterSegmento(zoneId, segmentIndex = 0) {
    const z = this.obterZona(zoneId);
    if (!z || !Array.isArray(z.segments)) return null;
    return z.segments[Number(segmentIndex) || 0] || z.segments[0] || null;
  }

  // Retorna os passos declarados do segmento. "floor" e 1-based (andar do jogo).
  // Range ausente significa passo de segmento inteiro (aplica ao segmento).
  obterPassos(zoneId, floor = 1, segmentIndex = 0) {
    const seg = this.obterSegmento(zoneId, segmentIndex);
    if (!seg || !Array.isArray(seg.steps)) return [];
    const f = Math.max(1, Number(floor) || 1);
    const idx = f - 1; // ranges canonicos usam indice 0-based
    return seg.steps.filter((st) => {
      const r = st && st.range;
      if (!r) return true;
      const min = Number.isFinite(Number(r.min)) ? Number(r.min) : 0;
      const max = Number.isFinite(Number(r.max)) ? Number(r.max) : min;
      return idx >= min && idx <= max;
    });
  }

  temPasso(zoneId, floor, tipoPasso, segmentIndex = 0) {
    const t = String(tipoPasso || '');
    return this.obterPassos(zoneId, floor, segmentIndex).some((s) => s && s.type === t);
  }

  tiposPassos(zoneId, floor, segmentIndex = 0) {
    const out = [];
    const seen = new Set();
    for (const s of this.obterPassos(zoneId, floor, segmentIndex)) {
      const t = s && s.type;
      if (!t || seen.has(t)) continue;
      seen.add(t);
      out.push(t);
    }
    return out;
  }

  obterNomeAndar(zoneId, floor = 1, segmentIndex = 0) {
    const passos = this.obterPassos(zoneId, floor, segmentIndex);
    const nome = passos.find((s) => s && s.type === 'FloorNameDropZoneStep' && s.name);
    if (!nome) return null;
    const tpl = String(nome.name);
    return tpl.replace(/\{0\}/g, String(Math.max(1, Number(floor) || 1)));
  }

  obterFloorDef(zoneId, floor = 1, segmentIndex = 0, rng = null) {
    const seg = this.obterSegmento(zoneId, segmentIndex);
    if (!seg) return null;
    const idx = Math.max(0, (Number(floor) || 1) - 1);
    let def = null;
    if (Array.isArray(seg.floorMap) && Array.isArray(seg.floorDefs) && seg.floorMap.length > 0) {
      const clamped = Math.min(idx, seg.floorMap.length - 1);
      const ref = seg.floorMap[clamped];
      def = seg.floorDefs[ref] || null;
    } else if (Array.isArray(seg.floors) && seg.floors.length > 0) {
      def = seg.floors[Math.min(idx, seg.floors.length - 1)] || null;
    }
    if (!def) return null;
    if (def.floorType === 'ChanceFloorGen' && Array.isArray(def.variants) && def.variants.length > 0) {
      const randFn = (typeof rng === 'function') ? rng : Math.random;
      let total = 0;
      for (const v of def.variants) total += Math.max(0, Number(v && v.rate) || 0);
      if (total > 0) {
        let r = randFn() * total;
        for (const v of def.variants) {
          r -= Math.max(0, Number(v && v.rate) || 0);
          if (r <= 0) return v.floor || def;
        }
      }
      return def.variants[0].floor || def;
    }
    return def;
  }

  obterPassosEspeciais(zoneId, floor = 1, segmentIndex = 0) {
    const passos = this.obterPassos(zoneId, floor, segmentIndex);
    const idx = Math.max(0, (Number(floor) || 1) - 1);
    const dentro = (r) => {
      if (!r) return true;
      const min = Number.isFinite(Number(r.min)) ? Number(r.min) : 0;
      const max = Number.isFinite(Number(r.max)) ? Number(r.max) : min;
      return idx >= min && idx <= max;
    };
    const houses = [];
    const shops = [];
    const vaults = [];
    const bosses = [];
    const specialRooms = [];
    const extraItems = [];
    const visitar = (p) => {
      if (!p) return;
      if (p.type === 'SpreadHouseZoneStep') houses.push(p);
      if (p.type === 'SpreadVaultZoneStep') vaults.push(p);
      if (p.type === 'SpreadBossZoneStep') bosses.push(p);
      if (p.type === 'SpreadRoomZoneStep') specialRooms.push(p);
      if (Array.isArray(p.combinedSteps)) {
        for (const sub of p.combinedSteps) {
          if (sub && dentro(sub.range)) visitar(sub);
        }
      }
      if (Array.isArray(p.shops)) {
        for (const sh of p.shops) {
          if (sh && dentro(sh.range)) shops.push(Object.assign({ chance: p.chance, spreadPlan: p.spreadPlan, quotaMin: p.quotaMin, quotaMax: p.quotaMax }, sh));
        }
      }
      if (Array.isArray(p.extraItems)) {
        for (const it of p.extraItems) {
          if (it && dentro(it.range)) extraItems.push(Object.assign({ chance: p.chance, spreadPlan: p.spreadPlan }, it));
        }
      }
    };
    for (const p of passos) visitar(p);
    return { houses, shops, vaults, bosses, specialRooms, extraItems };
  }

  // Resumo util para o gerador/runtime (B2/B3/B5).
  resumirAndar(zoneId, floor = 1, segmentIndex = 0) {
    const passos = this.obterPassos(zoneId, floor, segmentIndex);
    const tipos = this.tiposPassos(zoneId, floor, segmentIndex);
    const tem = (t) => tipos.includes(t);
    const especiais = this.obterPassosEspeciais(zoneId, floor, segmentIndex);
    const floorDef = this.obterFloorDef(zoneId, floor, segmentIndex);
    return {
      zoneId: String(zoneId || ''),
      floor: Math.max(1, Number(floor) || 1),
      segmentIndex: Number(segmentIndex) || 0,
      tipos,
      nome: this.obterNomeAndar(zoneId, floor, segmentIndex),
      floorDef,
      temHouse: tem('SpreadHouseZoneStep'),
      temShop: especiais.shops.length > 0,
      temVault: tem('SpreadVaultZoneStep'),
      temBoss: tem('SpreadBossZoneStep'),
      temSealedRoom: tem('SpreadRoomZoneStep'),
      temMonsterHouse: passos.some((s) => s && s.type === 'SpreadHouseZoneStep'),
      temSaveVars: tem('SaveVarsZoneStep'),
      temScript: tem('ScriptZoneStep'),
      temMoneySpawn: tem('MoneySpawnZoneStep'),
      temItemSpawn: tem('ItemSpawnZoneStep'),
      temTeamSpawn: tem('TeamSpawnZoneStep'),
      temTileSpawn: tem('TileSpawnZoneStep'),
      especiais,
      passos
    };
  }
}

window.ZoneFloorPlan = ZoneFloorPlan;
window.zoneFloorPlan = window.zoneFloorPlan || new ZoneFloorPlan();
