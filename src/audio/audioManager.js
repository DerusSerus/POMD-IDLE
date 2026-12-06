// =============================================================================
// AUDIO MANAGER â€” POMD IDLE (Arquitetura espelhada do PMDOSetup/ContentParams)
// Mapas de sons seguem a mesma estrutura de pastas do PMDOSetup:
//   assets/sound/Battle/   â†’ SFX de batalha
//   assets/sound/Fanfare/  â†’ Jingles de eventos
//   assets/sound/Menu/     â†’ Sons de UI
//   assets/music/          â†’ BGMs em loop
//
// ESTRATÃ‰GIA DE CARREGAMENTO (3 fases):
//   Fase 1 â€” Página carrega: fetch() imediato â†’ _rawBuffers (ArrayBuffer bruto)
//   Fase 2 â€” 1ª interação : cria AudioContext â†’ decodifica _rawBuffers â†’ _buffers
//   Fase 3 â€” tocar()      : usa AudioContext se disponível, senão new Audio() fallback
//            (new Audio() chamado dentro do handler de evento = seguro contra autoplay)
// =============================================================================

class AudioManager {
    constructor() {
        // â”€â”€â”€ CATÁLOGO COMPLETO (ponta-da-bala) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
        // Todos os sons mapeados com seus caminhos relativos ao projeto.
        // Apenas os sons com `ativo: true` são pré-carregados agora.
        // Para ativar um som futuro: mude `ativo: false` para `ativo: true`.
        this._catalogo = {

            // â”€â”€ BATALHA â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
            ataque:          { src: "assets/sound/Battle/DUN_Attack.ogg",             ativo: true  },
            hitNeutro:       { src: "assets/sound/Battle/DUN_Hit_Neutral.ogg",         ativo: true  },
            hitSuperEfetivo: { src: "assets/sound/Battle/DUN_Hit_Super_Effective.ogg", ativo: true  },
            hitPoucoEfetivo: { src: "assets/sound/Battle/DUN_Hit_NVE.ogg",             ativo: true  },
            hitImune:        { src: "assets/sound/Battle/DUN_Hit_Immune.ogg",          ativo: true  },
            miss:            { src: "assets/sound/Battle/DUN_Miss.ogg",               ativo: false },
            missVazio:       { src: "assets/sound/Battle/DUN_Miss_2.ogg",             ativo: false },
            ouro:            { src: "assets/sound/Battle/DUN_Money.ogg",              ativo: false },
            pickUp:          { src: "assets/sound/Battle/DUN_Pick_Up.ogg",            ativo: false },
            pickUpFoe:       { src: "assets/sound/Battle/DUN_Pick_Up_Foe.ogg",        ativo: false },
            mudancaLider:    { src: "assets/sound/Battle/DUN_Leader_Change.ogg",      ativo: false },
            equipar:         { src: "assets/sound/Battle/DUN_Equip.ogg",              ativo: false },
            fome:            { src: "assets/sound/Battle/DUN_Hunger.ogg",             ativo: false },
            maldito:         { src: "assets/sound/Battle/DUN_Sticky.ogg",             ativo: false },
            tempoAviso:      { src: "assets/sound/Battle/DUN_Wind.ogg",               ativo: true  },
            tempoEsgotado:   { src: "assets/sound/Battle/DUN_Wind_2.ogg",             ativo: true  },

            // â”€â”€ FANFARE â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
            levelUp:         { src: "assets/sound/Fanfare/LevelUp.ogg",              ativo: true  },
            levelDown:       { src: "assets/sound/Fanfare/LevelDown.ogg",            ativo: false },
            missaoCompleta:  { src: "assets/sound/Fanfare/MissionClear.ogg",         ativo: false },
            missaoFalhou:    { src: "assets/sound/Fanfare/MissionFail.ogg",          ativo: false },
            rankUp:          { src: "assets/sound/Fanfare/RankUp.ogg",               ativo: true  },
            promocao:        { src: "assets/sound/Fanfare/Promotion.ogg",            ativo: false },
            novaArea:        { src: "assets/sound/Fanfare/NewArea.ogg",              ativo: false },
            tesouro:         { src: "assets/sound/Fanfare/Treasure.ogg",             ativo: false },
            item:            { src: "assets/sound/Fanfare/Item.ogg",                 ativo: false },
            entrarEquipe:    { src: "assets/sound/Fanfare/JoinTeam.ogg",             ativo: false },
            sairEquipe:      { src: "assets/sound/Fanfare/LeaveTeam.ogg",            ativo: false },
            sendHome:        { src: "assets/sound/Battle/DUN_Heal.ogg",              ativo: true  }, // Canonico PMDO: DUN_Send_Home (arquivo ausente; fallback temporario)
            aprenderSkill:   { src: "assets/sound/Fanfare/LearnSkill.ogg",           ativo: false },
            nota:            { src: "assets/sound/Fanfare/Note.ogg",                 ativo: false },

            // â”€â”€ MENU / UI â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
            click:           { src: "assets/sound/Menu/Click.ogg",                   ativo: false },
            confirmar:       { src: "assets/sound/Menu/Confirm.ogg",                 ativo: false },
            cancelar:        { src: "assets/sound/Menu/Cancel.ogg",                  ativo: false },
            selecionar:      { src: "assets/sound/Menu/Select.ogg",                  ativo: false },
            erro:            { src: "assets/sound/Menu/Error.ogg",                   ativo: false },
            pular:           { src: "assets/sound/Menu/Skip.ogg",                    ativo: false },
            ordenar:         { src: "assets/sound/Menu/Sort.ogg",                    ativo: false },
            falar:           { src: "assets/sound/Menu/Speak.ogg",                   ativo: false },
            alternar:        { src: "assets/sound/Menu/Toggle.ogg",                  ativo: false },
        };

        // â”€â”€â”€ CATÁLOGO BGM â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
        this._catalogoBGM = {
            dungeon:     { src: "assets/music/Ambush Forest.ogg",  ativo: true  },
            bossBattle:  { src: "assets/music/Boss Battle.ogg",    ativo: false },
            monsterHouse:{ src: "assets/music/Monster House.ogg",  ativo: false },
            vento:       { src: "assets/music/Wind.ogg",           ativo: true  },
        };

        // â”€â”€â”€ FASE 1: ArrayBuffers brutos (carregados antes de qualquer interação)
        this._rawBuffers = {};  // chave â†’ ArrayBuffer (pré-carregado via fetch)

        // â”€â”€â”€ FASE 2: AudioBuffers decodificados (prontos após 1ª interação)
        this._buffers = {};     // chave â†’ AudioBuffer (Web Audio API)

        // â”€â”€â”€ Web Audio API â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
        this._ctx     = null;
        this._gainSFX = null;
        this._gainBGM = null;

        // â”€â”€â”€ BGM via HTMLAudioElement (loop) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
        this._bgmAudio = null;
        this._bgmChave = null;

        // â”€â”€â”€ Estado geral â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
        this._habilitado  = true;
        this._volumeSFX   = 0.8;
        this._volumeBGM   = 0.5;
        this._ctxPronto   = false;  // true após AudioContext criado e buffers decodificados

        // FASE 1: inicia fetch imediatamente (não precisa de interação do usuário)
        this._preCarregarRaw();

        // Aguarda 1ª interação para criar o AudioContext e decodificar buffers
        this._registrarDesbloqueio();
    }

