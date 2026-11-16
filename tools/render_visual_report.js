// Renderiza audit_visual.json em um relatório markdown skill-por-skill.
// Uso: node tools/render_visual_report.js
const fs = require('fs');
const linhas = JSON.parse(fs.readFileSync('data/audit_visual.json', 'utf8'));

const count = { ok: 0, parcial: 0, faltando: 0, nada: 0, 'sem-dump': 0 };
for (const l of linhas) count[l.status]++;

const md = [];
md.push('# Auditoria Visual — Skills POMD Idle vs PMDO (2026-11-12)');
md.push('');
md.push('Comparação camada-a-camada entre o dump do PMDO (`PMDOSetup\\PMDO\\Data\\Skill\\*.json`) e o que nosso motor consegue disparar hoje (`data/skills_emitter_fx.json` + `data/beams.json` + `data/skill_area_fx.json`).');
md.push('');
md.push('## Resumo');
md.push('');
md.push('| Status | Qtd | Significado |');
md.push('|---|---|---|');
md.push('| **ok** | ' + count.ok + ' | todas as camadas do ROM cobertas pelo nosso motor |');
md.push('| **parcial** | ' + count.parcial + ' | temos algo, mas falta pelo menos uma camada do ROM |');
md.push('| **faltando** | ' + count.faltando + ' | ROM tem uma/mais VFX que nosso motor não dispara |');
md.push('| **nada** | ' + count.nada + ' | nem o ROM traz VFX, e nós também não |');
md.push('| - **sem-dump** | ' + count['sem-dump'] + ' | arquivo não encontrado (não deve ocorrer nos 643) |');
md.push('');
md.push(`**Total:** ${linhas.length} skills. Cobertura (ok+parcial+nada): ${count.ok + count.parcial + count.nada} | **Faltando algo:** ${count.parcial + count.faltando}`);
md.push('');
md.push('## Legenda de colunas');
md.push('');
md.push('| Coluna | Significado |');
md.push('|---|---|');
md.push('| `ROM` | quais animIndex o dump PMDO expõe por camada (`pre/ proj / expl / hit / tile`) |');
md.push('| `OURS` | o que nosso motor gera a partir do `skills_emitter_fx.json` |');
md.push('| `Cvg` | `ok` = ROM=OURS completamente |');
md.push('');
md.push('---');
md.push('');

const ordem = { faltando: 0, parcial: 1, ok: 2, nada: 3 };
const byStatus = (s) => linhas.filter(l => l.status === s);

const emit = (arr, cap) => {
 const limp = (arr || []).filter(Boolean);
 return limp.length ? limp.join(' | ') : '—';
};

// DETALHADO POR STATUS
for (const [grupo, titulo] of [['faltando', ' FALTANDO — ROM tem VFX, nosso motor não dispara'], ['parcial', ' PARCIAL — falta pelo menos uma camada'], ['ok', ' OK'], ['nada', ' NADA VFX em nenhum dos dois']]) {
 md.push('## ' + titulo + ' (' + byStatus(grupo).length + ')');
 md.push('');
 md.push('| ID | Nome | Cat | Hitbox | Range | ROM | OURS |');
 md.push('|---|---|---|---|---|---|---|');
 for (const l of byStatus(grupo)) {
 const c = Number(l.categoria) || 1;
 const rom = ['pre','proj','expl','hit','tile'].map(k => {
 const t = l.layers[k];
 return t.rom.length ? `${k}:${t.rom.join(',')}` : null;
 }).filter(Boolean).join(' ') || '—';
 const ours = ['pre','proj','expl','hit','tile'].map(k => {
 const t = l.layers[k];
 return t.ours.length ? `${k}:${t.ours.join(',')}` : null;
 }).filter(Boolean).join(' ') || '—';
 md.push(`| ${l.id} | ${l.nome} | ${c} | ${l.hb} | ${l.range} | ${rom} | ${ours} |`);
 }
 md.push('');
}

fs.writeFileSync('RELATORIO-VISUAL-SKILLS-2026-11-12.md', md.join('\n'));
console.log('Gerado:', 'RELATORIO-VISUAL-SKILLS-2026-11-12.md', '| linhas:', md.length);
