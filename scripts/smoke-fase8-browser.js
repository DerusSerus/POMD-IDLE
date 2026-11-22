// Smoke Fase 8 (navegador) - requer Playwright instalado no ambiente.
// Uso: node scripts/smoke-fase8-browser.js
// Valida carga do jogo, APIs chave e telemetria de cobertura.
const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
  await page.goto('http://localhost:8766/jogo.html', { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.waitForTimeout(6000);
  const report = await page.evaluate(() => {
    const cov = window.battleEventDispatcher && window.battleEventDispatcher.relatorioCobertura ? window.battleEventDispatcher.relatorioCobertura() : null;
    return {
      hasBattleDispatcher: !!window.battleEventDispatcher,
      hasSkillSchema: !!window.skillSchema,
      hasSkillLogic: !!window.SkillLogic || !!window.skillLogicEngine,
      hasEffectManager: !!window.effectManager,
      hasAiChoices: !!window.AIChoiceEngine,
      cobertura: cov
    };
  });
  await browser.close();
  const fatal = errors.filter(e => !/\.ogg|favicon/i.test(e));
  console.log(JSON.stringify({ ok: fatal.length === 0, fatalErrors: fatal, report }, null, 2));
  if (fatal.length) process.exit(1);
})().catch(e => { console.error(e); process.exit(1); });
