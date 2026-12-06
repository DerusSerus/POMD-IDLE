// --- MOTOR DOS CARDS DE EQUIPE (LIDER + 3 ALIADOS) NA LATERAL ESQUERDA (PORTRAITREND.JS) ---
class PortraitRenderer {
    constructor() {
        this.maxAliados = 3;
        this._cacheCaixaSprite = new WeakMap();
        this._slotOcupado = {};
        this._timersLimpezaSlot = {};
        this._slotsAnteriores = null;
        this._animsVertical = {};
        this.criarCardsEquipeNoDOM();
    }

    // Compatibilidade com chamadas antigas
    criarCardLiderNoDOM() {
        this.criarCardsEquipeNoDOM();
    }

    _garantirColuna() {
        let coluna = document.getElementById("coluna-cards-equipe");
        if (coluna) return coluna;
        coluna = document.createElement("div");
        coluna.id = "coluna-cards-equipe";
        const viewport = document.getElementById("viewport-principal");
        if (viewport) {
            viewport.insertBefore(coluna, viewport.firstChild);
        } else if (document.body) {
            document.body.appendChild(coluna);
        }
        return coluna;
    }

    _slotIds(i) {
        return {
            panel: `painel-aliado-${i}`,
            canvas: `miniCanvasAvatar-aliado-${i}`,
            name: `hud-aliado-nome-${i}`,
            lv: `hud-aliado-lv-${i}`,
            hpA: `hud-aliado-hp-atual-${i}`,
            hpM: `hud-aliado-hp-max-${i}`,
            barHp: `hud-aliado-barra-hp-fill-${i}`,
            barExp: `hud-aliado-barra-exp-fill-${i}`,
            expA: `hud-aliado-exp-atual-${i}`,
            expM: `hud-aliado-exp-proximo-${i}`
        };
    }

    _criarPainelAliado(coluna, i) {
        const ids = this._slotIds(i);
        if (document.getElementById(ids.panel)) return;
        const painelAliado = document.createElement("div");
        painelAliado.id = ids.panel;
        painelAliado.className = "painel-membro-pmd painel-aliado-slot vazio";
        this._slotOcupado[i] = false;
        painelAliado.innerHTML = `
            <div class="caixa-mini-avatar">
                <canvas id="${ids.canvas}" class="miniCanvasAvatar" width="44" height="52"></canvas>
                <span id="held-quadro-aliado-${i}" class="quadro-item-held" hidden><img id="held-img-aliado-${i}" alt=""></span>
            </div>
            <div class="hud-bloco-textos">
                <div class="hud-nome-poke" id="${ids.name}">---</div>
                <div class="hud-stats-linha">
                    <div class="hud-linha-hp">
                        <span class="hud-rotulo-lv">Lv. <span id="${ids.lv}">-</span></span>
                        <span><span class="hud-rotulo-hp">HP</span><span class="hud-hp-numeros"><span id="${ids.hpA}">0</span>/<span id="${ids.hpM}">0</span></span></span>
                    </div>
                    <div class="hud-barra" title="HP">
                        <div class="hud-barra-fill hud-barra-hp" id="${ids.barHp}"></div>
                    </div>
                    <div class="hud-barra hud-barra-fina" title="EXP">
                        <div class="hud-barra-fill hud-barra-exp" id="${ids.barExp}" style="width: 0%"></div>
                    </div>
                    <div class="hud-linha-exp">
                        <span class="hud-rotulo-exp">EXP</span>
                        <span class="hud-exp-numeros"><span id="${ids.expA}">0</span>/<span id="${ids.expM}">0</span></span>
                    </div>
                </div>
            </div>
        `;
        coluna.appendChild(painelAliado);
    }

