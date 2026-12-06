// --- MOTOR DE AUTOTILING UNIVERSAL PROCEDURAL PMDO (DUNGEON MANAGER SEAMLESS) ---
// --- + SISTEMA DE TEMAS DE TILESET POR ANDAR (B1F legado / B2F+ temas PMDO) ---
// --- + VARIANTES DECORATIVAS CANÔNICAS (ReNoise/SelectTileVariant 50/25/25) ---
//
// Fontes canônicas (Regra 4 — RogueEssence/RogueElements no GitHub):
// - MapLayer.cs :: CalculateAutotiles — bit LIGADO = vizinho é do MESMO
// terreno (parede-vizinho-de-parede no layer de parede); fora do mapa =
// mesmo terreno. Seed de variante do andar = rand.FirstSeed do mapa.
// - AutoTileAdjacent.cs :: GetTileVariants — 48 máscaras no switch, default
// → TilexFF (Centro). Bits: 0x01=Baixo 0x02=Esq 0x04=Cima 0x08=Dir,
// 0x10=SO 0x20=NO 0x40=NE 0x80=SE (diagonal só conta com os 2 cardeais
// E a diagonal do mesmo terreno).
// - AutoTileBase.cs :: SelectTileVariant(ReNoise.Get2DUInt64(x,y), count)
// — cada variante é metade tão provável quanto a anterior (50/25/25
// para count=3; bit 1 encerra o loop).
// - ReNoise.cs (RogueElements, submodule) — murmur3 x64 128; port BigInt
// abaixo validado bit-a-bit contra tools/ref_renoise.py (vetores golden
// no tools/test_temas.js).

// ---------------------------------------------------------------------------
// MURMUR3 X64 128 (ReNoise.Get2DUInt64 canônico) — port BigInt validado 8/8
// vetores golden. Seeds de 64 bits EXIGEM BigInt (number perde precisão).
// ---------------------------------------------------------------------------
const RE_M64 = (1n << 64n) - 1n;
const RE_rotl64 = (v, k) => ((v << k) | (v >> (64n - k))) & RE_M64;
const RE_fmix64 = k => {
 k ^= k >> 33n; k = (k * 0xFF51AFD7ED558CCDn) & RE_M64;
 k ^= k >> 33n; k = (k * 0xC4CEB9FE1A85EC53n) & RE_M64;
 k ^= k >> 33n; return k;
};
const RE_bswap64 = v => {
 let r = 0n;
 for (let i = 0n; i < 8n; i++) r |= ((v >> (i * 8n)) & 0xFFn) << (56n - i * 8n);
 return r;
};
function renoiseGet2D(seed, x, y) {
 const C1 = 0x87C37B91114253D5n, C2 = 0x4CF5AD432745937Fn;
 const k1 = RE_bswap64(BigInt.asUintN(64, BigInt(x)));
 const k2 = RE_bswap64(BigInt.asUintN(64, BigInt(y)));
 let h1 = seed & RE_M64, h2 = seed & RE_M64;
 let a1 = (k1 * C1) & RE_M64; a1 = (RE_rotl64(a1, 31n) * C2) & RE_M64; h1 ^= a1;
 h1 = (((RE_rotl64(h1, 27n) + h2) & RE_M64) * 5n + 0x52DCE729n) & RE_M64;
 let a2 = (k2 * C2) & RE_M64; a2 = (RE_rotl64(a2, 33n) * C1) & RE_M64; h2 ^= a2;
 h2 = (((RE_rotl64(h2, 31n) + h1) & RE_M64) * 5n + 0x38495AB5n) & RE_M64;
 h1 ^= 16n; h2 ^= 16n;
 h1 = (h1 + h2) & RE_M64; h2 = (h2 + h1) & RE_M64;
 h1 = RE_fmix64(h1); h2 = RE_fmix64(h2);
 h1 = (h1 + h2) & RE_M64; h2 = (h2 + h1) & RE_M64;
 return h1;
}

// Seed determinística do andar (equivalente funcional do rand.FirstSeed do
// mapa canônico): FNV-1a 64-bit sobre a matriz gerada — o mesmo andar sempre
// sorteia as mesmas variantes; um andar regenerado (matriz diferente) muda.
function fnv1a64(matriz, largura, altura) {
 let h = 0xCBF29CE484222325n;
 for (let y = 0; y < altura; y++) {
 const linha = matriz[y];
 for (let x = 0; x < largura; x++) {
 h ^= BigInt(linha[x]);
 h = (h * 0x100000001B3n) & RE_M64;
 }
 }
 return h;
}

// ---------------------------------------------------------------------------
// TABELA MÁSCARA→PAPEL DA PAREDE (26 papéis — 100% das máscaras que ocorrem
// nos mapas; espaço canônico completo = 48). Máscara fora da tabela → Centro
// (default canônico TilexFF do AutoTileAdjacent.GetTileVariants).
// ---------------------------------------------------------------------------
const PAPEL_PAREDE_POR_MASCARA = {
 0xFF: "Centro", 0x6E: "N", 0x9B: "S", 0xCD: "L", 0x37: "O",
 0x26: "NO", 0x4C: "NE", 0x13: "SO", 0x89: "SE",
 0xDF: "QNO", 0xBF: "QNE", 0xEF: "QSO", 0x7F: "QSE",
 0x00: "Pilar", 0x01: "PontaBaixo", 0x02: "PontaEsq", 0x04: "PontaCima", 0x08: "PontaDir",
 0x05: "FinaV", 0x0A: "FinaH",
 0x17: "DobraVSO", 0x27: "DobraVNO", 0x4D: "DobraVNE", 0x8D: "DobraVSE",
 0x2E: "DobraHNO", 0x4E: "DobraHNE"
};

// Chaves que existem no bloco de CHÃO do mini-sheet (3x3 + bocas de corredor
// nas colunas 3-4). Os 13 papéis de parede fina/ponta/junção SÓ existem no
// bloco de parede — as células correspondentes do bloco de chão são vazias.
const CHAVES_CHAO = new Set(["NO", "N", "NE", "O", "Centro", "L", "SO", "S", "SE",
 "BCima", "BDir", "BEsq", "BBaixo"]);

