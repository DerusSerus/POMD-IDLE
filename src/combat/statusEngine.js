// =========================================================================
// MOTOR DE STATUS CANï¿½NICO DO PMDO (fatia 1: os 6 bï¿½sicos do item 6)
// Equivalente em JS aos events do PMDC/RogueEssence:
// StatusBattleEvent (aplicaï¿½ï¿½o), CountDownRemoveEvent (expiraï¿½ï¿½o),
// PoisonEvent/PoisonSingleEvent/PoisonEndEvent (DoT de veneno),
// BurnEvent (queimadura por ataque), AlternateParalysisEvent (paralisia alternada),
// SleepEvent/FreezeEvent (impedir aï¿½ï¿½o), ThawEvent (degela ao fogo),
// OKStatusCheck/SameStatusCheck/TypeCheck/PreventStatusCheck (checagens de imunidade),
// RestoreHPMultEvent/HealMultEvent (cura reduzida por veneno).
// =========================================================================
// Simplificaï¿½ï¿½es assumidas (vs. PMDO):
// - Apenas ONE MajorStatus por vez (novas substituem as antigas, igual ao
// `ReplaceMajorStatusEvent` prioridade -5 do PMDO).
// - Contadores decrescem no fim da rodada (o PMDO usa OnTurnStarts para alguns
// e OnTurnEnds para outros; aqui a rodada inteira serve de barreira, mais simples e consistente).
// - Nï¿½o implementado ainda: flinch/confuse/immobilized etc. (item 13 do ROADMAP),
// imunidade por habilidade Corrosion/PoisonHeal/MagicGuard (item de Intrinsics).
// =========================================================================

