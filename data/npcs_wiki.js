// Dados estaticos dos quatro atendentes da primeira cidade do PMDO.
// Fonte: specs aprovadas em docs/superpowers/specs/2026-11-28-cidade-quatro-npcs-design.md e derivadas.
window.NPCsWiki = [
  {
    id: 'kecleon',
    dex: 352,
    nome: 'Kecleon',
    funcaoPT: 'Loja de itens',
    funcaoEN: 'Item shop',
    resumoPT: 'Atendente da primeira cidade do PMDO, responsavel pela loja de itens.',
    resumoEN: 'Attendant in the first PMDO town, in charge of the item shop.',
    regrasPT: [
      'Compra debita o ouro e acrescenta o item a bolsa.',
      'Venda credita Price x Amount e remove o item da bolsa.'
    ],
    regrasEN: [
      'Buying spends gold and adds the item to the bag.',
      'Selling credits Price x Amount and removes the item from the bag.'
    ],
    fontes: ['base_camp_2/init.lua:1427', 'InvItem.cs:136-146'],
    portrait: 'SpriteCollab/portrait/0352/Normal.png',
    balcao: 'LOJA DO KECLEON - ITENS',
    mapa: 'base_camp_2'
  },
  {
    id: 'blaziken',
    dex: 257,
    nome: 'Blaziken',
    funcaoPT: 'Tutor de golpes',
    funcaoEN: 'Move tutor',
    resumoPT: 'Atendente da primeira cidade do PMDO que ensina golpes a aliados.',
    resumoEN: 'Attendant in the first PMDO town who teaches moves to allies.',
    regrasPT: [
      'Ensina apenas golpes da learnset da especie.',
      'Custo: bite 3, metal_claw 2, swift 5 escalas de coracao.',
      'Limite de quatro golpes por aliado.'
    ],
    regrasEN: [
      'Teaches only moves from the species learnset.',
      'Cost: bite 3, metal_claw 2, swift 5 heart scales.',
      'Limit of four moves per ally.'
    ],
    fontes: ['common_tutor.lua:19,25,278', 'ScriptGameCharacters.cs:92-100'],
    portrait: 'SpriteCollab/portrait/0257/Normal.png',
    balcao: 'TUTOR DO BLAZIKEN',
    mapa: 'base_camp_2'
  },
  {
    id: 'sableye',
    dex: 302,
    nome: 'Sableye',
    funcaoPT: 'Troca de Tesouro',
    funcaoEN: 'Treasure Swap',
    resumoPT: 'Atendente da primeira cidade do PMDO da Troca de Tesouro.',
    resumoEN: 'Attendant in the first PMDO town for the Treasure Swap.',
    regrasPT: [
      'Exige todos os itens da receita.',
      'Cobra 1000, 5000 ou 25000 de ouro conforme a raridade do item recebido.'
    ],
    regrasEN: [
      'Requires every item in the recipe.',
      'Charges 1000, 5000 or 25000 gold according to the rarity of the received item.'
    ],
    fontes: ['base_camp_2/init.lua:1097,1114,1203-1204'],
    portrait: 'SpriteCollab/portrait/0302/Normal.png',
    balcao: 'TROCA DE TESOURO DO SABLEYE',
    mapa: 'base_camp_2'
  },
  {
    id: 'voltorb',
    dex: 100,
    nome: 'Voltorb',
    funcaoPT: 'Avaliacao de caixas',
    funcaoEN: 'Box appraisal',
    resumoPT: 'Atendente da primeira cidade do PMDO que abre caixas mediante pagamento.',
    resumoEN: 'Attendant in the first PMDO town who opens boxes for a fee.',
    regrasPT: [
      'Custa 150 de ouro por caixa.',
      'Consome a caixa da bolsa ou do equipado e entrega o conteudo.'
    ],
    regrasEN: [
      'Costs 150 gold per box.',
      'Consumes the box from the bag or equipment and delivers its contents.'
    ],
    fontes: ['base_camp_2/init.lua:828,834'],
    portrait: 'SpriteCollab/portrait/0100/Normal.png',
    balcao: 'AVALIACAO DO VOLTORB',
    mapa: 'base_camp_2'
  }
];
