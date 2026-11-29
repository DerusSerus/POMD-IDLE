// Teste headless do asset do ground da Area Luminosa e do contrato de desenho.
// Uso: node tools/test_area_ground_headless.cjs
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');

let total = 0;
let falhas = 0;
function check(condicao, mensagem) {
    total++;
    if (!condicao) {
        falhas++;
        console.log('FALHOU: ' + mensagem);
    }
}

const asset = path.join(ROOT, 'assets', 'grounds', 'luminous_spring.png');
check(fs.existsSync(asset), 'o PNG do Luminous Spring existe em assets/grounds');

if (fs.existsSync(asset)) {
    const dados = fs.readFileSync(asset);
    check(dados.slice(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
        'o asset e um PNG valido');
    const largura = dados.readUInt32BE(16);
    const altura = dados.readUInt32BE(20);
    check(largura === 600 && altura === 600, 'o ground do prototipo tem 600x600 px');
}

const codigo = fs.readFileSync(path.join(ROOT, 'src', 'ui', 'cidadeModo.js'), 'utf8');
check(codigo.includes('assets/grounds/luminous_spring.png'),
    'cidadeModo carrega o PNG do Luminous Spring');
check(codigo.includes('VEU_AREA_ALPHA = 0.45'), 'o veu da area usa opacidade 0.45');
check(codigo.includes('VEU_AREA_COR'), 'a cor do veu e uma constante nomeada');
check(/drawImage\s*\(\s*fundoGround\s*,\s*sx\s*,\s*sy\s*,\s*sw\s*,\s*sh\s*,/.test(codigo),
    'o ground e desenhado com recorte de origem (9 argumentos)');
check(codigo.includes('fundoGround.onload'), 'o carregamento do ground redesenha a cena');

console.log('TOTAL ' + total + ' OK ' + (total - falhas) + ' FALHOU ' + falhas);
if (falhas) process.exit(1);
