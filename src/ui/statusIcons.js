// --- ÍCONES DE STATUS ACIMA DOS PERSONAGENS (canônico PMDO) ---
// Replica o pipeline do RogueEssence/Character.Draw:
//   foreach StatusEffect status in StatusEffects → se Emoticon != "" → desenha acima da cabeça,
//   MAS com múltiplos ícones mostra UM POR VEZ, revezando em roda no MESMO lugar
//   (frameTotal = TotalFrameTick / STATUS_FRAME_LENGTH % (qtd × framesPerIcon)).
//   Se um burst (o "pop" de aplicação) está ativo, SÓ o burst é desenhado.
//   Referência: EMOTICONS-OFFSETS-PMDO-2026-11-12.md §1.2–1.4 (Character.cs).
//
// Formato dos sprites: extraído de Content/Icon/*.dir (canônico .dir):
//   Int64 pngLen | bytes PNG | Int32 tileW | Int32 tileH | Int32 dirs | Int32 totalFrames
//   (a estrutura é confirmada pelo source PMDC/RogueEssence: DirSheet.Load)

// Ícones de ESTÁGIO (canônico PMDO: Emoticon/DropEmoticon de mod_*.json)
const STAGE_ICONS = {
    atk:   { up: 'Arrow_Up_Red',    down: 'Arrow_Down_Red'    },
    def:   { up: 'Arrow_Up_Green',  down: 'Arrow_Down_Green'  },
    spAtk: { up: 'Arrow_Up_Purple', down: 'Arrow_Down_Purple' },
    spDef: { up: 'Arrow_Up_White',  down: 'Arrow_Down_White'  },
    spd:   null, // canônico: mod_speed não tem emoticon
    acc:   { up: 'Arrow_Up_Pink',   down: 'Arrow_Down_Pink'   },
    eva:   { up: 'Arrow_Up_Yellow', down: 'Arrow_Down_Yellow' }
};
// Máximo de setas incluídas na rodada (as de maior |estágio| primeiro)
const MAX_STAGE_ICONS = 3;

