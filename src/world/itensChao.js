// --- ITENS NO CHÃƒO DO ANDAR ATUAL (spawn, render e coleta para a bolsa) ---
// Itens ficam em window.itensNoChao = [{ id, sprite, x, y }] (coordenadas de grid).
// Ao pisar no tile, o lÃ­der coleta e o item vai para window.inventarioJogador.

class GerenciadorItensChao {
  static EFEITOS_CONSUMIVEIS = {
 berry_oran: { tipo: "cura", valor: 30 },
 food_apple: { tipo: "cura", valor: 15 },
 berry_sitrus: { tipo: "cura", valor: 60 },
 berry_pecha: { tipo: "veneno" },
 berry_lum: { tipo: "stat_all" },
 food_apple_golden: { tipo: "cura", valor: Infinity },
 medicine_full_heal:{ tipo: "full_heal" },
 berry_leppa: { tipo: "pp", valor: 10 }
 };

  // Aliases de sprite usados em zone_spawns.json que nao sao chaves de dados.
  // O cânone usa nidoran_m/nidoran_f; os demais sao grafias antigas da especie.
  static ALIASES_ESPECIE = {
    nidoranhalo: 'nidoran_m',
    nidoran: 'nidoran_f',
    polywag: 'poliwag',
    dudodo: 'doduo',
    magnetron: 'magneton',
    mrmime: 'mr_mime'
  };

  // tiposElementais usa rotulos PT (SkillData.js); os Apricorns comparam IDs EN.
  static ELEMENTO_PT_PARA_EN = {
    NORMAL: 'normal', LUTADOR: 'fighting', FOGO: 'fire', GELO: 'ice',
    ELETRICO: 'electric', VOADOR: 'flying', PLANTA: 'grass', TERRA: 'ground',
    VENENOSO: 'poison', INSETO: 'bug', SOMBRIO: 'dark', AGUA: 'water',
    PSIQUICO: 'psychic', DRAGAO: 'dragon', PEDRA: 'rock', FANTASMA: 'ghost',
    FADA: 'fairy', METAL: 'steel'
  };

  // Berries de mudanca de tipo (canonico PMDO 0.8.12: PMDC.Dungeon.ChangeToElementEvent.TargetElement).
  // Descricao canonica: "changes the Pokemon to the X-type" (tipo unico).
  static BERRIES_ELEMENTO_CANONICAS = {
    berry_babiri: 'steel',
    berry_charti: 'rock',
    berry_chilan: 'normal',
    berry_chople: 'fighting',
    berry_coba: 'flying',
    berry_colbur: 'dark',
    berry_haban: 'dragon',
    berry_kasib: 'ghost',
    berry_kebia: 'poison',
    berry_occa: 'fire',
    berry_passho: 'water',
    berry_payapa: 'psychic',
    berry_rindo: 'grass',
    berry_roseli: 'fairy',
    berry_shuca: 'ground',
    berry_tanga: 'bug',
    berry_wacan: 'electric',
    berry_yache: 'ice'
  };

  // Sementes canônicas (PMDO 0.8.12: EdibleState/SeedState, UsageType 4).
  // Valores lidos diretamente de third_party/PMDOSetup/PMDO/Data/Item/seed_*.json.
  // RestoreBellyEvent: todas curam +3, exceto Hunger Seed (-35).
  static EFEITOS_SEMENTES = {
    seed_sleep:       { tipo: "status", status: "sleep", counter: 20, belly: 3 },
    seed_blinker:     { tipo: "status", status: "blinker", belly: 3 },
    seed_decoy:       { tipo: "status", status: "decoy", belly: 3 },
    seed_ice:         { tipo: "status", status: "freeze", counter: 20, belly: 3 },
    seed_vile:        { tipo: "stat", mudancas: [{ stat: "def", delta: -6 }, { stat: "spDef", delta: -6 }], belly: 3 },
    seed_doom:        { tipo: "level", delta: -5, belly: 3 },
    seed_joy:         { tipo: "level", delta: 1, belly: 3 },
    seed_golden:      { tipo: "level", delta: 3, belly: 3 },
    seed_warp:        { tipo: "warp", modo: "random", grupo: true, distancia: 80, afetarAlvo: true, belly: 3 },
    seed_pure:        { tipo: "warp", modo: "stairs", belly: 3 },
    seed_hunger:      { tipo: "belly", belly: -35, msg: "ficou com muita fome" },
    seed_blast:       { tipo: "explosao", belly: 3 },
    seed_ban:         { tipo: "selarGolpe", belly: 3 },
    seed_last_chance: { tipo: "lastChance", belly: 3 },
    seed_plain:       { tipo: "belly", belly: 3, msg: "comeu e ficou satisfeito" },
    seed_reviver:     { tipo: "reviver", belly: 3 },
    // Released=false no canonico: mantidos como placeholders nao utilizaveis.
    seed_spreader:    { tipo: "indisponivel", released: false },
    seed_training:    { tipo: "indisponivel", released: false },
    seed_vanish:      { tipo: "indisponivel", released: false }
  };

  static EFEITOS_GENERICOS = {"berry_apicot":[{"tipo":"stage","stat":"spDef","delta":6}],"berry_babiri":[{"tipo":"element"}],"berry_charti":[{"tipo":"element"}],"berry_chilan":[{"tipo":"element"}],"berry_chople":[{"tipo":"element"}],"berry_coba":[{"tipo":"element"}],"berry_colbur":[{"tipo":"element"}],"berry_enigma":[{"tipo":"status","status":"weakness_drain"}],"berry_ganlon":[{"tipo":"stage","stat":"def","delta":6}],"berry_haban":[{"tipo":"element"}],"berry_jaboca":[{"tipo":"status","status":"area_counter"}],"berry_kasib":[{"tipo":"element"}],"berry_kebia":[{"tipo":"element"}],"berry_leppa":[{"tipo":"pp","valor":100}],"berry_liechi":[{"tipo":"stage","stat":"atk","delta":6}],"berry_lum":[{"tipo":"full_heal"}],"berry_micle":[{"tipo":"stage","stat":"acc","delta":6}],"berry_occa":[{"tipo":"element"}],"berry_oran":[{"tipo":"cura","valor":9999}],"berry_passho":[{"tipo":"element"}],"berry_payapa":[{"tipo":"element"}],"berry_petaya":[{"tipo":"stage","stat":"spAtk","delta":6}],"berry_rindo":[{"tipo":"element"}],"berry_roseli":[{"tipo":"element"}],"berry_rowap":[{"tipo":"status","status":"area_counter"}],"berry_salac":[{"tipo":"stage","stat":"spd","delta":3}],"berry_shuca":[{"tipo":"element"}],"berry_sitrus":[{"tipo":"status","status":"regeneration"}],"berry_starf":[{"tipo":"stage","stat":"spd","delta":2},{"tipo":"stage","stat":"atk","delta":2},{"tipo":"stage","stat":"def","delta":2},{"tipo":"stage","stat":"spAtk","delta":2},{"tipo":"stage","stat":"spDef","delta":2}],"berry_tanga":[{"tipo":"element"}],"berry_wacan":[{"tipo":"element"}],"berry_yache":[{"tipo":"element"}],"boost_calcium":[{"tipo":"vitamin"}],"boost_carbos":[{"tipo":"vitamin"}],"boost_hp_up":[{"tipo":"vitamin"}],"boost_iron":[{"tipo":"vitamin"}],"boost_nectar":[{"tipo":"vitamin"}],"boost_protein":[{"tipo":"vitamin"}],"boost_zinc":[{"tipo":"vitamin"}],"food_apple":[{"tipo":"cura","valor":15}],"food_apple_big":[{"tipo":"cura","valor":60}],"food_apple_golden":[{"tipo":"cura","valor":9999}],"food_apple_huge":[{"tipo":"cura","valor":100}],"food_apple_perfect":[{"tipo":"cura","valor":120}],"food_banana":[{"tipo":"cura","valor":20}],"food_banana_big":[{"tipo":"cura","valor":50}],"food_banana_golden":[{"tipo":"cura","valor":9999}],"food_chestnut":[{"tipo":"cura","valor":30}],"food_grimy":[{"tipo":"cura","valor":15},{"tipo":"mensagem","msg":"tinha um gosto horrÝvel"}],"gummi_black":[{"tipo":"gummi"}],"gummi_blue":[{"tipo":"gummi"}],"gummi_brown":[{"tipo":"gummi"}],"gummi_clear":[{"tipo":"gummi"}],"gummi_foul":[{"tipo":"level","delta":1}],"gummi_gold":[{"tipo":"gummi"}],"gummi_grass":[{"tipo":"gummi"}],"gummi_gray":[{"tipo":"gummi"}],"gummi_green":[{"tipo":"gummi"}],"gummi_magenta":[{"tipo":"gummi"}],"gummi_orange":[{"tipo":"gummi"}],"gummi_pink":[{"tipo":"gummi"}],"gummi_purple":[{"tipo":"gummi"}],"gummi_red":[{"tipo":"gummi"}],"gummi_royal":[{"tipo":"gummi"}],"gummi_silver":[{"tipo":"gummi"}],"gummi_sky":[{"tipo":"gummi"}],"gummi_white":[{"tipo":"gummi"}],"gummi_wonder":[{"tipo":"vitamin"},{"tipo":"cura","valor":20}],"gummi_yellow":[{"tipo":"gummi"}],"herb_mental":[{"tipo":"remove_status","status":"taunted"},{"tipo":"remove_status","status":"encore"},{"tipo":"remove_status","status":"torment"},{"tipo":"remove_status","status":"disable"},{"tipo":"status","status":"mental_charged"}],"herb_power":[{"tipo":"status","status":"power_charged"}],"herb_white":[{"tipo":"reset_neg_stats"},{"tipo":"reset_neg_stats"},{"tipo":"reset_neg_stats"},{"tipo":"reset_neg_stats"},{"tipo":"reset_neg_stats"},{"tipo":"reset_neg_stats"},{"tipo":"reset_neg_stats"},{"tipo":"status","status":"stat_charged"}],"medicine_amber_tear":[{"tipo":"status","status":"recruit_boost"}],"medicine_dire_hit":[{"tipo":"status","status":"focus_energy"}],"medicine_elixir":[{"tipo":"pp","valor":10}],"medicine_full_heal":[{"tipo":"full_heal"}],"medicine_full_restore":[{"tipo":"cura","valor":9999},{"tipo":"full_heal"}],"medicine_guard_spec":[{"tipo":"status","status":"mist"}],"medicine_max_elixir":[{"tipo":"pp","valor":100}],"medicine_max_potion":[{"tipo":"cura","valor":9999}],"medicine_potion":[{"tipo":"cura","valor":9999}],"medicine_x_accuracy":[{"tipo":"stage","stat":"acc","delta":2}],"medicine_x_attack":[{"tipo":"stage","stat":"atk","delta":2}],"medicine_x_defense":[{"tipo":"stage","stat":"def","delta":2}],"medicine_x_speed":[{"tipo":"stage","stat":"spd","delta":2}],"medicine_x_sp_atk":[{"tipo":"stage","stat":"spAtk","delta":2}],"medicine_x_sp_def":[{"tipo":"stage","stat":"spDef","delta":2}],"elixir":[{"tipo":"pp","valor":10}],"max_elixir":[{"tipo":"pp","valor":100}]};

constructor() {
 this.itens = [];
 this.imgCache = {};
 this._poolIds = null; // ids sorteÃ¡veis (Released com sprite vÃ¡lido), cacheado
 window.itensNoChao = this.itens;
 // Fonte canÃ´nica do minimap (item 4): pontinho azul-ciano lÃª window.listaItens
 window.listaItens = this.itens;
 if (!Array.isArray(window.inventarioJogador)) window.inventarioJogador = [];

 // Suporte de teste: ?give=<id> (ex.: ammo_stick, orb_rebound) adiciona o item a bolsa ao iniciar o jogo
 try {
  if (typeof window !== "undefined" && typeof location !== "undefined") {
   const give = new URLSearchParams(location.search || "").get("give");
   if (give) {
    const key = "__giveItemAplicado_" + String(give);
    const tentar = () => {
     try {
      if (window[key]) return;
      if (!window.jogoIniciado || !this.adicionarAoInventario) { setTimeout(tentar, 300); return; }
      const ok = this.adicionarAoInventario(String(give), 1);
      if (ok) {
       window[key] = true;
       const nome = (typeof this._nomeItemUso === "function") ? this._nomeItemUso(give) : String(give);
       window.hud?.enviarMensagemLog(` ITEM DE TESTE: <b>${nome}</b> adicionado a bolsa.`);
      } else { setTimeout(tentar, 300); }
     } catch (_) { setTimeout(tentar, 500); }
    };
    setTimeout(tentar, 300);
   }
  }
 } catch (_) {}

 // Drop table do chÃ£o de andares (item 4 do ROADMAP) â€” Released com sprite confirmado,
 // mais o extra manual berry_pecha (Released: false no dump, mas o projeto tem o sprite).
 // berry_lum: cura QUALQUER status; medicine_full_heal: cura HP total + qualquer status.
 // O conjunto dÃ¡ ao jogador controlo sobre estes efeitos do mapa.
 this.dropTable = [
 { id: "berry_oran", nome: "Fruta Oran", peso: 25 },
 { id: "food_apple", nome: "Maca", peso: 20 },
 { id: "berry_sitrus", nome: "Fruta Citrica", peso: 15 },
 { id: "berry_leppa", nome: "Fruta Leppa", peso: 12 },
 { id: "berry_pecha", nome: "Fruta Pecha", peso: 12 },
 { id: "berry_lum", nome: "Fruta Lum", peso: 10 },
 { id: "medicine_full_heal", nome: "Cura Total", peso: 2 },
 { id: "food_apple_golden", nome: "Maca Dourada", peso: 2 }
 ];
 }

 _randInt(min, max) {
  const a = Math.floor(Number(min) || 0); const b = Math.floor(Number(max) || 0);
  const lo = Math.min(a,b), hi = Math.max(a,b);
  return lo + Math.floor(Math.random() * (hi - lo + 1));
 }
 _pesoRange(nodes, piso) {
  for (const n of (Array.isArray(nodes)?nodes:[])) {
    const r = n && n.range ? n.range : (n && n.Range ? n.Range : n);
    const min = Number(r?.min ?? r?.Min ?? 0), max = Number(r?.max ?? r?.Max ?? 9999);
    if (piso >= min && piso <= max) return Math.max(0, Number(n?.rate ?? n?.Item ?? n?.value ?? 0) || 0);
  }
  return 0;
 }
 _sortearPonderado(lista, getPeso) {
  const arr = Array.isArray(lista)?lista:[]; let total=0;
  const pesos = arr.map(it => { const p=Math.max(0, Number(getPeso(it))||0); total+=p; return p; });
  if (total<=0) return null;
  let r=Math.random()*total;
  for (let i=0;i<arr.length;i++){ r-=pesos[i]; if(r<=0) return arr[i]; }
  return arr[arr.length-1]||null;
 }
 _obterSpawnCanonico(andarAtual) {
  try {
    const andar=Math.max(1, Number(andarAtual)||1), piso=andar-1;
    const zl=window.zoneLoader; if(!zl) return null;
    const zona = typeof zl.zonaDoAndar==='function' ? zl.zonaDoAndar(andar) : null;
    const sp = typeof zl.itemSpawnsDoAndar==='function' ? zl.itemSpawnsDoAndar(zona, andar) : null;
    if(!sp || !sp.itemStep || !sp.itemStep.cats) return null;
    return { zona, piso, sp };
  } catch(_) { return null; }
 }
 _itemValidoParaSpawn(id) {
  if(!id || id==='empty' || id==='money') return false;
  const it = (window.ITENS_PMDO||{})[id];
  return !!(it && it.sprite && String(it.sprite).trim()!=='');
 }
 _sortearItemCanonico(cats, piso) {
  const entradas = Object.entries(cats||{}).map(([cat,data]) => ({cat,data,pesoCat:this._pesoRange(data?.rates,piso)}))
    .filter(e => e.pesoCat>0 && Array.isArray(e.data?.items) && e.data.items.length);
  const catEscolhida = this._sortearPonderado(entradas, e=>e.pesoCat);
  if(!catEscolhida) return null;
  const itensValidos = catEscolhida.data.items.filter(it => {
    const min=Number(it?.min ?? 0), max=Number(it?.max ?? 9999);
    return piso>=min && piso<=max && this._itemValidoParaSpawn(it.id);
  });
  const escolhido = this._sortearPonderado(itensValidos, it=>it.rate);
  if(!escolhido) return null;
  return { id:String(escolhido.id), amount:Math.max(0, Number(escolhido.amount)||0), cat:catEscolhida.cat };
 }
 _calcularQtdItensCanonica(piso, cats, dueItems) {
  if (dueItems && Number.isFinite(Number(dueItems.min))) {
    const min = Math.max(0, Number(dueItems.min) || 0);
    const max = Math.max(min, Number(dueItems.max) || min);
    return this._randInt(min, max);
  }
  const nCats = Object.keys(cats||{}).length;
  const base = 4 + Math.floor(piso / 3);
  const bonus = Math.min(3, Math.floor(nCats / 4));
  return Math.max(3, Math.min(10, base + bonus));
 }
 _spawnMoneyCanonico(moneyStep, piso) {
  if(!moneyStep) return [];
  const start=this._randInt(moneyStep.startMin,moneyStep.startMax);
  const add=this._randInt(moneyStep.addMin,moneyStep.addMax);
  let total=Math.max(0, start + add*piso);
  const divMin=Math.max(1, Number(moneyStep.divMin)||2);
  const divMax=Math.max(divMin, Number(moneyStep.divMax)||5);
  const piles=this._randInt(divMin, divMax);
  const out=[]; let restante=total;
  for(let i=0;i<piles;i++){
    const left=piles-i; const avg=Math.max(1, Math.floor(restante/left));
    const variacao=Math.max(1, Math.floor(avg*0.35));
    let amt = (i===piles-1) ? restante : this._randInt(Math.max(1,avg-variacao), avg+variacao);
    amt = Math.max(1, Math.min(restante, amt)); restante -= amt;
    out.push({ id:'money', isMoney:true, amount:amt, sprite:'Money_Yellow', nome:'Poke' });
    if(restante<=0) break;
  }
  return out;
 }

 _garantirPool() {
 if (this._poolIds) return this._poolIds;
 const db = window.ITENS_PMDO || {};
 this._poolIds = Object.keys(db).filter(id => {
 if (id === "empty") return false;
 const it = db[id];
 return it && it.sprite && String(it.sprite).trim() !== "";
 });
 return this._poolIds;
 }

 _obterImg(sprite) {
 if (!sprite) return null;
 if (!this.imgCache[sprite]) {
 const img = new Image();
 img.src = "assets/itens/" + sprite + ".png";
 this.imgCache[sprite] = img;
 }
 return this.imgCache[sprite];
 }

 limpar() {
 this.itens.length = 0;
 window.itensNoChao = this.itens;
 // Fonte canÃ´nica do minimap (item 4): pontinho azul-ciano lÃª window.listaItens
 window.listaItens = this.itens;
 }

 // Sorteia uma entrada da drop table ponderada (fallback local)
 _sortearDrop() {
 const db = window.ITENS_PMDO || {};
 const pool = this.dropTable.filter(e => { const it = db[e.id]; return !!(it && it.sprite && String(it.sprite).trim() !== ''); });
 return this._sortearPonderado(pool, e => e.peso);
 }

 // Popula o andar com itens no ch?o.
 // Can?nico (PMDO): ItemSpawnZoneStep define categorias/rates por piso; MoneySpawnZoneStep define dinheiro.
 // Aproxima??o: usa data/item_spawns.json gerado do PMDO; se ausente, usa dropTable local.
 spawnDoAndar(andarAtual = window.andarAtual || 1) {
 this.limpar();
 const andar = Math.max(1, Number(andarAtual) || 1);
 const canon = this._obterSpawnCanonico(andar);
 let colocados = 0, tentativas = 0;

 const colocar = (itemBase) => {
  for (let t = 0; t < 120; t++) {
    const tile = this._acharTileAleatorioDoChao();
    if (!tile) return false;
    const item = Object.assign({ x: tile.x, y: tile.y, gridX: tile.x, gridY: tile.y }, itemBase);
    this.itens.push(item);
    colocados++;
    return true;
  }
  return false;
 };

 if (canon && canon.sp && canon.sp.itemStep) {
  const piso = canon.piso;
  const cats = canon.sp.itemStep.cats || {};
  const temCategorias = Object.keys(cats).length > 0;
  const qtd = temCategorias ? this._calcularQtdItensCanonica(piso, cats, canon.sp.dueItems) : 0;
  while (colocados < qtd && tentativas < 400) {
    tentativas++;
    const entrada = this._sortearItemCanonico(cats, piso);
    if (!entrada) break;
    const db = window.ITENS_PMDO[entrada.id] || {};
    colocar({ id: entrada.id, sprite: db.sprite || '', amount: entrada.amount || 0, catSpawn: entrada.cat });
  }
  // Dinheiro (PMDO MoneySpawnZoneStep + TerminalSpawnStep MoneyDivSpawner)
  const piles = this._spawnMoneyCanonico(canon.sp.moneyStep, piso);
  for (const p of piles) {
    if (tentativas++ > 500) break;
    colocar(p);
  }
  // Itens extras declarados por SpreadStepZoneStep / SpreadStepRangeZoneStep do andar (B4)
  try {
    const zfp = window.zoneFloorPlan;
    if (canon.zona && zfp && typeof zfp.obterPassosEspeciais === 'function') {
      const esp = zfp.obterPassosEspeciais(canon.zona.id, andar, 0);
      for (const ex of (esp.extraItems || [])) {
        if (!ex || ex.isMoney || !this._itemValidoParaSpawn(ex.value)) continue;
        const chance = Number.isFinite(Number(ex.chance)) ? Number(ex.chance) : 100;
        if (Math.random() * 100 >= chance) continue;
        const db = window.ITENS_PMDO[ex.value] || {};
        colocar({ id: ex.value, sprite: db.sprite || '', amount: ex.amount || 0, catSpawn: 'zone_extra' });
      }
    }
  } catch (_) {}
 } else {
  const qtd = 4 + Math.min(3, Math.floor((andar - 1) / 2));
  while (colocados < qtd && tentativas < 200) {
    tentativas++;
    const entrada = this._sortearDrop();
    if (!entrada) break;
    const db = window.ITENS_PMDO[entrada.id] || {};
    colocar({ id: entrada.id, sprite: db.sprite || '', amount: 0 });
  }
 }

 if (window.hud && colocados > 0) {
  window.hud.enviarMensagemLog(` <b>${colocados} ${colocados === 1 ? 'item' : 'itens'}</b> no chão deste andar!`);
 }
 return colocados;
 }

 _acharTileAleatorioDoChao() {
 if (!window.dungeon) return null;
 const mapa = window.dungeon.mapaAtual;
 const larg = (mapa && Number(mapa.largura)) || 42;
 const alt = (mapa && Number(mapa.altura)) || 32;
 // Varre no mÃ¡ximo N tentativas um tile aleatÃ³rio de chÃ£o livre
 for (let t = 0; t < 300; t++) {
 const x = Math.floor(Math.random() * larg);
 const y = Math.floor(Math.random() * alt);
 if (this._tileLivreParaItem(x, y)) return { x, y };
 }
 return null;
 }

 // Coleta um item especifico do chao (sem id-check de quem coleta; mesmo vao de usar em NPC com FindItemPlan)
 // Retorna o objeto coletado (ou null se nao houver nada ali)
 coletarItemNoChao(x, y) {
  const idx = this.itens.findIndex(it => it.x === x && it.y === y);
  if (idx === -1) return null;
  const item = this.itens[idx];
  this.itens.splice(idx, 1);
  return item;
 }

 // Dropa um item num SQM especifico (ex.: NPC morto larga o item equipado).
 // O item fica no chao como qualquer outro (coletavel pelo lider pisar na casa).
 largarItemNoChao(x, y, id) {
 if (!id || !window.dungeon) return false;
 const gx = Math.trunc(Number(x));
 const gy = Math.trunc(Number(y));
 // Regras canonicas de TerrainData (ItemAllow / ItemLand):
 // - wall/unbreakable (Forbid): nao permite dropar
 // - pit/floor_cloud (Fall): cai no abismo e some
 // - lava (Destroy): queima e some
 if (typeof window !== 'undefined' && window.terreno && typeof window.terreno.avaliarPousoItem === 'function') {
  const pouso = window.terreno.avaliarPousoItem(gx, gy);
  if (pouso.acao === 'forbid') return false;
  if (pouso.acao === 'fall' || pouso.acao === 'destroy') {
   const dbLost = (window.ITENS_PMDO && window.ITENS_PMDO[id]) || null;
   const nomeLost = dbLost ? ((dbLost.nomePt && dbLost.nomePt.trim()) || dbLost.nomeEn || id) : id;
   const verbo = pouso.acao === 'destroy' ? 'queimou na lava' : 'caiu no abismo';
   try { window.hud?.enviarMensagemLog?.(`<b>${nomeLost}</b> ${verbo} e desapareceu!`); } catch (_) {}
   return false;
  }
 } else if (!window.dungeon.isChao(gx, gy)) {
  return false; // SQM de parede/escada: nao dropa em lugar impossivel
 }
 const db = (window.ITENS_PMDO && window.ITENS_PMDO[id]) || null;
 const item = { id: String(id), sprite: (db && db.sprite) || '', x: gx, y: gy, gridX: gx, gridY: gy };
 this.itens.push(item);
 return true;
 }

