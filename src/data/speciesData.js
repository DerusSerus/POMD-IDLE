// --- MOTOR DE STATS POR ESPÉCIE (canônico PMDO, via MonsterFormData.cs) ---
// Adaptado à realidade do nosso jogo.
// Fórmulas canônicas (Data/StartParams.xml: MaxLevel=100):
//   HP mínimo:  floor((BaseHP + 130) * Nível / 100) + 10   (BaseHP <= 1: floor(Nível/10)+1)
//   Outra:      floor((BaseStat + 30) * Nível / 100) + 5
//   EXP: window.SPECIES_GROWTH (data/growth_tables_data.js, copiado de GrowthGroup/*.json):
//        table[i] = EXP acumulado para ALCANÇAR o nível (i+1); tabela[0] = 0, tabela[99] = MaxLevel.
//        expNecessariaEspecie devolve a exigência POR NÍVEL (cum do próximo menos cum do atual).
// Stats são calculados na criação e recalculados a cada Level Up.

const GROWTH_GROUPS = Object.freeze(['medium_fast', 'medium_slow', 'fast', 'slow', 'erratic', 'fluctuating']);
const MAX_LEVEL = 100;

function nomeNormalizado(val) {
    return String(val || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
}

function encontrarEspecie(nome) {
    const chave = nomeNormalizado(nome);
    // Fonte primária: window.MONSTER_STATS (base stats + expTable + expYield)
    const primario = (typeof window !== "undefined" && window.MONSTER_STATS) ? window.MONSTER_STATS[chave] : null;
    if (primario) return primario;
    // Fallback: dados elementais do dump (se o stats não foi carregado)
    const legado = (typeof window !== "undefined" && window.MONSTERS_GEN1) ? window.MONSTERS_GEN1[chave] : null;
    return legado || null;
}

function calcularHpMin(base, nivel) {
    if (base > 1) return Math.floor((base + 130) * nivel / 100) + 10;
    return Math.floor(nivel / 10) + 1; // BaseHP <= 1 (respeita o ramo do dump)
}

function calcularStatMin(base, nivel) {
    return Math.floor((base + 30) * nivel / 100) + 5;
}

function statsDeEspecie(nome, nivel) {
    const e = nome && encontrarEspecie(nome);
    if (!e) return null;
    const lvl = Math.max(1, Math.min(MAX_LEVEL, Number(nivel) | 0)) || 1;
    const baseHP = Number(e.baseHP) | 0;
    return {
        hp: calcularHpMin(baseHP, lvl),
        vidaMaxima: calcularHpMin(baseHP, lvl),
        atk:  calcularStatMin(Number(e.baseAtk)   | 0, lvl),
        def:  calcularStatMin(Number(e.baseDef)   | 0, lvl),
        matk: calcularStatMin(Number(e.baseMAtk)  | 0, lvl),
        mdef: calcularStatMin(Number(e.baseMDef)  | 0, lvl),
        spe:  calcularStatMin(Number(e.baseSpeed) | 0, lvl),
        speed: calcularStatMin(Number(e.baseSpeed) | 0, lvl),
        expTable: String(e.expTable || 'medium_fast'),
        baseExpYield: Number(e.expYield) || 0
    };
}

// Peso canônico da espécie (PMDC MonsterFormData.Weight via Forms[0]).
// Usado por WeightBasePowerEvent (Low Kick 67 / Grass Knot 447): o base power
// do golpe é recalculado pelo peso do alvo (faixas 10/25/50/100/200).
function pesoDeEspecie(nome) {
    const chave = nomeNormalizado(nome);
    const pesos = (typeof window !== "undefined" && window.MONSTER_WEIGHTS) ? window.MONSTER_WEIGHTS : null;
    if (!pesos) return null;
    if (Number.isFinite(pesos[chave])) return Number(pesos[chave]);
    const e = encontrarEspecie(nome);
    const chave2 = e && e.speciesFile ? nomeNormalizado(e.speciesFile) : null;
    if (chave2 && Number.isFinite(pesos[chave2])) return Number(pesos[chave2]);
    return null;
}

// EXP acumulado para ALCANÇAR o nível lv (lv 1..100; lv 1 = 0)
function expAcumuladaEspecie(nome, nivel) {
    const e = nome && encontrarEspecie(nome);
    const lv = Math.floor(Number(nivel) || 1);
    if (lv <= 1) return 0;
    if (lv > MAX_LEVEL) return null;
    const grupo = e ? String(e.expTable || 'medium_fast').toLowerCase().trim() : 'medium_fast';
    const tabela = (typeof window !== "undefined" && window.SPECIES_GROWTH) ? window.SPECIES_GROWTH[grupo] : null;
    if (!tabela) return null;
    return Number(tabela[lv - 1]) | 0; // tabela[lv-1] = EXP acumulado para alcançar lv
}

// Exigência de EXP POR NÍVEL para avançar de `nivel` para `nivel+1`
function expNecessariaEspecie(nome, nivel) {
    const lv = Math.floor(Number(nivel) || 1);
    if (lv >= MAX_LEVEL) return null; // nível máximo — não há próximo
    const atual = expAcumuladaEspecie(nome, lv);
    const proximo = expAcumuladaEspecie(nome, lv + 1);
    if (atual === null || proximo === null) return null;
    return Math.max(1, proximo - atual);
}

window.speciesData = { obterEspecie: encontrarEspecie, statsDeEspecie, pesoDeEspecie, expNecessariaEspecie, expAcumuladaEspecie, GROWTH_GROUPS, MAX_LEVEL };