    criarCardsEquipeNoDOM() {
        let estilo = document.getElementById("estilo-card-portatil-pmd");
        if (!estilo) {
            estilo = document.createElement("style");
            estilo.id = "estilo-card-portatil-pmd";
            document.head.appendChild(estilo);
        }
        estilo.textContent = `
            /* Coluna de cards da equipe (lider + 3 aliados) */
            #coluna-cards-equipe {
                display: none;
                flex-direction: column;
                gap: 8px;
                align-items: stretch;
                width: 212px;
                flex-shrink: 0;
                padding-left: 14px;
                margin-left: -14px;
                padding-bottom: 18px;
                overflow: hidden;
            }
            .painel-membro-pmd {
                position: relative;
                z-index: 1;
                width: 212px; min-height: 112px;
                background: linear-gradient(145deg, rgba(22, 46, 68, 0.97), rgba(10, 24, 40, 0.97));
                border: 3px solid #397b9d;
                outline: 1px solid #a6dce8;
                outline-offset: -3px;
                border-radius: 4px;
                box-sizing: border-box; padding: 8px 10px;
                display: flex; flex-direction: row; gap: 10px;
                align-items: center; font-family: 'Press Start 2P', monospace;
                color: #fff; box-shadow: inset 0 0 0 2px rgba(5, 16, 28, .8), -5px 5px 15px rgba(0,0,0,0.6);
                text-shadow: 1.5px 1.5px #000;
            }
            /* Cards de aliados retrateis: deslizam em linha reta puramente horizontal
               para a direita quando a vaga esta livre, sem alterar altura nem subir.
               O card do lider (#painel-lider-pmd) nao usa esta classe e fica sempre visivel. */
            .painel-aliado-slot {
                transform: translateX(0);
                opacity: 1;
                pointer-events: auto;
                will-change: transform, opacity;
                transition:
                    transform 0.3s cubic-bezier(0.22, 1, 0.36, 1),
                    opacity 0.22s ease;
            }
            .painel-aliado-slot.vazio {
                transform: translateX(108%);
                opacity: 0;
                pointer-events: none;
            }
            .hud-bloco-textos { display: flex; flex-direction: column; gap: 4px; text-align: left; justify-content: center; flex: 1; min-width: 0; }
            .hud-nome-poke { font-size: 8.5px; color: #fff; font-weight: bold; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
            .hud-stats-linha { font-size: 7.5px; color: #fff; display: flex; flex-direction: column; gap: 3px; }
            .hud-hp-numeros { color: #00ffcc; font-size: 8px; font-weight: bold; }
            .hud-linha-hp { display: flex; flex-direction: row; justify-content: space-between; align-items: baseline; gap: 6px; }
            .hud-rotulo-lv { white-space: nowrap; font-size: 10px; font-weight: bold; color: #ffe67a; text-shadow: 1px 1px #000; }
            .hud-linha-exp { display: flex; flex-direction: row; justify-content: space-between; align-items: baseline; margin-top: 1px; }
            .hud-rotulo-exp { color: #22c8e0; font-weight: bold; font-size: 6px; }
            .hud-exp-numeros { color: #8af4ff; font-size: 7px; font-weight: bold; }
            .hud-rotulo-hp { color: #ffcc00; font-weight: bold; font-size: 6px; margin-right: 3px; }
            .hud-barra {
                position: relative; width: 100%; height: 8px;
                background: rgba(0, 0, 0, 0.62);
                border: 1px solid rgba(166, 220, 232, 0.55);
                border-radius: 2px; overflow: hidden;
                box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.85);
            }
            .hud-barra-fina { height: 6px; }
            .hud-barra-fill { display: block; height: 100%; width: 0%; transition: width 0.25s ease; }
            .hud-barra-hp         { background: linear-gradient(180deg, #8aff9a 0%, #2fce52 45%, #17a03a 100%); }
            .hud-barra-hp.media   { background: linear-gradient(180deg, #ffe97c 0%, #f5c531 45%, #d69b18 100%); }
            .hud-barra-hp.baixa   { background: linear-gradient(180deg, #ff9c7c 0%, #f5433f 45%, #c0271f 100%); }
            .hud-barra-exp        { background: linear-gradient(180deg, #8af4ff 0%, #22c8e0 45%, #0f8aa6 100%); }
            .hud-linha-status { display: none; flex-direction: row; justify-content: flex-start; align-items: center; margin-top: 2px; }
            .hud-status { display: inline-block; padding: 1px 6px; border-radius: 3px; background: #6b2f7a; color: #e9b3ff; font-size: 6px; font-weight: bold; letter-spacing: 1px; border: 1px solid #b466d6; }
            .hud-status.ativo { background: #7c1d1d; color: #ffd6d6; border-color: #ff5555; animation: pulso-veneno 1s infinite alternate; }
            @keyframes pulso-veneno { from { box-shadow: 0 0 2px #ff5555; } to { box-shadow: 0 0 8px #ff5555; } }
            .caixa-mini-avatar {
                width: 44px; height: 52px;
                background: #ffebaa;
                box-sizing: border-box; display: flex;
                align-items: center; justify-content: center;
                position: relative; overflow: hidden; flex-shrink: 0;
                border-radius: 4px;
                box-shadow: inset 0 0 0 2px #f8e0a0;
            }
            .miniCanvasAvatar {
                width: 44px; height: 52px;
                image-rendering: pixelated;
                image-rendering: crisp-edges;
                background: transparent;
                margin: 0; padding: 0; border: none;
            }
            .quadro-item-held {
                position: absolute; right: 1px; bottom: 1px;
                width: 16px; height: 16px;
                border: 1px solid #f5a742;
                background: #08131f;
                display: grid; place-items: center; line-height: 0;
                z-index: 2;
            }
            .quadro-item-held[hidden] { display: none; }
            .quadro-item-held.preso { border-color: #ef6c6c; }
            .quadro-item-held img { width: 14px; height: 14px; image-rendering: pixelated; }
        `;

        const coluna = this._garantirColuna();

        // Card do lider (IDs preservados para compatibilidade com HUD/jogo)
        if (!document.getElementById("painel-lider-pmd")) {
            const painel = document.createElement("div");
            painel.id = "painel-lider-pmd";
            painel.className = "painel-membro-pmd";
            painel.style.display = "none";
            painel.innerHTML = `
                <div id="caixa-mini-avatar" class="caixa-mini-avatar">
                    <canvas id="miniCanvasAvatar" class="miniCanvasAvatar" width="44" height="52"></canvas>
                    <span id="held-quadro-lider" class="quadro-item-held" hidden><img id="held-img-lider" alt=""></span>
                </div>
                <div class="hud-bloco-textos">
                    <div class="hud-nome-poke" id="hud-txt-nome">LIDER</div>
                    <div class="hud-stats-linha">
                        <div class="hud-linha-hp">
                            <span class="hud-rotulo-lv">Lv. <span id="hud-txt-lv">0</span></span>
                            <span><span class="hud-rotulo-hp">HP</span><span class="hud-hp-numeros"><span id="hud-txt-hp-atual">0</span>/<span id="hud-txt-hp-max">0</span></span></span>
                        </div>
                        <div class="hud-barra" title="HP">
                            <div class="hud-barra-fill hud-barra-hp" id="hud-barra-hp-fill"></div>
                        </div>
                        <div class="hud-barra hud-barra-fina" title="EXP">
                            <div class="hud-barra-fill hud-barra-exp" id="hud-barra-exp-fill" style="width: 0%"></div>
                        </div>
                        <div class="hud-linha-exp">
                            <span class="hud-rotulo-exp">EXP</span>
                            <span class="hud-exp-numeros"><span id="hud-txt-exp-atual">0</span>/<span id="hud-txt-exp-proximo">0</span></span>
                        </div>
                        <div class="hud-linha-status" id="hud-linha-status">
                            <span class="hud-status" id="hud-status"></span>
                        </div>
                    </div>
                </div>
            `;
            coluna.appendChild(painel);
        }

        // 3 slots de aliados (predefinidos)
        for (let i = 1; i <= this.maxAliados; i++) {
            this._criarPainelAliado(coluna, i);
        }
    }

