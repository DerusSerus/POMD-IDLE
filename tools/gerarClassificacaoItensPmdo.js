// Gera src/data/itensClassificacaoPmdo.js a partir do dataset LOCAL do PMDO 0.8.12.
// Uso: node tools/gerarClassificacaoItensPmdo.js
//
// Fonte: third_party/PMDOSetup/PMDO/Data/Item/*.json e Data/Status/*.json.
// Materia-prima para a IA canonica de itens (AIPlan.cs GetItemUseValues/
// GetItemThrowValues): Estados do item (BerryState/SeedState/WandState/AmmoState),
// SortCategory (10 = medicinas manufaturadas), ArcThrow e os eventos do UseEvent.
//
// Saida: window.ITENS_CLASSIFICACAO_PMDO = {
//   "<id>": { estados, categoria, arremessoArco, acaoUso, efeitos, status }
// }
//
// efeitos e uma lista derivada dos eventos canonicos do UseEvent.OnHits:
//   cura_hp, cura_pp, cura_status, comida, buff, ofensivo, debuff, utilitario.
// Status referenciados sao lidos de Data/Status/<id>.json: MajorStatusState ou
// BadStatusState tornam o StatusStateBattleEvent/StatusBattleEvent um debuff.

const fs = require('fs');
const path = require('path');

const SRC_ITEM = 'F:/POMD IDLE/third_party/PMDOSetup/PMDO/Data/Item';
const SRC_STATUS = 'F:/POMD IDLE/third_party/PMDOSetup/PMDO/Data/Status';
const DEST = path.join(__dirname, '..', 'src', 'data', 'itensClassificacaoPmdo.js');

const cls = (t) => (t ? String(t).split(',')[0].split('.').pop() : '');

const CACHE_STATUS = new Map();
function statusNegativo(id) {
    const k = String(id || '');
    if (!k) return false;
    if (CACHE_STATUS.has(k)) return CACHE_STATUS.get(k);
    let negativo = false;
    try {
        const f = path.join(SRC_STATUS, k + '.json');
        if (fs.existsSync(f)) {
            const o = JSON.parse(fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, '')).Object || {};
            const estados = (o.StatusStates || []).map(s => cls(s && s.$type));
            negativo = estados.includes('MajorStatusState') || estados.includes('BadStatusState');
        }
    } catch (_) {
        negativo = false;
    }
    CACHE_STATUS.set(k, negativo);
    return negativo;
}

const EVENTOS_POSITIVOS = {
    RestoreHPEvent: 'cura_hp',
    RestorePPEvent: 'cura_pp',
    RemoveStateStatusBattleEvent: 'cura_status',
    RemoveStatusBattleEvent: 'cura_status',
    VitaminEvent: 'buff',
    ChangeToElementEvent: 'buff'
};

const EVENTOS_OFENSIVOS = new Set([
    'DamageFormulaEvent', 'DamageMoneyEvent', 'OHKODamageEvent',
    'CutHPDamageEvent', 'InvokeCustomBattleEvent'
]);

const EVENTOS_UTILITARIOS = new Set([
    'RemoveTrapEvent', 'RemoveTerrainStateEvent', 'RemoveItemEvent', 'CleanseTeamEvent',
    'WarpHereEvent', 'ExitDungeonEvent', 'StoreItemEvent', 'TossItemEvent',
    'ItemizerEvent', 'BattlelessEvent', 'MugItemEvent'
]);