class DungeonManager {
 constructor() {
 this.colunasGrid = 42;
 this.linhasGrid = 32;
 this.tamanhoBloco = 24; // Mantém o tamanho do SQM físico nativo a 24px

 this.tilesetCarregado = false;
 this.imgTileset = new Image();

 // Dimensões de corte dos tiles originais
 this.tw = 24;
 this.th = 24;

 // =========================================================================
 // MATRIZ DE CONFIGURAÇÃO 3X3 + COLUNAS 3-4 (QUINAS/BOCAS/FINAS) — AUTOTILING PMD
 // =========================================================================
 let yBase = 163;
 let xBase = 9;

 this.tilesParedes = {
 "NO": { x: xBase + (2 * 25), y: yBase + (2 * 25) },
 "N": { x: xBase + (1 * 25), y: yBase + (2 * 25) },
 "NE": { x: xBase + (0 * 25), y: yBase + (2 * 25) },
 "O": { x: xBase + (2 * 25), y: yBase + (1 * 25) },
 "Centro": { x: xBase + (1 * 25), y: yBase + (1 * 25) },
 "L": { x: xBase + (0 * 25), y: yBase + (1 * 25) },
 "SO": { x: xBase + (2 * 25), y: yBase },
 "S": { x: xBase + (1 * 25), y: yBase },
 "SE": { x: xBase, y: yBase },
 // Colunas 3-4 — QUINAS DE PAREDE (Tilex7F/BF/DF/EF canônicos):
 // célula de parede diagonal ao canto da sala (4 cardeais parede +
 // exatamente 1 diagonal chão). Segue o espelhamento do bloco 3x3:
 // fileira 0 = papéis S-ish, fileira 1 = N-ish; coluna 3 = L-ish,
 // coluna 4 = O-ish.
 "QSE": { x: xBase + (3 * 25), y: yBase },
 "QSO": { x: xBase + (4 * 25), y: yBase },
 "QNE": { x: xBase + (3 * 25), y: yBase + (1 * 25) },
 "QNO": { x: xBase + (4 * 25), y: yBase + (1 * 25) },
 // Colunas 3-4 — BOCAS DE CORREDOR de chão (Tilex9F/6F/CF/3F):
 // célula de chão na boca do corredor (4 cardeais chão + exatamente
 // o par de diagonais parede do mesmo lado). Nomeada pelo lado onde
 // o corredor conecta (BCima = corredor por cima).
 "BCima": { x: xBase + (3 * 25), y: yBase },
 "BDir": { x: xBase + (4 * 25), y: yBase },
 "BEsq": { x: xBase + (3 * 25), y: yBase + (1 * 25) },
 "BBaixo": { x: xBase + (4 * 25), y: yBase + (1 * 25) },
 // -------------------------------------------------------------------------
 // FILEIRAS 2-5 — PAREDES FINAS DE 1 SQM + PONTAS + JUNÇÕES (o bug do
 // usuário: parede fina perto de corredor renderizava faces erradas).
 // Máscaras derivadas do AutoTileAdjacent (bit = vizinho parede):
 // Pilar=0x00 PontaBaixo=0x01 PontaEsq=0x02 PontaCima=0x04 PontaDir=0x08
 // FinaV=0x05 (cima+baixo) FinaH=0x0A (esq+dir)
 // DobraVSO=0x17 DobraVNO=0x27 DobraVNE=0x4D DobraVSE=0x8D (T vertical)
 // DobraHNO=0x2E DobraHNE=0x4E (T horizontal)
 // Junções com borda (0x3F/0x0E/0xCF) e máscaras fora da tabela →
 // Centro (default canônico TilexFF). Idem POS_RARAS do gerador.
 // -------------------------------------------------------------------------
 "FinaH": { x: xBase + (3 * 25), y: yBase + (2 * 25) },
 "FinaV": { x: xBase + (4 * 25), y: yBase + (2 * 25) },
 "Pilar": { x: xBase, y: yBase + (3 * 25) },
 "PontaBaixo": { x: xBase + (1 * 25), y: yBase + (3 * 25) },
 "PontaEsq": { x: xBase + (2 * 25), y: yBase + (3 * 25) },
 "PontaCima": { x: xBase + (3 * 25), y: yBase + (3 * 25) },
 "PontaDir": { x: xBase + (4 * 25), y: yBase + (3 * 25) },
 "DobraVSO": { x: xBase, y: yBase + (4 * 25) },
 "DobraVNO": { x: xBase + (1 * 25), y: yBase + (4 * 25) },
 "DobraVNE": { x: xBase + (2 * 25), y: yBase + (4 * 25) },
 "DobraVSE": { x: xBase + (3 * 25), y: yBase + (4 * 25) },
 "DobraHNO": { x: xBase + (4 * 25), y: yBase + (4 * 25) },
 "DobraHNE": { x: xBase, y: yBase + (5 * 25) }
 };

 // Saltos de colunas do tileset PMD
 this.saltoParedeReal = 75; // Coluna de paredes
 this.saltoChaoReal = 300; // Coluna de chão (Areia Rosa)

 // Cache de canvases 24x24 px isolados (elimina 100% de linhas de grade ciano e bleeding)
 // — cada chave mapeia para um ARRAY de canvases (1 a 3 variantes;
 // o comprimento do array É a contagem canônica de variantes do tema).
 this.canvasesParedes = {};
 this.canvasesChao = {};

 // Variantes decorativas do andar: bits-grid 2 bits/célula (LSB e bit 1
 // do ReNoise) pré-computado em gerarNovoMapa; ver _indiceVariante().
 this.seedAndar = 0n;
 this.bitsVariantes = null;

 this.gerador = (typeof MapGeneratorPMDO !== "undefined") ? new MapGeneratorPMDO() : null;
 this.mapaAtual = null;
 this.matrizTiles = null;
 // Armadilhas (EffectTile do PMDO) por tile: chave "x,y" -> { id, revelada }.
 // Geradas por andar via TrapEngine (molde por zona/piso quando disponivel,
 // com fallback padrao), em espirito dos TileSpawnZoneStep do PMDO; a
 // estrutura tambem atende SetTrapEvent/RemoveTrapEvent/RevealTrapEvent.
 this.armadilhas = new Map();

 // =========================================================================
 // SISTEMA DE TEMAS DE TILESET POR ANDAR (teste do ROADMAP):
 // B1F usa o tema _legado (recorte pixel-idêntico do tileset.png
 // original); a partir do B2F cada andar usa um dos 154 temas canônicos
 // do PMDO (Data/AutoTile + Content/Tile) em rotação cíclica. Os
 // mini-sheets 433x612 (bloco 3x3 + quinas + bocas + 13 papéis de parede
 // fina nas fileiras 2-5, com variantes V1/V2 nas fileiras +6/+12) em
 // assets/tiles/temas/<id>.png usam a MESMA geometria da extração
 // abaixo (xBase/yBase/pitch/saltos) — nenhuma mudança de coordenadas
 // no runtime. Sem temas.js carregado, o caminho clássico do tileset.png
 // original permanece (regressão zero).
 // =========================================================================
 this.cacheTemas = {}; // id -> { img, canvasesParedes, canvasesChao }
 this.temaAtual = null; // id do tema aplicado (null até a 1ª carga)
 this.seqTema = 0; // token anti-corrida entre cargas assíncronas
 const manifesto = window.TEMAS_MANIFEST;
 this.manifestoTemas = (manifesto && Array.isArray(manifesto.temas) && manifesto.temas.length > 0) ? manifesto : null;

 // Autotiles canonicos de terrenos especiais (grass, water, water_poison, lava, pit, floor_cloud)
 // gerados por tools/gerar_terrenos_tiles.cjs a partir de PMDO Data/AutoTile + Content/Tile.
 const manifestoTer = (typeof window !== "undefined") ? window.TERRENOS_TILES_MANIFEST : null;
 this.manifestoTerrenosTiles = (manifestoTer && manifestoTer.autotiles) ? manifestoTer : null;
 this.cacheTerrenosTiles = {}; // autotileId -> { estado, img, meta }
 this._terrenosAtivosPorTipo = {}; // cache por andar/tema: tipo -> autotileId

 if (!this.manifestoTemas) {
 // Sem manifesto de temas: caminho clássico do tileset.png original
 this.imgTileset.onload = () => {
 this._extrairTilesIsolados();
 this.tilesetCarregado = true;
 };
 this.imgTileset.onerror = () => {
 console.warn(" [DUNGEON] Erro ao carregar 'tileset.png'.");
 };
 this.imgTileset.src = "assets/tiles/tileset.png";
 }

 // Gera o mapa inicial da masmorra (com manifesto, o gerarNovoMapa
 // também aplica o tema do andar atual: B1F → _legado)
 this.gerarNovoMapa(this.colunasGrid, this.linhasGrid);

 // Sprite canônica da Escada de Descida extraída do PMDO
 // (Content/Object/STAIRS_DOWN.dir => assets/object/Stairs_Down.png)
 // 24x24 px = exatamente 1 SQM, encaixe direto sem recorte
 // Sprites canonicas das escadas (Data/Tile/stairs_go_down.json e stairs_go_up.json)
 // 24x24 px = exatamente 1 SQM, encaixe direto sem recorte.
 const carregarEscada = (arquivo, alvo) => {
 const img = new Image();
 img.onerror = () => { console.warn(" [DUNGEON] Erro ao carregar '" + arquivo + "'."); };
 img.src = arquivo;
 this[alvo] = img;
 };
 carregarEscada("assets/object/Stairs_Down.png", "imgEscada");
 carregarEscada("assets/object/Stairs_Up.png", "imgEscadaSubida");
 this.direcaoEscadaAtual = "descer";
 }

 _extrairTilesDeImagem(img, legado, varInfo) {
 const tb = this.tamanhoBloco;
 const extrair = (srcX, srcY) => {
 const c = document.createElement("canvas");
 c.width = tb;
 c.height = tb;
 const ctx = c.getContext("2d");
 ctx.imageSmoothingEnabled = false;
 // Copia estritamente os 24x24 pixels úteis interiores da célula
 ctx.drawImage(img, srcX, srcY, this.tw, this.th, 0, 0, tb, tb);
 return c;
 };

 // Contagem canônica de variantes do papel no tema (manifesto "var" do
 // gerar_temas.py — só papéis com n>=2; ausente = 1 variante). Legado e
 // caminho clássico: sempre 1 (V1/V2 do _legado.png são vazias).
 const nVar = (tipo, papel) => {
 if (legado || !varInfo || !varInfo[tipo]) return 1;
 return varInfo[tipo][papel] || 1;
 };

 const canvasesParedes = {};
 const canvasesChao = {};
 for (const chave in this.tilesParedes) {
 const coord = this.tilesParedes[chave];
 // Variantes V1/V2 ficam 6 fileiras (+150px) abaixo da base de cada
 // papel no mini-sheet — mesma geometria do gerar_temas.py.
 const nP = nVar("parede", chave);
 const arrP = [];
 for (let v = 0; v < nP; v++) {
 arrP.push(extrair(coord.x + this.saltoParedeReal, coord.y + 6 * v * 25));
 }
 canvasesParedes[chave] = arrP;

 if (CHAVES_CHAO.has(chave)) {
 const nC = nVar("chao", chave);
 const arrC = [];
 for (let v = 0; v < nC; v++) {
 arrC.push(extrair(coord.x + this.saltoChaoReal, coord.y + 6 * v * 25));
 }
 canvasesChao[chave] = arrC;
 }
 }

 // Caminho legado (tileset.png clássico): o tileset original NÃO tem
 // quinas de parede, bocas de corredor nem os 13 papéis de parede
 // fina/ponta/junção nas colunas 3-4/fileiras 2-5 — substitui todos
 // pelos Centros do mesmo tipo, mantendo o B1F pixel-idêntico ao
 // visual de sempre (rocha maciça, piso liso).
 if (legado) {
 const remapear = [
 "QNO", "QNE", "QSO", "QSE",
 "BCima", "BBaixo", "BEsq", "BDir",
 "Pilar", "PontaBaixo", "PontaEsq", "PontaCima", "PontaDir",
 "FinaV", "FinaH",
 "DobraVSO", "DobraVNO", "DobraVNE", "DobraVSE", "DobraHNO", "DobraHNE"
 ];
 for (const chave of remapear) {
 canvasesParedes[chave] = canvasesParedes["Centro"];
 if (canvasesChao[chave]) canvasesChao[chave] = canvasesChao["Centro"];
 }
 }
 return { canvasesParedes, canvasesChao };
 }

