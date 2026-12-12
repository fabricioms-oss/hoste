// captura quadros seguidos no ponto de contato: node tests/meleecap.js TAG T [x y zoom]
const { chromium } = require('playwright');
(async () => {
  const [tag='mc', T='330', X, Y, Z='60'] = process.argv.slice(2);
  const b = await chromium.launch({ args: ['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1000, height: 760 } }); const logs = [];
  pg.on('pageerror', e => logs.push('PAGEERROR ' + e)); pg.on('console', m => { if (m.type() === 'error') logs.push('CONSOLE ' + m.text()); });
  await pg.goto('http://localhost:8765/index.html'); await pg.waitForTimeout(600);
  await pg.selectOption('#size', '10000'); await pg.selectOption('#clima', 'seco');
  await pg.click('#goDeploy'); await pg.waitForTimeout(2500);
  await pg.evaluate("document.querySelector('#helpX').click()");
  await pg.evaluate("document.querySelector('#start').click()"); await pg.waitForTimeout(800);
  if (+T > 0) await pg.evaluate(`window.__hoste.post({t:'test',steps:${+T*15},aiBoth:true})`); if (X === 'fr') await pg.waitForTimeout(+T * 15 * 25); else if (+T > 0) await pg.waitForFunction(()=>window.__hoste.units().some(u=>u.fightFrac>.2),null,{timeout:300000,polling:2000}); await pg.waitForTimeout(500);
  const us = await pg.evaluate("window.__hoste.units().map(u=>[u.id,u.team,+u.cx.toFixed(0),+u.cy.toFixed(0),+u.fightFrac.toFixed(2),u.able])");
  let tx = X, ty = Y;
  if (tx === 'fr') { const f = us.filter(u => u[1] === 1)[2]; tx = f[2]; ty = f[3]; console.log('unidade', JSON.stringify(f)); } else if (!tx) { const f = us.filter(u => u[1] === 0).sort((a, b) => (b[4]||0) - (a[4]||0))[0]; tx = f[2]; ty = f[3]; console.log('unidade', JSON.stringify(f)); }
  await pg.evaluate(`(()=>{const c=window.__hoste.cam;c.x=${tx};c.y=${ty};c.z=${Z}})()`);
  for (let k = 0; k < 4; k++) { await pg.waitForTimeout(150); await pg.screenshot({ path: `out/${tag}_${k}.png` }); }
  console.log(logs.slice(0, 5).join('\n'), 'erros', logs.length); await b.close();
})();