    _obterAliadosSlots(listaFonte, listaFallback) {
        // Durante o lobby sem sessao ativa, a cena da casa fornece as folhas de
        // sprite; se window.listaAliados tiver DTOs sem folha, mescla com os
        // atores da casa para manter os portraits sempre visiveis.
        const lista = Array.isArray(listaFonte)
            ? listaFonte
            : (Array.isArray(window.listaAliados) ? window.listaAliados : []);
        const fallback = Array.isArray(listaFallback) ? listaFallback.filter(a => a && !a.naBase) : [];
        const usadosFallback = new Set();

        const resolverComFolha = (entidade, pos) => {
            if (!entidade || this._folhaPronta(entidade) || !fallback.length) return entidade;
            const chave = String(entidade.nome || '').toLowerCase();
            let ator = fallback[pos];
            if (!ator || usadosFallback.has(ator) || String(ator.nome || '').toLowerCase() !== chave) {
                ator = fallback.find(f => !usadosFallback.has(f) && String(f.nome || '').toLowerCase() === chave);
            }
            if (!ator) return entidade;
            usadosFallback.add(ator);
            return Object.assign({}, ator, entidade, {
                animationSheets: ator.animationSheets,
                config: entidade.config || ator.config,
                sheetAtual: ator.sheetAtual || entidade.sheetAtual,
                fw: ator.fw || entidade.fw,
                fh: ator.fh || entidade.fh,
                acaoAtual: ator.acaoAtual || entidade.acaoAtual,
                linha: Number.isFinite(entidade.linha) ? entidade.linha : ator.linha,
                coluna: Number.isFinite(entidade.coluna) ? entidade.coluna : ator.coluna
            });
        };

        const vivos = [];
        const agora = Date.now();
        for (let i = 0; i < lista.length; i++) {
            const a = lista[i];
            if (a && !a.estaMorrendo && !a.dead && !a.caidoNaDungeon && !(Number(a._ocultarHudAte) > agora)) {
                vivos.push(resolverComFolha(a, vivos.length));
            }
        }
        if (!vivos.length && !Array.isArray(listaFonte) && fallback.length) {
            for (let i = 0; i < fallback.length; i++) {
                const a = fallback[i];
                if (a && !a.estaMorrendo && !a.dead && !a.caidoNaDungeon && !(Number(a._ocultarHudAte) > agora)) {
                    vivos.push(a);
                }
            }
        }
        const slots = [null, null, null];
        for (let i = 0; i < this.maxAliados; i++) slots[i] = vivos[i] || null;
        return slots;
    }