var STATUS_PMDO = {
 poison: {
 id: "poison", nomePt: "Envenenado", nomeEn: "Poisoned",
 icone: "", cor: "#a080ff",
 major: true, counter: 6, tipoImune: ["poison", "steel"],
 // dano por aï¿½ï¿½o = MaxHP * 2 / 16 (CountState inicial = 2 no PMDO)
 intensidade: 2, escalaToxica: false,
 descPt: "Sofre dano a cada aï¿½ï¿½o; recuperaï¿½ï¿½o de HP pela METADE."
 },
 poison_toxic: {
 id: "poison_toxic", nomePt: "Gravemente Envenenado", nomeEn: "Badly Poisoned",
 icone: "", cor: "#c060ff",
 major: true, counter: 6, tipoImune: ["poison", "steel"],
 intensidade: 2, escalaToxica: true,
 descPt: "Sofre dano a cada aï¿½ï¿½o ï¿½ o estrago PIORA a cada golpe! (Bruxarias dobra o DoT adiante)"
 },
 sleepless: {
 id: "sleepless", nomePt: "Insone", nomeEn: "Sleepless",
 icone: "", cor: "#80bfff",
 major: false, counter: 50, tipoImune: [],
 descPt: "Nao pode adormecer nem somnolentar; expira apos 50 turnos de mapa. Ao aplicar, remove sleep e yawning."
 },
 stockpile: {
 id: "stockpile", nomePt: "Stockpile", nomeEn: "Stockpile",
 icone: "", cor: "#a0e0a0",
 major: false, counter: 25, tipoImune: [],
 ehStockpile: true, stack: true,
 descPt: "Acumula energia (1-3 stacks); cada pilha aumenta a Defesa e a Defesa Especial. Expira apos 25 turnos de mapa."
 },
 protect: {
 id: "protect", nomePt: "Protegido", nomeEn: "Protect",
 icone: "", cor: "#80c010",
 major: false, counter: 3, tipoImune: [],
 ehBarrier: true, blocksAll: true,
 descPt: "Evita qualquer dano ou status; expira em 3 turnos de mapa."
 },
 detect: {
 id: "detect", nomePt: "Alerta", nomeEn: "Detect",
 icone: "", cor: "#80c010",
 major: false, counter: 3, tipoImune: [],
 ehBarrier: true, blocksAll: true,
 descPt: "Evita qualquer dano ou status; expira em 3 turnos de mapa."
 },
 kings_shield: {
 id: "kings_shield", nomePt: "Rei Guerreiro", nomeEn: "King's Shield",
 icone: "", cor: "#80c010",
 major: false, counter: 3, tipoImune: [],
 ehBarrier: true, blocksAll: true,
 descPt: "Evita qualquer dano ou status; expira em 3 turnos de mapa."
 },
 crafty_shield: {
 id: "crafty_shield", nomePt: "Protegido de Status", nomeEn: "Crafty Shield",
 icone: "", cor: "#c0a0ff",
 major: false, counter: 15, tipoImune: [],
 ehBarrier: true, blocksStatus: true,
 descPt: "Evita qualquer efeito de status/umiejtno[ci de categoria 3; expira em 15 turnos de mapa."
 },
 focus_energy: {
 id: "focus_energy", nomePt: "Focus Energy", nomeEn: "Focus Energy",
 icone: "", cor: "#ff80a0", major: false, counter: 30, oculto: false,
 descPt: "Concentracao maxima - a chance critica e duas vezes mais alta."
 },
 burn: {
 id: "burn", nomePt: "Queimado", nomeEn: "Burned",
 icone: "", cor: "#ff8040",
 major: true, counter: 0, /* nï¿½o expira sozinho */ tipoImune: ["fire"],
 physMult: 2 / 3,
 descPt: "1/8 do HP a cada rodada a que atacar; Ataque fï¿½sico cai para 2/3."
 },
 paralyze: {
 id: "paralyze", nomePt: "Paralisado", nomeEn: "Paralyzed",
 icone: "", cor: "#ffe040",
 major: true, counter: 7, tipoImune: ["electric"],
 alternate: true,
 descPt: "Nï¿½o age a cada rodada alternada; contador diminui a cada rodada."
 },
 sleep: {
 id: "sleep", nomePt: "Adormecido", nomeEn: "Asleep",
 icone: "", cor: "#9090cc",
 major: true, counter: 5, tipoImune: [],
 descPt: "Nï¿½o pode agir; acorda sozinho apï¿½s algumas rodadas."
 },
 freeze: {
 id: "freeze", nomePt: "Congelado", nomeEn: "Frozen",
 icone: "", cor: "#a0e0ff",
 major: true, counter: 5, tipoImune: ["ice"], descongelaCom: "fire",
 descPt: "Nï¿½o pode agir; um golpe de FOGO o descongela."
 },
 leech_seed: {
 id: "leech_seed", nomePt: "Leech Seed", nomeEn: "Leech Seed",
 icone: "", cor: "#5fbf5f",
 major: false, counter: 0, /* nï¿½o expira por contagem (canï¿½nico: sï¿½ murcha sem oponente) */ tipoImune: ["grass"],
 // Canï¿½nico: BadStatusState + TransferStatusState ï¿½ Nï¿½O ï¿½ major, coexiste com queimadura/veneno;
 // OnTurnEnds ? LeechSeedEvent (Range=4, HPFraction=12).
 descPt: "Drena 1/12 do HP mï¿½ximo a cada turno para o plantador; murcha se nï¿½o houver oponente por perto."
 },
  // === ChargeOrReleaseEvent: skills de dois turnos (charge -> ataca no turno seguinte) ===
  charging_razor_wind: { id: "charging_razor_wind", nomePt: "Recarregando", nomeEn: "Charging", icone: "", cor: "#a0c0ff",
  major: false, counter: 0, ehCharge: true, oculto: false, descPt: "Estï¿½ carregando energia; ataca no prï¿½ximo turno." },
  flying: { id: "flying", nomePt: "Voando", nomeEn: "Flying", icone: "", cor: "#a0c0ff",
  major: false, counter: 0, ehCharge: true, oculto: true, descPt: "Sobrevando o campo; reaparece para atacar no prï¿½ximo turno." },
  charging_solar_beam: { id: "charging_solar_beam", nomePt: "Recarregando", nomeEn: "Charging", icone: "", cor: "#a0c0ff",
  major: false, counter: 0, ehCharge: true, oculto: false, descPt: "Estï¿½ concentrando energia; ataca no prï¿½ximo turno." },
  digging: { id: "digging", nomePt: "Escondido", nomeEn: "Digging", icone: "", cor: "#a0c0ff",
  major: false, counter: 0, ehCharge: true, oculto: true, descPt: "Escondido sob a terra; reaparece para atacar no prï¿½ximo turno." },
  charging_skull_bash: { id: "charging_skull_bash", nomePt: "Recarregando", nomeEn: "Charging", icone: "", cor: "#a0c0ff",
  major: false, counter: 0, ehCharge: true, oculto: false, descPt: "Estï¿½ agachando; ataca no prï¿½ximo turno." },
  charging_sky_attack: { id: "charging_sky_attack", nomePt: "Recarregando", nomeEn: "Charging", icone: "", cor: "#a0c0ff",
  major: false, counter: 0, ehCharge: true, oculto: false, descPt: "Estï¿½ concentrando energia; ataca no prï¿½ximo turno." },
  charging_focus_punch: { id: "charging_focus_punch", nomePt: "Recarregando", nomeEn: "Charging", icone: "", cor: "#a0c0ff",
  major: false, counter: 0, ehCharge: true, oculto: false, descPt: "Estï¿½ concentrando forï¿½a; ataca no prï¿½ximo turno." },
  diving: { id: "diving", nomePt: "Escondido", nomeEn: "Diving", icone: "", cor: "#a0c0ff",
  major: false, counter: 0, ehCharge: true, oculto: true, descPt: "Escondido sob a ï¿½gua; ataca no prï¿½ximo turno." },
  bouncing: { id: "bouncing", nomePt: "Pulando", nomeEn: "Bouncing", icone: "", cor: "#a0c0ff",
  major: false, counter: 0, ehCharge: true, oculto: false, descPt: "Estï¿½ esperando na posiï¿½ï¿½o; ataca no prï¿½ximo turno." },
  shadow_force: { id: "shadow_force", nomePt: "Escondido", nomeEn: "Shadow Force", icone: "", cor: "#a0c0ff",
  major: false, counter: 0, ehCharge: true, oculto: true, descPt: "Escondido nas sombras; ataca no prï¿½ximo turno." },
  phantom_force: { id: "phantom_force", nomePt: "Escondido", nomeEn: "Phantom Force", icone: "", cor: "#a0c0ff",
  major: false, counter: 0, ehCharge: true, oculto: true, descPt: "Escondido nas sombras; ataca no prï¿½ximo turno." },
  biding: { id: "biding", nomePt: "Absorvendo", nomeEn: "Biding", icone: "", cor: "#a0c0ff",
  major: false, counter: 0, ehCharge: true, oculto: false, descPt: "Estï¿½ guardando energia; libera tudo de uma vez no prï¿½ximo turno." },
  retaliate: { id: "retaliate", nomePt: "Prontidï¿½o", nomeEn: "Retaliate", icone: "", cor: "#a0c0ff",
  major: false, counter: 0, ehCharge: true, oculto: false, descPt: "Espera o inimigo atacar; ataca no prï¿½ximo turno." },
  water_pledge: { id: "water_pledge", nomePt: "Prontidï¿½o", nomeEn: "Pledge", icone: "", cor: "#a0c0ff",
  major: false, counter: 0, ehCharge: true, oculto: false, descPt: "Aguarda o parceiro; ataque no prï¿½ximo turno." },
  fire_pledge: { id: "fire_pledge", nomePt: "Prontidï¿½o", nomeEn: "Pledge", icone: "", cor: "#a0c0ff",
  major: false, counter: 0, ehCharge: true, oculto: false, descPt: "Aguarda o parceiro; ataque no prï¿½ximo turno." },
  grass_pledge: { id: "grass_pledge", nomePt: "Prontidï¿½o", nomeEn: "Pledge", icone: "", cor: "#a0c0ff",
  major: false, counter: 0, ehCharge: true, oculto: false, descPt: "Aguarda o parceiro; ataque no prï¿½ximo turno." }
};
window.STATUS_PMDO = STATUS_PMDO;



