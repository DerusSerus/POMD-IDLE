// =========================================================================
// MOTOR DE MAP STATUS / CLIMA (canônico PMDO)
// Equivalente reduzido ao MapStatusData + GiveMapStatusEvent ("Sunny Day"/"Rain Dance"/...):
// Sunny Day / Rain Dance / Hail / Sandstorm / Gravity / Terrains (Electric/Grassy/Misty/Psychic)
// O jogo ainda não tem terrenos/gravidade mecânicos reais — eles viram CLIMA cosmético com tint no mundo.
//
// Squinha própria com nada mais: janela `window.mapStatus`
// { id: 'sunny'|'rain'|'sandstorm'|'hail'|null, turns: N, ultimaRodada: rodada }
// tickAlvo(ator) por rodada: dano de sandstorm/hail (1/16 máx HP) — canônicos:
// Sandstorm: rocha/terra/metal imunes · Hail: gelo imune
// decrementa a duração UMA vez por rodada (o hook finalizarRodadaCompleta chama isto)
// =========================================================================

const MAP_STATUS_DEF = Object.freeze({
 sunny: { nomePt: 'Ensolarado', tint: 'rgba(255, 220, 90, 0.12)', icone: '' },
 rain: { nomePt: 'Chuva', tint: 'rgba(80, 140, 255, 0.13)', icone: '' },
 sandstorm: { nomePt: 'Tempestade de Areia', icone: '', tint: 'rgba(190, 150, 60, 0.16)' },
 hail: { nomePt: 'Granizo', tint: 'rgba(150, 200, 255, 0.14)', icone: '' },
 gravity: { nomePt: 'Gravidade', tint: 'rgba(150, 150, 150, 0.12)', icone: '' },
 electric_terrain: { nomePt: 'Terreno Elétrico', tint: 'rgba(255, 240, 120, 0.12)', icone: '' },
 grassy_terrain: { nomePt: 'Terreno Grama', tint: 'rgba(120, 220, 120, 0.12)', icone: '' },
 misty_terrain: { nomePt: 'Terreno Névoa', tint: 'rgba(255, 150, 220, 0.12)', icone: '' },
 psychic_terrain: { nomePt: 'Terreno Psíquico', tint: 'rgba(180, 120, 255, 0.12)', icone: '' },
 magic_room: { nomePt: 'Sala Mágica', tint: 'rgba(120, 240, 255, 0.10)', icone: '' },
 trick_room: { nomePt: 'Sala Trick', tint: 'rgba(220, 120, 255, 0.12)', icone: '' }
});
window.MAP_STATUS_DEF = MAP_STATUS_DEF;

class MapStatusEngine {
 constructor() {
 console.log(' [MAPSTATUS] Motor de clima/terreno inicializado.');
 this.id = null;
 this.turns = 0;
 this.ultimaRodada = -1;
 }

 // Aplica (ou estende) o clima — GiveMapStatusEvent canônico
 aplicar(id, turnos) {
 const def = MAP_STATUS_DEF[id];
 if (!def) {
 // status de mapa exótico sem tint próprio: registra ainda assim (cosmético + contador)
 this.id = id;
 this.turns = Math.max(1, Number(turnos) || 5);
 return { ok: true, generico: true };
 }
 this.id = id;
 this.turns = Math.max(1, Number(turnos) || 5);
 window.hud?.enviarMensagemLog(` <span style="color:#ffd76a"><b>${def.icone} ${def.nomePt.toUpperCase()}</b></span> surgiu no andar!`);
 return { ok: true };
 }

 _tiposDe(ator) {
 if (window.statusEngine && typeof window.statusEngine._tiposDe === 'function') return window.statusEngine._tiposDe(ator);
 return [];
 }

 // Dano por rodada canônico: sandstorm 1/16 máxHP (rocha/terra/metal imunes) | hail 1/16 (gelo imune)
 danoAlvo(alvo) {
 if (!alvo || alvo.estaMorrendo) return 0;
 const maxHP = (typeof alvo.obterVidaMaxima === 'function') ? alvo.obterVidaMaxima() : (alvo.hpMaximo || 45);
 const tipos = this._tiposDe(alvo);
 let imune = false;
 if (this.id === 'sandstorm') imune = tipos.includes('rock') || tipos.includes('ground') || tipos.includes('steel');
 else if (this.id === 'hail') imune = tipos.includes('ice');
 else return 0;
 if (imune) return 0;
 const dano = Math.max(1, Math.floor(maxHP / 16));
 if (typeof alvo.receberDano === 'function') alvo.receberDano(dano);
 window.hud?.enviarMensagemLog(` <b>${alvo.nome}</b> sofreu <span style="color:#ff8888">${dano} de dano</span> do clima!`);
 return dano;
 }

 // Tick por ator por rodada — também serve ao Grassy Terrain (cura por rodada)
 tickAlvo(alvo) {
 if (!this.id) return;
 // Grassy Terrain: cura 1/16 do HP máximo por ator por rodada (leader usa window.heroiHP, inimigos usam .hp)
 if (this.id === 'grassy_terrain' && alvo && !alvo.estaMorrendo) {
 const liderCombate = (typeof window !== 'undefined') && (window.player || window.player);
 const ehLider = (alvo === liderCombate);
 const maxHP = (typeof alvo.obterVidaMaxima === 'function') ? alvo.obterVidaMaxima() : (alvo.hpMaximo || 45);
 const hpAtual = ehLider ? (Number(window.heroiHP) || 0) : (Number(alvo.hp) || 0);
 if (hpAtual < maxHP && window.statusEngine && typeof window.statusEngine.curarAlvo === 'function') {
 const q = Math.max(1, Math.floor(maxHP / 16));
 window.statusEngine.curarAlvo(alvo, q);
 }
 }
 this.danoAlvo(alvo);
 const rodada = (window.turnos && Number(window.turnos.numeroRodada)) || 0;
 if (rodada !== this.ultimaRodada) {
 this.ultimaRodada = rodada;
 this.turns--;
 if (this.turns <= 0) {
 const def = MAP_STATUS_DEF[this.id];
 window.hud?.enviarMensagemLog(` O clima <b>${def ? def.nomePt : this.id}</b> acabou.`);
 this.id = null;
 this.turns = 0;
 }
 }
 }

 // Retorna true se o terreno ativo impede aplicar o status no ator (ex.: Misty → majors; Electric/Psychic → sleep)
 terrainBlocksStatusApply(statusId, alvo) {
 if (!this.id) return false;
 if (this.id === 'misty_terrain' && ['poison', 'poison_toxic', 'burn', 'paralyze', 'sleep', 'freeze'].includes(statusId)) return true;
 if ((this.id === 'electric_terrain' || this.id === 'psychic_terrain') && statusId === 'sleep') return true;
 return false;
 }

 // Defog (Clear): zera qualquer clima/terreno ativo
 limpar() {
 const tinha = Boolean(this.id);
 this.id = null;
 this.turns = 0;
 this.ultimaRodada = -1;
 if (tinha) window.hud?.enviarMensagemLog(' O clima foi dissipado!');
 return tinha;
 }

 // Tint de mundo (chamado antes da barra de status, por cima da cena)
 desenhar(ctx) {
 if (!this.id || !ctx) return;
 const def = MAP_STATUS_DEF[this.id];
 if (!def) return;
 ctx.save();
 ctx.fillStyle = def.tint;
 ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
 ctx.restore();
 }
}
window.mapStatus = new MapStatusEngine();
