// Leitor nativo do formato canônico AnimData.xml dos Pokémon (SpriteCollab por numeração).
class AnimDataLoader {
    constructor() {
        this.cache = new Map();
        this.pastas = {
            'abra': 'SpriteCollab/sprite/0063',
            'absol': 'SpriteCollab/sprite/0359',
            'aerodactyl': 'SpriteCollab/sprite/0142',
            'aggron': 'SpriteCollab/sprite/0306',
            'aipom': 'SpriteCollab/sprite/0190',
            'alakazam': 'SpriteCollab/sprite/0065',
            'altaria': 'SpriteCollab/sprite/0334',
            'ampharos': 'SpriteCollab/sprite/0181',
            'anorith': 'SpriteCollab/sprite/0347',
            'arbok': 'SpriteCollab/sprite/0024',
            'arcanine': 'SpriteCollab/sprite/0059',
            'ariados': 'SpriteCollab/sprite/0168',
            'armaldo': 'SpriteCollab/sprite/0348',
            'aron': 'SpriteCollab/sprite/0304',
            'articuno': 'SpriteCollab/sprite/0144',
            'azumarill': 'SpriteCollab/sprite/0184',
            'azurill': 'SpriteCollab/sprite/0298',
            'bagon': 'SpriteCollab/sprite/0371',
            'baltoy': 'SpriteCollab/sprite/0343',
            'banette': 'SpriteCollab/sprite/0354',
            'barboach': 'SpriteCollab/sprite/0339',
            'bayleef': 'SpriteCollab/sprite/0153',
            'beautifly': 'SpriteCollab/sprite/0267',
            'beedrill': 'SpriteCollab/sprite/0015',
            'beldum': 'SpriteCollab/sprite/0374',
            'bellossom': 'SpriteCollab/sprite/0182',
            'bellsprout': 'SpriteCollab/sprite/0069',
            'blastoise': 'SpriteCollab/sprite/0009',
            'blaziken': 'SpriteCollab/sprite/0257',
            'blissey': 'SpriteCollab/sprite/0242',
            'breloom': 'SpriteCollab/sprite/0286',
            'bulbasaur': 'SpriteCollab/sprite/0001',
            'butterfree': 'SpriteCollab/sprite/0012',
            'cacnea': 'SpriteCollab/sprite/0331',
            'cacturne': 'SpriteCollab/sprite/0332',
            'camerupt': 'SpriteCollab/sprite/0323',
            'carvanha': 'SpriteCollab/sprite/0318',
            'cascoon': 'SpriteCollab/sprite/0268',
            'castform': 'SpriteCollab/sprite/0351',
            'caterpie': 'SpriteCollab/sprite/0010',
            'celebi': 'SpriteCollab/sprite/0251',
            'chansey': 'SpriteCollab/sprite/0113',
            'charizard': 'SpriteCollab/sprite/0006',
            'charmander': 'SpriteCollab/sprite/0004',
            'charmeleon': 'SpriteCollab/sprite/0005',
            'chikorita': 'SpriteCollab/sprite/0152',
            'chimecho': 'SpriteCollab/sprite/0358',
            'chinchou': 'SpriteCollab/sprite/0170',
            'clamperl': 'SpriteCollab/sprite/0366',
            'claydol': 'SpriteCollab/sprite/0344',
            'clefable': 'SpriteCollab/sprite/0036',
            'clefairy': 'SpriteCollab/sprite/0035',
            'cleffa': 'SpriteCollab/sprite/0173',
            'cloyster': 'SpriteCollab/sprite/0091',
            'combusken': 'SpriteCollab/sprite/0256',
            'corphish': 'SpriteCollab/sprite/0341',
            'corsola': 'SpriteCollab/sprite/0222',
            'cradily': 'SpriteCollab/sprite/0346',
            'crawdaunt': 'SpriteCollab/sprite/0342',
            'crobat': 'SpriteCollab/sprite/0169',
            'croconaw': 'SpriteCollab/sprite/0159',
            'cubone': 'SpriteCollab/sprite/0104',
            'cyndaquil': 'SpriteCollab/sprite/0155',
            'delcatty': 'SpriteCollab/sprite/0301',
            'delibird': 'SpriteCollab/sprite/0225',
            'deoxys': 'SpriteCollab/sprite/0386',
            'dewgong': 'SpriteCollab/sprite/0087',
            'diglett': 'SpriteCollab/sprite/0050',
            'ditto': 'SpriteCollab/sprite/0132',
            'dodrio': 'SpriteCollab/sprite/0085',
            'doduo': 'SpriteCollab/sprite/0084',
            'donphan': 'SpriteCollab/sprite/0232',
            'dragonair': 'SpriteCollab/sprite/0148',
            'dragonite': 'SpriteCollab/sprite/0149',
            'dratini': 'SpriteCollab/sprite/0147',
            'drowzee': 'SpriteCollab/sprite/0096',
            'dugtrio': 'SpriteCollab/sprite/0051',
            'dunsparce': 'SpriteCollab/sprite/0206',
            'dusclops': 'SpriteCollab/sprite/0356',
            'duskull': 'SpriteCollab/sprite/0355',
            'dustox': 'SpriteCollab/sprite/0269',
            'eevee': 'SpriteCollab/sprite/0133',
            'ekans': 'SpriteCollab/sprite/0023',
            'electabuzz': 'SpriteCollab/sprite/0125',
            'electrike': 'SpriteCollab/sprite/0309',
            'electrode': 'SpriteCollab/sprite/0101',
            'elekid': 'SpriteCollab/sprite/0239',
            'entei': 'SpriteCollab/sprite/0244',
            'espeon': 'SpriteCollab/sprite/0196',
            'exeggcute': 'SpriteCollab/sprite/0102',
            'exeggutor': 'SpriteCollab/sprite/0103',
            'exploud': 'SpriteCollab/sprite/0295',
            'fearow': 'SpriteCollab/sprite/0022',
            'feebas': 'SpriteCollab/sprite/0349',
            'feraligatr': 'SpriteCollab/sprite/0160',
            'flaaffy': 'SpriteCollab/sprite/0180',
            'flareon': 'SpriteCollab/sprite/0136',
            'flygon': 'SpriteCollab/sprite/0330',
            'forretress': 'SpriteCollab/sprite/0205',
            'furret': 'SpriteCollab/sprite/0162',
            'gardevoir': 'SpriteCollab/sprite/0282',
            'gastly': 'SpriteCollab/sprite/0092',
            'gengar': 'SpriteCollab/sprite/0094',
            'geodude': 'SpriteCollab/sprite/0074',
            'girafarig': 'SpriteCollab/sprite/0203',
            'glalie': 'SpriteCollab/sprite/0362',
            'gligar': 'SpriteCollab/sprite/0207',
            'gloom': 'SpriteCollab/sprite/0044',
            'golbat': 'SpriteCollab/sprite/0042',
            'goldeen': 'SpriteCollab/sprite/0118',
            'golduck': 'SpriteCollab/sprite/0055',
            'golem': 'SpriteCollab/sprite/0076',
            'gorebyss': 'SpriteCollab/sprite/0368',
            'granbull': 'SpriteCollab/sprite/0210',
            'graveler': 'SpriteCollab/sprite/0075',
            'grimer': 'SpriteCollab/sprite/0088',
            'groudon': 'SpriteCollab/sprite/0383',
            'grovyle': 'SpriteCollab/sprite/0253',
            'growlithe': 'SpriteCollab/sprite/0058',
            'grumpig': 'SpriteCollab/sprite/0326',
            'gulpin': 'SpriteCollab/sprite/0316',
            'gyarados': 'SpriteCollab/sprite/0130',
            'hariyama': 'SpriteCollab/sprite/0297',
            'haunter': 'SpriteCollab/sprite/0093',
            'heracross': 'SpriteCollab/sprite/0214',
            'hitmonchan': 'SpriteCollab/sprite/0107',
            'hitmonlee': 'SpriteCollab/sprite/0106',
            'hitmontop': 'SpriteCollab/sprite/0237',
            'hoothoot': 'SpriteCollab/sprite/0163',
            'hoppip': 'SpriteCollab/sprite/0187',
            'horsea': 'SpriteCollab/sprite/0116',
            'houndoom': 'SpriteCollab/sprite/0229',
            'houndour': 'SpriteCollab/sprite/0228',
            'huntail': 'SpriteCollab/sprite/0367',
            'hypno': 'SpriteCollab/sprite/0097',
            'igglybuff': 'SpriteCollab/sprite/0174',
            'illumise': 'SpriteCollab/sprite/0314',
            'ivysaur': 'SpriteCollab/sprite/0002',
            'jigglypuff': 'SpriteCollab/sprite/0039',
            'jirachi': 'SpriteCollab/sprite/0385',
            'jolteon': 'SpriteCollab/sprite/0135',
            'jumpluff': 'SpriteCollab/sprite/0189',
            'jynx': 'SpriteCollab/sprite/0124',
            'kabuto': 'SpriteCollab/sprite/0140',
            'kabutops': 'SpriteCollab/sprite/0141',
            'kadabra': 'SpriteCollab/sprite/0064',
            'kakuna': 'SpriteCollab/sprite/0014',
            'kangaskhan': 'SpriteCollab/sprite/0115',
            'kecleon': 'SpriteCollab/sprite/0352',
            'kingdra': 'SpriteCollab/sprite/0230',
            'kingler': 'SpriteCollab/sprite/0099',
            'kirlia': 'SpriteCollab/sprite/0281',
            'koffing': 'SpriteCollab/sprite/0109',
            'krabby': 'SpriteCollab/sprite/0098',
            'kyogre': 'SpriteCollab/sprite/0382',
            'lairon': 'SpriteCollab/sprite/0305',
            'lanturn': 'SpriteCollab/sprite/0171',
            'lapras': 'SpriteCollab/sprite/0131',
            'larvitar': 'SpriteCollab/sprite/0246',
            'latias': 'SpriteCollab/sprite/0380',
            'latios': 'SpriteCollab/sprite/0381',
            'ledian': 'SpriteCollab/sprite/0166',
            'ledyba': 'SpriteCollab/sprite/0165',
            'lickitung': 'SpriteCollab/sprite/0108',
            'lileep': 'SpriteCollab/sprite/0345',
            'linoone': 'SpriteCollab/sprite/0264',
            'lombre': 'SpriteCollab/sprite/0271',
            'lotad': 'SpriteCollab/sprite/0270',
            'loudred': 'SpriteCollab/sprite/0294',
            'ludicolo': 'SpriteCollab/sprite/0272',
            'lugia': 'SpriteCollab/sprite/0249',
            'lunatone': 'SpriteCollab/sprite/0337',
            'luvdisc': 'SpriteCollab/sprite/0370',
            'machamp': 'SpriteCollab/sprite/0068',
            'machoke': 'SpriteCollab/sprite/0067',
            'machop': 'SpriteCollab/sprite/0066',
            'magby': 'SpriteCollab/sprite/0240',
            'magcargo': 'SpriteCollab/sprite/0219',
            'magikarp': 'SpriteCollab/sprite/0129',
            'magmar': 'SpriteCollab/sprite/0126',
            'magnemite': 'SpriteCollab/sprite/0081',
            'magneton': 'SpriteCollab/sprite/0082',
            'makuhita': 'SpriteCollab/sprite/0296',
            'manectric': 'SpriteCollab/sprite/0310',
            'mankey': 'SpriteCollab/sprite/0056',
            'mantine': 'SpriteCollab/sprite/0226',
            'mareep': 'SpriteCollab/sprite/0179',
            'marill': 'SpriteCollab/sprite/0183',
            'marowak': 'SpriteCollab/sprite/0105',
            'marshtomp': 'SpriteCollab/sprite/0259',
            'masquerain': 'SpriteCollab/sprite/0284',
            'mawile': 'SpriteCollab/sprite/0303',
            'medicham': 'SpriteCollab/sprite/0308',
            'meditite': 'SpriteCollab/sprite/0307',
            'meganium': 'SpriteCollab/sprite/0154',
            'meowth': 'SpriteCollab/sprite/0052',
            'metagross': 'SpriteCollab/sprite/0376',
            'metang': 'SpriteCollab/sprite/0375',
            'metapod': 'SpriteCollab/sprite/0011',
            'mew': 'SpriteCollab/sprite/0151',
            'mewtwo': 'SpriteCollab/sprite/0150',
            'mightyena': 'SpriteCollab/sprite/0262',
            'milotic': 'SpriteCollab/sprite/0350',
            'miltank': 'SpriteCollab/sprite/0241',
            'minun': 'SpriteCollab/sprite/0312',
            'misdreavus': 'SpriteCollab/sprite/0200',
            'moltres': 'SpriteCollab/sprite/0146',
            'mudkip': 'SpriteCollab/sprite/0258',
            'muk': 'SpriteCollab/sprite/0089',
            'murkrow': 'SpriteCollab/sprite/0198',
            'natu': 'SpriteCollab/sprite/0177',
            'nidoking': 'SpriteCollab/sprite/0034',
            'nidoqueen': 'SpriteCollab/sprite/0031',
            'nidoran': 'SpriteCollab/sprite/0029',
            'nidoran_f': 'SpriteCollab/sprite/0029',
            'nidoran_halo': 'SpriteCollab/sprite/0032',
            'nidoran_m': 'SpriteCollab/sprite/0032',
            'nidorina': 'SpriteCollab/sprite/0030',
            'nidorino': 'SpriteCollab/sprite/0033',
            'nincada': 'SpriteCollab/sprite/0290',
            'ninetales': 'SpriteCollab/sprite/0038',
            'ninjask': 'SpriteCollab/sprite/0291',
            'noctowl': 'SpriteCollab/sprite/0164',
            'nosepass': 'SpriteCollab/sprite/0299',
            'numel': 'SpriteCollab/sprite/0322',
            'nuzleaf': 'SpriteCollab/sprite/0274',
            'octillery': 'SpriteCollab/sprite/0224',
            'oddish': 'SpriteCollab/sprite/0043',
            'omanyte': 'SpriteCollab/sprite/0138',
            'omastar': 'SpriteCollab/sprite/0139',
            'onix': 'SpriteCollab/sprite/0095',
            'paras': 'SpriteCollab/sprite/0046',
            'parasect': 'SpriteCollab/sprite/0047',
            'pelipper': 'SpriteCollab/sprite/0279',
            'persian': 'SpriteCollab/sprite/0053',
            'phanpy': 'SpriteCollab/sprite/0231',
            'pichu': 'SpriteCollab/sprite/0172',
            'pidgeot': 'SpriteCollab/sprite/0018',
            'pidgeotto': 'SpriteCollab/sprite/0017',
            'pidgey': 'SpriteCollab/sprite/0016',
            'pikachu': 'SpriteCollab/sprite/0025',
            'piloswine': 'SpriteCollab/sprite/0221',
            'pineco': 'SpriteCollab/sprite/0204',
            'pinsir': 'SpriteCollab/sprite/0127',
            'plusle': 'SpriteCollab/sprite/0311',
            'politoed': 'SpriteCollab/sprite/0186',
            'poliwag': 'SpriteCollab/sprite/0060',
            'poliwhirl': 'SpriteCollab/sprite/0061',
            'poliwrath': 'SpriteCollab/sprite/0062',
            'ponyta': 'SpriteCollab/sprite/0077',
            'poochyena': 'SpriteCollab/sprite/0261',
            'porygon': 'SpriteCollab/sprite/0137',
            'primeape': 'SpriteCollab/sprite/0057',
            'psyduck': 'SpriteCollab/sprite/0054',
            'pupitar': 'SpriteCollab/sprite/0247',
            'quagsire': 'SpriteCollab/sprite/0195',
            'quilava': 'SpriteCollab/sprite/0156',
            'qwilfish': 'SpriteCollab/sprite/0211',
            'raichu': 'SpriteCollab/sprite/0026',
            'raikou': 'SpriteCollab/sprite/0243',
            'ralts': 'SpriteCollab/sprite/0280',
            'rapidash': 'SpriteCollab/sprite/0078',
            'raticate': 'SpriteCollab/sprite/0020',
            'rattata': 'SpriteCollab/sprite/0019',
            'rayquaza': 'SpriteCollab/sprite/0384',
            'regice': 'SpriteCollab/sprite/0378',
            'regirock': 'SpriteCollab/sprite/0377',
            'registeel': 'SpriteCollab/sprite/0379',
            'relicanth': 'SpriteCollab/sprite/0369',
            'remoraid': 'SpriteCollab/sprite/0223',
            'rhydon': 'SpriteCollab/sprite/0112',
            'rhyhorn': 'SpriteCollab/sprite/0111',
            'roselia': 'SpriteCollab/sprite/0315',
            'sableye': 'SpriteCollab/sprite/0302',
            'salamence': 'SpriteCollab/sprite/0373',
            'sandshrew': 'SpriteCollab/sprite/0027',
            'sandslash': 'SpriteCollab/sprite/0028',
            'sceptile': 'SpriteCollab/sprite/0254',
            'scizor': 'SpriteCollab/sprite/0212',
            'scyther': 'SpriteCollab/sprite/0123',
            'seadra': 'SpriteCollab/sprite/0117',
            'seaking': 'SpriteCollab/sprite/0119',
            'sealeo': 'SpriteCollab/sprite/0364',
            'seedot': 'SpriteCollab/sprite/0273',
            'seel': 'SpriteCollab/sprite/0086',
            'sentret': 'SpriteCollab/sprite/0161',
            'seviper': 'SpriteCollab/sprite/0336',
            'sharpedo': 'SpriteCollab/sprite/0319',
            'shedinja': 'SpriteCollab/sprite/0292',
            'shelgon': 'SpriteCollab/sprite/0372',
            'shellder': 'SpriteCollab/sprite/0090',
            'shiftry': 'SpriteCollab/sprite/0275',
            'shroomish': 'SpriteCollab/sprite/0285',
            'shuckle': 'SpriteCollab/sprite/0213',
            'shuppet': 'SpriteCollab/sprite/0353',
            'silcoon': 'SpriteCollab/sprite/0266',
            'skarmory': 'SpriteCollab/sprite/0227',
            'skiploom': 'SpriteCollab/sprite/0188',
            'skitty': 'SpriteCollab/sprite/0300',
            'slaking': 'SpriteCollab/sprite/0289',
            'slakoth': 'SpriteCollab/sprite/0287',
            'slowbro': 'SpriteCollab/sprite/0080',
            'slowking': 'SpriteCollab/sprite/0199',
            'slowpoke': 'SpriteCollab/sprite/0079',
            'slugma': 'SpriteCollab/sprite/0218',
            'smeargle': 'SpriteCollab/sprite/0235',
            'smoochum': 'SpriteCollab/sprite/0238',
            'sneasel': 'SpriteCollab/sprite/0215',
            'snorlax': 'SpriteCollab/sprite/0143',
            'snorunt': 'SpriteCollab/sprite/0361',
            'snubbull': 'SpriteCollab/sprite/0209',
            'solrock': 'SpriteCollab/sprite/0338',
            'spearow': 'SpriteCollab/sprite/0021',
            'spheal': 'SpriteCollab/sprite/0363',
            'spinarak': 'SpriteCollab/sprite/0167',
            'spinda': 'SpriteCollab/sprite/0327',
            'spoink': 'SpriteCollab/sprite/0325',
            'squirtle': 'SpriteCollab/sprite/0007',
            'stantler': 'SpriteCollab/sprite/0234',
            'starmie': 'SpriteCollab/sprite/0121',
            'staryu': 'SpriteCollab/sprite/0120',
            'steelix': 'SpriteCollab/sprite/0208',
            'substitute': 'SpriteCollab/sprite/0000',
            'sudowoodo': 'SpriteCollab/sprite/0185',
            'suicune': 'SpriteCollab/sprite/0245',
            'sunflora': 'SpriteCollab/sprite/0192',
            'sunkern': 'SpriteCollab/sprite/0191',
            'surskit': 'SpriteCollab/sprite/0283',
            'swablu': 'SpriteCollab/sprite/0333',
            'swalot': 'SpriteCollab/sprite/0317',
            'swampert': 'SpriteCollab/sprite/0260',
            'swellow': 'SpriteCollab/sprite/0277',
            'swinub': 'SpriteCollab/sprite/0220',
            'taillow': 'SpriteCollab/sprite/0276',
            'tangela': 'SpriteCollab/sprite/0114',
            'tauros': 'SpriteCollab/sprite/0128',
            'teddiursa': 'SpriteCollab/sprite/0216',
            'tentacool': 'SpriteCollab/sprite/0072',
            'tentacruel': 'SpriteCollab/sprite/0073',
            'togepi': 'SpriteCollab/sprite/0175',
            'togetic': 'SpriteCollab/sprite/0176',
            'torchic': 'SpriteCollab/sprite/0255',
            'torkoal': 'SpriteCollab/sprite/0324',
            'totodile': 'SpriteCollab/sprite/0158',
            'trapinch': 'SpriteCollab/sprite/0328',
            'treecko': 'SpriteCollab/sprite/0252',
            'tropius': 'SpriteCollab/sprite/0357',
            'typhlosion': 'SpriteCollab/sprite/0157',
            'tyranitar': 'SpriteCollab/sprite/0248',
            'tyrogue': 'SpriteCollab/sprite/0236',
            'umbreon': 'SpriteCollab/sprite/0197',
            'unown': 'SpriteCollab/sprite/0201',
            'ursaring': 'SpriteCollab/sprite/0217',
            'vaporeon': 'SpriteCollab/sprite/0134',
            'venomoth': 'SpriteCollab/sprite/0049',
            'venonat': 'SpriteCollab/sprite/0048',
            'venusaur': 'SpriteCollab/sprite/0003',
            'vibrava': 'SpriteCollab/sprite/0329',
            'victreebel': 'SpriteCollab/sprite/0071',
            'vigoroth': 'SpriteCollab/sprite/0288',
            'vileplume': 'SpriteCollab/sprite/0045',
            'volbeat': 'SpriteCollab/sprite/0313',
            'voltorb': 'SpriteCollab/sprite/0100',
            'vulpix': 'SpriteCollab/sprite/0037',
            'wailmer': 'SpriteCollab/sprite/0320',
            'wailord': 'SpriteCollab/sprite/0321',
            'walrein': 'SpriteCollab/sprite/0365',
            'wartortle': 'SpriteCollab/sprite/0008',
            'weedle': 'SpriteCollab/sprite/0013',
            'weepinbell': 'SpriteCollab/sprite/0070',
            'weezing': 'SpriteCollab/sprite/0110',
            'whiscash': 'SpriteCollab/sprite/0340',
            'whismur': 'SpriteCollab/sprite/0293',
            'wigglytuff': 'SpriteCollab/sprite/0040',
            'wingull': 'SpriteCollab/sprite/0278',
            'wobbuffet': 'SpriteCollab/sprite/0202',
            'wooper': 'SpriteCollab/sprite/0194',
            'wurmple': 'SpriteCollab/sprite/0265',
            'wynaut': 'SpriteCollab/sprite/0360',
            'xatu': 'SpriteCollab/sprite/0178',
            'yanma': 'SpriteCollab/sprite/0193',
            'zangoose': 'SpriteCollab/sprite/0335',
            'zapdos': 'SpriteCollab/sprite/0145',
            'zigzagoon': 'SpriteCollab/sprite/0263',
            'zubat': 'SpriteCollab/sprite/0041',
        };
    }

