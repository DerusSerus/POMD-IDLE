// Gera src/data/itensPmdo.js a partir do dataset LOCAL do PMDO 0.8.12.
// Uso: node tools/gerarItensPmdo.js
//
// Fonte: third_party/PMDOSetup/PMDO/Data/Item/*.json (somente itens Released)
// Saída: window.ITENS_PMDO = { "<id>": { sprite, nomePt, nomeEn, descPt, descEn } }
//   - nomePt/descPt: LocalTexts.pt do dataset quando existe ("" se não), com merge de
//     tools/traducoes_itens_pt.json (traduções/overrides PT do projeto) por cima.
//   - nomeEn/descEn: DefaultText (inglês canônico)
//   - sprite: campo Sprite do dataset (PNG 16x16 em assets/itens/<sprite>.png)
//
// Traduções/overrides do projeto (tools/traducoes_itens_pt.json), formato:
//   { "<id>": { "sprite": "...", "nomePt": "...", "descPt": "..." }, ... }
// Campos presentes sobrescrevem o dataset (sprite/nomePt/descPt). Permite trocar idioma e corrigir sprites.
//
// EXTRAS MANUAIS: itens não-Released no dump cujo sprite 16×16 existe em assets/itens/.
// São listados à mão aqui — o gerador os adiciona na saída mesmo sem Released=true.
//   - berry_pecha: "Pecha Berry" do dump (Released: false, Sprite: "", Icon: 3),
//     mas o projeto já possui assets/itens/Pecha_Berry.png. Efeito provisório no jogo: cura 20 HP
//     (passa a curar envenenamento quando o item 6 — status — existir).
const EXTRA_ITENS = [
    {
        id: 'berry_pecha',
        reg: {
            sprite: 'Pecha_Berry',
            nomePt: 'Fruta Pecha',
            nomeEn: 'Pecha Berry',
            descPt: 'Uma fruta doce e macia. Cura o envenenamento.',
            descEn: 'A sweet, smooth berry. It cures poison.'
        }
    }
];

const fs = require('fs');
const path = require('path');

const SRC = 'F:/POMD IDLE/third_party/PMDOSetup/PMDO/Data/Item';
const DEST = path.join(__dirname, '..', 'src', 'data', 'itensPmdo.js');
const TRAD_PT = path.join(__dirname, 'traducoes_itens_pt.json');

let traducoesPt = {};
if (fs.existsSync(TRAD_PT)) {
    traducoesPt = JSON.parse(fs.readFileSync(TRAD_PT, 'utf8').replace(/^\uFEFF/, ''));
}

const linhas = [];
let total = 0;
for (const f of fs.readdirSync(SRC).filter(f => f.endsWith('.json')).sort()) {
    const o = JSON.parse(fs.readFileSync(path.join(SRC, f), 'utf8').replace(/^\uFEFF/, '')).Object;
    if (!o.Released) continue;
    const id = f.slice(0, -5);
    const nome = o.Name || {};
    const desc = o.Desc || {};
    const reg = {
        sprite: o.Sprite || '',
        nomePt: (nome.LocalTexts || {}).pt || '',
        nomeEn: nome.DefaultText || '',
        descPt: (desc.LocalTexts || {}).pt || '',
        descEn: desc.DefaultText || ''
    };
    // CannotDrop (canonico PMDO): itens que nao podem ser largados/removidos do
    // chao por RemoveItemEvent. So grava quando true para nao inflar a tabela.
    if (o.CannotDrop === true) reg.cannotDrop = true;
    const over = traducoesPt[id];
    if (over) {
        if (typeof over.sprite === 'string' && over.sprite.trim()) reg.sprite = over.sprite;
        if (typeof over.nomePt === 'string' && over.nomePt.trim()) reg.nomePt = over.nomePt;
        if (typeof over.descPt === 'string' && over.descPt.trim()) reg.descPt = over.descPt;
    }
    linhas.push('    ' + JSON.stringify(id) + ': ' + JSON.stringify(reg) + ',');
    total++;
}

// Extras manuais (itens não-Released com sprite local) — ver comentário no topo do arquivo
for (const { id, reg } of EXTRA_ITENS) {
    if (traducoesPt[id]) {
        const over = traducoesPt[id];
        if (typeof over.sprite === 'string' && over.sprite.trim()) reg.sprite = over.sprite;
        if (typeof over.nomePt === 'string' && over.nomePt.trim()) reg.nomePt = over.nomePt;
        if (typeof over.descPt === 'string' && over.descPt.trim()) reg.descPt = over.descPt;
    }
    linhas.push('    ' + JSON.stringify(id) + ': ' + JSON.stringify(reg) + ',');
    total++;
}

const cabecalho = `// --- TABELA DE ITENS DO PMDO (GERADA) ---
// GERADO AUTOMATICAMENTE por tools/gerarItensPmdo.js — NÃO EDITE À MÃO.
// Fonte: PMDO 0.8.12 (third_party/PMDOSetup/PMDO/Data/Item/*.json), apenas itens Released.
//   nomePt/descPt = LocalTexts.pt do dataset, mesclado com tools/traducoes_itens_pt.json (vazio se não houver);
//   nomeEn/descEn = DefaultText (inglês canônico).
//   sprite = campo Sprite do dataset (PNG 16x16 em assets/itens/<sprite>.png).
//   cannotDrop = true apenas quando o item tem CannotDrop no dataset (protegido de RemoveItemEvent).
// Uso: window.ITENS_PMDO["berry_oran"] -> { sprite, nomePt, nomeEn, descPt, descEn }
window.ITENS_PMDO = {
// Nota: inclui EXTRAS MANUAIS no fim do objeto (itens não-Released com sprite local).
`;

fs.writeFileSync(DEST, cabecalho + linhas.join('\n') + '\n};\n', 'utf8');
console.log('gerado:', DEST);
console.log('itens Released:', total, '| traduções PT mescladas:', Object.keys(traducoesPt).length, '| bytes:', fs.statSync(DEST).size);
