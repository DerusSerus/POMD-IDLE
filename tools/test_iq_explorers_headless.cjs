// Teste headless da R2 IQ F1: integridade da tabela classica de IQ.
// Uso: node tools/test_iq_explorers_headless.cjs
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');

let falhas = 0;
function ok(condicao, mensagem) {
  if (!condicao) { console.error('FALHOU: ' + mensagem); falhas++; }
  else console.log('OK: ' + mensagem);
}
function bloco(nome, funcao) {
  try { funcao(); }
  catch (erro) { console.error('FALHOU: ' + nome + ': ' + (erro && erro.message)); falhas++; }
}
function load(rel) {
  const arquivo = path.join(ROOT, rel);
  if (!fs.existsSync(arquivo)) throw new Error('arquivo ausente ' + rel);
  (0, eval)(fs.readFileSync(arquivo, 'utf8') + '\n//# sourceURL=' + rel);
}

global.window = globalThis;
global.document = { getElementById() { return null; } };

const especies = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/monster_gen1_auto.json'), 'utf8'));

let IQ = null;
bloco('carregamento da tabela', () => {
  load('data/iqExplorers.js');
  IQ = window.IQ_EXPLORERS;
  ok(!!IQ, 'tabela window.IQ_EXPLORERS disponivel');
});

if (IQ) {
  bloco('grupos por especie', () => {
    const chaves = Object.keys(IQ.gruposPorEspecie);
    ok(chaves.length === 493, '493 especies com grupo classico');
    ok(chaves.every((chave) => Object.prototype.hasOwnProperty.call(especies, chave)), 'todas as chaves existem em monster_gen1_auto.json');
    ok(['mr_mime', 'ho_oh', 'nidoran_f', 'porygon_z'].every((chave) => chaves.includes(chave)), 'nomes com underscore preservados');
    ok(chaves.every((chave) => !/[\s-]/.test(chave)), 'nenhuma chave com espaco ou hifen');
  });

  bloco('skills', () => {
    const skills = IQ.skills;
    ok(skills.length === 62, '62 skills classicas');
    ok(new Set(skills.map((skill) => skill.id)).size === 62, '62 ids unicos');
    ok(skills.filter((skill) => skill.grupos.includes('all')).length === 8, '8 skills comuns a todos os grupos');
    for (const letra of ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J']) {
      ok(skills.filter((skill) => skill.grupos.includes(letra)).length === 16, '16 skills no grupo ' + letra);
    }
    const iqs = skills.map((skill) => Number(skill.iq));
    ok(Math.min(...iqs) === 1 && Math.max(...iqs) === 990, 'limiares de 1 a 990');
    ok(skills.every((skill) => skill.nome && skill.descricao && Array.isArray(skill.grupos)), 'skills com nome, descricao e grupos');
  });

  bloco('pontos e efetividade', () => {
    const relacao = IQ.pontosPorRelacao;
    ok(Object.keys(relacao).length === 5, '5 relacoes de ponto');
    ok([relacao.mesmoTipo, relacao.superEfetivo, relacao.neutro, relacao.fraco, relacao.imune].join(',') === '5,4,3,2,1', 'pontos 5/4/3/2/1');
    const tipos = Object.keys(IQ.efetividade);
    ok(tipos.length === 18, '18 tipos na tabela de efetividade');
    ok(tipos.every((tipo) => Object.keys(IQ.efetividade[tipo]).length === 18), '18 colunas por tipo');
    ok(IQ.efetividade.FANTASMA.NORMAL === 0, 'efetividade classica FANTASMA x NORMAL e zero');
  });

  bloco('gummis', () => {
    const gummis = Object.keys(IQ.tiposGummi);
    ok(gummis.length === 19, '19 gummis com ganho de IQ');
    ok(!gummis.includes('gummi_foul'), 'gummi_foul fora da tabela');
    ok(IQ.tiposGummi.gummi_wonder && IQ.tiposGummi.gummi_wonder.iqFixo === 15, 'gummi_wonder com 15 pontos fixos');
    ok(IQ.tiposGummi.gummi_magenta && IQ.tiposGummi.gummi_magenta.tipo === 'FADA', 'gummi_magenta do tipo FADA');
  });

  bloco('rastreabilidade', () => {
    ok(Object.keys(IQ.estrelas).length === 11, 'tabela de estrelas com 11 entradas');
    ok(IQ.estrelas.MAX === 990, 'estrela MAX em 990');
    for (const alias of ['natural_gifter', 'sharp_shooter', 'brick_tough']) {
      ok(!!IQ.aliasesSerebii[alias], 'alias de Serebii registrado: ' + alias);
    }
    const texto = JSON.stringify(IQ.fontes);
    ok(/Bulbapedia/.test(texto) && /Serebii/.test(texto), 'fontes Bulbapedia e Serebii registradas');
    ok(/classica|cl[áa]ssica/i.test(texto), 'fontes marcadas como referencia classica');
  });
}

if (falhas > 0) {
  console.error('FALHOU: ' + falhas + ' verificacao(oes) da tabela de IQ');
  process.exitCode = 1;
} else {
  console.log('OK: tabela de IQ classica verificada');
}