// Mapa PT (UI do jogo) -> EN (dump do PMDO), para checagens de imunidade
const ELEMENTO_PT_PARA_EN = {
 "NORMAL": "normal", "LUTADOR": "fighting", "FOGO": "fire", "GELO": "ice",
 "ELï¿½TRICO": "electric", "VOADOR": "flying", "PLANTA": "grass", "TERRA": "ground",
 "VENENOSO": "poison", "INSETO": "bug", "SOMBRIO": "dark", "FADA": "fairy",
 "ï¿½GUA": "water", "PSIQUICO": "psychic", "DRAGAO": "dragon", "PEDRA": "rock",
 "FANTASMA": "ghost", "METAL": "steel"
};

function statusMeses() { return ["poison", "poison_toxic", "burn", "paralyze", "sleep", "freeze"]; }

class StatusEngine {
 constructor() {
 console.log(" [STATUS] Motor de status canï¿½nico PMDO inicializado (6 bï¿½sicos).");
 }

 // temStatus: indica se a entidade tem o status indicado (charges de dois turnos usam isso).
 temStatus(alvo, id) { return !!(alvo && alvo.statusAtual === id); }

 // True se o alvo tem um status de carga (ChargeOrReleaseEvent) ativo
 ehCharge(alvo) {
  if (!alvo || !alvo.statusAtual) return false;
  const def = STATUS_PMDO[alvo.statusAtual];
  return !!(def && def.ehCharge);
 }

 // ---------- helpers de tipo por alvo ----------
 _tiposDe(alvo) {
 // Player: this.tiposElementais (PT) | Inimigo selvagem: tipoElemental/tipoElemental2 (PT ou EN, mas mapeamos)
 const out = [];
 const candidatos = [];
 if (Array.isArray(alvo.tiposElementais)) candidatos.push(...alvo.tiposElementais);
 if (alvo.tipoElemental) candidatos.push(alvo.tipoElemental);
 if (alvo.tipoElemental2 && alvo.tipoElemental2 !== "NENHUM") candidatos.push(alvo.tipoElemental2);
 for (const raw of candidatos) {
 if (!raw) continue;
 const t = String(raw).trim();
 const en = ELEMENTO_PT_PARA_EN[t.toUpperCase()] || t.toLowerCase();
 out.push(en);
 }
 if (out.length === 0) out.push("normal");
 return out;
 }

 _ehImune(alvo, id) {
 const def = STATUS_PMDO[id];
 if (!def || !def.tipoImune) return false;
 if (!def.tipoImune.length) return false;
 const tipos = this._tiposDe(alvo);
 return def.tipoImune.some(t => tipos.includes(t));
 }

 _maxHPDe(alvo) {
 if (typeof alvo.obterVidaMaxima === "function") return alvo.obterVidaMaxima();
 return alvo.vidaMaximaBase || alvo.hpMaximo || 45;
 }

 _nome(id) {
 const def = STATUS_PMDO[id];
 return def ? def.nomePt : id;
 }