    _obterVidaAtual(entidade) {
        if (!entidade) return 0;
        if (typeof entidade.hpAtual === "number") return entidade.hpAtual;
        if (typeof window !== "undefined" && entidade === window.player && typeof window.heroiHP === "number") return window.heroiHP;
        if (typeof entidade._hpAtualDe === "function") return entidade._hpAtualDe(entidade);
        return 0;
    }

    _limparRetrato(canvasId) {
        const miniCanvas = (typeof canvasId === 'string') ? document.getElementById(canvasId) : canvasId;
        const miniCtx = miniCanvas ? miniCanvas.getContext("2d") : null;
        if (!miniCtx) return;
        if (miniCanvas.width !== 44 || miniCanvas.height !== 52) {
            miniCanvas.width = 44;
            miniCanvas.height = 52;
        }
        miniCtx.imageSmoothingEnabled = false;
        miniCtx.clearRect(0, 0, 44, 52);
        const gradienteAvatar = miniCtx.createLinearGradient(0, 0, 44, 52);
        gradienteAvatar.addColorStop(0, "#ffebaa");
        gradienteAvatar.addColorStop(1, "#ffb84d");
        miniCtx.fillStyle = gradienteAvatar;
        miniCtx.fillRect(0, 0, 44, 52);
        miniCtx.strokeStyle = "#f8e0a0";
        miniCtx.lineWidth = 2;
        miniCtx.strokeRect(1, 1, 42, 50);
    }

    // Desenha o retrato em um canvas ja existente (usado pelos cards da aba de
    // organizacao). Aceita tanto um id quanto o proprio elemento canvas.
    desenharRetrato(canvas, personagem) {
        this._desenharRetrato(canvas, personagem);
    }

    _desenharRetrato(canvasId, personagem) {
        const miniCanvas = (typeof canvasId === 'string') ? document.getElementById(canvasId) : canvasId;
        const miniCtx = miniCanvas ? miniCanvas.getContext("2d") : null;
        if (!miniCtx || !personagem) {
            this._limparRetrato(miniCanvas);
            return;
        }

        const cfg = (personagem.config && typeof personagem.config === "object") ? personagem.config : {};
        const idleCfg = cfg.Idle || null;
        const sheet = (personagem.animationSheets && (personagem.animationSheets.Idle || personagem.animationSheets.Walk || personagem.animationSheets.Attack))
            || personagem.sheetAtual || null;
        if (!sheet || !sheet.complete || sheet.naturalWidth === 0) {
            this._limparRetrato(miniCanvas);
            if (sheet && !sheet.complete && typeof sheet.addEventListener === "function") {
                const chavePend = (typeof canvasId === "string" ? canvasId : (miniCanvas && miniCanvas.id) || "canvas") + "|" + (sheet.src || "");
                if (!this._retratosPendentes) this._retratosPendentes = new Set();
                if (!this._retratosPendentes.has(chavePend)) {
                    this._retratosPendentes.add(chavePend);
                    sheet.addEventListener("load", () => {
                        this._retratosPendentes.delete(chavePend);
                        try { this._desenharRetrato(canvasId, personagem); } catch (_) { }
                    }, { once: true });
                }
            }
            return;
        }

        const fwReal = Math.max(1, Math.trunc((idleCfg && idleCfg.width) || personagem.fw || 24));
        const fhReal = Math.max(1, Math.trunc((idleCfg && idleCfg.height) || personagem.fh || 32));

        if (miniCanvas.width !== 44 || miniCanvas.height !== 52) {
            miniCanvas.width = 44;
            miniCanvas.height = 52;
        }

        miniCtx.imageSmoothingEnabled = false;
        miniCtx.clearRect(0, 0, 44, 52);

        const gradienteAvatar = miniCtx.createLinearGradient(0, 0, 44, 52);
        gradienteAvatar.addColorStop(0, "#ffebaa");
        gradienteAvatar.addColorStop(1, "#ffb84d");
        miniCtx.fillStyle = gradienteAvatar;
        miniCtx.fillRect(0, 0, 44, 52);

        // Usa a pose Idle para evitar quebrar o recorte quando o personagem anda/ataca
        // (sheet, tamanho de frame e coluna de outras animacoes diferem do Idle).
        const emIdle = (personagem.acaoAtual === "Idle" && personagem.sheetAtual === sheet);
        let colunaFrame = emIdle ? (personagem.coluna || 0) : 0;
        const framesIdle = Math.max(1, (idleCfg && idleCfg.frames) ? idleCfg.frames : 1);
        if (colunaFrame >= framesIdle) colunaFrame = 0;
        const colunasDisp = Math.max(1, Math.floor(sheet.naturalWidth / fwReal));
        colunaFrame = Math.max(0, Math.min(colunaFrame, colunasDisp - 1));

        let linha = Number.isFinite(personagem.linha) ? Math.trunc(personagem.linha) : 0;
        const linhasDisp = Math.max(1, Math.floor(sheet.naturalHeight / fhReal));
        linha = Math.max(0, Math.min(linha, linhasDisp - 1));

        const sx = colunaFrame * fwReal;
        const sy = linha * fhReal;
        const margem = 2;
        const areaW = 44 - margem * 2;
        const areaH = 52 - margem * 2;

        if (fwReal <= 44 && fhReal <= 52) {
            const posX = Math.floor((44 - fwReal) / 2);
            const posY = Math.floor((52 - fhReal) / 2);
            try {
                miniCtx.drawImage(
                    sheet,
                    sx, sy, fwReal, fhReal,
                    posX, posY, fwReal, fhReal
                );
            } catch (_) {
                this._limparRetrato(miniCanvas);
                return;
            }
        } else {
            // Quando o frame e maior que o quadrado amarelo (44x52), mede o
            // conteudo opaco para centralizar em 1:1 sem encolher a pixel art
            // e garante dy >= margem para nao cortar o topo da sprite.
            const caixa = this._medirCaixaOpaca(sheet, sx, sy, fwReal, fhReal);
            const recorteX = caixa ? sx + caixa.x : sx;
            const recorteY = caixa ? sy + caixa.y : sy;
            const recorteW = caixa ? caixa.w : fwReal;
            const recorteH = caixa ? caixa.h : fhReal;
            const posX = Math.floor((44 - recorteW) / 2);
            const posY = Math.max(margem, Math.floor((52 - recorteH) / 2));
            try {
                miniCtx.drawImage(
                    sheet,
                    recorteX, recorteY, recorteW, recorteH,
                    posX, posY, recorteW, recorteH
                );
            } catch (_) {
                this._limparRetrato(miniCanvas);
                return;
            }
        }

        miniCtx.strokeStyle = "#f8e0a0";
        miniCtx.lineWidth = 2;
        miniCtx.strokeRect(1, 1, 42, 50);
    }

