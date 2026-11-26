// Organizacao da equipe antes de entrar na dungeon. Equivalente local ao
// AssemblyMenu/TeamMenu do PMDO (RogueEssence/Menu/Team/AssemblyMenu.cs):
// time ativo com ate 4 membros (lider + 3 aliados, ExplorerTeam.MAX_TEAM_SLOTS)
// e guild/base com o restante, ate 10 aliados no total.
(function () {
  const LIMITE_TIME = 4;
  const LIMITE_TOTAL_ALIADOS = 10;
  const SLOTS_GUILD = LIMITE_TOTAL_ALIADOS - (LIMITE_TIME - 1);

  const regras = {
    LIMITE_TIME,
    LIMITE_TOTAL_ALIADOS,
    SLOTS_GUILD,

    clonar(dto) {
      return dto && typeof dto === 'object' ? JSON.parse(JSON.stringify(dto)) : {};
    },

    totalAliados(time, base) {
      return Math.max(0, (Array.isArray(time) ? time.length : 0) - 1)
        + (Array.isArray(base) ? base.length : 0);
    },

    moverTime(time, origem, destino) {
      if (!Array.isArray(time)) return false;
      if (origem < 0 || origem >= time.length || destino < 0 || destino >= time.length) return false;
      const copia = time.slice();
      const [dto] = copia.splice(origem, 1);
      copia.splice(destino, 0, dto);
      time.length = 0;
      time.push(...copia);
      return true;
    },

    tornarLider(time, indice) {
      if (!Array.isArray(time) || indice <= 0 || indice >= time.length) return false;
      return regras.moverTime(time, indice, 0);
    },

    paraBase(time, base, indice) {
      if (!Array.isArray(time) || !Array.isArray(base)) return false;
      if (indice <= 0 || indice >= time.length) return false;
      const [dto] = time.splice(indice, 1);
      base.unshift(dto);
      return true;
    },

    paraTime(time, base, indice) {
      if (!Array.isArray(time) || !Array.isArray(base)) return false;
      if (indice < 0 || indice >= base.length) return false;
      if (time.length >= LIMITE_TIME) return false;
      if (regras.totalAliados(time, base) >= LIMITE_TOTAL_ALIADOS) return false;
      const [dto] = base.splice(indice, 1);
      time.push(dto);
      return true;
    }
  };

  let estado = { time: [], base: [], dungeonId: null, semCheckpoint: true, origem: 'lider' };
  let resolvedorPrompt = null;
  let bordaAplicada = null;
  const atoresPorNome = new Map();
  const pendenciasRetrato = new WeakSet();

  function el(id) {
    return typeof document !== 'undefined' && document && document.getElementById
      ? document.getElementById(id)
      : null;
  }

  function chaveNome(nome) {
    return String(nome || '').trim().toLowerCase();
  }

  // Reaproveita a variante de MenuBorder.png escolhida no menu (menuBolsa:
  // bordaEstilo 0..4, bordaFlash 0..2). O tile 24x24 e recortado da folha e
  // usado como border-image 9-patch; a cor do contorno serve de fallback.
  function aplicarTemaBorda() {
    if (typeof document === 'undefined' || !document.createElement) return;
    const bolsa = window.menuBolsa || window.menuBau;
    const estilo = Math.max(0, Math.min(4, Number(bolsa?.bordaEstilo) || 0));
    const flash = Math.max(0, Math.min(2, Number(bolsa?.bordaFlash) || 0));
    const imagem = bolsa?.img?.borda;
    const chave = estilo + ':' + flash + ':' + (imagem?.src || '');
    if (chave === bordaAplicada) return;
    bordaAplicada = chave;

    const painel = el('painel-organizacao');
    const prompt = el('prompt-recrutamento');
    if (!painel && !prompt) return;

    let url = null;
    let cor = '#5ca8c8';
    if (imagem && imagem.complete && imagem.naturalWidth >= 24 && imagem.naturalHeight >= 24) {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = 24;
        canvas.height = 24;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(imagem, estilo * 24, flash * 24, 24, 24, 0, 0, 24, 24);
          url = 'url("' + canvas.toDataURL('image/png') + '")';
          const dados = ctx.getImageData(0, 0, 24, 24).data;
          // Primeiro pixel opaco do contorno: na variante verde (flash 0) esta
          // e a cor da borda da sprite, nao o branco do interior do tile.
          for (let p = 0; p < dados.length; p += 4) {
            if (dados[p + 3] > 200) {
              cor = 'rgb(' + dados[p] + ',' + dados[p + 1] + ',' + dados[p + 2] + ')';
              break;
            }
          }
        }
      } catch (_) { url = null; }
    }
    for (const node of [painel, prompt]) {
      if (!node) continue;
      node.style.setProperty('--cor-borda', cor);
      if (url) node.style.setProperty('--borda-imagem', url);
      else node.style.removeProperty('--borda-imagem');
    }
    for (const card of document.querySelectorAll('.org-card')) {
      card.style.setProperty('--cor-borda', cor);
    }
  }

  function obterDados() {
    const time = [];
    let base = [];
    let semCheckpoint = true;

    if (window.jogoIniciado && window.player && typeof window.player.toSaveDTO === 'function') {
      time.push(regras.clonar(window.player.toSaveDTO()));
      for (const aliado of (Array.isArray(window.listaAliados) ? window.listaAliados : [])) {
        if (aliado && !aliado.estaMorrendo && typeof aliado.toSaveDTO === 'function') {
          time.push(regras.clonar(aliado.toSaveDTO()));
        }
      }
      base = (Array.isArray(window.baseAliados) ? window.baseAliados : []).map(regras.clonar);
      return { time, base, semCheckpoint };
    }

    const save = window.saveSystem && typeof window.saveSystem.carregar === 'function'
      ? window.saveSystem.carregar()
      : null;
    if (save && save.data && save.data.player && save.data.player.nome) {
      time.push(regras.clonar(save.data.player));
      for (const dto of (Array.isArray(save.data.aliados) ? save.data.aliados : [])) {
        if (dto && dto.nome) time.push(regras.clonar(dto));
      }
      base = (Array.isArray(save.data.baseAliados) ? save.data.baseAliados : []).map(regras.clonar);
      semCheckpoint = false;
      return { time, base, semCheckpoint };
    }

    const lider = window._liderSelecionado
      || (window.saveSystem && typeof window.saveSystem.carregarLiderSelecionado === 'function'
        ? window.saveSystem.carregarLiderSelecionado()
        : null);
    if (lider && lider.nome) time.push({ nome: lider.nome, nivel: 5 });
    return { time, base, semCheckpoint };
  }

  // ------------------------------------------------------------------------
  // Retratos: reaproveita Personagem + PortraitRend. Quando so se tem um DTO
  // do checkpoint, o nome e resolvido pelo AnimDataLoader (mesmo caminho usado
  // pelo lobby) para chegar as folhas Idle do SpriteCollab.
  // ------------------------------------------------------------------------
  function obterSheet(entidade) {
    if (!entidade) return null;
    const folhas = entidade.animationSheets;
    return (folhas && (folhas.Idle || folhas.Walk || folhas.Attack)) || entidade.sheetAtual || null;
  }

  function entidadePorNome(chave) {
    if (!chave) return null;
    const vivo = (lista) => (Array.isArray(lista) ? lista : [])
      .find(a => a && chaveNome(a.nome) === chave && (obterSheet(a) || a.animationSheets));
    const encontrada = vivo([window.player])
      || vivo(window.listaAliados)
      || vivo(window.baseAliados);
    return encontrada || atoresPorNome.get(chave) || null;
  }

  async function prepararAtor(dto) {
    const chave = chaveNome(dto && dto.nome);
    if (!chave || typeof window.Personagem !== 'function') return null;
    try {
      const cfg = await window.animDataLoader?.carregar?.(dto.nome);
      if (!cfg) return null;
      const ator = new window.Personagem(0, 0, dto.nome, () => cfg);
      if (typeof ator.definirAnimacao === 'function') ator.definirAnimacao('Idle', { loop: true });
      if (typeof ator.aplicarSaveDTO === 'function') {
        try { ator.aplicarSaveDTO(dto); } catch (_) {}
      }
      return ator;
    } catch (_) { return null; }
  }

  function registrarRedesenho(sheet, chave) {
    if (!sheet || sheet.complete || pendenciasRetrato.has(sheet)) return;
    pendenciasRetrato.add(sheet);
    sheet.addEventListener('load', () => {
      const ator = atoresPorNome.get(chave);
      if (!ator) return;
      for (const canvas of document.querySelectorAll('.org-retrato[data-nome]')) {
        if (canvas.dataset.nome === chave) window.portraitRend?.desenharRetrato?.(canvas, ator);
      }
    }, { once: true });
  }

  function desenharRetrato(canvas, dto) {
    if (!canvas) return;
    const chave = chaveNome(dto && dto.nome);
    canvas.dataset.nome = chave;
    const entidade = entidadePorNome(chave);
    if (entidade) {
      atoresPorNome.set(chave, entidade);
      window.portraitRend?.desenharRetrato?.(canvas, entidade);
      registrarRedesenho(obterSheet(entidade), chave);
      return;
    }
    window.portraitRend?.desenharRetrato?.(canvas, null);
    if (!chave) return;
    prepararAtor(dto).then(ator => {
      if (!ator) return;
      atoresPorNome.set(chave, ator);
      if (!canvas.isConnected) return;
      window.portraitRend?.desenharRetrato?.(canvas, ator);
      registrarRedesenho(obterSheet(ator), chave);
    }).catch(() => {});
  }

  function botaoRotulo(texto, acao) {
    const btn = typeof document !== 'undefined' && document.createElement
      ? document.createElement('button')
      : { textContent: '', onclick: null };
    btn.textContent = texto;
    btn.onclick = acao;
    return btn;
  }

  function cartao(dto, tipo, indice, total, vazio) {
    const card = typeof document !== 'undefined' && document.createElement
      ? document.createElement('div')
      : { className: '', appendChild() {} };
    card.className = 'org-card' + (tipo === 'time' && indice === 0 ? ' lider' : '') + (vazio ? ' vazio' : '');

    function linha(texto, classe) {
      const node = typeof document !== 'undefined' && document.createElement
        ? document.createElement('div') : { textContent: '' };
      node.className = classe;
      node.textContent = texto;
      return node;
    }

    const botoes = typeof document !== 'undefined' && document.createElement
      ? document.createElement('div') : { appendChild() {} };
    botoes.className = 'org-botoes';

    const canvas = typeof document !== 'undefined' && document.createElement
      ? document.createElement('canvas')
      : { dataset: {}, getContext() { return null; } };
    canvas.className = 'org-retrato';
    canvas.width = 44;
    canvas.height = 52;

    if (!vazio) {
      let escolher = null;
      if (tipo === 'time' && indice > 0) {
        escolher = () => { if (regras.tornarLider(estado.time, indice)) renderizar(); };
        canvas.title = 'Tornar lider';
        botoes.appendChild(botaoRotulo('SUBIR', () => {
          if (regras.moverTime(estado.time, indice, indice - 1)) renderizar();
        }));
        botoes.appendChild(botaoRotulo('LIDER', escolher));
        botoes.appendChild(botaoRotulo('BASE', () => {
          if (regras.paraBase(estado.time, estado.base, indice)) renderizar();
        }));
        if (indice > 0 && indice < estado.time.length - 1) {
          botoes.appendChild(botaoRotulo('DESCER', () => {
            if (regras.moverTime(estado.time, indice, indice + 1)) renderizar();
          }));
        }
      } else if (tipo === 'base') {
        escolher = () => { if (regras.paraTime(estado.time, estado.base, indice)) renderizar(); };
        canvas.title = 'Colocar no time';
        botoes.appendChild(botaoRotulo('TIME', escolher));
      } else {
        canvas.title = 'Lider da equipe';
        botoes.appendChild(linha('LIDER', 'org-meta'));
      }
      canvas.onclick = escolher;
      if (escolher) canvas.classList.add('clicavel');
    }

    const info = typeof document !== 'undefined' && document.createElement
      ? document.createElement('div') : { appendChild() {} };
    info.className = 'org-info';
    info.appendChild(linha(vazio ? 'SLOT ' + (indice + 1) : String((dto && dto.nome) || '?').toUpperCase(), 'org-nome'));
    info.appendChild(linha(vazio ? 'VAZIO' : 'NV ' + (Number(dto && dto.nivel) || 1) + '  ID ' + (indice + 1), 'org-meta'));
    info.appendChild(botoes);

    card.appendChild(canvas);
    card.appendChild(info);
    if (!vazio) desenharRetrato(canvas, dto);
    else window.portraitRend?.desenharRetrato?.(canvas, null);
    return card;
  }

  function renderizar() {
    const listaTime = el('org-lista-time');
    const listaBase = el('org-lista-base');
    const tituloTime = el('org-titulo-time');
    const tituloBase = el('org-titulo-base');
    if (!listaTime || !listaBase) return;

    const total = regras.totalAliados(estado.time, estado.base);
    if (tituloTime) tituloTime.textContent = 'TIME (' + estado.time.length + '/' + LIMITE_TIME + ')';
    if (tituloBase) tituloBase.textContent = 'GUILD (' + total + '/' + LIMITE_TOTAL_ALIADOS + ' aliados)';

    listaTime.innerHTML = '';
    estado.time.forEach((dto, i) => listaTime.appendChild(cartao(dto, 'time', i, total, false)));
    for (let i = estado.time.length; i < LIMITE_TIME; i++) {
      listaTime.appendChild(cartao(null, 'time', i, total, true));
    }

    listaBase.innerHTML = '';
    estado.base.forEach((dto, i) => listaBase.appendChild(cartao(dto, 'base', i, total, false)));
    const slotsGuild = Math.max(SLOTS_GUILD, estado.base.length);
    for (let i = estado.base.length; i < slotsGuild; i++) {
      listaBase.appendChild(cartao(null, 'base', i, total, true));
    }

    const painel = el('painel-organizacao');
    const cor = painel?.style?.getPropertyValue?.('--cor-borda');
    if (cor) {
      for (const card of document.querySelectorAll('.org-card')) card.style.setProperty('--cor-borda', cor);
    }
  }

  function alternarVisibilidade(visivel) {
    const painel = el('painel-organizacao');
    const lista = el('dungeon-lista');
    const acoes = el('dungeon-acoes');
    if (painel) painel.style.display = visivel ? 'flex' : 'none';
    if (lista) lista.style.display = visivel ? 'none' : 'grid';
    if (acoes) acoes.style.display = visivel ? 'none' : 'flex';
  }

  function abrir(dungeonId, origem) {
    aplicarTemaBorda();
    const dados = obterDados();
    const capacidadeBase = Math.max(0, LIMITE_TOTAL_ALIADOS - Math.max(0, dados.time.length - 1));
    estado = {
      time: dados.time.slice(0, LIMITE_TIME),
      base: dados.base.slice(0, capacidadeBase),
      dungeonId: dungeonId || null,
      semCheckpoint: dados.semCheckpoint,
      origem: origem === 'lobby' ? 'lobby' : 'lider'
    };
    renderizar();
    alternarVisibilidade(true);
  }

  function fechar() {
    alternarVisibilidade(false);
  }

  function atualizarBorda() {
    aplicarTemaBorda();
    if (estado.time.length) renderizar();
  }

  async function confirmar() {
    if (estado.time.length === 0) return;
    const liderAtual = estado.time[0];

    if (!estado.semCheckpoint) {
      window.saveSystem?.salvarOrganizacao?.(liderAtual, estado.time.slice(1), estado.base);
    } else {
      const liderAnterior = window._liderSelecionado && window._liderSelecionado.nome;
      if (liderAnterior && liderAnterior !== liderAtual.nome) {
        let xmlConfig = null;
        try { xmlConfig = await window.animDataLoader?.carregar?.(liderAtual.nome) || null; }
        catch (_) { xmlConfig = null; }
        if (xmlConfig) {
          window._liderSelecionado = { nome: liderAtual.nome, xmlConfig };
          window.saveSystem?.salvarLiderSelecionado?.(liderAtual.nome);
        }
      }
    }

    fechar();
    if (estado.dungeonId) window.selecionarDungeon?.(estado.dungeonId);
    else window.selecionarModoJornada?.();
  }

  function resolverPrompt(escolha) {
    const resolutor = resolvedorPrompt;
    resolvedorPrompt = null;
    window.promptRecrutamentoAberto = false;
    const overlay = el('prompt-recrutamento');
    if (overlay) overlay.style.display = 'none';
    if (typeof resolutor === 'function') resolutor(escolha);
  }

  function promptRecrutamentoEquipe(nomeAlvo, alvo, callback) {
    aplicarTemaBorda();
    const overlay = el('prompt-recrutamento');
    const texto = el('prompt-recrutamento-texto');
    const lista = el('prompt-recrutamento-lista');
    if (!overlay || !lista) {
      if (typeof callback === 'function') callback({ acao: 'base', alvo });
      return;
    }
    if (texto) texto.textContent = String(nomeAlvo || 'Pokemon').toUpperCase() + ' ENTROU, MAS A EQUIPE ESTA CHEIA.';
    lista.innerHTML = '';
    resolvedorPrompt = callback;
    (Array.isArray(window.listaAliados) ? window.listaAliados : []).forEach((aliado, indice) => {
      const btn = typeof document !== 'undefined' && document.createElement
        ? document.createElement('button') : { appendChild() {}, textContent: '' };
      btn.className = 'org-escolha';
      const canvas = document.createElement('canvas');
      canvas.className = 'org-retrato';
      canvas.width = 44;
      canvas.height = 52;
      const rotulo = document.createElement('span');
      rotulo.textContent = 'TROCAR COM ' + String(aliado?.nome || '?').toUpperCase();
      btn.appendChild(canvas);
      btn.appendChild(rotulo);
      btn.onclick = () => resolverPrompt({ acao: 'trocar', indice, alvo });
      lista.appendChild(btn);
      desenharRetrato(canvas, aliado);
    });
    const btnBase = el('prompt-recrutamento-base');
    if (btnBase) btnBase.onclick = () => resolverPrompt({ acao: 'base', alvo });
    window.promptRecrutamentoAberto = true;
    overlay.style.display = 'flex';
  }

  function instalar() {
    aplicarTemaBorda();
    const btnEntrar = el('org-confirmar');
    const btnVoltar = el('org-voltar');
    if (btnEntrar) btnEntrar.onclick = () => { confirmar(); };
    if (btnVoltar) btnVoltar.onclick = () => { fechar(); };
  }

  window.organizacaoEquipe = {
    regras,
    abrir,
    fechar,
    confirmar,
    atualizarBorda,
    promptRecrutamentoEquipe,
    instalar
  };
  if (typeof window.addEventListener === 'function') {
    window.addEventListener('DOMContentLoaded', instalar, { once: true });
  } else {
    instalar();
  }
})();