 obterCapacidadeBolsa() {
 const cap = Number(window.capacidadeBolsa);
 if (Number.isFinite(cap) && cap > 0) return Math.floor(cap);
 if (window.rankSystem && typeof window.rankSystem.capacidade === "function") {
  const capRank = Number(window.rankSystem.capacidade());
  if (Number.isFinite(capRank) && capRank > 0) return Math.floor(capRank);
 }
 return (window.menuBolsa && Number(window.menuBolsa.capacidade) > 0) ? Math.floor(window.menuBolsa.capacidade) : 20;
 }

 inventarioCheio() {
 if (!Array.isArray(window.inventarioJogador)) window.inventarioJogador = [];
 return window.inventarioJogador.length >= this.obterCapacidadeBolsa();
 }

 // Adiciona item ao inventÃ¡rio real (empilha por id quando jÃ¡ existe).
 // Retorna false se a bolsa estiver cheia e o item for um novo slot.
  adicionarAoInventario(id, qtd = 1, opts = {}) {
  if (!id) return false;
  id = String(id);
  if (!Array.isArray(window.inventarioJogador)) window.inventarioJogador = [];
  const db = (window.ITENS_PMDO && window.ITENS_PMDO[id]) || null;
  const sprite = db ? (db.sprite || "") : "";
  const shopUnpaid = !!(opts && opts.shopUnpaid);
  const shopPrice = Math.max(0, Math.floor(Number(opts && opts.shopPrice) || 0));
  let restante = Math.max(1, Math.trunc(Number(qtd) || 1));

  const tabela = window.MAXSTACK_ITENS_PMDO;
  const temMaxStack = !!(tabela && Object.prototype.hasOwnProperty.call(tabela, id));
  const bruto = temMaxStack ? Number(tabela[id]) : NaN;
  // ItemData.cs: MaxStack > 1 limita a pilha; 0 e unstackable, -1 e infinite use.
  // O gerador local normaliza valores <= 0 para 0. Sem tabela, mantem o empilhamento antigo.
  const maxStack = !temMaxStack ? Infinity
   : (Number.isFinite(bruto) && bruto > 1 ? Math.floor(bruto) : 1);
  // Item de loja nao pago nunca e mesclado com slot ja pago.
  const permitePilha = !shopUnpaid && maxStack > 1;
  const capacidade = this.obterCapacidadeBolsa();
  const slotsLivres = Math.max(0, capacidade - window.inventarioJogador.length);
  const porSlotNovo = shopUnpaid ? 1 : (Number.isFinite(maxStack) ? maxStack : restante);
  const existenteAntigo = !shopUnpaid
   ? window.inventarioJogador.find(it => it && it.id === id) : null;

  // Calcula o espaco antes de mutar: com qtd > 1 a operacao e atomica.
  let espaco = slotsLivres * porSlotNovo;
  if (permitePilha) {
   for (const it of window.inventarioJogador) {
    if (!it || it.id !== id || it.shopUnpaid) continue;
    const atual = Math.max(0, Math.trunc(Number(it.qtd) || 0));
    espaco += Math.max(0, maxStack - atual);
   }
  } else if (!temMaxStack && existenteAntigo) {
   espaco += restante;
  }
  if (restante > espaco) return false;

  if (permitePilha) {
   for (const it of window.inventarioJogador) {
    if (restante <= 0) break;
    if (!it || it.id !== id || it.shopUnpaid) continue;
    const atual = Math.max(0, Math.trunc(Number(it.qtd) || 0));
    const cabem = maxStack - atual;
    if (cabem <= 0) continue;
    const acrescentar = Math.min(restante, cabem);
    it.qtd = atual + acrescentar;
    restante -= acrescentar;
   }
  } else if (!temMaxStack && existenteAntigo) {
   existenteAntigo.qtd = (existenteAntigo.qtd || 0) + restante;
   restante = 0;
  }
  while (restante > 0) {
   if (window.inventarioJogador.length >= capacidade) return false;
   const quantidade = Number.isFinite(porSlotNovo) ? Math.min(restante, porSlotNovo) : restante;
   const slot = { id, sprite, qtd: quantidade };
   if (shopUnpaid && shopPrice > 0) { slot.shopUnpaid = true; slot.shopPrice = shopPrice; }
   window.inventarioJogador.push(slot);
   restante -= quantidade;
  }
  // Garante que a bolsa tenha o icone em cache
  if (window.menuBolsa && typeof window.menuBolsa._obterImgItem === "function") {
  window.menuBolsa._obterImgItem(sprite);
  }
  // Registro best-effort para o relatorio da dungeon (item coletado e depois usado continua na tela).
  try { window.snapshotDungeon?.registrarItem?.(id, qtd); } catch (_) { /* registro nunca impede a coleta */ }
  return true;
  }


  obterItemEm(x, y) {
    if (!Array.isArray(this.itens)) return null;
    return this.itens.find(it => it && it.x === x && it.y === y) || null;
  }

  ehComestivel(id) {
    return !!(GerenciadorItensChao.EFEITOS_CONSUMIVEIS && GerenciadorItensChao.EFEITOS_CONSUMIVEIS[String(id || '')]);
  }

  removerDoChao(itemOuX, y) {
    if (!Array.isArray(this.itens)) return false;
    let idxItem = -1;
    if (itemOuX && typeof itemOuX === 'object') {
      idxItem = this.itens.indexOf(itemOuX);
      if (idxItem === -1 && Number.isFinite(itemOuX.x) && Number.isFinite(itemOuX.y)) {
        idxItem = this.itens.findIndex(it => it && it.x === itemOuX.x && it.y === itemOuX.y && (!itemOuX.id || it.id === itemOuX.id));
      }
    } else if (Number.isFinite(itemOuX) && Number.isFinite(y)) {
      idxItem = this.itens.findIndex(it => it && it.x === itemOuX && it.y === y);
    }
    if (idxItem === -1) return false;
    this.itens.splice(idxItem, 1);
    return true;
  }

 // Coleta item no tile (x,y), se houver. Chamado ao l?der aterrissar no SQM.
 // Canonico DSceneMap.cs:227-238 (ArriveOnTile): item.IsMoney pode ser coletado
 // por qualquer membro da ExplorerTeam, sem exigir espaco na bolsa nem abrir
 // prompt. Usado pelos aliados ao aterrissar no SQM.
 possuiDinheiroNo(x, y) {
  return this.itens.some(it => it && it.x === x && it.y === y && (it.isMoney || it.id === 'money'));
 }

 coletarDinheiroNo(x, y) {
  const idx = this.itens.findIndex(it => it && it.x === x && it.y === y && (it.isMoney || it.id === 'money'));
  if (idx === -1) return false;
  const item = this.itens[idx];
  const amt = this._quantidadeMoeda(this._atorItem(), Math.max(1, Number(item.amount) || 0));
  window.ouro = Math.max(0, Math.floor(Number(window.ouro) || 0) + amt);
  const el = document.getElementById('txt-ouro'); if (el) el.innerText = String(window.ouro);
  this.itens.splice(idx, 1);
  window.hud?.enviarMensagemLog?.(` Pegou <b style="color:#ffd700">${amt}</b> Poke!`);
  return true;
 }

 tentarColetarNo(x, y, opts = {}) {
 const idx = this.itens.findIndex(it => it.x === x && it.y === y);
 if (idx === -1) return false;
 const item = this.itens[idx];
 const db = window.ITENS_PMDO && window.ITENS_PMDO[item.id];
 const nome = (item.isMoney || item.id === 'money') ? (Math.max(1, Number(item.amount)||0) + ' Poke') : (window.obterNomeItemPorIdioma ? window.obterNomeItemPorIdioma(item) : (db ? ((db.nomePt && db.nomePt.trim()) || db.nomeEn || item.id) : item.id));
 const shop = window.shopSystem;
 const emLoja = !!(shop && typeof shop.obterItemLoja === 'function' && shop.obterItemLoja(x, y));

 if (item.isMoney || item.id === 'money') {
   const amt = this._quantidadeMoeda(this._atorItem(), Math.max(1, Number(item.amount) || 0));
   window.ouro = Math.max(0, Math.floor(Number(window.ouro) || 0) + amt);
   const el = document.getElementById('txt-ouro'); if (el) el.innerText = String(window.ouro);
   this.itens.splice(idx, 1);
   window.hud?.enviarMensagemLog?.(` Pegou <b style="color:#ffd700">${amt}</b> Poke!`);
   return true;
 }

  const precoLoja = (emLoja && !shop.thief) ? Math.max(0, Number(item.price || item.shopPrice) || 0) : 0;
  // Aliado controlado nao decide compra: sem prompt e sem carrinho, o item fica no chao.
  if (precoLoja > 0 && opts.naoColetarDaLoja) return false;
  if (precoLoja > 0 && !opts.naoAbrirMenu) {
    if (window.menuGround?.abrir) window.menuGround.abrir('item_loja', { id: item.id, x, y, nome, price: precoLoja });
    return false;
  }
  const adicionado = this.adicionarAoInventario(item.id, 1, (precoLoja > 0) ? { shopUnpaid: true, shopPrice: precoLoja } : undefined);
  if (!adicionado) {
    window.hud?.enviarMensagemLog?.(` Nao foi possivel guardar <b>${nome}</b>: bolsa cheia ou pilhas no limite. ${opts.naoAbrirMenu ? '' : 'Pressione F/ENTER para tentar pegar pelo menu GROUND.'}`);
    if (!opts.naoAbrirMenu && window.menuGround?.abrir) window.menuGround.abrir(emLoja ? 'item_loja' : 'item_cheio', { id: item.id, x, y, nome, price: item.price || item.shopPrice || 0 });
    return false;
  }
  if (precoLoja > 0) {
    try { shop.registrarCarrinhoItem?.(item, x, y, precoLoja); } catch (_) {}
  }
  this.itens.splice(idx, 1);
  if (emLoja) try { shop.limparRegistroItem(x, y); } catch (_) {}
  if (precoLoja > 0) {
    window.hud?.enviarMensagemLog?.(` Pegou <b>${nome}</b> (${precoLoja} ouro). Fale com o Kecleon para pagar.`);
  } else {
    window.hud?.enviarMensagemLog?.(` Coletou <b>${nome}</b>.`);
  }
  return true;
 }

 // API usada pelo menu GROUND (opÃ§Ã£o "PICK UP" com a bolsa cheia)
 tentarPegarNoChao(item) {
 if (!item || item.x == null || item.y == null) return false;
 // Tenta coletar de novo â€” na bolsa cheia o item permanece no chÃ£o (retorna false)
 return this.tentarColetarNo(item.x, item.y, { naoAbrirMenu: true });
 }


  // Roubo de item de loja: pega o item sem pagar e marca thief (canonico PMDO: sair/roubar loja).
 tentarRoubarItemLoja(item) {
  if (!item || item.x == null || item.y == null) return false;
  const x = item.x, y = item.y;
  const db = window.ITENS_PMDO && window.ITENS_PMDO[item.id];
  const nome = window.obterNomeItemPorIdioma ? window.obterNomeItemPorIdioma(item) : (db ? ((db.nomePt && String(db.nomePt).trim()) || db.nomeEn || item.id) : (item.id || 'Item'));
  const shop = window.shopSystem;
  const emLoja = !!(shop && typeof shop.obterItemLoja === 'function' && shop.obterItemLoja(x, y));
  if (!emLoja) { window.hud?.enviarMensagemLog?.(' <b>' + nome + '</b> nao e um item da loja.'); return false; }
  if (shop.thief) { window.hud?.enviarMensagemLog?.(' A loja ja foi roubada.'); return false; }
  if (this.inventarioCheio()) { window.hud?.enviarMensagemLog?.(' A bolsa esta cheia! Nao foi possivel roubar <b>' + nome + '</b>.'); return false; }
  const ok = this.adicionarAoInventario(item.id, 1);
  if (!ok) return false;
  this.removerDoChao(item);
  try { shop.limparRegistroItem(x, y); } catch (_) {}
  try { shop.marcarThief('item roubado'); } catch (_) {}
  window.hud?.enviarMensagemLog?.(' Voce roubou <b>' + nome + '</b>!'); return true;
 }

 _tileLivreParaItem(x, y) {
 if (!window.dungeon) return false;
 if (!window.dungeon.isChao(x, y)) return false;
 // Evita escada e, em mapas com múltiplas salas, a sala inteira da escada.
 // Em mapa de sala única (ex.: debug 30x30), bloquear a sala inteira impediria qualquer item.
 if (typeof window.dungeon.ehEscada === "function" && window.dungeon.ehEscada(x, y)) return false;
 const mapa = window.dungeon.mapaAtual;
 const esc = mapa?.escada || window.escadaGrid;
 if (esc && Array.isArray(mapa?.salas) && mapa.salas.length > 1) {
  const salaEsc = mapa.salas.find(s => esc.x >= s.x && esc.x < s.x + s.w && esc.y >= s.y && esc.y < s.y + s.h);
  if (salaEsc && x >= salaEsc.x && x < salaEsc.x + salaEsc.w && y >= salaEsc.y && y < salaEsc.y + salaEsc.h) return false;
 }
 if (window.dungeon.obterAtorEm(x, y)) return false;
 if (Array.isArray(window.listaInimigos) && window.listaInimigos.some(e => e && e.gridX === x && e.gridY === y && !e.estaMorrendo)) return false;
 const lider = window.player || window.player;
 if (lider && lider.gridX === x && lider.gridY === y) return false;
 if (this.itens.some(it => it.x === x && it.y === y)) return false;
 return true;
 }

 _acharTileAoLadoDoLider() {
 if (!window.player && !window.player) return null;
 const lider = window.player || window.player;
 const px = lider.gridX, py = lider.gridY;
 // 8 vizinhos embaralhados, depois anÃ©is 2-3
 const viz = [];
 for (let dy = -1; dy <= 1; dy++) {
 for (let dx = -1; dx <= 1; dx++) {
 if (dx === 0 && dy === 0) continue;
 viz.push({ x: px + dx, y: py + dy });
 }
 }
 for (let i = viz.length - 1; i > 0; i--) {
 const j = Math.floor(Math.random() * (i + 1));
 [viz[i], viz[j]] = [viz[j], viz[i]];
 }
 for (const c of viz) if (this._tileLivreParaItem(c.x, c.y)) return c;
 for (let r = 2; r <= 3; r++) {
 for (let dy = -r; dy <= r; dy++) {
 for (let dx = -r; dx <= r; dx++) {
 if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
 const c = { x: px + dx, y: py + dy };
 if (this._tileLivreParaItem(c.x, c.y)) return c;
 }
 }
 }
 return null;
 }

 // Gera um item aleatÃ³rio (do database PMDO) no chÃ£o ao lado do lÃ­der
 // Remove N unidades do inventÃ¡rio (decrementa a pilha; apaga o slot se zerar)
 removerDoInventario(id, qtd = 1) {
 if (!Array.isArray(window.inventarioJogador)) window.inventarioJogador = [];
 const idx = window.inventarioJogador.findIndex(it => it.id === id);
 if (idx === -1) return false;
 const it = window.inventarioJogador[idx];
 it.qtd = (it.qtd || 1) - qtd;
 if (it.qtd <= 0) window.inventarioJogador.splice(idx, 1);
 return true;
 }

 _nomeItemUso(id) {
 const db = window.ITENS_PMDO && window.ITENS_PMDO[id];
 const idioma = (typeof window !== "undefined" && window.idiomaItens) === "en" ? "en" : "pt";
 if (db) {
 const pt = (db.nomePt || "").trim();
 const en = (db.nomeEn || "").trim();
 return idioma === "en" ? (en || pt || id) : (pt || en || id);
 }
 return id;
 }

 // Cura total ou parcial do ator da vez; retorna a quantidade efetivamente restaurada
 _atorItem() { return window.obterAtorControlado?.() || window.player; }
 // coin_watcher: aumenta a quantidade de Poke encontrada no chao.
 _quantidadeMoeda(ator, amt) {
  let quantidade = Math.max(1, Number(amt) || 0);
  if (typeof window !== 'undefined' && window.iqSkillsHooks
   && typeof window.iqSkillsHooks.aplicar === 'function') {
   const ctx = { quantidade };
   window.iqSkillsHooks.aplicar('coletarMoeda', ator || this._atorItem(), ctx);
   quantidade = Math.max(1, Math.trunc(Number(ctx.quantidade) || quantidade));
  }
  return quantidade;
 }
 // Dano de item arremessado, com power_pitcher aplicado pelo registrador.
 _danoArremesso(usuario, base, id, alvo) {
  let dano = Math.max(1, Number(base) || 0);
  if (typeof window !== 'undefined' && window.iqSkillsHooks
   && typeof window.iqSkillsHooks.aplicar === 'function') {
   const ctx = { dano, id: String(id || ''), usuario, alvo };
   window.iqSkillsHooks.aplicar('danoArremesso', usuario, ctx);
   dano = Math.max(1, Math.trunc(Number(ctx.dano) || dano));
  }
  return dano;
 }
 // nature_gifter: reaplica os efeitos simples de Berry/Semente aos companheiros.
 _espalharEfeitoConsumivel(fx, aliado) {
  if (!aliado || aliado.estaMorrendo) return false;
  let aplicou = false;
  for (const e of (Array.isArray(fx) ? fx : [])) {
   if (e.tipo === 'cura') {
    const val = Number(e.valor) >= 9999 ? Infinity : Math.max(1, Number(e.valor||20));
    aplicou = this._curarAtorComQuantia(val, aliado) > 0 || aplicou;
   } else if (e.tipo === 'pp') {
    const val = Math.max(1, Number(e.valor||10));
    if (window.skillSchema && typeof window.skillSchema.restaurarCargaSkill === 'function'
     && Array.isArray(aliado.learnedSkillIds)) {
     for (const sk of aliado.learnedSkillIds) {
      const r = window.skillSchema.restaurarCargaSkill(aliado, sk, val);
      if (r && r.ok && r.restaurado > 0) aplicou = true;
     }
    }
   } else if (e.tipo === 'status' && String(e.status||'')) {
    try {
     if (window.statusEngine?.aplicarStatus) window.statusEngine.aplicarStatus(aliado, String(e.status), {silencioso:true});
     else aliado.statusAtual = String(e.status);
     aplicou = true;
    } catch (_) {}
   } else if (e.tipo === 'stage' && window.statStageEngine?.aplicarEstagio) {
    try { window.statStageEngine.aplicarEstagio(aliado, e.stat, e.delta, {silencioso:true}); aplicou = true; } catch (_) {}
   } else if (e.tipo === 'full_heal' && aliado.statusAtual) {
    try {
     if (window.statusEngine?.removerStatus) window.statusEngine.removerStatus(aliado, aliado.statusAtual, {silencioso:true});
     else aliado.statusAtual = null;
     aplicou = true;
    } catch (_) {}
   }
  }
  return aplicou;
 }
 _curarAtorComQuantia(quantidade, alvo = this._atorItem()) {
 if (!alvo) return 0;
 const max = (typeof alvo.obterVidaMaxima === "function") ? alvo.obterVidaMaxima() : (Number(window.heroiHP) || 45);
 const atual = Math.max(0, (typeof alvo._hpAtualDe === 'function' ? Number(alvo._hpAtualDe(alvo)) : Number(alvo.hpAtual)) || 0);
 if (quantidade === Infinity) {
 alvo._setHP(alvo, max);
 if (window.hud && window.hud.atualizarHPDisplay) window.hud.atualizarHPDisplay();
 if (window.effectManager && typeof window.effectManager.playHealFx === "function" && max > atual) { try { window.effectManager.playHealFx(alvo); } catch (e) { /* no-op */ } }
  return max - atual;
 }
 // PMDO RestoreHPMultEvent: veneno corta a cura pela METADE
 let efetivo = quantidade;
 if (window.statusEngine && typeof window.statusEngine.ajustarCura === "function") {
 efetivo = window.statusEngine.ajustarCura(alvo, efetivo);
 }
 const novo = Math.min(max, atual + efetivo);
 alvo._setHP(alvo, novo);
 if (window.hud && window.hud.atualizarHPDisplay) window.hud.atualizarHPDisplay();
 if (window.effectManager && typeof window.effectManager.playHealFx === "function" && novo > atual) { try { window.effectManager.playHealFx(alvo); } catch (e) { /* no-op */ } }
  return novo - atual;
 }

 // Leppa: restaura 10 PP da skill equipada com a MAIOR falta de PP (PMDO: uma move por uso).
 // Retorna { ok, habilidade, restaurado }.
 _restaurarPpMelhorSkill(quantidade, alvo = this._atorItem()) {
 if (!alvo || !Array.isArray(alvo.equipadas)) return { ok: false };
 let escolhida = null;
 let faltaMaxima = 0;
 for (const id of alvo.equipadas) {
 if (id === null || id === undefined) continue;
 const ficha = window.skillDataBank ? window.skillDataBank.obterFichaTecnica(id) : null;
 const max = ficha ? (Number(ficha.charges) || 0) : 0;
 if (max === 0) continue; // 0 PP = nÃ£o gasta/nÃ£o restaura
 const _slot = (window.skillSchema && window.skillSchema.obterSlotSkill) ? window.skillSchema.obterSlotSkill(alvo, id) : null;
 const atual = _slot ? _slot.charges : ((alvo.skillCharges && alvo.skillCharges[id] !== undefined) ? alvo.skillCharges[id] : max);
 const falta = max - atual;
 if (falta > faltaMaxima) { faltaMaxima = falta; escolhida = { id, atual, max }; }
 }
 if (!escolhida) return { ok: false };
 const restaurado = Math.min(faltaMaxima, quantidade);
  const novoPP = Math.min(escolhida.max, escolhida.atual + restaurado);
  if (window.skillSchema && typeof window.skillSchema.definirSlotSkill === 'function') {
    window.skillSchema.definirSlotSkill(alvo, escolhida.id, { charges: novoPP, maxCharges: escolhida.max });
  } else {
    if (!alvo.skillCharges || typeof alvo.skillCharges !== 'object') alvo.skillCharges = {};
    alvo.skillCharges[escolhida.id] = novoPP;
    if (alvo.skillInstances && alvo.skillInstances[escolhida.id] && typeof alvo.skillInstances[escolhida.id] === 'object') alvo.skillInstances[escolhida.id].charges = novoPP;
  }
 const nome = (typeof alvo._nomeSkill === "function") ? alvo._nomeSkill(escolhida.id) : ("#" + escolhida.id);
 return { ok: true, habilidade: nome, restaurado };
 }

  // Compatibilidade canônica de TM (PMDC MonsterFormData.CanLearnSkill):
  // LevelSkills + TeachSkills + SharedSkills + SecretSkills. Tabela gerada por
  // tools/export_tm_compatibility.js a partir do PMDO Data/Monster.
  // Devolve true/false, ou null quando a tabela ainda nao foi carregada.
  _podeAprenderTM(lider, skillId) {
    const tabela = window.SKILLS_TM_COMPAT;
    if (!tabela || typeof tabela !== 'object') return null;
    const chave = String(lider && (lider.nome || lider.species || lider.especie) || '')
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .toLowerCase().replace(/[^a-z0-9]/g, '');
    if (!chave || !Object.prototype.hasOwnProperty.call(tabela, chave)) return false;
    const lista = tabela[chave];
    return Array.isArray(lista) && lista.some(v => Number(v) === Number(skillId));
  }

