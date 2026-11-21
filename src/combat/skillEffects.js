// =========================================================================
class SkillEffectsEngine {
 constructor() {
 console.log(' [SKILL FX] Motor de efeitos de skill inicializado (status/estágios/cura/dreno/clima).');
 }

 obterEfeitos(idSkill) {
 if (typeof window === 'undefined' || !window.SKILLS_EFFECTS) return [];
 const lista = window.SKILLS_EFFECTS[String(idSkill)];
 return Array.isArray(lista) ? lista : [];
 }

 _maxHPDe(alvo) {
 if (!alvo) return 1;
 if (typeof alvo.obterVidaMaxima === 'function') return alvo.obterVidaMaxima();
 return alvo.vidaMaximaBase || alvo.hpMaximo || 45;
 }

 // Fonte de verdade do HP no motor: `hpAtual` (Personagem._hpAtualDe / receberDano
 // / curar). `heroiHP` e `hp` sao espelhos usados pelo HUD e por efeitos antigos:
 // sem sincronizar os tres, o HPTo1 mudava so o espelho e o dano real nao seguia.
 _hpAtualDe(alvo) {
 if (!alvo) return 0;
 if (typeof alvo._hpAtualDe === 'function') {
  try { return Math.max(0, Number(alvo._hpAtualDe(alvo)) || 0); } catch (_) {}
 }
 if (typeof window !== 'undefined' && alvo === window.player && typeof window.heroiHP === 'number') return Math.max(0, Number(window.heroiHP) || 0);
 if (typeof alvo.hpAtual === 'number') return Math.max(0, Number(alvo.hpAtual) || 0);
 if (typeof alvo.hp === 'number') return Math.max(0, Number(alvo.hp) || 0);
 return 0;
 }

 _setHP(alvo, valor) {
 if (!alvo) return;
 const maxHP = this._maxHPDe(alvo);
 const v = Math.max(0, Math.min(maxHP, Math.trunc(Number(valor) || 0)));
 if (typeof alvo._setHP === 'function') {
  try { alvo._setHP(alvo, v); return; } catch (_) {}
 }
 if (typeof window !== 'undefined' && alvo === window.player) window.heroiHP = v;
 alvo.hpAtual = v;
 alvo.hp = v;
 }

 _direcaoRadial(origem, alvo) {
  // Direção aproximada de `origem` para `alvo` em 8 direções (canônico: GetClosestDir8)
  if (!origem || !alvo) return { dx: 1, dy: 0 };
  const dx = (alvo.gridX || 0) - (origem.gridX || 0);
  const dy = (alvo.gridY || 0) - (origem.gridY || 0);
  if (dx === 0 && dy === 0) {
   // Alvo na mesma SQM: empurra na direção oposta ao olhar da origem (canônico)
   const L = (typeof origem.linha === 'number' ? origem.linha : 2) | 0;
   const opostos = [{ dx: 0, dy: -1 }, { dx: -1, dy: -1 }, { dx: -1, dy: 0 }, { dx: -1, dy: 1 }, { dx: 0, dy: 1 }, { dx: 1, dy: 1 }, { dx: 1, dy: 0 }, { dx: 1, dy: -1 }];
   return opostos[L] || { dx: 1, dy: 0 };
  }
  const r = Math.round(Math.atan2(dy, dx) / (Math.PI / 4));
  switch (r) {
  case 0: return { dx: 1, dy: 0 };
  case 1: return { dx: 1, dy: 1 };
  case 2: return { dx: 0, dy: 1 };
  case 3: return { dx: -1, dy: 1 };
  case 4:
  case -4: return { dx: -1, dy: 0 };
  case -3: return { dx: -1, dy: -1 };
  case -2: return { dx: 0, dy: -1 };
  case -1: return { dx: 1, dy: -1 };
  default: return { dx: 1, dy: 0 };
  }
 }

 _indiceLinhaDe(dx, dy) {
  // Índice 0..7 (mesmo mapeamento de `linha`) da direção informada
  if (dx === 1 && dy === 0) return 2;
  if (dx === 1 && dy === 1) return 1;
  if (dx === 0 && dy === 1) return 0;
  if (dx === -1 && dy === 1) return 7;
  if (dx === -1 && dy === 0) return 6;
  if (dx === -1 && dy === -1) return 5;
  if (dx === 0 && dy === -1) return 4;
  if (dx === 1 && dy === -1) return 3;
  return null;
 }

