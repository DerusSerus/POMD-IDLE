// Auditoria de VFX de skills (canônico PMDO) — gera data/auditoria_fx.json
// Para cada skill Released classifica o arquétipo de construção da animação
// (projetil viajando, reticle reto, coluna do céu, dash do ator, self/foco, área/onda),
// lista todos os AnimIndex referenciados e valida a existência dos sprites no projeto.
// Uso: node tools/export_auditoria_fx.cjs
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const DIR_PMDO = 'C:/Users/Derus/Documents/Codex/2026-10-09/vam/outputs/PMD-Idle-Workspace/PMDOSetup/PMDO/Data/Skill';
const PARTICLE_DIR = path.join(ROOT, 'assets/particle');
const BEAMS_FILE = path.join(ROOT, 'data/beams.json');
const MANIFEST_FILE = path.join(ROOT, 'assets/particle/particles-manifest.js');
const DEST = path.join(ROOT, 'data/auditoria_fx.json');
const RELATORIO = path.join(ROOT, 'docs/RELATORIO-SKILL-VFX-2026-11-13.md');

const T = (n) => (n && n.$type ? n.$type.split(',')[0].split('.').pop() : null);

// Colunas do céu de Beam (ColumnAnim) — mapeamento AnimIndex -> chave em beams.json
const beams = fs.existsSync(BEAMS_FILE) ? JSON.parse(fs.readFileSync(BEAMS_FILE, 'utf8')) : {};
const beamKeys = new Set(Object.keys(beams));
// AnimIndex dos TileEmitters ColumnAnim cujas colunas são desenhadas como beam
const COLUMN_BEAMS = new Set(['Lightning_RSE', 'Lightning', 'Beam', 'Beam_2', 'Beam_Pink', 'Column_Black', 'Column_Blue', 'Column_Brown', 'Column_Green', 'Column_Pink', 'Column_Purple', 'Column_Red', 'Column_Tan', 'Column_White', 'Column_Yellow']);

// Sprites no disco
const spritesNoDisco = new Set(
  fs.readdirSync(PARTICLE_DIR).filter(f => f.toLowerCase().endsWith('.png')).map(f => f.replace(/\.png$/i, ''))
);

// Manifest (para saber se a sprite tem recorte configurado)
let manifestKeys = new Set();
try {
  const txt = fs.readFileSync(MANIFEST_FILE, 'utf8');
  const m = txt.match(/window\.PARTICLES_MANIFEST\s*=\s*(\{[\s\S]*?\});/);
  if (m) manifestKeys = new Set(Object.keys(JSON.parse(m[1])));
} catch (e) { /* manifest ausente — os vereditos de manifesto ficam como aviso */ }

// Coleta todos os AnimIndex de um nó (deep walk) marcando o contexto
function coletarAnims(node, secao, saida) {
  if (!node) return;
  if (Array.isArray(node)) { for (const x of node) coletarAnims(x, secao, saida); return; }
  if (typeof node !== 'object') return;
  const t = node.$type;
  if (typeof t === 'string' && t.includes('Emitter') || (t && t.includes('Anim'))) {
    // Não registra emissores, só Pls; a lógica de Anims abaixo cobre
  }
  // Anim estático / ParticleAnim no 'Anim' deste nó
  if (node.Anim && typeof node.Anim === 'object') {
    if (node.Anim.AnimIndex) {
      saida.push({ secao, animIndex: node.Anim.AnimIndex, kind: T(node) || 'Anim' });
    } else if (node.Anim.Anim) {
      // StaticAnim / ParticleAnim têm Anim.AnimIndex aninhado
      const idx = node.Anim.Anim.AnimIndex;
      if (idx) saida.push({ secao, animIndex: idx, kind: T(node) || T(node.Anim) || 'Anim' });
    }
  }
  if (Array.isArray(node.Anims)) {
    for (const a of node.Anims) {
      const idx = a && a.Anim && a.Anim.AnimIndex;
      const tipo = T(a) || 'ParticleAnim';
      if (idx) saida.push({ secao, animIndex: idx, kind: tipo });
    }
  }
  if (typeof t === 'string' && t.includes('ColumnAnim') && node.Anim && node.Anim.AnimIndex) {
    saida.push({ secao: secao + ':column', animIndex: node.Anim.AnimIndex, kind: 'ColumnAnim' });
  }
  for (const k of Object.keys(node)) coletarAnims(node[k], secao, saida);
}

// Classifica o arquétipo canônico pela ação do HitboxAction
function classificarAcao(hb) {
  const tipo = T(hb);
  switch (tipo) {
    case 'AttackAction': return 'MELEE';
    case 'ProjectileAction': return 'PROJETIL';
    case 'DashAction': return 'DASH';
    case 'SelfAction': return 'SELF';
    case 'AreaAction': return 'AREA';
    case 'ThrowAction': return 'CEU_OU_ARREMESSO';
    case 'OffsetAction': return 'OFFSET';
    case 'WaveMotionAction': return 'ONDA';
    default: return tipo || 'DESCONHECIDO';
  }
}

