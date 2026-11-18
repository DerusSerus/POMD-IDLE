// NOTA 2026-11-12: arquivo renomeado de src/combat/hitbox.js → src/combat/attackArea.js
// (ERR_BLOCKED_BY_CLIENT em extensões anti-anúncio do navegador do usuário, que bloqueiam URLs com "hitbox").
// Global continua `window.hitboxEngine`; classe segue `HitboxEngine`.
// =========================================================================
// MOTOR DE HITBOX / ÁREA CANÔNICO DO PMDO (fatia 1: AoE linear e raio AoE)
// Equivalente em JS ao HitboxAction do PMDC (ProjectileAction, ThrowAction, AreaAction)
// com HitTiles=true. Aqui implementamos:
// - Projeção em linha (ProjectileAction): todos os inimigos no caminho
// - Arremesso (ThrowAction): reta que para no primeiro alvo/parede, respeitando Range
// - Área de quadril (AreaAction/AttackAction): todos os inimigos num quadrado Chebishev de raio = Range ao redor do alvo (ou do atacante se sem alvo)
// - DashAction: investida ao longo da reta (StopAtHit/StopAtWall/WideAngle canônicos)
// =========================================================================

const HITBOX_TYPES = Object.freeze({
 AREA: 'AreaAction',
 PROJECTILE: 'ProjectileAction',
 THROW: 'ThrowAction',
 DASH: 'DashAction',
 ATTACK: 'AttackAction',
 OFFSET: 'OffsetAction',
 WAVE: 'WaveMotionAction',
 SELF: 'SelfAction'
});

function alvosVivos() {
 if (!Array.isArray(window.listaInimigos)) return [];
 return window.listaInimigos.filter(e => e && !e.estaMorrendo);
}

// Vetor 8 vias para a direção de olhar do ator (0=Baixo,1=SE,2=Direita,3=NE,4=Cima,5=NO,6=Esquerda,7=SO)
function vetorDoOlhar(linha) {
 switch (Number(linha) | 0) {
 case 0: return { dx: 0, dy: 1 };
 case 1: return { dx: 1, dy: 1 };
 case 2: return { dx: 1, dy: 0 };
 case 3: return { dx: 1, dy: -1 };
 case 4: return { dx: 0, dy: -1 };
 case 5: return { dx: -1, dy: -1 };
 case 6: return { dx: -1, dy: 0 };
 case 7: return { dx: -1, dy: 1 };
 default: return { dx: 0, dy: 0 };
 }
}

// Facção do ator: inimigos controlados pela IA vs líder/parceiro (jogador)
function faccaoDoAtor(ator) {
 return (Array.isArray(window.listaInimigos) && window.listaInimigos.includes(ator)) ? 'inimigo' : 'jogador';
}

// Membros vivos de uma facção — INCLUINDO o próprio ator quando pertence a ela
// (neste projeto a equipe ainda é só o líder; o PMDO também conta o caster como
// aliado de si mesmo para os AlignmentChecks em equipes mínimas).
// Exclui `excluir` quando informado (usado para o bit self não duplicar o caster).
function vivosDaFaccao(faccao, excluir) {
 const lista = [];
 const push = (a) => { if (a && !a.estaMorrendo && a !== excluir && !lista.includes(a)) lista.push(a); };
 if (faccao === 'inimigo') {
 for (const e of alvosVivos()) push(e);
 } else {
 const lider = window.player;
 if (lider && !lider.estaMorrendo && (typeof window.heroiHP !== 'number' || window.heroiHP > 0)) push(lider);
 if (window.parceiro && !window.parceiro.estaMorrendo) push(window.parceiro);
 for (const aliado of (window.listaAliados || [])) push(aliado);
 }
 return lista;
}

// Candidatos de alvo pelo bitmask canônico de TargetAlignments:
// 1 = self 2 = aliados da facção 4 = oponentes (facção oposta)
// Ex.: Help Hand(2) → só a equipe · Growl(4) → só inimigos · Morning Sun(3) → self+equipe · Earthquake(6) → todos menos o caster
// TA=0 (Rototiller) → ninguém.
function candidatosPorAlinhamento(atacante, fa) {
 const fac = faccaoDoAtor(atacante);
 const amigos = vivosDaFaccao(fac, atacante); // facção própria, EXCETO o próprio caster (bit 2 = outros aliados)
 const oponentes = vivosDaFaccao(fac === 'inimigo' ? 'jogador' : 'inimigo', null);
 const lista = [];
 const add = (a) => { if (a && !lista.includes(a)) lista.push(a); };
 if (fa & 1) add(atacante);
 if (fa & 2) for (const a of amigos) add(a);
 if (fa & 4) for (const e of oponentes) add(e);
 return lista;
}