    _medirCaixaOpaca(sheet, sx, sy, fw, fh) {
        if (!sheet || typeof document === "undefined" || typeof document.createElement !== "function") return null;
        let porFrame = this._cacheCaixaSprite.get(sheet);
        if (!porFrame) {
            porFrame = new Map();
            this._cacheCaixaSprite.set(sheet, porFrame);
        }
        const chave = `${sx},${sy},${fw},${fh}`;
        if (porFrame.has(chave)) return porFrame.get(chave);

        let resultado = null;
        try {
            const temp = document.createElement("canvas");
            temp.width = fw;
            temp.height = fh;
            const tctx = temp.getContext && temp.getContext("2d");
            if (tctx && typeof tctx.getImageData === "function") {
                tctx.drawImage(sheet, sx, sy, fw, fh, 0, 0, fw, fh);
                const dados = tctx.getImageData(0, 0, fw, fh).data;
                let minX = fw, minY = fh, maxX = -1, maxY = -1;
                for (let y = 0; y < fh; y++) {
                    for (let x = 0; x < fw; x++) {
                        if (dados[(y * fw + x) * 4 + 3] > 0) {
                            if (x < minX) minX = x;
                            if (x > maxX) maxX = x;
                            if (y < minY) minY = y;
                            if (y > maxY) maxY = y;
                        }
                    }
                }
                if (maxX >= minX && maxY >= minY) {
                    resultado = { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1 };
                }
            }
        } catch (_) {
            resultado = null;
        }
        porFrame.set(chave, resultado);
        return resultado;
    }

    // Quadradinho do item segurado sobre o retrato (lider e aliados).
    _atualizarQuadroItem(idQuadro, idImg, entidade) {
        const quadro = document.getElementById(idQuadro);
        const img = document.getElementById(idImg);
        if (!quadro || !img) return;

        const hs = window.HeldSystem;
        const id = (hs && typeof hs.getHeldId === 'function' ? hs.getHeldId(entidade) : null)
            || (typeof entidade?.equipadoItem === 'string' ? entidade.equipadoItem : null);

        const esconder = () => {
            quadro.hidden = true;
            img.removeAttribute('src');
            delete quadro.dataset.sprite;
        };

        if (!id) { esconder(); return; }

        const dados = window.ITENS_PMDO && window.ITENS_PMDO[id];
        if (!dados || !dados.sprite) { esconder(); return; }

        const preso = !!(hs && typeof hs.isHeldCursed === 'function' && hs.isHeldCursed(entidade));
        if (quadro.dataset.sprite !== dados.sprite) {
            img.src = 'assets/itens/' + dados.sprite + '.png';
            quadro.dataset.sprite = dados.sprite;
        }
        quadro.title = (dados.nomePt || dados.nomeEn || id) + (preso ? ' [PRESO]' : '');
        quadro.classList.toggle('preso', preso);
        quadro.hidden = false;
    }

