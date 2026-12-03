import re
A='/home/claude/ext/wg/packages/workout-guide/assets'
def ill(slug, frame=3, cls=''):
    s=open(f'{A}/{slug}/frame-{frame}.svg').read()
    s=s.replace('fill="#fff"','fill="currentColor"').replace('fill="#FFF"','fill="currentColor"')
    s=re.sub(r'width="512" height="512"','',s,1)
    return s.replace('<svg ',f'<svg class="ill {cls}" ',1)
dia1=[("Supino reto","bench-press","Peito",3),("Supino inclinado","incline-bench-press","Peito",3),("Fly","dumbbell-fly","Peito",3),
      ("Tríceps corda","rope-tricep-pushdown","Tríceps",3),("Tríceps francês","dumbbell-overhead-tricep-extension","Tríceps",3),("Tríceps testa","skull-crusher","Tríceps",3)]
def row(n,s,g,f): return f'<div class="ex"><span class="thumb">{ill(s,f)}</span><div class="exb"><div class="t">{n}</div><div class="m">{g} · 3 x 10 a 12</div></div><span class="info">i</span></div>'
modelos=f'''
<div class="seg"><b>Treinar</b><b class="on">Modelos</b><b>Histórico</b></div>
<div class="sub">Seus treinos</div>
<div class="card open"><div class="ch"><div><div class="ct">Dia 1 · Peito e tríceps</div><div class="cm">Peito, tríceps · 6 exercícios</div></div><span class="chev">⌃</span></div>
{''.join(row(*x) for x in dia1)}
<div class="acts"><button class="ghost">Editar</button><button class="pri">Treinar</button></div></div>
<div class="card"><div class="ch"><div><div class="ct">Dia 2 · Costas e bíceps</div><div class="cm">Costas, bíceps · 6 exercícios</div></div><span class="chev">⌄</span></div></div>
<div class="card"><div class="ch"><div><div class="ct">Dia 3 · Perna completo</div><div class="cm">Pernas · 6 exercícios</div></div><span class="chev">⌄</span></div></div>
<div class="sub">Modelos prontos</div>
<div class="card"><div class="ch"><div><div class="ct">ABC clássico</div><div class="cm">3 dias · 18 exercícios</div></div><button class="pri sm">Usar este</button></div></div>
'''
detalhe=f'''
<div class="sheet"><div class="grab"></div>
<div class="big">{ill("bench-press",3)}</div>
<div class="dt">Supino reto</div><div class="dm"><span class="chip">Peito</span><span class="chip">Barra e banco reto</span></div>
<ol class="tips"><li>Pés firmes no chão e escápulas encaixadas no banco.</li><li>Desça a barra controlando até tocar a linha do peito.</li><li>Empurre para cima sem travar os cotovelos.</li></ol>
<button class="pri full">Fechar</button></div>
'''
def phone(title, body, dark=False):
    return f'<div class="phone {"dark" if dark else ""}"><div class="top">{title}</div>{body}</div>'
css='''
body{margin:0;padding:20px;background:#d9dad5;font-family:Inter,Arial,sans-serif;display:flex;gap:22px;align-items:flex-start}
.phone{--bg:#F6F6F3;--surface:#FFFFFF;--surface2:#EFEFEB;--line:#E4E4DF;--ink:#1B1C1A;--soft:#6A6C66;--accent:#2F6B4F;--accent-ink:#fff;
 width:375px;min-height:780px;background:var(--bg);color:var(--ink);border-radius:28px;padding:14px 16px;box-sizing:border-box;box-shadow:0 4px 20px rgba(0,0,0,.15)}
.phone.dark{--bg:#111312;--surface:#191B1A;--surface2:#222523;--line:#2A2D2B;--ink:#ECECE8;--soft:#A3A69F;--accent:#6BAE88;--accent-ink:#0D1A13}
.top{font-weight:700;font-size:20px;margin:6px 2px 14px}
.seg{display:flex;background:var(--surface2);border-radius:10px;padding:3px;margin-bottom:14px}.seg b{flex:1;text-align:center;font-size:13px;font-weight:500;padding:7px;color:var(--soft)}.seg b.on{background:var(--surface);color:var(--ink);border-radius:8px;font-weight:600}
.sub{font-size:12px;font-weight:600;color:var(--soft);text-transform:uppercase;letter-spacing:.04em;margin:14px 2px 8px}
.card{background:var(--surface);border:1px solid var(--line);border-radius:14px;padding:12px 14px;margin-bottom:10px}
.ch{display:flex;justify-content:space-between;align-items:center;gap:8px}.ct{font-weight:600;font-size:15px}.cm{font-size:12.5px;color:var(--soft);margin-top:2px}.chev{color:var(--soft);font-size:15px}
.ex{display:flex;align-items:center;gap:10px;padding:7px 0;border-top:1px solid var(--line)}.card.open .ex:first-of-type{margin-top:10px}
.thumb{width:46px;height:46px;border-radius:10px;background:var(--surface2);display:flex;align-items:center;justify-content:center;flex:none}.thumb .ill{width:42px;height:42px;color:var(--ink)}
.exb{flex:1}.t{font-size:14px;font-weight:500}.m{font-size:12px;color:var(--soft)}
.info{width:22px;height:22px;border-radius:50%;border:1.5px solid var(--soft);color:var(--soft);font-size:12px;font-weight:700;display:flex;align-items:center;justify-content:center;font-family:Georgia,serif;font-style:italic}
.acts{display:flex;gap:8px;margin-top:10px}button{font:inherit;border:0;border-radius:10px;padding:9px 14px;font-size:14px;font-weight:600}
.pri{background:var(--accent);color:var(--accent-ink);flex:1}.ghost{background:var(--surface2);color:var(--ink);flex:1}.pri.sm{flex:none;padding:7px 12px;font-size:13px}.full{width:100%;margin-top:14px}
.sheet{background:var(--surface);border-radius:20px;padding:10px 18px 18px;border:1px solid var(--line)}.grab{width:40px;height:4px;border-radius:3px;background:var(--line);margin:0 auto 8px}
.big{background:var(--surface2);border-radius:16px;display:flex;justify-content:center}.big .ill{width:300px;height:300px;color:var(--ink)}
.dt{font-size:19px;font-weight:700;margin:14px 0 6px}.dm{display:flex;gap:6px}.chip{font-size:12px;background:var(--surface2);padding:4px 9px;border-radius:20px;color:var(--soft)}
.tips{padding-left:20px;margin:14px 0 0;font-size:14px;line-height:1.45}.tips li{margin-bottom:6px}
'''
html=f'<!doctype html><meta charset=utf-8><style>{css}</style>{phone("Treino",modelos)}{phone("Treino",detalhe)}{phone("Treino",modelos,True)}'
open('/home/claude/ext/mock.html','w').write(html)
