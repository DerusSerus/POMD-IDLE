// --- HUD DE LEVEL UP — janela central de ganhos de status (espírito do resumo de nível do PMDO) ---
// Aberta por Player.subirNivel(): mostra, no meio da tela, quanto cada atributo aumentou.
// Estética propositalmente idêntica à da bolsa (menuBolsa.js): moldura 9-patch do PMDO
// (assets/ui/pmdo/*.png), fundo translúcido, TextPale #FFCEFF / TextBlue #8484FF e
// ciano #00ffff como cor de destaque.
//
// - Qualquer tecla fecha; no Modo Automático o painel fecha sozinho após ~2.8s (170 frames @60fps),
// para não travar o loop idle sem supervisão. Fora do Modo Automático, fica na tela até o jogador
// pressionar qualquer tecla.
// - Com o painel aberto, TODA a entrada do jogo é bloqueada (controles.js intercepta antes
// da bolsa) — espelhando a pilha de menus do RogueEssence, onde o input vai só para o topo.
// - window.levelUpAberto espelha window.menuBolsaAberto / window.promptEscadaAtivo.

class HudLevelUp {
 constructor() {
 this.aberto = false;
 this.cursorTick = 0;

 // Dados preenchidos por abrirComDados()
 this.nome = "";
 this.nivelAntes = 1;
 this.nivelDepois = 1;
 this.linhas = []; // [{ rotulo, antes, depois, ganho }]
 this.habilidades = []; // nomes das skills aprendidas neste level up

 // Moldura (mesma família do menuBolsa; 8px nativo)
 this.tamanhoTileUI = 8;
 this.img = {};
 const ui = {
 bg: "assets/ui/pmdo/MenuBG.png",
 borda: "assets/ui/pmdo/MenuBorder.png",
 divisor: "assets/ui/pmdo/Divider.png"
 };
 for (const [chave, src] of Object.entries(ui)) {
 const imagem = new Image();
 imagem.src = src;
 this.img[chave] = imagem;
 }
 window.levelUpAberto = false;
 }

 abrirComDados({ nome, nivelAntes, nivelDepois, linhas, habilidades }) {
 // Já aberto (level up múltiplo no mesmo ganho de EXP): ACUMULA os ganhos
 // mantendo os valores "antes" do início — o jogador vê o crescimento total.
 const habilidadesNovas = (habilidades || []).slice();
 if (this.aberto && this.linhas.length === (linhas || []).length) {
 const antesPorRotulo = {};
 for (const l of this.linhas) antesPorRotulo[l.rotulo] = l.antes;
 this.nivelDepois = nivelDepois;
 this.linhas = linhas.map(l => {
 const antes = (l.rotulo in antesPorRotulo) ? antesPorRotulo[l.rotulo] : l.antes;
 return { rotulo: l.rotulo, antes, depois: l.depois, ganho: l.depois - antes };
 });
 this.habilidades = this.habilidades.concat(habilidadesNovas);
 return;
 }
 this.nome = String(nome || "").toUpperCase();
 this.nivelAntes = nivelAntes;
 this.nivelDepois = nivelDepois;
 this.linhas = linhas || [];
 this.habilidades = habilidadesNovas;
 this.aberto = true;
 this.cursorTick = 0;
 window.levelUpAberto = true;
 }

 fechar() {
 this.aberto = false;
 window.levelUpAberto = false;
 }

 imagensProntas() {
 return ["bg", "borda", "divisor"].every(k => this.img[k].complete && this.img[k].naturalWidth > 0);
 }

