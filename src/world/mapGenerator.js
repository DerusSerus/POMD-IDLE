// =========================================================================
// MOTOR DE GERAÇÃO PROCEDURAL DE MASMORRAS CANÔNICO PMDO (GridFloorGen)
// Inspirado na arquitetura RogueElements / RogueEssence do PMDO
// =========================================================================

class MapGeneratorPMDO {
    constructor() {
        // Códigos canônicos de terreno
        this.TIPO_CHAO = 0;
        this.TIPO_PAREDE = 1;
    }

    /**
     * Gera um novo mapa procedural completo com salas e corredores interconectados.
     * @param {number} larguraTotal - Largura em SQMs (padrão: 42)
     * @param {number} alturaTotal - Altura em SQMs (padrão: 32)
     * @param {number} colsGrade - Células horizontais (padrão: 3)
     * @param {number} linsGrade - Células verticais (padrão: 3)
     */
    gerar(larguraTotal = 42, alturaTotal = 32, colsGrade = 3, linsGrade = 3) {
        // Aceita também um objeto de opcoes (usado pela camada de terreno da R2 2.2)
        // sem quebrar as chamadas posicionais existentes (42, 32, 3, 3).
        let tiposTerreno = null;
        if (larguraTotal && typeof larguraTotal === 'object') {
            const opcoes = larguraTotal;
            larguraTotal = Number(opcoes.largura) || 42;
            alturaTotal = Number(opcoes.altura) || 32;
            colsGrade = Number(opcoes.colsGrade) || 3;
            linsGrade = Number(opcoes.linsGrade) || 3;
            tiposTerreno = Array.isArray(opcoes.terrenos) ? opcoes.terrenos : null;
        }
        // 1. Inicializa o mundo inteiro com rocha maciça impenetrável
        const matriz = Array.from({ length: alturaTotal }, () =>
            new Uint8Array(larguraTotal).fill(this.TIPO_PAREDE)
        );

        // 2. Divisão Celular do Espaço (CellGrid 3x3 clássica de PMD)
        const margemBorda = 2;
        const espacoUtilX = larguraTotal - (margemBorda * 2);
        const espacoUtilY = alturaTotal - (margemBorda * 2);
        const tamCelX = Math.floor(espacoUtilX / colsGrade);
        const tamCelY = Math.floor(espacoUtilY / linsGrade);

        const celulas = [];
        let idCounter = 0;

        for (let row = 0; row < linsGrade; row++) {
            for (let col = 0; col < colsGrade; col++) {
                celulas.push({
                    id: idCounter++,
                    col: col,
                    row: row,
                    x0: margemBorda + (col * tamCelX),
                    y0: margemBorda + (row * tamCelY),
                    w: tamCelX,
                    h: tamCelY,
                    sala: null
                });
            }
        }

        // 3. Sorteio e Escavação de Salas (RoomGen)
        // Garante que pelo menos 5 a 7 células tenham salas ativas
        const salas = [];
        const celulasAtivas = [];

        // Força a inclusão da célula central e espalha as demais com probabilidade 80%
        for (const cel of celulas) {
            const ehCentro = (cel.col === 1 && cel.row === 1);
            const ativar = ehCentro || (Math.random() < 0.80);

            if (ativar) {
                // Dimensões da sala adaptadas ao espaço da célula
                const larguraMin = 5;
                const larguraMax = Math.max(larguraMin, Math.min(10, cel.w - 3));
                const alturaMin = 4;
                const alturaMax = Math.max(alturaMin, Math.min(8, cel.h - 3));

                const salaW = larguraMin + Math.floor(Math.random() * (larguraMax - larguraMin + 1));
                const salaH = alturaMin + Math.floor(Math.random() * (alturaMax - alturaMin + 1));

                // Posição com variação orgânica dentro da célula
                const folgaX = Math.max(0, cel.w - salaW - 2);
                const folgaY = Math.max(0, cel.h - salaH - 2);
                const salaX = cel.x0 + 1 + Math.floor(Math.random() * (folgaX + 1));
                const salaY = cel.y0 + 1 + Math.floor(Math.random() * (folgaY + 1));

                const sala = {
                    id: cel.id,
                    col: cel.col,
                    row: cel.row,
                    x: salaX,
                    y: salaY,
                    w: salaW,
                    h: salaH,
                    centroX: Math.floor(salaX + salaW / 2),
                    centroY: Math.floor(salaY + salaH / 2)
                };

                // Escava a sala na matriz como chão transitável
                for (let sy = sala.y; sy < sala.y + sala.h; sy++) {
                    for (let sx = sala.x; sx < sala.x + sala.w; sx++) {
                        matriz[sy][sx] = this.TIPO_CHAO;
                    }
                }

                cel.sala = sala;
                salas.push(sala);
                celulasAtivas.push(cel);
            }
        }

        // Garante pelo menos 4 salas se o sorteio foi muito baixo
        if (salas.length < 4) {
            for (const cel of celulas) {
                if (!cel.sala) {
                    const salaW = 6;
                    const salaH = 5;
                    const salaX = cel.x0 + 2;
                    const salaY = cel.y0 + 2;
                    const sala = {
                        id: cel.id,
                        col: cel.col,
                        row: cel.row,
                        x: salaX,
                        y: salaY,
                        w: salaW,
                        h: salaH,
                        centroX: Math.floor(salaX + salaW / 2),
                        centroY: Math.floor(salaY + salaH / 2)
                    };
                    for (let sy = sala.y; sy < sala.y + sala.h; sy++) {
                        for (let sx = sala.x; sx < sala.x + sala.w; sx++) {
                            matriz[sy][sx] = this.TIPO_CHAO;
                        }
                    }
                    cel.sala = sala;
                    salas.push(sala);
                    celulasAtivas.push(cel);
                    if (salas.length >= 4) break;
                }
            }
        }

        // 4. Conexões de Corredores (GridPathBranch & AngledHall)
        // Conecta as salas através de seus centros ou portas
        this._conectarSalas(matriz, celulasAtivas, colsGrade, linsGrade);

        // 5. Mapeia pontos livres para spawn de entidades
        const pontosLivresPorSala = salas.map(s => {
            const pontos = [];
            for (let y = s.y + 1; y < s.y + s.h - 1; y++) {
                for (let x = s.x + 1; x < s.x + s.w - 1; x++) {
                    if (matriz[y][x] === this.TIPO_CHAO) {
                        pontos.push({ x, y });
                    }
                }
            }
            return { sala: s, pontos };
        });

        // Sorteia a sala do líder
        const indiceSalaLider = Math.floor(Math.random() * salas.length);
        const salaLider = salas[indiceSalaLider];
        const spawnLider = { x: salaLider.centroX, y: salaLider.centroY };

        // =========================================================================
        // ESCADA DE DESCIDA (canônico: Data/Tile/stairs_go_down.json + RogueEssence)
        // A escada nasce no CENTRO da sala mais distante do spawn do líder,
        // garantindo a caminhada exploratória clássica do PMD antes de descer.
        // BlockItem/BlockChar: nada nasce sobre o SQM da escada (reserva futura
        // para itens — o spawn de monstros abaixo já respeita).
        // =========================================================================
        let salaEscada = null;
        let maiorDistanciaEscada = -1;
        for (let i = 0; i < salas.length; i++) {
            if (i === indiceSalaLider) continue;
            const s = salas[i];
            const distancia = Math.hypot(s.centroX - spawnLider.x, s.centroY - spawnLider.y);
            if (distancia > maiorDistanciaEscada) {
                maiorDistanciaEscada = distancia;
                salaEscada = s;
            }
        }
        // Fallback: masmorra degenerada de 1 sala só (escada ao lado do líder)
        const escada = salaEscada
            ? { x: salaEscada.centroX, y: salaEscada.centroY }
            : { x: salaLider.centroX + 1, y: salaLider.centroY };
        const ehSQMEscada = (x, y) => (x === escada.x && y === escada.y);

        // Pontos de spawn para monstros: SQMs de chão ALEATÓRIOS em qualquer
        // sala que não seja a do líder e FORA do campo de visão dele.
        // O campo de visão do líder usa a mesma janela base do HUD (±9 x / ±7 y)
        // mais 2 SQMs de margem de segurança: nenhum monstro nasce a menos de
        // 2 SQMs fora da visão do líder, na tela ou no minimapa. Escada reservada.
        const dentroDoCampoVisao = (x, y) =>
            Math.abs(x - spawnLider.x) <= 11 && Math.abs(y - spawnLider.y) <= 9;

        const candidatos = [];
        for (let i = 0; i < salas.length; i++) {
            if (i === indiceSalaLider) continue;
            const s = salas[i];
            for (const ponto of pontosLivresPorSala[i].pontos) {
                if (ehSQMEscada(ponto.x, ponto.y)) continue;
                if (dentroDoCampoVisao(ponto.x, ponto.y)) continue;
                candidatos.push({ x: ponto.x, y: ponto.y, salaId: s.id });
            }
        }
        // Embaralha (Fisher-Yates): sorteio por todo o mapa, sem reposição
        for (let i = candidatos.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            const tmp = candidatos[i];
            candidatos[i] = candidatos[j];
            candidatos[j] = tmp;
        }
        // Quantidade de mobs NÃO é decidida aqui: é a tabela de população
        // inicial do andar no PMDO (PlaceRandomMobsStep, via ZoneLoader) que
        // rola quantos nascem. O gerador devolve TODOS os tiles candidatos
        // (chão livre, fora da visão do líder, fora da escada e da sala dele,
        // embaralhados), cada um com o id da sala — o povoamento usa
        // ZoneLoader.selecionarPosicoesPopulacao para distribuir por sala
        // respeitando o ClumpFactor do piso.
        const spawnsInimigos = candidatos;

        return {
            largura: larguraTotal,
            altura: alturaTotal,
            matriz: matriz,
            salas: salas,
            spawnLider: spawnLider,
            spawnsInimigos: spawnsInimigos,
            escada: escada,
            // Camada informativa de terreno, separada da matriz binaria (0 chao/1 parede).
            camadaTerreno: (window.terreno && typeof window.terreno.gerarCamada === 'function')
                ? window.terreno.gerarCamada(tiposTerreno, larguraTotal, alturaTotal)
                : null
        };
    }