    _limparConteudoAliadoSlot(i) {
        const ids = this._slotIds(i);
        const setTxt = (id, v) => { const el = document.getElementById(id); if (el) el.innerText = v; };
        setTxt(ids.name, "---");
        setTxt(ids.lv, "-");
        setTxt(ids.hpA, "0");
        setTxt(ids.hpM, "0");
        setTxt(ids.expA, "0");
        setTxt(ids.expM, "0");
        const barraHp = document.getElementById(ids.barHp);
        if (barraHp) {
            barraHp.style.width = "0%";
            barraHp.classList.remove("media", "baixa");
        }
        const barraExp = document.getElementById(ids.barExp);
        if (barraExp) barraExp.style.width = "0%";
        this._limparRetrato(ids.canvas);
        this._atualizarQuadroItem('held-quadro-aliado-' + i, 'held-img-aliado-' + i, null);
    }

    _atualizarCardAliadoSlot(i, aliado, ocultacaoImediata) {
        const ids = this._slotIds(i);
        const painel = document.getElementById(ids.panel);
        if (!painel) return;

        if (!aliado) {
            const estavaOcupado = !!this._slotOcupado[i];
            this._slotOcupado[i] = false;
            if (this._timersLimpezaSlot[i]) {
                clearTimeout(this._timersLimpezaSlot[i]);
                this._timersLimpezaSlot[i] = null;
            }
            if (ocultacaoImediata) {
                // O ocupante deste slot subiu para outro card: esconde sem duplicar o sprite deslizando.
                const prevTrans = painel.style ? painel.style.transition : "";
                if (painel.style) painel.style.transition = "none";
                painel.classList.add("vazio");
                this._limparConteudoAliadoSlot(i);
                if (painel.style && typeof requestAnimationFrame === "function") {
                    requestAnimationFrame(() => { painel.style.transition = prevTrans; });
                } else if (painel.style) {
                    painel.style.transition = prevTrans;
                }
                return;
            }
            painel.classList.add("vazio");
            if (estavaOcupado && typeof setTimeout === "function") {
                // Mantem o retrato/dados do Pokemon visiveis enquanto o card desliza para a direita.
                this._timersLimpezaSlot[i] = setTimeout(() => {
                    this._timersLimpezaSlot[i] = null;
                    if (!this._slotOcupado[i]) this._limparConteudoAliadoSlot(i);
                }, 340);
            } else {
                this._limparConteudoAliadoSlot(i);
            }
            return;
        }

        if (this._timersLimpezaSlot[i]) {
            clearTimeout(this._timersLimpezaSlot[i]);
            this._timersLimpezaSlot[i] = null;
        }
        this._slotOcupado[i] = true;
        painel.classList.remove("vazio");
        const setTxt = (id, v) => { const el = document.getElementById(id); if (el) el.innerText = v; };
        const nome = String(aliado.nome || "ALIADO").toUpperCase();
        const nivel = Math.max(1, Math.trunc(Number(aliado.nivel) || 1));
        const hpMax = (typeof aliado.obterVidaMaxima === "function") ? aliado.obterVidaMaxima() : Math.max(1, Number(aliado.vidaMaximaBase) || 1);
        const hpAtual = Math.max(0, Math.min(hpMax, Math.trunc(Number(this._obterVidaAtual(aliado)) || 0)));

        setTxt(ids.name, nome);
        setTxt(ids.lv, String(nivel));
        setTxt(ids.hpA, String(hpAtual));
        setTxt(ids.hpM, String(hpMax));

        const barraHp = document.getElementById(ids.barHp);
        if (barraHp) {
            const pct = hpMax > 0 ? Math.max(0, Math.min(100, (hpAtual / hpMax) * 100)) : 0;
            barraHp.style.width = pct + "%";
            barraHp.classList.toggle("media", pct <= 50 && pct > 20);
            barraHp.classList.toggle("baixa", pct <= 20);
        }

        const expAtual = Math.max(0, Math.trunc(Number(aliado.expAtual) || 0));
        const expMax = Math.max(1, Math.trunc(Number(aliado.expProximoNivel) || 1));
        const barraExp = document.getElementById(ids.barExp);
        if (barraExp) {
            const pctExp = expMax > 0 ? Math.max(0, Math.min(100, (expAtual / expMax) * 100)) : 0;
            barraExp.style.width = pctExp + "%";
        }
        setTxt(ids.expA, String(expAtual));
        setTxt(ids.expM, String(expMax));

        this._desenharRetrato(ids.canvas, aliado);
        this._atualizarQuadroItem('held-quadro-aliado-' + i, 'held-img-aliado-' + i, aliado);
    }

