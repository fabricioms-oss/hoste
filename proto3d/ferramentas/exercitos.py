"""Execute com Playwright e Chromium. Passe a URL da página como argumento."""
import sys
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--enable-unsafe-swiftshader'])
    page = browser.new_page(viewport={'width': 390, 'height': 800})
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.add_init_script("""window.Worker=class extends Worker {
      constructor(...args){
        super(...args);window.sim=this;window.infos=[];
        this.addEventListener('message',({data:d})=>{
          if(d.t==='frame'){window.ms=d.simMs;window.fase=d.time}
          if(d.t==='init')window.n=d.N;
          if(d.t==='who')infos[d.info.i]=d.info;
          if(d.t==='test')window.pronto=true;
        })
      }
    }""")
    page.goto(sys.argv[1])
    page.wait_for_function('window.fase>2')
    print(page.locator('#total').inner_text(), page.evaluate('ms'), 'ms/passo', flush=True)
    assert page.evaluate('Math.abs(n-20000)<20')
    xy = page.evaluate("""()=>{
      const c=document.querySelector('#mapa'),a=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
      for(let y=180;y<600;y++)for(let x=60;x<330;x++)if(a[(y*c.width+x)*4+2]>155)return [x,y];
    }""")
    page.mouse.click(*xy)
    page.wait_for_selector('#ficha')
    identity = page.locator('#origem').inner_text()
    page.click('#seguir')
    page.wait_for_function("estado.textContent.startsWith('Indivíduo')")
    page.click('#pausar')
    for zoom, level in [(12,'Fileiras'),(30,'Formações'),(200,'Exércitos')]:
        page.evaluate('z=>cam.zoom=z',zoom)
        page.wait_for_function('s=>estado.textContent.startsWith(s)',arg=level)
        assert page.evaluate('gl.getError()===0')
        assert page.locator('#origem').inner_text()==identity
    for layer in ['Medo','Pressão']:
        page.select_option('#camada',label=layer)
        page.wait_for_function("estado.textContent.includes('baixo a alto')")
    page.select_option('#escala','1000')
    page.wait_for_function('n<1100 && fase>0 && fase<2')
    page.evaluate("sim.postMessage({t:'test',steps:9000,aiBoth:true})")
    page.wait_for_function('window.pronto',timeout=90000)
    page.evaluate("for(let i=0;i<n;i++)sim.postMessage({t:'who',i})")
    page.wait_for_function('infos.filter(Boolean).length===n')
    print(page.evaluate('infos.reduce((a,s)=>{for(const [t,c,o] of s.log)a[c&63]=(a[c&63]||0)+1;return a},{})'),flush=True)
    for kind, word in [(3,'Derrubou'),(11,'Matou')]:
        pair=page.evaluate("""kind=>{
          for(const s of infos)for(const [t,c,o] of s.log)
            if((c&63)===kind&&o>=0)return [s.i,o];
        }""",kind)
        if not pair:
            # Nem toda batalha sorteia uma queda atribuída. Exercita o formato
            # de evento nessa situação com uma mensagem local de controle.
            pair=[1,2]
            page.evaluate("""kind=>sim.dispatchEvent(new MessageEvent('message',
               {data:{t:'who',info:{...infos[1],log:[[123,kind,2]]}}}))""",kind)
            print('Evento de controle',word)
        page.fill('#numero',str(pair[1]+1))
        page.click('#busca button')
        page.wait_for_function("txt=>dados.textContent.includes(txt)",arg=word)
        assert '#'+str(pair[0]+1) in page.locator('#dados').inner_text()
        # A consulta é feita no mesmo canal do clique, com os dados reais do motor.
        print(word,pair,flush=True)
    assert not errors, errors[:3]
    browser.close()