const skills = [];
for (const f of fs.readdirSync(DIR_PMDO)) {
  if (!f.endsWith('.json') || f === 'index.idx') continue;
  let j; try { j = JSON.parse(fs.readFileSync(path.join(DIR_PMDO, f), 'utf8').replace(/^\uFEFF/, '')); } catch (e) { continue; }
  const o = j.Object; if (!o.Released) continue;
  const hb = o.HitboxAction || {};
  const d = o.Data || {};
  const arq = classificarAcao(hb);

  const anims = [];
  coletarAnims(hb, 'hitbox', anims);
  coletarAnims(d.PreActions, 'preActions', anims);
  coletarAnims(d.BeforeActions, 'beforeActions', anims);
  coletarAnims(d.OnActions, 'onActions', anims);
  coletarAnims(d.BeforeHits, 'beforeHits', anims);
  coletarAnims(d.OnHits, 'onHits', anims);
  coletarAnims(d.BeforeExplosions, 'beforeExplosions', anims);
  coletarAnims(d.AfterActions, 'afterActions', anims);
  coletarAnims(d.ElementEffects, 'elementEffects', anims);
  coletarAnims(d.HitFX, 'hitFx', anims);
  coletarAnims(hb.TileEmitter, 'tileEmitter', anims);
  coletarAnims(d.IntroFX, 'introFx', anims);

  // Identifica caracteristicas deterministicas do canonico
  const features = [];
  const ehProcess = hb.CharAnimData && hb.CharAnimData.$type && hb.CharAnimData.$type.includes('CharAnimProcess');
  const actionProcess = ehProcess ? String(hb.CharAnimData.Process ?? 'Process') : null;
  const streamTipo = T(hb.StreamEmitter);
  if (streamTipo === 'StreamEmitter') features.push('RETA_CONTINUA');
  if (streamTipo === 'EmptyShootingEmitter') features.push('DISPARO_UNICO');
  const animEstatico = hb.Anim && hb.Anim.AnimIndex ? hb.Anim.AnimIndex : null;
  if (animEstatico) features.push('COM_SPRITE (' + animEstatico + ')');
  const afterImage = hb.Emitter && T(hb.Emitter) === 'AfterImageEmitter';
  if (afterImage) features.push('RASTRO_DASH');
  // ColumnAnim no TileEmitter = coluna que desce do ceu
  const temColuna = JSON.stringify(hb.TileEmitter || {}).includes('ColumnAnim');
  if (temColuna) features.push('CEU_COLUMN');
  // ThrowAction com Range>0 e sem Stream costuma ser colunares (ex.: Thunder) via TileEmitter
  if (arq === 'CEU_OU_ARREMESSO' && !animEstatico && temColuna) features.push('CEU');
  const rays = hb.Rays;
  if (typeof rays === 'number' && rays > 0) features.push('RAIOS x' + rays);
  const burst = hb.BurstTiles;
  if (typeof burst === 'number' && burst > 0) features.push('BURST_AREA');

  // Verifica sprite de cada AnimIndex no disco
  const porAnimIndex = new Map();
  for (const a of anims) {
    if (!porAnimIndex.has(a.animIndex)) porAnimIndex.set(a.animIndex, []);
    porAnimIndex.get(a.animIndex).push(a.secao);
  }
  const sprites = [];
  for (const [idx, secoes] of porAnimIndex) {
    const noDisco = spritesNoDisco.has(idx);
    const noManifest = manifestKeys.has(idx);
    const eBeam = beamKeys.has(idx) && COLUMN_BEAMS.has(idx);
    sprites.push({ animIndex: idx, secoes, noDisco, noManifest, eBeam });
  }
  const spritesFaltando = sprites.filter(s => !s.noDisco && !s.eBeam).map(s => s.animIndex);
  const spritesSemManifest = sprites.filter(s => s.noDisco && !s.noManifest && !s.eBeam).map(s => s.animIndex);

  // Veredito automatico (so pendencias; o restante nao tem etiqueta)
  let veredito = '';
  if (spritesFaltando.length > 0) veredito = 'FALTA_SPRITE';
  else if (spritesSemManifest.length > 0) veredito = 'SPRITE_SEM_MANIFEST';
  else if (ehProcess) veredito = 'REQ_CHK — CharAnimProcess (Process=' + (actionProcess || '?') + '): pose de processo (Fly/Spin/Drop) sem ActionType, sem suporte no motor';
  const pose = ehProcess ? null : ((hb.CharAnimData && hb.CharAnimData.ActionType) ?? (hb.CharAnim != null ? hb.CharAnim : null));

  skills.push({
    id: o.IndexNum,
    nome: o.Name.DefaultText,
    internalName: f.replace(/\.json$/, ''),
    arquetipo: arq,
    tipoAcao: T(hb),
    range: hb.Range ?? null,
    hitArea: hb.HitArea ?? null,
    alignment: hb.TargetAlignments ?? null,
    pose,
    actionProcess,
    calls: { preActions: (d.PreActions || []).length, onHits: (d.OnHits || []).length, afterActions: (d.AfterActions || []).length },
    features,
    sprites,
    spritesFaltando,
    spritesSemManifest,
    veredito
  });
}

