// --- MENU DE HABILIDADES CANÔNICO (estilo PMDO) ---
// Espelha o pipeline de menus do RogueEssence/MenuBase.cs usado pela bolsa:
// 9-patch MenuBG/MenuBorder, divisor MenuDivider, cursor PMDO, TextPale #FFCEFF,
// TextBlue #8484FF e ciano #00ffff como destaque.
//
// - Hotkey "Q" abre/fecha; ESC fecha.
// - Dois painéis: "EQUIPADAS" (4 slots de loadout canônicos) e "APRENDIDAS" (todas as skills do líder).
// - ←/→ alterna o painel focado; ↑/↓ move o cursor dentro do painel.
// - ENTER em APRENDIDAS equipa a skill no slot EQUIPADO destacado
// (troca com o slot onde a skill já estiver equipada, se for o caso).
// - Não existe "slot ativo" — canônico PMDO: F = Attack básico; ALT + WASD dispara a skill do slot na hora.
// - R em EQUIPADAS remove a skill do slot.
// - L alterna o idioma (PT/EN) dos nomes/descrições, como a bolsa (items).
// - Ícones de tipagem: assets/ui/type_icons/Type_<Elemento>.png, em frente ao nome.

// Chaves canônicas de Data/Element (ElementInfo.cs:17-38) para os PNGs do editor.
const ICONES_TIPO_SKILL = {
  none: "None", bug: "Bug", dark: "Dark", dragon: "Dragon", electric: "Electric",
  fairy: "Fairy", fighting: "Fighting", fire: "Fire", flying: "Flying", ghost: "Ghost",
  grass: "Grass", ground: "Ground", ice: "Ice", normal: "Normal", poison: "Poison",
  psychic: "Psychic", rock: "Rock", steel: "Steel", water: "Water"
};

class MenuHabilidades {
 constructor() {
 this.aberto = false;
 this.cursorTick = 0;
 this.painelFoco = "aprendidas"; // "aprendidas" | "equipadas"
 this.cursorEquip = 0; // 0..3 (slot destacado no painel EQUIPADAS; MAX_SKILL_SLOTS=4)
 this.cursorApreendida = 0; // índice na lista de aprendidas
 this.tamanhoTileUI = 8;
 this.bordaEstilo = 0;
 this.bordaFlash = 0;

 this.img = {};
 const ui = {
 bg: "assets/ui/pmdo/MenuBG.png",
 borda: "assets/ui/pmdo/MenuBorder.png",
 divisor: "assets/ui/pmdo/Divider.png",
 cursor: "assets/ui/pmdo/Cursor.png"
 };
 for (const [chave, src] of Object.entries(ui)) {
 const imagem = new Image();
 imagem.src = src;
 this.img[chave] = imagem;
 }
 // Ícones de tipagem elementais, pré-carregados para evitar piscada ao abrir o menu.
 this.imgTipos = {};
 for (const chave of Object.keys(ICONES_TIPO_SKILL)) this._obterImgTipo(chave);
 window.menuHabilidadesAberto = false;
 }

 // -------------------------------------------------------------------------
 // Estado / dados
 // -------------------------------------------------------------------------
 _player() { return (typeof window !== "undefined") ? (window.player || window.player) : null; }

 _idioma() { return (typeof window !== "undefined" && window.idiomaItens) === "en" ? "en" : "pt"; }

 _ficha(id) {
 return window.skillDataBank ? window.skillDataBank.obterFichaTecnica(id) : null;
 }

 _nomeDe(id) {
 const ficha = this._ficha(id);
 if (!ficha) return "#" + id;
 if (this._idioma() === "en") return ficha.nome || ("#" + id);
 return ficha.nomePt || ficha.nome || ("#" + id);
 }

 _nomeCurtoElemento(el) {
 const pt = (typeof window.elementoSkillParaPt === "function") ? window.elementoSkillParaPt(el) : "NORMAL";
 return pt;
 }

 _corElemento(el) {
 const chave = String(el || "normal").toLowerCase();
 const cores = {
 none: "#68A090", normal: "#A8A878", fighting: "#C03028", fire: "#F08030",
 water: "#6890F0", grass: "#78C850", electric: "#F8D030", ice: "#98D8D8",
 poison: "#A040A0", ground: "#E0C068", flying: "#A890F0", psychic: "#F85888",
 bug: "#A8B820", rock: "#B8A038", ghost: "#705898", dragon: "#7038F8",
 dark: "#705848", steel: "#B8B8D0", fairy: "#EE99AC"
 };
 return cores[chave] || "#A8A878";
 }