 // ---------- aplicaï¿½ï¿½o / remoï¿½ï¿½o ----------
 aplicarStatus(alvo, id, opcoes = {}) {
 const def = STATUS_PMDO[id];
 if (!alvo || !def) return { ok: false, motivo: "invalido" };
 if (alvo.estaMorrendo) return { ok: false, motivo: "morto" };

 // 0. ProteÃ§Ã£o dos terrains de mapa (Misty / Electric / Psychic)
 if (window.mapStatus && typeof window.mapStatus.terrainBlocksStatusApply === 'function' && window.mapStatus.terrainBlocksStatusApply(id, alvo)) {
 if (!opcoes.silencioso) window.hud?.enviarMensagemLog(' <b>${alvo.nome}</b> estÃ¡ protegido pelo terreno!');
 return { ok: false, motivo: "terreno_protegeu" };
 }

 // Stockpile (StatusStackBattleEvent do dump): aplica +1 stack, +1 estágio de defesa e +1 de defesa especial
 if (id === "stockpile") {
  if (!Number.isFinite(alvo.stockpileCount)) alvo.stockpileCount = 0;
  if (alvo.stockpileCount >= 3) {
   if (!opcoes.silencioso) window.hud?.enviarMensagemLog(' <b>' + alvo.nome + '</b> ja acumulou o maximo de energia!');
   return { ok: false, motivo: "stockpile_full" };
  }
  alvo.stockpileCount = alvo.stockpileCount + 1;
  if (!Number.isFinite(alvo.stockpileTurnsRemaining)) alvo.stockpileTurnsRemaining = 0;
  alvo.stockpileTurnsRemaining = 25; // CountDownState 25 do dump
  if (window.statStageEngine) {
   window.statStageEngine.aplicarEstagio(alvo, 'def', 1, { silencioso: true });
   window.statStageEngine.aplicarEstagio(alvo, 'spDef', 1, { silencioso: true });
  }
  if (!opcoes.silencioso) window.hud?.enviarMensagemLog(' <b>' + alvo.nome + '</b> acumulou energia! (' + alvo.stockpileCount + '/3)');
  return { ok: true };
 }
 // Leech Seed ï¿½ BadStatusState (Nï¿½O major): coexiste com burn/poison/sleep ï¿½ major substitui nï¿½o se aplica
 if (id === "leech_seed") return this._aplicarLeechSeed(alvo, opcoes);

 // 0.6 Crafty Shield (EvadeCategoryEvent Category 3 do dump): bloqueia qualquer efeito de status no alvo
 if (alvo.statusAtual === 'crafty_shield') {
  if (!opcoes.silencioso) window.hud?.enviarMensagemLog(' <b>' + alvo.nome + '</b> está protegido da magia de status!');
  return { ok: false, motivo: 'crafty_shield' };
 }
 // 0.5 Sleepless bloqueia a aplicacao de sleep e yawning (PreventStatusCheck do dump)
 if ((id === "sleep" || id === "yawning") && alvo.statusAtual === "sleepless") {
  if (!opcoes.silencioso) window.hud?.enviarMensagemLog(' <b>' + alvo.nome + '</b> esta insone - nao consegue adormecer!');
  return { ok: false, motivo: "sleepless" };
 }
 // 1. Imunidade de tipo (TypeCheck + PreventStatusCheck)
 if (this._ehImune(alvo, id)) {
 if (!opcoes.silencioso) {
 window.hud?.enviarMensagemLog(` <b>${alvo.nome}</b> ï¿½ imune a <b>${def.nomePt}</b>!`);
 }
 return { ok: false, motivo: "tipo" };
 }
 // 2. SameStatusCheck ï¿½ jï¿½ tem o mesmo
 if (alvo.statusAtual === id) {
 if (!opcoes.silencioso) {
 window.hud?.enviarMensagemLog(`<b>${alvo.nome}</b> jï¿½ estï¿½ ${def.nomePt.toLowerCase()}.`);
 }
 return { ok: false, motivo: "mesmo" };
 }
 // 3. Exclusï¿½o recï¿½proca poison ? poison_toxic (PMDO PreventStatusCheck)
 if ((id === "poison" || id === "poison_toxic") && (alvo.statusAtual === "poison" || alvo.statusAtual === "poison_toxic")) {
 if (!opcoes.silencioso) {
 window.hud?.enviarMensagemLog(`<b>${alvo.nome}</b> jï¿½ estï¿½ envenenado.`);
 }
 return { ok: false, motivo: "mesmo" };
 }
 // 4. MajorStatus replace (ReplaceMajorStatusEvent): o novo major SUBstitui o antigo
 if (def.major && alvo.statusAtual) {
 const antigo = alvo.statusAtual;
 if (STATUS_PMDO[antigo]) {
 this.removerStatus(alvo, antigo, { silencioso: true });
 if (!opcoes.silencioso) {
 window.hud?.enviarMensagemLog(` <b>${alvo.nome}</b>: <b>${this._nome(antigo).toUpperCase()}</b> foi substituï¿½do por <b>${def.nomePt.toUpperCase()}</b>!`);
 }
 }
 }
 // 5. Aplica
 // Sleepless (dump: ThisStatusGivenEvent): ao ser dado, remove sleep e yawning
 if (id === "sleepless") {
  if (alvo.statusAtual === "sleep") this.removerStatus(alvo, "sleep", { silencioso: true });
  if (alvo.statusAtual === "yawning") this.removerStatus(alvo, "yawning", { silencioso: true });
 }
 alvo.statusAtual = id;
 alvo.statusCount = def.counter;
 alvo.statusTickCount = def.intensidade; // usado sï¿½ por poison/toxic (escala)
 alvo.statusAttackedThisTurn = false;
 alvo.paralyzeRecent = false; // PMDO: comeï¿½a "false", alterna por rodada
 // Registra o emoticon recï¿½m-aplicado ï¿½ "pop" vence a rodada de ï¿½cones (como o currentEmote do PMDO)
 if (!Array.isArray(alvo.bumpEfeitos)) alvo.bumpEfeitos = [];
 alvo.bumpEfeitos = alvo.bumpEfeitos.filter(e => !(e.tipo === 'status' && e.id === id));
 alvo.bumpEfeitos.push({ tipo: 'status', id });
 alvo.emoticonBumpUntil = Date.now() + 1600;
 // Posicionamento canï¿½nico: sleep troca a sprite para deitada; acordar volta para Idle
 if (id === "sleep" && typeof alvo.definirAnimacao === "function") {
 alvo.definirAnimacao("Sleep", { loop: true });
 }
 alvo._atualizarBadgeStatus?.();
 if (!opcoes.silencioso) {
 window.hud?.enviarMensagemLog(` <b>${alvo.nome}</b> foi <span style="color:${def.cor}"><b>${def.nomePt.toUpperCase()}</b></span>!`);
 }
 return { ok: true };
 }

 removerStatus(alvo, id, opcoes = {}) {
 if (!alvo) return false;
 // Somente remoï¿½ï¿½o explï¿½cita da semente (nï¿½o major) ï¿½ wake/thaw de majors nï¿½o mexe na semente
 if (id === "leech_seed") return this._removerLeechSeed(alvo, opcoes);
 if (id && alvo.statusAtual !== id) return false;
 const antigo = alvo.statusAtual;
 if (!antigo) return false;
 alvo.statusAtual = null;
 alvo.statusCount = 0;
 alvo.statusTickCount = 0;
 alvo.statusAttackedThisTurn = false;
 alvo.statusWalkedThisTurn = false;
 alvo.paralyzeRecent = false;
 // Charge: libera a pose de charge persistente
 alvo._chargePoseDefinida = null;
 // Acordar/degelar: volta para a Idle (PMDO Behavior: o Pokï¿½mon volta ao comportamento normal)
 if ((antigo === "sleep" || antigo === "freeze") && typeof alvo.definirAnimacao === "function") {
 try { alvo.definirAnimacao(alvo.idleAnimName || "Idle", { loop: true }); } catch (e) { /* tolerate missing sprite */ }
 }
 alvo._atualizarBadgeStatus?.();
 if (!opcoes.silencioso) {
 window.hud?.enviarMensagemLog(` <b>${alvo.nome}</b> nï¿½o estï¿½ mais ${this._nome(antigo).toLowerCase()}.`);
 }
 return true;
 }

