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
            // Manifest pode marcar a folha como horizontalmente espelhada (ex.: Growl —
            // r0/r4 simétricos; Direita<->Esquerda e diagonais SE<->SO / NE<->NO trocadas).
            // Nesse caso, usa a linha equivalente do par espelhado em vez de espelhar a imagem.
            const dirEfetivo = g.mirrorDirH ? ((8 - dir) % 8) : dir;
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

        const entry = {
            nome, img, x: x0, y: y0,
            baseX: x0, baseY: y0,
            // AnimDir do dump (quando != -1) = direcao absoluta da particle; -1/indefinido = direcao do ator/golpe
            dir: (baseCfg.animDir != null && baseCfg.animDir !== -1) ? baseCfg.animDir : ((pos && pos.dir != null) ? pos.dir : 2),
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

        this._fx.push(entry);
        return entry;
    }

    // AreaFX canonico do PMDO (CircleSquareAreaEmitter/SprinkleEmitter):
    // cada particle nasce no raio atual (anel crescente), com angulo aberto nos 8 setores
    // (Cone => cone de 90 graus a frente, Cross => 4 eixos cardinais, Sides => 2 perpendiculares,
    //  Full => circulo completo); vidas governadas pelo TotalTime do dump.
    _dispararSprinkleArea(areaFx, centro, dir, skillId) {
        if (!areaFx) return;
        const TILE = (typeof window !== 'undefined' && window.dungeon && window.dungeon.tamanhoBloco) || 24;
        const FPS = 60;
        const cx = (centro && Number.isFinite(centro.pixelX)) ? Math.floor((centro.pixelX + 12) / TILE) : 0;
        const cy = (centro && Number.isFinite(centro.pixelY)) ? Math.floor((centro.pixelY + 12) / TILE) : 0;
        const ox = (centro && Number.isFinite(centro.pixelX)) ? centro.pixelX + TILE / 2 : 0;
        const oy = (centro && Number.isFinite(centro.pixelY)) ? centro.pixelY + TILE / 2 : 0;
        const full = (typeof window !== 'undefined' && window.SKILLS_HITBOX_FULL && skillId != null) ? window.SKILLS_HITBOX_FULL[String(skillId)] : null;
        const hitArea = full ? Number(full.hitArea) : null;
        const areaLimit = (hitArea == null) ? 0 : hitArea;
        const speed = (full && Number.isFinite(full.speed)) ? Number(full.speed) : (Number(areaFx.speed) || 10);
        const range = Math.max(1, Number(areaFx.range) || 1);
        const rangeDiff = Number(areaFx.rangeDiff) || 0;
        // PMDO: EndRange = Range*TileSize + TileSize/2 + RangeDiff (pixels), com Speed px/s
        const endRange = Math.max(TILE / 2, range * TILE + TILE / 2 + rangeDiff);

        const ppt = Math.max(0.01, Number(areaFx.particlesPerTile) || 1);
        const totalParticles = Math.max(1, Math.round(ppt * Math.PI * endRange * endRange / TILE / TILE));
        // Tempo canonico do emitter: duracao em ticks 60fps ate o anel atingir endRange
        // (tick = Radius * MAX_FPS * FRAME_TICKS_PER_FRAME / (Speed * FRAME_TICKS_PER_FRAME)
        //       = Radius * MAX_FPS / Speed). Formula do dump: FrameTick.FractionOf(Speed, MAX_FPS).
        // Wish (Speed=8, endRange=36): ceil(36 * 60 / 8) = 270 ticks.
        const durationTicks = Math.max(1, Math.ceil(endRange * 60 / Math.max(1, speed)));
        const anims = Array.isArray(areaFx.anims) && areaFx.anims.length ? areaFx.anims : (areaFx.animIndex ? [areaFx.animIndex] : []);
        if (!anims.length) return;
        const frameTimes = Array.isArray(areaFx.frameTimes) ? areaFx.frameTimes : [];
        const alphas = Array.isArray(areaFx.alphas) ? areaFx.alphas : [];
        const totalTime = Math.max(1, Number(areaFx.totalTime) || 60);
        const cycles = Math.max(1, Number(areaFx.cycles) || 1);
        const layer = Number(areaFx.layer) || 2;
        const spawnHeight = (Number(areaFx.startHeight) || 0) > 0 ? Number(areaFx.startHeight) : (Number(areaFx.locHeight) || 0);
        const fall = (Number(areaFx.startHeight) || 0) > 0 && (Number(areaFx.heightSpeed) || 0) !== 0;
        // Vetor de olhar canonico (MakeAngles): o cone/cross/sides usa 2 setores de 45 graus centralizados na direcao
        const dvRaw = (typeof window !== 'undefined' && typeof window.vetorDoOlhar === 'function') ? window.vetorDoOlhar(dir) : { x: 0, y: 1 };
        const vDir = { x: Number(dvRaw.x != null ? dvRaw.x : dvRaw.dx) || 0, y: Number(dvRaw.y != null ? dvRaw.y : dvRaw.dy) || 0 };
        const angleBase = Math.atan2(vDir.y, vDir.x);

        for (let n = 0; n < totalParticles; n++) {
            // Formula canonica do dump (CircleSquareAreaEmitter.Update):
            // TotalParticles -> aqueles nascidos no tempo certo:
            //   ticks(n) = floor(radius(n) * MAX_FPS / Speed) ; radius(n) = sqrt((n + 1) / totalParticles) * endRange
            // Wish (Speed=8, endRange=36, 4 part): ticks 135, 191, 234, 270
            const nFrac = (n + 1) / totalParticles;
            const posicao = Math.sqrt(nFrac) * endRange;
            const tick = Math.max(0, Math.floor(posicao * 60 / Math.max(1, speed)));
            const currentRadius = Math.max(1, Math.round(posicao));
            let angle;
            if (areaLimit === 1) {
                // Cone: 90 graus a frente do caster - formula canonica do dump
                angle = angleBase - Math.PI / 4 + Math.random() * (Math.PI / 2);
            } else if (areaLimit === 2) {
                // Cross: angulos multiplos de 90 graus (eixos cardinais)
                const eixos = [angleBase, angleBase + Math.PI / 2, angleBase + Math.PI, angleBase + 3 * Math.PI / 2];
                angle = eixos[Math.floor(Math.random() * 4)];
            } else if (areaLimit === 3) {
                // Sides: perpendiculares ao olhar
                angle = angleBase + (Math.random() < 0.5 ? Math.PI / 2 : -Math.PI / 2);
            } else {
                // Full: circulo completo
                angle = Math.random() * Math.PI * 2;
            }
            const idx = anims.length === 1 ? 0 : (n % anims.length);
            const animIndex = anims[idx];
            const ft = Number(frameTimes[idx] != null ? frameTimes[idx] : (areaFx.frameTime || 2));
            const alpha = Number(alphas[idx] != null ? alphas[idx] : 255);
            const vida = Math.max(1, totalTime);
            const vidaSeg = vida / 60;
            // Velocidade horizontal aleatoria no intervalo [-SpeedDiff, +SpeedDiff] px/s (canonico)
            const randDiff = (Math.random() * 2 - 1) * (Number(areaFx.speedDiff) || 0);
            const px = Math.round(ox + Math.cos(angle) * currentRadius) + (Math.random() - 0.5) * 6;
            const py = Math.round(oy + Math.sin(angle) * currentRadius) + (Math.random() - 0.5) * 6;
            const sy = py - spawnHeight;
            const alturaCaida = Math.max(0, -(Number(areaFx.heightSpeed) || 0) * vidaSeg);
            // PMDO canonico: ParticleAnim exportada para o motor (startFrame/endFrame/animDir/animFlip/frameOffset/cycles)
            const cfg = {
                animIndex, animType: 'StaticAnim', frameTime: ft, alpha, layer, cycles,
                startFrame: Number.isFinite(Number(areaFx.startFrame)) ? Number(areaFx.startFrame) : -1,
                endFrame: Number.isFinite(Number(areaFx.endFrame)) ? Number(areaFx.endFrame) : -1,
                animDir: Number.isFinite(Number(areaFx.animDir)) ? Number(areaFx.animDir) : -1,
                animFlip: Number(areaFx.animFlip) || 0,
                frameOffset: Number(areaFx.frameOffset) || 0
            };
            this._agendar(tick, () => {
                if (fall) {
                    const txC = Math.round(px + randDiff * vidaSeg);
                    const tyC = Math.round(sy + alturaCaida);
                    this._dispararEmitter(cfg,
                        { x: Math.round(px), y: Math.round(sy), dir: dir || 2 },
                        { move: { sx: Math.round(px), sy: Math.round(sy), tx: txC, ty: tyC }, moveTicks: vida, lifeTicks: vida });
                } else {
                    const ticks = Math.max(20, Math.floor(totalTime * 0.6));
                    const cyclesVida = 1;
                    const frameLife = Math.max(1, Math.ceil(ticks / 3));
                    this._dispararEmitter({ ...cfg, frameTime: frameLife, cycles: cyclesVida },
                        { x: Math.round(px), y: Math.round(sy), dir: dir || 2 },
                        { move: { sx: Math.round(px), sy: Math.round(sy), tx: Math.round(px), ty: Math.round(py) }, moveTicks: ticks, lifeTicks: vida });
                }
            });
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
    _dispararReleaseConeCanonico(areaFx, caster, dir, skillId) {
        if (!areaFx) return;
        const TILE = (typeof window !== 'undefined' && window.dungeon && window.dungeon.tamanhoBloco) || 24;
        const FPS = 60; // MAX_FPS do RogueEssence
        const ox = (caster && Number.isFinite(caster.pixelX)) ? caster.pixelX + TILE / 2 : 0;
        const oy = (caster && Number.isFinite(caster.pixelY)) ? caster.pixelY + TILE / 2 : 0;
        const dirF = Number(dir) || 0;
        // Converte a linha PA (POMD IDLE) para o enum Dir8 do RogueElements (PMDO canonico):
        //   PA: 0=Baixo,1=SE,2=Direita,3=NE,4=Cima,5=NO,6=Esquerda,7=SO
        //   PMDO: 0=Down,1=DownLeft,2=Left,3=UpLeft,4=Up,5=UpRight,6=Right,7=DownRight
        const pmdoDir = (8 - (dirF & 7)) & 7;
        const angleBase = (45 * pmdoDir + 45) * Math.PI / 180; // formula canonica do cone de 90 graus a frente
        const rangeSqm = Number((window.SKILLS_HITBOX_FULL && skillId != null && window.SKILLS_HITBOX_FULL[String(skillId)])
            ? window.SKILLS_HITBOX_FULL[String(skillId)].range : (areaFx.range || 2)) || 2;
        const rangePx = rangeSqm * TILE + TILE / 2; // Hitbox.cs: MaxRadius * TileSize + TileSize / 2
        const speed = 10 * TILE; // hitbox speed 10 (px/s calculado como Speed * TileSize)
        const bursts = 4; // canonico (Data/Skill/ember.json): Bursts
        const particlesPerBurst = 2; // canonico: ParticlesPerBurst
        const burstTime = 6; // canonico: BurstTime
        const startDistance = 4; // canonico: StartDistance (pixels)
        const anims = Array.isArray(areaFx.anims) && areaFx.anims.length ? areaFx.anims : (areaFx.animIndex ? [areaFx.animIndex] : []);
        if (!anims.length) return;
        const animIndex = anims[0];
        const frameTimes = Array.isArray(areaFx.frameTimes) ? areaFx.frameTimes : [];
        const frameTime = Number(frameTimes[0] != null ? frameTimes[0] : 1); // canonico: FrameTime 1
        const cfgBase = {
            animIndex, animType: 'StaticAnim', frameTime, alpha: 255, layer: 2, cycles: 1,
            startFrame: Number.isFinite(Number(areaFx.startFrame)) ? Number(areaFx.startFrame) : -1,
            endFrame: Number.isFinite(Number(areaFx.endFrame)) ? Number(areaFx.endFrame) : -1,
            animDir: Number.isFinite(Number(areaFx.animDir)) ? Number(areaFx.animDir) : -1,
            animFlip: Number(areaFx.animFlip) || 0,
            frameOffset: Number(areaFx.frameOffset) || 0
        };
        for (let b = 0; b < bursts; b++) {
            const burstDelay = b * burstTime;
            for (let i = 0; i < particlesPerBurst; i++) {
                const angle = angleBase + Math.random() * (Math.PI / 2); // angle' * /4 -> cone de 90 graus
                const dist = Math.floor(Math.random() * (startDistance + 1));
                const sx = ox + Math.cos(angle) * dist;
                const sy = oy + Math.sin(angle) * dist;
                const vx = Math.cos(angle) * speed;
                const vy = Math.sin(angle) * speed;
                const totalTime = Math.max(1, Math.floor((rangePx - dist) * FPS / speed)); // canonico
                const tx = Math.round(sx + vx * (totalTime / FPS));
                const ty = Math.round(sy + vy * (totalTime / FPS));
                this._dispararEmitter(
                    cfgBase,
                    { x: Math.round(sx), y: Math.round(sy), dir: pmdoDir },
                    { move: { sx: Math.round(sx), sy: Math.round(sy), tx, ty }, moveTicks: totalTime, delay: burstDelay, lifeTicks: totalTime }
                );
            }
        }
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

    _criarStream(srcX, srcY, dstX, dstY, streamData) {
        if (!streamData) return [];
        const shots = Math.max(1, streamData.shots || 1);
        const burstTime = Math.max(1, (streamData.burstTime || 5) | 0);
        const length = Math.sqrt(Math.pow(dstX - srcX, 2) + Math.pow(dstY - srcY, 2));
        const travelTicks = Math.max(10, Math.floor(length / 4));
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
            // pularSom: o som de partida já tocou no início da investida (DashAction) —
            // o VFX do hit não repete (os emitters do PreActions continuam ativos)
            if (pre.sound && !pularSom) this._agendar(t, () => this._tocarSfx(pre.sound));
            for (const em of (pre.emitters || [])) {
                if (!em || !em.animIndex) continue;
                // Canônico: PreActions com FiniteOverlayEmitter cobrem a tela inteira — dispatcha para overlayFX
                if (em.overlay && em.overlay.isOverlay) {
                    this._agendar(t, () => this._dispararOverlay(em, positions.atacante));
                    continue;
                }
                // Canônico FiniteGatherEmitter (Hidden Power, Recover, Stockpile...): convergem no alvo.
                if (em.gather) { this._dispararGather(em, positions.dstPos, positions.srcPos, t); continue; }
                // Canônico: respeita o field useDest do emitter — true = caster (srcPos), false/omitido = alvo (Origin)
                // PreActions acontecem na fase de preparo, enquanto a acao prepara:
                // useDest=false/indefinido = Origin (o ATOR); useDest=true = Destination
                // (onde a explosao vai acontecer - unico caso no dump: Boomburst 586).
                const pos = em.useDest === true ? positions.dstPos : positions.srcPos;
                this._agendar(t, () => this._dispararEmitter(em, pos));
            }
            t += delay;
        }
        return t;
    }

    _dispararStream(stream, src, dst) {        const shots = this._criarStream(src.x, src.y, dst.x, dst.y, stream);
        const dirReuso = (src && src.dir != null) ? src.dir : 2;
        for (const shot of shots) {
            this._agendar(shot.delay, () => {
                const emName = stream.animIndex;
                if (!emName) return;
                this._dispararEmitter({
                    animIndex: emName,
                    animType: stream.animType || 'ParticleAnim',
                    frameTime: stream.frameTime || 2,
                    alpha: stream.alpha != null ? stream.alpha : 255,
                    layer: stream.layer || 2
                }, {
                    x: shot.sx, y: shot.sy, dir: dirReuso
                }, { move: shot, moveTicks: shot.totalTicks, delay: 0 });
            });
        }
    }

    // TileFX canônico: colunas de luz caem nos tiles atingidos (Lightning via Shock Wave/Thunder,
    // Column_* via Aurora/Prismatic/Judgment). Chamado no hitFrame por ALVO atingido.
    playSkillTileFx(idSkill, alvos, atacante) {
        try {
            if (!Array.isArray(alvos) || !alvos.length || idSkill == null) return;
            const skill = this._skillsEmitterFx && this._skillsEmitterFx[String(idSkill)];
            if (!skill || !Array.isArray(skill.tileFx) || !skill.tileFx.length) return;
            const fallbackDir = (atacante && Number.isFinite(atacante.linha)) ? atacante.linha : 2;
            // Canônico (HitboxAction.LagBehindTime): delay da liberação do hitbox no ROM
            const lag = Math.max(0, Math.floor(skill.lagBehind || 0));
            for (const em of skill.tileFx) {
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

    _dispararListEmitters(emList, positions, baseDelay, coneDirs) {        // positions: { srcPos, dstPos } — em.useDest ditada pelo dump canônico
        // Canônico (RogueEssence/Hitbox.cs): SetupEmit(MapLoc, user.MapLoc) — o Origin é o tile do
        // hitbox (onde o golpe toca), o Destination é o caster. UseDest=true → caster; false/omitido → alvo.
        for (const em of (emList || [])) {
            if (!em || !em.animIndex) continue;
            // Canônico: FiniteOverlayEmitter é tela inteira (Leaf Storm, Blizzard, Psychic...) —
            // ignora useDest/position e dispara a overlayFX no canvas, pendurada ao dono (atacante).
            if (em.overlay && em.overlay.isOverlay) {
                this._agendar(baseDelay, () => this._dispararOverlay(em, positions.atacante));
                continue;
            }
            // Canônico FiniteGatherEmitter (Absorb/Giga Drain/...): partículas saem do alvo e viajam até o caster.
            if (em.gather) { this._dispararGather(em, positions.dstPos, positions.srcPos, baseDelay); continue; }
            const pos0 = em.useDest ? positions.srcPos : positions.dstPos;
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
                   let dstPos = { x: tx, y: ty, dir };
            // AreaAction (golpe canonico centrado no caster): a emissao do golpe sai sempre
            // na frente do caster (direcao de olhar, 1 SQM a frente), nao atras do alvo apontado.
            const fxFicha = (typeof window !== 'undefined' && window.SKILLS_AUTO && window.SKILLS_AUTO[String(idSkill)]) ? window.SKILLS_AUTO[String(idSkill)] : null;
            if (fxFicha && String(fxFicha.hitboxType) === 'AreaAction') {
                const v = (typeof window !== 'undefined' && typeof window.vetorDoOlhar === 'function') ? window.vetorDoOlhar(dir) : { dx: 1, dy: 0 };
                dstPos = { x: ax + v.dx * 24, y: ay + v.dy * 24, dir };
            }

            const positions = { srcPos, dstPos, atacante };


            // Rajada isolada (strike de skill de projétil): toca só o stream e o
            // som do disparo, sem repetir PreActions/pose-FX/explosão a cada golpe.
            if (opcoes.somenteStream) {
                if (skill.stream && !opcoes.pularStream) this._dispararStream(skill.stream, srcPos, dstPos);
                if (skill.actionFx && skill.actionFx.sound) this._agendar(0, () => this._tocarSfx(skill.actionFx.sound));
                return;
            }

                        // 0.5 IntroFX canónico (Data.IntroFX do dump): FX de ABERTURA do golpe —
            // toca no início da ação, antes dos PreActions (o wind-up do ataque).
            if (Array.isArray(skill.introFx) && skill.introFx.length) {
                for (const sec of skill.introFx) {
                    const d = Math.max(0, Number(sec && sec.delay) || 0);
                    if (sec && sec.sound) this._agendar(d, () => this._tocarSfx(sec.sound));
                    if (sec && Array.isArray(sec.emitters) && sec.emitters.length) {
                        this._dispararListEmitters(sec.emitters, positions, d);
                    }
                }
            }

            // 1. OnIntro canônico (PMDO): PreActions tocam PRIMEIRO — o motor original
            // espera fx.Delay DEPOIS de cada FX (yield), e o resto da ação só começa no
            // fim do OnIntro. Tudo abaixo é deslocado pelo total retornado.
            const introTicks = this._dispararPreActions(skill.preActions, positions, opcoes.pularPreActionsSound);
            if (skill.sfx && !opcoes.pularSonsDeTiro) this._agendar(introTicks, () => this._tocarSfx(skill.sfx));

            // 1.5 ActionFX - FX da própria ação (Delay relativo AO FIM do OnIntro)
            if (skill.actionFx) {
                // ScreenMovement canonico (ex.: Earthquake): a tela treme durante a propria acao, nao so na explosao.
                if (skill.actionFx.screenMovement) {
                    this.acionarShake(Number(skill.actionFx.screenMovement.maxShake) || 0, Number(skill.actionFx.screenMovement.maxShakeTime) || 0);
                }
                if (skill.actionFx.sound && !opcoes.pularSonsDeTiro) this._agendar(introTicks + (skill.actionFx.delay || 0), () => this._tocarSfx(skill.actionFx.sound));
                if (Array.isArray(skill.actionFx.emitters) && skill.actionFx.emitters.length) {
                    const afxDelay = introTicks + (skill.actionFx.delay || 0);
                    // Judgment (449): sprite sobre o caster, próxima à mão na pose Shoot
                    if (Number(idSkill) === 449) {
                        const d = Number.isFinite(dir) ? dir : 2;
                        const offs = [
                            {dx: 0, dy: 6}, {dx: -6, dy: 4}, {dx: -8, dy: 0}, {dx: -6, dy: -4},
                            {dx: 0, dy: -6}, {dx: 6, dy: -4}, {dx: 8, dy: 0}, {dx: 6, dy: 4}
                        ];
                        const o = offs[d] || offs[2];
                        const srcCaster = { x: srcPos.x + o.dx, y: srcPos.y + o.dy, dir: d };
                        this._dispararListEmitters(skill.actionFx.emitters, { srcPos: srcCaster, dstPos, atacante }, afxDelay);
                    } else {
                        this._dispararListEmitters(skill.actionFx.emitters, positions, afxDelay);
                    }
                }
            }

            // 2. Stream (projétil/tiro) — começa ao fim do OnIntro
            if (skill.stream && !opcoes.pularStream) this._agendar(introTicks, () => this._dispararStream(skill.stream, srcPos, dstPos));

            // 2.5 AreaFX canônica da ação (CircleSquareAreaEmitter no hitbox) - preferir dados do emitter
            // PMDO canonico: o HitboxAction.Emitter (e o fallback dele) so dispara no ActionPassed
            // da pose de golpe do atacante (Character.PerformBattleAction: WaitUntil(ActionPassed)).
            // Vale tambem para pose de suporte/status com loop: actionTimeTicks sempre avanca.
            const aPass = atacante && atacante.currentAction;
            const ehPose = aPass && Number(aPass.hitTimeTicks) > 0;
            const ticksAtePassedArea = ehPose
                ? Math.max(0, Number(aPass.hitTimeTicks || 0) - Number(aPass.actionTimeTicks || 0))
                : 0;
            if (skill.actionAreaFx && Array.isArray(skill.actionAreaFx.anims) && skill.actionAreaFx.anims.length) {
                this._agendar(introTicks + ticksAtePassedArea, () => this._dispararSprinkleArea(skill.actionAreaFx, alvo || atacante, dir, idSkill));
            } else {
                const areaFx = (typeof window !== 'undefined' && window.SKILLS_AREA_FX && idSkill != null)
                    ? window.SKILLS_AREA_FX[String(idSkill)] : null;
                if (areaFx) {
                    // Ember (52): CircleSquareReleaseEmitter canonico (Bursts=4 x 2 particulas, BurstTime=6,
                    // cone de 90 graus a frente, vida curta) - implementacao isolada para o teste do dono do jogo.
                    // PMDO canonico: o FX de area so sai no ActionPassed da pose de golpe do atacante
                    // (Character.PerformBattleAction: WaitUntil(ActionPassed) -> ReleaseHitboxes).
                    // Vale tambem para pose de suporte com loop (status): actionTimeTicks avanca sempre;
                    // o FX acompanha o frame de contato da pose que estiver em curso.
                    const a = atacante && atacante.currentAction;
                    const ehPose = a && Number(a.hitTimeTicks) > 0;
                    const ticksAtePassed = ehPose
                        ? Math.max(0, Number(a.hitTimeTicks || 0) - Number(a.actionTimeTicks || 0))
                        : 0;
                    if (Number(idSkill) === 52) {
                        // Ember (52): CircleSquareReleaseEmitter canonico (Bursts=4 x 2 particulas, BurstTime=6,
                        // cone de 90 graus a frente, vida curta) - implementacao isolada para o teste do dono do jogo.
                        this._agendar(introTicks + ticksAtePassed, () => this._dispararReleaseConeCanonico(areaFx, atacante, dir, idSkill));
                    } else {
                        // Fallback SKILLS_AREA_FX: centro = SQM do caster. O _dispararSprinkleArea
                        // calcula internamente os tiles A FRENTE (vOlhar * (dy+1)) e o arco da frente para o tile.
                        this._agendar(introTicks + ticksAtePassed, () => this._dispararSprinkleArea(areaFx, atacante, dir, idSkill));
                    }
                }
            }

            // 3. Explosion - IntroFX, area, emitters e beams.
            // ThrowAction: a explosão NAO dispara aqui — ela acontece no onLanding
            // (quando o objeto aterrissa no alvo). Passar opcoes.pularExplosao = true
            // é o mecanismo canônico para adiar a explosão até a aterrissagem.
            if (skill.explosion && !opcoes.pularExplosao) {
                // Quando a ação visual cai sobre o alvo (actionFx MoveTo), a explosão acontece
                // no fim do trajeto (lingerStart + moveTime), não junto com o golpe.
                const mover = Array.isArray(skill.actionFx && skill.actionFx.emitters)
                    ? skill.actionFx.emitters.find(e => e && e.emitterType === 'MoveTo') : null;
                if (mover) {
                    const delay = introTicks + Math.max(0, (Number(mover.lingerStart) || 0) + (Number(mover.moveTime) || 0));
                    this._agendar(delay, () => this._dispararExplosaoSkill(skill.explosion, positions, alvo, atacante, dir));
                } else {
                    this._agendar(introTicks, () => this._dispararExplosaoSkill(skill.explosion, positions, alvo, atacante, dir));
                }
            }

            // 4. HitFX — NÃO dispara aqui. Tocar no hitFrame, sincronizado com o TileFX
            // (a mordida toca antes, a explosão depois — canônico PMDO).
        } catch (e) {
            console.warn('[EFFECT] playSkillVfx falhou:', idSkill, e);
        }
    }

    // Núcleo interno de execução da explosão. Pode ser chamado pelo playSkillVfx
    // Aciona tremida de tela (ScreenMovement do ExplodeFX)
    acionarShake(intensidade, duracaoTicks) {
        const inten = Math.max(0, Number(intensidade) || 0);
        const dur = Math.max(1, Number(duracaoTicks) || 0);
        if (inten <= 0) return;
        // Baseado em relógio: a duração é exatamente (ticks a 60fps) no relógio,
        // independente da velocidade com que o loop de atualização roda.
        this._shake = { intensidade: inten, terminarEm: Date.now() + Math.floor(dur * (1000 / 60)) };
    }
    // Chamado pelo game loop: retorna o deslocamento escalonado deste tick (null se inativo)
    obterShake() {
        if (!this._shake) return null;
        if (Date.now() >= this._shake.terminarEm) { this._shake = null; return null; }
        return { intensidade: this._shake.intensidade };
    }
    // (habilidades não-Throw) ou pelo playSkillExplosao (ThrowAction, via onLanding).
    _dispararExplosaoSkill(explosion, positions, alvo, atacante, dir) {
        if (!explosion) return;
        // ScreenMovement canônico: a tela treme (ex.: Gigaton Hammer, Crush Grip, Superpower)
        if (explosion.screenMovement) {
            this.acionarShake(Number(explosion.screenMovement.maxShake) || 0, Number(explosion.screenMovement.maxShakeTime) || 0);
        }
        if (explosion.sound) {
            this._agendar(0, () => this._tocarSfx(explosion.sound));
        }
        // explosion.anim: animacao secundaria de impacto do objeto arremessado
        // (ex.: Egg Bomb -> animIndex 'Blast_Seed'). Dispara exatamente no destino.
        // Se o mesmo AnimIndex ja faz parte de explosion.emitters (que roda com emittersDelay
        // canonico do dump), nao toca de novo — evita disparar a mesma partícula duas vezes.
        const emittersExp = Array.isArray(explosion.emitters) ? explosion.emitters : [];
        const animDuplicadoEmEmitters = !!(explosion.anim && explosion.anim.animIndex &&
            emittersExp.some(e => e && e.animIndex === explosion.anim.animIndex));
        if (explosion.anim && explosion.anim.animIndex && !animDuplicadoEmEmitters) {
            const dst = { x: positions.dstPos.x, y: positions.dstPos.y, dir: positions.dstPos.dir };
            this._agendar(0, () => this._dispararEmitter(explosion.anim, dst));
        }
        for (const fx of (explosion.introFx || [])) {
            const d = Math.max(0, Number(fx.delay) || 0);
            if (fx.sound) this._agendar(d, () => this._tocarSfx(fx.sound));
            if (Array.isArray(fx.emitters) && fx.emitters.length) {
                this._dispararListEmitters(fx.emitters, positions, d);
            }
        }
        if (explosion.areaFx && Array.isArray(explosion.areaFx.anims) && explosion.areaFx.anims.length) {
            // Centro da explosao = ponto de impacto (dstPos): sem alvo, toca no SQM a frente
            // na direcao de olhar, nao no caster - canonico PMDO (o golpe cai na direcao).
            const centroArea = alvo || { pixelX: positions.dstPos.x - 12, pixelY: positions.dstPos.y - 12 };
            this._dispararSprinkleArea(explosion.areaFx, centroArea, dir);
        }
        const dst = { srcPos: positions.dstPos, dstPos: positions.dstPos, atacante };
        const exDelay = Math.max(0, Number(explosion.emittersDelay) || 0);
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
        if (outrasTile.length) this._dispararListEmitters(outrasTile, dst, 0);
    }

    // Dispara a explosão de uma ThrowAction no momento da aterrissagem do objeto.
    // Chamado pelo onLanding de _prepararArremessoPendente em SkillLogic.js.
    // alvo: entidade que recebeu o impacto. atacante: quem lançou.
    playSkillExplosao(idSkill, alvo, atacante) {
        try {
            const skill = this._skillsEmitterFx && this._skillsEmitterFx[String(idSkill)];
            if (!skill || !skill.explosion) return;
            const ax = (atacante && Number.isFinite(atacante.pixelX)) ? atacante.pixelX + 12 : 0;
            const ay = (atacante && Number.isFinite(atacante.pixelY)) ? atacante.pixelY + 12 : 0;
            const dir0 = (atacante && Number.isFinite(atacante.linha)) ? atacante.linha : 2;
            // Sem alvo (golpe no ar): explosao acontece na frente na direcao de olhar,
            // nao sobre o caster - canonico PMDO (a acao acontece na direcao).
            const vDir0 = (typeof window !== 'undefined' && typeof window.vetorDoOlhar === 'function') ? window.vetorDoOlhar(dir0) : { dx: 1, dy: 0 };
            const tx = (alvo && Number.isFinite(alvo.pixelX)) ? alvo.pixelX + 12 : ax + vDir0.dx * 24;
            const ty = (alvo && Number.isFinite(alvo.pixelY)) ? alvo.pixelY + 12 : ay + vDir0.dy * 24;
            const dir = dir0;
            const srcPos = { x: ax, y: ay, dir };
            const dstPos = { x: tx, y: ty, dir };
            const positions = { srcPos, dstPos, atacante };
            this._dispararExplosaoSkill(skill.explosion, positions, alvo, atacante, dir);
        } catch (e) {
            console.warn('[EFFECT] playSkillExplosao falhou:', idSkill, e);
        }
    }

    // HitFX canônico: disparado no hitFrame (entidades.js), por alvo atingido.
    // Canônico: UseDest=true → caster (Destination); false/omitido → alvo (Origin do hitbox).
    playSkillHitFx(idSkill, alvos, atacante) {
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
            const lag = Math.max(0, Math.floor(skill.lagBehind || 0));
            if (skill.hitFx.sound) this._agendar(lag, () => this._tocarSfx(skill.hitFx.sound));
            const atacantePos = atacante
                ? { x: (atacante.pixelX || 0) + 12, y: (atacante.pixelY || 0) + 12, dir: Number.isFinite(atacante.linha) ? atacante.linha : 2 }
                : { x: 0, y: 0, dir: 2 };
            for (const em of (skill.hitFx.emitters || [])) {
                if (!em || !em.animIndex) continue;
                for (const alvo of alvos) {
                    if (!alvo || alvo.estaMorrendo) continue;
                    const alvoPos = { x: (alvo.pixelX || 0) + 12, y: (alvo.pixelY || 0) + 12, dir: Number.isFinite(alvo.linha) ? alvo.linha : 2 };
                    this._dispararListEmitters([em], { srcPos: atacantePos, dstPos: alvoPos }, lag, coneDirs);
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
            const fx = {
                nome, img, x, y, dir,
                frame: 0, frameTick: 0,
                alpha: 1,
                lifetime: 0,
                delayFrames: Math.max(0, Math.floor(delay || 0)),
                g: this._geom(nome),
                cfg: { animIndex: nome, frameTime: 2, alpha: 255, layer: 2 }
            };
            this._fx.push(fx);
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
                const sCycles = (fx.cfg && Number.isFinite(fx.cfg.cycles)) ? Math.max(1, Math.floor(fx.cfg.cycles)) : 1;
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
                    fx.frameTick++;
                    if (fx.frameTick >= frameTime) {
                        fx.frameTick = 0;
                        fx.framesAvançados++;
                        fx.frame = frLo + (((frOff + fx.framesAvançados) % frLen) + frLen) % frLen;
                    }
                    const totalFrames = frLen * sCycles;
                    // minLife: se lifeTicks>0, a particula vive ate lifeTicks (PMDO CreateParticle totalTime),
                    // ciclando os frames; corners restantes usam os passos antigos
                    const minLife = fx.heightMove ? fx.heightMove.totalTicks : (fx.lifeTicks > 0 ? fx.lifeTicks : 0);
                    if (fx.framesAvançados >= totalFrames && fx.lifetime >= minLife) continue;
                    if (fx.framesAvançados >= totalFrames && fx.lifetime < minLife) {
                        fx.frame = (totalFrames - 1) % Math.max(1, g.frames);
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
            const dx = Math.floor(fx.x - dw / 2), dy = Math.floor(fx.y - dh / 2 - locH);
            if (flip) {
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
