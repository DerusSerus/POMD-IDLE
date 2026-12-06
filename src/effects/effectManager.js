// --- EFFECT MANAGER (VFX) — POMD IDLE / EMISSÃO INFUSED DO PMDO ---
// Carrega a tabela skills_emitter_fx (data/skills_emitter_fx.json, gerada por tools/export_emitter_fx.js)
// e reproduz os mesmos "passos" do motor PMDO: PreActions → Stream → Explosion → HitFX.
// Desenha sobre a camada 4.5 (entre itens no chão e atores).
// Falhas → no-op silencioso + console.warn; nunca quebra o jogo.

// DIR8: cone front direcionado ao ator (atacante.linha)
// HitArea=1 => Cone: {dir-1, dir, dir+1}
// HitArea=2 => Cross: {dir, dir+2, dir+4, dir+6}
// HitArea=3 => Sides: perpendicular ao olhar (dir+1, dir+7)
function _coneIndicesFor(areaLimit, linha) {
 const d = Number(linha) | 0;
 if (areaLimit === 1) return [(d + 7) & 7, d, (d + 1) & 7];
 if (areaLimit === 2) return [d, (d + 2) & 7, (d + 4) & 7, (d + 6) & 7];
 if (areaLimit === 3) return [(d + 1) & 7, (d + 7) & 7];
 return null; // Full ou desconhecido: 360
}

function _inCircleRange(dx, dy, range) {
 return dx * dx + dy * dy <= range * range;
}

// Tiles canonicos de toda a area (IsInSquareHitbox, HitArea 0=Full, 1=Cone, 2=Cross, 3=Sides)
// Retorna a lista de tiles afetados em coordenadas de grid (gx, gy).
function _tilesDaArea(cx, cy, range, hitArea, dir) {
 const vRaw = (typeof window !== 'undefined' && typeof window.vetorDoOlhar === 'function') ? window.vetorDoOlhar(dir) : { x: 0, y: 1 };
 const v = { x: Number(vRaw.x != null ? vRaw.x : vRaw.dx) || 0, y: Number(vRaw.y != null ? vRaw.y : vRaw.dy) || 0 };
 const perp = { x: -v.y, y: v.x };
 const ha = Number(hitArea);
 const r = Math.max(0, Number(range) || 1);
 const tiles = [];
 if (ha === 1) { // Cone canonico: linhas a frente, largura 2t+1 por profundidade t = 1..r
  for (let t = 1; t <= r; t++) for (let i = -t; i <= t; i++) tiles.push({ gx: cx + v.x * t + perp.x * i, gy: cy + v.y * t + perp.y * i });
  return tiles;
 }
 if (ha === 2) { // Cross canonico: eixos cardinais a partir do caster
  for (let i = 1; i <= r; i++) {
   tiles.push({ gx: cx + v.x * i, gy: cy + v.y * i });
   tiles.push({ gx: cx - v.x * i, gy: cy - v.y * i });
   tiles.push({ gx: cx + perp.x * i, gy: cy + perp.y * i });
   tiles.push({ gx: cx - perp.x * i, gy: cy - perp.y * i });
  }
  return tiles;
 }
 if (ha === 3) { // Sides: laterais perpendiculares ao olhar
  for (let i = 1; i <= r; i++) {
   tiles.push({ gx: cx + perp.x * i, gy: cy + perp.y * i });
   tiles.push({ gx: cx - perp.x * i, gy: cy - perp.y * i });
  }
  return tiles;
 }
 // Full canonico: quadrado +/-r com circulo de range*2 (IsInSquareHitbox AreaLimit.Full)
 for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
  if (!_inCircleRange(dx, dy, r * 2)) continue;
  tiles.push({ gx: cx + dx, gy: cy + dy });
 }
 return tiles;
}

// HitArea do dump (IsInSquareHitbox): 1=Cone frontal, 2=Cross, 3=Sides
function _tilesNoCone(dx, dy, areaLimit, dirIdx) {
 const d = Number(dirIdx) & 7;
 if (dx === 0 && dy === 0) return false; // cone nao inclui o tile do caster (comeca na frente)
 if (areaLimit === 1) {
  const DIR8 = k => (k===0?{x:0,y:1}:k===1?{x:1,y:1}:k===2?{x:1,y:0}:k===3?{x:1,y:-1}:k===4?{x:0,y:-1}:k===5?{x:-1,y:-1}:k===6?{x:-1,y:0}:{x:-1,y:1});
  const c1 = DIR8((d + 1) & 7), c2 = DIR8((d + 7) & 7);
  const o1 = { x: -c2.x, y: -c2.y }, o2 = { x: c1.x, y: c1.y };
  const dot1 = dx * o1.x + dy * o1.y;
  const dot2 = dx * o2.x + dy * o2.y;
  return (dot1 <= 0 && dot2 >= 0);
 }
 if (areaLimit === 2) return (dx === 0 || dy === 0);
 if (areaLimit === 3) {
  if (d === 0 || d === 4) return dy === 0;
  if (d === 2 || d === 6) return dx === 0;
  if (d === 1 || d === 5) return dx === dy;
  return dx === -dy;
 }
 return true;
}

class EffectManager {
    constructor() {
        this._fx = [];
        // ScreenMovement canônico (PMDO): MaxShake + MaxShakeTime (ticks a 60fps)
        this._shake = null;
        this._tick = this._tick || 0;            // efeitos ativos { nome, img, x, y, frame, frameTick, alpha, lifetime, g, move?, origin }
        this._beamFx = [];        // colunas de luz (.beam): Head no SQM do alvo, Body repetido para cima
        this._overlayFx = [];     // overlays de tela inteira (Canônico PMDO: FiniteOverlayEmitter — ex.: Leaf Storm, Blizzard)
        this._arremessos = [];    // projéteis em arco parabólico (ThrowAction / arremesso de itens)
        this._timeline = [];      // eventos agendados { tick, fn }
        this._tick = 0;
        this._imgCache = new Map();
        this._imgItensCache = new Map();
        this._manifestCache = null;
        this._skillsEmitterFx = null;
        this._skillsEmitterFxPromise = null;
        this._skillsFx = null;
        this._skillsFxPromise = null;
        // Item 4: registro generico de emitters por $type/tipo + fallback seguro.
        this._emitterHandlers = new Map();
        this._emitterTiposAvisados = new Set();
        // SwingSwitchEmitter (RogueEssence): dois arcos parabólicos (ida e volta).
        this.registrarEmitterHandler('SwingSwitchEmitter', (em, positions, baseDelay) => this._dispararSwingSwitchEmitter(em, positions, baseDelay));
        window.effectManager = this;
        this.carregarSkillsFx();
        this.carregarSkillsEmitterFx();
        this.carregarBeams();
    }

    // Carrega a tabela de beams (.beam) — não usada no render, só geometria (Head/Body/Tail)
    carregarBeams() {
        if (this._beamsPromise) return this._beamsPromise;
        if (typeof window !== "undefined" && window.BEAMS_FX && typeof window.BEAMS_FX === 'object') {
            this._beamsPromise = Promise.resolve(window.BEAMS_FX);
            return this._beamsPromise;
        }
        this._beamsPromise = fetch('data/beams.json')
            .then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
            .catch(e => { console.warn('[EFFECT] beams.json indisponível', e); {}; return {}; });
        return this._beamsPromise;
    }

    // Carregamento assíncrono legada (skills_fx.json — particles[])
    carregarSkillsFx() {
        if (this._skillsFxPromise) return this._skillsFxPromise;
        if (typeof window !== "undefined" && window.SKILLS_FX && typeof window.SKILLS_FX === 'object') {
            this._skillsFx = window.SKILLS_FX;
            this._skillsFxPromise = Promise.resolve(this._skillsFx);
            return this._skillsFxPromise;
        }
        this._skillsFxPromise = fetch('data/skills_fx.json')
            .then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
            .then(j => { this._skillsFx = j || {}; return this._skillsFx; })
            .catch(e => { console.warn('[EFFECT] skills_fx indisponível', e); this._skillsFx = {}; return this._skillsFx; });
        return this._skillsFxPromise;
    }

    // Carregamento da tabela rica de emitters (opcional; usada pelo motor principal)
    carregarSkillsEmitterFx() {
        if (this._skillsEmitterFxPromise) return this._skillsEmitterFxPromise;
        if (typeof window !== "undefined" && window.SKILLS_EMITTER_FX && typeof window.SKILLS_EMITTER_FX === 'object') {
            this._skillsEmitterFx = window.SKILLS_EMITTER_FX;
            this._skillsEmitterFxPromise = Promise.resolve(this._skillsEmitterFx);
            return this._skillsEmitterFxPromise;
        }
        this._skillsEmitterFxPromise = fetch('data/skills_emitter_fx.json')
            .then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
            .then(j => { this._skillsEmitterFx = j || {}; return this._skillsEmitterFx; })
            .catch(e => { console.warn('[EFFECT] skills_emitter_fx indisponível', e); this._skillsEmitterFx = {}; return this._skillsEmitterFx; });
        return this._skillsEmitterFxPromise;
    }

    _manifest() {
        if (!this._manifestCache) {
            this._manifestCache = (window.PARTICLES_MANIFEST && typeof window.PARTICLES_MANIFEST === 'object') ? window.PARTICLES_MANIFEST : {};
        }
        return this._manifestCache;
    }

    _obterImg(nome) {
        if (!nome) return null;
        if (this._imgCache.has(nome)) return this._imgCache.get(nome);
        const img = new Image();
        img.src = 'assets/particle/' + (nome.endsWith('.png') ? nome : (nome + '.png'));
        this._imgCache.set(nome, img);
        return img;
    }

    // Sprite de item (assets/itens/*.png) — folha 16x16, mesmo desenho do item no chão.
    // Fica separado do cache de partículas para o arremesso de item não colidir com
    // uma partícula de mesmo nome.
    _obterImgItem(nome) {
        if (!nome) return null;
        if (this._imgItensCache.has(nome)) return this._imgItensCache.get(nome);
        const img = new Image();
        img.src = 'assets/itens/' + (nome.endsWith('.png') ? nome : (nome + '.png'));
        this._imgItensCache.set(nome, img);
        return img;
    }

    // Normaliza um ponto de arremesso: aceita { x, y } em pixels ou uma entidade
    // com pixelX/pixelY (usa o centro do frame) ou gridX/gridY (centro do SQM).
    _pontoArremesso(p) {
        if (!p) return { x: 12, y: 12 };
        if (Number.isFinite(p.x) && Number.isFinite(p.y)) return { x: p.x, y: p.y };
        if (Number.isFinite(p.pixelX) && Number.isFinite(p.pixelY)) return { x: p.pixelX + 12, y: p.pixelY + 12 };
        if (Number.isFinite(p.gridX) && Number.isFinite(p.gridY)) return { x: p.gridX * 24 + 12, y: p.gridY * 24 + 12 };
        return { x: 12, y: 12 };
    }

    // Ticks de voo do arremesso parabólico: distância em pixels / 3, com piso de 14.
    // Usado para sincronizar o dano/HitFX do ThrowAction com a aterrissagem.
    ticksDeArremesso(origem, destino) {
        const a = this._pontoArremesso(origem);
        const b = this._pontoArremesso(destino);
        const distancia = Math.hypot(b.x - a.x, b.y - a.y);
        return Math.max(14, Math.floor(distancia / 3));
    }

    // Arremesso canônico em arco parabólico (ThrowAction / arremesso de item).
    // Interpola a posição a cada tick, aplica a altura do arco e a rotação, e
    // chama `onLanding` exatamente no instante em que atinge o destino.
    dispararArremesso(origem, destino, opcoes = {}) {
        try {
            const a = this._pontoArremesso(origem);
            const b = this._pontoArremesso(destino);
            const distancia = Math.hypot(b.x - a.x, b.y - a.y);
            const totalTicks = Math.max(14, Math.floor(distancia / 3));
            const animIndex = (typeof opcoes.animIndex === 'string' && opcoes.animIndex.trim()) ? opcoes.animIndex.trim() : null;
            const spriteItem = (typeof opcoes.spriteItem === 'string' && opcoes.spriteItem.trim()) ? opcoes.spriteItem.trim() : null;
            // Sem partícula e sem sprite de item não há o que desenhar: no-op seguro.
            if (!animIndex && !spriteItem) return null;
            const img = spriteItem ? this._obterImgItem(spriteItem) : this._obterImg(animIndex);
            if (!img) return null;
            const arremesso = {
                animIndex,
                spriteItem,
                img: spriteItem ? null : img,
                itemImg: spriteItem ? img : null,
                g: animIndex ? this._geom(animIndex) : null,
                origemX: a.x,
                origemY: a.y,
                destinoX: b.x,
                destinoY: b.y,
                x: a.x,
                y: a.y,
                arcHeight: Number.isFinite(Number(opcoes.arcHeight)) ? Math.max(0, Number(opcoes.arcHeight)) : 32,
                girar: opcoes.girar !== false,
                angulo: 0,
                tick: 0,
                totalTicks,
                frame: 0,
                frameTick: 0,
                frameTime: Math.max(1, (opcoes.frameTime != null ? Number(opcoes.frameTime) : 2) | 0),
                alpha: (opcoes.alpha != null ? Math.max(0, Math.min(255, Number(opcoes.alpha))) / 255 : 1),
                onLanding: (typeof opcoes.onLanding === 'function') ? opcoes.onLanding : null,
                aterrissou: false
            };
            this._arremessos.push(arremesso);
            return arremesso;
        } catch (e) {
            console.warn('[EFFECT] dispararArremesso falhou:', e);
            return null;
        }
    }

    _atualizarArremessos() {
        if (!this._arremessos.length) return;
        const vivos = [];
        for (const a of this._arremessos) {
            if (a.tick < a.totalTicks) a.tick++;
            const p = Math.min(1, a.tick / a.totalTicks);
            a.x = a.origemX + (a.destinoX - a.origemX) * p;
            const yBase = a.origemY + (a.destinoY - a.origemY) * p;
            // Arco parabólico: sobe até arcHeight no meio do voo e volta ao chão no destino.
            a.y = yBase - 4 * a.arcHeight * p * (1 - p);
            a.angulo = a.girar ? (p * Math.PI * 4) : 0;
            // A partícula anima durante o voo; o sprite de item fica estático (só gira).
            if (a.g && (a.g.layout === 'strip' || a.g.layout === 'grid')) {
                a.frameTick++;
                if (a.frameTick >= a.frameTime) {
                    a.frameTick = 0;
                    a.frame = (a.frame + 1) % Math.max(1, Number(a.g.frames) || 1);
                }
            }
            if (p >= 1) {
                if (!a.aterrissou) {
                    a.aterrissou = true;
                    if (a.onLanding) {
                        try { a.onLanding({ x: a.destinoX, y: a.destinoY }); }
                        catch (e) { console.warn('[EFFECT] onLanding do arremesso falhou:', e); }
                    }
                }
                continue; // o projétil some no instante do impacto
            }
            vivos.push(a);
        }
        this._arremessos = vivos;
    }

    _desenharArremessos(ctx) {
        if (!this._arremessos.length) return;
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        for (const a of this._arremessos) {
            const img = a.itemImg || a.img;
            if (!img || !img.complete || img.naturalWidth === 0) continue;
            ctx.save();
            ctx.globalAlpha = a.alpha;
            ctx.translate(Math.round(a.x), Math.round(a.y));
            if (a.girar) ctx.rotate(a.angulo);
            if (a.spriteItem) {
                // Sprite de item 16x16 centralizado no ponto do arco.
                ctx.drawImage(img, 0, 0, 16, 16, -8, -8, 16, 16);
            } else {
                const g = a.g || this._geom(a.animIndex);
                const fw = (g.frameW || img.naturalWidth) | 0;
                const fh = (g.frameH || img.naturalHeight) | 0;
                let sx = 0, sy = 0;
                if (g.layout === 'strip') {
                    sx = (a.frame | 0) * fw;
                } else if (g.layout === 'grid') {
                    const rec = this._recorteDir(a, g, img);
                    sx = rec.sx;
                    sy = rec.sy;
                    if (rec.flip) ctx.scale(-1, 1);
                }
                ctx.drawImage(img, sx, sy, fw, fh, -fw / 2, -fh / 2, fw, fh);
            }
            ctx.restore();
        }
        ctx.restore();
    }

    _geom(nome) {
        const m = this._manifest()[nome];
        if (m) return m;
        const img = this._obterImg(nome);
        return { w: (img && img.naturalWidth) || 64, h: (img && img.naturalHeight) || 64, frameW: 64, frameH: 64, frames: 1, layout: 'single' };
    }

    // Recorte de célula + flip conforme o DrawDir do RogueEssence (Content/DirSheet.cs).
    // Dir5: linha = floor(frame / cols) * 5 + index (index = dir; dirs > Dir8.Up espelham com flip)
    // Dir8: linha = floor(frame / cols) * 8 + dir
    // Dir2: linha = floor(frame / cols) * 2 + (dir % 2)
    // Flip: mantém a linha 0 e espelha se dir >= 4. None/Dir1: sem flip.
    _recorteDir(fx, g, img) {
        const fw = (g.frameW || img.naturalWidth || 32) | 0;
        const fh = (g.frameH || img.naturalHeight || 32) | 0;
        const cols = Math.max(1, (g.cols | 0) || Math.floor(((g.w || img.naturalWidth || fw) / fw)) || 1);
        const frame = fx.frame | 0;
        let row = Math.floor(frame / cols);
        let col = frame % cols;
        let flip = false;
        const dirs = g.dirs | 0;
        const dir = (fx.dir != null ? fx.dir : 2) | 0;
        if (dirs === 3) { // Dir5
            let index = dir;
            if (index > 4) { index = 8 - index; flip = true; }
            row = Math.floor(frame / cols) * 5 + index;
        } else if (dirs === 4) { // Dir8
            // Folha Dir8 no PMDO está em ordem PMDO (Down,DownLeft,Left,UpLeft,Up,UpRight,Right,DownRight).
            // fx.dir está em PA (0=Down,1=SE,2=Right,3=NE,4=Up,5=NW,6=Left,7=SW).
            const pmdoDir = this._dirPaPmdo(dir);
            const dirEfetivo = g.mirrorDirH ? ((8 - pmdoDir) % 8) : pmdoDir;
            row = Math.floor(frame / cols) * 8 + dirEfetivo;
        } else if (dirs === 2) { // Dir2
            row = Math.floor(frame / cols) * 2 + (Math.abs(dir) % 2);
        } else if (dirs === 5) { // Flip
            if (dir >= 4) flip = true;
        }
        return { sx: col * fw, sy: row * fh, fw, fh, flip };
    }

    // Toca SFX via AudioManager, com checar silencioso
    _tocarSfx(nome) {
        if (!nome || nome === '-') return;
        if (window.audio && typeof window.audio.tocarSFX === 'function') {
            try { window.audio.tocarSFX(nome); } catch (e) { /* no-op */ }
        }
    }

    _agendar(delayTicks, fn) {
        this._timeline.push({ tick: this._tick + (delayTicks | 0), fn });
    }