    // Retorna a pasta canônica de sprites para um Pokémon (SpriteCollab/sprite/<dex>).
    obterCaminho(nomePokemon) {
        const norm = (v) => String(v || '')
            .replace(/[♀\u2640]/g, '_f').replace(/[♂\u2642]/g, '_m')
            .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
            .toLowerCase().trim();
        const chave = norm(nomePokemon);
        const chaveUnd = chave.replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
        const chaveFlat = chave.replace(/[^a-z0-9]+/g, '');
        const candidatos = [chave, chaveUnd, chaveFlat].filter(Boolean);
        for (const c of candidatos) {
            if (this.pastas[c]) return this.pastas[c];
        }
        // tentativa direta por número dex
        if (/^\d+$/.test(chave)) return `SpriteCollab/sprite/${chave.padStart(4, '0')}`;
        // fallback: resolve por id/dex nos dados de espécie (MONSTER_STATS ou MONSTERS_GEN1)
        const statsDb = (typeof window !== 'undefined' && window.MONSTER_STATS) ? window.MONSTER_STATS : null;
        const gen1Db = (typeof window !== 'undefined' && window.MONSTERS_GEN1) ? window.MONSTERS_GEN1 : null;
        const resolverDex = (db) => {
            if (!db) return null;
            for (const c of candidatos) {
                const st = db[c];
                const dex = st && Number.isFinite(Number(st.id ?? st.dex)) ? Number(st.id ?? st.dex) : null;
                if (dex && dex > 0) return dex;
            }
            return null;
        };
        const dex = resolverDex(statsDb) ?? resolverDex(gen1Db);
        if (dex && dex > 0) {
            const caminho = `SpriteCollab/sprite/${String(dex).padStart(4, '0')}`;
            this.pastas[chaveUnd || chave] = caminho;
            return caminho;
        }
        // fallback final: substitute (SpriteCollab é numerado)
        console.warn('[AnimDataLoader] Pokémon sem mapeamento SpriteCollab:', nomePokemon);
        return this.pastas['substitute'] || 'SpriteCollab/sprite/0000';
    }

