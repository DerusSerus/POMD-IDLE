// =========================================================================
// CALCULADORA DE DANO PMD (canônico PMDO; tipo duplo suportado)
// =========================================================================
class CalculadoraCombate {
    constructor() {
        // Matriz mestre de 18 caminhos mantida intacta
        this.TABELA_EFETIVIDADE = {
            "NORMAL": { "NORMAL": 1.0, "FOGO": 1.0, "ÁGUA": 1.0, "PLANTA": 1.0, "ELÉTRICO": 1.0, "GELO": 1.0, "LUTADOR": 1.0, "VENENOSO": 1.0, "TERRA": 1.0, "VOADOR": 1.0, "PSIQUICO": 1.0, "INSETO": 1.0, "PEDRA": 0.5, "FANTASMA": 0.0, "DRAGAO": 1.0, "SOMBRIO": 1.0, "METAL": 0.5, "FADA": 1.0 },
            "FOGO": { "NORMAL": 1.0, "FOGO": 0.5, "ÁGUA": 0.5, "PLANTA": 2.0, "ELÉTRICO": 1.0, "GELO": 2.0, "LUTADOR": 1.0, "VENENOSO": 1.0, "TERRA": 1.0, "VOADOR": 1.0, "PSIQUICO": 1.0, "INSETO": 2.0, "PEDRA": 0.5, "FANTASMA": 1.0, "DRAGAO": 0.5, "SOMBRIO": 1.0, "METAL": 2.0, "FADA": 1.0 },
            "ÁGUA": { "NORMAL": 1.0, "FOGO": 2.0, "ÁGUA": 0.5, "PLANTA": 0.5, "ELÉTRICO": 1.0, "GELO": 1.0, "LUTADOR": 1.0, "VENENOSO": 1.0, "TERRA": 2.0, "VOADOR": 1.0, "PSIQUICO": 1.0, "INSETO": 1.0, "PEDRA": 2.0, "FANTASMA": 1.0, "DRAGAO": 0.5, "SOMBRIO": 1.0, "METAL": 1.0, "FADA": 1.0 },
            "PLANTA": { "NORMAL": 1.0, "FOGO": 0.5, "ÁGUA": 2.0, "PLANTA": 0.5, "ELÉTRICO": 1.0, "GELO": 1.0, "LUTADOR": 1.0, "VENENOSO": 0.5, "TERRA": 2.0, "VOADOR": 0.5, "PSIQUICO": 1.0, "INSETO": 0.5, "PEDRA": 2.0, "FANTASMA": 1.0, "DRAGAO": 0.5, "SOMBRIO": 1.0, "METAL": 0.5, "FADA": 1.0 },
            "ELÉTRICO": { "NORMAL": 1.0, "FOGO": 1.0, "ÁGUA": 2.0, "PLANTA": 0.5, "ELÉTRICO": 0.5, "GELO": 1.0, "LUTADOR": 1.0, "VENENOSO": 1.0, "TERRA": 0.0, "VOADOR": 2.0, "PSIQUICO": 1.0, "INSETO": 1.0, "PEDRA": 1.0, "FANTASMA": 1.0, "DRAGAO": 0.5, "SOMBRIO": 1.0, "METAL": 1.0, "FADA": 1.0 },
            "GELO": { "NORMAL": 1.0, "FOGO": 0.5, "ÁGUA": 0.5, "PLANTA": 2.0, "ELÉTRICO": 1.0, "GELO": 0.5, "LUTADOR": 1.0, "VENENOSO": 1.0, "TERRA": 2.0, "VOADOR": 2.0, "PSIQUICO": 1.0, "INSETO": 1.0, "PEDRA": 1.0, "FANTASMA": 1.0, "DRAGAO": 2.0, "SOMBRIO": 1.0, "METAL": 0.5, "FADA": 1.0 },
            "LUTADOR": { "NORMAL": 2.0, "FOGO": 1.0, "ÁGUA": 1.0, "PLANTA": 1.0, "ELÉTRICO": 1.0, "GELO": 2.0, "LUTADOR": 1.0, "VENENOSO": 0.5, "TERRA": 1.0, "VOADOR": 0.5, "PSIQUICO": 0.5, "INSETO": 0.5, "PEDRA": 2.0, "FANTASMA": 0.0, "DRAGAO": 1.0, "SOMBRIO": 2.0, "METAL": 2.0, "FADA": 0.5 },
            "VENENOSO": { "NORMAL": 1.0, "FOGO": 1.0, "ÁGUA": 1.0, "PLANTA": 2.0, "ELÉTRICO": 1.0, "GELO": 1.0, "LUTADOR": 1.0, "VENENOSO": 0.5, "TERRA": 0.5, "VOADOR": 1.0, "PSIQUICO": 1.0, "INSETO": 1.0, "PEDRA": 0.5, "FANTASMA": 0.5, "DRAGAO": 1.0, "SOMBRIO": 1.0, "METAL": 0.0, "FADA": 2.0 },
            "TERRA": { "NORMAL": 1.0, "FOGO": 2.0, "ÁGUA": 1.0, "PLANTA": 0.5, "ELÉTRICO": 2.0, "GELO": 1.0, "LUTADOR": 1.0, "VENENOSO": 2.0, "TERRA": 1.0, "VOADOR": 0.0, "PSIQUICO": 1.0, "INSETO": 0.5, "PEDRA": 2.0, "FANTASMA": 1.0, "DRAGAO": 1.0, "SOMBRIO": 1.0, "METAL": 2.0, "FADA": 1.0 },
            "VOADOR": { "NORMAL": 1.0, "FOGO": 1.0, "ÁGUA": 1.0, "PLANTA": 2.0, "ELÉTRICO": 0.5, "GELO": 1.0, "LUTADOR": 2.0, "VENENOSO": 1.0, "TERRA": 1.0, "VOADOR": 1.0, "PSIQUICO": 1.0, "INSETO": 2.0, "PEDRA": 0.5, "FANTASMA": 1.0, "DRAGAO": 1.0, "SOMBRIO": 1.0, "METAL": 0.5, "FADA": 1.0 },
            "PSIQUICO": { "NORMAL": 1.0, "FOGO": 1.0, "ÁGUA": 1.0, "PLANTA": 1.0, "ELÉTRICO": 1.0, "GELO": 1.0, "LUTADOR": 2.0, "VENENOSO": 2.0, "TERRA": 1.0, "VOADOR": 1.0, "PSIQUICO": 0.5, "INSETO": 1.0, "PEDRA": 1.0, "FANTASMA": 1.0, "DRAGAO": 1.0, "SOMBRIO": 0.0, "METAL": 0.5, "FADA": 1.0 },
            "INSETO": { "NORMAL": 1.0, "FOGO": 0.5, "ÁGUA": 1.0, "PLANTA": 2.0, "ELÉTRICO": 1.0, "GELO": 1.0, "LUTADOR": 0.5, "VENENOSO": 0.5, "TERRA": 1.0, "VOADOR": 0.5, "PSIQUICO": 2.0, "INSETO": 1.0, "PEDRA": 1.0, "FANTASMA": 0.5, "DRAGAO": 1.0, "SOMBRIO": 2.0, "METAL": 0.5, "FADA": 0.5 },
            "PEDRA": { "NORMAL": 1.0, "FOGO": 2.0, "ÁGUA": 1.0, "PLANTA": 1.0, "ELÉTRICO": 1.0, "GELO": 2.0, "LUTADOR": 0.5, "VENENOSO": 1.0, "TERRA": 0.5, "VOADOR": 2.0, "PSIQUICO": 1.0, "INSETO": 2.0, "PEDRA": 1.0, "FANTASMA": 1.0, "DRAGAO": 1.0, "SOMBRIO": 1.0, "METAL": 0.5, "FADA": 1.0 },
            "FANTASMA": { "NORMAL": 1.0, "FOGO": 1.0, "ÁGUA": 1.0, "PLANTA": 1.0, "ELÉTRICO": 1.0, "GELO": 1.0, "LUTADOR": 1.0, "VENENOSO": 1.0, "TERRA": 1.0, "VOADOR": 1.0, "PSIQUICO": 2.0, "INSETO": 1.0, "PEDRA": 1.0, "FANTASMA": 2.0, "DRAGAO": 1.0, "SOMBRIO": 0.5, "METAL": 1.0, "FADA": 1.0 },
            "DRAGAO": { "NORMAL": 1.0, "FOGO": 1.0, "ÁGUA": 1.0, "PLANTA": 1.0, "ELÉTRICO": 1.0, "GELO": 1.0, "LUTADOR": 1.0, "VENENOSO": 1.0, "TERRA": 1.0, "VOADOR": 1.0, "PSIQUICO": 1.0, "INSETO": 1.0, "PEDRA": 1.0, "FANTASMA": 1.0, "DRAGAO": 2.0, "SOMBRIO": 1.0, "METAL": 0.5, "FADA": 0.0 },
            "SOMBRIO": { "NORMAL": 1.0, "FOGO": 1.0, "ÁGUA": 1.0, "PLANTA": 1.0, "ELÉTRICO": 1.0, "GELO": 1.0, "LUTADOR": 0.5, "VENENOSO": 1.0, "TERRA": 1.0, "VOADOR": 1.0, "PSIQUICO": 2.0, "INSETO": 1.0, "PEDRA": 1.0, "FANTASMA": 2.0, "DRAGAO": 1.0, "SOMBRIO": 0.5, "METAL": 1.0, "FADA": 0.5 },
            "METAL": { "NORMAL": 1.0, "FOGO": 0.5, "ÁGUA": 0.5, "PLANTA": 1.0, "ELÉTRICO": 0.5, "GELO": 2.0, "LUTADOR": 1.0, "VENENOSO": 1.0, "TERRA": 1.0, "VOADOR": 1.0, "PSIQUICO": 1.0, "INSETO": 1.0, "PEDRA": 2.0, "FANTASMA": 1.0, "DRAGAO": 1.0, "SOMBRIO": 1.0, "METAL": 0.5, "FADA": 2.0 },
            "FADA": { "NORMAL": 1.0, "FOGO": 0.5, "ÁGUA": 1.0, "PLANTA": 1.0, "ELÉTRICO": 1.0, "GELO": 1.0, "LUTADOR": 2.0, "VENENOSO": 0.5, "TERRA": 1.0, "VOADOR": 1.0, "PSIQUICO": 1.0, "INSETO": 1.0, "PEDRA": 1.0, "FANTASMA": 1.0, "DRAGAO": 2.0, "SOMBRIO": 2.0, "METAL": 0.5, "FADA": 1.0 }
        };
    }