  // TM: ensina skill ao lider e adiciona na lista de skills (Q).
  _usarTM(lider, id, nomeItem) {
    if (!lider) return false;
    const moveName = String(id).replace(/^tm_/, '').replace(/_/g, ' ').trim().toLowerCase();
    const normalizar = (v) => String(v || '').toLowerCase().replace(/[_-]+/g, ' ').replace(/[^a-z0-9 ]+/g, '').trim();
    const alvoNome = normalizar(moveName);
    let skillId = null;

    const tentarBanco = (bank) => {
      if (!bank || typeof bank !== 'object') return;
      for (const k of Object.keys(bank)) {
        const f = bank[k];
        if (!f) continue;
        const nomes = [f.nome, f.name, f.internalName, f.nomePt].filter(Boolean);
        for (const n of nomes) {
          if (normalizar(n) === alvoNome) { skillId = Number(f.id ?? k); return; }
        }
      }
    };

    tentarBanco(window.SKILLS_AUTO);
    tentarBanco(window.SKILLS_STATS_AUTO);
    tentarBanco(window.skillDataBank && window.skillDataBank.lista);
    if (!Number.isFinite(skillId) || skillId <= 0) {
      const maxId = 1200;
      for (let i = 1; i <= maxId && !skillId; i++) {
        const f = window.skillDataBank && typeof window.skillDataBank.obterFichaTecnica === 'function'
          ? window.skillDataBank.obterFichaTecnica(i) : null;
        if (!f) continue;
        const nomes = [f.nome, f.name, f.internalName, f.nomePt].filter(Boolean);
        if (nomes.some(n => normalizar(n) === alvoNome)) skillId = Number(f.id ?? i);
      }
    }

    if (!Number.isFinite(skillId) || skillId <= 0) {
      window.hud?.enviarMensagemLog(` <b>${nomeItem}</b> nao pode ser usado (skill nao encontrada).`);
      return false;
    }

    const ficha = window.skillDataBank && typeof window.skillDataBank.obterFichaTecnica === 'function'
      ? window.skillDataBank.obterFichaTecnica(skillId) : null;
    const nomeSkill = ficha ? String(window.obterNomeSkillPorIdioma ? window.obterNomeSkillPorIdioma(ficha) : (ficha.nomePt || ficha.nome || skillId)).toUpperCase() : String(skillId);

    // PMDC TMEvent: CanLearnSkill falha => CancelState.Cancel = true, yield break.
    // O uso e cancelado ANTES de qualquer consumo: o TM permanece no inventario.
    if (this._podeAprenderTM(lider, skillId) === false) {
      window.hud?.enviarMensagemLog(` <b>${lider.nome}</b> nao pode aprender <b>${nomeSkill}</b> com <b>${nomeItem}</b>. O TM nao foi consumido.`);
      return false;
    }

    if (!Array.isArray(lider.learnedSkillIds)) lider.learnedSkillIds = [];
    if (!Array.isArray(lider.equipadas)) lider.equipadas = [null, null, null, null];
    const jaTem = lider.learnedSkillIds.some(s => Number(s) === skillId) || lider.equipadas.some(s => Number(s) === skillId);
    if (jaTem) {
      window.hud?.enviarMensagemLog(` <b>${lider.nome}</b> ja conhece <b>${nomeSkill}</b>. O TM nao foi consumido.`);
      return false;
    }

    lider.learnedSkillIds.push(skillId);
    const maxima = ficha ? Math.max(0, Number(ficha.charges) || 0) : 0;
    if (window.skillSchema && typeof window.skillSchema.definirSlotSkill === 'function') {
      window.skillSchema.definirSlotSkill(lider, skillId, { charges: maxima, maxCharges: maxima, enabled: true, sealed: false });
    } else {
      if (!lider.skillCharges || typeof lider.skillCharges !== 'object') lider.skillCharges = {};
      if (!lider.skillInstances || typeof lider.skillInstances !== 'object') lider.skillInstances = {};
      if (maxima > 0) lider.skillCharges[skillId] = maxima;
      lider.skillInstances[skillId] = { ...(lider.skillInstances[skillId] || {}), charges: maxima, maxCharges: maxima, enabled: true, sealed: false };
    }

    const slotLivre = lider.equipadas.findIndex(s => s === null || s === undefined);
    let equipou = false;
    if (slotLivre !== -1) {
      lider.equipadas[slotLivre] = skillId;
      equipou = true;
    }

    this.removerDoInventario(id, 1);
    if (equipou) {
      window.hud?.enviarMensagemLog(` <b>${lider.nome}</b> aprendeu <b>${nomeSkill}</b> com <b>${nomeItem}</b>!`);
    } else {
      window.hud?.enviarMensagemLog(` <b>${lider.nome}</b> aprendeu <b>${nomeSkill}</b> com <b>${nomeItem}</b>! Abra Q para equipar.`);
    }
    return true;
  }

 // Efeitos de consumo (item 4 do ROADMAP): apenas as entradas Released suportadas.
 // Retorna true se o item foi consumido (a pilha encolheu).
  // PMDO: aliados usam apenas o item equipado/segurado (held item), nao a bolsa da equipe.
  usarItemEquipado(ator, idForcado, opcoes = {}) {
    if (!ator || ator.estaMorrendo) return false;
    const hs = (typeof window !== 'undefined') ? window.HeldSystem : null;
    const id = String(idForcado || (hs && typeof hs.getHeldId === 'function' ? hs.getHeldId(ator) : ator.equipadoItem) || "");
    if (!id) return false;
    const atual = hs && typeof hs.getHeldId === 'function' ? hs.getHeldId(ator) : String(ator.equipadoItem || "");
    if (atual !== id) return false;
    // PreventItemParalysisEvent (BeforeTryActions, dump paralyze.json): paralisado
    // nao usa itens, exceto os que curam status maior (CurerState).
    if (ator.statusAtual === "paralyze") {
      const curaStatusMaior = new Set(['berry_pecha', 'berry_lum', 'medicine_full_heal']);
      if (!curaStatusMaior.has(id)) return false;
    }
    const modo = String((opcoes && opcoes.modo) || 'auto');
    if (id === "orb_rebound") return this.usarOrbRebound(ator, { consumirEquipado: true });
    if (String(id).startsWith('orb_')) return this.usarOrb(String(id), ator);
    if (String(id).startsWith('wand_')) return this.usarWand(String(id), ator, { consumirEquipado: true });
    if (id.startsWith('ammo_') || id.startsWith('apricorn_')) {
      return this.usarItemArremessado(ator, id, { consumirEquipado: true });
    }
    if (this.podeUsarInventario(id)) {
      if (modo === 'arremessar' && this.podeLancarInventario(id)) {
        return this.usarItemArremessado(ator, id, { consumirEquipado: true });
      }
      return this.usarItemDoInventario(id, ator, { consumirEquipado: true }) === true;
    }
    return false;
  }

  // Consome o item usado: da bolsa normal ou do slot equipado (IA/held).
  _consumirItemUsado(id, ator, opcoes = {}) {
    if (opcoes && opcoes.consumirEquipado) {
      const hs = (typeof window !== 'undefined') ? window.HeldSystem : null;
      const atual = hs && typeof hs.getHeldId === 'function'
        ? hs.getHeldId(ator) : String((ator && ator.equipadoItem) || '');
      if (String(atual || '') === String(id || '')) {
        if (hs && typeof hs.setHeld === 'function') hs.setHeld(ator, null);
        else if (ator) ator.equipadoItem = null;
        return true;
      }
      return false;
    }
    return this.removerDoInventario(id, 1);
  }

 _atalhos() {
  const base = (typeof window !== 'undefined' && window.atalhosItens && typeof window.atalhosItens === 'object')
   ? window.atalhosItens
   : {};
  const normalizado = { 1: null, 2: null, 3: null, 4: null };
  for (let i = 1; i <= 4; i++) {
   const v = base[i] ?? base[String(i)];
   normalizado[i] = (typeof v === 'string' && v) ? v : null;
  }
  if (typeof window !== 'undefined') window.atalhosItens = normalizado;
  return normalizado;
 }

 definirAtalhoItem(slot, itemId) {
  const s = Number(slot);
  if (!Number.isInteger(s) || s < 1 || s > 4) return false;
  const atalhos = this._atalhos();
  const id = (itemId == null) ? '' : String(itemId);
  if (!id) {
   atalhos[s] = null;
   return true;
  }
  const inv = (typeof window !== 'undefined' && Array.isArray(window.inventarioJogador))
   ? window.inventarioJogador
   : [];
  const existe = inv.some(it => it && String(it.id) === id);
  if (!existe) return false;
  atalhos[s] = (atalhos[s] === id) ? null : id;
  return true;
 }

 obterAtalhoItem(slot) {
  const s = Number(slot);
  if (!Number.isInteger(s) || s < 1 || s > 4) return null;
  const atalhos = this._atalhos();
  return atalhos[s] || null;
 }

 usarAtalhoItem(slot) {
  const s = Number(slot);
  if (!Number.isInteger(s) || s < 1 || s > 4) return false;
  const atalhos = this._atalhos();
  const id = atalhos[s];
  if (!id) return false;
  const inv = (typeof window !== 'undefined' && Array.isArray(window.inventarioJogador))
   ? window.inventarioJogador
   : [];
  const existe = inv.some(it => it && String(it.id) === id);
  if (!existe) {
   atalhos[s] = null;
   return false;
  }
  return this.usarItemDoInventario(id) === true;
 }

 usarItemDoInventario(id, atorForcado, opcoes = {}) {
 const ator = atorForcado || this._atorItem();
 const nome = this._nomeItemUso(id);
 if (!ator) return false;
 const hpAtor = (typeof ator._hpAtualDe === 'function') ? Number(ator._hpAtualDe(ator)) : Number(ator.hpAtual);
 if (!hpAtor || hpAtor <= 0) {
 window.hud?.enviarMensagemLog(` ${ator.nome} precisa de ajuda antes de usar itens (desmaiado).`);
 return false;
 }
 // PreventItemParalysisEvent (BeforeTryActions, dump paralyze.json): paralisado nao usa itens,
 // exceto os que curam status maior (CurerState): Pecha, Lum, Full Heal
 const itensCurativosStatus = new Set(['berry_pecha', 'berry_lum', 'medicine_full_heal']);
 if (ator.statusAtual === 'paralyze' && !itensCurativosStatus.has(id)) {
 window.hud?.enviarMensagemLog(` <b>${ator.nome}</b> esta paralisado e nao consegue usar itens!`);
 return false;
 }
 // Mapa de efeitos dos consumÃ­veis (item 4 + salvaguarda do item 6)
  // Itens lançáveis / orbes
  // Ammo: "Usar" arremessa. Sementes são comestíveis e também lançáveis - comer é tratado abaixo;
  // lançar sementes usa lancarItemDoInventario/executarAcaoItemInventario(acao='lancar').
  // Somente ammo/apricorn tem "Usar" = arremessar. Orbs e wands tem uso proprio
  // (UseAction canonico); "Lancar" e uma acao separada no menu.
  if ((id.startsWith('ammo_') || id.startsWith('apricorn_')) && this.podeLancarInventario(id)) {
    return this.usarItemArremessado(ator, id);
  }
  if (id === "orb_rebound") {
    return this.usarOrbRebound(ator);
  }
  if (String(id||'').startsWith('orb_')) {
    return this.usarOrb(String(id||''), ator);
  }
  if (String(id||'') === 'wand_totter') {
    window.hud?.enviarMensagemLog(` <b>${nome}</b> não pode ser usada: efeito indisponível no momento.`);
    return false;
  }
  if (String(id||'').startsWith('wand_')) {
    return this.usarWand(String(id||''), ator);
  }
  if (id.startsWith('tm_')) {
    return this._usarTM(ator, id, nome);
  }
  if (id.startsWith('box_')) {
    return this._usarBox(ator, id, nome);
  }
  if (id === 'recall_box') {
    const eggMoves = Array.isArray(ator?.eggMoves) ? ator.eggMoves.filter((m) => m != null && String(m).trim() !== '') : [];
    if (eggMoves.length > 0) {
      window.hud?.enviarMensagemLog(` <b>${nome}</b>: efeito ainda não implementado. Movimentos de ovo: ${eggMoves.map((m) => String(m)).join(', ')}.`);
    } else {
      window.hud?.enviarMensagemLog(` <b>${nome}</b>: efeito ainda não implementado.`);
    }
    return false;
  }
  if (id === 'assembly_box' || id === 'machine_assembly_box') {
    window.hud?.enviarMensagemLog(` <b>${nome}</b>: efeito de montagem ainda não implementado.`);
    return false;
  }
  if (id === 'machine_ability_capsule') {
    window.hud?.enviarMensagemLog(` <b>${nome}</b>: efeito ainda não implementado.`);
    return false;
  }
  if (id.startsWith('machine_')) {
    // Items machine_* genéricos: bloquear sem consumir
    window.hud?.enviarMensagemLog(` <b>${nome}</b>: efeito de máquina ainda não implementado.`);
    return false;
  }

  if (id.startsWith('apricorn_')) {
    return this.usarItemArremessado(ator, id);
  }
  if (this._ehItemEquipavel(id) || id === 'egg_mystery' || id === 'empty') {
    return this._usarItemEquipavel(ator, id, nome);
  }

 // Sementes: comer aplica efeito no próprio usuário (PMDO: EdibleState/SeedState).
 if (this._ehSemente(id)) {
  const r = this._aplicarEfeitoSemente(id, ator, {});
  if (r && r.ok) {
   this._consumirItemUsado(id, ator, opcoes);
   return true;
  }
  return false;
 }

 // Berries element canonicas (PMDO 0.8.12: ChangeToElementEvent.TargetElement).
 // Descricao canonica: "changes the Pokemon to the X-type" (tipo unico).
 const mapaBerryElemento = GerenciadorItensChao.BERRIES_ELEMENTO_CANONICAS || {};
 const alvoElementoEn = mapaBerryElemento[id];
 const fxGenerico = (GerenciadorItensChao.EFEITOS_GENERICOS || {})[id];
 const ehBerryElementoGenerica = Array.isArray(fxGenerico) && fxGenerico.some((e) => e && e.tipo === 'element');
 if (alvoElementoEn || ehBerryElementoGenerica) {
  if (!alvoElementoEn) {
   window.hud?.enviarMensagemLog(` <b>${nome}</b> nao pode ser usado: mapeamento canonico de tipo ausente.`);
   return false;
  }
  const enParaPt = {};
  for (const [pt, en] of Object.entries(GerenciadorItensChao.ELEMENTO_PT_PARA_EN || {})) {
   enParaPt[String(en).toLowerCase()] = pt;
  }
  const ptAlvo = enParaPt[String(alvoElementoEn).toLowerCase()];
  if (!ptAlvo) {
   window.hud?.enviarMensagemLog(` <b>${nome}</b> nao pode ser usado: mapeamento canonico de tipo ausente.`);
   return false;
  }
  const tiposAtuais = Array.isArray(ator.tiposElementais) ? ator.tiposElementais : [];
  const jaTemTipo = tiposAtuais.length === 1 && String(tiposAtuais[0]).toUpperCase() === ptAlvo;
  if (jaTemTipo) {
   window.hud?.enviarMensagemLog(` <b>${ator.nome}</b> ja e do tipo ${ptAlvo} - <b>${nome}</b> nao foi usado.`);
   return false;
  }
  ator.tiposElementais = [ptAlvo];
  this._consumirItemUsado(id, ator, opcoes);
  window.hud?.enviarMensagemLog(` <b>${ator.nome}</b> usou <b>${nome}</b> e mudou para o tipo ${ptAlvo}!`);
  return true;
 }

 const efeitos = GerenciadorItensChao.EFEITOS_CONSUMIVEIS[id];
 if (!efeitos) {
  if (this._ehConsumivelGenerico(id) || GerenciadorItensChao.EFEITOS_GENERICOS?.[id]) {
    const rg = this._usarConsumivelGenerico(id, ator, nome);
    if (rg) return true;
  }
  window.hud?.enviarMensagemLog(` <b>${nome}</b> ainda não pode ser usado.`);
  return false;
 }
 if (efeitos.tipo === "cura") {
 const max = (typeof ator.obterVidaMaxima === "function") ? ator.obterVidaMaxima() : Number(window.heroiHP);
 const atual = Math.max(0, (typeof ator._hpAtualDe === 'function' ? Number(ator._hpAtualDe(ator)) : Number(ator.hpAtual)) || 0);
 if (atual >= max && Number.isFinite(efeitos.valor)) {
 window.hud?.enviarMensagemLog(` <b>${ator.nome}</b> jÃ¡ estÃ¡ com HP no mÃ¡ximo â€” <b>${nome}</b> nÃ£o foi usado.`);
 return false; // HP cheio: nÃ£o desperdiÃ§a
 }
 const curados = this._curarAtorComQuantia(efeitos.valor === Infinity ? Infinity : efeitos.valor, ator);
 this._consumirItemUsado(id, ator, opcoes);
 window.hud?.enviarMensagemLog(`ï¸ <b>${ator.nome}</b> usou <b>${nome}</b> e recuperou <span style="color:#8affa0">${curados} HP</span>!`);
 return true;
 }
 if (efeitos.tipo === "pp") {
 const resultado = this._restaurarPpMelhorSkill(efeitos.valor, ator);
 if (!resultado.ok) {
 window.hud?.enviarMensagemLog(` As skills equipadas de <b>${ator.nome}</b> estÃ£o com PP no mÃ¡ximo â€” <b>${nome}</b> nÃ£o foi usado.`);
 return false;
 }
 this._consumirItemUsado(id, ator, opcoes);
 window.hud?.enviarMensagemLog(`ï¸ <b>${ator.nome}</b> usou <b>${nome}</b> e <b>${resultado.habilidade.toUpperCase()}</b> recuperou <span style="color:#8af4ff">${resultado.restaurado} PP</span>!`);
 return true;
 }
 if (efeitos.tipo === "full_heal") {
 // medicine_full_heal: cura HP total + qualquer status principal
 ator._setHP(ator, ator.obterVidaMaxima());
 if (ator.statusAtual) {
 const nomeStatus = ator.statusAtual;
 if (window.statusEngine && typeof window.statusEngine.removerStatus === "function") {
 window.statusEngine.removerStatus(ator, nomeStatus);
 } else {
 ator.statusAtual = null;
 ator.statusCount = 0;
 }
 }
 if (window.hud && typeof window.hud.atualizarHPDisplay === "function") window.hud.atualizarHPDisplay();
 if (typeof ator._atualizarBadgeStatus === "function") ator._atualizarBadgeStatus();
 this._consumirItemUsado(id, ator, opcoes);
 window.hud?.enviarMensagemLog(` <b>${ator.nome}</b> usou <b>${nome}</b> e foi completamente curado!`);
 return true;
 }
 if (efeitos.tipo === "stat_all") {
 // berry_lum: cura QUALQUER status principal (major e bad status)
 if (!ator.statusAtual) {
 window.hud?.enviarMensagemLog(` <b>${ator.nome}</b> não está com status - <b>${nome}</b> não foi usado.`);
 return false;
 }
 const nomeStatus = ator.statusAtual;
 if (window.statusEngine && typeof window.statusEngine.removerStatus === "function") {
 window.statusEngine.removerStatus(ator, nomeStatus);
 } else {
 ator.statusAtual = null;
 ator.statusCount = 0;
 }
 if (window.hud && typeof window.hud.atualizarHPDisplay === "function") window.hud.atualizarHPDisplay();
 if (typeof ator._atualizarBadgeStatus === "function") ator._atualizarBadgeStatus();
 this._consumirItemUsado(id, ator, opcoes);
 window.hud?.enviarMensagemLog(` <b>${ator.nome}</b> usou <b>${nome}</b> e curou <b>${nomeStatus.toUpperCase()}</b>!`);
 return true;
 }
 if (efeitos.tipo === "veneno") {
 // Cura a famÃ­lia COMPLETA do veneno (poison AND poison_toxic) â€” a Pecha sÃ³ cura status da famÃ­lia
 if (ator.statusAtual === "poison" || ator.statusAtual === "poison_toxic") {
 const nomeStatus = ator.statusAtual;
 if (window.statusEngine && typeof window.statusEngine.removerStatus === "function") {
 window.statusEngine.removerStatus(ator, nomeStatus);
 } else {
 ator.statusAtual = null;
 }
 if (window.hud && typeof window.hud.atualizarHPDisplay === "function") window.hud.atualizarHPDisplay();
 if (typeof ator._atualizarBadgeStatus === "function") ator._atualizarBadgeStatus();
 this._consumirItemUsado(id, ator, opcoes);
 window.hud?.enviarMensagemLog(` <b>${ator.nome}</b> usou <b>${nome}</b> e curou o ${nomeStatus === "poison" ? "envenenamento" : "envenenamento grave"}!`);
 return true;
 }
 window.hud?.enviarMensagemLog(` <b>${ator.nome}</b> nÃ£o estÃ¡ envenenado â€” <b>${nome}</b> nÃ£o foi usado.`);
 return false;
 }
 return false;
 }

  // Remove o item do chao para sempre (acao "Lancar" do menu GROUND)
 removerDoChao(item) {
 if (!item) return false;
 const idx = this.itens.findIndex(it => it.x === item.x && it.y === item.y && it.id === item.id);
 if (idx < 0) return false;
 this.itens.splice(idx, 1);
 return true;
 }

 // Consome o item do chao diretamente (acao "Comer" do menu GROUND), se for consumivel
 consumirItemDoChao(item) {
 if (!item) return false;
 const ator = this._atorItem();
 if (!ator) return false;
 const id = item.id;
 const nome = this._nomeItemUso(id);
 const hpAtor = (typeof ator._hpAtualDe === 'function') ? Number(ator._hpAtualDe(ator)) : Number(ator.hpAtual);
 if (!hpAtor || hpAtor <= 0) {
 window.hud?.enviarMensagemLog(' ' + ator.nome + ' precisa de ajuda antes de usar itens (desmaiado).');
 return false;
 }
 // PreventItemParalysisEvent (BeforeTryActions, dump paralyze.json)
 const itensCurativosStatus = new Set(['berry_pecha', 'berry_lum', 'medicine_full_heal']);
 if (ator.statusAtual === 'paralyze' && !itensCurativosStatus.has(id)) {
 window.hud?.enviarMensagemLog(' <b>' + ator.nome + '</b> esta paralisado e nao consegue usar itens!');
 return false;
 }
 const efeitos = GerenciadorItensChao.EFEITOS_CONSUMIVEIS[id];
 if (!efeitos) {
 window.hud?.enviarMensagemLog(' <b>' + nome + '</b> nao e comestivel.');
 return false;
 }
 if (efeitos.tipo === "cura") {
 const max = (typeof ator.obterVidaMaxima === "function") ? ator.obterVidaMaxima() : Number(window.heroiHP);
 const atual = Math.max(0, (typeof ator._hpAtualDe === 'function' ? Number(ator._hpAtualDe(ator)) : Number(ator.hpAtual)) || 0);
 if (atual >= max && Number.isFinite(efeitos.valor)) {
 window.hud?.enviarMensagemLog(' <b>' + ator.nome + '</b> ja esta com HP no maximo - <b>' + nome + '</b> nao foi usado.');
 return false;
 }
 const curados = this._curarAtorComQuantia(efeitos.valor === Infinity ? Infinity : efeitos.valor, ator);
 this.removerDoChao(item);
 if (typeof ator._atualizarBadgeStatus === "function") ator._atualizarBadgeStatus();
 if (window.hud && typeof window.hud.atualizarHPDisplay === "function") window.hud.atualizarHPDisplay();
 window.hud?.enviarMensagemLog(' <b>' + ator.nome + '</b> comeu <b>' + nome + '</b> e recuperou <span style="color:#8affa0">' + curados + ' HP</span>!');
 return true;
 }
 if (efeitos.tipo === "pp") {
 const resultado = this._restaurarPpMelhorSkill(efeitos.valor, ator);
 if (!resultado.ok) {
 window.hud?.enviarMensagemLog(' As skills equipadas de <b>' + ator.nome + '</b> estao com PP no maximo - <b>' + nome + '</b> nao foi usado.');
 return false;
 }
 this.removerDoChao(item);
 window.hud?.enviarMensagemLog(' <b>' + ator.nome + '</b> comeu <b>' + nome + '</b> e ' + String(resultado.habilidade).toUpperCase() + ' recuperou <span style="color:#8af4ff">' + resultado.restaurado + ' PP</span>!');
 return true;
 }
 if (efeitos.tipo === "veneno") {
 if (ator.statusAtual === "poison" || ator.statusAtual === "poison_toxic") {
 const nomeStatus = ator.statusAtual;
 if (window.statusEngine && typeof window.statusEngine.removerStatus === "function") {
 window.statusEngine.removerStatus(ator, nomeStatus);
 } else { ator.statusAtual = null; }
 if (typeof ator._atualizarBadgeStatus === "function") ator._atualizarBadgeStatus();
 this.removerDoChao(item);
 window.hud?.enviarMensagemLog(' <b>' + ator.nome + '</b> comeu <b>' + nome + '</b> e curou o ' + (nomeStatus === "poison" ? "envenenamento" : "envenenamento grave") + '!');
 return true;
 }
 window.hud?.enviarMensagemLog(' <b>' + ator.nome + '</b> nao esta envenenado - <b>' + nome + '</b> nao foi usado.');
 return false;
 }
 if (efeitos.tipo === "stat_all") {
 if (!ator.statusAtual) {
 window.hud?.enviarMensagemLog(' <b>' + ator.nome + '</b> nao esta com status - <b>' + nome + '</b> nao foi usado.');
 return false;
 }
 const nomeStatus = ator.statusAtual;
 if (window.statusEngine && typeof window.statusEngine.removerStatus === "function") {
 window.statusEngine.removerStatus(ator, nomeStatus);
 } else { ator.statusAtual = null; ator.statusCount = 0; }
 if (typeof ator._atualizarBadgeStatus === "function") ator._atualizarBadgeStatus();
 this.removerDoChao(item);
 window.hud?.enviarMensagemLog(' <b>' + ator.nome + '</b> comeu <b>' + nome + '</b> e curou ' + nomeStatus.toUpperCase() + '!');
 return true;
 }
 if (efeitos.tipo === "full_heal") {
 ator._setHP(ator, ator.obterVidaMaxima());
 if (ator.statusAtual) {
 if (window.statusEngine && typeof window.statusEngine.removerStatus === "function") {
 window.statusEngine.removerStatus(ator, ator.statusAtual);
 } else { ator.statusAtual = null; ator.statusCount = 0; }
 }
 if (typeof ator._atualizarBadgeStatus === "function") ator._atualizarBadgeStatus();
 this.removerDoChao(item);
 window.hud?.enviarMensagemLog(' <b>' + ator.nome + '</b> comeu <b>' + nome + '</b> e foi completamente curado!');
 return true;
 }
 return false;
 }

// Chamado pela bolsa (ENTER) â€” usa o item selecionado no cursor

