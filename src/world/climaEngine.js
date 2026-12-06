// =========================================================================
// MOTOR DE CLIMA DO ANDAR (climaEngine.js)
// Canônico PMDC: clima global do dungeon (WeatherState: rain / sunny / hail / snow).
// No PMD: Blizzard/Hurricane/Thunder (SetAccuracyEvent) acertam sempre sob o
// clima correspondente e apenas 50% sob Sol; as ficha base usa o HitRate do dump.
// Sem contador de turnos — o clima sorteado vale pelo andar inteiro.
// =========================================================================
window.climaEngine = (() => {
 const CLIMAS = {
 rain: { id: "rain", nomePt: "Chuva" },
 sunny: { id: "sunny", nomePt: "Sol" },
 hail: { id: "hail", nomePt: "Granizo" },
 snow: { id: "snow", nomePt: "Neve" },
 sandstorm: { id: "sandstorm", nomePt: "Tempestade de Areia" }
 };
 // WeatherNeededEvent/SetAccuracyEvent (Blizzard 59, Hurricane 542, Thunder 87):
 // -1 => acerto certo (Accuracy ignora HitRate); 50 => cinquenta por cento.
 const ACERTO_CERTO = -1;
 const POR_CLIMA_SKILL = {
 59: { weatherOK: ["hail", "snow"], sunny: true }, // Blizzard
 87: { weatherOK: ["rain"], sunny: true }, // Thunder
 542: { weatherOK: ["rain"], sunny: true } // Hurricane
 };
 let atual = null;

 function _log(msg) {
 if (window.hud && typeof window.hud.enviarMensagemLog === "function") {
 window.hud.enviarMensagemLog(msg);
 }
 }

 function get() { return atual ? atual.id : null; }

 function getNome() { return atual ? atual.nomePt : null; }

 function aplicar(id, opcoes) {
 if (!CLIMAS[id]) return false;
 atual = { ...CLIMAS[id] };
 if ((!opcoes || !opcoes.origemMapStatus) && typeof window !== 'undefined' && window.mapStatus
   && typeof window.mapStatus.aplicar === 'function') {
  try { window.mapStatus.aplicar(id, 9999, { silencioso: true, origemClimaEngine: true }); } catch (_) {}
 }
 if (!opcoes || !opcoes.silencioso) {
 _log(`<b>CLIMA:</b> ${atual.nomePt.toUpperCase()}!`);
 }
 return true;
 }

 function limpar(opcoes) {
 const tinha = Boolean(atual);
 atual = null;
 if ((!opcoes || !opcoes.origemMapStatus) && typeof window !== 'undefined' && window.mapStatus
   && typeof window.mapStatus.limpar === 'function') {
  try { window.mapStatus.limpar({ silencioso: true, origemClimaEngine: true }); } catch (_) {}
 }
 if (tinha && (!opcoes || !opcoes.silencioso)) {
 _log("<b>CLIMA:</b> sem clima.");
 }
 return tinha;
 }

 // Sorteia o clima do andar ao gerar o mapa: 30% de chance de um dos 4, senão limpo.
 function sortearParaAndar() {
 const sorteio = Math.random();
 if (sorteio >= 0.30) {
 limpar({ silencioso: true });
 return null;
 }
 const ids = Object.keys(CLIMAS);
 const id = ids[Math.floor(Math.random() * ids.length)];
 aplicar(id);
 return id;
 }

 // Modificador de acerto do SetAccuracyEvent climático.
 // -1 => acerto certo (Blizzard sob hail/snow, Thunder/Hurricane sob chuva)
 // 50 => cinquenta por cento (qualquer um sob sol)
 // null => sem mudança (usa o HitRate de base da ficha)
 function aplicarClimaDoAndar(zona, andar) {
  let ids = null;
  if (typeof window !== 'undefined' && window.zoneLoader
      && typeof window.zoneLoader.climaDoAndar === 'function') {
    const entrada = window.zoneLoader.climaDoAndar(zona, andar);
    if (entrada && Array.isArray(entrada.ids)) ids = entrada.ids;
  }
  if (!ids && zona && typeof window !== 'undefined' && window.zoneFloorPlan
      && typeof window.zoneFloorPlan.obterFloorDef === 'function') {
    const def = window.zoneFloorPlan.obterFloorDef(zona.id, andar, 0);
    if (def && def.defaultMapStatus && Array.isArray(def.defaultMapStatus.statuses)) {
      ids = def.defaultMapStatus.statuses;
    }
  }
  if (!ids) return null;
  for (const bruto of ids) {
  const id = String(bruto || '');
  if (id === 'clear') { limpar(); return 'clear'; }
  if (CLIMAS[id]) { aplicar(id); return id; }
  }
  return null;
  }

  function modificadorAccuracy(idSkill) {
 const cfg = POR_CLIMA_SKILL[Number(idSkill)];
 if (!cfg) return null;
 const climaAgora = get();
 if (climaAgora === "sunny" && cfg.sunny) return 50;
 if (climaAgora && cfg.weatherOK.indexOf(climaAgora) >= 0) return ACERTO_CERTO;
 return null;
 }

 return {
 CLIMAS, get, getNome, aplicar, limpar, sortearParaAndar, aplicarClimaDoAndar, modificadorAccuracy
 };
})();
