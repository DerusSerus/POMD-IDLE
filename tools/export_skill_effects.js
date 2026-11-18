// Exportador GERAL de efeitos de skill (canônico PMDO)
// Uso: node tools/export_skill_effects.js
//
// Varre Object.Data.OnHits e Object.Data.AfterActions de cada skill Released e classifica:
//   - StatusBattleEvent        → { k:'status', status, chance, who }
//   - StatusStackBattleEvent   → { k:'stage',  stat, delta, chance, who }
//   - WeatherStackEvent        → { k:'stage',  stat, delta:1, chance:100, who }  (dobra sob sol — clima ainda não existe; fica registrado só como +1)
//   - DamageFormulaEvent       → ignorado de propósito (o dano é tratado pelo motor de dano)
//   - StatusBattleEvent        → { k:'status', status, chance, who }
//   - StatusStackBattleEvent   → { k:'stage',  stat, delta, chance, who, sunnyBonus? }
//   - WeatherStackEvent        → { k:'stage',  stat, delta:1, chance:100, who, sunnyBonus:true }
//   - RestoreHPEvent           → { k:'heal', num, den, chance:100, who }              (Recover: 1/2 HP)
//   - HPDrainEvent             → { k:'drain', drainFraction, chance:100, who:'user' }  (Giga Drain ½ / Leech Life 1× do dano)
//   - HPRecoilEvent            → { k:'recoil', fraction, maxHP, chance:100, who:'user' } (Double Edge: máxHP/5)
//   - MaxHPDamageEvent         → { k:'maxhp_damage', hpFraction, chance:100, who }      (Sonic Boom/Fling/Belly Drum)
//   - LevelDamageEvent         → { k:'level_damage', affectTarget, numerator, denominator, chance:100, who:'target' } (Seismic Toss)
//   - UserHPDamageEvent        → { k:'user_hp_damage', reverse, chance:100, who:'target'} (Dragon Rage/Final Gambit)
//   - HPTo1Event               → { k:'hp_to_1', chance:100, who }                      (Memento: usuário → 1 HP)
//   - OHKODamageEvent          → { k:'ohko', chance:100, who:'target' }                (Fissure & cia.)
//   - GiveMapStatusEvent       → { k:'mapstatus', statusId, counter, who:'user' }      (Sunny Day / Rain Dance)
//   - WeatherHPEvent           → { k:'weather_heal', weather, weatherPair, hpDiv, hpDen:12, chance:100, who } (Morning Sun / Synthesis)
//   - GiveContinuousDamageEvent→ { k:'bind', statusId, chance:100, who }               (Bind/Wrap/Salt Cure)
//   - KnockBackEvent           → { k:'knockback', distance, chance:100, who:'target' } (Roar / Dragon Tail)
//   - ThrowBackEvent           → { k:'knockback', distance, chance:100, who:'target' } (Fling — empurrão + dano)
//   - HopEvent                 → { k:'hop', distance, reverse, chance:100, who }       (Splash / U-turn)
//   - RemoveStateStatusBattleEvent → { k:'heal_status', chance:100, who }              (Healing Wish: remove BadStatus)
//   Wrappers (AdditionalEndEvent/GroupEvent/OnHitAnyEvent/OnHitEvent/HitEvent/OnActions/BeforeActions) são
//   apenas estruturais — os filhos são processados normalmente e os wrappers NÃO são contados como falha.
//   CrashLandEvent (Jump Kick) / AddElementEvent (Water Sport) / MirrorMoveEvent / SwitcherEvent /
//   RandomWarpEvent / HealState → ainda fora (registrados como não suportados).
//   - qualquer outro tipo      → contado e reportado como NÃO SUPORTADO (não quebra o export)
//
// Chance: vem de SkillStates → AdditionalEffectState.EffectChance (0 ou ausente = 100 para status
// garantidos como Leech Seed / Poison Powder; caso contrário o roll usa a chance da ROM).
// AffectTarget=false → efeito no USUÁRIO (SelfInflicted), caso contrário no ALVO.
//
// Saída: data/skill_effects.json
// Saída: data/skill_effects_data.js (window.SKILLS_EFFECTS)

