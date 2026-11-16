// Gerador de data/skills_dash_data.js a partir dos JSONs canônicos do PMDO
// (Data/Skill/*.json). Extrai para cada DashAction Released:
//   stopAtHit, stopAtWall, snapBack, wideAngle (LineCoverage: 0=Front 1=FrontAndCorners 2=Wide),
//   range, lagBehindTime
//   preActionsSound = Sound do PreActions (toca no INÍCIO da investida, ex.: Quick Attack = DUN_Move_Start)
//   actionFxSound   = Sound do ActionFX (toca no hit) · hitFxSound = Sound do Data.HitFX (toca por alvo)
//   afterImage      = AfterImageEmitter do HitboxAction (vultos do sprite ao longo do rush; null quando ausente)
// Uso: node tools/export_skills_dash.cjs
const fs = require('fs');
const path = require('path');

const ROOT = 'C:/Users/Derus/Documents/Codex/2026-10-09/vam/outputs/PMD-Idle-Workspace/PMDOSetup/PMDO/Data/Skill';
const OUT = path.join(__dirname, '..', 'data', 'skills_dash_data.js');

const dados = {};
let total = 0;
for (const f of fs.readdirSync(ROOT)) {
  if (!f.endsWith('.json')) continue;
  let j;
  try {
    j = JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/^﻿/, ''));
  } catch (e) {
    continue;
  }
  if (!j.Object || !j.Object.Released) continue;
  const hb = j.Object.HitboxAction || {};
  if (!hb.$type || !String(hb.$type).includes('DashAction')) continue;
  const id = Number(j.Object.IndexNum);
  if (!Number.isFinite(id)) continue;
  // PreActions: primeiro Sound não-vazio (a ROM toca no início da ação, Delay 0)
  let preActionsSound = '';
  for (const pa of (Array.isArray(hb.PreActions) ? hb.PreActions : [])) {
    if (pa && pa.Sound) { preActionsSound = String(pa.Sound); break; }
  }
  const actionFxSound = (hb.ActionFX && hb.ActionFX.Sound) ? String(hb.ActionFX.Sound) : '';
  const hitFxSound = (j.Object.Data && j.Object.Data.HitFX && j.Object.Data.HitFX.Sound) ? String(j.Object.Data.HitFX.Sound) : '';
  // AfterImageEmitter: vultos do sprite durante o rush (Alpha/AnimTime/BurstTime); null quando o HitboxAction não tem
  let afterImage = null;
  const em = (hb.Emitter && hb.Emitter.$type) ? String(hb.Emitter.$type) : '';
  if (em.includes('AfterImageEmitter')) {
    afterImage = {
      alpha: Number(hb.Emitter.Alpha) || 128,
      animTime: Number(hb.Emitter.AnimTime) || 8,
      burstTime: Number(hb.Emitter.BurstTime) || 1,
      alphaSpeed: Number(hb.Emitter.AlphaSpeed) || 0
    };
  }
  dados[id] = {
    nome: (j.Object.Name && j.Object.Name.DefaultText) || '',
    range: Number(hb.Range) || 1,
    stopAtHit: !!hb.StopAtHit,
    stopAtWall: !!hb.StopAtWall,
    snapBack: !!hb.SnapBack,
    wideAngle: Number(hb.WideAngle) || 0,
    lagBehindTime: Number(hb.LagBehindTime) || 0,
    preActionsSound,
    actionFxSound,
    hitFxSound,
    afterImage
  };
  total++;
}

const conteudo =
  '// GERADO AUTOMATICAMENTE por tools/export_skills_dash.cjs - NAO EDITE A MAO\n' +
  '// Campos canônicos de investida do DashAction (Data/Skill, PMDO):\n' +
  '// stopAtHit  = a investida PARA no primeiro personagem na reta (quem esta antes dele no caminho toma dano)\n' +
  '// stopAtWall = a investida PARA antes de parede/terreno bloqueado\n' +
  '// snapBack   = o personagem retorna ao tile de origem (nenhum DashAction Released usa)\n' +
  '// wideAngle  = LineCoverage: 0=Front (reta), 1=FrontAndCorners, 2=Wide (reta + 1 SQM de cada lado)\n' +
  '// lagBehindTime = atraso em ticks da hitbox em relação ao corpo\n' +
  '// preActionsSound = Sound tocado no INÍCIO da investida (ex.: Quick Attack = DUN_Move_Start)\n' +
  '// actionFxSound   = Sound no hit (ex.: Tackle = DUN_Tackle) · hitFxSound = Sound por alvo atingido\n' +
  '// afterImage      = AfterImageEmitter: {alpha, animTime, burstTime, alphaSpeed} (vultos no rush; null se ausente)\n' +
  'window.SKILLS_DASH = ' + JSON.stringify(dados) + ';\n';

fs.writeFileSync(OUT, conteudo, 'utf8');
console.log('OK: ' + total + ' DashActions Released exportados para ' + OUT);
const amostra = [98, 245, 33, 17]; // Quick Attack, Extreme Speed, Tackle, Wing Attack
for (const id of amostra) {
  const d = dados[id];
  if (d) console.log('#' + id, d.nome, '| Range', d.range, '| StopAtHit', d.stopAtHit, '| StopAtWall', d.stopAtWall, '| WideAngle', d.wideAngle, '| LagBehind', d.lagBehindTime, '| Pre', d.preActionsSound || '-', '| ActionFX', d.actionFxSound || '-', '| AfterImage', JSON.stringify(d.afterImage));
}