  _ehSemente(id) {
    const k = String(id || '');
    return k.startsWith('seed_');
  }

  // nature_gifter: o efeito da Semente/Berry se espalha para todo o time.
  _aplicarEfeitoSemente(id, alvo, opcoes = {}) {
    const k = String(id || '');
    const ctxEfeito = { id: k, alvo, alvos: [alvo] };
    if (typeof window !== 'undefined' && window.iqSkillsHooks
     && typeof window.iqSkillsHooks.aplicar === 'function') {
      window.iqSkillsHooks.aplicar('efeitoItem', this._atorItem(), ctxEfeito);
    }
    if (ctxEfeito.alvos.length <= 1) return this._aplicarEfeitoSementeEm(id, alvo, opcoes);
    let resultado = null;
    for (const alvoEfeito of ctxEfeito.alvos) {
      const atual = this._aplicarEfeitoSementeEm(id, alvoEfeito, Object.assign({}, opcoes, { silencioso: true }));
      if (!resultado || (atual && atual.ok)) resultado = atual;
    }
    return resultado;
  }

  _aplicarEfeitoSementeEm(id, alvo, opcoes = {}) {
    const k = String(id || '');
    const def = (GerenciadorItensChao.EFEITOS_SEMENTES || {})[k];
    const nomeItem = this._nomeItemUso(k);
    const nomeAlvo = (alvo && alvo.nome) ? alvo.nome : 'Pokémon';
    const silencioso = !!opcoes.silencioso;
    const log = (msg) => { if (!silencioso) window.hud?.enviarMensagemLog(msg); };
    if (!alvo || alvo.estaMorrendo) return { ok: false, motivo: 'alvo_invalido' };
    // RestoreBellyEvent canonico: todas as sementes restauram 3 de barriga
    // (Hunger Seed subtrai 35). O POMD IDLE ainda nao tem HUD de fome, mas o
    // valor e guardado no ator para os sistemas futuros e para os testes.
    const aplicarBelly = (delta) => {
      const d = Number(delta);
      if (!Number.isFinite(d) || d === 0) return;
      if (window.fome && typeof window.fome.aplicar === 'function') {
        window.fome.aplicar(alvo, d);
        return;
      }
      const atual = Number.isFinite(Number(alvo.belly)) ? Number(alvo.belly) : 100;
      alvo.belly = Math.max(0, Math.min(100, atual + d));
      alvo.barriga = alvo.belly;
    };
    aplicarBelly(def && def.belly);
    if (!def) {
      log(` <b>${nomeAlvo}</b> comeu <b>${nomeItem}</b>, mas nada aconteceu.`);
      return { ok: true, aplicado: false };
    }
    if (def.released === false || def.tipo === 'indisponivel') {
      log(` <b>${nomeItem}</b> ainda nao foi liberado nesta versao.`);
      return { ok: false, motivo: 'nao_liberado' };
    }
    if (def.tipo === 'status') {
      const st = String(def.status || '');
      if (window.statusEngine && typeof window.statusEngine.aplicarStatus === 'function') {
        const r = window.statusEngine.aplicarStatus(alvo, st, { counter: def.counter, silencioso: false });
        if (!r || r.ok === false) log(` <b>${nomeAlvo}</b> não foi afetado por <b>${nomeItem}</b>.`);
      } else {
        alvo.statusAtual = st;
        log(` <b>${nomeAlvo}</b> foi afetado por <b>${nomeItem}</b>.`);
      }
      return { ok: true, aplicado: true };
    }
    if (def.tipo === 'stat') {
      const mudancas = Array.isArray(def.mudancas) ? def.mudancas : [];
      if (window.statStageEngine && typeof window.statStageEngine.aplicarEstagio === 'function') {
        for (const m of mudancas) {
          try { window.statStageEngine.aplicarEstagio(alvo, m.stat, m.delta, { silencioso: false }); } catch (_) {}
        }
      } else {
        log(` <b>${nomeAlvo}</b> sentiu os atributos mudarem com <b>${nomeItem}</b>.`);
      }
      return { ok: true, aplicado: true };
    }
    if (def.tipo === 'level') {
      const delta = Number(def.delta || 0);
      const ehLider = alvo === window.player;
      // LevelChangeEvent canonico (Data/Item/seed_*.json): Level = delta.
      // O motor nao expoe ganharExperiencia/obterExpParaProximoNivel: a subida
      // de nivel real passa por Player.subirNivel()/Personagem.subirNivelAliado().
      const recalcularStats = () => {
        const stats = (typeof window !== 'undefined' && window.speciesData && typeof window.speciesData.statsDeEspecie === 'function')
          ? window.speciesData.statsDeEspecie(alvo.nome, alvo.nivel) : null;
        if (stats) {
          alvo.vidaMaximaBase = stats.hp;
          alvo.atkFisicoUsuario = stats.atk;
          alvo.atkMagicoUsuario = stats.matk;
          alvo.defFisicaAlvo = stats.def;
          alvo.defMagicaAlvo = stats.mdef;
          if (stats.speed != null) alvo.velocidade = Number(stats.speed);
          const fnExp = ehLider ? alvo.calcularExpNecessaria : alvo.calcularExpNecessariaAliado;
          if (typeof fnExp === 'function') alvo.expProximoNivel = fnExp.call(alvo, alvo.nivel);
          if (typeof alvo.obterVidaMaxima === 'function') {
            const max = alvo.obterVidaMaxima();
            alvo.hpAtual = max; alvo.hp = max;
            if (ehLider) window.heroiHP = max;
          }
        }
      };
      if (delta > 0) {
        let subiu = 0;
        for (let i = 0; i < delta; i++) {
          try {
            if (ehLider && typeof alvo.subirNivel === 'function') alvo.subirNivel();
            else if (typeof alvo.subirNivelAliado === 'function') alvo.subirNivelAliado();
            else if (typeof alvo.subirNivel === 'function') alvo.subirNivel();
            else { alvo.nivel = (Number(alvo.nivel) || 1) + 1; recalcularStats(); }
            subiu++;
          } catch (_) { alvo.nivel = (Number(alvo.nivel) || 1) + 1; recalcularStats(); subiu++; }
        }
        log(subiu > 0 ? ` <b>${nomeAlvo}</b> subiu ${subiu} nivel(is) com <b>${nomeItem}</b>!`
          : ` <b>${nomeAlvo}</b> sentiu o poder de <b>${nomeItem}</b>.`);
      } else if (delta < 0) {
        const atual = Number.isFinite(alvo.nivel) ? alvo.nivel : 1;
        if (atual > 1) {
          const perdidos = Math.min(-delta, atual - 1); // Doom Seed: Level -5
          alvo.nivel = atual - perdidos;
          recalcularStats();
          log(` <b>${nomeAlvo}</b> perdeu ${perdidos} nivel(is) por causa de <b>${nomeItem}</b>!`);
        } else {
          log(` <b>${nomeAlvo}</b> resistiu ao efeito de <b>${nomeItem}</b>.`);
        }
      }
      return { ok: true, aplicado: true };
    }
    if (def.tipo === 'warp') {
      const aplicarPosWarp = (ent, wx, wy) => {
        ent.gridX = wx; ent.gridY = wy;
        const px = wx * 24;
        const py = wy * 24;
        if (Number.isFinite(ent.x)) ent.x = px;
        if (Number.isFinite(ent.y)) ent.y = py;
        if (Number.isFinite(ent.pixelX) || ent.pixelX === undefined) {
          ent.pixelX = px; ent.pixelY = py;
        }
        if ('destinoPixelX' in ent) { ent.destinoPixelX = px; ent.destinoPixelY = py; }
        if ('estaAndando' in ent) ent.estaAndando = false;
        if ('movendo' in ent) ent.movendo = false;
      };
      if (def.modo === 'stairs' && window.dungeon && window.dungeon.escada) {
        const e = window.dungeon.escada;
        if (Number.isFinite(e.x) && Number.isFinite(e.y)) {
          aplicarPosWarp(alvo, e.x, e.y);
          log(` <b>${nomeAlvo}</b> foi levado até a escada por <b>${nomeItem}</b>!`);
          return { ok: true, aplicado: true };
        }
      }
      // warp aleatório simples (canônico seed_warp: RandomGroupWarpEvent, Distance 80, AffectTarget true)
      if (window.dungeon && typeof window.dungeon.isChao === 'function') {
        const distancia = Math.max(0, Number(def.distancia) || 0);
        let alvosWarp = [alvo];
        if (def.grupo) {
          const ehJogador = (alvo === window.player) || (Array.isArray(window.listaAliados) && window.listaAliados.includes(alvo));
          const grupoBase = ehJogador ? [window.player, ...(window.listaAliados || [])] : (Array.isArray(window.listaInimigos) && window.listaInimigos.includes(alvo) ? [...window.listaInimigos] : [alvo]);
          alvosWarp = grupoBase.filter(a => a && !a.estaMorrendo && (a === alvo || Math.hypot((a.gridX || 0) - (alvo.gridX || 0), (a.gridY || 0) - (alvo.gridY || 0)) <= distancia));
          if (def.afetarAlvo === false) alvosWarp = alvosWarp.filter(a => a !== alvo);
          if (!alvosWarp.length && def.afetarAlvo !== false) alvosWarp = [alvo];
        }
        const ocupados = new Set();
        let aplicados = 0;
        for (const a of alvosWarp) {
          let warpado = false;
          for (let t = 0; t < 120; t++) {
            const rx = Math.floor(Math.random() * ((window.dungeon.mapaAtual?.largura) || 20));
            const ry = Math.floor(Math.random() * ((window.dungeon.mapaAtual?.altura) || 20));
            if (!window.dungeon.isChao(rx, ry)) continue;
            if (window.dungeon.ehEscada && window.dungeon.ehEscada(rx, ry)) continue;
            const k = rx + ',' + ry;
            if (ocupados.has(k)) continue;
            const ocupante = [window.player, ...(window.listaAliados || []), ...(window.listaInimigos || [])]
              .find(ent => ent && ent !== a && !ent.estaMorrendo && !alvosWarp.includes(ent) && ent.gridX === rx && ent.gridY === ry);
            if (ocupante) continue;
            aplicarPosWarp(a, rx, ry);
            ocupados.add(k);
            log(` <b>${a.nome || nomeAlvo}</b> foi teletransportado por <b>${nomeItem}</b>!`);
            aplicados++;
            warpado = true;
            break;
          }
          if (!warpado) log(` <b>${a.nome || nomeAlvo}</b> não conseguiu se teletransportar com <b>${nomeItem}</b>.`);
        }
        if (aplicados > 0) return { ok: true, aplicado: true };
      }
      log(` <b>${nomeAlvo}</b> não conseguiu se teletransportar com <b>${nomeItem}</b>.`);
      return { ok: true, aplicado: false };
    }
    if (def.tipo === 'belly') {
      log(` <b>${nomeAlvo}</b> ${def.msg || (def.belly >= 0 ? 'comeu e ficou satisfeito' : 'ficou com fome')}.`);
      return { ok: true, aplicado: true };
    }
    if (def.tipo === 'explosao') {
      // Blast Seed: LevelDamageEvent Numerator 2 / Denominator 1 (AffectTarget false).
      const nivel = Number(alvo.nivel) || 1;
      const dano = Math.max(1, Math.floor(nivel * 2));
      const inimigos = (Array.isArray(window.listaInimigos) ? window.listaInimigos : []).filter(e => e && !e.estaMorrendo);
      let atingidos = 0;
      for (const e of inimigos) {
        const d = Math.max(Math.abs((e.gridX || 0) - (alvo.gridX || 0)), Math.abs((e.gridY || 0) - (alvo.gridY || 0)));
        if (d > 1) continue;
        if (typeof e.receberDano === 'function') e.receberDano(dano, { atacante: alvo, contact: false });
        atingidos++;
      }
      // OnHitTiles do seed_blast.json: RemoveTerrainStateEvent com Wall e
      // Foliage. O handler canonico verifica terrenoEstados() e chama
      // alterarTerreno(), preservando paredes de borda (unbreakable). Foliage
      // e no-op fiel porque o mapa deste motor e binario (chao/parede).
      if (window.battleEventDispatcher?.despacharEvento && window.dungeon?.terrenoTipo) {
        for (let dx = -1; dx <= 1; dx++) {
          for (let dy = -1; dy <= 1; dy++) {
            const gx = (alvo.gridX || 0) + dx, gy = (alvo.gridY || 0) + dy;
            if (window.dungeon.terrenoTipo(gx, gy) === null) continue;
            try {
              window.battleEventDispatcher.despacharEvento(
                { atacante: alvo, fase: 'onHitTiles', tile: { x: gx, y: gy }, explosao: true },
                { $type: 'PMDC.Dungeon.RemoveTerrainStateEvent', States: ['WallTerrainState', 'FoliageTerrainState'], RemoveSound: '' }
              );
            } catch (_) {}
          }
        }
      }
      if (window.effectManager?.playEffect) { try { window.effectManager.playEffect('Explosion', { x: (alvo.pixelX || (alvo.gridX || 0) * 24), y: (alvo.pixelY || (alvo.gridY || 0) * 24), dir: alvo.linha || 2, delay: 0 }); } catch (_) {} }
      log(` <b>${nomeItem}</b> explodiu e atingiu ${atingidos} alvo(s)!`);
      return { ok: true, aplicado: true };
    }
    if (def.tipo === 'selarGolpe') {
      // BanMoveEvent: sela um slot de golpe via status disable (canonico).
      const slots = [];
      for (let i = 0; i < (alvo.equipadas || []).length; i++) if (alvo.equipadas[i] != null) slots.push(i);
      if (slots.length && window.statusEngine?.aplicarStatus) {
        const slot = slots[Math.floor(Math.random() * slots.length)];
        const r = window.statusEngine.aplicarStatus(alvo, 'disable', { slot, silencioso: false });
        log(` <b>${nomeAlvo}</b> teve um golpe selado por <b>${nomeItem}</b>!`);
        return { ok: true, aplicado: !!(r && r.ok) };
      }
      log(` <b>${nomeAlvo}</b> nao tinha golpes para selar.`);
      return { ok: true, aplicado: false };
    }
    if (def.tipo === 'lastChance') {
      // PPTo1Event + StatusStackBattleEvent Stack 3 em spd/atk/spAtk.
      if (Array.isArray(alvo.moveSlots)) {
        for (const s of alvo.moveSlots) if (s) s.pp = 1;
      }
      if (window.skillSchema && typeof window.skillSchema.restaurarCargaSkill === 'function' && Array.isArray(alvo.learnedSkillIds)) {
        for (const sk of alvo.learnedSkillIds) { try { window.skillSchema.restaurarCargaSkill(alvo, sk, 1, { fixar: 1 }); } catch (_) {} }
      }
      if (window.statStageEngine?.aplicarEstagio) {
        for (const st of ['spd', 'atk', 'spAtk']) { try { window.statStageEngine.aplicarEstagio(alvo, st, 3, { silencioso: false }); } catch (_) {} }
      }
      log(` <b>${nomeAlvo}</b> entrou em Ultima Chance com <b>${nomeItem}</b>!`);
      return { ok: true, aplicado: true };
    }
    if (def.tipo === 'reviver') {
      // AutoReviveEvent: revive aliados caidos com HP cheio.
      const equipe = [window.player, ...(Array.isArray(window.listaAliados) ? window.listaAliados : [])]
        .filter(a => a && (a.estaMorrendo || a.dead || (Number(a.hpAtual ?? window.heroiHP) <= 0)));
      let revividos = 0;
      for (const a of equipe) {
        try {
          if (typeof a.reviver === 'function') a.reviver();
          else {
            a.estaMorrendo = false; a.dead = false;
            const max = (typeof a.obterVidaMaxima === 'function') ? a.obterVidaMaxima() : (a.vidaMaximaBase || 45);
            if (typeof a._setHP === 'function') a._setHP(a, max); else a.hpAtual = max;
            if (a === window.player) window.heroiHP = max;
          }
          revividos++;
        } catch (_) {}
      }
      log(revividos > 0 ? ` <b>${nomeAlvo}</b> usou <b>${nomeItem}</b> e reviveu ${revividos} aliado(s)!`
        : ` <b>${nomeItem}</b> nao encontrou ninguem para reviver.`);
      return { ok: true, aplicado: revividos > 0 };
    }
    log(` <b>${nomeAlvo}</b> usou <b>${nomeItem}</b>: ${def.msg || 'efeito aplicado'}.`);
    return { ok: true, aplicado: true };
  }

  _ehConsumivelGenerico(id) {
    const k = String(id || '');
    if (!k) return false;
    // Categorias com uso simples (comer/usar) - fallback seguro para itens não mapeados.
    return /^(berry_|food_|herb_|gummi_|boost_|medicine_|elixir)/.test(k);
  }

  _ehItemEquipavel(id) {
    const k = String(id || '');
    return /^(held_|xcl_|evo_|machine_|key_|loot_|lost_)/.test(k) || k === 'key';
  }

  podeComerInventario(id) {
    const k = String(id || '');
    if (!k) return false;
    if (this._ehSemente(k)) return true;
    if (GerenciadorItensChao.EFEITOS_CONSUMIVEIS && GerenciadorItensChao.EFEITOS_CONSUMIVEIS[k]) return true;
    // PMDO: berries/food/herb/gummi/boost/alguns medicines são comestíveis/bebíveis.
    if (/^(berry_|food_|herb_|gummi_|boost_)/.test(k)) return true;
    if (k.startsWith('medicine_') && ['medicine_amber_tear'].includes(k)) return true;
    return false;
  }

  podeLancarInventario(id) {
    const k = String(id || '');
    if (!k) return false;
    // Ammo e sementes podem ser lançadas (PMDO: ammo throw; seeds Eat/Throw).
    if (k.startsWith('ammo_')) return true;
    if (this._ehSemente(k)) return true;
    if (k.startsWith('apricorn_')) return true;
    // Canonico (DSceneAction.ProcessThrowItem): qualquer item pode ser lancado.
    // Orbs e wands usam UsageType.Use: dano fisico 30 e nenhum efeito de uso.
    if (k.startsWith('orb_') || k.startsWith('wand_')) return true;
    return false;
  }

  podeUsarInventario(id) {
    const k = String(id || '');
    if (!k) return false;
    if (this.podeComerInventario(k)) return true;
    if (this.podeLancarInventario(k)) return true;
    if (k.startsWith('orb_')) return true;
    if (k.startsWith('wand_')) return true;
    if (k.startsWith('tm_')) return true;
    if (k.startsWith('medicine_')) return true;
    if (k.startsWith('box_')) return true;
    if (k.startsWith('apricorn_')) return true;
    if (k.startsWith('machine_')) return true;
    if (k === 'orb_rebound') return true;
    // Itens equipáveis/quest: permitem "Usar" para mensagem/equipar seguro
    if (this._ehItemEquipavel(k) || k === 'egg_mystery' || k === 'empty') return true;
    return false;
  }

  largarItemDoInventario(id) {
    const k = String(id || '');
    if (!k) return false;
    const lider = window.player;
    if (!lider) return false;
    const tem = Array.isArray(window.inventarioJogador) && window.inventarioJogador.some(it => it && it.id === k);
    if (!tem) return false;
    const gx = lider.gridX, gy = lider.gridY;
    if (typeof this.obterItemEm === 'function' && this.obterItemEm(gx, gy)) {
      window.hud?.enviarMensagemLog(' Já há um item neste local.');
      return false;
    }
    if (typeof this.largarItemNoChao !== 'function' || !this.largarItemNoChao(gx, gy, k)) {
      window.hud?.enviarMensagemLog(' Não foi possível largar o item aqui.');
      return false;
    }
    this.removerDoInventario(k, 1);
    const nome = typeof this._nomeItemUso === 'function' ? this._nomeItemUso(k) : k;
    window.hud?.enviarMensagemLog(' <b>' + (lider.nome || 'Líder') + '</b> largou <b>' + nome + '</b> no chão.');
    return true;
  }

  lancarItemDoInventario(id) {
    const k = String(id || '');
    if (!k) return false;
    const ator = this._atorItem();
    if (!ator) return false;
    if (this.podeLancarInventario(k)) {
      return this.usarItemArremessado(ator, k);
    }
    const nome = typeof this._nomeItemUso === 'function' ? this._nomeItemUso(k) : k;
    window.hud?.enviarMensagemLog(' <b>' + nome + '</b> não pode ser lançado agora.');
    return false;
  }

  obterAcoesItemInventario(id) {
    const k = String(id || '');
    const comestivel = this.podeComerInventario(k);
    const usavel = this.podeUsarInventario(k);
    const temAliado = Array.isArray(window.listaAliados) && window.listaAliados.some(a => a && !a.estaMorrendo);
    const podeLancar = this.podeLancarInventario(k);
    // Canonico: somente ammo tem "Usar" = arremessar. Orbs/wands tem "Usar"
    // propio (UseAction) e "Lancar" separado (dano fisico 30, sem efeito).
    const usarEhLancar = podeLancar && usavel && !comestivel && k.startsWith('ammo_');
    const acoes = [];
    if (comestivel) {
      acoes.push({ rotulo: 'Comer', acao: 'comer', desativado: false });
    } else if (usavel && !usarEhLancar) {
      acoes.push({ rotulo: 'Usar', acao: 'usar', desativado: false });
    } else if (!podeLancar) {
      acoes.push({ rotulo: 'Comer', acao: 'comer', desativado: true });
    }
    acoes.push({ rotulo: 'Dar', acao: 'dar', desativado: !temAliado });
    acoes.push({ rotulo: 'Lançar', acao: 'lancar', desativado: !podeLancar });
    acoes.push({ rotulo: 'Largar', acao: 'largar', desativado: false });
    return acoes;
  }

  darItemInventarioParaAliado(id, alvo) {
    const k = String(id || '');
    if (!k || !alvo || alvo.estaMorrendo) return false;
    if (!Array.isArray(window.inventarioJogador) || !window.inventarioJogador.some(it => it && it.id === k)) return false;
    const vivos = Array.isArray(window.listaAliados) ? window.listaAliados.filter(a => a && !a.estaMorrendo) : [];
    if (!vivos.includes(alvo)) return false;
    if (!this.removerDoInventario(k, 1)) return false;
    const hs = (typeof window !== 'undefined') ? window.HeldSystem : null;
    const antigo = hs && typeof hs.getHeldId === 'function' ? hs.getHeldId(alvo) : (alvo.equipadoItem ? String(alvo.equipadoItem) : null);
    if (hs && typeof hs.equipHeld === 'function') hs.equipHeld(alvo, k, {});
    else if (hs && typeof hs.setHeld === 'function') hs.setHeld(alvo, k);
    else alvo.equipadoItem = k;
    if (antigo) {
      const devolvido = this.adicionarAoInventario(antigo, 1);
      if (!devolvido) {
        // reverte a troca se não houver espaço para o item antigo (improvável)
        if (hs && typeof hs.setHeld === 'function') hs.setHeld(alvo, antigo, { semOnEquip: true });
        else alvo.equipadoItem = antigo;
        this.adicionarAoInventario(k, 1);
        window.hud?.enviarMensagemLog(' Não foi possível trocar o item (bolsa cheia).');
        return false;
      }
    }
    const nomeItem = typeof this._nomeItemUso === 'function' ? this._nomeItemUso(k) : k;
    const nomeAlvo = alvo.nome || 'Aliado';
    const nomeLider = (window.player && window.player.nome) ? window.player.nome : 'Líder';
    if (antigo) {
      const nomeAntigo = typeof this._nomeItemUso === 'function' ? this._nomeItemUso(antigo) : antigo;
      window.hud?.enviarMensagemLog(' <b>' + nomeLider + '</b> deu <b>' + nomeItem + '</b> para <b>' + nomeAlvo + '</b> e recebeu <b>' + nomeAntigo + '</b>.');
    } else {
      window.hud?.enviarMensagemLog(' <b>' + nomeLider + '</b> deu <b>' + nomeItem + '</b> para <b>' + nomeAlvo + '</b>.');
    }
    return true;
  }

