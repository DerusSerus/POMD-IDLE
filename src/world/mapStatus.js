// =========================================================================
// MOTOR DE MAP STATUS / CLIMA (canônico PMDO)
// Equivalente reduzido ao MapStatusData + GiveMapStatusEvent ("Sunny Day"/"Rain Dance"/...):
// Sunny Day / Rain Dance / Hail / Sandstorm / Fog / Gravity / Terrains (Electric/Grassy/Misty/Psychic)
// O jogo ainda não tem terrenos/gravidade mecânicos reais — eles viram CLIMA cosmético com tint no mundo.
//
// Squinha própria com nada mais: janela `window.mapStatus`
// { id: 'sunny'|'rain'|'sandstorm'|'hail'|'fog'|null, turns: N, ultimaRodada: rodada }
// Canônico (MapStatusInfo.cs / MapStatusCountDownEvent / MapTickEvent):
//   MapCountDownState.Counter = 50 por padrão (GiveMapStatusEvent.Counter = 0 nos
//   13 golpes do dump usa esse default), decrementado 1 por rodada;
//   MapTickState.Counter anda (n+1)%10 por rodada e WeatherDamage/WeatherHeal só
//   atuam quando ele é múltiplo de 5 — ou seja, o clima age a cada 5 rodadas,
//   com MaxHP/12 (não 1/16), Sandstorm: rocha/terra/metal imunes e Hail: gelo imune.
// Defog (clear) só remove os MapStatus com MapWeatherState (clima e terrenos);
// Gravity/Rooms não têm esse estado e permanecem ativos no canônico.
// =========================================================================

const MAP_STATUS_DEF = Object.freeze({
 sunny: { nomePt: 'Ensolarado', tint: 'rgba(255, 220, 90, 0.12)', icone: '' },
 rain: { nomePt: 'Chuva', tint: 'rgba(80, 140, 255, 0.13)', icone: '' },
 sandstorm: { nomePt: 'Tempestade de Areia', icone: '', tint: 'rgba(190, 150, 60, 0.16)' },
 hail: { nomePt: 'Granizo', tint: 'rgba(150, 200, 255, 0.14)', icone: '' },
 // Canonico (Data/MapStatus/fog.json): OverlayEmitter AnimIndex "Fog",
 // Color 51,51,51,102 (0.4), Layer 4 (Topo), FrameTime 3, 50 turnos.
 fog: { nomePt: 'Neblina', tint: 'rgba(51, 51, 51, 0.4)', icone: '', overlay: 'fog' },
 gravity: { nomePt: 'Gravidade', tint: 'rgba(150, 150, 150, 0.12)', icone: '' },
 electric_terrain: { nomePt: 'Terreno Elétrico', tint: 'rgba(255, 240, 120, 0.12)', icone: '' },
 grassy_terrain: { nomePt: 'Terreno Grama', tint: 'rgba(120, 220, 120, 0.12)', icone: '' },
 misty_terrain: { nomePt: 'Terreno Névoa', tint: 'rgba(255, 150, 220, 0.12)', icone: '' },
 psychic_terrain: { nomePt: 'Terreno Psíquico', tint: 'rgba(180, 120, 255, 0.12)', icone: '' },
 magic_room: { nomePt: 'Sala Mágica', tint: 'rgba(120, 240, 255, 0.10)', icone: '' },
 trick_room: { nomePt: 'Sala Trick', tint: 'rgba(220, 120, 255, 0.12)', icone: '' },
  // Canonico (Data/MapStatus/inverse.json): InverseEvent inverte a efetividade
  // de tipos (N_E/NVE -> S_E, S_E -> NVE). Aplicado em combate.js.
  inverse: { nomePt: 'Inversao', tint: 'rgba(76, 76, 76, 0.30)', icone: '' },
  // Canonico (MapStatusInfo.cs ii==41): Scanner da visao total a Faction.Player
  // (SetSight Clear + SeeChars + SeeItems). Sem overlay/tint.
  scanner: { nomePt: 'Scanner', tint: 'rgba(0, 0, 0, 0)', icone: '' }
});
window.MAP_STATUS_DEF = MAP_STATUS_DEF;

// MapWeatherState do dump: identifica os MapStatus que ReplaceStatusGroupEvent
// (Defog/Clear) remove. Fog e Electric/Grassy/Misty/Psychic Terrain também têm o estado.
const MAP_WEATHER_IDS = new Set([
  'sunny', 'rain', 'sandstorm', 'hail', 'fog',
  'electric_terrain', 'grassy_terrain', 'misty_terrain', 'psychic_terrain'
]);
// RepeatMethod MapStatusToggleEvent: usar a sala de novo desliga o efeito.
const MAP_TOGGLE_IDS = new Set(['trick_room', 'wonder_room', 'magic_room']);
// MapStatusData de clima/terreno: MapCountDownState.Counter = 50.
const MAP_STATUS_TURNOS_PADRAO = 50;