    // Disparar um emitter (string OU objeto) numa posição (cx, cy)
    // Se mover move={sx, sy, tx, ty, totalTicks}, a posição interpola entre duas.
    _dispararEmitter(em, pos, opts = {}) {
        if (!em) return null;
        const nome = typeof em === 'string' ? em : em.animIndex;
        if (!nome) return null;

        const img = this._obterImg(nome);
        if (!img) return null;

        const baseCfg = (typeof em === 'object') ? em : { animIndex: em, animType: 'StaticAnim', frameTime: 2, alpha: 255, layer: 2 };
        const cfg = { ...baseCfg };
        const g = this._geom(nome);
        const x0 = (pos && pos.x) || 0, y0 = (pos && pos.y) || 0;

        // AnimDir do dump (quando != -1) = direcao absoluta da particle;
        // -1/indefinido = herda a direcao do ator/golpe.
        // Regra do dono do jogo (2026-11-18): particle MoveTo que DESCE
        // (heightEnd < heightStart) usa sempre a direcao Down (0), como se o
        // caster estivesse olhando para baixo. O PMDO herda user.CharDir no
        // ExplodeFX (ExplosionData.cs: SetupEmit(tile, user.MapLoc, user.CharDir)),
        // o que girava a sprite da queda (Healing_Wish_Projectile, Print_Foot,
        // Hammer_Arm_Fist, Crush_Grip_Hand etc.). A sprite representa um objeto
        // caindo de cima para baixo, entao a pose frontal e a unica coerente.
        const animDirCfg = (baseCfg.animDir != null) ? Number(baseCfg.animDir) : -1;
        const moveToDescendo = (baseCfg.emitterType === 'MoveTo')
            && Number.isFinite(Number(baseCfg.heightStart))
            && Number.isFinite(Number(baseCfg.heightEnd))
            && Number(baseCfg.heightEnd) < Number(baseCfg.heightStart);
        let dirEfetiva;
        if (moveToDescendo && animDirCfg === -1) dirEfetiva = 0;
        else if (animDirCfg !== -1) dirEfetiva = animDirCfg;
        else dirEfetiva = (pos && pos.dir != null) ? (pos.dir | 0) : 2;

        const entry = {
            nome, img, x: x0, y: y0,
            baseX: x0, baseY: y0,
            dir: dirEfetiva,
            frame: 0, frameTick: 0,
            alpha: (cfg.alpha != null ? cfg.alpha / 255 : 1),
            move: opts.move || null,
            moveTick: 0,
            moveTicks: opts.moveTicks || 0,
            lifetime: 0,
            // Vida exata em ticks (ParticleAnim canonica do PMDO: CreateParticle(totalTime,...));
            // quando > 0, a particula vive ate lifetime >= lifeTicks (em vez de frames*frameTime*cycles)
            lifeTicks: Math.max(0, Math.floor(Number(opts.lifeTicks) || 0)),
            // ParticleAnim canonico do dump (Anims[].Frame(anim)): FrameTime/StartFrame/EndFrame/AnimDir/AnimFlip/FrameOffset/Cycles
            startFrame: Number.isFinite(Number(baseCfg.startFrame)) ? Number(baseCfg.startFrame) : -1,
            endFrame: Number.isFinite(Number(baseCfg.endFrame)) ? Number(baseCfg.endFrame) : -1,
            animFlip: Number(baseCfg.animFlip) || 0,
            frameOffset: Number(baseCfg.frameOffset) || 0,
            delayFrames: Math.max(0, Math.floor(opts.delay || 0)),
            // Arco parabolico (FountainEmitter.cs: velocity/acceleration): aproxima a curva
            // vertical com altura = 4*hMax*t*(1-t), t = progresso do voo.
            arco: opts.arco || null,
            g, cfg,
            gen: opts.gen || 0
        };

        // MoveToEmitter canônico: deslocamento/altura ao longo do tempo
        if (baseCfg.emitterType === 'MoveTo') {
            const ls = Math.max(0, Number(baseCfg.lingerStart) || 0);
            const mt = Math.max(0, Number(baseCfg.moveTime) || 0);
            const le = Math.max(0, Number(baseCfg.lingerEnd) || 0);
            const total = Math.max(1, ls + mt + le);
            entry.heightMove = {
                hStart: Number(baseCfg.heightStart) || 0,
                hEnd: Number(baseCfg.heightEnd) || 0,
                oxStart: (baseCfg.offsetStart && Number(baseCfg.offsetStart.x)) || 0,
                oyStart: (baseCfg.offsetStart && Number(baseCfg.offsetStart.y)) || 0,
                oxEnd: (baseCfg.offsetEnd && Number(baseCfg.offsetEnd.x)) || 0,
                oyEnd: (baseCfg.offsetEnd && Number(baseCfg.offsetEnd.y)) || 0,
                lingerStart: ls,
                moveTime: mt,
                lingerEnd: le,
                totalTicks: total
            };
            entry.moveTicks = Math.max(entry.moveTicks, total);
            // posição inicial
            entry.x = x0 + entry.heightMove.oxStart;
            entry.y = y0 + entry.heightMove.oyStart;
            // altura base do emitter (0 nos MoveTo); o trajeto (heightMove) e somado por cima no loop
            entry.cfg._baseLocHeight = Number(baseCfg.locHeight) || 0;
            entry.cfg.locHeight = entry.cfg._baseLocHeight + entry.heightMove.hStart;
        }

        const sf0 = Number.isFinite(Number(entry.cfg.startFrame)) ? Number(entry.cfg.startFrame) : -1;
        const seq0 = Array.isArray(entry.cfg.frameSeq) ? entry.cfg.frameSeq.filter(n => Number.isFinite(Number(n))).map(n => Math.max(0, Math.floor(Number(n)))) : null;
        const gFrames = (g && g.frames) ? g.frames : 1;
        if (seq0 && seq0.length) entry.frame = seq0[0] % Math.max(1, gFrames);
        else if (sf0 >= 0) entry.frame = Math.max(0, Math.floor(sf0)) % Math.max(1, gFrames);

        this._fx.push(entry);
        return entry;
    }

    // AreaFX canonico do PMDO (CircleSquareAreaEmitter / CircleSquareSprinkleEmitter):
    // anel crescente a partir do centro do hitbox. `CurrentRadius = t * Speed` (Speed em
    // px/s = hb.Speed * TileSize), `TotalParticles = ParticlesPerTile * area / TileSize^2`,
    // e cada particula nasce quando o raio atinge sqrt((n+1)/total) * Range.
    // AreaEmitter.cs: CircleSquareAreaEmitter usa CreateStatic (particula parada, LocHeight);
    // SprinkleEmitter.cs: CircleSquareSprinkleEmitter usa CreateParticle (SpeedDiff no eixo X
    // e HeightSpeed vertical). Angulos por setor (getOpenDirs) e AreaLimit (Cone/Cross/Sides).
    _dispararCircleSquareEmitter(areaFx, centro, dir, skillId) {
        if (!areaFx) return;
        const TILE = (typeof window !== 'undefined' && window.dungeon && window.dungeon.tamanhoBloco) || 24;
        const FPS = 60;
        const ox = (centro && Number.isFinite(centro.pixelX)) ? centro.pixelX + TILE / 2 : 0;
        const oy = (centro && Number.isFinite(centro.pixelY)) ? centro.pixelY + TILE / 2 : 0;
        const dirPa = (Number(dir) || 0) & 7;
        const pmdoDir = this._dirPaPmdo(dirPa);
        const full = (typeof window !== 'undefined' && window.SKILLS_HITBOX_FULL && skillId != null) ? window.SKILLS_HITBOX_FULL[String(skillId)] : null;
        const areaLimit = (areaFx && areaFx._areaLimitOverride != null)
            ? (Number(areaFx._areaLimitOverride) || 0)
            : (Number((full && full.hitArea != null) ? full.hitArea : (areaFx.hitArea != null ? areaFx.hitArea : 0)) || 0);
        const tipo = areaFx.emitterType || '';
        const sprinkle = (tipo === 'CircleSquareSprinkleEmitter');
        const range = Math.max(1, Number((full && full.range != null) ? full.range : (areaFx.range || 1)) || 1);
        const rangeDiff = Number(areaFx.rangeDiff) || 0;
        // CircleSquareEmitter.SetupEmit: Range = MaxRadius*TileSize + TileSize/2 (px);
        // CircleSquareAreaEmitter soma RangeDiff; CircleSquareSprinkleEmitter nao tem RangeDiff.
        const endRange = Math.max(TILE / 2, range * TILE + TILE / 2 + (sprinkle ? 0 : rangeDiff));
        // Speed do hitbox vem em Tiles por segundo (CharAction: Speed) e vira px/s no SetupEmit.
        const speedTiles = Number((full && full.speed != null) ? full.speed : (areaFx.speed || 10)) || 10;
        const speedPx = Math.max(1, speedTiles * TILE);
        const ppt = Math.max(0.01, Number(areaFx.particlesPerTile) || 1);
        const totalParticles = Math.max(1, Math.round(ppt * Math.PI * endRange * endRange / TILE / TILE));
        const anims = Array.isArray(areaFx.anims) ? areaFx.anims : [];
        if (!anims.length && !areaFx.animIndex) return;
        const nAnims = anims.length || 1;
        const startHeight = Number(areaFx.startHeight) || 0;
        const heightSpeed = Number(areaFx.heightSpeed) || 0;
        const speedDiff = Number(areaFx.speedDiff) || 0;
        const locHeight = Number(areaFx.locHeight) || 0;
        const cobertura = new Array(8).fill(false);

        for (let n = 0; n < totalParticles; n++) {
            const raio = Math.sqrt((n + 1) / totalParticles) * endRange;
            const tick = Math.max(0, Math.floor(raio * FPS / speedPx));
            const setor = this._escolherSetor(cobertura);
            cobertura[setor] = true;
            let angle = (setor + Math.random()) * Math.PI / 4;
            let dist = raio;
            let startDeltaX = 0, startDeltaY = 0;
            if (areaLimit === 1) {
                // Cone: 90 graus a frente, centralizado em 45*Dir+90 (Dir do PMDO)
                angle = (45 * pmdoDir + 45) * Math.PI / 180 + angle / 4;
            } else if (areaLimit === 2) {
                // Cross: desloca no raio e depois usa angulos multiplos de 90 graus
                dist -= TILE / 2;
                const diffDist = Math.floor(Math.random() * (TILE / 2 + 1));
                startDeltaX += Math.round(Math.cos(angle) * diffDist);
                startDeltaY += Math.round(Math.sin(angle) * diffDist);
                angle = Math.floor(Math.random() * 4) * 90 * Math.PI / 180;
            } else if (areaLimit === 3) {
                // Sides: desloca no raio e usa a perpendicular ao olhar (135 nas diagonais, 90 nas cardinais)
                dist -= TILE / 2;
                const diffDist = Math.floor(Math.random() * (TILE / 2 + 1));
                startDeltaX += Math.round(Math.cos(angle) * diffDist);
                startDeltaY += Math.round(Math.sin(angle) * diffDist);
                const diagonal = (pmdoDir & 1) === 1;
                const delta = diagonal ? 135 : 90;
                const sinal = Math.random() < 0.5 ? 1 : -1;
                angle = (45 * pmdoDir + 90 + sinal * delta) * Math.PI / 180;
            }
            // Canônico: no SprinkleEmitter a partícula só nasce com 0 <= dist <= Range
            // (após o desconto de meio tile do Cross/Sides). O AreaEmitter não tem esse filtro.
            if (sprinkle && (dist < 0 || dist > endRange)) continue;
            dist = Math.max(0, Math.round(dist));
            if (dist > endRange) dist = endRange;
            const x = ox + startDeltaX + Math.round(Math.cos(angle) * dist);
            // No Area/Sprinkle o Y do startDelta e o do eixo Y da tela (mesma formula do dump).
            const y = oy + startDeltaY + Math.round(Math.sin(angle) * dist);

            // Canônico: Anims[Rand.Next(Anims.Count)] — escolha aleatória entre os anims.
            const cfg = this._animAreaCfg(areaFx, nAnims > 1 ? Math.floor(Math.random() * nAnims) : 0);
            if (!cfg) continue;
            const vida = (Number(cfg.totalTime) > 0) ? Number(cfg.totalTime) : this._duracaoAnimArea(cfg);
            // LocHeight por anim (SingleEmitter.LocHeight) sobrescreve o do emitter
            // quando presente; ex.: Poison_Trap_Spike nasce 24 px acima do chao.
            const alturaAnim = (cfg.locHeight > 0) ? cfg.locHeight : locHeight;
            if (cfg.columnAnim) {
                // ColumnAnim (BeamSheet.DrawColumn): head centrado na posicao e body
                // repetido para CIMA ate sair da tela — usado pela trap_slow.
                const xc = Math.round(x), yc = Math.round(y - alturaAnim);
                const emitirColuna = () => this._dispararColunaBeam(cfg, { x: xc, y: yc, dir: dirPa });
                if (tick > 0) this._agendar(tick, emitirColuna); else emitirColuna();
                continue;
            }
            const vidaSeg = vida / FPS;
            if (sprinkle) {
                // CircleSquareSprinkleEmitter: CreateParticle(Origin+startDelta, randDiff, Zero,
                // StartHeight, HeightSpeed, 0, Dir) - sobe StartHeight e deriva em X.
                cfg.animType = 'ParticleAnim';
                const y0 = y - (alturaAnim + startHeight);
                const tx = Math.round(x + (Math.random() * 2 - 1) * speedDiff * vidaSeg);
                const ty = Math.round(y0 - heightSpeed * vidaSeg);
                const emitir = () => this._dispararEmitter(cfg,
                    { x: Math.round(x), y: Math.round(y0), dir: dirPa },
                    { move: { sx: Math.round(x), sy: Math.round(y0), tx, ty }, moveTicks: vida, lifeTicks: vida });
                if (tick > 0) this._agendar(tick, emitir); else emitir();
            } else {
                // CircleSquareAreaEmitter: CreateStatic(Origin+startDelta, LocHeight, Dir)
                cfg.animType = 'StaticAnim';
                const emitir = () => this._dispararEmitter(cfg,
                    { x: Math.round(x), y: Math.round(y - alturaAnim), dir: dirPa },
                    { lifeTicks: vida });
                if (tick > 0) this._agendar(tick, emitir); else emitir();
            }
        }
    }

    // Compatibilidade: nome antigo usado pelo pipeline legado (skill.actionAreaFx).
    _dispararSprinkleArea(areaFx, centro, dir, skillId) {
        if (!areaFx) return;
        const tipo = areaFx.emitterType || '';
        if (tipo === 'CircleSquareFountainEmitter') return this._dispararFountain(areaFx, centro, dir, skillId);
        return this._dispararCircleSquareEmitter(areaFx, centro, dir, skillId);
    }

    // FountainEmitter.cs: CircleSquareFountainEmitter - Bursts x ParticlesPerBurst a cada
    // BurstTime; cada particula nasce em distancia aleatoria ate StartDistance (limitada ao
    // Range) e voa como projetil parabolico ate resultRange (Range..Range+RangeDiff) com
    // pico HeightRatio*resultRange. O motor JS aproxima o arco pela parabola de `opts.arco`.
    _dispararFountain(areaFx, centro, dir, skillId) {
        if (!areaFx) return;
        const TILE = (typeof window !== 'undefined' && window.dungeon && window.dungeon.tamanhoBloco) || 24;
        const FPS = 60;
        const ox = (centro && Number.isFinite(centro.pixelX)) ? centro.pixelX + TILE / 2 : 0;
        const oy = (centro && Number.isFinite(centro.pixelY)) ? centro.pixelY + TILE / 2 : 0;
        const dirPa = (Number(dir) || 0) & 7;
        const pmdoDir = this._dirPaPmdo(dirPa);
        const full = (typeof window !== 'undefined' && window.SKILLS_HITBOX_FULL && skillId != null) ? window.SKILLS_HITBOX_FULL[String(skillId)] : null;
        const areaLimit = (areaFx && areaFx._areaLimitOverride != null)
            ? (Number(areaFx._areaLimitOverride) || 0)
            : (Number((full && full.hitArea != null) ? full.hitArea : (areaFx.hitArea != null ? areaFx.hitArea : 0)) || 0);
        const range = Math.max(1, Number((full && full.range != null) ? full.range : (areaFx.range || 1)) || 1);
        const rangePx = Math.max(TILE / 2, range * TILE + TILE / 2);
        const rangeDiff = Number(areaFx.rangeDiff) || 0;
        // CircleSquareEmitter: Speed vem do SetupEmit (hb.Speed * TileSize, px/s).
        const speedTiles = Number((full && full.speed != null) ? full.speed : (areaFx.speed || 10)) || 10;
        const speedEmitterF = Number(areaFx.emitterSpeed) || 0;
        const speed = speedEmitterF > 0 ? speedEmitterF : Math.max(1, speedTiles * TILE);
        const anims = Array.isArray(areaFx.anims) ? areaFx.anims : [];
        if (!anims.length && !areaFx.animIndex) return;
        const nAnims = anims.length || 1;
        const bursts = Math.max(1, Number(areaFx.bursts) || 1);
        const ppb = Math.max(1, Number(areaFx.particlesPerBurst) || 1);
        const burstTime = Math.max(1, Number(areaFx.burstTime) || 1);
        const startDistance = Math.max(0, Number(areaFx.startDistance) || 0);
        const heightRatio = Number(areaFx.heightRatio) || 0;
        const cobertura = new Array(8).fill(false);
        for (let b = 0; b < bursts; b++) {
            const tempoBurst = b * burstTime;
            for (let i = 0; i < ppb; i++) {
                const setor = this._escolherSetor(cobertura);
                cobertura[setor] = true;
                let angle = (setor + Math.random()) * Math.PI / 4;
                const dist = Math.min(rangePx, Math.floor(Math.random() * (startDistance + 1)));
                const sx0 = ox + Math.round(Math.cos(angle) * dist);
                const sy0 = oy + Math.round(Math.sin(angle) * dist);
                if (areaLimit === 1) {
                    angle = (45 * pmdoDir + 45) * Math.PI / 180 + angle / 4;
                } else if (areaLimit === 2) {
                    angle = Math.floor(Math.random() * 4) * 90 * Math.PI / 180;
                } else if (areaLimit === 3) {
                    const diagonal = (pmdoDir & 1) === 1;
                    const delta = diagonal ? 135 : 90;
                    const sinal = Math.random() < 0.5 ? 1 : -1;
                    angle = (45 * pmdoDir + 90 + sinal * delta) * Math.PI / 180;
                }
                const vx = Math.cos(angle) * speed;
                const vy = Math.sin(angle) * speed;
                // resultRange = Rand.Next(dist, Range + RangeDiff) + 1; totalTime = (result - dist)*60/Speed
                const resultRange = Math.min(rangePx + rangeDiff, dist) + Math.floor(Math.random() * Math.max(1, (rangePx + rangeDiff) - dist)) + 1;
                const totalTime = Math.max(1, Math.round((resultRange - dist) * FPS / speed));
                const hMax = heightRatio * resultRange;
                const cfg = this._animAreaCfg(areaFx, nAnims > 1 ? Math.floor(Math.random() * nAnims) : 0);
                if (!cfg) continue;
                cfg.animType = 'ParticleAnim';
                cfg.animDir = this._dirPaPmdo(this._aproximarDir8Pmdo(vx, vy));
                const destX = Math.round(sx0 + vx * (totalTime / FPS));
                const destY = Math.round(sy0 + vy * (totalTime / FPS));
                const emitir = () => this._dispararEmitter(cfg,
                    { x: Math.round(sx0), y: Math.round(sy0), dir: dirPa },
                    {
                        move: { sx: Math.round(sx0), sy: Math.round(sy0), tx: destX, ty: destY },
                        moveTicks: totalTime, lifeTicks: totalTime,
                        arco: { hMax: Math.max(0, Math.round(hMax)), ticks: totalTime }
                    });
                if (tempoBurst > 0) this._agendar(tempoBurst, emitir); else emitir();
            }
        }
    }
    // Canônico PMDO (Data/SystemFX/Heal.json → HealFX do DataManager): toda cura dispara
    // o FX universal de cura (Character.RestoreHP → ProcessBattleFX(HealFX)). Conteúdo:
    //   Sound: DUN_Heal (Delay 20)
    //   ListEmitter (UseDest=false):
    //     1) RepeatEmitter(Stat_White_Ring): FrameTime 3, 4 bursts a cada 9 ticks, Layer 0 —
    //        anel branco no chão, ATRÁS dos atores (LocHeight -6 no canônico; nosso motor
    //        ancora "no chão" com locHeight 0)
    //     2) FiniteSprinkleEmitter(Event_Gather_Sparkle): FrameTime 8, 4 partículas, sobem
    //        ~20-35px (StartHeight 4, HeightSpeed 36), Layer 2 — na frente dos atores
    // Converte a linha PA (POMD IDLE: 0=Baixo,1=SE,2=Direita,3=NE,4=Cima,5=NO,
    // 6=Esquerda,7=SO) para o enum Dir8 do RogueElements (Down=0,DownLeft=1,
    // Left=2,UpLeft=3,Up=4,UpRight=5,Right=6,DownRight=7). Involucao.
    _dirPaPmdo(dir) {
        return (8 - ((Number(dir) | 0) & 7)) & 7;
    }