  executarAcaoItemInventario(id, acao) {
    const k = String(id || '');
    const a = String(acao || '');
    if (a === 'comer') {
      if (!this.podeComerInventario(k)) return false;
      return this.usarItemDoInventario(k);
    }
    if (a === 'usar') {
      if (!this.podeUsarInventario(k) || this.podeComerInventario(k)) return false;
      return this.usarItemDoInventario(k);
    }
    if (a === 'lancar') {
      return this.lancarItemDoInventario(k);
    }
    if (a === 'largar') {
      return this.largarItemDoInventario(k);
    }
    if (a === 'dar') {
      window.hud?.enviarMensagemLog(' Selecione um aliado para receber o item.');
      return false;
    }
    return false;
  }

 usarItemSelecionado() {
 const bolsa = (typeof window !== "undefined") ? window.menuBolsa : null;
 const itens = bolsa && Array.isArray(bolsa.itens) ? bolsa.itens : (window.inventarioJogador || []);
 if (!itens.length) {
 window.hud?.enviarMensagemLog(" A bolsa estÃ¡ vazia â€” nada para usar.");
 return false;
 }
 const cursor = bolsa ? bolsa.cursor : 0;
 const item = itens[cursor];
 if (!item) return false;
 return this.usarItemDoInventario(item.id);
 }

  _droparItemNoChao(id, gridX, gridY) {
    const db = (typeof window !== 'undefined' && window.ITENS_PMDO) ? window.ITENS_PMDO[id] : null;
    const sprite = db ? (db.sprite || '') : '';
    if (!sprite) return null;
    const gx = Math.floor(Number(gridX)), gy = Math.floor(Number(gridY));
    const g = (typeof window !== 'undefined') ? window._gradeAtual : null;
    const livre = (x, y) => {
      if (!g || !g[y] || g[y][x] == null) return false;
      if (g[y][x] === 0) return false;
      return !this.itens.some(it => it && Math.floor(Number(it.x ?? it.gridX)) === x && Math.floor(Number(it.y ?? it.gridY)) === y);
    };
    let tile = { x: gx, y: gy };
    if (!livre(tile.x, tile.y)) {
      const viz = [[0,0],[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1],[2,0],[-2,0],[0,2],[0,-2]];
      const achou = viz.find(([dx,dy]) => livre(gx+dx, gy+dy));
      if (achou) tile = { x: gx+achou[0], y: gy+achou[1] };
      else if (!g || !g[tile.y] || g[tile.y][tile.x] === 0) return null;
    }
    const item = { id, sprite, x: tile.x, y: tile.y, gridX: tile.x, gridY: tile.y };
    this.itens.push(item);
    return item;
  }

 spawnEspecificoAoLadoDoLider(id) {
 const db = (typeof window !== 'undefined' && window.ITENS_PMDO) ? window.ITENS_PMDO[id] : null;
 if (!db) return null;
 const tile = this._acharTileAoLadoDoLider();
 if (!tile) return null;
 const sprite = db.sprite || "";
 if (!sprite) return null;
 const item = { id, sprite, x: tile.x, y: tile.y, gridX: tile.x, gridY: tile.y };
 this.itens.push(item);
 const nome = window.obterNomeItemPorIdioma ? window.obterNomeItemPorIdioma(id) : ((db.nomePt && db.nomePt.trim()) || db.nomeEn || id);
 return { item, nome };
 }

 spawnAleatorioAoLadoDoLider() {
 const pool = this._garantirPool();
 if (!pool.length) return null;
 const tile = this._acharTileAoLadoDoLider();
 if (!tile) return null;
 const id = pool[Math.floor(Math.random() * pool.length)];
 const db = window.ITENS_PMDO[id];
 const sprite = db ? (db.sprite || "") : "";
 if (!sprite) return null;
 const item = { id, sprite, x: tile.x, y: tile.y, gridX: tile.x, gridY: tile.y };
 this.itens.push(item);
 const nome = window.obterNomeItemPorIdioma ? window.obterNomeItemPorIdioma(id) : (db ? ((db.nomePt && db.nomePt.trim()) || db.nomeEn || id) : id);
 return { item, nome };
 }

  // Rebound Orb (orb_rebound): aplica mini_counter na equipe em area range 5 (canonico AreaAction TargetAlignments 3)
  usarOrbRebound(usuario, opcoes = {}) {
    if (!usuario) return false;
    const nome = this._nomeItemUso("orb_rebound");
    const range = 5;
    const candidatos = [];
    const lider = (typeof window !== "undefined" && window.player) ? window.player : null;
    if (lider && !lider.estaMorrendo) candidatos.push(lider);
    const aliados = Array.isArray(window.listaAliados) ? window.listaAliados : [];
    for (const a of aliados) {
      if (!a || a.estaMorrendo) continue;
      if (!candidatos.includes(a)) candidatos.push(a);
    }
    const alvos = [];
    for (const c of candidatos) {
      const d = Math.max(Math.abs((c.gridX || 0) - (usuario.gridX || 0)), Math.abs((c.gridY || 0) - (usuario.gridY || 0)));
      if (d <= range) alvos.push(c);
    }
    if (alvos.length === 0) alvos.push(usuario);
    let aplicados = 0;
    for (const alvo of alvos) {
      if (window.statusEngine && typeof window.statusEngine.aplicarStatus === "function") {
        const r = window.statusEngine.aplicarStatus(alvo, "mini_counter", { counter: 50 });
        if (!r || r.ok !== false) aplicados++;
      } else {
        alvo.statusAtual = "mini_counter";
        alvo.statusCount = 50;
        aplicados++;
      }
    }
    if (opcoes && opcoes.consumirEquipado) {
      if (String(usuario.equipadoItem || "") === "orb_rebound") usuario.equipadoItem = null;
    } else {
      this.removerDoInventario("orb_rebound", 1);
    }
    if (window.effectManager && typeof window.effectManager.playEffect === "function") {
      try {
        const cx = (usuario.pixelX || 0) + 12;
        const cy = (usuario.pixelY || 0) + 12;
        window.effectManager.playEffect("Column_White", { x: cx, y: cy, dir: usuario.linha || 2, delay: 0 });
      } catch (_) {}
    }
    window.hud?.enviarMensagemLog(` <b>${usuario.nome}</b> usou <b>${nome}</b>! A equipe entrou em estado de Mini-Contra-Ataque.`);
    return true;
  }

  // Stick (ammo_stick): arremesso em linha reta na direcao do olhar, dano 50 + flinch (canonico UseEvent)

  _alvosOrbWand(usuario, alvoTipo, alcance) {
    const r = Math.max(0, Number(alcance || 0));
    const ux = usuario?.gridX || 0, uy = usuario?.gridY || 0;
    const vivos = (arr) => (Array.isArray(arr) ? arr.filter(a => a && !a.estaMorrendo) : []);
    const inimigos = vivos(window.listaInimigos);
    const aliados = vivos(window.listaAliados);
    const equipe = [window.player, ...aliados].filter(a => a && !a.estaMorrendo);
    const dist = (a) => Math.max(Math.abs((a.gridX||0)-ux), Math.abs((a.gridY||0)-uy));
    // TargetAlignments: 1=self,2=ally,3=team,4=enemy,6=ally+enemy,7=all
    if (alvoTipo === 1) return [usuario].filter(Boolean);
    if (alvoTipo === 2) return aliados.filter(a => dist(a) <= r);
    if (alvoTipo === 3) return equipe.filter(a => dist(a) <= r);
    if (alvoTipo === 4) return inimigos.filter(a => dist(a) <= r);
    if (alvoTipo === 6) return [...aliados, ...inimigos].filter(a => dist(a) <= r);
    if (alvoTipo === 7) return [...equipe, ...inimigos].filter(a => a !== usuario && dist(a) <= r);
    return inimigos.filter(a => dist(a) <= r);
  }

  _aplicarEfeitoOrbWand(id, usuario, alvo, efeito) {
    const t = String(efeito?.t || '');
    const nomeAlvo = alvo?.nome || 'alvo';
    const nomeItem = this._nomeItemUso(id);
    if (!alvo || alvo.estaMorrendo) return false;
    if (t === 'StatusBattleEvent' || t === 'StatusStateBattleEvent') {
      const st = String(efeito.StatusID || '');
      if (st && window.statusEngine?.aplicarStatus) {
        const counter = Number(efeito.Counter);
        const r = window.statusEngine.aplicarStatus(alvo, st, {
          counter: Number.isFinite(counter) ? counter : undefined,
          silencioso: false
        });
        return !!(r && r.ok !== false);
      }
    }
    if (t === 'StatusStackBattleEvent') {
      const st = String(efeito.StatusID || '');
      const stack = Number(efeito.Stack || 0);
      if (st && window.statStageEngine?.aplicarEstagio) {
        // map mod_speed/mod_evasion/mod_accuracy/mod_attack etc
        const map = { mod_speed:'spd', mod_evasion:'eva', mod_accuracy:'acc', mod_attack:'atk', mod_defense:'def', mod_special_attack:'spAtk', mod_special_defense:'spDef' };
        const stat = map[st] || st.replace('mod_','');
        window.statStageEngine.aplicarEstagio(alvo, stat, stack, { silencioso: false });
        return true;
      }
      if (st && window.statusEngine?.aplicarStatus) {
        window.statusEngine.aplicarStatus(alvo, st, { silencioso: false });
        return true;
      }
    }
    if (t === 'CutHPDamageEvent') {
      const frac = Math.max(1, Number(efeito.HPFraction || 2));
      const dano = Math.max(1, Math.floor((alvo.hpAtual || alvo.hp || 1) / frac));
      if (typeof alvo.receberDano === 'function') alvo.receberDano(dano, { atacante: usuario, contact: false });
      else if (typeof alvo._setHP === 'function') alvo._setHP(alvo, Math.max(0, (alvo.hpAtual || 0) - dano));
      return true;
    }
    if (t === 'OHKODamageEvent') {
      const dano = Math.max(1, Number(alvo.hpAtual || alvo.hp || 1));
      if (typeof alvo.receberDano === 'function') alvo.receberDano(dano, { atacante: usuario, contact: false });
      else if (typeof alvo._setHP === 'function') alvo._setHP(alvo, 0);
      return true;
    }
    if (t === 'DamageFormulaEvent') {
      const dano = 30;
      if (typeof alvo.receberDano === 'function') alvo.receberDano(dano, { atacante: usuario, contact: false });
      else if (typeof alvo._setHP === 'function') alvo._setHP(alvo, Math.max(0, (alvo.hpAtual || 0) - dano));
      return true;
    }
    if (t === 'RandomWarpEvent' || t === 'WarpToEndEvent' || t === 'WarpHereEvent') {
      this._aplicarEfeitoSemente(t === 'WarpToEndEvent' ? 'seed_pure' : 'seed_warp', alvo, { silencioso: false });
      return true;
    }
    if (t === 'KnockBackEvent') {
      const distKB = Math.max(1, Number(efeito.Distance || 4));
      const dx = Math.sign((alvo.gridX||0) - (usuario.gridX||0));
      const dy = Math.sign((alvo.gridY||0) - (usuario.gridY||0));
      let nx = alvo.gridX||0, ny = alvo.gridY||0;
      for (let s=0;s<distKB;s++) {
        const tx=nx+dx, ty=ny+dy;
        if (window.dungeon?.isChao && !window.dungeon.isChao(tx,ty)) break;
        if (window.dungeon?.obterAtorEm && window.dungeon.obterAtorEm(tx,ty)) break;
        nx=tx; ny=ty;
      }
      alvo.gridX=nx; alvo.gridY=ny; if (Number.isFinite(alvo.x)) alvo.x=nx*24; if (Number.isFinite(alvo.y)) alvo.y=ny*24;
      window.hud?.enviarMensagemLog(` <b>${nomeAlvo}</b> foi arremessado por <b>${nomeItem}</b>!`);
      return true;
    }
    if (t === 'PounceEvent') {
      // Pounce Wand: teleporta usuário para perto do alvo atingido.
      const ax = alvo.gridX||0, ay = alvo.gridY||0;
      const candidatos = [[ax-1,ay],[ax+1,ay],[ax,ay-1],[ax,ay+1],[ax-1,ay-1],[ax+1,ay-1],[ax-1,ay+1],[ax+1,ay+1]];
      let dest = null;
      for (const [cx,cy] of candidatos) {
        if (window.dungeon?.isChao && !window.dungeon.isChao(cx,cy)) continue;
        if (window.dungeon?.obterAtorEm && window.dungeon.obterAtorEm(cx,cy)) continue;
        dest = {x:cx,y:cy}; break;
      }
      if (!dest && window.dungeon?.isChao && window.dungeon.isChao(ax,ay) && (!window.dungeon?.obterAtorEm || !window.dungeon.obterAtorEm(ax,ay))) dest={x:ax,y:ay};
      if (dest) {
        usuario.gridX=dest.x; usuario.gridY=dest.y;
        if (Number.isFinite(usuario.x)) usuario.x=dest.x*24;
        if (Number.isFinite(usuario.y)) usuario.y=dest.y*24;
        window.hud?.enviarMensagemLog(` <b>${usuario.nome}</b> saltou até <b>${nomeAlvo}</b>!`);
        return true;
      }
      return false;
    }
    // === Efeitos canonicos adicionais (orb/wand) ===
    if (t === 'DisableBattleEvent') {
      // DisableBattleEvent: sela o ultimo golpe usado (slot 0 se desconhecido).
      const slot = Number.isFinite(Number(alvo._ultimoSlotUsado)) ? Number(alvo._ultimoSlotUsado) : 0;
      const r = window.statusEngine?.aplicarStatus?.(alvo, 'disable', { slot, silencioso: false });
      return !!(r && r.ok !== false);
    }
    if (t === 'TypeWeatherEvent') {
      // TypeWeatherEvent: o clima e escolhido pelo tipo primario do usuario.
      const TIPO_CLIMA = {
        fire:'sunny', water:'rain', rock:'sandstorm', ground:'sandstorm', steel:'sandstorm',
        ice:'hail', grass:'sunny', fighting:'sunny', bug:'sunny'
      };
      const tipos = (Array.isArray(usuario.tiposElementais) ? usuario.tiposElementais : []).map(String);
      let clima = null;
      for (const tp of tipos) if (TIPO_CLIMA[tp.toLowerCase()]) { clima = TIPO_CLIMA[tp.toLowerCase()]; break; }
      if (!clima) clima = 'rain';
      if (window.mapStatus?.aplicar) {
        window.mapStatus.aplicar(clima, 50);
        window.hud?.enviarMensagemLog(` <b>${nomeItem}</b> mudou o clima para ${clima}!`);
        return true;
      }
      return false;
    }
    if (t === 'RemoveTerrainStateEvent') {
      // RemoveTerrainStateEvent no tile atingido. Water/Lava/Abyss/Foliage
      // sao no-ops neste motor (ver dungeon.js); Wall e convertido em chao.
      const estados = (Array.isArray(ef.States) ? ef.States : [])
        .map(s => String((s && typeof s === 'object') ? (s.type || s.name || '') : s));
      const removeWall = estados.some(s => /WallTerrainState/i.test(s));
      const x = Number.isInteger(alvo.gridX) ? alvo.gridX : 0;
      const y = Number.isInteger(alvo.gridY) ? alvo.gridY : 0;
      if (removeWall && window.dungeon?.alterarTerreno && window.dungeon.terrenoTipo(x, y) === 'wall') {
        return window.dungeon.alterarTerreno(x, y, 'floor');
      }
      return true;
    }
    if (t === 'DevolveEvent') {
      const anterior = alvo.promoteFrom || alvo._evolucaoAnterior || alvo.especieAnterior;
      if (!anterior) {
        window.hud?.enviarMensagemLog(` <b>${nomeAlvo}</b> nao tem uma forma anterior.`);
        return false;
      }
      alvo.nome = anterior;
      alvo._devolvido = true;
      window.hud?.enviarMensagemLog(` <b>${nomeAlvo}</b> voltou para ${anterior}!`);
      return true;
    }
    if (t === 'ItemizerEvent') {
      // ItemizerEvent: transforma o alvo em um item no chao (aproximacao: dropa o item que segura).
      const hsItem = (typeof window !== 'undefined') ? window.HeldSystem : null;
      const item = hsItem && typeof hsItem.getHeldId === 'function'
        ? hsItem.getHeldId(alvo) : (alvo.equipadoItem || null);
      if (!item) {
        window.hud?.enviarMensagemLog(` <b>${nomeAlvo}</b> nao segurava um item para itemizar.`);
        return false;
      }
      this._droparItemNoChao(item, alvo.gridX || 0, alvo.gridY || 0);
      if (hsItem && typeof hsItem.setHeld === 'function') hsItem.setHeld(alvo, null);
      else alvo.equipadoItem = null;
      window.hud?.enviarMensagemLog(` <b>${nomeAlvo}</b> foi transformado em item!`);
      return true;
    }
    if (t === 'MugItemEvent') {
      // MugItemEvent: rouba o item segurado pelo inimigo e entrega ao usuario.
      const hsMug = (typeof window !== 'undefined') ? window.HeldSystem : null;
      const item = hsMug && typeof hsMug.getHeldId === 'function'
        ? hsMug.getHeldId(alvo) : (alvo.equipadoItem || null);
      if (!item) {
        window.hud?.enviarMensagemLog(` <b>${nomeAlvo}</b> nao segurava nada para roubar.`);
        return false;
      }
      if (hsMug && typeof hsMug.setHeld === 'function') hsMug.setHeld(alvo, null);
      else alvo.equipadoItem = null;
      if (this.adicionarAoInventario && this.adicionarAoInventario(item, 1) === false) this._droparItemNoChao(item, usuario.gridX || 0, usuario.gridY || 0);
      window.hud?.enviarMensagemLog(` <b>${usuario.nome}</b> roubou <b>${item}</b> de <b>${nomeAlvo}</b>!`);
      return true;
    }
    if (t === 'ChangeToAbilityEvent') {
      // Canonico orb_nullify.json: TargetAbility = "none".
      const ability = String(efeito.TargetAbility || efeito.AbilityID || 'none');
      alvo.intrinsic = ability;
      if ('ability' in alvo) alvo.ability = ability;
      if ('habilidade' in alvo) alvo.habilidade = ability;
      window.hud?.enviarMensagemLog(` <b>${nomeAlvo}</b> teve sua habilidade anulada!`);
      return true;
    }
    if (t === 'LureEvent') {
      // LureEvent: atrai inimigos da vicinity para perto do usuario.
      for (const e of (Array.isArray(window.listaInimigos) ? window.listaInimigos : [])) {
        if (!e || e.estaMorrendo || e === alvo) continue;
        const d = Math.max(Math.abs((e.gridX || 0) - (alvo.gridX || 0)), Math.abs((e.gridY || 0) - (alvo.gridY || 0)));
        if (d > 8) continue;
        if (typeof e.moverPara === 'function') { try { e.moverPara(alvo.gridX || 0, alvo.gridY || 0, { forcar: true, semOnWalk: true }); } catch (_) {} }
      }
      window.hud?.enviarMensagemLog(` <b>${nomeItem}</b> atraiu os inimigos!`);
      return true;
    }
    if (t === 'SwitcherEvent') {
      const ax = usuario.gridX || 0, ay = usuario.gridY || 0;
      const bx = alvo.gridX || 0, by = alvo.gridY || 0;
      usuario.gridX = bx; usuario.gridY = by; alvo.gridX = ax; alvo.gridY = ay;
      if (Number.isFinite(usuario.x)) { usuario.x = bx * 24; usuario.y = by * 24; }
      if (Number.isFinite(alvo.x)) { alvo.x = ax * 24; alvo.y = ay * 24; }
      window.hud?.enviarMensagemLog(` <b>${usuario.nome}</b> trocou de lugar com <b>${nomeAlvo}</b>!`);
      return true;
    }
    if (t === 'ReverseStateStatusBattleEvent' || t === 'AdNihiloEvent' || t === 'RemoveStateStatusBattleEvent') {
      // Topsy-Turvy inverte estagios; Purge (AdNihilo) zera todos.
      const sse = window.statStageEngine;
      if (!sse || typeof sse.obterEstagio !== 'function') return false;
      const stats = ['atk', 'def', 'spAtk', 'spDef', 'spd', 'acc', 'eva'];
      for (const st of stats) {
        const v = Number(sse.obterEstagio(alvo, st) || 0);
        if (v === 0) continue;
        if (sse.definirEstagio) sse.definirEstagio(alvo, st, t === 'ReverseStateStatusBattleEvent' ? -v : 0);
        else if (sse.aplicarEstagio) sse.aplicarEstagio(alvo, st, -v, { silencioso: true });
      }
      window.hud?.enviarMensagemLog(` <b>${nomeAlvo}</b> teve os estagios ${t === 'ReverseStateStatusBattleEvent' ? 'invertidos' : 'removidos'}!`);
      return true;
    }
    if (t === 'TransformEvent') {
      // Transfer Wand: copia os tipos do usuario para o alvo (TransformEvent canonico).
      const tipos = Array.isArray(usuario.tiposElementais) ? usuario.tiposElementais.slice() : null;
      if (tipos) alvo.tiposElementais = tipos;
      alvo.transformadoDe = usuario.nome || true;
      window.hud?.enviarMensagemLog(` <b>${nomeAlvo}</b> copiou os tipos de <b>${usuario.nome}</b>!`);
      return true;
    }
    if (t === 'RestoreHPEvent') {
      const max = (typeof alvo.obterVidaMaxima === 'function') ? alvo.obterVidaMaxima() : (alvo.vidaMaximaBase || 45);
      if (typeof alvo._setHP === 'function') alvo._setHP(alvo, max);
      else alvo.hpAtual = max;
      if (alvo === window.player) window.heroiHP = max;
      window.hud?.enviarMensagemLog(` <b>${nomeAlvo}</b> recuperou todo o HP!`);
      return true;
    }
    if (t === 'IndisponivelEvent') {
      window.hud?.enviarMensagemLog(` <b>${nomeItem}</b> ainda nao foi liberado nesta versao.`);
      return false;
    }
    return false;
  }

