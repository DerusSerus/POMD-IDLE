// ============================================================================
// Entidades do jogo — reconstrução CANÔNICA (2026-11-16)
// Objetivo: alinhar a arquitetura de personagens ao PMDO (RogueEssence/PMDC):
//   - CharData (ficha) separado do estado vivo (HP, status, ação, posição)
//   - Posição em tiles (CharLoc) com pixel derivado (MapLoc)
//   - HP com clamp [0, MaxHP], morte em 0 (Die) com eventos mínimos
//   - CharAnimation: frames com endTime cumulativo (AnimData <Durations>)
//   - CharAction: uma ação por vez; no fim da ação volta para CharAnimIdle
//   - OccupiedwithAction(): ações major (ataque) bloqueiam/seguram interrupções
//   - ActionPassed/ActionDone: marco de hit e de fim (Rush/Hit/Return frames)
// Compatibilidade: window.Personagem / window.InimigoSelvagem e toda a API pública
// consumida por player.js, pokemonai.js, turnos.js, controles.js, SkillLogic.js,
// statusEngine.js, renderer.js, itensChao.js, hud.js, dev.js etc.
// ============================================================================

// Fallback de checkpoint quando HeldSystem ainda nao foi carregado: mantem o
// mesmo formato canonico de equipadoItem para lider, aliados e inimigos.
function normalizarHeldSemSistema(raw) {
    if (!raw) return null;
    if (typeof raw === 'string') raw = { id: raw };
    if (typeof raw !== 'object') return null;
    const id = String(raw.id || raw.ID || '').trim();
    if (!id) return null;
    const inteiro = (x) => Number.isFinite(Number(x)) ? Math.trunc(Number(x)) : 0;
    return {
        id,
        cursed: !!(raw.cursed || raw.Cursed),
        hiddenValue: typeof raw.hiddenValue === 'string' ? raw.hiddenValue : (typeof raw.HiddenValue === 'string' ? raw.HiddenValue : ''),
        amount: inteiro(raw.amount ?? raw.Amount),
        price: inteiro(raw.price ?? raw.Price)
    };
}

// Cadeias de Fallback canonicas do Base/GFXParams.xml (ActionType -> poses).
// Fonte: third_party/PMDOSetup/PMDO/Base/GFXParams.xml, indices em
// docs/MAPA-ACOES-GFXPARAMS.md. A cadeia e por INDICE, nao por nome: 25 (Appeal)
// e 26 (Dance) compartilham nomes, mas tem fallbacks diferentes no GFXParams.
const GFX_FALLBACKS_POR_INDICE = Object.freeze({
    7: ['Charge'], 8: ['Attack'], 9: ['Strike', 'Attack'],
    10: ['Slice', 'Strike', 'MultiStrike', 'Attack'],
    11: ['Slap', 'Strike', 'MultiStrike', 'Attack'],
    12: ['Strike', 'MultiStrike', 'Attack'],
    13: ['Scratch', 'Strike', 'MultiStrike', 'Attack'],
    14: ['MultiStrike', 'Attack'], 15: ['Strike', 'Attack'],
    16: ['Punch', 'Slap', 'Strike', 'MultiStrike', 'Attack'],
    17: ['Attack'], 18: ['Attack'], 19: ['FlapAround', 'Hover', 'Charge'],
    20: ['Attack'], 21: ['Attack'], 22: ['Attack'], 23: ['Attack'], 24: ['Attack'],
    25: ['Dance', 'Shake', 'Twirl', 'Rotate'],
    26: ['FlapAround', 'Hover', 'Rotate'],
    27: ['Rotate'], 28: ['Rotate'],
    29: ['Sound', 'Shoot', 'Charge'], 30: ['Shoot', 'Charge'],
    31: ['Charge'], 32: ['Hover', 'Charge'], 33: ['Shoot', 'Charge'],
    34: ['Emit', 'Charge'], 35: ['Shake', 'Shoot', 'Charge'],
    36: ['Shoot', 'Charge'], 37: ['Charge'], 38: ['Charge'], 39: ['Charge'],
    44: ['Charge'], 45: ['Attack'], 47: ['Walk'], 50: ['None'], 52: ['Hurt']
});

// CharAnimProcess/CharAnimFrameType do hitCharAction canonico (RogueEssence).
// noHurt/Process=-1 mantem a pose atual; AnimOverride > 0 tem prioridade sobre Process.
// Process 0 (None) cai no Hurt padrao; 1/2/3/4 usam poses ja existentes no sprite.
const POSES_POR_PROCESSO_HIT = Object.freeze({ 1: 'Twirl', 2: 'HitGround', 3: 'Float', 4: 'Hop' });
function poseParaHitCharAction(hca) {
    if (!hca || typeof hca !== 'object') return null;
    if (hca.noHurt) return { manter: true };
    const proc = Number(hca.Process != null ? hca.Process : hca.process);
    if (Number.isFinite(proc) && proc === -1) return { manter: true };
    const ov = Number(hca.AnimOverride != null ? hca.AnimOverride : hca.animOverride);
    if (Number.isFinite(ov) && ov > 0) return { actionType: Math.trunc(ov) };
    if (!Number.isFinite(proc)) return null;
    const nome = POSES_POR_PROCESSO_HIT[Math.trunc(proc)] || null;
    return nome ? { nome } : null;
}
if (typeof window !== 'undefined') window.poseParaHitCharAction = poseParaHitCharAction;

class Personagem {
    // ------------------------------------------------------------------------
    // CharData (ficha) + estado vivo
    // ------------------------------------------------------------------------
    constructor(x, y, nome, xmlConfigFunc) {
        // Posição (CharLoc, tiles); pixel derivado no desenho (MapLoc)
        this.gridX = Number(x) || 0;
        this.gridY = Number(y) || 0;
        this.nome = String(nome || 'Pokemon');
        this.pixelX = this.gridX * 24;
        this.pixelY = this.gridY * 24;
        this.destinoPixelX = this.pixelX;
        this.destinoPixelY = this.pixelY;
        this.estaAndando = false;
        this.movendo = false;
        this.linha = 0;
        this.segurandoMira = false;
        this.idleAnimName = "Idle";
        this.maxFrames = 1;
        this.estaMorrendo = false;
        this.dead = false;
        this.caidoNaDungeon = false;
        // Identificação de turno (ITurnChar)
        this.turnUsed = false;
        this.turnWait = 0;
        this.movementSpeed = 0;
        this.velocidade = 10;
        // HP vivo
        this.vidaMaximaBase = 20;
        this.vidaMaximaExtra = 0;
        this.nivel = 1;
        this.iq = 0;
        this.hpAtual = this.obterVidaMaxima();
        this.hpRemainder = 0; // acúmulo 1/1000 (canônico: dano residual por turno)
        // Status vivo
        this.statusAtual = null;
        this.statusCount = 0;
        this.statusTickCount = 0;
        this.statusAttackedThisTurn = false;
        this.statusWalkedThisTurn = false;
        this.paralyzeRecent = false;
        this.tiposElementais = ['NORMAL'];
        this.atkFisicoUsuario = 10;
        this.atkMagicoUsuario = 10;
        this.defFisicaAlvo = 10;
        this.defMagicaAlvo = 10;
        this.expYield = 0;
        this.opacidadeVisual = 1;
        // Ficha visual (sprites, sheets, config)
        this.fw = 24;
        this.fh = 32;
        this.shadowSize = 1;
        this.animationSheets = Object.create(null);
        this.offsetSheets = Object.create(null);
        this.shadowSheets = Object.create(null);
        this.nomesAnimacoes = Object.create(null);
        this.sheetsByFile = Object.create(null);
        this.fotoBom = this.fotoBom || Object.create(null);
        this.config = null;
        if (typeof xmlConfigFunc === 'function') {
            try { this.config = xmlConfigFunc(); } catch (_) { this.config = null; }
        }
        this.carregarFolhasTexturas();
        // Estado transitório (variado)
        this.alturaVoo = 0;
        this.tempoDescente = 0;
        this.tipoAtaqueDescente = null;
        this._subidaChargeVelocidade = 0;
        this._subidaChargePico = 0;
        this.alvoParaDarDano = null;
        this.rushEmCurso = false;
        this.acumulaBiding = null;
        this._chargePoseDefinida = null;
        this._investida = null;
        this._lungeVisual = null;
        this._poseDescricao = null;
        this.viradaPendente = null;
        this.travadoNoAtaque = false;
        this.opacidadeVisual = 1;
        // Ataque pendente (fase 1; virá a ser a CombatAction na reconstrução)
        this.action = null;
        this.pendenteOcultoCharge = null;
        this._resolucoesAcaoPendentes = 0;
        // CharAction atual: sempre existe exatamente uma (canônico)
        this.currentAction = null;
        this.maxFrames = 1;
        // Pose inicial: Idle
        this.definirAnimacao('Idle', { loop: true });
    }

    // Checkpoint de entrada de andar: so progresso da criatura, nunca artefatos do mapa.
    toSaveDTO() {
        const num = (valor, fallback) => (Number.isFinite(Number(valor)) ? Number(valor) : fallback);
        const hp = (typeof this._hpAtualDe === "function") ? this._hpAtualDe(this) : this.hpAtual;
        return {
            nome: this.nome,
            nivel: num(this.nivel, 1),
            iq: Math.max(0, Math.trunc(num(this.iq, 0))),
            expAtual: num(this.expAtual, 0),
            expProximoNivel: num(this.expProximoNivel, 0),
            hpAtual: num(hp, 1),
            hpRemainder: num(this.hpRemainder, 0),
            vidaMaximaBase: num(this.vidaMaximaBase, 20),
            vidaMaximaExtra: num(this.vidaMaximaExtra, 0),
            atkFisicoUsuario: num(this.atkFisicoUsuario, 10),
            atkMagicoUsuario: num(this.atkMagicoUsuario, 10),
            defFisicaAlvo: num(this.defFisicaAlvo, 10),
            defMagicaAlvo: num(this.defMagicaAlvo, 10),
            velocidade: num(this.velocidade, 10),
            tiposElementais: Array.isArray(this.tiposElementais) ? this.tiposElementais.slice() : ["NORMAL"],
            intrinsic: this.intrinsic || null,
            statusAtual: this.statusAtual || null,
            statusCount: num(this.statusCount, 0),
            statusTickCount: num(this.statusTickCount, 0),
            statusAttackedThisTurn: !!this.statusAttackedThisTurn,
            statusWalkedThisTurn: !!this.statusWalkedThisTurn,
            paralyzeRecent: !!this.paralyzeRecent,
            gridX: num(this.gridX, 0),
            gridY: num(this.gridY, 0),
            linha: num(this.linha, 0),
            turnUsed: !!this.turnUsed,
            turnWait: num(this.turnWait, 0),
            movementSpeed: num(this.movementSpeed, 0),
            estaMorrendo: !!this.estaMorrendo,
            dead: !!this.dead,
            caidoNaDungeon: !!this.caidoNaDungeon,
            // HELD canonico: objeto normalizado; saves antigos com string sao lidos por aplicarSaveDTO.
            equipadoItem: (window.HeldSystem && typeof window.HeldSystem.toSaveDTO === "function")
                ? window.HeldSystem.toSaveDTO(this) : (this.equipadoItem || null)
        };
    }

    aplicarSaveDTO(dto) {
        if (!dto || typeof dto !== "object") return;
        const num = (valor, atual) => (Number.isFinite(Number(valor)) ? Number(valor) : atual);
        if (typeof dto.nome === "string" && dto.nome) this.nome = dto.nome;
        this.nivel = Math.max(1, Math.trunc(num(dto.nivel, this.nivel)));
        this.iq = Math.max(0, Math.trunc(num(dto.iq, 0)));
        this.expAtual = Math.max(0, num(dto.expAtual, this.expAtual || 0));
        this.expProximoNivel = Math.max(1, num(dto.expProximoNivel, this.expProximoNivel || 1));
        this.vidaMaximaBase = Math.max(1, Math.trunc(num(dto.vidaMaximaBase, this.vidaMaximaBase)));
        this.vidaMaximaExtra = Math.max(0, Math.trunc(num(dto.vidaMaximaExtra, this.vidaMaximaExtra)));
        this.atkFisicoUsuario = num(dto.atkFisicoUsuario, this.atkFisicoUsuario);
        this.atkMagicoUsuario = num(dto.atkMagicoUsuario, this.atkMagicoUsuario);
        this.defFisicaAlvo = num(dto.defFisicaAlvo, this.defFisicaAlvo);
        this.defMagicaAlvo = num(dto.defMagicaAlvo, this.defMagicaAlvo);
        this.velocidade = num(dto.velocidade, this.velocidade);
        if (Array.isArray(dto.tiposElementais) && dto.tiposElementais.length) this.tiposElementais = dto.tiposElementais.slice();
        if (typeof dto.intrinsic === "string") this.intrinsic = dto.intrinsic || null;
        this.hpRemainder = num(dto.hpRemainder, 0);
        const max = (typeof this.obterVidaMaxima === "function") ? this.obterVidaMaxima() : this.vidaMaximaBase;
        this.hpAtual = Math.min(max, Math.max(0, num(dto.hpAtual, max)));
        this.statusAtual = dto.statusAtual || null;
        this.statusCount = num(dto.statusCount, 0);
        this.statusTickCount = num(dto.statusTickCount, 0);
        this.statusAttackedThisTurn = !!dto.statusAttackedThisTurn;
        this.statusWalkedThisTurn = !!dto.statusWalkedThisTurn;
        this.paralyzeRecent = !!dto.paralyzeRecent;
        this.turnUsed = !!dto.turnUsed;
        this.turnWait = num(dto.turnWait, 0);
        this.movementSpeed = num(dto.movementSpeed, this.movementSpeed);
        this.estaMorrendo = !!dto.estaMorrendo;
        this.dead = !!dto.dead;
        this.caidoNaDungeon = !!dto.caidoNaDungeon;
        if (dto.equipadoItem !== undefined) {
            if (window.HeldSystem && typeof window.HeldSystem.applySaveDTO === "function") {
                window.HeldSystem.applySaveDTO(this, dto.equipadoItem);
            } else {
                this.equipadoItem = normalizarHeldSemSistema(dto.equipadoItem);
            }
        }
        this._limparTransitorioCheckpoint();
    }

    _limparTransitorioCheckpoint() {
        this.gridX = Math.max(0, Math.trunc(Number(this.gridX) || 0));
        this.gridY = Math.max(0, Math.trunc(Number(this.gridY) || 0));
        this.pixelX = this.gridX * 24;
        this.pixelY = this.gridY * 24;
        this.destinoPixelX = this.pixelX;
        this.destinoPixelY = this.pixelY;
        this.estaAndando = false;
        this.movendo = false;
        this._visaoOrigemX = null;
        this._visaoOrigemY = null;
        this.viradaPendente = null;
        this.travadoNoAtaque = false;
        this.alturaVoo = 0;
        this.tempoDescente = 0;
        this.tipoAtaqueDescente = null;
        this._investida = null;
        this._lungeVisual = null;
        this.rushPendente = null;
        this.action = null;
        this.currentAction = null;
        this._resolucoesAcaoPendentes = 0;
        this.pendenteOcultoCharge = null;
        this.definirAnimacao(this.idleAnimName || "Idle", { loop: true });
        if (typeof this._sincronizarAliasesHp === "function") this._sincronizarAliasesHp();
    }