 _extrairTilesIsolados() {
 // Caminho clássico: extrai do tileset.png original (legado=true — o
 // tileset antigo não possui quinas/bocas/paredes finas, caem no Centro)
 const extraido = this._extrairTilesDeImagem(this.imgTileset, true, null);
 this.canvasesParedes = extraido.canvasesParedes;
 this.canvasesChao = extraido.canvasesChao;
 }

 // =========================================================================
 // TEMAS DE TILESET POR ANDAR (manifesto window.TEMAS_MANIFEST gerado pelo
 // tools/gerar_temas.py): rotação _legado (B1F) → 154 temas PMDO → repete.
 // Carga assíncrona com token anti-corrida; PNG que falha mantém o tema
 // anterior no ar (e no 1º andar cai no resgate do tileset.png clássico).
 // =========================================================================
 _urlTema(id) {
 const versao = encodeURIComponent(this.manifestoTemas.versao || "1");
 return "assets/tiles/temas/" + encodeURIComponent(id) + ".png?v=" + versao;
 }

 temaDoAndar(andar) {
 if (!this.manifestoTemas) return null;
 const temas = this.manifestoTemas.temas;
 const zonaAtiva = window.zoneLoader?.zonaDoAndar?.(andar);
 if (zonaAtiva) {
  const temaId = window.zoneLoader?.temaDoAndarDaZona?.(zonaAtiva, andar)
   || window.zoneLoader?.temaBaseDaZona?.(zonaAtiva);
  if (temaId) {
   const temaFixo = temas.find(t => t.id === temaId);
   if (temaFixo) return temaFixo;
  }
  // Zona conhecida: nunca usar rotação global por índice de andar.
  return temas.find(t => t.id === 'western_cave_1') || temas[0] || null;
 }
 // Fallback legado sem zona carregada: rotação por andar.
 const indice = (((andar - 1) % temas.length) + temas.length) % temas.length;
 let tema = temas[indice];
 if (tema && tema.id === '_legado') tema = temas.find(t => t.id === 'western_cave_1') || tema;
 return tema;
 }

 aplicarTemaDoAndar(andar) {
 if (!this.manifestoTemas) return;
 const tema = this.temaDoAndar(andar);
 if (!tema) return;
 this._carregarTema(tema.id);

 // Aquece o cache HTTP do próximo tema do ciclo (descida fica instantânea)
 const proximo = this.temaDoAndar(andar + 1);
 if (proximo && !this.cacheTemas[proximo.id]) {
 const imgPre = new Image();
 imgPre.src = this._urlTema(proximo.id);
 }
 }

  _aplicarClimaDoAndar() {
   const andar = (typeof window !== "undefined" && window.andarAtual) || 1;
   const zona = (typeof window !== "undefined" && window.zoneLoader?.zonaDoAndar)
     ? window.zoneLoader.zonaDoAndar(andar) : null;
   let aplicado = null;
   if (typeof window !== "undefined" && window.climaEngine
       && typeof window.climaEngine.aplicarClimaDoAndar === "function") {
   aplicado = window.climaEngine.aplicarClimaDoAndar(zona, andar);
   }
   if (aplicado === null && typeof window !== "undefined" && window.climaEngine
       && typeof window.climaEngine.sortearParaAndar === "function") {
   window.climaEngine.sortearParaAndar();
   }
  }

  _infoTema(id) {
 if (!this.manifestoTemas) return null;
 return this.manifestoTemas.temas.find(t => t.id === id) || null;
 }

 _carregarTema(id) {
 if (!id || !this.manifestoTemas) return;
 if (this.temaAtual === id && this.tilesetCarregado) return;

 // Invalida qualquer carga assíncrona em voo (troca de alvo de tema)
 const seq = ++this.seqTema;

 if (this.cacheTemas[id]) {
 this._aplicarTema(id);
 return;
 }

 const img = new Image();
 img.onload = () => {
 // "var" do manifesto: contagem de variantes por papel do tema
 const info = this._infoTema(id);
 const extraido = this._extrairTilesDeImagem(img, false, info && info.var);
 this.cacheTemas[id] = {
 img: img,
 canvasesParedes: extraido.canvasesParedes,
 canvasesChao: extraido.canvasesChao
 };
 if (seq === this.seqTema) this._aplicarTema(id);
 };
 img.onerror = () => {
 console.warn(" [DUNGEON] Erro ao carregar o tema '" + id + ".png' — mantendo o tema atual.");
 if (seq === this.seqTema && !this.tilesetCarregado) {
 // Resgate do 1º andar: sem nenhum tema, cai no tileset.png clássico
 this.imgTileset.onload = () => {
 this._extrairTilesIsolados();
 this.temaAtual = "_classico";
 this.tilesetCarregado = true;
 this._aplicarPaletaHUDExterna('_classico', null);
 };
 this.imgTileset.onerror = () => {
 console.warn(" [DUNGEON] Erro ao carregar 'tileset.png'.");
 };
 this.imgTileset.src = "assets/tiles/tileset.png";
 }
 };
 img.src = this._urlTema(id);
 }

 _aplicarTema(id) {
 const tema = this.cacheTemas[id];
 if (!tema) return;
 // Troca atômica dos canvases ativos (o frame em curso permanece coerente)
 this.canvasesParedes = tema.canvasesParedes;
 this.canvasesChao = tema.canvasesChao;
 this.temaAtual = id;
 this._terrenosAtivosPorTipo = {};
 this._precarregarTerrenosDoAndar();
 if (!this.tilesetCarregado) this.tilesetCarregado = true;
 this._aplicarPaletaHUDExterna(id, tema);
 }

 _aplicarPaletaHUDExterna(id, tema) {
 try {
 if (typeof document === 'undefined') return;
 const root=document.documentElement;
 if (!tema || id === '_classico') {
 ['--hud-bg1','--hud-bg2','--hud-panel','--hud-panel2','--hud-border','--hud-border2','--hud-accent','--hud-accent2','--hud-text','--hud-muted','--hud-scroll'].forEach(k=>root.style.removeProperty(k));
 root.removeAttribute('data-tema-hud');
 return;
 }
 const sample = (canvases) => {
 let r=0,g=0,b=0,n=0;
 const list = Array.isArray(canvases) ? canvases : [];
 for (let i=0;i<list.length && i<6;i++) {
 const c=list[i]; if(!c) continue;
 const w=Math.min(24,c.width||24), h=Math.min(24,c.height||24);
 const ctx=c.getContext('2d',{willReadFrequently:true}); if(!ctx) continue;
 const data=ctx.getImageData(0,0,w,h).data;
 for(let p=0;p<data.length;p+=16){ const a=data[p+3]; if(a<40) continue; r+=data[p]; g+=data[p+1]; b+=data[p+2]; n++; }
 }
 return n?{r:r/n,g:g/n,b:b/n}:null;
 };
 const floor=sample(tema && tema.canvasesChao);
 const wall=sample(tema && tema.canvasesParedes);
 const base=floor||wall||{r:37,g:61,b:88};
 const wallc=wall||base;
 const clamp=(v)=>Math.max(0,Math.min(255,Math.round(v)));
 const dark=(c,k)=>({r:clamp(c.r*k),g:clamp(c.g*k),b:clamp(c.b*k)});
 const mix=(a,b2,t)=>({r:clamp(a.r+(b2.r-a.r)*t),g:clamp(a.g+(b2.g-a.g)*t),b:clamp(a.b+(b2.b-a.b)*t)});
 const rgb=(c)=>`rgb(${clamp(c.r)},${clamp(c.g)},${clamp(c.b)})`;
 const bg1=dark(mix(base,wallc,0.25),0.55);
 const bg2=dark(mix(base,wallc,0.45),0.30);
 const panel=dark(mix(base,wallc,0.20),0.42);
 const panel2=dark(mix(base,wallc,0.35),0.28);
 const border=mix(wallc,{r:120,g:180,b:220},0.35);
 const border2=mix(base,{r:180,g:230,b:255},0.45);
 const accent=mix(base,{r:255,g:230,b:122},0.55);
 const accent2=mix(base,{r:56,g:167,b:199},0.55);
 const text=mix(base,{r:210,g:235,b:245},0.65);
 const muted=dark(mix(wallc,{r:66,g:106,b:132},0.4),0.75);
 root.style.setProperty('--hud-bg1',rgb(bg1));
 root.style.setProperty('--hud-bg2',rgb(bg2));
 root.style.setProperty('--hud-panel',rgb(panel));
 root.style.setProperty('--hud-panel2',rgb(panel2));
 root.style.setProperty('--hud-border',rgb(border));
 root.style.setProperty('--hud-border2',rgb(border2));
 root.style.setProperty('--hud-accent',rgb(accent));
 root.style.setProperty('--hud-accent2',rgb(accent2));
 root.style.setProperty('--hud-text',rgb(text));
 root.style.setProperty('--hud-muted',rgb(muted));
 root.style.setProperty('--hud-scroll',rgb(dark(wallc,0.45)));
 root.setAttribute('data-tema-hud', String(id||''));
 } catch(e) { /* tema HUD externo opcional */ }
 }