    // RogueElements.Loc.ApproximateDir8: direcao de 8 setores mais proxima do
    // vetor (px/s), no enum PMDO.
    _aproximarDir8Pmdo(vx, vy) {
        if (!vx && !vy) return 2; // Left (fallback do RogueElements)
        const idx = Math.round(Math.atan2(vy, vx) / (Math.PI / 4));
        // 0=Right,1=DownRight,2=Down,3=DownLeft,4=Left,5=UpLeft,6=Up,7=UpRight -> enum PMDO
        const tabela = [6, 7, 0, 1, 2, 3, 4, 5];
        return tabela[((idx % 8) + 8) % 8];
    }

    // BaseEmitter.getOpenDirs(): setor de 45 graus ainda nao coberto, evitando
    // vizinhos; se todos estiverem cobertos usa qualquer um; se nem isso, reseta.
    _escolherSetor(cobertura) {
        const abertos = [];
        for (let j = 0; j < 8; j++) {
            if (!cobertura[j] && !cobertura[(j + 7) & 7] && !cobertura[(j + 1) & 7]) abertos.push(j);
        }
        if (abertos.length) return abertos[Math.floor(Math.random() * abertos.length)];
        for (let j = 0; j < 8; j++) if (!cobertura[j]) abertos.push(j);
        if (abertos.length) return abertos[Math.floor(Math.random() * abertos.length)];
        for (let j = 0; j < 8; j++) { cobertura[j] = false; abertos.push(j); }
        return abertos[Math.floor(Math.random() * abertos.length)];
    }

    // Configuracao de animacao de um emitter de area a partir do dump
    // (AnimsDetalhe): FrameTime/StartFrame/EndFrame/AnimDir/Alpha/AnimFlip/Cycles.
    _animAreaCfg(areaFx, idx) {
        const det = Array.isArray(areaFx.animsDetalhe) ? areaFx.animsDetalhe : [];
        const lista = Array.isArray(areaFx.anims) ? areaFx.anims : [];
        const a = det.length ? det[idx % det.length] : null;
        const animIndex = a ? a.animIndex : (lista.length ? lista[idx % lista.length] : areaFx.animIndex);
        if (!animIndex) return null;
        return {
            animIndex,
            scale: (a && Number.isFinite(Number(a.scale))) ? Number(a.scale) : (Number.isFinite(Number(areaFx.scale)) ? Number(areaFx.scale) : undefined),
            animType: (a && a.estatico) ? 'StaticAnim' : 'ParticleAnim',
            frameTime: (a && a.frameTime) || areaFx.frameTime || 2,
            alpha: (a && a.alpha != null) ? a.alpha : 255,
            layer: (Number(areaFx.layer) || 2),
            cycles: (a && a.cycles) || 1,
            startFrame: (a && Number.isFinite(a.startFrame)) ? a.startFrame : -1,
            endFrame: (a && Number.isFinite(a.endFrame)) ? a.endFrame : -1,
            // AnimDir do dump e o enum Dir8 do RogueElements (Down=0..DownRight=7, 8=None).
            // O recorte do motor usa o enum do projeto (0=Baixo..7=SO); a involucao
            // 8-x converte um no outro. None (8) vira -1 para herdar a direcao do golpe.
            animDir: (a && Number.isFinite(a.animDir) && a.animDir >= 0 && a.animDir <= 7)
                ? ((8 - a.animDir) & 7) : -1,
            animFlip: (a && a.animFlip) || 0,
            frameOffset: (a && a.frameOffset) || 0,
            frameSeq: Array.isArray(a && a.frameSeq) ? a.frameSeq.slice() : (Array.isArray(areaFx.frameSeq) ? areaFx.frameSeq.slice() : undefined),
            totalTime: (a && Number.isFinite(a.totalTime)) ? a.totalTime : 0,
            // Altura por particula (SingleEmitter.LocHeight do dump) e ColumnAnim.
            // Traps canonicas usam: Poison_Trap_Spike em LocHeight 24 e Column_Pink
            // (ColumnAnim) na armadilha de lentidao.
            locHeight: (a && Number.isFinite(Number(a.locHeight))) ? Number(a.locHeight) : 0,
            offset: (a && Number.isFinite(Number(a.offset))) ? Number(a.offset) : 0,
            columnAnim: !!(a && a.columnAnim)
        };
    }

    // Duracao natural do anim em ticks (quando o dump deixa TotalTime=0).
    _duracaoAnimArea(cfg) {
        if (!cfg) return 30;
        const g = this._geom(cfg.animIndex);
        const totalFrames = (g && g.frames) ? g.frames : 10;
        const startFr = Number.isFinite(Number(cfg.startFrame)) ? Number(cfg.startFrame) : -1;
        const endFr = Number.isFinite(Number(cfg.endFrame)) ? Number(cfg.endFrame) : -1;
        const frLo = startFr >= 0 ? Math.max(0, Math.floor(startFr)) : 0;
        const frHi = endFr >= 0 ? Math.floor(endFr) : (totalFrames - 1);
        const frLen = Math.max(1, Math.min(totalFrames, frHi - frLo + 1));
        return Math.max(1, frLen * Math.max(1, cfg.frameTime || 2) * Math.max(1, cfg.cycles || 1));
    }

    // CircleSquareReleaseEmitter / FiniteReleaseEmitter / AttachReleaseEmitter /
    // AttachReleaseRangeEmitter canonicos (ReleaseEmitter.cs): Bursts x
    // ParticlesPerBurst a cada BurstTime; particulas nascem ate StartDistance px
    // do centro e seguem com velocidade radial Speed (px/s) por TotalTime.
    // O angulo segue o AreaLimit da hitbox (Cone/Cross/Sides/Full).
    // `trajeto` (opcional) = { src, dst, ticks } para os Attach* acompanharem o voo.
    _dispararReleaseCanonico(areaFx, centro, dir, skillId, trajeto) {
        if (!areaFx) return;
        const TILE = (typeof window !== 'undefined' && window.dungeon && window.dungeon.tamanhoBloco) || 24;
        const FPS = 60; // MAX_FPS do RogueEssence
        const ox = (centro && Number.isFinite(centro.pixelX)) ? centro.pixelX + TILE / 2 : 0;
        const oy = (centro && Number.isFinite(centro.pixelY)) ? centro.pixelY + TILE / 2 : 0;
        const dirPa = (Number(dir) || 0) & 7;
        const pmdoDir = this._dirPaPmdo(dirPa);
        const full = (typeof window !== 'undefined' && window.SKILLS_HITBOX_FULL && skillId != null)
            ? window.SKILLS_HITBOX_FULL[String(skillId)] : null;
        const areaLimit = (areaFx && areaFx._areaLimitOverride != null)
            ? (Number(areaFx._areaLimitOverride) || 0)
            : (Number((full && full.hitArea != null) ? full.hitArea : (areaFx.hitArea != null ? areaFx.hitArea : 0)) || 0);
        const rangeSqm = Number((full && full.range != null) ? full.range : (areaFx.range || 2)) || 2;
        // CircleSquareReleaseEmitter NAO tem Speed proprio: o canônico usa o Speed do hitbox
        // (SetupEmit recebe Speed * TileSize, px/s). Finite/AttachRelease* trazem Speed no JSON.
        const speedTiles = Number((full && full.speed != null) ? full.speed : (areaFx.speed || 10)) || 10;
        const speedEmitter = Number(areaFx.emitterSpeed) || 0;
        const speed = speedEmitter > 0 ? speedEmitter : Math.max(1, speedTiles * TILE);
        const anims = Array.isArray(areaFx.anims) ? areaFx.anims : [];
        if (!anims.length && !areaFx.animIndex) return;
        const nAnims = anims.length || 1;
        const tipo = areaFx.emitterType || '';
        const attach = /^Attach/.test(tipo);
        // AttachReleaseRangeEmitter: Range proprio em pixels (campo Range do emitter).
        const rangePx = (tipo === 'AttachReleaseRangeEmitter' || tipo === 'FiniteReleaseRangeEmitter')
            ? (Math.max(0, Number(areaFx.emitterRange) || 0) || (rangeSqm * TILE + TILE / 2))
            : (rangeSqm * TILE + TILE / 2);
        const ppb = Math.max(1, Number(areaFx.particlesPerBurst) || 1);
        const burstTime = Math.max(1, Number(areaFx.burstTime) || 1);
        const startDistance = Math.max(0, Number(areaFx.startDistance) || 0);
        const cobertura = new Array(8).fill(false);
        // Attach*: acompanha o trajeto do projetil/dash; Finite/Circle: estatico no centro.
        const tSrc = trajeto && trajeto.src ? trajeto.src : null;
        const tDst = trajeto && trajeto.dst ? trajeto.dst : null;
        const tTicks = Math.max(1, Number(trajeto && trajeto.ticks) || 1);
        const totalBursts = attach
            ? Math.max(1, Math.floor(tTicks / burstTime) + 1)
            : Math.max(1, Number(areaFx.bursts) || 1);
        for (let b = 0; b < totalBursts; b++) {
            const tempoBurst = b * burstTime;
            const frac = attach ? Math.min(1, tempoBurst / tTicks) : 0;
            const naTrilha = attach && tSrc && tDst;
            const px0 = naTrilha ? (tSrc.x + (tDst.x - tSrc.x) * frac) : ox;
            const py0 = naTrilha ? (tSrc.y + (tDst.y - tSrc.y) * frac) : oy;
            for (let i = 0; i < ppb; i++) {
                const setor = this._escolherSetor(cobertura);
                cobertura[setor] = true;
                let angle = (setor + Math.random()) * Math.PI / 4;
                let dist = Math.floor(Math.random() * (startDistance + 1));
                let sx = px0 + Math.round(Math.cos(angle) * dist);
                let sy = py0 + Math.round(Math.sin(angle) * dist);
                if (areaLimit === 1) {
                    // Cone: 90 graus a frente, centralizado em 45*Dir+90 (Dir do PMDO)
                    angle = (45 * pmdoDir + 45) * Math.PI / 180 + angle / 4;
                } else if (areaLimit === 2) {
                    // Cross: desloca no raio e depois usa angulos multiplos de 90 graus
                    dist -= TILE / 2;
                    const diffDist = Math.floor(Math.random() * (TILE / 2 + 1));
                    sx += Math.round(Math.cos(angle) * diffDist);
                    sy += Math.round(Math.sin(angle) * diffDist);
                    angle = Math.floor(Math.random() * 4) * 90 * Math.PI / 180;
                } else if (areaLimit === 3) {
                    // Sides: perpendicular ao olhar (135 nas diagonais, 90 nas cardinais)
                    const diagonal = (pmdoDir & 1) === 1;
                    const delta = diagonal ? 135 : 90;
                    const sinal = Math.random() < 0.5 ? 1 : -1;
                    angle = (45 * pmdoDir + 90 + sinal * delta) * Math.PI / 180;
                }
                const vx = Math.cos(angle) * speed;
                const vy = Math.sin(angle) * speed;
                const cfg = this._animAreaCfg(areaFx, nAnims > 1 ? Math.floor(Math.random() * nAnims) : 0);
                if (!cfg) continue;
                let totalTime;
                if (tipo === 'FiniteReleaseEmitter') {
                    // TotalTime do dump (0 = ate o anim acabar)
                    const tt = Number((cfg && cfg.totalTime) || 0);
                    totalTime = tt > 0 ? tt : this._duracaoAnimArea(cfg);
                } else {
                    totalTime = Math.max(1, Math.round((rangePx - dist) * FPS / speed));
                }
                const dirPmdo = this._aproximarDir8Pmdo(vx, vy);
                cfg.animType = 'ParticleAnim';
                cfg.animDir = this._dirPaPmdo(dirPmdo); // particula olha na direcao da velocidade
                const destX = Math.round(sx + vx * (totalTime / FPS));
                const destY = Math.round(sy + vy * (totalTime / FPS));
                const mover = { sx: Math.round(sx), sy: Math.round(sy), tx: destX, ty: destY };
                const emitir = () => this._dispararEmitter(cfg,
                    { x: Math.round(sx), y: Math.round(sy), dir: dirPa },
                    { move: mover, moveTicks: Math.max(1, totalTime), lifeTicks: Math.max(1, totalTime) });
                if (tempoBurst > 0) this._agendar(tempoBurst, emitir); else emitir();
            }
        }
    }

    // StaticAreaEmitter / FiniteAreaEmitter / AttachAreaEmitter / SqueezedAreaEmitter
    // canonicos (AreaEmitter.cs): particulas ESTATICAS (CreateStatic) dentro de um
    // raio em pixels, sem velocidade propria (exceto Squeezed, que tem SpeedDiff).
    _dispararAreaEmitterSimples(areaFx, centro, dir, skillId, trajeto) {
        if (!areaFx) return;
        const TILE = (typeof window !== 'undefined' && window.dungeon && window.dungeon.tamanhoBloco) || 24;
        const ox = (centro && Number.isFinite(centro.pixelX)) ? centro.pixelX + TILE / 2 : 0;
        const oy = (centro && Number.isFinite(centro.pixelY)) ? centro.pixelY + TILE / 2 : 0;
        const dirPa = (Number(dir) || 0) & 7;
        const tipo = areaFx.emitterType || '';
        const anims = Array.isArray(areaFx.anims) ? areaFx.anims : [];
        if (!anims.length && !areaFx.animIndex) return;
        const nAnims = anims.length || 1;
        const cobertura = new Array(8).fill(false);
        const emitirEm = (cfg, x, y, extra) => {
            if (!cfg) return;
            cfg.animType = 'StaticAnim';
            this._dispararEmitter(cfg, { x: Math.round(x), y: Math.round(y), dir: dirPa }, extra || undefined);
        };

        if (tipo === 'FiniteAreaEmitter') {
            // AreaEmitter.cs FiniteAreaEmitter: raio cresce de 0 ate Range (px) na
            // velocidade Speed (px/s); TotalParticles distribuidos por area.
            const rangePx = Math.max(1, Number(areaFx.emitterRange) || 0) || (TILE * Math.max(1, Number(areaFx.range) || 1));
            const speedEmitterFin = Number(areaFx.emitterSpeed) || 0;
            const speed = speedEmitterFin > 0 ? speedEmitterFin : Math.max(1, 10 * TILE);
            const totalParticles = Math.max(1, Number(areaFx.totalParticles) || 0) || Math.round(Math.PI * rangePx * rangePx / TILE / TILE);
            for (let n = 0; n < totalParticles; n++) {
                const frac = (n + 1) / totalParticles;
                const raio = Math.sqrt(frac) * rangePx;
                const tick = Math.max(0, Math.floor(raio * 60 / speed));
                const ang = Math.random() * Math.PI * 2;
                const cfg = this._animAreaCfg(areaFx, nAnims > 1 ? Math.floor(Math.random() * nAnims) : 0);
                if (!cfg) continue;
                const x = ox + Math.cos(ang) * raio;
                const y = oy + Math.sin(ang) * raio;
                const vida = this._duracaoAnimArea(cfg);
                const emitir = () => emitirEm(cfg, x, y, { lifeTicks: vida, move: { sx: Math.round(x), sy: Math.round(y), tx: Math.round(x), ty: Math.round(y) }, moveTicks: vida });
                if (tick > 0) this._agendar(tick, emitir); else emitir();
            }
            return;
        }

        if (tipo === 'SqueezedAreaEmitter') {
            // SqueezedAreaEmitter: anel achatado (Y dividido por 3), com SpeedDiff
            // horizontal e HeightSpeed vertical (ParticleAnim).
            const rangePx = Math.max(1, Number(areaFx.emitterRange) || 0) || TILE;
            const bursts = Math.max(1, Number(areaFx.bursts) || 1);
            const ppb = Math.max(1, Number(areaFx.particlesPerBurst) || 1);
            const burstTime = Math.max(1, Number(areaFx.burstTime) || 1);
            const speedDiff = Number(areaFx.speedDiff) || 0;
            const heightSpeed = Number(areaFx.heightSpeed) || 0;
            const startHeight = Number(areaFx.startHeight) || 0;
            const heightDiff = Number(areaFx.heightDiff) || 0;
            for (let b = 0; b < bursts; b++) {
                for (let i = 0; i < ppb; i++) {
                    const setor = this._escolherSetor(cobertura);
                    cobertura[setor] = true;
                    const ang = (setor + Math.random()) * Math.PI / 4;
                    const x = ox + Math.round(Math.cos(ang) * rangePx);
                    const yBase = oy + Math.round(Math.sin(ang) * rangePx / 3);
                    const cfg = this._animAreaCfg(areaFx, nAnims > 1 ? Math.floor(Math.random() * nAnims) : 0);
                    if (!cfg) continue;
                    const vida = this._duracaoAnimArea(cfg);
                    const vidaSeg = vida / 60;
                    const diff = (Math.random() * 2 - 1) * speedDiff;
                    const altura = startHeight + (Math.random() * 2 - 1) * heightDiff;
                    const y0 = yBase - altura;
                    const tx = x + diff * vidaSeg;
                    const ty = y0 - heightSpeed * vidaSeg;
                    const tick = b * burstTime;
                    const emitir = () => emitirEm(cfg, x, y0, { lifeTicks: vida, move: { sx: Math.round(x), sy: Math.round(y0), tx: Math.round(tx), ty: Math.round(ty) }, moveTicks: vida });
                    if (tick > 0) this._agendar(tick, emitir); else emitir();
                }
            }
            return;
        }

        // StaticAreaEmitter / AttachAreaEmitter: Bursts x ParticlesPerBurst a cada
        // BurstTime. Static usa o raio fixo (Range px); Attach usa distancia
        // aleatoria ate Range px e AddHeight, acompanhando o trajeto se houver.
        const rangePx = Math.max(0, Number(areaFx.emitterRange) || 0);
        const ppb = Math.max(1, Number(areaFx.particlesPerBurst) || 1);
        const burstTime = Math.max(1, Number(areaFx.burstTime) || 1);
        const addHeight = Number(areaFx.addHeight) || 0;
        const attach = (tipo === 'AttachAreaEmitter');
        const tSrc = trajeto && trajeto.src ? trajeto.src : null;
        const tDst = trajeto && trajeto.dst ? trajeto.dst : null;
        const tTicks = Math.max(1, Number(trajeto && trajeto.ticks) || 1);
        const totalBursts = attach
            ? Math.max(1, Math.floor(tTicks / burstTime) + 1)
            : Math.max(1, Number(areaFx.bursts) || 1);
        for (let b = 0; b < totalBursts; b++) {
            const tempoBurst = b * burstTime;
            const frac = attach ? Math.min(1, tempoBurst / tTicks) : 0;
            const naTrilha = attach && tSrc && tDst;
            const px0 = naTrilha ? (tSrc.x + (tDst.x - tSrc.x) * frac) : ox;
            const py0 = naTrilha ? (tSrc.y + (tDst.y - tSrc.y) * frac) : oy;
            for (let i = 0; i < ppb; i++) {
                const setor = this._escolherSetor(cobertura);
                cobertura[setor] = true;
                const ang = (setor + Math.random()) * Math.PI / 4;
                const dist = attach ? Math.floor(Math.random() * (rangePx + 1)) : rangePx;
                const x = px0 + Math.round(Math.cos(ang) * dist);
                const y = py0 + Math.round(Math.sin(ang) * dist) - addHeight;
                const cfg = this._animAreaCfg(areaFx, nAnims > 1 ? Math.floor(Math.random() * nAnims) : 0);
                if (!cfg) continue;
                const vida = this._duracaoAnimArea(cfg);
                const emitir = () => emitirEm(cfg, x, y, { lifeTicks: vida });
                if (tempoBurst > 0) this._agendar(tempoBurst, emitir); else emitir();
            }
        }
    }