    // No lobby com checkpoint, sincronizarTimeComSave poe DTOs em
    // window.player/listaAliados: eles tem nome/HP/EXP, mas nenhuma folha de
    // sprite. A cena do lobby, por sua vez, ja tem Personagens com as folhas
    // carregadas. Usar o DTO aqui desenhava os quatro cards com fundo vazio.
    _folhaPronta(entidade) {
        if (!entidade || !entidade.animationSheets) return false;
        const folha = entidade.animationSheets.Idle || entidade.animationSheets.Walk
            || entidade.animationSheets.Attack;
        return !!(folha && folha.complete !== false && folha.naturalWidth !== 0);
    }

    _chaveIdentidadeSlot(entidade) {
        if (!entidade || !entidade.nome) return null;
        const nome = String(entidade.nome).trim().toLowerCase();
        const nivel = Math.max(0, Math.trunc(Number(entidade.nivel) || 0));
        return {
            nome,
            exata: nome + "|" + nivel + "|" + Math.max(0, Math.trunc(Number(entidade.expAtual) || 0))
        };
    }

    _painelDoSlot(indice) {
        return document.getElementById(indice === 0 ? "painel-lider-pmd" : this._slotIds(indice).panel);
    }

    _animarDeslocamentoVertical(destIdx, origIdx) {
        const painelDest = this._painelDoSlot(destIdx);
        if (!painelDest || typeof painelDest.animate !== "function") return;
        const painelOrig = this._painelDoSlot(origIdx);
        let deltaY = (origIdx - destIdx) * 120;
        if (painelOrig && typeof painelOrig.getBoundingClientRect === "function"
            && typeof painelDest.getBoundingClientRect === "function") {
            const rOrig = painelOrig.getBoundingClientRect();
            const rDest = painelDest.getBoundingClientRect();
            if (rOrig && rDest && rOrig.height > 0 && rDest.height > 0) {
                deltaY = Math.round(rOrig.top - rDest.top);
            }
        }
        if (!deltaY) return;
        if (this._animsVertical[destIdx]) {
            try { this._animsVertical[destIdx].cancel(); } catch (_) {}
        }
        const subindo = deltaY > 0;
        if (painelDest.style) painelDest.style.zIndex = subindo ? "3" : "2";
        try {
            const anim = painelDest.animate(
                [
                    { transform: `translateY(${deltaY}px)` },
                    { transform: "translateY(0px)" }
                ],
                { duration: 280, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }
            );
            this._animsVertical[destIdx] = anim;
            const limpar = () => {
                if (this._animsVertical[destIdx] === anim) {
                    this._animsVertical[destIdx] = null;
                    if (painelDest.style) painelDest.style.zIndex = "";
                }
            };
            anim.onfinish = limpar;
            anim.oncancel = limpar;
        } catch (_) {
            if (painelDest.style) painelDest.style.zIndex = "";
        }
    }

    // Detecta quais Pokemon trocaram de slot (ex.: aliado de baixo subindo quando
    // o de cima sai, ou reordenacao SUBIR/DESCER/LIDER) para animar no eixo Y.
    _calcularMovimentosVerticais(novosIds) {
        const movs = [];
        const origensMigradas = new Set();
        const antigos = this._slotsAnteriores;
        if (!Array.isArray(antigos)) return { movs, origensMigradas };

        const usadosOrigem = new Set();
        // Primeiro marca quem permaneceu no mesmo slot (nao precisa mover).
        for (let i = 0; i < novosIds.length; i++) {
            const novo = novosIds[i];
            const ant = antigos[i];
            if (novo && ant && (novo.exata === ant.exata || novo.nome === ant.nome)) {
                usadosOrigem.add(i);
            }
        }
        // Para slots cujo ocupante mudou, procura de qual slot anterior ele veio.
        for (let dest = 0; dest < novosIds.length; dest++) {
            const novo = novosIds[dest];
            if (!novo || usadosOrigem.has(dest)) continue;
            let orig = -1;
            for (let j = 0; j < antigos.length; j++) {
                if (usadosOrigem.has(j) || !antigos[j]) continue;
                if (antigos[j].exata === novo.exata) { orig = j; break; }
            }
            if (orig < 0) {
                for (let j = 0; j < antigos.length; j++) {
                    if (usadosOrigem.has(j) || !antigos[j]) continue;
                    if (antigos[j].nome === novo.nome) { orig = j; break; }
                }
            }
            if (orig >= 0 && orig !== dest) {
                usadosOrigem.add(orig);
                origensMigradas.add(orig);
                movs.push({ dest, orig });
            }
        }
        return { movs, origensMigradas };
    }

