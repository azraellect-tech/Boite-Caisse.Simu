"""Build the offline fixture in the same script order as the game."""
from pathlib import Path
from base64 import b64encode
import re

root = Path(__file__).resolve().parents[2] / 'public'


def standalone_html():
    def inline(match):
        name = match.group(1)
        # Standalone pages have no external GLB assets or network access.
        if name in ('modeles/GLTFLoader.js', 'modeles.js'):
            return ''
        source = (root / name).read_text()
        if name == 'jeu.js':
            audio = b64encode((root / 'patron.mp3').read_bytes()).decode()
            source = source.replace("'patron.mp3'", "'data:audio/mpeg;base64," + audio + "'")
        return f'<script>{source}</script>'

    html = (root / 'index.html').read_text()
    return re.sub(r'<script src="([\w./-]+\.js)"></script>', inline, html)


def classic_calendar(page):
    """Use the original orders, prices and deadlines, even after a page reload."""
    page.add_init_script("""window.addEventListener('DOMContentLoaded',()=>{
      const option=document.querySelector('#progressive')
      if(option.checked) option.click()
    },{once:true})""")


def clock_in(page):
    """Use the physical reader on a solo testing fixture."""
    page.evaluate("""()=>{
      if(!careerMode || mayWork()) return
      Object.assign(walking.state,{x:depotPlan.left-1.10,z:depotPlan.staffZ})
      pressClock()
      badgeSwipe.step(1.81)
      if(!mayWork()) throw Error('Pointage refusé')
    }""")


def confirm_boss(page):
    """Continue to the solo report after a shift without a departure swipe."""
    assert page.evaluate("document.getElementById('boss-call').open")
    page.keyboard.press('Enter')
    assert page.evaluate("""!document.getElementById('boss-call').open && screenId==='complete' &&
        document.activeElement.id==='next-day'""")


def board_vehicle(page):
    """Driving fixtures start at receiving. The full walk is in accueil.py."""
    page.evaluate("""()=>{
      if(!staffHall.near(walking.state) || x!==yard.home().x || z!==yard.home().z)
        throw Error('Départ attendu à l’accueil avec le véhicule garé')
    }""")
    clock_in(page)
    page.evaluate("""()=>{
      const seat=passages.exit()
      if(!seat) throw Error('Accès au véhicule bloqué')
      Object.assign(walking.state,seat)
      walking.toggle()
      for(let i=0;i<180 && walking.active;i++) walking.step(physicsStep)
      if(walking.active || wide!==driverView) throw Error('Échec de la montée en cabine')
      x=inlets[0].x+4;z=0;heading=Math.PI
      update()
      saveCareer()
    }""")