    _normalizarNome(nome) {
        return String(nome || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
    }

    _nomeConfigurado(nome) {
        const chave = this._normalizarNome(nome);
        const cfg = this.config || {};
        return Object.keys(cfg).find(item => this._normalizarNome(item) === chave);
    }

    _resolverNomeArquivo(nome, visitados = new Set()) {
        if (visitados.has(nome)) return nome;
        visitados.add(nome);
        const dados = this.config?.[nome];
        const copia = dados?.copyOf || dados?.CopyOf;
        if (!copia) return nome;
        const nomeBase = this._nomeConfigurado(copia);
        return nomeBase ? this._resolverNomeArquivo(nomeBase, visitados) : nome;
    }

    // ------------------------------------------------------------------------
    // Resolução assíncrona de ação (projétil/arremesso em voo, onLanding, etc.)
    // Mantém o turno preso até o impacto/efeito concluir, sem travar a animação.
    // ------------------------------------------------------------------------
    iniciarResolucaoAcaoPendente() {
        this._resolucoesAcaoPendentes = Math.max(0, Number(this._resolucoesAcaoPendentes) || 0) + 1;
        return this._resolucoesAcaoPendentes;
    }

    concluirResolucaoAcaoPendente() {
        const atual = Math.max(0, Number(this._resolucoesAcaoPendentes) || 0);
        this._resolucoesAcaoPendentes = Math.max(0, atual - 1);
        return this._resolucoesAcaoPendentes;
    }

    temResolucaoAcaoPendente() {
        return (Math.max(0, Number(this._resolucoesAcaoPendentes) || 0)) > 0;
    }

    // ------------------------------------------------------------------------
    // Ficha: carregamento de sheets e quadros
    // ------------------------------------------------------------------------
    carregarFolhasTexturas() {
        // Carrega apenas as animações que o AnimData.xml do Pokémon declara.
        const cfg = (this.config && typeof this.config === 'object') ? this.config : {};
        const chave = this._normalizarNome(this.nome);
        const _obterLoader = () => {
            if (window.__animDataLoader) return window.__animDataLoader;
            try { window.__animDataLoader = new window.AnimDataLoader(); return window.__animDataLoader; }
            catch (_) { return null; }
        };
        const loader = _obterLoader();
        const pasta = (loader && typeof loader.obterCaminho === 'function')
            ? loader.obterCaminho(this.nome)
            : ('SpriteCollab/sprite/' + chave.padStart(4, '0'));

        this._animPasta = pasta;
        this._animCfg = cfg;
        this.sheetsByFile = Object.create(null);
        this.shadowsByFile = Object.create(null);
        this.animationSheets = Object.create(null);
        this.nomesAnimacoes = Object.create(null);
        this.shadowSheets = Object.create(null);

        // Pre-carga hibrida: baixa no spawn apenas o nucleo de gameplay presente nos sprites
        // publicados (zero atraso/piscado em combate e zero 404 de animacoes de cutscene).
        // Qualquer outra animacao declarada no AnimData.xml e carregada sob demanda (lazy)
        // quando _setCurrentAction / definirAnimacaoParaGolpe realmente pedir.
        const PRECARGA_GAMEPLAY = ['Idle', 'Walk', 'Attack', 'Hurt', 'Sleep', 'Hop', 'Double', 'Swing', 'Shoot'];
        let fw = 24, fh = 32;
        for (const acao of PRECARGA_GAMEPLAY) {
            if (!cfg[acao]) continue;
            this._garantirFolhaAnimacao(acao);
            const meta = cfg[acao];
            if (meta && fw === 24 && fh === 32 && Number.isFinite(meta.width) && meta.width > 0 && Number.isFinite(meta.height) && meta.height > 0) {
                fw = meta.width;
                fh = meta.height;
            }
        }
        // Se a especie nao tinha nenhuma acao do nucleo (ex: sprite especial), garante a primeira disponivel.
        if (!this.animationSheets.Idle && !this.animationSheets.Walk) {
            const primeira = Object.keys(cfg).find(k => !k.startsWith('ShadowSize'));
            if (primeira) this._garantirFolhaAnimacao(primeira);
        }
        this.fw = fw;
        this.fh = fh;
        this.shadowSize = Number.isFinite(Number(cfg && cfg.ShadowSize)) ? Number(cfg.ShadowSize) : 1;
        if (this.animationSheets.Idle) this.sheetAtual = this.animationSheets.Idle;
        else if (this.animationSheets.Walk) this.sheetAtual = this.animationSheets.Walk;
    }

    _garantirFolhaAnimacao(acao) {
        if (!acao) return null;
        if (this.animationSheets && this.animationSheets[acao]) return this.animationSheets[acao];
        const cfg = this._animCfg || this.config;
        const pasta = this._animPasta;
        if (!cfg || !pasta || !cfg[acao]) return null;

        const resolveMeta = (nome) => {
            const m = cfg[nome];
            if (!m) return { srcFile: nome, meta: null };
            if (m.copyOf) return { srcFile: m.copyOf, meta: m };
            return { srcFile: nome, meta: m };
        };
        const { srcFile } = resolveMeta(acao);
        if (!srcFile) return null;

        // Reaproveita o mesmo Image quando varias acoes apontam para o mesmo PNG (copyOf).
        if (this.sheetsByFile && this.sheetsByFile[srcFile]) {
            this.animationSheets[acao] = this.sheetsByFile[srcFile];
            this.nomesAnimacoes[acao] = acao;
            if (this.shadowsByFile && this.shadowsByFile[srcFile]) {
                this.shadowSheets[acao] = this.shadowsByFile[srcFile];
            }
            return this.animationSheets[acao];
        }

        const candidatosFallback = ['Idle', 'Walk', 'Attack', 'Swing', 'Shoot', 'Hurt', 'Sleep', 'Hop', 'Charge', 'Strike', 'Rotate'];
        const existeCandidato = (nome) => {
            if (!nome || !cfg[nome]) return null;
            const r = resolveMeta(nome);
            return r && r.srcFile ? r.srcFile : null;
        };

        const file = `${pasta}/${srcFile}-Anim.png`;
        const shadowFile = `${pasta}/${srcFile}-Shadow.png`;
        const img = new Image();
        const sh = new Image();
        let fbIdxAnim = 0;
        let fbIdxShadow = 0;
        const tentarFallbackAnim = () => {
            while (fbIdxAnim < candidatosFallback.length) {
                const cand = candidatosFallback[fbIdxAnim++];
                const fbSrc = existeCandidato(cand);
                if (!fbSrc || fbSrc === srcFile) continue;
                img.src = `${pasta}/${fbSrc}-Anim.png`;
                if (sh) { fbIdxShadow = Math.max(0, fbIdxAnim - 1); sh.src = `${pasta}/${fbSrc}-Shadow.png`; }
                return;
            }
        };
        const tentarFallbackShadow = () => {
            while (fbIdxShadow < candidatosFallback.length) {
                const cand = candidatosFallback[fbIdxShadow++];
                const fbSrc = existeCandidato(cand);
                if (!fbSrc || fbSrc === srcFile) continue;
                sh.src = `${pasta}/${fbSrc}-Shadow.png`;
                return;
            }
        };
        img.onerror = () => { img.onerror = null; tentarFallbackAnim(); };
        sh.onerror = () => { sh.onerror = null; tentarFallbackShadow(); };
        img.src = file;
        sh.src = shadowFile;

        if (!this.sheetsByFile) this.sheetsByFile = Object.create(null);
        if (!this.shadowsByFile) this.shadowsByFile = Object.create(null);
        this.sheetsByFile[srcFile] = img;
        this.shadowsByFile[srcFile] = sh;
        this.animationSheets[acao] = img;
        this.nomesAnimacoes[acao] = acao;
        this.shadowSheets[acao] = sh;
        return img;
    }

    // ------------------------------------------------------------------------
    // HP vivo e morte (can�nico: clamp [0, MaxHP]; HP==0 -> Die)
    // ------------------------------------------------------------------------
    obterVidaMaxima() {
        // Vida infinita: o Substitute do DevTool e o dummy de teste (auditoria de skills)
        if (this.vidaInfinita) return 999999;
        let extra = Math.trunc(Number(this.vidaMaximaExtra) || 0);
        // brick_tough: bonus passivo de HP (nao altera a base gravada).
        if (typeof window !== 'undefined' && window.iqSkillsHooks
            && typeof window.iqSkillsHooks.aplicar === 'function') {
            const ctx = { extra: 0 };
            window.iqSkillsHooks.aplicar('vidaMaxima', this, ctx);
            extra += Math.trunc(Number(ctx.extra) || 0);
        }
        return Math.max(1, Math.trunc(Number(this.vidaMaximaBase) || 0) + extra);
    }

    _hpAtualDe(ent) {
        if (!ent) return 0;
        // Para o líder, window.heroiHP é o espelho canônico usado pelo HUD/IA.
        // Se hpAtual/hp dessincronizarem (ex.: revive/restauração parcial), preferir
        // o valor global coerente para evitar leituras erradas (cura/dreno a partir de 0).
        if (typeof window !== 'undefined' && ent === window.player && typeof window.heroiHP === 'number') {
            const g = Math.max(0, Number(window.heroiHP) || 0);
            if (typeof ent.hpAtual === 'number' && ent.hpAtual !== g) {
                // sincroniza espelhos sem alterar lógica de morte já aplicada
                ent.hpAtual = g;
                ent.hp = g;
            }
            return g;
        }
        if (typeof ent.hpAtual === 'number') return Math.max(0, Number(ent.hpAtual) || 0);
        if (typeof ent.hp === 'number') return Math.max(0, Number(ent.hp) || 0);
        return 0;
    }

    _setHP(ent, valor) {
        if (!ent) return;
        const v = Math.max(0, Math.min(this.obterVidaMaxima(), Math.trunc(Number(valor) || 0)));
        // hpAtual e a fonte de verdade interna; heroiHP (HUD) e hp (codigo legado de
        // statusEngine/skillEffects) ficam sempre espelhados no mesmo valor.
        ent.hpAtual = v;
        ent.hp = v;
        if (typeof window !== 'undefined' && ent === window.player) {
            window.heroiHP = v;
        }
        if (typeof window !== 'undefined' && window.hud && typeof window.hud.atualizarHPDisplay === 'function') {
            try { window.hud.atualizarHPDisplay(); } catch (_) {}
        }
    }

    // InflictDamage can�nico: hp<0 = dano infinito; endure segura em 1 HP
    receberDano(qtd, opcoes) {
        if (this.estaMorrendo || this.dead) return;
        if (this._shopkeeper && window.shopSystem && !window.shopSystem.thief) return;
        this.foiAlvejado = true; // WaitUntilAttackedPlan / last_targeted_by (weird_tree)
        this._foiFeridoNesteTurno = true; // was_hurt_last_turn (tit_for_tat)
        if (!this.volateis || typeof this.volateis !== 'object') this.volateis = {};
        this.volateis.last_targeted_by = { contador: 0 };
        const danoQueVeio = Number(qtd);
        const infinito = Number.isFinite(danoQueVeio) ? (danoQueVeio < 0) : false;
        const dano = infinito ? this.obterVidaMaxima() : Math.max(0, Math.trunc(danoQueVeio || 0));
        const endure = !!(opcoes && opcoes.endure) || !!(this.volateis && this.volateis.endure);
        let aplicado = dano;
        if (endure) aplicado = Math.min(aplicado, Math.max(0, this._hpAtualDe(this) - 1));
        // Vida infinita (Substitute do DevTool): nunca cai abaixo de 1 HP (como pedia o dev.js)
        if (this.vidaInfinita) aplicado = Math.min(aplicado, Math.max(0, this._hpAtualDe(this) - 1));
        // Biding acumula o dano recebido (can�nico AfterBeingHits -> BideEvent)
        if (this.acumulaBiding) this.acumulaBiding.hp += Math.max(0, aplicado);
        this.registrarDanoRecebido(aplicado, opcoes);
        if (opcoes && opcoes.atacante) this._ultimoAtacante = opcoes.atacante;
        // Sturdy (canonico FullEndureEvent): nao deixa um golpe reduzir o HP abaixo de 1
        if (typeof window !== 'undefined' && window.abilities && typeof window.abilities.sturdySegura === 'function') {
            if (window.abilities.sturdySegura(this, this._hpAtualDe(this), aplicado)) {
                aplicado = Math.max(0, this._hpAtualDe(this) - 1);
            }
        }
        this._ultimoDanoRecebido = aplicado;
        this._setHP(this, this._hpAtualDe(this) - aplicado);
        // AfterBeingHit canonico (Static/Poison Point/Anger Point/Justified/Pressure/Weak Armor/etc.)
        if (typeof window !== 'undefined' && window.abilities && typeof window.abilities.afterBeingHit === 'function' && opcoes && opcoes.atacante) {
            try {
                window.abilities.afterBeingHit(this, opcoes.atacante, {
                    contact: opcoes.contact !== false,
                    dadosGolpe: opcoes.dadosGolpe || null,
                    tipoAtaquePt: opcoes.tipoAtaquePt || null,
                    dano: aplicado,
                    critico: !!(opcoes.critico || (typeof window !== 'undefined' && window.ultimoCriticoCombate)),
                    intrinsicDamage: !!opcoes.intrinsicDamage
                });
            } catch (_) {}
        }
        // HitCharAction canonico: o alvo mostra a pose Hurt (CharAnimHurt), salvo override.
        try {
            if (aplicado > 0 && !this.estaMorrendo && typeof this.definirAnimacao === 'function') {
                const hca = opcoes && opcoes.hitCharAction;
                let tratado = false;
                const poseHit = typeof poseParaHitCharAction === 'function' ? poseParaHitCharAction(hca) : null;
                if (poseHit && poseHit.manter) {
                    tratado = true;
                } else if (poseHit && poseHit.nome) {
                    this.definirAnimacao(poseHit.nome, { loop: false });
                    tratado = true;
                } else if (poseHit && poseHit.actionType != null) {
                    this.definirAnimacaoParaGolpe(Number(poseHit.actionType), { loop: false });
                    tratado = true;
                }
                if (!tratado && hca && typeof hca === 'object') {
                    if (hca.noHurt || hca.Process === -1 || hca.process === -1) { tratado = true; }
                    else if (Number.isFinite(Number(hca.ActionType ?? hca.actionType))) {
                        this.definirAnimacaoParaGolpe(Number(hca.ActionType ?? hca.actionType), { loop: false });
                        tratado = true;
                    } else if (typeof hca.anim === 'string' && hca.anim) {
                        this.definirAnimacao(hca.anim, { loop: false });
                        tratado = true;
                    }
                }
                if (!tratado) this.definirAnimacao('Hurt', { loop: false });
            }
        } catch (_) {}
        // N�mero flutuante de dano sobre a cabe�a (vermelho)
        try { if (typeof _spawnNumeroFlutuante === 'function') _spawnNumeroFlutuante(this, String(aplicado) + ((typeof window !== 'undefined' && window.ultimoCriticoCombate) ? '!' : ''), '#FFFFFF'); } catch (_) {}
        if (this._hpAtualDe(this) <= 0) this.morrer();
    }

    curar(qtd) {
        const q = Math.max(0, Number(qtd) || 0);
        if (q <= 0) return;
        const max = this.obterVidaMaxima();
        const atual = this._hpAtualDe(this);
        if (atual >= max) return 0;
        this._setHP(this, Math.min(max, atual + q));
        // N�mero flutuante de cura (verde)
        try { if (typeof _spawnNumeroFlutuante === 'function') _spawnNumeroFlutuante(this, String(q), '#7dff7d'); } catch (_) {}
        return 0;
    }

    // AfterBeingHits (canonico PMDC): enraged/destiny_bond consultam o status
    // engine; qualquer sistema futuro pode usar o mesmo gancho.
    registrarDanoRecebido(qtd, opcoes) {
        try {
            if (typeof window !== 'undefined' && window.statusEngine
                && typeof window.statusEngine.aoReceberDano === 'function') {
                window.statusEngine.aoReceberDano(this, qtd, opcoes || {});
            }
        } catch (_) {}
    }

    morrer() {
        if (this.estaMorrendo) return;
        this.estaMorrendo = true;
        this.dead = true;
        // CharAnimDefeated: AnimTime proprio (independe do TotalTime do sprite)
        this._deathTicks = 0;
        this._deathTotal = 40;
        // Pose Faint (67) - KO canonico (can�nico `FaintAction`)
        // Fallback de pose (Caterpie nao desenha Faint; o renderer exibe placeholder amarelo se a pose nao existir)
        let animMorte = 'Hurt';
        if (!this.animationSheets || !this.animationSheets[animMorte]) animMorte = (this.animationSheets && this.animationSheets['Faint']) ? 'Faint' : animMorte;
        if (!this.animationSheets || !this.animationSheets[animMorte]) animMorte = (this.animationSheets && this.animationSheets['HitGround']) ? 'HitGround' : animMorte;
        if (!this.animationSheets || !this.animationSheets[animMorte]) animMorte = (this.animationSheets && this.animationSheets['Idle']) ? 'Idle' : animMorte;
        try { if (typeof this.definirAnimacao === 'function') this.definirAnimacao(animMorte, { loop: false }); } catch (_) {}
        this.travadoNoAtaque = false;
        this.action = null;
        this._resolucoesAcaoPendentes = 0;
        this.movendo = false;
        this.estaAndando = false;
        this.alturaVoo = 0;
        this._investida = null;
        this._lungeVisual = null;
        // OnDeaths de habilidades (Aftermath, Innards Out)
        if (typeof window !== 'undefined' && window.abilities && typeof window.abilities.onDeath === 'function') {
            try { window.abilities.onDeath(this, this._ultimoAtacante, { ultimoDano: this._ultimoDanoRecebido }); } catch (_) {}
        }
        // MobSpawnItem: o monstro dropa o item que segurava ao morrer (canônico: NPC morto = loot)
        if (this.ehInimigo === true && this.equipadoItem) {
            try {
                if (typeof window !== 'undefined' && window.itensChaoManager && typeof window.itensChaoManager.largarItemNoChao === 'function') {
                    const dropou = window.itensChaoManager.largarItemNoChao(this.gridX, this.gridY, this.equipadoItem);
                    if (dropou && window.hud && typeof window.hud.enviarMensagemLog === 'function') {
                        const db = (window.ITENS_PMDO && window.ITENS_PMDO[this.equipadoItem]) || null;
                        const nomeItem = db ? ((db.nomePt && db.nomePt.trim()) || db.nomeEn || this.equipadoItem) : this.equipadoItem;
                        window.hud.enviarMensagemLog(` <b>${this.nome}</b> derrubou <b>${nomeItem}</b>!`);
                    }
                }
            } catch (_) {}
        }
        // EXP ao abater: HandoutRelativeExpEvent canonico (Universal.json + SingleCharEvent.cs:1700-1712)
        // Numerator=1, Denominator=7, LevelBuffer=5, PowerCurve=2:
        // exp = floor(expYield * defeatedLv * ((2*defeatedLv+5)/(recipientLv+defeatedLv+5))^2 / 7) + 1
        if (this.ehInimigo === true) {
            const expYieldBase = Math.max(0, Number(this.expYield) || 10);
            const defeatedLv = Math.max(1, Math.trunc(Number(this.nivel) || 1));
            const calcularExpRelativa = (recipientLv) => {
                if (expYieldBase <= 0) return 0;
                const rLv = Math.max(1, Math.trunc(Number(recipientLv) || 1));
                const multNum = BigInt(2 * defeatedLv + 5);
                const multDen = BigInt(rLv + defeatedLv + 5);
                let exp = BigInt(Math.trunc(expYieldBase)) * BigInt(defeatedLv);
                exp = exp * multNum * multNum;
                exp = exp / multDen / multDen;
                exp = exp / 7n;
                return Number(exp) + 1;
            };
            if (expYieldBase > 0) {
                const atacante = this._ultimoAtacante || window.player;
                const aplicarHookExp = (receptor, bruto) => {
                    if (typeof window !== 'undefined' && window.iqSkillsHooks && typeof window.iqSkillsHooks.aplicar === 'function') {
                        const ctxExp = { quantidade: bruto };
                        window.iqSkillsHooks.aplicar('expAbate', receptor || atacante, ctxExp);
                        return Math.max(1, Math.trunc(Number(ctxExp.quantidade) || 0));
                    }
                    return bruto;
                };
                let buffs = [];
                if (typeof window !== 'undefined' && window.iqSkillsHooks
                    && typeof window.iqSkillsHooks.aplicar === 'function') {
                    const ctxBuff = { atacante, aliados: [], buffs };
                    if (window.player) ctxBuff.aliados.push(window.player);
                    if (Array.isArray(window.listaAliados)) ctxBuff.aliados.push(...window.listaAliados);
                    window.iqSkillsHooks.aplicar('abateInimigo', atacante, ctxBuff);
                    buffs = ctxBuff.buffs;
                }
                if (typeof window !== 'undefined' && window.abilities && typeof window.abilities.onFoeFainted === 'function') {
                    try { window.abilities.onFoeFainted(atacante, this); } catch (_) {}
                }
                try {
                    if (typeof window !== 'undefined' && window.player && typeof window.player.ganharExp === 'function') {
                        const xpLider = aplicarHookExp(window.player, calcularExpRelativa(window.player.nivel));
                        window.player.ganharExp(xpLider);
                    }
                } catch (_) {}
                try {
                    const aliados = (typeof window !== 'undefined' && Array.isArray(window.listaAliados)) ? window.listaAliados : [];
                    for (const a of aliados) {
                        if (!a || a === this || a.estaMorrendo) continue;
                        if (typeof a.ganharExp === 'function') {
                            const xpAliado = aplicarHookExp(a, calcularExpRelativa(a.nivel));
                            a.ganharExp(xpAliado);
                        }
                    }
                } catch (_) {}
                for (const b of buffs) {
                    try {
                        if (window.statStageEngine && typeof window.statStageEngine.aplicarEstagio === 'function') {
                            window.statStageEngine.aplicarEstagio(b.alvo, b.stat, b.delta, { silencioso: true });
                        }
                    } catch (_) {}
                }
            }
        }
        // O motor de turnos/respawn/IA detecta estaMorrendo para remover do mundo
        try {
            if (typeof window !== 'undefined' && window.salasEspeciais && typeof window.salasEspeciais.aoDerrotarInimigo === 'function') {
                window.salasEspeciais.aoDerrotarInimigo(this);
            }
        } catch (_) {}
    }

    // ------------------------------------------------------------------------
    // Posi��o e dire��o (can�nico: CharLoc, Dir8)
    // ------------------------------------------------------------------------
    atualizarDirecaoOlhar(dx, dy) {
        const adx = Math.abs(Number(dx) || 0);
        const ady = Math.abs(Number(dy) || 0);
        if (adx === 0 && ady === 0) return;
        let dirIndex;
        if (ady > adx) dirIndex = dy < 0 ? 4 : 0;
        else if (adx > ady) dirIndex = dx < 0 ? 6 : 2;
        if (dx > 0 && dy > 0) dirIndex = 1;
        if (dx > 0 && dy < 0) dirIndex = 3;
        if (dx < 0 && dy > 0) dirIndex = 7;
        if (dx < 0 && dy < 0) dirIndex = 5;
        if (dx === 0 && dy > 0) dirIndex = 0;
        if (dx === 0 && dy < 0) dirIndex = 4;
        if (dx > 0 && dy === 0) dirIndex = 2;
        if (dx < 0 && dy === 0) dirIndex = 6;
        this.linha = dirIndex;
    }

    vetorDoOlhar() {
        const D = [[0, 1], [1, 1], [1, 0], [1, -1], [0, -1], [-1, -1], [-1, 0], [-1, 1]];
        const d = D[Number(this.linha) || 0] || D[0];
        return { dx: d[0], dy: d[1] };
    }

    podeMoverPara(x, y) {
        const nx = Number(x), ny = Number(y);
        if (!Number.isFinite(nx) || !Number.isFinite(ny)) return false;
        const npc = (typeof window !== 'undefined' && typeof window.podeMoverPara === 'function') ? window.podeMoverPara : null;
        if (npc) return npc(nx, ny, this);
        // Fallback simples: dentro da �rea e sem outro ator
        if (typeof window !== 'undefined' && window.listaInimigos && Array.isArray(window.listaInimigos)) {
            const occ = window.listaInimigos.find(e => e && e !== this && !e.estaMorrendo && e.gridX === nx && e.gridY === ny);
            if (occ) return false;
        }
        return true;
    }

    moverPara(x, y, opcoes = {}) {
        const nx = Number(x), ny = Number(y);
        if (!Number.isFinite(nx) || !Number.isFinite(ny)) return false;
        if (!opcoes.forcar && !this.podeMoverPara(nx, ny)) return false;
        const dx = nx - this.gridX;
        const dy = ny - this.gridY;
        this._visaoOrigemX = this.gridX;
        this._visaoOrigemY = this.gridY;
        this.atualizarDirecaoOlhar(dx, dy);
        this.gridX = nx;
        this.gridY = ny;
        this.destinoPixelX = nx * 24;
        this.destinoPixelY = ny * 24;
        this.estaAndando = true;
        this.movendo = true;
        this.definirAnimacao('Walk', { loop: true });
        // OnWalk/ArriveOnTile (canonico): dano de veneno por andar e os status
        // com OnWalks (destiny_bond RemoveEvent) / TargetPassive (chasing PursuitEvent).
        if (!opcoes.semOnWalk) {
            try {
                if (window.statusEngine && typeof window.statusEngine.registrarMovimento === 'function') {
                    window.statusEngine.registrarMovimento(this);
                }
                if (window.statusEngine && typeof window.statusEngine.aoMover === 'function') {
                    window.statusEngine.aoMover(this);
                }
            } catch (_) {}
            // Monster House / Salas Especiais (B3/B5): dispara quando explorador entra na sala ou pisa no tile especial.
            try {
                const ehJogador = (typeof window !== 'undefined') && (this === window.player || (Array.isArray(window.listaAliados) && window.listaAliados.includes(this)));
                if (ehJogador && window.MonsterHouse && typeof window.MonsterHouse.checarEntrada === 'function') {
                    void window.MonsterHouse.checarEntrada(this.gridX, this.gridY);
                }
                if (ehJogador && window.salasEspeciais && typeof window.salasEspeciais.aoPisarTile === 'function') {
                    window.salasEspeciais.aoPisarTile(this.gridX, this.gridY, this);
                }
            } catch (_) {}
        }
        return true;
    }

    definirDestinoGrid(dx, dy) {
        return this.moverPara(dx, dy, { forcar: false });
    }

    // Reposicionamento INSTANTANEO (teleporte/warp canonico: DSceneMap.RandomWarp
    // -> Character.CharLoc = loc + WarpNear). Nao anima Walk nem passa por OnWalk:
    // o corpo simplesmente aparece no tile destino.
    teleportarPara(x, y, opcoes = {}) {
        const nx = Number(x), ny = Number(y);
        if (!Number.isFinite(nx) || !Number.isFinite(ny)) return false;
        this.gridX = nx;
        this.gridY = ny;
        this.pixelX = nx * 24;
        this.pixelY = ny * 24;
        this.destinoPixelX = this.pixelX;
        this.destinoPixelY = this.pixelY;
        this.estaAndando = false;
        this.movendo = false;
        this._visaoOrigemX = null;
        this._visaoOrigemY = null;
        this.viradaPendente = null;
        this._investida = null;
        this.rushPendente = null;
        this.alturaVoo = 0;
        this.tempoDescente = 0;
        this.definirAnimacao('Idle', { loop: true });
        if (opcoes && opcoes.semOnWalk === false) {
            try {
                if (window.statusEngine && typeof window.statusEngine.registrarMovimento === 'function') {
                    window.statusEngine.registrarMovimento(this);
                }
                if (window.statusEngine && typeof window.statusEngine.aoMover === 'function') {
                    window.statusEngine.aoMover(this);
                }
            } catch (_) {}
        }
        return true;
    }

    iniciarInvestida(x, y, afterImage) {
        const nx = Number(x), ny = Number(y);
        if (!Number.isFinite(nx) || !Number.isFinite(ny)) return false;
        this._investida = { x: nx, y: ny, afterImage: afterImage || null };
        this._afterImageTick = 0;
        if (typeof window !== 'undefined') {
            if (!window.rushEmCurso) window.rushEmCurso = [];
            window.rushEmCurso.push({ atacante: this });
        }
        // DashAction: o rush e MoveToLoc, nao um Walk; OnWalk/steps nao disparam.
        const ok = this.moverPara(nx, ny, { forcar: true, semOnWalk: true });
        return ok;
    }

    iniciarLungeVisual(x, y, afterImage) {
        // Rush canônico do DashAction com alvo adjacente: ToLoc é a SQM do
        // alvo, RecoilLoc é a posição atual. O grid NÃO muda; só o sprite
        // avança e volta, aplicando o golpe no fim da volta.
        const nx = Number(x), ny = Number(y);
        if (!Number.isFinite(nx) || !Number.isFinite(ny)) return false;
        this._lungeVisual = {
            origemX: this.pixelX,
            origemY: this.pixelY,
            alvoX: nx * 24,
            alvoY: ny * 24,
            fase: 'ida',
            afterImage: afterImage || null
        };
        this._afterImageTick = 0;
        this.estaAndando = true;
        this.movendo = true;
        this.definirAnimacao('Walk', { loop: true });
        if (typeof window !== 'undefined') {
            if (!window.rushEmCurso) window.rushEmCurso = [];
            window.rushEmCurso.push({ atacante: this });
        }
        return true;
    }

    iniciarVooProcess() {
        this.alturaVoo = 0;
        this._investida = null;
        this._lungeVisual = null;
        this.tempoDescida = 0;
        this.tipoAtaqueDescente = null;
        return true;
    }

    iniciarDescentePraAtaque(pico = 540, ticks = 12, animPouso = 'Idle') {
        // Sky Drop (turn 2): o Pok?mon aparece no alto e desce r?pido at? o SQM
        this.alturaVoo = pico;
        this.tempoDescente = 0;
        this.tipoAtaqueDescente = ticks > 0 ? pico / ticks : pico;
        this._subidaChargeVelocidade = 0;
        this._subidaChargePico = 0;
        this._animacaoPousoVoo = animPouso || 'Idle';
        return true;
    }

    iniciarSubidaCharge(pico = 900, ticks = 48) {
        this.alturaVoo = Math.max(0, Number(this.alturaVoo) || 0);
        this._subidaChargePico = Math.max(1, Number(pico) || 900);
        this._subidaChargeVelocidade = this._subidaChargePico / Math.max(1, Number(ticks) || 48);
        this.tipoAtaqueDescente = null;
        this.tempoDescente = 0;
        if (typeof this.definirAnimacao === 'function') this.definirAnimacao('Hop', { loop: true });
        return true;
    }

    _atualizarSubidaCharge() {
        if (!(this._subidaChargeVelocidade > 0)) return;
        if (this.acaoAtual !== 'Hop' && typeof this.definirAnimacao === 'function') this.definirAnimacao('Hop', { loop: true });
        this.alturaVoo = Math.max(0, (Number(this.alturaVoo) || 0) + this._subidaChargeVelocidade);
        if (this.alturaVoo >= this._subidaChargePico) {
            this.alturaVoo = this._subidaChargePico;
            this._subidaChargeVelocidade = 0;
            this._subidaChargePico = 0;
            if (this.pendenteOcultoCharge && typeof window !== 'undefined' && window.statusEngine && typeof window.statusEngine.temStatus === 'function') {
                if (!window.statusEngine.temStatus(this, this.pendenteOcultoCharge)) {
                    try { window.statusEngine.aplicarStatus(this, this.pendenteOcultoCharge, { silencioso: true }); } catch (_) {}
                }
                this.pendenteOcultoCharge = null;
            }
        }
    }

    // ------------------------------------------------------------------------
    // CharAnimGroup: frames e tempos derivados do AnimData (Durations cumulativos)
    // Rank de tempo: 1 dur = 1 tick do loop (60fps). actionTime anda em ticks reais.
    // ------------------------------------------------------------------------
    _grupoDeAcao(acao) {
        const cfg = (this.config && typeof this.config === 'object') ? this.config : {};
        const meta = cfg[acao];
        if (!meta) return null;
        const duracoes = Array.isArray(meta.durations) && meta.durations.length
            ? meta.durations.map(d => Math.max(1, Math.trunc(Number(d) || 1)))
            : [8];
        // Canonico (CharSheet.TrueFrame): as Durations do AnimData sao usadas
        // cruas, sem escala. O tempo do Walk e acumulado entre passos via
        // PrevActionTime (equivalente a nao reiniciar a pose em loop aqui).
        const frameEnds = [];
        let acc = 0;
        for (const d of duracoes) { acc += d; frameEnds.push(acc); }
        const n = frameEnds.length;
        const clampIdx = (i) => Math.min(n - 1, Math.max(0, Math.trunc(Number(i) || 0)));
        const loop = acao === 'Idle' || acao === 'Walk' || acao === 'Sleep';
        return {
            name: meta.name || acao,
            index: Number(meta.index),
            width: Number(meta.width) || this.fw,
            height: Number(meta.height) || this.fh,
            durations: duracoes,
            frames: n,
            frameEnds,
            total: acc,
            rushTime: frameEnds[clampIdx(meta.rushFrame)] || frameEnds[0],
            hitTime: Number.isFinite(Number(meta.hitFrame)) ? frameEnds[clampIdx(meta.hitFrame)] : frameEnds[Math.min(n - 1, 0)],
            returnTime: Number.isFinite(Number(meta.returnFrame)) ? frameEnds[clampIdx(meta.returnFrame)] : frameEnds[n - 1],
            loop
        };
    }

    // determineFrame can�nico: TrueFrame (n�o-loop) vira o �ltimo frame quando passa; loop (loop=true) rola com t % total
    _determinarFrame(grupo, timeTicks, loop = false) {
        if (!grupo || !grupo.frameEnds.length) return 0;
        const total = grupo.total || 1;
        if (loop) {
            const t = ((timeTicks % total) + total) % total;
            for (let i = 0; i < grupo.frameEnds.length; i++) {
                if (t < grupo.frameEnds[i]) return i;
            }
            return grupo.frameEnds.length - 1;
        }
        for (let i = 0; i < grupo.frameEnds.length; i++) {
            if (timeTicks < grupo.frameEnds[i]) return i;
        }
        return grupo.frameEnds.length - 1;
    }

    obterTicksFrameAtual(frameIndex, _configAtual) {
        const acao = this.acaoAtual || 'Idle';
        const meta = (this.config && typeof this.config === 'object' && this.config[acao]) ? this.config[acao] : null;
        if (meta && Array.isArray(meta.durations) && meta.durations.length) {
            const i = Math.min(meta.durations.length - 1, Math.max(0, Number(frameIndex) || 0));
            const v = Math.trunc(Number(meta.durations[i]));
            if (Number.isFinite(v) && v > 0) return v;
        }
        return 8;
    }

    // ------------------------------------------------------------------------
    // CharAction atual (can�nico: sempre exatamente uma a��o por vez)
    //  - EmptyCharAction: poses soltas (Idle, Hurt, Sleep...)  n�o-major, sem hitbox
    //  - CombatAction: ataque (hitbox liberada no ActionPassed; na fase 2)
    // ------------------------------------------------------------------------
    _poseDeStatus(actionPoco = 'Idle') {
        const currente = this.acaoAtual || 'Idle';
        if (this.statusAtual === 'sleep' && (currente === 'Idle' || actionPoco === 'Idle')) return 'Sleep';
        if (this._chargePoseDefinida != null) return String(this._chargePoseDefinida);
        if (this._poseDescricao) return String(this._poseDescricao);
        if (this.alturaVoo > 0) return 'Hop';
        return actionPoco;
    }

    _setCurrentAction(pose, opcoes = {}) {
        const grupo = this._grupoDeAcao(pose) || { name: pose, frames: 1, frameEnds: [8], total: 8, rushTime: 0, hitTime: 8, returnTime: 8, loop: pose === 'Idle' || pose === 'Walk' || pose === 'Sleep', durations: [8] };
        this.currentAction = {
            tipo: pose === 'CombatAction' ? 'combat' : 'empty',
            pose,
            grupo,
            actionTimeTicks: 0,
            totalTimeTicks: grupo.total,
            rushTimeTicks: grupo.rushTime,
            hitTimeTicks: grupo.hitTime,
            returnTimeTicks: grupo.returnTime,
            loop: (opcoes && opcoes.loop != null) ? !!opcoes.loop : grupo.loop,
            major: !!(opcoes && opcoes.major)
        };
        this.acaoAtual = pose;
        this.animacaoLoop = this.currentAction.loop;
        if (grupo.width && grupo.height) { this.fw = grupo.width; this.fh = grupo.height; }
        const frames = this._garantirFolhaAnimacao(pose)
            || this.animationSheets[pose]
            || this._garantirFolhaAnimacao(this._poseDeStatus('Idle'))
            || this.animationSheets[this._poseDeStatus('Idle')]
            || null;
        if (frames) this.sheetAtual = frames;
        this.maxFrames = grupo.frames || 1;
        this.coluna = 0;
        this.contadorDuracaoFrame = 0;
        this.animacaoConcluida = this.currentAction.loop ? false : false;
        return true;
    }

    // OccupiedwithAction can�nico: major e ainda n�o terminou e est� vivo
    OccupiedwithAction() {
        const a = this.currentAction;
        if (!a) return false;
        if (!a.major) return false;
        if (this.dead || this.estaMorrendo) return false;
        return !this.ActionDone();
    }

    ActionPassed() {
        const a = this.currentAction;
        return !!a && a.actionTimeTicks >= a.hitTimeTicks;
    }

    ActionDone() {
        const a = this.currentAction;
        if (!a) return true;
        if (a.loop) return false;
        return a.actionTimeTicks >= a.totalTimeTicks;
    }

    // PickUpFrom can�nico: nova a��o herda o tempo restante quando substitui uma ocupada
    _PickUpFrom(novaPose, opcoes = {}) {
        const novaTotal = (this._grupoDeAcao(novaPose) || { total: 8 }).total;
        this._setCurrentAction(novaPose, opcoes);
    }

    // Late start / pose change vindo de fora (ex: definirAnimacao p�blica)
    definirAnimacao(nome, opcoes = {}) {
        const acao = String(nome || 'Idle');
        // Sleep toma preced�ncia (can�nico SleepAction)
        if (this.statusAtual === 'sleep' && acao === 'Idle') {
            const pode = this._poseDeStatus('Sleep');
            if (pode && pode !== 'Idle') return this.definirAnimacao(pode, opcoes);
        }
        // Hop priorit�rio se estiver no processo
        if (this.alturaVoo > 0 && acao === 'Idle') {
            return this._setCurrentAction('Hop', opcoes);
        }
        // moverPara() e chamado a cada SQM. Se a pose em loop ja e a mesma,
        // reiniciar actionTimeTicks/coluna travava o sprite no frame 0 e o
        // personagem parecia andar parado. Mantem o tempo atual do ciclo.
        const atual = this.currentAction;
        if (atual && atual.pose === acao && atual.loop && opcoes.loop !== false && !opcoes.major) {
            return true;
        }
        return this._setCurrentAction(acao, opcoes);
    }

    definirAnimacaoParaGolpe(actionType, opcoes = {}) {
        // PMDO CharAnimFrameType (ActionType) -> Action name, can�nico GFXParams.xml
        const at = Number(actionType);
        const m = {
            0: 'Idle', 1: 'Idle', 2: 'Walk', 3: 'Sleep', 4: 'Hurt',
            5: 'Attack', 6: 'Charge', 7: 'Shoot', 8: 'Strike',
            9: 'Chop', 10: 'Scratch', 11: 'Punch', 12: 'Slap', 13: 'Slice',
            14: 'Scratch', 15: 'MultiStrike', 16: 'Uppercut',
            17: 'Ricochet', 18: 'Bite', 19: 'Shake', 20: 'Jab', 21: 'Kick',
            22: 'Lick', 23: 'Slam', 24: 'Stomp', 25: 'Appeal', 26: 'Dance',
            27: 'Twirl', 28: 'TailWhip', 29: 'Sing', 30: 'Sound', 31: 'Rumble',
            32: 'FlapAround', 33: 'Gas', 34: 'Shock', 35: 'Emit', 36: 'SpAttack',
            37: 'Withdraw', 38: 'RearUp', 39: 'Swell', 40: 'Swing', 41: 'Double',
            42: 'Rotate', 43: 'Hop', 44: 'Hover', 45: 'QuickStrike', 46: 'EventSleep',
            47: 'Wake', 48: 'Eat', 49: 'Tumble', 50: 'Pose', 51: 'Pull',
            52: 'Pain', 53: 'Float', 54: 'DeepBreath', 55: 'Nod', 56: 'Sit',
            57: 'LookUp', 58: 'Sink', 59: 'Trip', 60: 'Laying', 61: 'LeapForth',
            62: 'Head', 63: 'Cringe', 64: 'LostBalance', 65: 'TumbleBack', 66: 'HitGround',
            67: 'Faint', 68: 'Fainted', 69: 'StandingUp', 70: 'DigIn', 71: 'DigOut',
            72: 'Wiggle', 73: 'Yawn', 74: 'RaiseArms', 75: 'CarefulWalk', 76: 'Injured',
            77: 'Jump', 78: 'Roar', 79: 'Wave', 80: 'Cry', 81: 'Bow'
        };
        let nome = m[at] || 'Attack';
        // Fallback can�nico: se a pose n�o existe no sprite, usa a cadeia de Fallbacks do GFXParams
        let nomeAtual = nome;
        const temAcao = (n) => Boolean((this.animationSheets && this.animationSheets[n]) || (this._animCfg && this._animCfg[n]));
        const cadeia = GFX_FALLBACKS_POR_INDICE[at];
        if (cadeia) {
            for (const fb of cadeia) {
                if (temAcao(nomeAtual)) break;
                nomeAtual = fb;
            }
        }
        if (!temAcao(nomeAtual)) nomeAtual = temAcao('Idle') ? 'Idle' : 'Attack';
        this._garantirFolhaAnimacao(nomeAtual);
        return this._setCurrentAction(nomeAtual, opcoes);
    }

    // _nomeAnimacaoParaTipoGolpe (compatibilidade)
    _nomeAnimacaoParaTipoGolpe(pose) {
        const m = { 'Charge': 'Charge', 'Hop': 'Hop', 'Swing': 'Attack', 'Shoot': 'Shoot', 'Strike': 'Strike', 'Rotate': 'Rotate', 'Sleep': 'Sleep', 'Ret': 'Ret' };
        return m[pose] || pose;
    }

    // WantsToEnd + fim de a��o: volta para CharAnimIdle (can�nico)
    _avancarAnimacao() {
        const a = this.currentAction;
        if (!a) return;
        a.actionTimeTicks += 1;
        // determineFrame
        this.coluna = this._determinarFrame(a.grupo, a.actionTimeTicks, a.loop);
        // Canonico (CharAnimWalk.WantsToEnd): o Walk so vira Idle quando o
        // movimento terminou E o ciclo inteiro da folha (AnimTotalTime) foi
        // tocado. Chegar ao SQM (ActionDone) NAO corta a animacao no meio.
        if (a.loop) {
            this.animacaoConcluida = false;
            if (a.pose === 'Walk' && !this.estaAndando && !this.movendo
                && a.actionTimeTicks >= a.totalTimeTicks) {
                const pendente = this.action && !this.action.aplicado;
                if (!pendente) this.definirAnimacao('Idle', { loop: true });
            }
            return;
        }
        // Todos os frames tocados? -> volta para Idle (can�nico WantsToEnd)
        if (a.actionTimeTicks >= a.totalTimeTicks) {
            this.animacaoConcluida = true;
            const estaPendente = this.action && !this.action.aplicado;
            if (!estaPendente) {
                this.definirAnimacao(this.estaAndando || this.movendo ? 'Walk' : 'Idle', { loop: true });
            }
        } else {
            this.animacaoConcluida = false;
        }
    }

    // ------------------------------------------------------------------------
    // Processamento de movimento e Sky Drop (legado, preservado)
    // ------------------------------------------------------------------------
    _atualizarMovimento() {
        if (this._lungeVisual) {
            const lv = this._lungeVisual;
            const destX = lv.fase === 'ida' ? lv.alvoX : lv.origemX;
            const destY = lv.fase === 'ida' ? lv.alvoY : lv.origemY;
            const dx = destX - this.pixelX;
            const dy = destY - this.pixelY;
            const dist = Math.hypot(dx, dy);
            if (lv.afterImage) {
                this._afterImageTick = (Number(this._afterImageTick) || 0) + 1;
                const burst = Math.max(1, Number(lv.afterImage.burstTime) || 1);
                if (this._afterImageTick >= burst) {
                    this._afterImageTick = 0;
                    const ttl = Math.max(1, Number(lv.afterImage.animTime) || 8);
                    if (typeof window !== 'undefined') {
                        if (!Array.isArray(window.listaAfterImages)) window.listaAfterImages = [];
                        window.listaAfterImages.push({
                            img: this.sheetAtual, fw: this.fw, fh: this.fh,
                            coluna: this.coluna || 0, linha: this.linha || 0,
                            x: this.pixelX, y: this.pixelY,
                            alpha: Math.max(0, Math.min(1, (Number(lv.afterImage.alpha) || 128) / 255)),
                            ttl
                        });
                    }
                }
            }
            if (dist < 1.5) {
                this.pixelX = destX;
                this.pixelY = destY;
                if (lv.fase === 'ida') {
                    // Contato (ToLoc): dispara a pose Attack, o VFX e o dano AQUI,
                    // como o ActionPassed do DashAction canonico. A volta e so o
                    // RecoilLoc: sem isto a corrida e o golpe apareciam como duas
                    // animacoes separadas (o sprite corria, voltava e atacava parado).
                    lv.fase = 'volta';
                    if (this.rushPendente && typeof window !== 'undefined' && window.skillLogicEngine && typeof window.skillLogicEngine._finalizarInvestida === 'function') {
                        try { window.skillLogicEngine._finalizarInvestida(this); } catch (_) {}
                    }
                } else {
                    // RecoilLoc concluido: so limpa o estado. O golpe ja foi
                    // aplicado no contato; chama-lo aqui duplicaria a animacao.
                    this._lungeVisual = null;
                    this.estaAndando = false;
                    this.movendo = false;
                    if (typeof window !== 'undefined' && Array.isArray(window.rushEmCurso)) {
                        window.rushEmCurso = window.rushEmCurso.filter(r => r.atacante !== this);
                    }
                }
            } else {
                const step = Math.min(lv.afterImage ? 16 : 12, dist);
                this.pixelX += (dx / dist) * step;
                this.pixelY += (dy / dist) * step;
            }
            return;
        }
        if (this.estaAndando && this._investida && Number.isFinite(this.destinoPixelX)) {
            const dx = this.destinoPixelX - this.pixelX;
            const dy = this.destinoPixelY - this.pixelY;
            const dist = Math.hypot(dx, dy);
            // AfterImage (canônico DashAction): a cada `burstTime` frames, emite um
            // vulto do sprite na posição atual (o renderer desenha e o TTL expira).
            if (this._investida.afterImage) {
                const cfg = this._investida.afterImage;
                this._afterImageTick = (Number(this._afterImageTick) || 0) + 1;
                const burst = Math.max(1, Number(cfg.burstTime) || 1);
                if (this._afterImageTick >= burst) {
                    this._afterImageTick = 0;
                    const ttl = Math.max(1, Number(cfg.animTime) || 8);
                    if (typeof window !== 'undefined') {
                        if (!Array.isArray(window.listaAfterImages)) window.listaAfterImages = [];
                        window.listaAfterImages.push({
                            img: this.sheetAtual,
                            fw: this.fw,
                            fh: this.fh,
                            coluna: this.coluna || 0,
                            linha: this.linha || 0,
                            x: this.pixelX,
                            y: this.pixelY,
                            alpha: Math.max(0, Math.min(1, (Number(cfg.alpha) || 128) / 255)),
                            ttl
                        });
                    }
                }
            }
            if (dist < 1.5) {
                this.pixelX = this.destinoPixelX;
                this.pixelY = this.destinoPixelY;
                this.estaAndando = false;
                this.movendo = false;
                this._investida = null;
                this._lungeVisual = null;
                // ATERRISSAGEM: se houver uma DashAction pendente, aplicar o golpe
                // (pose Attack, dano, FX - canonico: a investida dispara a skill no rush)
                if (this.rushPendente && typeof window !== 'undefined' && window.skillLogicEngine && typeof window.skillLogicEngine._finalizarInvestida === 'function') {
                    try { window.skillLogicEngine._finalizarInvestida(this); } catch (_) {}
                } else {
                    this.definirAnimacao('Idle', { loop: true });
                }
                if (typeof window !== 'undefined' && window.rushEmCurso && Array.isArray(window.rushEmCurso)) {
                    window.rushEmCurso = window.rushEmCurso.filter(r => r.atacante !== this);
                }
            } else {
                // limita o passo pela distancia restante, evitando oscilar para alem do destino (clamp do PMDO: encerramento no tile)
                const stepRaw = this._investida && this._investida.afterImage ? 16 : 12;
                const step = Math.min(stepRaw, dist);
                const ux = dx / dist, uy = dy / dist;
                this.pixelX += ux * step;
                this.pixelY += uy * step;
            }
        } else if (this.estaAndando && Number.isFinite(this.destinoPixelX)) {
            const dx = this.destinoPixelX - this.pixelX;
            const dy = this.destinoPixelY - this.pixelY;
            if (Math.abs(dx) < 1.5 && Math.abs(dy) < 1.5) {
                this.pixelX = this.destinoPixelX;
                this.pixelY = this.destinoPixelY;
                this.estaAndando = false;
                this.movendo = false;
                this._visaoOrigemX = null;
                this._visaoOrigemY = null;
                // Nao trocar para Idle aqui: o CharAnimWalk canonico continua
                // rodando no lugar ate WantsToEnd (ciclo inteiro da folha).
                // _avancarAnimacao faz a troca quando actionTimeTicks fecha.
                if (this.acaoAtual !== 'Walk') this.definirAnimacao('Idle', { loop: true });
                // Pick Up (canonico): ao pisar no tile, o ator controlado coleta o item em cima.
                // ArriveOnTile (DSceneMap.cs:207): qualquer membro da equipe pode coletar;
                // prompt de loja e aviso ao Kecleon continuam exclusivos do lider.
                if (typeof window !== 'undefined'
                    && this === (window.obterAtorControlado?.() || window.player)
                    && window.itensChaoManager && typeof window.itensChaoManager.tentarColetarNo === 'function') {
                    const ehLider = this === window.player;
                    try {
                        window.itensChaoManager.tentarColetarNo(
                            this.gridX, this.gridY,
                            ehLider ? undefined : { naoAbrirMenu: true, naoColetarDaLoja: true }
                        );
                    } catch (_) {}
                    if (ehLider) {
                        try { window.shopSystem?.onLiderMove?.(this.gridX, this.gridY); } catch (_) {}
                    }
                } else if (!this.ehLider && Array.isArray(window.listaAliados) && window.listaAliados.includes(this)
                    && window.itensChaoManager && typeof window.itensChaoManager.possuiDinheiroNo === 'function'
                    && typeof window.itensChaoManager.coletarDinheiroNo === 'function'
                    && window.itensChaoManager.possuiDinheiroNo(this.gridX, this.gridY)) {
                    // ArriveOnTile (DSceneMap.cs:227-257): qualquer membro da ExplorerTeam
                    // coleta IsMoney ao chegar no tile, sem abrir prompt nem exigir espaco na bolsa.
                    try { window.itensChaoManager.coletarDinheiroNo(this.gridX, this.gridY); } catch (_) {}
                } else if (!this.ehLider && this.podePegarItens && !this.equipadoItem && window.itensChaoManager && typeof window.itensChaoManager.coletarItemNoChao === 'function') {
                    // NPC com FindItemPlan equipa o item ao pisar no SQM (canonico RogueEssence Tile event)
                    try {
                        const item = window.itensChaoManager.coletarItemNoChao(this.gridX, this.gridY);
                        if (item && item.id) {
                            this.equipadoItem = String(item.id);
                            const db = (window.ITENS_PMDO && window.ITENS_PMDO[item.id]) || null;
                            const nomeItem = db ? ((db.nomePt && db.nomePt.trim()) || db.nomeEn || item.id) : item.id;
                            console.log('[IA] ' + String(this.nome || 'inimigo').toUpperCase() + ' equipou ' + String(nomeItem).toUpperCase());
                            if (window.hud && typeof window.hud.enviarMensagemLog === 'function') {
                                window.hud.enviarMensagemLog(' <b>' + String(this.nome || 'inimigo').toUpperCase() + '</b> pegou <b>' + nomeItem + '</b>!');
                            }
                        }
                    } catch (_) {}

                }
                 // TerrainData.LandedOnTiles canonico (water apaga burn, water_poison envenena, lava queima, wall drena 800 fome)
                 if (typeof window !== 'undefined' && window.terreno && typeof window.terreno.aplicarLandedOnTiles === 'function') {
                     try { window.terreno.aplicarLandedOnTiles(this, this.gridX, this.gridY); } catch (_) {}
                 }
                 // EffectTile.LandedOnTile -> TriggerUnderfootEvent -> QueueTrap:
                 // ao chegar no SQM, ativa a armadilha antes de processar a escada.
                 if (typeof window !== 'undefined' && window.trapEngine && typeof window.trapEngine.pisar === 'function') {
                     try { window.trapEngine.pisar(this, this.gridX, this.gridY); } catch (erro) { console.error('[TRAP] falha ao ativar:', erro); }
                 }
                 // Monster House e Salas Especiais ao completar o passo no SQM.
                 try {
                     const ehJogador = (typeof window !== 'undefined') && (this === window.player || (Array.isArray(window.listaAliados) && window.listaAliados.includes(this)));
                     if (ehJogador && window.MonsterHouse && typeof window.MonsterHouse.checarEntrada === 'function') {
                         void window.MonsterHouse.checarEntrada(this.gridX, this.gridY);
                     }
                     if (ehJogador && window.salasEspeciais && typeof window.salasEspeciais.aoPisarTile === 'function') {
                         window.salasEspeciais.aoPisarTile(this.gridX, this.gridY, this);
                     }
                 } catch (_) {}
                 // StairsDown: ao pisar na escada, abre o menu PROCEDER / SAIR
                 if (typeof window !== 'undefined' && this === window.player) {
                     try {
                         const ehEscadaLocal = window.dungeon && typeof window.dungeon.ehEscada === 'function'
                             ? window.dungeon.ehEscada(this.gridX, this.gridY)
                             : false;
                         if (ehEscadaLocal) {
                             if (window.menuGround && typeof window.menuGround.abrir === 'function' && !window.menuGround.aberto) {
                                 window.menuGround.abrir('escada');
                             } else if (!window.menuGround) {
                                 window.promptEscadaAtivo = true;
                             }
                         }
                     } catch (_) {}
                 }
            } else {
                // CharAnimWalk.FINISH_TIME canonico = 12 frames por SQM.
                // 24 px / 12 ticks = 2 px por tick (antes era 3 = 8 ticks).
                const step = 2;
                this.pixelX += Math.sign(dx) * Math.min(Math.abs(dx), step);
                this.pixelY += Math.sign(dy) * Math.min(Math.abs(dy), step);
            }
        }
        // Walk loop: termina quando chegou (j� tratado acima); Walk manual: parar quando pausa
        if (this.acaoAtual === 'Walk' && !this.estaAndando) {
            this.animacaoLoop = false;
        }
    }

    // VIRADA ENFILEIRADA CANONICA: o Pokemon vira apenas quando esta livre
    // (sem andar, sem golpe/hurt/queda, sem animacao tocando).
    solicitarVirada(dx, dy) {
        const cdx = Math.sign(Number(dx) || 0);
        const cdy = Math.sign(Number(dy) || 0);
        if (cdx === 0 && cdy === 0) return false;
        this.viradaPendente = { dx: cdx, dy: cdy };
        this._processarViradaPendente();
        return true;
    }

    _processarViradaPendente() {
        if (!this.viradaPendente) return;
        // Fila canonica: passo fisico/animacao atual termina antes de virar
        if (this.estaAndando || this.movendo || this.travadoNoAtaque || this.alturaVoo > 0) return;
        const a = this.currentAction;
        if (a && !a.loop && a.actionTimeTicks < a.totalTimeTicks) return; // pose em curso
        if (a && a.major && !this.ActionDone()) return;                    // acao em curso
        const { dx, dy } = this.viradaPendente;
        this.viradaPendente = null;
        this.atualizarDirecaoOlhar(dx, dy);
    }

    _atualizarDescentePraAtaque() {
        if (this.tipoAtaqueDescente > 0 && this.alturaVoo > 0) {
            this.tempoDescente += 1;
            this.alturaVoo = Math.max(0, this.alturaVoo - this.tipoAtaqueDescente);
            if (this.alturaVoo <= 0) {
                this.alturaVoo = 0;
                this.tipoAtaqueDescente = null;
                this.animacaoConcluida = true;
                const animPouso = this._animacaoPousoVoo || 'Idle';
                this._animacaoPousoVoo = null;
                if (typeof this.definirAnimacao === 'function') this.definirAnimacao(animPouso, { loop: false });
            }
        }
    }    // Inicia a fila de strikes (com delay por alvo/dist??ncia entre atacante e alvo)
    _iniciarFilaAction() {
        const pend = this.action;
        if (!pend || pend._filaIniciada) return;
        const alvos = Array.isArray(pend.alvos) && pend.alvos.length
            ? pend.alvos
            : pend.alvo ? [pend.alvo] : [];
        const strikes = Math.max(1, Number(pend.strikes) || 1);
        const fila = [];
        for (let s = 1; s <= strikes; s++) {
            for (let i = 0; i < alvos.length; i++) {
                const a = alvos[i];
                if (!a) continue;
                const delay = Array.isArray(pend.atrasoPorAlvo) && Number.isFinite(Number(pend.atrasoPorAlvo[i]))
                    ? Number(pend.atrasoPorAlvo[i])
                    : 0;
                fila.push({
                    alvo: a,
                    dano: (Array.isArray(pend.danosPorAlvo) && Number.isFinite(Number(pend.danosPorAlvo[i])))
                        ? Number(pend.danosPorAlvo[i])
                        : Number(pend.dano) || 0,
                    strike: s,
                    delay,
                    // ExplosionData.ExplodeFX.Delay (ex.: Healing Wish = 24): a
                    // explosao (projetil caindo) comeca no instante do hitbox e o
                    // hit real dos OnHits so acontece quando ela pousa.
                    delayExplosao: Math.max(0, Number(pend.delayExplosao) || 0),
                    dinamico: false
                });
            }
        }
        // Limpar mortos da fila/favoritos
        pend._fila = fila.filter(it => it.alvo && !it.alvo.estaMorrendo);
        pend._filaIndex = 0;
        pend._filaIniciada = true;
        pend._filaEspera = 0;
        pend._ticksDecorridos = 0;
    }

    // Processa os itens da fila cujo delay ja venceu. Canônico (Hitbox.cs:
    // UpdateHitQueue/StablePriorityQueue): cada tile tem o SEU tempo de hit calculado
    // (LagBehindTime + distancia/Speed) e os hits acontecem em paralelo, nao em serie.
    // Por isso a fila aqui e concorrente: itens independentes nao esperam o pouso da
    // explosao do item anterior (era o que atrasava e desalinhava a Healing Wish com
    // varios alvos). Cada item guarda o proprio estado de explosao/espera.
    _processarPassoAction() {
        const pend = this.action;
        if (!pend || !pend._filaIniciada || pend.aplicado) return;
        if (pend._ticksDecorridos == null) pend._ticksDecorridos = 0;
        pend._ticksDecorridos += 1;
        if (this.estaMorrendo || this.dead) {
            this._finalizarAction();
            return;
        }
        const fila = Array.isArray(pend._fila) ? pend._fila : [];
        if (!fila.length) {
            this._finalizarAction();
            return;
        }
        for (const item of fila) {
            if (!item || item._resolvido) continue;
            if (item.alvo && item.alvo.estaMorrendo) {
                item._resolvido = true;
                continue;
            }
            if (pend._ticksDecorridos < Number(item.delay)) continue; // ainda nao chegou a hora deste alvo
            // ExplodeFX canonico: a explosao (projetil caindo) comeca agora; os
            // OnHits/HitFX so valem quando ela pousa (ExplodeFX.Delay ticks depois).
            if (Number(item.delayExplosao) > 0) {
                if (!item._explosaoDisparada) {
                    item._explosaoDisparada = true;
                    item._esperaEfeitos = Number(item.delayExplosao);
                    try {
                        if (window.effectManager && typeof window.effectManager.playSkillExplosao === 'function') {
                            window.effectManager.playSkillExplosao(Number(pend.idSkill), item.alvo, this);
                        }
                    } catch (_) {}
                    continue;
                }
                if (Number(item._esperaEfeitos) > 0) {
                    item._esperaEfeitos = Number(item._esperaEfeitos) - 1;
                    continue;
                }
            }
            this._resolverDanoDoStrike(pend, item);
        }
        // _filaIndex = quantos itens ja foram resolvidos (fallback de _avancarAnimacao
        // e StrikesDone continuam valendo). Rele o array: um alvo morto pode ter
        // substituido pend._fila durante a resolucao (filtro de strikes).
        const filaAtual = Array.isArray(pend._fila) ? pend._fila : [];
        pend._filaIndex = filaAtual.filter(it => !it || it._resolvido).length;
        if (pend._filaIndex >= filaAtual.length && !pend.aplicado) {
            this._finalizarAction();
        }
    }

    // Receber o ataque: verifica acerto, aplica dano, efeitos, explos??o, TileFX/HitFX, status, etc.
    // itemFila: item concreto da fila concorrente (cada alvo tem o proprio timing).
    _resolverDanoDoStrike(pend, itemFila) {
        if (!pend || pend.aplicado) return;
        const strikes = Math.max(1, Number(pend.strikes) || 1);
        const multiStrike = strikes > 1;
        const tipoHitboxPendente = String(pend.hitboxType || 'AttackAction');
        const projetilMulti = multiStrike
            && (tipoHitboxPendente === 'ProjectileAction' || tipoHitboxPendente === 'ThrowAction');
        const item = itemFila || pend._fila[pend._filaIndex] || null;
        const t = item ? item.alvo : null;
        if (!item || !t || t.estaMorrendo) {
            if (item) item._resolvido = true;
            return;
        }
        let danoDoAlvo = Math.max(0, Number(item.dano) || 0);
        const idPendenteSkill = pend.idSkill;
        const elementoSkill = pend.elementoSkill;
        const statusExtra = pend.statusExtra;
        let fichaPendente = (typeof window !== 'undefined' && window.skillDataBank && typeof window.skillDataBank.obterFichaTecnica === 'function')
            ? window.skillDataBank.obterFichaTecnica(idPendenteSkill)
            : null;
        // Precis??o por alvo (multi-hit continua a falhar por sub-golpe)
        // Fase 5: BeforeHits canonico (por strike/alvo; rodam antes de rolar o acerto)
        let antesDosHitsCancelado = false;
        let acertoForcado = false;
        try {
            if (window.battleEventDispatcher && typeof window.battleEventDispatcher.despacharFase === 'function') {
                const _hpMap = (typeof window !== 'undefined' && window.HP_BASE_POWER) ? window.HP_BASE_POWER : null;
                const _ctxBH = window.battleEventDispatcher.criarContexto({
                    atacante: this, alvo: t, alvos: [t], ficha: fichaPendente,
                    skillId: Number(idPendenteSkill), strikeIndex: Number(pend._strikeIndex) || 0, strikes,
                    dano: danoDoAlvo, danosPorAlvo: Array.isArray(pend.danosPorAlvo) ? pend.danosPorAlvo : [danoDoAlvo],
                    basePower: Number(fichaPendente && fichaPendente.basePower) || 0,
                    flags: { basePowerInline: true, hpBasePowerInline: !!(_hpMap && _hpMap[Number(idPendenteSkill)] != null) },
                    fase: 'beforeHits'
                });
                window.battleEventDispatcher.despacharFase(window.battleEventDispatcher.FASES.BEFORE_HITS, _ctxBH);
                if (_ctxBH.cancelado) antesDosHitsCancelado = true;
                if (_ctxBH.fichaSubstituta) {
                    fichaPendente = _ctxBH.fichaSubstituta;
                    if (_ctxBH.suprimirDano) danoDoAlvo = 0;
                }
                if (_ctxBH.sempreAcerta) acertoForcado = true;
                if (_ctxBH.cancelarAcerto) acertoForcado = false;
                // Fase 5: permite handlers BEFORE_HITS ajustarem basePower (aproximacao segura).
                const _bpOld = Number(fichaPendente && fichaPendente.basePower) || 0;
                const _bpNew = Number(_ctxBH.basePower);
                if (Number.isFinite(_bpNew) && _bpNew >= 0 && _bpOld > 0 && _bpNew !== _bpOld && danoDoAlvo > 0) {
                    danoDoAlvo = Math.max(0, Math.floor(danoDoAlvo * _bpNew / _bpOld));
                }
            }
        } catch (_) {}
        // ExplorerImmuneEvent (canonico PMDC): o golpe nao causa dano na equipe do jogador.
        // A marca e criada pelo handler em beforeHits (ctx descartavel) e consumida aqui.
        let imuneExplorador = false;
        if (t && t._imunidadeExplorador) {
            const marca = t._imunidadeExplorador;
            if (Number(marca.skillId) === Number(idPendenteSkill)
                && Number(marca.strikeIndex) === (Number(pend._strikeIndex) || 0)) {
                imuneExplorador = true;
            }
            delete t._imunidadeExplorador;
        }
        let acertou = !antesDosHitsCancelado;
        if (acertoForcado && !antesDosHitsCancelado) acertou = true;
        try {
            if (!acertoForcado && Number(idPendenteSkill) !== 0 && t !== this && fichaPendente && window.skillLogicEngine && typeof window.skillLogicEngine.calcularPrecisaoEfetiva === 'function') {
                acertou = (Math.random() * 100) < window.skillLogicEngine.calcularPrecisaoEfetiva(this, t, fichaPendente);
            }
        } catch (_) {}
        if (!acertou) {
            window.hud?.enviarMensagemLog(`<b>${String(this.nome || '').toUpperCase()}</b> errou!`);
            // Texto flutuante sobre o alvo da skill que errou (mesmo sistema dos
            // numeros de dano/cura), para o erro ficar visivel no campo de batalha.
            if (t) {
                try { if (typeof _spawnNumeroFlutuante === 'function') _spawnNumeroFlutuante(t, 'Miss', '#FFFFFF'); } catch (_) {}
            }
            if (typeof t.registrarErro === 'function') try { t.registrarErro(); } catch (_) {}
            // wary_fighter recua um passo quando o golpe erra.
            if (typeof window !== 'undefined' && window.iqSkillsHooks && typeof window.iqSkillsHooks.aplicar === 'function') {
                try { window.iqSkillsHooks.aplicar('erroAtaque', this, { ator: this, alvo: t }); } catch (_) {}
            }
        }

        // Descongelamento de gelo por FOGO (ThawEvent): apenas no acerto
        if (acertou && window.statusEngine && elementoSkill) {
            try { window.statusEngine.verificarDescongelamento(t, elementoSkill); } catch (_) {}
        }

        // Ataque Endure (False Swipe / Hold Back): dano nunca mata o alvo
        const alvoVivoAntesDoGolpe = acertou && Boolean(t && !t.estaMorrendo);
        let danoEndure = imuneExplorador ? 0 : danoDoAlvo;
        if (alvoVivoAntesDoGolpe && danoEndure > 0 && window.CONTEXT_STATES && window.CONTEXT_STATES[Number(idPendenteSkill)] && window.CONTEXT_STATES[Number(idPendenteSkill)].attackEndure && typeof t.hpAtual === 'number') {
            const endureMax = Math.max(0, t.hpAtual - 1);
            if (danoEndure > endureMax) danoEndure = endureMax;
        }

        // Pipeline FX de hit: TileFX/HitFX só após confirmação de acerto.
        // LIMITACAO: HitCharAction e ExplodeFX ainda não estão em uma timeline única canônica.
        if (acertou && t && !t.estaMorrendo && Number.isFinite(Number(idPendenteSkill)) && window.effectManager) {
            const hitFxOpcoes = (item && item._explosaoDisparada) ? { semLag: true } : undefined;
            if (typeof window.effectManager.playSkillTileFx === 'function') {
                try { window.effectManager.playSkillTileFx(Number(idPendenteSkill), [t], this, hitFxOpcoes); } catch (_) {}
            }
            if (typeof window.effectManager.playSkillHitFx === 'function') {
                try { window.effectManager.playSkillHitFx(Number(idPendenteSkill), [t], this, hitFxOpcoes); } catch (_) {}
            }
        }
        // Aplica o dano (pontua????o real)
        const contatoSkill = (typeof window !== 'undefined' && window.abilities && typeof window.abilities.skillHasState === 'function' && fichaPendente)
            ? window.abilities.skillHasState(fichaPendente, 'ContactState')
            : false;
        const contatoFisico = acertou && (contatoSkill || (fichaPendente && Number(fichaPendente.category) === 1));
        if (alvoVivoAntesDoGolpe && typeof t.receberDano === 'function' && danoEndure > 0) {
            try {
                t.receberDano(danoEndure, {
                    atacante: this,
                    contact: contatoFisico,
                    dadosGolpe: fichaPendente || null,
                    tipoAtaquePt: elementoSkill || null,
                    critico: !!(typeof window !== 'undefined' && window.ultimoCriticoCombate),
                    hitCharAction: fichaPendente ? fichaPendente.hitCharAction : null
                });
            } catch (_) {}
            // acumula o dano realmente causado (canonico AfterBeingHits -> HPDrainEvent etc.)
            pend._danosTotais = (Number(pend._danosTotais) || 0) + danoEndure;
        }
        if (acertou && multiStrike && alvoVivoAntesDoGolpe) {
            pend._acertos = (Number(pend._acertos) || 0) + 1;
        }
        // HitPostEvent (PMDC): AttackHitTotal conta cada hit conectado, mesmo com 0 dano.
        if (acertou) {
            pend._acertosTotais = (Number(pend._acertosTotais) || 0) + 1;
        }

        // Fase 5: OnHits canonico (afeta apenas quem foi acertado)
        if (acertou) {
            try {
                if (window.battleEventDispatcher && typeof window.battleEventDispatcher.despacharFase === 'function') {
                    const _ctxOH = window.battleEventDispatcher.criarContexto({
                        atacante: this, alvo: t, alvos: [t], ficha: fichaPendente,
                        skillId: Number(idPendenteSkill), strikeIndex: Number(pend._strikeIndex) || 0, strikes,
                        dano: danoEndure, danosPorAlvo: Array.isArray(pend.danosPorAlvo) ? pend.danosPorAlvo : [danoEndure],
                        danoTotal: Number(pend._danosTotais) || 0,
                        acertos: Number(pend._acertosTotais) || 0,
                        contato: !!contatoFisico,
                        tipoAtaque: elementoSkill || null,
                        categoriaAtaque: Number(fichaPendente && fichaPendente.category) || 0,
                        fase: 'onHits'
                    });
                    window.battleEventDispatcher.despacharFase(window.battleEventDispatcher.FASES.ON_HITS, _ctxOH);
                    // AfterHittings dos helds (ex.: HitCounterEvent do sticky barb).
                    if (window.HeldSystem && typeof window.HeldSystem.afterHit === 'function') {
                        window.HeldSystem.afterHit(_ctxOH);
                    }
                    // AfterHittings de habilidades (Poison Touch, Stench, Frisk, Magician)
                    if (window.abilities && typeof window.abilities.onMoveUsed === 'function') {
                        window.abilities.onMoveUsed(this, fichaPendente || {}, t, { contact: !!contatoFisico });
                    }
                }
            } catch (_) {}
        }
        // Fase: elementEffects canonico (apos onHits, por strike/alvo) - do dump
        if (acertou) {
            try {
                if (window.battleEventDispatcher && typeof window.battleEventDispatcher.despacharFase === 'function') {
                    const _ctxEE = window.battleEventDispatcher.criarContexto({
                        atacante: this, alvo: t, alvos: [t], ficha: fichaPendente,
                        skillId: Number(idPendenteSkill), strikeIndex: Number(pend._strikeIndex) || 0, strikes,
                        dano: danoEndure, danosPorAlvo: Array.isArray(pend.danosPorAlvo) ? pend.danosPorAlvo : [danoEndure],
                        danoTotal: Number(pend._danosTotais) || 0,
                        acertos: Number(pend._acertosTotais) || 0,
                        fase: 'elementEffects'
                    });
                    window.battleEventDispatcher.despacharFase(window.battleEventDispatcher.FASES.ELEMENT_EFFECTS, _ctxEE);
                }
            } catch (_) {}
        }
        // Efeito processual por alvo (Process=1)
        const procAlvo = fichaPendente && fichaPendente.actionProcess ? String(fichaPendente.actionProcess) : null;
        if (t && procAlvo === '1' && window.effectManager && typeof window.effectManager.playEffect === 'function') {
            try { window.effectManager.playEffect('Gust', { x: (t.pixelX || 0) + 12, y: (t.pixelY || 0) + 12, dir: 2, delay: 0 }); } catch (_) {}
        }

        // Evita contar prote????o quando alvo est?? em estado de Protect (self-block da fase 3a)
        const bloqueioT = (t && !t.estaMorrendo && window.statusEngine && typeof window.statusEngine.estandoProtegido === 'function')
            ? window.statusEngine.estandoProtegido(t)
            : null;
        if (acertou && t && !t.estaMorrendo && bloqueioT !== 'blocksStatus' && bloqueioT !== 'blocksAll') {
            if (window.skillEffects && Number.isFinite(Number(idPendenteSkill))) {
                try {
                    // O dispatcher ja despachou o OnHits canônico deste alvo acima: os
                    // eventos com handler dedicado nao sao reaplicados pelo skillEffects.
                    const efetivos = window.skillEffects.aplicarEm(this, t, Number(idPendenteSkill), danoDoAlvo, { dispatcherCobriu: true }) || [];
                    for (const a of efetivos) {
                        if (a && !a.estaMorrendo) a.emoticonBumpUntil = Date.now() + 1600;
                    }
                } catch (_) {}
            } else if (window.statusEngine && statusExtra) {
                try { window.statusEngine.rolarStatusEmHit(this, t, statusExtra, fichaPendente); } catch (_) {}
                if (t && !t.estaMorrendo) t.emoticonBumpUntil = Date.now() + 1600;
            }
        }

        // Fuma??a do estalo p??s-strike: aplica daqui em diante apenas nos strikes > 1 (pois ThrowAction toca no landing)
        const ehThrowActionMulti = tipoHitboxPendente === 'ThrowAction' && strikes > 1;
        if (t && Number.isFinite(Number(idPendenteSkill)) && window.effectManager
            && tipoHitboxPendente !== 'ThrowAction'
            && Number(item && item.strike || 1) === 1
            && !(item && item._explosaoDisparada)
            && typeof window.effectManager.playSkillExplosao === 'function') {
            try { window.effectManager.playSkillExplosao(Number(idPendenteSkill), t, this); } catch (_) {}
        }

        // avan??o de fila: marca o item como resolvido; o indice e recalculado no
        // _processarPassoAction (fila concorrente, ordem de resolucao pode variar)
        if (item) item._resolvido = true;
        pend._faseStrike = null;
        pend._filaEspera = 0;

        // se algum alvo morreu neste strike, remova os strikes dele da fila (cancela strikes dele)
        if (multiStrike && t && t.estaMorrendo) {
            pend._fila = (pend._fila || []).filter(it => it.alvo && !it.alvo.estaMorrendo);
        }
    }

    _aplicarDanoAction() {
        const pend = this.action;
        if (!pend || pend.aplicado) return;
        if (!pend._filaIniciada) {
            this._iniciarFilaAction();
        }
        // s?? processa um strike por chamada (time-step chamado por atualizarEAnimar)
        this._processarPassoAction();
    }

    _finalizarAction() {
        const pend = this.action;
        if (!pend) return;
        // Fase 5: AfterActions canonico (apos o ultimo strike resolvido)
        try {
            if (window.battleEventDispatcher && typeof window.battleEventDispatcher.despacharFase === 'function') {
                const _fichaAA = (pend && pend.ficha) ? pend.ficha
                    : ((typeof window !== 'undefined' && window.skillDataBank) ? window.skillDataBank.obterFichaTecnica(Number(pend.idSkill) || 0) : null);
                const _ctxAA = window.battleEventDispatcher.criarContexto({
                    atacante: this, alvo: null, alvos: Array.isArray(pend.alvos) ? pend.alvos : [], ficha: _fichaAA,
                    skillId: Number(pend.idSkill) || 0, strikes: Number(pend.strikes) || 1,
                    dano: Number(pend._danosTotais) || 0, danosPorAlvo: Array.isArray(pend.danosPorAlvo) ? pend.danosPorAlvo : [],
                    danoTotal: Number(pend._danosTotais) || 0,
                    acertos: Number(pend._acertosTotais) || 0,
                    tipoAtaque: (_fichaAA && _fichaAA.element) || null,
                    categoriaAtaque: Number(_fichaAA && _fichaAA.category) || 0,
                    fase: 'afterActions'
                });
                window.battleEventDispatcher.despacharFase(window.battleEventDispatcher.FASES.AFTER_ACTIONS, _ctxAA);
                // AfterActions dos helds (shell bell, life orb, orbs, sticky barb).
                if (window.HeldSystem && typeof window.HeldSystem.afterAction === 'function') {
                    window.HeldSystem.afterAction(_ctxAA);
                }
                // AfterActions de habilidades (Drought, Drizzle, Sand Stream, Snow Warning, *_Surge, Healer, Solar Power, etc.)
                if (window.abilities && typeof window.abilities.afterAction === 'function') {
                    window.abilities.afterAction(this, _fichaAA || {}, { alvos: pend.alvos, danoTotal: pend._danosTotais });
                }
            }
        } catch (_) {}
        if (typeof window !== 'undefined' && window.skillEffects && Number(pend.idSkill) && typeof window.skillEffects.executarEfeitosFinaisAtaque === 'function') {
            try { window.skillEffects.executarEfeitosFinaisAtaque(this, Number(pend.idSkill)); } catch (_) {}
        }
        // PMDO AfterActions -> PoisonEvent/PoisonSingleEvent: marca a queima (burn só fere quem atacou)
        // e aplica o veneno/tóxico de quem atacou (AttackedThisTurnState)
        if (window.statusEngine && typeof window.statusEngine.registrarAgressao === 'function') {
            try { window.statusEngine.registrarAgressao(this); } catch (_) {}
        }
        // FollowUpEvent (canonico PMDC): Retaliate/Pledges revidam quando um inimigo
        // no raio acerta um golpe com dano. A propria acao de follow-up nao reencadeia.
        const ehAcaoFollowUp = this._proximaAcaoEhFollowUp === true;
        if (ehAcaoFollowUp) this._proximaAcaoEhFollowUp = false;
        if (!ehAcaoFollowUp && window.statusEngine && typeof window.statusEngine.dispararFollowUps === 'function') {
            try { window.statusEngine.dispararFollowUps(this, Array.isArray(pend.alvos) ? pend.alvos : [], pend._danosTotais); } catch (_) {}
        }
        // HP do caster -> 1 etc. (executado por _finalizarAction original)
        pend.aplicado = true;
        this.travadoNoAtaque = false;
        this.action = null;
        // N�o marcar a pose de ataque como conclu�da: a transi��o natural de
        // _avancarAnimacao devolve para Walk/Idle quando os frames da pose de ataque terminam.
        const __poseDeAtaque = this.acaoAtual === 'Attack' || this.acaoAtual === 'Shoot' || this.acaoAtual === 'Strike' || this.acaoAtual === 'Rotate' || this.acaoAtual === 'Charge' || this.acaoAtual === 'Hop' || this.acaoAtual === 'Swing';
        if (!__poseDeAtaque) this.animacaoConcluida = true;
        if (Array.isArray(pend.alvos)) {
            const ate = Date.now() + 1600;
            for (const a of pend.alvos) {
                if (a && !a.estaMorrendo) a.emoticonBumpUntil = ate;
            }
        }
        // S� devolve para Idle imediatamente se a pose de ataque j� terminou;
        // se ainda estiver tocando, _avancarAnimacao conclui a transi��o no fim dos frames.
        const poseDeAtaque = this.acaoAtual === 'Attack' || this.acaoAtual === 'Shoot' || this.acaoAtual === 'Strike' || this.acaoAtual === 'Rotate' || this.acaoAtual === 'Charge' || this.acaoAtual === 'Hop' || this.acaoAtual === 'Swing';
        if (poseDeAtaque && this.animacaoConcluida) {
            this.definirAnimacao(this.estaAndando || this.movendo ? 'Walk' : 'Idle', { loop: true });
        }
    }

    dispararAtaque(alvo, dano, tipoAnimacao, idSkill) {
        // Compatibilidade com a API antiga do ataque (incluindo chamada direta do player/turnos)
        const id = Number(idSkill);
        // SFX simples (se houver handler de ??udio)
        if (typeof window !== 'undefined' && window.audio && typeof window.audio.tocarSFX === 'function') {
            try { window.audio.tocarSFX('DUN_Attack'); } catch (_) {}
        }
        // VFX de uma skill
        if (id && typeof window !== 'undefined' && window.effectManager && typeof window.effectManager.playSkillVfx === 'function') {
            try { window.effectManager.playSkillVfx(id, this, alvo || null, {}); } catch (_) {}
        }
        // Pose de ataque
        if (tipoAnimacao != null) {
            try { this.definirAnimacaoParaGolpe(tipoAnimacao, {}); } catch (_) {}
        }
        // Cria a CombatAction canonica (CharAction.cs): ataque basico = AttackAction
        const damageValue = Number(dano) || 0;
        const fichaBasic = (typeof window !== 'undefined' && window.skillDataBank && typeof window.skillDataBank.obterFichaTecnica === 'function')
            ? (window.skillDataBank.obterFichaTecnica(Number.isFinite(id) && id >= 0 ? id : 0) || { hitboxType: 'AttackAction', nome: 'Attack', element: 'normal', category: 1, range: 1, strikes: 1, targetAlignments: 4, hitRate: 100 })
            : { hitboxType: 'AttackAction', nome: 'Attack', element: 'normal', category: 1, range: 1, strikes: 1, targetAlignments: 4, hitRate: 100 };
        this.action = (typeof window !== 'undefined' && window.criarCombatAction)
            ? window.criarCombatAction(fichaBasic, Number.isFinite(id) && id >= 0 ? id : 0)
            : null;
        if (this.action) {
            this.action.alvo = alvo || null;
            this.action.alvos = alvo ? [alvo] : [];
            this.action.dano = damageValue;
            this.action.danosPorAlvo = [damageValue];
            this.action.atrasoPorAlvo = [0];
            this.action.atrasoDanoTicks = id === 449 ? 120 : 0;
            this.action.strikes = 1;
        }
        this.travadoNoAtaque = true;
        this.animacaoConcluida = false;

        if (alvo && damageValue > 0 && typeof alvo.receberDano === 'function') {
            this._iniciarFilaAction();
        }
    }

    dispararVfxDeStrike(idSkill, alvo) {
        // Compatibilidade legacy ??? o VFX de strikes pode ser disparado pelo SkillLogic
        // (na fase A/B) ??? se existir o efeito, ele j?? dispara ele sozinho.
    }

    reaplicarPoseDeStrike(strikeIndex, totalStrikes) {
        if (this.acaoAtual === 'Hurt') return;
        try { this.definirAnimacao('Attack', { loop: false }); } catch (_) {}
    }

    // Atualiza o estado da entidade a cada tick (movimento, anima????o, ataque pendente...)
    // Morte do ator de campo (nao-lider): replica CharAnimDefeated (RogueEssence,
    // CharAnimation.cs): pose Hurt travada no frame 0 (o FrameMethod padrao da
    // classe e zeroFrame), tremor de 1px na direcao oposta a cada 10 ticks,
    // opacidade 128 (metade) apos 1/4 do AnimTime e remocao do mundo no fim.
    // AnimTime e proprio da acao (nao depende do TotalTime do sprite).
    _atualizarMorte() {
        const a = this.currentAction;
        // Frame 0 travado (canonico: CharAnimDefeated nao sobrescreve FrameMethod -> zeroFrame)
        if (a) this.coluna = 0;
        if (this._deathTicks == null) this._deathTicks = 0;
        this._deathTicks += 1;
        this.animacaoConcluida = true; // nada mais interfere na pose durante a morte
        const t = this._deathTicks;
        const total = this._deathTotal || 40;
        const v = (typeof this.vetorDoOlhar === 'function') ? this.vetorDoOlhar() : { dx: 0, dy: 1 };
        const tremendo = Math.floor(t / 10) % 2 === 0;
        this._deathShakeX = tremendo ? -Math.sign(v.dx || 0) : 0;
        this._deathShakeY = tremendo ? -Math.sign(v.dy || 0) : 0;
        this.opacidadeVisual = (t > total / 4) ? 128 / 255 : 1;
        if (t >= total) {
            this._deathShakeX = 0;
            this._deathShakeY = 0;
            this.opacidadeVisual = 0;
            if (!this._removidoDoMundo) {
                this._removidoDoMundo = true;
                const LI = (typeof window !== 'undefined') ? window.listaInimigos : null;
                const LA = (typeof window !== 'undefined') ? window.listaAliados : null;
                let eraAliado = LA ? LA.indexOf(this) >= 0 : false;
                let i = LI ? LI.indexOf(this) : -1; if (i >= 0) LI.splice(i, 1);
                i = LA ? LA.indexOf(this) : -1; if (i >= 0) LA.splice(i, 1);
                if (typeof window !== 'undefined') {
                    try {
                        if (window.alvoMiraAtual === this) {
                            window.alvoMiraAtual = null;
                            if (window.engineControles) window.engineControles.indiceAlvoMira = null;
                        }
                    } catch (_) {}
                }
                if (eraAliado && typeof window !== 'undefined') {
                    // Hook Reviver Seed canônica (AutoReviveEvent AskToUse na morte).
                    if (!this._reviverTentado) {
                        this._reviverTentado = true;
                        let rRev = null;
                        try {
                            const mgr = window.itensChaoManager;
                            if (mgr && typeof mgr.tentarAutoReviverAliado === 'function') {
                                rRev = mgr.tentarAutoReviverAliado(this, {});
                            }
                        } catch (_) {}
                        if (rRev && typeof rRev.then === 'function') {
                            this._aguardandoReviverPrompt = true;
                            rRev.then(res => {
                                this._aguardandoReviverPrompt = false;
                                if (!res || !res.revived) {
                                    // tentarAutoReviverAliado já marcou caído quando recusou/sem seed.
                                }
                            }).catch(() => { this._aguardandoReviverPrompt = false; this.caidoNaDungeon = true; });
                            return;
                        }
                        if (rRev && rRev.revived) return;
                        // se não reviveu, tentarAutoReviverAliado já marcou caído; garantir estado mínimo
                        if (!this.caidoNaDungeon) {
                            this.caidoNaDungeon = true;
                            this.dead = true;
                            this.estaMorrendo = false;
                        }
                    }
                    this._deathShakeX = 0;
                    this._deathShakeY = 0;
                    this.opacidadeVisual = 0;
                    try {
                        if (!Array.isArray(window.baseAliados)) window.baseAliados = [];
                        const jaNaBase = window.baseAliados.indexOf(this) >= 0;
                        if (!jaNaBase) window.baseAliados.unshift(this);
                    } catch (_) {}
                    try {
                        if (window.hud && typeof window.hud.enviarMensagemLog === 'function') {
                            window.hud.enviarMensagemLog(` <b>${this.nome}</b> caiu em batalha e ficou salvo no roster.`);
                        }
                    } catch (_) {}
                    try {
                        const vivos = Array.isArray(window.listaAliados)
                            ? window.listaAliados.filter(a => a && !a.estaMorrendo && !a.dead && !a.caidoNaDungeon)
                            : [];
                        if (typeof window.indiceAliadoTaticaSelecionado === 'number' && window.indiceAliadoTaticaSelecionado >= vivos.length) {
                            window.indiceAliadoTaticaSelecionado = Math.max(0, vivos.length - 1);
                        }
                        for (const a of vivos) {
                            if (a && a.ultimoAlvoIA === this) a.ultimoAlvoIA = null;
                        }
                    } catch (_) {}
                }
            }
        }
    }

    atualizarEAnimar() {
        if (this.estaMorrendo || this.dead) {
            if (typeof window === 'undefined' || this !== window.player) this._atualizarMorte();
            return;
        }
        // A. Aplicar a carga oculta pendente (pendenteOcultoCharge)
        // flying e bouncing: sobem visivelmente antes de ficarem ocultos (canonico: DrawEffect=4 no status)
        if (this.pendenteOcultoCharge && typeof window !== 'undefined' && window.statusEngine && typeof window.statusEngine.temStatus === 'function') {
            const _statusAereo = String(this.pendenteOcultoCharge);
            const _ehSubidaAerea = _statusAereo === 'flying' || _statusAereo === 'bouncing';
            if (_ehSubidaAerea && !(this._subidaChargeVelocidade > 0) && this.alturaVoo < 900) {
                this.iniciarSubidaCharge(900, 48);
            } else if (!_ehSubidaAerea || (this._subidaChargeVelocidade <= 0 && this.alturaVoo >= 900)) {
                if (!window.statusEngine.temStatus(this, this.pendenteOcultoCharge)) {
                    try { window.statusEngine.aplicarStatus(this, this.pendenteOcultoCharge, { silencioso: true }); } catch (_) {}
                }
                this.pendenteOcultoCharge = null;
            }
        }
        // 1. Movimento e descida (Sky Drop)
        this._atualizarMovimento();
        this._atualizarSubidaCharge();
        this._atualizarDescentePraAtaque();
        if (this.alturaVoo >= 900 && !(this._subidaChargeVelocidade > 0) && !(this.tipoAtaqueDescente > 0)) {
            const ocultoVoo = !!(typeof window !== 'undefined' && window.statusEngine && window.statusEngine.temStatus && window.statusEngine.temStatus(this, 'flying'));
            if (!ocultoVoo && !this.pendenteOcultoCharge) this.iniciarDescentePraAtaque(900, 24, 'Attack');
        }
        // 2. Avanco de frames da animacao PRIMEIRO (canonico: os hitboxes so sao liberados em ActionPassed)
        this._avancarAnimacao();
        // 3. CombatAction canonico: espera ActionPassed para resolver os strikes
        if (this.action && !this.action.aplicado) {
            if (Number(this.action.atrasoDanoTicks) > 0 && !Number.isFinite(this.action._atrasoRestante)) {
                this.action._atrasoRestante = this.action.atrasoDanoTicks;
            }
            if (this.ActionPassed()) {
                this._aplicarDanoAction();
            }
        } else {
            // se ja terminou, libera a trava de ataque
            if (!this.movendo && !this.estaAndando) {
                this.travadoNoAtaque = false;
                if (this.acaoAtual === 'Attack' && this.animacaoConcluida) this.definirAnimacao(this.estaAndando || this.movendo ? 'Walk' : 'Idle', { loop: true });
            }
        }
        // (Atualizacao unica da animacao ja foi feita acima: passo 2.)
        // 3.5 Virada enfileirada (canonico: espera a animacao terminar)
        this._processarViradaPendente();
        // 4. Fallback para finalizar pendente se a anima????o acabou
        if (this.animacaoConcluida && this.action && !this.action.aplicado) {
            const pend = this.action;
            if (Array.isArray(pend._fila) && Number(pend._filaIndex) >= pend._fila.length) {
                this._finalizarAction();
            }
        }
    }
 }

class InimigoSelvagem extends Personagem {
    constructor(x, y, nome, xmlConfigFunc, tatica, nivel, specifiedSkills, intrinsic, spawnFeatures, itemSpawn) {
        super(x, y, nome, xmlConfigFunc);
        this.ehInimigo = true;
        const nivelArg = Number(nivel);
        if (Number.isFinite(nivelArg) && nivelArg > 0) {
            this.nivel = Math.max(1, Math.trunc(nivelArg));
        } else {
            const andar = (typeof window !== 'undefined' && Number.isFinite(Number(window.andarAtual))) ? Number(window.andarAtual) : 1;
            this.nivel = Math.max(1, Math.trunc(2 + andar));
        }
        // Stats reais por especie/nivel (canonico MonsterFormData.cs), como no Player.
        // Antes o inimigo era fixo em HP 20 / atk e def 10, descolado da especie.
        const statsSpawn = (typeof window !== "undefined" && window.speciesData)
            ? window.speciesData.statsDeEspecie(nome, this.nivel)
            : null;
        this.vidaMaximaBase = statsSpawn ? statsSpawn.hp : 20;
        this.vidaMaximaExtra = 0;
        this.atkFisicoUsuario = statsSpawn ? statsSpawn.atk : 10;
        this.velocidade = statsSpawn ? (Number(statsSpawn.speed)||10) : 10;
        this.atkMagicoUsuario = statsSpawn ? statsSpawn.matk : 10;
        this.defFisicaAlvo = statsSpawn ? statsSpawn.def : 10;
        this.defMagicaAlvo = statsSpawn ? statsSpawn.mdef : 10;
        this.expYield = (statsSpawn && statsSpawn.baseExpYield) ? statsSpawn.baseExpYield : 10;
        this.expRecompensa = this.expYield;
        this.expAtual = 0;
        this.expProximoNivel = this.calcularExpNecessariaAliado(this.nivel);
        this.learnedSkillIds = [];
        this.equipadas = [null, null, null, null];
        this.skillCharges = {};
 this.skillInstances = {}; // Fase 1: { [skillId]: { enabled, sealed, charges } }
        // Skills especificas do spawn (data/zone_spawns.json, campo "SpecifiedSkills" do PMDO)
        // quando definido, o monstro nasce SO com essas skills, ignorando o learnset de nivel.
        this.specifiedSkills = Array.isArray(specifiedSkills) && specifiedSkills.length
            ? specifiedSkills.map(Number).filter(n => Number.isFinite(n) && n >= 0)
            : null;
        // Intrinsic canonica (Gen 1-9): usa a explicita do spawn ou a primaria (i1) da especie no PMDO.
        const intrSpawn = (typeof intrinsic === 'string' && intrinsic.trim()) ? intrinsic.trim().toLowerCase() : null;
        this.intrinsic = intrSpawn || (typeof window !== 'undefined' && window.abilities && typeof window.abilities.speciesIntrinsics === 'function'
            ? (window.abilities.speciesIntrinsics(this.nome)?.i1 || null)
            : null);
        // SpawnFeatures do PMDO (MobSpawnWeak, MobSpawnMovesOff, MobSpawnItem, etc.)
        // - MobSpawnWeak: nasce com Fullness 35 e PP PELA METADE (teto). O sistema de fome
        //   de NPC nao existe no POMD IDLE, entao guardamos apenas fullness de referencia;
        //   o corte de PP e aplicado por _aplicarSpawnFeatures apos aprender as skills.
        this.spawnFeatures = Array.isArray(spawnFeatures) && spawnFeatures.length
            ? spawnFeatures.map(String)
            : [];
        this.fullness = this.spawnFeatures.includes('MobSpawnWeak') ? 35 : null;
        // MobSpawnUnrecruitable (canônico PMDO): impede recrutamento por Apricorn.
        this.unrecruitable = this.spawnFeatures.includes('MobSpawnUnrecruitable');
        // NPC com tatica que inclui FindItemPlan (item_finder) pega/equipa o item do chao ao pisar
        this.podePegarItens = (typeof tatica === 'string' && ['item_finder'].includes(String(tatica).toLowerCase()));
        // MobSpawnItem canonico (dump): o monstro nasce com um item sorteado,
        // pesado pela taxa "Rate" de cada entrada. Guardamos o item equipado em
        // this.equipadoItem (ID do POMD IDLE; os ids do dump coincidem). Ao morrer,
        // o NPC dropa o item no SQM (ver morrer()).
        this.equipadoItem = null;
        if (Array.isArray(itemSpawn) && itemSpawn.length) {
            let total = 0;
            for (const it of itemSpawn) { const r = Number(it && it.rate); total += (Number.isFinite(r) && r > 0) ? r : 0; }
            let sorteio = Math.random() * total;
            for (const it of itemSpawn) {
                const r = Number(it && it.rate) || 0;
                if (r <= 0) continue;
                sorteio -= r;
                if (sorteio <= 0 && it.id) { this.equipadoItem = String(it.id); break; }
            }
            if (!this.equipadoItem && itemSpawn.length) this.equipadoItem = String(itemSpawn[0].id || '') || null;
        }
        // Marca de "foi alvo de um ataque" (PMDO: StatusIndex last_targeted_by).
        // Usada pelo WaitUntilAttackedPlan (weird_tree): sÃ³ revida apÃ³s ser atingido.
        this.foiAlvejado = false;
        // Garante âncora/flags de IA no spawn real do inimigo (base usa x,y do construtor).
        this._iaHomeGrid = { x: this.gridX, y: this.gridY };
        this._foiFeridoNesteTurno = false;
        this._foiFeridoUltimoTurno = false;
        this._ultimoSlotUsado = null;
        // TÃ¡tica de IA do spawn (data/zone_spawns.json, ex.: wander_dumb, turret).
        // Resolvida pelo registro canÃ´nico AITactic.obter; desconhecida -> padrao.
        this.taticaId = tatica ? String(tatica) : null;
        this.tatica = (typeof window !== 'undefined' && window.AITactic && typeof window.AITactic.obter === 'function')
            ? (window.AITactic.obter(this.taticaId) || null)
            : null;
        // Tipos elementais da especie (MONSTER_STATS: element1/element2 do dump)
        // - Ex.: Gyarados = water/flying; Venonat = bug/poison
        try {
            // Chaves canonicas (nidoran_m, mr_mime) usam underscore; aliases de sprite nao.
            const bruta = String(nome || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim().replace(/\s+/g, '').replace(/[^a-z0-9_]/g, '');
            const semUnderscore = bruta.replace(/_/g, '');
            const aliases = {
                nidoranhalo: 'nidoran_m', nidoran: 'nidoran_f',
                polywag: 'poliwag', dudodo: 'doduo',
                magnetron: 'magneton', mrmime: 'mr_mime'
            };
            const statsDb = (typeof window !== 'undefined' && window.MONSTER_STATS) ? window.MONSTER_STATS : null;
            const chave = (statsDb && statsDb[bruta]) ? bruta : (aliases[semUnderscore] || aliases[bruta] || semUnderscore);
            const stats = statsDb ? statsDb[chave] : null;
            if (stats) {
                const elems = [stats.element1, stats.element2]
                    .map(e => String(e || '').trim().toLowerCase())
                    .filter(e => e && e !== 'none')
                    .map(e => (typeof window.elementoSkillParaPt === 'function' ? window.elementoSkillParaPt(e) : e.toUpperCase()));
                if (elems.length) this.tiposElementais = elems;
            }
        } catch (_) {}
        // Moveset canonico (learnset do PMDO + PP + equipadas), como no Player
        this._construirLearnsetInicial();
        // SpawnFeatures do dump (ex.: MobSpawnWeak corta o PP pela metade)
        this._aplicarSpawnFeatures();
        this.hpAtual = this.obterVidaMaxima();
        this._sincronizarAliasesHp();
    }

    _sincronizarAliasesHp() {
        const max = this.obterVidaMaxima();
        const atual = this._hpAtualDe(this);
        this.hpMaximo = max;
        this.hp = atual;
        this.vidaMaxima = max;
    }

    toSaveDTO() {
        const dto = super.toSaveDTO();
        dto.expAtual = Number.isFinite(Number(this.expAtual)) ? Number(this.expAtual) : 0;
        dto.expProximoNivel = Number.isFinite(Number(this.expProximoNivel)) ? Number(this.expProximoNivel) : 1;
        dto.learnedSkillIds = Array.isArray(this.learnedSkillIds) ? this.learnedSkillIds.slice() : [];
        dto.equipadas = Array.isArray(this.equipadas) ? this.equipadas.slice() : [null, null, null, null];
        dto.skillCharges = { ...(this.skillCharges || {}) };
        dto.skillInstances = { ...(this.skillInstances || {}) };
        dto.specifiedSkills = Array.isArray(this.specifiedSkills) ? this.specifiedSkills.slice() : null;
        dto.intrinsic = this.intrinsic || null;
        dto.spawnFeatures = Array.isArray(this.spawnFeatures) ? this.spawnFeatures.slice() : [];
        dto.itemSpawn = null;
        dto.equipadoItem = (window.HeldSystem && typeof window.HeldSystem.toSaveDTO === "function")
            ? window.HeldSystem.toSaveDTO(this) : (this.equipadoItem || null);
        dto.fullness = Number.isFinite(Number(this.fullness)) ? Number(this.fullness) : null;
        dto.unrecruitable = !!this.unrecruitable;
        dto.podePegarItens = !!this.podePegarItens;
        dto.taticaId = this.taticaId || null;
        dto.ehAliado = !!this.ehAliado;
        dto.aliado = !!this.aliado;
        dto.ehInimigo = false;
        return dto;
    }

    aplicarSaveDTO(dto) {
        super.aplicarSaveDTO(dto);
        if (!dto || typeof dto !== "object") return;
        if (Array.isArray(dto.learnedSkillIds)) this.learnedSkillIds = dto.learnedSkillIds.map(Number).filter(n => Number.isFinite(n) && n >= 0);
        if (Array.isArray(dto.equipadas)) this.equipadas = [0, 1, 2, 3].map(i => (dto.equipadas[i] == null ? null : Number(dto.equipadas[i])));
        if (dto.skillCharges && typeof dto.skillCharges === "object") this.skillCharges = { ...dto.skillCharges };
        if (dto.skillInstances && typeof dto.skillInstances === "object") this.skillInstances = { ...dto.skillInstances };
        this.specifiedSkills = Array.isArray(dto.specifiedSkills) ? dto.specifiedSkills.slice() : null;
        this.intrinsic = typeof dto.intrinsic === "string" ? (dto.intrinsic || null) : this.intrinsic;
        this.spawnFeatures = Array.isArray(dto.spawnFeatures) ? dto.spawnFeatures.slice() : [];
        if (dto.equipadoItem !== undefined && window.HeldSystem && typeof window.HeldSystem.applySaveDTO === "function") {
            window.HeldSystem.applySaveDTO(this, dto.equipadoItem);
        } else {
            this.equipadoItem = normalizarHeldSemSistema(dto.equipadoItem);
        }
        this.fullness = Number.isFinite(Number(dto.fullness)) ? Number(dto.fullness) : null;
        this.unrecruitable = !!dto.unrecruitable;
        this.podePegarItens = !!dto.podePegarItens;
        this.taticaId = typeof dto.taticaId === "string" ? (dto.taticaId || null) : this.taticaId;
        if (this.taticaId && window.AITactic && typeof window.AITactic.obter === "function") {
            this.tatica = window.AITactic.obter(this.taticaId) || this.tatica;
        }
        this.ehAliado = !!dto.ehAliado;
        this.aliado = !!dto.aliado;
        this.ehInimigo = false;
        this._sincronizarAliasesHp();
    }

    get hp() { return this.hpAtual; }
    set hp(v) {
        const n = Math.max(0, Number(v) || 0);
        this.hpAtual = n;
        if (typeof window !== 'undefined' && this === window.player && typeof window.heroiHP === 'number') window.heroiHP = n;
    }
    get hpMaximo() { return this.obterVidaMaxima(); }
    set hpMaximo(v) {
        const n = Math.max(1, Number(v) || 1);
        // Compat: se código legado seta hpMaximo, ajusta vidaMaximaBase preservando extra.
        const extra = Math.trunc(Number(this.vidaMaximaExtra) || 0);
        this.vidaMaximaBase = Math.max(1, n - extra);
    }

    _aplicarSpawnFeatures() {
        const ss = window.skillSchema;
        const features = Array.isArray(this.spawnFeatures) ? this.spawnFeatures : [];

        // PMDO MobSpawnWeak (MobSpawnExtra.cs): SetSkillCharges(i, DivUp(BaseCharges, 2)) para CADA skill,
        // e Fullness = 35.
        if (features.includes('MobSpawnWeak')) {
            for (const rawId of Object.keys(this.skillCharges || {})) {
                const idNum = Number(rawId);
                const slot = ss && typeof ss.obterSlotSkill === 'function' ? ss.obterSlotSkill(this, idNum) : null;
                const atual = slot ? Number(slot.charges) : Number(this.skillCharges[rawId]);
                if (Number.isFinite(atual) && atual >= 0) {
                    const novo = Math.ceil(atual / 2); // DivUp (teto)
                    if (ss && typeof ss.definirSlotSkill === 'function') ss.definirSlotSkill(this, idNum, { charges: novo });
                    else { this.skillCharges[rawId] = novo; if (this.skillInstances && this.skillInstances[rawId]) this.skillInstances[rawId].charges = novo; }
                }
            }
        }

        // PMDO MobSpawnMovesOff (Data/Zone/*.json -> StartAt default 2):
        // desabilita (enabled = false) os golpes a partir do indice StartAt;
        // BossPlan destrava todos novamente quando HP * 2 < MaxHP.
        const cfgMovesOff = features.find(f => f === 'MobSpawnMovesOff' || (f && typeof f === 'object' && f.tipo === 'MobSpawnMovesOff'));
        if (cfgMovesOff) {
            const startAt = (typeof cfgMovesOff === 'object' && Number.isFinite(Number(cfgMovesOff.startAt ?? cfgMovesOff.StartAt)))
                ? Math.max(0, Number(cfgMovesOff.startAt ?? cfgMovesOff.StartAt) | 0)
                : 2;
            const listaSlots = Array.isArray(this.skillsEquipadas) && this.skillsEquipadas.length
                ? this.skillsEquipadas
                : (Array.isArray(this.equipadas) ? this.equipadas.map(id => (id != null ? { id: Number(id) } : null)).filter(Boolean) : []);
            for (let i = startAt; i < listaSlots.length; i++) {
                const slotObj = listaSlots[i];
                const idNum = Number(typeof slotObj === 'object' ? slotObj.id : slotObj);
                if (!Number.isFinite(idNum) || idNum <= 0) continue;
                if (slotObj && typeof slotObj === 'object') slotObj.enabled = false;
                if (ss && typeof ss.definirSlotSkill === 'function') {
                    ss.definirSlotSkill(this, idNum, { enabled: false });
                } else {
                    if (!this.skillInstances) this.skillInstances = {};
                    this.skillInstances[idNum] = Object.assign({}, this.skillInstances[idNum] || {}, { enabled: false });
                }
            }
        }
    }

    _chaveLearnset() {
        return String(this.nome || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");
    }

    _fichaSkill(id) {
        return (typeof window !== "undefined" && window.skillDataBank) ? window.skillDataBank.obterFichaTecnica(id) : null;
    }

    _nomeSkill(id) {
        const f = this._fichaSkill(id);
        return f ? (f.nomePt || f.nome || ("#" + id)) : ("#" + id);
    }

    _cargasMaxSkill(id) {
        const f = this._fichaSkill(id);
        return f ? (Number(f.charges != null ? f.charges : f.baseCharges) || 0) : 0;
    }

    // Fase 1: PP do inimigo e um limitador real (antes so valia para o lider).
    _skillTemPP(id, ficha) {
        const max = ficha ? (Number(ficha.charges != null ? ficha.charges : ficha.baseCharges) || 0) : this._cargasMaxSkill(id);
        if (max <= 0) return true;
        const ss = window.skillSchema;
        const slot = ss && typeof ss.obterSlotSkill === 'function' ? ss.obterSlotSkill(this, id) : null;
        const atual = slot ? slot.charges : (this.skillCharges ? this.skillCharges[id] : undefined);
        return atual === undefined ? true : Number(atual) > 0;
    }

    aprenderSkillsAteNivel(nivelAlvo, opcoes = {}) {
        const silencioso = !!opcoes.silencioso;
        const ganhas = [];
        const tabela = (typeof window !== "undefined" && window.SKILLS_LEARNSET) || {};
        const lista = tabela[this._chaveLearnset()] || [];
        for (const entrada of lista) {
            if (Number(entrada.level) > Number(nivelAlvo)) break; // learnset ordenado
            const id = Number(entrada.id);
            if (this.learnedSkillIds.includes(id)) continue;
            this.learnedSkillIds.push(id);
            const maxima = this._cargasMaxSkill(id);
            if (window.skillSchema && typeof window.skillSchema.definirSlotSkill === 'function') window.skillSchema.definirSlotSkill(this, id, { charges: maxima, maxCharges: maxima, enabled: true, sealed: false });
            else if (maxima > 0) { this.skillCharges[id] = maxima; if (!this.skillInstances) this.skillInstances = {}; this.skillInstances[id] = { ...(this.skillInstances[id]||{}), charges: maxima, maxCharges: maxima }; }
            const slotLivre = this.equipadas.findIndex(s => s === null || s === undefined);
            if (slotLivre !== -1) this.equipadas[slotLivre] = id;
            else { this.equipadas.shift(); this.equipadas.push(id); }
            ganhas.push({ ...entrada, id });
            if (!silencioso && window.hud && typeof window.hud.enviarMensagemLog === "function") {
                window.hud.enviarMensagemLog(` <b>${this.nome}</b> aprendeu <span style="color:#8af4ff"><b>${this._nomeSkill(id).toUpperCase()}</b></span>!`);
            }
        }
        return ganhas;
    }

    aprenderSkillsCustom(ids, opcoes = {}) {
        const silencioso = !!opcoes.silencioso;
        const ganhas = [];
        if (!Array.isArray(ids)) return ganhas;
        for (const raw of ids) {
            const id = Number(raw);
            if (!Number.isFinite(id) || id < 0) continue;
            if (this.learnedSkillIds.includes(id)) continue;
            this.learnedSkillIds.push(id);
            const maxima = this._cargasMaxSkill(id);
            if (window.skillSchema && typeof window.skillSchema.definirSlotSkill === 'function') window.skillSchema.definirSlotSkill(this, id, { charges: maxima, maxCharges: maxima, enabled: true, sealed: false });
            else if (maxima > 0) this.skillCharges[id] = maxima;
            const slotLivre = this.equipadas.findIndex(s => s === null || s === undefined);
            if (slotLivre !== -1) this.equipadas[slotLivre] = id;
            else { this.equipadas.shift(); this.equipadas.push(id); }
            ganhas.push({ id });
            if (!silencioso && window.hud && typeof window.hud.enviarMensagemLog === "function") {
                window.hud.enviarMensagemLog(` <b>${this.nome}</b> aprendeu <span style="color:#8af4ff"><b>${this._nomeSkill(id).toUpperCase()}</b></span>!`);
            }
        }
        return ganhas;
    }

    _construirLearnsetInicial() {
        // Log de spawn so no DevKit; reposicoes em massa nao devem poluir o HUD.
        const logSpawn = !!(typeof window !== "undefined" && (window.devMode || window.mostrarLogsSpawnInimigo));
        // SpecifiedSkills do spawn PMDO: o monstro nasce SO com essas skills
        // (ignora o learnset do nivel de config). Ex.: Spearow no tiny_tunnel
        // nasce apenas com Leer+Peck, nao com Growl (que ele tambem aprende
        // por nivel, mas o spawn nem passa por essa linha).
        if (this.specifiedSkills && this.specifiedSkills.length) {
            const ganhas = this.aprenderSkillsCustom(this.specifiedSkills, { silencioso: true });
            if (ganhas.length && logSpawn && window.hud && typeof window.hud.enviarMensagemLog === "function") {
                const nomes = ganhas.map(g => this._nomeSkill(g.id)).join(", ");
                window.hud.enviarMensagemLog(` <b>${String(this.nome || "").toUpperCase()}</b> conhece: ${nomes}`);
            }
            return;
        }
        const ganhas = this.aprenderSkillsAteNivel(this.nivel, { silencioso: true });
        if (ganhas.length && logSpawn && window.hud && typeof window.hud.enviarMensagemLog === "function") {
            const nomes = ganhas.map(g => this._nomeSkill(g.id)).join(", ");
            window.hud.enviarMensagemLog(` <b>${String(this.nome || "").toUpperCase()}</b> conhece: ${nomes}`);
        }
    }
    // Escolha de skill para combate (IA). Fase 7 do plano: usa a mesma camada
    // canonica do pokemonai (AIChoiceEngine.escolher), com o attackPattern e os
    // ranges da tatica do monstro (Data/AI/*.json), em vez do sorteio uniforme.
    // Fallback: sorteio entre as skills que alcancam o alvo (AttackPattern 2).
    _escolherSkillDeCombate(alvo) {
        const equipadasTodas = (this.equipadas || []).filter(e => e !== null && e !== undefined).map(Number);
        // Fase 1/3: usabilidade canonica unica (status/volateis + enabled/sealed/released + PP)
        const equipadas = equipadasTodas.filter(id => {
            if (typeof window !== 'undefined' && window.skillSchema && typeof window.skillSchema.podeUsarSkill === 'function') {
                const r = window.skillSchema.podeUsarSkill(this, id);
                return !!(r && r.pode !== false && r.ok !== false);
            }
            if (typeof window === 'undefined' || !window.statusEngine || typeof window.statusEngine.podeUsarSkill !== 'function') return true;
            const r = window.statusEngine.podeUsarSkill(this, id);
            return !(r && r.pode === false);
        });
        if (equipadas.length === 0) return 0;

        const tatica = this.tatica;
        const plano = (tatica && Array.isArray(tatica.planos))
            ? tatica.planos.find(p => p && p.attackPattern !== undefined) : null;
        const pattern = plano ? Number(plano.attackPattern) : 2;
        const ranges = {
            attackRange: plano ? (Number(plano.attackRange) || 0) : 0,
            statusRange: plano ? (Number(plano.statusRange) || 0) : 0,
            selfStatusRange: plano ? (Number(plano.selfStatusRange) || 0) : 0
        };
        const abandon = !!(plano && plano.abandonRangeOnHit && this.foiAlvejado);
        const distAlvo = alvo
            ? Math.max(Math.abs(alvo.gridX - this.gridX), Math.abs(alvo.gridY - this.gridY))
            : 1;

        // Gate canônico de range (PMDC AIPlan.cs): self-buff/status/ataque só considerados
        // quando o oponente mais próximo está dentro do range configurado, salvo AbandonRangeOnHit.
        const bloqueadoPorRangeTatica = (ficha) => {
            if (abandon || !ficha) return false;
            const align = Number(ficha.targetAlignments) || 4;
            const cat = (ficha.category && (ficha.category.code !== undefined ? ficha.category.code : ficha.category)) || 0;
            const miraFoe = (align & 4) !== 0;
            const aliadoOuSelf = !miraFoe;
            if (aliadoOuSelf) {
                if (ranges.selfStatusRange > 0 && distAlvo > ranges.selfStatusRange) return true;
                return false;
            }
            if (cat === 3) {
                if (ranges.statusRange > 0 && distAlvo > ranges.statusRange) return true;
                return false;
            }
            if (ranges.attackRange > 0 && distAlvo > ranges.attackRange) return true;
            return false;
        };

        if (typeof window !== 'undefined' && window.AIChoiceEngine
            && typeof window.AIChoiceEngine.escolher === 'function') {
            const escolha = window.AIChoiceEngine.escolher(pattern, this, alvo, ranges, abandon);
            if (escolha && escolha.skillId !== null && escolha.skillId !== undefined) return escolha.skillId;
        }

        // Fallback: prefere skills utilizáveis agora no alvo; respeita gates de range da tática.
        if (alvo && typeof window !== 'undefined' && window.AIChoiceEngine && typeof window.AIChoiceEngine.podeAtingirAgora === 'function') {
            const usaveisAgora = equipadas.filter(id => {
                const f = this._fichaSkill(id);
                if (!f || !this._skillTemPP(id, f)) return false;
                if (bloqueadoPorRangeTatica(f)) return false;
                try { return !!window.AIChoiceEngine.podeAtingirAgora(this, alvo, f, id); } catch (_) { return false; }
            });
            if (usaveisAgora.length > 0) return usaveisAgora[Math.floor(Math.random() * usaveisAgora.length)];
        }

        const comAlcance = equipadas.filter(id => {
            const f = this._fichaSkill(id);
            if (!f || !this._skillTemPP(id, f)) return false;
            if (bloqueadoPorRangeTatica(f)) return false;
            return Number(f.range) >= distAlvo;
        });
        const comPP = equipadas.filter(id => {
            const f = this._fichaSkill(id);
            if (!f || !this._skillTemPP(id, f)) return false;
            return !bloqueadoPorRangeTatica(f);
        });
        const pool = comAlcance.length > 0 ? comAlcance : (comPP.length > 0 ? comPP : equipadas.filter(id => this._skillTemPP(id, this._fichaSkill(id))));
        if (pool.length > 0) return pool[Math.floor(Math.random() * pool.length)];
        return 0;
    }

    calcularExpNecessariaAliado(lv) {
        const nivel = Math.max(1, Number(lv) || 1);
        if (typeof window !== "undefined" && window.speciesData) {
            if (window.speciesData.MAX_LEVEL && nivel >= window.speciesData.MAX_LEVEL) return Number.MAX_SAFE_INTEGER;
            const alvo = window.speciesData.expNecessariaEspecie(this.nome, nivel);
            if (alvo !== null && alvo !== undefined) return alvo;
        }
        return Math.floor(25 * nivel + Math.pow(nivel, 1.4));
    }

    restaurarCargas() {
        if (window.skillSchema && typeof window.skillSchema.restaurarTodasCargasSkill === 'function') {
            window.skillSchema.restaurarTodasCargasSkill(this, { ids: this.learnedSkillIds || [] });
            return;
        }
        for (const id of (this.learnedSkillIds || [])) {
            const maxima = this._cargasMaxSkill(id);
            if (maxima > 0) this.skillCharges[id] = maxima;
        }
    }

    ganharExp(quantidade) {
        const qtd = Math.max(0, Number(quantidade) || 0);
        if (qtd <= 0) return;
        if (this.ehInimigo && !this.ehAliado) return;
        this.expAtual = Math.max(0, Number(this.expAtual) || 0) + qtd;
        if (typeof window !== "undefined" && window.hud && typeof window.hud.enviarMensagemLog === "function") {
            window.hud.enviarMensagemLog(` <b>${this.nome}</b> ganhou <span style="color:#00ffcc">${qtd} EXP</span>.`);
        }
        while (this.expAtual >= this.expProximoNivel) {
            if (this.expProximoNivel === Number.MAX_SAFE_INTEGER) break;
            this.expAtual -= this.expProximoNivel;
            this.subirNivelAliado();
        }
        // Canonico: EXP por abater inimigo nao recarrega PP.
        // Skills aprendidas no level up ja entram com cargas cheias.
        // Ganhar EXP no meio do andar NAO grava checkpoint. O progresso so e
        // persistido ao encerrar a dungeon (fuga, conclusao, Orbe ou recarga).
    }

    subirNivelAliado() {
        const nivelAntes = this.nivel;
        const baseHpAntes = this.vidaMaximaBase;
        const atkFisAntes = this.atkFisicoUsuario;
        const atkMagAntes = this.atkMagicoUsuario;
        const defFisAntes = this.defFisicaAlvo;
        const defMagAntes = this.defMagicaAlvo;

        this.nivel = Math.max(1, Number(this.nivel) || 1) + 1;
        this.expProximoNivel = this.calcularExpNecessariaAliado(this.nivel);

        const novosStats = (typeof window !== "undefined" && window.speciesData)
            ? window.speciesData.statsDeEspecie(this.nome, this.nivel)
            : null;
        if (novosStats) {
            this.vidaMaximaBase = novosStats.hp;
            this.atkFisicoUsuario = novosStats.atk;
            this.velocidade = novosStats.speed != null ? Number(novosStats.speed) : (this.velocidade||10);
            this.atkMagicoUsuario = novosStats.matk;
            this.defFisicaAlvo = novosStats.def;
            this.defMagicaAlvo = novosStats.mdef;
        } else {
            this.vidaMaximaBase += 4;
            this.atkFisicoUsuario += 2;
            this.atkMagicoUsuario += 2;
            this.defFisicaAlvo += 1;
            this.defMagicaAlvo += 1;
        }

        const habilidadesGanhas = this.aprenderSkillsAteNivel(this.nivel);

        // Recupera vida cheia ao subir de nivel
        const hpMax = this.obterVidaMaxima();
        this.hpAtual = hpMax;
        this.hp = hpMax;
        this.hpMaximo = hpMax;
        this.vidaMaxima = hpMax;

        if (typeof window !== "undefined" && window.hud && typeof window.hud.enviarMensagemLog === "function") {
            window.hud.enviarMensagemLog(` <span style="color: #ffe67a; font-weight: bold;">LEVEL UP!</span> <b>${String(this.nome || "").toUpperCase()}</b> alcancou o <b>Nivel ${this.nivel}</b>! (+${this.vidaMaximaBase - baseHpAntes} HP, +${this.atkFisicoUsuario - atkFisAntes} ATK, +${this.defFisicaAlvo - defFisAntes} DEF)`);
        }
        if (habilidadesGanhas && habilidadesGanhas.length) {
            const nomes = habilidadesGanhas.map(h => this._nomeSkill(h.id)).join(", ");
            window.hud?.enviarMensagemLog(` <b>${this.nome}</b> aprendeu: ${nomes}`);
        }
        // Feedback sonoro discreto (compartilhado)
        try { if (window.audio && typeof window.audio.tocar === "function") window.audio.tocar("levelUp"); } catch (_) {}
    }
}

// Player ?? definido em src/entities/player.js j?? (estende Personagem).
// A classe Personagem ?? exportada para permitir a heran??a por player.js/pokemonai.js etc.
if (typeof window !== 'undefined') {
    window.Personagem = Personagem;
    window.InimigoSelvagem = InimigoSelvagem;
}

// Helper global: adiciona um numero flutuante sobre a cabeca de uma entidade
// (Dano recebido ou HP restaurado). Usado por Personagem.receberDano e Player.receberDano.
function _spawnNumeroFlutuante(ent, texto, cor) {
  if (!ent) return;
  if (typeof window === 'undefined') return;
  if (!window.danosFlutuantes) window.danosFlutuantes = [];
  let ancora = null;
  try {
   if (window.render && typeof window.render.getHeadAnchor === 'function') ancora = window.render.getHeadAnchor(ent);
  } catch (_) {}
  const x = ancora ? ancora.x : Math.round((Number(ent.pixelX) || 0) + 12);
  const y = ancora ? ancora.y : Math.round((Number(ent.pixelY) || 0) - 4);
  window.danosFlutuantes.push({
   x,
   y,
   texto: String(texto),
   cor,
   opacidade: 1,
   vidaMaximaTicks: 60
  });
}
