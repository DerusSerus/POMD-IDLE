// =========================================================================
// HABILIDADES (Intrinsic do PMDO) - hooks canonicos usados pelo motor
// Implementaçao transpilada a partir de Data/Intrinsic/<nome>.json (dump PMDO).
// Somente as abilities usadas pelos spawns da geracao 1 ativa + as naturais
// do lider (Bulbasaur/Charmander/Squirtle/Cyndaquil/Pikachu).
// Eventos suportados:
//   PinchEvent      (overgrow/blaze/torrent): OnActions - HP <= MaxHP/4, x2 PWR no tipo
//   SureShotEvent   (no_guard):               BeforeHits/BeforeBeingHits - acerto sempre
//   FullEndureEvent (sturdy):                 BeforeBeingHits - nao morre por 1 golpe
//   HitCounterEvent (contact)                 AfterBeingHits - 35/50 % de X no atacante
//     static   -> paralyze  (35 %)
//     poison_point -> poison (35 %)
//     tangling_hair -> mod_speed -1 (50 %)
//     effect_spore -> poison OU sleep OU paralyze (100 %, 33 %/33 %/34 %)
// =========================================================================
window.abilities = (() => {
  // Elemento canônico do PinchEvent -> checado contra o tipo do golpe (PT caps)
  const PINCH = { overgrow: 'PLANTA', blaze: 'FOGO', torrent: 'ÁGUA' };

  function pinchGolpe(atacante, tipoGolpePt) {
    if (!atacante) return 1;
    const pinch = PINCH[String(atacante.intrinsic || '')];
    if (!pinch) return 1;
    if (!tipoGolpePt || String(tipoGolpePt).toUpperCase() !== pinch) return 1;
    const max = (typeof atacante.obterVidaMaxima === 'function') ? atacante.obterVidaMaxima() : (atacante.vidaMaximaBase || 50);
    let hp = max;
    if (typeof atacante._hpAtualDe === 'function') hp = atacante._hpAtualDe(atacante);
    else if (typeof atacante.hpAtual === 'number') hp = atacante.hpAtual;
    if (Number.isFinite(hp) && hp > 0 && hp <= Math.max(1, Math.floor(max / 4))) return 2;
    return 1;
  }

  // TypeBoosted: flash_fire/whole - pinch da slot de tipo (aumenta dano tipo Fire) - tratado como PinchElement
  // (fora de escopo desta versao: requer type_boosted ativo)

  // AfterBeingHit com contagem - contato físico disparado pelo alvo contra o atacante
  // Inspirado em HitCounterEvent (Targets=6: so o atacante do golpe; RequireDamage=true, RequireContact=true, Chance)
  function afterBeingHit(alvo, atacante, opcoes) {
    if (!alvo || !atacante) return;
    const contact = !(opcoes && opcoes.contact === false); // padrao: conta como contact quando veio de golpe físico
    const intrinsic = String(alvo.intrinsic || '');
    if (!intrinsic || intrinsic === 'none' || !contact) return;

    if (intrinsic === 'static') {
      // MSG_STATIC - 35 % de paralyze ao atacante
      if (Math.random() < 0.35) _tentarStatus(atacante, 'paralyze', { nome: 'Static' });
      return;
    }
    if (intrinsic === 'poison_point') {
      if (Math.random() < 0.35) _tentarStatus(atacante, 'poison', { nome: 'Poison Point' });
      return;
    }
    if (intrinsic === 'tangling_hair') {
      // Stack -1 em mod_speed, empilhado sob o nome canonico do status
      if (Math.random() < 0.50 && window.statStageEngine && typeof window.statStageEngine.aplicarEstagio === 'function') {
        try { window.statStageEngine.aplicarEstagio(atacante, 'spe', -1, { silencioso: false }); } catch (_) {}
      }
      return;
    }
    if (intrinsic === 'effect_spore') {
      // Canônco: 3 auras (poison/sleep/paralyze); rolagem única de 0..2, ativa UMA delas
      const r = Math.random();
      const pick = r < 1 / 3 ? 'poison' : (r < 2 / 3 ? 'sleep' : 'paralyze');
      if (Math.random() < 1.0) _tentarStatus(atacante, pick, { nome: 'Effect Spore' });
      return;
    }
    if (intrinsic === 'cute_charm') {
      // in_love nao suportado pelo statusEngine no momento - mantido em log discreto
      if (Math.random() < 0.35 && window.hud && typeof window.hud.enviarMensagemLog === 'function') {
        window.hud.enviarMensagemLog(`<b>${String(alvo.nome || '').toUpperCase()}</b>: Cute Charm (in_love ainda indisponivel).`);
      }
      return;
    }
  }

  function _tentarStatus(alvo, id, opts) {
    if (!alvo || alvo.estaMorrendo) return;
    const se = (typeof window !== 'undefined') ? window.statusEngine : null;
    if (!se || typeof se.aplicarStatus !== 'function') return;
    try { se.aplicarStatus(alvo, id, { silencioso: false }); } catch (_) {}
  }

  // FullEndureEvent (Sturdy): nao deixa um golpe reduzir o HP abaixo de 1
  // Retorna true se garantiu a sobrevivencia (bloqueou o golpe em 1 HP)
  function sturdySegura(alvo, hpAntes, dano) {
    if (!alvo) return false;
    if (String(alvo.intrinsic || '') !== 'sturdy') return false;
    if (hpAntes > 0 && dano >= hpAntes) return true;
    return false;
  }

  // Regenerator (canonico OnTurnEnds: Range=5, HPFraction=16, BellyNeeded):
  // Regenera 1/16 do HP max por rodada, somente se nenhum inimigo vivo estiver em raio 5.
  function tickRegenerator(alvo) {
    if (!alvo || alvo.estaMorrendo) return;
    if (String(alvo.intrinsic || '') !== 'regenerator') return;
    const max = (typeof alvo.obterVidaMaxima === 'function') ? alvo.obterVidaMaxima() : (alvo.vidaMaximaBase || 45);
    let hp = (alvo === window.player && typeof window.heroiHP === 'number') ? Math.max(0, Number(window.heroiHP) || 0)
      : (typeof alvo._hpAtualDe === 'function' ? alvo._hpAtualDe(alvo) : (typeof alvo.hpAtual === 'number' ? alvo.hpAtual : 0));
    if (hp <= 0 || hp >= max) return;
    // Sem ameacas em raio 5: jogador + aliados do lado oposto do alvo
    const foes = alvo === window.player ? (Array.isArray(window.listaInimigos) ? window.listaInimigos : []) : [window.player].concat(Array.isArray(window.listaAliados) ? window.listaAliados : []).filter(Boolean);
    for (const f of foes) {
      if (!f || f.estaMorrendo) continue;
      const d = Math.max(Math.abs(alvo.gridX - f.gridX), Math.abs(alvo.gridY - f.gridY));
      if (d <= 5) return; // ha ameaca: nao regenera nesta rodada
    }
    const heal = Math.max(1, Math.floor(max / 16));
    if (alvo === window.player) {
      window.heroiHP = Math.min(max, hp + heal);
      if (window.player) window.player.hpAtual = window.heroiHP;
    } else if (typeof alvo._setHP === 'function') {
      alvo._setHP(alvo, hp + heal);
    } else {
      alvo.hpAtual = Math.min(max, hp + heal);
    }
  }

  // Natural Cure (canonico OnTurnStarts MaxHPNeededEvent): HP cheio: cura todos os status
  function tickNaturalCure(alvo) {
    if (!alvo || alvo.estaMorrendo) return;
    if (String(alvo.intrinsic || '') !== 'natural_cure') return;
    const max = (typeof alvo.obterVidaMaxima === 'function') ? alvo.obterVidaMaxima() : (alvo.vidaMaximaBase || 45);
    let hp = (alvo === window.player && typeof window.heroiHP === 'number') ? Math.max(0, Number(window.heroiHP) || 0)
      : (typeof alvo._hpAtualDe === 'function' ? alvo._hpAtualDe(alvo) : (typeof alvo.hpAtual === 'number' ? alvo.hpAtual : 0));
    if (hp < max) return;
    if (alvo.statusAtual && window.statusEngine && typeof window.statusEngine.removerStatus === 'function') {
      window.statusEngine.removerStatus(alvo, alvo.statusAtual, { silencioso: false });
    }
  }

  // SureShotEvent (No Guard): ambos os lados acertam sempre
  function noGuard(atacante, alvo) {
    if (atacante && String(atacante.intrinsic || '') === 'no_guard') return true;
    if (alvo && String(alvo.intrinsic || '') === 'no_guard') return true;
    return false;
  }

  return { PINCH, pinchGolpe, afterBeingHit, sturdySegura, noGuard, tickRegenerator, tickNaturalCure };
})();