  _efeitosItemMagico(id) {
    // Transcricao dos UseEvent/ProximityEvent dos JSONs canonicos do PMDO 0.8.12.
    // Contadores e stacks conferidos em third_party/PMDOSetup/PMDO/Data/Item/.
    const M = {
      // === Orbs liberadas ===
      orb_petrify:     [{t:'StatusStateBattleEvent',StatusID:'paralyze',Counter:11}],
      orb_slumber:     [{t:'StatusStateBattleEvent',StatusID:'sleep',Counter:15}],
      orb_totter:      [{t:'StatusStateBattleEvent',StatusID:'confuse',Counter:15}],
      orb_freeze:      [{t:'StatusStateBattleEvent',StatusID:'freeze',Counter:10}],
      orb_foe_hold:    [{t:'StatusStateBattleEvent',StatusID:'immobilized',Counter:20}],
      orb_slow:        [{t:'StatusStackBattleEvent',StatusID:'mod_speed',Stack:-1}],
      orb_halving:     [{t:'CutHPDamageEvent',HPFraction:2}],
      orb_one_shot:    [{t:'OHKODamageEvent'}],
      orb_spurn:       [{t:'RandomWarpEvent'}],
      orb_stayaway:    [{t:'StatusStateBattleEvent',StatusID:'sleep',Counter:-1},{t:'WarpToEndEvent'}],
      orb_all_aim:     [{t:'StatusBattleEvent',StatusID:'sure_shot'}],
      orb_all_dodge:   [{t:'StatusStackBattleEvent',StatusID:'mod_evasion',Stack:6}],
      orb_endure:      [{t:'StatusStateBattleEvent',StatusID:'endure',Counter:11}],
      orb_invisify:    [{t:'StatusBattleEvent',StatusID:'invisible'}],
      orb_mobile:      [{t:'StatusBattleEvent',StatusID:'super_mobile'}],
      orb_pierce:      [{t:'StatusBattleEvent',StatusID:'pierce'}],
      orb_mirror:      [{t:'StatusStateBattleEvent',StatusID:'magic_coat',Counter:30}],
      orb_all_protect: [{t:'StatusStateBattleEvent',StatusID:'all_protect',Counter:4}],
      orb_cleanse:     [{t:'CleanseTeamEvent'}],
      orb_escape:      [{t:'ExitDungeonEvent'}],
      orb_rebound:     [{t:'StatusBattleEvent',StatusID:'mini_counter',Counter:50}],
      orb_devolve:     [{t:'DevolveEvent'}],
      orb_foe_seal:    [{t:'DisableBattleEvent'}],
      orb_itemizer:    [{t:'ItemizerEvent'}],
      orb_monster:     [{t:'MonsterHouseOwnerEvent'}],
      orb_mug:         [{t:'MugItemEvent'}],
      orb_nullify:     [{t:'ChangeToAbilityEvent'}],
      orb_revival:     [{t:'ReviveAllEvent'}],
      // Orbs de chao/utilidade (UseEvent/ProximityEvent do JSON).
      orb_trap_see:    [{t:'RevealTrapsEvent'}],
      orb_trapbust:    [{t:'RemoveTrapsEvent'}],
      orb_scanner:     [{t:'GiveMapStatusEvent',StatusID:'scanner'}],
      orb_luminous:    [{t:'MapOutEvent'},{t:'LuminousEvent'}],
      orb_trawl:       [{t:'TrawlEvent'}],
      orb_rollcall:    [{t:'WarpHereEvent'}],
      orb_weather:     [{t:'TypeWeatherEvent'}],
      orb_invert:      [{t:'GiveMapStatusEvent',StatusID:'inverse'}],
      orb_fill_in:     [{t:'RemoveTerrainStateEvent',States:['WaterTerrainState','LavaTerrainState','AbyssTerrainState']}],
      orb_one_room:    [{t:'RemoveTerrainStateEvent',States:['WallTerrainState','FoliageTerrainState']},{t:'MapOutEvent'}],
      // Released=false no canonico: efeitos aproximados, mantidos para o modo dev.
      orb_all_hit:     [{t:'StatusStackBattleEvent',StatusID:'mod_accuracy',Stack:6}],
      orb_all_power_up:[{t:'StatusStackBattleEvent',StatusID:'mod_attack',Stack:6},{t:'StatusStackBattleEvent',StatusID:'mod_special_attack',Stack:6}],
      orb_health:      [{t:'RestoreHPEvent'}],
      // === Wands liberadas ===
      wand_fear:       [{t:'StatusStateBattleEvent',StatusID:'flinch',Counter:4}],
      wand_lob:        [{t:'DamageFormulaEvent',Damage:30}],
      wand_lure:       [{t:'LureEvent'}],
      wand_path:       [{t:'RemoveTrapsEvent'},{t:'RemoveTerrainStateEvent'}],
      wand_pounce:     [{t:'PounceEvent'}],
      wand_purge:      [{t:'AdNihiloEvent'},{t:'RemoveStateStatusBattleEvent'}],
      wand_slow:       [{t:'StatusStackBattleEvent',StatusID:'mod_speed',Stack:-1}],
      wand_switcher:   [{t:'SwitcherEvent'}],
      wand_topsy_turvy:[{t:'ReverseStateStatusBattleEvent'}],
      wand_transfer:   [{t:'TransformEvent'}],
      wand_vanish:     [{t:'StatusBattleEvent',StatusID:'invisible'}],
      wand_warp:       [{t:'RandomWarpEvent'}],
      wand_whirlwind:  [{t:'KnockBackEvent',Distance:8}],
      // Released=false no canonico
      wand_totter:     [{t:'IndisponivelEvent'}],
    };
    return M[String(id||'')] || null;
  }

  _metaItemMagico(id) {
    // TargetAlignments/Range lidos do UseAction dos JSONs canonicos.
    // 1=self, 2=ally, 3=team, 4=enemy, 6=ally+enemy, 7=all, 0=floor/tile.
    const META = {
      orb_petrify:{alvo:4,range:5}, orb_slumber:{alvo:4,range:5}, orb_totter:{alvo:4,range:5},
      orb_freeze:{alvo:4,range:5}, orb_foe_hold:{alvo:4,range:5}, orb_foe_seal:{alvo:4,range:5},
      orb_slow:{alvo:4,range:5}, orb_halving:{alvo:4,range:5}, orb_one_shot:{alvo:4,range:5},
      orb_spurn:{alvo:4,range:5}, orb_stayaway:{alvo:4,range:5}, orb_devolve:{alvo:4,range:5},
      orb_itemizer:{alvo:4,range:1}, orb_mug:{alvo:4,range:80}, orb_nullify:{alvo:4,range:80},
      orb_all_aim:{alvo:3,range:5}, orb_all_dodge:{alvo:3,range:5}, orb_all_hit:{alvo:3,range:5},
      orb_all_power_up:{alvo:3,range:5}, orb_endure:{alvo:3,range:5}, orb_invisify:{alvo:3,range:5},
      orb_mobile:{alvo:3,range:5}, orb_pierce:{alvo:3,range:5}, orb_mirror:{alvo:3,range:5},
      orb_all_protect:{alvo:3,range:5}, orb_rebound:{alvo:3,range:5}, orb_health:{alvo:3,range:5},
      orb_cleanse:{alvo:1,range:0}, orb_escape:{alvo:1,range:0}, orb_invert:{alvo:1,range:0},
      orb_weather:{alvo:1,range:0}, orb_revival:{alvo:1,range:0}, orb_monster:{alvo:1,range:0},
      orb_scanner:{alvo:1,range:80}, orb_trawl:{alvo:1,range:80}, orb_rollcall:{alvo:2,range:80},
      orb_trap_see:{alvo:0,range:80}, orb_trapbust:{alvo:0,range:80}, orb_luminous:{alvo:0,range:80},
      orb_fill_in:{alvo:0,range:80}, orb_one_room:{alvo:0,range:80},
      wand_fear:{alvo:7,range:80,wand:true}, wand_slow:{alvo:7,range:80,wand:true},
      wand_totter:{alvo:7,range:80,wand:true}, wand_vanish:{alvo:7,range:80,wand:true},
      wand_warp:{alvo:7,range:80,wand:true}, wand_whirlwind:{alvo:7,range:80,wand:true},
      wand_lob:{alvo:7,range:80,wand:true}, wand_pounce:{alvo:7,range:80,wand:true},
      wand_lure:{alvo:7,range:80,wand:true}, wand_path:{alvo:6,range:8,wand:true},
      wand_purge:{alvo:7,range:80,wand:true}, wand_switcher:{alvo:7,range:80,wand:true},
      wand_topsy_turvy:{alvo:7,range:80,wand:true}, wand_transfer:{alvo:7,range:80,wand:true},
    };
    return META[String(id||'')] || (String(id||'').startsWith('wand_') ? {alvo:7,range:80,wand:true} : {alvo:4,range:5,wand:false});
  }

  _aplicarEfeitoChaoOrb(id, usuario, ef) {
    const t = String(ef?.t || '');
    const nome = this._nomeItemUso(id);
    const map = window.dungeon?.mapaAtual;
    // TileMetaBattleEvent.cs:457-521 -- MapOutEvent/MapOutRadiusEvent marcam
    // None -> Hinted (so geografia). RevealFloorEvent/Scanner marcam Traversed.
    const revelarAndar = (hinted = false) => {
      const mm = window.minimap || window.miniMap;
      if (!map || !mm) return 0;
      const revelar = (hinted && typeof mm.hintarTile === 'function') ? mm.hintarTile : mm.revelarTile;
      if (typeof revelar !== 'function') return 0;
      let n = 0;
      for (let y = 0; y < (map.altura || 0); y++) for (let x = 0; x < (map.largura || 0); x++) {
        if (window.dungeon?.isChao && window.dungeon.isChao(x, y) && revelar.call(mm, x, y) !== false) n++;
      }
      return n;
    };
    if (t === 'RevealTrapsEvent') {
      let n=0;
      const traps = window.dungeon?.armadilhas;
      if (traps && typeof traps.forEach === 'function') {
        traps.forEach((tr, key) => { if (tr && !tr.revelada) { tr.revelada=true; n++; } });
      }
      if (window.trapEngine?.sincronizarLista) try { window.trapEngine.sincronizarLista(window.dungeon); } catch(_){}
      window.hud?.enviarMensagemLog(n>0 ? ` Armadilhas reveladas: ${n}.` : ' Nenhuma armadilha oculta encontrada.');
      return true;
    }
    if (t === 'RemoveTrapsEvent') {
      let n=0;
      const traps = window.dungeon?.armadilhas;
      if (traps && typeof traps.forEach === 'function') {
        const keys=[]; traps.forEach((_,k)=>keys.push(k));
        for (const k of keys) { if (window.dungeon.removerArmadilha) { const [x,y]=k.split(',').map(Number); if (window.dungeon.removerArmadilha(x,y)) n++; } else { traps.delete(k); n++; } }
      }
      if (window.trapEngine?.sincronizarLista) try { window.trapEngine.sincronizarLista(window.dungeon); } catch(_){}
      window.hud?.enviarMensagemLog(n>0 ? ` Armadilhas destruídas: ${n}.` : ' Nenhuma armadilha para destruir.');
      return true;
    }
    if (t === 'RevealFloorEvent' || t === 'MapOutEvent') {
      const n = revelarAndar(t === 'MapOutEvent');
      window.hud?.enviarMensagemLog(n > 0 ? ' O layout do andar foi revelado!' : ' O andar ja estava todo revelado.');
      return true;
    }
    if (t === 'GiveMapStatusEvent') {
      const st = String(ef.StatusID || '');
      if (st === 'scanner') {
        // MapStatusInfo.cs ii==41: visao total de personagens, itens e armadilhas.
        revelarAndar();
        const armadilhas = window.dungeon?.armadilhas;
        if (armadilhas && typeof armadilhas.forEach === 'function') {
          armadilhas.forEach((tr) => { if (tr) tr.revelada = true; });
        }
        if (window.mapStatus?.aplicar) window.mapStatus.aplicar('scanner', 0);
        window.hud?.enviarMensagemLog(' <b>Scanner</b>: o andar foi totalmente revelado!');
        return true;
      }
      if (window.mapStatus?.aplicar) {
        window.mapStatus.aplicar(st, 50);
        window.hud?.enviarMensagemLog(` <b>${nome}</b> ativou ${st} no andar!`);
        return true;
      }
      return false;
    }
    if (t === 'LuminousEvent') {
      // LuminousEvent: CharSight/TileSight = Clear, raio -1. Aqui: revela o
      // andar e torna visiveis itens e personagens (o minimapa ja faz isso).
      revelarAndar();
      window.hud?.enviarMensagemLog(' <b>Luminous Orb</b>: visao total do andar!');
      return true;
    }
    if (t === 'TrawlEvent') {
      const itens = window.itensChaoManager?.itens || window.itensNoChao || [];
      const px=usuario.gridX||0, py=usuario.gridY||0;
      let n=0;
      for (const it of itens) {
        if (!it || it.coletado) continue;
        // move para perto do jogador em um tile livre
        let colocado=false;
        for (let r=1;r<=4 && !colocado;r++) {
          for (let dx=-r;dx<=r && !colocado;dx++) for (let dy=-r;dy<=r && !colocado;dy++) {
            if (Math.max(Math.abs(dx),Math.abs(dy))!==r) continue;
            const nx=px+dx, ny=py+dy;
            if (!window.dungeon?.isChao(nx,ny)) continue;
            if (window.dungeon?.ehEscada && window.dungeon.ehEscada(nx,ny)) continue;
            if (itens.some(o=>o!==it && !o.coletado && o.gridX===nx && o.gridY===ny)) continue;
            it.gridX=nx; it.gridY=ny; it.x=nx; it.y=ny; n++; colocado=true;
          }
        }
      }
      window.hud?.enviarMensagemLog(n>0 ? ` Itens puxados: ${n}.` : ' Nenhum item para puxar.');
      return true;
    }
    if (t === 'WarpAlliesToUserEvent') {
      const aliados = (Array.isArray(window.listaAliados)?window.listaAliados:[]).filter(a=>a&&!a.estaMorrendo);
      const px=usuario.gridX||0, py=usuario.gridY||0;
      let n=0;
      for (const a of aliados) {
        let colocado=false;
        for (let r=1;r<=4 && !colocado;r++) {
          for (let dx=-r;dx<=r && !colocado;dx++) for (let dy=-r;dy<=r && !colocado;dy++) {
            if (Math.max(Math.abs(dx),Math.abs(dy))!==r) continue;
            const nx=px+dx, ny=py+dy;
            if (!window.dungeon?.isChao(nx,ny)) continue;
            if (window.dungeon?.obterAtorEm && window.dungeon.obterAtorEm(nx,ny)) continue;
            a.gridX=nx; a.gridY=ny; if(Number.isFinite(a.x)) a.x=nx*24; if(Number.isFinite(a.y)) a.y=ny*24; n++; colocado=true;
          }
        }
      }
      window.hud?.enviarMensagemLog(n>0 ? ` Aliados reunidos: ${n}.` : ' Nenhum aliado para reunir.');
      return true;
    }
    if (t === 'RandomWeatherEvent') {
      const climas = ['sunny','rain','sandstorm','hail','fog','snow'];
      const pick = climas[Math.floor(Math.random()*climas.length)];
      if (window.mapStatus?.aplicar) { window.mapStatus.aplicar(pick, 50); window.hud?.enviarMensagemLog(` O clima mudou!`); return true; }
      window.hud?.enviarMensagemLog(` <b>${nome}</b> não conseguiu mudar o clima.`);
      return false;
    }
    if (t === 'InvertMapEvent') {
      if (window.mapStatus?.limpar) { window.mapStatus.limpar(); window.hud?.enviarMensagemLog(' O status do mapa foi invertido/limpo.'); return true; }
      return false;
    }
    if (t === 'RemoveTerrainStateEvent') {
      // Fill In remove Water/Lava/Abyss; One Room remove Wall/Foliage. O mapa
      // deste motor e binario (chao/parede), entao Water/Lava/Abyss e Foliage
      // sao no-ops fiéis (ver dungeon.js:617-619). Wall remove as paredes internas.
      const estados = (Array.isArray(ef.States) ? ef.States : [])
        .map(s => String((s && typeof s === 'object') ? (s.type || s.name || '') : s));
      const removeWall = estados.some(s => /WallTerrainState/i.test(s));
      let n = 0;
      if (removeWall && window.dungeon?.alterarTerreno) {
        for (let y = 1; y < (window.dungeon.linhasGrid || 0) - 1; y++) {
          for (let x = 1; x < (window.dungeon.colunasGrid || 0) - 1; x++) {
            if (window.dungeon.terrenoTipo(x, y) === 'wall' && window.dungeon.alterarTerreno(x, y, 'floor')) n++;
          }
        }
      }
      window.hud?.enviarMensagemLog(removeWall
        ? ` <b>${nome}</b> removeu ${n} parede(s); o andar virou uma sala unica.`
        : ` <b>${nome}</b> nao encontrou terreno para preencher.`);
      return true;
    }
    if (t === 'WarpHereEvent') {
      const aliados = (Array.isArray(window.listaAliados) ? window.listaAliados : []).filter(a => a && !a.estaMorrendo);
      const px = usuario.gridX || 0, py = usuario.gridY || 0;
      let n = 0;
      for (const a of aliados) {
        let colocado = false;
        for (let r = 1; r <= 4 && !colocado; r++) {
          for (let dx = -r; dx <= r && !colocado; dx++) for (let dy = -r; dy <= r && !colocado; dy++) {
            if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
            const nx = px + dx, ny = py + dy;
            if (!window.dungeon?.isChao(nx, ny)) continue;
            if (window.dungeon?.obterAtorEm && window.dungeon.obterAtorEm(nx, ny)) continue;
            a.gridX = nx; a.gridY = ny;
            if (Number.isFinite(a.x)) a.x = nx * 24;
            if (Number.isFinite(a.y)) a.y = ny * 24;
            n++; colocado = true;
          }
        }
      }
      window.hud?.enviarMensagemLog(n > 0 ? ` <b>${nome}</b> reuniu ${n} aliado(s).` : ` <b>${nome}</b> nao encontrou aliados para reunir.`);
      return true;
    }
    return false;
  }

  usarWand(id, usuario, opcoes = {}) {
    const k = String(id||'');
    if (!usuario) return false;
    const nome = this._nomeItemUso(k);
    const meta = this._metaItemMagico(k);
    const efeitos = this._efeitosItemMagico(k);
    // mira na direção frontal (como wands PMDO: projectile)
    let dx=0,dy=1; if (typeof usuario.obterVetorFrente==='function') { const v=usuario.obterVetorFrente()||{}; dx=Math.sign(v.x||0); dy=Math.sign(v.y||0); }
    if (dx===0 && dy===0) dy=1;
    // Path Wand (canonico: ProjectileAction HitTiles=true, Range=8,
    // StopAtWall=false): atravessa paredes e remove armadilhas/terreno em
    // cada tile do caminho. Nao exige um ator como alvo.
    if (k === 'wand_path') {
      let n = 0;
      for (let i = 1; i <= 8; i++) {
        const gx = (usuario.gridX || 0) + dx * i, gy = (usuario.gridY || 0) + dy * i;
        if (!window.dungeon?.isChao || !Number.isInteger(gx) || !Number.isInteger(gy)) break;
        if (gx < 0 || gy < 0 || gx >= window.dungeon.colunasGrid || gy >= window.dungeon.linhasGrid) break;
        if (window.dungeon.removerArmadilha) { try { window.dungeon.removerArmadilha(gx, gy); } catch (_) {} }
        if (window.dungeon.alterarTerreno && window.dungeon.terrenoTipo(gx, gy) === 'wall') {
          if (window.dungeon.alterarTerreno(gx, gy, 'floor')) n++;
        }
      }
      if (!this._consumirItemUsado(k, usuario, opcoes)) return false;
      window.hud?.enviarMensagemLog(` <b>${usuario.nome}</b> usou <b>${nome}</b> e abriu ${n} tile(s).`);
      return true;
    }
    let alvo=null; let tx=usuario.gridX, ty=usuario.gridY;
    const alcanceMax = Math.min(12, Math.max(1, Number(meta.range||80)));
    for (let i=1;i<=alcanceMax;i++){
      const gx=(usuario.gridX||0)+dx*i, gy=(usuario.gridY||0)+dy*i; tx=gx; ty=gy;
      if (window.dungeon?.isChao && !window.dungeon.isChao(gx,gy)) break;
      const ator = window.dungeon?.obterAtorEm ? window.dungeon.obterAtorEm(gx,gy) : null;
      if (ator && ator!==usuario && !ator.estaMorrendo) { alvo=ator; break; }
    }
    const aplicar = () => {
      if (alvo && !alvo.estaMorrendo && efeitos) {
        let ok=false;
        for (const ef of efeitos) { try { ok = this._aplicarEfeitoOrbWand(k, usuario, alvo, ef) || ok; } catch(_){} }
        if (!ok) window.hud?.enviarMensagemLog(` <b>${nome}</b> não teve efeito em <b>${alvo.nome||'alvo'}</b>.`);
      } else if (alvo && !alvo.estaMorrendo) {
        window.hud?.enviarMensagemLog(` <b>${nome}</b> ainda não tem efeito implementado.`);
        return false;
      } else {
        window.hud?.enviarMensagemLog(` <b>${usuario.nome}</b> agitou <b>${nome}</b>, mas não acertou nada.`);
      }
      return true;
    };
    const origem={x:(usuario.pixelX||0)+12,y:(usuario.pixelY||0)+12}; const destino={x:(tx||0)*24+12,y:(ty||0)*24+12};
    // IndisponivelEvent nao e efeito implementado: nao consome item nem turno.
    const semEfeito = !efeitos || efeitos.some(ef => ef && ef.t === 'IndisponivelEvent');
    const concluirUso = () => {
      if (!this._consumirItemUsado(k, usuario, opcoes)) return false;
      window.hud?.enviarMensagemLog(` <b>${usuario.nome}</b> usou <b>${nome}</b>.`);
      return true;
    };
    let aplicado=false; const once=()=>{ if(aplicado) return true; aplicado=true; return aplicar(); };
    if (window.effectManager?.dispararArremesso) {
      let proj = null;
      try { proj = window.effectManager.dispararArremesso(origem,destino,{spriteItem:((window.ITENS_PMDO?.[k]?.sprite)||'Wand_Blue')+'.png', onLanding:()=>{ once(); }}); } catch(_) { proj = null; }
      // O uso e valido no disparo: item e turno sao consumidos agora, enquanto
      // o efeito e o log de acerto ficam para o onLanding do projetil.
      if (proj) {
        if (!semEfeito) return concluirUso();
        // Sem efeito implementado, o landing continua sendo o unico aplicador,
        // como antes da correcao; nenhum item ou turno e consumido.
        return false;
      }
    }
    const aplicou = once();
    if (semEfeito || aplicou === false) return false;
    return concluirUso();
  }

  _playOrbUseVfx(usuario, id, opts = {}) {
    try {
      const em = window.effectManager;
      if (!em || typeof em.playEffect !== 'function') return;
      const alvo = opts && opts.alvo ? opts.alvo : null;
      const playHit = !opts || opts.playHit !== false;
      const playPreAction = !opts || opts.playPreAction !== false;
      const playOn = (who, fx) => {
        if (!who || !fx || !fx.animIndex) return;
        const cx = Math.round((who?.x ?? ((who?.gridX || 0) * 24 + 12)));
        const cy = Math.round((who?.y ?? ((who?.gridY || 0) * 24 + 12)));
        const dir = who?.linha || 2;
        em.playEffect(fx.animIndex, {
          x: cx, y: cy, dir,
          delay: Math.max(0, Number(fx.delay) || 0),
          frameTime: fx.frameTime,
          alpha: fx.alpha,
          layer: fx.layer,
          locHeight: fx.locHeight,
          cycles: fx.cycles,
          totalTime: fx.totalTime,
          animDir: fx.animDir,
          sound: fx.sound
        });
      };
      const data = (typeof window !== 'undefined' && window.ORB_USE_FX) ? window.ORB_USE_FX[String(id || '')] : null;
      if (data) {
        if (playPreAction) {
          for (const fx of (Array.isArray(data.pre) ? data.pre : [])) playOn(usuario, fx);
          if (data.action) playOn(usuario, data.action);
        }
        if (playHit && data.hit) playOn(alvo || usuario, data.hit);
        return;
      }
      if (playPreAction) playOn(usuario, { animIndex: 'Charge_Up', frameTime: 3, cycles: 1, alpha: 255, layer: 2 });
    } catch (_) {}
  }

