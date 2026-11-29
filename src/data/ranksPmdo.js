// --- TABELA DE RANKS DO PMDO (GERADA) ---
// GERADO a partir de third_party/PMDOSetup/PMDO/Data/Rank/*.json (v0.8.12).
// Nao editar a mao. Uso: window.RANKS_PMDO[id] -> { nomePt, bagSize, fameToNext, next }.
window.RANKS_PMDO = {
    "bronze": { nomePt: "Bronze", bagSize: 32, fameToNext: 300, next: "silver" },
    "diamond": { nomePt: "Diamante", bagSize: 48, fameToNext: 6400, next: "super" },
    "gold": { nomePt: "Ouro", bagSize: 48, fameToNext: 1600, next: "platinum" },
    "grandmaster": { nomePt: "Grão-Mestre", bagSize: 48, fameToNext: 0, next: null },
    "hyper": { nomePt: "Hiper", bagSize: 48, fameToNext: 50000, next: "master" },
    "master": { nomePt: "Mestre", bagSize: 48, fameToNext: 100000, next: "grandmaster" },
    "none": { nomePt: "Nenhum", bagSize: 24, fameToNext: 1, next: "normal" },
    "normal": { nomePt: "Normal", bagSize: 24, fameToNext: 100, next: "bronze" },
    "platinum": { nomePt: "Platina", bagSize: 48, fameToNext: 3200, next: "diamond" },
    "silver": { nomePt: "Prata", bagSize: 40, fameToNext: 1200, next: "gold" },
    "super": { nomePt: "Super", bagSize: 48, fameToNext: 12000, next: "ultra" },
    "ultra": { nomePt: "Ultra", bagSize: 48, fameToNext: 20000, next: "hyper" },
};
window.CADEIA_RANKS = ["none", "normal", "bronze", "silver", "gold", "platinum", "diamond", "super", "ultra", "hyper", "master", "grandmaster"];