function enemFireEmpty(anims) {
  return anims.length === 0;
}

skills.sort((a, b) => a.id - b.id);

// Grava o JSON completo
fs.writeFileSync(DEST, JSON.stringify({ geradoEm: new Date().toISOString(), total: skills.length, skills }, null, 2), 'utf8');

// ===== Relatorio markdown =====
const total = skills.length;
const ok = skills.filter(s => !s.veredito).length;
const reqChK = skills.filter(s => s.veredito && s.veredito.startsWith('REQ_CHK'));
const proc = skills.filter(s => s.veredito === 'SPRITE_SEM_MANIFEST');
const faltam = skills.filter(s => s.veredito === 'FALTA_SPRITE');
const semSpriteSkills = skills.filter(s => s.sprites.length === 0);
const porArq = {};
for (const s of skills) porArq[s.arquetipo] = (porArq[s.arquetipo] || 0) + 1;
const comSprite = skills.filter(s => s.sprites.length > 0).length;
const semSprite = total - comSprite;
const comStream = skills.filter(s => s.features.some(f => f.startsWith('RETA'))).length;
const comDisparo = skills.filter(s => s.features.some(f => f.startsWith('DISPARO'))).length;
const comCeu = skills.filter(s => s.features.includes('CEU_COLUMN') || s.features.includes('CEU')).length;
const comDash = skills.filter(s => s.features.includes('RASTRO_DASH')).length;
const comSpriteHitbox = skills.filter(s => s.features.some(f => f.startsWith('COM_SPRITE'))).length;