    // BetweenEmitter.cs (canonico): cria DUAS animacoes estaticas na mesma posicao —
    // AnimBack em DrawLayer.Back (1, atras dos atores) com HeightBack e AnimFront em
    // DrawLayer.Front (3, na frente) com HeightFront, deslocadas Offset px na direcao
    // do olhar. Usado pela trap_mud (Sticky_Brown_Back/Front).
    _dispararBetweenEmitter(em, centro, dir) {
        if (!em) return;
        const TILE = (typeof window !== 'undefined' && window.dungeon && window.dungeon.tamanhoBloco) || 24;
        const cx = (centro && Number.isFinite(centro.pixelX)) ? centro.pixelX + TILE / 2 : 0;
        const cy = (centro && Number.isFinite(centro.pixelY)) ? centro.pixelY + TILE / 2 : 0;
        const dirPa = (Number(dir) || 0) & 7;
        const v = (typeof window !== 'undefined' && typeof window.vetorDoOlhar === 'function')
            ? window.vetorDoOlhar(dirPa) : { dx: 0, dy: 0 };
        const deslocamento = Number(em.offset) || 0;
        const px = Math.round(cx + (Number(v.dx) || 0) * deslocamento);
        const py = Math.round(cy + (Number(v.dy) || 0) * deslocamento);
        const montar = (anim, layer, altura) => {
            if (!anim || !anim.animIndex) return null;
            return {
                animIndex: anim.animIndex,
                animType: 'StaticAnim',
                frameTime: Number(anim.frameTime) || 2,
                startFrame: Number.isFinite(Number(anim.startFrame)) ? Number(anim.startFrame) : -1,
                endFrame: Number.isFinite(Number(anim.endFrame)) ? Number(anim.endFrame) : -1,
                animDir: Number.isFinite(Number(anim.animDir)) ? Number(anim.animDir) : -1,
                alpha: Number.isFinite(Number(anim.alpha)) ? Number(anim.alpha) : 255,
                animFlip: Number(anim.animFlip) || 0,
                frameOffset: Number(anim.frameOffset) || 0,
                cycles: Number(anim.cycles) || 1,
                totalTime: Number(anim.totalTime) || 0,
                layer,
                locHeight: Math.max(0, Number(altura) || 0)
            };
        };
        const back = montar(em.animBack, 1, em.heightBack);
        const front = montar(em.animFront, 3, em.heightFront);
        if (back) this._dispararEmitter(back, { x: px, y: py, dir: dirPa });
        if (front) this._dispararEmitter(front, { x: px, y: py, dir: dirPa });
    }

    // ColumnAnim.cs + BeamSheet.DrawColumn (canonico): head centrado na posicao e body
    // repetido para CIMA ate sair da tela. A coluna anima por FrameTime * TotalFrames.
    _dispararColunaBeam(cfg, pos) {
        if (!cfg || !cfg.animIndex) return false;
        const info = this._beamInfo(cfg.animIndex);
        if (!info) return false;
        const totalFrames = Math.max(1, Number(info.totalFrames) || 1);
        this._beamFx.push({
            mode: 'column',
            nome: cfg.animIndex,
            frame: 0, frameTick: 0,
            frameTime: Math.max(1, Number(cfg.frameTime) || 3),
            totalFrames,
            lifetime: 0,
            alpha: (cfg.alpha != null ? cfg.alpha / 255 : 1),
            layer: (cfg.layer != null ? cfg.layer : 2),
            locHeight: Math.max(0, Number(cfg.locHeight) || 0),
            x: (pos && pos.x) || 0,
            y: (pos && pos.y) || 0
        });
        return true;
    }

    // Dispatcher canonico do HitboxAction.Emitter (area):
    //   CircleSquareArea/Sprinkle/Fountain -> anel crescente no hitbox
    //   CircleSquareRelease                 -> particulas lancadas do centro
    //   Static/Finite/Attach/SqueezedArea   -> particulas estaticas na area
    //   FiniteRelease/AttachRelease*        -> particulas lancadas do centro/objeto
    // MultiCircleSquareEmitter agrega sub-emitters com a mesma area.
    _dispararAreaFx(areaFx, centro, dir, skillId, trajeto) {
        if (!areaFx) return;
        const tipo = areaFx.emitterType || '';
        // Empty* = emitter canonicamente vazio (nenhuma particula).
        if (/^Empty/.test(tipo)) return;
        // BetweenEmitter nao e um emitter de area: desenha atras/frente do ator.
        if (tipo === 'BetweenEmitter') {
            return this._dispararBetweenEmitter(areaFx, centro, dir);
        }
        if (tipo === 'MultiCircleSquareEmitter') {
            for (const sub of (areaFx.emitters || [])) {
                const filho = Object.assign({}, areaFx, sub, { hitArea: areaFx.hitArea, range: areaFx.range });
                this._dispararAreaFx(filho, centro, dir, skillId, trajeto);
            }
            return;
        }
        if (tipo === 'CircleSquareReleaseEmitter' ||
            tipo === 'FiniteReleaseEmitter' ||
            tipo === 'FiniteReleaseRangeEmitter' ||
            tipo === 'AttachReleaseEmitter' ||
            tipo === 'AttachReleaseRangeEmitter') {
            return this._dispararReleaseCanonico(areaFx, centro, dir, skillId, trajeto);
        }
        if (tipo === 'StaticAreaEmitter' ||
            tipo === 'FiniteAreaEmitter' ||
            tipo === 'AttachAreaEmitter' ||
            tipo === 'SqueezedAreaEmitter') {
            return this._dispararAreaEmitterSimples(areaFx, centro, dir, skillId, trajeto);
        }
        if (tipo === 'CircleSquareFountainEmitter') {
            return this._dispararFountain(areaFx, centro, dir, skillId);
        }
        // CircleSquareAreaEmitter / Sprinkle / AfterImage e desconhecidos
        return this._dispararCircleSquareEmitter(areaFx, centro, dir, skillId);
    }

    // Centro canonico do HitboxAction.Emitter (CharAction.cs: ReleaseHitboxes):
    //   AreaAction   -> groundZero = User.CharLoc + HitOffset (HitOffset = 0 no dump)
    //   AttackAction -> StaticHitbox criado em User.CharLoc + HitOffset
    //   OffsetAction -> GetLanding = User.CharLoc + dir * Range (para antes de parede)
    //   SelfAction   -> SelfHitbox centrado no usuario
    // Projeteis/dashes usam o trajeto (Attach*), entao o centro so serve de fallback.
    _centroAreaCanonico(areaFx, atacante, dir, skillId) {
        if (!atacante || !Number.isFinite(atacante.pixelX)) return atacante || null;
        const TILE = (typeof window !== 'undefined' && window.dungeon && window.dungeon.tamanhoBloco) || 24;
        const tipo = String((areaFx && areaFx.hitboxType) || '');
        if (tipo !== 'OffsetAction') return atacante;
        const full = (typeof window !== 'undefined' && window.SKILLS_HITBOX_FULL && skillId != null)
            ? window.SKILLS_HITBOX_FULL[String(skillId)] : null;
        const range = Math.max(0, Number((full && full.range != null) ? full.range : (areaFx && areaFx.range)) || 0);
        const dirPa = (Number(dir) | 0) & 7;
        const v = (typeof window !== 'undefined' && typeof window.vetorDoOlhar === 'function') ? window.vetorDoOlhar(dirPa) : { dx: 0, dy: 0 };
        let gx = Number.isFinite(atacante.gridX) ? atacante.gridX : 0;
        let gy = Number.isFinite(atacante.gridY) ? atacante.gridY : 0;
        const isChao = (x, y) => (typeof window !== 'undefined' && window.dungeon && typeof window.dungeon.isChao === 'function') ? !!window.dungeon.isChao(x, y) : true;
        for (let passo = 0; passo < range; passo++) {
            const nx = gx + v.dx, ny = gy + v.dy;
            if (!isChao(nx, ny)) break;
            gx = nx; gy = ny;
        }
        return {
            ...atacante,
            pixelX: (Number.isFinite(atacante.pixelX) ? atacante.pixelX : 0) + (gx - (Number.isFinite(atacante.gridX) ? atacante.gridX : gx)) * TILE,
            pixelY: (Number.isFinite(atacante.pixelY) ? atacante.pixelY : 0) + (gy - (Number.isFinite(atacante.gridY) ? atacante.gridY : gy)) * TILE
        };
    }

    // Origem canonica do ExplosionData.ExplodeFX (ExplosionData.cs: ReleaseExplosion):
    //   SetupEmit(tile PIXELS DO TILE DA EXPLOSAO, user.MapLoc, user.CharDir)
    // O `tile` vem de TargetTileWithExplosion(tile) — cada tile atingido pela hitbox
    // (personagem com Burst) explosiona no PROPRIO tile; sem alvo, vale o groundZero
    // do HitboxAction (AreaAction/AttackAction = caster; OffsetAction = frente).
    // O MoveToEmitter ignora o Destination, mas SingleEmitter com UseDest=true usa o
    // caster — por isso o par (origem, caster) precisa ser fiel mesmo no fallback.
    _origemExplosaoCanonica(tipoHitbox, atacante, alvo, dir) {
        if (alvo && Number.isFinite(alvo.pixelX) && Number.isFinite(alvo.pixelY)) {
            return { x: alvo.pixelX + 12, y: alvo.pixelY + 12 };
        }
        const ax = (atacante && Number.isFinite(atacante.pixelX)) ? atacante.pixelX + 12 : 12;
        const ay = (atacante && Number.isFinite(atacante.pixelY)) ? atacante.pixelY + 12 : 12;
        const tipo = String(tipoHitbox || '');
        if (tipo === 'AreaAction' || tipo === 'AttackAction' || tipo === 'SelfAction'
            || tipo === 'ProjectileAction' || tipo === 'ThrowAction' || tipo === 'WaveMotionAction') {
            return { x: ax, y: ay };
        }
        const dirPa = (Number(dir) | 0) & 7;
        const v = (typeof window !== 'undefined' && typeof window.vetorDoOlhar === 'function') ? window.vetorDoOlhar(dirPa) : { dx: 1, dy: 0 };
        return { x: ax + v.dx * 24, y: ay + v.dy * 24 };
    }

    playHealFx(entidade) {
        if (!entidade || entidade.estaMorrendo) return false;
        this._tocarSfx('DUN_Heal');
        const px = (Number.isFinite(entidade.pixelX) ? entidade.pixelX : 0) + 12;
        const py = (Number.isFinite(entidade.pixelY) ? entidade.pixelY : 0) + 12;
        const dir = entidade.linha != null ? entidade.linha : 2;
        // 1) RepeatEmitter canônico: 4 bursts × Stat_White_Ring (FrameTime 3) a cada 9 ticks, Layer 0
        for (let b = 0; b < 4; b++) {
            this._agendar(b * 9, () => this._dispararEmitter(
                { animIndex: 'Stat_White_Ring', animType: 'StaticAnim', frameTime: 3, startFrame: -1, endFrame: -1, alpha: 255, layer: 0, cycles: 1, totalTime: 0, locHeight: 0 },
                { x: px, y: py, dir }));
        }
        // 2) FiniteSprinkleEmitter: 4 partículas Event_Gather_Sparkle (FrameTime 8) subindo, Layer 2
        for (let i = 0; i < 4; i++) {
            const ang = Math.random() * Math.PI * 2;
            const dist = Math.floor(Math.random() * 18); // Range 18 canônico
            const sx = Math.round(px + Math.cos(ang) * dist);
            const sy = Math.round(py + Math.sin(ang) * dist);
            const subida = 20 + Math.floor(Math.random() * 16); // sobe ~20-35px (HeightSpeed 36)
            const delay = Math.floor(Math.random() * 8);
            this._dispararEmitter(
                { animIndex: 'Event_Gather_Sparkle', animType: 'ParticleAnim', frameTime: 8, startFrame: -1, endFrame: -1, alpha: 255, layer: 2, cycles: 1, totalTime: 0, locHeight: 4 },
                { x: sx, y: sy, dir },
                { move: { sx, sy, tx: sx, ty: sy - subida, totalTicks: 36, delay: 0, alpha: 1, data: null }, moveTicks: 36, delay });
        }
        return true;
    }

    playStatFx(entidade, cor = 'Red') {
        if (!entidade || entidade.estaMorrendo) return false;
        const corOk = ['Red', 'Blue', 'Green', 'Yellow', 'Pink', 'Purple', 'White'].includes(cor) ? cor : 'Red';
        const px = (Number.isFinite(entidade.pixelX) ? entidade.pixelX : 0) + 12;
        const py = (Number.isFinite(entidade.pixelY) ? entidade.pixelY : 0) + 12;
        // NAO ALTERAR: Status VFX deve subir reto em todas as direções.
        // Dir fixa evita rotação por sprites dirs===1 (Stat_*_Line) com baseDir.
        const dir = 2;
        const ring = `Stat_${corOk}_Ring`;
        const line = `Stat_${corOk}_Line`;

        // Ring no chao
        this._dispararEmitter(
            { animIndex: ring, animType: 'StaticAnim', frameTime: 3, startFrame: -1, endFrame: -1, alpha: 255, layer: 0, cycles: 1, totalTime: 0, locHeight: 0 },
            { x: px, y: py, dir }
        );
        // Linhas subindo (efeito de buff)
        for (let i = 0; i < 3; i++) {
            const ox = (i - 1) * 8 + Math.floor(Math.random() * 5) - 2;
            const sx = px + ox;
            const sy = py + 4;
            const ty = sy - (18 + Math.floor(Math.random() * 10));
            const delay = i * 2;
            this._dispararEmitter(
                { animIndex: line, animType: 'ParticleAnim', frameTime: 2, startFrame: -1, endFrame: -1, alpha: 255, layer: 2, cycles: 1, totalTime: 0, locHeight: 0 },
                { x: sx, y: sy, dir },
                { move: { sx, sy, tx: sx, ty }, moveTicks: 24, delay }
            );
        }
        return true;
    }

    // Ticks de viagem do projétil: distância em pixels / 4 (velocidade de
    // referência do stream), com piso de 10 ticks. É o mesmo valor usado por
    // `_criarStream` e pela fila de multi-hit, então a chegada visual do
    // projétil e o número de dano caem no mesmo instante.
    ticksDeVooProjetil(origem, destino) {
        const ax = (origem && Number.isFinite(origem.pixelX)) ? origem.pixelX + 12 : 12;
        const ay = (origem && Number.isFinite(origem.pixelY)) ? origem.pixelY + 12 : 12;
        const bx = (destino && Number.isFinite(destino.pixelX)) ? destino.pixelX + 12 : ax;
        const by = (destino && Number.isFinite(destino.pixelY)) ? destino.pixelY + 12 : ay;
        const distancia = Math.sqrt(Math.pow(bx - ax, 2) + Math.pow(by - ay, 2));
        return Math.max(10, Math.floor(distancia / 4));
    }

    _criarStream(srcX, srcY, dstX, dstY, streamData, speedTilesSeg = 0) {
        if (!streamData) return [];
        const shots = Math.max(1, streamData.shots || 1);
        const burstTime = Math.max(1, (streamData.burstTime || 5) | 0);
        const length = Math.sqrt(Math.pow(dstX - srcX, 2) + Math.pow(dstY - srcY, 2));
        const TILE = (typeof window !== 'undefined' && window.dungeon && window.dungeon.tamanhoBloco) || 24;
        const spd = Math.max(0, Number(speedTilesSeg) || Number(streamData.speed) || 0);
        const pxPerTick = spd > 0 ? (spd * TILE / 60) : 4;
        const travelTicks = Math.max(10, Math.floor(length / Math.max(0.1, pxPerTick)));
        const list = [];
        for (let i = 0; i < shots; i++) {
            const shot = {
                sx: srcX + ((streamData.startDistance || 8) * Math.cos(Math.atan2(dstY - srcY, dstX - srcX))) | 0,
                sy: srcY + ((streamData.startDistance || 8) * Math.sin(Math.atan2(dstY - srcY, dstX - srcX))) | 0,
                tx: dstX, ty: dstY,
                totalTicks: travelTicks,
                delay: i * burstTime,
                alpha: (streamData.alpha != null ? streamData.alpha / 255 : 1),
                data: streamData
            };
            list.push(shot);
        }
        return list;
    }

    // OnIntro canônico (PMDO, CharAction.cs OnIntro): toca cada PreAction em SEQUÊNCIA.
    // O motor original faz yield de fx.Delay DEPOIS de tocar cada FX, e só então começa
    // a ação em si (ReleaseHitboxes/PassEmitter — o ActionFX). Portanto os delays são
    // cumulativos: FX0 no t=0, espera delay0; FX1 no t=delay0, e assim por diante.
    // Retorna o total em ticks — desloca tudo que vem depois (ActionFX, stream, explosão).
    _dispararPreActions(preActions, positions, pularSom = false) {
        let t = 0;
        for (const pre of (preActions || [])) {
            if (!pre) continue;
            const delay = Math.max(0, Number(pre.delay) || 0);
            const abs = !!pre.absoluteDelay;
            // pularSom: o som de partida já tocou no início da investida (DashAction) —
            // o VFX do hit não repete (os emitters do PreActions continuam ativos)
            const tPre = abs ? delay : t;
            if (pre.sound && !pularSom) this._agendar(tPre, () => this._tocarSfx(pre.sound));
            for (const em of (pre.emitters || [])) {
                if (!em || !em.animIndex) continue;
                // Canônico: PreActions com FiniteOverlayEmitter cobrem a tela inteira — dispatcha para overlayFX
                if (em.overlay && em.overlay.isOverlay) {
                    this._agendar(tPre, () => this._dispararOverlay(em, positions.atacante));
                    continue;
                }
                // Canônico FiniteGatherEmitter (Hidden Power, Recover, Stockpile...): convergem no alvo.
                if (em.gather) { this._dispararGather(em, positions.dstPos, positions.srcPos, tPre); continue; }
                // Canônico: respeita o field useDest do emitter — true = caster (srcPos), false/omitido = alvo (Origin)
                // PreActions acontecem na fase de preparo, enquanto a acao prepara:
                // useDest=false/indefinido = Origin (o ATOR); useDest=true = Destination
                // (onde a explosao vai acontecer - unico caso no dump: Boomburst 586).
                const pos = em.useDest === true ? positions.dstPos : positions.srcPos;
                this._agendar(tPre, () => this._dispararEmitter(em, pos));
            }
            t = abs ? Math.max(t, delay) : (t + delay);
        }
        return t;
    }

