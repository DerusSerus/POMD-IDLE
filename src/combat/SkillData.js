// --- CENTRAL DE ARMAZENAMENTO DE INFOS E DADOS DE GOLPES PMD (SKILLDATA.JS) ---
// Mapa EN (dump do PMDO, ex.: "electric") -> PT (chaves da TABELA_EFETIVIDADE)
const ELEMENTO_EN_PARA_PT = {
    none: "NORMAL", normal: "NORMAL", fighting: "LUTADOR", fire: "FOGO", ice: "GELO",
    electric: "ELÉTRICO", flying: "VOADOR", grass: "PLANTA", ground: "TERRA", poison: "VENENOSO",
    bug: "INSETO", dark: "SOMBRIO", water: "ÁGUA", psychic: "PSIQUICO", dragon: "DRAGAO",
    rock: "PEDRA", ghost: "FANTASMA", fairy: "FADA", steel: "METAL"
};

function elementoSkillParaPt(el) {
    if (!el) return "NORMAL";
    const chave = String(el).trim().toLowerCase()
        .normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    return ELEMENTO_EN_PARA_PT[chave] || "NORMAL";
}
window.elementoSkillParaPt = elementoSkillParaPt;

class SkillDataBank {
    constructor() {
        // IDs idênticos aos fatiamentos numéricos dos arquivos em C# da ROM
        this.MAX_SKILLS = 901;
        
        this.lista = {
            // =========================================================================
            // GOLPES EXTRAÍDOS DE: FILLSKILLSPMD.CS (Gerações 1 a 4)
            // =========================================================================
            0: {
                nome: "Attack",
                desc: "A regular attack.",
                charges: 0,
                element: "none",
                category: "Physical",
                hitRate: 90,
                basePower: 30,
                animFrameType: 5, // Pose Attack
                range: 1,
                hitTiles: true,
                sound: "DUN_Attack"
            },
            1: {
                nome: "Pound",
                desc: "The target is physically pounded with a long tail or foreleg.",
                charges: 25,
                element: "normal",
                category: "Physical",
                hitRate: 100,
                basePower: 45,
                animFrameType: 8, // Pose Strike
                range: 1,
                hitTiles: true,
                sound: "DUN_Pound"
            },
            53: {
                nome: "Flamethrower",
                desc: "The target is scorched with an intense blast of fire.",
                charges: 8,
                element: "fire",
                category: "Magical",
                hitRate: 100,
                basePower: 70,
                animFrameType: 7, // Pose Shoot/Lançar
                range: 5,       // Alcance em linha reta de 5 SQMs
                hitTiles: true,
                sound: "DUN_Flamethrower_2"
            },
            84: {
                nome: "Thunder Shock",
                desc: "A jolt of electricity crashes down on the target to inflict damage.",
                charges: 20,
                element: "electric",
                category: "Magical",
                hitRate: 100,
                basePower: 30,
                animFrameType: 34, // Pose Shock/Choque
                range: 3,        // Alcance em cruz/área
                hitTiles: false,
                sound: "DUN_Thunder_Shock"
            },

            // =========================================================================
            // GOLPES EXTRAÍDOS DE: FILLSKILLSGEN5PLUS.CS (Gerações 5 em diante)
            // =========================================================================
            473: {
                nome: "Psyshock",
                desc: "The user materializes an odd psychic wave to attack the target.",
                charges: 16,
                element: "psychic",
                category: "Magical",
                hitRate: 100,
                basePower: 90,
                animFrameType: 36, // Pose Special
                range: 2,
                hitTiles: true,
                sound: "DUN_Aura_Sphere"
            },
            486: {
                nome: "Electro Ball",
                desc: "The user hurls an electric orb at the target.",
                charges: 15,
                element: "electric",
                category: "Magical",
                hitRate: 100,
                basePower: 30,
                animFrameType: 7, // Pose Shoot/Lançar projetil
                range: 6,       // Projétil de longa distância
                hitTiles: true,
                sound: "DUN_Flash_Cannon"
            }
        };
    }

    // Método consultor síncrono para puxar a ficha técnica do golpe sem risco de quebra.
    // Quando disponível, delega ao normalizador canônico (skillSchema) para expor modelo interno único.
    obterFichaTecnica(id) {
        if (typeof window !== "undefined" && window.skillSchema && typeof window.skillSchema.obter === "function") {
            const normalizada = window.skillSchema.obter(id);
            if (normalizada) return normalizada;
        }
        const hardcoded = this.lista[id];
        const auto = (typeof window !== "undefined" && window.SKILLS_AUTO) ? window.SKILLS_AUTO[String(id)] : null;
        if (hardcoded) {
            // Mantém os campos do hardcode, herda do AUTO os que o hardcode não tem (hitboxType, targetAlignments, coverage)
            if (auto) {
                return {
                    ...auto,
                    ...hardcoded,
                    hitboxType: auto.hitboxType || hardcoded.hitboxType || 'AttackAction',
                    targetAlignments: (auto.targetAlignments ?? hardcoded.targetAlignments ?? 4),
                    coverage: (auto.coverage ?? hardcoded.coverage ?? 0),
                    id
                };
            }
            return { ...hardcoded, id };
        }
        if (auto) return { ...auto, id };
        return null;
    }
}

// Vincula o banco de dados puro no escopo global
window.skillDataBank = new SkillDataBank();