 _ocupadoEm(x, y, ignorar) {
 const lista = (typeof window !== 'undefined' && Array.isArray(window.listaInimigos)) ? window.listaInimigos : [];
 for (const e of lista) {
 if (!e || e.estaMorrendo || e === ignorar) continue;
 if (e.gridX === x && e.gridY === y) return true;
 }
 const lider = (typeof window !== 'undefined') && (window.player || window.player);
 if (lider && lider !== ignorar && !lider.estaMorrendo && lider.gridX === x && lider.gridY === y) return true;
 return false;
 }

 _mover(ator, dx, dy, distance) {
 if (!ator) return 0;
 let destX = ator.gridX || 0, destY = ator.gridY || 0;
 let movidos = 0;
 for (let i = 0; i < distance; i++) {
 const nx = destX + dx;
 const ny = destY + dy;
 const andavel = (window.dungeon && typeof window.dungeon.verificarChaoCaminhavel === 'function')
 ? window.dungeon.verificarChaoCaminhavel(nx, ny)
 : true;
 if (!andavel || this._ocupadoEm(nx, ny, ator)) break;
 destX = nx; destY = ny;
 movidos++;
 }
 if (movidos > 0 && typeof ator.iniciarInvestida === 'function') {

 ator.iniciarInvestida(destX, destY, null);
 } else if (movidos > 0) {
 ator.gridX = destX; ator.gridY = destY;
 ator.pixelX = destX * 24; ator.pixelY = destY * 24;
 }
 return movidos;
 }

 // Aplica a lista de efeitos de uma skill num alvo específico (ou no usuário, por `who`)
 // Retorna a lista de donos que receberam efeito EFETIVO (status aplicado / estágio mudou) —
 // usada pelo jogo para soltar o emoticon "pop" no fim da animação (canônico PMDO).
 // AlignmentDifferentEvent (canonico PMDC): true se o alvo e o usuario ou um aliado.
 _ehAliado(alvo, atacante) {
 if (!alvo || !atacante) return false;
 if (alvo === atacante) return true;
 if (typeof alvo.aliado === 'boolean' && alvo.aliado === true) return true;
 if (Array.isArray(window.listaAliados) && window.listaAliados.includes(alvo)) return true;
 return false;
 }

 // ExplorerTeam (canonico PMDC): a equipe do jogador (lider, parceiro e aliados), nunca os inimigos.
 _ehTimeExplorador(ent) {
 if (!ent) return false;
 if (Array.isArray(window.listaInimigos) && window.listaInimigos.includes(ent)) return false;
 if (ent === window.player || ent === window.pika || ent === window.parceiro) return true;
 if (Array.isArray(window.listaAliados) && window.listaAliados.includes(ent)) return true;
 return false;
 }

 // Eventos canonicos que o battleEventDispatcher ja resolve antes deste ponto no fluxo
 // normal (OnHits/AfterActions). Quando o chamador informa dispatcherCobriu, eles nao
 // sao aplicados de novo aqui - evita cura/dreno/recoil/status/estagio duplicados.
 _cobertoPeloDispatcher(efeito) {
 const k = String((efeito && efeito.k) || '');
 // stage: cobre StatChangeState/StatusStackBattleEvent e WeatherStackEvent;
 // o dispatcher ja resolve os dois, inclusive o bonus de clima do Growth.
 if (k === 'stage') return true;
 return k === 'heal' || k === 'weather_heal' || k === 'drain' || k === 'recoil'
 || k === 'hp_to_1' || k === 'status' || k === 'heal_status' || k === 'reset_stages'
 || k === 'maxhp_damage' || k === 'level_damage' || k === 'user_hp_damage'
 || k === 'ohko' || k === 'mapstatus' || k === 'bind' || k === 'knockback' || k === 'hop';
 }