// Mapa id -> { sprite, tileW, tileH, totalFrames, coverSQM:boolean }
// burn.json Emoticon=Burn; sleep.json Emoticon=Sleep; freeze usa FreeEmote (cobre o corpo — não é emoticon);
// paralyze.json Emoticon="" (PMDO não desenha nada p/ paralyze — NO draw canônico)
const STATUS_ICONS_REGISTRO = {
    poison:       { sprite: "Skull_White", tileW: 16, tileH: 16, totalFrames: 15 },
    poison_toxic: { sprite: "Skull_Purple", tileW: 16, tileH: 16, totalFrames: 15 },
    burn:         { sprite: "Burn",  tileW: 16, tileH: 16, totalFrames: 7 },
    sleep:        { sprite: "Sleep", tileW: 32, tileH: 32, totalFrames: 10 },
    freeze:       { sprite: "Freeze",tileW: 32, tileH: 32, totalFrames: 6, coverSQM: true },
    paralyze:     null, // PMDO nao desenha emoticon para paralyze
    confuse:      { sprite: "Confuse",tileW: 32, tileH: 32, totalFrames: 4 },
    all_protect: { sprite: "Shield_Green", tileW: 16, tileH: 16, totalFrames: 13 },
    aqua_ring: { sprite: "Cycle_Blue", tileW: 16, tileH: 16, totalFrames: 9 },
    area_counter: { sprite: "Sword_Shield_Green", tileW: 16, tileH: 16, totalFrames: 13 },
    belch: { sprite: "Exclaim_Purple", tileW: 16, tileH: 16, totalFrames: 9 },
    blinker: { sprite: "Blind_Blue", tileW: 8, tileH: 8, totalFrames: 14 },
    chasing: { sprite: "Exclaim_DarkBlue", tileW: 16, tileH: 16, totalFrames: 9 },
    conversion: { sprite: "Cycle_Green", tileW: 16, tileH: 16, totalFrames: 9 },
    conversion_2: { sprite: "Cycle_White", tileW: 16, tileH: 16, totalFrames: 9 },
    counter: { sprite: "Sword_Shield_Brown", tileW: 16, tileH: 16, totalFrames: 13 },
    crafty_shield: { sprite: "Shield_Pink", tileW: 16, tileH: 16, totalFrames: 13 },
    cud_chew: { sprite: "Exclaim_Green", tileW: 16, tileH: 16, totalFrames: 9 },
    cursed: { sprite: "Skull_Red", tileW: 16, tileH: 16, totalFrames: 15 },
    destiny_bond: { sprite: "Skull_DarkBlue", tileW: 16, tileH: 16, totalFrames: 15 },
    detect: { sprite: "Shield_Brown", tileW: 16, tileH: 16, totalFrames: 13 },
    electrified: { sprite: "Cycle_Yellow", tileW: 16, tileH: 16, totalFrames: 9 },
    embargo: { sprite: "X_Brown", tileW: 16, tileH: 16, totalFrames: 9 },
    encore: { sprite: "Exclaim_Pink", tileW: 16, tileH: 16, totalFrames: 9 },
    endure: { sprite: "Exclaim_Red", tileW: 16, tileH: 16, totalFrames: 9 },
    enraged: { sprite: "Fist_Yellow", tileW: 16, tileH: 16, totalFrames: 8 },
    exposed: { sprite: "Exposed_Yellow", tileW: 8, tileH: 8, totalFrames: 14 },
    fairy_lock: { sprite: "X_Purple", tileW: 16, tileH: 16, totalFrames: 9 },
    fire_pledge: { sprite: "Sword_Brown", tileW: 16, tileH: 16, totalFrames: 13 },
    focus_energy: { sprite: "Sword_Pink", tileW: 16, tileH: 16, totalFrames: 13 },
    follow_me: { sprite: "Exclaim_Pink", tileW: 16, tileH: 16, totalFrames: 9 },
    grass_pledge: { sprite: "Sword_Brown", tileW: 16, tileH: 16, totalFrames: 13 },
    grudge: { sprite: "Shield_Purple", tileW: 16, tileH: 16, totalFrames: 13 },
    heal_block: { sprite: "X_Gray", tileW: 16, tileH: 16, totalFrames: 9 },
    in_love: { sprite: "Exclaim_Pink", tileW: 16, tileH: 16, totalFrames: 9 },
    kings_shield: { sprite: "Shield_Yellow", tileW: 16, tileH: 16, totalFrames: 13 },
    light_screen: { sprite: "Shield_Yellow", tileW: 16, tileH: 16, totalFrames: 13 },
    lucky_chant: { sprite: "Cycle_White", tileW: 16, tileH: 16, totalFrames: 9 },
    magic_coat: { sprite: "Shield_Green", tileW: 16, tileH: 16, totalFrames: 13 },
    magnet_rise: { sprite: "Cycle_Yellow", tileW: 16, tileH: 16, totalFrames: 9 },
    mental_charged: { sprite: "Cycle_Red", tileW: 16, tileH: 16, totalFrames: 9 },
    metal_burst: { sprite: "Sword_Shield_White", tileW: 16, tileH: 16, totalFrames: 13 },
    mini_counter: { sprite: "Sword_Shield_Blue", tileW: 16, tileH: 16, totalFrames: 13 },
    miracle_eye: { sprite: "Sight_Red", tileW: 8, tileH: 8, totalFrames: 12 },
    mirror_coat: { sprite: "Sword_Shield_Pink", tileW: 16, tileH: 16, totalFrames: 13 },
    mist: { sprite: "Shield_White", tileW: 16, tileH: 16, totalFrames: 13 },
    nightmare: { sprite: "Skull_Pink", tileW: 16, tileH: 16, totalFrames: 15 },
    perish_song: { sprite: "Exclaim_White", tileW: 16, tileH: 16, totalFrames: 9 },
    pierce: { sprite: "Sword_LightBlue", tileW: 16, tileH: 16, totalFrames: 13 },
    powder: { sprite: "Exclaim_Red", tileW: 16, tileH: 16, totalFrames: 9 },
    protect: { sprite: "Shield_Green", tileW: 16, tileH: 16, totalFrames: 13 },
    quick_guard: { sprite: "Shield_Red", tileW: 16, tileH: 16, totalFrames: 13 },
    rage_powder: { sprite: "Fist_Red", tileW: 16, tileH: 16, totalFrames: 8 },
    reflect: { sprite: "Shield_Blue", tileW: 16, tileH: 16, totalFrames: 13 },
    regeneration: { sprite: "Cycle_Green", tileW: 16, tileH: 16, totalFrames: 9 },
    retaliate: { sprite: "Sword_Brown", tileW: 16, tileH: 16, totalFrames: 13 },
    safeguard: { sprite: "Shield_Tan", tileW: 16, tileH: 16, totalFrames: 13 },
    salt_cure: { sprite: "Skull_Tan", tileW: 16, tileH: 16, totalFrames: 15 },
    sleepless: { sprite: "Exposed_Red", tileW: 8, tileH: 8, totalFrames: 14 },
    snatch: { sprite: "Question_DarkBlue", tileW: 16, tileH: 16, totalFrames: 10 },
    stat_charged: { sprite: "Cycle_White", tileW: 16, tileH: 16, totalFrames: 9 },
    status_protection: { sprite: "Shield_Brown", tileW: 16, tileH: 16, totalFrames: 13 },
    sure_shot: { sprite: "Sword_LightBlue", tileW: 16, tileH: 16, totalFrames: 13 },
    taunted: { sprite: "Fist_DarkBlue", tileW: 16, tileH: 16, totalFrames: 8 },
    torment: { sprite: "Exclaim_DarkBlue", tileW: 16, tileH: 16, totalFrames: 9 },
    type_boosted: { sprite: "Arrow_Up_Red", tileW: 16, tileH: 16, totalFrames: 11 },
    type_converted: { sprite: "Sword_Yellow", tileW: 16, tileH: 16, totalFrames: 13 },
    type_protected: { sprite: "Shield_Green", tileW: 16, tileH: 16, totalFrames: 13 },
    water_pledge: { sprite: "Sword_Brown", tileW: 16, tileH: 16, totalFrames: 13 },
    weakness_drain: { sprite: "Cycle_DarkBlue", tileW: 16, tileH: 16, totalFrames: 9 },
    wide_guard: { sprite: "Shield_White", tileW: 16, tileH: 16, totalFrames: 13 },
    wish: { sprite: "Exclaim_Yellow", tileW: 16, tileH: 16, totalFrames: 9 },
    yawning: { sprite: "Yawn", tileW: 48, tileH: 48, totalFrames: 33 },
};