    /**
     * Conecta as células ativas com corredores em ângulo reto (AngledHall),
     * garantindo conectividade de 100% (Árvore Geradora Mínima + atalhos).
     */
    _conectarSalas(matriz, celulasAtivas, colsGrade, linsGrade) {
        // Encontra todos os pares de células adjacentes (horizontal e vertical)
        const arestasPossiveis = [];

        for (let i = 0; i < celulasAtivas.length; i++) {
            for (let j = i + 1; j < celulasAtivas.length; j++) {
                const c1 = celulasAtivas[i];
                const c2 = celulasAtivas[j];
                const distCol = Math.abs(c1.col - c2.col);
                const distRow = Math.abs(c1.row - c2.row);

                if ((distCol === 1 && distRow === 0) || (distCol === 0 && distRow === 1)) {
                    arestasPossiveis.push({
                        c1,
                        c2,
                        peso: Math.random() // Peso aleatório para árvore de expansão orgânica
                    });
                }
            }
        }

        // Ordena por peso aleatório (Algoritmo de Kruskal)
        arestasPossiveis.sort((a, b) => a.peso - b.peso);

        const parent = new Map();
        const find = (id) => {
            if (!parent.has(id)) parent.set(id, id);
            if (parent.get(id) === id) return id;
            const raiz = find(parent.get(id));
            parent.set(id, raiz);
            return raiz;
        };
        const union = (id1, id2) => {
            const r1 = find(id1);
            const r2 = find(id2);
            if (r1 !== r2) {
                parent.set(r1, r2);
                return true;
            }
            return false;
        };

        const arestasEscolhidas = [];
        const arestasSobrando = [];

        for (const aresta of arestasPossiveis) {
            if (union(aresta.c1.id, aresta.c2.id)) {
                arestasEscolhidas.push(aresta);
            } else {
                arestasSobrando.push(aresta);
            }
        }

        // Adiciona 1 a 2 atalhos extras para criar loops de masmorra PMD
        const extras = Math.min(2, arestasSobrando.length);
        for (let k = 0; k < extras; k++) {
            arestasEscolhidas.push(arestasSobrando[k]);
        }

        // Escava cada corredor entre as duas salas
        for (const aresta of arestasEscolhidas) {
            const s1 = aresta.c1.sala;
            const s2 = aresta.c2.sala;
            this._escavarCorredorAngulado(matriz, s1, s2);
        }

        // =========================================================================
        // GARANTIA DE CONECTIVIDADE TOTAL (GridFloorGen canônico: toda sala do
        // andar deve ser alcançável a pé). Caso degenerado do sorteio: células
        // ativas apenas em DIAGONAIS (ex.: centro + cantos com as 4 células-
        // borda inativas) => não existe NENHUMA aresta adjacente => o Kruskal
        // não conecta nada => salas isoladas sem corredor e escada inalcançável
        // (andar impossível de concluir). Este bloco une os componentes
        // restantes do grafo escavando corredores em 'L' entre o par de salas
        // (de componentes diferentes) mais próximo possível, até restar um
        // único componente conexo.
        // =========================================================================
        let raizes = new Set(celulasAtivas.map(c => find(c.id)));
        while (raizes.size > 1) {
            let melhorPar = null;
            let melhorDistancia = Infinity;
            for (let i = 0; i < celulasAtivas.length; i++) {
                for (let j = i + 1; j < celulasAtivas.length; j++) {
                    const a = celulasAtivas[i];
                    const b = celulasAtivas[j];
                    if (find(a.id) === find(b.id)) continue;
                    const distancia = Math.hypot(
                        a.sala.centroX - b.sala.centroX,
                        a.sala.centroY - b.sala.centroY
                    );
                    if (distancia < melhorDistancia) {
                        melhorDistancia = distancia;
                        melhorPar = [a, b];
                    }
                }
            }
            if (!melhorPar) break; // Salvaguarda: não deve ocorrer
            this._escavarCorredorAngulado(matriz, melhorPar[0].sala, melhorPar[1].sala);
            union(melhorPar[0].id, melhorPar[1].id);
            raizes = new Set(celulasAtivas.map(c => find(c.id)));
        }
    }