 // =========================================================================
 // BIND / CLAMP / WRAP / SALT CURE (canï¿½nico PMDO: CountDownState de 4 turnos + HPState 1/8 mï¿½xHP/turno).
 // Nï¿½o ï¿½ major status ï¿½ coexiste com burn/poison; sem emoticon no dump (sï¿½ Salt Cure usa Skull_Tan).
 // =========================================================================
 aplicarVinculo(alvo, statusId) {
 if (!alvo || alvo.estaMorrendo) return { ok: false, motivo: "morto" };
 if (alvo.contaVinculo) {
 window.hud?.enviarMensagemLog(`<b>${alvo.nome}</b> jï¿½ estï¿½ preso!`);
 return { ok: false, motivo: "mesmo" };
 }
 alvo.contaVinculo = { statusId: String(statusId || 'bind'), restante: 4 };
 window.hud?.enviarMensagemLog(` <b>${alvo.nome}</b> foi preso por um vï¿½nculo!`);
 return { ok: true };
 }

 removerVinculo(alvo, opcoes = {}) {
 if (!alvo || !alvo.contaVinculo) return false;
 alvo.contaVinculo = null;
 if (!opcoes.silencioso) window.hud?.enviarMensagemLog(` <b>${alvo.nome}</b> se libertou do vï¿½nculo.`);
 return true;
 }

 _vinculoTick(alvo) {
 if (!alvo || alvo.estaMorrendo || !alvo.contaVinculo) return;
 const maxHP = this._maxHPDe(alvo);
 const dano = Math.max(1, Math.floor(maxHP / 8));
 window.hud?.enviarMensagemLog(` <b>${alvo.nome}</b> sofreu <span style="color:#ff8888">${dano} de dano</span> do vï¿½nculo.`);
 if (typeof alvo.receberDano === "function") alvo.receberDano(dano);
 alvo.contaVinculo.restante--;
 if (alvo.contaVinculo.restante <= 0) { this.removerVinculo(alvo, { silencioso: true }); window.hud?.enviarMensagemLog(` <b>${alvo.nome}</b> se libertou do vï¿½nculo.`); }
 }

 _aplicarLeechSeed(alvo, opcoes = {}) {
 const def = STATUS_PMDO.leech_seed;
 // TypeCheck (Grass ï¿½ imune) ï¿½ SameStatusCheck (semente jï¿½ plantada)
 if (this._ehImune(alvo, "leech_seed")) {
 if (!opcoes.silencioso) window.hud?.enviarMensagemLog(` <b>${alvo.nome}</b> ï¿½ imune a <b>Leech Seed</b>!`);
 return { ok: false, motivo: "tipo" };
 }
 if (alvo.leechSeedDe) {
 if (!opcoes.silencioso) window.hud?.enviarMensagemLog(`<b>${alvo.nome}</b> jï¿½ carrega uma semente parasita.`);
 return { ok: false, motivo: "mesmo" };
 }
 // Planta a semente (transfere via RemoteTransferStatus ï¿½ confere ao hospedeiro a referï¿½ncia do plantador)
 alvo.leechSeedDe = opcoes.plantaSementeDe || null;
 alvo._atualizarBadgeStatus?.();
 if (!opcoes.silencioso) {
 window.hud?.enviarMensagemLog(` <b>${alvo.nome}</b> foi enraizado por uma semente parasita!`);
 }
 return { ok: true };
 }

 _removerLeechSeed(alvo, opcoes = {}) {
 if (!alvo || !alvo.leechSeedDe) return false;
 alvo.leechSeedDe = null;
 if (!opcoes.silencioso) {
 window.hud?.enviarMensagemLog(` A semente parasita de <b>${alvo.nome}</b> murchou.`);
 }
 return true;
 }

 _inimigoMaisProximo(foco, alcance) {
 // Fontes de dreno: quem ï¿½ "inimigo" de `foco` (o lï¿½der sempre conta; inimigos contam para o lï¿½der)
 const candidatos = [];
 const lider = (typeof window !== "undefined") && (window.player || window.player);
 const souInimigo = !!(typeof window !== "undefined" && window.listaInimigos && window.listaInimigos.includes(foco));
 if (souInimigo && lider && !lider.estaMorrendo) candidatos.push(lider);
 if (!souInimigo && Array.isArray(window.listaInimigos)) {
 for (const e of window.listaInimigos) if (e && !e.estaMorrendo) candidatos.push(e);
 }
 let melhor = null, melhorD = Infinity;
 for (const e of candidatos) {
 const d = Math.max(Math.abs((foco.gridX || 0) - (e.gridX || 0)), Math.abs((foco.gridY || 0) - (e.gridY || 0)));
 if (d <= alcance && d < melhorD) { melhor = e; melhorD = d; }
 }
 return melhor;
 }

 _leechSeedTick(alvo) {
 if (!alvo || alvo.estaMorrendo || !alvo.leechSeedDe) return;
 const maxHP = this._maxHPDe(alvo);
 const dreno = Math.max(1, Math.floor(maxHP / 12)); // LeechSeedEvent HPFraction=12

 // Sem oponente a atï¿½ 4 tiles ? a semente murcha (remove o status, canï¿½nico)
 const foe = this._inimigoMaisProximo(alvo, 4);
 if (!foe) { this._removerLeechSeed(alvo); return; }

 // Drena HP do hospedeiro e entrega ao plantador (planter/drains via LeechSeedEvent)
 window.hud?.enviarMensagemLog(` <b>${alvo.nome}</b> foi drenado por uma semente parasita!`);
 if (typeof alvo.receberDano === "function") alvo.receberDano(dreno);
 const plantador = alvo.leechSeedDe;
 if (plantador && !plantador.estaMorrendo) {
 this.curarAlvo(plantador, dreno);
 }
 }

 // A cura por qualquer meio (itens e afins) ï¿½ o veneno corta a recuperaï¿½ï¿½o pela metade (PMDO RestoreHPMultEvent)
 ajustarCura(alvo, quantidade) { const q = Math.floor(Number(quantidade) || 0);
 if (alvo && alvo.statusAtual && (alvo.statusAtual === "poison" || alvo.statusAtual === "poison_toxic")) {
 return Math.max(1, Math.floor(q / 2));
 }
 return q;
 }