// Inimigo na(s) SQM(as) à frente do ator, respeitando a direção de olhar (até 6 SQMs pela linha de visão).
// Retorna o objeto do inimigo mais próximo da direção (null se nada na frente).
// Usado globalmente — DevTool/USAR SKILL e teclado F usam o MESMO checador.
function alvoNaVisaoDoOlhar(atacante, fa) {
 if (!atacante) return null;
 // targetAlignments opcional (bit 1 self, bit 2 aliados, bit 4 inimigos).
 // Sem o parâmetro, mantém o comportamento atual: só inimigos (bit 4).
 const faNum = Number.isFinite(Number(fa)) ? Number(fa) : 4;
 const fac = faccaoDoAtor(atacante);
 const amigos = (faNum & 2) ? vivosDaFaccao(fac, atacante) : [];
 const oponentes = (faNum & 4) ? vivosDaFaccao(fac === 'inimigo' ? 'jogador' : 'inimigo', null) : [];
 const { dx, dy } = vetorDoOlhar(atacante.linha);
 if (dx === 0 && dy === 0) return null;
 // Junta aliados+inimigos e encontra o PRIMEIRO na linha de visão
 const candidatos = [...amigos, ...oponentes];
 for (let i = 1; i <= 6; i++) {
 const x = atacante.gridX + dx * i;
 const y = atacante.gridY + dy * i;
 const alvo = candidatos.find(e => e.gridX === x && e.gridY === y);
 if (alvo) return alvo;
 }
 return null;
}

function direction8(fx, fy, tx, ty) {
 const dx = Math.sign((tx ?? 0) - (fx ?? 0));
 const dy = Math.sign((ty ?? 0) - (fy ?? 0));
 // Se dx e dy são ambos 0, o alvo está no próprio SQM — fallback: direita
 if (dx === 0 && dy === 0) return { dx: 1, dy: 0 };
 return { dx, dy };
}

// =========================================================================
// INVESTIDA CANÔNICA (DashAction) — dados PMDO em data/skills_dash_data.js
// =========================================================================
// Leitura de StopAtHit/StopAtWall/AfterImage/PreActions por id de skill.
// Sem dados canônicos (modo headless/debug): para no primeiro alvo (seguro).
function dadosInvestidaDeSkill(idSkill) {
 const d = (typeof window !== "undefined" && window.SKILLS_DASH)
 ? window.SKILLS_DASH[String(idSkill)]
 : null;
 const ai = (d && d.afterImage && typeof d.afterImage === "object") ? d.afterImage : null;
 return {
 stopAtHit: d ? !!d.stopAtHit : true,
 stopAtWall: d ? !!d.stopAtWall : true,
 snapBack: d ? !!d.snapBack : false,
 wideAngle: d ? (Number(d.wideAngle) || 0) : 0,
 lagBehindTime: d ? (Number(d.lagBehindTime) || 0) : 0,
 preActionsSound: d && d.preActionsSound ? String(d.preActionsSound) : '',
 actionFxSound: d && d.actionFxSound ? String(d.actionFxSound) : '',
 hitFxSound: d && d.hitFxSound ? String(d.hitFxSound) : '',
 afterImage: ai ? {
 alpha: Math.max(1, Math.min(255, Number(ai.alpha) || 128)),
 animTime: Math.max(1, Number(ai.animTime) || 8),
 burstTime: Math.max(1, Number(ai.burstTime) || 1),
 alphaSpeed: Number(ai.alphaSpeed) || 0
 } : null
 };
}