    carregar(nomePokemon) {
        const chave = String(nomePokemon).toLowerCase().trim();
        const pasta = this.obterCaminho(chave);
        if (!this.cache.has(chave)) this.cache.set(chave, this._buscarEInterpretar(pasta));
        return this.cache.get(chave);
    }

    async _buscarEInterpretar(pasta) {
        const url = `${pasta}/AnimData.xml`;
        const resposta = await fetch(url);
        if (!resposta.ok) throw new Error(`Não foi possível ler ${url} (HTTP ${resposta.status}).`);
        const texto = await resposta.text();
        const documento = new DOMParser().parseFromString(texto, "application/xml");
        if (documento.querySelector("parsererror")) throw new Error(`XML inválido: ${url}`);

        const animacoes = new Map();
        for (const no of documento.querySelectorAll("AnimData > Anims > Anim")) {
            const nome = no.querySelector("Name")?.textContent?.trim();
            if (!nome) continue;
            const lerNumero = tag => {
                const textoNumero = no.querySelector(tag)?.textContent?.trim();
                return textoNumero === undefined || textoNumero === "" ? undefined : Number(textoNumero);
            };
            const durations = Array.from(no.querySelectorAll("Durations > Duration"), item => Number(item.textContent));
            animacoes.set(nome, {
                name: nome,
                index: lerNumero("Index"),
                width: lerNumero("FrameWidth"),
                height: lerNumero("FrameHeight"),
                rushFrame: lerNumero("RushFrame"),
                hitFrame: lerNumero("HitFrame"),
                returnFrame: lerNumero("ReturnFrame"),
                frames: durations.length || undefined,
                durations,
                copyOf: no.querySelector("CopyOf")?.textContent?.trim() || undefined
            });
        }

        const resolvidas = {};
        const resolver = (nome, visitadas = new Set()) => {
            if (resolvidas[nome]) return resolvidas[nome];
            const animacao = animacoes.get(nome);
            if (!animacao) return undefined;
            if (visitadas.has(nome)) throw new Error(`Referência circular CopyOf em ${nome}.`);
            if (animacao.copyOf) {
                const proxima = new Set(visitadas);
                proxima.add(nome);
                const base = resolver(animacao.copyOf, proxima);
                if (base) {
                    resolvidas[nome] = {
                        ...base,
                        name: nome,
                        index: animacao.index ?? base.index,
                        copyOf: animacao.copyOf
                    };
                    return resolvidas[nome];
                }
            }
            const { copyOf, ...dados } = animacao;
            resolvidas[nome] = dados;
            return dados;
        };

        for (const nome of animacoes.keys()) resolver(nome);
        const textoShadowSize = documento.querySelector("AnimData > ShadowSize")?.textContent?.trim();
        const shadowSize = textoShadowSize === undefined || textoShadowSize === ""
            ? 1
            : Number(textoShadowSize);
        return {
            // Zero é válido no formato: representa sombra pequena.
            ShadowSize: Number.isFinite(shadowSize) ? shadowSize : 1,
            ...resolvidas
        };
    }
}

window.AnimDataLoader = AnimDataLoader;