 // canonico PMDO (Data/SystemFX/Heal.json -> HealFX): toca em TODA cura aplicada
 // (RestoreHP do RogueEssence -> ProcessBattleFX(HealFX))
 _tocarHealFx(alvo) {
 if (window.effectManager && typeof window.effectManager.playHealFx === "function") {
 try { window.effectManager.playHealFx(alvo); } catch (e) { /* nunca quebra a cura */ }
 }
 }

 // Decrementa o contador de biding; ao zerar, libera o Bide automaticamente
 _bidingTick(alvo) {
  if (!alvo || alvo.estaMorrendo || !alvo.acumulaBiding) return;
  alvo.acumulaBiding.restante--;
  if (alvo.acumulaBiding.restante <= 0) this._soltarBiding(alvo);
 }

 // Libera o Bide armazenado automaticamente (UnleashEvent canÃ´nico)
 _soltarBiding(alvo) {
  const acumulo = Math.max(0, Number(alvo.acumulaBiding && alvo.acumulaBiding.hp) || 0);
  alvo.acumulaBiding = null;
  if (alvo.estaMorrendo) return;
  if (acumulo <= 0) {
   window.hud?.enviarMensagemLog(` <b>${alvo.nome}</b> abriu o Bide, mas nao havia energia!`);
   return;
  }
  const alvoBide = (typeof window !== 'undefined' && typeof window.alvoNaVisaoDoOlhar === 'function') ? window.alvoNaVisaoDoOlhar(alvo) : null;
  const inimigoAlvo = alvoBide || (Array.isArray(window.listaInimigos) ? window.listaInimigos.find(e => e && !e.estaMorrendo) : null);
  if (!inimigoAlvo) {
   window.hud?.enviarMensagemLog(` <b>${alvo.nome}</b> liberou BIDE, mas nao ha alvo!`);
   return;
  }
  const ficha = (window.skillDataBank && typeof window.skillDataBank.obterFichaTecnica === 'function') ? window.skillDataBank.obterFichaTecnica(117) : null;
  const dadosDin = { ...(ficha || { nome: 'Bide', internalName: 'bide', element: 'normal', category: 1, basePower: 0, strikes: 1 }), basePower: Math.max(1, acumulo * 2), ehBideDinamico: acumulo };
  if (window.skillLogicEngine && typeof window.skillLogicEngine.calcularDanoDeStrike === 'function') {
   const dano = window.skillLogicEngine.calcularDanoDeStrike(alvo, dadosDin, inimigoAlvo);
   if (typeof inimigoAlvo.receberDano === 'function') {
    inimigoAlvo.receberDano(dano);
    window.hud?.enviarMensagemLog(` <b>${alvo.nome}</b> liberou BIDE! <b>${inimigoAlvo.nome}</b> sofreu ${dano}!`);
   }
  }
 }
  // Cura universal por entidade (lï¿½der usa window.heroiHP; inimigo usa alvo.hp) ï¿½ canï¿½nico RestoreHPMultEvent
 curarAlvo(alvo, quantidade) {
  if (!alvo || alvo.estaMorrendo) return 0;
  const efetivo = this.ajustarCura(alvo, quantidade);
  if (efetivo <= 0) return 0;
  const lider = (typeof window !== "undefined") && (window.player || window.player);
  let aplicado = 0;
  if (lider && alvo === lider && typeof window.heroiHP === "number") {
    const maxHP = (typeof alvo.obterVidaMaxima === "function") ? alvo.obterVidaMaxima() : (alvo.vidaMaximaBase || 45);
    const atual = Math.max(0, Number(window.heroiHP) || 0);
    if (atual >= maxHP) return 0;
    window.heroiHP = Math.min(maxHP, atual + efetivo);
    if (window.hud && typeof window.hud.atualizarHPDisplay === "function") window.hud.atualizarHPDisplay();
    aplicado = Math.min(maxHP, atual + efetivo) - atual;
  } else {
    const maxInimigo = alvo.hpMaximo || 45;
    const atualInimigo = Math.max(0, Number(alvo.hp) || 0);
    if (atualInimigo >= maxInimigo) return 0;
    alvo.hp = Math.min(maxInimigo, atualInimigo + efetivo);
    aplicado = Math.min(maxInimigo, atualInimigo + efetivo) - atualInimigo;
  }
  if (aplicado > 0 && typeof window !== "undefined") {
    let ancora = null;
    try {
      if (window.render && typeof window.render.getHeadAnchor === 'function') ancora = window.render.getHeadAnchor(alvo);
    } catch (_) { }
    if (!Array.isArray(window.danosFlutuantes)) window.danosFlutuantes = [];
    window.danosFlutuantes.push({
      x: ancora ? ancora.x : (alvo.pixelX || 0) + 12,
      y: ancora ? ancora.y - 2 : (alvo.pixelY || 0) - 4,
      texto: '+' + aplicado,
      cor: '#8affa0',
      opacidade: 1,
      vidaMaximaTicks: 60
    });
  }
  this._tocarHealFx(alvo);
  return aplicado;
}