// Rota completa da investida do DashAction (CharAction.cs: BeginAction + GetRangeBlock):
// percorre as SQMs à frente do atacante, de 1 a Range.
// - StopAtWall=true (todos os 90 DASH): para ANTES de parede/terreno não-caminhável.
// - StopAtHit=true (67 skills): a investida para ANTES do primeiro personagem na reta;
// o bloqueador AINDA é atingido (a hitbox acompanha o corpo, AttachedCircleHitbox),
// assim como quem estiver antes dele no caminho.
// - StopAtHit=false (23 skills, "pierce"/RANGE_LINEAR_PIERCE): atravessa tudo até
// Range/parede e atinge TODOS os vivos na reta.
// - WideAngle=2 (Wide): a hitbox cobre também 1 SQM perpendicular de cada lado em
// todas as SQMs percorridas (3 SQMs de largura).
// - WideAngle=1 (FrontAndCorners): tratado como Wide (aproximacao consciente, ver CHANGELOG 2026-11-16) -
//   reta + diagonais laterais de cada SQM do caminho. — o corte de canto diagonal
// fica de fora (limitação consciente, ver CHANGELOG 2026-11-13).
// O corpo termina na SQM ANTERIOR ao bloqueador (StopAtHit) — o grid do jogo não
// permite dois personagens ocupando a mesma SQM (a ROM friamente pode deixar o
// usuário sobre o alvo; a divergência é consciente e registrada no CHANGELOG).
// Com pierce, se a SQM final estiver ocupada, o corpo recua SQM a SQM até a
// última SQM livre (ninguém volta o caminho todo; o grid nunca sobrepõe dois
// personagens).
// Retorna { dx, dy, passos, alvos, tileFinal:{x,y}, parada:'parede'|'alvo'|null }
function calcularRotaDash(atacante, alvo, ficha) {
 const veter = (typeof window !== "undefined" && typeof window.vetorDoOlhar === "function")
 ? window.vetorDoOlhar(atacante && atacante.linha)
 : { dx: 1, dy: 0 };
 const dx = Number(veter.dx) || 0;
 const dy = Number(veter.dy) || 0;
 if (dx === 0 && dy === 0) return { dx: 0, dy: 0, passos: 0, alvos: [], tileFinal: { x: atacante.gridX, y: atacante.gridY }, parada: null };
 const range = Math.max(1, Number(ficha && ficha.range) || 1);
 const idSkill = (ficha && ficha.id != null) ? Number(ficha.id) : 0;
 const invest = dadosInvestidaDeSkill(idSkill);
 const sx = atacante.gridX, sy = atacante.gridY;
 const vivos = alvosVivos();
 const isChaoMapa = (x, y) => {
 if (typeof window === "undefined" || !window.dungeon || typeof window.dungeon.isChao !== "function") return true;
 return !!window.dungeon.isChao(x, y);
 };
 const alvos = [];
 const addAlvo = (a) => { if (a && !alvos.includes(a)) alvos.push(a); };
 const px = -dy, py = dx; // perpendicular (para o Wide)
 let passos = 0;
 let parada = null;
 for (let i = 1; i <= range; i++) {
 const x = sx + dx * i, y = sy + dy * i;
 if (!isChaoMapa(x, y)) {
 if (invest.stopAtWall) { parada = 'parede'; break; }
 // StopAtWall=false (voar): atravessa a parede
 }
 // Alvos desta SQM: o personagem na reta + (se WideAngle >= 1) os 2 laterais
 const personagem = vivos.find(e => e.gridX === x && e.gridY === y);
 if (personagem) addAlvo(personagem);
 if (invest.wideAngle >= 1) {
 for (const [ox, oy] of [[px, py], [-px, -py]]) {
 const lateral = vivos.find(e => e.gridX === x + ox && e.gridY === y + oy);
 if (lateral) addAlvo(lateral);
 }
 }
 if (personagem && invest.stopAtHit) { parada = 'alvo'; break; } // corpo anda até i-1
 passos = i;
 }
 // Tile final (RecoilLoc): o grid do jogo não permite dois personagens na mesma
 // SQM. Com StopAtHit o corpo termina ANTES do bloqueador (tile livre por
 // construção). Com pierce, a SQM final pode conter o último alvo atravessado
 // (StopAtHit=false atravessa, mas o corpo não pode ficar sobre ele) — nesse
 // caso o corpo termina na ÚLTIMA SQM LIVRE antes do alvo final (recua SQM a
 // SQM, como o RecoilLoc canônico recua em mapa bloqueado). O dano já está
 // congelado na lista de alvos — nada se perde.
 // Qualquer personagem vivo (aliado ou inimigo) bloqueia a SQM de pouso.
 const todos = [];
 const pushUnico = (a) => { if (a && !a.estaMorrendo && !todos.includes(a)) todos.push(a); };
 for (const e of vivos) pushUnico(e);
 if (typeof window !== "undefined") {
 pushUnico(window.player || window.player || null);
 pushUnico(window.parceiro || null);
 for (const a of (window.listaAliados || [])) pushUnico(a);
 }
 while (passos > 0) {
 const tx = sx + dx * passos, ty = sy + dy * passos;
 const livre = isChaoMapa(tx, ty) && !todos.some(e => e.gridX === tx && e.gridY === ty);
 if (livre) break;
 passos--;
 }
 const fx = sx + dx * passos, fy = sy + dy * passos;
 return {
 dx, dy, passos, alvos,
 tileFinal: { x: fx, y: fy },
 parada
 };
}