    /**
     * Esculpe um corredor em 'L' (AngledHall) com largura exata de 1 SQM.
     */
    _escavarCorredorAngulado(matriz, salaA, salaB) {
        // Ponto de partida dentro da sala A
        const startX = salaA.centroX;
        const startY = salaA.centroY;

        // Ponto de chegada dentro da sala B
        const endX = salaB.centroX;
        const endY = salaB.centroY;

        // Sorteia se começa na horizontal ou vertical (HallTurnBias 50%)
        const primeiroHorizontal = Math.random() < 0.5;

        if (primeiroHorizontal) {
            // Escava horizontal de startX até endX em startY
            const minX = Math.min(startX, endX);
            const maxX = Math.max(startX, endX);
            for (let x = minX; x <= maxX; x++) {
                matriz[startY][x] = this.TIPO_CHAO;
            }
            // Escava vertical de startY até endY em endX
            const minY = Math.min(startY, endY);
            const maxY = Math.max(startY, endY);
            for (let y = minY; y <= maxY; y++) {
                matriz[y][endX] = this.TIPO_CHAO;
            }
        } else {
            // Escava vertical de startY até endY em startX
            const minY = Math.min(startY, endY);
            const maxY = Math.max(startY, endY);
            for (let y = minY; y <= maxY; y++) {
                matriz[y][startX] = this.TIPO_CHAO;
            }
            // Escava horizontal de startX até endX em endY
            const minX = Math.min(startX, endX);
            const maxX = Math.max(startX, endX);
            for (let x = minX; x <= maxX; x++) {
                matriz[endY][x] = this.TIPO_CHAO;
            }
        }
    }
}

// Vinculação global
window.MapGeneratorPMDO = MapGeneratorPMDO;
window.mapGenerator = new MapGeneratorPMDO();