  // Pode agir? (SleepEvent / FreezeEvent / ParalysisEvent do BeforeActions)
 podeAgir(alvo, opcoes = {}) {
 if (!alvo || !alvo.statusAtual) return { pode: true };
 const id = alvo.statusAtual;
  if (id === "sleep" && opcoes.ignoraSleep) return { pode: true };
  if (id === "sleep") {
    if (!opcoes.silencioso) window.hud?.enviarMensagemLog(` <b>${alvo.nome}</b> estï¿½ adormecido...`);
 return { pode: false, motivo: "sleep" };
 }
  if (id === "freeze" && opcoes.ignoraFreeze) return { pode: true };
  if (id === "freeze") {
    if (!opcoes.silencioso) window.hud?.enviarMensagemLog(` <b>${alvo.nome}</b> estï¿½ congelado!`);
 return { pode: false, motivo: "freeze" };
 }
 if (id === "paralyze") {
 // PMDO AlternateParalysisEvent: alterna Recencia a cada rodada - quando Recent=true, nao age
 if (alvo.paralyzeRecent) {
 if (!opcoes.silencioso) {
 window.hud?.enviarMensagemLog(` <b>${alvo.nome}</b> esta paralisado e nao consegue agir!`);
 // PMDO BeforeActions -> ParalysisEvent: StaticAnim "Spark" no alvo + SFX DUN_Paralyzed
 if (typeof window !== 'undefined') {
 const cx = Math.round((Number(alvo.pixelX) || 0) + 12);
 const cy = Math.round((Number(alvo.pixelY) || 0) + 12);
 try { if (window.effectManager && typeof window.effectManager.playEffect === 'function') window.effectManager.playEffect('Spark', { x: cx, y: cy, dir: alvo.linha || 2, delay: 0 }); } catch (_) {}
 try { if (window.audio && typeof window.audio.tocarSFX === 'function') window.audio.tocarSFX('DUN_Paralyzed'); } catch (_) {}
 }
 }
 return { pode: false, motivo: "paralyze" };
 }
 }
 return { pode: true };
 }

 // DoT de queimadura e veneno pelo ataque concluï¿½do ï¿½ equivalente ao
 // AfterActions -> PoisonEvent/PoisonSingleEvent do PMDO.
 // Devolve a quantidade de dano infligido ao prï¿½prio atacante.
 registrarAgressao(alvo) {
 if (!alvo || !alvo.statusAtual) return 0;
 const maxHP = this._maxHPDe(alvo);

 if (alvo.statusAtual === "burn") {
 // PMDO canï¿½nico: BurnEvent sï¿½ fere no fim de turnos com ataque (AttackedThisTurnState).
 // Aqui apenas registramos que o atacante agiu ï¿½ o dano real vem no tickFimDaRodada.
 alvo.statusAttackedThisTurn = true;
 return 0;
 }
 if (alvo.statusAtual === "poison" || alvo.statusAtual === "poison_toxic") {
 const count = Math.max(2, alvo.statusTickCount | 0);
 const dano = Math.max(1, Math.floor((maxHP * count) / 16));
 this._aplicarDanoStatus(alvo, dano, alvo.statusAtual === "poison_toxic" ? "gravemente envenenado" : "envenenado");
 alvo.statusAttackedThisTurn = true;
 // Escalonamento do Toxic: dobra a intensidade (atï¿½ 1 de HP perdido por aï¿½ï¿½o)
 if (alvo.statusAtual === "poison_toxic" && alvo.statusTickCount < 16) {
 alvo.statusTickCount = Math.min(16, (alvo.statusTickCount | 0) * 2);
 }
 return dano;
 }
 return 0;
 }

 // Marca passos para fins de tick de veneno (o PMDO usa WalkedThisTurnState)
 // PMDO OnWalks ? PoisonSingleEvent: andar com veneno TAMBï¿½M dï¿½ dano
 registrarMovimento(alvo) {
 if (!alvo || !alvo.statusAtual) return;
 alvo.statusWalkedThisTurn = true;
 if (alvo.statusAtual === "poison" || alvo.statusAtual === "poison_toxic") {
 const maxHP = this._maxHPDe(alvo);
 const count = Math.max(2, alvo.statusTickCount | 0);
 const dano = Math.max(1, Math.floor((maxHP * count) / 16));
 this._aplicarDanoStatus(alvo, dano, alvo.statusAtual === "poison_toxic" ? "gravemente envenenado" : "envenenado");
 if (alvo.statusAtual === "poison_toxic" && alvo.statusTickCount < 16) {
 alvo.statusTickCount = Math.min(16, (alvo.statusTickCount | 0) * 2);
 }
 }
 }

