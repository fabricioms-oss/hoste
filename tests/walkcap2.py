import asyncio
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
        await pg.evaluate("window.__hoste.post({t:'gallery', x:0, y:240, tread:true})"); await pg.wait_for_timeout(500)
        # segue o homem de armas andando (2ª fila, 1º): x=0, y=244, vy=-1.3 (ciclo de 6 s)
        await pg.evaluate("(()=>{const c=window.__hoste.cam;c.x=0;c.y=244;c.z=240})()")
        for k in range(12):
            await pg.wait_for_timeout(70)
            await pg.screenshot(path=f'out/wk_{k}.png', clip={'x':350,'y':230,'width':300,'height':300})
        for l in logs[:8]: print(l)
        print('errors', len(logs))
        await b.close()
asyncio.run(main())