const fs = require('fs');
const path = require('path');
// Fonte canonica: third_party/PMDOSetup/PMDO/Data/Skill (caminho relativo ao projeto).
// O caminho absoluto antigo fica como fallback para maquinas que ainda usam o workspace original.
const SRC_CANDIDATOS = [
    path.join(__dirname, '..', 'third_party', 'PMDOSetup', 'PMDO', 'Data', 'Skill'),
    'F:/POMD IDLE/third_party/PMDOSetup/PMDO/Data/Skill'
];
const SRC = SRC_CANDIDATOS.find(p => fs.existsSync(p));
if (!SRC) {
    console.error('Pasta de skills do PMDO nao encontrada. Candidatos:');
    for (const p of SRC_CANDIDATOS) console.error('  ' + p);
    process.exit(1);
}
const DEST_JSON = path.join(__dirname, '..', 'data', 'skill_effects.json');
const DEST_JS = path.join(__dirname, '..', 'data', 'skill_effects_data.js');

// GiveMapStatusEvent.Counter = 0 no dump significa "usar o Counter do MapStatusData"
// (MapCountDownState.Counter = 50 nos climas/terrenos), NÃO duração 5.
const SRC_MAPSTATUS = path.join(path.dirname(SRC), 'MapStatus');
function counterPadraoMapStatus(id) {
    try {
        const p = path.join(SRC_MAPSTATUS, String(id) + '.json');
        const j = JSON.parse(fs.readFileSync(p, 'utf8').replace(/^﻿/, '')).Object;
        const st = (j.StatusStates || []).find(s => String(s.$type || '').includes('MapCountDownState'));
        const c = st ? Number(st.Counter) : NaN;
        if (Number.isFinite(c) && c > 0) return c;
    } catch (e) { /* usa o fallback */ }
    return 50;
}

// StatusData → chave de estágio no nosso motor
const STAT_MAP = {
    mod_attack: 'atk',
    mod_defense: 'def',
    mod_special_attack: 'spAtk',
    mod_special_defense: 'spDef',
    mod_speed: 'spd',
    mod_accuracy: 'acc',
    mod_evasion: 'eva'
};

const out = {};
const counts = {};
const unsupported = {};
const bump = (m, k) => { m[k] = (m[k] || 0) + 1; };

function* walkEvents(node) {
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node)) { for (const v of node) yield* walkEvents(v); return; }
    if (node.$type) yield node;
    // InvokeCustomBattleEvent (PMDC InvokeBattleEvent.cs): o sub-ataque (HitboxAction/
    // Explosion/NewData) roda no battleEventDispatcher com os alinhamentos do proprio
    // evento (Sparkly Swirl = Self+Friend, Range 5). Nao herdar esses filhos para a
    // lista de efeitos do golpe principal: a cura de status cairia no inimigo atingido.
    const ignoraFilhos = String(node.$type || '').includes('InvokeCustomBattleEvent');
    for (const [k, v] of Object.entries(node)) {
        if (ignoraFilhos && (k === 'HitboxAction' || k === 'Explosion' || k === 'NewData')) continue;
        if (v && typeof v === 'object' && v !== node) yield* walkEvents(v);
    }
}