 /**
 * Gera uma nova masmorra aleatória usando o algoritmo GridFloorGen do PMDO.
 */
 gerarMapaDebugSalaUnica(tamanho = 30) {
  const largura = Math.max(6, Math.trunc(Number(tamanho) || 30));
  const altura = largura;
  this.colunasGrid = largura;
  this.linhasGrid = altura;
  this.armadilhas = new Map();
  this.matrizTiles = Array.from({ length: altura }, (_, y) =>
    new Uint8Array(largura).map((_, x) => (x === 0 || x === largura - 1 || y === 0 || y === altura - 1) ? 1 : 0)
  );
  const sala = { id: 0, col: 0, row: 0, x: 1, y: 1, w: largura - 2, h: altura - 2, centroX: Math.floor(largura / 2), centroY: Math.floor(altura / 2) };
  const escada = { x: Math.max(2, largura - 3), y: Math.max(2, altura - 3), direcao: "descer" };
  this.mapaAtual = { largura, altura, matriz: this.matrizTiles, salas: [sala], spawnLider: { x: sala.centroX, y: sala.centroY }, spawnsInimigos: [], escada };
  this.seedAndar = fnv1a64(this.matrizTiles, this.colunasGrid, this.linhasGrid);
  const stride = this.colunasGrid + 40;
  const bits = new Uint8Array(stride * (this.linhasGrid + 40));
  for (let y = -20; y < this.linhasGrid + 20; y++) {
    for (let x = -20; x < this.colunasGrid + 20; x++) {
      const h = renoiseGet2D(this.seedAndar, x, y);
      bits[(y + 20) * stride + (x + 20)] = Number(h & 1n) | (Number((h >> 1n) & 1n) << 1);
    }
  }
  this.bitsVariantes = bits;
  window.escadaGrid = escada;
  if (window.itensChaoManager && typeof window.itensChaoManager.limpar === "function") window.itensChaoManager.limpar();
  this.aplicarTemaDoAndar((typeof window !== "undefined" && window.andarAtual) || 1);
  this._aplicarClimaDoAndar();
  // Debug 30x30: visibilidade limpa (sem escuridao herdada do andar anterior).
  const visaoDebug = { tileSight: 0, charSight: 0, tileSightRadius: -1, charSightRadius: -1 };
  if (window.visao && typeof window.visao.definirVisao === 'function') window.visao.definirVisao(visaoDebug);
  this.visaoDoAndar = visaoDebug;
  window.mapaDebugSemCriaturas = true;
  return this.mapaAtual;
 }

 gerarNovoMapa(largura = 42, altura = 32, opcoes = {}) {
 if (typeof window !== "undefined") window.mapaDebugSemCriaturas = false;
 if (!this.gerador && typeof MapGeneratorPMDO !== "undefined") {
 this.gerador = new MapGeneratorPMDO();
 }

 this.colunasGrid = largura;
 this.linhasGrid = altura;
 this.armadilhas = new Map();

 if (this.gerador) {
 // Terrenos declarados pela zona/piso e FloorDef canonico (B2/B3).
 let tiposTerreno = null;
 let floorDef = opcoes.floorDef || null;
 let zona = null;
 const andar = (typeof window !== "undefined" && Number(window.andarAtual) > 0) ? Number(window.andarAtual) : 1;
 try {
  zona = (typeof window !== "undefined" && window.zoneLoader?.zonaDoAndar)
   ? window.zoneLoader.zonaDoAndar(andar) : null;
  if (zona && typeof window.zoneLoader.terrenosDoAndar === "function") {
   tiposTerreno = window.zoneLoader.terrenosDoAndar(zona, andar);
  }
  if (!floorDef && zona && typeof window !== "undefined" && window.zoneFloorPlan && typeof window.zoneFloorPlan.obterFloorDef === "function") {
   floorDef = window.zoneFloorPlan.obterFloorDef(zona.id, andar, 0);
  }
 } catch (_) { tiposTerreno = null; }

 let seed = (opcoes && opcoes.seed !== undefined) ? opcoes.seed : undefined;
 if (seed === undefined && typeof window !== "undefined" && window.__seedRun !== undefined && window.__seedRun !== null) {
  seed = `${window.__seedRun}:${zona ? zona.id : 'legacy'}:${andar}`;
 }

 const genOpts = {
  terrenos: tiposTerreno,
  floorDef,
  seed
 };
 if (opcoes.larguraExplicita || !floorDef) {
  genOpts.largura = this.colunasGrid;
  genOpts.altura = this.linhasGrid;
  genOpts.colsGrade = 3;
  genOpts.linsGrade = 3;
 }
 this.mapaAtual = this.gerador.gerar(genOpts);
 this.matrizTiles = this.mapaAtual.matriz;
 this.colunasGrid = this.mapaAtual.largura || this.colunasGrid;
 this.linhasGrid = this.mapaAtual.altura || this.linhasGrid;
 this.seedLayout = this.mapaAtual.seed;
 if (typeof window !== "undefined" && window.minimap && typeof window.minimap.reiniciar === "function") {
  window.minimap.reiniciar();
 }
 if (typeof window !== "undefined" && window.visao && typeof window.visao.reiniciar === "function") {
  window.visao.reiniciar();
 }
 } else {
 // Fallback de segurança se MapGeneratorPMDO ainda não estiver carregado
 this.matrizTiles = Array.from({ length: altura }, (_, y) =>
 new Uint8Array(largura).map((_, x) =>
 (x === 0 || x === largura - 1 || y === 0 || y === altura - 1) ? 1 : 0
 )
 );
 this.mapaAtual = {
 largura,
 altura,
 matriz: this.matrizTiles,
 salas: [{ id: 0, x: 2, y: 2, w: largura - 4, h: altura - 4, centroX: Math.floor(largura / 2), centroY: Math.floor(altura / 2) }],
 spawnLider: { x: Math.floor(largura / 2), y: Math.floor(altura / 2) },
 spawnsInimigos: [],
 escada: null
 };
 }


// -------------------------------------------------------------------------
 // VARIANTES DECORATIVAS DO ANDAR (canônico PMDO): seed = FNV-1a 64-bit
 // da matriz (equivalente do rand.FirstSeed — o gerador usa Math.random,
 // sem seed exposta) + bits-grid pré-computado (2 bits/célula: LSB e bit 1
 // do ReNoise murmur3, tudo o que SelectTileVariant lê para n<=3).
 // Range estendido ±20 células: o entorno além-mapa também varia.
 // Benchmark: 5904 hashes = ~19ms (uma vez por andar).
 // -------------------------------------------------------------------------
 this.seedAndar = fnv1a64(this.matrizTiles, this.colunasGrid, this.linhasGrid);
 const stride = this.colunasGrid + 40;
 const bits = new Uint8Array(stride * (this.linhasGrid + 40));
 for (let y = -20; y < this.linhasGrid + 20; y++) {
 for (let x = -20; x < this.colunasGrid + 20; x++) {
 const h = renoiseGet2D(this.seedAndar, x, y);
 bits[(y + 20) * stride + (x + 20)] = Number(h & 1n) | (Number((h >> 1n) & 1n) << 1);
 }
 }
 this.bitsVariantes = bits;

 // Direção canônica da escada do andar (Data/Zone: MapTileStep com
 // Tile.ID stairs_go_up / stairs_go_down). Sem dado extraído, preserva a
 // descida usada pela jornada legada.
 const andarEscada = (typeof window !== "undefined" && Number(window.andarAtual) > 0) ? Number(window.andarAtual) : 1;
 const zonaEscada = window.zoneLoader?.obterDungeonSelecionada?.() || window.zoneLoader?.zonaDoAndar?.(andarEscada) || null;
 const direcaoEscada = window.zoneLoader?.direcaoEscadaDoAndar?.(zonaEscada, andarEscada) || "descer";
 this.direcaoEscadaAtual = direcaoEscada;
 if (this.mapaAtual && this.mapaAtual.escada) this.mapaAtual.escada.direcao = direcaoEscada;

 // Visibilidade real do andar (canonico MapDataStep.TileSight/CharSight).
 // O MapStatus "fog" continua cosmético; aqui entra a escuridão que afeta
 // FOV, renderização e percepção da IA.
 const visaoAndar = window.zoneLoader?.visaoDoAndar?.(zonaEscada, andarEscada) || null;
 if (window.visao && typeof window.visao.definirVisao === 'function') {
   window.visao.definirVisao(visaoAndar);
 }
 this.visaoDoAndar = visaoAndar;

 // Fonte oficial do marcador de escada no minimap (quadrado azul-ciano):
 // atualiza o window.escadaGrid a cada andar regenerado (Zone.GetMap canônico)
 window.escadaGrid = (this.mapaAtual && this.mapaAtual.escada) ? this.mapaAtual.escada : null;

 // Novo andar = novo conjunto de itens no chão
 if (window.itensChaoManager && typeof window.itensChaoManager.limpar === "function") {
 window.itensChaoManager.limpar();
 }

 // Aplica o tema de tileset do andar corrente (no-op sem manifesto):
 // rotação _legado (B1F) → 154 temas PMDO (B2F+) → repete no ciclo
 this._terrenosAtivosPorTipo = {};
 this.aplicarTemaDoAndar((typeof window !== "undefined" && window.andarAtual) || 1);
 this._precarregarTerrenosDoAndar();

 // Clima canonico do piso; sorteio de 30% so como fallback:
 this._aplicarClimaDoAndar();

 return this.mapaAtual;
 }

