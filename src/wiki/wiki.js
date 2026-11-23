/* Wiki de Pokémon do POMD Idle - leitura estática dos dados do projeto. */
(() => {
  'use strict';

  const els = {
    busca: document.getElementById('busca'),
    filtroTipo: document.getElementById('filtro-tipo'),
    filtroZona: document.getElementById('filtro-zona'),
    contagem: document.getElementById('contagem'),
    lista: document.getElementById('lista'),
    detalhe: document.getElementById('detalhe'),
    aparicoes: document.getElementById('aparicoes'),
  };

  const state = {
    monsters: [],
    byKey: new Map(),
    skills: {},
    zones: [],
    appearancesBySpecies: new Map(),
    selectedKey: null,
  };

  const CAT = { 0: 'Nenhum', 1: 'Físico', 2: 'Especial', 3: 'Status' };
  const TARGET = {
    0: 'Nenhum', 1: 'Usuário', 2: 'Aliado próximo', 3: 'Aliado', 4: 'Inimigo',
    5: 'Todos exceto usuário', 6: 'Todos', 7: 'Chão', 8: 'Item',
  };

  function norm(s) {
    return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  }

  function esc(s) {
    return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function titleCase(s) {
    return String(s || '').replace(/_/g, ' ').replace(/\b\w/g, m => m.toUpperCase());
  }

  async function loadJson(path) {
    const res = await fetch(path, { cache: 'no-store' });
    if (!res.ok) throw new Error(`Falha ao carregar ${path}: ${res.status}`);
    return res.json();
  }

  function buildAppearances(zoneData) {
    const map = new Map();
    for (const zona of (zoneData.zonas || [])) {
      for (const e of (zona.equipe || [])) {
        const key = norm(e.especie || e.nome);
        if (!key) continue;
        if (!map.has(key)) map.set(key, []);
        map.get(key).push({
          zonaId: zona.id,
          zonaNome: zona.nome || zona.id,
          nivelPMDO: zona.nivelPMDO,
          alcanceMin: e.alcanceMin,
          alcanceMax: e.alcanceMax,
          lvlMin: e.nivelMin,
          lvlMax: e.nivelMax,
          rate: e.rate,
          tatica: e.tatica,
        });
      }
    }
    for (const arr of map.values()) {
      arr.sort((a, b) => (a.nivelPMDO ?? 9999) - (b.nivelPMDO ?? 9999) || String(a.zonaNome).localeCompare(String(b.zonaNome)));
    }
    return map;
  }

  function buildMonsters(monsterData) {
    const intrinsics = window.GEN1_SPECIES_INTRINSICS || {};
    const list = Object.entries(monsterData).map(([key, m]) => {
      const nkey = norm(key);
      const intr = intrinsics[nkey] || intrinsics[norm(m.speciesFile)] || null;
      const types = [m.element1, m.element2].filter(Boolean);
      const appearances = state.appearancesBySpecies.get(nkey) || [];
      return {
        key: nkey,
        rawKey: key,
        id: m.id,
        nome: m.nome || titleCase(key),
        types,
        stats: {
          hp: m.baseHP, atk: m.baseAtk, def: m.baseDef,
          spAtk: m.baseMAtk, spDef: m.baseMDef, speed: m.baseSpeed,
        },
        expTable: m.expTable || '-',
        expYield: m.expYield ?? '-',
        levelSkills: Array.isArray(m.levelSkills) ? m.levelSkills : [],
        intrinsics: intr ? [intr.i1, intr.i2, intr.i3].filter(Boolean) : [],
        appearances,
      };
    });
    list.sort((a, b) => (a.id ?? 99999) - (b.id ?? 99999) || a.nome.localeCompare(b.nome));
    return list;
  }

  function populateFilters() {
    const types = new Set();
    const zones = new Map();
    for (const m of state.monsters) {
      m.types.forEach(t => types.add(t));
      for (const a of m.appearances) zones.set(a.zonaId, a.zonaNome);
    }
    for (const t of [...types].sort()) {
      const opt = document.createElement('option');
      opt.value = t;
      opt.textContent = titleCase(t);
      els.filtroTipo.appendChild(opt);
    }
    for (const [id, nome] of [...zones.entries()].sort((a, b) => a[1].localeCompare(b[1]))) {
      const opt = document.createElement('option');
      opt.value = id;
      opt.textContent = nome;
      els.filtroZona.appendChild(opt);
    }
  }

  function getFiltered() {
    const q = norm(els.busca.value);
    const tipo = els.filtroTipo.value;
    const zona = els.filtroZona.value;
    return state.monsters.filter(m => {
      if (tipo && !m.types.includes(tipo)) return false;
      if (zona && !m.appearances.some(a => a.zonaId === zona)) return false;
      if (!q) return true;
      const hay = [m.nome, m.id, ...m.types, m.expTable, ...m.intrinsics, ...m.levelSkills.map(s => s.skill)].join(' ').toLowerCase();
      return norm(hay).includes(q);
    });
  }

  function renderList() {
    const items = getFiltered();
    els.contagem.textContent = `${items.length} Pokémon`;
    els.lista.innerHTML = '';
    const frag = document.createDocumentFragment();
    for (const m of items) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'poke-item' + (m.key === state.selectedKey ? ' active' : '');
      btn.dataset.key = m.key;
      btn.innerHTML = `
        <span class="poke-id">#${String(m.id ?? '?').padStart(3, '0')}</span>
        <span class="poke-name">${esc(m.nome)}</span>
        <span class="poke-types">${m.types.map(t => `<span class="type-chip type-${esc(t)}">${esc(titleCase(t))}</span>`).join('')}</span>
      `;
      btn.addEventListener('click', () => selectMonster(m.key));
      frag.appendChild(btn);
    }
    els.lista.appendChild(frag);
    if (!state.selectedKey && items.length) selectMonster(items[0].key);
    else if (state.selectedKey && !items.some(m => m.key === state.selectedKey)) {
      state.selectedKey = null;
      els.detalhe.innerHTML = '<div class="detail-empty">Nenhum Pokémon no filtro atual.</div>';
      els.aparicoes.innerHTML = '<div class="detail-empty">Nenhum Pokémon no filtro atual.</div>';
    }
  }

  function skillRow(ls) {
    const id = ls.id ?? null;
    const byId = id != null ? state.skills[String(id)] : null;
    const byName = !byId ? Object.values(state.skills).find(s => s.internalName === ls.skill) : null;
    const s = byId || byName;
    const name = s ? (s.nomePt || s.nome || titleCase(ls.skill)) : titleCase(ls.skill);
    const type = s?.element || '-';
    const cat = s ? (CAT[s.category] || s.category) : '-';
    const power = s?.basePower ?? '-';
    const acc = s?.hitRate ?? '-';
    const pp = s?.charges ?? '-';
    const range = s?.range ?? '-';
    const desc = s ? (s.descPt || s.desc || '') : 'Dados do golpe não encontrados no skill_stats_auto.json.';
    return `<tr>
      <td class="num">${esc(ls.level)}</td>
      <td><div class="move-name">${esc(name)}</div><div class="move-sub">${esc(titleCase(ls.skill))}${id != null ? ` · #${id}` : ''}</div></td>
      <td>${type !== '-' ? `<span class="type-chip type-${esc(type)}">${esc(titleCase(type))}</span>` : '-'}</td>
      <td>${esc(cat)}</td>
      <td class="num">${esc(power)}</td>
      <td class="num">${esc(acc)}</td>
      <td class="num">${esc(pp)}</td>
      <td class="num">${esc(range)}</td>
      <td class="desc-cell">${esc(desc)}</td>
    </tr>`;
  }

  function renderDetail(m) {
    const stats = m.stats;
    const total = [stats.hp, stats.atk, stats.def, stats.spAtk, stats.spDef, stats.speed].reduce((a, b) => a + (Number(b) || 0), 0);
    const iq = m.intrinsics.length
      ? `<div class="iq-list">${m.intrinsics.map(i => `<span class="chip">${esc(titleCase(i))}</span>`).join('')}</div>`
      : `<div class="muted">Sem dados de intrínsecas neste conjunto.</div>`;

    const skillRows = m.levelSkills.length
      ? m.levelSkills.map(skillRow).join('')
      : '<tr><td colspan="9" class="muted">Sem golpes de nível neste dataset.</td></tr>';

    els.detalhe.innerHTML = `
      <div class="detail-header">
        <div>
          <div class="detail-id">#${String(m.id ?? '?').padStart(3, '0')}</div>
          <h2>${esc(m.nome)}</h2>
          <div class="type-row">${m.types.map(t => `<span class="type-chip type-${esc(t)}">${esc(titleCase(t))}</span>`).join('') || '<span class="muted">Sem tipo</span>'}</div>
        </div>
        <div class="detail-meta">
          <div><span class="meta-label">Tabela EXP</span><span class="meta-value">${esc(titleCase(m.expTable))}</span></div>
          <div><span class="meta-label">EXP Yield</span><span class="meta-value">${esc(m.expYield)}</span></div>
          <div><span class="meta-label">Total Base</span><span class="meta-value">${total}</span></div>
        </div>
      </div>

      <div class="cards">
        <div class="card">
          <h3>Status base</h3>
          <table class="stat-table">
            <tbody>
              ${statRow('HP', stats.hp)}${statRow('Ataque', stats.atk)}${statRow('Defesa', stats.def)}
              ${statRow('At. Esp.', stats.spAtk)}${statRow('Def. Esp.', stats.spDef)}${statRow('Velocidade', stats.speed)}
            </tbody>
          </table>
        </div>
        <div class="card">
          <h3>Grupo de QI / Intrínsecas</h3>
          <p class="muted small">O projeto não possui um registro explícito de "Grupo de QI" do PMDO neste dataset. Abaixo estão as intrínsecas disponíveis em <code>gen1_species_intrinsics.js</code>.</p>
          ${iq}
        </div>
      </div>

      <div class="card">
        <h3>Golpes por nível</h3>
        <div class="table-wrap">
          <table class="moves-table">
            <thead>
              <tr><th>Nv.</th><th>Golpe</th><th>Tipo</th><th>Cat.</th><th>Poder</th><th>Acc</th><th>PP</th><th>Alc.</th><th>Descrição</th></tr>
            </thead>
            <tbody>${skillRows}</tbody>
          </table>
        </div>
      </div>
    `;
  }

  function statRow(label, value) {
    const v = Number(value) || 0;
    const pct = Math.max(0, Math.min(100, (v / 180) * 100));
    return `<tr>
      <th>${label}</th>
      <td class="num">${v}</td>
      <td><div class="bar"><div class="bar-fill" style="width:${pct}%"></div></div></td>
    </tr>`;
  }

  function renderAppearances(m) {
    if (!m.appearances.length) {
      els.aparicoes.innerHTML = `
        <div class="detail-header"><div><div class="detail-id">#${String(m.id ?? '?').padStart(3, '0')}</div><h2>${esc(m.nome)}</h2></div></div>
        <div class="muted">Nenhuma aparição encontrada em <code>data/zone_spawns.json</code> para esta espécie.</div>
      `;
      return;
    }
    const rows = m.appearances.map(a => `<tr>
      <td><div class="move-name">${esc(a.zonaNome)}</div><div class="move-sub">${esc(a.zonaId)}</div></td>
      <td class="num">${esc(a.nivelPMDO ?? '-')}</td>
      <td class="num">${esc(a.alcanceMin)}-${esc(a.alcanceMax)}</td>
      <td class="num">${esc(a.lvlMin)}-${esc(a.lvlMax)}</td>
      <td class="num">${esc(a.rate)}</td>
      <td>${esc(a.tatica || '-')}</td>
    </tr>`).join('');
    els.aparicoes.innerHTML = `
      <div class="detail-header"><div><div class="detail-id">#${String(m.id ?? '?').padStart(3, '0')}</div><h2>${esc(m.nome)}</h2></div></div>
      <div class="card">
        <h3>Onde pode aparecer</h3>
        <p class="muted small">Fonte: <code>data/zone_spawns.json</code>. "Andar PMDO" é o nível da zona no dataset; "Alcance" é o intervalo de andares dentro da zona.</p>
        <div class="table-wrap">
          <table class="moves-table">
            <thead><tr><th>Zona</th><th>Andar PMDO</th><th>Alcance</th><th>Nível</th><th>Rate</th><th>Tática</th></tr></thead>
            <tbody>${rows}</tbody>
          </table>
        </div>
      </div>
    `;
  }

  function selectMonster(key) {
    const m = state.byKey.get(key);
    if (!m) return;
    state.selectedKey = key;
    document.querySelectorAll('.poke-item.active').forEach(el => el.classList.remove('active'));
    const active = document.querySelector(`.poke-item[data-key="${CSS.escape(key)}"]`);
    if (active) active.classList.add('active');
    renderDetail(m);
    renderAppearances(m);
  }

  function bindTabs() {
    document.querySelectorAll('.tab').forEach(tab => {
      tab.addEventListener('click', () => {
        document.querySelectorAll('.tab').forEach(t => { t.classList.remove('active'); t.setAttribute('aria-selected', 'false'); });
        document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
        tab.classList.add('active');
        tab.setAttribute('aria-selected', 'true');
        const id = tab.dataset.tab;
        document.getElementById(`tab-${id}`)?.classList.add('active');
      });
    });
  }

  async function init() {
    bindTabs();
    els.contagem.textContent = 'Carregando dados...';
    try {
      const [monsters, skills, zones] = await Promise.all([
        loadJson('data/monster_gen1_auto.json'),
        loadJson('data/skill_stats_auto.json'),
        loadJson('data/zone_spawns.json'),
      ]);
      state.skills = skills || {};
      state.zones = zones.zonas || [];
      state.appearancesBySpecies = buildAppearances(zones);
      state.monsters = buildMonsters(monsters);
      state.byKey = new Map(state.monsters.map(m => [m.key, m]));
      populateFilters();
      els.busca.addEventListener('input', renderList);
      els.filtroTipo.addEventListener('change', renderList);
      els.filtroZona.addEventListener('change', renderList);
      renderList();
    } catch (err) {
      console.error(err);
      els.contagem.textContent = 'Erro ao carregar dados.';
      els.detalhe.innerHTML = `<div class="detail-empty">Erro ao carregar a wiki: ${esc(err.message)}</div>`;
    }
  }

  init();
})();