    // Aromatherapy (312): referencia visual do dono (PMD RB). Tres sprites nacem
    // no caster, sobem cerca de 20px e descem devagar ate tocar o caster de novo:
    // Petal_Dance_Back + Petal_Dance_Front, com Petal_Dance_Flower_Pink no meio.
    // O StreamEmitter canonico do PMDO so tem Petal_Dance_Front e nao reproduz
    // esse arco, entao este e um caminho especifico da skill 312. O trajeto usa o
    // arco parabolico do motor (altura = 4*hMax*t*(1-t), pico de hMax em t=0.5).
    _dispararAromatherapyPetalas(srcPos, delayBase) {
        if (!srcPos) return;
        const picoAltura = 20;  // px acima do caster (LocHeight canonico)
        const tempoArco = 44;   // ticks: sobe ~22 e desce ~22, ate tocar o caster
        const x = srcPos.x, y = srcPos.y;
        const dir = srcPos.dir != null ? srcPos.dir : 2;
        // cycles altos o suficiente para nenhuma camada esgotar os frames antes
        // do arco terminar; lifeTicks encerra as tres juntas logo apos o pouso.
        const camadas = [
            { animIndex: 'Petal_Dance_Back',        frameTime: 3, startFrame: 3, endFrame: 30, cycles: 1, layer: 1, offsetX: -4 },
            { animIndex: 'Petal_Dance_Front',       frameTime: 3, startFrame: 3, endFrame: 30, cycles: 1, layer: 2, offsetX: 4 },
            { animIndex: 'Petal_Dance_Flower_Pink', frameTime: 3, startFrame: 0, endFrame: 7,  cycles: 4, layer: 2, offsetX: 0 }
        ];
        for (const c of camadas) {
            this._agendar(delayBase, () => this._dispararEmitter({
                animIndex: c.animIndex,
                animType: 'ParticleAnim',
                animDir: 0,                   // pose frontal da queda das petalas
                frameTime: c.frameTime,
                startFrame: c.startFrame,
                endFrame: c.endFrame,
                alpha: 255,
                layer: c.layer,
                cycles: c.cycles,
                locHeight: 0
            }, { x: x + c.offsetX, y, dir }, {
                move: { sx: x + c.offsetX, sy: y, tx: x, ty: y },
                moveTicks: tempoArco,
                arco: { hMax: picoAltura, ticks: tempoArco },
                lifeTicks: tempoArco + 2
            }));
        }
    }

    // Fase 3 canonica (ProjectileAction.RayCount + Boomerang):
    //   rays: 0=One, 1=Three, 2=FourCross, 3=Five, 4=Eight (direcoesDosRaios em attackArea.js).
    //   Cada raio nasce no caster e viaja a MESMA distancia do stream base, na sua direcao.
    //   boomerang (so Bonemerang 155 no dump): ida src->dst e volta dst->src.
    // Sem ficha/hitbox (legado), cai no stream unico de sempre.
    _dispararStreamsCanonicos(skill, srcPos, dstPos, idSkill) {
        if (!skill || !skill.stream) return;
        const ficha = (typeof window !== 'undefined' && window.SKILLS_HITBOX_FULL && idSkill != null)
            ? window.SKILLS_HITBOX_FULL[String(idSkill)] : null;
        const rays = ficha ? (Number(ficha.rays) || 0) : 0;
        const boomerang = !!(ficha && ficha.boomerang);
        const dir0 = (srcPos && srcPos.dir != null) ? (srcPos.dir | 0) : 2;
        const dist = Math.sqrt(Math.pow(dstPos.x - srcPos.x, 2) + Math.pow(dstPos.y - srcPos.y, 2));
        const travelTicks = Math.max(10, Math.floor(dist / 4));
        const dirs = (typeof window !== 'undefined' && typeof window.direcoesDosRaios === 'function')
            ? window.direcoesDosRaios(dir0, rays) : [dir0];
        const vetor = (typeof window !== 'undefined' && typeof window.vetorDoOlhar === 'function')
            ? window.vetorDoOlhar : null;
        for (const d of dirs) {
            let destino = dstPos;
            if (d !== dir0 && vetor) {
                const v = vetor(d);
                destino = { x: Math.round(srcPos.x + (Number(v.dx) || 0) * dist), y: Math.round(srcPos.y + (Number(v.dy) || 0) * dist), dir: d };
            }
            const spd = Number(skill.speed) || 0;
            this._dispararStream(skill.stream, { x: srcPos.x, y: srcPos.y, dir: d }, destino, spd);
            if (boomerang) {
                // Volta: mesma linha no sentido oposto, com a direcao do sprite invertida.
                const dirVolta = (d + 4) & 7;
                this._agendar(travelTicks, () => this._dispararStream(
                    skill.stream,
                    { x: destino.x, y: destino.y, dir: dirVolta },
                    { x: srcPos.x, y: srcPos.y, dir: dirVolta }, spd));
            }
        }
    }

    _dispararStream(stream, src, dst, speedTilesSeg = 0) {        const shots = this._criarStream(src.x, src.y, dst.x, dst.y, stream, speedTilesSeg);
        const dirReuso = (src && src.dir != null) ? src.dir : 2;
        for (const shot of shots) {
            this._agendar(shot.delay, () => {
                const emName = stream.animIndex;
                if (!emName) return;
                this._dispararEmitter({
                    animIndex: emName,
                    animType: stream.animType || 'ParticleAnim',
                    frameTime: stream.frameTime || 2,
                    // Campos canonicos do StreamEmitter preservados pelo exportador:
                    // LocHeight (Aromatherapy=20, Scald=5) e a faixa de frames.
                    locHeight: stream.locHeight || 0,
                    startFrame: stream.startFrame != null ? stream.startFrame : -1,
                    endFrame: stream.endFrame != null ? stream.endFrame : -1,
                    alpha: stream.alpha != null ? stream.alpha : 255,
                    layer: stream.layer || 2,
                    animDir: stream.animDir != null ? stream.animDir : -1,
                    animFlip: stream.animFlip ?? 0,
                    cycles: stream.cycles ?? 0,
                    totalTime: stream.totalTime ?? 0,
                    scale: stream.scale,
                    frameSeq: Array.isArray(stream.frameSeq) ? stream.frameSeq.slice() : undefined,
                    offsetX: stream.offsetX ?? 0,
                    offsetY: stream.offsetY ?? 0
                }, {
                    x: shot.sx, y: shot.sy, dir: dirReuso
                }, { move: shot, moveTicks: shot.totalTicks, delay: 0 });
            });
        }
    }

    // TileFX canônico: colunas de luz caem nos tiles atingidos (Lightning via Shock Wave/Thunder,
    // Column_* via Aurora/Prismatic/Judgment). Chamado no hitFrame por ALVO atingido.
    playSkillTileFx(idSkill, alvos, atacante, opcoes = {}) {
        try {
            if (!Array.isArray(alvos) || !alvos.length || idSkill == null) return;
            const skill = this._skillsEmitterFx && this._skillsEmitterFx[String(idSkill)];
            const tileFxList = Array.isArray(skill && skill.tileFx) ? skill.tileFx.slice() : [];
            // TileEmitter de hitbox: fase explícita de hit/tile (não explosão).
            const te = skill && (skill.tileEmitter || skill.actionTileEmitter);
            if (te && typeof te === 'object' && te.animIndex) tileFxList.push(te);
            if (!skill || !tileFxList.length) return;
            const fallbackDir = (atacante && Number.isFinite(atacante.linha)) ? atacante.linha : 2;
            const lagBase = (opcoes && opcoes.semLag) ? 0 : Math.max(0, Math.floor(skill.lagBehind || 0));
            const lag = lagBase + Math.max(0, Number(opcoes.delayExtra) || 0);
            for (const em of tileFxList) {
                if (this._beamInfo(em.animIndex)) { this._dispararBeam(em, positionsDst(em, alvos, atacante)); continue; }
                // Canônico FiniteGatherEmitter (Absorb/Giga Drain/...): partículas do alvo
                // viajam até o caster (useDest: true) em TravelTime ticks; ao fim, o pulso
                // Circle_Small_Yellow_Out toca no destino (dentro do _dispararGather).
                if (em.gather) {
                    const a0 = alvos[0];
                    const sx = (a0 && Number.isFinite(a0.pixelX)) ? a0.pixelX + 12 : 0;
                    const sy = (a0 && Number.isFinite(a0.pixelY)) ? a0.pixelY + 12 : 0;
                    const tx = (atacante && Number.isFinite(atacante.pixelX)) ? atacante.pixelX + 12 : 0;
                    const ty = (atacante && Number.isFinite(atacante.pixelY)) ? atacante.pixelY + 12 : 0;
                    this._dispararGather(em, { x: sx, y: sy, dir: fallbackDir }, { x: tx, y: ty, dir: fallbackDir }, lag);
                    continue;
                }
                this._dispararListEmitters([em], positions(em, alvos, atacante, fallbackDir), lag);
            }
            function positions(em, alvos, atacante, dir) {
                const posAtacante = { x: (atacante && Number.isFinite(atacante.pixelX)) ? atacante.pixelX + 12 : 0, y: (atacante && Number.isFinite(atacante.pixelY)) ? atacante.pixelY + 12 : 0, dir };
                const posAlvo = alvos[0] ? { x: (alvos[0] && Number.isFinite(alvos[0].pixelX)) ? alvos[0].pixelX + 12 : 0, y: (alvos[0] && Number.isFinite(alvos[0].pixelY)) ? alvos[0].pixelY + 12 : 0, dir } : posAtacante;
                // Canônico: useDest=true → caster (Destination do emitter); false/omitido → tile alvo (Origin)
 return em.useDest ? { srcPos: posAtacante, dstPos: posAtacante } : { srcPos: posAtacante, dstPos: posAlvo };
            }
            function positionsDst(em, alvos, atacante) {
                const a = alvos[0];
                const p = { x: a && Number.isFinite(a.pixelX) ? a.pixelX + 12 : 0, y: a && Number.isFinite(a.pixelY) ? a.pixelY + 12 : 0, dir: 2 };
                return em.useDest ? { x: (atacante && Number.isFinite(atacante.pixelX)) ? atacante.pixelX + 12 : 0, y: (atacante && Number.isFinite(atacante.pixelY)) ? atacante.pixelY + 12 : 0, dir: 2 } : p;
            }
        } catch (e) {
            console.warn('[EFFECT] playSkillTileFx falhou:', idSkill, e);
        }
    }

    // `.beam` canônico (RogueEssence BeamSheet): Head na SQM do alvo, Body repetido PARA CIMA
    // até sair da tela (DrawColumn). Head/Tail NÃO transformam — o Beam só desenha Head + corpo.
    _beamInfo(nome) {        const src = (typeof window !== 'undefined' && window.BEAMS_FX) || null;
        if (!src || typeof src !== 'object') return null;
        return src[nome] || null;
    }
    _dispararBeam(em, dstPos) {
        if (!em || !this._beamInfo(em.animIndex)) return false;
        const cima = dstPos.y - 7 * 24; // 7 SQMs acima — o raio vem do céu
        this._beamFx.push({
            nome: em.animIndex, frame: 0, frameTick: 0,
            frameTime: Math.max(1, (em.frameTime ?? 3) | 0) | 0,
            lifetime: 0, layer: (em.layer ?? 2) | 0, locHeight: (em.locHeight ?? 0) | 0,
            totalFrames: this._beamInfo(em.animIndex).totalFrames,
            x: dstPos.x, y: cima, yCeu: cima, yAlvo: dstPos.y,
            mode: 'descend', speed: Math.max(10, Math.round((7 * 24) / 16)), // ~16 ticks descendo
            settleTicks: 0,
            dir: dstPos.dir ?? 2,
            alpha: em.alpha != null ? (em.alpha / 255) : 1
        });
        return true;
    }
    // WaveMotionAction canônico (RogueEssence CharAction.cs + Hitbox.cs BeamSweepHitbox):
    // o "tiro" NÃO é um emitter de partículas — é o próprio beam (BeamAnimData) desenhado
    // pela hitbox. A cauda nasce 1 SQM à frente do centro do caster, o corpo é esticado até
    // a distância percorrida e a cabeça fica na ponta. O feixe avança a Speed tiles/segundo
    // (Speed=10 -> 4 px por tick a 60fps), anima o frame a cada FrameTime ticks e permanece
    // imóvel por Linger ticks ao alcançar o Range (Finished da BeamSweepHitbox).
    _dispararBeamHorizontal(idSkill, atacante, dirForcada) {
        if (!atacante) return false;
        const full = (typeof window !== 'undefined' && window.SKILLS_HITBOX_FULL)
            ? window.SKILLS_HITBOX_FULL[String(idSkill)] : null;
        const anim = full && full.anim;
        if (!anim || !anim.animIndex) return false;
        const info = this._beamInfo(anim.animIndex);
        if (!info) return false;
        const dir = Number.isFinite(Number(dirForcada))
            ? (Number(dirForcada) | 0)
            : ((Number.isFinite(atacante.linha) ? Number(atacante.linha) : 2) | 0);
        const v = (typeof window !== 'undefined' && typeof window.vetorDoOlhar === 'function')
            ? window.vetorDoOlhar(dir) : { dx: 1, dy: 0 };
        const alphaBase = (anim.alpha != null && Number(anim.alpha) > 0) ? (Number(anim.alpha) / 255) : 1;
        const rangeTiles = Math.max(1, Number(full.range) || 1);
        const speedTiles = Math.max(1, Number(full.speed) || 10);
        this._beamFx.push({
            mode: 'sweep',
            nome: anim.animIndex,
            frame: 0, frameTick: 0,
            frameTime: Math.max(1, Number(anim.frameTime) || 2) | 0,
            totalFrames: Math.max(1, Number(info.totalFrames) || 1),
            alpha: Math.max(0, Math.min(1, alphaBase)),
            layer: 2,
            x: (Number.isFinite(atacante.pixelX) ? atacante.pixelX : 0) + 12,
            y: (Number.isFinite(atacante.pixelY) ? atacante.pixelY : 0) + 12,
            dx: Number(v.dx) || 0,
            dy: Number(v.dy) || 0,
            dir,
            dist: 0,
            maxDist: rangeTiles * 24,
            pxPorTick: (speedTiles * 24) / 60, // FrameTick: speed * TileSize / MAX_FPS
            linger: Math.max(0, Number(full.linger) || 0),
            settleTicks: 0
        });
        return true;
    }
    _atualizarBeams() {
        if (!this._beamFx.length) return;
        for (const b of this._beamFx) {
            b.lifetime++;
            b.frameTick++;
            if (b.frameTick >= b.frameTime) { b.frameTick = 0; b.frame = (b.frame + 1) % Math.max(1, b.totalFrames); }
            // Descendo do céu: velocidade constante até atingir o alvo
            if (b.mode === 'descend') {
                b.y += b.speed;
                if (b.y >= b.yAlvo) { b.y = b.yAlvo; b.mode = 'settle'; b.settleTicks = 0; }
            } else if (b.mode === 'settle') {
                b.settleTicks++;
                if (b.settleTicks > 14) b.alpha = Math.max(0, b.alpha - 0.08);
            } else if (b.mode === 'sweep') {
                // Avanço horizontal canônico: cresce até o Range e fica imóvel por Linger ticks.
                b.dist = Math.min(b.maxDist, b.dist + b.pxPorTick);
                if (b.dist >= b.maxDist) {
                    b.settleTicks++;
                    if (b.settleTicks > b.linger) b.alpha = 0;
                }
            } else if (b.mode === 'column') {
                // ColumnAnim.cs: vive FrameTime * TotalFrames * Cycles ticks.
                if (b.lifetime >= Math.max(1, b.totalFrames) * Math.max(1, b.frameTime)) b.alpha = 0;
            }
        }
        this._beamFx = this._beamFx.filter(b => b.alpha > 0);
    }
    _desenharBeams(ctx, layerMin = 0, layerMax = 99) {
        if (!this._beamFx.length) return;
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        for (const b of this._beamFx) {
            if (b.layer < layerMin || b.layer > layerMax) continue;
            const info = this._beamInfo(b.nome);
            if (!info) continue;
            const img = this._obterImg(info.png);
            if (!img || !img.complete || img.naturalWidth === 0) continue;
            const f = Math.min(b.frame, info.head.length - 1);
            const head = info.head[f], body = info.body[f];
            // ColumnAnim (BeamSheet.DrawColumn): head centrado na posicao e body
            // repetido para CIMA ate sair da tela. Usado pela trap_slow (Column_Pink).
            if (b.mode === 'column') {
                const hx = Math.round(b.x - head[2] / 2);
                const hy = Math.round(b.y - head[3] / 2 - (b.locHeight || 0));
                ctx.globalAlpha = Math.max(0, Math.min(1, b.alpha));
                ctx.drawImage(img, head[0], head[1], head[2], head[3], hx, hy, head[2], head[3]);
                const bx = Math.round(b.x - body[2] / 2);
                const altura = 760;
                ctx.drawImage(img, body[0], body[1], body[2], body[3], bx, hy - altura, body[2], altura);
                continue;
            }
            // WaveMotionAction canônico (BeamSheet.DrawBeam): cauda 1 SQM à frente do centro
            // do caster, corpo esticado ao longo do comprimento percorrido e cabeça na ponta.
            // O espaço local usa +Y como a direção do golpe (espaço nativo do beam sheet).
            if (b.mode === 'sweep') {
                const tail = info.tail[f];
                const comprimento = Math.max(0, b.dist - 12); // length = DistanceTraveled - TileSize/2
                const ang = Math.atan2(b.dy, b.dx);
                ctx.save();
                ctx.translate(b.x, b.y);
                ctx.rotate(ang - Math.PI / 2);
                ctx.globalAlpha = Math.max(0, Math.min(1, b.alpha));
                // Tail: centro em 1 SQM (24 px) à frente do caster, sem escala.
                ctx.drawImage(img, tail[0], tail[1], tail[2], tail[3],
                    -tail[2] / 2, 24 - tail[3] / 2, tail[2], tail[3]);
                // Body: tira 32x1 esticada ao longo do comprimento (escala 1 x length).
                if (comprimento > 0) {
                    ctx.drawImage(img, body[0], body[1], body[2], body[3],
                        -body[2] / 2, 24, body[2], comprimento);
                }
                // Head: centro na ponta (length + offset - 1), sem escala.
                ctx.drawImage(img, head[0], head[1], head[2], head[3],
                    -head[2] / 2, 24 + comprimento - 1 - head[3] / 2, head[2], head[3]);
                ctx.restore();
                continue;
            }
            // Enquanto desce: desenha a cabeça na posição animada + um traço fino do céu até a cabeça
            if (b.mode === 'descend') {
                const hx = Math.round(b.x - head[2] / 2);
                const hy = Math.round(b.y - head[3] / 2);
                // Traço fino (raio do céu): gradiente branco→transparente do topo até a cabeça
                const g = ctx.createLinearGradient(0, hy - 720, 0, hy + head[3]);
                g.addColorStop(0, 'rgba(255, 255, 200, 0)');
                g.addColorStop(0.5, 'rgba(255, 240, 150, 0.85)');
                g.addColorStop(1, 'rgba(255, 255, 255, 1)');
                ctx.globalAlpha = b.alpha;
                ctx.fillStyle = g;
                ctx.fillRect(Math.round(b.x - 1), hy - 720, 2, 720 + head[3] / 2);
                ctx.drawImage(img, head[0], head[1], head[2], head[3], hx, hy, head[2], head[3]);
            } else {
                // Settle: coluna "flash" sobre o alvo (head + body curto repetido para CIMA)
                const top = Math.round(b.y - head[3] * 0.7);
                const hx = Math.round(b.x - head[2] / 2);
                ctx.globalAlpha = b.alpha;
                ctx.drawImage(img, head[0], head[1], head[2], head[3], hx, top, head[2], head[3]);
                let by = top - body[3];
                const largura = body[2];
                const bx = Math.round(b.x - largura / 2);
                const passo = Math.max(1, body[3]);
                for (let i = 0; i < 6; i++) {
                    ctx.drawImage(img, body[0], body[1], body[2], body[3], bx, by, largura, body[3]);
                    by -= passo;
                }
            }
        }
        ctx.globalAlpha = 1;
        ctx.restore();
    }