let md = '';
md += '# Relatório — Auditoria de VFX das Skills POMD IDLE x PMDO\n\n';
md += 'Gerado em 2026-11-13 por tools/export_auditoria_fx.cjs. Fonte canônica: Data/Skill/*.json (PMDO 0.8.12).\n\n';
md += '## Resumo\n\n';
md += '- Skills Released auditadas: ' + total + '\n';
md += '- Pendências detectáveis pelo teste: ' + reqChK.length + ' REQ_CHK (seção A). Demais ' + ok + ' skills sem etiqueta\n';
md += '- Skills SEM AnimIndex próprio (VFX depende só de pose/som — canônico é vazio mesmo): ' + semSpriteSkills.length + '\n';
md += '- FALTA_SPRITE (AnimIndex canônico ausente no disco): ' + faltam.length + '\n';
md += '- SPRITE_SEM_MANIFEST (PNG existe, mas fora do particles-manifest): ' + proc.length + '\n';
md += '- REQ_CHK (precisam da sua confirmação visual — pose de processo Fly/Spin/Drop sem suporte no motor): ' + reqChK.length + '\n\n';
md += '## Distribuição por arquétipo (ação do HitboxAction canônico)\n\n';
md += '| Arquétipo | Skills |\n|---|---|\n';
for (const [arq, n] of Object.entries(porArq).sort((a, b) => b[1] - a[1])) md += '| ' + arq + ' | ' + n + ' |\n';
md += '\n## Arquétipos de construção da animação\n\n';
md += '- PROJETIL (ProjectileAction): a partícula viaja do usuário ao alvo — jato/RETA contínua = ' + comStream + ' skills; disparo único/canhão = ' + comDisparo + '\n';
md += '- CEU/COLUMN (ThrowAction + TileEmitter ColumnAnim ou Beam): a coluna desce do céu sobre o(s) tile(s) alvo = ' + comCeu + ' skills\n';
md += '- DASH (DashAction): o ator atravessa para o alvo, deixando rastro = ' + comDash + ' com AfterImageEmitter\n';
md += '- COM_SPRITE (Anim animado preso à hitbox): ' + comSpriteHitbox + ' skills têm um sprite próprio que viaja/acompanha a hitbox (ex.: projéteis, arremessos em arco, feixe, investida do DASH)\n';
md += '- MELEE (AttackAction): ataque direto no adjacente\n';
md += '- SELF (SelfAction): efeito no próprio usuário\n';
md += '- AREA (AreaAction): emitter de área/sprinkle (derrama no raio do alvo)\n';
md += '- ONDA (WaveMotionAction): onda expandida\n\n';
md += '## SKILLS QUE PRECISAM DA SUA CHECAGEM (confirmação visual)\n\n';
md += 'Os itens abaixo não podem ser provados pelo teste automático — precisam da sua confirmação na tela (jogo + DevTool > SKILL):\n\n';
md += '### A. Pose de processo (CharAnimProcess) — sem ActionType, sem suporte no motor (' + reqChK.length + ')\n\n';
md += 'Essas skills canônicas usam uma pose de **processo** (Fly/Spin/Drop no assembly PMDC — o mapeamento exato do enum ProcessType não está na fonte aberta, então registramos o número serializado `Process`). O motor não tem suporte a poses de processo — hoje caem no fallback Attack. Confirmar visualmente:\n\n';
md += '| ID | Nome | Process (serializado no dump) |\n|---|---|---|\n';
for (const s of reqChK) md += '| ' + s.id + ' | ' + s.nome + ' | ' + (s.actionProcess || '?') + ' |\n';
md += '\n### B. Skills sem AnimIndex (pose/som apenas — confirmar se bate com o PMDO) (' + semSpriteSkills.length + ')\n\n';
md += 'Canônico genuinamente não tem AnimIndex nessas (ataque seco de contato, Self/pose, clima). Confirme que o MOTOR mostra a pose+som iguais ao PMDO:\n\n';
md += '| ID | Nome | Arquétipo | Pose |\n|---|---|---|---|\n';
for (const s of semSpriteSkills) md += '| ' + s.id + ' | ' + s.nome + ' | ' + s.arquetipo + ' | ' + (s.pose ?? '—') + ' |\n';
md += '\n### C. Skills com coluna do céu (beam Descend) — confirmar a descida do raio (2)\n\n';
const colunas = skills.filter(s => s.features.includes('CEU_COLUMN'));
md += '| ID | Nome | Beam canônico |\n|---|---|---|\n';
for (const s of colunas) md += '| ' + s.id + ' | ' + s.nome + ' | ' + s.sprites.map(x => x.animIndex).join(', ') + ' |\n';
md += '\n## Skills com FALTA_SPRITE (AnimIndex canônico inexistente no projeto)\n\n';
if (faltam.length === 0) {
  md += 'Nenhuma.\n\n';
} else {
  md += '| ID | Nome | Arquétipo | AnimIndex ausente(s) |\n|---|---|---|---|\n';
  for (const s of faltam) md += '| ' + s.id + ' | ' + s.nome + ' | ' + s.arquetipo + ' | ' + s.spritesFaltando.join(', ') + ' |\n';
  md += '\n';
}
md += '## Skills com SPRITE_SEM_MANIFEST (PNG ok, recorte não configurado)\n\n';
if (proc.length === 0) {
  md += 'Nenhuma.\n\n';
} else {
  md += '| ID | Nome | AnimIndex sem manifesto |\n|---|---|---|\n';
  for (const s of proc) md += '| ' + s.id + ' | ' + s.nome + ' | ' + s.spritesSemManifest.join(', ') + ' |\n';
  md += '\n';
}
md += '## Tabela completa (todas as ' + total + ' skills)\n\n';
md += '| ID | Nome | Arquétipo | Pose | Features | Sprites (seção: índice) | Veredito |\n';
md += '|---|---|---|---|---|---|---|\n';
for (const s of skills) {
  const sp = s.sprites.map(x => x.animIndex + (x.eBeam ? ' [beam]' : '') + (x.noDisco ? '' : ' [FALTA]')).join('; ') || '—';
  const feats = s.features.join(', ') || '—';
  md += '| ' + s.id + ' | ' + s.nome + ' | ' + s.arquetipo + ' | ' + (s.pose ?? '—') + ' | ' + feats + ' | ' + sp + ' | ' + (s.veredito || '—') + ' |\n';
}
md += '\n## Como checar manualmente\n\n';
md += '1. Abra a ROM PMDO (ou o dump) no AnimData: cada AnimIndex acima é o sprite exato.\n';
md += '2. No jogo, dispare a skill (DevTool > SKILL, selecione e aperte "Executar") e compare com a animação do PMDO.\n';
md += '3. Para as skills sem pendência mas com dúvida visual, procure o arquétipo na tabela e confirme o comportamento (CEU, RETA, DISPARO, DASH).\n';

fs.mkdirSync(path.join(ROOT, 'docs'), { recursive: true });
fs.writeFileSync(RELATORIO, md, 'utf8');
console.log('auditoria_fx.json:', DEST);
console.log('relatorio:', RELATORIO);
console.log('FALTA_SPRITE:', faltam.length, '| SEM_MANIFEST:', proc.length, '| REQ_CHK:', reqChK.length, '| sem etiqueta:', ok, '| total:', total);