 aplicarEm(atacante, alvo, idSkill, danoCausado, opcoes) {
 const afetados = [];
 const marcarAfetado = (dono) => { if (dono && !afetados.includes(dono)) afetados.push(dono); };
 const efeitos = this.obterEfeitos(idSkill);
 const dano = Math.max(0, Number(danoCausado) || 0);
 const pularCobertos = !!(opcoes && opcoes.dispatcherCobriu);
 for (const efeito of efeitos) {
 if (pularCobertos && this._cobertoPeloDispatcher(efeito)) continue;
 const chance = Number(efeito.chance);
 const rolou = !(chance > 0 && chance < 100) || (Math.random() * 100 < chance);
 if (!rolou) continue;
 // AlignmentDifferentEvent (canonico PMDC): efeitos com `when` so valem para o
 // alinhamento do alvo - 'ally' = self+aliados (bit 1|2), 'foe' = inimigos (bit 4).
 if (efeito.when) {
  const ehAliadoAlvo = this._ehAliado(alvo, atacante);
  const quando = String(efeito.when).toLowerCase();
  if (quando === 'ally' && !ehAliadoAlvo) continue;
  if (quando === 'foe' && ehAliadoAlvo) continue;
 }
 const dono = efeito.who === 'user' ? atacante : alvo;
 if (!dono || dono.estaMorrendo) continue;

 switch (efeito.k) {
  case 'remove_status': {
  if (!window.statusEngine) break;
  const e = window.statusEngine;
  if (dono.statusAtual === efeito.status) e.removerStatus(dono, efeito.status);
  else if (efeito.status === 'leech_seed') e.removerStatus(dono, 'leech_seed');
  else if (efeito.status === 'bind') e.removerVinculo(dono);
  break;
  }
   case 'cut_hp_fraction': {
  // CutHPDamageEvent canônico (HP.HP.ContinuousDrainDamageEvent):
  // dano fixo = max(1, floor(target.HP * (HPFraction - 1) / HPFraction))
  const frac = Number(efeito.fraction) || 2;
  const hpAtual = this._hpAtualDe(dono);
  const dano = Math.max(1, Math.floor(hpAtual * (frac - 1) / frac));
  if (typeof dono.receberDano === 'function') dono.receberDano(dano);
  break;
  }
  case 'reset_stages': {
  if (!window.statStageEngine) break;
  window.statStageEngine.redefinir(dono);
  window.hud?.enviarMensagemLog(` <b>${dono.nome}</b>: estágios redefinidos.`);
  break;
  }
  case 'clear_binds': {
  if (!window.statusEngine) break;
  const e = window.statusEngine;
  e.removerStatus(dono, 'leech_seed');
  e.removerVinculo(dono);
  break;
  }
  case 'status':
 if (window.statusEngine) {
 const rStatus = window.statusEngine.aplicarStatus(dono, efeito.status, { plantaSementeDe: efeito.status === 'leech_seed' ? atacante : undefined });
 if (rStatus && rStatus.ok) marcarAfetado(dono);
 }
 break;
 case 'stage':
 if (window.statStageEngine) {
 const sobSol = efeito.sunnyBonus && window.mapStatus && window.mapStatus.id === 'sunny';
 const rStage = window.statStageEngine.aplicarEstagio(dono, efeito.stat, efeito.delta * (sobSol ? 2 : 1), { silencioso: false });
 if (rStage && rStage.mudou) marcarAfetado(dono);
 }
 break;
 case 'heal': {
 const maxHP = this._maxHPDe(dono);
 const q = Math.max(1, Math.floor(maxHP * (Number(efeito.num) || 1) / (Number(efeito.den) || 1)));
 if (window.statusEngine) window.statusEngine.curarAlvo(dono, q);
 window.hud?.enviarMensagemLog(` <b>${dono.nome}</b> recuperou <span style="color:#8affa0">${q} HP</span>!`);
 break;
 }
 case 'drain': {
 const q = Math.max(1, Math.floor(dano / (Number(efeito.drainFraction) || 1)));
 if (atacante && window.statusEngine) window.statusEngine.curarAlvo(atacante, q);
 if (atacante) window.hud?.enviarMensagemLog(` <b>${atacante.nome}</b> drenou <span style="color:#8affa0">${q} HP</span>!`);
 break;
 }
 case 'recoil': {
 const maxHP = this._maxHPDe(atacante);
 const q = efeito.maxHP !== false
 ? Math.max(1, Math.floor(maxHP / (Number(efeito.fraction) || 5)))
 : Math.max(1, Math.floor(dano / (Number(efeito.fraction) || 1)));
 window.hud?.enviarMensagemLog(` <b>${atacante.nome}</b> sofreu <span style="color:#ff8888">${q} de dano</span> de recuo!`);
 if (atacante && typeof atacante.receberDano === 'function') atacante.receberDano(q);
 break;
 }
 case 'maxhp_damage': {
 // Sonic Boom/Fling (alvo leva) ou Belly Drum (usuário paga).
 // Canônico MaxHPDamageEvent: MaxHP do ALVO do evento (context.Target.MaxHP / HPFraction).
 // Em Belly Drum o alvo do evento é o próprio usuário (quem paga o custo).
 const maxHP = this._maxHPDe(dono);
 const q = Math.max(1, Math.floor(maxHP / (Number(efeito.hpFraction) || 4)));
 if (dono && typeof dono.receberDano === 'function') dono.receberDano(q);
 break;
 }
 case 'user_hp_damage': {
 // UserHPDamageEvent (canônico FixedDamageEvent):
 //   Reverse=true  -> dano = MaxHP - HP atual do usuário (Dragon Rage)
 //   Reverse=false -> dano = HP atual do usuário (Final Gambit)
 const maxHP = this._maxHPDe(atacante);
 const hpAtual = this._hpAtualDe(atacante);
 const q = efeito.reverse ? Math.max(0, maxHP - hpAtual) : hpAtual;
 if (q > 0 && alvo && typeof alvo.receberDano === 'function') alvo.receberDano(q);
 window.hud?.enviarMensagemLog(` <b>${atacante.nome}</b> detonou <span style="color:#ffcc00">${q}</span> de dano no último impulso!`);
 break;
 }
 case 'level_damage': {
 // LevelDamageEvent (canônico FixedDamageEvent): dano = nível * num / den.
 // AffectTarget=false usa o nível do USUÁRIO; true usa o nível do ALVO.
 const nivelAtacante = Math.max(1, Number(atacante && atacante.nivel) || 1);
 const nivelAlvo = Math.max(1, Number(dono && dono.nivel) || 1);
 const nivel = efeito.affectTarget ? nivelAlvo : nivelAtacante;
 const num = Math.max(1, Number(efeito.numerator) || 1);
 const den = Math.max(1, Number(efeito.denominator) || 1);
 const q = Math.max(1, Math.floor(nivel * num / den));
 if (dono && typeof dono.receberDano === 'function') dono.receberDano(q);
 window.hud?.enviarMensagemLog(` <b>${dono.nome}</b> sofreu <span style="color:#ff8888">${q} de dano</span>!`);
 break;
 }
 // hp_to_1: aplicar APENAS no FIM do ataque (uma única vez por ataque).
 // A aplicação real está em executarEfeitosFinaisAtaque(), chamada por entidades.js ao encerrando o evento.
 case 'hp_to_1':
 break;
 case 'ohko': {
 // Fissure/Guillotine/Horn Drill/Sheer Cold — canônico: imune pedra/metal/fantasma.
 // ExplorerImmuneEvent (PMDC): a equipe do jogador nunca sofre dano de golpe OHKO vindo de inimigo.
 if (this._ehTimeExplorador(dono) && dono !== atacante) {
 window.hud?.enviarMensagemLog(` <b>${dono.nome}</b> é imune a golpes OHKO!`);
 break;
 }
 const tipos = (window.statusEngine && typeof window.statusEngine._tiposDe === 'function') ? window.statusEngine._tiposDe(dono) : [];
 if (tipos.includes('rock') || tipos.includes('steel') || tipos.includes('ghost')) {
 window.hud?.enviarMensagemLog(` <b>${dono.nome}</b> é imune a golpes OHKO!`);
 break;
 }
 if (dono && typeof dono.receberDano === 'function') dono.receberDano(this._hpAtualDe(dono));
 break;
 }
 case 'bind':
 if (window.statusEngine) window.statusEngine.aplicarVinculo(dono, efeito.statusId);
 break;
 case 'knockback': {
 // Direção radial usuário -> alvo (canônico GetClosestDir8); mesma SQM: oposta ao olhar
 const dir = this._direcaoRadial(atacante, dono);
 this._mover(dono, dir.dx, dir.dy, Number(efeito.distance) || 4);
 // O empurrado vira de frente para o empurrão (canônico: CharDir = dir.Reverse())
 const idx = this._indiceLinhaDe(dir.dx, dir.dy);
 if (idx !== null && dono) dono.linha = (idx + 4) % 8;
 window.hud?.enviarMensagemLog(` <b>${dono.nome}</b> foi empurrado!`);
 break;
 }
 case 'hop': {
 let dx = 0, dy = 0;
 if (alvo && dono !== alvo) {
 dx = Math.sign((alvo.gridX || 0) - (dono.gridX || 0));
 dy = Math.sign((alvo.gridY || 0) - (dono.gridY || 0));
 if (efeito.reverse) { dx = -dx; dy = -dy; }
 } else {
 // Sem alvo: usa a direção do olhar (linha ∈ 0..7, mesmo mapeamento do ataque — attackArea.js vetorDoOlhar)
 const L = Number(dono && dono.linha != null ? dono.linha : 2) | 0;
 switch (L) {
 case 0: dx = 0; dy = 1; break; // Baixo
 case 1: dx = 1; dy = 1; break; // SE
 case 2: dx = 1; dy = 0; break; // Direita
 case 3: dx = 1; dy = -1; break; // NE
 case 4: dx = 0; dy = -1; break; // Cima
 case 5: dx = -1; dy = -1; break; // NO
 case 6: dx = -1; dy = 0; break; // Esquerda
 case 7: dx = -1; dy = 1; break; // SO
 default: dx = 0; dy = 1;
 }
 if (efeito.reverse) { dx = -dx; dy = -dy; }
 }

 if (dx !== 0 || dy !== 0) {
 const n = this._mover(dono, dx, dy, Number(efeito.distance) || 2);
 if (n > 0) window.hud?.enviarMensagemLog(` <b>${dono.nome}</b> saltou ${n} SQM!`);
 }
 break;
 }
  case 'mapstatus':
 if (window.mapStatus) {
 if (String(efeito.statusId) === 'clear' && typeof window.mapStatus.limpar === 'function') window.mapStatus.limpar();
 else window.mapStatus.aplicar(efeito.statusId, Number(efeito.counter) || 50);
 }
 break;
 case 'weather_heal': {
 // WeatherHPEvent (canônico PMDC): MaxHP * HPDiv / 12.
 // Clima favorável (WeatherPair[id] = true) dobra; clima desfavorável (false) reduz à metade.
 // Sem clima ativo: usa o valor base (HPDiv/12).
 const maxHP = this._maxHPDe(dono);
 const hpDiv = Math.max(1, Number(efeito.hpDiv) || 6);
 const hpDen = Math.max(1, Number(efeito.hpDen) || 12);
 const pares = (efeito.weatherPair && typeof efeito.weatherPair === 'object')
  ? efeito.weatherPair
  : (efeito.weather ? { [efeito.weather]: true } : {});
 const clima = (window.mapStatus && window.mapStatus.id)
  ? window.mapStatus.id
  : ((window.climaEngine && typeof window.climaEngine.get === 'function') ? window.climaEngine.get() : null);
 let numerador = hpDiv;
 let relacao = 'neutro';
 if (clima && Object.prototype.hasOwnProperty.call(pares, clima)) {
  if (pares[clima]) { numerador *= 2; relacao = 'favoravel'; }
  else { numerador = Math.floor(numerador / 2); relacao = 'desfavoravel'; }
 }
 const q = Math.max(1, Math.floor(maxHP * numerador / hpDen));
 if (window.statusEngine) window.statusEngine.curarAlvo(dono, q);
 window.hud?.enviarMensagemLog(relacao === 'favoravel'
  ? ` <b>${dono.nome}</b> recuperou <span style="color:#8affa0">${q} HP</span> sob o clima!`
  : (relacao === 'desfavoravel'
   ? ` <b>${dono.nome}</b> recuperou <span style="color:#8affa0">${q} HP</span> (clima desfavorável — recuperação reduzida).`
   : ` <b>${dono.nome}</b> recuperou <span style="color:#8affa0">${q} HP</span>!`));
 break;
 }
 case 'swallow': {
 const stack = Math.max(0, Math.floor(Number(alvo && alvo.stockpileCount) || 0));
 if (stack === 0) {
  if (window.hud) window.hud.enviarMensagemLog(` <b>${alvo.nome}</b> nao tem energia acumulada!`);
  break;
 }
 const maxHPSwallow = this._maxHPDe(alvo);
 const den = stack >= 2 ? 1 : 2;
 const qSwallow = Math.max(1, Math.floor(maxHPSwallow / den));
 if (window.statusEngine) window.statusEngine.curarAlvo(alvo, qSwallow);
 if (stack >= 3) {
  const ruims = ['poison', 'poison_toxic', 'burn', 'paralyze', 'sleep', 'freeze'];
  for (const s of ruims) if (alvo.statusAtual === s) window.statusEngine.removerStatus(alvo, s);
  if (window.hud) window.hud.enviarMensagemLog(` <b>${alvo.nome}</b> absorveu toda a energia!`);
 }
 if (window.statusEngine && typeof window.statusEngine.removerStockpile === 'function') {
  window.statusEngine.removerStockpile(alvo, { silencioso: true });
 }
 marcarAfetado(alvo);
 break;
}
 case 'stockpile_attack': {
 const stack = Math.max(0, Math.floor(Number(atacante && atacante.stockpileCount) || 0));
 if (stack === 0) {
  break; // silencioso: ja consumido por outro alvo durante este mesmo ataque
 }
 if (window.statusEngine && typeof window.statusEngine.removerStockpile === 'function') {
  window.statusEngine.removerStockpile(atacante, { silencioso: true });
 }
 if (window.hud) window.hud.enviarMensagemLog(` <b>${atacante.nome}</b> liberou toda a energia acumulada!`);
 break;
}
 case 'heal_status': {
 if (!window.statusEngine) break;
 const e = window.statusEngine;
 const tinhaRuim = !!dono.statusAtual || !!dono.seedRecebida;
 for (const s of ['poison', 'poison_toxic', 'burn', 'paralyze', 'sleep', 'freeze']) {
 if (dono.statusAtual === s) e.removerStatus(dono, s);
 }
 e.removerStatus(dono, 'leech_seed');
 e.removerVinculo(dono);
 if (tinhaRuim) marcarAfetado(dono);
 break;
 }
 }
 }
 this._interpretarEfeitosCanonicos(atacante, alvo, idSkill, dano, marcarAfetado);
 return afetados;
 }