    // Canônico FiniteGatherEmitter (RogueEssence): as partículas nascem em volta do alvo
    // (Origin) e viajam até o Destination (UseDest: true → caster; false → convergem para o Origin).
    // Cada burst dispara ParticlesPerBurst partículas num ângulo aleatório por TravelTime ticks.
    _dispararGather(em, alvoPos, atacantePos, delayTicks = 0) {
        if (!alvoPos) alvoPos = atacantePos;
        const useDest = em.useDest !== false;
        const startDist = Math.max(0, Number(em.startDistance) || 0);
        const startVar = Math.max(0, Number(em.startVariance) || 0);
        const totalTicks = Math.max(1, (em.travelTime | 0) || 30);
        const bursts = Math.max(1, Number(em.bursts) || 1);
        const ppb = Math.max(1, Number(em.particlesPerBurst) || 1);
        const burstTime = Math.max(1, Number(em.burstTime) || 1);
        const dir = (alvoPos.dir != null) ? alvoPos.dir : 2;
        for (let b = 0; b < bursts; b++) {
            this._agendar(delayTicks + b * burstTime, () => {
                for (let i = 0; i < ppb; i++) {
                    const angle = Math.random() * Math.PI * 2;
                    const dist = startDist + (startVar > 0 ? Math.floor(Math.random() * (startVar + 1)) : 0);
                    const sx = Math.round(alvoPos.x + Math.cos(angle) * dist);
                    const sy = Math.round(alvoPos.y + Math.sin(angle) * dist);
                    const tx = useDest ? atacantePos.x : alvoPos.x;
                    const ty = useDest ? atacantePos.y : alvoPos.y;
                    const move = { sx, sy, tx, ty, totalTicks, delay: 0, alpha: 1, data: em };
                    this._dispararEmitter(em, { x: sx, y: sy, dir }, { move, moveTicks: totalTicks, delay: 0 });
                }
            });
        }
        // Circle_Small_Yellow_Out (observado no PMD): toca apenas nos drenos (as bolinhas
        // chegam no caster). Nao toca nos gathers de converge (Recover, Hidden Power, Stockpile).
        if (useDest) {
            this._agendar(delayTicks + totalTicks, () => this._dispararEmitter(
                { animIndex: 'Circle_Small_Yellow_Out', animType: 'StaticAnim', frameTime: 3, startFrame: -1, endFrame: -1, alpha: 255, layer: 2, cycles: 1, totalTime: 0, locHeight: 0 },
                { x: atacantePos.x, y: atacantePos.y, dir }));
        }
    }

    obterTipoEmitter(em) {
        if (!em || typeof em !== 'object') return '';
        const t = em.$type || em.emitterType || em.type || '';
        return String(t);
    }

    registrarEmitterHandler(tipo, fn) {
        const k = String(tipo || '').trim();
        if (!k || typeof fn !== 'function') return false;
        this._emitterHandlers.set(k, fn);
        return true;
    }

    _numOu(v, def) {
        const n = Number(v);
        return Number.isFinite(n) ? n : def;
    }

    // Secoes brutas de IntroFX que o exportador achatou para ParticleAnim.
    // Mantem o indice original para evitar desenhar o mesmo FX duas vezes.
    _obterSwingIntroFX(idSkill) {
        const t = (typeof window !== 'undefined' && window.SKILLS_BATTLE_DATA && typeof window.SKILLS_BATTLE_DATA === 'object')
            ? window.SKILLS_BATTLE_DATA[String(idSkill)] : null;
        const lista = (t && t.data && Array.isArray(t.data.introFX)) ? t.data.introFX : [];
        const out = [];
        for (let i = 0; i < lista.length; i++) {
            const sec = lista[i];
            const tipo = this.obterTipoEmitter(sec && sec.Emitter);
            if (tipo && tipo.indexOf('SwingSwitchEmitter') >= 0) out.push({ indice: i, secao: sec, emitter: sec.Emitter });
        }
        return out;
    }

    // SwingAnim.cs: arco de ida e volta com pico em AxisRatio * distancia.
    // Usa a primitiva de arco existente em _dispararEmitter; sem sprite, retorna sem erro.
    _dispararSwingSwitchEmitter(em, positions, baseDelay) {
        const tipo = this.obterTipoEmitter(em);
        if (!tipo || tipo.indexOf('SwingSwitchEmitter') < 0) return false;
        const anim = em.Anim || {};
        const animIndex = anim.AnimIndex || em.animIndex;
        if (!animIndex) return false;
        const rot = Math.max(1, Math.floor(this._numOu(em.RotationTime, 20)));
        const ratioRaw = this._numOu(em.AxisRatio, 0.5);
        const ratio = ratioRaw > 0 ? ratioRaw : 0.5;
        const src = (positions && positions.srcPos) || { x: 0, y: 0, dir: 2 };
        const dst = (positions && positions.dstPos) || src;
        // SwingSwitchEmitter.cs: Origem/Destino + Dir.GetLoc() * Offset (deslocamento
        // espacial, nao atraso). Amount/StreamTime nao aparecem no Update canonico.
        const dir = src.dir != null ? src.dir : (dst.dir != null ? dst.dir : 2);
        const vRaw = (typeof window !== 'undefined' && typeof window.vetorDoOlhar === 'function')
            ? window.vetorDoOlhar(dir) : { dx: 0, dy: 1 };
        const vx = Number(vRaw && (vRaw.x != null ? vRaw.x : vRaw.dx)) || 0;
        const vy = Number(vRaw && (vRaw.y != null ? vRaw.y : vRaw.dy)) || 0;
        const tile = (typeof window !== 'undefined' && window.dungeon && window.dungeon.tamanhoBloco) || 24;
        const desloc = Math.trunc(this._numOu(em.Offset, 0)) * tile;
        const sx = this._numOu(src.x, 0) + vx * desloc;
        const sy = this._numOu(src.y, 0) + vy * desloc;
        const tx = this._numOu(dst.x, 0) + vx * desloc;
        const ty = this._numOu(dst.y, 0) + vy * desloc;
        const dx = tx - sx;
        const dy = ty - sy;
        const hMax = Math.round(Math.sqrt(dx * dx + dy * dy) * ratio);
        const layer = Math.floor(this._numOu(em.Layer, 2));
        const cfg = {
            animIndex,
            animType: 'ParticleAnim',
            frameTime: Math.max(1, Math.floor(this._numOu(anim.FrameTime, 3))),
            startFrame: Math.floor(this._numOu(anim.StartFrame, -1)),
            endFrame: Math.floor(this._numOu(anim.EndFrame, -1)),
            animDir: Math.floor(this._numOu(anim.AnimDir, -1)),
            alpha: Math.floor(this._numOu(anim.Alpha, 255)),
            animFlip: Math.floor(this._numOu(anim.AnimFlip, 0)),
            layer: layer > 0 ? layer : 2,
            cycles: 1,
            totalTime: 0,
            locHeight: this._numOu(em.LocHeight, 0),
            emitterType: 'SwingSwitchEmitter'
        };
        const atraso = Math.max(0, Math.floor(this._numOu(baseDelay, 0)));
        const arco = { hMax, ticks: rot };
        const optsBase = { delay: atraso, lifeTicks: rot, moveTicks: rot, arco };
        this._dispararEmitter(cfg, { x: sx, y: sy, dir }, {
            ...optsBase,
            move: { sx, sy, tx, ty }
        });
        this._dispararEmitter(cfg, { x: tx, y: ty, dir }, {
            ...optsBase,
            move: { sx: tx, sy: ty, tx: sx, ty: sy }
        });
        return true;
    }

    _dispararEmitterGenerico(em, positions, baseDelay, coneDirs) {
        const tipo = this.obterTipoEmitter(em);
        if (!tipo) return false;
        const curto = tipo.split(',')[0].split('.').pop();
        const handler = this._emitterHandlers.get(tipo) || this._emitterHandlers.get(curto);
        if (handler) {
            try { return !!handler.call(this, em, positions, baseDelay, coneDirs, tipo); } catch (_) { return false; }
        }
        return false;
    }

    _dispararListEmitters(emList, positions, baseDelay, coneDirs, skillId = null, trajeto = null, areaLimitOverride = null) {        // positions: { srcPos, dstPos } — em.useDest ditada pelo dump canônico
        // Canônico (RogueEssence/Hitbox.cs): SetupEmit(MapLoc, user.MapLoc) — o Origin é o tile do
        // hitbox (onde o golpe toca), o Destination é o caster. UseDest=true → caster; false/omitido → alvo.
        for (const em of (emList || [])) {
            if (!em) continue;
            // Item 4: registro generico por $type/tipo antes do fallback.
            if (this._dispararEmitterGenerico(em, positions, baseDelay, coneDirs)) continue;
            const tipoEm = this.obterTipoEmitter(em) || em.emitterType || '';
            const curtoEm = String(tipoEm).split(',')[0].split('.').pop();
            if (/Release\w*Emitter$/.test(curtoEm) || /AreaEmitter$/.test(curtoEm) || /FountainEmitter$/.test(curtoEm)) {
                const pos0 = em.useDest ? positions.srcPos : positions.dstPos;
                const centro = { pixelX: (Number(pos0 && pos0.x) || 0) - 12, pixelY: (Number(pos0 && pos0.y) || 0) - 12 };
                const dirAtk = (positions.srcPos && Number.isFinite(positions.srcPos.dir)) ? positions.srcPos.dir
                    : ((positions.dstPos && Number.isFinite(positions.dstPos.dir)) ? positions.dstPos.dir : 2);
                const emDisp = (areaLimitOverride == null) ? em : Object.assign({}, em, { _areaLimitOverride: areaLimitOverride });
                this._agendar(baseDelay, () => this._dispararAreaFx(emDisp, centro, dirAtk, skillId, trajeto));
                continue;
            }
            if (!em.animIndex) {
                const tipo = this.obterTipoEmitter(em);
                if (tipo && !this._emitterTiposAvisados.has(tipo)) {
                    this._emitterTiposAvisados.add(tipo);
                    try { console.warn('[EFFECT] emitter sem animIndex/handler:', tipo); } catch (_) {}
                }
                continue;
            }
            // Canônico: FiniteOverlayEmitter é tela inteira (Leaf Storm, Blizzard, Psychic...) —
            // ignora useDest/position e dispara a overlayFX no canvas, pendurada ao dono (atacante).
            if (em.overlay && em.overlay.isOverlay) {
                this._agendar(baseDelay, () => this._dispararOverlay(em, positions.atacante));
                continue;
            }
            // Canônico FiniteGatherEmitter (Absorb/Giga Drain/...): partículas saem do alvo e viajam até o caster.
            if (em.gather) { this._dispararGather(em, positions.dstPos, positions.srcPos, baseDelay); continue; }
            // Regra do dono do jogo (2026-11-18): MoveTo que DESCE cai no tile do alvo,
            // mesmo quando o dump marca useDest=false. No PMDO o ActionFX é emitido pelo
            // PassEmitter em owner.MapLoc (o caster), o que fazia Print_Foot (Stomp),
            // Hammer_Arm_Fist, Crush_Grip_Hand e Gigaton_Hammer caírem no próprio usuário.
            const desceMoveTo = (em.emitterType === 'MoveTo')
                && Number.isFinite(Number(em.heightStart))
                && Number.isFinite(Number(em.heightEnd))
                && Number(em.heightEnd) < Number(em.heightStart);
            const pos0 = desceMoveTo ? positions.dstPos : (em.useDest ? positions.srcPos : positions.dstPos);
            const pos = (Array.isArray(coneDirs) && coneDirs.length) ? Object.assign({}, pos0, { dir: coneDirs[Math.floor(Math.random() * coneDirs.length)] }) : pos0;
            const bursts = (em.bursts != null && em.bursts > 1) ? Math.floor(em.bursts) : 1;
            const burstTime = (em.burstTime != null) ? Math.max(1, Math.floor(em.burstTime)) : 0;
            for (let b = 0; b < bursts; b++) {
             this._agendar(baseDelay + b * burstTime, () => this._dispararEmitter(em, pos));
            }
        }
    }

    // Ponto de entrada pública: a skill id é disparada pelo motor de combate.
    // opcoes.pularPreActionsSound: o som de partida (PreActions) já foi tocado no
    // início da investida (DashAction) — evita o VFX repetir o mesmo som no hit.
    playSkillVfx(idSkill, atacante, alvo, opcoes = {}) {
        try {
            const skill = this._skillsEmitterFx && this._skillsEmitterFx[String(idSkill)];
            // Fallback: use a table legada (skills_fx.json partículas básicas)
            if (!skill) {
                const legacy = this._skillsFx && this._skillsFx[String(idSkill)];
                if (legacy) {
                    return this._playSkillVfxLegacy(idSkill, atacante, alvo, legacy, opcoes);
                }
                return;
            }

            const ax = (atacante && Number.isFinite(atacante.pixelX)) ? atacante.pixelX + 12 : 12;
            const ay = (atacante && Number.isFinite(atacante.pixelY)) ? atacante.pixelY + 12 : 12;
            const dir0 = (atacante && Number.isFinite(atacante.linha)) ? atacante.linha : 2;
            // Sem alvo (golpe no ar): o FX vai para o SQM a frente na direcao de olhar,
            // nao sobre o caster - canonico PMDO (a acao acontece na direcao, erra o alcance).
            const vDir0 = (typeof window !== 'undefined' && typeof window.vetorDoOlhar === 'function') ? window.vetorDoOlhar(dir0) : { dx: 1, dy: 0 };
            const tx = (alvo && Number.isFinite(alvo.pixelX)) ? alvo.pixelX + 12 : ax + vDir0.dx * 24;
            const ty = (alvo && Number.isFinite(alvo.pixelY)) ? alvo.pixelY + 12 : ay + vDir0.dy * 24;
            const dir = dir0;

            const srcPos = { x: ax, y: ay, dir };
            // dstPos = centro do tile do alvo (Origin do hitbox). Sem alvo, o tile a
            // frente na direcao de olhar (a acao acontece na direcao).
            // NAO deslocar AreaAction "1 SQM a frente": o PassEmitter canônico usa
            // owner.MapLoc (o proprio SQM do caster) e a explosao cai no tile do alvo.
            const dstPos = { x: tx, y: ty, dir };

            const positions = { srcPos, dstPos, atacante };
            const fxFicha = (typeof window !== 'undefined' && window.SKILLS_AUTO && window.SKILLS_AUTO[String(idSkill)]) ? window.SKILLS_AUTO[String(idSkill)] : null;
            // Posicao do PassEmitter (ActionFX) — CharAction.cs:
            //   PassEmitter: origin = owner.MapLoc + HitOffset (mesmo SQM do caster)
            //   emitter.SetupEmit(origin, origin, owner.CharDir)
            // Origem e destino sao o caster; o alvo NAO interfere no ActionFX.
            const actionFxPos = { srcPos, dstPos: srcPos, atacante };

            // PMDO canônico (Character.PerformBattleAction): PassEmitter (ActionFX) e o
            // HitboxAction.Emitter só disparam no ActionPassed da pose do atacante.
            // A pose já pode estar correndo (o SkillLogic inicia a pose antes de chamar
            // o VFX) — soma os ticks que faltam para o ActionPassed.
            const aPassVfx = atacante && atacante.currentAction;
            const ticksAtePassedVfx = (aPassVfx && Number(aPassVfx.hitTimeTicks) > 0)
                ? Math.max(0, Number(aPassVfx.hitTimeTicks || 0) - Number(aPassVfx.actionTimeTicks || 0))
                : 0;

            // Rajada isolada (strike de skill de projétil): toca só o stream e o
            // som do disparo, sem repetir PreActions/pose-FX/explosão a cada golpe.
            if (opcoes.somenteStream) {
                if (Number(idSkill) === 312 && !opcoes.pularStream) this._dispararAromatherapyPetalas(srcPos, 0);
                else if (skill.stream && !opcoes.pularStream) this._dispararStreamsCanonicos(skill, srcPos, dstPos, idSkill);
                if (skill.actionFx && skill.actionFx.sound) this._agendar(0, () => this._tocarSfx(skill.actionFx.sound));
                return;
            }

                        // 0.5 IntroFX canónico (Data.IntroFX do dump): FX de ABERTURA do golpe —
            // toca no início da ação, antes dos PreActions (o wind-up do ataque).
            if (Array.isArray(skill.introFx) && skill.introFx.length) {
                const swingSecoes = this._obterSwingIntroFX(idSkill);
                const swingPorAnim = new Map();
                for (const s of swingSecoes) {
                    const a = s.emitter && s.emitter.Anim && s.emitter.Anim.AnimIndex;
                    if (a) swingPorAnim.set(a, s);
                }
                let tIntro = 0;
                for (const sec of skill.introFx) {
                    const d = Math.max(0, Number(sec && sec.delay) || 0);
                    const abs = !!(sec && sec.absoluteDelay);
                    const tSec = abs ? d : (tIntro + d);
                    if (sec && sec.sound) this._agendar(tSec, () => this._tocarSfx(sec.sound));
                    const nomes = (sec && Array.isArray(sec.emitters)) ? sec.emitters.map(e => e && e.animIndex) : [];
                    const bruta = nomes.map(n => n ? swingPorAnim.get(n) : null).find(Boolean);
                    if (bruta) {
                        // Substitui o emitter achatado pelo par de arcos canonico.
                        this._agendar(tSec, () => this._dispararEmitterGenerico(bruta.emitter, positions, 0, null));
                    } else if (sec && Array.isArray(sec.emitters) && sec.emitters.length) {
                        this._dispararListEmitters(sec.emitters, positions, tSec);
                    }
                    tIntro = abs ? Math.max(tIntro, d) : (tIntro + d);
                }
            }

            // 1. OnIntro canônico (PMDO): PreActions tocam PRIMEIRO — o motor original
            // espera fx.Delay DEPOIS de cada FX (yield), e o resto da ação só começa no
            // fim do OnIntro. Tudo abaixo é deslocado pelo total retornado.
            const introTicks = this._dispararPreActions(skill.preActions, positions, opcoes.pularPreActionsSound);
            // sfx e actionFx.sound vem do mesmo ActionFX.Sound no exportador; tocar os
            // dois duplica o audio. So usa o caminho do intro quando nao ha sound.
            if (skill.sfx && !(skill.actionFx && skill.actionFx.sound) && !opcoes.pularSonsDeTiro) this._agendar(introTicks, () => this._tocarSfx(skill.sfx));

                        // 1.5 ActionFX - FX da propria acao (Delay relativo ao fim do OnIntro, ou AbsoluteDelay a partir do inicio da acao).
            if (skill.actionFx) {
                const afxBase = skill.actionFx.absoluteDelay ? 0 : (introTicks + ticksAtePassedVfx);
                const afxDelay = afxBase + Math.max(0, Number(skill.actionFx.delay) || 0);
                // ScreenMovement canonico (ex.: Earthquake): a tela treme durante a propria acao, nao so na explosao.
                if (skill.actionFx.screenMovement) {
                    this._agendar(afxDelay, () => this.acionarShake(Number(skill.actionFx.screenMovement.maxShake) || 0, Number(skill.actionFx.screenMovement.maxShakeTime) || 0, Number(skill.actionFx.screenMovement.minShake) || 0));
                }
                if (skill.actionFx.sound && !opcoes.pularSonsDeTiro) this._agendar(afxDelay, () => this._tocarSfx(skill.actionFx.sound));
                if (Array.isArray(skill.actionFx.emitters) && skill.actionFx.emitters.length) {
                    // Judgment (449): sprite sobre o caster, proxima a mao na pose Shoot
                    if (Number(idSkill) === 449) {
                        const d = Number.isFinite(dir) ? dir : 2;
                        const offs = [
                            {dx: 0, dy: 6}, {dx: -6, dy: 4}, {dx: -8, dy: 0}, {dx: -6, dy: -4},
                            {dx: 0, dy: -6}, {dx: 6, dy: -4}, {dx: 8, dy: 0}, {dx: 6, dy: 4}
                        ];
                        const o = offs[d] || offs[2];
                        const srcCaster = { x: srcPos.x + o.dx, y: srcPos.y + o.dy, dir: d };
                        this._dispararListEmitters(skill.actionFx.emitters, { srcPos: srcCaster, dstPos: srcCaster, atacante }, afxDelay);
                    } else {
                        // Stomp (23), Hammer Arm (359), Crush Grip (462) e Gigaton Hammer (893)
                        // tem ActionFX MoveTo descendente. O PassEmitter canonico emite no
                        // caster; pela regra do dono do jogo a queda vai para o tile do alvo.
                        const temQueda = skill.actionFx.emitters.some(em => em && em.emitterType === 'MoveTo'
                            && Number.isFinite(Number(em.heightStart)) && Number.isFinite(Number(em.heightEnd))
                            && Number(em.heightEnd) < Number(em.heightStart));
                        this._dispararListEmitters(skill.actionFx.emitters, temQueda ? { srcPos, dstPos, atacante } : actionFxPos, afxDelay);
                    }
                }
            }

// 2. Stream (projétil/tiro) — começa ao fim do OnIntro.
            // Aromatherapy usa a queda tripla sobre o caster (referencia visual do
            // dono), nao o stream generico de projectile do dump.
            if (Number(idSkill) === 312 && !opcoes.pularStream) this._dispararAromatherapyPetalas(srcPos, introTicks);
            else if (skill.stream && !opcoes.pularStream) this._agendar(introTicks, () => this._dispararStreamsCanonicos(skill, srcPos, dstPos, idSkill));

            // 2.5 AreaFX canônica da ação (HitboxAction.Emitter) - dados normalizados
            // de SKILLS_AREA_FX (tools/export_area_fx.js), que cobre TODAS as familias
            // de emitter de area do dump; `skill.actionAreaFx` (pipeline antigo) e fallback.
            // PMDO canonico: o HitboxAction.Emitter so dispara no ActionPassed da pose de
            // golpe do atacante (Character.PerformBattleAction: WaitUntil(ActionPassed)).
            // Vale tambem para pose de suporte/status com loop: actionTimeTicks sempre avanca.
            const ticksAtePassedArea = ticksAtePassedVfx;
            const areaFx = (typeof window !== 'undefined' && window.SKILLS_AREA_FX && idSkill != null)
                ? window.SKILLS_AREA_FX[String(idSkill)] : null;
            const areaFxEfetivo = areaFx || skill.actionAreaFx || null;
            if (areaFxEfetivo) {
                // Attach/AttachRelease acompanham o projetil/dash: trajeto src->dst e ticks de voo.
                const trajeto = {
                    src: { x: srcPos.x, y: srcPos.y },
                    dst: { x: dstPos.x, y: dstPos.y },
                    ticks: this.ticksDeVooProjetil(atacante, alvo)
                };
                // Centro canonico do HitboxAction.Emitter (CharAction.cs):
                //   AreaAction   -> groundZero = User.CharLoc + HitOffset (HitOffset = 0 no dump)
                //   AttackAction -> StaticHitbox em User.CharLoc + HitOffset
                //   OffsetAction -> GetLanding: User.CharLoc + dir * Range
                const centroArea = this._centroAreaCanonico(areaFxEfetivo, atacante, dir, idSkill);
                this._agendar(introTicks + ticksAtePassedArea, () => this._dispararAreaFx(areaFxEfetivo, centroArea, dir, idSkill, trajeto));
            }

            // 2.6 Beam (WaveMotionAction): Hyper Beam, Solar Beam, Light of Ruin. O feixe é
            // o próprio golpe no PMDO (BeamSweepHitbox desenhado pela BeamSheet), não um
            // emitter de partículas. Nasce no fim do OnIntro, como a ReleaseHitboxes canônica.
            const fullBeam = (typeof window !== 'undefined' && window.SKILLS_HITBOX_FULL)
                ? window.SKILLS_HITBOX_FULL[String(idSkill)] : null;
            const ehBeam = (fxFicha && String(fxFicha.hitboxType) === 'WaveMotionAction')
                || (fullBeam && String(fullBeam.$type || '').startsWith('RogueEssence.Dungeon.WaveMotionAction'));
            if (ehBeam && !opcoes.pularBeam) {
                this._agendar(introTicks, () => this._dispararBeamHorizontal(idSkill, atacante, dir));
            }

            // 3. Explosion - IntroFX, area, emitters e beams.
            // ThrowAction: a explosão NAO dispara aqui — ela acontece no onLanding
            // (quando o objeto aterrissa no alvo). Passar opcoes.pularExplosao = true
            // é o mecanismo canônico para adiar a explosão até a aterrissagem.
            if (skill.explosion && !opcoes.pularExplosao) {
                // Origem do ExplodeFX (ExplosionData.cs: ReleaseExplosion): tile atingido.
                // Com alvo, o tile do alvo; sem alvo, o groundZero do HitboxAction
                // (AreaAction/AttackAction = SQM do caster; OffsetAction = frente).
                const origemExp = this._origemExplosaoCanonica(fxFicha && fxFicha.hitboxType, atacante, alvo, dir);
                const positionsExp = { srcPos, dstPos: origemExp, atacante };
                // Quando a ação visual cai sobre o alvo (actionFx MoveTo), a explosão acontece
                // no fim do trajeto (lingerStart + moveTime), não junto com o golpe.
                const mover = Array.isArray(skill.actionFx && skill.actionFx.emitters)
                    ? skill.actionFx.emitters.find(e => e && e.emitterType === 'MoveTo') : null;
                if (mover) {
                    const delay = introTicks + ticksAtePassedVfx + Math.max(0, (Number(mover.lingerStart) || 0) + (Number(mover.moveTime) || 0));
                    this._agendar(delay, () => this._dispararExplosaoSkill(skill.explosion, positionsExp, alvo, atacante, dir, idSkill));
                } else {
                    this._agendar(introTicks + ticksAtePassedVfx, () => this._dispararExplosaoSkill(skill.explosion, positionsExp, alvo, atacante, dir, idSkill));
                }
            }

            // 4. HitFX — NÃO dispara aqui. Tocar no hitFrame, sincronizado com o TileFX
            // (a mordida toca antes, a explosão depois — canônico PMDO).
        } catch (e) {
            console.warn('[EFFECT] playSkillVfx falhou:', idSkill, e);
        }
    }

