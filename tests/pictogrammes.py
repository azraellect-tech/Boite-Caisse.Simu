"""Cohérence des badges de la tablette et de l'impression sur les modèles 3D."""
from shutil import which
from playwright.sync_api import sync_playwright
from standalone import classic_calendar, root

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    page = browser.new_page(offline=True)
    url = 'http://quai.test/'
    page.route(url+'**', lambda r: r.fulfill(path=root/(r.request.url[len(url):].split('?')[0] or 'index.html')))
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.add_init_script('window.requestAnimationFrame=()=>0')
    classic_calendar(page)
    page.goto(url, timeout=120000)
    assert not errors, errors
    ev = page.evaluate
    ev("""()=>{
      window.check=(ok,label)=>{if(!ok) throw Error(label)}
      window.skus='FO PA IN IM TE EL VE TU BO FU CI VI MA PD SA BL'.split(' ')
      window.badges=(selector,expected)=>{
        const nodes=[...document.querySelectorAll(selector+' .rack')].filter(b=>b.checkVisibility())
        check(nodes.length===expected.length && nodes.length,selector+' · nombre de pictogrammes')
        nodes.forEach((b,i)=>{
          const sku=expected[i],item=products.find(p=>p.sku===sku),svg=b.querySelector('svg')
          const label=selector+' · '+sku
          check(svg?.dataset.product===sku && svg.querySelector('path') && !b.textContent.trim(),label)
          check(b.getAttribute('aria-label')===item.goods,label+' · nom accessible')
          const color=document.createElement('span').style
          color.color=item.color
          check(getComputedStyle(b).backgroundColor===color.color,label+' · couleur')
          const r=svg.getBoundingClientRect(),box=b.getBoundingClientRect()
          check(r.width>=12 && r.height>=12 && r.width<=box.width && r.height<=box.height,label+' · taille')
        })
      }
      launch(true)
      // Débloquer aussi le bloc de fonte, normalement masqué sans diesel.
      const account=statement
      try {
        statement=day=>({...account(day),cash:10000})
        for(const id of ['gerbeur','base','retract','diesel']) check(yard.action(id,'buy').ok,id)
      } finally {statement=account}
      openOrders()
    }""")
    for w,h in [(1280,720),(320,568)]:
        page.set_viewport_size({'width':w,'height':h})
        ev("""()=>{
          const tab=id=>document.getElementById('show-'+id).click()
          tab('orders')
          badges('.flow-order',dispatchList(1).map(o=>productFor(o).sku))
          document.getElementById('following-day').click()
          badges('.forecast',dispatchList(2).map(o=>productFor(o).sku))
          tab('contracts')
          badges('.contract-head',contractOffers.map(o=>o.sku))
          tab('stock')
          badges('.stock-group',skus)
          tab('shop')
          for(const [family,expected] of [['cartons',skus.slice(0,7)],['special',skus.slice(7)]]) {
            document.getElementById('shop-'+family).click()
            badges('#products .product',expected)
            check([tablet,document.querySelector('#order-content'),...productRows].every(el=>
              el.scrollWidth<=el.clientWidth+1),'Débordement '+family+' à '+innerWidth+' px')
          }
        }""")

    page.set_viewport_size({'width':1280,'height':720})
    ev("""()=>{
      document.getElementById('show-imports').click()
      for(const [i,t] of importsYard.types.entries()) {
        document.querySelector('#cour-imports [data-select="'+i+'"]').click()
        badges('#cour-imports .im-row',t.skus)
      }
      contratsCour.close()
      shift.day=5
      reservations.clear()
      openDailyOrders()
      openOrders()
      badges('#freight-offer',[freight.alternative(5).item.sku])
      const box=document.createElement('div')
      box.innerHTML=budgetPreview(200)
      const details=[...box.querySelectorAll('.budget-detail svg')].map(svg=>svg.dataset.product)
      const missing=tomorrowBudget(200).rows.filter(r=>r.missing).map(r=>r.item.sku)
      check(details.length && details.join()===missing.join(),'Budget du lendemain')
      closeOrders()
    }""")
    ev("""async()=>{
      // Comparer les pixels de chaque étiquette à ceux du SVG de la boutique.
      // Le masque ne retient que l'encre pour distinguer les motifs même à fond identique.
      const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{willReadFrequently:true})
      canvas.width=82
      canvas.height=68
      const ink=(c,x=0,y=0,w=82,h=68)=>{
        const rgba=c.getImageData(x,y,w,h).data
        let bits=''
        for(let i=0;i<rgba.length;i+=4) bits+=rgba[i]<40 && rgba[i+1]<60 && rgba[i+2]<70?'1':'0'
        return bits
      }
      const p=addPallet(),ticket=p.ticket,printed=ticket.image.getContext('2d'),masks=new Set()
      let first
      for(const sku of [...skus,'FO']) {
        const item=products.find(t=>t.sku===sku),version=ticket.version
        recycle(p)
        p.active=true
        const bill={...shipment(1,850,false),goods:item.goods,mass:item.mass || 850,code:'0041'}
        assignShipment(p,bill)
        check(ticket===p.ticket && ticket.version>version,sku+' · texture actualisée')
        const mount=p.rig?.items.tour || p.rig?.object || p.box
        const tags=mount.children.filter(m=>m.geometry===ticketShape)
        check(tags.length===(item.special?4:5) && tags.every(m=>m.material.map===ticket),sku+' · faces')
        const color=printed.getImageData(0,0,1,1).data.slice(0,3)
        check(color.join()===item.color.slice(1).match(/../g).map(s=>parseInt(s,16)).join(),sku+' · bandeau')
        const svg=document.querySelector('#qty-'+sku).closest('.product').querySelector('.rack svg').cloneNode(true)
        svg.style.color='#101c27'
        const image=new Image()
        image.src='data:image/svg+xml,'+encodeURIComponent(new XMLSerializer().serializeToString(svg))
        await image.decode()
        ctx.fillStyle=item.color
        ctx.fillRect(0,0,82,68)
        ctx.drawImage(image,8,4,60,60)
        const expected=ink(ctx),mask=ink(printed)
        // Une faible marge couvre les différences d'anticrénelage entre SVG et Canvas.
        check(mask.includes('1') && [...mask].filter((v,i)=>v!==expected[i]).length<80,sku+' · motif imprimé')
        check(ink(printed,82,0,155,68).includes('1') && ink(printed,250,0,120,68).includes('1') &&
          ink(printed,0,68,384,132).includes('1'),sku+' · destination, masse et référence')
        check(!ink(printed,0,200,384,4).includes('1'),sku+' · séparation du code-barres')
        if(!first) first=mask
        else if(sku==='FO') check(first===mask,'Retour au carton après le bloc de fonte')
        masks.add(mask)
        updateTask()
        check(task.querySelector('.rack svg')?.dataset.product===sku,sku+' · rappel de conduite')
      }
      check(masks.size===skus.length,'Les seize dessins doivent être différents')
    }""")
    assert not errors, errors
    browser.close()
    print('16 pictogrammes · tablette, budget, conteneurs, conduite et étiquettes recyclées OK')
