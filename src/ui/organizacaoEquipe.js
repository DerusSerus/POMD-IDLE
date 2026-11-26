// Organizacao da equipe antes de entrar na dungeon. Equivalente local ao
// AssemblyMenu/TeamMenu do PMDO (RogueEssence/Menu/Team/AssemblyMenu.cs):
// time ativo com ate 4 membros (lider + 3 aliados, ExplorerTeam.MAX_TEAM_SLOTS)
// e base com o restante, ate 10 aliados no total.
(function () {
  const LIMITE_TIME = 4;
  const LIMITE_TOTAL_ALIADOS = 10;

  const regras = {
    LIMITE_TIME,
    LIMITE_TOTAL_ALIADOS,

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

  function el(id) {
    return typeof document !== 'undefined' && document && document.getElementById
      ? document.getElementById(id)
      : null;
  }

  // Reaproveita a variante de MenuBorder.png escolhida no menu (menuBolsa:
  // bordaEstilo 0..4, bordaFlash 0..2). O tile 24x24 e recortado da folha e
  // usado como border-image 9-patch; a cor do primeiro pixel opaco serve de
  // fallback caso a sprite ainda nao tenha carregado.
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

  function botaoRotulo(texto, acao) {
    const btn = typeof document !== 'undefined' && document.createElement
      ? document.createElement('button')
      : { textContent: '', onclick: null };
    btn.textContent = texto;
    btn.onclick = acao;
    return btn;
  }

  function cartao(dto, tipo, indice, total) {
    const card = typeof document !== 'undefined' && document.createElement
      ? document.createElement('div')
      : { className: '', appendChild() {} };
    card.className = 'org-card' + (tipo === 'time' && indice === 0 ? ' lider' : '');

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

    if (tipo === 'time') {
      if (indice === 0) {
        botoes.appendChild(linha('LIDER', 'org-meta'));
      } else {
        botoes.appendChild(botaoRotulo('SUBIR', () => {
          if (regras.moverTime(estado.time, indice, indice - 1)) renderizar();
        }));
        botoes.appendChild(botaoRotulo('LIDER', () => {
          if (regras.tornarLider(estado.time, indice)) renderizar();
        }));
        botoes.appendChild(botaoRotulo('BASE', () => {
          if (regras.paraBase(estado.time, estado.base, indice)) renderizar();
        }));
      }
      if (indice > 0 && indice < estado.time.length - 1) {
        botoes.appendChild(botaoRotulo('DESCER', () => {
          if (regras.moverTime(estado.time, indice, indice + 1)) renderizar();
        }));
      }
    } else {
      botoes.appendChild(botaoRotulo('TIME', () => {
        if (regras.paraTime(estado.time, estado.base, indice)) renderizar();
      }));
    }

    card.appendChild(linha(String((dto && dto.nome) || '?').toUpperCase(), 'org-nome'));
    card.appendChild(linha('NV ' + (Number(dto && dto.nivel) || 1) + '  ID ' + (indice + 1), 'org-meta'));
    card.appendChild(botoes);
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
    if (tituloBase) tituloBase.textContent = 'BASE (' + total + '/' + LIMITE_TOTAL_ALIADOS + ' aliados)';

    listaTime.innerHTML = '';
    estado.time.forEach((dto, i) => listaTime.appendChild(cartao(dto, 'time', i, total)));
    listaBase.innerHTML = '';
    estado.base.forEach((dto, i) => listaBase.appendChild(cartao(dto, 'base', i, total)));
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
      lista.appendChild(botaoRotulo('TROCAR COM ' + String(aliado?.nome || '?').toUpperCase(), () => {
        resolverPrompt({ acao: 'trocar', indice, alvo });
      }));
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
    promptRecrutamentoEquipe,
    instalar
  };
  if (typeof window.addEventListener === 'function') {
    window.addEventListener('DOMContentLoaded', instalar, { once: true });
  } else {
    instalar();
  }
})();