    // Núcleo interno de execução da explosão. Pode ser chamado pelo playSkillVfx
    // ScreenMover.cs canonico (RogueEssence/Content/Animation/ScreenMover.cs):
    //   divShake = MinShake + MaxShake * (t / ShakeTime)
    // ou seja, a intensidade PARTE de MinShake e cresce ate MinShake+MaxShake ao
    // longo da duracao. `intensidade` aqui e o MaxShake do dump.
    acionarShake(intensidade, duracaoTicks, intensidadeMinima) {
        const max = Math.max(0, Number(intensidade) || 0);
        const dur = Math.max(1, Number(duracaoTicks) || 0);
        if (max <= 0) return;
        const min = Math.max(0, Math.min(max, Number(intensidadeMinima) || 0));
        // Baseado em relogio: a duracao e exatamente (ticks a 60fps) no relogio,
        // independente da velocidade com que o loop de atualizacao roda.
        const agora = Date.now();
        this._shake = {
            min,
            max,
            inicio: agora,
            terminarEm: agora + Math.floor(dur * (1000 / 60))
        };
    }
    // Chamado pelo game loop: retorna o deslocamento escalonado deste tick (null se inativo)
    obterShake() {
        const s = this._shake;
        if (!s) return null;
        const agora = Date.now();
        if (agora >= s.terminarEm) { this._shake = null; return null; }
        const total = Math.max(1, s.terminarEm - s.inicio);
        const t = Math.min(1, Math.max(0, (agora - s.inicio) / total));
        return { intensidade: s.min + s.max * t };
    }
    // (habilidades não-Throw) ou pelo playSkillExplosao (ThrowAction, via onLanding).
    _dispararExplosaoSkill(explosion, positions, alvo, atacante, dir, idSkill) {
        if (!explosion) return;
        if (explosion.screenMovement) {
            this.acionarShake(Number(explosion.screenMovement.maxShake) || 0, Number(explosion.screenMovement.maxShakeTime) || 0, Number(explosion.screenMovement.minShake) || 0);
        }
        if (explosion.sound) {
            this._agendar(0, () => this._tocarSfx(explosion.sound));
        }
        const emittersExp = Array.isArray(explosion.emitters) ? explosion.emitters : [];
        const animDuplicadoEmEmitters = !!(explosion.anim && explosion.anim.animIndex &&
            emittersExp.some(e => e && e.animIndex === explosion.anim.animIndex));
        if (explosion.anim && explosion.anim.animIndex && !animDuplicadoEmEmitters) {
            const dst = { x: positions.dstPos.x, y: positions.dstPos.y, dir: positions.dstPos.dir };
            this._agendar(0, () => this._dispararEmitter(explosion.anim, dst));
        }
        let tExIntro = 0;
        for (const fx of (explosion.introFx || [])) {
            const d = Math.max(0, Number(fx.delay) || 0);
            const abs = !!fx.absoluteDelay;
            const tFx = abs ? d : (tExIntro + d);
            if (fx.sound) this._agendar(tFx, () => this._tocarSfx(fx.sound));
            if (Array.isArray(fx.emitters) && fx.emitters.length) {
                this._dispararListEmitters(fx.emitters, positions, tFx);
            }
            tExIntro = abs ? Math.max(tExIntro, d) : (tExIntro + d);
        }
        if (explosion.areaFx && Array.isArray(explosion.areaFx.anims) && explosion.areaFx.anims.length) {
            const centroArea = alvo || { pixelX: positions.dstPos.x - 12, pixelY: positions.dstPos.y - 12 };
            this._dispararAreaFx(explosion.areaFx, centroArea, dir, null);
        }
        const dst = { srcPos: positions.srcPos, dstPos: positions.dstPos, atacante };
        const exDelay = 0;
        const outras = [];
        for (const em of (explosion.emitters || [])) {
            if (this._beamInfo(em.animIndex)) this._dispararBeam(em, positions.dstPos);
            else outras.push(em);
        }
        if (outras.length) this._dispararListEmitters(outras, dst, exDelay);
        const outrasTile = [];
        for (const em of (explosion.tileEmitters || [])) {
            if (this._beamInfo(em.animIndex)) this._dispararBeam(em, positions.dstPos);
            else outrasTile.push(em);
        }
        if (outrasTile.length) {
            // Canonico: TileEmitter e emitido por tile coberto pela explosao.
            let tileTargets = [dst];
            try {
                const fichaSkill = (idSkill != null && typeof window !== 'undefined' && window.SKILLS_AUTO && window.SKILLS_AUTO[String(idSkill)])
                    ? window.SKILLS_AUTO[String(idSkill)] : null;
                if (fichaSkill && window.hitboxEngine && typeof window.hitboxEngine.tilesDaExplosao === 'function') {
                    const centroGrid = { x: Math.floor((Number(positions.dstPos.x)||0)/24), y: Math.floor((Number(positions.dstPos.y)||0)/24) }; const tiles = window.hitboxEngine.tilesDaExplosao(atacante, alvo, alvo ? [alvo] : [], fichaSkill, [centroGrid]);
                    if (Array.isArray(tiles) && tiles.length) {
                        tileTargets = tiles.map(t => {
                            const gx = Number(t && (t.x != null ? t.x : (typeof t === 'string' ? String(t).split(',')[0] : 0))) || 0;
                            const gy = Number(t && (t.y != null ? t.y : (typeof t === 'string' ? String(t).split(',')[1] : 0))) || 0;
                            const px = gx * 24 + 12;
                            const py = gy * 24 + 12;
                            return { srcPos: positions.srcPos, dstPos: { x: px, y: py, dir }, atacante };
                        });
                    }
                }
            } catch (_) {}
            for (const tt of tileTargets) this._dispararListEmitters(outrasTile, tt, 0);
        }
    }

    // Dispara a explosão de uma skill no momento em que a hitbox/ExplodeFX atinge o tile.
    // Chamado pela fila de strikes (entidades.js) e pelo onLanding de ThrowAction.
    // alvo: entidade atingida naquele tile. atacante: quem lançou a skill.
    playSkillExplosao(idSkill, alvo, atacante) {
        try {
            const skill = this._skillsEmitterFx && this._skillsEmitterFx[String(idSkill)];
            if (!skill || !skill.explosion) return;
            const ax = (atacante && Number.isFinite(atacante.pixelX)) ? atacante.pixelX + 12 : 0;
            const ay = (atacante && Number.isFinite(atacante.pixelY)) ? atacante.pixelY + 12 : 0;
            const dir0 = (atacante && Number.isFinite(atacante.linha)) ? atacante.linha : 2;
            const dir = dir0;
            const srcPos = { x: ax, y: ay, dir };
            // ExplosionData.ReleaseExplosion(tile): o tile e o alvo atingido; sem alvo,
            // o groundZero do HitboxAction (AreaAction/AttackAction = caster).
            const fichaSkill = (typeof window !== 'undefined' && window.SKILLS_AUTO && window.SKILLS_AUTO[String(idSkill)])
                ? window.SKILLS_AUTO[String(idSkill)] : null;
            const origem = this._origemExplosaoCanonica(fichaSkill && fichaSkill.hitboxType, atacante, alvo, dir);
            const dstPos = { x: origem.x, y: origem.y, dir };
            const positions = { srcPos, dstPos, atacante };
            this._dispararExplosaoSkill(skill.explosion, positions, alvo, atacante, dir, idSkill);
        } catch (e) {
            console.warn('[EFFECT] playSkillExplosao falhou:', idSkill, e);
        }
    }

    // HitFX canônico: disparado no hitFrame (entidades.js), por alvo atingido.
    // Canônico: UseDest=true → caster (Destination); false/omitido → alvo (Origin do hitbox).
    // opcoes.semLag: a fila de strikes ja esperou o LagBehindTime (e o pouso da
    // explosao) — o HitFX cai agora, sem somar o atraso uma segunda vez.
    playSkillHitFx(idSkill, alvos, atacante, opcoes = {}) {
        // HitArea canonico do dump -> angulos frontais para particles
        let coneDirs = null;
        try {
            const full = (typeof window !== 'undefined' && window.SKILLS_HITBOX_FULL) ? window.SKILLS_HITBOX_FULL[String(idSkill)] : null;
            const ha = full ? Number(full.hitArea) : null;
            const linha = (atacante && Number.isFinite(Number(atacante.linha))) ? Number(atacante.linha) : 0;
            if (ha === 1 || ha === 2 || ha === 3) coneDirs = _coneIndicesFor(ha, linha);
        } catch (_) {}
        try {
            if (!Array.isArray(alvos) || !alvos.length || idSkill == null) return;
            const skill = this._skillsEmitterFx && this._skillsEmitterFx[String(idSkill)];
            if (!skill || !skill.hitFx) return;
            // LagBehindTime canônico: o hitbox demora esse tanto de ticks para liberar.
            const lagBase = (opcoes && opcoes.semLag) ? 0 : Math.max(0, Math.floor(skill.lagBehind || 0));
            const hitFxDelay = Math.max(0, Number(skill.hitFx.delay) || 0);
            const lag = skill.hitFx.absoluteDelay ? hitFxDelay : (lagBase + hitFxDelay);
            if (skill.hitFx.sound) this._agendar(lag, () => this._tocarSfx(skill.hitFx.sound));
            const atacantePos = atacante
                ? { x: (atacante.pixelX || 0) + 12, y: (atacante.pixelY || 0) + 12, dir: Number.isFinite(atacante.linha) ? atacante.linha : 2 }
                : { x: 0, y: 0, dir: 2 };
            for (const em of (skill.hitFx.emitters || [])) {
                if (!em || !em.animIndex) continue;
                for (const alvo of alvos) {
                    if (!alvo || alvo.estaMorrendo) continue;
                    const alvoPos = { x: (alvo.pixelX || 0) + 12, y: (alvo.pixelY || 0) + 12, dir: Number.isFinite(alvo.linha) ? alvo.linha : 2 };
                    this._dispararListEmitters([em], { srcPos: atacantePos, dstPos: alvoPos }, lag, coneDirs, idSkill, null, 0);
                }
            }
            // [EXEMPLO] Poeira no chao para golpes que atingem o chao (SKILLS_HITBOX_FULL.hitTiles=true)
            // Demonstracao de que os novos dados do dump sao consumiveis sem quebrar o motor
            try {
                const full = (typeof window !== 'undefined' && window.SKILLS_HITBOX_FULL && window.SKILLS_HITBOX_FULL[String(idSkill)]) || null;
                if (full && full.hitTiles) {
                    for (const alvo of alvos) {
                        if (!alvo || alvo.estaMorrendo) continue;
                        try {
                            this._dispararEmitter({ animIndex: 'Puff_Brown', animType: 'StaticAnim', frameTime: 3, alpha: 200, layer: 3 }, { x: (alvo.pixelX || 0) + 12, y: (alvo.pixelY || 0) + 26, dir: 0 }, {});
                        } catch (_) {}
                    }
                }
            } catch (_) {}
        } catch (e) {
            console.warn('[EFFECT] playSkillHitFx falhou:', idSkill, e);
        }
    }

    _playSkillVfxLegacy(idSkill, atacante, alvo, fxCfg, opcoes = {}) {
        const parts = Array.isArray(fxCfg.particles)
            ? fxCfg.particles.filter(p => typeof p === 'string' && p.trim().length > 0)
            : [];
        const dir0 = (atacante && Number.isFinite(atacante.linha)) ? atacante.linha : 2;
        // Sem alvo (golpe no ar): o FX sai na frente na direcao de olhar, nao sobre o caster.
        const vDir0 = (typeof window !== 'undefined' && typeof window.vetorDoOlhar === 'function') ? window.vetorDoOlhar(dir0) : { dx: 1, dy: 0 };
        const ax0 = (atacante && Number.isFinite(atacante.pixelX)) ? atacante.pixelX : 0;
        const ay0 = (atacante && Number.isFinite(atacante.pixelY)) ? atacante.pixelY : 0;
        const x = (alvo && Number.isFinite(alvo.pixelX)) ? alvo.pixelX : ax0 + vDir0.dx * 24;
        const y = (alvo && Number.isFinite(alvo.pixelY)) ? alvo.pixelY : ay0 + vDir0.dy * 24;
        const cx = x + 12, cy = y + 12;
        const dir = dir0;
        for (const nome of parts) {
            this.playEffect(nome, { x: cx, y: cy, dir, delay: 4 });
        }
        if (window.audio && fxCfg.sound && !(opcoes && opcoes.pularPreActionsSound)) window.audio.tocarSFX(fxCfg.sound);
    }

    playEffect(nome, opts = {}) {
        try {
            const { x = 0, y = 0, dir = 2, delay = 0 } = opts;
            const img = this._obterImg(nome);
            if (!img) return null;
            const frameTime = Math.max(1, Math.floor(Number(opts.frameTime) || 2));
            const alpha = Math.max(0, Math.min(255, Math.floor(Number(opts.alpha ?? 255))));
            const layer = Number.isFinite(Number(opts.layer)) ? Number(opts.layer) : 2;
            const locHeight = Math.max(0, Number(opts.locHeight) || 0);
            const cycles = Number.isFinite(Number(opts.cycles)) ? Math.max(0, Math.floor(Number(opts.cycles))) : undefined;
            const totalTime = Number.isFinite(Number(opts.totalTime)) ? Math.max(0, Math.floor(Number(opts.totalTime))) : undefined;
            const animDir = Number.isFinite(Number(opts.animDir)) ? Number(opts.animDir) : undefined;
            const fx = {
                nome, img, x, y, dir,
                frame: 0, frameTick: 0,
                alpha: 1,
                lifetime: 0,
                delayFrames: Math.max(0, Math.floor(delay || 0)),
                g: this._geom(nome),
                cfg: { animIndex: nome, frameTime, alpha, layer, locHeight }
            };
            if (cycles !== undefined) fx.cfg.cycles = cycles;
            if (totalTime !== undefined) fx.cfg.totalTime = totalTime;
            if (animDir !== undefined) fx.cfg.animDir = animDir;
            this._fx.push(fx);
            if (opts.sound && window.audio && typeof window.audio.tocarSFX === 'function') {
                try { window.audio.tocarSFX(opts.sound); } catch (_) {}
            }
            return fx;
        } catch (e) {
            console.warn('[EFFECT] playEffect falhou:', nome, e);
            return null;
        }
    }