// IsInCircleSquareHitbox canonico: "DistSquared() <= radius*radius" (radius = range*2 no dump)
function _inCircleRange(dx, dy, range) {
 return dx * dx + dy * dy <= range * range;
}

// =========================================================================
// PROJECTILEACTION CANONICO (CharAction.cs: ReleaseHitboxes / ProjectileAction)
// =========================================================================
// RayCount do dump e um enum serializado:
//   0 = One (1 linha) · 1 = Three · 2 = FourCross · 3 = Five · 4 = Eight.
// Canonicamente cada raio e a direcao base do ator somada a um deslocamento de
// 45 graus (DirExt.AddAngles), ou seja, soma modular no Dir8. No enum visual do
// projeto (0=Baixo,1=SE,2=Direita,3=NE,4=Cima,5=NO,6=Esquerda,7=SO) o mesmo
// deslocamento relativo vale direto:
//   Three     -> frente + DownRight + DownLeft             (rel 0, 1, 7)
//   FourCross -> frente + Right + Left + Up                (rel 0, 2, 6, 4)
//   Five      -> frente + Right + Left + UpRight + UpLeft  (rel 0, 2, 6, 3, 5)
//   Eight     -> as 8 direcoes
const DESLOCAMENTOS_RAIOS = Object.freeze({
 0: [0],
 1: [0, 1, 7],
 2: [0, 2, 6, 4],
 3: [0, 2, 6, 3, 5],
 4: [0, 1, 2, 3, 4, 5, 6, 7]
});

// Direcoes (indices `linha`) de cada raio do ProjectileAction, sem repeticao.
function direcoesDosRaios(linha, rays) {
 const base = Number(linha) | 0;
 const n = Number(rays) | 0;
 const rel = DESLOCAMENTOS_RAIOS[n] || DESLOCAMENTOS_RAIOS[0];
 const out = [];
 for (const r of rel) {
  const d = (base + r) & 7;
  if (!out.includes(d)) out.push(d);
 }
 return out;
}

// Linha canonica de LinearAction/ProjectileAction (CharAction.GetRangeBlock + ShotBlocked):
// percorre as SQMs a frente do ator de 1 a Range.
// - stopAtWall=true (padrao do dump): para ANTES de parede/terreno nao caminhavel;
//   false: atravessa a parede e continua a varredura.
// - stopAtHit=true: para no PRIMEIRO alvo elegivel (inclusive); false: atravessa e
//   atinge todos os alvos da linha ate Range.
// `vivos` ja vem filtrado por TargetAlignments (a parede nao depende de alinhamento).
function linhaCanonica(atacante, dirLinha, range, opts) {
 const o = opts || {};
 const stopAtHit = !!o.stopAtHit;
 const stopAtWall = (o.stopAtWall !== false);
 const vivos = Array.isArray(o.vivos) ? o.vivos : alvosVivos();
 if (!atacante) return [];
 const v = vetorDoOlhar(dirLinha);
 const dx = Number(v.dx) || 0;
 const dy = Number(v.dy) || 0;
 if (dx === 0 && dy === 0) return [];
 const isChao = (x, y) => {
  if (typeof window === 'undefined' || !window.dungeon || typeof window.dungeon.isChao !== 'function') return true;
  return !!window.dungeon.isChao(x, y);
 };
 const r = Math.max(0, Number(range) || 0);
 const lista = [];
 for (let i = 1; i <= r; i++) {
  const x = atacante.gridX + dx * i;
  const y = atacante.gridY + dy * i;
  if (!isChao(x, y)) {
   if (stopAtWall) break;
   continue;
  }
  const alvo = vivos.find(e => e && e.gridX === x && e.gridY === y);
  if (alvo) {
   if (!lista.includes(alvo)) lista.push(alvo);
   if (stopAtHit) break;
  }
 }
 return lista;
}

class HitboxEngine {
 constructor() {
 console.log(" [HITBOX] Motor de hitboxes canônicas inicializado.");
 }