 // =========================================================================
 // CONSULTA DA ESCADA: SQM único da escada de descida do andar atual.
 // BlockItem: true no stairs_go_down.json — itens futuros NUNCA devem nascer
 // neste SQM (checar com ehEscada antes de despawnar qualquer item).
 // =========================================================================
 ehEscada(x, y) {
 const escada = (this.mapaAtual && this.mapaAtual.escada) || window.escadaGrid;
 return Boolean(escada
 && Number.isInteger(x) && Number.isInteger(y)
 && escada.x === x && escada.y === y);
 }

 isChao(x, y) {
 if (!Number.isInteger(x) || !Number.isInteger(y)) return false;
 if (!this.matrizTiles) return false;
 if (x < 0 || x >= this.colunasGrid || y < 0 || y >= this.linhasGrid) return false;
 return this.matrizTiles[y][x] === 0;
 }

 // =========================================================================
 // TERRENO DOS TILES (PMDO TerrainData.TerrainStates)
 // O mapa deste motor e binario (0 = chao, 1 = parede), mas os eventos de
 // tile do PMDC dependem do ID/estados do terreno. Mapeamento canonico minimo
 // observado nos dados do PMDO:
 //   parede interna  = "wall"        -> [WallTerrainState]
 //   parede de borda = "unbreakable" -> [] (a geracao do PMDO marca a moldura
 //                                      externa como impassavel permanente)
 //   chao            = "floor"       -> []
 // Nao existe terreno "grass" (FoliageTerrainState) gerado no mapa atual, o
 // que torna RemoveTerrainStateEvent(Foliage) um no-op fiel (como no PMDO em
 // um andar sem folhagem).
 // =========================================================================
 _ehBordaDoMapa(x, y) {
 if (!Number.isInteger(x) || !Number.isInteger(y)) return true;
 return (x <= 0 || y <= 0 || x >= this.colunasGrid - 1 || y >= this.linhasGrid - 1);
 }

 terrenoTipo(x, y) {
 if (!Number.isInteger(x) || !Number.isInteger(y)) return null;
 if (x < 0 || x >= this.colunasGrid || y < 0 || y >= this.linhasGrid) return null;
 if (!this.matrizTiles) return null;
 if (this.matrizTiles[y][x] !== 0) return this._ehBordaDoMapa(x, y) ? "unbreakable" : "wall";
 // Camada informativa da R2 2.2: tipos gerados declarados pelo piso.
 if (typeof window !== "undefined" && window.terreno
     && typeof window.terreno.tipoEm === "function") {
  const tipo = window.terreno.tipoEm(x, y);
  if (tipo && tipo !== "floor" && tipo !== "wall") return tipo;
 }
 return "floor";
 }

 terrenoEstados(x, y) {
 const tipo = this.terrenoTipo(x, y);
 if (typeof window !== "undefined" && window.terreno
     && typeof window.terreno.estadosEm === "function") {
  const estados = window.terreno.estadosEm(x, y);
  if (estados.length) return estados;
 }
 if (tipo === "wall") return ["WallTerrainState"];
 return [];
 }

 obterTipoTerreno(x, y) {
  return this.terrenoTipo(x, y);
 }

 // TerrainData.BlockDiagonal canonico: so wall e unbreakable bloqueiam quina diagonal e projeteis.
 tileBloqueiaDiagonal(x, y) {
  if (!Number.isInteger(x) || !Number.isInteger(y)) return true;
  if (x < 0 || y < 0 || x >= this.colunasGrid || y >= this.linhasGrid) return true;
  const tipo = this.terrenoTipo(x, y);
  if (!tipo) return true;
  if (typeof window !== "undefined" && window.terreno && typeof window.terreno.BLOCK_DIAGONAL === "object") {
   return Boolean(window.terreno.BLOCK_DIAGONAL[tipo]);
  }
  return tipo === "wall" || tipo === "unbreakable";
 }

 // TerrainData.BlockLight canonico (grass, wall, unbreakable = true; floor, water, lava, pit = false).
 tileBloqueiaLuz(x, y) {
  if (!Number.isInteger(x) || !Number.isInteger(y)) return true;
  if (x < 0 || y < 0 || x >= this.colunasGrid || y >= this.linhasGrid) return true;
  if (!this.isChao(x, y)) return true;
  if (typeof window !== "undefined" && window.terreno && typeof window.terreno.blockLightEm === "function") {
   return window.terreno.blockLightEm(x, y);
  }
  return false;
 }

 // Converte o tile para outro terreno (ChangeTerrainEvent/RemoveTerrainEvent/
 // ShatterTerrainEvent). Atualiza tanto matrizTiles (0/1) quanto window.terreno.
 // "unbreakable" nunca pode ser alterado (equivale ao GenUnbreakable do PMDO).
 alterarTerreno(x, y, tipoDestino) {
 if (!Number.isInteger(x) || !Number.isInteger(y)) return false;
 if (!this.matrizTiles) return false;
 if (x < 0 || x >= this.colunasGrid || y < 0 || y >= this.linhasGrid) return false;
 const atual = this.terrenoTipo(x, y);
 if (atual === "unbreakable") return false;
 const tipoNorm = String(tipoDestino || "floor").toLowerCase();
 const destinoMatriz = (tipoNorm === "wall") ? 1 : 0;
 const mudouMatriz = this.matrizTiles[y][x] !== destinoMatriz;
 const mudouTipo = atual !== tipoNorm;
 if (!mudouMatriz && !mudouTipo) return false;
 this.matrizTiles[y][x] = destinoMatriz;
 if (typeof window !== "undefined" && window.terreno && typeof window.terreno.definirTipoEm === "function") {
  window.terreno.definirTipoEm(x, y, tipoNorm);
 }
 // A matriz do mapa e a mesma referencia; garante consistencia caso algum
 // andar tenha sido clonado pelo gerador.
 if (this.mapaAtual && this.mapaAtual.matriz && this.mapaAtual.matriz !== this.matrizTiles) {
 this.mapaAtual.matriz = this.matrizTiles;
 }
 return true;
 }

 // Armadilhas: SetTrapEvent/RemoveTrapEvent/RevealTrapEvent do PMDC.
 // SetTrapEvent grava Owner e Revealed no EffectTile do tile (SingleCharEvent.cs).
 obterArmadilha(x, y) {
 if (!this.armadilhas) return null;
 return this.armadilhas.get(x + "," + y) || null;
 }

 definirArmadilha(x, y, id, opcoes = {}) {
 if (!this.armadilhas) this.armadilhas = new Map();
 const k = x + "," + y;
 if (this.armadilhas.has(k)) return false;
 this.armadilhas.set(k, {
  id: String(id || ""),
  revelada: opcoes.revelada === true,
  owner: opcoes.owner || 'none',
  x, y
 });
 return true;
 }