function classificarEvento(valor) {
    const tipo = cls(valor && valor.$type);
    if (!tipo) return null;
    if (EVENTOS_POSITIVOS[tipo]) return EVENTOS_POSITIVOS[tipo];
    if (tipo === 'StatusStackBattleEvent') return Number(valor.Stack) < 0 ? 'debuff' : 'buff';
    if (EVENTOS_OFENSIVOS.has(tipo)) return 'ofensivo';
    if (tipo === 'StatusStateBattleEvent' || tipo === 'StatusBattleEvent') {
        if (tipo === 'StatusBattleEvent' && String(valor.StatusID || '') === 'regeneration') return 'cura_hp';
        return statusNegativo(valor.StatusID) ? 'debuff' : 'buff';
    }
    if (tipo === 'LevelChangeEvent') return Number(valor.Level) >= 0 ? 'buff' : 'debuff';
    if (tipo === 'PPTo1Event' || tipo === 'BanMoveEvent' || tipo === 'ReverseStateStatusBattleEvent'
        || tipo === 'RandomWarpEvent' || tipo === 'WarpToEndEvent' || tipo === 'SwitcherEvent'
        || tipo === 'LureEvent' || tipo === 'TransformEvent' || tipo === 'AdNihiloEvent') return 'debuff';
    if (tipo === 'RestoreBellyEvent') return Number(valor.Heal) < 0 ? 'debuff' : 'comida';
    if (EVENTOS_UTILITARIOS.has(tipo)) return 'utilitario';
    return null;
}

const RELEVANTE = (estados, categoria) =>
    estados.includes('BerryState') || estados.includes('SeedState')
    || estados.includes('WandState') || estados.includes('AmmoState')
    || Number(categoria) === 10;

const linhas = [];
let total = 0;
const arquivos = fs.readdirSync(SRC_ITEM).filter(f => f.endsWith('.json')).sort();
for (const f of arquivos) {
    let o;
    try {
        o = JSON.parse(fs.readFileSync(path.join(SRC_ITEM, f), 'utf8').replace(/^\uFEFF/, '')).Object;
    } catch (_) {
        continue;
    }
    if (!o || o.Released === false) continue;
    const id = f.slice(0, -5);
    const estados = (o.ItemStates || []).map(s => cls(s && s.$type)).filter(Boolean);
    const categoria = Number(o.SortCategory) || 0;
    if (!RELEVANTE(estados, categoria)) continue;

    const hits = (o.UseEvent && o.UseEvent.OnHits) || [];
    const efeitos = [];
    const status = [];
    for (const h of hits) {
        const v = h && h.Value;
        if (!v) continue;
        const ef = classificarEvento(v);
        if (ef && !efeitos.includes(ef)) efeitos.push(ef);
        if ((cls(v.$type) === 'StatusStateBattleEvent' || cls(v.$type) === 'StatusBattleEvent')
            && v.StatusID && !status.includes(v.StatusID)) {
            status.push(String(v.StatusID));
        }
    }
    // Ordem estavel de prioridade (cura/status antes de buff/comida) para a IA.
    const ORDEM = ['cura_status', 'cura_hp', 'cura_pp', 'comida', 'buff', 'ofensivo', 'debuff', 'utilitario'];
    efeitos.sort((a, b) => ORDEM.indexOf(a) - ORDEM.indexOf(b));

    const reg = {
        estados,
        categoria,
        arremessoArco: o.ArcThrow === true,
        acaoUso: cls(o.UseAction && o.UseAction.$type) || '',
        efeitos
    };
    if (status.length) reg.status = status;
    linhas.push('    ' + JSON.stringify(id) + ': ' + JSON.stringify(reg) + ',');
    total++;
}

const cabecalho = [
    '// --- CLASSIFICACAO CANONICA DE ITENS DO PMDO (GERADA) ---',
    '// GERADO AUTOMATICAMENTE por tools/gerarClassificacaoItensPmdo.js - NAO EDITE A MAO.',
    '// Fonte: PMDO 0.8.12 (third_party/PMDOSetup/PMDO/Data/Item/*.json e Data/Status/*.json).',
    '// Cobre os itens com BerryState/SeedState/WandState/AmmoState ou SortCategory 10.',
    '// Uso: window.ITENS_CLASSIFICACAO_PMDO["berry_oran"] -> { estados, categoria, arremessoArco, acaoUso, efeitos }',
    'window.ITENS_CLASSIFICACAO_PMDO = {'
];
const rodape = ['};', ''];

fs.writeFileSync(DEST, cabecalho.concat(linhas, rodape).join('\n'), 'utf8');
console.log('Gerado ' + DEST + ' com ' + total + ' itens.');
