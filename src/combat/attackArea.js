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
 let alvoFa = Number(fa) || 0;
 // TraitorEvent (confuse.json): golpes que miram inimigos tambem miram aliados e vice-versa.
 if (typeof window !== 'undefined' && window.statusEngine && typeof window.statusEngine.aplicarTraicao === 'function') {
  alvoFa = window.statusEngine.aplicarTraicao(atacante, alvoFa);
 }
 const amigos = vivosDaFaccao(fac, atacante); // facção própria, EXCETO o próprio caster (bit 2 = outros aliados)
 const oponentes = vivosDaFaccao(fac === 'inimigo' ? 'jogador' : 'inimigo', null);
 const lista = [];
 const add = (a) => { if (a && !lista.includes(a)) lista.push(a); };
 if (alvoFa & 1) add(atacante);
 if (alvoFa & 2) for (const a of amigos) add(a);
 if (alvoFa & 4) for (const e of oponentes) add(e);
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
 // TraitorEvent: confuso tambem considera os aliados como alvo.
 const faEfetivo = (typeof window !== 'undefined' && window.statusEngine && typeof window.statusEngine.aplicarTraicao === 'function')
  ? window.statusEngine.aplicarTraicao(atacante, faNum)
  : faNum;
 const amigos = (faEfetivo & 2) ? vivosDaFaccao(fac, atacante) : [];
 const oponentes = (faEfetivo & 4) ? vivosDaFaccao(fac === 'inimigo' ? 'jogador' : 'inimigo', null) : [];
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

