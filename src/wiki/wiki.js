/* Wiki do POMD Idle - Pokémon e Itens, leitura estática dos dados do projeto. */
(() => {
  'use strict';

  const els = {
    busca: document.getElementById('busca'),
    labelBusca: document.getElementById('label-busca'),
    labelFiltro1: document.getElementById('label-filtro1'),
    filtroTipo: document.getElementById('filtro-tipo'),
    filtroZona: document.getElementById('filtro-zona'),
    contagem: document.getElementById('contagem'),
    lista: document.getElementById('lista'),
    detalhe: document.getElementById('detalhe'),
    aparicoes: document.getElementById('aparicoes'),
  };

  const state = {
    lang: localStorage.getItem('wiki_lang') === 'pt' ? 'pt' : 'en',
    mode: 'pokemon',
    monsters: [],
    monstersByKey: new Map(),
    items: [],
    itemsById: new Map(),
    skills: {},
    zones: [],
    appearancesBySpecies: new Map(),
    itemAppearancesById: new Map(),
    selectedPokemonKey: null,
    selectedItemId: null,
    selectedMapId: null,
    selectedNpcId: null,
    selectedIqGroup: null,
    npcs: Array.isArray(window.NPCsWiki) ? window.NPCsWiki : [],
    maps: [],
    itemSpawnsZones: [],
    zoneFloorThemes: {},
  };

  const I18N = {
    en: {
      title: 'POMD Idle Wiki', sub: 'Project data: stats, moves, IQ group/intrinsics, and spawn locations.',
      back: 'Back to game', pokemon: 'Pokemon', items: 'Items', maps: 'Maps', iqMode: 'IQ', searchPokemon: 'Search Pokemon', searchItem: 'Search item', searchMap: 'Search map', searchIq: 'Search IQ group',
      npc: 'NPCs', searchNpc: 'Search NPC', phNpc: 'Name, role, dex...', countNpcs: n => n + ' NPCs', countIq: n => n + ' IQ groups',
      npcFunction: 'Role', npcRules: 'Canonical rules', npcSources: 'Sources', npcWhere: 'Where it appears',
      npcWhereNote: 'Source: <code>base_camp_2.rsground</code> and the city scene in the game.',
      selectNpc: 'Select an NPC from the list.', selectNpcWhere: 'Select an NPC to see where it appears.', noFilterNpc: 'No NPC in current filter.',
      phPokemon: 'Name, dex, type...', phItem: 'Name, id, category...', phMap: 'Name, id...', phIq: 'Group, skill, pokemon...', type: 'Type', category: 'Category', zone: 'Zone/Spawn', all: 'All',
      loading: 'Loading...', loadData: 'Loading data...', loadErr: 'Error loading data.', countPokemon: n => n + ' Pokemon', countItems: n => n + ' items', countMaps: n => n + ' maps',
      data: 'Data', where: 'Where it appears', selectPokemon: 'Select a Pokemon from the list.', selectItem: 'Select an item from the list.', selectMap: 'Select a map from the list.',
      selectPokemonWhere: 'Select a Pokemon to see spawn locations.', selectItemWhere: 'Select an item to see spawn locations.', selectMapWhere: 'Select a map to see items.', selectIq: 'Select an IQ group from the list.',
      noFilterPokemon: 'No Pokemon in current filter.', noFilterItem: 'No items in current filter.', noFilterMap: 'No maps in current filter.', noFilterIq: 'No IQ group in current filter.',
      iqPokemonInGroup: 'Pokemon in this group', iqEffectsByGroup: 'IQ skills by group', iqSeeTab: 'See full group details in the IQ tab.',
      mapPokemon: 'Pokemon', mapItems: 'Items', noPokemonInMap: 'No Pokemon spawns found for this map.', noItemsInMap: 'No item spawns found for this map.',
      mapPokemonNote: 'Source: <code>data/zone_spawns.json</code>. Species that can spawn in this zone.',
      mapItemsNote: 'Source: <code>data/item_spawns.json</code>. Items that can spawn in this zone.',
      previewMap: 'Map preview',
      baseStats: 'Base stats', iq: 'IQ Group / Intrinsics', iqGroupLabel: 'IQ Group', iqSkillsLabel: 'IQ Skills', iqNoGroup: 'No IQ group data for this species.', iqSource: 'Source: <code>Bulbapedia - IQ (Explorers of Time/Darkness/Sky)</code>. Groups and skills follow PMD EoS/T/D.',
      intrinsicsLabel: 'Intrinsics', noIntr: 'No intrinsic data in this set.', movesLevel: 'Moves by level', noMoves: 'No level-up moves in this dataset.', noMoveData: 'Move data not found in skill_stats_auto.json.',
      lv: 'Lv.', move: 'Move', cat: 'Cat.', power: 'Power', acc: 'Acc', pp: 'PP', range: 'Range', desc: 'Description',
      hp: 'HP', atk: 'Attack', def: 'Defense', spatk: 'Sp. Atk', spdef: 'Sp. Def', speed: 'Speed',
      expTable: 'EXP Table', expYield: 'EXP Yield', totalBase: 'Base Total', recruitRate: 'Recruit Rate', recruitRateNote: 'Base species rate (JoinRate). Final rate = (JoinRate + Boost) * (MaxHP*2 - HP) / MaxHP; recruit roll: rand(0-99) < final rate.',
      noPokemonSpawn: 'No spawn found in <code>data/zone_spawns.json</code> for this species.',
      noItemSpawn: 'No spawn found in <code>data/zone_spawns.json</code> for this item.',
      pokeSpawnNote: 'Source: <code>data/zone_spawns.json</code>. "PMDO Floor" is the zone level in the dataset; "Floor" is the floor interval inside the zone.',
      itemSpawnNote: 'Source: <code>data/zone_spawns.json</code> (itemSteps). "Chance" is estimated as category rate x (item rate / sum of item rates active in that floor range). "Category rates" shows category chance per floor range.',
      zoneCol: 'Zone', pmdoFloor: 'PMDO Floor', floorRange: 'Floor', level: 'Level', rate: 'Rate', tactic: 'Tactic',
      spawnCat: 'Spawn category', itemFloors: 'Item floors', itemRate: 'Item rate', chance: 'Chance/floor', qty: 'Qty', catRates: 'Category rates',
      description: 'Description', details: 'Details', price: 'Price', sprite: 'Sprite', noDesc: 'No description available.', noPrice: 'No price in dataset',
      catLabel: 'Category', none: 'None', physical: 'Physical', special: 'Special', status: 'Status',
      itemCats: { ammo:'Ammo', apricorn:'Apricorn', berry:'Berry', boost:'Boost', box:'Box', egg:'Egg', evo:'Evolution', food:'Food', gummi:'Gummi', held:'Held', herb:'Herb', key:'Key', loot:'Loot', machine:'Machine', medicine:'Medicine', orb:'Orb', seed:'Seed', tm:'TM', wand:'Wand', xcl:'Exclusive', empty:'Empty', lost:'Lost' }
    },
    pt: {
      title: 'Wiki POMD Idle', sub: 'Dados do projeto: status, golpes, grupo de QI/intrínsecas e locais de aparição.',
      back: 'Voltar ao jogo', pokemon: 'Pokémon', items: 'Itens', maps: 'Mapas', iqMode: 'QI', searchPokemon: 'Buscar Pokémon', searchItem: 'Buscar item', searchMap: 'Buscar mapa', searchIq: 'Buscar grupo de QI',
      npc: 'NPCs', searchNpc: 'Buscar NPC', phNpc: 'Nome, função, dex...', countNpcs: n => n + ' NPCs', countIq: n => n + ' grupos de QI',
      npcFunction: 'Função', npcRules: 'Regras canônicas', npcSources: 'Fontes', npcWhere: 'Onde aparece',
      npcWhereNote: 'Fonte: <code>base_camp_2.rsground</code> e a cena da cidade no jogo.',
      selectNpc: 'Selecione um NPC na lista.', selectNpcWhere: 'Selecione um NPC para ver onde aparece.', noFilterNpc: 'Nenhum NPC no filtro atual.',
      phPokemon: 'Nome, dex, tipo...', phItem: 'Nome, id, categoria...', phMap: 'Nome, id...', phIq: 'Grupo, habilidade, pokemon...', type: 'Tipo', category: 'Categoria', zone: 'Zona/Aparição', all: 'Todos',
      loading: 'Carregando...', loadData: 'Carregando dados...', loadErr: 'Erro ao carregar dados.', countPokemon: n => n + ' Pokémon', countItems: n => n + ' itens', countMaps: n => n + ' mapas',
      data: 'Dados', where: 'Onde pode aparecer', selectPokemon: 'Selecione um Pokémon na lista.', selectItem: 'Selecione um item na lista.', selectMap: 'Selecione um mapa na lista.',
      selectPokemonWhere: 'Selecione um Pokémon para ver locais de aparição.', selectItemWhere: 'Selecione um item para ver locais de aparição.', selectMapWhere: 'Selecione um mapa para ver itens.', selectIq: 'Selecione um grupo de QI na lista.',
      noFilterPokemon: 'Nenhum Pokémon no filtro atual.', noFilterItem: 'Nenhum item no filtro atual.', noFilterMap: 'Nenhum mapa no filtro atual.', noFilterIq: 'Nenhum grupo de QI no filtro atual.',
      iqPokemonInGroup: 'Pokémon neste grupo', iqEffectsByGroup: 'Habilidades de QI por grupo', iqSeeTab: 'Veja os detalhes completos do grupo na aba QI.',
      mapPokemon: 'Pokémon', mapItems: 'Itens', noPokemonInMap: 'Nenhum spawn de Pokémon encontrado para este mapa.', noItemsInMap: 'Nenhum spawn de item encontrado para este mapa.',
      mapPokemonNote: 'Fonte: <code>data/zone_spawns.json</code>. Espécies que podem aparecer nesta zona.',
      mapItemsNote: 'Fonte: <code>data/item_spawns.json</code>. Itens que podem aparecer nesta zona.',
      previewMap: 'Pr?via do mapa',
      baseStats: 'Status base', iq: 'Grupo de QI / Intrínsecas', iqGroupLabel: 'Grupo de QI', iqSkillsLabel: 'Habilidades de QI', iqNoGroup: 'Sem dados de grupo de QI para esta espécie.', iqSource: 'Fonte: <code>Bulbapedia - IQ (Explorers of Time/Darkness/Sky)</code>. Grupos e habilidades seguem PMD EoS/T/D.',
      intrinsicsLabel: 'Intrínsecas', noIntr: 'Sem dados de intrínsecas neste conjunto.', movesLevel: 'Golpes por nível', noMoves: 'Sem golpes de nível neste dataset.', noMoveData: 'Dados do golpe não encontrados no skill_stats_auto.json.',
      lv: 'Nv.', move: 'Golpe', cat: 'Cat.', power: 'Poder', acc: 'Acc', pp: 'PP', range: 'Alc.', desc: 'Descrição',
      hp: 'HP', atk: 'Ataque', def: 'Defesa', spatk: 'At. Esp.', spdef: 'Def. Esp.', speed: 'Velocidade',
      expTable: 'Tabela EXP', expYield: 'EXP Yield', totalBase: 'Total Base', recruitRate: 'Taxa de Recrutamento', recruitRateNote: 'Taxa base da espécie (JoinRate). Taxa final = (JoinRate + Boost) * (MaxHP*2 - HP) / MaxHP; rolagem: rand(0-99) < taxa final.',
      noPokemonSpawn: 'Nenhuma aparição encontrada em <code>data/zone_spawns.json</code> para esta espécie.',
      noItemSpawn: 'Nenhuma aparição encontrada em <code>data/zone_spawns.json</code> para este item.',
      pokeSpawnNote: 'Fonte: <code>data/zone_spawns.json</code>. "Andar PMDO" é o nível da zona no dataset; "Alcance" é o intervalo de andares dentro da zona.',
      itemSpawnNote: 'Fonte: <code>data/zone_spawns.json</code> (itemSteps). "Andares item" é o alcance do item na categoria; "Rate item" é o peso dentro da categoria; "Rates categoria" mostra chance da categoria por faixa de andares.',
      zoneCol: 'Zona', pmdoFloor: 'Andar PMDO', floorRange: 'Andar', level: 'Nível', rate: 'Rate', tactic: 'Tática',
      spawnCat: 'Categoria spawn', itemFloors: 'Andares item', itemRate: 'Rate item', chance: 'Chance/andar', qty: 'Qtd.', catRates: 'Rates categoria',
      description: 'Descrição', details: 'Dados', price: 'Preço', sprite: 'Sprite', noDesc: 'Sem descrição disponível.', noPrice: 'Sem preço no dataset',
      catLabel: 'Categoria', none: 'Nenhum', physical: 'Físico', special: 'Especial', status: 'Status',
      itemCats: { ammo:'Munição', apricorn:'Apricorn', berry:'Fruta', boost:'Melhoria', box:'Caixa', egg:'Ovo', evo:'Evolução', food:'Comida', gummi:'Gummi', held:'Segurado', herb:'Erva', key:'Chave', loot:'Loot', machine:'Máquina', medicine:'Remédio', orb:'Orbe', seed:'Semente', tm:'TM', wand:'Varinha', xcl:'Exclusivo', empty:'Vazio', lost:'Perdido' }
    }
  };
  function t(key, ...args){ const v=I18N[state.lang][key]; return typeof v==='function'?v(...args):v; }
  function catName(cat){ return {0:t('none'),1:t('physical'),2:t('special'),3:t('status')}[cat] || cat; }

  const CAT = { 0: 0, 1: 1, 2: 2, 3: 3 };

  function norm(s) {
    return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  }
  function esc(s) {
    return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
  function cleanWikiMarkup(s) {
    return String(s ?? '')
      .replace(/\{\{m\|([^}|]+)(?:\|[^}]*)?\}\}/g, '$1')
      .replace(/\{\{a\|([^}|]+)(?:\|[^}]*)?\}\}/g, '$1')
      .replace(/\{\{p\|([^}|]+)(?:\|[^}]*)?\}\}/g, '$1')
      .replace(/\{\{[^}|]+\|([^}|]+)(?:\|[^}]*)?\}\}/g, '$1')
      .replace(/\[\[([^\]|]+)\|([^\]]+)\]\]/g, '$2')
      .replace(/\[\[([^\]]+)\]\]/g, '$1')
      .replace(/''+/g, '');
  }
  function titleCase(s) {
    return String(s || '').replace(/_/g, ' ').replace(/\b\w/g, m => m.toUpperCase());
  }
  async function loadJson(path) {
    const res = await fetch(path, { cache: 'no-store' });
    if (!res.ok) throw new Error(`Falha ao carregar ${path}: ${res.status}`);
    return res.json();
  }

  function itemCategoryKey(id) {
    return String(id || '').split('_')[0] || 'outros';
  }
  function itemCategory(id) {
    const key = itemCategoryKey(id);
    return (I18N[state.lang]?.itemCats?.[key]) || titleCase(key);
  }

  function buildAppearances(zoneData) {
    const map = new Map();
    for (const zona of (zoneData.zonas || [])) {
      for (const e of (zona.equipe || [])) {
        const key = norm(e.especie || e.nome);
        if (!key) continue;
        if (!map.has(key)) map.set(key, []);
        map.get(key).push({
          zonaId: zona.id, zonaNome: zona.nome || zona.id, nivelPMDO: zona.nivelPMDO,
          alcanceMin: e.alcanceMin, alcanceMax: e.alcanceMax, lvlMin: e.nivelMin, lvlMax: e.nivelMax,
          rate: e.rate, tatica: e.tatica,
        });
      }
    }
    for (const arr of map.values()) arr.sort((a, b) => (a.nivelPMDO ?? 9999) - (b.nivelPMDO ?? 9999) || String(a.zonaNome).localeCompare(String(b.zonaNome)));
    return map;
  }

  function buildItemAppearances(zoneData) {
    const map = new Map();
    for (const zona of (zoneData.zonas || [])) {
      for (const step of (zona.itemSteps || [])) {
        for (const [catName, cat] of Object.entries(step.cats || {})) {
          const catRates = Array.isArray(cat.rates) ? cat.rates : [];
          const items = Array.isArray(cat.items) ? cat.items : [];
          for (const it of items) {
            const id = String(it.id || '');
            if (!id) continue;
            const itemMin = Number(it.min ?? 0), itemMax = Number(it.max ?? 9999);
            const ranges = catRates.map(cr => {
              const rMin = Number(cr.min ?? 0), rMax = Number(cr.max ?? 9999);
              const lo = Math.max(rMin, itemMin), hi = Math.min(rMax, itemMax);
              if (lo > hi) return null;
              const sumRates = items.reduce((acc, other) => {
                const oMin = Number(other.min ?? 0), oMax = Number(other.max ?? 9999);
                return (lo <= oMax && hi >= oMin) ? acc + Math.max(0, Number(other.rate)||0) : acc;
              }, 0);
              const itemRate = Math.max(0, Number(it.rate)||0);
              const catPct = Math.max(0, Number(cr.rate)||0);
              const pct = sumRates > 0 ? (catPct * (itemRate / sumRates)) : 0;
              return { min: lo, max: hi, catPct, itemRate, sumRates, pct };
            }).filter(Boolean);
            if (!map.has(id)) map.set(id, []);
            map.get(id).push({
              zonaId: zona.id, zonaNome: zona.nome || zona.id,
              categoria: catName,
              catRates, ranges,
              itemRate: it.rate, itemMin, itemMax, amount: it.amount,
            });
          }
        }
      }
    }
    for (const arr of map.values()) arr.sort((a, b) => String(a.zonaNome).localeCompare(String(b.zonaNome)) || String(a.categoria).localeCompare(String(b.categoria)));
    return map;
  }

  function buildMonsters(monsterData) {
    const intrinsics = window.GEN1_SPECIES_INTRINSICS || {};
    const joinRates = window.MONSTER_JOIN_RATES || {};
    const iqData = window.IQ_EOS_DATA || null;
    const iqGroupFor = (key, m) => {
      if (!iqData) return null;
      const byNdex = iqData.pokemonByNdex || {};
      const byName = iqData.pokemonByName || {};
      if (m.id != null && byNdex[String(Number(m.id))]) return byNdex[String(Number(m.id))];
      const cands = [m.nome, m.name, m.internalName, m.speciesFile, key].filter(Boolean);
      for (const c of cands) {
        const k = String(c).toLowerCase().trim();
        if (byName[k]) return byName[k];
        const k2 = k.replace(/[^a-z0-9♀♂]+/g, ' ').trim();
        if (byName[k2]) return byName[k2];
      }
      return null;
    };
    const joinRateFor = (key, m) => {
      const cands = [key, m.speciesFile, m.nome, m.name, m.idName, m.internalName].filter(Boolean).map(v => norm(v));
      cands.push(norm(key).replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, ''));
      for (const c of cands) {
        if (Object.prototype.hasOwnProperty.call(joinRates, c)) return joinRates[c];
      }
      return null;
    };
    const list = Object.entries(monsterData).map(([key, m]) => {
      const nkey = norm(key);
      const intr = intrinsics[nkey] || intrinsics[norm(m.speciesFile)] || null;
      const types = [m.element1, m.element2].filter(t => t && String(t).toLowerCase() !== 'none');
      const iqGroup = iqGroupFor(key, m);
      const iqSkills = (iqGroup && iqData && iqData.groups && iqData.groups[iqGroup]) ? iqData.groups[iqGroup] : [];
      return {
        key: nkey, rawKey: key, id: m.id, nome: m.nome || titleCase(key), types,
        stats: { hp: m.baseHP, atk: m.baseAtk, def: m.baseDef, spAtk: m.baseMAtk, spDef: m.baseMDef, speed: m.baseSpeed },
        expTable: m.expTable || '-', expYield: m.expYield ?? '-',
        joinRate: joinRateFor(key, m),
        levelSkills: Array.isArray(m.levelSkills) ? m.levelSkills : [],
        intrinsics: intr ? [intr.i1, intr.i2, intr.i3].filter(Boolean) : [],
        iqGroup, iqSkills,
        appearances: state.appearancesBySpecies.get(nkey) || [],
      };
    });
    list.sort((a, b) => (a.id ?? 99999) - (b.id ?? 99999) || a.nome.localeCompare(b.nome));
    return list;
  }

  function buildItems() {
    const db = window.ITENS_PMDO || {};
    const prices = window.PRECOS_ITENS_PMDO || {};
    const list = Object.entries(db).map(([id, it]) => {
      const appearances = state.itemAppearancesById.get(id) || [];
      const catKey=itemCategoryKey(id);
      return {
        id, nome: it.nomePt || it.nomeEn || titleCase(id), nomeEn: it.nomeEn || '', nomePt: it.nomePt || '',
        descPt: it.descPt || '', descEn: it.descEn || '', desc: it.descPt || it.descEn || '', sprite: it.sprite || '',
        catKey, category: I18N[state.lang].itemCats[catKey] || titleCase(catKey), price: prices[id], appearances,
      };
    });
    list.sort((a, b) => a.category.localeCompare(b.category) || a.nome.localeCompare(b.nome) || a.id.localeCompare(b.id));
    return list;
  }

  function buildMaps() {
    const itemByZone = new Map();
    for (const z of (state.itemSpawnsZones || [])) itemByZone.set(z.id, z);
    return (state.zones || []).map(z => {
      const pokes = (z.equipe || []).map(e => {
        const key = norm(e.especie || e.nome);
        const mon = state.monstersByKey.get(key);
        return { ...e, _key: key, _mon: mon || null };
      });
      pokes.sort((a, b) => (a.alcanceMin ?? 0) - (b.alcanceMin ?? 0) || String(a.nome || a.especie).localeCompare(String(b.nome || b.especie)));
      const iz = itemByZone.get(z.id);
      const itemMap = new Map();
      if (iz) {
        for (const step of (iz.itemSteps || [])) {
          for (const [catName, cat] of Object.entries(step.cats || {})) {
            for (const it of (cat.items || [])) {
              const id = String(it.id || '');
              if (!id) continue;
              if (!itemMap.has(id)) itemMap.set(id, { id, _item: state.itemsById.get(id) || null, entries: [] });
              itemMap.get(id).entries.push({ ...it, id, catName });
            }
          }
        }
      }
      const items = Array.from(itemMap.values()).sort((a, b) => (a._item?.category || '').localeCompare(b._item?.category || '') || (a._item?.nome || a.id).localeCompare(b._item?.nome || b.id));
      return { id: z.id, nome: z.nome || z.id, nivelPMDO: z.nivelPMDO, pokes, items, raw: z, hasPool: pokes.length > 0 };
    }).sort((a, b) => (Number(b.hasPool) - Number(a.hasPool)) || (a.nivelPMDO ?? 9999) - (b.nivelPMDO ?? 9999) || a.nome.localeCompare(b.nome));
  }

  function clearSelect(sel, firstLabel) {
    sel.innerHTML = '';
    const opt = document.createElement('option');
    opt.value = '';
    opt.textContent = firstLabel;
    sel.appendChild(opt);
  }

  function populateFilters() {
    clearSelect(els.filtroTipo, t('all'));
    clearSelect(els.filtroZona, t('all'));
    if (state.mode === 'maps') return;
    if (state.mode === 'pokemon') {
      const types = new Set();
      const zones = new Map();
      for (const m of state.monsters) {
        m.types.forEach(t => types.add(t));
        for (const a of m.appearances) zones.set(a.zonaId, a.zonaNome);
      }
      for (const t of [...types].sort()) {
        const opt = document.createElement('option'); opt.value = t; opt.textContent = titleCase(t); els.filtroTipo.appendChild(opt);
      }
      for (const [id, nome] of [...zones.entries()].sort((a, b) => a[1].localeCompare(b[1]))) {
        const opt = document.createElement('option'); opt.value = id; opt.textContent = nome; els.filtroZona.appendChild(opt);
      }
    } else {
      const cats = new Set();
      const zones = new Map();
      for (const it of state.items) {
        cats.add(it.catKey);
        for (const a of it.appearances) zones.set(a.zonaId, a.zonaNome);
      }
      for (const ck of [...cats].sort((a,b)=> (I18N[state.lang].itemCats[a]||a).localeCompare(I18N[state.lang].itemCats[b]||b))) {
        const opt = document.createElement('option'); opt.value = ck; opt.textContent = I18N[state.lang].itemCats[ck] || titleCase(ck); els.filtroTipo.appendChild(opt);
      }
      for (const [id, nome] of [...zones.entries()].sort((a, b) => a[1].localeCompare(b[1]))) {
        const opt = document.createElement('option'); opt.value = id; opt.textContent = nome; els.filtroZona.appendChild(opt);
      }
    }
  }

  function getFilteredPokemon() {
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

  function getFilteredItems() {
    const q = norm(els.busca.value);
    const cat = els.filtroTipo.value;
    const zona = els.filtroZona.value;
    return state.items.filter(it => {
      if (cat && it.catKey !== cat) return false;
      if (zona && !it.appearances.some(a => a.zonaId === zona)) return false;
      if (!q) return true;
      const hay = [it.nome, it.nomeEn, it.id, it.category, it.desc, it.descEn].join(' ').toLowerCase();
      return norm(hay).includes(q);
    });
  }

  const _iconCache = new Map(); // dex -> {fw,fh,src,ok}
  let _iconManifest = null;
  let _iconManifestPromise = null;
  function loadIconManifest(){
    if (_iconManifestPromise) return _iconManifestPromise;
    _iconManifestPromise = fetch('data/wiki_pokemon_icons.json', { cache: 'force-cache' })
      .then(r => r.ok ? r.json() : null).then(j => { _iconManifest = j; return j; }).catch(() => { _iconManifest = null; return null; });
    return _iconManifestPromise;
  }
  let _iconQueue = [];
  let _iconRunning = 0;
  const _ICON_CONCURRENCY = 4;
  function _pumpIconQueue() {
    while (_iconRunning < _ICON_CONCURRENCY && _iconQueue.length) {
      const c = _iconQueue.shift();
      if (!c || c.dataset.done || !c.isConnected) continue;
      _iconRunning++;
      Promise.resolve(drawPokemonIcon(c)).catch(() => {}).finally(() => { _iconRunning--; _pumpIconQueue(); });
    }
  }

  function dex4(id){ const n=Number(id); return Number.isFinite(n)&&n>0 ? String(Math.trunc(n)).padStart(4,'0') : ''; }
  async function loadIdleMeta(dex) {
    const n = Number(dex);
    const key = String(Number.isFinite(n) ? Math.trunc(n) : dex);
    if (_iconCache.has(key)) return _iconCache.get(key);
    if (!_iconManifest) await loadIconManifest();
    if (_iconManifest && _iconManifest[key]) {
      const e = _iconManifest[key];
      const meta = { fw: Number(e.fw)||0, fh: Number(e.fh)||0, src: String(e.src||''), ok: !!(e.fw&&e.fh&&e.src) };
      _iconCache.set(key, meta);
      return meta;
    }
    // Fallback: XML (caso manifesto incompleto)
    const d = dex4(dex); if (!d) return null;
    const base = `SpriteCollab/sprite/${d}`;
    const fallback = { fw:0, fh:0, src:`${base}/Idle-Anim.png`, ok:false };
    try {
      const xml = await fetch(`${base}/AnimData.xml`, { cache: 'force-cache' }).then(r => r.ok ? r.text() : '');
      if (!xml) { _iconCache.set(key, fallback); return fallback; }
      const doc = new DOMParser().parseFromString(xml, 'application/xml');
      const anims = Array.from(doc.querySelectorAll('Anim'));
      const byName = new Map();
      for (const a of anims) {
        const name = (a.querySelector('Name')?.textContent || '').trim();
        if (!name) continue;
        byName.set(name, { name, fw: Number(a.querySelector('FrameWidth')?.textContent || 0) || 0, fh: Number(a.querySelector('FrameHeight')?.textContent || 0) || 0, copyOf: (a.querySelector('CopyOf')?.textContent || '').trim() || '' });
      }
      const resolve = (name, seen=new Set()) => { const a=byName.get(name); if(!a||seen.has(name)) return null; if(a.copyOf){seen.add(name); return resolve(a.copyOf,seen);} return a; };
      const idle = byName.get('Idle'); let srcName='Idle', fw=0, fh=0;
      if (idle) { const r = idle.copyOf ? resolve(idle.copyOf) : idle; if (r) { srcName=r.name; fw=r.fw; fh=r.fh; } }
      if ((!fw||!fh) && byName.size) { const any=resolve('Walk')||resolve('Attack')||Array.from(byName.keys()).map(n=>resolve(n)).find(Boolean); if(any){srcName=any.name;fw=any.fw;fh=any.fh;} }
      const meta = { fw, fh, src: `${base}/${srcName}-Anim.png`, ok: fw > 0 && fh > 0 };
      _iconCache.set(key, meta);
      return meta;
    } catch (_) { _iconCache.set(key, fallback); return fallback; }
  }
  async function drawPokemonIcon(canvas) {
    if (!canvas || canvas.dataset.done) return;
    canvas.dataset.done = '1';
    const dex = canvas.dataset.dex;
    const meta = await loadIdleMeta(dex);
    if (!meta || !meta.ok) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      canvas.dataset.done = '1';
      const fw = meta.fw, fh = meta.fh;
      const cols = Math.max(1, Math.floor(img.naturalWidth / fw));
      const rows = Math.max(1, Math.floor(img.naturalHeight / fh));
      const pref = [7,0,1,6,2,4,5,3];
      const dirRow = pref.find(r => r < rows) ?? 0;
      const sx = 0;
      const sy = dirRow * fh;
      const cw = canvas.width || 40, ch = canvas.height || 40;
      ctx.clearRect(0, 0, cw, ch);
      ctx.imageSmoothingEnabled = false;

      // Recorta pelo conteudo visivel do frame (ignora padding transparente),
      // evitando icones pequenos/deslocados em sprites com frame alto.
      let bx = 0, by = 0, bw = fw, bh = fh;
      try {
        const tmp = document.createElement('canvas');
        tmp.width = fw; tmp.height = fh;
        const tctx = tmp.getContext('2d', { willReadFrequently: true });
        tctx.imageSmoothingEnabled = false;
        tctx.drawImage(img, sx, sy, fw, fh, 0, 0, fw, fh);
        const data = tctx.getImageData(0, 0, fw, fh).data;
        let minX = fw, minY = fh, maxX = -1, maxY = -1;
        for (let y = 0; y < fh; y++) {
          for (let x = 0; x < fw; x++) {
            if (data[(y * fw + x) * 4 + 3] > 0) {
              if (x < minX) minX = x;
              if (y < minY) minY = y;
              if (x > maxX) maxX = x;
              if (y > maxY) maxY = y;
            }
          }
        }
        if (maxX >= minX && maxY >= minY) {
          bx = minX; by = minY; bw = maxX - minX + 1; bh = maxY - minY + 1;
        }
      } catch (_) {}

      const pad = 2;
      const availW = Math.max(1, cw - pad * 2);
      const availH = Math.max(1, ch - pad * 2);
      const scale = Math.min(availW / bw, availH / bh);
      const dw = Math.max(1, Math.round(bw * scale));
      const dh = Math.max(1, Math.round(bh * scale));
      const dx = Math.round((cw - dw) / 2);
      const dy = Math.round(ch - pad - dh); // ancora na base com pequena margem
      ctx.drawImage(img, sx + bx, sy + by, bw, bh, dx, dy, dw, dh);
    };
    img.src = meta.src;
  }
  function hydratePokemonIcons() {
    // Carrega em ordem (lista depois detalhe), com concorrencia limitada.
    const nodes = [
      ...els.lista.querySelectorAll('canvas.poke-sprite-icon[data-dex]:not([data-done])'),
      ...els.detalhe.querySelectorAll('canvas.poke-sprite-icon[data-dex]:not([data-done])'),
    ];
    _iconQueue = nodes;
    _pumpIconQueue();
  }

  function getFilteredMaps() {
    const q = norm(els.busca.value);
    return state.maps.filter(m => {
      if (!q) return true;
      return norm([m.nome, m.id, m.nivelPMDO].join(' ')).includes(q);
    });
  }

  function getFilteredNpcs() {
    const q = norm(els.busca.value);
    return state.npcs.filter(n => {
      if (!q) return true;
      const funcao = state.lang === 'pt' ? n.funcaoPT : n.funcaoEN;
      return norm([n.nome, funcao, n.dex].join(' ')).includes(q);
    });
  }

  function npcPortraitHtml(n, classe) {
    return `<img class="${classe}" src="${esc(n.portrait)}" width="80" height="80" alt="${esc(n.nome)}" onerror="this.style.visibility='hidden'">`;
  }

  function selectNpc(id) {
    const n = state.npcs.find(x => x.id === id);
    if (!n) return;
    state.selectedNpcId = id;
    document.querySelectorAll('.npc-row').forEach(b => b.classList.toggle('active', b.dataset.key === id));
    renderNpcDetail(n);
    renderNpcAppearances(n);
  }

  function getIqGroups() {
    const data = window.IQ_EOS_DATA;
    if (!data || !data.groups) return [];
    return Object.keys(data.groups).sort().map(g => ({ group: g, skills: data.groups[g] || [] }));
  }

  function getFilteredIqGroups() {
    const q = norm(els.busca.value);
    const groups = getIqGroups();
    if (!q) return groups;
    const byNdex = (window.IQ_EOS_DATA && window.IQ_EOS_DATA.pokemonByNdex) || {};
    return groups.filter(g => {
      if (norm(g.group).includes(q)) return true;
      if (g.skills.some(s => norm(cleanWikiMarkup(s.skill + ' ' + s.effect)).includes(q))) return true;
      for (const m of state.monsters) {
        if (String(byNdex[String(Number(m.id))] || '') === g.group) {
          if (norm(m.nome + ' ' + m.id).includes(q)) return true;
        }
      }
      return false;
    });
  }

  function getPokemonByIqGroup(group) {
    const byNdex = (window.IQ_EOS_DATA && window.IQ_EOS_DATA.pokemonByNdex) || {};
    return state.monsters.filter(m => String(byNdex[String(Number(m.id))] || '') === String(group));
  }

  function selectIqGroup(group) {
    state.selectedIqGroup = group;
    document.querySelectorAll('.iq-row').forEach(b => b.classList.toggle('active', b.dataset.key === group));
    renderIqDetail(group);
  }

  function renderIqList() {
    const items = getFilteredIqGroups();
    els.contagem.textContent = t('countIq', items.length);
    els.lista.innerHTML = '';
    const frag = document.createDocumentFragment();
    for (const g of items) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'poke-item iq-row' + (g.group === state.selectedIqGroup ? ' active' : '');
      btn.dataset.key = g.group;
      const pokeCount = getPokemonByIqGroup(g.group).length;
      btn.innerHTML = `
        <span class="poke-id">${esc(g.group)}</span>
        <span class="poke-name">${esc(t('iqGroupLabel'))} ${esc(g.group)}</span>
        <span class="poke-types"><span class="chip">${pokeCount} Pokémon</span></span>
      `;
      btn.addEventListener('click', () => selectIqGroup(g.group));
      frag.appendChild(btn);
    }
    els.lista.appendChild(frag);
    if (!items.length) { els.detalhe.innerHTML = `<div class="detail-empty">${esc(t('noFilterIq'))}</div>`; return; }
    if (!state.selectedIqGroup || !items.some(g => g.group === state.selectedIqGroup)) selectIqGroup(items[0].group);
  }

  function renderIqDetail(group) {
    const data = window.IQ_EOS_DATA;
    const g = data && data.groups ? data.groups[group] : null;
    if (!g) { els.detalhe.innerHTML = `<div class="detail-empty">${esc(t('selectIq'))}</div>`; return; }
    const skillsRows = g.map(s => `<tr><td>${esc(cleanWikiMarkup(s.skill || ''))}</td><td class="num">${esc(cleanWikiMarkup(s.when || ''))}</td><td class="desc-cell">${esc(cleanWikiMarkup(s.effect || ''))}</td></tr>`).join('');
    const pokes = getPokemonByIqGroup(group);
    const pokeRows = pokes.map(m => `<tr>
      <td class="num"><canvas class="poke-sprite-icon" width="40" height="40" data-dex="${esc(m.id ?? '')}"></canvas></td>
      <td class="num">#${String(m.id ?? '?').padStart(3, '0')}</td>
      <td><div class="move-name">${esc(m.nome)}</div></td>
      <td>${m.types.map(t => `<span class="type-chip type-${esc(t)}">${esc(titleCase(t))}</span>`).join('') || '-'}</td>
    </tr>`).join('');
    els.detalhe.innerHTML = `
      <div class="detail-header">
        <div>
          <div class="detail-id">${esc(t('iqGroupLabel'))}</div>
          <h2>${esc(t('iqGroupLabel'))} ${esc(group)}</h2>
        </div>
        <div class="detail-meta">
          <div><span class="meta-label">${esc(t('iqSkillsLabel'))}</span><span class="meta-value">${g.length}</span></div>
          <div><span class="meta-label">Pokémon</span><span class="meta-value">${pokes.length}</span></div>
        </div>
      </div>
      <p class="muted small">${t('iqSource')}</p>
      <div class="card">
        <h3>${esc(t('iqSkillsLabel'))}</h3>
        <div class="table-wrap"><table class="moves-table iq-table"><thead><tr><th>${esc(t('iqSkillsLabel'))}</th><th>${esc(t('lv'))}</th><th>${esc(t('desc'))}</th></tr></thead><tbody>${skillsRows}</tbody></table></div>
      </div>
      <div class="card" style="margin-top:12px">
        <h3>${esc(t('iqPokemonInGroup'))}</h3>
        <div class="table-wrap"><table class="moves-table"><thead><tr><th></th><th>#</th><th>Pokémon</th><th>${esc(t('type'))}</th></tr></thead><tbody>${pokeRows || `<tr><td colspan="4" class="muted">-</td></tr>`}</tbody></table></div>
      </div>
    `;
    hydratePokemonIcons();
  }

  function renderNpcList() {
    const items = getFilteredNpcs();
    els.contagem.textContent = t('countNpcs', items.length);
    els.lista.innerHTML = '';
    const frag = document.createDocumentFragment();
    for (const n of items) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'poke-item npc-row' + (n.id === state.selectedNpcId ? ' active' : '');
      btn.dataset.key = n.id;
      const funcao = state.lang === 'pt' ? n.funcaoPT : n.funcaoEN;
      btn.innerHTML = `
        ${npcPortraitHtml(n, 'npc-portrait')}
        <span class="poke-name">${esc(n.nome)}<span class="npc-funcao"><br>${esc(funcao)}</span></span>
        <span class="poke-id">#${String(n.dex).padStart(3, '0')}</span>
      `;
      btn.addEventListener('click', () => selectNpc(n.id));
      frag.appendChild(btn);
    }
    els.lista.appendChild(frag);
    if (!state.selectedNpcId && items.length) selectNpc(items[0].id);
    else if (state.selectedNpcId && !items.some(n => n.id === state.selectedNpcId)) {
      state.selectedNpcId = null;
      els.detalhe.innerHTML = `<div class="detail-empty">${esc(t('noFilterNpc'))}</div>`;
      els.aparicoes.innerHTML = `<div class="detail-empty">${esc(t('noFilterNpc'))}</div>`;
    }
  }

  function renderNpcDetail(n) {
    const funcao = state.lang === 'pt' ? n.funcaoPT : n.funcaoEN;
    const resumo = state.lang === 'pt' ? n.resumoPT : n.resumoEN;
    const regras = state.lang === 'pt' ? n.regrasPT : n.regrasEN;
    els.detalhe.innerHTML = `
      <div class="detail-header">
        ${npcPortraitHtml(n, 'npc-detail-portrait')}
        <div>
          <div class="detail-id">#${String(n.dex).padStart(3, '0')}</div>
          <h2>${esc(n.nome)}</h2>
          <div class="chip">${esc(funcao)}</div>
        </div>
      </div>
      <div class="cards">
        <div class="card"><h3>${esc(t('description'))}</h3><p>${esc(resumo)}</p></div>
        <div class="card"><h3>${esc(t('npcRules'))}</h3><ul>${regras.map(r => `<li>${esc(r)}</li>`).join('')}</ul></div>
      </div>
      <div class="card"><h3>${esc(t('npcSources'))}</h3><ul>${n.fontes.map(f => `<li><code>${esc(f)}</code></li>`).join('')}</ul></div>
    `;
  }

  function renderNpcAppearances(n) {
    els.aparicoes.innerHTML = `
      <p class="muted">${t('npcWhereNote')}</p>
      <div class="cards">
        <div class="card">
          <h3>${esc(n.mapa)}</h3>
          <p><code>third_party/PMDOSetup/PMDO/Data/Ground/${esc(n.mapa)}.rsground</code></p>
          <p>${esc(n.balcao)}</p>
        </div>
      </div>
    `;
  }

  function renderList() {
    if (state.mode === 'pokemon') renderPokemonList();
    else if (state.mode === 'items') renderItemList();
    else if (state.mode === 'npcs') renderNpcList();
    else if (state.mode === 'iq') renderIqList();
    else renderMapList();
  }

  function renderPokemonList() {
    const items = getFilteredPokemon();
    els.contagem.textContent = t('countPokemon', items.length);
    els.lista.innerHTML = '';
    const frag = document.createDocumentFragment();
    for (const m of items) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'poke-item poke-row' + (m.key === state.selectedPokemonKey ? ' active' : '');
      btn.dataset.key = m.key;
      btn.innerHTML = `
        <canvas class="poke-sprite-icon" width="40" height="40" data-dex="${esc(m.id ?? '')}"></canvas>
        <span class="poke-id">#${String(m.id ?? '?').padStart(3, '0')}</span>
        <span class="poke-name">${esc(m.nome)}</span>
        <span class="poke-types">${m.types.map(t => `<span class="type-chip type-${esc(t)}">${esc(titleCase(t))}</span>`).join('')}</span>
      `;
      btn.addEventListener('click', () => selectPokemon(m.key));
      frag.appendChild(btn);
    }
    els.lista.appendChild(frag);
    hydratePokemonIcons();
    if (!state.selectedPokemonKey && items.length) selectPokemon(items[0].key);
    else if (state.selectedPokemonKey && !items.some(m => m.key === state.selectedPokemonKey)) {
      state.selectedPokemonKey = null;
      els.detalhe.innerHTML = `<div class="detail-empty">${esc(t('noFilterPokemon'))}</div>`;
      els.aparicoes.innerHTML = `<div class="detail-empty">${esc(t('noFilterPokemon'))}</div>`;
    }
  }

  function renderItemList() {
    const items = getFilteredItems();
    els.contagem.textContent = t('countItems', items.length);
    els.lista.innerHTML = '';
    const frag = document.createDocumentFragment();
    for (const it of items) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'poke-item item-row' + (it.id === state.selectedItemId ? ' active' : '');
      btn.dataset.key = it.id;
      const icon = it.sprite ? `<img class="item-icon" src="assets/itens/${esc(it.sprite)}.png" alt="" loading="lazy" onerror="this.style.display='none'">` : '<span class="item-icon item-icon-empty"></span>';
      btn.innerHTML = `
        ${icon}
        <span class="poke-name">${esc(it.nome)}</span>
        <span class="chip item-cat-chip">${esc(it.category)}</span>
      `;
      btn.addEventListener('click', () => selectItem(it.id));
      frag.appendChild(btn);
    }
    els.lista.appendChild(frag);
    if (!state.selectedItemId && items.length) selectItem(items[0].id);
    else if (state.selectedItemId && !items.some(it => it.id === state.selectedItemId)) {
      state.selectedItemId = null;
      els.detalhe.innerHTML = `<div class="detail-empty">${esc(t('noFilterItem'))}</div>`;
      els.aparicoes.innerHTML = `<div class="detail-empty">${esc(t('noFilterItem'))}</div>`;
    }
  }

  function renderMapList() {
    const items = getFilteredMaps();
    els.contagem.textContent = t('countMaps', items.length);
    els.lista.innerHTML = '';
    const frag = document.createDocumentFragment();
    for (const m of items) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'poke-item map-row' + (m.id === state.selectedMapId ? ' active' : '');
      btn.dataset.key = m.id;
      const lvl = (m.nivelPMDO != null && m.nivelPMDO >= 0) ? `Nv. ${m.nivelPMDO}` : (m.nivelPMDO === -1 ? 'Debug' : '-');
      const poolChip = m.hasPool ? '' : `<span class="chip item-cat-chip no-pool-chip">${state.lang==='pt'?'Sem pool':'No pool'}</span>`;
      btn.innerHTML = `
        <span class="poke-id">${esc(lvl)}</span>
        <span class="poke-name">${esc(m.nome)}</span>
        <span class="poke-types">${poolChip}<span class="chip item-cat-chip">${m.pokes.length}P / ${m.items.length}I</span></span>
      `;
      btn.addEventListener('click', () => selectMap(m.id));
      frag.appendChild(btn);
    }
    els.lista.appendChild(frag);
    if (!state.selectedMapId && items.length) selectMap(items[0].id);
    else if (state.selectedMapId && !items.some(m => m.id === state.selectedMapId)) {
      state.selectedMapId = null;
      els.detalhe.innerHTML = `<div class="detail-empty">${esc(t('noFilterMap'))}</div>`;
      els.aparicoes.innerHTML = `<div class="detail-empty">${esc(t('noFilterMap'))}</div>`;
    }
  }

  function skillRow(ls) {
    const id = ls.id ?? null;
    const byId = id != null ? state.skills[String(id)] : null;
    const byName = !byId ? Object.values(state.skills).find(s => s.internalName === ls.skill) : null;
    const s = byId || byName;
    const name = s ? ((state.lang==='pt' ? (s.nomePt || s.nome) : (s.nome || s.nomePt)) || titleCase(ls.skill)) : titleCase(ls.skill);
    const type = s?.element || '-';
    const typeShow = type !== '-' && String(type).toLowerCase() !== 'none';
    const cat = s ? catName(s.category) : '-';
    const power = s?.basePower ?? '-';
    const accRaw = s?.hitRate;
    const acc = accRaw == null ? '-' : (Number(accRaw) === -1 ? '--%' : `${Number(accRaw)}%`);
    const pp = s?.charges ?? '-';
    const range = s?.range ?? '-';
    const desc = s ? (state.lang === 'pt' ? (s.descPt || s.desc || '') : (s.desc || s.descPt || '')) : t('noMoveData');
    return `<tr>
      <td class="num">${esc(ls.level)}</td>
      <td><div class="move-name">${esc(name)}</div><div class="move-sub">${esc(titleCase(ls.skill))}${id != null ? ` · #${id}` : ''}</div></td>
      <td>${typeShow ? `<span class="type-chip type-${esc(type)}">${esc(titleCase(type))}</span>` : '-'}</td>
      <td>${esc(cat)}</td>
      <td class="num">${esc(power)}</td>
      <td class="num">${esc(acc)}</td>
      <td class="num">${esc(pp)}</td>
      <td class="num">${esc(range)}</td>
      <td class="desc-cell">${esc(desc)}</td>
    </tr>`;
  }

  function statRow(label, value) {
    const v = Number(value) || 0;
    const pct = Math.max(0, Math.min(100, (v / 180) * 100));
    return `<tr><th>${label}</th><td class="num">${v}</td><td><div class="bar"><div class="bar-fill" style="width:${pct}%"></div></div></td></tr>`;
  }

  function renderPokemonDetail(m) {
    const stats = m.stats;
    const total = [stats.hp, stats.atk, stats.def, stats.spAtk, stats.spDef, stats.speed].reduce((a, b) => a + (Number(b) || 0), 0);
    const intrinsicsHtml = m.intrinsics.length
      ? `<div class="iq-list">${m.intrinsics.map(i => `<span class="chip">${esc(titleCase(i))}</span>`).join('')}</div>`
      : `<div class="muted">${esc(t('noIntr'))}</div>`;
    const iqGroup = m.iqGroup || null;
    const iqSkills = Array.isArray(m.iqSkills) ? m.iqSkills : [];
    const iqSkillsRows = iqSkills.length
      ? iqSkills.map(s => `<tr><td>${esc(cleanWikiMarkup(s.skill || ''))}</td><td class="num">${esc(cleanWikiMarkup(s.when || ''))}</td><td class="desc-cell">${esc(cleanWikiMarkup(s.effect || ''))}</td></tr>`).join('')
      : `<tr><td colspan="3" class="muted">${esc(t('iqNoGroup'))}</td></tr>`;
    const iqHtml = iqGroup
      ? `<div class="detail-meta" style="margin-bottom:8px"><div><span class="meta-label">${esc(t('iqGroupLabel'))}</span><span class="meta-value">${esc(iqGroup)}</span></div></div>
         <p class="muted small">${esc(t('iqSeeTab'))}</p>
         <h4 style="margin-top:10px">${esc(t('intrinsicsLabel'))}</h4>${intrinsicsHtml}`
      : `<p class="muted small">${esc(t('iqNoGroup'))}</p><h4 style="margin-top:10px">${esc(t('intrinsicsLabel'))}</h4>${intrinsicsHtml}`;
    const skillRows = m.levelSkills.length ? m.levelSkills.map(skillRow).join('') : `<tr><td colspan="9" class="muted">${esc(t('noMoves'))}</td></tr>`;
    els.detalhe.innerHTML = `
      <div class="detail-header">
        <div>
          <div class="detail-id">#${String(m.id ?? '?').padStart(3, '0')}</div>
          <h2>${esc(m.nome)}</h2>
          <div class="type-row">${m.types.map(t => `<span class="type-chip type-${esc(t)}">${esc(titleCase(t))}</span>`).join('') || '<span class="muted">Sem tipo</span>'}</div>
        </div>
        <div class="detail-meta">
          <div><span class="meta-label">${esc(t('expTable'))}</span><span class="meta-value">${esc(titleCase(m.expTable))}</span></div>
          <div><span class="meta-label">${esc(t('expYield'))}</span><span class="meta-value">${esc(m.expYield)}</span></div>
          <div><span class="meta-label">${esc(t('totalBase'))}</span><span class="meta-value">${total}</span></div>
          <div><span class="meta-label">${esc(t('recruitRate'))}</span><span class="meta-value" title="${esc(t('recruitRateNote'))}">${m.joinRate == null ? '-' : `${esc(m.joinRate)}%`}</span></div>
        </div>
      </div>
      <div class="cards">
        <div class="card">
          <h3>${esc(t('baseStats'))}</h3>
          <table class="stat-table"><tbody>
            ${statRow(t('hp'), stats.hp)}${statRow(t('atk'), stats.atk)}${statRow(t('def'), stats.def)}
            ${statRow(t('spatk'), stats.spAtk)}${statRow(t('spdef'), stats.spDef)}${statRow(t('speed'), stats.speed)}
          </tbody></table>
        </div>
        <div class="card">
          <h3>${esc(t('iq'))}</h3>
          ${iqHtml}
        </div>
      </div>
      <div class="card">
        <h3>${esc(t('movesLevel'))}</h3>
        <div class="table-wrap"><table class="moves-table">
          <thead><tr><th>${esc(t('lv'))}</th><th>${esc(t('move'))}</th><th>${esc(t('type'))}</th><th>${esc(t('cat'))}</th><th>${esc(t('power'))}</th><th>${esc(t('acc'))}</th><th>${esc(t('pp'))}</th><th>${esc(t('range'))}</th><th>${esc(t('desc'))}</th></tr></thead>
          <tbody>${skillRows}</tbody>
        </table></div>
      </div>`;
  }

  function renderPokemonAppearances(m) {
    if (!m.appearances.length) {
      els.aparicoes.innerHTML = `<div class="detail-header"><div><div class="detail-id">#${String(m.id ?? '?').padStart(3, '0')}</div><h2>${esc(m.nome)}</h2></div></div><div class="muted">${t('noPokemonSpawn')}</div>`;
      return;
    }
    const rows = m.appearances.map(a => `<tr>
      <td><div class="move-name">${esc(a.zonaNome)}</div><div class="move-sub">${esc(a.zonaId)}</div></td>
      <td class="num">${esc(a.nivelPMDO ?? '-')}</td><td class="num">${esc(a.alcanceMin)}-${esc(a.alcanceMax)}</td>
      <td class="num">${esc(a.lvlMin)}-${esc(a.lvlMax)}</td><td class="num">${esc(a.rate)}</td><td>${esc(a.tatica || '-')}</td>
    </tr>`).join('');
    els.aparicoes.innerHTML = `
      <div class="detail-header"><div><div class="detail-id">#${String(m.id ?? '?').padStart(3, '0')}</div><h2>${esc(m.nome)}</h2></div></div>
      <div class="card"><h3>${esc(t('where'))}</h3>
        <p class="muted small">${t('pokeSpawnNote')}</p>
        <div class="table-wrap"><table class="moves-table"><thead><tr><th>${esc(t('zoneCol'))}</th><th>${esc(t('pmdoFloor'))}</th><th>${esc(t('floorRange'))}</th><th>${esc(t('level'))}</th><th>${esc(t('rate'))}</th><th>${esc(t('tactic'))}</th></tr></thead><tbody>${rows}</tbody></table></div>
      </div>`;
  }

  function renderItemDetail(it) {
    const maxStack = window.MAXSTACK_ITENS_PMDO && window.MAXSTACK_ITENS_PMDO[String(it.id)];
    const maxStackDisplay = maxStack !== undefined ? (Number(maxStack) > 1 ? String(maxStack) : '0') : '—';
    const maxStackChip = `<span class="chip item-maxstack-chip">${maxStackDisplay}</span>`;
    const icon = it.sprite ? `<img class="detail-item-icon" src="assets/itens/${esc(it.sprite)}.png" alt="" onerror="this.style.display='none'">` : '';
    const price = (it.price != null) ? `${esc(it.price)} P` : `<span class="muted">${esc(t('noPrice'))}</span>`;
    els.detalhe.innerHTML = `
      <div class="detail-header">
        <div class="detail-item-head">
          ${icon}
          <div>
            <div class="detail-id">${esc(it.category)}</div>
            <h2>${esc(it.nome)} ${maxStackChip}</h2>
            <div class="muted small">${esc(it.id)}${it.nomeEn && it.nomeEn !== it.nome ? ` · ${esc(it.nomeEn)}` : ''}</div>
          </div>
        </div>
        <div class="detail-meta">
          <div><span class="meta-label">${esc(t('catLabel'))}</span><span class="meta-value">${esc(it.category)}</span></div>
          <div><span class="meta-label">${esc(t('price'))}</span><span class="meta-value">${price}</span></div>
          <div><span class="meta-label">${esc(t('sprite'))}</span><span class="meta-value">${esc(it.sprite || '-')}</span></div>
        </div>
      </div>
      <div class="card">
        <h3>${esc(t('description'))}</h3>
        <p>${esc((state.lang==='pt' ? (it.desc||it.descEn) : (it.descEn||it.desc)) || t('noDesc'))}</p>
      </div>
      <div class="card">
        <h3>${esc(t('details'))}</h3>
        <table class="stat-table"><tbody>
          <tr><th>ID</th><td><code>${esc(it.id)}</code></td></tr>
          <tr><th>${esc(state.lang==='pt'?'Nome PT':'PT Name')}</th><td>${esc(it.nomePt || '-')}</td></tr>
          <tr><th>${esc(state.lang==='pt'?'Nome EN':'EN Name')}</th><td>${esc(it.nomeEn || '-')}</td></tr>
          <tr><th>${esc(t('catLabel'))}</th><td>${esc(it.category)}</td></tr>
          <tr><th>Max Stack</th><td>${maxStackDisplay}</td></tr>
          <tr><th>${esc(t('sprite'))}</th><td>${esc(it.sprite || '-')}</td></tr>
        </tbody></table>
      </div>`;
  }

  function renderItemAppearances(it) {
    if (!it.appearances.length) {
      els.aparicoes.innerHTML = `<div class="detail-header"><div><div class="detail-id">${esc(it.category)}</div><h2>${esc(it.nome)}</h2></div></div><div class="muted">${t('noItemSpawn')}</div>`;
      return;
    }
    const rows = it.appearances.map(a => {
      const catRates = (a.catRates || []).map(r => `${r.min}-${r.max}: ${r.rate}%`).join(', ') || '-';
      const pct = (a.ranges || []).map(r => {
        const p = (Math.round(r.pct * 100) / 100).toFixed(2).replace(/\.00$/,'').replace(/(\.[0-9])0$/,'$1');
        return `${r.min}-${r.max}: ${p}%`;
      }).join(', ') || '-';
      return `<tr>
        <td><div class="move-name">${esc(a.zonaNome)}</div><div class="move-sub">${esc(a.zonaId)}</div></td>
        <td>${esc(a.categoria)}</td>
        <td class="num">${esc(a.itemMin)}-${esc(a.itemMax)}</td>
        <td class="num">${esc(a.itemRate)}</td>
        <td class="num">${esc(pct)}</td>
        <td class="num">${esc(a.amount)}</td>
        <td class="desc-cell">${esc(catRates)}</td>
      </tr>`;
    }).join('');
    els.aparicoes.innerHTML = `
      <div class="detail-header"><div><div class="detail-id">${esc(it.category)}</div><h2>${esc(it.nome)}</h2></div></div>
      <div class="card"><h3>${esc(t('where'))}</h3>
        <p class="muted small">${t('itemSpawnNote')}</p>
        <div class="table-wrap"><table class="moves-table"><thead><tr><th>${esc(t('zoneCol'))}</th><th>${esc(t('spawnCat'))}</th><th>${esc(t('itemFloors'))}</th><th>${esc(t('itemRate'))}</th><th>${esc(t('chance'))}</th><th>${esc(t('qty'))}</th><th>${esc(t('catRates'))}</th></tr></thead><tbody>${rows}</tbody></table></div>
      </div>`;
  }

  const TILE_XB=9, TILE_YB=163, TILE_PITCH=25, TILE_TW=24, TILE_TH=24, TILE_SALTO_PAREDE=75, TILE_SALTO_CHAO=300;
  const TILE_POS = {SE:[0,0],S:[1,0],SO:[2,0],L:[0,1],Centro:[1,1],O:[2,1],NE:[0,2],N:[1,2],NO:[2,2],QSE:[3,0],QSO:[4,0],QNE:[3,1],QNO:[4,1]};
  function themeForZone(zoneId) {
    const z = state.zoneFloorThemes[zoneId];
    const temas = z && Array.isArray(z.temas) ? z.temas.filter(Boolean) : [];
    return temas[0] || null;
  }
  function drawMapPreview(canvas, themeId) {
    if (!canvas || !themeId) return;
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0,0,canvas.width,canvas.height);
      const src = (papel, isFloor) => {
        const p = TILE_POS[papel]; if (!p) return null;
        const sx = TILE_XB + (isFloor ? TILE_SALTO_CHAO : TILE_SALTO_PAREDE) + p[0]*TILE_PITCH;
        const sy = TILE_YB + p[1]*TILE_PITCH;
        return [sx,sy];
      };
      const map = [
        ['QSE','N','N','N','N','N','QSO'],
        ['NO','F','F','F','F','F','NE'],
        ['F','F','F','F','F','F','F'],
        ['F','F','F','F','F','F','F'],
        ['SO','F','F','F','F','F','SE'],
        ['QNE','S','S','S','S','S','QNO'],
      ];
      const cols = 7, rows = 6, tw = 24, th = 24;
      const offX = Math.floor((canvas.width - cols*tw)/2);
      const offY = Math.floor((canvas.height - rows*th)/2);
      for (let y=0;y<rows;y++) for (let x=0;x<cols;x++) {
        const t = map[y][x];
        const isFloor = t === 'F';
        const papel = isFloor ? 'Centro' : t;
        const s = src(papel, isFloor);
        if (!s) continue;
        ctx.drawImage(img, s[0], s[1], TILE_TW, TILE_TH, offX + x*tw, offY + y*th, tw, th);
      }
      // Temas outdoor podem não ter bloco 3x3 de parede; fallback para chão.
      try {
        const wallH = 3 * th;
        const sample = ctx.getImageData(offX, offY, cols * tw, wallH).data;
        let hasWall = false;
        for (let i = 3; i < sample.length; i += 4) { if (sample[i] > 0) { hasWall = true; break; } }
        if (!hasWall) {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
            const s = src('Centro', true);
            if (s) ctx.drawImage(img, s[0], s[1], TILE_TW, TILE_TH, offX + x * tw, offY + y * th, tw, th);
          }
          const meta = canvas.parentElement?.querySelector('.map-preview-meta');
          if (meta) meta.insertAdjacentHTML('beforeend', ` <span class="muted">(${state.lang==='pt'?'sem parede padrão':'no standard wall'})</span>`);
        }
      } catch (_) {}
    };
    img.onerror = () => {
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.clearRect(0,0,canvas.width,canvas.height);
      ctx.fillStyle = '#98a9be';
      ctx.font = '12px sans-serif';
      ctx.fillText('Tile não carregou', 10, 20);
      ctx.fillText(String(themeId), 10, 38);
    };
    img.src = `assets/tiles/temas/${themeId}.png`;
  }

  function renderMapPokemon(m) {
    const themeId = themeForZone(m.id);
    const previewCard = `
      <div class="card map-preview-card">
        <h3>${esc(t('previewMap'))}</h3>
        ${themeId ? `<div class="map-preview-wrap">
          <canvas id="map-preview-canvas" width="168" height="144"></canvas>
          <div class="map-preview-meta"><span class="meta-label">Tema</span> <span class="meta-value">${esc(themeId)}</span></div>
        </div>` : `<div class="muted">${esc(state.lang==='pt'?'Tema n?o mapeado para este mapa.':'Theme not mapped for this map.')}</div>`}
      </div>`;
    if (!m.pokes.length) {
      els.detalhe.innerHTML = `<div class="detail-header"><div><div class="detail-id">${esc(m.id)} ${m.nivelPMDO != null ? `(Nv. PMDO ${esc(m.nivelPMDO)})` : ''}</div><h2>${esc(m.nome)}</h2></div></div>${previewCard}<div class="muted">${esc(t('noPokemonInMap'))}</div>`;
      if (themeId) { const c=document.getElementById('map-preview-canvas'); if(c) drawMapPreview(c, themeId); }
      return;
    }
    const rows = m.pokes.map(e => {
      const mon = e._mon;
      const name = mon ? mon.nome : (e.nome || e.especie);
      const dexNum = mon?.id ?? e.dex ?? '';
      const dex = dexNum ? `#${String(dexNum).padStart(3,'0')}` : '-';
      const types = mon ? mon.types.map(tp => `<span class="type-chip type-${esc(tp)}">${esc(titleCase(tp))}</span>`).join('') : '-';
      const icon = dexNum ? `<canvas class="poke-sprite-icon map-poke-icon" width="40" height="40" data-dex="${esc(dexNum)}"></canvas>` : '';
      return `<tr>
        <td class="num">${esc(dex)}</td>
        <td><div class="move-name map-poke-name">${icon}<span>${esc(name)}</span></div><div class="move-sub">${esc(e.especie || '')}</div></td>
        <td>${types}</td>
        <td class="num">${esc(e.alcanceMin)}-${esc(e.alcanceMax)}</td>
        <td class="num">${esc(e.nivelMin)}-${esc(e.nivelMax)}</td>
        <td class="num">${esc(e.rate)}</td>
        <td>${esc(e.tatica || '-')}</td>
      </tr>`;
    }).join('');
    els.detalhe.innerHTML = `
      <div class="detail-header"><div><div class="detail-id">${esc(m.id)} ${m.nivelPMDO != null ? `(Nv. PMDO ${esc(m.nivelPMDO)})` : ''}</div><h2>${esc(m.nome)}</h2></div></div>
      ${previewCard}
      <div class="card"><h3>${esc(t('mapPokemon'))}</h3>
        <p class="muted small">${t('mapPokemonNote')}</p>
        <div class="table-wrap"><table class="moves-table"><thead><tr><th>Dex</th><th>${esc(t('pokemon'))}</th><th>${esc(t('type'))}</th><th>${esc(t('floorRange'))}</th><th>${esc(t('level'))}</th><th>${esc(t('rate'))}</th><th>${esc(t('tactic'))}</th></tr></thead><tbody>${rows}</tbody></table></div>
      </div>`;
    if (themeId) { const c=document.getElementById('map-preview-canvas'); if(c) drawMapPreview(c, themeId); }
    hydratePokemonIcons();
  }

  function renderMapItems(m) {
    if (!m.items.length) {
      els.aparicoes.innerHTML = `<div class="detail-header"><div><div class="detail-id">${esc(m.id)}</div><h2>${esc(m.nome)}</h2></div></div><div class="muted">${esc(t('noItemsInMap'))}</div>`;
      return;
    }
    const rows = m.items.map(entry => {
      const it = entry._item;
      const name = it ? it.nome : titleCase(entry.id);
      const icon = it?.sprite ? `<img class="item-icon" src="assets/itens/${esc(it.sprite)}.png" alt="" loading="lazy" onerror="this.style.display='none'" style="width:24px;height:24px;vertical-align:middle;margin-right:6px">` : '';
      const cat = it?.category || titleCase(entry.id.split('_')[0] || '');
      const ranges = entry.entries.map(e => `${e.catName}: ${e.min}-${e.max} (rate ${e.rate}, qty ${e.amount})`).join('<br>');
      return `<tr>
        <td><div class="move-name">${icon}${esc(name)}</div><div class="move-sub">${esc(entry.id)}</div></td>
        <td>${esc(cat)}</td>
        <td class="desc-cell">${ranges}</td>
      </tr>`;
    }).join('');
    els.aparicoes.innerHTML = `
      <div class="detail-header"><div><div class="detail-id">${esc(m.id)} ${m.nivelPMDO != null ? `(Nv. PMDO ${esc(m.nivelPMDO)})` : ''}</div><h2>${esc(m.nome)}</h2></div></div>
      <div class="card"><h3>${esc(t('mapItems'))}</h3>
        <p class="muted small">${t('mapItemsNote')}</p>
        <div class="table-wrap"><table class="moves-table"><thead><tr><th>${esc(t('items'))}</th><th>${esc(t('catLabel'))}</th><th>${esc(t('details'))}</th></tr></thead><tbody>${rows}</tbody></table></div>
      </div>`;
  }

  function selectMap(id) {
    const m = state.maps.find(x => x.id === id);
    if (!m) return;
    state.selectedMapId = id;
    document.querySelectorAll('.poke-item.active').forEach(el => el.classList.remove('active'));
    const active = document.querySelector(`.poke-item[data-key="${CSS.escape(id)}"]`);
    if (active) active.classList.add('active');
    renderMapPokemon(m);
    renderMapItems(m);
  }

  function selectPokemon(key) {
    const m = state.monstersByKey.get(key);
    if (!m) return;
    state.selectedPokemonKey = key;
    document.querySelectorAll('.poke-item.active').forEach(el => el.classList.remove('active'));
    const active = document.querySelector(`.poke-item[data-key="${CSS.escape(key)}"]`);
    if (active) active.classList.add('active');
    renderPokemonDetail(m);
    renderPokemonAppearances(m);
  }

  function selectItem(id) {
    const it = state.itemsById.get(id);
    if (!it) return;
    state.selectedItemId = id;
    document.querySelectorAll('.poke-item.active').forEach(el => el.classList.remove('active'));
    const active = document.querySelector(`.poke-item[data-key="${CSS.escape(id)}"]`);
    if (active) active.classList.add('active');
    renderItemDetail(it);
    renderItemAppearances(it);
  }

  function bindTabs() {
    document.querySelectorAll('.tab').forEach(tab => {
      tab.addEventListener('click', () => {
        document.querySelectorAll('.tab').forEach(t => { t.classList.remove('active'); t.setAttribute('aria-selected', 'false'); });
        document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
        tab.classList.add('active');
        tab.setAttribute('aria-selected', 'true');
        document.getElementById(`tab-${tab.dataset.tab}`)?.classList.add('active');
      });
    });
  }

  function applyLang() {
    document.documentElement.lang = state.lang === 'pt' ? 'pt-BR' : 'en';
    document.title = state.lang === 'pt' ? 'POMD Idle - Wiki' : 'POMD Idle - Wiki';
    const set = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
    set('titulo-wiki', t('title'));
    const sub = document.getElementById('subtitulo-wiki'); if (sub) sub.innerHTML = t('sub');
    set('link-jogo', t('back'));
    const inMaps = state.mode === 'maps';
    const inNpcs = state.mode === 'npcs';
    const inIq = state.mode === 'iq';
    set('tab-btn-dados', inNpcs ? t('npcFunction') : inMaps ? t('mapPokemon') : inIq ? t('iqEffectsByGroup') : t('data'));
    set('tab-btn-aparicoes', inNpcs ? t('npcWhere') : inMaps ? t('mapItems') : inIq ? t('iqPokemonInGroup') : t('where'));
    set('label-filtro-zona', t('zone'));
    document.querySelectorAll('.mode-btn').forEach(btn => {
      const m = btn.dataset.mode;
      btn.textContent = m === 'pokemon' ? t('pokemon') : m === 'items' ? t('items') : m === 'npcs' ? t('npc') : m === 'iq' ? t('iqMode') : t('maps');
    });
    document.querySelectorAll('.lang-btn').forEach(btn => {
      const active = btn.dataset.lang === state.lang;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    const filtersEl = document.querySelector('.filters');
    if (filtersEl) filtersEl.style.display = (inMaps || inNpcs || inIq) ? 'none' : '';
    const aparicoesTabBtn = document.getElementById('tab-btn-aparicoes');
    if (aparicoesTabBtn) aparicoesTabBtn.style.display = inIq ? 'none' : '';
    if (inIq) {
      document.querySelectorAll('.tab').forEach(t => { t.classList.remove('active'); t.setAttribute('aria-selected', 'false'); });
      document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
      document.getElementById('tab-btn-dados')?.classList.add('active');
      document.getElementById('tab-btn-dados')?.setAttribute('aria-selected', 'true');
      document.getElementById('tab-dados')?.classList.add('active');
    }
    if (state.mode === 'pokemon') {
      els.labelBusca.textContent = t('searchPokemon');
      els.busca.placeholder = t('phPokemon');
      els.labelFiltro1.textContent = t('type');
    } else if (state.mode === 'items') {
      els.labelBusca.textContent = t('searchItem');
      els.busca.placeholder = t('phItem');
      els.labelFiltro1.textContent = t('category');
    } else if (state.mode === 'npcs') {
      els.labelBusca.textContent = t('searchNpc');
      els.busca.placeholder = t('phNpc');
    } else if (state.mode === 'iq') {
      els.labelBusca.textContent = t('searchIq');
      els.busca.placeholder = t('phIq');
    } else {
      els.labelBusca.textContent = t('searchMap');
      els.busca.placeholder = t('phMap');
    }
    // refresh category labels in loaded items
    for (const it of state.items) it.category = I18N[state.lang].itemCats[it.catKey] || titleCase(it.catKey);
    populateFilters();
    renderList();
    if (state.mode === 'pokemon' && state.selectedPokemonKey) { const m=state.monstersByKey.get(state.selectedPokemonKey); if(m){ renderPokemonDetail(m); renderPokemonAppearances(m);} }
    if ((state.mode === 'items' || state.mode === 'itens') && state.selectedItemId) { const it=state.itemsById.get(state.selectedItemId); if(it){ renderItemDetail(it); renderItemAppearances(it);} }
    if (state.mode === 'maps' && state.selectedMapId) { const m=state.maps.find(x=>x.id===state.selectedMapId); if(m){ renderMapPokemon(m); renderMapItems(m);} }
    if (state.mode === 'npcs' && state.selectedNpcId) { const n=state.npcs.find(x=>x.id===state.selectedNpcId); if(n){ renderNpcDetail(n); renderNpcAppearances(n);} }
    if (state.mode === 'iq' && state.selectedIqGroup) { renderIqDetail(state.selectedIqGroup); }
  }

  function setLang(lang) {
    state.lang = lang === 'pt' ? 'pt' : 'en';
    try { localStorage.setItem('wiki_lang', state.lang); } catch(_){}
    applyLang();
  }

  function bindLang() {
    document.querySelectorAll('.lang-btn').forEach(btn => btn.addEventListener('click', () => setLang(btn.dataset.lang)));
  }

  function setMode(mode) {
    state.mode = (mode === 'itens' ? 'items' : mode);
    document.querySelectorAll('.mode-btn').forEach(b => {
      const active = b.dataset.mode === mode;
      b.classList.toggle('active', active);
      b.setAttribute('aria-selected', active ? 'true' : 'false');
    });
    els.busca.value = '';
    applyLang();
  }

  function bindMode() {
    document.querySelectorAll('.mode-btn').forEach(btn => {
      btn.addEventListener('click', () => setMode(btn.dataset.mode));
    });
  }

  async function init() {
    bindTabs();
    bindMode();
    bindLang();
    applyLang();
    els.contagem.textContent = t('loadData');
    try {
      const [monsters, skills, zones, itemSpawns, zoneFloorThemes] = await Promise.all([
        loadJson('data/monster_gen1_auto.json'),
        loadJson('data/skill_stats_auto.json'),
        loadJson('data/zone_spawns.json'),
        loadJson('data/item_spawns.json'),
        loadJson('data/zone_floor_themes.json').catch(() => ({})),
      ]);
      state.skills = skills || {};
      state.zones = zones.zonas || [];
      state.itemSpawnsZones = (itemSpawns && itemSpawns.zonas) ? itemSpawns.zonas : [];
      state.zoneFloorThemes = zoneFloorThemes || {};
      state.appearancesBySpecies = buildAppearances(zones);
      state.itemAppearancesById = buildItemAppearances(itemSpawns || zones);
      state.monsters = buildMonsters(monsters);
      state.monstersByKey = new Map(state.monsters.map(m => [m.key, m]));
      state.items = buildItems();
      state.itemsById = new Map(state.items.map(it => [it.id, it]));
      state.maps = buildMaps();
      els.busca.addEventListener('input', renderList);
      els.filtroTipo.addEventListener('change', renderList);
      els.filtroZona.addEventListener('change', renderList);
      setMode('pokemon');
    } catch (err) {
      console.error(err);
      els.contagem.textContent = 'Erro ao carregar dados.';
      els.detalhe.innerHTML = `<div class="detail-empty">Erro ao carregar a wiki: ${esc(err.message)}</div>`;
    }
  }

  init();
})();