 // Devolve o `hitArea` canonico do skill (skill_hitbox_full_data.js), ou null quando ausente.
 // AreaAction: 0=Full, 1=Cone, 2=Cross, 3=Sides; OffsetAction: 0=Tile, 1=Sides, 2=Cross, 3=Area
 _hitAreaCanonico(ficha) {
  if (!ficha || ficha.id == null) return null;
  if (typeof window === 'undefined' || !window.SKILLS_HITBOX_FULL) return null;
  const s = window.SKILLS_HITBOX_FULL[String(ficha.id)];
  if (!s) return null;
  const n = Number(s.hitArea);
  return Number.isFinite(n) ? n : null;
 }

 // Devolve a lista de alvos vivos afetados pela habilidade
 obterAlvosAfetados(atacante, alvoPrincipal, ficha) {
 if (!atacante || !ficha) return [];
 const range = Math.max(1, Number(ficha.range) || 1);
 const tipo = ficha.hitboxType || HITBOX_TYPES.ATTACK;
 // Candidatos filtrados pelo TargetAlignments canônico (bitmask 1=self · 2=aliados · 4=oponentes)
 const faNum = (window.skillSchema && typeof window.skillSchema.obterTargetAlignments === 'function')
  ? window.skillSchema.obterTargetAlignments(ficha)
  : Number(ficha.targetAlignments);
 const candidatos = Number.isFinite(faNum) ? candidatosPorAlinhamento(atacante, faNum) : alvosVivos();

 // Sem hitTiles não há expansão de trajetória a calcular — só o alvo único (se elegível).
 // Exceções: AREA (área definida pelo HitboxAction), THROW (trajetória até primeiro alvo/parede),
 // PROJECTILE/WAVE (trajetória linear) e OFFSET (área deslocada) quando range/hitbox exige resolução.
 const precisaResolverTrajetoria = (tipo === HITBOX_TYPES.THROW || tipo === HITBOX_TYPES.AREA || tipo === HITBOX_TYPES.PROJECTILE || tipo === HITBOX_TYPES.WAVE || tipo === HITBOX_TYPES.OFFSET || tipo === HITBOX_TYPES.DASH);
 if (!ficha.hitTiles && !precisaResolverTrajetoria) {
  if (tipo === HITBOX_TYPES.ATTACK && range > 1) {
   return this._linhaAteAlvo(atacante, alvoPrincipal, candidatos, range);
  }
  return (alvoPrincipal && candidatos.includes(alvoPrincipal)) ? [alvoPrincipal] : [];
 }

 switch (tipo) {
 case HITBOX_TYPES.AREA:
  // AreaAction canonico (AreaLimit): 0=Full, 1=Cone, 2=Cross, 3=Sides
  {
   const hitAreaA = this._hitAreaCanonico(ficha);
   // PMDO canonico: para HitTiles=false, a lista de alvos e determinada por TargetAlignments
   // (IsTargeted), nao pela direcao de olhar; a direcao serve apenas para ordenar por distancia.
   // Antes: _linhaAteAlvo filtrava por quem estivesse a frente, impedindo skills de aliados com
   // Range>1 de encontrar o alvo. Agora: respeita alignment (inclusive para Range>1).
   if (!ficha.hitTiles) {
    if (range > 1) return this._areaAoRedor(atacante, null, candidatos, range);
    if (alvoPrincipal && candidatos.includes(alvoPrincipal)) return [alvoPrincipal];
    return candidatos.slice(0, 1);
   }
   if (hitAreaA === 1) return this._areaCone(atacante, candidatos, range);
   if (hitAreaA === 2) return this._areaCross(atacante, candidatos, range);
   if (hitAreaA === 3) return this._areaSides(atacante, candidatos, range);
   return this._areaAoRedor(atacante, null, candidatos, range); // Fallback: Full (canonico AreaLimit.Full)
  }
 case HITBOX_TYPES.PROJECTILE:
 // ProjectileAction canonico: 1 a 8 raios a partir da direcao do ator, cada um com
 // StopAtHit/StopAtWall do dump; Boomerang percorre ida e volta (nao para no alvo).
 return this._alvosProjetil(atacante, alvoPrincipal, candidatos, range, ficha);
 case HITBOX_TYPES.THROW:
 // ThrowAction: trajetória reta até o primeiro alvo/parede, respeitando Range.
 return this._linhaArremesso(atacante, alvoPrincipal, candidatos, range);
 case HITBOX_TYPES.WAVE:
 return this._linhaAteAlvo(atacante, alvoPrincipal, candidatos, range);
 case HITBOX_TYPES.DASH: {
 // Investida física: rota à frente (1..Range) com parada/atravessia conforme dados canônicos.
 const rota = calcularRotaDash(atacante, alvoPrincipal, ficha);
 return rota.alvos.filter(a => candidatos.includes(a));
 }
 case HITBOX_TYPES.ATTACK:
 // AttackAction: alvo frontal (ou linha frontal curta quando range>1/hitTiles indicam expansão)
 if (range > 1 && ficha.hitTiles) return this._linhaAteAlvo(atacante, alvoPrincipal, candidatos, range);
 return (alvoPrincipal && candidatos.includes(alvoPrincipal)) ? [alvoPrincipal] : [];
 case HITBOX_TYPES.SELF:
 // SelfAction: afeta o usuário quando permitido pelo alinhamento
 return candidatos.includes(atacante) ? [atacante] : [atacante];
 case HITBOX_TYPES.OFFSET: {
  // OffsetAction canonico (OffsetArea): 0=Tile, 1=Sides, 2=Cross, 3=Area
  const hitAreaO = this._hitAreaCanonico(ficha);
  let centro = null;
  if (!alvoPrincipal) {
   const v = (typeof vetorDoOlhar === 'function') ? vetorDoOlhar(atacante && atacante.linha) : { dx: 1, dy: 0 };
   const passo = Math.max(1, Math.min(range, 1));
   centro = { x: atacante.gridX + (Number(v.dx) || 0) * passo, y: atacante.gridY + (Number(v.dy) || 0) * passo };
  } else {
   centro = { x: alvoPrincipal.gridX, y: alvoPrincipal.gridY };
  }
  if (hitAreaO === 0) return (alvoPrincipal && candidatos.includes(alvoPrincipal)) ? [alvoPrincipal] : [];
  if (hitAreaO === 1) return this._offsetSides(centro.x, centro.y, candidatos, vetorDoOlhar(atacante.linha));
  if (hitAreaO === 2) return this._offsetCross(centro.x, centro.y, candidatos);
  if (hitAreaO === 3) return this._offsetAreaAll(centro.x, centro.y, candidatos);
  return this._areaAoRedor(atacante, alvoPrincipal, candidatos, range, centro);
 }
 default:
 return (alvoPrincipal && candidatos.includes(alvoPrincipal)) ? [alvoPrincipal] : [];
 }
 }