 // O campo SkillData.Data.Element do PMDO é uma chave minúscula (fire, none...).
 // Aceita também os rótulos PT usados pela TABELA_EFETIVIDADE, para robustez.
 _chaveTipoSkill(el) {
 let chave = String(el == null ? "none" : el).trim().toLowerCase()
 .normalize("NFD").replace(/[\u0300-\u036f]/g, "");
 if (ICONES_TIPO_SKILL[chave]) return chave;
 const aliases = {
 fogo: "fire", agua: "water", planta: "grass", gelo: "ice", eletrico: "electric",
 voador: "flying", venenoso: "poison", terra: "ground", lutador: "fighting",
 psiquico: "psychic", inseto: "bug", pedra: "rock", fantasma: "ghost",
 dragao: "dragon", sombrio: "dark", metal: "steel", fada: "fairy",
 nenhum: "none", sem: "none", desconhecido: "none", unknown: "none"
 };
 return aliases[chave] || "none";
 }

 _obterImgTipo(el) {
 const chave = this._chaveTipoSkill(el);
 if (!this.imgTipos[chave]) {
 const imagem = new Image();
 imagem.src = "assets/ui/type_icons/Type_" + ICONES_TIPO_SKILL[chave] + ".png";
 this.imgTipos[chave] = imagem;
 }
 return this.imgTipos[chave];
 }

 _categoriaTexto(cat) {
 const c = Number(cat);
 if (c === 1) return "FÍSICO";
 if (c === 2) return "ESPECIAL";
 if (c === 3) return "ESTADO";
 return "?";
 }

 // Lista viva (ordem de aprendizado); o objeto {id} vem do learnset
 obterAprendidas() {
 const player = this._player();
 if (!player || !Array.isArray(player.learnedSkillIds)) return [];
 return player.learnedSkillIds.slice();
 }

 obterEquipadas() {
 const player = this._player();
 if (!player || !Array.isArray(player.equipadas)) return new Array(4).fill(null);
 return player.equipadas.slice();
 }

 _cargasDe(id) {
 const player = this._player();
 const max = (window.skillDataBank && this._ficha(id)) ? (Number(this._ficha(id).charges) || 0) : 0;
 if (max === 0) return { left: Infinity, max: 0 };
 const _slot = (window.skillSchema && window.skillSchema.obterSlotSkill) ? window.skillSchema.obterSlotSkill(player, id) : null;
 const atual = _slot ? _slot.charges : (player && player.skillCharges ? player.skillCharges[id] : undefined);
 return { left: atual === undefined ? max : atual, max };
 }

  _usabilidade(id) {
  const player = this._player();
  if (!player || !window.skillSchema || typeof window.skillSchema.podeUsarSkill !== 'function') return { ok: true, pode: true };
  return window.skillSchema.podeUsarSkill(player, Number(id) || 0, { ignoraPP: false });
  }

 alternar() {
 this.aberto = !this.aberto;
 if (this.aberto) {
 this.painelFoco = "aprendidas";
 this.cursorEquip = 0;
 }
 window.menuHabilidadesAberto = this.aberto;
 if (this.aberto && window.hud && typeof window.hud.atualizarHPDisplay === "function") window.hud.atualizarHPDisplay();
 }

 fechar() {
 this.aberto = false;
 window.menuHabilidadesAberto = false;
 }

 moverCursor(dx, dy) {
 // ←/→ troca o painel focado
 if (dx !== 0) {
 this.painelFoco = (this.painelFoco === "equipadas") ? "aprendidas" : "equipadas";
 return;
 }
 if (dy !== 0) {
 if (this.painelFoco === "equipadas") {
 const total = 4;
 this.cursorEquip = ((this.cursorEquip + dy) % total + total) % total;
 } else {
 const total = this.obterAprendidas().length;
 if (total === 0) return;
 this.cursorApreendida = ((this.cursorApreendida + dy) % total + total) % total;
 }
 }
 }

