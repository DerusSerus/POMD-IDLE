// Testes das armadilhas canonicas do POMD Idle.
// Uso: node tools/test_traps.js [dados|todas]
// As demais partes do plano (fx, geracao, efeitos e final) serao acrescentadas
// aqui conforme suas tarefas forem implementadas.
const assert = require('assert');
const fs = require('fs');
const path = require('path');

const parte = process.argv[2] || 'todas';

function carregar(arquivo, chave) {
  const w = {};
  new Function('window', fs.readFileSync(path.join(__dirname, '..', arquivo), 'utf8'))(w);
  return w[chave];
}

const TRAPS_DATA = carregar('data/traps_data.js', 'TRAPS_DATA');

const IDS_TRAP = [
  'trap_apple', 'trap_chestnut', 'trap_discord', 'trap_emera_crush',
  'trap_emera_swap', 'trap_explosion', 'trap_grimy', 'trap_grudge',
  'trap_gust', 'trap_hunger', 'trap_mud', 'trap_pitfall', 'trap_poison',
  'trap_pokemon', 'trap_pp_leech', 'trap_seal', 'trap_self_destruct',
  'trap_slow', 'trap_slumber', 'trap_spikes', 'trap_spin',
  'trap_stealth_rock', 'trap_sticky', 'trap_summon', 'trap_toxic_spikes',
  'trap_trigger', 'trap_trip', 'trap_warp'
];
const IDS_ORFAOS = [
  'trap_pokemon', 'trap_pitfall', 'trap_discord',
  'trap_emera_swap', 'trap_emera_crush'
];

function testarDados() {
  let total = 0;
  const checar = (condicao, mensagem) => {
    assert.ok(condicao, mensagem);
    total++;
  };

  const traps = TRAPS_DATA.traps;
  checar(Object.keys(traps).length === 29, 'TRAPS_DATA deve ter 29 entradas');
  checar(
    [...IDS_TRAP, 'tile_wonder'].every((id) => Object.prototype.hasOwnProperty.call(traps, id)),
    'devem estar presentes os 28 trap_* e tile_wonder'
  );
  checar(traps.trap_trip.raio === 4, 'trap_trip.raio deve ser 4');
  checar(traps.trap_explosion.oneTime === false, 'trap_explosion.oneTime deve ser false');
  checar(traps.trap_explosion.explosion.range === 2, 'trap_explosion.explosion.range deve ser 2');
  checar(
    traps.trap_self_destruct.oneTime === true && traps.trap_self_destruct.raio === 1,
    'trap_self_destruct deve ser oneTime com raio 1'
  );
  checar(
    traps.trap_spikes.efeitos.some((ev) => ev.evento === 'IndirectDamageEvent' && ev.hpFraction === 8),
    'trap_spikes deve causar IndirectDamageEvent com hpFraction 8'
  );
  checar(
    IDS_ORFAOS.every((id) => traps[id].spawn === false && traps[id].efeitos.length === 0),
    'as 5 orfas nao devem ter spawn nem efeitos'
  );
  checar(traps.trap_poison.sprite === 'Trap_Poison', 'trap_poison.sprite deve ser Trap_Poison');

  console.log('dados: ' + total + ' asserções OK');
}

if (parte === 'dados' || parte === 'todas') {
  testarDados();
} else {
  console.error('Parte desconhecida: ' + parte);
  process.exitCode = 1;
}