 // Quadrado Chebishev ao redor de um centro (forma simplificada canônica)
 // =====================================================================
 // HITBOX AREA (AreaAction / OffsetAction) - canonico AreaLimit/*OffsetArea
 // =====================================================================
 _dot(ax, ay, bx, by) { return ax * bx + ay * by; }
 _cross(ax, ay, bx, by) { return ax * by - ay * bx; }

 // AreaLimit.Cone canonico (IsInSquareHitbox): cone de 90� conica (cone1=dir+1, cone2=dir-1)
 _areaCone(atacante, vivos, range) {
  const linha = Number(atacante.linha) | 0;
  const DIR8 = k => (k===0?{x:0,y:1}:k===1?{x:1,y:1}:k===2?{x:1,y:0}:k===3?{x:1,y:-1}:k===4?{x:0,y:-1}:k===5?{x:-1,y:-1}:k===6?{x:-1,y:0}:{x:-1,y:1});
  const cone1 = DIR8((linha + 1) & 7);
  const cone2 = DIR8((linha + 7) & 7);
  const ortho1 = { x: -cone2.x, y: -cone2.y }; // ortho1 = -cone2
  const ortho2 = { x: cone1.x, y: cone1.y };   // ortho2 = cone1
  const r = Math.max(0, Number(range) || 1);
  const lista = [];
  for (let dy = -r; dy <= r; dy++) {
   for (let dx = -r; dx <= r; dx++) {
    if (!_inCircleRange(dx, dy, range * 2)) continue;
    if (dx === 0 && dy === 0) continue;
    const dot1 = dx * ortho1.x + dy * ortho1.y;
    const dot2 = dx * ortho2.x + dy * ortho2.y;
    if (dot1 > 0 || dot2 < 0) continue;
    for (const e of vivos) if (e.gridX === atacante.gridX + dx && e.gridY === atacante.gridY + dy) lista.push(e);
   }
  }
  return lista;
 }