 // ENTER: equipar (apenas no painel APRENDIDAS). O painel EQUIPADAS não tem confirmação —
 // o PMDO não possui "skill ativa": ALT + WASD dispara a skill do slot diretamente.
 confirmar() {
 const player = this._player();
 const lista = this.obterAprendidas();
 if (this.painelFoco === "equipadas") {
 return;
 }
 const id = lista[this.cursorApreendida];
 if (id === undefined || id === null) return;
 if (player && typeof player.equiparSkill === "function") {
 player.equiparSkill(id, this.cursorEquip);
 }
 }

 // R: remove a skill do slot EQUIPADO destacado
 alternarIdiomaItens() {
 window.idiomaItens = (window.idiomaItens === "en") ? "pt" : "en";
 return window.idiomaItens;
 }

 remover() {
 const player = this._player();
 if (this.painelFoco !== "equipadas") return;
 if (player && typeof player.removerSkillEquipada === "function") {
 player.removerSkillEquipada(this.cursorEquip);
 }
 }

 // -------------------------------------------------------------------------
 // Render
 // -------------------------------------------------------------------------
 obterAlturaJanela() { return 330 + 96; }

 obterAlturaDescricao() { return 96; }

 linhasVisiveisAprendidas() { return 9; }

 imagensProntas() {
 return ["bg", "borda", "divisor"].every(k => this.img[k].complete && this.img[k].naturalWidth > 0);
 }

 desenhar9Patch(ctx, img, x, y, w, h, origemX, origemY) {
 const t = 8, d = this.tamanhoTileUI;
 ctx.imageSmoothingEnabled = false;
 ctx.drawImage(img, origemX, origemY, t, t, x, y, d, d);
 ctx.drawImage(img, origemX + 16, origemY, t, t, x + w - d, y, d, d);
 ctx.drawImage(img, origemX + 16, origemY + 16, t, t, x + w - d, y + h - d, d, d);
 ctx.drawImage(img, origemX, origemY + 16, t, t, x, y + h - d, d, d);
 ctx.drawImage(img, origemX + 8, origemY, t, t, x + d, y, w - 2 * d, d);
 ctx.drawImage(img, origemX + 8, origemY + 16, t, t, x + d, y + h - d, w - 2 * d, d);
 ctx.drawImage(img, origemX, origemY + 8, t, t, x, y + d, d, h - 2 * d);
 ctx.drawImage(img, origemX + 16, origemY + 8, t, t, x + w - d, y + d, d, h - 2 * d);
 ctx.drawImage(img, origemX + 8, origemY + 8, t, t, x + d, y + d, w - 2 * d, h - 2 * d);
 }

 desenharJanelaFallback(ctx, x, y, largura, altura) {
 ctx.fillStyle = "rgba(32, 32, 32, 0.82)";
 ctx.fillRect(x, y, largura, altura);
 ctx.lineWidth = 2;
 ctx.strokeStyle = "#2fa84f";
 ctx.strokeRect(x + 1, y + 1, largura - 2, altura - 2);
 }

 quebrarTexto(ctx, texto, maxLargura, maxLinhas) {
 if (!texto) return [];
 const palavras = String(texto).split(/\s+/).filter(Boolean);
 const linhas = [];
 let atual = "";
 for (const palavra of palavras) {
 const tentativa = atual ? (atual + " " + palavra) : palavra;
 if (ctx.measureText(tentativa).width <= maxLargura) {
 atual = tentativa;
 } else {
 if (atual) linhas.push(atual);
 atual = palavra;
 if (linhas.length >= maxLinhas) break;
 }
 if (linhas.length >= maxLinhas) break;
 }
 if (linhas.length < maxLinhas && atual) linhas.push(atual);
 return linhas.slice(0, maxLinhas);
 }