// Preço de cada frame do ícone (FrameTick — equivalente ao STATUS_FRAME_LENGTH do PMDO)
const STATUS_FRAME_TICKS = 6;
// Preço de RODADA por ícone (canônico: framesPerIcon = 24 ticks por ícone mostrado)
const RODADA_TICKS = 24;

// Folga entre o FUNDO do ícone e o topo da massa da cabeça (px).
// O canônico PMDO deixa 8px (frontDraw = head − 16px); o projeto opta por respiro mínimo (2px)
// pelo feedback do jogador — o ícone lê melhor junto à cabeça.
const FOLGA_ICONES_STATUS = -4;

class StatusIconsRenderer {
    constructor() {
        this.imgs = {};
        this.tick = 0;
    }

    // Âncora de cabeça via renderizador do mundo (estimada pela silhueta do frame atual).
    // Null enquanto o sprite carrega ou se a silhueta estiver vazia — nesse caso, fallback no tile.
    _ancoraCabeca(actor) {
        try {
            // 'render' é const global de script clássico (jogo.html); typeof é seguro aqui
            const r = (typeof render !== "undefined") ? render : (typeof window !== "undefined" ? window.render : null);
            if (r && typeof r.getHeadAnchor === "function") return r.getHeadAnchor(actor);
        } catch (_) { }
        return null;
    }

    _obterImg(nome) {
        if (!nome) return null;
        if (this.imgs[nome]) return this.imgs[nome];
        const img = new Image();
        img.src = "assets/statusico/" + nome + ".png";
        this.imgs[nome] = img;
        return img;
    }

    // Emoticon "pop" (PMDO canônico): durante o instante após o golpe inteiro, o ícone PISCA
    _bumpAtivo(actor) {
        if (!actor || !actor.emoticonBumpUntil) return false;
        if (Date.now() >= actor.emoticonBumpUntil) { delete actor.emoticonBumpUntil; delete actor.bumpEfeitos; return false; }
        return true;
    }

