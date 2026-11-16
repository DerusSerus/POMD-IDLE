// --- MOTOR ABSOLUTO DO CARD LATERAL ESQUERDO (PORTRAITREND.JS) ---
class PortraitRenderer {
    constructor() {
        // Injeta a estrutura de madeira clássica de Explorers of Sky na lateral esquerda
        this.criarCardLiderNoDOM();
    }

    criarCardLiderNoDOM() {
        if (document.getElementById("painel-lider-pmd")) return;

        let estilo = document.createElement("style");
        estilo.id = "estilo-card-portatil-pmd";
        estilo.innerHTML = `
            /* CARD DA ESQUERDA: Moldura de madeira marrom escura clássica de Explorers of Sky */
            #painel-lider-pmd {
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
                text-shadow: 1.5px 1.5px #000; display: none;
            }
            .hud-bloco-textos { display: flex; flex-direction: column; gap: 4px; text-align: left; justify-content: center; flex: 1; min-width: 0; }
            .hud-nome-poke { font-size: 8.5px; color: #fff; font-weight: bold; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
            .hud-stats-linha { font-size: 7.5px; color: #fff; display: flex; flex-direction: column; gap: 3px; }
            .hud-hp-numeros { color: #00ffcc; font-size: 8px; font-weight: bold; }

            /* LINHA SUPERIOR: Nível (esquerda) + números de HP (direita) */
            .hud-linha-hp { display: flex; flex-direction: row; justify-content: space-between; align-items: baseline; gap: 6px; }
            .hud-rotulo-lv { white-space: nowrap; font-size: 10px; font-weight: bold; color: #ffe67a; text-shadow: 1px 1px #000; }
            .hud-linha-exp { display: flex; flex-direction: row; justify-content: space-between; align-items: baseline; margin-top: 1px; }
            .hud-rotulo-exp { color: #22c8e0; font-weight: bold; font-size: 6px; }
            .hud-exp-numeros { color: #8af4ff; font-size: 7px; font-weight: bold; }
            .hud-rotulo-hp { color: #ffcc00; font-weight: bold; font-size: 6px; margin-right: 3px; }

            /* BARRAS HP / EXP — pixeladas, afundadas no card (estilo clássico) */
            .hud-barra {
                position: relative; width: 100%; height: 8px;
                background: rgba(0, 0, 0, 0.62);
                border: 1px solid rgba(166, 220, 232, 0.55);
                border-radius: 2px; overflow: hidden;
                box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.85);
            }
            .hud-barra-fina { height: 6px; }
            .hud-barra-fill {
                display: block; height: 100%; width: 100%;
                transition: width 0.25s ease;
            }
            .hud-barra-hp         { background: linear-gradient(180deg, #8aff9a 0%, #2fce52 45%, #17a03a 100%); }
            .hud-barra-hp.media   { background: linear-gradient(180deg, #ffe97c 0%, #f5c531 45%, #d69b18 100%); }
            .hud-barra-hp.baixa   { background: linear-gradient(180deg, #ff9c7c 0%, #f5433f 45%, #c0271f 100%); }
            .hud-barra-exp        { background: linear-gradient(180deg, #8af4ff 0%, #22c8e0 45%, #0f8aa6 100%); }
            /* Linha de STATUS (fatia mínima do item 6) — só aparece quando o líder está envenenado */
            .hud-linha-status { display: none; flex-direction: row; justify-content: flex-start; align-items: center; margin-top: 2px; }
            .hud-status { display: inline-block; padding: 1px 6px; border-radius: 3px; background: #6b2f7a; color: #e9b3ff; font-size: 6px; font-weight: bold; letter-spacing: 1px; border: 1px solid #b466d6; }
            .hud-status.ativo { background: #7c1d1d; color: #ffd6d6; border-color: #ff5555; animation: pulso-veneno 1s infinite alternate; }
            @keyframes pulso-veneno { from { box-shadow: 0 0 2px #ff5555; } to { box-shadow: 0 0 8px #ff5555; } }

            #caixa-mini-avatar { 
                width: 44px; height: 52px; 
                background: #ffebaa; 
                box-sizing: border-box; display: flex;
                align-items: center; justify-content: center;
                position: relative; overflow: hidden; flex-shrink: 0; 
                border-radius: 4px;
                box-shadow: inset 0 0 0 2px #f8e0a0;
            }
            #miniCanvasAvatar {
                width: 44px; height: 52px;
                image-rendering: pixelated;
                image-rendering: crisp-edges;
                background: transparent;
                margin: 0; padding: 0; border: none;
            }
        `;
        document.head.appendChild(estilo);

        let painel = document.createElement("div");
        painel.id = "painel-lider-pmd";
        painel.innerHTML = `
            <div id="caixa-mini-avatar">
                <canvas id="miniCanvasAvatar" width="44" height="52"></canvas>
            </div>
            <div class="hud-bloco-textos">
                <div class="hud-nome-poke" id="hud-txt-nome">LÍDER</div>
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

        let viewport = document.getElementById("viewport-principal");
        if (viewport) {
            viewport.insertBefore(painel, viewport.firstChild);
        }
    }

    atualizarMiniaturaLider() {
        if (!window.player || window.jogoIniciado === false) return;

        const miniCanvas = document.getElementById("miniCanvasAvatar");
        const miniCtx = miniCanvas ? miniCanvas.getContext("2d") : null;
        if (!miniCtx) return;

        let heroi = window.player;
        const folhaIdle = heroi.idleSheet || heroi.sheetAtual;
        // As imagens são carregadas de forma assíncrona. Não deixe um retrato vazio
        // interromper o loop principal antes de a spritesheet estar pronta.
        if (!folhaIdle || !folhaIdle.complete || folhaIdle.naturalWidth === 0) return;
        let fwReal = (heroi.config && heroi.config.Idle) ? heroi.config.Idle.width : 24;
        let fhReal = (heroi.config && heroi.config.Idle) ? heroi.config.Idle.height : 32;

        if (miniCanvas.width !== 44 || miniCanvas.height !== 52) {
            miniCanvas.width = 44;
            miniCanvas.height = 52;
        }

        miniCtx.imageSmoothingEnabled = false;
        miniCtx.clearRect(0, 0, 44, 52);

        let gradienteAvatar = miniCtx.createLinearGradient(0, 0, 44, 52);
        gradienteAvatar.addColorStop(0, "#ffebaa");
        gradienteAvatar.addColorStop(1, "#ffb84d");
        miniCtx.fillStyle = gradienteAvatar;
        miniCtx.fillRect(0, 0, 44, 52);

        let colunaFrame = heroi.coluna;
        if (colunaFrame >= ((heroi.config && heroi.config.Idle) ? heroi.config.Idle.frames : 4)) {
            colunaFrame = 0;
        }

        let sx = colunaFrame * fwReal;
        let sy = 0 * fhReal; 

        let posX = (44 - fwReal) / 2;
        let posY = (52 - fhReal) / 2;

        miniCtx.drawImage(
            folhaIdle,
            sx, sy, fwReal, fhReal,
            Math.floor(posX), Math.floor(posY), fwReal, fhReal
        );

        miniCtx.strokeStyle = "#f8e0a0";
        miniCtx.lineWidth = 2;
        miniCtx.strokeRect(1, 1, 42, 50);
    }
}

window.portraitRend = new PortraitRenderer();
