import re,sys
from playwright.sync_api import sync_playwright
A='/home/claude/ext/wg/packages/workout-guide/assets'
P={
 ('bench-press',1):[[(190,206),(230,200),(268,196),(278,214),(262,232),(232,240),(200,232)]],
 ('wide-grip-lat-pulldown',2):[[(168,240),(196,248),(206,276),(204,306),(190,300),(174,268)],[(258,240),(230,248),(222,276),(222,306),(238,300),(254,268)]],
 ('leg-press',1):[[(205,276),(217,254),(240,226),(272,208),(286,222),(258,254),(231,280)]],
}
def make(s,f,ink):
    svg=open(f'{A}/{s}/frame-{f}.svg').read().replace('fill="#fff"',f'fill="{ink}"')
    polys=''.join('<polygon points="%s" fill="#D64541" fill-opacity=".72" stroke="#D64541" stroke-opacity=".72" stroke-width="7" stroke-linejoin="round"/>'%' '.join(f'{x},{y}' for x,y in p) for p in P[(s,f)])
    svg=re.sub(r'(<svg[^>]*>)',r'\1'+polys,svg,count=1)
    return svg.replace('width="512" height="512"','width="380" height="380"',1)
cells=''.join(f'<div style="background:#fff;margin:4px;border-radius:14px">{make(s,f,"#1B1C1A")}</div>' for s,f in P)+'<br>'+''.join(f'<div style="background:#191B1A;margin:4px;border-radius:14px">{make(s,f,"#ECECE8")}</div>' for s,f in P)
open('r.html','w').write(f'<body style="margin:0;display:flex;flex-wrap:wrap;width:1180px;background:#d9dad5;padding:6px">{cells}')
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1200,'height':800})
    pg.goto('file:///home/claude/ext/r.html'); pg.screenshot(path='Teste vermelho 3 exercicios.png',full_page=True); b.close()