    // Held itens (PMDO MultiplyElement/Effective/Category/DamageEvent): o
    // HeldSystem e a unica fonte de verdade dos multiplicadores e das fases.
    _aplicarMultiplicadoresHeld(dano, dadosCombate, tipoAtaque, efetividade) {
        const hs = (typeof window !== 'undefined') ? window.HeldSystem : null;
        if (!hs || typeof hs.modifyDamage !== 'function') return dano;
        try {
            const r = hs.modifyDamage({
                atacante: dadosCombate.atacanteRef,
                alvo: dadosCombate.alvoRef,
                ficha: dadosCombate.dadosGolpe || {},
                tipoAtaque,
                categoriaAtaque: dadosCombate.categoriaAtaque,
                efetividade,
                dano, danoTotal: dano,
                fase: 'onActions'
            });
            if (r && Number.isFinite(r.total)) return Math.max(0, Math.floor(dano * r.total));
        } catch (_) {}
        return dano;
    }

    calcularDanoFinal(dadosCombate) {
        // =========================================================================
        // FÓRMULA CANÔNICA DE DANO DO PMDO (DirectDamageBattleEvent.cs / DamageFormulaEvent)
        //   int damage = DmgMult.Multiply(
        //     ((UserLevel / 3 + 6) * attackStat * power) / defenseStat / 50
        //       * DataManager.Instance.Save.Rand.Next(90, 101) / 100)
        //   - DmgMult: STAB ×4/3, efetividade (×2/×4/×1/2/×1/4), imunidade → neutralizado (0)
        //   - attackStat aliado (físico vs especial), queimadura ×2/3 no físico
        //   Sem tabela AtkDefLevelMult separada: os stats do nosso jogo já escalam com o nível.
        // =========================================================================
        const nivelAtacante = Math.max(1, Number(dadosCombate.nivelAtacante) || 1);
        const poderMagia    = Number(dadosCombate.poderMagia) || 0;
        let tipoAtaque      = dadosCombate.tipoAtaque || "NORMAL";

        // Recebe os dois tipos do alvo defensor
        const tipo1Alvo = dadosCombate.tipo1Alvo || "NORMAL";
        const tipo2Alvo = dadosCombate.tipo2Alvo || "NENHUM";

        // Os hooks de habilidade distinguem o ataque basico pelo campo idGolpe,
        // que vive no pacote de dano e nao na ficha da skill.
        const dadosHabilidade = {
            ...(dadosCombate.dadosGolpe || {}),
            idGolpe: dadosCombate.idGolpe,
            category: (dadosCombate.dadosGolpe?.category ?? dadosCombate.dadosGolpe?.categoria ?? dadosCombate.categoriaAtaque ?? 0)
        };
        const atkRef = dadosCombate.atacanteRef || (dadosCombate.intrinsicAtacante ? { intrinsic: dadosCombate.intrinsicAtacante } : null);
        const intrAtacante = String(dadosCombate.intrinsicAtacante || (window.abilities?.intrinsicOf?.(atkRef)) || '').toLowerCase();

        // Conversao de elemento por habilidade (Aerilate, Pixilate, Refrigerate, Galvanize, Normalize, Liquid Voice)
        if (typeof window !== 'undefined' && window.abilities && typeof window.abilities.modifyMoveElement === 'function' && atkRef) {
            try {
                const novoTipo = window.abilities.modifyMoveElement(atkRef, dadosHabilidade, tipoAtaque);
                if (novoTipo) tipoAtaque = novoTipo;
            } catch (_) {}
        } else if (intrAtacante === 'galvanize' && String(tipoAtaque).toUpperCase() === 'NORMAL') {
            tipoAtaque = 'ELÉTRICO';
        }

        // Hook de intrinsics: imunidades/absorcoes antes do calculo (Levitate, Flash Fire, Water/Volt Absorb, Lightning Rod, Dry Skin agua etc.)
        const gravidadeAtiva = !!(window.mapStatus && typeof window.mapStatus.temGravidade === 'function' && window.mapStatus.temGravidade());
        if (typeof window !== 'undefined' && window.abilities && typeof window.abilities.modifyDamageTaken === 'function') {
            const pre = window.abilities.modifyDamageTaken(dadosCombate.alvoRef, atkRef, dadosHabilidade, tipoAtaque, 1, { efetividade: 1, precheck: true, gravidade: gravidadeAtiva });
            if (pre && pre.immune && !(gravidadeAtiva && String(tipoAtaque).toUpperCase() === 'TERRA' && window.abilities.intrinsicOf?.(dadosCombate.alvoRef) === 'levitate')) {
                if (pre.msg && window.hud) window.hud.enviarMensagemLog(pre.msg);
                return { valorDano: 0, multiplicador: 0.0, critico: false, isSuperEfetivo: false, isPoucoEfetivo: false, isImune: true, absorbed: !!pre.absorbed };
            }
        }
        // Sand Veil / Snow Cloak sao aplicados uma unica vez em abilities.modifyAccuracy (SkillLogic.calcularPrecisaoEfetiva).
        const usaFisicoBase = dadosCombate.categoriaAtaque
            ? Number(dadosCombate.categoriaAtaque) === 1
            : tipoAtaque === "NORMAL";
        // CrossCategory (DirectDamageBattleEvent.cs:174-180 - Psyshock/Psystrike/Secret Sword):
        // usa categoria oposta para a defesa do alvo (ex.: golpe Especial bate na Defesa Fisica).
        const crossCat = !!(dadosCombate.crossCategory || dadosCombate.dadosGolpe?.crossCategory
            || [473, 540, 548].includes(Number(dadosCombate.idGolpe)));
        const usaFisicoAtk = usaFisicoBase;
        let usaFisicoDef = crossCat ? !usaFisicoBase : usaFisicoBase;
        // Wonder Room (MapStatus): troca Def fisica e Def especial do defensor.
        if (typeof window !== "undefined" && window.mapStatus && typeof window.mapStatus.temWonderRoom === "function" && window.mapStatus.temWonderRoom()) {
            usaFisicoDef = !usaFisicoDef;
        }
        let A = usaFisicoAtk ? (dadosCombate.atkFisicoUsuario || 10) : (dadosCombate.atkMagicoUsuario || 10);
        // Hustle (canonico MultiplyCategoryEvent Category=Physical 4/3): fisico com Hustle x(4/3)
        if (usaFisicoAtk && intrAtacante === 'hustle') {
            A = Math.max(1, Math.floor(A * 4 / 3));
        }
        let D = Math.max(1, usaFisicoDef ? (Number.isFinite(dadosCombate.defFisicaAlvo) ? dadosCombate.defFisicaAlvo : 5) : (Number.isFinite(dadosCombate.defMagicaAlvo) ? dadosCombate.defMagicaAlvo : 5));

        // Critico canonico (DirectDamageBattleEvent.cs:195-215):
        // Rolado ANTES dos estagios para que critico ignore debuffs de Atk e buffs de Def.
        const bloqueiaCrit = !!(typeof window !== 'undefined' && window.abilities && typeof window.abilities.preventsCrit === 'function'
            && !(window.abilities.hasMoldBreaker && window.abilities.hasMoldBreaker(atkRef))
            && window.abilities.preventsCrit(dadosCombate.alvoRef));
        const bonusCritHab = (typeof window !== 'undefined' && window.abilities && typeof window.abilities.critBoostBonus === 'function' && atkRef)
            ? Number(window.abilities.critBoostBonus(atkRef, dadosCombate.alvoRef)) || 0
            : 0;
        let critBoost = Math.max(0, Math.min(4, (Number(dadosCombate.critBoost) || 0) + bonusCritHab));
        const rolagemCritico = Math.random() * 12;
        let critico = !bloqueiaCrit && ((dadosCombate.critico === true) || (rolagemCritico < [0, 3, 4, 6, 12][critBoost]));

        // Estagios canonico PMDO: atacante multiplica Atk/SpAtk; defensor multiplica Def/SpDef.
        // Unaware: atacante ignora estagios de Def do alvo; defensor ignora estagios de Atk do atacante.
        // Em critico: atkBoost = max(0, atkBoost) e defBoost = min(0, defBoost).
        const atkUnaware = !!(typeof window !== 'undefined' && window.abilities && typeof window.abilities.isUnaware === 'function' && window.abilities.isUnaware(atkRef));
        const defUnaware = !!(typeof window !== 'undefined' && window.abilities && typeof window.abilities.isUnaware === 'function'
            && !(window.abilities.hasMoldBreaker && window.abilities.hasMoldBreaker(atkRef))
            && window.abilities.isUnaware(dadosCombate.alvoRef));
        const estAtkBruto = defUnaware ? 0 : (usaFisicoAtk ? (Number(dadosCombate.estagioAtk) || 0) : (Number(dadosCombate.estagioSpAtk) || 0));
        const estDefBruto = atkUnaware ? 0 : (usaFisicoDef ? (Number(dadosCombate.estagioDef) || 0) : (Number(dadosCombate.estagioSpDef) || 0));
        if (typeof window !== "undefined" && window.statStageEngine) {
            const estAtk = critico ? Math.max(0, estAtkBruto) : estAtkBruto;
            const estDef = critico ? Math.min(0, estDefBruto) : estDefBruto;
            A = Math.max(1, Math.floor(A * window.statStageEngine.multiplicador(estAtk)));
            D = Math.max(1, Math.floor(D * window.statStageEngine.multiplicador(estDef)));
        }
        // Queimadura: ataque fisico cai para 2/3 (PMDO MultiplyCategoryEvent Category=Physical x 2/3)
        if (usaFisicoAtk && dadosCombate.queimado) A = Math.max(1, Math.floor(A * (2 / 3)));

        // =========================================================================
        // EFETIVIDADE COMPOSTA (tipo duplo) + elementEffects do dump do PMDO:
        //   TypeAddEvent adiciona elementos ao cálculo de efetividade
        //     (o melhor multiplicador entre os elementos prevalece - GetDualEffectiveness)
        //   TypeSuperEvent trata os elementos listados como super-efetivos
        //     (slot do defensor na lista vira 2.0 na conta composta)
        // =========================================================================
        let M = 1.0;
        const tipoExtraAtaque = Array.isArray(dadosCombate.tipoExtraAtaque)
            ? dadosCombate.tipoExtraAtaque.filter(t => t && String(t).toUpperCase() !== String(tipoAtaque).toUpperCase())
            : [];
        const superExtra = Array.isArray(dadosCombate.superEfetivoExtra)
            ? dadosCombate.superEfetivoExtra.map(t => String(t))
            : [];
        const tiposEF = [String(tipoAtaque || "NORMAL").toUpperCase()]
            .concat(tipoExtraAtaque.map(t => String(t).toUpperCase()));
        const tabsEF = [];
        for (const t of tiposEF) {
            const tab = this.TABELA_EFETIVIDADE[t];
            if (tab) tabsEF.push(tab);
        }
        // A matriz mestre usa a escala generica (2.0 / 1.0 / 0.5). O PMDO
        // serializa a eficacia como S_E_2=6, NRM_2=4, NVE_2=2 sobre 4,
        // ou seja 1.5 / 1.0 / 0.5; o caso duplo e 9/4 = 2.25.
        const ESCALA_EFICACIA = { 0: 0, 0.25: 0.25, 0.5: 0.5, 1: 1, 2: 1.5, 4: 2.25 };
        const escalaCanonica = (v) => (Object.prototype.hasOwnProperty.call(ESCALA_EFICACIA, v) ? ESCALA_EFICACIA[v] : v);

        // Slot do defensor com o element listado no TypeSuperEvent conta como super efetivo
        const slotMult = (tab, def) => {
            const d = String(def);
            if (superExtra.length > 0 && superExtra.includes(d)) return 1.5;
            return escalaCanonica(tab[d] !== undefined ? tab[d] : 1.0);
        };
        const efetividade = (tab) => {
            const m1 = slotMult(tab, tipo1Alvo);
            const m2 = (tipo2Alvo !== "NENHUM") ? slotMult(tab, tipo2Alvo) : 1.0;
            return m1 * m2;
        };
        if (tabsEF.length > 0) {
            M = Math.max.apply(null, tabsEF.map(efetividade));
        }

        // IQ Skills intensificam a eficacia que o motor ja calculou (atacante ou alvo).
        if (typeof window !== 'undefined' && window.iqSkillsHooks && typeof window.iqSkillsHooks.aplicar === 'function') {
            const ctxEf = {
                valor: M,
                atacante: dadosCombate.atacanteRef || dadosCombate.atacante,
                alvo: dadosCombate.alvoRef || dadosCombate.alvo
            };
            window.iqSkillsHooks.aplicar('eficacia', ctxEf.atacante, ctxEf);
            window.iqSkillsHooks.aplicar('eficacia', ctxEf.alvo, ctxEf);
            M = Number(ctxEf.valor);
        }

        // Exposed (NoImmunityEvent + NoResistanceEvent): golpes ignoram imunidade e resistencia do alvo.
        if (dadosCombate.alvoExpuesto && (M === 0.0 || M === 0.5)) M = 1.0;
        // ingrain / Gravity (TypeVulnerableEvent ground): imune a Terra passa a neutro.
        const gravidadeAtivaEf = !!(typeof window !== "undefined" && window.mapStatus && typeof window.mapStatus.temGravidade === "function" && window.mapStatus.temGravidade());
        if ((dadosCombate.alvoEnraizado || gravidadeAtivaEf) && String(tipoAtaque).toUpperCase() === 'TERRA' && M === 0.0) M = 1.0;

        // Inverse Orb / MapStatus inverse (canonico InverseEvent em ElementEffectEvent.cs)
        const inverseAtivo = !!(typeof window !== "undefined" && window.mapStatus
            && ((typeof window.mapStatus.isStatusAtivo === "function" && window.mapStatus.isStatusAtivo("inverse"))
                || window.mapStatus.obterId?.() === "inverse"));
        if (inverseAtivo) {
            if (M === 0.0 || (M > 0 && M < 1.0)) M = 1.5;
            else if (M > 1.0) M = 0.5;
        }

        // Dry Skin fogo: tratado pelo hook de abilities.modifyDamageTaken.

        // Scrappy / Mind's Eye (UserElementEffects -> ScrappyEvent): Normal/Lutador atingem Fantasma
        if (M === 0.0 && typeof window !== 'undefined' && window.abilities && typeof window.abilities.modifyMatchup === 'function' && atkRef) {
            try { M = window.abilities.modifyMatchup(atkRef, dadosCombate.alvoRef, tipoAtaque, M); } catch (_) {}
        }

        // Imunidade: o golpe é neutralizado — dano 0 (PMDO IsNeutralized)
        if (M === 0.0) {
            return { valorDano: 0, multiplicador: 0.0, isSuperEfetivo: false, isPoucoEfetivo: false, isImune: true };
        }

        // STAB: o golpe compartilha tipo com o usuário? ×4/3
        let stab = 1.0;
        const tiposAtacante = Array.isArray(dadosCombate.tiposAtacante) ? dadosCombate.tiposAtacante : null;
        if (tiposAtacante && tiposAtacante.some(t => String(t).toUpperCase() === String(tipoAtaque).toUpperCase())) {
            stab = 4 / 3;
        }
        // Flash Fire e aplicado uma unica vez pelos hooks de habilidade (abilities.js:262).
        // Tinted Lens e aplicado uma unica vez pelos hooks de habilidade (abilities.js).

        // Clima/terreno (PMDO canonico, MapStatusInfo.cs: MultiplyElementEvent 3/2 e 1/2).
        const climaSuprimido = !!(typeof window !== "undefined" && window.abilities && typeof window.abilities.weatherSuppressed === "function" && window.abilities.weatherSuppressed());
        const climaMapa = (typeof window !== "undefined" && window.mapStatus)
            ? (typeof window.mapStatus.obterClima === "function" ? window.mapStatus.obterClima() : window.mapStatus.id)
            : null;
        if (climaMapa) {
            const td = String(climaMapa);
            const el = String(tipoAtaque).toUpperCase();
            if (!climaSuprimido && (td === "sunny" || td === "harsh_sun")) {
                if (el === "FOGO") stab *= 3 / 2;
                else if (el === "ÁGUA") stab *= 1 / 2;
            } else if (!climaSuprimido && (td === "rain" || td === "heavy_rain")) {
                if (el === "ÁGUA") stab *= 3 / 2;
                else if (el === "FOGO") stab *= 1 / 2;
            } else if (td === "grassy_terrain") {
                if (el === "PLANTA") stab *= 3 / 2;
                else if (el === "TERRA") stab *= 1 / 2;
            } else if (td === "electric_terrain" && el === "ELÉTRICO") stab *= 3 / 2;
            else if (td === "psychic_terrain" && el === "PSIQUICO") stab *= 3 / 2;
            else if (td === "misty_terrain" && el === "DRAGAO") stab *= 1 / 2;
        }

        // ((nível/3 + 6) * A * poder) / D / 50 * rand(90..100)/100  — inteiros, como o dump
        // Bide (canônico): dano = dobro do acumulado x STAB x efetividade — BasePowerDamageEvent.
        // O acumulado é o dano recebido em biding; o contragolpe NÃO usa o divisor /50 da fórmula padrão.
        if (Number(dadosCombate.ehBideDinamico) > 0) {
            let parcial = Math.max(0, Math.floor(Number(dadosCombate.ehBideDinamico) * 2));
            parcial = Math.trunc(parcial * (90 + Math.floor(Math.random() * 11)) / 100);
            const critico = (dadosCombate.critico === true);
            if (M === 0.0) return { valorDano: 0, multiplicador: 0.0, critico: false, isSuperEfetivo: false, isPoucoEfetivo: false, isImune: true };
            let danoFinalLiquido = Math.floor(parcial * stab * M * (critico ? 1.5 : 1));
            danoFinalLiquido = this._aplicarMultiplicadoresHeld(danoFinalLiquido, dadosCombate, tipoAtaque, M);
            if (danoFinalLiquido < 1) danoFinalLiquido = 1;
            window.ultimoMultiplicadorCombate = stab * M;
            window.ultimoCriticoCombate = critico;
            return {
                valorDano: danoFinalLiquido,
                multiplicador: M,
                critico,
                isSuperEfetivo: (M > 1.0),
                isPoucoEfetivo: (M < 1.0),
                isImune: false
            };
        }
        const nvl3 = Math.floor(nivelAtacante / 3) + 6;
        let parcial = Math.trunc(nvl3 * A * poderMagia / D);
        parcial = Math.trunc(parcial / 50);
        parcial = Math.trunc(parcial * (90 + Math.floor(Math.random() * 11)) / 100);

        // IQ Skills de critico podem elevar ou bloquear critico; se mudar critico, recalcula A/D com estagios canonicos.
        const critAntesIq = critico;
        if (typeof window !== 'undefined' && window.iqSkillsHooks && typeof window.iqSkillsHooks.aplicar === 'function') {
            const ctxCrit = {
                critBoost,
                eficacia: M,
                critico,
                atacante: dadosCombate.atacanteRef || dadosCombate.atacante,
                alvo: dadosCombate.alvoRef || dadosCombate.alvo
            };
            window.iqSkillsHooks.aplicar('calcularCritico', ctxCrit.atacante, ctxCrit);
            window.iqSkillsHooks.aplicar('calcularCritico', ctxCrit.alvo, ctxCrit);
            critBoost = Math.max(0, Math.min(4, Number(ctxCrit.critBoost) || 0));
            critico = !bloqueiaCrit && !ctxCrit.bloquear
                && (dadosCombate.critico === true || rolagemCritico < [0, 3, 4, 6, 12][critBoost]);
        }
        if (critico !== critAntesIq && typeof window !== "undefined" && window.statStageEngine) {
            let A2 = usaFisicoAtk ? (dadosCombate.atkFisicoUsuario || 10) : (dadosCombate.atkMagicoUsuario || 10);
            if (usaFisicoAtk && intrAtacante === 'hustle') A2 = Math.max(1, Math.floor(A2 * 4 / 3));
            let D2 = Math.max(1, usaFisicoDef ? (Number.isFinite(dadosCombate.defFisicaAlvo) ? dadosCombate.defFisicaAlvo : 5) : (Number.isFinite(dadosCombate.defMagicaAlvo) ? dadosCombate.defMagicaAlvo : 5));
            const estAtk2 = critico ? Math.max(0, estAtkBruto) : estAtkBruto;
            const estDef2 = critico ? Math.min(0, estDefBruto) : estDefBruto;
            A2 = Math.max(1, Math.floor(A2 * window.statStageEngine.multiplicador(estAtk2)));
            D2 = Math.max(1, Math.floor(D2 * window.statStageEngine.multiplicador(estDef2)));
            if (usaFisicoAtk && dadosCombate.queimado) A2 = Math.max(1, Math.floor(A2 * (2 / 3)));
            parcial = Math.trunc(nvl3 * A2 * poderMagia / D2);
            parcial = Math.trunc(parcial / 50);
            parcial = Math.trunc(parcial * (90 + Math.floor(Math.random() * 11)) / 100);
        }
        // SnipeState (Sniper): multiplicador 5/2 = 2.5 em vez de 3/2 = 1.5 (DirectDamageBattleEvent.cs:200).
        const multCrit = critico ? (intrAtacante === 'sniper' ? 2.5 : 1.5) : 1;
        // Overgrow/Blaze/Torrent e demais multiplicadores entram pelos hooks de abilities.
        let danoFinalLiquido = Math.floor(parcial * stab * M * multCrit);
        if (typeof window !== 'undefined' && window.abilities) {
            try {
                const hustleAplicado = !!(usaFisicoAtk && intrAtacante === 'hustle');
                const dealt = window.abilities.modifyDamageDealt ? window.abilities.modifyDamageDealt(atkRef, dadosCombate.alvoRef, dadosHabilidade, tipoAtaque, danoFinalLiquido, { efetividade: M, stab, critico, hustleAplicado }) : null;
                if (dealt && Number.isFinite(dealt.dano)) danoFinalLiquido = dealt.dano;
                const taken = window.abilities.modifyDamageTaken ? window.abilities.modifyDamageTaken(dadosCombate.alvoRef, atkRef, dadosHabilidade, tipoAtaque, danoFinalLiquido, { efetividade: M, precheck: false, critico, gravidade: gravidadeAtiva }) : null;
                if (taken && taken.immune) return { valorDano: 0, multiplicador: 0.0, critico: false, isSuperEfetivo: false, isPoucoEfetivo: false, isImune: true, absorbed: !!taken.absorbed };
                if (taken && Number.isFinite(taken.dano)) danoFinalLiquido = taken.dano;
            } catch (_) {}
        }
        danoFinalLiquido = this._aplicarMultiplicadoresHeld(danoFinalLiquido, dadosCombate, tipoAtaque, M);
        // Desvio intencional do PMDO: DefaultSkill (id 0) também causa mínimo 1 de dano
        // quando não é imune, para evitar golpes básicos "fantasmas" sem feedback.
        if (danoFinalLiquido < 1) danoFinalLiquido = 1;

        return {
            valorDano: danoFinalLiquido,
            multiplicador: M,
            critico,
            isSuperEfetivo: (M > 1.0),
            isPoucoEfetivo: (M < 1.0),
            isImune: false
        };
    }
}
window.combate = new CalculadoraCombate();
