// Entidades do jogo (reconstru????o funcional p??s-incidente 2026-11-16)
// Estrutura central: Personagem (base) -> Player/InimigoSelvagem. Mant??m APIs
// usadas por player.js, pokemonai.js, turnos.js, controles.js, combate.js,
// SkillLogic.js, statusEngine.js, skillEffects.js, battleEventHandlers.js,
// renderer.js, itensChao.js, respawn.js e dev.js.
class Personagem {
    constructor(x, y, nome, xmlConfigFunc) {
        this.gridX = Number(x) || 0;
        this.gridY = Number(y) || 0;
        this.nome = String(nome || 'Pokemon');
        this.pixelX = this.gridX * 24;
        this.pixelY = this.gridY * 24;
        this.destinoPixelX = this.pixelX;
        this.destinoPixelY = this.pixelY;
        this.estaAndando = false;
        this.travadoNoAtaque = false;
        this.estaMorrendo = false;
        this.dead = false;
        this.opacidadeVisual = 1;
        this.linha = 0;
        this.coluna = 0;
        this.maxFrames = 1;
        this.contadorDuracaoFrame = 0;
        this.animacaoConcluida = true;
        this.animacaoLoop = true;
        this.acaoAtual = 'Idle';
        this.ataquePendente = null;
        this.viradaPendente = null;
        this.animationSheets = Object.create(null);
        this.offsetSheets = Object.create(null);
        this.shadowSheets = Object.create(null);
        this.nomesAnimacoes = Object.create(null);
        this.sheetsByFile = Object.create(null);
        this.alvoParaDarDano = null;
        this.rushEmCurso = false;
        this.acumulaBiding = null;
        this._chargePoseDefinida = null;
        this.alturaVoo = 0;
        this.tempoDescente = 0;
        this.tipoAtaqueDescente = null;
        this.vidaMaximaBase = 20;
        this.vidaMaximaExtra = 0;
        this.nivel = 1;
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
        this.hpAtual = this.obterVidaMaxima();
        if (typeof xmlConfigFunc === 'function') {
            try { this.config = xmlConfigFunc(); } catch (_) { this.config = null; }
        }
        this.carregarFolhasTexturas();
        this.definirAnimacao('Idle', { loop: true });
    }

