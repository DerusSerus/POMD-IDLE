// Cena da cidade e janelas dos quatro balcoes, portadas do prototipo aprovado.
// Usa o ctx e o canvas do LobbyCena: nao cria outro canvas nem iframe.
(function () {
  'use strict';

  const PORTRAITS = [
    'SpriteCollab/portrait/0352/Normal.png',
    'SpriteCollab/portrait/0257/Normal.png',
    'SpriteCollab/portrait/0302/Normal.png',
    'SpriteCollab/portrait/0100/Normal.png'
  ];

  // Ground da Area Luminosa, extraido do luminous_spring.rsground pelo prototipo.
  const LUMINOUS_GROUND = 'assets/grounds/luminous_spring.png';
  const VEU_AREA_COR = '#07101d';
  const VEU_AREA_ALPHA = 0.28;

  function criar(opcoes) {
    const config = opcoes || {};
    const ctx = config.ctx;
    const canvas = config.canvas;
    const regras = config.regras || window.CidadeRegras;
    const estado = config.estado || (window.CidadeEstado && window.CidadeEstado.criar());
    if (!ctx || !canvas || !regras || !estado) return null;

    const portraits = PORTRAITS.map(src => ({ src, imagem: new Image() }));
    const fundoArea = new Image();
    const fundoGround = new Image();

    // O retangulo pintado e a area de clique usam as mesmas constantes.
    const BOTAO_AREA = { x: 216, y: 288, w: 208, h: 52 };
    const BOTAO_VOLTAR_CIDADE = { x: 440, y: 424, w: 176, h: 32 };

    let regioes = [];
    let janela = null;
    let abaLoja = 'buy';
    let indiceSelecionado = 0;
    let modo = 'cidade';

    // Os NPCs recebem as janelas reais desta cena; o renderizador local desenha
    // as mesmas folhas de sprite usadas pelo lobby, no mesmo canvas.
    window.cidadeModoJanelas = {
      abrirJanelaItens,
      abrirJanelaTutor,
      abrirJanelaTroca,
      abrirJanelaAvaliacao
    };
    const npcs = (window.npcsCidade && typeof window.npcsCidade.criar === 'function')
      ? window.npcsCidade.criar(window.cidadeModoJanelas) : [];
    // So o retrato (PNG de portrait) e desenhado nos balcoes. O Renderer nao
    // entra aqui: sem folha de sprite carregada ele pintava um quadrado
    // amarelo de 24x24 sobre o canto de cada retrato.

    const api = {
      modo: 'cidade',
      janela: null,
      regioes: [],
      pediuVoltarAoLobby: false,
      desenhar,
      clicar
    };

    function sincronizar() {
      api.modo = modo;
      api.janela = janela;
      api.regioes = regioes;
    }

    function retangulo(x, y, w, h, cor) {
      ctx.fillStyle = cor;
      ctx.fillRect(x, y, w, h);
    }

    function texto(conteudo, x, y, tamanho, cor) {
      const px = tamanho >= 18 ? Math.round(tamanho * 0.6)
        : (tamanho >= 12 ? Math.round(tamanho * 0.65) : Math.max(5, Math.round(tamanho * 0.7)));
      ctx.fillStyle = cor;
      ctx.font = px + "px 'Press Start 2P', monospace";
      ctx.fillText(String(conteudo), x, y);
    }

    function textoFixo(conteudo, x, y, px, cor) {
      ctx.fillStyle = cor;
      ctx.font = px + "px 'Press Start 2P', monospace";
      ctx.fillText(String(conteudo), x, y);
    }

    function textoQuebrado(conteudo, x, y, px, cor, maxLargura, passoLinha) {
      const s = String(conteudo || '');
      ctx.fillStyle = cor;
      ctx.font = px + "px 'Press Start 2P', monospace";
      const palavras = s.split(/\s+/).filter(Boolean);
      if (!palavras.length) return 0;
      const linhas = [];
      let atual = '';
      const medir = (txt) => (typeof ctx.measureText === 'function'
        ? ctx.measureText(txt).width
        : txt.length * px);
      for (const p of palavras) {
        const tent = atual ? (atual + ' ' + p) : p;
        if (atual && medir(tent) > maxLargura) {
          linhas.push(atual);
          atual = p;
        } else {
          atual = tent;
        }
      }
      if (atual) linhas.push(atual);
      for (let i = 0; i < linhas.length; i++) {
        ctx.fillText(linhas[i], x, y + i * (passoLinha || (px + 6)));
      }
      return linhas.length;
    }

    function area(x, y, w, h, acao) { regioes.push({ x, y, w, h, acao }); }

    // Mesma moldura da bolsa e dos moves: 9-patch do MenuBorder com a variante
    // escolhida no menu; fallback de strokeRect quando a imagem nao carregou.
    function aplicarBorda(x, y, w, h) {
      const fonte = typeof window !== 'undefined'
        ? (window.menuBolsa || window.menuHabilidades || window.menuBau) : null;
      const imagem = fonte && fonte.img && fonte.img.borda;
      const pronta = imagem && imagem.complete !== false
        && (typeof imagem.naturalWidth !== 'number' || imagem.naturalWidth >= 24);
      if (pronta && typeof fonte.desenhar9Patch === 'function') {
        const estilo = Math.max(0, Math.min(4, Math.trunc(Number(fonte.bordaEstilo) || 0)));
        const flash = Math.max(0, Math.min(2, Math.trunc(Number(fonte.bordaFlash) || 0)));
        fonte.desenhar9Patch(ctx, imagem, x, y, w, h, estilo * 24, flash * 24);
        return;
      }
      if (typeof ctx.strokeRect === 'function') {
        ctx.strokeStyle = '#2fa84f';
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
      }
    }

    // Retrato dos cards da Area Luminosa: mesmo dex canonico do gerenciador de
    // aliados (AnimDataLoader.obterCaminho -> pasta de 4 digitos no SpriteCollab).
    const retratosCards = new Map();

    function dexPorNome(nome) {
      const carregador = typeof window !== 'undefined' ? window.animDataLoader : null;
      if (!carregador || typeof carregador.obterCaminho !== 'function') return null;
      let caminho = '';
      try { caminho = String(carregador.obterCaminho(nome) || ''); }
      catch (_) { return null; }
      const encontrado = caminho.match(/\/(\d{4,})$/);
      if (!encontrado || encontrado[1] === '0000') return null;
      return encontrado[1];
    }

    function imagemRetrato(nome) {
      const dex = dexPorNome(nome);
      if (!dex) return null;
      if (!retratosCards.has(dex)) {
        const img = new Image();
        img.src = 'SpriteCollab/portrait/' + dex + '/Normal.png';
        retratosCards.set(dex, img);
      }
      const img = retratosCards.get(dex);
      return img && img.complete !== false
        && (typeof img.naturalWidth !== 'number' || img.naturalWidth > 0) ? img : null;
    }

    function desenharRetratoCard(nome, x, y, tam) {
      retangulo(x, y, tam, tam, '#0f1a2e');
      const img = imagemRetrato(nome);
      if (img) ctx.drawImage(img, x, y, tam, tam);
      else texto(String(nome || '?').charAt(0).toUpperCase(), x + tam / 2, y + 2, 9, '#5ace5a');
      if (typeof ctx.strokeRect === 'function') {
        ctx.strokeStyle = '#187b18';
        ctx.lineWidth = 1;
        ctx.strokeRect(x + 0.5, y + 0.5, tam - 1, tam - 1);
      }
    }

    // Ground canonico do Luminous Spring na Area Luminosa. O recorte central
    // preserva os tiles de 24px sem distorcer; o veu mantem os cards legiveis.
    // MenuBG continua como fallback enquanto a imagem nao carrega ou falha.
    function desenharFundoArea() {
      const x = 0;
      const y = 64;
      const w = 640;
      const h = 344;
      if (fundoGround.complete !== false && fundoGround.naturalWidth > 0
          && fundoGround.naturalHeight > 0 && typeof ctx.drawImage === 'function') {
        const escala = Math.max(w / fundoGround.naturalWidth, h / fundoGround.naturalHeight);
        const sw = w / escala;
        const sh = h / escala;
        const sx = (fundoGround.naturalWidth - sw) / 2;
        const sy = (fundoGround.naturalHeight - sh) / 2;
        ctx.drawImage(fundoGround, sx, sy, sw, sh, x, y, w, h);
        ctx.globalAlpha = VEU_AREA_ALPHA;
        retangulo(x, y, w, h, VEU_AREA_COR);
        ctx.globalAlpha = 1;
        return;
      }
      const fonte = typeof window !== 'undefined' ? window.menuBolsa : null;
      const imagem = fonte && fonte.img && fonte.img.bg;
      if (imagem && imagem.complete !== false
          && (typeof imagem.naturalWidth !== 'number' || imagem.naturalWidth > 0)
          && typeof fonte.desenhar9Patch === 'function') {
        ctx.globalAlpha = 0.78;
        fonte.desenhar9Patch(ctx, imagem, x, y, w, h, 0, 0);
        ctx.globalAlpha = 1;
        return;
      }
      if (typeof ctx.drawImage === 'function') ctx.drawImage(fundoArea, x, y, w, h);
    }

    // A janela canvas usa as operacoes reais da loja pela ponte de estado;
    // as regras puras continuam como fallback se a ponte nao estiver cargada.
    function ponte() { return (typeof window !== 'undefined' && window.CidadeEstado) || null; }

    function nomeItem(id) {
      const texto = String(id || '');
      if (typeof window !== 'undefined' && typeof window.obterNomeItemPorIdioma === 'function') {
        const nome = window.obterNomeItemPorIdioma(texto);
        if (nome) return nome;
      }
      const ficha = typeof window !== 'undefined' && window.ITENS_PMDO
        ? window.ITENS_PMDO[texto] : null;
      return (ficha && (ficha.nomePt || ficha.nomeEn)) || texto;
    }

    // Mensagens do registro trazem ids embutidos; so os tokens que sao chaves do
    // catalogo sao trocados, preservando o resto da frase e as regras puras.
    function nomeItemEmTexto(mensagem) {
      return String(mensagem).replace(/[A-Za-z0-9_]+/g, parte =>
        (typeof window !== 'undefined' && window.ITENS_PMDO && window.ITENS_PMDO[parte])
          ? nomeItem(parte) : parte);
    }

    function molduraJanela() {
      const base = typeof window !== 'undefined' ? window.JanelaPMDO : null;
      if (base) {
        base.desenharBackdrop(ctx, 0.52);
        base.desenharFundo(ctx, 112, 72, 416, 336, 0.78);
        base.desenharDivisor(ctx, 136, 116, 368);
        aplicarBorda(112, 72, 416, 336);
        return;
      }
      const fonte = typeof window !== 'undefined'
        ? (window.menuBolsa || window.menuHabilidades || window.menuBau) : null;
      const bg = fonte && fonte.img && fonte.img.bg;
      const bgPronta = bg && bg.complete !== false
        && (typeof bg.naturalWidth !== 'number' || bg.naturalWidth >= 24);
      if (bgPronta && typeof fonte.desenhar9Patch === 'function') {
        const alphaAntes = ctx.globalAlpha;
        ctx.globalAlpha = 0.78;
        fonte.desenhar9Patch(ctx, bg, 112, 72, 416, 336, 0, 0);
        ctx.globalAlpha = alphaAntes;
      } else {
        retangulo(112, 72, 416, 336, 'rgba(32, 32, 32, 0.78)');
      }
      aplicarBorda(112, 72, 416, 336);
    }

    function botaoSairJanela() {
      const base = typeof window !== 'undefined' ? window.JanelaPMDO : null;
      if (base) {
        base.desenharBotao(ctx, 280, 348, 80, 30, 'SAIR', { tamanhoFonte: 8 });
      } else {
        retangulo(280, 348, 80, 30, 'rgba(32, 32, 32, 0.85)');
        aplicarBorda(280, 348, 80, 30);
        texto('SAIR', 306, 368, 12, '#e7ffe9');
      }
      area(280, 348, 80, 30, () => { janela = null; });
    }

    function abrirJanelaItens() {
      abaLoja = 'buy';
      janela = 'itens';
      regras.registrar(estado, 'Balcao: KECLEON ITENS');
    }

    function desenharJanelaItens() {
      molduraJanela();
      texto('LOJA DO KECLEON - ITENS', 136, 108, 14, '#ffe6a8');
      texto('Ouro: ' + estado.ouro, 136, 132, 12, '#5ace5a');
      retangulo(232, 142, 60, 22, abaLoja === 'buy' ? '#187b18' : '#2f5f3a');
      texto('BUY', 250, 156, 10, '#e7ffe9');
      area(232, 142, 60, 22, () => { abaLoja = 'buy'; });
      retangulo(300, 142, 60, 22, abaLoja === 'sell' ? '#187b18' : '#2f5f3a');
      texto('SELL', 316, 156, 10, '#e7ffe9');
      area(300, 142, 60, 22, () => { abaLoja = 'sell'; });
      if (abaLoja === 'buy') {
        for (let i = 0; i < estado.catalogo.length; i++) {
          const linha = estado.catalogo[i];
          const x = 136 + (i < 6 ? 0 : 1) * 190;
          const y = 176 + (i % 6) * 28;
          texto(nomeItem(linha.id) + ' x' + Math.max(1, linha.quantidade) + ' ' + linha.preco,
            x, y, 10, '#e7ffe9');
          retangulo(x + 150, y - 10, 36, 16, '#187b18');
          texto('COMPRAR', x + 152, y + 2, 8, '#e7ffe9');
          area(x + 150, y - 10, 36, 16, () => {
            const p = ponte();
            if (p && typeof p.comprar === 'function') p.comprar(estado, i);
            else regras.regraComprarItem(estado, i);
          });
        }
      } else {
        const ids = Object.keys(estado.bolsa)
          .filter(id => (estado.bolsa[id] || 0) > 0);
        for (let i = 0; i < ids.length; i++) {
          const id = ids[i];
          const preco = window.economiaPmdo ? window.economiaPmdo.precoVenda(id, 1) : 0;
          const x = 136 + (i < 6 ? 0 : 1) * 190;
          const y = 176 + (i % 6) * 28;
          texto(nomeItem(id) + ' x' + estado.bolsa[id] + ' ' + preco,
            x, y, 10, '#e7ffe9');
          retangulo(x + 150, y - 10, 36, 16, '#2f5f3a');
          texto('VENDER', x + 153, y + 2, 8, '#e7ffe9');
          area(x + 150, y - 10, 36, 16, () => {
            const p = ponte();
            if (p && typeof p.vender === 'function') p.vender(estado, id);
            else regras.regraVenderItem(estado, id);
          });
        }
      }
      botaoSairJanela();
    }

    function abrirJanelaTutor() {
      indiceSelecionado = 0;
      janela = 'tutor';
      regras.registrar(estado, 'Balcao: BLAZIKEN');
    }

    function desenharJanelaTutor() {
      molduraJanela();
      texto('TUTOR DO BLAZIKEN', 136, 104, 14, '#ffe6a8');
      const saldoEscamas = Math.max(0, Number(estado.bolsa.loot_heart_scale) || 0);
      texto('Escamas Coracao: ' + saldoEscamas + '  (ensinar custa 2 a 5)',
        136, 126, 11, '#9fc8d8');
      if (!estado.time.length) {
        botaoSairJanela();
        return;
      }
      for (let i = 0; i < estado.time.length; i++) {
        const aliado = estado.time[i];
        const y = 144 + i * 52;
        const selecionado = i === indiceSelecionado;
        retangulo(136, y, 168, 44, selecionado ? '#24507a' : '#16263d');
        textoFixo((selecionado ? '> ' : '') + aliado.nome, 144, y + 10, 7, '#e7ffe9');
        textoFixo(aliado.golpes.join(', ').slice(0, 25), 144, y + 28, 6, '#9fc8d8');
        area(136, y, 168, 44, () => { indiceSelecionado = i; });
      }
      const nomeSelecionado = estado.time[indiceSelecionado].nome;
      const especie = regras.especieTutor(nomeSelecionado);
      const golpes = regras.TUTOR_POR_ALIADO[especie] || [];
      for (let j = 0; j < golpes.length; j++) {
        const golpe = golpes[j];
        const y = 144 + j * 40;
        retangulo(330, y, 176, 30, '#187b18');
        texto(golpe.replace(/_/g, ' ').toUpperCase() + ' ' + regras.TUTOR[golpe],
          338, y + 10, 10, '#e7ffe9');
        area(330, y, 176, 30, () => regras.regraEnsinar(estado, indiceSelecionado, golpe));
      }
      botaoSairJanela();
    }

    function abrirJanelaTroca() {
      janela = 'troca';
      regras.registrar(estado, 'Balcao: SABLEYE');
    }

    function desenharJanelaTroca() {
      molduraJanela();
      texto('TROCA DE TESOURO DO SABLEYE', 136, 108, 14, '#ffe6a8');
      textoQuebrado('Tributos na bolsa ou equipados; preco conforme a raridade',
        136, 126, 6, '#9fc8d8', 368, 10);
      const ids = Object.keys(regras.TROCAS);
      for (let i = 0; i < ids.length; i++) {
        const id = ids[i];
        const troca = regras.TROCAS[id];
        const y = 148 + i * 52;
        texto(nomeItem(id), 136, y + 14, 11, '#e7ffe9');
        texto(troca.req.map(nomeItem).join(' + ') + '  custo ' + troca.custo,
          136, y + 30, 10, '#9fc8d8');
        retangulo(400, y, 72, 24, '#187b18');
        texto('TROCAR', 406, y + 16, 10, '#e7ffe9');
        area(400, y, 72, 24, () => regras.regraTrocar(estado, id));
      }
      botaoSairJanela();
    }

    function abrirJanelaAvaliacao() {
      janela = 'avaliacao';
      regras.registrar(estado, 'Balcao: VOLTORB');
    }

    function desenharJanelaAvaliacao() {
      molduraJanela();
      texto('AVALIACAO DO VOLTORB', 136, 108, 14, '#ffe6a8');
      texto('Custa 150 de ouro por caixa e entrega o conteudo', 136, 130, 11, '#9fc8d8');
      for (let i = 0; i < estado.caixas.length; i++) {
        const caixa = estado.caixas[i];
        const y = 148 + i * 52;
        texto(nomeItem(caixa.id), 136, y + 16, 11, '#e7ffe9');
        if (caixa.portador !== null) texto('equipada', 250, y + 16, 10, '#9fc8d8');
        retangulo(400, y, 72, 24, '#187b18');
        texto('AVALIAR', 404, y + 16, 10, '#e7ffe9');
        area(400, y, 72, 24, () => regras.regraAvaliar(estado, i));
      }
      botaoSairJanela();
    }

    function desenharCidade() {
      texto('CIDADE', 24, 40, 20, '#ffe6a8');
      for (let x = 0; x < 640; x += 24) {
        for (let y = 64; y < 480; y += 24) {
          retangulo(x, y, 23, 23, ((x + y) / 24) % 2 === 0 ? '#14253d' : '#172b46');
        }
      }
      for (let i = 0; i < npcs.length; i++) {
        const npc = npcs[i];
        retangulo(npc.x, npc.y, 280, 72, npc.cor || '#14253d');
        const retrato = portraits[i] && portraits[i].imagem;
        if (retrato && typeof ctx.drawImage === 'function') {
          ctx.drawImage(retrato, npc.x + 12, npc.y + 16, 40, 40);
        }
        textoQuebrado(npc.balcao, npc.x + 61, npc.y + 29, 7, '#0d1728', 210, 12);
        textoQuebrado(npc.balcao, npc.x + 60, npc.y + 28, 7, '#ffffff', 210, 12);
        aplicarBorda(npc.x, npc.y, 280, 72);
        area(npc.x, npc.y, 280, 72, npc.acao);
      }
      retangulo(BOTAO_AREA.x, BOTAO_AREA.y, BOTAO_AREA.w, BOTAO_AREA.h, '#187b18');
      texto('AREA LUMINOSA', 248, 320, 16, '#e7ffe9');
      aplicarBorda(BOTAO_AREA.x, BOTAO_AREA.y, BOTAO_AREA.w, BOTAO_AREA.h);
      area(BOTAO_AREA.x, BOTAO_AREA.y, BOTAO_AREA.w, BOTAO_AREA.h, () => { modo = 'area'; });
      retangulo(24, 424, 128, 32, '#2f5f3a');
      aplicarBorda(24, 424, 128, 32);
      ctx.save();
      ctx.fillStyle = '#e7ffe9';
      ctx.font = "6px 'Press Start 2P', monospace";
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('VOLTAR AO LOBBY', 88, 440);
      ctx.restore();
      area(24, 424, 128, 32, () => { api.pediuVoltarAoLobby = true; });
    }

    // Mesmas condicoes de CidadeRegras.regraEvoluir, suportando multiplos ramos canonicos.
    function ramosDoAliado(aliado) {
      if (!aliado) return [];
      const lista = Array.isArray(aliado.ramos) && aliado.ramos.length
        ? aliado.ramos.slice()
        : (typeof window !== 'undefined' && typeof window.obterRamosEvolucaoPMDO === 'function'
          ? window.obterRamosEvolucaoPMDO(aliado.nome) : []);
      if (aliado.req && aliado.req.destino && !lista.some(r => r.destino === aliado.req.destino)) {
        lista.unshift(aliado.req);
      }
      return lista;
    }
    function ramoLiberado(estado, aliado, req) {
      if (!req || !aliado || aliado.nome === req.destino) return false;
      if (aliado.item === 'evo_harmony_scarf') return false;
      if (req.tipo === 'nivel') return aliado.nivel >= req.valor;
      if (req.tipo === 'item') {
        return aliado.item === req.item
          || Number(estado.bolsa && estado.bolsa[req.item]) > 0;
      }
      return false;
    }
    function podeEvoluir(estado, aliado) {
      const ramos = ramosDoAliado(aliado);
      return ramos.some(r => ramoLiberado(estado, aliado, r));
    }

    function desenharArea() {
      desenharFundoArea();
      texto('AREA LUMINOSA', 24, 40, 20, '#ffe6a8');

      texto('ALIADOS', 24, 96, 12, '#ffe6a8');
      // O jogo permite ate dez pokemon entre time e base; a linha compacta
      // mantem todos visiveis sem invadir o botao VOLTAR A CIDADE.
      const alturaLinha = Math.min(60, Math.floor(280 / Math.max(1, estado.time.length)));
      const compacta = alturaLinha < 48;
      for (let i = 0; i < estado.time.length; i++) {
        const aliado = estado.time[i];
        const y = 120 + i * alturaLinha;
        const selecionado = i === indiceSelecionado;
        const yBotao = compacta ? y + 4 : y + 14;
        const alturaBotao = compacta ? 20 : 30;
        retangulo(24, y, 192, alturaLinha, selecionado ? '#24507a' : '#14253d');
        const tamRetrato = 28;
        desenharRetratoCard(aliado.nome, 28,
          y + Math.max(0, Math.floor((alturaLinha - tamRetrato) / 2)), tamRetrato);
        const rotuloAliado = (selecionado ? '> ' : '') + aliado.nome + '  N' + aliado.nivel;
        const pxAliado = rotuloAliado.length > 13 ? 5 : 6;
        textoFixo(rotuloAliado, 59, compacta ? y + 17 : y + 20, pxAliado, '#e7ffe9');
        const liberado = podeEvoluir(estado, aliado);
        retangulo(148, yBotao, 60, alturaBotao, liberado ? '#187b18' : '#6b6b6b');
        textoFixo('EVOLUIR', 155, compacta ? y + 17 : y + 32, 6,
          liberado ? '#e7ffe9' : '#c9c9c9');
        area(24, y, 192, alturaLinha, () => { indiceSelecionado = i; });
        area(148, yBotao, 60, alturaBotao, () => regras.regraEvoluir(estado, i));
      }

      const atual = estado.time[indiceSelecionado];
      const ramosAtual = ramosDoAliado(atual);
      const req = ramosAtual.find(r => ramoLiberado(estado, atual, r)) || (atual && atual.req) || ramosAtual[0] || null;
      texto('REQUISITO', 424, 96, 12, '#FFCEFF');
      if (typeof window !== 'undefined' && window.JanelaPMDO) {
        window.JanelaPMDO.desenharFundo(ctx, 424, 108, 192, 268, 0.78);
      } else {
        retangulo(424, 108, 192, 268, 'rgba(32, 32, 32, 0.78)');
      }
      aplicarBorda(424, 108, 192, 268);
      const maxLargReq = 166;
      const nTitulo = textoQuebrado('REQUISITO: ' + (atual ? atual.nome.toUpperCase() : ''),
        436, 134, 7, '#ffe6a8', maxLargReq, 12);
      let cursorReqY = 134 + Math.max(1, nTitulo) * 12 + 12;
      const detalhe = req
        ? (req.tipo === 'nivel'
          ? ('Nivel ' + req.valor + ' -> ' + req.destino)
          : (nomeItem(req.item) + ' -> ' + req.destino))
        : 'Sem evolucao disponivel';
      const nDetalhe = textoQuebrado(detalhe, 436, cursorReqY, 7, '#e7ffe9', maxLargReq, 12);
      cursorReqY += Math.max(1, nDetalhe) * 12 + 12;
      if (req) {
        const nInfo = textoQuebrado(req.tipo === 'nivel'
          ? ('Nivel atual: ' + atual.nivel)
          : ('Na bolsa: ' + Math.max(0, Number(estado.bolsa[req.item]) || 0)),
          436, cursorReqY, 6, '#9fc8d8', maxLargReq, 11);
        cursorReqY += Math.max(1, nInfo) * 11 + 10;
      }
      if (ramosAtual.length > 1 && atual) {
        const altLinha = 18;
        const maxMostrar = Math.min(ramosAtual.length, Math.max(1, Math.floor((368 - cursorReqY) / altLinha)));
        for (let rIdx = 0; rIdx < maxMostrar; rIdx++) {
          const ramo = ramosAtual[rIdx];
          const okRamo = ramoLiberado(estado, atual, ramo);
          const ry = cursorReqY + rIdx * altLinha;
          retangulo(432, ry, 176, 15, okRamo ? '#1b6e2c' : '#26364a');
          textoFixo(ramo.destino + (ramo.tipo === 'item' ? ' (Item)' : ' N' + ramo.valor),
            436, ry + 10, 5, okRamo ? '#e7ffe9' : '#9fb2c7');
          if (okRamo) {
            area(432, ry, 176, 15, () => regras.regraEvoluir(estado, indiceSelecionado, ramo.destino));
          }
        }
      } else {
        textoQuebrado('Excecao: ' + nomeItem('evo_harmony_scarf'),
          436, cursorReqY, 6, '#9fc8d8', maxLargReq, 11);
      }

      retangulo(BOTAO_VOLTAR_CIDADE.x, BOTAO_VOLTAR_CIDADE.y,
        BOTAO_VOLTAR_CIDADE.w, BOTAO_VOLTAR_CIDADE.h, '#187b18');
      aplicarBorda(BOTAO_VOLTAR_CIDADE.x, BOTAO_VOLTAR_CIDADE.y,
        BOTAO_VOLTAR_CIDADE.w, BOTAO_VOLTAR_CIDADE.h);
      texto('VOLTAR A CIDADE', 456, 446, 12, '#e7ffe9');
      area(BOTAO_VOLTAR_CIDADE.x, BOTAO_VOLTAR_CIDADE.y,
        BOTAO_VOLTAR_CIDADE.w, BOTAO_VOLTAR_CIDADE.h, () => { modo = 'cidade'; });
    }

    function desenhar() {
      regioes = [];
      if (indiceSelecionado < 0 || indiceSelecionado >= estado.time.length) {
        indiceSelecionado = 0;
      }
      retangulo(0, 0, 640, 480, '#07101d');
      if (modo === 'cidade') desenharCidade();
      else desenharArea();
      if (janela) regioes = [];
      if (janela === 'itens') desenharJanelaItens();
      else if (janela === 'tutor') desenharJanelaTutor();
      else if (janela === 'troca') desenharJanelaTroca();
      else if (janela === 'avaliacao') desenharJanelaAvaliacao();
      if (window.resumoEquipe && typeof window.resumoEquipe.estado === 'function'
          && window.resumoEquipe.estado().aberto) {
        regioes = [];
        if (typeof window.resumoEquipe.desenhar === 'function') window.resumoEquipe.desenhar(ctx);
        if (typeof window.resumoEquipe.regiaoFechar === 'function') {
          const fechar = window.resumoEquipe.regiaoFechar();
          area(fechar.x, fechar.y, fechar.w, fechar.h, () => window.resumoEquipe.fechar());
        }
      }
      const linhas = estado.registro.slice(-2);
      for (let i = 0; i < linhas.length; i++) {
        texto(nomeItemEmTexto(linhas[i]), 16, 472 - i * 14, 11, '#9fc8d8');
      }
      sincronizar();
    }

    function clicar(x, y) {
      for (let i = regioes.length - 1; i >= 0; i--) {
        const r = regioes[i];
        if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) {
          r.acao();
          if (window.CidadeEstado && typeof window.CidadeEstado.aplicar === 'function') {
            window.CidadeEstado.aplicar(estado);
          }
          desenhar();
          return true;
        }
      }
      desenhar();
      return false;
    }

    for (const p of portraits) {
      p.imagem.onload = () => desenhar();
      p.imagem.src = p.src;
    }
    fundoArea.onload = () => desenhar();
    fundoArea.src = 'assets/ui/pmdo/MenuBG.png';
    fundoGround.onload = () => desenhar();
    fundoGround.src = LUMINOUS_GROUND;
    desenhar();
    return api;
  }

  window.CidadeModo = { criar };
})();