 // 9-PATCH canônico (MenuBase.DrawMenuPiece) — mesmo esquema da bolsa (tiles 8px no sheet, 8px na tela)
 desenhar9Patch(ctx, img, x, y, w, h, origemX, origemY) {
 const t = 8; // tile px no sheet
 const d = this.tamanhoTileUI; // tile px na tela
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

 desenhar(ctx) {
 if (!this.aberto) return;
 this.cursorTick++;

 // Fecho automático SÓ no Modo Automático (sem ninguém para apertar tecla): ~2.8s.
 // Fora dele, a janela fica na tela até o jogador pressionar qualquer tecla.
 if (window.modoAutomatico && this.cursorTick >= 170) {
 this.fechar();
 return;
 }

 const larguraCanvas = ctx.canvas.width;
 const alturaCanvas = ctx.canvas.height;

 ctx.save();

 // Escurece o mundo por trás
 ctx.fillStyle = "rgba(3, 6, 16, 0.52)";
 ctx.fillRect(0, 0, larguraCanvas, alturaCanvas);

 // --- Geometria da janela ---
 const maxSkillsVis = 3;
 const habilidadesVis = this.habilidades.slice(0, maxSkillsVis);
 const extraSkills = this.habilidades.length - habilidadesVis.length;
 const linhasHabilidades = habilidadesVis.length + (extraSkills > 0 ? 1 : 0);
 const extraAltura = linhasHabilidades > 0 ? (8 + linhasHabilidades * 16) : 0;
 const largura = 352;
 const altura = 244 + extraAltura;
 const x = Math.floor((larguraCanvas - largura) / 2);
 const y = Math.floor((alturaCanvas - altura) / 2);
 const pronto = this.imagensProntas();

 // 1. Fundo (MenuBG, bloco 0,0, TRANSLÚCIDO) — por cima: borda OPACA no fim
 if (pronto) {
 ctx.globalAlpha = 0.78;
 this.desenhar9Patch(ctx, this.img.bg, x, y, largura, altura, 0, 0);
 ctx.globalAlpha = 1;
 } else {
 this.desenharJanelaFallback(ctx, x, y, largura, altura);
 }

 // --- Título "LEVEL UP!" (TextPale) ---
 ctx.textBaseline = "middle";
 ctx.textAlign = "center";
 ctx.font = "bold 14px 'Press Start 2P', monospace";
 ctx.fillStyle = "#FFCEFF";
 ctx.fillText("LEVEL UP!", x + largura / 2, y + 28);

 // --- Subtítulo: NOME + nível alcançado ---
 ctx.font = "8px 'Press Start 2P', monospace";
 ctx.fillStyle = "#cfcfcf";
 ctx.fillText(this.nome, x + largura / 2, y + 50);
 ctx.fillStyle = "#8484FF"; // TextBlue
 ctx.fillText("Nível " + this.nivelAntes + " > " + this.nivelDepois + "!", x + largura / 2, y + 64);

 // --- Divisor (MenuDivider) ---
 if (pronto) {
 ctx.imageSmoothingEnabled = false;
 ctx.drawImage(this.img.divisor, 0, 0, 1, 2, x + 24, y + 74, largura - 48, 2);
 } else {
 ctx.strokeStyle = "rgba(140, 160, 220, 0.8)";
 ctx.lineWidth = 2;
 ctx.beginPath();
 ctx.moveTo(x + 24, y + 75);
 ctx.lineTo(x + largura - 24, y + 75);
 ctx.stroke();
 }

 // --- Linhas de atributos (rótulo | antes > depois | +ganho) ---
 const listY = y + 88;
 const rowH = 22;
 for (let i = 0; i < this.linhas.length; i++) {
 const L = this.linhas[i];
 const ry = listY + i * rowH;
 const cy = ry + rowH / 2;

 // Fundo alternado sutil (eco das linhas de texto do PMDO)
 if (i % 2 === 0) {
 ctx.fillStyle = "rgba(255, 255, 255, 0.03)";
 ctx.fillRect(x + 20, ry + 1, largura - 40, rowH - 2);
 }

 // Rótulo (branco)
 ctx.textAlign = "left";
 ctx.font = "10px 'Press Start 2P', monospace";
 ctx.fillStyle = "#e8e8e8";
 ctx.fillText(L.rotulo, x + 30, cy + 1);

 // antes > depois (cinza → branco)
 ctx.textAlign = "center";
 ctx.fillStyle = "#9a9a9a";
 ctx.fillText(String(L.antes), x + 168, cy + 1);
 ctx.fillStyle = "#00ffff";
 ctx.fillText(">", x + 196, cy + 1);
 ctx.fillStyle = "#ffffff";
 ctx.fillText(String(L.depois), x + 224, cy + 1);

 // (+ganho) em verde-limão à direita
 ctx.textAlign = "right";
 ctx.fillStyle = "#8affa0";
 ctx.fillText("(+" + L.ganho + ")", x + largura - 30, cy + 1);
 }

 // Posição vertical a partir de onde conteúdo extra começa (após as linhas de atributos)
 let cursorY = listY + this.linhas.length * rowH + 2;

 // --- Seção de habilidades aprendidas (se houver) ---
 if (linhasHabilidades > 0) {
 // Divisor sutil acima da seção
 if (pronto) {
 ctx.imageSmoothingEnabled = false;
 ctx.globalAlpha = 0.85;
 ctx.drawImage(this.img.divisor, 0, 0, 1, 2, x + 24, cursorY, largura - 48, 2);
 ctx.globalAlpha = 1;
 } else {
 ctx.strokeStyle = "rgba(140, 160, 220, 0.8)";
 ctx.lineWidth = 2;
 ctx.beginPath();
 ctx.moveTo(x + 24, cursorY + 1);
 ctx.lineTo(x + largura - 24, cursorY + 1);
 ctx.stroke();
 }
 cursorY += 8;
 ctx.textBaseline = "middle";
 ctx.textAlign = "left";
 ctx.font = "7px 'Press Start 2P', monospace";
 ctx.fillStyle = "#ffe67a"; // dourado — destaque de habilidade
 for (const nomeHabilidade of habilidadesVis) {
 ctx.fillText(` APRENDEU: ${String(nomeHabilidade).toUpperCase()}`, x + 30, cursorY + 8);
 cursorY += 16;
 }
 if (extraSkills > 0) {
 ctx.fillStyle = "#8af4ff";
 ctx.fillText(`+ ${extraSkills} OUTRA(S)`, x + 30, cursorY + 8);
 cursorY += 16;
 }
 cursorY += 2;
 }

 // --- Nota de cura total (Player.restaurarVidaCompleta no subirNivel) ---
 ctx.textAlign = "center";
 ctx.font = "8px 'Press Start 2P', monospace";
 ctx.fillStyle = "#8affa0";
 ctx.fillText("HP totalmente recuperado!", x + largura / 2, cursorY + 12);

 // --- Rodapé piscante (qualquer tecla) ---
 if (Math.floor(this.cursorTick / 30) % 2 === 0) {
 ctx.font = "7px 'Press Start 2P', monospace";
 ctx.fillStyle = "#5f6b93";
 ctx.fillText("PRESSIONE QUALQUER TECLA", x + largura / 2, y + altura - 9);
 }

 // 2. BORDA por cima (MenuBase.Draw)
 if (pronto) {
 const refBorda = (typeof window !== "undefined" && window.menuBolsa) ? window.menuBolsa : null;
 const origemX = (Math.max(0, Math.min(4, Math.trunc(Number(refBorda && refBorda.bordaEstilo) || 0)))) * 24;
 const origemY = (Math.max(0, Math.min(2, Math.trunc(Number(refBorda && refBorda.bordaFlash) || 0)))) * 24;
 this.desenhar9Patch(ctx, this.img.borda, x, y, largura, altura, origemX, origemY);
 }

 ctx.restore();
 }
}

window.HudLevelUp = HudLevelUp;
window.hudLevelUp = new HudLevelUp();
window.levelUpAberto = window.hudLevelUp.aberto;
