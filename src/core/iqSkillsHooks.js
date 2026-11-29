// Registrador central dos hooks de IQ Skills classicas (Explorers/Sky).
// Fonte externa classica (Bulbapedia/Serebii), nao dado nativo do PMDO.
// So executa a funcao quando o ator tem a skill desbloqueada pelo IQ.
(function () {
  'use strict';

  const registradas = Object.create(null);

  function pendentes() {
    const dados = (typeof window !== 'undefined' && window.IQ_EXPLORERS) || null;
    const skills = (dados && Array.isArray(dados.skills)) ? dados.skills : [];
    return Object.freeze(skills.filter(skill => skill.hookPendente === true).map(skill => skill.id));
  }

  function registrar(idSkill, evento, fn) {
    const id = String(idSkill || '');
    if (!id || typeof fn !== 'function' || registradas[id]) return;
    // Skills sem evento equivalente no motor nao recebem comportamento inventado.
    if (pendentes().includes(id)) return;
    registradas[id] = { evento: String(evento || ''), fn };
  }

  function aplicar(evento, ator, contexto) {
    if (!ator || typeof window === 'undefined' || !window.iqExplorers) return;
    const alvo = String(evento || '');
    let desbloqueadas = [];
    try {
      desbloqueadas = window.iqExplorers.skillsIqPara(ator.nome, ator.iq || 0) || [];
    } catch (_) {
      return;
    }
    const ids = new Set(desbloqueadas.map(skill => skill.id));
    for (const id of Object.keys(registradas)) {
      const registro = registradas[id];
      if (registro.evento !== alvo || !ids.has(id)) continue;
      try { registro.fn(ator, contexto); }
      catch (erro) {
        if (typeof console !== 'undefined' && console.warn) {
          console.warn('[IQ] falha no hook ' + id + ': ' + (erro && erro.message ? erro.message : erro));
        }
      }
    }
  }

  const api = { registrar, aplicar, registradas };
  Object.defineProperty(api, 'pendentes', { enumerable: true, get: pendentes });
  window.iqSkillsHooks = api;
})();
