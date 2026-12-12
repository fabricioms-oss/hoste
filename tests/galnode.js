// galeria de poses (node + playwright): node tests/galnode.js TAG [x y z]
const { chromium } = require('playwright');
(async () => {
  const [tag='gal', X='6.5', Y='249', Z='48'] = process.argv.slice(2);
  const b = await chromium.launch({ args: ['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1000, height: 1100 } }); const logs = [];
  pg.on('pageerror', e => logs.push('PAGEERROR ' + e)); pg.on('console', m => { if (m.type() === 'error') logs.push('CONSOLE ' + m.text()); });
  await pg.goto('http://localhost:8765/index.html'); await pg.waitForTimeout(600);
  await pg.selectOption('#size', '10000'); await pg.click('#goDeploy'); await pg.waitForTimeout(2500);
  await pg.evaluate("document.querySelector('#helpX').click()"); await pg.evaluate("document.querySelector('#start').click()"); await pg.waitForTimeout(800);
  await pg.evaluate(`window.__hoste.post({t:"gallery", x:0, y:240, team:${+(process.env.TEAM||0)}})`); await pg.waitForTimeout(700);
  await pg.evaluate(`(()=>{const c=window.__hoste.cam;c.x=${X};c.y=${Y};c.z=${Z}})()`); await pg.waitForTimeout(400);
  await pg.screenshot({ path: `out/${tag}.png` }); console.log(logs.slice(0, 5).join('\n'), 'erros', logs.length); await b.close();
})();