 removerArmadilha(x, y) {
 if (!this.armadilhas) return false;
 return this.armadilhas.delete(x + "," + y);
 }

 revelarArmadilha(x, y) {
 const t = this.obterArmadilha(x, y);
 if (!t) return false;
 t.revelada = true;
 return true;
 }

 obterAtorEm(x, y, ignorarAtor = null) {
 const ocupantes = [window.player || window.player, ...(window.listaInimigos || []), ...(window.listaAliados || [])];
 return ocupantes.find(actor => actor && !actor.estaMorrendo && actor !== ignorarAtor && actor.gridX === x && actor.gridY === y) || null;
 }

 verificarChaoCaminhavel(x, y, ignorarAtor = null, ignorarPersonagens = false) {
 const tipo = (typeof this.terrenoTipo === 'function') ? this.terrenoTipo(x, y) : null;
 let passavelBase = this.isChao(x, y);
 if (tipo && typeof window !== 'undefined' && window.terreno && typeof window.terreno.podePassarTipo === 'function') {
  passavelBase = window.terreno.podePassarTipo(ignorarAtor, tipo);
 }
 const ctxTerreno = {
   tipo,
   podePassar: passavelBase
 };
 if (typeof window !== 'undefined' && window.salasEspeciais && typeof window.salasEspeciais.ehTileBloqueado === 'function') {
  if (window.salasEspeciais.ehTileBloqueado(x, y)) return false;
 }
 if (typeof window !== 'undefined' && window.iqSkillsHooks
     && typeof window.iqSkillsHooks.aplicar === 'function') {
  const ator = ignorarAtor || ((typeof window.obterAtorControlado === 'function')
    ? window.obterAtorControlado() || window.player : window.player);
  window.iqSkillsHooks.aplicar('terrenoPassagem', ator, ctxTerreno);
 }
 if (!ctxTerreno.podePassar) return false;
 // GetPathsPermissive (AIPlan.cs): ignora personagens, so o terreno bloqueia.
 if (ignorarPersonagens) return true;
 return !this.obterAtorEm(x, y, ignorarAtor);
 }

 obterSalaEm(x, y) {
 if (!this.mapaAtual || !this.mapaAtual.salas) return null;
 return this.mapaAtual.salas.find(s =>
 x >= s.x && x < s.x + s.w && y >= s.y && y < s.y + s.h
 ) || null;
 }

 // =========================================================================
 // AUTOTILING CANÔNICO 8-DIRECIONAL DO PMDO PARA PAREDES (máscara 26 papéis)
 // =========================================================================
 // Máscara canônica (MapLayer.CalculateAutotiles + AutoTileAdjacent): bit
 // LIGADO = vizinho é do MESMO terreno (parede; fora do mapa = parede —
 // isChao já devolve false lá fora). Diagonal só conta quando os 2
 // cardeais adjacentes E a diagonal são do mesmo terreno.
 _mascaraParede(x, y) {
 const chaoBaixo = this.isChao(x, y + 1);
 const chaoCima = this.isChao(x, y - 1);
 const chaoEsq = this.isChao(x - 1, y);
 const chaoDir = this.isChao(x + 1, y);

 let k = 0;
 if (!chaoBaixo) k |= 0x01; // Baixo
 if (!chaoEsq) k |= 0x02; // Esquerda
 if (!chaoCima) k |= 0x04; // Cima
 if (!chaoDir) k |= 0x08; // Direita
 if ((k & 0x03) === 0x03 && !this.isChao(x - 1, y + 1)) k |= 0x10; // SO
 if ((k & 0x06) === 0x06 && !this.isChao(x - 1, y - 1)) k |= 0x20; // NO
 if ((k & 0x0C) === 0x0C && !this.isChao(x + 1, y - 1)) k |= 0x40; // NE
 if ((k & 0x09) === 0x09 && !this.isChao(x + 1, y + 1)) k |= 0x80; // SE
 return k;
 }

 obterChaveAutotilingParede(x, y) {
 // 26 papéis; máscara fora da tabela → Centro (default canônico TilexFF
 // do AutoTileAdjacent.GetTileVariants — junções com borda 0x3F/0x0E/
 // 0xCF e recortes raros caem aqui, exatamente como no jogo)
 return PAPEL_PAREDE_POR_MASCARA[this._mascaraParede(x, y)] || "Centro";
 }

 // =========================================================================
 // AUTOTILING CANÔNICO DO PMDO PARA CHÃO (SEAMLESS FLOOR TEXTURE)
 // Mantém o piso de areia e pedrinhas limpo, contínuo e orgânico como no PMDO
 // =========================================================================
 obterChaveAutotilingChao(x, y) {
 const pCima = !this.isChao(x, y - 1);
 const pBaixo = !this.isChao(x, y + 1);
 const pEsq = !this.isChao(x - 1, y);
 const pDir = !this.isChao(x + 1, y);

 // Cantos internos do chão (parede em cima+esquerda etc.): tile de canto
 // real do sheet. As máscaras de canto do CHÃO são espelhadas 180° em
 // relação às de parede (NO↔SE, NE↔SO) porque o papel é nomeado pela
 // região de chão — espelho exato do AutoTileAdjacent do PMDO.
 if (pCima && pEsq && !pBaixo && !pDir) return "NO";
 if (pCima && pDir && !pBaixo && !pEsq) return "NE";
 if (pBaixo && pEsq && !pCima && !pDir) return "SO";
 if (pBaixo && pDir && !pCima && !pEsq) return "SE";

 // Borda superior do chão encostada na parede Norte (recebe sombra suave)
 if (pCima && !pBaixo) return "S";
 // Borda inferior do chão encostada na parede Sul
 if (pBaixo && !pCima) return "N";
 // Margens laterais
 if (pEsq && !pDir) return "L";
 if (pDir && !pEsq) return "O";

 // BOCA DE CORREDOR (Tilex9F/6F/CF/3F do AutoTileAdjacent): os 4
 // cardeais são chão e EXATAMENTE o par de diagonais de um mesmo lado é
 // parede (as "bochechas" da boca do corredor, ~4,7% do chão). O guard
 // dos 4 cardeais é essencial: corredores de 1 célula de largura
 // (cardeais opostos parede, máscara 0x05/0x0A) NÃO são boca — ficam
 // Centro (simplificação acordada). Outros arranjos → Centro (default
 // TilexFF).
 const pNO = !this.isChao(x - 1, y - 1);
 const pNE = !this.isChao(x + 1, y - 1);
 const pSO = !this.isChao(x - 1, y + 1);
 const pSE = !this.isChao(x + 1, y + 1);
 if (!pCima && !pBaixo && !pEsq && !pDir) {
 if (pNO && pNE && !pSO && !pSE) return "BCima";
 if (pSO && pSE && !pNO && !pNE) return "BBaixo";
 if (pNO && pSO && !pNE && !pSE) return "BEsq";
 if (pNE && pSE && !pNO && !pSO) return "BDir";
 }

 // Miolo e quinas com piso contínuo sem cortes artificiais
 return "Centro";
 }

 // =========================================================================
 // VARIANTE DECORATIVA DA CÉLULA (AutoTileBase.SelectTileVariant canônico):
 // cada variante é metade tão provável quanto a anterior — 50/25/25 para
 // n=3, 50/50 para n=2, 100% para n=1. Implementação por bits (idêntica ao
 // loop com break da fonte): bit0=1 → v0; senão bit1=1 → v1; senão v2.
 // =========================================================================
 _indiceVariante(x, y, n) {
 if (n < 2 || !this.bitsVariantes) return 0;
 const stride = this.colunasGrid + 40;
 const b = this.bitsVariantes[(y + 20) * stride + (x + 20)];
 if (b & 1) return 0;
 return (n > 2) ? ((b & 2) ? 1 : 2) : 1;
 }