    // =========================================================================
    // FASE 1 â€” Pré-carregar ArrayBuffers brutos (antes de qualquer interação)
    // =========================================================================
    _preCarregarRaw() {
        this._rawFetchPromises = this._rawFetchPromises || {};
        for (const [chave, cfg] of Object.entries(this._catalogo)) {
            if (!cfg.ativo) continue;
            const p = fetch(cfg.src)
                .then(r => {
                    if (!r.ok) throw new Error(`HTTP ${r.status}: ${cfg.src}`);
                    return r.arrayBuffer();
                })
                .then(ab => {
                    this._rawBuffers[chave] = ab;
                    // Se o AudioContext j� foi criado (intera��o antes do fetch terminar),
                    // decodifica este buffer imediatamente
                    if (this._ctx) this._decodificarBuffer(chave, ab);
                    return ab;
                })
                .catch(e => { console.warn(`[AudioManager] Falha ao pr�-carregar "${chave}":`, e); return null; });
            this._rawFetchPromises[chave] = p;
        }
    }

    async preparar() {
        // Aguarda fetch dos sons ativos e cria BlobURLs. So cria/resume AudioContext
        // se ja houve gesto do usuario, evitando o aviso de autoplay no boot da pagina.
        const podeIniciarAudio = (typeof navigator === 'undefined')
            || !navigator.userActivation
            || navigator.userActivation.hasBeenActive === true;
        if (podeIniciarAudio) {
            try { this._criarContexto(); } catch (_) {}
            if (this._ctx && this._ctx.state === 'suspended') {
                try { await this._ctx.resume(); } catch (_) {}
            }
        }
        const fetches = Object.values(this._rawFetchPromises || {});
        if (fetches.length) {
            try { await Promise.all(fetches); } catch (_) {}
        }
        const decodes = [];
        for (const [chave, ab] of Object.entries(this._rawBuffers || {})) {
            if (!ab || this._buffers[chave] || !this._ctx) continue;
            const p = this._ctx.decodeAudioData(ab.slice(0))
                .then(buf => { this._buffers[chave] = buf; })
                .catch(e => console.warn(`[AudioManager] Falha ao decodificar "${chave}":`, e));
            decodes.push(p);
        }
        if (decodes.length) { try { await Promise.all(decodes); } catch (_) {} }
        try { this._criarBlobURLs(); } catch (_) {}
        return !!this._ctx;
    }