    _normalizarNome(nome) {
        // Remove acentos; lowercase; mesma estrat??gia de sempre do proj
        return String(nome || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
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

    carregarFolhasTexturas() {
        // Carrega apenas as animaÃ§Ãµes que o AnimData.xml do PokÃ©mon declara
        // (o mapa passado em xmlConfigFunc). Tentar carregar mais que isso
        // provoca 404 no console e polui o game loop.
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
        this.sheetsByFile = Object.create(null);
        this.animationSheets = Object.create(null);
        this.nomesAnimacoes = Object.create(null);
        this.fotoBom = this.fotoBom || Object.create(null);

        const raiz = pasta;

        // Itera sobre as chaves do XML para saber quais animaÃ§Ãµes carregar
        // Resolve copyOf: a folha fÃ­sica Ã© sempre a do alvo copyOf
        const resolveMeta = (acao) => {
            const meta = cfg[acao];
            if (!meta) return { srcFile: acao, meta };
            if (meta.copyOf) return { srcFile: meta.copyOf, meta };
            return { srcFile: acao, meta };
        };
        const chaves = Object.keys(cfg).filter(k => !k.startsWith('ShadowSize'));
        let fw = 24, fh = 32;
        for (const acao of chaves) {
            const { srcFile, meta } = resolveMeta(acao);
            const file = raiz ? `${raiz}/${srcFile}-Anim.png` : null;
            const shadowFile = raiz ? `${raiz}/${srcFile}-Shadow.png` : null;
            if (!file) continue;
            const img = new Image();
            img.src = file;
            this.animationSheets[acao] = img;
            this.nomesAnimacoes[acao] = acao;
            if (shadowFile) {
                const sh = new Image();
                sh.src = shadowFile;
                this.shadowSheets[acao] = sh;
            }
            // usa o primeiro tamanho declarado no XML como padrÃ£o deste PokÃ©mon
            if (meta && !this.fw && Number.isFinite(meta.width) && meta.width > 0) fw = meta.width;
            if (meta && !this.fh && Number.isFinite(meta.height) && meta.height > 0) fh = meta.height;
        }
        this.fw = fw;
        this.fh = fh;
        this.shadowSize = Number.isFinite(Number(cfg && cfg.ShadowSize)) ? Number(cfg.ShadowSize) : 1;

        // Se nunca carregou nenhuma animaÃ§Ã£o (por exemplo config falhou), inicializa 1 frame neutro
        if (!Object.keys(this.animationSheets).length) {
            this.animationSheets = Object.create(null);
        }
        if (this.animationSheets.Idle) this.sheetAtual = this.animationSheets.Idle;
        else if (this.animationSheets.Walk) this.sheetAtual = this.animationSheets.Walk;
        this.durationsCache = null;
    }

    obterVidaMaxima() {
        return Math.max(1, Math.trunc(Number(this.vidaMaximaBase) || 0) + Math.trunc(Number(this.vidaMaximaExtra) || 0));
    }

    _hpAtualDe(ent) {
        if (!ent) return 0;
        if (typeof ent.hpAtual === 'number') return ent.hpAtual;
        if (typeof window !== 'undefined' && ent === window.player && typeof window.heroiHP === 'number') return window.heroiHP;
        return 0;
    }

    _setHP(ent, valor) {
        if (!ent) return;
        const v = Math.max(0, Math.trunc(Number(valor) || 0));
        if (typeof window !== 'undefined' && ent === window.player) {
            window.heroiHP = v;
            ent.hpAtual = v;
        } else {
            ent.hpAtual = v;
        }
        if (typeof window !== 'undefined' && window.hud && typeof window.hud.atualizarHPDisplay === 'function') {
            try { window.hud.atualizarHPDisplay(); } catch (_) {}
        }
    }

    curar(qtd) {
        const q = Math.max(0, Number(qtd) || 0);
        if (q <= 0) return;
        const max = this.obterVidaMaxima();
        const atual = (typeof window !== 'undefined' && this === window.player && typeof window.heroiHP === 'number') ? window.heroiHP : (Number(this.hpAtual) || 0);
        const novo = Math.min(max, atual + q);
        this._setHP(this, novo);
    }

    registrarDanoRecebido(qtd) { /* hook placeholder para sistemas futuros */ }

    receberDano(qtd) {
        if (this.estaMorrendo) return;
        const dano = Math.max(0, Number(qtd) || 0);
        // Biding acumula dano recebido (canônico AfterBeingHits -> BideEvent)
        if (this.acumulaBiding) this.acumulaBiding.hp += dano;
        this.registrarDanoRecebido(dano);
        this._setHP(this, (typeof window !== 'undefined' && this === window.player && typeof window.heroiHP === 'number')
            ? window.heroiHP - dano
            : (Number(this.hpAtual) || 0) - dano);
        // Número flutuante de dano sobre a cabeça (vermelho)
        try { _spawnNumeroFlutuante(this, String(dano), '#ff5252'); } catch (_) {}
        if (this.hpAtual <= 0) this.morrer();
    }

    morrer() {
        if (this.estaMorrendo) return;
        this.estaMorrendo = true;
        this.dead = true;
        this.travadoNoAtaque = false;
        this.ataquePendente = null;
        // RemoÃ§Ã£o de listas Ã© tratada por outros sistemas (turnos/respawn/UI) quando detectam estaMorrendo
    }

    atualizarDirecaoOlhar(dx, dy) {
        const adx = Math.abs(Number(dx) || 0);
        const ady = Math.abs(Number(dy) || 0);
        if (adx === 0 && ady === 0) return;
        let dirIndex;
        if (ady > adx) dirIndex = dy < 0 ? 4 : 0;
        else if (adx > ady) dirIndex = dx < 0 ? 6 : 2;
        else dirIndex = dy < 0 ? 3 : 1; // diagonal NE/SE fallback (ou usa a mais usada)
        // Mapa can??nico PMDO: 0=Baixo, 1=SE, 2=Direita, 3=NE, 4=Cima, 5=NO, 6=Esquerda, 7=SO
        if (dx > 0 && dy > 0) dirIndex = 1;
        if (dx > 0 && dy < 0) dirIndex = 3;
        if (dx < 0 && dy > 0) dirIndex = 7;
        if (dx < 0 && dy < 0) dirIndex = 5;
        if (dx === 0 && dy > 0) dirIndex = 0;
        if (dx === 0 && dy < 0) dirIndex = 4;
        if (dx > 0 && dy === 0) dirIndex = 2;
        if (dx < 0 && dy === 0) dirIndex = 6;
        this.linha = dirIndex;
        this.direcaoId = dirIndex;
    }

    vetorDoOlhar() {
        // (pode ser substitu??da por helper global pelo nosso engine)
        const dir = this.linha | 0;
        const a = [[0, 1], [1, 1], [1, 0], [1, -1], [0, -1], [-1, -1], [-1, 0], [-1, 1]];
        return a[dir] || [0, 1];
    }

    podeMoverPara(x, y) {
        if (typeof window === 'undefined' || !window.dungeon) return true;
        const nx = Number(x), ny = Number(y);
        if (!Number.isFinite(nx) || !Number.isFinite(ny)) return false;
        if (typeof window.dungeon.verificarChaoCaminhavel === 'function') {
            try { if (!window.dungeon.verificarChaoCaminhavel(nx, ny, this)) return false; } catch (_) { return false; }
        }
        // Verifica colis??o com entidades no destino
        const check = (ent) => {
            if (!ent || ent.estaMorrendo || ent.dead) return false;
            return ent.gridX === nx && ent.gridY === ny;
        };
        if (window.player && check(window.player) && window.player !== this) return false;
        for (const e of (window.listaInimigos || [])) if (check(e) && e !== this) return false;
        for (const e of (window.listaAliados || [])) if (check(e) && e !== this) return false;
        return true;
    }

    moverPara(x, y, opcoes = {}) {
        const nx = Number(x), ny = Number(y);
        if (!Number.isFinite(nx) || !Number.isFinite(ny)) return false;
        if (!opcoes.forcar && !this.podeMoverPara(nx, ny)) return false;
        const dx = nx - this.gridX;
        const dy = ny - this.gridY;
        this.atualizarDirecaoOlhar(dx, dy);
        this.gridX = nx;
        this.gridY = ny;
        this.destinoPixelX = nx * 24;
        this.destinoPixelY = ny * 24;
        this.estaAndando = true;
        this.movendo = true;
        this.definirAnimacao('Walk', { loop: true });
        return true;
    }

    definirDestinoGrid(dx, dy) {
        return this.moverPara(dx, dy, { forcar: false });
    }

    iniciarInvestida(x, y, afterImage) {
        // DashRWNav / berserker rush: tamb??m usado por DashAction de ataque
        const nx = Number(x), ny = Number(y);
        if (!Number.isFinite(nx) || !Number.isFinite(ny)) return false;
        // Reserva revisitanto o estado
        this._investida = { x: nx, y: ny, afterImage: afterImage || null };
        // Marca o rushEmCurso global para o loop impedir o l??der de andar antes da chegada
        if (typeof window !== 'undefined') {
            if (!window.rushEmCurso) window.rushEmCurso = [];
            window.rushEmCurso.push({ atacante: this });
        }
        const ok = this.moverPara(nx, ny, { forcar: true });
        if (ok && afterImage && typeof window !== 'undefined' && window.effectManager && typeof window.effectManager === 'object') {
            // afterImage seria passada pelo SkillLogic, mas para evitar quebra:
            // (n??o vamos desenhar hoje; apenas ignorar de forma segura)
        }
        return ok;
    }

    iniciarVooProcess() {
        // Hop / Sky Drop: pula no ar e o renderer l?? entidade.alturaVoo
        this.alturaVoo = 0;
        this._investida = null;
        this.tempoDescida = 0;
        this.tipoAtaqueDescente = null;
        // N??o trava o movimento ??? o Hop s?? se interromper?? sozinho (no continuarTurnos)
        if (typeof window !== 'undefined' && typeof window.solicitarAtualizacaoEstado === 'function') {
            // O jogo j?? roda o main loop regularmente; nada a fazer aqui
        }
        return true;
    }

    iniciarDescentePraAtaque(pico = 540, ticks = 12) {
        // Sky Drop turno2: Pok??mon aparece no alto e desce rapidamente at?? o SQM
        this.alturaVoo = pico;
        this.tempoDescente = 0;
        this.tipoAtaqueDescente = ticks > 0 ? pico / ticks : pico;
        this.animacaoConcluida = false;
        return true;
    }

    // Calcula a pose que a anima????o deveria tocar se.status este estiver sujo / em charge / em Hop
    _poseDeStatus(actionPoco = 'Idle') {
        const currente = this.acaoAtual || 'Idle';
        if (this.statusAtual === 'sleep' && (currente === 'Idle' || actionPoco === 'Idle')) return 'Sleep';
        if (this._chargePoseDefinida != null) return String(this._chargePoseDefinida);
        if (this._poseDescricao) return String(this._poseDescricao);
        if (this.alturaVoo > 0) return 'Hop';
        return actionPoco;
    }

    definirAnimacao(nome, opcoes = {}) {
        const acao = String(nome || 'Idle');
        // Aplique o problema-do-status: Sleep toma preced??ncia
        if (this.statusAtual === 'sleep' && acao === 'Idle') {
            const pode = this._poseDeStatus('Sleep');
            if (pode && pode !== 'Idle') return this.definirAnimacao(pode, opcoes);
        }
        this.acaoAtual = acao;
        // Aplica as dimensÃµes Frame do XML correspondente Ã  aÃ§Ã£o
        const meta = (this.config && typeof this.config === 'object' && this.config[acao] && typeof this.config[acao] === 'object')
            ? this.config[acao]
            : null;
        if (meta) {
            if (Number.isFinite(meta.width) && meta.width > 0) this.fw = meta.width;
            if (Number.isFinite(meta.height) && meta.height > 0) this.fh = meta.height;
        }
        // Coleta o sheet da animacao pedida
        const frames = this.animationSheets[acao] || this.animationSheets[this._poseDeStatus('Idle')] || null;
        if (frames) this.sheetAtual = frames;
        this.animacaoLoop = !!((opcoes || {}).loop) || acao === 'Idle' || acao === 'Walk';
        this.animacaoConcluida = (acao === 'Idle' || acao === 'Walk') && this.estaAndando === false;
        this.coluna = (opcoes && Number.isFinite(opcoes.frameInicial)) ? Number(opcoes.frameInicial) : 0;
        this.contadorDuracaoFrame = 0;
        return true;
    }

    _nomeAnimacaoParaTipoGolpe(pose) {
        const m = {
            'Charge': 'Charge',
            'Hop': 'Hop',
            'Swing': 'Attack',
            'Shoot': 'Shoot',
            'Strike': 'Strike',
            'Rotate': 'Rotate',
            'Sleep': 'Sleep',
            'Ret': 'Ret'
        };
        return m[pose] || pose;
    }

    definirAnimacaoParaGolpe(actionType, opcoes = {}) {
        // PMDO CharAnimFrameType (ActionType) ??? convers??o simplificada
        const at = Number(actionType);
        let nome = 'Attack';
        if (at === 0) nome = 'Idle';
        else if (at === 5 || at === 8) nome = 'Attack';
        else if (at === 6) nome = 'Charge';
        else if (at === 7 || at === 9 || at === 10 || at === 11 || at === 12) nome = 'Strike';
        else if (at === 17 || at === 18) nome = 'Shoot';
        else if (at === 19 || at === 25 || at === 42) nome = 'Rotate';
        else if (at === 39) nome = 'Strike';
        const loop = !!(opcoes && opcoes.loop);
        return this.definirAnimacao(nome, { loop });
    }
    // Movimento suave do pixelX/Y em dire????o ao destinoPixelX/Y
    _atualizarMovimento() {
        if (!this.estaAndando && !this._investida) return;
        const dx = (this.destinoPixelX ?? this.pixelX) - this.pixelX;
        const dy = (this.destinoPixelY ?? this.pixelY) - this.pixelY;
        const dist = Math.hypot(dx, dy);
        const velocidade = (this.velocidadeMovimento != null && this.velocidadeMovimento > 0) ? this.velocidadeMovimento : 1.5;
        if (dist <= velocidade) {
            this.pixelX = this.destinoPixelX;
            this.pixelY = this.destinoPixelY;
            this.estaAndando = false;
            this.movendo = false;
            this._investida = null;
            // Ative o lock do cooldown / rushEmCurso / etc.
            if (typeof window !== 'undefined' && Array.isArray(window.rushEmCurso) && window.rushEmCurso.length) {
                // Filtra entradas de movimento conclu??do e mant??m apenas as em voo
                window.rushEmCurso = window.rushEmCurso.filter(e => e && e.atacante !== this);
            }
            if (this.acaoAtual === 'Walk') this.definirAnimacao('Idle', { loop: true });
            return;
        }
        this.pixelX += (dx / dist) * velocidade;
        this.pixelY += (dy / dist) * velocidade;
    }

    // Deslocamento de altura (Sky Drop): o Pok??mon desce do alto at?? o SQM em N ticks
    _atualizarDescentePraAtaque() {
        if (!(this.tempoDescente > 0) || this.alturaVoo <= 0) return;
        this.tempoDescente -= 1;
        this.alturaVoo = Math.max(0, this.alturaVoo - (Number(this.tipoAtaqueDescente) || this.alturaVoo));
        if (this.alturaVoo <= 0) {
            this.tempoDescente = 0;
            this.tipoAtaqueDescente = null;
            this.alturaVoo = 0;
            this.animacaoConcluida = true;
        }
    }

    // Avan??o de quadros da anima????o atual
    _avancarAnimacao() {
        // Determina o n??mero m??ximo de frames poss??veis com base na a????o
        let maxFrames = 1;
        const acao = this.acaoAtual || 'Idle';
        const img = this.animationSheets ? this.animationSheets[acao] : null;
        if (img && Number.isFinite(img.naturalWidth) && img.naturalWidth > 0) {
            maxFrames = Math.max(1, Math.floor(img.naturalWidth / this.fw));
        } else {
            const guess = { Idle: 4, Walk: 6, Attack: 6, Shoot: 6, Hurt: 4, Charge: 4, Sleep: 2, Ret: 4, Rotate: 4, Hop: 6, Strike: 6, Jump: 6 };
            maxFrames = guess[acao] || 4;
        }
        this.contadorDuracaoFrame = (this.contadorDuracaoFrame || 0) + 1;
        const ticks = (this.obtainedTicksThisFrame != null && this.obtainedTicksThisFrame > 0) ? this.obtainedTicksThisFrame : 8;
        if (this.contadorDuracaoFrame < ticks) return;
        this.contadorDuracaoFrame = 0;
        this.coluna = (Number(this.coluna) || 0) + 1;
        if (this.coluna >= maxFrames) {
            if (this.animacaoLoop || acao === 'Idle' || acao === 'Walk') {
                this.coluna = 0;
                this.animacaoConcluida = (acao === 'Idle' || acao === 'Walk') && this.estaAndando === false;
            } else {
                // fim de a????o n??o-loop: come??a a parar / volta para Idle
                this.coluna = Math.max(0, maxFrames - 1);
                this.animacaoConcluida = true;
                if (!this.ataquePendente) {
                    this.definirAnimacao(this.movendo ? 'Walk' : 'Idle', { loop: true });
                }
            }
        }
    }

    obterTicksFrameAtual(frameIndex, _configAtual) {
        if (Array.isArray(this.durationsCache && this.durationsCache) && this.durationsCache.length) {
            const idx = Math.min(this.durationsCache.length - 1, Math.max(0, frameIndex || 0));
            const v = Number(this.durationsCache[idx]);
            if (Number.isFinite(v) && v > 0) return v;
        }
        return 8; // default PMDO-ish (FrameTime t??pico ~3, mas aqui usamos 8 para suavizar)
    }

    // Inicia a fila de strikes (com delay por alvo/dist??ncia entre atacante e alvo)
    _iniciarFilaAtaquePendente() {
        const pend = this.ataquePendente;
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

    // Processa UMA parte da fila (apenas quando o contador de ticks atingir o delay do item)
    _processarPassoAtaquePendente() {
        const pend = this.ataquePendente;
        if (!pend || !pend._filaIniciada || pend.aplicado) return;
        if (pend._ticksDecorridos == null) pend._ticksDecorridos = 0;
        pend._ticksDecorridos += 1;
        if (this.estaMorrendo || this.dead) {
            this._finalizarAtaquePendente();
            return;
        }
        const idx = pend._filaIndex | 0;
        if (idx >= pend._fila.length) {
            this._finalizarAtaquePendente();
            return;
        }
        const item = pend._fila[idx];
        if (!item || item.alvo?.estaMorrendo) {
            pend._filaIndex = idx + 1;
            return;
        }
        if (pend._ticksDecorridos < Number(item.delay)) {
            return; // ainda n??o chegou a hora deste alvo
        }
        this._resolverDanoDoStrikePendente(pend);
    }

    // Receber o ataque: verifica acerto, aplica dano, efeitos, explos??o, TileFX/HitFX, status, etc.
    _resolverDanoDoStrikePendente(pend) {
        if (!pend || pend.aplicado) return;
        const strikes = Math.max(1, Number(pend.strikes) || 1);
        const multiStrike = strikes > 1;
        const tipoHitboxPendente = String(pend.hitboxType || 'AttackAction');
        const projetilMulti = multiStrike
            && (tipoHitboxPendente === 'ProjectileAction' || tipoHitboxPendente === 'ThrowAction');
        const item = pend._fila[pend._filaIndex] || null;
        const t = item ? item.alvo : null;
        if (!item || !t || t.estaMorrendo) {
            pend._filaIndex = (pend._filaIndex || 0) + 1;
            return;
        }
        const danoDoAlvo = Math.max(0, Number(item.dano) || 0);
        const idPendenteSkill = pend.idSkill;
        const elementoSkill = pend.elementoSkill;
        const statusExtra = pend.statusExtra;
        const fichaPendente = (typeof window !== 'undefined' && window.skillDataBank && typeof window.skillDataBank.obterFichaTecnica === 'function')
            ? window.skillDataBank.obterFichaTecnica(idPendenteSkill)
            : null;

        // HitFX/TileFX estalam no alvo (caso multi-hit eles s??o tidos por strike)
        if (t && !t.estaMorrendo && Number.isFinite(Number(idPendenteSkill)) && window.effectManager) {
            if (typeof window.effectManager.playSkillTileFx === 'function') {
                try { window.effectManager.playSkillTileFx(Number(idPendenteSkill), [t], this); }
                catch (_) {}
            }
            if (typeof window.effectManager.playSkillHitFx === 'function') {
                try { window.effectManager.playSkillHitFx(Number(idPendenteSkill), [t], this); }
                catch (_) {}
            }
        }

        // Precis??o por alvo (multi-hit continua a falhar por sub-golpe)
        let acertou = true;
        try {
            if (Number(idPendenteSkill) !== 0 && t !== this && fichaPendente && window.skillLogicEngine && typeof window.skillLogicEngine.calcularPrecisaoEfetiva === 'function') {
                acertou = (Math.random() * 100) < window.skillLogicEngine.calcularPrecisaoEfetiva(this, t, fichaPendente);
            }
        } catch (_) {}
        if (!acertou) {
            window.hud?.enviarMensagemLog(`<b>${String(this.nome || '').toUpperCase()}</b> errou!`);
            if (typeof t.registrarErro === 'function') try { t.registrarErro(); } catch (_) {}
        }

        // Descongelamento de gelo por FOGO (ThawEvent): apenas no acerto
        if (acertou && window.statusEngine && elementoSkill) {
            try { window.statusEngine.verificarDescongelamento(t, elementoSkill); } catch (_) {}
        }

        // Ataque Endure (False Swipe / Hold Back): dano nunca mata o alvo
        const alvoVivoAntesDoGolpe = acertou && Boolean(t && !t.estaMorrendo);
        let danoEndure = danoDoAlvo;
        if (alvoVivoAntesDoGolpe && danoEndure > 0 && window.CONTEXT_STATES && window.CONTEXT_STATES[Number(idPendenteSkill)] && window.CONTEXT_STATES[Number(idPendenteSkill)].attackEndure && typeof t.hpAtual === 'number') {
            const endureMax = Math.max(0, t.hpAtual - 1);
            if (danoEndure > endureMax) danoEndure = endureMax;
        }

        // Aplica o dano (pontua????o real)
        if (alvoVivoAntesDoGolpe && typeof t.receberDano === 'function' && danoEndure > 0) {
            try { t.receberDano(danoEndure); } catch (_) {}
        }
        if (acertou && multiStrike && alvoVivoAntesDoGolpe) {
            pend._acertos = (Number(pend._acertos) || 0) + 1;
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
                    const efetivos = window.skillEffects.aplicarEm(this, t, Number(idPendenteSkill), danoDoAlvo) || [];
                    for (const a of efetivos) {
                        if (a && !a.estaMorrendo) a.emoticonBumpUntil = Date.now() + 1600;
                    }
                } catch (_) {}
            } else if (window.statusEngine && statusExtra) {
                try { window.statusEngine.rolarStatusEmHit(this, t, statusExtra); } catch (_) {}
                if (t && !t.estaMorrendo) t.emoticonBumpUntil = Date.now() + 1600;
            }
        }

        // Fuma??a do estalo p??s-strike: aplica daqui em diante apenas nos strikes > 1 (pois ThrowAction toca no landing)
        const ehThrowActionMulti = tipoHitboxPendente === 'ThrowAction' && strikes > 1;
        if (t && Number.isFinite(Number(idPendenteSkill)) && window.effectManager
            && tipoHitboxPendente !== 'ThrowAction'
            && Number(item && item.strike || 1) === 1
            && typeof window.effectManager.playSkillExplosao === 'function') {
            try { window.effectManager.playSkillExplosao(Number(idPendenteSkill), t, this); } catch (_) {}
        }

        // avan??o de fila
        pend._filaIndex = (pend._filaIndex || 0) + 1;
        pend._faseStrike = null;
        pend._filaEspera = 0;

        // se algum alvo morreu neste strike, remova os strikes dele da fila (cancela strikes dele)
        if (multiStrike && t && t.estaMorrendo) {
            pend._fila = (pend._fila || []).filter(it => it.alvo && !it.alvo.estaMorrendo);
            // resetar o ??ndice para apontar o mesmo
            pend._filaIndex = Math.min(Number(pend._filaIndex) || 0, pend._fila.length);
        }
        // Se a fila estourou, finalize
        if (pend._filaIndex >= pend._fila.length) {
            this._finalizarAtaquePendente();
        }
    }

    _aplicarDanoPendente() {
        const pend = this.ataquePendente;
        if (!pend || pend.aplicado) return;
        if (!this._filaIniciadaControle && !pend._filaIniciada) {
            this._iniciarFilaAtaquePendente();
        }
        // s?? processa um strike por chamada (time-step chamado por atualizarEAnimar)
        this._processarPassoAtaquePendente();
    }

    _finalizarAtaquePendente() {
        const pend = this.ataquePendente;
        if (!pend) return;
        if (typeof window !== 'undefined' && window.skillEffects && Number(pend.idSkill) && typeof window.skillEffects.executarEfeitosFinaisAtaque === 'function') {
            try { window.skillEffects.executarEfeitosFinaisAtaque(this, Number(pend.idSkill)); } catch (_) {}
        }
        // HP do caster -> 1 etc. (executado por _finalizarAtaquePendente original)
        pend.aplicado = true;
        this.travadoNoAtaque = false;
        this.ataquePendente = null;
        // Não marcar a pose de ataque como concluída: a transição natural de
        // _avancarAnimacao devolve para Walk/Idle quando os frames da pose de ataque terminam.
        const __poseDeAtaque = this.acaoAtual === 'Attack' || this.acaoAtual === 'Shoot' || this.acaoAtual === 'Strike' || this.acaoAtual === 'Rotate' || this.acaoAtual === 'Charge' || this.acaoAtual === 'Hop' || this.acaoAtual === 'Swing';
        if (!__poseDeAtaque) this.animacaoConcluida = true;
        if (Array.isArray(pend.alvos)) {
            const ate = Date.now() + 1600;
            for (const a of pend.alvos) {
                if (a && !a.estaMorrendo) a.emoticonBumpUntil = ate;
            }
        }
        // Só devolve para Idle imediatamente se a pose de ataque já terminou;
        // se ainda estiver tocando, _avancarAnimacao conclui a transição no fim dos frames.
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
        // Cria o ataque pendente
        const damageValue = Number(dano) || 0;
        this.ataquePendente = {
            alvo: alvo || null,
            alvos: alvo ? [alvo] : [],
            dano: damageValue,
            danosPorAlvo: [damageValue],
            atrasoPorAlvo: [0],
            atrasoDanoTicks: id === 449 ? 120 : 0,
            idSkill: id,
            strikes: 1,
            _acertos: 0,
            hitboxType: 'AttackAction',
            aplicado: false,
            strikes_: 1
        };
        this.travadoNoAtaque = true;
        this.animacaoConcluida = false;

        if (alvo && damageValue > 0 && typeof alvo.receberDano === 'function') {
            this._iniciarFilaAtaquePendente();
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
    atualizarEAnimar() {
        if (this.estaMorrendo || this.dead) return;
        // A. Aplicar a carga oculta pendente (pendenteOcultoCharge)
        if (this.pendenteOcultoCharge && typeof window !== 'undefined' && window.statusEngine && typeof window.statusEngine.temStatus === 'function') {
            if (!window.statusEngine.temStatus(this, this.pendenteOcultoCharge)) {
                try { window.statusEngine.aplicarStatus(this, this.pendenteOcultoCharge, { silencioso: true }); } catch (_) {}
            }
            this.pendenteOcultoCharge = null;
        }
        // 1. Movimento e descida (Sky Drop)
        this._atualizarMovimento();
        this._atualizarDescentePraAtaque();
        // 2. Sempre que houver ataque pendente, processa a fila imediatamente;
        //    o rel??gio atrasoPorAlvo ?? quem ordena; ao fim do delay do item, aplica o dano.
        if (this.ataquePendente && !this.ataquePendente.aplicado) {
            if (Number(this.ataquePendente.atrasoDanoTicks) > 0 && !Number.isFinite(this.ataquePendente._atrasoRestante)) {
                this.ataquePendente._atrasoRestante = this.ataquePendente.atrasoDanoTicks;
            }
            this._aplicarDanoPendente();
        } else {
            // se j?? terminou, libera a trava de ataque
            if (!this.movendo && !this.estaAndando) {
                this.travadoNoAtaque = false;
                if (this.acaoAtual === 'Attack' && this.animacaoConcluida) this.definirAnimacao(this.estaAndando || this.movendo ? 'Walk' : 'Idle', { loop: true });
            }
        }
        // 3. Avan??o de frames da anima????o
        this._avancarAnimacao();
        // 4. Fallback para finalizar pendente se a anima????o acabou
        if (this.animacaoConcluida && this.ataquePendente && !this.ataquePendente.aplicado) {
            const pend = this.ataquePendente;
            if (Array.isArray(pend._fila) && Number(pend._filaIndex) >= pend._fila.length) {
                this._finalizarAtaquePendente();
            }
        }
    }
 }

class InimigoSelvagem extends Personagem {
    constructor(x, y, nome, xmlConfigFunc) {
        super(x, y, nome, xmlConfigFunc);
        this.ehInimigo = true;
        this.nivel = 1;
        this.vidaMaximaBase = 20;
        this.vidaMaximaExtra = 0;
        this.expYield = 10;
        this.hpAtual = this.obterVidaMaxima();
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