 // Tick de fim de rodada (equivalente ao OnTurnEnds dos statuses)
 tickFimDaRodada(alvo) {
 if (!alvo || alvo.estaMorrendo) {
 if (alvo) this._removerLeechSeed(alvo, { silencioso: true }); // hospedeiro caiu ? semente murcha
 return;
 }
 const maxHP = this._maxHPDe(alvo);
 const def = STATUS_PMDO[alvo.statusAtual];
 if (!def) {
 // Sem major status, mas a semente drena mesmo assim (OnTurnEnds do BadStatusState)
 this._leechSeedTick(alvo);
 this._vinculoTick(alvo);
 this._bidingTick(alvo);   // biding e sem status maior: ainda decrementa/conta o Bide
 alvo.statusAttackedThisTurn = false;
 alvo.statusWalkedThisTurn = false;
 return;
 }

 const atacou = !!alvo.statusAttackedThisTurn;
 const andou = !!alvo.statusWalkedThisTurn;

 // Queimadura: 1/8 HP no fim da rodada SE atacou nesta rodada ï¿½ fiel ao PMDO
 // (BurnEvent sï¿½ dispara com AttackedThisTurnState marcado em AfterActions)
 if (alvo.statusAtual === "burn" && atacou) {
 const dano = Math.max(1, Math.floor(maxHP / 8));
 this._aplicarDanoStatus(alvo, dano, "queimado");
 }
 // Veneno: tick reduzido no fim da rodada SE nï¿½o atacou e nï¿½o andou
 // (PoisonEndEvent com ReducedDamage ï¿½ em vez de tick completo)
 if ((alvo.statusAtual === "poison" || alvo.statusAtual === "poison_toxic") && !atacou && !andou) {
 const ticks = Math.max(1, (alvo.statusTickCount | 0) - 1); // ReducedDamage
 const dano = Math.max(1, Math.floor((maxHP * ticks) / 16));
 this._aplicarDanoStatus(alvo, dano, alvo.statusAtual === "poison_toxic" ? "gravemente envenenado" : "envenenado");
 }

 // Contadores: dormem/congelam/paralisam decrescem a cada rodada
 if (def.counter > 0 && typeof alvo.statusCount === "number") {
 alvo.statusCount--;
 if (alvo.statusCount <= 0) {
 const nome = def.nomePt;
 if (alvo.statusAtual === "sleep") window.hud?.enviarMensagemLog(`? <b>${alvo.nome}</b> acordou!`);
 else if (alvo.statusAtual === "freeze") window.hud?.enviarMensagemLog(` <b>${alvo.nome}</b> descongelou!`);
 else if (alvo.statusAtual === "paralyze") window.hud?.enviarMensagemLog(` <b>${alvo.nome}</b> nï¿½o estï¿½ mais paralisado.`);
 else if (alvo.statusAtual === "sleepless") window.hud?.enviarMensagemLog(` <b>${alvo.nome}</b> se recuperou da insonia.`);
 else if (alvo.statusAtual === "poison" || alvo.statusAtual === "poison_toxic") window.hud?.enviarMensagemLog(` <b>${alvo.nome}</b> se recuperou do veneno.`);
 this.removerStatus(alvo, undefined, { silencioso: true });
 }
 }

 // AlternateParalysisEvent: alterna Recent a cada rodada
 if (alvo.statusAtual === "paralyze") {
 alvo.paralyzeRecent = !alvo.paralyzeRecent;
 }

 // Leech Seed: drena no fim do turno (OnTurnEnds ? LeechSeedEvent HPFraction=12)
 this._leechSeedTick(alvo);
 // Bind/Wrap: dano contï¿½nuo no fim do turno (CountDownState 4; 1/8 mï¿½x HP)
 this._vinculoTick(alvo);

 // Biding (Bide): conta os turnos no fim de cada rodada; ao zerar, libera o golpe
 this._bidingTick(alvo);

 // Stockpile (OnMapTurnEnds: CountDownRemoveEvent): contador de 25 turnos expira
 if ((alvo.stockpileTurnsRemaining || 0) > 0) {
  alvo.stockpileTurnsRemaining = (alvo.stockpileTurnsRemaining | 0) - 1;
  if (alvo.stockpileTurnsRemaining <= 0) {
   alvo.stockpileCount = 0;
   if (window.hud) window.hud.enviarMensagemLog(' <b>' + alvo.nome + '</b> perdeu a energia acumulada.');
  }
 }
 // Protegido pelo Protect/Detect/Kings Shield (e bloqueia status Category 3 com Crafty Shield)
 if (alvo.statusAtual === "protect" || alvo.statusAtual === "detect" || alvo.statusAtual === "kings_shield" || alvo.statusAtual === "crafty_shield") {
  if (typeof alvo.statusCount === "number") {
   alvo.statusCount--;
   if (alvo.statusCount <= 0) {
    if (window.hud) window.hud.enviarMensagemLog(` <b>${alvo.nome}</b> saiu do estado de Proteção.`);
    this.removerStatus(alvo, alvo.statusAtual, { silencioso: true });
   }
  }
 }
 // Reset das flags de "agiu/andou" nesta rodada
 alvo.statusAttackedThisTurn = false;
 alvo.statusWalkedThisTurn = false;
 }

 // Fogo derrete gelo (ThawEvent) ï¿½ devolve true se descongelou
 verificarDescongelamento(alvo, elementoDaSkill) {
 if (!alvo || alvo.statusAtual !== "freeze") return false;
 const el = String(elementoDaSkill || "").toLowerCase();
 if (el === "fire") {
 this.removerStatus(alvo, "freeze");
 return true;
 }
 return false;
 }

 // Multiplicador de ataque fï¿½sico por queimadura (MultiplyCategoryEvent Category=Physical ï¿½ 2/3)
 multiplicadorFisico(alvo) {
 if (alvo && alvo.statusAtual === "burn") return 2 / 3;
 return 1;
 }

 // Efeito Howe: envenena o alvo ï¿½ usado pelo rodada de SkillLogic (em hits com status ligado)
 rolarStatusEmHit(atacante, alvo, spec) {
 if (!spec || !spec.status) return;
 if (Math.random() * 100 < (Number(spec.chance) || 0)) {
 this.aplicarStatus(alvo, spec.status, {});
 }
 }

 // =========================================================================
 // Internos
 // =========================================================================
 _aplicarDanoStatus(alvo, dano, rotulo) {
 const nomeAlvo = alvo.nome || "Alvo";
 window.hud?.enviarMensagemLog(`<b>${nomeAlvo}</b> sofreu <span style="color:#ff8888">${dano} de dano</span> (${rotulo}).`);
 // Reaproveita o fluxo de dano da entidade (inclui SFX/animaï¿½ï¿½o Hurt)
 if (typeof alvo.receberDano === "function") alvo.receberDano(dano);
 }
}

 // Remove todos os stacks de stockpile (usado por Spit Up / Swallow ao disparar)
 StatusEngine.prototype.removerStockpile = function(alvo, opcoes = {}) {
  if (!alvo) return;
  alvo.stockpileCount = 0;
  alvo.stockpileTurnsRemaining = 0;
  if (!opcoes.silencioso && window.hud) window.hud.enviarMensagemLog(' <b>' + alvo.nome + '</b> perdeu a energia acumulada.');
 };
 // Retorna true se o alvo está protegido (e qual tipo); usado pelo Strike pendente antes de aplicar dano/status
 StatusEngine.prototype.estandoProtegido = function(alvo) {
  if (!alvo || !alvo.estaMorrendo && alvo.statusAtual) {
   if (alvo.statusAtual === "protect" || alvo.statusAtual === "detect" || alvo.statusAtual === "kings_shield") return "blocksAll";
   if (alvo.statusAtual === "crafty_shield") return "blocksStatus";
  }
  return null;
 };
window.statusEngine = new StatusEngine();