    // =========================================================================
    // FASE 2 -- Desbloqueio: cria/resume AudioContext na 1a interacao do usuario
    // =========================================================================
    _registrarDesbloqueio() {
        const desbloquear = () => {
            if (!this._ctx) {
                this._criarContexto();
            } else if (this._ctx.state === 'suspended') {
                try { this._ctx.resume(); } catch (_) {}
            }
            // Inicia a BGM de dungeon assim que o audio e desbloqueado
            this.tocarBGM("dungeon");
            document.removeEventListener("keydown",     desbloquear, true);
            document.removeEventListener("pointerdown", desbloquear, true);
        };
        document.addEventListener("keydown",     desbloquear, true);
        document.addEventListener("pointerdown", desbloquear, true);
    }

    _criarContexto() {
        if (this._ctx) return;
        try {
            this._ctx = new (window.AudioContext || window.webkitAudioContext)();

            this._gainSFX = this._ctx.createGain();
            this._gainSFX.gain.value = this._volumeSFX;
            this._gainSFX.connect(this._ctx.destination);

            this._gainBGM = this._ctx.createGain();
            this._gainBGM.gain.value = this._volumeBGM;
            this._gainBGM.connect(this._ctx.destination);

            if (this._ctx.state === "suspended") this._ctx.resume();

            // Decodifica todos os buffers brutos que já chegaram
            for (const [chave, ab] of Object.entries(this._rawBuffers)) {
                this._decodificarBuffer(chave, ab);
            }
            // Cria Blob URLs para reprodução confiável fora de user events
            this._criarBlobURLs();
        } catch(e) {
            console.warn("[AudioManager] Web Audio API indisponível:", e);
        }
    }

    _decodificarBuffer(chave, arrayBuffer) {
        if (!this._ctx) return;
        // decodeAudioData consome o ArrayBuffer; precisamos de uma cópia
        this._ctx.decodeAudioData(arrayBuffer.slice(0))
            .then(buf => { this._buffers[chave] = buf; })
            .catch(e => console.warn(`[AudioManager] Falha ao decodificar "${chave}":`, e));
    }

    // =========================================================================
    // Pool de Blob URLs â€” criado após 1ª interação com os ArrayBuffers pré-carregados
    // Permite reprodução confiável de qualquer contexto (game loop, setTimeout, etc.)
    // =========================================================================
    _criarBlobURLs() {
        this._blobURLs = this._blobURLs || {};
        for (const [chave, ab] of Object.entries(this._rawBuffers)) {
            if (this._blobURLs[chave]) continue; // já criado anteriormente
            try {
                const blob = new Blob([ab.slice(0)], { type: "audio/ogg; codecs=vorbis" });
                this._blobURLs[chave] = URL.createObjectURL(blob);
            } catch(e) {
                console.warn(`[AudioManager] Falha ao criar BlobURL para "${chave}":`, e);
            }
        }
    }

