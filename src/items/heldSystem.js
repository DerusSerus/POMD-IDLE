// Backend HELD canonico do PMDO adaptado ao POMD IDLE.
// Fonte de verdade unica do formato de equipadoItem e das regras de remocao.
(function () {
    'use strict';

    function normalizeHeld(raw) {
        if (!raw) return null;
        if (typeof raw === 'string') raw = { id: raw };
        if (typeof raw !== 'object') return null;
        const id = String(raw.id || raw.ID || '').trim();
        if (!id) return null;
        return {
            id,
            cursed: !!raw.cursed || !!raw.Cursed,
            hiddenValue: typeof raw.hiddenValue === 'string' ? raw.hiddenValue
                : (typeof raw.HiddenValue === 'string' ? raw.HiddenValue : ''),
            amount: Number.isFinite(Number(raw.amount ?? raw.Amount)) ? Math.trunc(Number(raw.amount ?? raw.Amount)) : 0,
            price: Number.isFinite(Number(raw.price ?? raw.Price)) ? Math.trunc(Number(raw.price ?? raw.Price)) : 0
        };
    }

    function getHeld(ent) {
        if (!ent) return null;
        const h = normalizeHeld(ent.equipadoItem);
        // Save legado: itemSticky era um campo separado. No PMDO canonico
        // sticky e AutoCurse sao o mesmo InvItem.Cursed; migrar na leitura.
        if (h && (ent.itemSticky || (ent.statuses && ent.statuses.itemSticky))) h.cursed = true;
        return h;
    }

    function getHeldId(ent) {
        const h = getHeld(ent);
        return h ? h.id : null;
    }

    // Hook canonico dos JSONs Data/Item/held_*.json (chaves de topo do Object).
    const FASE_HOOK = {
        onEquips: 'OnEquips', onRefresh: 'OnRefresh', onActions: 'OnActions',
        beforeHittings: 'BeforeHittings', afterHittings: 'AfterHittings',
        beforeBeingHits: 'BeforeBeingHits', afterBeingHits: 'AfterBeingHits',
        afterActions: 'AfterActions', onTurnEnds: 'OnTurnEnds'
    };

    // PMDO usa nomes ingleses; o motor POMD IDLE usa elementos em pt-BR.
    // Os nomes devem bater com o mapa do motor (SkillData.js), inclusive acentos,
    // para que MultiplyElementEvent funcione com agua/eletrico/acao reais.
    const ELEMENTOS = {
        FIGHTING: 'LUTADOR', NORMAL: 'NORMAL', FIRE: 'FOGO', WATER: 'ÁGUA',
        GRASS: 'PLANTA', ELECTRIC: 'ELÉTRICO', ICE: 'GELO', POISON: 'VENENOSO',
        GROUND: 'TERRA', FLYING: 'VOADOR', PSYCHIC: 'PSIQUICO', BUG: 'INSETO',
        ROCK: 'PEDRA', GHOST: 'FANTASMA', DRAGON: 'DRAGAO', DARK: 'SOMBRIO',
        STEEL: 'METAL', FAIRY: 'FADA'
    };

    function limparEfeitosDeHeld(ent) {
        if (!ent) return;
        ent.heldMoveLock = null;
        ent.heldSpeedBonus = 0;
        ent.tauntAtivo = false;
    }

    function bonusVelocidade(ent) {
        return ent ? (Number(ent.heldSpeedBonus) || 0) : 0;
    }

    // Stat de batalha usado por eventos como SpeedPowerEvent. O bonus do held
    // nao altera o stat base salvo no save.
    function velocidadeEfetiva(ent) {
        return bonusVelocidade(ent) + (Number(ent && ent.velocidade) || 0);
    }

    function setHeld(ent, raw, opts) {
        if (!ent) return null;
        const h = normalizeHeld(raw);
        const anterior = getHeldId(ent);
        if (anterior !== (h && h.id)) limparEfeitosDeHeld(ent);
        ent.equipadoItem = h;
        // OnEquips so e disparado por equipHeld: saves antigos e transferencias
        // de item nao devem re-amaldicoar um held (ex.: choice band legado).
        if (h && !(opts && opts.semOnEquip)) onEquip(ent, { atacante: ent, alvo: ent });
        return h;
    }

    // PMDC usa um unico InvItem.Cursed para AutoCurse e para
    // SetItemStickyEvent. isHeldSticky e mantido como alias de compatibilidade.
    function isHeldCursed(ent) {
        const h = getHeld(ent);
        return !!(h && h.cursed);
    }

    function isHeldSticky(ent) {
        return isHeldCursed(ent);
    }

    function canRemoveHeld(ent) {
        if (!getHeld(ent)) return true;
        if (isHeldCursed(ent) && !ent.canRemoveStuck) return false;
        return true;
    }

    function removeHeld(ent, opts) {
        if (!ent) return { ok: false, reason: 'sem_entidade' };
        const h = getHeld(ent);
        if (!h) return { ok: false, reason: 'sem_item' };
        const ignorar = !!(opts && (opts.ignoreCursed || opts.ignoreSticky));
        if (!ignorar && isHeldCursed(ent) && !ent.canRemoveStuck) return { ok: false, reason: 'cursed' };
        if (opts && Array.isArray(opts.inventario) && Number.isFinite(opts.capacidade) && opts.inventario.length >= opts.capacidade) {
            return { ok: false, reason: 'inventario_cheio' };
        }
        ent.equipadoItem = null;
        if (ent.itemSticky) ent.itemSticky = false;
        if (ent.statuses && ent.statuses.itemSticky) delete ent.statuses.itemSticky;
        limparEfeitosDeHeld(ent);
        if (opts && Array.isArray(opts.inventario)) opts.inventario.push(h);
        return { ok: true, item: h };
    }

    function canEquipHeld(ent, raw, ctx) {
        if (!ent) return { ok: false, reason: 'sem_entidade' };
        const h = normalizeHeld(raw);
        if (!h) return { ok: false, reason: 'item_invalido' };
        // Somente ids do catalogo canonico podem ser equipados; saves legados
        // continuam sendo normalizados por setHeld/applySaveDTO sem esta triagem.
        if (!isHeldItem(h.id)) return { ok: false, reason: 'item_desconhecido' };
        if (ctx && Array.isArray(ctx.inventario) && !ctx.inventario.some(function (x) {
            return normalizeHeld(x) && normalizeHeld(x).id === h.id;
        })) return { ok: false, reason: 'item_ausente' };
        if (getHeld(ent) && !canRemoveHeld(ent)) return { ok: false, reason: 'cursed' };
        return { ok: true, item: h };
    }

    function equipHeld(ent, raw, ctx) {
        const chk = canEquipHeld(ent, raw, ctx);
        if (!chk.ok) return chk;
        const h = normalizeHeld(raw);
        let prev = null;
        if (getHeld(ent)) {
            const rm = removeHeld(ent, ctx || {});
            if (!rm.ok) return rm;
            prev = rm.item;
        }
        if (ctx && Array.isArray(ctx.inventario)) {
            const i = ctx.inventario.findIndex(function (x) {
                const n = normalizeHeld(x);
                return n && n.id === h.id;
            });
            if (i >= 0) ctx.inventario.splice(i, 1);
        }
        setHeld(ent, h, { semOnEquip: true });
        const ctxHeld = ctx || { atacante: ent, alvo: ent };
        onEquip(ent, ctxHeld);
        onRefresh(ent, ctxHeld);
        return { ok: true, item: h, prev };
    }

    function unequipHeld(ent, ctx) {
        return removeHeld(ent, ctx || {});
    }

    function swapHeld(a, b, ctx) {
        if (!a || !b) return { ok: false, reason: 'sem_entidade' };
        if (!getHeld(a) && !getHeld(b)) return { ok: false, reason: 'sem_item' };
        const opts = {
            ignoreSticky: !!(ctx && ctx.ignoreSticky),
            ignoreCursed: !!(ctx && ctx.ignoreCursed)
        };
        // Um dos lados pode estar vazio (ex.: HitCounterEvent do sticky barb);
        // nesse caso a "remocao" eh um no-op que devolve null.
        const ra = getHeld(a) ? removeHeld(a, opts) : { ok: true, item: null };
        if (!ra.ok) return { ok: false, reason: ra.reason };
        const rb = getHeld(b) ? removeHeld(b, opts) : { ok: true, item: null };
        if (!rb.ok) {
            if (ra.item) {
                setHeld(a, ra.item, { semOnEquip: true });
                onRefresh(a, { atacante: a, alvo: a });
            }
            return { ok: false, reason: rb.reason };
        }
        // Trocar de portador nao e equipar pela bolsa: OnEquips (AutoCurse) so
        // corre em equipHeld. OnRefresh reaplica speed/taunt/lock no novo dono.
        setHeld(a, rb.item, { semOnEquip: true });
        setHeld(b, ra.item, { semOnEquip: true });
        onRefresh(a, { atacante: a, alvo: a });
        onRefresh(b, { atacante: b, alvo: b });
        return { ok: true };
    }

    function toSaveDTO(ent) {
        return getHeld(ent);
    }

    function applySaveDTO(ent, dtoValue) {
        if (!ent) return;
        // Carregar checkpoint nao e equipar: OnEquips (AutoCurse) so corre em
        // equipHeld, para nao amaldicoar um save legado so por abri-lo.
        setHeld(ent, dtoValue, { semOnEquip: true });
    }

    function getHeldData(id) {
        const catalogo = (typeof window !== 'undefined') ? window.HELD_ITEMS_PMDO : null;
        return (catalogo && id) ? (catalogo[String(id)] || null) : null;
    }

    function isHeldItem(id) {
        return !!getHeldData(id);
    }

    function listHeldItems() {
        const catalogo = (typeof window !== 'undefined') ? window.HELD_ITEMS_PMDO : null;
        return catalogo ? Object.keys(catalogo) : [];
    }

    // Eventos de um hook, conforme serializados no JSON canonico do held.
    function eventosDoHeld(ent, hook) {
        const dados = getHeldData(getHeldId(ent));
        if (!dados || !dados.eventsByHook || !hook) return [];
        const lista = dados.eventsByHook[hook];
        return Array.isArray(lista) ? lista : [];
    }

    function dispatcher() {
        return (typeof window !== 'undefined') ? window.battleEventDispatcher : null;
    }

    // Os JSONs brutos serializam "$type": "PMDC.Dungeon.XEvent, PMDC"; os
    // handlers do motor sao registrados sem a assembly.
    function eventoComTipoSimples(ev) {
        const copia = Object.assign({}, ev);
        if (typeof copia.$type === 'string') copia.$type = copia.$type.split(',')[0].trim();
        return copia;
    }

    function despacharDoHeld(ent, hook, ctxBase) {
        if (hook !== 'OnEquips' && typeof window !== 'undefined' && window.mapStatus && typeof window.mapStatus.temMagicRoom === 'function' && window.mapStatus.temMagicRoom()) {
            return [];
        }
        const d = dispatcher();
        if (!d || typeof d.despacharEvento !== 'function') return [];
        const eventos = eventosDoHeld(ent, hook);
        if (!eventos.length) return [];
        const fase = Object.keys(FASE_HOOK).find(k => FASE_HOOK[k] === hook) || null;
        const ctx = typeof d.criarContexto === 'function'
            ? d.criarContexto(ctxBase || {})
            : (ctxBase || {});
        const resultados = [];
        for (const ev of eventos) {
            if (ctx.cancelado) break;
            resultados.push(d.despacharEvento(ctx, Object.assign(eventoComTipoSimples(ev), { __heldOwner: ent }), fase));
        }
        return resultados;
    }

    function onEquip(ent, ctx) {
        return despacharDoHeld(ent, 'OnEquips', ctx || { atacante: ent, alvo: ent });
    }

    function onRefresh(ent, ctx) {
        return despacharDoHeld(ent, 'OnRefresh', ctx || { atacante: ent, alvo: ent });
    }

    function onTurnEnd(ent, ctx) {
        return despacharDoHeld(ent, 'OnTurnEnds', ctx || { atacante: ent, alvo: ent });
    }

    // Multiplicadores de dano dos helds MVP. Cada tipo de evento eh resolvido
    // pelo handler canonico registrado no battleEventDispatcher; aqui apenas
    // agregamos o resultado conforme o portador e a fase do evento.
    function modifyDamage(ctx) {
        const base = ctx || {};
        const soma = { element: 1, effective: 1, category: 1, damage: 1, total: 1, aplicados: [] };
        if (typeof window !== 'undefined' && window.mapStatus && typeof window.mapStatus.temMagicRoom === 'function' && window.mapStatus.temMagicRoom()) {
            return soma;
        }
        const d = dispatcher();
        if (!d || typeof d.despacharEvento !== 'function') return soma;
        const pares = [
            [base.atacante, 'OnActions', 'onActions'],
            [base.atacante, 'BeforeHittings', 'beforeHittings'],
            [base.alvo, 'BeforeBeingHits', 'beforeBeingHits']
        ];
        for (const par of pares) {
            const ent = par[0]; const hook = par[1]; const fase = par[2];
            for (const ev of eventosDoHeld(ent, hook)) {
                const evCtx = typeof d.criarContexto === 'function'
                    ? d.criarContexto(Object.assign({}, base, { fase }))
                    : Object.assign({}, base, { fase });
                const r = d.despacharEvento(evCtx, Object.assign(eventoComTipoSimples(ev), { __heldOwner: ent }), fase);
                const v = (r && r.result) || {};
                const mult = Number(v.multiplicador);
                if (!Number.isFinite(mult) || v.aplicavel === false) continue;
                const tipo = String(ev.$type || '');
                if (tipo.includes('MultiplyElementEvent')) soma.element *= mult;
                else if (tipo.includes('MultiplyEffectiveEvent')) soma.effective *= mult;
                else if (tipo.includes('MultiplyCategoryEvent')) soma.category *= mult;
                else if (tipo.includes('MultiplyDamageEvent')) soma.damage *= mult;
                else continue;
                soma.aplicados.push({ tipo: eventoComTipoSimples(ev).$type.split('.').pop(), multiplicador: mult, held: getHeldId(ent) });
            }
        }
        soma.total = soma.element * soma.effective * soma.category * soma.damage;
        return soma;
    }

    function afterAction(ctx) {
        const base = ctx || {};
        return despacharDoHeld(base.atacante, 'AfterActions', base);
    }

    function afterHit(ctx) {
        const base = ctx || {};
        return despacharDoHeld(base.atacante, 'AfterHittings', base);
    }

    // MoveLockEvent (choice items): o primeiro slot usado fica travado.
    function registrarMove(ent, slot) {
        if (!ent || !getHeld(ent)) return false;
        const dados = getHeldData(getHeldId(ent));
        const eventoLock = dados && dados.eventsByHook && Array.isArray(dados.eventsByHook.OnRefresh)
            ? dados.eventsByHook.OnRefresh.find(e => String(e.$type || '').includes('MoveLockEvent'))
            : null;
        if (!eventoLock) return false;
        const statusId = String(eventoLock.LastSlotStatusID || 'last_used_move_slot');
        ent.heldMoveLock = { statusId, slot: slot == null ? null : slot, lockOthers: eventoLock.LockOthers !== false };
        return true;
    }

    function canUseMove(ent, slot) {
        if (!ent || !ent.heldMoveLock || !ent.heldMoveLock.lockOthers) return true;
        if (ent.heldMoveLock.slot == null) return true;
        return String(ent.heldMoveLock.slot) === String(slot);
    }

    window.HeldSystem = {
        normalizeHeld, getHeld, getHeldId, setHeld, removeHeld,
        isHeldCursed, isHeldSticky, canRemoveHeld,
        canEquipHeld, equipHeld, unequipHeld, swapHeld,
        toSaveDTO, applySaveDTO,
        getHeldData, isHeldItem, listHeldItems,
        eventosDoHeld, onEquip, onRefresh, onTurnEnd, modifyDamage,
        afterAction, afterHit, registrarMove, canUseMove,
        bonusVelocidade, velocidadeEfetiva,
        FASE_HOOK, ELEMENTOS
    };
})();