  usarOrb(id, usuario) {
    const k = String(id||'');
    if (!usuario) return false;
    if (k === 'orb_rebound') return this.usarOrbRebound(usuario);
    const nome = this._nomeItemUso(k);
    const meta = this._metaItemMagico(k);
    const efeitos = this._efeitosItemMagico(k);
    if (!efeitos) {
      window.hud?.enviarMensagemLog(` <b>${nome}</b> ainda não tem efeito implementado.`);
      return false;
    }
    // casos especiais simples
    if (efeitos.some(e=>e.t==='ExitDungeonEvent')) {
      // Canonico: ItemChosenMenu.UseSelfAction -> GameAction.UseItem -> ProcessUseItem ->
      // PreExecuteItem (consome 1) -> SelfAction/SelfHitbox no usuario -> OnHits ->
      // ExitDungeonEvent -> EndSegment(Escaped). Escaped nao sofre penalidade de itens/ouro.
      if (k !== 'orb_escape') {
        window.hud?.enviarMensagemLog(` <b>${nome}</b> ainda não tem efeito implementado neste modo.`);
        return false;
      }
      if (!window.jogoIniciado) {
        window.hud?.enviarMensagemLog(` <b>${nome}</b> so pode ser usado dentro da dungeon.`);
        return false;
      }
      this._playOrbUseVfx(usuario, k);
      if (!this.removerDoInventario(k, 1)) return false;
      window.hud?.enviarMensagemLog(` <b>${usuario.nome}</b> usou <b>${nome}</b>!`);
      window.sairDaDungeon?.('fugir');
      return true;
    }
    this._playOrbUseVfx(usuario, k, { playHit:false });
    if (efeitos.some(e=>e.t==='CleanseTeamEvent')) {
      // CleanseTeamEvent (canonico, ItemMetaBattleEvent.cs:880): nao limpa status;
      // desgruda os itens da equipe (Cursed -> false) e do inventario.
      const equipe=[window.player,...(Array.isArray(window.listaAliados)?window.listaAliados:[])].filter(a=>a&&!a.estaMorrendo);
      let n = 0;
      for (const a of equipe) {
        if (a.itemSticky) { a.itemSticky = false; n++; }
        if (a.statuses?.itemSticky) { delete a.statuses.itemSticky; n++; }
        if (a.equipadoItem?.cursed) { a.equipadoItem.cursed = false; n++; }
      }
      for (const slot of (Array.isArray(window.inventarioJogador) ? window.inventarioJogador : [])) {
        if (slot && slot.cursed) { slot.cursed = false; n++; }
      }
      this._playOrbUseVfx(usuario, k, { playPreAction:false, playHit:true });
      this.removerDoInventario(k,1);
      window.hud?.enviarMensagemLog(` <b>${usuario.nome}</b> usou <b>${nome}</b> e desafixou ${n} item(ns)!`);
      return true;
    }
    // Efeitos de chão/utilidade
    const temChao = efeitos.some(e=>['RevealTrapsEvent','RemoveTrapsEvent','RevealFloorEvent','MapOutEvent','GiveMapStatusEvent','LuminousEvent','RemoveTerrainStateEvent','TrawlEvent','WarpAlliesToUserEvent','WarpHereEvent','TypeWeatherEvent'].includes(e.t));
    if (temChao) {
      let ok=false;
      for (const ef of efeitos) {
        try { ok = this._aplicarEfeitoChaoOrb(k, usuario, ef) || ok; } catch (_) {}
      }
      if (!ok) return false;
      this._playOrbUseVfx(usuario, k, { playPreAction:false, playHit:true });
      this.removerDoInventario(k,1);
      window.hud?.enviarMensagemLog(` <b>${usuario.nome}</b> usou <b>${nome}</b>!`);
      return true;
    }
    const alvos = this._alvosOrbWand(usuario, meta.alvo, meta.range);
    let ok=false;
    for (const alvo of alvos) {
      let okAlvo=false;
      for (const ef of efeitos) { try { okAlvo=this._aplicarEfeitoOrbWand(k,usuario,alvo,ef)||okAlvo; } catch(_){} }
      if (okAlvo) this._playOrbUseVfx(usuario, k, { alvo, playPreAction:false, playHit:true });
      ok = okAlvo || ok;
    }
    if (!ok && alvos.length===0) { window.hud?.enviarMensagemLog(` <b>${nome}</b> não encontrou alvos.`); return false; }
    this.removerDoInventario(k,1);
    window.hud?.enviarMensagemLog(` <b>${usuario.nome}</b> usou <b>${nome}</b>!`);
    return true;
  }


  _usarConsumivelGenerico(id, lider, nome) {
    const k = String(id||'');
    const fx = (GerenciadorItensChao.EFEITOS_GENERICOS||{})[k];
    if (!fx || !Array.isArray(fx) || fx.length===0) {
      const existeNoDb = !!(window.ITENS_PMDO && window.ITENS_PMDO[k]);
      if (!existeNoDb) return false;
      if (/^(berry_|food_|herb_|boost_|medicine_|elixir)/.test(k)) {
        window.hud?.enviarMensagemLog(` <b>${lider.nome}</b> usou <b>${nome}</b>.`); this.removerDoInventario(k,1); return true;
      }
      return false;
    }
    let consumiu = true;
    let teveEfeito = false;
    // survivalist resiste ao gosto ruim da Comida Suja (sem efeito negativo no motor).
    const ctxBelly = { quantidade: 0, id: k, resistirGrimy: false };
    if (typeof window !== 'undefined' && window.iqSkillsHooks
     && typeof window.iqSkillsHooks.aplicar === 'function') {
      window.iqSkillsHooks.aplicar('consumirBelly', lider, ctxBelly);
    }
    const resistirGrimy = ctxBelly.resistirGrimy === true;
    // IQ classico (Explorers/Sky): Gummis sobem pontos pela afinidade de tipo.
    // A tabela ja resolve gummi_foul (0) e gummi_wonder (15 fixos).
    if (/^gummi_/.test(k) && lider) {
      const ganho = Math.max(0, Math.trunc(Number(
        window.iqExplorers?.pontosIqPorGummi?.(k, lider.tiposElementais || ['NORMAL'])
      ) || 0));
      if (ganho > 0) {
        lider.iq = Math.max(0, Math.trunc(Number(lider.iq) || 0)) + ganho;
        teveEfeito = true;
        window.hud?.enviarMensagemLog(` <b>${lider.nome}</b> ganhou <b>+${ganho}</b> de IQ com <b>${nome}</b>.`);
      }
    }
    for (const e of fx) {
      const tipo = e.tipo;
      if (tipo === 'cura') {
        const max = (typeof lider.obterVidaMaxima === 'function') ? lider.obterVidaMaxima() : (lider.vidaMaximaBase||45);
        const atual = Number.isFinite(window.heroiHP) ? window.heroiHP : (lider.hpAtual||max);
        if (atual >= max) { if (fx.length===1) consumiu = false; continue; }
        const val = (e.valor >= 9999) ? max : Math.max(1, Number(e.valor||20));
        window.heroiHP = Math.min(max, atual + val);
        if (typeof lider._atualizarBadgeVida === 'function') lider._atualizarBadgeVida();
        window.hud?.atualizarHPDisplay?.();
        teveEfeito = true;
      } else if (tipo === 'pp') {
        const val = Math.max(1, Number(e.valor||10));
        let okpp=false;
        if (Array.isArray(lider.moveSlots)) {
          for (const s of lider.moveSlots) { if (!s) continue; const m=Number(s.maxPP||0), c=Number(s.pp??m); if (c<m) { s.pp=Math.min(m,c+val); okpp=true; } }
        }
        if (window.skillSchema && typeof window.skillSchema.restaurarCargaSkill === 'function' && Array.isArray(lider.learnedSkillIds)) {
          for (const sk of lider.learnedSkillIds) { const r=window.skillSchema.restaurarCargaSkill(lider, sk, val); if (r && r.ok && r.restaurado>0) okpp=true; }
        } else if (lider.skillCharges && typeof lider.skillCharges==='object') {
          for (const sk in lider.skillCharges) { const c=Number(lider.skillCharges[sk]||0); const m=Number((lider.skillMaxCharges||{})[sk]||c+val); if (c<m) { lider.skillCharges[sk]=Math.min(m,c+val); okpp=true; } }
        }
        if (okpp) teveEfeito=true; else if (fx.length===1) consumiu=false;
      } else if (tipo === 'full_heal') {
        if (lider.statusAtual) {
          if (window.statusEngine?.removerStatus) window.statusEngine.removerStatus(lider, lider.statusAtual, {silencioso:false});
          else { lider.statusAtual=null; lider.statusCount=0; }
          if (typeof lider._atualizarBadgeStatus==='function') lider._atualizarBadgeStatus();
          teveEfeito=true;
        } else if (fx.length===1) consumiu=false;
      } else if (tipo === 'status') {
        const st = String(e.status||'');
        if (st && window.statusEngine?.aplicarStatus) { window.statusEngine.aplicarStatus(lider, st, {silencioso:false}); teveEfeito=true; }
        else if (st) { lider.statusAtual=st; teveEfeito=true; }
      } else if (tipo === 'stage') {
        if (window.statStageEngine?.aplicarEstagio) { window.statStageEngine.aplicarEstagio(lider, e.stat, e.delta, {silencioso:false}); teveEfeito=true; }
      } else if (tipo === 'reset_neg_stats') {
        if (window.statStageEngine?.resetar) { window.statStageEngine.resetar(lider); teveEfeito=true; }
        else if (lider.stages) { for (const k2 in lider.stages) if (lider.stages[k2]<0) lider.stages[k2]=0; teveEfeito=true; }
      } else if (tipo === 'remove_status') {
        const st=String(e.status||''); if (st && window.statusEngine?.removerStatus) { window.statusEngine.removerStatus(lider, st, {silencioso:false}); teveEfeito=true; }
      } else if (tipo === 'vitamin') {
        // PMDO VitaminEvent: aumento permanente de stat (BoostedStat + Change). Aproximação: +4 no stat base.
        const map={boost_protein:'atk',boost_iron:'def',boost_calcium:'spAtk',boost_zinc:'spDef',boost_carbos:'spd',boost_hp_up:'hp',boost_nectar:'spAtk'};
        const st=map[k];
        const delta = Math.max(1, Number(e.valor||4));
        if (st==='hp') {
          if (typeof lider.vidaMaximaBase==='number') lider.vidaMaximaBase += delta;
          if (Number.isFinite(window.heroiHP)) window.heroiHP = Math.min((lider.obterVidaMaxima?lider.obterVidaMaxima():9999), window.heroiHP + delta);
          window.hud?.atualizarHPDisplay?.();
          window.hud?.enviarMensagemLog(` <b>${lider.nome}</b> teve o HP máximo aumentado permanentemente!`);
          teveEfeito=true;
        } else if (st==='atk') {
          if (typeof lider.atkFisicoUsuario==='number') { lider.atkFisicoUsuario += delta; teveEfeito=true; }
        } else if (st==='def') {
          if (typeof lider.defFisicaAlvo==='number') { lider.defFisicaAlvo += delta; teveEfeito=true; }
        } else if (st==='spAtk') {
          if (typeof lider.atkMagicoUsuario==='number') { lider.atkMagicoUsuario += delta; teveEfeito=true; }
        } else if (st==='spDef') {
          if (typeof lider.defMagicaAlvo==='number') { lider.defMagicaAlvo += delta; teveEfeito=true; }
        } else if (st==='spd') {
          // PMDO VitaminEvent(Stat.Speed,4): aumento permanente de Speed.
          if (typeof lider.velocidade === 'number') { lider.velocidade += delta; teveEfeito=true; }
          else { lider.velocidade = 10 + delta; teveEfeito=true; }
        }
        if (teveEfeito && st !== 'hp') {
          const nomes={atk:'Ataque',def:'Defesa',spAtk:'Ataque Especial',spDef:'Defesa Especial',spd:'Velocidade'};
          window.hud?.enviarMensagemLog(` <b>${lider.nome}</b> teve ${nomes[st]||st} aumentado permanentemente!`);
        } else if (!teveEfeito) {
          window.hud?.enviarMensagemLog(` <b>${lider.nome}</b> sentiu-se mais forte com <b>${nome}</b>.`);
          teveEfeito=true;
        }
      } else if (tipo === 'gummi') {
        // Pontos de IQ aplicados antes do loop; o motor nao tem ganharExperiencia.
      } else if (tipo === 'level') {
        const delta = Math.trunc(Number(e.delta || 1));
        if (delta > 0) {
          for (let passoLv = 0; passoLv < delta; passoLv++) {
            if (typeof lider.ganharExp === 'function' && Number.isFinite(Number(lider.expProximoNivel))) {
              const falta = Math.max(1, (Number(lider.expProximoNivel) || 1) - (Number(lider.expAtual) || 0));
              lider.ganharExp(falta);
              teveEfeito = true;
            } else if (typeof lider.subirNivel === 'function') {
              lider.subirNivel();
              teveEfeito = true;
            } else if (typeof lider.subirNivelAliado === 'function') {
              lider.subirNivelAliado();
              teveEfeito = true;
            } else if (typeof lider.ganharExperiencia === 'function' && typeof lider.obterExpParaProximoNivel === 'function') {
              const falta = Math.max(1, (lider.obterExpParaProximoNivel() || 1) - (lider.experiencia || 0));
              lider.ganharExperiencia(falta);
              teveEfeito = true;
            }
          }
        } else if (delta < 0 && Number.isFinite(lider.nivel) && lider.nivel > 1) {
          lider.nivel = Math.max(1, lider.nivel + delta);
          teveEfeito = true;
        }
      } else if (tipo === 'element') {
        window.hud?.enviarMensagemLog(` <b>${nome}</b>: mudança de tipo ainda não implementada.`); teveEfeito=true;
      } else if (tipo === 'mensagem') {
        if (resistirGrimy && k === 'food_grimy' && /gosto/i.test(String(e.msg||''))) continue;
        window.hud?.enviarMensagemLog(` <b>${lider.nome}</b> ${e.msg||'usou o item'}.`); teveEfeito=true;
      }
    }
    if (!teveEfeito && !consumiu) {
      window.hud?.enviarMensagemLog(` <b>${nome}</b> não teria efeito agora.`);
      return false;
    }
    if (teveEfeito) {
      // nature_gifter: efeito de Berry/Semente repassado a todo o time.
      const ctxEfeito = { id: k, alvo: lider, alvos: [lider] };
      if (typeof window !== 'undefined' && window.iqSkillsHooks
       && typeof window.iqSkillsHooks.aplicar === 'function') {
       window.iqSkillsHooks.aplicar('efeitoItem', lider, ctxEfeito);
       for (const aliado of ctxEfeito.alvos) {
        if (aliado !== lider) this._espalharEfeitoConsumivel(fx, aliado);
       }
      }
      this.removerDoInventario(k,1);
      window.hud?.enviarMensagemLog(` <b>${lider.nome}</b> usou <b>${nome}</b>.`);
      return true;
    }
    return false;
  }

  _usarBox(lider, id, nome) {
    if (!lider) return false;
    const pool = [];
    const db = window.ITENS_PMDO || {};
    for (const k in db) {
      if (!k) continue;
      if (/^(berry_|seed_|medicine_|food_|herb_|gummi_|boost_|orb_|wand_|ammo_)/.test(k)) pool.push(k);
    }
    const fallback = ['berry_oran','berry_sitrus','seed_reviver','seed_blast','food_apple','orb_escape','ammo_stick'];
    const src = pool.length ? pool : fallback;
    const qtd = 1 + (Math.random() < 0.25 ? 1 : 0);
    const ganhos = [];
    for (let n=0; n<qtd; n++) {
      const pick = src[Math.floor(Math.random()*src.length)];
      if (pick) { this.adicionarAoInventario(pick, 1); ganhos.push(this._nomeItemUso(pick)); }
    }
    this.removerDoInventario(id, 1);
    const lista = ganhos.length ? ganhos.join(', ') : 'nada';
    window.hud?.enviarMensagemLog(` <b>${lider.nome}</b> abriu <b>${nome}</b> e encontrou: <b>${lista}</b>!`);
    return true;
  }

  _usarItemEquipavel(lider, id, nome) {
    if (!lider) return false;
    const k = String(id||'');
    if (k === 'egg_mystery' || k === 'empty') {
      window.hud?.enviarMensagemLog(` <b>${nome}</b> não pode ser usado agora.`);
      return false;
    }
    if (!Object.prototype.hasOwnProperty.call(lider, 'equipadoItem')) lider.equipadoItem = null;
    const hs = (typeof window !== 'undefined') ? window.HeldSystem : null;
    const antigo = hs && typeof hs.getHeldId === 'function' ? hs.getHeldId(lider) : (lider.equipadoItem ? String(lider.equipadoItem) : null);
    if (antigo === k) {
      window.hud?.enviarMensagemLog(` <b>${nome}</b> já está equipado.`);
      return false;
    }
    if (!this.removerDoInventario(k, 1)) return false;
    if (hs && typeof hs.equipHeld === 'function') hs.equipHeld(lider, k, {});
    else if (hs && typeof hs.setHeld === 'function') hs.setHeld(lider, k);
    else lider.equipadoItem = k;
    if (antigo) this.adicionarAoInventario(antigo, 1);
    const nomeAntigo = antigo ? this._nomeItemUso(antigo) : null;
    if (nomeAntigo) window.hud?.enviarMensagemLog(` <b>${lider.nome}</b> equipou <b>${nome}</b> e guardou <b>${nomeAntigo}</b>.`);
    else window.hud?.enviarMensagemLog(` <b>${lider.nome}</b> equipou <b>${nome}</b>.`);
    return true;
  }

  usarItemArremessado(usuario, idItem, opcoes = {}) {
    if (!usuario) return false;
    const id = String(idItem || opcoes.id || "ammo_stick");
    if (!this.podeLancarInventario(id)) return false;
    const nome = this._nomeItemUso(id);
    const db = (window.ITENS_PMDO && window.ITENS_PMDO[id]) || null;
    const spriteItem = (db && db.sprite) ? String(db.sprite).trim() : "Stick_Brown";
    let dx = 0, dy = 1;
    if (typeof usuario.obterVetorFrente === "function") {
      const v = usuario.obterVetorFrente() || {};
      dx = Math.sign(v.x || 0); dy = Math.sign(v.y || 0);
    } else if (typeof usuario.vetorDoOlhar === "function") {
      const v = usuario.vetorDoOlhar() || {};
      dx = Math.sign(v.dx || v.x || 0); dy = Math.sign(v.dy || v.y || 0);
    } else if (Number.isFinite(usuario.dirX) || Number.isFinite(usuario.dirY)) {
      dx = Math.sign(usuario.dirX || 0); dy = Math.sign(usuario.dirY || 0);
    }
    if (dx === 0 && dy === 0) dy = 1;
    const alcanceMax = 10;
    // pierce_hurler: o item segue em frente e atinge todos os atores no caminho.
    const ctxTraj = {
      pararParede: true, pararAtor: true, atingidos: [],
      obstaculo: null, ignorarAliados: false, bloquear: false
    };
    if (typeof window !== 'undefined' && window.iqSkillsHooks
     && typeof window.iqSkillsHooks.aplicar === 'function') {
      window.iqSkillsHooks.aplicar('trajetoriaArremesso', usuario, ctxTraj);
    }
    // Course Checker/Gap Prober avaliam a linha quando a IA mira (ou quando o
    // chamador pede explicitamente); o arremesso do jogador segue inalterado.
    const checarCurso = (usuario && usuario.ehInimigo === true) || opcoes.checarCurso === true;
    let alvo = null;
    let tx = usuario.gridX, ty = usuario.gridY;
    for (let i = 1; i <= alcanceMax; i++) {
      const gx = (usuario.gridX || 0) + dx * i;
      const gy = (usuario.gridY || 0) + dy * i;
      tx = gx; ty = gy;
      if (window.dungeon && typeof window.dungeon.isChao === "function" && !window.dungeon.isChao(gx, gy)) {
        if (!ctxTraj.obstaculo) ctxTraj.obstaculo = { tipo: 'parede', x: gx, y: gy };
        if (ctxTraj.pararParede) break;
        continue;
      }
      let ator = null;
      if (window.dungeon && typeof window.dungeon.obterAtorEm === "function") {
        try { ator = window.dungeon.obterAtorEm(gx, gy); } catch (_) { ator = null; }
      }
      const atingido = (ator && ator !== usuario && !ator.estaMorrendo) ? ator
        : (Array.isArray(window.listaInimigos)
          ? window.listaInimigos.find(e => e && e !== usuario && !e.estaMorrendo && e.gridX === gx && e.gridY === gy) : null)
        || (Array.isArray(window.listaAliados)
          ? window.listaAliados.find(e => e && e !== usuario && !e.estaMorrendo && e.gridX === gx && e.gridY === gy) : null)
        || (window.player && window.player !== usuario && !window.player.estaMorrendo
          && window.player.gridX === gx && window.player.gridY === gy ? window.player : null);
      if (atingido) {
        const companheiro = atingido === window.player
          || (Array.isArray(window.listaAliados) && window.listaAliados.includes(atingido));
        if (companheiro && ctxTraj.ignorarAliados) continue;
        if (companheiro && !ctxTraj.obstaculo) ctxTraj.obstaculo = { tipo: 'aliado', ator: atingido };
        if (!ctxTraj.atingidos.includes(atingido)) ctxTraj.atingidos.push(atingido);
        if (!alvo) alvo = atingido;
        if (ctxTraj.pararAtor) break;
      }
    }
    if (checarCurso && typeof window !== 'undefined' && window.iqSkillsHooks
     && typeof window.iqSkillsHooks.aplicar === 'function') {
      window.iqSkillsHooks.aplicar('trajetoriaAtaque', usuario, ctxTraj);
    }
    if (ctxTraj.bloquear) {
      window.hud?.enviarMensagemLog(` <b>${usuario.nome}</b> parou: ha algo no caminho.`);
      return false;
    }
    const origem = { x: (usuario.pixelX || 0) + 12, y: (usuario.pixelY || 0) + 12 };
    const destino = { x: (tx || 0) * 24 + 12, y: (ty || 0) * 24 + 12 };
    const podeRastrearPendencia = !!(usuario && typeof usuario.iniciarResolucaoAcaoPendente === "function" && typeof usuario.concluirResolucaoAcaoPendente === "function");
    let pendenciaRegistrada = false;
    let esperaAposAplicarMs = 0;
    const concluirPendencia = () => {
      if (!pendenciaRegistrada) return;
      pendenciaRegistrada = false;
      try { usuario.concluirResolucaoAcaoPendente(); } catch (_) {}
    };
    let aplicado = false;
    const aplicar = () => {
      if (aplicado) return;
      aplicado = true;
      try {
        if (alvo && !alvo.estaMorrendo) {
          if (this._ehSemente(id)) {
            // PMDO: seed arremessada aplica efeito no alvo.
            window.hud?.enviarMensagemLog(` <b>${usuario.nome}</b> arremessou <b>${nome}</b> em <b>${alvo.nome || "alvo"}</b>!`);
            try { this._aplicarEfeitoSemente(id, alvo, {}); } catch (_) {}
          } else if (String(id).startsWith('apricorn_')) {
            try {
              const res = this._tentarRecrutarComApricorn(usuario, alvo, id, nome) || {};
              esperaAposAplicarMs = Math.max(0, Number(res.esperaMs ?? res) || 0);
              if (res && res.drop) {
                const dx = Number.isFinite(alvo?.gridX) ? alvo.gridX : (Number.isFinite(destino?.x) ? destino.x : null);
                const dy = Number.isFinite(alvo?.gridY) ? alvo.gridY : (Number.isFinite(destino?.y) ? destino.y : null);
                if (dx != null && dy != null) this._droparItemNoChao(id, dx, dy);
              }
            } catch (e) { console.error('[apricorn]', e); window.hud?.enviarMensagemLog(` <b>${usuario.nome}</b> arremessou <b>${nome}</b>, mas algo deu errado.`); }
          } else if (String(id).startsWith('orb_') || String(id).startsWith('wand_')) {
            // Canonico (SystemBattleEvent.cs:491-510): UsageType.Use vira ataque
            // fisico BasePower 30, sem usar o UseEvent do item. BreakOnThrow=false
            // (LandItemEvent): o item cai no chao no tile atingido.
            const danoOrb = this._danoArremesso(usuario, 30, id, alvo);
            for (const atingido of ctxTraj.atingidos) {
              if (!atingido || atingido.estaMorrendo || typeof atingido.receberDano !== 'function') continue;
              try { atingido.receberDano(danoOrb, { atacante: usuario, contact: false, origemItem: id }); } catch (_) {}
            }
            const dropX = alvo && Number.isInteger(alvo.gridX) ? alvo.gridX : tx;
            const dropY = alvo && Number.isInteger(alvo.gridY) ? alvo.gridY : ty;
            if (this._droparItemNoChao) this._droparItemNoChao(id, dropX, dropY);
            window.hud?.enviarMensagemLog(` <b>${usuario.nome}</b> arremessou <b>${nome}</b>${alvo ? ` em <b>${alvo.nome || 'alvo'}</b>` : ''}!`);
          } else {
            const dano = this._danoArremesso(usuario, 50, id, alvo); // aproximação: ammo PMDO usa BasePower 50 em UseEvent
            for (const atingido of ctxTraj.atingidos) {
              if (!atingido || atingido.estaMorrendo) continue;
              if (typeof atingido.receberDano === "function") {
                try { atingido.receberDano(dano, { atacante: usuario, contact: false }); } catch (_) {
                  if (typeof atingido._setHP === "function") atingido._setHP(atingido, Math.max(0, (atingido.hpAtual || 0) - dano));
                }
              } else if (typeof atingido._setHP === "function") {
                atingido._setHP(atingido, Math.max(0, (atingido.hpAtual || 0) - dano));
              }
            }
            // Efeito adicional simples (PMDO ammo tem AdditionalEvent/flinch; manter flinch como fallback seguro)
            if (typeof alvo.receberDano === 'function' && window.statusEngine && typeof window.statusEngine.aplicarStatus === "function") {
              try { window.statusEngine.aplicarStatus(alvo, "flinch", { silencioso: false }); } catch (_) {}
            }
            window.hud?.enviarMensagemLog(` <b>${usuario.nome}</b> arremessou <b>${nome}</b> em <b>${alvo.nome || "alvo"}</b>!`);
          }
        } else {
          window.hud?.enviarMensagemLog(` <b>${usuario.nome}</b> arremessou <b>${nome}</b>, mas não acertou nada.`);
        }
      } finally {
        if (esperaAposAplicarMs > 0) setTimeout(concluirPendencia, esperaAposAplicarMs);
        else concluirPendencia();
      }
    };
    if (window.effectManager && typeof window.effectManager.dispararArremesso === "function") {
      try {
        if (podeRastrearPendencia) {
          usuario.iniciarResolucaoAcaoPendente();
          pendenciaRegistrada = true;
        }
        const proj = window.effectManager.dispararArremesso(origem, destino, { spriteItem: spriteItem.endsWith('.png') ? spriteItem : spriteItem + '.png', onLanding: aplicar });
        if (!proj) aplicar();
      } catch (_) { aplicar(); }
    } else {
      aplicar();
    }
    if (opcoes && opcoes.consumirEquipado) {
      const hsConsumo = (typeof window !== 'undefined') ? window.HeldSystem : null;
      const idSegurado = hsConsumo && typeof hsConsumo.getHeldId === 'function'
        ? hsConsumo.getHeldId(usuario) : String(usuario.equipadoItem || "");
      if (idSegurado === id) {
        if (hsConsumo && typeof hsConsumo.setHeld === 'function') hsConsumo.setHeld(usuario, null);
        else usuario.equipadoItem = null;
      }
    } else if (opcoes && opcoes.naoConsumirInventario) {
      // Item já foi removido do chão pelo chamador (lançamento direto do GROUND).
    } else {
      this.removerDoInventario(id, 1);
    }
    return true;
  }