 // Ícone de tipagem em frente ao nome do golpe, como o glyph de SkillData.GetIconName().
 // Usa os PNGs 54x54 de assets/ui/type_icons; se ainda não carregou, desenha um quadrado
 // colorido com a inicial do elemento para não deixar espaço vazio.
 _desenharIconeTipo(ctx, el, x, cy, tamanho) {
 const tam = Number(tamanho) || 14;
 const img = this._obterImgTipo(el);
 ctx.save();
 if (img && img.complete && img.naturalWidth > 0) {
 ctx.imageSmoothingEnabled = false;
 const sw = img.naturalWidth || 54;
 const sh = img.naturalHeight || 54;
 ctx.drawImage(img, 0, 0, sw, sh, x, cy - tam / 2, tam, tam);
 } else {
 const cor = this._corElemento(el);
 const inicial = String(this._nomeCurtoElemento(el) || "N").charAt(0);
 ctx.fillStyle = cor;
 ctx.fillRect(x, cy - tam / 2, tam, tam);
 ctx.fillStyle = "#101010";
 ctx.textAlign = "center";
 ctx.textBaseline = "middle";
 ctx.font = "bold " + Math.max(7, Math.floor(tam * 0.65)) + "px 'Press Start 2P', monospace";
 ctx.fillText(inicial, x + tam / 2, cy + 1);
 }
 ctx.restore();
 return tam;
 }

 // Item destacado no momento (para a descrição)
 _obtencaoDescricao() {
 if (this.painelFoco === "equipadas") {
 const eq = this.obterEquipadas();
 const id = eq[this.cursorEquip];
 if (id === null || id === undefined) return { id: null };
 return { id, equipado: true, slot: this.cursorEquip };
 }
 const lista = this.obterAprendidas();
 const id = lista[this.cursorApreendida];
 if (id === undefined || id === null) return { id: null };
 return { id, equipado: false };
 }