 // Interpretador generico de AdditionalEffectState + AdditionalEvent (PMDO canonico);
 // fallback para skills sem codificacao manual em SKILLS_EFFECTS.
 _interpretarEfeitosCanonicos(atacante, alvo, idSkill, dano, marcarAfetado) {
 if (typeof window === 'undefined' || !window.SKILLS_EMITTER_FX) return false;
 if (this.obterEfeitos(idSkill) && this.obterEfeitos(idSkill).length) return false;
 const fx = window.SKILLS_EMITTER_FX[String(idSkill)];
 const ad = fx && fx.additionalEffect;
 if (!ad || !Array.isArray(ad.baseEvents) || !ad.baseEvents.length) return false;
 if (Math.floor(Math.random() * 100) >= (ad.effectChance | 0)) return false;
 const mapStat = (typeof window !== 'undefined' && window.MOD_PARA_STAT) ? window.MOD_PARA_STAT : null;
 let aplicou = false;
 for (const ev of ad.baseEvents) {
 const dono = ev.AffectTarget ? alvo : atacante;
 if (!dono || dono.estaMorrendo) continue;
 if (ev.type === 'StatusStackBattleEvent') {
 const stat = mapStat && mapStat[ev.StatusID] ? mapStat[ev.StatusID] : null;
 if (stat && window.statStageEngine) {
 const rStage = window.statStageEngine.aplicarEstagio(dono, stat, Number(ev.Stack) || 0);
 if (rStage && rStage.mudou) { marcarAfetado(dono); aplicou = true; }
 }
 } else if (ev.type === 'StatusBattleEvent') {
 if (window.statusEngine) {
 const rStatus = window.statusEngine.aplicarStatus(dono, ev.StatusID, {});
 if (rStatus && rStatus.ok) { marcarAfetado(dono); aplicou = true; }
 }
 }
 }
 return aplicou;
 }