// Rota completa da investida do DashAction (CharAction.cs: BeginAction + GetRangeBlock).
// LIMITACAO CONSCIENTE: blockedDiagonal completo do ShotBlocked é aproximado no runtime JS.
// WideAngle: 0 Front, 1 FrontAndCorners, 2 Wide.
function calcularRotaDash(atacante, alvoPrincipal, ficha) {
 const hb = (ficha && ficha.hitbox && typeof ficha.hitbox === 'object') ? ficha.hitbox : {};
 const range = Math.max(1, Number(ficha && ficha.range) || 1);
 const wideAngle = Number(hb.wideAngle != null ? hb.wideAngle : ((ficha && ficha.wideAngle) || 0));
 const invest = {
  stopAtHit: !!(hb.stopAtHit || (ficha && ficha.stopAtHit)),
  stopAtWall: (hb.stopAtWall != null ? !!hb.stopAtWall : (ficha && ficha.stopAtWall != null ? !!ficha.stopAtWall : true)),
  lagBehindTime: Number(hb.lagBehind || (ficha && ficha.lagBehindTime) || 0),
  snapBack: !!(hb.snapBack || (ficha && ficha.snapBack)),
  wideAngle,
  blockedDiagonal: wideAngle === 0
 };
 // PMDC observado: DashAction usa GetRangeBlock(..., WideAngle==LineCoverage.Front, out modRange, out blockedOff).
 // ShotBlocked/GetRangeBlock completos não estão no fork vendorizado; aproximação conservadora.
 if (!atacante) return { alvos: [], tileFinal: { x: 0, y: 0 }, parada: null, passos: 0, tiles: [], dx: 0, dy: 0, invest };
 const dirLinha = Number(atacante.linha) | 0;
 const v = vetorDoOlhar(dirLinha);
 const dx = Number(v.dx) || 0;
 const dy = Number(v.dy) || 0;
 if (dx === 0 && dy === 0) return { alvos: [], tileFinal: { x: atacante.gridX, y: atacante.gridY }, parada: null, passos: 0, tiles: [], dx: 0, dy: 0, invest };
 const sx = atacante.gridX, sy = atacante.gridY;
 const faNum = (typeof window !== "undefined" && window.skillSchema && typeof window.skillSchema.obterTargetAlignments === "function")
  ? window.skillSchema.obterTargetAlignments(ficha)
  : Number(ficha && ficha.targetAlignments);
 const vivos = Number.isFinite(faNum) ? candidatosPorAlinhamento(atacante, faNum) : alvosVivos();
 const isChaoMapa = (x, y) => {
  if (typeof window === "undefined" || !window.dungeon || typeof window.dungeon.isChao !== "function") return true;
  return !!window.dungeon.isChao(x, y);
 };
 const alvos = [];
 const addAlvo = (a) => { if (a && !alvos.includes(a)) alvos.push(a); };
 const px = -dy, py = dx;
 let passos = 0;
 let parada = null;
 let tileContato = null;
 const tilesPercorridos = [];
 const isDiag = (dx !== 0 && dy !== 0);
 for (let i = 1; i <= range; i++) {
  const prevX = sx + dx * (i - 1);
  const prevY = sy + dy * (i - 1);
  const x = sx + dx * i;
  const y = sy + dy * i;
  if (invest.stopAtWall && !isChaoMapa(x, y)) { parada = 'wall'; break; }
  if (isDiag && invest.stopAtWall && invest.blockedDiagonal) {
   const ortA = isChaoMapa(prevX + dx, prevY);
   const ortB = isChaoMapa(prevX, prevY + dy);
   // Quina: bloqueia apenas com ambos ortogonais fechados (canto real).
    // PMDC/RE: GetRangeBlock recebe blockedDiagonal = (WideAngle == Front).
   const cornerBlocked = !ortA && !ortB;
   if (cornerBlocked) { parada = 'wall-corner'; break; }
  }
  tilesPercorridos.push({ x, y });
  const ocupante = vivos.find(e => e.gridX === x && e.gridY === y);
  if (ocupante) { addAlvo(ocupante); if (!tileContato) tileContato = { x, y }; }
  const wa = Number(invest.wideAngle) || 0;
  if (wa >= 1) {
   const laterais = (wa === 1)
     ? [[dx + px, dy + py], [dx - px, dy - py]]
     : [[px, py], [-px, -py]];
   for (const [ox, oy] of laterais) {
     const lx = x + ox, ly = y + oy;
     if (invest.stopAtWall && !isChaoMapa(lx, ly)) continue;
     if (invest.stopAtWall && isDiag && invest.blockedDiagonal) {
       const oA = isChaoMapa(x, ly);
       const oB = isChaoMapa(lx, y);
       if (!oA && !oB) continue;
     }
     const lateral = vivos.find(e => e.gridX === lx && e.gridY === ly);
     if (lateral) addAlvo(lateral);
   }
  }
  passos = i;
  if (invest.stopAtHit && ocupante) { parada = 'hit'; break; }
 }
 // Garante que o tile final do dash nunca seja ocupado (alvo/aliado/parede).
 // Cobre parada por hit/wall e também fim por range (StopAtHit=false pode terminar
 // em tile ocupado se não houver espaço para passar).
 if (passos > 0) {
  let livre = passos;
  for (; livre >= 1; livre--) {
   const tx = sx + dx * livre;
   const ty = sy + dy * livre;
   if (!isChaoMapa(tx, ty)) continue;
   const ocupanteTile = (typeof window !== 'undefined' && window.dungeon && typeof window.dungeon.obterAtorEm === 'function')
    ? window.dungeon.obterAtorEm(tx, ty, atacante)
    : vivos.find(e => e.gridX === tx && e.gridY === ty);
   if (ocupanteTile) continue;
   break;
  }
  passos = Math.max(0, livre);
 }
 const fx = sx + dx * passos, fy = sy + dy * passos;
 return {
  dx, dy, passos, alvos,
  tiles: tilesPercorridos,
  tileContato: tileContato || { x: fx, y: fy },
  tileFinal: { x: fx, y: fy },
  parada,
  lagBehindTime: invest.lagBehindTime || 0,
  snapBack: !!invest.snapBack,
  wideAngle: invest.wideAngle || 0,
  blockedDiagonal: !!invest.blockedDiagonal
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

// Normaliza RayCount/legacy para enum canonico: 0 One, 1 Three, 2 FourCross, 3 Five, 4 Eight.
function normalizarRayCount(rays) {
  const n = Number(rays);
  if (!Number.isFinite(n)) return 0;
  if (n >= 0 && n <= 4) return Math.trunc(n);
  if (n === 8) return 4;
  if (n === 5) return 3;
  if (n === 4) return 2;
  if (n === 3) return 1;
  if (n === 2) return 1; // legado ambíguo
  return 0;
}
// Direcoes (indices `linha`) de cada raio do ProjectileAction, sem repeticao.
function direcoesDosRaios(linha, rays) {
 const base = Number(linha) | 0;
 const n = normalizarRayCount(rays);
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
 const blockedDiagonal = (o.blockedDiagonal !== false); // PMDO: diagonal bloqueada por canto quando true
 const vivos = Array.isArray(o.vivos) ? o.vivos : alvosVivos();
 if (!atacante) return [];
 const v = vetorDoOlhar(dirLinha);
 const dx = Number(v.dx) || 0;
 const dy = Number(v.dy) || 0;
 if (dx === 0 && dy === 0) return [];
 const isChao = (x, y) => {
  if (typeof window === 'undefined' || !window.dungeon) return true;
  // TerrainData.BlockDiagonal canonico: projeteis atravessam water/lava/pit/grass; so wall/unbreakable bloqueiam.
  if (typeof window.dungeon.tileBloqueiaDiagonal === 'function') return !window.dungeon.tileBloqueiaDiagonal(x, y);
  if (typeof window.dungeon.isChao === 'function') return !!window.dungeon.isChao(x, y);
  return true;
 };
 const r = Math.max(0, Number(range) || 0);
 const lista = [];
 const sx = Number(atacante.gridX) || 0;
 const sy = Number(atacante.gridY) || 0;
 const isDiag = (dx !== 0 && dy !== 0);
 for (let i = 1; i <= r; i++) {
  const prevX = sx + dx * (i - 1);
  const prevY = sy + dy * (i - 1);
  const x = sx + dx * i;
  const y = sy + dy * i;
  if (isDiag && blockedDiagonal && stopAtWall) {
   const ortA = isChao(prevX + dx, prevY);
   const ortB = isChao(prevX, prevY + dy);
   if (!ortA && !ortB) break; // quina fechada: ambos ortogonais bloqueados
  }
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
    const hoA = (ficha && (ficha.hitOffset || (ficha.hitbox && ficha.hitbox.hitOffset))) || null;
    const hax = hoA ? Number(hoA.x ?? hoA.X ?? 0) : 0;
    const hay = hoA ? Number(hoA.y ?? hoA.Y ?? 0) : 0;
    const centroA = (hax !== 0 || hay !== 0) ? { x: (Number(atacante.gridX)||0) + hax, y: (Number(atacante.gridY)||0) + hay } : null;
    if (!ficha.hitTiles) {
     if (range > 1) return this._areaAoRedor(atacante, null, candidatos, range, centroA);
     if (alvoPrincipal && candidatos.includes(alvoPrincipal)) return [alvoPrincipal];
     return candidatos.slice(0, 1);
    }
    if (hitAreaA === 1) return this._areaCone(atacante, candidatos, range, centroA);
    if (hitAreaA === 2) return this._areaCross(atacante, candidatos, range, centroA);
    if (hitAreaA === 3) return this._areaSides(atacante, candidatos, range, centroA);
    return this._areaAoRedor(atacante, null, candidatos, range, centroA);
   }
 case HITBOX_TYPES.PROJECTILE:
 // ProjectileAction canonico: 1 a 8 raios a partir da direcao do ator, cada um com
 // StopAtHit/StopAtWall do dump; Boomerang percorre ida e volta (nao para no alvo).
 return this._alvosProjetil(atacante, alvoPrincipal, candidatos, range, ficha);
 case HITBOX_TYPES.THROW:
 // ThrowAction: trajetória reta até o primeiro alvo/parede, respeitando Range.
 return this._linhaArremesso(atacante, alvoPrincipal, candidatos, range, ficha);
 case HITBOX_TYPES.WAVE: {
 const hbW = (ficha && ficha.hitbox && typeof ficha.hitbox === 'object') ? ficha.hitbox : {};
 const stopAtHitW = (hbW.stopAtHit != null ? !!hbW.stopAtHit : (ficha && ficha.stopAtHit != null ? !!ficha.stopAtHit : false));
 const stopAtWallW = (hbW.stopAtWall != null ? !!hbW.stopAtWall : (ficha && ficha.stopAtWall != null ? !!ficha.stopAtWall : true));
 const wideW = !!(hbW.wide || ficha.wide || (Number(hbW.wideAngle) > 0));
 // Linger do WaveMotion é temporal no canônico; o resolver atual é estático por tiles.
 // Mantemos cobertura por tiles e propagamos linger para o pipeline de timing/FX.
 // RE WaveMotionAction: GetModifiedRange(..., false) -> blockedDiagonal false.
 const baseWave = linhaCanonica(atacante, atacante && atacante.linha, range, { vivos: candidatos, stopAtHit: stopAtHitW, stopAtWall: stopAtWallW, blockedDiagonal: false });
 if (wideW) {
  const v = vetorDoOlhar(atacante && atacante.linha);
  const px = -v.dy, py = v.dx;
  const extra = [];
  const seen = new Set(baseWave.map(a => a && (a.gridX + ',' + a.gridY)));
  for (const a of baseWave) {
   if (!a) continue;
   for (const c of candidatos) {
    if (!c || c.estaMorrendo) continue;
    const onSide = (c.gridX === a.gridX + px && c.gridY === a.gridY + py) || (c.gridX === a.gridX - px && c.gridY === a.gridY - py);
    const k = c.gridX + ',' + c.gridY;
    if (onSide && !seen.has(k)) { seen.add(k); extra.push(c); }
   }
  }
  return baseWave.concat(extra);
 }
 return baseWave;
}
 case HITBOX_TYPES.DASH: {
 // Investida física: rota à frente (1..Range) com parada/atravessia conforme dados canônicos.
 const rota = calcularRotaDash(atacante, alvoPrincipal, ficha);
 return rota.alvos.filter(a => candidatos.includes(a));
 }
 case HITBOX_TYPES.ATTACK: {
  // AttackAction canonico (AttackCoverage): 0 Front, 1 FrontAndCorners, 2 Wide, 3 Around.
  // PMDC observado: Front bloqueia por ShotBlocked; Wide adiciona DownRight/DownLeft; Around adiciona restantes.
  // FrontAndCorners existe no enum; branch explícito não foi encontrado no fork inspecionado.
  // Aproximação conservadora: front + cantos frontais, marcada como limitação.
  const hbA = (ficha && ficha.hitbox && typeof ficha.hitbox === 'object') ? ficha.hitbox : {};
  const waRaw = (hbA.wideAngle != null ? hbA.wideAngle : (ficha.wideAngle != null ? ficha.wideAngle : 0));
  const wa = Math.max(0, Math.trunc(Number(waRaw) || 0));
  const baseDir = Number(atacante.linha) | 0;
  const locs = [];
  const addLoc = (d) => { const vv = vetorDoOlhar(d); const x = atacante.gridX + vv.dx; const y = atacante.gridY + vv.dy; if(!locs.some(p=>p.x===x&&p.y===y)) locs.push({x,y,dir:d}); };
  const vFront = vetorDoOlhar(baseDir);
  const frontBlocked = (wa === 0) && this._tileEhParede(atacante.gridX + vFront.dx, atacante.gridY + vFront.dy);
  if (!frontBlocked) addLoc(baseDir);
  // AttackCoverage canonico (CharAction.cs): Front=0, FrontAndCorners=1, Wide=2, Around=3.
  // Canonico AttackAction.ReleaseHitboxes/GetPreTargets: Front bloqueia por ShotBlocked; Wide adiciona DownRight/DownLeft (cantos frontais, dir+1/dir+7); Around adiciona os 5 restantes (dir+2..dir+6).
  // FrontAndCorners existe no enum mas nao tem branch explicito neste fork; aproximacao conservadora: mesmo footprint de Wide (dir+1,dir+7). LIMITACAO: pode divergir do canônico real.
  if (wa === 1 || wa === 2) { addLoc((baseDir + 1) & 7); addLoc((baseDir + 7) & 7); }
  if (wa >= 3) { for (let i = 1; i <= 7; i++) addLoc((baseDir + i) & 7); }
   const outA = [];
   for (const p of locs) {
     for (const c of candidatos) {
       if (!c || c.estaMorrendo) continue;
       if (c.gridX === p.x && c.gridY === p.y && !outA.includes(c)) outA.push(c);
     }
   }
  return outA;
 }
  case HITBOX_TYPES.SELF:
 // SelfAction: afeta o usuário quando permitido pelo alinhamento
 return candidatos.includes(atacante) ? [atacante] : [atacante];
 case HITBOX_TYPES.OFFSET: {
   // OffsetAction canonico (OffsetArea): 0=Tile, 1=Sides, 2=Cross, 3=Area.
   // GetLanding canonico: avanca ate Range e para se tile bloqueado; HitOffset aplicado no final.
   // LIMITACAO: TileEmitter/LagBehindTime/Speed temporal ainda nao sao 1:1 no runtime JS.
   const hitAreaO = this._hitAreaCanonico(ficha);
   const hoO = (ficha && (ficha.hitOffset || (ficha.hitbox && ficha.hitbox.hitOffset))) || null;
   const hox = hoO ? Number(hoO.x ?? hoO.X ?? 0) : 0;
   const hoy = hoO ? Number(hoO.y ?? hoO.Y ?? 0) : 0;
   const v = (typeof vetorDoOlhar === 'function') ? vetorDoOlhar(atacante && atacante.linha) : { dx: 1, dy: 0 };
   // Auto-battler: se o alvo principal esta na mesma direcao dentro do Range,
   // mira no tile do alvo (evita errar alvo adjacente quando Range > distancia).
   let rangeEfetivo = range;
   if (alvoPrincipal && alvoPrincipal !== atacante) {
     const adx = (Number(alvoPrincipal.gridX) || 0) - (Number(atacante.gridX) || 0);
     const ady = (Number(alvoPrincipal.gridY) || 0) - (Number(atacante.gridY) || 0);
     const vdx = Number(v.dx) || 0;
     const vdy = Number(v.dy) || 0;
     for (let i = 1; i <= Math.max(0, Math.trunc(Number(range) || 0)); i++) {
       if (adx === vdx * i && ady === vdy * i) { rangeEfetivo = i; break; }
     }
   }
   const centro = this._offsetLanding(atacante, rangeEfetivo, v, hox, hoy);
   if (hitAreaO === 0) {
     return candidatos.filter(c => c && c.gridX === centro.x && c.gridY === centro.y);
   }
   if (hitAreaO === 1) return this._offsetSides(centro.x, centro.y, candidatos, v);
   if (hitAreaO === 2) return this._offsetCross(centro.x, centro.y, candidatos);
   if (hitAreaO === 3) return this._offsetAreaAll(centro.x, centro.y, candidatos);
   return this._areaAoRedor(atacante, null, candidatos, range, centro);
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
 _areaCone(atacante, vivos, range, centroOpcional) {
  const cx = (centroOpcional && Number.isFinite(centroOpcional.x)) ? centroOpcional.x : atacante.gridX;
  const cy = (centroOpcional && Number.isFinite(centroOpcional.y)) ? centroOpcional.y : atacante.gridY;
  const linha = Number(atacante.linha) | 0;
  const DIR8 = k => (k===0?{x:0,y:1}:k===1?{x:1,y:1}:k===2?{x:1,y:0}:k===3?{x:1,y:-1}:k===4?{x:0,y:-1}:k===5?{x:-1,y:-1}:k===6?{x:-1,y:0}:{x:-1,y:1});
  const cone1 = DIR8((linha + 1) & 7);
  const cone2 = DIR8((linha + 7) & 7);
  const ortho1 = { x: -cone2.x, y: -cone2.y };
  const ortho2 = { x: cone1.x, y: cone1.y };
  const r = Math.max(0, Number(range) || 1);
  const lista = [];
  for (let dy = -r; dy <= r; dy++) {
   for (let dx = -r; dx <= r; dx++) {
    if (!_inCircleRange(dx, dy, range * 2)) continue;
    if (dx === 0 && dy === 0) continue;
    const dot1 = dx * ortho1.x + dy * ortho1.y;
    const dot2 = dx * ortho2.x + dy * ortho2.y;
    if (dot1 > 0 || dot2 < 0) continue;
    for (const e of vivos) if (e.gridX === cx + dx && e.gridY === cy + dy) lista.push(e);
   }
  }
  return lista;
 }

 _areaCross(atacante, vivos, range, centroOpcional) {
  const cx = (centroOpcional && Number.isFinite(centroOpcional.x)) ? centroOpcional.x : atacante.gridX;
  const cy = (centroOpcional && Number.isFinite(centroOpcional.y)) ? centroOpcional.y : atacante.gridY;
  const r = Math.max(0, Number(range) || 1);
  const lista = [];
  for (let i = -r; i <= r; i++) {
   if (!_inCircleRange(i, 0, range * 2)) continue;
   for (const e of vivos) {
    if (e.gridX === cx + i && e.gridY === cy) lista.push(e);
    else if (e.gridX === cx && e.gridY === cy + i) lista.push(e);
   }
  }
  return lista;
 }

 _areaSides(atacante, vivos, range, centroOpcional) {
  const cx = (centroOpcional && Number.isFinite(centroOpcional.x)) ? centroOpcional.x : atacante.gridX;
  const cy = (centroOpcional && Number.isFinite(centroOpcional.y)) ? centroOpcional.y : atacante.gridY;
  const dir = vetorDoOlhar(atacante.linha);
  const r = Math.max(0, Number(range) || 1);
  const lista = [];
  const px = -dir.dy, py = dir.dx;
  for (let i = -r; i <= r; i++) {
   if (!_inCircleRange(i * px, i * py, range * 2)) continue;
   if (i === 0) continue;
   for (const e of vivos) {
    if (e.gridX === cx + i * px && e.gridY === cy + i * py) lista.push(e);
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

 _offsetLanding(atacante, range, dirVec, hitOffsetX, hitOffsetY) {
  const max = Math.max(0, Math.trunc(Number(range) || 0));
  const dx = Number(dirVec && dirVec.dx) || 0;
  const dy = Number(dirVec && dirVec.dy) || 0;
  let x = Number(atacante && atacante.gridX) || 0;
  let y = Number(atacante && atacante.gridY) || 0;
  const isDiag = (dx !== 0 && dy !== 0);
  for (let i = 0; i < max; i++) {
   const nx = x + dx;
   const ny = y + dy;
   // PMDC OffsetAction.GetLanding: para quando o tile alvo esta bloqueado.
   if (this._tileEhParede(nx, ny)) break;
   if (isDiag) {
     const ortA = !this._tileEhParede(x + dx, y);
     const ortB = !this._tileEhParede(x, y + dy);
     if (!ortA && !ortB) break; // quina fechada
   }
   x = nx; y = ny;
  }
  return { x: x + (Number(hitOffsetX) || 0), y: y + (Number(hitOffsetY) || 0) };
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
 const r = Math.max(0, Number(range)); // IsInSquareHitbox Full: quadrado Chebyshev (Range 2 = 5x5)
 for (let dy = -r; dy <= r; dy++) {
 for (let dx = -r; dx <= r; dx++) {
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
  const raysRaw = (hb.rays != null ? hb.rays : (ficha && ficha.rays));
  const rays = Number.isFinite(Number(raysRaw)) ? Number(raysRaw) : 0;
  const stopAtWall = (hb.stopAtWall != null ? !!hb.stopAtWall : (ficha && ficha.stopAtWall != null ? !!ficha.stopAtWall : true));
  // PMDC CircleSweepHitbox: boomerang vai até MaxDistance e volta (reverse). Para segurança no pipeline atual,
  // boomerang não para no primeiro hit; retorno é modelado como passagem reversa.
  const stopAtHit = boomerang ? false : (hb.stopAtHit != null ? !!hb.stopAtHit : (ficha && ficha.stopAtHit != null ? !!ficha.stopAtHit : true));
  const dirs = direcoesDosRaios(atacante.linha, rays);
  const lista = [];
  const seen = new Set();
  const push = (a) => { if (a && !seen.has(a)) { seen.add(a); lista.push(a); } };
  for (const d of dirs) {
   const ida = linhaCanonica(atacante, d, range, { vivos, stopAtHit, stopAtWall, blockedDiagonal: true });
   for (const a of ida) push(a);
   if (boomerang) {
    // LIMITACAO: dedupe evita double-hit no pipeline atual (aplica 1x por alvo). Canônico pode re-hit por passagem.
    for (let i = ida.length - 1; i >= 0; i--) push(ida[i]);
   }
  }
  return lista;
 }

 // Range. Devolve o alvo atingido (no máximo 1) ou lista vazia.
 _linhaArremesso(atacante, alvo, vivos, range, ficha) {
 if (!atacante) return [];
 const mesmaSQM = Boolean(alvo && alvo !== atacante && alvo.gridX === atacante.gridX && alvo.gridY === atacante.gridY);
 if (mesmaSQM) return [alvo];
 const coverageRaw = (ficha && (ficha.coverage != null ? ficha.coverage : (ficha.hitbox && ficha.hitbox.coverage != null ? ficha.hitbox.coverage : 1)));
 const coverage = Number.isFinite(Number(coverageRaw)) ? Number(coverageRaw) : 1; // 0=Single,1=Line,2=WideAngle
 const isChao = (x, y) => {
  if (typeof window === "undefined" || !window.dungeon || typeof window.dungeon.isChao !== "function") return true;
  return !!window.dungeon.isChao(x, y);
 };
 const baseDir = Number(atacante.linha) | 0;
 const vBase = vetorDoOlhar(baseDir);
 const dirs = [vBase];
 if (coverage === 2) { // WideAngle: inclui diagonais adjacentes
  dirs.push(vetorDoOlhar((baseDir + 1) & 7));
  dirs.push(vetorDoOlhar((baseDir + 7) & 7));
 }

 // PMDC ThrowAction.GetTarget: procura alvo elegivel mais proximo na area de cobertura.
 // ArcingHitbox pousa no tile; nao acerta personagens ao longo do arco.
 const buscarAlvo = () => {
  for (let i = 1; i <= range; i++) {
   for (const d of dirs) {
    const dx = Number(d.dx) || 0, dy = Number(d.dy) || 0;
    if (dx === 0 && dy === 0) continue;
    const x = atacante.gridX + dx * i;
    const y = atacante.gridY + dy * i;
    const personagem = vivos.find(e => e && e.gridX === x && e.gridY === y);
    if (personagem) return personagem;
   }
  }
  return null;
 };
 const farthestLanding = () => {
  const dx = Number(vBase.dx) || 0, dy = Number(vBase.dy) || 0;
  let lx = atacante.gridX, ly = atacante.gridY;
  for (let i = 0; i < range; i++) {
   const nx = lx + dx, ny = ly + dy;
   if (!isChao(nx, ny)) break; // TileBlocked para pouso
   lx = nx; ly = ny;
  }
  return { x: lx, y: ly };
 };

 if (coverage === 0) {
  // Single: sem busca de alvo; pousa no ponto mais distante valido.
  const land = farthestLanding();
  const p = vivos.find(e => e && e.gridX === land.x && e.gridY === land.y);
  return p ? [p] : [];
 }

 const alvoEncontrado = buscarAlvo();
 if (alvoEncontrado) return [alvoEncontrado];
 const land = farthestLanding();
 const p = vivos.find(e => e && e.gridX === land.x && e.gridY === land.y);
 return p ? [p] : [];
 }

 // Para habilidades AoE que não são lineares (área circular centrada no atacante)
 obterAreaAOE(atacante, ficha) {
 if (!atacante || !ficha || !ficha.hitTiles) return [];
 const vivos = alvosVivos();
 return this._areaAoRedor(atacante, null, vivos, Math.max(1, Number(ficha.range) || 1));
 }

 // =====================================================================
 // EXPLOSAO CANONICA (RogueEssence.Dungeon.ExplosionData)
 // LIMITACAO CONSCIENTE: flood fill por parede está aproximado; cobrir Shape/AreaLimit completo exige portagem dedicada.
 // =====================================================================
  _explosaoCanonica(ficha) {
   if (!ficha || !ficha.explosion || typeof ficha.explosion !== 'object') return null;
   const e = ficha.explosion;
   const rangeBruto = (e.range != null) ? e.range : e.Range;
   const range = Math.max(0, Math.trunc(Number(rangeBruto) || 0));
   if (!(range > 0)) return null;
   const faBruto = (e.targetAlignments != null) ? e.targetAlignments : e.TargetAlignments;
   const fa = Number(faBruto);
   const hitBruto = (e.hitTiles != null) ? e.hitTiles : e.HitTiles;
   const speedBruto = (e.speed != null) ? e.speed : e.Speed;
   const areaLimitBruto = (e.areaLimit != null) ? e.areaLimit : e.AreaLimit;
   const areaLimit = Math.max(0, Math.trunc(Number(areaLimitBruto) || 0));
   const burstOnWallBruto = (e.burstOnWall != null) ? e.burstOnWall : e.BurstOnWall;
   const burstOnWall = !!burstOnWallBruto;
   const explodeFx = (e.explodeFX && typeof e.explodeFX === 'object') ? e.explodeFX : (e.ExplodeFX && typeof e.ExplodeFX === 'object' ? e.ExplodeFX : null);
   const explodeDelay = explodeFx ? Math.max(0, Math.trunc(Number(explodeFx.delay != null ? explodeFx.delay : explodeFx.Delay) || 0)) : 0;
   return {
    range,
    speed: Math.max(0, Math.trunc(Number(speedBruto) || 0)),
    hitTiles: !!hitBruto,
    targetAlignments: Number.isFinite(fa) ? Math.trunc(fa) : 4,
    areaLimit,
    burstOnWall,
    explodeDelay
   };
  }

explodeDelayDaFicha(ficha) {
  const exp = this._explosaoCanonica(ficha);
  return exp ? (Number(exp.explodeDelay) || 0) : 0;
}

_chaoDaExplosao(x, y) {
  if (typeof window === 'undefined' || !window.dungeon) return true;
  if (typeof window.dungeon.tileBloqueiaDiagonal === 'function') return !window.dungeon.tileBloqueiaDiagonal(x, y);
  if (typeof window.dungeon.isChao === 'function') return !!window.dungeon.isChao(x, y);
  return true;
 }
 _tileEhParede(x, y) { return !this._chaoDaExplosao(x, y); }

 _normalizarTileAlignment(v) {
  if (v === true) return 2; // legado: Any
  if (v === false || v == null) return 0;
  if (typeof v === 'string') {
   const s = v.trim().toLowerCase();
   if (s === 'none' || s === '0') return 0;
   if (s === 'wall' || s === '1') return 1;
   if (s === 'any' || s === '2' || s === 'true') return 2;
   const n = Number(v);
   return Number.isFinite(n) ? Math.max(0, Math.min(2, Math.trunc(n))) : 0;
  }
  const n = Number(v);
  if (!Number.isFinite(n)) return 0;
  if (n <= 0) return 0;
  if (n >= 2) return 2;
  return 1;
 }
 _burstTilesAtivo(ficha) {
  const hb = (ficha && ficha.hitbox && typeof ficha.hitbox === 'object') ? ficha.hitbox : null;
  const v = hb && hb.burstTiles != null ? hb.burstTiles : (ficha && ficha.burstTiles != null ? ficha.burstTiles : 0);
  return this._normalizarTileAlignment(v);
 }
 _deveBurstTile(ficha, x, y, alvoNoTile) {
  const ta = this._burstTilesAtivo(ficha);
  if (ta === 0) return false;
  // TileAlignment canonico (RogueEssence.Dungeon.TileAlignment): None=0, Wall=1, Any=2.
  // StaticHitbox/CircleHitbox: IsTargeted(loc,BurstTiles) causa Burst; personagem alvo por TargetAlignments tambem causa Burst.
  // No runtime JS, mantemos burst por personagem no tile como fallback de pipeline.
  if (alvoNoTile) return true;
  if (ta === 2) return true;
  return ta === 1 ? !this._chaoDaExplosao(x, y) : false;
 }
// Tiles cobertos pela explosao a partir de um centro (inclui o proprio centro,
 // mesmo bloqueado: o PreCalculateCoverage sempre enfileira o Origin).
 _tilesDaExplosao(centro, raio) {
  const chave = (x, y) => x + ',' + y;
  const vistos = new Set();
  if (!centro) return vistos;
  const cx = Number(centro.x) | 0;
  const cy = Number(centro.y) | 0;
  const r = Math.max(0, Math.trunc(Number(raio) || 0));
  vistos.add(chave(cx, cy));
  const fila = [{ x: cx, y: cy }];
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  while (fila.length) {
   const atual = fila.shift();
   for (const d of dirs) {
    const nx = atual.x + d[0];
    const ny = atual.y + d[1];
    if (Math.max(Math.abs(nx - cx), Math.abs(ny - cy)) > r) continue;
    const k = chave(nx, ny);
    if (vistos.has(k)) continue;
    if (!this._chaoDaExplosao(nx, ny)) continue; // parede interrompe o flood fill
    vistos.add(k);
    fila.push({ x: nx, y: ny });
   }
  }
  return vistos;
 }

 // Centros: SelfAction no usuario; OffsetAction no tile deslocado; demais nos
 // tiles dos alvos atingidos pelo hitbox (sem alvo: tile a frente do usuario).
 _centrosDeExplosao(atacante, alvoPrincipal, primarios, ficha) {
  const centros = [];
  const chaves = new Set();
  const add = (x, y) => {
   const nx = Number(x);
   const ny = Number(y);
   if (!Number.isFinite(nx) || !Number.isFinite(ny)) return;
   const k = nx + ',' + ny;
   if (chaves.has(k)) return;
   chaves.add(k);
   centros.push({ x: nx, y: ny });
  };
  if (!atacante) return centros;
  const tipo = ficha && ficha.hitboxType;
  const faHb = Number(ficha && ficha.targetAlignments);
  if (tipo === HITBOX_TYPES.SELF || (faHb === 1 && !(primarios && primarios.length))) {
   add(atacante.gridX, atacante.gridY);
   return centros;
  }
  if (tipo === HITBOX_TYPES.OFFSET) {
   const range = Math.max(1, Number(ficha && ficha.range) || 1);
   const hoO = (ficha && (ficha.hitOffset || (ficha.hitbox && ficha.hitbox.hitOffset))) || null;
   const hox = hoO ? Number(hoO.x ?? hoO.X ?? 0) : 0;
   const hoy = hoO ? Number(hoO.y ?? hoO.Y ?? 0) : 0;
   let centro;
   if (alvoPrincipal) centro = { x: alvoPrincipal.gridX, y: alvoPrincipal.gridY };
   else if (hox !== 0 || hoy !== 0) centro = { x: (Number(atacante.gridX)||0) + hox, y: (Number(atacante.gridY)||0) + hoy };
   else { const v = vetorDoOlhar(atacante.linha); centro = { x: atacante.gridX + v.dx * range, y: atacante.gridY + v.dy * range }; }
   // LIMITACAO: GetLanding/bloqueio por passo canônico não portado.
   add(centro.x, centro.y);
   return centros;
  }
  for (const a of (primarios || [])) add(a && a.gridX, a && a.gridY);
  if (!centros.length && alvoPrincipal) add(alvoPrincipal.gridX, alvoPrincipal.gridY);
  if (!centros.length) {
   const v = vetorDoOlhar(atacante.linha);
   if (v.dx !== 0 || v.dy !== 0) add(atacante.gridX + v.dx, atacante.gridY + v.dy);
  }
  return centros;
 }

 // Expande a lista primaria do hitbox com todos os personagens apanhados pela
 // explosao (TargetAlignments em relacao ao usuario), sem duplicar alvos.
 // `centrosOpcionais` permite usar os tiles exatos do HitboxAction (canonico:
 // ReleaseExplosion e chamado para cada tile atingido, nao por personagem).
 centrosBurstTiles(atacante, alvoPrincipal, primarios, ficha, tilesHitbox) {
  const base = Array.isArray(primarios) ? primarios.filter(a => a && !a.estaMorrendo) : [];
  const bt = this._burstTilesAtivo(ficha);
  if (!atacante || !bt) return [];
  const centros = [];
  const seen = new Set();
  const add = (x,y) => { const k=x+','+y; if(seen.has(k)) return; seen.add(k); centros.push({x,y}); };
  for (const a of base) add(Number(a.gridX)||0, Number(a.gridY)||0);
  for (const t of (Array.isArray(tilesHitbox) ? tilesHitbox : [])) {
    const x = Number(t && (t.x != null ? t.x : t.X));
    const y = Number(t && (t.y != null ? t.y : t.Y));
    if (!Number.isInteger(x) || !Number.isInteger(y)) continue;
    const alvoNoTile = base.find(a => a && a.gridX===x && a.gridY===y) || null;
    if (this._deveBurstTile(ficha, x, y, alvoNoTile)) add(x,y);
  }
  if (!centros.length) return this._centrosDeExplosao(atacante, alvoPrincipal, base, ficha);
  return centros;
 }

 aplicarExplosao(atacante, alvoPrincipal, primarios, ficha, centrosOpcionais) {
  const base = Array.isArray(primarios) ? primarios.filter(a => a && !a.estaMorrendo) : [];
  const exp = this._explosaoCanonica(ficha);
  if (!atacante || !exp) return base;
  let centros = (Array.isArray(centrosOpcionais) && centrosOpcionais.length)
   ? centrosOpcionais
   : this._centrosDeExplosao(atacante, alvoPrincipal, base, ficha);
  const bt = this._burstTilesAtivo(ficha);
  if (bt) {
    const burstCentros = this.centrosBurstTiles(atacante, alvoPrincipal, base, ficha, centrosOpcionais);
    if (Array.isArray(burstCentros) && burstCentros.length) centros = burstCentros;
  }
  let tilesArr = [];
  const seenTiles = new Set();
  for (const c of centros) {
   for (const k of this._tilesDaExplosao(c, exp.range)) {
     if (seenTiles.has(k)) continue;
     seenTiles.add(k);
     tilesArr.push(k);
   }
  }
  // PMDO ExplosionData.AreaLimit: limita total de tiles da explosao (0 = sem limite).
  if (exp.areaLimit > 0 && tilesArr.length > exp.areaLimit) tilesArr = tilesArr.slice(0, exp.areaLimit);
  const tiles = new Set(tilesArr);
  const candidatosExp = (typeof window !== 'undefined' && window.skillSchema && typeof window.skillSchema.candidatosPorAlinhamento === 'function')
   ? window.skillSchema.candidatosPorAlinhamento(atacante, exp.targetAlignments)
   : candidatosPorAlinhamento(atacante, exp.targetAlignments);
  const atingidos = base.slice();
  for (const alvo of candidatosExp) {
   if (!alvo || alvo.estaMorrendo) continue;
   if (!tiles.has(alvo.gridX + ',' + alvo.gridY)) continue;
   if (!atingidos.includes(alvo)) atingidos.push(alvo);
  }
  // LIMITACAO: ExplosionData.BurstOnWall/TileEmitter/IntroFX/ExplodeFX timeline completa nao sao 1:1 aqui.
  return atingidos;
 }

 // Chaves "x,y" dos tiles cobertos (ON_HIT_TILES: RemoveTerrain/RemoveTrap/RemoveItem).
 tilesDaExplosao(atacante, alvoPrincipal, primarios, ficha, centrosOpcionais) {
  const exp = this._explosaoCanonica(ficha);
  if (!atacante || !exp) return [];
  const base = Array.isArray(primarios) ? primarios.filter(a => a && !a.estaMorrendo) : [];
  let centros = (Array.isArray(centrosOpcionais) && centrosOpcionais.length)
   ? centrosOpcionais
   : this._centrosDeExplosao(atacante, alvoPrincipal, base, ficha);
  const bt = this._burstTilesAtivo(ficha);
  if (bt) {
    const burstCentros = this.centrosBurstTiles(atacante, alvoPrincipal, base, ficha, centrosOpcionais);
    if (Array.isArray(burstCentros) && burstCentros.length) centros = burstCentros;
  }
  let tilesArr = [];
  const seenTiles = new Set();
  for (const c of centros) {
   for (const k of this._tilesDaExplosao(c, exp.range)) {
     if (seenTiles.has(k)) continue;
     seenTiles.add(k);
     tilesArr.push(k);
   }
  }
  if (exp.areaLimit > 0 && tilesArr.length > exp.areaLimit) tilesArr = tilesArr.slice(0, exp.areaLimit);
  return tilesArr;
 }

 // =====================================================================
 // TILES DO HITBOX (ON_HIT_TILES canonico)
 // Em PMDO cada hitbox com HitTiles=true entrega seus tiles a
 // Character.HitTile (BattleContext.ProcessHitTile), que roda a lista
 // OnHitTiles da skill no tile (RemoveItem/RemoveTrap/RemoveTerrain).
 // Aqui espelhamos a cobertura de personagens de obterAlvosAfetados,
 // devolvendo coordenadas {x,y} em vez de personagens.
 // =====================================================================
 _tilesLinha(atacante, dirLinha, range, opts) {
  const o = opts || {};
  const stopAtHit = !!o.stopAtHit;
  const stopAtWall = (o.stopAtWall !== false);
  const blockedDiagonal = (o.blockedDiagonal !== false);
  const vivos = Array.isArray(o.vivos) ? o.vivos : alvosVivos();
  const v = vetorDoOlhar(dirLinha);
  const dx = Number(v.dx) || 0;
  const dy = Number(v.dy) || 0;
  const out = [];
  if (!atacante || (dx === 0 && dy === 0)) return out;
  const r = Math.max(0, Number(range) || 0);
  const sx = Number(atacante.gridX) || 0;
  const sy = Number(atacante.gridY) || 0;
  const isDiag = (dx !== 0 && dy !== 0);
  const isChao = (x, y) => this._chaoDaExplosao(x, y);
  for (let i = 1; i <= r; i++) {
   const prevX = sx + dx * (i - 1);
   const prevY = sy + dy * (i - 1);
   const x = sx + dx * i;
   const y = sy + dy * i;
   if (isDiag && blockedDiagonal && stopAtWall) {
    const ortA = isChao(prevX + dx, prevY);
    const ortB = isChao(prevX, prevY + dy);
    if (!ortA && !ortB) break; // quina fechada
   }
   if (!isChao(x, y)) {
    if (stopAtWall) break;
    continue;
   }
   out.push({ x, y });
   const alvo = vivos.find(e => e && e.gridX === x && e.gridY === y);
   if (alvo && stopAtHit) break;
  }
  return out;
 }

 _tilesAreaFull(centro, range) {
  const out = [];
  const cx = Number(centro && centro.x) | 0;
  const cy = Number(centro && centro.y) | 0;
  const r = Math.max(0, Math.trunc(Number(range) || 0));
  for (let dy = -r; dy <= r; dy++) {
   for (let dx = -r; dx <= r; dx++) {
    if (!_inCircleRange(dx, dy, range * 2)) continue;
    out.push({ x: cx + dx, y: cy + dy });
   }
  }
  return out;
 }

 tilesDoHitbox(atacante, alvoPrincipal, ficha) {
  if (!atacante || !ficha) return [];
  const range = Math.max(1, Number(ficha.range) || 1);
  const tipo = ficha.hitboxType || HITBOX_TYPES.ATTACK;
  const vivos = alvosVivos();
  const v = vetorDoOlhar(atacante.linha);
  const dirStep = (passos) => ({ x: atacante.gridX + (Number(v.dx) || 0) * passos, y: atacante.gridY + (Number(v.dy) || 0) * passos });

  switch (tipo) {
   case HITBOX_TYPES.AREA: {
    const hitAreaA = this._hitAreaCanonico(ficha);
    const hoA = (ficha && (ficha.hitOffset || (ficha.hitbox && ficha.hitbox.hitOffset))) || null;
    const hax = hoA ? Number(hoA.x ?? hoA.X ?? 0) : 0;
    const hay = hoA ? Number(hoA.y ?? hoA.Y ?? 0) : 0;
    const centro = (hax !== 0 || hay !== 0) ? { x: (Number(atacante.gridX)||0) + hax, y: (Number(atacante.gridY)||0) + hay } : { x: atacante.gridX, y: atacante.gridY };
    if (hitAreaA === 1) {
     const r = Math.max(0, Number(range) || 1);
     const DIR8 = k => (k===0?{x:0,y:1}:k===1?{x:1,y:1}:k===2?{x:1,y:0}:k===3?{x:1,y:-1}:k===4?{x:0,y:-1}:k===5?{x:-1,y:-1}:k===6?{x:-1,y:0}:{x:-1,y:1});
     const cone1 = DIR8((Number(atacante.linha) + 1) & 7);
     const cone2 = DIR8((Number(atacante.linha) + 7) & 7);
     const ortho1 = { x: -cone2.x, y: -cone2.y };
     const ortho2 = { x: cone1.x, y: cone1.y };
     const out = [];
     for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      if (!_inCircleRange(dx, dy, range * 2)) continue;
      if (dx === 0 && dy === 0) continue;
      const dot1 = dx * ortho1.x + dy * ortho1.y;
      const dot2 = dx * ortho2.x + dy * ortho2.y;
      if (dot1 > 0 || dot2 < 0) continue;
      out.push({ x: centro.x + dx, y: centro.y + dy });
     }
     return out;
    }
    if (hitAreaA === 2) {
     const out = [];
     const r = Math.max(0, Number(range) || 1);
     for (let i = -r; i <= r; i++) {
      if (!_inCircleRange(i, 0, range * 2)) continue;
      out.push({ x: centro.x + i, y: centro.y });
      if (i !== 0) out.push({ x: centro.x, y: centro.y + i });
     }
     return out;
    }
    if (hitAreaA === 3) {
     const out = [];
     const r = Math.max(0, Number(range) || 1);
     const px = -v.dy, py = v.dx;
     for (let i = -r; i <= r; i++) {
      if (i === 0) continue;
      if (!_inCircleRange(i * px, i * py, range * 2)) continue;
      out.push({ x: centro.x + i * px, y: centro.y + i * py });
     }
     return out;
    }
    return this._tilesAreaFull(centro, range);
   }
   case HITBOX_TYPES.PROJECTILE: {
    const hb = (ficha && ficha.hitbox && typeof ficha.hitbox === 'object') ? ficha.hitbox : {};
    const boomerang = !!hb.boomerang || !!(ficha && ficha.boomerang);
    const rays = Number.isFinite(Number(hb.rays)) ? Number(hb.rays) : (Number.isFinite(Number(ficha && ficha.rays)) ? Number(ficha.rays) : 0);
    const stopAtHit = boomerang ? false : (hb.stopAtHit == null ? true : !!hb.stopAtHit);
    const stopAtWall = hb.stopAtWall == null ? true : !!hb.stopAtWall;
    const out = [];
    const vistos = new Set();
    for (const d of direcoesDosRaios(atacante.linha, rays)) {
     for (const t of this._tilesLinha(atacante, d, range, { vivos, stopAtHit, stopAtWall, blockedDiagonal: true })) {
      const k = t.x + ',' + t.y;
      if (vistos.has(k)) continue;
      vistos.add(k);
      out.push(t);
     }
    }
    return out;
   }
   case HITBOX_TYPES.WAVE: {
    const hbW = (ficha && ficha.hitbox && typeof ficha.hitbox === 'object') ? ficha.hitbox : {};
    const stopAtHitW = (hbW.stopAtHit != null ? !!hbW.stopAtHit : (ficha && ficha.stopAtHit != null ? !!ficha.stopAtHit : false));
    const stopAtWallW = (hbW.stopAtWall != null ? !!hbW.stopAtWall : (ficha && ficha.stopAtWall != null ? !!ficha.stopAtWall : true));
    const wideW = !!(hbW.wide || ficha.wide || (Number(hbW.wideAngle) > 0));
    const base = this._tilesLinha(atacante, atacante.linha, range, { vivos, stopAtHit: stopAtHitW, stopAtWall: stopAtWallW });
    if (!wideW) return base;
    const px = -v.dy, py = v.dx;
    const extra = [];
    for (const t of base) { extra.push({x:t.x+px,y:t.y+py}); extra.push({x:t.x-px,y:t.y-py}); }
    return base.concat(extra);
   }
   case HITBOX_TYPES.DASH: {
    const invest = dadosInvestidaDeSkill((ficha && ficha.id != null) ? Number(ficha.id) : 0);
    const resposta = this._tilesLinha(atacante, atacante.linha, range, { vivos, stopAtHit: !!invest.stopAtHit, stopAtWall: !!invest.stopAtWall });
    if (invest.wideAngle >= 1) {
     const px = -v.dy, py = v.dx;
     const extra = [];
     for (const t of resposta) {
      extra.push({ x: t.x + px, y: t.y + py });
      extra.push({ x: t.x - px, y: t.y - py });
     }
     return resposta.concat(extra);
    }
    return resposta;
   }
   case HITBOX_TYPES.THROW: {
    const mesmaSQM = Boolean(alvoPrincipal && alvoPrincipal !== atacante && alvoPrincipal.gridX === atacante.gridX && alvoPrincipal.gridY === atacante.gridY);
    if (mesmaSQM) return [{ x: atacante.gridX, y: atacante.gridY }];
    const coverageRaw = (ficha && (ficha.coverage != null ? ficha.coverage : (ficha.hitbox && ficha.hitbox.coverage != null ? ficha.hitbox.coverage : 1)));
    const coverage = Number.isFinite(Number(coverageRaw)) ? Number(coverageRaw) : 1;
    if (coverage === 0) {
     if (alvoPrincipal) {
      const dist = Math.max(Math.abs(alvoPrincipal.gridX - atacante.gridX), Math.abs(alvoPrincipal.gridY - atacante.gridY));
      if (dist <= range) return [{ x: alvoPrincipal.gridX, y: alvoPrincipal.gridY }];
     }
     return [];
    }
    const dirs = [v];
    if (coverage === 2) { const l=(Number(atacante.linha)+1)&7; const r2=(Number(atacante.linha)+7)&7; dirs.push(vetorDoOlhar(l), vetorDoOlhar(r2)); }
    for (const d of dirs) {
     const out = [];
     const dx = Number(d.dx) || 0, dy = Number(d.dy) || 0;
     if (dx === 0 && dy === 0) continue;
     for (let i = 1; i <= range; i++) {
      const x = atacante.gridX + dx * i;
      const y = atacante.gridY + dy * i;
      if (!this._chaoDaExplosao(x, y)) break;
      out.push({ x, y });
      const personagem = vivos.find(e => e.gridX === x && e.gridY === y);
      if (personagem) break;
     }
     if (out.length) return out;
    }
    return [];
   }
   case HITBOX_TYPES.SELF:
    return [{ x: atacante.gridX, y: atacante.gridY }];
   case HITBOX_TYPES.OFFSET: {
    const hitAreaO = this._hitAreaCanonico(ficha);
    const hoO = (ficha && (ficha.hitOffset || (ficha.hitbox && ficha.hitbox.hitOffset))) || null;
    const hox = hoO ? Number(hoO.x ?? hoO.X ?? 0) : 0;
    const hoy = hoO ? Number(hoO.y ?? hoO.Y ?? 0) : 0;
    let centro = alvoPrincipal
     ? { x: alvoPrincipal.gridX, y: alvoPrincipal.gridY }
     : ((hox !== 0 || hoy !== 0)
       ? { x: (Number(atacante.gridX)||0) + hox, y: (Number(atacante.gridY)||0) + hoy }
       : dirStep(Math.max(1, range)));
    if (hitAreaO === 1) {
     const px = -v.dy, py = v.dx;
     return [centro, { x: centro.x + px, y: centro.y + py }, { x: centro.x - px, y: centro.y - py }];
    }
    if (hitAreaO === 2) {
     return [centro, { x: centro.x, y: centro.y + 1 }, { x: centro.x + 1, y: centro.y }, { x: centro.x, y: centro.y - 1 }, { x: centro.x - 1, y: centro.y }];
    }
    if (hitAreaO === 3) return this._tilesAreaFull(centro, 1);
    return [centro];
   }
   case HITBOX_TYPES.ATTACK: {
    if (alvoPrincipal && (alvoPrincipal.gridX !== atacante.gridX || alvoPrincipal.gridY !== atacante.gridY)) {
     if (range <= 1) return [{ x: alvoPrincipal.gridX, y: alvoPrincipal.gridY }];
     return this._tilesLinha(atacante, atacante.linha, range, { vivos, stopAtHit: false, stopAtWall: true });
    }
    if (range > 1 && ficha.hitTiles) {
     return this._tilesLinha(atacante, atacante.linha, range, { vivos, stopAtHit: false, stopAtWall: true });
    }
    const passo = dirStep(Math.min(range, 1));
    return [passo];
   }
   default: {
    if (alvoPrincipal) return [{ x: alvoPrincipal.gridX, y: alvoPrincipal.gridY }];
    return [dirStep(Math.min(range, 1))];
   }
  }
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