    // Montar a lista de ícones PERSISTENTES (rodada canônica):
    // setas de estágio (as de maior |estágio| primeiro) + o ícone do major status
    _montarItens(actor) {
        const itens = [];
        if (actor.statStages) {
            const candidatos = [];
            for (const stat of Object.keys(STAGE_ICONS)) {
                const v = Number(actor.statStages[stat]) || 0;
                if (v === 0) continue;
                const def = STAGE_ICONS[stat];
                if (!def) continue; // spd: sem emoticon (canônico)
                candidatos.push({ sprite: v > 0 ? def.up : def.down, tileW: 16, tileH: 16, totalFrames: 11, abs: Math.abs(v) });
            }
            candidatos.sort((a, b) => b.abs - a.abs);
            for (const c of candidatos.slice(0, MAX_STAGE_ICONS)) itens.push(c);
        }
        const id = actor.statusAtual;
        const defStatus = id && STATUS_ICONS_REGISTRO[id];
        if (defStatus && !defStatus.coverSQM) {
            itens.push({ sprite: defStatus.sprite, tileW: defStatus.tileW, tileH: defStatus.tileH, totalFrames: defStatus.totalFrames, isStatus: true });
        }
        // Fase 3: volateis persistentes (BadStatusState com Emoticon no JSON)
        if (actor.volateis) {
            for (const vid of Object.keys(actor.volateis)) {
                const defVol = STATUS_ICONS_REGISTRO[vid];
                if (!defVol || defVol.coverSQM) continue;
                itens.push({ sprite: defVol.sprite, tileW: defVol.tileW, tileH: defVol.tileH, totalFrames: defVol.totalFrames, isStatus: true });
            }
        }
        return itens;
    }

    // Ícones recém-aplicados pelo golpe atual (o "pop" vence a rodada — como o currentEmote do PMDO)
    _montarBumpItens(actor) {
        if (!Array.isArray(actor.bumpEfeitos)) return [];
        const itens = [];
        for (const e of actor.bumpEfeitos) {
            if (e.tipo === 'stage') {
                const def = STAGE_ICONS[e.stat];
                if (!def) continue;
                itens.push({ sprite: e.v > 0 ? def.up : def.down, tileW: 16, tileH: 16, totalFrames: 11, bump: true });
            } else if (e.tipo === 'status') {
                const def = STATUS_ICONS_REGISTRO[e.id];
                if (!def || def.coverSQM) continue; // freeze — FreeEmote cobre o corpo inteiro, não é emoticon
                itens.push({ sprite: def.sprite, tileW: def.tileW, tileH: def.tileH, totalFrames: def.totalFrames, bump: true, isStatus: true });
            }
        }
        return itens;
    }

    _desenharIcone(ctx, actor, item, comPop) {
        const img = this._obterImg(item.sprite);
        if (!img || !img.complete || img.naturalWidth === 0) return;
        const frame = Math.floor(this.tick / STATUS_FRAME_TICKS) % item.totalFrames;
        const sx = frame * item.tileW;

        let dx, dy;
        if (item.coverSQM) {
            // freeze — FreeEmote cobre o corpo inteiro
            dx = Math.round(actor.pixelX + (24 - item.tileW) / 2);
            dy = Math.round(actor.pixelY + (24 - item.tileH) / 2);
        } else {
            // Fundo do ícone ~FOLGA_ICONES_STATUS acima do topo da massa da cabeça (silhueta)
            const ancora = this._ancoraCabeca(actor);
            dx = ancora ? Math.round(ancora.x - item.tileW / 2) : Math.round(actor.pixelX - (item.tileW) / 2 + 12);
            dy = ancora ? Math.round(ancora.y - item.tileH - FOLGA_ICONES_STATUS) : Math.round(actor.pixelY - item.tileH - 2);
        }

        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.globalAlpha = this._alphaDe(actor, actor.opacidadeVisual, comPop);
        ctx.drawImage(img, sx, 0, item.tileW, item.tileH, dx, dy, item.tileW, item.tileH);
        ctx.restore();
    }

    _alphaDe(actor, baseAlpha, comPop) {
        if (!comPop && !(actor.emoticonBumpUntil && Date.now() < actor.emoticonBumpUntil)) return baseAlpha;
        // PoP: pisca liga/desliga rápido (~4-5 trocas por segundo)
        const fase = Math.floor(Date.now() / 110) % 2;
        return fase === 0 ? 1 : 0.12;
    }