for (const f of fs.readdirSync(SRC)) {
    if (!f.endsWith('.json')) continue;
    let j;
    try { j = JSON.parse(fs.readFileSync(path.join(SRC, f), 'utf8').replace(/^﻿/, '')).Object; } catch (e) { continue; }
    if (!j.Released) continue;
    const id = Number(j.IndexNum);
    if (!Number.isFinite(id)) continue;

    const data = j.Data || {};
    const addEffect = (data.SkillStates || []).find(s => s && s.$type && s.$type.includes('AdditionalEffectState'));
    const chance = addEffect ? (Number(addEffect.EffectChance) || 0) : 0;

    const found = [...walkEvents(data.OnHits || []), ...walkEvents(data.AfterActions || [])];
    const effects = [];

    for (const ev of found) {
        const t = String(ev.$type || '');
        const who = (ev.AffectTarget === false) ? 'user' : 'target';

        if (t.includes('DamageFormulaEvent')) continue; // dano: fora do escopo deste export

        // --- Estruturalmente ignorados (contém os filhos que importam; não são "falhas") ---
        const WRAPPERS = ['AdditionalEndEvent', 'GroupEvent', 'OnHitAnyEvent', 'OnHitEvent', 'HitEvent', 'AdditionalEvent', 'AfterActions', 'OnHits', 'UserEvent', 'TargetEvent', 'OnTurn', 'BeforeHit', 'AfterHit', 'BeforeTryActions', 'BeforeActions', 'OnActions', 'Char'];
        if (WRAPPERS.some(w => t.includes(w)) || !t || t === 'undefined') continue;

        // --- Fase 1/2: vida, dreno, recoil, dano especial ---
        if (t.includes('RestoreHPEvent')) {
            effects.push({ k: 'heal', num: Number(ev.Numerator) || 1, den: Number(ev.Denominator) || 2, chance: 100, who });
            bump(counts, 'heal'); continue;
        }
        if (t.includes('HPDrainEvent')) {
            effects.push({ k: 'drain', drainFraction: Math.max(1, Number(ev.DrainFraction) || 1), chance: 100, who: 'user' });
            bump(counts, 'drain'); continue;
        }
        if (t.includes('HPRecoilEvent')) {
            effects.push({ k: 'recoil', fraction: Math.max(1, Number(ev.Fraction) || 5), maxHP: (ev.MaxHP !== false), chance: 100, who: 'user' });
            bump(counts, 'recoil'); continue;
        }
        if (t.includes('MaxHPDamageEvent')) {
            // Belly Drum: dano no USUÁRIO (custo de vida) quando há HPActionCheckEvent no BeforeActions; senão no ALVO (Sonic Boom/Fling)
            const rawBefore = JSON.stringify(data.BeforeActions || []);
            const userCost = rawBefore.includes('HPActionCheckEvent');
            effects.push({ k: 'maxhp_damage', hpFraction: Math.max(1, Number(ev.HPFraction) || 4), chance: 100, who: userCost ? 'user' : 'target' });
            bump(counts, 'maxhp_damage'); continue;
        }
        if (t.includes('LevelDamageEvent')) {
            // Seismic Toss (aninhado no ThrowBackEvent): dano fixo = nivel * num / den.
            // AffectTarget=false -> nivel do USUARIO; true -> nivel do ALVO (canonico FixedDamageEvent).
            effects.push({
                k: 'level_damage',
                affectTarget: ev.AffectTarget === true,
                numerator: Math.max(1, Number(ev.Numerator) || 1),
                denominator: Math.max(1, Number(ev.Denominator) || 1),
                chance: 100,
                who: 'target'
            });
            bump(counts, 'level_damage'); continue;
        }
        if (t.includes('UserHPDamageEvent')) {
            effects.push({ k: 'user_hp_damage', reverse: ev.Reverse === true, chance: 100, who: 'target' });
            bump(counts, 'user_hp_damage'); continue;
        }
        if (t.includes('HPTo1Event')) {
            effects.push({ k: 'hp_to_1', chance: 100, who });
            bump(counts, 'hp_to_1'); continue;
        }
        if (t.includes('OHKODamageEvent')) {
            effects.push({ k: 'ohko', chance: 100, who: 'target' });
            bump(counts, 'ohko'); continue;
        }
        // --- Fase 4: clima (mapStatus) ---
        if (t.includes('GiveMapStatusEvent')) {
            const statusId = String(ev.StatusID || '');
            // Counter: 0 no dump = default do MapStatusData (50 nos climas/terrenos).
            const counter = Number(ev.Counter) > 0 ? Number(ev.Counter) : counterPadraoMapStatus(statusId);
            if (statusId) effects.push({ k: 'mapstatus', statusId, counter, chance: 100, who: 'user' });
            bump(counts, 'mapstatus'); continue;
        }
        if (t.includes('WeatherHPEvent')) {
            const pares = ev.WeatherPair || {};
            const weatherPair = {};
            for (const [clima, valor] of Object.entries(pares)) weatherPair[clima] = valor === true;
            const weather = Object.keys(weatherPair).find(k => weatherPair[k]) || 'sunny';
            // Canonico WeatherHPEvent: HPDiv/12 do MaxHP; clima favoravel dobra, desfavoravel divide por 2.
            effects.push({
                k: 'weather_heal',
                weather,
                weatherPair,
                hpDiv: Math.max(1, Number(ev.HPDiv) || 6),
                hpDen: 12,
                chance: 100,
                who
            });
            bump(counts, 'weather_heal'); continue;
        }
        // --- Fase 3: contínuo/binding (Bind/Wrap/Salt Cure) ---
        if (t.includes('GiveContinuousDamageEvent')) {
            effects.push({ k: 'bind', statusId: String(ev.StatusID || 'bind'), chance: 100, who });
            bump(counts, 'bind'); continue;
        }
        // --- Fase 3: movimento ---
        if (t.includes('KnockBackEvent')) {
            effects.push({ k: 'knockback', distance: Math.max(1, Number(ev.Distance) || 4), chance: 100, who: 'target' });
            bump(counts, 'knockback'); continue;
        }
        if (t.includes('ThrowBackEvent')) {
            const distance = Math.max(1, Number(ev.Distance) || 4);
            effects.push({ k: 'knockback', distance, chance: 100, who: 'target' });
            // MaxHPDamageEvent aninhado já é capturado pelo walkEvents
            bump(counts, 'knockback'); continue;
        }
        if (t.includes('HopEvent')) {
            effects.push({ k: 'hop', distance: Math.max(1, Number(ev.Distance) || 2), reverse: ev.Reverse === true, chance: 100, who });
            bump(counts, 'hop'); continue;
        }
        // --- RemoveStateStatusBattleEvent ---
        // States traz as CLASSES de state (nao o status nominal): StatChangeState sao os
        // estagios mod_* (Haze/Clear Smog/Freezy Frost) e BadStatusState/MajorStatusState
        // sao os status ruins (Heal Bell/Refresh/Aromatherapy/Healing Wish).
        if (t.includes('RemoveStateStatusBattleEvent')) {
            const classes = (Array.isArray(ev.States) ? ev.States : []).map(s => String((s && s.type) || ''));
            if (classes.some(c => c.includes('StatChangeState'))) {
                effects.push({ k: 'reset_stages', chance: 100, who });
                bump(counts, 'reset_stages'); continue;
            }
            effects.push({ k: 'heal_status', chance: 100, who });
            bump(counts, 'heal_status'); continue;
        }

        if (t.includes('StatusBattleEvent')) {
            const status = String(ev.StatusID || '');
            if (!status) continue;
            effects.push({ k: 'status', status, chance: chance || 100, who });
            bump(counts, 'status');
            continue;
        }
        if (t.includes('StatusStackBattleEvent')) {
            const status = String(ev.StatusID || '');
            const stat = STAT_MAP[status];
            if (!stat) { bump(unsupported, 'StatusStack:' + (status || '?')); continue; }
            effects.push({ k: 'stage', stat, status, delta: Number(ev.Stack) || 1, chance: chance || 100, who });
            bump(counts, 'stage');
            continue;
        }
        if (t.includes('WeatherStackEvent')) {
            const status = String(ev.StatusID || '');
            const stat = STAT_MAP[status];
            if (!stat) { bump(unsupported, 'WeatherStack:' + (status || '?')); continue; }
            // WeatherStackEvent (growth & cia.) dobra o estágio sob sol — marca sunnyBonus para o motor
            const sunnyBonus = String(ev.WeatherID || '').toLowerCase() === 'sunny';
            effects.push({ k: 'stage', stat, status, delta: 1, chance: 100, who, sunnyBonus });
            bump(counts, 'stage');
            continue;
        }
        // Nada mais é ignorado silenciosamente do que WRAPPERS (os filhos foram processados). Tudo aqui sobrou → não suportado
        bump(unsupported, t.split('.').pop().split(',')[0] || t);
    }

    if (effects.length) out[String(id)] = effects;
}

fs.writeFileSync(DEST_JSON, JSON.stringify(out, null, 2));
fs.writeFileSync(DEST_JS,
    '// GERADO AUTOMATICAMENTE por tools/export_skill_effects.js — NÃO EDITE À MÃO\n' +
    '// Fonte: Data/Skill/*.json (Released) — Data.OnHits/AfterActions (canônico PMDO)\n' +
    'window.SKILLS_EFFECTS = ' + JSON.stringify(out) + ';\n');

console.log('Skills Released com efeitos mapeados:', Object.keys(out).length);
console.log('Contagem por tipo:', JSON.stringify(counts));
const topUnsupported = Object.entries(unsupported).sort((a, b) => b[1] - a[1]).slice(0, 20);
console.log('Não suportados (tipo → ocorrências):', JSON.stringify(Object.fromEntries(topUnsupported), null, 1));
console.log('Gerado:', DEST_JSON, '|', DEST_JS);
