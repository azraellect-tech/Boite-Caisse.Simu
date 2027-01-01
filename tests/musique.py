"""Lecture des quatre MP3, raccords audio, fondus et options persistantes."""
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright
from standalone import clock_in

root = Path(__file__).resolve().parents[1] / 'public'
url = 'http://quai.test/'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    p = browser.new_page()
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.route(url+'**', lambda r: r.fulfill(path=root / (r.request.url[len(url):] or 'index.html')))
    p.add_init_script("""window.requestAnimationFrame=()=>0
      localStorage.setItem('quai07.effects','0')
      window.tracks=[]
      window.AudioContext=class extends AudioContext {
        constructor() {super();window.audio=this}
        createGain() {
          const gain=super.createGain()
          if(!window.master) window.master=gain
          else tracks.at(-1).gain=gain.gain
          return gain
        }
        createBufferSource() {
          const source=super.createBufferSource()
          tracks.push({source})
          return source
        }
      }""")
    p.goto(url)
    ev = p.evaluate

    def click(button):
        p.locator('#'+button).dispatch_event('click')
        assert not errors, errors

    def wait(expr):
        p.wait_for_function(expr,polling=40,timeout=15000)

    def verify_loop(name):
        # Render the closing bars, wrap, then two more seconds in the same
        # Web Audio engine. Check both channels across the exact loop boundary.
        result = ev("""async name=>{
          const {source}=tracks.find(t=>Math.abs(t.source.loopEnd-t.source.loopStart-musicLoops[name].period)<.001)
          if(!source.loop) throw Error('Boucle désactivée')
          const rate=source.buffer.sampleRate
          const ctx=new OfflineAudioContext(2,rate*5,rate)
          const node=ctx.createBufferSource()
          node.buffer=source.buffer
          node.loop=true
          node.loopStart=source.loopStart
          node.loopEnd=source.loopEnd
          node.connect(ctx.destination)
          node.start(0,node.loopEnd-3)
          const out=await ctx.startRendering()
          let min=1,peak=0,jump=0
          for(let c=0;c<2;c++) {
            const x=out.getChannelData(c), raw=source.buffer.getChannelData(c)
            const a=Math.round(node.loopStart*rate),b=rate*3
            for(let i=-1;i<1000;i++) jump=Math.max(jump,Math.abs(raw[a+i]-x[b+i]))
            for(let i=0;i<50;i++) {
              let power=0
              for(let j=Math.round(i*rate/10);j<Math.round((i+1)*rate/10);j++) {
                power+=x[j]**2
                peak=Math.max(peak,Math.abs(x[j]))
              }
              min=Math.min(min,Math.sqrt(power*10/rate))
            }
          }
          return {min,peak,jump}
        }""",name)
        print(name,result,flush=True)
        assert result['min']>.003 and result['peak']*.65<1 and result['jump']<.001

    p.keyboard.press('ArrowDown')
    wait('tracks.length===1 && tracks[0].gain.value>.99')
    verify_loop('menu')
    click('options')
    assert ev('tracks.length===1')
    ev("document.querySelector('#music-volume').focus()")
    p.keyboard.press('ArrowRight')
    assert ev("document.querySelector('#music-volume').value==='46'")
    click('music-muted')
    wait('master.gain.value<.001')
    p.reload()
    p.keyboard.press('ArrowDown')
    click('options')
    assert ev("""document.querySelector('#music-volume').value==='46' &&
      document.querySelector('#music-muted').checked && master.gain.value===0""")
    click('music-muted')
    wait('tracks.length===1 && tracks[0].gain.value>.99 && Math.abs(master.gain.value-.299)<.001')
    p.keyboard.press('Escape')
    click('career')
    click('begin')
    wait('tracks.length===2 && tracks[1].gain.value>.2')
    assert ev('tracks[0].gain.value>.1 && Math.abs(tracks[0].gain.value**2+tracks[1].gain.value**2-1)<.01')
    verify_loop('jeu')
    clock_in(p)
    p.keyboard.press('Tab')
    p.keyboard.press('Escape')
    p.keyboard.press('Escape')
    wait('tracks.length===3 && tracks[2].gain.value>.99')
    verify_loop('pause')
    click('pause-manual')
    assert ev('menu.open && tracks.length===3')
    p.keyboard.press('Escape')
    click('pause-options')
    click('music-muted')
    wait('master.gain.value<.001')
    assert ev('menu.open && tracks.length===3')
    click('music-muted')
    wait('Math.abs(master.gain.value-.299)<.001')
    p.keyboard.press('Escape')
    assert ev('menu.open && pauseSettings.hidden')
    p.wait_for_timeout(250)
    click('resume')
    wait('tracks.length===4 && tracks[3].gain.value>.999')
    assert ev('tracks[3].source.buffer===tracks[1].source.buffer && tracks[2].gain.value<.001')
    ev('advanceClock(closing)')
    wait('tracks.length===5 && tracks[4].gain.value>.1')
    assert ev("screenId==='complete' && tracks[3].gain.value>.1")
    verify_loop('bilan')
    # Retour rapide pendant le fondu, sans créer une autre piste de jeu.
    click('next-day')
    wait('tracks[3].gain.value>.999 && tracks[4].gain.value<.001')
    assert ev('tracks.length===5 && shift.day===2')
    p.keyboard.press('Escape')
    wait('tracks.length===6 && tracks[5].gain.value>.1')
    click('quit')
    wait('tracks.length===7 && tracks[6].gain.value>.1')
    assert ev('tracks[5].gain.value>.01')
    assert not errors, errors
    print('Boucles, fondus, pause, tablette, bilan, retour rapide, volume et sourdine OK')
    browser.close()