class MapStatusEngine {
 constructor() {
 console.log(' [MAPSTATUS] Motor de clima/terreno inicializado.');
 this.id = null;
 this.turns = 0;
 this.ultimaRodada = -1;
 this.tickCounter = 0;
 this.tickDaRodada = 0;
 // OverlayEmitter canonico de fog.json: BGAnim "Fog" (128x128, 1 frame),
 // Color 51,51,51,102. O PNG e convertido de Content/BG/Fog.dir para
 // assets/particle/Fog.png; aqui ele recebe a tinta canonica e vira pattern.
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

 // Aplica (ou estende) o clima — GiveMapStatusEvent canônico
 aplicar(id, turnos) {
  if (id === 'thief' || id === 'shopping' || id === 'shop_security') {
   this.id = id;
   this.turns = (turnos != null) ? Math.max(1, turnos | 0) : 9999;
   this.ultimaRodada = (typeof window !== 'undefined' && window.turnos) ? window.turnos.numeroRodada : 1;
   this._tickCounter = 0;
   return;
  }
 const total = Math.max(1, Number(turnos) || MAP_STATUS_TURNOS_PADRAO);
 // Toggle (Trick/Wonder/Magic Room): reaplicar desliga. As salas não têm
 // MapWeatherState, então não podem passar por limpar() (que é o Defog).
 if (this.id === id && MAP_TOGGLE_IDS.has(id)) {
 const defToggle = MAP_STATUS_DEF[id];
 this.id = null;
 this.turns = 0;
 this.tickCounter = 0;
 this.tickDaRodada = 0;
 this.ultimaRodada = -1;
 window.hud?.enviarMensagemLog(` <b>${defToggle ? defToggle.nomePt : id}</b> terminou.`);
 return { ok: true, desligado: true };
 }
 // MapStatusRefreshEvent: um novo clima do mesmo tipo só estende o contador.
 if (this.id === id) {
 this.turns = Math.max(this.turns, total);
 return { ok: true, estendido: true };
 }
 const def = MAP_STATUS_DEF[id];
 // status de mapa exótico sem tint próprio: registra ainda assim (cosmético + contador)
 this.id = id;
 this.turns = total;
 this.tickCounter = 0;
 this.tickDaRodada = 0;
 this.ultimaRodada = -1;
 if (!def) return { ok: true, generico: true };
 if (id === 'fog') {
  window.hud?.enviarMensagemLog(' <span style="color:#c8c8c8"><b>NEBLINA</b></span> envolveu o andar!');
 } else {
  window.hud?.enviarMensagemLog(` <span style="color:#ffd76a"><b>${def.icone} ${def.nomePt.toUpperCase()}</b></span> surgiu no andar!`);
 }
 return { ok: true };
 }

 _tiposDe(ator) {
 if (window.statusEngine && typeof window.statusEngine._tiposDe === 'function') return window.statusEngine._tiposDe(ator);
 return [];
 }

 // Dano por rodada canônico: WeatherDamageEvent usa MaxHP/12, mas só quando
 // MapTickState.Counter % 5 == 0 (ver tickAlvo).
 // Sandstorm: rocha/terra/metal imunes | Hail: gelo imune.
 danoAlvo(alvo) {
 if (!alvo || alvo.estaMorrendo) return 0;
 const maxHP = (typeof alvo.obterVidaMaxima === 'function') ? alvo.obterVidaMaxima() : (alvo.hpMaximo || 45);
 const tipos = this._tiposDe(alvo);
 let imune = false;
 if (this.id === 'sandstorm') imune = tipos.includes('rock') || tipos.includes('ground') || tipos.includes('steel');
 else if (this.id === 'hail') imune = tipos.includes('ice');
 else return 0;
 if (imune) return 0;
 const dano = Math.max(1, Math.floor(maxHP / 12));
 if (typeof alvo.receberDano === 'function') alvo.receberDano(dano);
 window.hud?.enviarMensagemLog(` <b>${alvo.nome}</b> sofreu <span style="color:#ff8888">${dano} de dano</span> do clima!`);
 return dano;
 }

 // Tick por ator por rodada — também serve ao Grassy Terrain (cura por rodada).
 // Ordem canônica do OnMapTurnEnds: WeatherDamage/WeatherHeal (prio 0, com o
 // MapTickState atual) -> MapTickEvent (+1 mod 10, prio 5) -> CountDown (-1 turno).
 tickAlvo(alvo) {
 if (!this.id) return;
 const rodada = (window.turnos && Number(window.turnos.numeroRodada)) || 0;
 if (rodada !== this.ultimaRodada) {
 this.ultimaRodada = rodada;
 this.tickDaRodada = this.tickCounter;
 this.tickCounter = (this.tickCounter + 1) % 10;
 this.turns--;
 if (this.turns <= 0) {
 const idAtual = this.id;
 const def = MAP_STATUS_DEF[idAtual];
 window.hud?.enviarMensagemLog(idAtual === 'fog'
  ? ' A neblina se dissipou.'
  : ` O clima <b>${def ? def.nomePt : idAtual}</b> acabou.`);
 this.id = null;
 this.turns = 0;
 this.tickCounter = 0;
 this.tickDaRodada = 0;
 return;
 }
 }
 // WeatherDamageEvent/WeatherHealEvent: só a cada 5 rodadas.
 if (this.tickDaRodada % 5 !== 0) return;
 // Grassy Terrain: WeatherHealEvent cura MaxHP/12 em todos, exceto voo.
 if (this.id === 'grassy_terrain' && alvo && !alvo.estaMorrendo) {
 const tipos = this._tiposDe(alvo);
 if (!tipos.includes('flying')) {
 const liderCombate = (typeof window !== 'undefined') && (window.player || window.player);
 const ehLider = (alvo === liderCombate);
 const maxHP = (typeof alvo.obterVidaMaxima === 'function') ? alvo.obterVidaMaxima() : (alvo.hpMaximo || 45);
 const hpAtual = ehLider ? (Number(window.heroiHP) || 0) : (Number(alvo.hp) || 0);
 if (hpAtual < maxHP && window.statusEngine && typeof window.statusEngine.curarAlvo === 'function') {
 const q = Math.max(1, Math.floor(maxHP / 12));
 window.statusEngine.curarAlvo(alvo, q);
 }
 }
 }
 this.danoAlvo(alvo);
 }

 // Retorna true se o terreno ativo impede aplicar o status no ator (ex.: Misty → majors; Electric/Psychic → sleep)
 terrainBlocksStatusApply(statusId, alvo) {
 if (!this.id) return false;
 if (this.id === 'misty_terrain' && ['poison', 'poison_toxic', 'burn', 'paralyze', 'sleep', 'freeze'].includes(statusId)) return true;
 if ((this.id === 'electric_terrain' || this.id === 'psychic_terrain') && statusId === 'sleep') return true;
 return false;
 }


 isStatusAtivo(id) {
  if (!id) return !!this.id;
  return String(this.id || '') === String(id);
 }

 obterId() { return this.id || null; }

 // Defog (Clear): RemoveWeather/ReplaceStatusGroupEvent(MapWeatherState) remove
 // apenas clima e terrenos. Gravity e as Rooms não têm MapWeatherState e ficam.
 limpar() {
 if (!this.id) return false;
 if (!MAP_WEATHER_IDS.has(this.id)) {
 window.hud?.enviarMensagemLog(' Defog não afeta Gravidade nem Salas.');
 return false;
 }
 const idAtual = this.id;
 const def = MAP_STATUS_DEF[idAtual];
 this.id = null;
 this.turns = 0;
 this.tickCounter = 0;
 this.tickDaRodada = 0;
 this.ultimaRodada = -1;
 window.hud?.enviarMensagemLog(idAtual === 'fog'
  ? ' A neblina se dissipou.'
  : ` O clima <b>${def ? def.nomePt : ''}</b> foi dissipado!`);
 return true;
 }

 // Tint de mundo (chamado antes da barra de status, por cima da cena)
 desenhar(ctx) {
 if (!this.id || !ctx) return;
 const def = MAP_STATUS_DEF[this.id];
 if (!def) return;
 // fog.json usa OverlayEmitter com BGAnim "Fog": repetition em X/Y, sem
 // movimento e alpha 102/255. Enquanto o PNG nao carregar, usa o tint simples.
 if (this.id === 'fog' && this._fogTile && ctx.createPattern) {
  const pattern = ctx.createPattern(this._fogTile, 'repeat');
  if (pattern) {
   ctx.save();
   ctx.globalAlpha = 102 / 255;
   ctx.fillStyle = pattern;
   ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
   ctx.restore();
   return;
  }
 }
 ctx.save();
 ctx.fillStyle = def.tint;
 ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
 ctx.restore();
 }
}
window.mapStatus = new MapStatusEngine();
