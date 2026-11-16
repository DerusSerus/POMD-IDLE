// Leitor nativo do formato canônico AnimData.xml dos Pokémon
class AnimDataLoader {
    constructor() {
        this.cache = new Map();
        this.pastas = {
            'substitute': 'data/pokemon/Substitute',
            'bulbasaur': 'SpriteCollab/sprite/0001',
            'ivysaur': 'SpriteCollab/sprite/0002',
            'venusaur': 'SpriteCollab/sprite/0003',
            'charmander': 'SpriteCollab/sprite/0004',
            'charmeleon': 'SpriteCollab/sprite/0005',
            'charizard': 'SpriteCollab/sprite/0006',
            'squirtle': 'SpriteCollab/sprite/0007',
            'wartortle': 'SpriteCollab/sprite/0008',
            'blastoise': 'SpriteCollab/sprite/0009',
            'caterpie': 'SpriteCollab/sprite/0010',
            'metapod': 'SpriteCollab/sprite/0011',
            'butterfree': 'SpriteCollab/sprite/0012',
            'weedle': 'SpriteCollab/sprite/0013',
            'kakuna': 'SpriteCollab/sprite/0014',
            'beedrill': 'SpriteCollab/sprite/0015',
            'pidgey': 'SpriteCollab/sprite/0016',
            'pidgeotto': 'SpriteCollab/sprite/0017',
            'pidgeot': 'SpriteCollab/sprite/0018',
            'rattata': 'SpriteCollab/sprite/0019',
            'raticate': 'SpriteCollab/sprite/0020',
            'spearow': 'SpriteCollab/sprite/0021',
            'fearow': 'SpriteCollab/sprite/0022',
            'ekans': 'SpriteCollab/sprite/0023',
            'arbok': 'SpriteCollab/sprite/0024',
            'pikachu': 'SpriteCollab/sprite/0025',
            'raichu': 'SpriteCollab/sprite/0026',
            'sandshrew': 'SpriteCollab/sprite/0027',
            'sandslash': 'SpriteCollab/sprite/0028',
            'nidoran': 'SpriteCollab/sprite/0029',
            'nidorina': 'SpriteCollab/sprite/0030',
            'nidoqueen': 'SpriteCollab/sprite/0031',
            'nidoran_halo': 'SpriteCollab/sprite/0032',
            'nidorino': 'SpriteCollab/sprite/0033',
            'nidoking': 'SpriteCollab/sprite/0034',
            'clefairy': 'SpriteCollab/sprite/0035',
            'clefable': 'SpriteCollab/sprite/0036',
            'vulpix': 'SpriteCollab/sprite/0037',
            'ninetales': 'SpriteCollab/sprite/0038',
            'jigglypuff': 'SpriteCollab/sprite/0039',
            'wigglytuff': 'SpriteCollab/sprite/0040',
            'zubat': 'SpriteCollab/sprite/0041',
            'golbat': 'SpriteCollab/sprite/0042',
            'oddish': 'SpriteCollab/sprite/0043',
            'gloom': 'SpriteCollab/sprite/0044',
            'vileplume': 'SpriteCollab/sprite/0045',
            'paras': 'SpriteCollab/sprite/0046',
            'parasect': 'SpriteCollab/sprite/0047',
            'venonat': 'SpriteCollab/sprite/0048',
            'venomoth': 'SpriteCollab/sprite/0049',
            'diglett': 'SpriteCollab/sprite/0050',
            'dugtrio': 'SpriteCollab/sprite/0051',
            'meowth': 'SpriteCollab/sprite/0052',
            'persian': 'SpriteCollab/sprite/0053',
            'psyduck': 'SpriteCollab/sprite/0054',
            'golduck': 'SpriteCollab/sprite/0055',
            'mankey': 'SpriteCollab/sprite/0056',
            'primeape': 'SpriteCollab/sprite/0057',
            'growlithe': 'SpriteCollab/sprite/0058',
            'arcanine': 'SpriteCollab/sprite/0059',
            'polywag': 'SpriteCollab/sprite/0060',
            'poliwhirl': 'SpriteCollab/sprite/0061',
            'poliwrath': 'SpriteCollab/sprite/0062',
            'abra': 'SpriteCollab/sprite/0063',
            'kadabra': 'SpriteCollab/sprite/0064',
            'alakazam': 'SpriteCollab/sprite/0065',
            'machop': 'SpriteCollab/sprite/0066',
            'machoke': 'SpriteCollab/sprite/0067',
            'machamp': 'SpriteCollab/sprite/0068',
            'bellsprout': 'SpriteCollab/sprite/0069',
            'weepinbell': 'SpriteCollab/sprite/0070',
            'victreebel': 'SpriteCollab/sprite/0071',
            'tentacool': 'SpriteCollab/sprite/0072',
            'tentacruel': 'SpriteCollab/sprite/0073',
            'geodude': 'SpriteCollab/sprite/0074',
            'graveler': 'SpriteCollab/sprite/0075',
            'golem': 'SpriteCollab/sprite/0076',
            'ponyta': 'SpriteCollab/sprite/0077',
            'rapidash': 'SpriteCollab/sprite/0078',
            'slowpoke': 'SpriteCollab/sprite/0079',
            'slowbro': 'SpriteCollab/sprite/0080',
            'magnemite': 'SpriteCollab/sprite/0081',
            'magnetron': 'SpriteCollab/sprite/0082',
            'farfetchd': 'SpriteCollab/sprite/0083',
            'dudodo': 'SpriteCollab/sprite/0084',
            'dodrio': 'SpriteCollab/sprite/0085',
            'seel': 'SpriteCollab/sprite/0086',
            'dewgong': 'SpriteCollab/sprite/0087',
            'grimer': 'SpriteCollab/sprite/0088',
            'muk': 'SpriteCollab/sprite/0089',
            'shellder': 'SpriteCollab/sprite/0090',
            'cloyster': 'SpriteCollab/sprite/0091',
            'gastly': 'SpriteCollab/sprite/0092',
            'haunter': 'SpriteCollab/sprite/0093',
            'gengar': 'SpriteCollab/sprite/0094',
            'onix': 'SpriteCollab/sprite/0095',
            'drowzee': 'SpriteCollab/sprite/0096',
            'hypno': 'SpriteCollab/sprite/0097',
            'krabby': 'SpriteCollab/sprite/0098',
            'kingler': 'SpriteCollab/sprite/0099',
            'voltorb': 'SpriteCollab/sprite/0100',
            'electrode': 'SpriteCollab/sprite/0101',
            'exeggcute': 'SpriteCollab/sprite/0102',
            'exeggutor': 'SpriteCollab/sprite/0103',
            'cubone': 'SpriteCollab/sprite/0104',
            'marowak': 'SpriteCollab/sprite/0105',
            'hitmonlee': 'SpriteCollab/sprite/0106',
            'hitmonchan': 'SpriteCollab/sprite/0107',
            'lickitung': 'SpriteCollab/sprite/0108',
            'koffing': 'SpriteCollab/sprite/0109',
            'weezing': 'SpriteCollab/sprite/0110',
            'rhyhorn': 'SpriteCollab/sprite/0111',
            'rhydon': 'SpriteCollab/sprite/0112',
            'chansey': 'SpriteCollab/sprite/0113',
            'tangela': 'SpriteCollab/sprite/0114',
            'kangaskhan': 'SpriteCollab/sprite/0115',
            'horsea': 'SpriteCollab/sprite/0116',
            'seadra': 'SpriteCollab/sprite/0117',
            'goldeen': 'SpriteCollab/sprite/0118',
            'seaking': 'SpriteCollab/sprite/0119',
            'staryu': 'SpriteCollab/sprite/0120',
            'starmie': 'SpriteCollab/sprite/0121',
            'mrmime': 'SpriteCollab/sprite/0122',
            'scyther': 'SpriteCollab/sprite/0123',
            'jynx': 'SpriteCollab/sprite/0124',
            'electabuzz': 'SpriteCollab/sprite/0125',
            'magmar': 'SpriteCollab/sprite/0126',
            'pinsir': 'SpriteCollab/sprite/0127',
            'tauros': 'SpriteCollab/sprite/0128',
            'magikarp': 'SpriteCollab/sprite/0129',
            'gyarados': 'SpriteCollab/sprite/0130',
            'lapas': 'SpriteCollab/sprite/0131',
            'ditto': 'SpriteCollab/sprite/0132',
            'eevee': 'SpriteCollab/sprite/0133',
            'vaporeon': 'SpriteCollab/sprite/0134',
            'jolteon': 'SpriteCollab/sprite/0135',
            'flareon': 'SpriteCollab/sprite/0136',
            'porygon': 'SpriteCollab/sprite/0137',
            'omanyte': 'SpriteCollab/sprite/0138',
            'omastar': 'SpriteCollab/sprite/0139',
            'kabuto': 'SpriteCollab/sprite/0140',
            'kabutops': 'SpriteCollab/sprite/0141',
            'aerodactyl': 'SpriteCollab/sprite/0142',
            'snorlax': 'SpriteCollab/sprite/0143',
            'articuno': 'SpriteCollab/sprite/0144',
            'zapdos': 'SpriteCollab/sprite/0145',
            'moltres': 'SpriteCollab/sprite/0146',
            'dratini': 'SpriteCollab/sprite/0147',
            'dragonair': 'SpriteCollab/sprite/0148',
            'dragonite': 'SpriteCollab/sprite/0149',
            'mewtwo': 'SpriteCollab/sprite/0150',
            'mew': 'SpriteCollab/sprite/0151',
            // Cyndaquil (Gen 2) já existe em data/pokemon/Cyndaquil
            'cyndaquil': 'data/pokemon/Cyndaquil'
        };
    }

    // Retorna a pasta can\u00f4nica de sprites para um Pok\u00e9mon (por exemplo 0001 para bulbasaur).
    // Usado pelo carregador de folhas de sprite/sombra de entidades.js.
    obterCaminho(nomePokemon) {
        const chave = String(nomePokemon).toLowerCase();
        return this.pastas[chave] || data/pokemon/ + String(nomePokemon);
    }

    carregar(nomePokemon) {
        const chave = String(nomePokemon).toLowerCase();
        const pasta = this.pastas[chave] || `data/pokemon/${nomePokemon}`;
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