    atualizarMiniaturaLider(forcar, fallback) {
        if (!window.jogoIniciado && !forcar) return;

        const coluna = document.getElementById("coluna-cards-equipe");
        if (coluna) coluna.style.display = "flex";
        const painelLider = document.getElementById("painel-lider-pmd");
        if (painelLider) painelLider.style.display = "flex";

        const usarPreview = !!(fallback && fallback.substituir === true);
        const atoresLobby = (!window.jogoIniciado && window.lobbyCena && Array.isArray(window.lobbyCena.atores))
            ? window.lobbyCena.atores
            : null;
        const fallbackEfetivo = fallback || (atoresLobby && atoresLobby.length
            ? { lider: atoresLobby[0], aliados: atoresLobby.slice(1) }
            : null);

        // Apos refresh ou saida da dungeon, window.player/listaAliados podem
        // estar com DTOs sem folha; o fallback usa os atores da casa com folha.
        // No modo preview (organizacao de equipe), fallback substitui a memoria.
        const liderMemoria = window.player || (fallbackEfetivo && fallbackEfetivo.lider) || null;
        const liderFallback = fallbackEfetivo && fallbackEfetivo.lider;
        const lider = usarPreview
            ? (liderFallback || null)
            : (this._folhaPronta(liderMemoria) ? liderMemoria
                : (this._folhaPronta(liderFallback) ? liderFallback : liderMemoria));
        if (lider) {
            this._desenharRetrato("miniCanvasAvatar", lider);
            this._atualizarQuadroItem('held-quadro-lider', 'held-img-lider', lider);
            const nomeEl = document.getElementById("hud-txt-nome");
            const lvEl = document.getElementById("hud-txt-lv");
            if (nomeEl && lider.nome) nomeEl.innerText = String(lider.nome).toUpperCase();
            if (lvEl && Number.isFinite(lider.nivel)) lvEl.innerText = String(lider.nivel);
            // HP/EXP: no lobby (sem window.player) o HUD nao atualiza; preenche do ator.
            const hpAtualL = Math.max(0, Number(typeof lider._hpAtualDe === 'function' ? lider._hpAtualDe(lider) : lider.hpAtual) || 0);
            const hpMaxL = Math.max(1, Number(typeof lider.obterVidaMaxima === 'function' ? lider.obterVidaMaxima() : lider.vidaMaximaBase) || 1);
            const hpTxtA = document.getElementById('hud-txt-hp-atual');
            const hpTxtM = document.getElementById('hud-txt-hp-max');
            if (hpTxtA) hpTxtA.innerText = String(hpAtualL);
            if (hpTxtM) hpTxtM.innerText = String(hpMaxL);
            const barraHp = document.getElementById('hud-barra-hp-fill');
            if (barraHp) {
                const pct = hpMaxL > 0 ? Math.max(0, Math.min(100, (hpAtualL / hpMaxL) * 100)) : 0;
                barraHp.style.width = pct + '%';
                barraHp.classList.toggle('media', pct <= 50 && pct > 20);
                barraHp.classList.toggle('baixa', pct <= 20);
            }
            const expAtual = Math.max(0, Number(lider.expAtual) || 0);
            const expMax = Math.max(1, Number(lider.expProximoNivel) || 1);
            const barraExp = document.getElementById('hud-barra-exp-fill');
            const expTxtA = document.getElementById('hud-txt-exp-atual');
            const expTxtM = document.getElementById('hud-txt-exp-proximo');
            if (barraExp) barraExp.style.width = (expMax > 0 ? Math.max(0, Math.min(100, (expAtual / expMax) * 100)) : 0) + '%';
            if (expTxtA) expTxtA.innerText = String(expAtual);
            if (expTxtM) expTxtM.innerText = String(expMax);
        } else {
            this._limparRetrato("miniCanvasAvatar");
            this._atualizarQuadroItem('held-quadro-lider', 'held-img-lider', null);
        }

        const slotsFallback = fallbackEfetivo && Array.isArray(fallbackEfetivo.aliados)
            ? fallbackEfetivo.aliados
            : null;
        const slots = usarPreview
            ? this._obterAliadosSlots(slotsFallback || [], null)
            : this._obterAliadosSlots(null, slotsFallback);

        const novosIds = [
            this._chaveIdentidadeSlot(lider),
            ...slots.map(s => this._chaveIdentidadeSlot(s))
        ];
        const { movs, origensMigradas } = this._calcularMovimentosVerticais(novosIds);

        for (let i = 0; i < this.maxAliados; i++) {
            const slotIdx = i + 1;
            const ocultacaoImediata = !slots[i] && origensMigradas.has(slotIdx);
            this._atualizarCardAliadoSlot(slotIdx, slots[i], ocultacaoImediata);
        }

        for (const m of movs) {
            this._animarDeslocamentoVertical(m.dest, m.orig);
        }
        this._slotsAnteriores = novosIds;
    }
}

window.portraitRend = new PortraitRenderer();