    // =========================================================================
    // FASE 3 â€” tocar(): WebAudio â†’ BlobURL â†’ new Audio() (fallback em cascata)
    // =========================================================================

    // =========================================================================
    // SFX dinâmico (efeitos de golpes do PMDO) â€” cache sob medida, fallback silencioso
    // =========================================================================
    _decodeSFX(arrayBuffer) {
        if (!this._ctx) return Promise.reject(new Error("AudioContext indisponível"));
        return this._ctx.decodeAudioData(arrayBuffer.slice(0));
    }

    // Reproduz um AudioBuffer já decodificado. Centralizado para que o primeiro
    // disparo on-demand e os seguintes usem exatamente o mesmo caminho.
    _tocarBufferSFX(buffer) {
        try {
            if (this._ctx.state === "suspended") this._ctx.resume();
            const src = this._ctx.createBufferSource();
            src.buffer = buffer;
            src.connect(this._gainSFX);
            src.start(0);
        } catch (e) {}
    }

    tocarSFX(nome) {
        if (!this._habilitado || !nome || nome === "-") return;

        const caminho = "assets/sound/Battle/" + nome + ".ogg";

        // Caminho 1: AudioBuffer já decodificado
        if (this._ctx) {
            if (this._buffers[caminho]) {
                this._tocarBufferSFX(this._buffers[caminho]);
                return;
            }
            // Caminho 2: decodifica on-demand (cache simples por caminho)
            if (!this._bufLoading) this._bufLoading = {};
            if (this._bufLoading[caminho]) {
                // A chamada que iniciou o carregamento já reproduz ao concluir.
                // Apenas aguardar aqui evita duplicar o som em chamadas simultâneas.
                return;
            }
            const promise = fetch(caminho)
                .then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.arrayBuffer(); })
                .then(ab => this._decodeSFX(ab))
                .then(buf => {
                    this._buffers[caminho] = buf;
                    this._tocarBufferSFX(buf);
                })
                .catch(e => { console.warn(`[AudioManager] SFX não carregado: ${caminho}`, e); })
                .finally(() => { delete this._bufLoading[caminho]; });
            this._bufLoading[caminho] = promise;
            return;
        }

        // Caminho 3: HTMLAudioElement fallback (antes do primeiro desbloqueio)
        try {
            const a = new Audio(caminho);
            a.volume = this._volumeSFX;
            a.play().catch(() => {});
        } catch (e) {}
    }

    /**
     * Toca um SFX pelo nome do catálogo.
     *
     * Hierarquia de reprodução:
     *   1. AudioContext + AudioBuffer  â†’ ideal, sem bloqueio de autoplay
     *   2. AudioContext sem buffer     â†’ tenta novamente em 150ms (buffer decodificando)
     *   3. Sem AudioContext            â†’ new Audio() direto (seguro pois está dentro
     *                                    do handler de evento keydown/click do usuário)
     *
     * @param {string} chave â€” nome do som (ex: "ataque", "hitNeutro")
     */
    tocar(chave) {
        if (!this._habilitado) return;

        const cfg = this._catalogo[chave];
        if (!cfg) {
            console.warn(`[AudioManager] Som desconhecido: "${chave}"`);
            return;
        }

        // Caminho 1: WebAudio com AudioBuffer decodificado â€” menor latência (ideal)
        if (this._ctx && this._buffers[chave]) {
            if (this._ctx.state === "suspended") this._ctx.resume();
            try {
                const src = this._ctx.createBufferSource();
                src.buffer = this._buffers[chave];
                src.connect(this._gainSFX);
                src.start(0);
                return;
            } catch(e) { /* cai para Caminho 2 */ }
        }

        // Caminho 2: Blob URL pronto â€” funciona de qualquer contexto (game loop, setTimeout)
        // sem nova requisição de rede (dados já em memória do fetch pré-carregado)
        const blobURL = this._blobURLs?.[chave];
        if (blobURL) {
            const a = new Audio(blobURL);
            a.volume = this._volumeSFX;
            a.play().catch(e => console.warn(`[AudioManager] BlobURL play falhou: "${chave}"`, e));
            return;
        }

        // Caminho 3: rawBuffer existe mas blobURL ainda não criado â€” cria agora e toca
        if (this._rawBuffers[chave]) {
            this._criarBlobURLs();
            const url = this._blobURLs?.[chave];
            if (url) {
                const a = new Audio(url);
                a.volume = this._volumeSFX;
                a.play().catch(() => {});
                return;
            }
        }

        // Caminho 4: fallback final â€” new Audio() com src original (válido em user events)
        try {
            const a = new Audio(cfg.src);
            a.volume = this._volumeSFX;
            a.play().catch(() => {});
        } catch(e) {}
    }

    /**
     * Toca o som de hit correto com base no multiplicador de efetividade.
     * @param {number} mult â€” resultado.multiplicador de CalculadoraCombate
     */
    tocarHitPorEfetividade(mult) {
        if      (mult === 0.0) this.tocar("hitImune");
        else if (mult >  1.0)  this.tocar("hitSuperEfetivo");
        else if (mult <  1.0)  this.tocar("hitPoucoEfetivo");
        else                   this.tocar("hitNeutro");
    }

    // =========================================================================
    // BGM â€” HTMLAudioElement com loop (mais simples e confiável para faixas longas)
    // =========================================================================

    /**
     * Inicia uma BGM em loop. Troca suavemente se já houver uma tocando.
     * @param {string} chave â€” chave do _catalogoBGM (ex: "dungeon", "bossBattle")
     */
    tocarBGM(chave) {
        if (!this._habilitado) return;
        if (this._bgmChave === chave) return;

        this.pararBGM();

        const cfg = this._catalogoBGM[chave];
        if (!cfg) {
            console.warn(`[AudioManager] BGM desconhecida: "${chave}"`);
            return;
        }

        const bgm = new Audio(cfg.src);
        bgm.loop   = true;
        bgm.volume = this._volumeBGM;
        bgm.play().catch(() => {});
        this._bgmAudio = bgm;
        this._bgmChave = chave;
    }

    /**
     * Toca uma BGM pelo NOME DO ARQUIVO (assets/music/<nome>) â€” usada para a
     * música temática de cada andar (mapa Zone â†’ Music do PMDO: data/tema_musicas.json).
     * Mantém o fade-out da BGM atual antes de iniciar a nova.
     * @param {string} nomeArquivo â€” ex: "Ambush Forest.ogg"
     */
    tocarBGMPorArquivo(nomeArquivo) {
        if (!this._habilitado || !nomeArquivo) return;
        const chave = "_tema:" + nomeArquivo;
        if (this._bgmChave === chave) return; // já está tocando este tema

        this.pararBGM();

        const src = "assets/music/" + encodeURIComponent(nomeArquivo);
        const bgm = new Audio(src);
        bgm.loop   = true;
        bgm.volume = this._volumeBGM;
        bgm.play().catch(e => console.warn(`[AudioManager] BGM do tema "${nomeArquivo}" não tocou:`, e));
        this._bgmAudio = bgm;
        this._bgmChave = chave;
    }

    /** Para a BGM com fade suave (padrão: 500ms). */
    pararBGM(fadeMs = 500) {
        if (!this._bgmAudio) return;
        const alvo = this._bgmAudio;
        const passo = alvo.volume / (fadeMs / 50);
        const timer = setInterval(() => {
            alvo.volume = Math.max(0, alvo.volume - passo);
            if (alvo.volume <= 0) { alvo.pause(); clearInterval(timer); }
        }, 50);
        this._bgmAudio = null;
        this._bgmChave = null;
    }

    // =========================================================================
    // Controles gerais
    // =========================================================================

    alternarMudo() {
        this._habilitado = !this._habilitado;
        if (this._gainSFX) this._gainSFX.gain.value = this._habilitado ? this._volumeSFX : 0;
        if (this._bgmAudio) this._bgmAudio.muted = !this._habilitado;
    }

    setVolumeSFX(v) {
        this._volumeSFX = Math.max(0, Math.min(1, v));
        if (this._gainSFX) this._gainSFX.gain.value = this._volumeSFX;
    }

    setVolumeBGM(v) {
        this._volumeBGM = Math.max(0, Math.min(1, v));
        if (this._bgmAudio) this._bgmAudio.volume = this._volumeBGM;
    }
}

// Instância global â€” acessível de qualquer módulo do jogo via window.audio
window.audio = new AudioManager();
