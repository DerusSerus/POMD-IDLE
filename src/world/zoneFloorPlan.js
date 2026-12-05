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
      const r = await fetch('data/zone_floor_plan.json?v=20261205_b2');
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

  // Resumo util para o gerador/runtime (B2/B3/B5).
  resumirAndar(zoneId, floor = 1, segmentIndex = 0) {
    const passos = this.obterPassos(zoneId, floor, segmentIndex);
    const tipos = this.tiposPassos(zoneId, floor, segmentIndex);
    const tem = (t) => tipos.includes(t);
    return {
      zoneId: String(zoneId || ''),
      floor: Math.max(1, Number(floor) || 1),
      segmentIndex: Number(segmentIndex) || 0,
      tipos,
      nome: this.obterNomeAndar(zoneId, floor, segmentIndex),
      temHouse: tem('SpreadHouseZoneStep'),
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
      passos
    };
  }
}

window.ZoneFloorPlan = ZoneFloorPlan;
window.zoneFloorPlan = window.zoneFloorPlan || new ZoneFloorPlan();