 desenharCenario(ctx) {
 ctx.save();
 ctx.imageSmoothingEnabled = false;

 // Se o tileset ainda não carregou, desenha placeholders sólidos
 if (!this.tilesetCarregado) {
 for (let y = 0; y < this.linhasGrid; y++) {
 for (let x = 0; x < this.colunasGrid; x++) {
 ctx.fillStyle = this.isChao(x, y) ? "#333333" : "#2d4a1d";
 ctx.fillRect(x * this.tamanhoBloco, y * this.tamanhoBloco, this.tamanhoBloco, this.tamanhoBloco);
 }
 }
 this._desenharEscada(ctx);
 this._desenharLoja(ctx);
 ctx.restore();
 return;
 }

 const tb = this.tamanhoBloco;
 const rochaSolida = this.canvasesParedes["Centro"];
 const pisoCentro = this.canvasesChao["Centro"];

 // 1. Preenche todo o entorno além-mapa com rocha maciça contínua da caverna
 // Área estendida (-20 a +20) para cobrir a visão móvel da câmera 13x10 —
 // com variantes do Centro sorteadas pelo ReNoise (o bits-grid cobre
 // também o entorno além-mapa, como as coords absolutas do jogo)
 const nRocha = rochaSolida.length;
 for (let y = -20; y < this.linhasGrid + 20; y++) {
 for (let x = -20; x < this.colunasGrid + 20; x++) {
 if (x >= 0 && x < this.colunasGrid && y >= 0 && y < this.linhasGrid) continue;
 ctx.drawImage(rochaSolida[this._indiceVariante(x, y, nRocha)], x * tb, y * tb, tb, tb);
 }
 }

 // 2. Renderiza os blocos da masmorra com Autotiling Canônico PMDO
 // + variante decorativa da célula (SelectTileVariant 50/25/25)
 const totalFrames60 = Math.floor((Date.now() || 0) * 0.06);
 for (let y = 0; y < this.linhasGrid; y++) {
 for (let x = 0; x < this.colunasGrid; x++) {
 const posX = x * tb;
 const posY = y * tb;

 if (!this.isChao(x, y)) {
 // Parede ou Rocha Sólida
 const arr = this.canvasesParedes[this.obterChaveAutotilingParede(x, y)] || rochaSolida;
 ctx.drawImage(arr[this._indiceVariante(x, y, arr.length)], posX, posY, tb, tb);
 } else {
 // Chão transitável ou terreno especial (water, water_poison, lava, pit, grass, floor_cloud)
 const arr = this.canvasesChao[this.obterChaveAutotilingChao(x, y)] || pisoCentro;
 ctx.drawImage(arr[this._indiceVariante(x, y, arr.length)], posX, posY, tb, tb);
 const tipoTerreno = this.terrenoTipo(x, y);
 if (tipoTerreno && tipoTerreno !== 'floor' && tipoTerreno !== 'wall' && tipoTerreno !== 'unbreakable') {
  this._desenharTerrenoEspecial(ctx, tipoTerreno, x, y, posX, posY, tb, totalFrames60);
 }
 }
 }
 }

 // 3. ESCADA DE DESCIDA: sprite canônica Stairs_Down.png do PMDO sobre o
 // piso (objeto de chão — personagens caminham por cima dela)
 this._desenharEscada(ctx);
 this._desenharLoja(ctx);
 if (typeof window !== 'undefined' && window.salasEspeciais && typeof window.salasEspeciais.desenhar === 'function') {
  window.salasEspeciais.desenhar(ctx, tb);
 }

 ctx.restore();
 }

 // =========================================================================
 // AUTOTILING E RENDERIZACAO CANONICA DE TERRENOS ESPECIAIS DO PMDO
 // (AutoTileAdjacent 47 mascaras + SelectTileVariant ReNoise + TileLayer 60fps)
 // =========================================================================
 resolverAutotileTerreno(tipo) {
  if (!tipo) return null;
  if (!this.manifestoTerrenosTiles && typeof window !== "undefined" && window.TERRENOS_TILES_MANIFEST && window.TERRENOS_TILES_MANIFEST.autotiles) {
   this.manifestoTerrenosTiles = window.TERRENOS_TILES_MANIFEST;
  }
  const manifesto = this.manifestoTerrenosTiles;
  if (!manifesto || !manifesto.autotiles) return null;
  const reg = manifesto.autotiles;
  const defaults = manifesto.defaults || {};

  const andar = (typeof window !== "undefined" && Number(window.andarAtual) > 0) ? Number(window.andarAtual) : 1;
  const zona = (typeof window !== "undefined" && window.zoneLoader?.zonaDoAndar) ? window.zoneLoader.zonaDoAndar(andar) : null;
  const mapZona = (zona && typeof window !== "undefined" && window.zoneLoader?.terrenoTilesetsDoAndar)
   ? window.zoneLoader.terrenoTilesetsDoAndar(zona, andar)
   : null;

  const cacheKey = `${this.temaAtual || ""}|${zona ? zona.id : ""}|${andar}|${tipo}`;
  if (this._terrenosAtivosPorTipo && this._terrenosAtivosPorTipo[cacheKey]) {
   return this._terrenosAtivosPorTipo[cacheKey];
  }

  let escolhido = null;
  const temaAtivo = this.temaAtual && this.temaAtual !== "_legado" && this.temaAtual !== "_classico" ? this.temaAtual : null;

  if (tipo === "grass") {
   if (mapZona && mapZona.grass && reg[mapZona.grass]) {
    escolhido = mapZona.grass;
   } else if (defaults.grass && reg[defaults.grass]) {
    escolhido = defaults.grass;
   }
  } else {
   // 1. Mapeamento explicito da zona/andar quando casa com o tema ativo ou define
   //    autotiles distintos por terreno (ex: sleeping_caldera: water != lava).
   const secDistintos = mapZona
    ? new Set([mapZona.water, mapZona.lava, mapZona.pit, mapZona.water_poison].filter(Boolean)).size > 1
    : false;
   if (mapZona && mapZona[tipo] && reg[mapZona[tipo]] && (secDistintos || (temaAtivo && mapZona.floor === temaAtivo))) {
    escolhido = mapZona[tipo];
   }

   // 2. Secondary do tema visual ativo (bordas 100% casadas com o chao da tela),
   //    desde que a categoria visual corresponda ao tipo do terreno.
   if (!escolhido && temaAtivo) {
    const candSec = temaAtivo + "_secondary";
    const infoSec = reg[candSec];
    if (infoSec) {
     const compativel = (infoSec.cat === tipo)
      || (tipo === "pit" && infoSec.cat === "floor_cloud")
      || (tipo === "floor_cloud" && infoSec.cat === "pit");
     if (compativel) escolhido = candSec;
    }
    if (!escolhido && mapZona && mapZona.secondary && reg[mapZona.secondary] && mapZona.floor === temaAtivo) {
     const infoM = reg[mapZona.secondary];
     if (infoM.cat === tipo || (tipo === "pit" && infoM.cat === "floor_cloud")) {
      escolhido = mapZona.secondary;
     }
    }
   }

   // 3. Se a zona declarou um autotile cuja categoria visual bate com o terreno
   if (!escolhido && mapZona && mapZona[tipo] && reg[mapZona[tipo]] && reg[mapZona[tipo]].cat === tipo) {
    escolhido = mapZona[tipo];
   }

   // 4. Fallback canonico do PMDO por tipo de terreno
   if (!escolhido && defaults[tipo] && reg[defaults[tipo]]) {
    escolhido = defaults[tipo];
   }
  }

  if (escolhido && this._terrenosAtivosPorTipo) {
   this._terrenosAtivosPorTipo[cacheKey] = escolhido;
  }
  return escolhido;
 }

 _carregarAutotileTerreno(id) {
  if (!id || !this.manifestoTerrenosTiles) return null;
  if (this.cacheTerrenosTiles[id]) return this.cacheTerrenosTiles[id];

  const versao = encodeURIComponent(this.manifestoTerrenosTiles.versao || "1");
  const entry = { id, estado: "loading", img: null, meta: null };
  this.cacheTerrenosTiles[id] = entry;

  if (typeof Image === "undefined" || typeof fetch === "undefined") {
   entry.estado = "error";
   return entry;
  }

  let imgOk = false;
  let metaOk = false;
  const concluir = () => {
   if (imgOk && metaOk && entry.estado === "loading") entry.estado = "ready";
  };

  const img = new Image();
  img.onload = () => { entry.img = img; imgOk = true; concluir(); };
  img.onerror = () => { entry.estado = "error"; };
  img.src = "assets/tiles/terrenos/" + encodeURIComponent(id) + ".png?v=" + versao;

  fetch("assets/tiles/terrenos/" + encodeURIComponent(id) + ".json?v=" + versao)
   .then(r => (r.ok ? r.json() : null))
   .then(j => {
    if (j && j.masks) {
     entry.meta = j;
     metaOk = true;
     concluir();
    } else {
     entry.estado = "error";
    }
   })
   .catch(() => { entry.estado = "error"; });

  return entry;
 }

 _precarregarTerrenosDoAndar() {
  if (!this.manifestoTerrenosTiles) return;
  const presentes = new Set();
  if (typeof window !== "undefined" && window.terreno && Array.isArray(window.terreno.camada)) {
   for (const linha of window.terreno.camada) {
    if (!Array.isArray(linha)) continue;
    for (const t of linha) {
     if (t && t !== "floor" && t !== "wall" && t !== "unbreakable") presentes.add(t);
    }
   }
  }
  for (const tipo of presentes) {
   const id = this.resolverAutotileTerreno(tipo);
   if (id) this._carregarAutotileTerreno(id);
  }
 }