 _areaCross(atacante, vivos, range) {
  const r = Math.max(0, Number(range) || 1);
  const lista = [];
  for (let i = -r; i <= r; i++) {
   if (!_inCircleRange(i, 0, range * 2)) continue;
   for (const e of vivos) {
    if (e.gridX === atacante.gridX + i && e.gridY === atacante.gridY) lista.push(e);
    else if (e.gridX === atacante.gridX && e.gridY === atacante.gridY + i) lista.push(e);
   }
  }
  return lista;
 }

 _areaSides(atacante, vivos, range) {
  const dir = vetorDoOlhar(atacante.linha);
  const r = Math.max(0, Number(range) || 1);
  const lista = [];
  const px = -dir.dy, py = dir.dx; // perpendicular ao olhar
  for (let i = -r; i <= r; i++) {
   if (!_inCircleRange(i * px, i * py, range * 2)) continue;
   if (i === 0) continue;
   for (const e of vivos) {
    if (e.gridX === atacante.gridX + i * px && e.gridY === atacante.gridY + i * py) lista.push(e);
   }
  }
  return lista;
 }

 _offsetTile(centroX, centroY, vivos) {
  const lista = [];
  for (const e of vivos) if (e.gridX === centroX && e.gridY === centroY) lista.push(e);
  return lista;
 }

 _offsetSides(centroX, centroY, vivos, dirVec) {
  const lista = [];
  const perp = { x: -dirVec.y, y: dirVec.x };
  for (const e of vivos) {
   if (e.gridX === centroX && e.gridY === centroY) { lista.push(e); continue; }
   if (e.gridX === centroX + perp.x && e.gridY === centroY + perp.y) { lista.push(e); continue; }
   if (e.gridX === centroX - perp.x && e.gridY === centroY - perp.y) { lista.push(e); continue; }
  }
  return lista;
 }

 _offsetCross(centroX, centroY, vivos) {
  const lista = [];
  const card = [[0,1],[1,0],[0,-1],[-1,0],[1,0],[0,1]];
  for (const e of vivos) {
   if (e.gridX === centroX && e.gridY === centroY) { lista.push(e); continue; }
   for (const [dx, dy] of card) if (e.gridX === centroX + dx && e.gridY === centroY + dy) { lista.push(e); break; }
  }
  return lista;
 }

