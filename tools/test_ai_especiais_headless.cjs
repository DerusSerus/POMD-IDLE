// Teste headless dos especiais da IA (plano A5): ordens de equipe, thief e
// shopkeeper. Fontes canonicas:
// - third_party/PMDOSetup/PMDO/Data/AI/*.json (Assignable, Plans)
// - third_party/PMDC/PMDC/Dungeon/AI/WaitUntilAttackedPlan.cs (WaitUntilMapStatusPlan)
// - third_party/PMDC/PMDC/Dungeon/AI/ThiefPlan.cs
// - third_party/PMDOSetup/PMDO/Data/MapStatus/{thief,shopping,shop_security}.json
// Uso: node tools/test_ai_especiais_headless.cjs
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');

let falhas = 0;
const ok = (condicao, mensagem) => {
    if (condicao) console.log('OK: ' + mensagem);
    else { console.error('FALHOU: ' + mensagem); falhas++; }
};

global.window = globalThis;
global.Image = class {
    constructor() { this.complete = true; this.naturalWidth = 16; this.naturalHeight = 16; }
    set src(v) { this._src = v; }
    get src() { return this._src; }
};
global.document = {
    addEventListener() {}, getElementById() { return null; },
    createElement() { return { style: {}, getContext() { return {}; } }; },
    head: { appendChild() {} }
};
window.hud = { enviarMensagemLog() {} };

for (const rel of ['src/entities/aiFlags.js', 'src/entities/aiChoices.js',
    'src/entities/pokemonai.js']) {
    (0, eval)(fs.readFileSync(path.join(ROOT, rel), 'utf8') + '\n//# sourceURL=' + rel);
}

const AITactic = window.AITactic;
const proto = (plano) => (plano && plano.constructor ? plano.constructor.name : '');

// --- 1. Ordens de equipe: exatamente as 6 taticas Assignable do canone ---
{
    const esperadas = ['stick_together', 'go_after_foes', 'avoid_trouble', 'get_away', 'split_up', 'wait_there'];
    const ids = (AITactic.TATICAS_EQUIPE || []).map(t => t.id);
    ok(ids.length === 6, 'AITactic.TATICAS_EQUIPE tem 6 taticas de equipe');
    for (const id of esperadas) ok(ids.includes(id), 'ordem de equipe canonica registrada: ' + id);
    for (const t of AITactic.TATICAS_EQUIPE) {
        ok(!!t.tatica && t.tatica.id === t.id && Array.isArray(t.tatica.planos),
            'ordem de equipe ' + t.id + ' aponta para a tatica completa');
    }
}

// --- 2. SHOPKEEPER: WaitUntilMapStatusPlan("thief") + sequencia do JSON ---
{
    const t = AITactic.SHOPKEEPER;
    ok(!!t, 'AITactic.SHOPKEEPER existe');
    const planos = (t && t.planos) || [];
    const seq = planos.map(proto);
    const esperada = ['WaitUntilMapStatusPlan', 'PreBuffPlan', 'AttackFoesPlan', 'AvoidAlliesPlan', 'ExplorePlan', 'WaitPlan'];
    ok(JSON.stringify(seq) === JSON.stringify(esperada),
        'SHOPKEEPER segue a sequencia de shopkeeper.json: ' + seq.join(' > '));
    ok(planos[0] && planos[0].statusIndex === 'thief',
        'SHOPKEEPER espera o MapStatus thief (WaitUntilMapStatusPlan)');
}

// --- 3. THIEF: ThiefPlan + sequencia do JSON ---
{
    const t = AITactic.THIEF;
    ok(!!t, 'AITactic.THIEF existe');
    const planos = (t && t.planos) || [];
    const seq = planos.map(proto);
    const esperada = ['ThiefPlan', 'AttackFoesPlan', 'ExplorePlan', 'WaitPlan'];
    ok(JSON.stringify(seq) === JSON.stringify(esperada),
        'THIEF segue a sequencia de thief.json: ' + seq.join(' > '));
    ok(planos[0] instanceof window.AvoidPlan,
        'ThiefPlan deriva de AvoidPlan (PMDC)');
}

// --- 4. WaitUntilMapStatusPlan: espera enquanto o status nao esta ativo ---
{
    const plano = new window.WaitUntilMapStatusPlan({ statusIndex: 'thief' });
    window.mapStatus = { id: null };
    const espera = plano.executar({}, null, {});
    ok(espera && espera.tipo === 'WAIT', 'WaitUntilMapStatusPlan espera sem o status thief');
    window.mapStatus = { id: 'thief' };
    ok(plano.executar({}, null, {}) === null, 'WaitUntilMapStatusPlan libera quando thief esta ativo');
    delete window.mapStatus;
}

// --- 5. shopSystem: marcarThief aplica o MapStatus thief e hostiliza ---
{
    const src = fs.readFileSync(path.join(ROOT, 'src/world/shopSystem.js'), 'utf8');
    ok(/marcarThief\s*\(/.test(src), 'shopSystem expoe marcarThief');
    ok(/aplicar\?\.\(THIEF/.test(src), 'marcarThief aplica o MapStatus thief');
    ok(/_hostilizarLojista\s*\(/.test(src), 'marcarThief hostiliza o lojista');
    ok(/_spawnGuardasIniciais\s*\(/.test(src), 'marcarThief aciona os guardas');
    const canonicos = ['thief', 'shopping', 'shop_security'];
    for (const id of canonicos) {
        const f = path.join(ROOT, 'third_party/PMDOSetup/PMDO/Data/MapStatus', id + '.json');
        ok(fs.existsSync(f), 'MapStatus canonico presente: ' + id);
    }
}

// --- 6. Missao/resgate: alvo neutro usa slow_wander + mission_target ---
{
    const t = AITactic.SLOW_WANDER;
    ok(!!t, 'AITactic.SLOW_WANDER existe');
    const seq = (t && t.planos || []).map(proto);
    ok(JSON.stringify(seq) === JSON.stringify(['WaitPeriodPlan', 'FollowLeaderPlan', 'ExplorePlan', 'WaitPlan']),
        'SLOW_WANDER segue a sequencia de slow_wander.json: ' + seq.join(' > '));

    const mt = AITactic.MISSION_TARGET;
    ok(!!mt, 'AITactic.MISSION_TARGET existe');
    const seqMt = (mt && mt.planos || []).map(proto);
    ok(JSON.stringify(seqMt) === JSON.stringify(['WaitPeriodPlan', 'ExplorePlan', 'WaitPlan']),
        'MISSION_TARGET segue a sequencia de mission_target.json: ' + seqMt.join(' > '));

    const srcMissao = fs.readFileSync(path.join(ROOT, 'src/world/missaoSpawn.js'), 'utf8');
    ok(/TATICA\s*=\s*'slow_wander'/.test(srcMissao),
        'missaoSpawn usa a tatica canonica slow_wander no alvo neutro');
    ok(/AITactic\.obter\(TATICA\)/.test(srcMissao),
        'missaoSpawn resolve a tatica pelo registro canonico');
}

console.log('');
if (falhas > 0) {
    console.error('FALHAS: ' + falhas);
    process.exit(1);
}
console.log('Especiais da IA OK (equipe, thief e shopkeeper).');
