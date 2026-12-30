"""Build the offline fixture in the same script order as the game."""
from pathlib import Path
import re

root = Path(__file__).resolve().parents[2] / 'public'


def standalone_html():
    def inline(match):
        name = match.group(1)
        # Standalone pages have no external GLB assets or network access.
        if name in ('modeles/GLTFLoader.js', 'modeles.js'):
            return ''
        return f'<script>{(root / name).read_text()}</script>'

    html = (root / 'index.html').read_text()
    return re.sub(r'<script src="([\w./-]+\.js)"></script>', inline, html)


def classic_calendar(page):
    """Use the original orders, prices and deadlines, even after a page reload."""
    page.add_init_script("""window.addEventListener('DOMContentLoaded',()=>{
      const option=document.querySelector('#progressive')
      if(option.checked) option.click()
    },{once:true})""")
