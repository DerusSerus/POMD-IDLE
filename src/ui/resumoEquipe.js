// Resumo da equipe na cidade. Apresentacao padrao escolhida na spec da R2 2.3:
// reaproveita os cards de retrato do HUD e os campos de cidadeEstado.tempoDoJogo().
// Nao altera organizacaoEquipe.js, o HUD de dungeon nem listas de combate.
(function () {
  'use strict';

  const LARGURA = 320;
  const ALTURA = 300;
  const X = 160;
  const Y = 72;
  const COR_FUNDO = '#0d1728';
  const COR_MOLDURA = '#3c6f9c';
  const COR_TEXTO = '#e7ffe9';
  const BOTAO_FECHAR = { x: X + LARGURA - 88, y: Y + ALTURA - 40, w: 72, h: 26 };

  function nivelSeguro(valor) {
    return Math.max(1, Math.floor(Number(valor) || 1));
  }

  function iqSeguro(valor) {
    return Math.max(0, Math.trunc(Number(valor) || 0));
  }

  function retangulo(ctx, x, y, w, h, cor) {
    ctx.fillStyle = cor;
    ctx.fillRect(x, y, w, h);
  }

  function texto(ctx, conteudo, x, y, tamanho, cor) {
    ctx.fillStyle = cor;
    ctx.font = tamanho + 'px Consolas, monospace';
    ctx.fillText(String(conteudo), x, y);
  }

  function desenharRetrato(ctx, membro, x, y) {
    const rend = window.portraitRend;
    if (rend && typeof rend.desenharRetrato === 'function'
        && typeof document !== 'undefined' && typeof document.createElement === 'function') {
      try {
        const mini = document.createElement('canvas');
        mini.width = 48;
        mini.height = 48;
        rend.desenharRetrato(mini, membro);
        ctx.drawImage(mini, x, y, 48, 48);
        return;
      } catch (_) {
        // Sem folha pronta, cai no cartao de texto abaixo.
      }
    }
    retangulo(ctx, x, y, 48, 48, '#16263d');
    texto(ctx, String(membro.nome || '?').slice(0, 1).toUpperCase(), x + 18, y + 30, 18, COR_TEXTO);
  }

  class ResumoEquipe {
    constructor() {
      this._aberto = false;
      this._membros = [];
    }

    estado() {
      return { aberto: this._aberto, membros: this._membros.slice() };
    }

    abrir(ctx) {
      const estado = window.CidadeEstado || window.cidadeEstado;
      const tempo = (estado && typeof estado.tempoDoJogo === 'function')
        ? estado.tempoDoJogo() : [];
      this._membros = (Array.isArray(tempo) ? tempo : []).map(membro => {
        const nome = String((membro && membro.nome) || '');
        const iq = iqSeguro(membro && membro.iq);
        const desbloqueadas = (window.iqExplorers && typeof window.iqExplorers.skillsIqPara === 'function')
          ? window.iqExplorers.skillsIqPara(nome, iq) : [];
        return {
          nome,
          nivel: nivelSeguro(membro && membro.nivel),
          iq,
          skillsIq: desbloqueadas.map(skill => ({ id: skill.id, nome: skill.nome, iq: skill.iq }))
        };
      });
      this._aberto = true;
      if (ctx) this.desenhar(ctx);
      return this.estado();
    }

    fechar() {
      this._aberto = false;
      return this.estado();
    }

    regiaoFechar() {
      return { x: BOTAO_FECHAR.x, y: BOTAO_FECHAR.y, w: BOTAO_FECHAR.w, h: BOTAO_FECHAR.h };
    }

    desenhar(ctx) {
      if (!ctx || !this._aberto) return;
      retangulo(ctx, X, Y, LARGURA, ALTURA, COR_FUNDO);
      ctx.strokeStyle = COR_MOLDURA;
      if (typeof ctx.strokeRect === 'function') ctx.strokeRect(X, Y, LARGURA, ALTURA);
      texto(ctx, 'RESUMO DA EQUIPE', X + 16, Y + 28, 16, '#ffe6a8');

      if (this._membros.length === 0) {
        texto(ctx, 'SEM MEMBROS', X + 16, Y + 72, 12, COR_TEXTO);
      }
      for (let i = 0; i < this._membros.length; i++) {
        const membro = this._membros[i];
        const linhaY = Y + 48 + i * 52;
        desenharRetrato(ctx, membro, X + 16, linhaY);
        texto(ctx, membro.nome || '?', X + 76, linhaY + 18, 12, COR_TEXTO);
        texto(ctx, 'NV ' + membro.nivel + '  IQ ' + membro.iq, X + 76, linhaY + 36, 11, '#9fc8d8');
        const nomesSkills = Array.isArray(membro.skillsIq)
          ? membro.skillsIq.map(skill => skill.nome).join(', ') : '';
        if (nomesSkills) texto(ctx, nomesSkills.slice(0, 36), X + 76, linhaY + 49, 9, '#88a9b8');
      }

      retangulo(ctx, BOTAO_FECHAR.x, BOTAO_FECHAR.y, BOTAO_FECHAR.w, BOTAO_FECHAR.h, '#2f5f3a');
      texto(ctx, 'FECHAR', BOTAO_FECHAR.x + 12, BOTAO_FECHAR.y + 18, 11, COR_TEXTO);
    }
  }

  if (typeof window !== 'undefined') window.resumoEquipe = new ResumoEquipe();
})();