 _offsetAreaAll(centroX, centroY, vivos) {
  const lista = [];
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
   for (const e of vivos) if (e.gridX === centroX + dx && e.gridY === centroY + dy) lista.push(e);
  }
  return lista;
 }

 _areaAoRedor(atacante, alvo, vivos, range, centroOpcional) {
 const centro = centroOpcional || (alvo ? { x: alvo.gridX, y: alvo.gridY } : { x: atacante.gridX, y: atacante.gridY });
 const cx = centro.x;
 const cy = centro.y;
 const lista = [];
 const r = Math.max(0, Number(range)); // ±Range — canonico IsInSquareHitbox Full (Range 2 = 5x5 = 25 tiles)
 for (let dy = -r; dy <= r; dy++) {
 for (let dx = -r; dx <= r; dx++) {
 if (!_inCircleRange(dx, dy, range * 2)) continue;
 const x = cx + dx, y = cy + dy;
 for (const e of vivos) if (e.gridX === x && e.gridY === y) lista.push(e);
 }
 }
 // garantir que o alvo principal está incluído se elegível
 return lista;
 }

 // Linha de 8 vias a partir do atacante passando pelo alvo — todos no caminho até Range
 _linhaAteAlvo(atacante, alvo, vivos, range) {
 return linhaCanonica(atacante, atacante && atacante.linha, range, { vivos, stopAtHit: false, stopAtWall: true });
 }

 // ProjectileAction canonico (CharAction.cs: ReleaseHitboxes).
 // - Rays: 0/ausente = One, 1 = Three, 2 = FourCross, 3 = Five, 4 = Eight.
 //   Cada raio nasce na direcao do ator somada ao deslocamento canonico de 45 graus.
 // - StopAtHit: true (padrao do dump para 82 das 112 skills de projetil) para no
 //   PRIMEIRO alvo de cada raio; false atravessa e atinge todos ate Range.
 // - StopAtWall: true (padrao) para antes de parede/terreno nao caminhavel.
 // - Boomerang (Bonemerang 155): a hitbox viaja ate o fim e volta, portanto acerta
 //   todos os alvos do caminho (ida e volta) — equivale a StopAtHit=false; a
 //   volta e a mesma linha, entao nao ha alvo novo a calcular.
 _alvosProjetil(atacante, alvoPrincipal, vivos, range, ficha) {
  if (!atacante) return [];
  const hb = (ficha && ficha.hitbox && typeof ficha.hitbox === 'object') ? ficha.hitbox : {};
  const boomerang = !!hb.boomerang || !!(ficha && ficha.boomerang);
  const rays = Number.isFinite(Number(hb.rays)) ? Number(hb.rays) : (Number.isFinite(Number(ficha && ficha.rays)) ? Number(ficha.rays) : 0);
  const stopAtHit = boomerang ? false : (hb.stopAtHit == null ? true : !!hb.stopAtHit);
  const stopAtWall = hb.stopAtWall == null ? true : !!hb.stopAtWall;
  const dirs = direcoesDosRaios(atacante.linha, rays);
  const lista = [];
  for (const d of dirs) {
   const atingidos = linhaCanonica(atacante, d, range, { vivos, stopAtHit, stopAtWall });
   for (const a of atingidos) if (!lista.includes(a)) lista.push(a);
  }
  // O alvo principal so entra se estiver numa das linhas resolvidas (canonico).
  return lista;
 }

 // Trajetória do ThrowAction: reta do caster na direção do alvo (ou do olhar, quando
 // não há alvo). Para no PRIMEIRO personagem vivo do caminho ou na parede, dentro do
 // Range. Devolve o alvo atingido (no máximo 1) ou lista vazia.
 _linhaArremesso(atacante, alvo, vivos, range) {
 if (!atacante) return [];
 const mesmaSQM = Boolean(alvo && alvo !== atacante && alvo.gridX === atacante.gridX && alvo.gridY === atacante.gridY);
 if (mesmaSQM) return [alvo];
  const vetor = vetorDoOlhar(atacante.linha); // canonico: ThrowAction sai pela direcao do olhar do ator
 const dx = Number(vetor.dx) || 0;
 const dy = Number(vetor.dy) || 0;
 if (dx === 0 && dy === 0) return [];
 const isChao = (x, y) => {
 if (typeof window === "undefined" || !window.dungeon || typeof window.dungeon.isChao !== "function") return true;
 return !!window.dungeon.isChao(x, y);
 };
 for (let i = 1; i <= range; i++) {
 const x = atacante.gridX + dx * i;
 const y = atacante.gridY + dy * i;
 if (!isChao(x, y)) break; // parede/terreno bloqueado: o arremesso cai antes
 const personagem = vivos.find(e => e.gridX === x && e.gridY === y);
 if (personagem) return [personagem]; // para no primeiro alvo atingido
 }
 return [];
 }

 // Para habilidades AoE que não são lineares (área circular centrada no atacante)
 obterAreaAOE(atacante, ficha) {
 if (!atacante || !ficha || !ficha.hitTiles) return [];
 const vivos = alvosVivos();
 return this._areaAoRedor(atacante, null, vivos, Math.max(1, Number(ficha.range) || 1));
 }

 // Determina se a habilidade é multi-alvo
 ehAoE(ficha) {
 if (!ficha) return false;
 // AreaAction é sempre AoE — HitTiles só indica acertar tiles de terreno vazio
 if (String(ficha.hitboxType) === HITBOX_TYPES.AREA) return true;
 return !!ficha.hitTiles;
 }

 // Alcance efetivo da habilidade (em SQMs) para sombras de mira
 obterRange(ficha) {
 if (!ficha) return 1;
 return Math.max(1, Number(ficha.range) || 1);
 }
}

window.hitboxEngine = new HitboxEngine();
window.HITBOX_TYPES = HITBOX_TYPES;
window.vetorDoOlhar = vetorDoOlhar;
window.alvoNaVisaoDoOlhar = alvoNaVisaoDoOlhar;
window.dadosInvestidaDeSkill = dadosInvestidaDeSkill;
window.calcularRotaDash = calcularRotaDash; // Fase 3: resolução de hitbox/ação refinada (linhas/área/offset/dash, alinhamento via schema)
window.direcoesDosRaios = direcoesDosRaios; // Fase 3: RayCount canonico do ProjectileAction
window.linhaCanonica = linhaCanonica; // Fase 3: LinearAction/ProjectileAction (StopAtHit/StopAtWall)