    // Overlay de tela inteira (Canônico PMDO: FiniteOverlayEmitter).
    // Cria um overlay que cobre o canvas inteiro como um fundo/lâmina, com a sprite
    // repetida horizontalmente/verticalmente, scroll linear e alpha (translúcido).
    // O overlay vive enquanto dura a animação do ataque (até _encerrarOverlaysDoDono ser chamado)
    // ou até atingir o teto de segurança `limite` frames (failsafe para nunca ficar preso na tela).
    // Nota canônica: o PMDO usa sprites 1x1 + RepeatX/Y com a `Color` como TINT — equivale
    // a um retângulo sólido da cor (ex.: Shadow Punch escurece a tela com White.png + Color "0,0,0,255").
    static parseCorOverlay(s) {
        if (!s) return null;
        const partes = String(s).split(',').map(p => Number(String(p).trim()));
        if (partes.length < 4 || partes.some(n => !Number.isFinite(n))) return null;
        return { r: partes[0] | 0, g: partes[1] | 0, b: partes[2] | 0, a: Math.max(0, Math.min(255, partes[3] | 0)) / 255 };
    }

    _dispararOverlay(em, dono) {
        if (!em || !em.animIndex || !em.overlay) return null;
        const o = em.overlay;
        const img = this._obterImg(em.animIndex);
        const g = this._geom(em.animIndex);
        const tileW = g.frameW || (img && img.naturalWidth) || 1;
        const tileH = g.frameH || (img && img.naturalHeight) || 1;
        const tinta = EffectManager.parseCorOverlay(o.color);
        // Tinta canônica: sprite minúscula + RepeatX/Y + Color = retângulo sólido — não exige a imagem
        if (!img && !tinta) return null;
        const limite = Math.max(120, (Number(o.totalTime) || 60) * 4);
        const scrollDur = Math.max(1, Number(o.totalTime) || 60); // canônico: movimento diluído no TotalTime do dump
        const overlay = {
            nome: em.animIndex, img, g,
            frame: 0, frameTick: 0,
            alpha: (em.alpha != null ? em.alpha : 255) / 255,
            layer: (o.layer != null ? o.layer : 4) | 0,
            movementX: Number(o.movementX) || 0,
            movementY: Number(o.movementY) || 0,
            repeatX: !!o.repeatX,
            repeatY: !!o.repeatY,
            tick: 0,
            limite,
            scrollDur,
            tileW, tileH,
            tinta,
            dono: dono || null,
            cfg: { animIndex: em.animIndex, frameTime: em.frameTime || 2, cycles: 1 }
        };
        this._overlayFx.push(overlay);
        return overlay;
    }

    // Remove TODOS os overlays pendurados ao dono (quem atacou) — chamado quando a animação
    // de ataque do personagem termina (volta ao Idle), para a chuva de tela sumir junto.
    _encerrarOverlaysDoDono(dono) {
        if (!dono || !this._overlayFx.length) return;
        this._overlayFx = this._overlayFx.filter(o => o.dono !== dono);
    }

    _atualizarOverlays() {
        if (!this._overlayFx.length) return;
        const vivos = [];
        for (const o of this._overlayFx) {
            o.tick++;
            o.frameTick++;
            const ft = o.cfg.frameTime || 2;
            if (o.frameTick >= ft) { o.frameTick = 0; o.frame++; }
            if (o.tick >= o.limite) continue; // failsafe: nunca fica preso na tela
            vivos.push(o);
        }
        this._overlayFx = vivos;
    }

    atualizar() {
        this._tick++;
        // Executa eventos agendados com tick <= _tick
        if (this._timeline.length) {
            this._timeline.sort((a, b) => a.tick - b.tick);
            while (this._timeline.length && this._timeline[0].tick <= this._tick) {
                const ev = this._timeline.shift();
                try { ev.fn && ev.fn(); } catch (e) { /* no-op */ }
            }
        }
        if (this._beamFx.length) this._atualizarBeams();
        // Arremessos em arco (ThrowAction / itens): posição, arco, rotação e aterrissagem
        this._atualizarArremessos();
        // Overlays de tela inteira (FiniteOverlayEmitter) são atualizados
        // SEMPRE — ficam na tela mesmo depois que as partículas comuns expiram,
        // e precisam expirar junto com o totalTime canônico do dump.
        this._atualizarOverlays();
        if (!this._fx.length) return;
        const vivos = [];
        for (const fx of this._fx) {
            try {
                if (fx.delayFrames > 0) { fx.delayFrames--; vivos.push(fx); continue; }
                const img = fx.img;
                if (!img || !img.complete) { vivos.push(fx); continue; }
                fx.lifetime = (fx.lifetime || 0) + 1;
                const g = fx.g || this._geom(fx.nome);
                const frameTime = (fx.cfg && fx.cfg.frameTime) || 2;
                // Canônico PMDO: o número de ciclos (`Cycles: 1` na maioria) determina quantas
                // voltas a animação executa. Ao fim do último ciclo, a FX é descartada — não fica em loop.
                const cfgCyclesRaw = (fx.cfg && Number.isFinite(Number(fx.cfg.cycles))) ? Math.floor(Number(fx.cfg.cycles)) : null;
                const sCycles = (cfgCyclesRaw !== null) ? Math.max(1, cfgCyclesRaw) : 1;
                const loopForever = cfgCyclesRaw === 0;
                fx.framesAvançados = fx.framesAvançados || 0;

                // MoveToEmitter: interpola altura/offset e mantém vivo durante o trajeto
                if (fx.heightMove) {
                    const hm = fx.heightMove;
                    const tick = Math.min(hm.totalTicks, fx.lifetime);
                    let h = hm.hStart, ox = hm.oxStart, oy = hm.oyStart;
                    if (tick <= hm.lingerStart) {
                        h = hm.hStart; ox = hm.oxStart; oy = hm.oyStart;
                    } else if (tick <= hm.lingerStart + hm.moveTime) {
                        const denom = Math.max(1, hm.moveTime);
                        const tt = (tick - hm.lingerStart) / denom;
                        h = hm.hStart + (hm.hEnd - hm.hStart) * tt;
                        ox = hm.oxStart + (hm.oxEnd - hm.oxStart) * tt;
                        oy = hm.oyStart + (hm.oyEnd - hm.oyStart) * tt;
                    } else {
                        h = hm.hEnd; ox = hm.oxEnd; oy = hm.oyEnd;
                    }
                    if (fx.cfg._baseLocHeight == null) fx.cfg._baseLocHeight = Number(fx.cfg.locHeight) || 0;
                    fx.cfg.locHeight = (Number(fx.cfg._baseLocHeight) || 0) + Math.round(h);
                    fx.x = Math.round((fx.baseX != null ? fx.baseX : fx.x) + ox);
                    fx.y = Math.round((fx.baseY != null ? fx.baseY : fx.y) + oy);
                }

                // Strip/Grade: avanca frame de acordo com frameTime
                if (g.layout === 'strip' || g.layout === 'grid') {
                    // PMDO canonico (ParticleAnim): StartFrame/EndFrame definem a fatia da anim,
                    // FrameOffset desloca a leitura (GetCurrentFrame(ActionTime + FrameOffset));
                    // Cycles==0 -> o TotalTime do dump governa a vida (Cycles>0 = ciclos completos)
                    const startFr = Number.isFinite(Number(fx.cfg && fx.cfg.startFrame)) ? Number(fx.cfg.startFrame) : -1;
                    const endFr = Number.isFinite(Number(fx.cfg && fx.cfg.endFrame)) ? Number(fx.cfg.endFrame) : -1;
                    const frLo = startFr >= 0 ? Math.max(0, Math.floor(startFr)) : 0;
                    const frLen = Math.max(1, Math.min(g.frames, (endFr >= 0 ? Math.floor(endFr) : g.frames - 1) - frLo + 1));
                    const frOff = Number(fx.cfg && fx.cfg.frameOffset) || 0;
                    const frameSeq = Array.isArray(fx.cfg && fx.cfg.frameSeq) ? fx.cfg.frameSeq.filter(n => Number.isFinite(Number(n))).map(n => Math.max(0, Math.floor(Number(n)))) : null;
                    fx.frameTick++;
                    if (fx.frameTick >= frameTime) {
                        fx.frameTick = 0;
                        fx.framesAvançados++;
                        if (frameSeq && frameSeq.length) {
                            fx.frame = frameSeq[fx.framesAvançados % frameSeq.length] % Math.max(1, g.frames);
                        } else {
                            fx.frame = frLo + (((frOff + fx.framesAvançados) % frLen) + frLen) % frLen;
                        }
                    }
                    const totalFrames = (frameSeq && frameSeq.length ? frameSeq.length : frLen) * sCycles;
                    // minLife: se lifeTicks>0, a particula vive ate lifeTicks (PMDO CreateParticle totalTime),
                    // ciclando os frames; corners restantes usam os passos antigos
                    const totalTimeCfg = Number(fx.cfg && fx.cfg.totalTime) || 0;
                    const moveLife = (fx.move && fx.moveTicks > 0) ? fx.moveTicks : 0;
                    const minLife = fx.heightMove ? fx.heightMove.totalTicks : Math.max(
                        fx.lifeTicks > 0 ? fx.lifeTicks : 0,
                        totalTimeCfg > 0 ? totalTimeCfg : 0,
                        moveLife
                    );
                    if (fx.framesAvançados >= totalFrames && fx.lifetime >= minLife) continue;
                    if (fx.framesAvançados >= totalFrames && fx.lifetime < minLife) {
                        // Cycles==0: loop explícito enquanto vida (totalTime/move/life) durar.
                        // Cycles>=1: congela no último frame (comportamento canônico), mesmo que
                        // move/life mantenha a partícula viva (ex.: stat line subindo).
                        if (!loopForever) {
                            fx.frame = (frameSeq && frameSeq.length)
                                ? (frameSeq[(totalFrames - 1) % frameSeq.length] % Math.max(1, g.frames))
                                : (frLo + (((frOff + totalFrames - 1) % frLen) + frLen) % frLen);
                        }
                        // loopForever: 2333-2337 já ciclou por frLen; continua
                    }
                } else if (g.layout === 'single') {
                    if (fx.heightMove) {
                        if (fx.lifetime >= fx.heightMove.totalTicks) continue;
                    } else {
                        if (fx.lifetime >= 45) fx.alpha = Math.max(0, 1 - (fx.lifetime - 45) / 30);
                        if (fx.lifetime >= 75) continue;
                    }
                }

                // Move: interpola ao longo do tempo de vida
                if (fx.move && fx.moveTicks > 0) {
                    fx.moveTick = Math.min(fx.moveTicks, (fx.moveTick || 0) + 1);
                    const tt = fx.moveTick / fx.moveTicks;
                    fx.x = Math.round(fx.move.sx + (fx.move.tx - fx.move.sx) * tt);
                    fx.y = Math.round(fx.move.sy + (fx.move.ty - fx.move.sy) * tt);
                    // Arco parabolico (FountainEmitter canonico): soma a altura do voo.
                    if (fx.arco) {
                        const subida = Math.round(4 * (fx.arco.hMax || 0) * tt * (1 - tt));
                        fx.y -= subida;
                    }
                    if (fx.moveTick >= fx.moveTicks) { /* chegou ao destino */ }
                }
                // Vida exata (PMDO CreateParticle totalTime): a particula morre no fim do totalTime,
                // mesmo que o ciclo de frames ainda nao tenha fechado
                if (fx.lifeTicks > 0 && fx.lifetime >= fx.lifeTicks) continue;

                vivos.push(fx);
            } catch (e) {
                // no-op — não quebra o jogo
            }
        }
        this._fx = vivos;
    }

    desenhar(ctx) {
        // Compatibilidade com chamadores antigos: as duas fases na ordem canônica.
        this.desenharAtras(ctx);
        this.desenharFrente(ctx);
    }

    // Canônico PMDO (RogueEssence.Content.DrawLayer): Bottom(0) e Back(1) sao desenhados
    // ATRAS dos atores — ex.: Mega_Background_* do HitFX fica atras do alvo, nao sobre ele.
    // Chamado no jogo.html ANTES dos personagens (pos-cenario, pre-atores).
    desenharAtras(ctx) {
        this._desenharOverlays(ctx, 0, 1);
        this._desenharParticles(ctx, 0, 1);
        this._desenharBeams(ctx, 0, 1);
    }

    // Middle(2) em diante: NA FRENTE dos atores (padrao dos hits de combate).
    desenharFrente(ctx) {
        this._desenharParticles(ctx, 2, 99);
        this._desenharArremessos(ctx);
        this._desenharBeams(ctx, 2, 99);
        this._desenharOverlays(ctx, 2, 99);
    }

    _desenharOverlays(ctx, layerMin = 0, layerMax = 99) {
        if (!this._overlayFx.length) return;
        const w = ctx.canvas.width, h = ctx.canvas.height;
        for (const overlay of this._overlayFx) {
            if (overlay.layer < layerMin || overlay.layer > layerMax) continue;
            // Tinta canonica (sprite 1x1 + RepeatX/Y + Color): retangulo solido da cor
            if (overlay.tinta) {
                const t = overlay.tinta;
                ctx.save();
                ctx.setTransform(1, 0, 0, 1, 0, 0);
                ctx.globalAlpha = Math.max(0, Math.min(1, overlay.alpha * t.a));
                ctx.fillStyle = 'rgb(' + t.r + ', ' + t.g + ', ' + t.b + ')';
                ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
                ctx.restore();
                continue;
            }
            ctx.save();
            const img = overlay.img;
            if (!img || !img.complete) { ctx.restore(); continue; }
            ctx.globalAlpha = overlay.alpha;
            ctx.imageSmoothingEnabled = false;
            const dx = (overlay.tick * overlay.movementX) / overlay.scrollDur;
            const dy = (overlay.tick * overlay.movementY) / overlay.scrollDur;
            // Repete em tiles cobrindo o seguinte canvas + margem
            const startX = -overlay.tileW - (dx % overlay.tileW);
            const startY = -overlay.tileH - (dy % overlay.tileH);
            const endX = w + overlay.tileW;
            const endY = h + overlay.tileH;
            if (overlay.repeatX && overlay.repeatY) {
                for (let y = startY; y < endY; y += overlay.tileH) {
                    for (let x = startX; x < endX; x += overlay.tileW) {
                        ctx.drawImage(img, x, y, overlay.tileW, overlay.tileH);
                    }
                }
            } else if (overlay.repeatX) {
                const y = (h - overlay.tileH) / 2;
                for (let x = startX; x < endX; x += overlay.tileW) {
                    ctx.drawImage(img, x, y, overlay.tileW, overlay.tileH);
                }
            } else if (overlay.repeatY) {
                const x = (w - overlay.tileW) / 2;
                for (let y = startY; y < endY; y += overlay.tileH) {
                    ctx.drawImage(img, x, y, overlay.tileW, overlay.tileH);
                }
            } else {
                ctx.drawImage(img, 0, 0, w, h);
            }
            ctx.restore();
        }
    }

    _desenharParticles(ctx, layerMin = 0, layerMax = 99) {
        if (!this._fx.length) return;
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        for (const fx of this._fx) {
            if (fx.delayFrames > 0) continue;
            const layerFx = (fx.cfg && fx.cfg.layer != null) ? (fx.cfg.layer | 0) : 2;
            if (layerFx < layerMin || layerFx > layerMax) continue;
            const img = fx.img;
            if (!img || !img.complete) continue;
            const g = fx.g || this._geom(fx.nome);
            const fw = (g.frameW || img.naturalWidth) | 0;
            const fh = (g.frameH || img.naturalHeight) | 0;
            let sx = 0, sy = 0, flip = false;
            if (g.layout === 'strip') {
                sx = fx.frame * fw;
            } else if (g.layout === 'grid') {
                const rec = this._recorteDir(fx, g, img);
                sx = rec.sx; sy = rec.sy; flip = rec.flip;
            }
            // AnimFlip canonico do dump (XNA SpriteEffects bitfield: bit0 = FlipHorizontal)
            const animFx = (fx.cfg && fx.cfg.animFlip) | 0;
            if (animFx & 1) flip = !flip;
            ctx.globalAlpha = fx.alpha;
            // Desenha no tamanho REAL do frame (sem upscale) — ou no tamanho de cfg.scaleW/scaleH/scale (ex.: raio 16x16)
            const sw = (fx.cfg && (typeof fx.cfg.scaleW === 'number' ? fx.cfg.scaleW : (typeof fx.cfg.scale === 'number' ? fx.cfg.scale : 1)));
            const sh = (fx.cfg && (typeof fx.cfg.scaleH === 'number' ? fx.cfg.scaleH : (typeof fx.cfg.scale === 'number' ? fx.cfg.scale : 1)));
            const dw = Math.max(1, Math.round(fw * sw));
            const dh = Math.max(1, Math.round(fh * sh));
            // Canônico PMDO: LocHeight é a altura (px) acima do chão do emitter — eleva o FX (ex.: Gust.png sai na altura da cabeça)
            // Ajuste global (2026-11-15): tudo com locHeight > 0 desce 4px (altura 0 fica intacta)
            const rawLocH = Math.max(0, (fx.cfg && fx.cfg.locHeight) || 0);
            const locH = rawLocH > 0 ? Math.max(0, rawLocH - 4) : 0;
            const offX = Number(fx.cfg && fx.cfg.offsetX) || 0;
            const offY = Number(fx.cfg && fx.cfg.offsetY) || 0;
            const dx = Math.floor(fx.x - dw / 2 + offX), dy = Math.floor(fx.y - dh / 2 - locH + offY);
            // Rotação de sprite 1-dir em movimento: só quando o manifest declara dirs===1
            // (folha de 1 direção rotacionável, ex.: Hydro_Pump_RSE). dirs===0 significa
            // sprite sem direção — não rotacionar (ex.: puffs/spores de powder).
            const baseDir = Number.isFinite(Number(fx.cfg && fx.cfg.baseDir)) ? Number(fx.cfg.baseDir)
                : (Number.isFinite(Number(g.baseDir)) ? Number(g.baseDir) : 2);
            const rotDir = ((g.dirs | 0) === 1 && fx.dir != null && (fx.move || fx.moveTicks > 0 || fx.heightMove)) ? ((fx.dir | 0) & 7) : null;
            const ang = rotDir != null ? ((baseDir - rotDir) * Math.PI / 4) : 0;
            if (rotDir != null && ang !== 0) {
                ctx.save();
                ctx.translate(dx + dw / 2, dy + dh / 2);
                ctx.rotate(ang);
                if (flip) ctx.scale(-1, 1);
                ctx.drawImage(img, sx, sy, fw, fh, -dw / 2, -dh / 2, dw, dh);
                ctx.restore();
            } else if (flip) {
                ctx.save();
                ctx.translate(dx + dw / 2, dy);
                ctx.scale(-1, 1);
                ctx.drawImage(img, sx, sy, fw, fh, -dw / 2, 0, dw, dh);
                ctx.restore();
            } else {
                ctx.drawImage(img, sx, sy, fw, fh, dx, dy, dw, dh);
            }
        }
        ctx.globalAlpha = 1;
        ctx.restore();
    }
}

window.EffectManager = EffectManager;
window.effectManager = new EffectManager();