 // Mascara 8-direcional canonica (Map.cs::CalculateTerrainAutotiles + AutoTileAdjacent.cs)
 // Bit LIGADO = vizinho tem o mesmo terreno (ou fora do mapa = ligado).
 _mascaraTerrenoEspecial(x, y, tipo) {
  const mesmo = (nx, ny) => {
   if (nx < 0 || ny < 0 || nx >= this.colunasGrid || ny >= this.linhasGrid) return true;
   return this.terrenoTipo(nx, ny) === tipo;
  };
  let k = 0;
  if (mesmo(x, y + 1)) k |= 0x01; // Baixo
  if (mesmo(x - 1, y)) k |= 0x02; // Esquerda
  if (mesmo(x, y - 1)) k |= 0x04; // Cima
  if (mesmo(x + 1, y)) k |= 0x08; // Direita
  if ((k & 0x03) === 0x03 && mesmo(x - 1, y + 1)) k |= 0x10; // SO
  if ((k & 0x06) === 0x06 && mesmo(x - 1, y - 1)) k |= 0x20; // NO
  if ((k & 0x0C) === 0x0C && mesmo(x + 1, y - 1)) k |= 0x40; // NE
  if ((k & 0x09) === 0x09 && mesmo(x + 1, y + 1)) k |= 0x80; // SE
  return k;
 }

 /**
  * Desenha o terreno especial (grass, water, water_poison, lava, pit, floor_cloud)
  * usando os autotiles canonicos extraidos do PMDO (47 mascaras + variantes ReNoise
  * + animacao de TileLayer a 60 FPS), com fallback procedural enquanto carrega.
  */
 _desenharTerrenoEspecial(ctx, tipo, gx, gy, px, py, tb, totalFrames60) {
  const autotileId = this.resolverAutotileTerreno(tipo);
  if (autotileId) {
   const entry = this._carregarAutotileTerreno(autotileId);
   if (entry && entry.estado === "ready" && entry.img && entry.meta) {
    const masks = entry.meta.masks;
    const cols = entry.meta.cols || 16;
    const mask = this._mascaraTerrenoEspecial(gx, gy, tipo);
    const vars = masks[String(mask)] || masks["255"];
    if (vars && vars.length > 0) {
     const vi = this._indiceVariante(gx, gy, vars.length);
     const layers = vars[vi] || vars[0];
     const tf = (totalFrames60 !== undefined) ? totalFrames60 : Math.floor((Date.now() || 0) * 0.06);
     for (let li = 0; li < layers.length; li++) {
      const layer = layers[li];
      const frameLen = layer[0] || 60;
      const frames = layer[1];
      if (!frames || !frames.length) continue;
      const fIdx = (frames.length === 1)
       ? frames[0]
       : frames[Math.floor(tf / frameLen) % frames.length];
      if (fIdx < 0) continue;
      const sx = (fIdx % cols) * 24;
      const sy = Math.floor(fIdx / cols) * 24;
      ctx.drawImage(entry.img, sx, sy, 24, 24, px, py, tb, tb);
     }
     return;
    }
   }
  }

  // Fallback procedural apenas enquanto o PNG/JSON ainda carrega ou sem manifesto
  const mesmo = (nx, ny) => this.terrenoTipo(nx, ny) === tipo;
  const fase = Math.floor((Date.now() || 0) / 420) % 4;
  const topo = !mesmo(gx, gy - 1);
  const baixo = !mesmo(gx, gy + 1);
  const esq = !mesmo(gx - 1, gy);
  const dir = !mesmo(gx + 1, gy);
  const b = Math.max(2, Math.floor(tb / 8));

  if (tipo === 'water' || tipo === 'water_poison') {
   const corBase = tipo === 'water' ? '#1f5eb8' : '#6c2eb9';
   const corBorda = tipo === 'water' ? '#123978' : '#401875';
   const corBrilho = tipo === 'water' ? '#6ec4ff' : '#c47dff';
   ctx.fillStyle = corBase;
   ctx.fillRect(px, py, tb, tb);
   ctx.fillStyle = corBorda;
   if (topo) ctx.fillRect(px, py, tb, b);
   if (baixo) ctx.fillRect(px, py + tb - b, tb, b);
   if (esq) ctx.fillRect(px, py, b, tb);
   if (dir) ctx.fillRect(px + tb - b, py, b, tb);
   ctx.fillStyle = corBrilho;
   const ox = ((gx * 5 + gy * 3 + fase * 2) % Math.max(4, tb - 10)) + 2;
   const oy = ((gx * 3 + gy * 7) % Math.max(4, tb - 8)) + 3;
   ctx.fillRect(px + ox, py + oy, 6, 2);
   ctx.fillRect(px + ((ox + 9) % (tb - 6)), py + ((oy + 8) % (tb - 4)), 4, 2);
  } else if (tipo === 'lava') {
   ctx.fillStyle = '#c83e0b';
   ctx.fillRect(px, py, tb, tb);
   ctx.fillStyle = '#731a05';
   if (topo) ctx.fillRect(px, py, tb, b);
   if (baixo) ctx.fillRect(px, py + tb - b, tb, b);
   if (esq) ctx.fillRect(px, py, b, tb);
   if (dir) ctx.fillRect(px + tb - b, py, b, tb);
   ctx.fillStyle = (fase % 2 === 0) ? '#ffb020' : '#ff7b00';
   const ox = ((gx * 7 + gy * 5 + fase) % Math.max(4, tb - 10)) + 3;
   const oy = ((gx * 5 + gy * 3) % Math.max(4, tb - 10)) + 3;
   ctx.fillRect(px + ox, py + oy, 7, 3);
   ctx.fillStyle = '#ffe66d';
   ctx.fillRect(px + ox + 2, py + oy + 1, 3, 1);
  } else if (tipo === 'pit') {
   ctx.fillStyle = '#12131a';
   ctx.fillRect(px, py, tb, tb);
   ctx.fillStyle = '#2b2d3b';
   if (topo) ctx.fillRect(px, py, tb, b + 1);
   if (esq) ctx.fillRect(px, py, b, tb);
   ctx.fillStyle = '#09090e';
   ctx.fillRect(px + 4, py + 4, tb - 8, tb - 8);
  } else if (tipo === 'grass') {
   ctx.fillStyle = 'rgba(28, 118, 56, 0.72)';
   ctx.fillRect(px, py, tb, tb);
   ctx.fillStyle = '#43c963';
   for (let i = 0; i < 4; i++) {
    const gxOff = 3 + ((i * 5 + gx * 3) % (tb - 6));
    const gyOff = 4 + ((i * 6 + gy * 5) % (tb - 8));
    ctx.fillRect(px + gxOff, py + gyOff, 2, 5);
    ctx.fillRect(px + gxOff + 2, py + gyOff + 2, 2, 3);
   }
  } else if (tipo === 'floor_cloud') {
   ctx.fillStyle = 'rgba(235, 245, 255, 0.65)';
   ctx.fillRect(px, py, tb, tb);
   ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
   ctx.fillRect(px + 3, py + 5, tb - 6, tb - 10);
  }
 }

 _desenharEscada(ctx) {
 if (!window.escadaGrid) return;
 const sobe = window.escadaGrid.direcao === "subir";
 const img = sobe ? this.imgEscadaSubida : this.imgEscada;
 if (!img || !img.complete || img.naturalWidth === 0) return;
 ctx.drawImage(
 img,
 window.escadaGrid.x * this.tamanhoBloco,
 window.escadaGrid.y * this.tamanhoBloco,
 this.tamanhoBloco,
 this.tamanhoBloco
 );
 }
}

// Injeção automática da engine
window.dungeon = new DungeonManager();
window.DungeonManager = DungeonManager;

// Overlay simples de loja (aproxima??o de area_shop)
DungeonManager.prototype._desenharLoja = function(ctx) {
  try {
    const shop = window.shopSystem;
    if (!shop || !shop.ativa || !shop.tiles) return;
    const tb = this.tamanhoBloco;
    if (!this._imgTileShop) {
      this._imgTileShop = new Image();
      this._imgTileShop.src = 'assets/object/Tile_Shop.png';
    }
    ctx.save();
    for (const k of shop.tiles) {
      const [x,y] = k.split(',').map(Number);
      if (this._imgTileShop.complete && this._imgTileShop.naturalWidth > 0) {
        ctx.drawImage(this._imgTileShop, x*tb, y*tb, tb, tb);
      } else {
        ctx.fillStyle = shop.thief ? 'rgba(140,30,30,0.18)' : 'rgba(80,180,255,0.12)';
        ctx.fillRect(x*tb, y*tb, tb, tb);
      }
    }
    ctx.strokeStyle = shop.thief ? 'rgba(255,90,90,0.55)' : 'rgba(120,220,255,0.45)';
    ctx.lineWidth = 1;
    for (const k of shop.tiles) {
      const [x,y] = k.split(',').map(Number);
      ctx.strokeRect(x*tb+0.5, y*tb+0.5, tb-1, tb-1);
    }
    ctx.restore();
  } catch (_) {}
};
