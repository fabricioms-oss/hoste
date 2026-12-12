// close-up da galeria ou da batalha: node tests/closecap.js TAG X Y Z [quadros] [espera_ms] [gallery=1] [tempo_batalha]
const { chromium } = require('playwright');
(async () => {
  const [tag='cc', X='0', Y='249', Z='150', NF='1', DT='120', GAL='1', TB='0'] = process.argv.slice(2);
  const b = await chromium.launch({ args: ['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 900, height: 700 } }); const logs = [];
  pg.on('pageerror', e => logs.push('PAGEERROR ' + e)); pg.on('console', m => { if (m.type() === 'error') logs.push('CONSOLE ' + m.text()); });
  await pg.goto('http://localhost:8765/index.html'); await pg.waitForTimeout(600);
  await pg.selectOption('#size', '10000'); await pg.click('#goDeploy'); await pg.waitForTimeout(2500);
  await pg.evaluate("document.querySelector('#helpX').click()"); await pg.evaluate("document.querySelector('#start').click()"); await pg.waitForTimeout(800);
  if (GAL === '1' || GAL === '2') { await pg.evaluate("window.__hoste.post({t:'gallery', x:0, y:240, tread:" + (GAL === '2') + "})"); await pg.waitForTimeout(700); }
  else if (+TB > 0) { await pg.evaluate(`window.__hoste.post({t:'speed', v:8})`).catch(()=>{}); await pg.waitForFunction(t => (window.__hoste.lastTime||0) >= t, +TB, { timeout: 600000 }).catch(()=>{}); }
  await pg.evaluate(`(()=>{const c=window.__hoste.cam;c.x=${X};c.y=${Y};c.z=${Z}})()`); await pg.waitForTimeout(400);
  for (let k = 0; k < +NF; k++) { await pg.screenshot({ path: `out/${tag}_${k}.png` }); await pg.waitForTimeout(+DT); }
  console.log(logs.slice(0, 5).join('\n'), 'erros', logs.length); await b.close();
})();