 desenhar(ctx) {
 if (!this.aberto) return;
 this.cursorTick++;

 const larguraCanvas = ctx.canvas.width;
 const alturaCanvas = ctx.canvas.height;
 ctx.save();

 // Escurece o mundo (stencil do MenuBase.Draw)
 ctx.fillStyle = "rgba(3, 6, 16, 0.52)";
 ctx.fillRect(0, 0, larguraCanvas, alturaCanvas);

 const altura = this.obterAlturaJanela();
 const largura = Math.min(600, larguraCanvas - 16);
 const x = Math.floor((larguraCanvas - largura) / 2);
 const y = Math.floor((alturaCanvas - altura) / 2);
 const pronto = this.imagensProntas();

 // Fundo translúcido (MenuBG bloco 0,0)
 if (pronto) {
 ctx.globalAlpha = 0.78;
 this.desenhar9Patch(ctx, this.img.bg, x, y, largura, altura, 0, 0);
 ctx.globalAlpha = 1;
 } else {
 this.desenharJanelaFallback(ctx, x, y, largura, altura);
 }

 const player = this._player();

 // --- Título "SKILLS" (TextPale) — sem "slot ativo" (canônico PMDO) ---
 ctx.textBaseline = "middle";
 ctx.textAlign = "left";
 ctx.font = "bold 13px 'Press Start 2P', monospace";
 ctx.fillStyle = "#FFCEFF";
 ctx.fillText("SKILLS", x + 44, y + 26);

 // Divisor sob o título
 if (pronto) {
 ctx.imageSmoothingEnabled = false;
 ctx.drawImage(this.img.divisor, 0, 0, 1, 2, x + 24, y + 42, largura - 48, 2);
 } else {
 ctx.strokeStyle = "rgba(140, 160, 220, 0.8)";
 ctx.lineWidth = 2;
 ctx.beginPath();
 ctx.moveTo(x + 24, y + 43);
 ctx.lineTo(x + largura - 24, y + 43);
 ctx.stroke();
 }

 // --- Painéis ---
 const listY = y + 54;
 const descAltura = this.obterAlturaDescricao();
 const listBottom = y + altura - 24 - descAltura;
 const rowH = 22;

 // Geometria dos dois painéis
 const gap = 12;
 const painelLargura = Math.floor((largura - 36 - gap) / 2);
 const painelY = listY + 18;
 const equipX = x + 18;
 const aprendidasX = equipX + painelLargura + gap;

 // Cabeçalhos dos painéis
 ctx.textAlign = "left";
 ctx.font = "9px 'Press Start 2P', monospace";
 ctx.fillStyle = this.painelFoco === "equipadas" ? "#FFCEFF" : "#8484FF";
 const eqCount = this.obterEquipadas().filter(s => s !== null && s !== undefined).length;
 ctx.fillText(`EQUIPADAS ${eqCount}/4`, equipX + 6, listY + 6);
 ctx.fillStyle = this.painelFoco === "aprendidas" ? "#FFCEFF" : "#8484FF";
 const aprCount = this.obterAprendidas().length;
 ctx.fillText(`APRENDIDAS ${aprCount}`, aprendidasX + 6, listY + 6);

 // Separador vertical central
 ctx.strokeStyle = "rgba(90, 110, 180, 0.35)";
 ctx.lineWidth = 1;
 const sepX = Math.floor(x + 18 + painelLargura + gap / 2) + 0.5;
 ctx.beginPath();
 ctx.moveTo(sepX, listY + 18);
 ctx.lineTo(sepX, listBottom - 2);
 ctx.stroke();

 // ---------- Painel EQUIPADAS (esquerda) ----------
 const equipadas = this.obterEquipadas();
 for (let i = 0; i < 4; i++) {
 const ry = painelY + i * rowH;
 const selecionado = this.painelFoco === "equipadas" && this.cursorEquip === i;

 if (selecionado) {
 ctx.fillStyle = "rgba(0, 255, 255, 0.14)"; // MenuChoice: Cyan * 0.5f
 ctx.fillRect(equipX + 4, ry, painelLargura - 8, rowH - 2);
 } else if (i % 2 === 0) {
 ctx.fillStyle = "rgba(255, 255, 255, 0.03)";
 ctx.fillRect(equipX + 4, ry, painelLargura - 8, rowH - 2);
 }

 // Número do slot
 ctx.textAlign = "left";
 ctx.font = "9px 'Press Start 2P', monospace";
 ctx.fillStyle = selecionado ? "#FFFFFF" : "#8f8f8f";
 ctx.fillText(String(i + 1), equipX + 10, ry + rowH / 2 + 1);

 const id = equipadas[i];
 if (id !== null && id !== undefined) {
 // Nome da skill
 const nome = this._nomeDe(id);
 const carga = this._cargasDe(id);
 const uso = this._usabilidade(id);
 const cargaTexto = carga.max === 0 ? "∞" : `${carga.left}/${carga.max}`;
 const unusable = !(uso && uso.pode !== false && uso.ok !== false);
 ctx.fillStyle = selecionado ? "#FFFFFF" : (unusable ? "#ff9999" : "#cfcfcf");
 const fichaEquip = this._ficha(id) || {};
 this._desenharIconeTipo(ctx, fichaEquip.element, equipX + 22, ry + rowH / 2 + 1, 14);
 ctx.fillText(this._truncar(ctx, nome, 104), equipX + 42, ry + rowH / 2 + 1);
 // PP/estado à direita
 ctx.textAlign = "right";
 let rotuloDir = cargaTexto;
 if (unusable && uso && uso.motivo && uso.motivo !== 'sem_pp') {
   const mapa = { selada:'SEL', desabilitada:'OFF', nao_lancada:'N/A', taunted:'TAUNT', encore:'ENC', disable:'DIS' };
   rotuloDir = mapa[uso.motivo] || 'BLOQ';
 }
 ctx.fillStyle = unusable ? "#ff8888" : "#8af4ff";
 ctx.fillText(rotuloDir, equipX + painelLargura - 10, ry + rowH / 2 + 1);
 ctx.textAlign = "left";
 } else {
 ctx.fillStyle = "#5f5f5f";
 ctx.fillText("— vazio —", equipX + 36, ry + rowH / 2 + 1);
 }
 }

 // ---------- Painel APRENDIDAS (direita) ----------
 const aprendidas = this.obterAprendidas();
 const linhasVis = this.linhasVisiveisAprendidas();
 // Janela de rolagem vertical (mantém o cursor visível)
 let inicio = Math.max(0, this.cursorApreendida - Math.floor(linhasVis / 2));
 if (inicio + linhasVis > aprendidas.length) inicio = Math.max(0, aprendidas.length - linhasVis);

 if (aprendidas.length === 0) {
 ctx.fillStyle = "#8a8a8a";
 ctx.font = "10px 'Press Start 2P', monospace";
 ctx.textAlign = "center";
 ctx.fillText("Nenhuma skill aprendida", aprendidasX + painelLargura / 2, painelY + 40);
 } else {
 for (let i = inicio; i < Math.min(aprendidas.length, inicio + linhasVis); i++) {
 const ry = painelY + (i - inicio) * rowH;
 const id = aprendidas[i];
 const selecionado = this.painelFoco === "aprendidas" && this.cursorApreendida === i;
 const ficha = this._ficha(id) || {};
 const equipadaNum = this.obterEquipadas().findIndex(s => Number(s) === Number(id));
 const estaEquipada = equipadaNum !== -1;

 if (selecionado) {
 ctx.fillStyle = "rgba(0, 255, 255, 0.14)";
 ctx.fillRect(aprendidasX + 4, ry, painelLargura - 8, rowH - 2);
 } else if ((i - inicio) % 2 === 0) {
 ctx.fillStyle = "rgba(255, 255, 255, 0.03)";
 ctx.fillRect(aprendidasX + 4, ry, painelLargura - 8, rowH - 2);
 }

 // Check de equipada
 ctx.font = "9px 'Press Start 2P', monospace";
 ctx.textAlign = "left";
 ctx.fillStyle = estaEquipada ? "#8affa0" : "#3f3f3f";
 ctx.fillText(estaEquipada ? "" : "·", aprendidasX + 8, ry + rowH / 2 + 1);

 // Ícone da tipagem à frente do nome (SkillData.GetIconName)
 this._desenharIconeTipo(ctx, ficha.element, aprendidasX + 18, ry + rowH / 2 + 1, 14);

 // Nome da skill
 ctx.fillStyle = selecionado ? "#FFFFFF" : "#cfcfcf";
 ctx.fillText(this._truncar(ctx, this._nomeDe(id), painelLargura - 54), aprendidasX + 38, ry + rowH / 2 + 1);
 }
 }

 // Indicador de rolagem (itens fora da vista)
 if (aprendidas.length > linhasVis) {
 ctx.textAlign = "right";
 ctx.font = "8px 'Press Start 2P', monospace";
 ctx.fillStyle = "#8484FF";
 ctx.fillText(`${this.cursorApreendida + 1}/${aprendidas.length}`, aprendidasX + painelLargura - 4, painelY - 1);
 }

 // Cursor do PMDO (sprite piscante, igual ao menuBolsa)
 if (this.cursorTick % 30 < 15) {
 const isEquip = this.painelFoco === "equipadas";
 const cursorPainelX = isEquip ? equipX : aprendidasX;
 const cursorRow = isEquip ? this.cursorEquip : (this.cursorApreendida - inicio);
 const cursorY = painelY + cursorRow * rowH + rowH / 2 + 1;
 if (pronto && this.img.cursor && this.img.cursor.complete && this.img.cursor.naturalWidth > 0) {
 ctx.imageSmoothingEnabled = false;
 ctx.drawImage(this.img.cursor, 0, 0, 11, 11, cursorPainelX - 6, cursorY - 8, 16, 16);
 } else {
 ctx.fillStyle = "#00ffff";
 ctx.beginPath();
 ctx.moveTo(cursorPainelX - 4, cursorY - 5);
 ctx.lineTo(cursorPainelX + 4, cursorY);
 ctx.lineTo(cursorPainelX - 4, cursorY + 5);
 ctx.closePath();
 ctx.fill();
 }
 }

 // --- Divisor da descrição ---
 const descY = y + altura - 24 - descAltura;
 if (pronto) {
 ctx.imageSmoothingEnabled = false;
 ctx.drawImage(this.img.divisor, 0, 0, 1, 2, x + 24, descY, largura - 48, 2);
 } else {
 ctx.strokeStyle = "rgba(140, 160, 220, 0.8)";
 ctx.lineWidth = 2;
 ctx.beginPath();
 ctx.moveTo(x + 24, descY + 1);
 ctx.lineTo(x + largura - 24, descY + 1);
 ctx.stroke();
 }

 // --- Área de descrição do item/skill destacado ---
 const alvo = this._obtencaoDescricao();
 ctx.textAlign = "left";
 ctx.textBaseline = "top";
 ctx.font = "10px 'Press Start 2P', monospace";
 if (alvo.id === null || alvo.id === undefined) {
 ctx.fillStyle = "#6f6f6f";
 ctx.fillText(this.painelFoco === "equipadas"
 ? "Slot vazio — escolha uma skill aprendida e pressione ENTER."
 : "Nenhuma skill aprendida ainda.", x + 28, descY + 10);
 } else {
 const ficha = this._ficha(alvo.id) || {};
 const idioma = this._idioma();
 const nome = idioma === "en" ? (ficha.nome || "#" + alvo.id) : (ficha.nomePt || ficha.nome || "#" + alvo.id);
 const desc = idioma === "en" ? (ficha.desc || "") : (ficha.descPt || ficha.desc || "");
 const el = this._nomeCurtoElemento(ficha.element);
 const cat = this._categoriaTexto(ficha.category);
 const poder = Number(ficha.basePower) || 0;
 const precisao = Number(ficha.hitRate) ?? 100;
 const alcance = Number(ficha.range) || 1;
 const charges = Number(ficha.charges) || 0;

 // Linha 1: icone da tipagem + NOME [elemento | categoria]
 this._desenharIconeTipo(ctx, ficha.element, x + 35, descY + 14, 14);
 ctx.fillStyle = "#FFCEFF";
 ctx.fillText(this._truncar(ctx, `${nome.toUpperCase()} [${el} · ${cat}]`, largura - 78), x + 50, descY + 8);

 // Linha 2: stats
 ctx.fillStyle = "#8af4ff";
 const pp = charges === 0 ? "∞" : String(charges);
 ctx.fillText(`PODER ${poder} PP ${pp} PRECISÃO ${precisao} ALCANCE ${alcance}`, x + 28, descY + 26);

 // Linha 3..5: descrição (até 2 linhas)
 ctx.font = "8px 'Press Start 2P', monospace";
 ctx.fillStyle = "#d7d7d7";
 const linhasDesc = this.quebrarTexto(ctx, desc, largura - 56, 2);
 for (let li = 0; li < linhasDesc.length; li++) {
 ctx.fillText(linhasDesc[li], x + 28, descY + 46 + li * 14);
 }
 }

 // --- Rodapé com as teclas ---
 ctx.textAlign = "center";
 ctx.textBaseline = "middle";
 ctx.font = "8px 'Press Start 2P', monospace";
 ctx.fillStyle = "#5f6b93";
 const idiomaLabel = this._idioma().toUpperCase();
 ctx.fillText(this.painelFoco === "equipadas"
 ? `←→ PAINEL ↑↓ CURSOR ALT+WASD: USAR A SKILL R REMOVER ${idiomaLabel}: IDIOMA Q/ESC: FECHAR`
 : `←→ PAINEL ↑↓ CURSOR ENTER: EQUIPAR R REMOVER ${idiomaLabel}: IDIOMA Q/ESC: FECHAR`, x + largura / 2, y + altura - 12);

 // --- BORDA por cima de tudo (MenuBase.Draw: MenuBorder DEPOIS dos elementos) ---
 const refBorda = (typeof window !== "undefined" && window.menuBolsa) ? window.menuBolsa : this;
 const estiloAtivo = Math.max(0, Math.min(4, Math.trunc(Number(refBorda.bordaEstilo ?? this.bordaEstilo) || 0)));
 const flashAtivo = Math.max(0, Math.min(2, Math.trunc(Number(refBorda.bordaFlash ?? this.bordaFlash) || 0)));
 if (pronto) {
 const origemX = estiloAtivo * 24;
 const origemY = flashAtivo * 24;
 this.desenhar9Patch(ctx, this.img.borda, x, y, largura, altura, origemX, origemY);
 } else {
 ctx.strokeStyle = "#2fa84f";
 ctx.lineWidth = 2;
 ctx.strokeRect(x + 1, y + 1, largura - 2, altura - 2);
 }

 ctx.restore();
 }

 _truncar(ctx, texto, maxLargura) {
 const t = String(texto);
 if (ctx.measureText(t).width <= maxLargura) return t;
 let corte = t.length;
 while (corte > 1 && ctx.measureText(t.slice(0, corte - 1) + "…").width > maxLargura) corte--;
 return t.slice(0, corte - 1) + "…";
 }
}

window.MenuHabilidades = MenuHabilidades;
window.menuHabilidades = new MenuHabilidades();
window.menuHabilidadesAberto = window.menuHabilidades.aberto;
