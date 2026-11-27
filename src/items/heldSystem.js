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
        return normalizeHeld(ent && ent.equipadoItem);
    }

    function getHeldId(ent) {
        const h = getHeld(ent);
        return h ? h.id : null;
    }

    function setHeld(ent, raw) {
        if (!ent) return null;
        const h = normalizeHeld(raw);
        ent.equipadoItem = h;
        return h;
    }

    function isHeldSticky(ent) {
        return !!(ent && (ent.itemSticky || (ent.statuses && ent.statuses.itemSticky)));
    }

    function isHeldCursed(ent) {
        const h = getHeld(ent);
        return !!(h && h.cursed);
    }

    function canRemoveHeld(ent) {
        if (!getHeld(ent)) return true;
        if (isHeldSticky(ent)) return false;
        if (isHeldCursed(ent) && !ent.canRemoveStuck) return false;
        return true;
    }

    function removeHeld(ent, opts) {
        if (!ent) return { ok: false, reason: 'sem_entidade' };
        const h = getHeld(ent);
        if (!h) return { ok: false, reason: 'sem_item' };
        if (!(opts && opts.ignoreSticky) && isHeldSticky(ent)) return { ok: false, reason: 'sticky' };
        if (!(opts && opts.ignoreCursed) && isHeldCursed(ent) && !ent.canRemoveStuck) return { ok: false, reason: 'cursed' };
        if (opts && Array.isArray(opts.inventario) && Number.isFinite(opts.capacidade) && opts.inventario.length >= opts.capacidade) {
            return { ok: false, reason: 'inventario_cheio' };
        }
        ent.equipadoItem = null;
        if (ent.itemSticky) ent.itemSticky = false;
        if (opts && Array.isArray(opts.inventario)) opts.inventario.push(h);
        return { ok: true, item: h };
    }

    function canEquipHeld(ent, raw, ctx) {
        if (!ent) return { ok: false, reason: 'sem_entidade' };
        const h = normalizeHeld(raw);
        if (!h) return { ok: false, reason: 'item_invalido' };
        if (ctx && Array.isArray(ctx.inventario) && !ctx.inventario.some(function (x) {
            return normalizeHeld(x) && normalizeHeld(x).id === h.id;
        })) return { ok: false, reason: 'item_ausente' };
        if (getHeld(ent) && !canRemoveHeld(ent)) return { ok: false, reason: isHeldSticky(ent) ? 'sticky' : 'cursed' };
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
        setHeld(ent, h);
        return { ok: true, item: h, prev };
    }

    function unequipHeld(ent, ctx) {
        return removeHeld(ent, ctx || {});
    }

    function swapHeld(a, b, ctx) {
        if (!a || !b) return { ok: false, reason: 'sem_entidade' };
        if (!getHeld(a) && !getHeld(b)) return { ok: false, reason: 'sem_item' };
        if (!canRemoveHeld(a)) return { ok: false, reason: isHeldSticky(a) ? 'sticky' : 'cursed' };
        if (!canRemoveHeld(b)) return { ok: false, reason: isHeldSticky(b) ? 'sticky' : 'cursed' };
        const ha = getHeld(a);
        const hb = getHeld(b);
        setHeld(a, hb);
        setHeld(b, ha);
        return { ok: true };
    }

    function toSaveDTO(ent) {
        return getHeld(ent);
    }

    function applySaveDTO(ent, dtoValue) {
        if (!ent) return;
        setHeld(ent, dtoValue);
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

    window.HeldSystem = {
        normalizeHeld, getHeld, getHeldId, setHeld, removeHeld,
        isHeldCursed, isHeldSticky, canRemoveHeld,
        canEquipHeld, equipHeld, unequipHeld, swapHeld,
        toSaveDTO, applySaveDTO,
        getHeldData, isHeldItem, listHeldItems
    };
})();