 // Aplica todos os efeitos para um conjunto de alvos (AoE) — cada alvo rola a sua própria chance
 // Aplica apenas os efeitos "who: user" uma unica vez por ataque, no final da fila de alvos.
 executarEfeitosFinaisAtaque(atacante, idSkill) {
  const efeitos = this.obterEfeitos(idSkill);
  for (const efeito of efeitos) {
   if (efeito.who !== 'user') continue;
   const chance = Number(efeito.chance);
   const rolou = !(chance > 0 && chance < 100) || (Math.random() * 100 < chance);
   if (!rolou) continue;
   const dono = atacante;
   if (!dono || dono.estaMorrendo) continue;
   switch (efeito.k) {
    case 'hp_to_1':
     this._setHP(dono, 1);
     window.hud?.enviarMensagemLog(` <b>${dono.nome}</b> foi reduzido a 1 HP!`);
     break;
    case 'user_hp_damage':
      break;
    default:
     break;
   }
  }
 }

 aplicarEmTodos(atacante, alvos, idSkill, danoCausado) {
 if (!Array.isArray(alvos)) return;
 for (const t of alvos) {
 if (t && !t.estaMorrendo) this.aplicarEm(atacante, t, idSkill, danoCausado);
 }
 }
}
window.skillEffects = new SkillEffectsEngine();