    // Pré-carrega os ícones das espécies necessárias
    preload() {
        for (const chave of Object.keys(STATUS_ICONS_REGISTRO)) {
            const def = STATUS_ICONS_REGISTRO[chave];
            if (def) this._obterImg(def.sprite);
        }
        for (const def of Object.values(STAGE_ICONS)) {
            if (!def) continue;
            this._obterImg(def.up);
            this._obterImg(def.down);
        }
    }

    // FREEZE (DrawEffect=1 + FreeEmote "Freeze" do freeze.json): a caixa de gelo cobre a sprite
    // inteira — centrada no eixo do corpo, subindo do chão, escalada pela geometria real do frame
    // (como a sombra canônica), mín. 1× (32×32). Não pisca; é desenhada ANTES dos emoticons.
    desenharFreeEmote(ctx, actor) {
        if (!actor || actor.opacidadeVisual <= 0) return;
        const def = actor.statusAtual ? STATUS_ICONS_REGISTRO[actor.statusAtual] : null;
        if (!def || !def.coverSQM) return;
        const img = this._obterImg(def.sprite);
        if (!img || !img.complete || img.naturalWidth === 0) return;
        const frame = Math.floor(this.tick / STATUS_FRAME_TICKS) % def.totalFrames;
        const sx = frame * def.tileW;
        let geo = null;
        try {
            const r = (typeof render !== 'undefined') ? render : (typeof window !== 'undefined' ? window.render : null);
            if (r && typeof r._obterGeometria === 'function') geo = r._obterGeometria(actor);
        } catch (_) { }
        const frameW = Math.max(1, (geo && geo.largura) || actor.fw || def.tileW);
        const frameH = Math.max(1, (geo && geo.altura) || actor.fh || def.tileH);
        // Escala em passos de 0,5 para cobrir o corpo sem distorcer demais os pixels
        const escala = Math.max(1, Math.round(Math.max(frameW, frameH) / def.tileW * 2) / 2);
        const dw = Math.round(def.tileW * escala);
        const dh = Math.round(def.tileH * escala);
        const destBaseX = geo ? geo.destX : Math.round(actor.pixelX - ((actor.fw || def.tileW) - 24) / 2);
        const centroCorpoX = Math.round(destBaseX + frameW / 2);
        const ancoraSombra = (geo && geo.quadro && geo.quadro.ancoraSombra) ? geo.quadro.ancoraSombra : null;
        const baseY = ancoraSombra ? Math.round(geo.destY + ancoraSombra.y)
                    : (geo ? geo.centroSombraY
                    : Math.round(actor.pixelY + 24));
        const dx = Math.round(centroCorpoX - dw / 2);
        const dy = Math.round(baseY - dh + Math.round(frameH * 0.08)); // finca pouquinho no chão
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.globalAlpha = actor.opacidadeVisual;
        ctx.drawImage(img, sx, 0, def.tileW, def.tileH, dx, dy, dw, dh);
        ctx.restore();
    }

    // Desenha os ícones sobre a cabeça de um ator. ctx tem a transformação do mundo já aplicada (zoom, câmera).
    // Canônico PMDO: UM ícone por vez no mesmo ponto, revezando em roda; durante o burst só o recém-aplicado.
    desenharAcima(ctx, actor) {
        if (!actor || actor.opacidadeVisual <= 0) return;
        // FreeEmote do Freeze: cobre o corpo (DrawEffect=1) — desenhado ANTES dos emoticons
        this.desenharFreeEmote(ctx, actor);
        const bump = this._bumpAtivo(actor);
        const itens = bump ? this._montarBumpItens(actor) : this._montarItens(actor);
        if (!itens.length) return;
        // Um ícone por vez, no mesmo lugar (canônico: roda de ícones unicamente posicionada)
        const indice = itens.length === 1 ? 0 : Math.floor(this.tick / RODADA_TICKS) % itens.length;
        this._desenharIcone(ctx, actor, itens[indice], bump);
    }

    desenharTodos(ctx, atores) {
        if (!atores) return;
        // Um tick por frame de render — vale para ícones de status E setas de estágio,
        // independentemente de quantos atores têm efeito no campo (canônico: 1 animação global)
        this.tick++;
        for (const a of atores) this.desenharAcima(ctx, a);
    }
}

window.statusIcons = new StatusIconsRenderer();
window.STATUS_ICONS = STATUS_ICONS_REGISTRO;
