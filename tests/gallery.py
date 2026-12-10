import asyncio, sys
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
        pg = await b.new_page(viewport={'width':1000,'height':760}); logs=[]
        pg.on('pageerror', lambda e: logs.append(f'PAGEERROR: {e}'))
        pg.on('console', lambda m: logs.append('CONSOLE '+m.text) if m.type=='error' and 'Failed to load' not in m.text else None)
        await pg.goto('http://localhost:8765/index.html'); await pg.wait_for_timeout(600)
        await pg.select_option('#size', '10000'); await pg.select_option('#clima', 'seco')
        await pg.click('#goDeploy'); await pg.wait_for_timeout(2500)
        await pg.evaluate("document.querySelector('#helpX').click()")
        await pg.evaluate("document.querySelector('#start').click()"); await pg.wait_for_timeout(800)
        await pg.evaluate("window.__hoste.post({t:'gallery', x:0, y:240})"); await pg.wait_for_timeout(600)
        z = float(sys.argv[1]) if len(sys.argv) > 1 else 42
        rows=[('A',6.6,240.3,95),('B',7.5,244.5,70),('C',5.3,248.5,85),('D',4,253,45)]
        for name,x,y,zz in rows:
            await pg.evaluate(f"(()=>{{const c=window.__hoste.cam;c.x={x};c.y={y};c.z={zz}}})()")
            for k in range(2):
                await pg.wait_for_timeout(400)
                await pg.screenshot(path=f'out/gal_{name}{k}.png', clip={'x':0,'y':200,'width':1000,'height':360})
        for l in logs[:8]: print(l)
        print('errors', len(logs))
        await b.close()
asyncio.run(main())