  // Compatibilidade: código antigo pode chamar usarAmmoStick

  _tentarRecrutarComApricorn(usuario, alvo, id, nomeApricorn) {
    const hud = window.hud;
    const nomeAlvo = (alvo && (alvo.nome || alvo.speciesName)) || 'alvo';
    let esperaMs = 0;
    const playEmote = (nome, who = alvo, opts = {}) => {
      if (!who || !window.effectManager || typeof window.effectManager.playEffect !== "function") return null;
      try {
        let ancora = null;
        if (window.render && typeof window.render.getHeadAnchor === "function") ancora = window.render.getHeadAnchor(who);
        const cx = ancora ? Math.round(ancora.x) : Math.round((Number(who.pixelX) || 0) + 12);
        const cy = ancora ? Math.round(ancora.y - 12) : Math.round((Number(who.pixelY) || 0) - 4);
        const delayFrames = Math.max(0, Math.floor(Number(opts.delay) || 0));
        const fx = window.effectManager.playEffect(nome, { x: cx, y: cy, dir: who.linha || 2, delay: delayFrames });
        if (fx && fx.cfg && Number.isFinite(opts.cycles)) fx.cfg.cycles = Math.max(1, Math.floor(opts.cycles));
        if (fx && Number.isFinite(opts.lifeTicks)) fx.lifeTicks = Math.max(1, Math.floor(opts.lifeTicks));
        const durMs = Math.max(1200, (delayFrames * 16) + 1200);
        esperaMs = Math.max(esperaMs, durMs);
        who.emoticonBumpUntil = Date.now() + 1600 + delayFrames * 16;
        return fx;
      } catch (_) {}
      return null;
    };
    if (!alvo || alvo.estaMorrendo) {
      hud?.enviarMensagemLog?.(` <b>${usuario?.nome || 'Alguém'}</b> arremessou <b>${nomeApricorn}</b>, mas não acertou nada.`);
      return { esperaMs, drop: true };
    }
    // Canônico PMDO (RecruitmentEvent): mostra "question" por ~60 frames antes do resultado.
    playEmote("Emote_Question", alvo, { cycles: 8, lifeTicks: 60 });
    if (!alvo.ehInimigo || alvo.ehAliado) {
      playEmote("Emote_Angry", alvo, { delay: 60 });
      hud?.enviarMensagemLog?.(` <b>${usuario?.nome || 'Alguém'}</b> arremessou <b>${nomeApricorn}</b> em <b>${nomeAlvo}</b>, mas não teve efeito.`);
      return { esperaMs, drop: true };
    }
    if (alvo.unrecruitable || (Array.isArray(alvo.spawnFeatures) && alvo.spawnFeatures.includes('MobSpawnUnrecruitable'))) {
      playEmote("Emote_Angry", alvo, { delay: 60 });
      hud?.enviarMensagemLog?.(` <b>${nomeAlvo}</b> não pode ser recrutado!`);
      return { esperaMs, drop: true };
    }
    if (alvo.ehChefe || alvo.isBoss || String(alvo.taticaId||'').includes('boss')) {
      playEmote("Emote_Angry", alvo, { delay: 60 });
      hud?.enviarMensagemLog?.(` <b>${nomeAlvo}</b> não pode ser recrutado!`);
      return { esperaMs, drop: true };
    }
    const aliados = Array.isArray(window.listaAliados) ? window.listaAliados.filter(a => a && !a.estaMorrendo) : [];
    const baseAtual = Array.isArray(window.baseAliados) ? window.baseAliados.length : 0;
    // Canonico PMDO (RecruitmentBattleEvent.cs:441): o recruta entra na equipe
    // e so depois AskToSendHome escolhe quem volta para a base. Aqui o total
    // de aliados (time + base) e limitado a 10.
    if (aliados.length + baseAtual >= 10) {
      playEmote("Emote_Angry", alvo, { delay: 60 });
      hud?.enviarMensagemLog?.(` A base está cheia! <b>${nomeAlvo}</b> não pôde entrar.`);
      return { esperaMs, drop: true };
    }
    const equipeCheia = aliados.length >= 3;
    const joinRate = this._obterJoinRateAlvo(alvo);
    if (joinRate <= -999) {
      playEmote("Emote_Angry", alvo, { delay: 60 });
      hud?.enviarMensagemLog?.(` <b>${nomeAlvo}</b> não pode ser recrutado!`);
      return { esperaMs, drop: true };
    }
    const boost = this._obterBoostRecrutamentoApricorn(id, alvo);
    const hp = Math.max(0, Number(alvo.hpAtual ?? alvo.hp ?? 0));
    const maxHp = Math.max(1, Number(alvo.vidaMaxima ?? alvo.maxHp ?? alvo.hpMax ?? 1));
    let totalRate = (Number(joinRate) || 0) + (Number(boost) || 0);
    totalRate = Math.floor(totalRate * (maxHp * 2 - hp) / maxHp);
    if (typeof window !== 'undefined' && window.iqSkillsHooks
     && typeof window.iqSkillsHooks.aplicar === 'function') {
      const ctxIq = { taxa: totalRate };
      window.iqSkillsHooks.aplicar('taxaRecrutamento', usuario, ctxIq);
      totalRate = Math.trunc(Number(ctxIq.taxa) || 0);
    }
    const lvlU = Number(usuario?.nivel || 1);
    const lvlA = Number(alvo?.nivel || 1);
    if (lvlA > lvlU + 5) {
      playEmote("Emote_Angry", alvo, { delay: 60 });
      hud?.enviarMensagemLog?.(` <b>${nomeAlvo}</b> está em nível alto demais para ser recrutado!`);
      return { esperaMs, drop: true };
    }
    hud?.enviarMensagemLog?.(` <b>${usuario?.nome || 'Alguém'}</b> arremessou <b>${nomeApricorn}</b> em <b>${nomeAlvo}</b>!`);
    if (totalRate <= 0) {
      playEmote("Emote_Angry", alvo, { delay: 60 });
      hud?.enviarMensagemLog?.(` <b>${nomeAlvo}</b> recusou o convite.`);
      return { esperaMs, drop: true };
    }
    const roll = Math.random() * 100;
    if (roll >= totalRate) {
      playEmote("Emote_Angry", alvo, { delay: 60 });
      hud?.enviarMensagemLog?.(` <b>${nomeAlvo}</b> não quis entrar para a equipe.`);
      return { esperaMs, drop: true };
    }
    playEmote("Emote_Glowing", alvo, { delay: 60 });
    alvo._ocultarHudAte = Date.now() + Math.max(esperaMs, 2200) + 300;
    if (equipeCheia && typeof window.organizacaoEquipe?.promptRecrutamentoEquipe === 'function') {
      // esperaMs ja inclui os 60 frames de delay + a duracao do Emote_Glowing.
      // A janela entra um pouco depois do brilho; o turno so termina apos ela abrir.
      const atrasoPromptMs = Math.max(0, Math.floor(esperaMs)) + 150;
      window.organizacaoEquipe.promptRecrutamentoEquipe(nomeAlvo, alvo, (escolha) => {
        if (!escolha || !escolha.alvo) return;
        const recruta = escolha.alvo;
        this._converterInimigoEmAliado(recruta);
        if (!Array.isArray(window.baseAliados)) window.baseAliados = [];
        if (escolha.acao === 'trocar' && Number.isInteger(escolha.indice)) {
          const substituido = window.listaAliados[escolha.indice];
          if (!substituido || substituido === recruta) return;
          window.listaAliados.splice(escolha.indice, 1);
          window.baseAliados.unshift(substituido);
          hud?.enviarMensagemLog?.(` <b>${nomeAlvo}</b> entrou para a equipe! <b>${substituido.nome || ''}</b> voltou para a base.`);
          this._persistirRecrutamento();
          return;
        }
        const indiceRecruta = window.listaAliados.indexOf(recruta);
        if (indiceRecruta >= 0) window.listaAliados.splice(indiceRecruta, 1);
        window.baseAliados.unshift(recruta);
        hud?.enviarMensagemLog?.(` <b>${nomeAlvo}</b> foi para a base.`);
        this._persistirRecrutamento();
      }, { atrasoMs: atrasoPromptMs });
      return { esperaMs: atrasoPromptMs + 250, drop: false };
    }
    this._converterInimigoEmAliado(alvo);
    hud?.enviarMensagemLog?.(` <b>${nomeAlvo}</b> entrou para a equipe!`);
    this._persistirRecrutamento();
    return { esperaMs, drop: false };
  }

  _chaveEspecieCaptura(alvo) {
    const bruta = String(alvo?.especie || alvo?.speciesName || alvo?.nome || '');
    const base = bruta.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim().replace(/\s+/g,'').replace(/[^a-z0-9_]/g,'');
    const rates = window.MONSTER_JOIN_RATES || null;
    if (rates && Object.prototype.hasOwnProperty.call(rates, base)) return base;
    const semUnderscore = base.replace(/_/g, '');
    return GerenciadorItensChao.ALIASES_ESPECIE[semUnderscore] || GerenciadorItensChao.ALIASES_ESPECIE[base] || semUnderscore;
  }

  _tiposParaApricorn(alvo, chaveEspecie) {
    let tipos = Array.isArray(alvo?.tiposElementais) ? alvo.tiposElementais.slice() : [];
    if (!tipos.length) {
      const stats = (typeof window !== 'undefined' && window.MONSTER_STATS) ? window.MONSTER_STATS[chaveEspecie] : null;
      if (stats) tipos = [stats.element1, stats.element2].filter(e => e && String(e).toLowerCase() !== 'none');
    }
    return tipos.map(t => {
      const raw = String(t || '').trim();
      const upper = raw.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase();
      return GerenciadorItensChao.ELEMENTO_PT_PARA_EN[upper] || raw.toLowerCase();
    }).filter(Boolean);
  }

  _obterJoinRateAlvo(alvo) {
    const key = this._chaveEspecieCaptura(alvo);
    const rates = window.MONSTER_JOIN_RATES || null;
    if (rates && Object.prototype.hasOwnProperty.call(rates, key)) return Number(rates[key]);
    return 10;
  }

  _obterBoostRecrutamentoApricorn(id, alvo) {
    const aid = String(id || '').toLowerCase();
    const tipos = this._tiposParaApricorn(alvo, this._chaveEspecieCaptura(alvo));
    const skin = String(alvo?.skin || alvo?.visualSkin || 'normal').toLowerCase();
    const isShiny = skin && skin !== 'normal';
    const byType = (els, boost=40, fail=-50) => els.some(e => tipos.includes(e)) ? boost : fail;
    switch (aid) {
      case 'apricorn_plain': return 0;
      case 'apricorn_big': return 30;
      case 'apricorn_perfect': return 1000;
      case 'apricorn_black': return byType(['ghost','dark']);
      case 'apricorn_blue': return byType(['water','ice']);
      case 'apricorn_brown': return byType(['fighting','rock','ground']);
      case 'apricorn_green': return byType(['grass','bug']);
      case 'apricorn_purple': return byType(['poison','psychic']);
      case 'apricorn_red': return byType(['fire','dragon']);
      case 'apricorn_white': return byType(['normal','flying','fairy']);
      case 'apricorn_yellow': return byType(['electric','steel']);
      case 'apricorn_glittery': return isShiny ? 40 : -50;
      default: return 0;
    }
  }

  // Um recruta entra na base (ou no time) no meio da dungeon. Sem gravar a
  // organizacao na hora, recarregar a pagina volta ao checkpoint anterior e o
  // pokemon desaparece da Area Luminosa. salvarOrganizacao preserva andar,
  // ouro e inventario do envelope atual.
  _persistirRecrutamento() {
    try {
      const salvar = window.saveSystem && window.saveSystem.salvarOrganizacao;
      if (typeof salvar !== 'function') return false;
      const paraDTO = alvo => (alvo && typeof alvo.toSaveDTO === 'function')
        ? alvo.toSaveDTO() : alvo;
      const lider = paraDTO(window.player);
      const time = (Array.isArray(window.listaAliados) ? window.listaAliados : [])
        .filter(a => a && a.nome && !a.estaMorrendo && !a.dead)
        .map(paraDTO);
      const base = (Array.isArray(window.baseAliados) ? window.baseAliados : [])
        .filter(a => a && a.nome)
        .map(paraDTO);
      // A memoria da dungeon pode estar incompleta. Gravar apenas ela apagaria
      // do save os pokemon que ja estavam na base antes da captura.
      const carregado = typeof window.saveSystem.carregar === 'function'
        ? window.saveSystem.carregar() : null;
      const salvos = carregado && carregado.data
        && Array.isArray(carregado.data.baseAliados) ? carregado.data.baseAliados : [];
      const unir = window.CidadeEstado && typeof window.CidadeEstado.unirBaseComSave === 'function'
        ? window.CidadeEstado.unirBaseComSave
        : (emMemoria, antigos) => {
            const vistos = new Set();
            const resultado = [];
            for (const dto of (emMemoria || []).concat(antigos || [])) {
              if (!dto || !dto.nome) continue;
              const chave = String(dto.nome).toLowerCase();
              if (vistos.has(chave)) continue;
              vistos.add(chave);
              resultado.push(dto);
            }
            return resultado;
          };
      const baseCompleta = unir(base, salvos);
      return salvar.call(window.saveSystem, lider, time, baseCompleta) !== false;
    } catch (erro) {
      console.warn('[SAVE] falha ao gravar recruta:', erro);
      return false;
    }
  }

  _converterInimigoEmAliado(alvo) {
    const inimigos = Array.isArray(window.listaInimigos) ? window.listaInimigos : [];
    const idx = inimigos.indexOf(alvo);
    if (idx >= 0) inimigos.splice(idx, 1);
    if (!Array.isArray(window.listaAliados)) window.listaAliados = [];
    alvo.ehInimigo = false;
    alvo.ehAliado = true;
    alvo.aliado = true;
    alvo.ehLider = false;
    alvo.taticaId = (window.AITactic && window.AITactic.STICK_TOGETHER && window.AITactic.STICK_TOGETHER.id) ? window.AITactic.STICK_TOGETHER.id : 'stick_together';
    alvo.tatica = (window.AITactic && window.AITactic.STICK_TOGETHER) ? window.AITactic.STICK_TOGETHER : alvo.tatica;
    alvo.podePegarItens = true;
    alvo.unrecruitable = true;
    alvo.alvoAtual = null; alvo.alvoAtaque = null; alvo.acaoForcada = null;
    alvo.estaAndando = false; alvo.movendo = false;
    if (Array.isArray(alvo.caminho)) alvo.caminho.length = 0;
    if (Array.isArray(alvo.filaCaminho)) alvo.filaCaminho.length = 0;
    alvo.caminho = Array.isArray(alvo.caminho) ? alvo.caminho : [];
    alvo.filaCaminho = Array.isArray(alvo.filaCaminho) ? alvo.filaCaminho : [];
    if (!window.listaAliados.includes(alvo)) window.listaAliados.push(alvo);
    try { window.DevSandbox?.enviarMensagemDevLog?.(` RECRUTADO: ${String(alvo.nome||'Pokemon').toUpperCase()} entrou na equipe.`); } catch (_) {}
  }

  // AutoReviveEvent canonico do PMDO (SingleCharEvent.cs:1933-2145 + Data/Item/seed_reviver.json).
  // Procura primeiro item equipado nao-amaldicoado, depois inventario da equipe;
  // ao reviver: restaura HP completo (HPFraction=1), limpa morte/status e converte seed_reviver -> seed_plain.
  _encontrarSeedReviver(ator) {
    if (ator && String(ator.equipadoItem || '').toLowerCase() === 'seed_reviver' && !ator.equipadoItemCursed) {
      return { origem: 'equipado', idx: -1 };
    }
    const inv = Array.isArray(window.inventarioJogador) ? window.inventarioJogador : [];
    for (let i = 0; i < inv.length; i++) {
      const it = inv[i];
      if (!it || String(it.id || '').toLowerCase() !== 'seed_reviver') continue;
      if (it.cursed || it.amaldicoado) continue;
      if (Number(it.qtd != null ? it.qtd : 1) <= 0) continue;
      return { origem: 'bolsa', idx: i };
    }
    return null;
  }

  _consumirSeedReviverParaPlain(ator, fonte) {
    if (!fonte) return false;
    if (fonte.origem === 'equipado' && ator) {
      ator.equipadoItem = 'seed_plain';
      if (ator.heldItem && typeof ator.heldItem === 'object') ator.heldItem.id = 'seed_plain';
      return true;
    }
    const inv = Array.isArray(window.inventarioJogador) ? window.inventarioJogador : [];
    const it = inv[fonte.idx];
    if (!it) return false;
    const qtdAtual = Number(it.qtd != null ? it.qtd : 1);
    if (qtdAtual > 1) {
      it.qtd = qtdAtual - 1;
      // Adiciona seed_plain sem depender de sprite faltante
      const spritePlain = (window.ITENS_PMDO && window.ITENS_PMDO.seed_plain && window.ITENS_PMDO.seed_plain.sprite) || 'Seed_Tan';
      inv.push({ id: 'seed_plain', qtd: 1, sprite: spritePlain });
    } else {
      const spritePlain = (window.ITENS_PMDO && window.ITENS_PMDO.seed_plain && window.ITENS_PMDO.seed_plain.sprite) || 'Seed_Tan';
      inv.splice(fonte.idx, 1, { id: 'seed_plain', qtd: 1, sprite: spritePlain });
    }
    return true;
  }

  _aplicarReviveCanonico(ator, fonte, opcoes = {}) {
    if (!ator || !fonte) return { revived: false, motivo: 'invalido' };
    this._consumirSeedReviverParaPlain(ator, fonte);
    const maxHP = (typeof ator.obterVidaMaxima === 'function')
      ? Math.max(1, Number(ator.obterVidaMaxima()) || 1)
      : Math.max(1, Number(ator.hpMaximo || ator.vidaMaximaBase || 20) || 1);

    ator.dead = false;
    ator.estaMorrendo = false;
    ator.caidoNaDungeon = false;
    ator._removidoDoMundo = false;
    ator._reviverTentado = false;
    ator._deathTicks = 0;
    ator._deathShakeX = 0;
    ator._deathShakeY = 0;
    ator.opacidadeVisual = 1;
    if (window.statusEngine && typeof window.statusEngine.removerStatus === 'function') {
      try { window.statusEngine.removerStatus(ator); } catch (_) {}
    }
    if (ator === window.player) {
      window.heroiHP = maxHP;
      ator.hpAtual = maxHP;
      ator.hp = maxHP;
    } else {
      if (typeof ator._setHP === 'function') ator._setHP(ator, maxHP);
      else { ator.hpAtual = maxHP; ator.hp = maxHP; }
      if (ator.ehAliado || ator.aliado) {
        if (!Array.isArray(window.listaAliados)) window.listaAliados = [];
        if (!window.listaAliados.includes(ator)) window.listaAliados.push(ator);
      }
    }
    try {
      const audio = window.audio || window.audioManager;
      audio?.tocarSFX?.('DUN_Send_Home');
      audio?.tocar?.('sendHome');
    } catch (_) {}
    try {
      if (window.effectManager && typeof window.effectManager.playEffect === 'function') {
        const px = Number.isFinite(ator.pixelX) ? ator.pixelX + 12 : (Number(ator.gridX) || 0) * 24 + 12;
        const py = Number.isFinite(ator.pixelY) ? ator.pixelY + 12 : (Number(ator.gridY) || 0) * 24 + 12;
        window.effectManager.playEffect('Column_Yellow', { x: px, y: py, dir: 2, delay: 0 });
      }
    } catch (_) {}
    window.hud?.enviarMensagemLog?.(` <b>${ator.nome || 'Pokemon'}</b> foi revivido pela <b>Reviver Seed</b>!`);
    window.hud?.atualizarHPDisplay?.();
    return { revived: true, itemConsumido: 'seed_reviver', itemGerado: 'seed_plain' };
  }

  tentarAutoReviverLiderSync(lider, opcoes = {}) {
    const alvo = lider || window.player;
    if (!alvo) return { revived: false, motivo: 'sem_lider' };
    const fonte = this._encontrarSeedReviver(alvo);
    if (!fonte) return { revived: false, motivo: 'sem_seed' };
    if (typeof opcoes.escolherSync === 'function' && !opcoes.escolherSync(alvo, 'seed_reviver')) {
      return { revived: false, motivo: 'recusado' };
    }
    return this._aplicarReviveCanonico(alvo, fonte, opcoes);
  }

  async tentarAutoReviverAliado(ator, opcoes = {}) {
    if (!ator) return { revived: false, motivo: 'sem_ator' };
    const fonte = this._encontrarSeedReviver(ator);
    if (!fonte) {
      ator.caidoNaDungeon = true;
      ator.dead = true;
      ator.estaMorrendo = false;
      return { revived: false, motivo: 'sem_seed' };
    }
    let aceitar = true;
    if (typeof opcoes.escolher === 'function') {
      aceitar = !!(await opcoes.escolher(ator, 'seed_reviver'));
    } else if (opcoes.autoAceitar === true || window.modoAutomatico === true) {
      aceitar = true;
    } else if (typeof window.confirm === 'function' && typeof document !== 'undefined' && document.body) {
      aceitar = !!window.confirm(`Usar Reviver Seed para reviver ${ator.nome || 'o aliado'}?`);
    }
    if (!aceitar) {
      ator.caidoNaDungeon = true;
      ator.dead = true;
      ator.estaMorrendo = false;
      return { revived: false, motivo: 'recusado' };
    }
    return this._aplicarReviveCanonico(ator, fonte, opcoes);
  }

  usarAmmoStick(usuario, opcoes = {}) {
    return this.usarItemArremessado(usuario, "ammo_stick", opcoes);
  }

 desenhar(ctx) {
 if (!this.itens.length) return;
 const tb = (window.dungeon && window.dungeon.tamanhoBloco) || 24;
 ctx.save();
 ctx.imageSmoothingEnabled = false;
 for (const item of this.itens) {
 const itemDraw = (typeof window !== 'undefined' && window.terreno && typeof window.terreno.itemDrawEm === 'function')
  ? window.terreno.itemDrawEm(item.x, item.y)
  : 0;
 if (itemDraw === 2) continue; // TerrainData.TileItemDraw.Hide (wall/unbreakable)
 const img = this._obterImg(item.sprite);
 const dx = item.x * tb + Math.floor((tb - 16) / 2);
 const dy = item.y * tb + Math.floor((tb - 16) / 2);
 ctx.globalAlpha = (itemDraw === 1) ? 0.65 : 1.0; // TerrainData.TileItemDraw.Transparent (water/grass/lava/pit)
 ctx.fillStyle = "rgba(0, 0, 0, 0.28)";
 ctx.beginPath();
 ctx.ellipse(dx + 8, dy + 14, 7, 3, 0, 0, Math.PI * 2);
 ctx.fill();
 if (img && img.complete && img.naturalWidth > 0) {
 ctx.drawImage(img, dx, dy, 16, 16);
 } else {
 ctx.fillStyle = item.isMoney ? "rgba(255,215,0,0.55)" : "rgba(255,255,255,0.25)";
 ctx.fillRect(dx, dy, 16, 16);
 }
 }
 ctx.restore();
 }
}

window.itensChaoManager = new GerenciadorItensChao();
window.GerenciadorItensChao = GerenciadorItensChao;
