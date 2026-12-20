"""Rebuild the brand kit; requires fonttools, pymupdf and pillow (tooling only).

Run from any directory. No application files or dependencies are modified.
"""
from pathlib import Path
from functools import lru_cache
import json
import html
import hashlib
import xml.etree.ElementTree as ET
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.svgPathPen import SVGPathPen
import pymupdf as fitz
from PIL import Image, ImageOps, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
INDIGO, DEEP, TINT = '#4F46E5', '#3730A3', '#EEF2FF'
INK, MUTED, LINE, PAPER = '#0F172A', '#64748B', '#E2E8F0', '#F8FAFC'
CYAN, VIOLET, WHITE = '#06B6D4', '#7C3AED', '#FFFFFF'
# Two modules, one master. The diagonal seam is part of the silhouette.
LEFT = 'M8 0H24V24H40L24 40V64H8Q0 64 0 56V8Q0 0 8 0Z'
RIGHT = 'M40 0H56Q64 0 64 8V56Q64 64 56 64H40V40H28L44 24H40Z'
TEXT_BOUNDS = []

def write(path, content):
    p = ROOT / path
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(content, encoding='utf-8')
    return p

def jsonfile(path, value):
    write(path, json.dumps(value, ensure_ascii=False, indent=2) + '\n')

@lru_cache(maxsize=8)
def font(family='brand', weight=700):
    p = ROOT / 'fonts' / ('PlusJakartaSans.ttf' if family == 'brand' else 'Inter.ttf')
    f = TTFont(p)
    axes = {'wght': weight}
    if family == 'ui':
        axes['opsz'] = 14
    return instantiateVariableFont(f, axes, inplace=True)

@lru_cache(maxsize=400)
def glyph(family, weight, char):
    f = font(family, weight)
    name = f.getBestCmap().get(ord(char))
    if not name:
        raise ValueError(f'Missing glyph {char!r} in {family}')
    pen = SVGPathPen(f.getGlyphSet())
    f.getGlyphSet()[name].draw(pen)
    return pen.getCommands(), f['hmtx'][name][0], f['head'].unitsPerEm

def text_width(value, size, family='brand', weight=700, spacing=0):
    return sum(glyph(family, weight, c)[1] / glyph(family, weight, c)[2] * size + spacing for c in value) - (spacing if value else 0)

def text(value, x, y, size=24, color=INK, family='brand', weight=700, spacing=0):
    out, cursor = [], x
    for c in value:
        d, advance, upm = glyph(family, weight, c)
        scale = size / upm
        if d:
            out.append(f'<path transform="translate({cursor:.3f} {y}) scale({scale:.7f} {-scale:.7f})" d="{d}"/>')
        cursor += advance * scale + spacing
    TEXT_BOUNDS.append((value, x, y-size*1.1, cursor, y+size*.3))
    return f'<g fill="{color}" aria-label="{html.escape(value, quote=True)}">' + ''.join(out) + '</g>'

def para(value, x, y, width, size=21, color=MUTED, family='ui', weight=400, line=1.55):
    lines, current = [], ''
    for word in value.split():
        candidate = (current + ' ' + word).strip()
        if current and text_width(candidate, size, family, weight) > width:
            lines.append(current)
            current = word
        else:
            current = candidate
    if current:
        lines.append(current)
    return ''.join(text(s, x, y+i*size*line, size, color, family, weight) for i, s in enumerate(lines))

def rect(x,y,w,h,fill,rx=0,stroke='none'):
    return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{rx}" fill="{fill}" stroke="{stroke}"/>'

def mark(x=0,y=0,size=64,color=INDIGO,second=None):
    return f'<g transform="translate({x} {y}) scale({size/64})"><path fill="{color}" d="{LEFT}"/><path fill="{second or color}" d="{RIGHT}"/></g>'

def lockup(x,y,height=64,color=INK,brand=INDIGO,stacked=False):
    if stacked:
        return mark(x+118,y,height,brand) + text('HackathonHub',x,y+height+45,34,color)
    return mark(x,y,height,brand) + text('HackathonHub',x+height*1.3,y+height*.77,height*.57,color)

def svg(w,h,body,title='HackathonHub',bg=None):
    for value,x,top,right,bottom in TEXT_BOUNDS:
        if x < 0 or right > w-8 or top < 0 or bottom > h:
            raise ValueError(f'Text outside {w}x{h} canvas: {value!r}, bounds={x,top,right,bottom}')
    TEXT_BOUNDS.clear()
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}" role="img" aria-labelledby="title"><title id="title">{html.escape(title)}</title>' + (rect(0,0,w,h,bg) if bg else '') + body + '</svg>'

def save_svg(path,w,h,body,title='HackathonHub',bg=None,png=True):
    source=svg(w,h,body,title,bg)
    p=write(path,source)
    if png:
        with fitz.open(stream=source.encode(),filetype='svg') as doc:
            doc[0].get_pixmap(alpha=bg is None).save(p.with_suffix('.png'))
    return source

def svg_pdf(source):
    with fitz.open(stream=source.encode(),filetype='svg') as d:
        return d.convert_to_pdf()

def pdf_from_sources(path,sources):
    doc=fitz.open()
    for source in sources:
        with fitz.open(stream=svg_pdf(source),filetype='pdf') as part:
            doc.insert_pdf(part)
    doc.set_metadata({'title':'HackathonHub Brand Identity','author':'HackathonHub','subject':'MODULAR HUB / Connect. Build. Achieve.'})
    doc.save(ROOT/path,garbage=4,deflate=True)
    doc.close()

def visual(w,h,dark=False):
    """Text-free system: a right-side hub with connected, cropped modules."""
    bg=INK if dark else PAPER
    grid='#25304A' if dark else LINE
    out=[]
    # Keep left 52% calm. All graphic activity is deliberately on the right.
    for x in range(int(w*.54), w, max(32,int(w/24))):
        out.append(f'<path d="M{x} 0V{h}" stroke="{grid}" stroke-width="1"/>')
    for y in range(0,h,max(32,int(w/24))):
        out.append(f'<path d="M{w*.54} {y}H{w}" stroke="{grid}" stroke-width="1"/>')
    size=min(w*.31,h*.55)
    x,y=w*.64,h*.23
    out.append(f'<path d="M{w*.55} {h*.73}H{x+size*.25}V{y+size*.5}H{w}" fill="none" stroke="{CYAN}" stroke-width="{max(2,w/500)}"/>')
    out.append(mark(x,y,size,INDIGO,VIOLET))
    out.append(mark(x-size*.30,y-size*.38,size*.28,DEEP if dark else '#C7D2FE'))
    out.append(mark(x+size*.78,min(y+size*1.12,h-size*.35-16),size*.35,DEEP if dark else '#C7D2FE'))
    for nx,ny in [(w*.55,h*.73),(x+size*.25,h*.73),(w*.965,y+size*.5)]:
        out.append(rect(nx-5,ny-5,10,10,CYAN,2))
    return rect(0,0,w,h,bg)+''.join(out)

def campaign(w,h,title_lines,eyebrow='HACKATHONHUB / MODULAR HUB',dark=False,portrait=False):
    fg=WHITE if dark else INK
    secondary='#CBD5E1' if dark else '#334155'
    if portrait:
        out=rect(0,0,w,h,INK if dark else PAPER)
        out+=lockup(w*.08,h*.06,52,fg,WHITE if dark else INDIGO)
        for i,line in enumerate(title_lines):
            out+=text(line,w*.08,h*.23+i*w*.085,w*.075,fg)
        out+=text('Connect. Build. Achieve.',w*.08,h*.47,w*.029,secondary,'ui',500)
        out+=mark(w*.33,h*.56,w*.48,INDIGO,VIOLET)
        out+=f'<path d="M0 {h*.77}H{w*.26}V{h*.67}H{w*.33}" fill="none" stroke="{CYAN}" stroke-width="3"/>'
        out+=text('DISCOVER / TEAM UP / MAKE PROGRESS',w*.08,h*.94,w*.019,secondary,'ui',500)
        return out
    out=visual(w,h,dark)
    out+=lockup(w*.055,h*.085,h*.075,fg,WHITE if dark else INDIGO)
    out+=text(eyebrow,w*.055,h*.33,h*.018,secondary,'ui',500,1.3)
    for i,line in enumerate(title_lines):
        out+=text(line,w*.055,h*.47+i*h*.115,h*.095,fg)
    out+=text('Connect. Build. Achieve.',w*.055,h*.86,h*.032,secondary,'ui',500)
    return out

def icon_set():
    # Reuse path geometry from the existing inline navigation icons.
    nav=(ROOT.parent/'frontend/src/components/Navbar.jsx').read_text(encoding='utf-8')
    import re
    geometry={}
    for name in ['hackathons','saved','teams','tasks','schedule','admin']:
        match=re.search(r"case '"+name+r"':\s*return <svg \{\.\.\.props\}>(.*?)</svg>",nav,re.S)
        if not match:
            raise ValueError('Existing icon not found: '+name)
        geometry[name]=match.group(1)
    # Existing profile/account control and native settings motifs, same stroke spec.
    geometry['profile']='<circle cx="12" cy="8" r="4"/><path d="M4 22v-2a8 8 0 0 1 16 0v2"/>'
    geometry['settings']='<path d="M4 6h16M4 12h16M4 18h16"/><circle cx="9" cy="6" r="2"/><circle cx="15" cy="12" r="2"/><circle cx="9" cy="18" r="2"/>'
    out=''
    for i,(name,paths) in enumerate(geometry.items()):
        node=f'<g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">{paths}</g>'
        save_svg(f'icons/product/{name}.svg',24,24,node,name,png=False)
    for i,(name,paths) in enumerate(geometry.items()):
        node=f'<g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">{paths}</g>'
        x=48+(i%4)*220;y=50+(i//4)*160
        out+=f'<g transform="translate({x} {y}) scale(2)" color="{INDIGO}">{node}</g>'
        out+=text(name,x,y+85,18,INK,'ui',500)
    save_svg('icons/iconography.svg',960,360,out,'Product iconography',WHITE)

def make_logos():
    variants=[('logo-primary',INK,INDIGO),('logo-dark',WHITE,'#A5B4FC'),('logo-light',DEEP,INDIGO),('logo-monochrome-black','#000000','#000000'),('logo-monochrome-white',WHITE,WHITE)]
    for name,fg,brand in variants:
        save_svg(f'logo/{name}.svg',480,112,lockup(24,24,64,fg,brand),name)
    save_svg('logo/logo-stacked.svg',360,200,lockup(30,20,80,stacked=True),'Stacked logo')
    save_svg('logo/brand-mark.svg',96,96,mark(16,16),'Brand mark')
    save_svg('logo/brand-mark-white.svg',96,96,mark(16,16,64,WHITE),'White brand mark')
    save_svg('logo/wordmark.svg',400,80,text('HackathonHub',20,54,46,INK),'Wordmark')
    save_svg('logo/wordmark-white.svg',400,80,text('HackathonHub',20,54,46,WHITE),'White wordmark')
    for name,bg in [('app-icon',INDIGO),('avatar-brand-mark',INK),('square-brand-icon',WHITE)]:
        body=rect(0,0,512,512,bg,104)+mark(96,96,320,INDIGO if bg==WHITE else WHITE)
        save_svg(f'icons/{name}.svg',512,512,body,name,png=False)
    # App exports are opaque edge-to-edge; OS applies its own masks.
    for size in [16,32,48,180,192,512]:
        source=svg(size,size,mark(size*.1875,size*.1875,size*.625,WHITE),f'HackathonHub {size}',INDIGO)
        name={16:'favicon-16',32:'favicon-32',48:'favicon-48',180:'apple-touch-icon',192:'app-icon-192',512:'app-icon-512'}[size]
        with fitz.open(stream=source.encode(),filetype='svg') as d:
            d[0].get_pixmap(alpha=False).save(ROOT/'icons'/f'{name}.png')
    save_svg('icons/favicon.svg',32,32,rect(0,0,32,32,INDIGO,6)+mark(6,6,20,WHITE),'Favicon',png=False)
    for name in ['avatar-brand-mark','square-brand-icon']:
        with fitz.open(ROOT/'icons'/f'{name}.svg') as d:
            d[0].get_pixmap(alpha=True).save(ROOT/'icons'/f'{name}.png')

def make_visuals():
    for dark in [False,True]:
        suffix='dark' if dark else 'light'
        for name,w,h in [('hero',1600,900),('portrait',1080,1350),('square',1080,1080),('abstract-background',1600,900)]:
            # Portrait and square use a centered modular field, no text.
            body=visual(w,h,dark) if name in ['hero','abstract-background'] else rect(0,0,w,h,INK if dark else PAPER)+mark(w*.22,h*.25,w*.56,INDIGO,VIOLET)+f'<path d="M0 {h*.77}H{w*.3}V{h*.6}" fill="none" stroke="{CYAN}" stroke-width="3"/>'
            if name=='abstract-background':
                body+=mark(w*.1,h*.62,h*.18,DEEP if dark else '#C7D2FE')
            save_svg(f'key-visual/{name}-{suffix}.svg',w,h,body,f'{name} / {suffix}')
    for name in ['modular-blocks','connected-nodes','geometric-pattern','brand-pattern','progress-motif','geometric-frame']:
        body=''
        if name=='modular-blocks':
            body=mark(64,64,192,INDIGO,VIOLET)+mark(352,160,128,INDIGO)
        elif name=='connected-nodes':
            body='<path d="M64 220H220V90H500V220" stroke="currentColor" stroke-width="4" fill="none"/>'
            body+=''.join(rect(x-12,y-12,24,24,'currentColor',5) for x,y in [(64,220),(220,90),(500,220)])
        elif name=='geometric-pattern':
            body=''.join(f'<path d="M{x} 0V320M0 {x/2}H640" stroke="currentColor" stroke-opacity=".18"/>' for x in range(0,641,40))
        elif name=='brand-pattern':
            body=''.join(mark(x,y,72,'currentColor') for x in range(24,569,112) for y in range(24,249,112))
        elif name=='progress-motif':
            body=''.join(rect(64+i*96,220-i*44,64,48+i*44,'currentColor',8) for i in range(5))
        else:
            body='<path d="M24 100V24H100M540 24H616V100M616 220V296H540M100 296H24V220" fill="none" stroke="currentColor" stroke-width="8"/>'
        save_svg(f'graphic-elements/{name}.svg',640,320,body.replace('currentColor',INDIGO),name)
        whitebody=body.replace('currentColor',WHITE).replace(INDIGO,WHITE).replace(VIOLET,WHITE)
        save_svg(f'graphic-elements/{name}-white.svg',640,320,whitebody,name+' / white')

def make_applications():
    specs=[('website-banner',1600,900,['Find your people.','Build your next.'],False,False),('github-readme-banner',1600,500,['A hub for builders.'],False,False),('github-social-preview',1280,640,['Connect. Build.','Achieve.'],True,False),('project-branding-header',1600,360,['HackathonHub'],False,False),('presentation-cover',1600,900,['Ideas connect.','Teams build.'],True,False),('presentation-section-divider',1600,900,['From discovery','to teamwork.'],False,False),('presentation-closing',1600,900,['Let’s build','what’s next.'],True,False),('promotional-banner',1600,600,['Make your next move.'],False,False),('report-cover',1240,1754,['HackathonHub','Project report'],False,True),('promotional-poster',1080,1350,['Find a challenge.','Form a team.','Build together.'],True,True),('social-template',1080,1080,['Connect.','Build. Achieve.'],False,True)]
    for name,w,h,lines,dark,portrait in specs:
        save_svg(f'applications/{name}.svg',w,h,campaign(w,h,lines,dark=dark,portrait=portrait),name)
    # Content slide is an actual neutral layout, without invented project results.
    body=lockup(80,60,48)+text('The participant journey',80,210,64)
    for i,(a,b) in enumerate([('Discover','Explore hackathons.'),('Collaborate','Create and manage teams.'),('Make progress','Organize tasks and deadlines.')]):
        x=80+i*500
        body+=rect(x,320,460,380,PAPER,16)+text(f'0{i+1}',x+32,390,20,INDIGO,'ui',500)+text(a,x+32,480,40)+para(b,x+32,535,390)
    body+=text('HackathonHub / Connect. Build. Achieve.',80,830,20,MUTED,'ui',400)
    save_svg('applications/presentation-content.svg',1600,900,body,'Content slide',WHITE)
    # Website placements are visual specimens, not new product screens.
    body=rect(0,0,1200,820,PAPER)+rect(32,32,296,756,WHITE,16)
    body+=lockup(54,68,40)+text('SIDEBAR SPECIMEN',54,155,14,MUTED,'ui',500)
    for i,label in enumerate(['Khám phá','Đã lưu','Đội thi','Công việc','Lịch']):
        body+=rect(52,185+i*58,256,46,TINT if i==0 else WHITE,8)+text(label,76,215+i*58,18,DEEP if i==0 else '#334155','ui',500)
    body+=rect(360,32,808,380,INK,16)+mark(988,80,100,WHITE)+text('AUTHENTICATION BRANDING',400,92,15,'#CBD5E1','ui',500)+text('Connect.',400,180,52,WHITE)+text('Build. Achieve.',400,245,52,WHITE)
    body+=text('A shared place for your next challenge.',400,335,20,'#CBD5E1','ui',400)
    body+=rect(360,444,390,344,WHITE,16)+mark(390,478,40)+text('Collapsed rail / 40px',390,566,18,INK,'ui',500)+mark(390,610,32)+text('Loading / static fallback',390,685,18,INK,'ui',500)
    body+=rect(782,444,386,344,WHITE,16)+mark(928,490,80,'#C7D2FE')+text('No saved hackathons yet',806,630,23)+para('Discover a challenge to start your journey.',806,680,320,18)
    save_svg('applications/website-placements.svg',1200,820,body,'Website brand placement specimens')
    body=lockup(60,45,40)+rect(60,115,1080,2,LINE)+text('HackathonHub',60,240,48)+text('SECTION / PROJECT OVERVIEW',60,300,16,MUTED,'ui',500)+rect(60,620,1080,2,LINE)+text('HackathonHub / Project report',60,670,18,MUTED,'ui',400)+text('01',1090,670,18,MUTED,'ui',500)
    save_svg('applications/report-header-footer.svg',1200,720,body,'Report header footer and divider',WHITE)
    # A standalone static loading mark; animation must respect reduced motion if added later.
    save_svg('applications/loading-brand-mark.svg',96,96,mark(16,16),'Static loading mark',png=False)

def make_tokens():
    brand={'indigo':INDIGO,'deepIndigo':DEEP,'lightIndigo':TINT,'violet':VIOLET,'cyan':CYAN}
    neutral={'slate950':'#020617','slate900':INK,'slate700':'#334155','slate500':MUTED,'slate200':LINE,'slate100':'#F1F5F9','slate50':PAPER,'white':WHITE}
    semantic={'success':{'foreground':'#047857','background':'#D1FAE5'},'warning':{'foreground':'#92400E','background':'#FEF3C7'},'error':{'foreground':'#B91C1C','background':'#FEE2E2'},'information':{'foreground':'#1D4ED8','background':'#DBEAFE'}}
    scale={}
    for name,size,line,weight,fam,spacing,usage in [('display',64,1.08,700,'brand','-0.03em','Campaign headline'),('h1',48,1.15,700,'brand','-0.025em','Page hero'),('h2',36,1.2,700,'brand','-0.02em','Section title'),('h3',28,1.3,700,'brand','-0.015em','Subsection'),('h4',22,1.35,600,'brand','-0.01em','Card title'),('bodyLarge',18,1.6,400,'ui','0em','Lead paragraph'),('body',16,1.5,400,'ui','0em','Product body'),('bodySmall',14,1.5,400,'ui','0em','Supporting text'),('caption',12,1.5,400,'ui','0em','Metadata'),('label',14,1.4,600,'ui','0em','Control label')]:
        scale[name]={'fontFamily':'Plus Jakarta Sans' if fam=='brand' else 'Inter','fontWeight':weight,'fontSize':f'{size}px','lineHeight':line,'letterSpacing':spacing,'usage':usage}
    tokens={'brand':{'colors':brand,'fontFamily':{'heading':'"Plus Jakarta Sans", system-ui, sans-serif','body':'"Inter", system-ui, sans-serif'}},'semantic':{'colors':semantic,'text':{'primary':INK,'secondary':'#334155','muted':MUTED},'surface':{'canvas':PAPER,'panel':WHITE},'border':LINE,'focus':{'color':DEEP,'width':'2px','offset':'2px'}},'component':{'button':{'minHeight':'44px','radius':'8px'},'card':{'radius':'12px','padding':'24px'},'input':{'minHeight':'44px','radius':'8px'}},'neutral':neutral,'typography':scale,'spacing':{str(n):f'{n}px' for n in [0,4,8,12,16,20,24,32,40,48,64,80,96]},'radius':{'small':'8px','medium':'12px','large':'16px','pill':'9999px'},'shadow':{'small':'0 1px 3px rgb(15 23 42 / 0.08)','raised':'0 8px 24px rgb(15 23 42 / 0.12)'},'motion':{'fast':'150ms','standard':'200ms','easing':'cubic-bezier(0.2, 0, 0, 1)','reduced':'0ms'}}
    jsonfile('tokens/colors.json',{'brand':brand,'neutral':neutral,'semantic':semantic})
    jsonfile('tokens/typography.json',scale)
    jsonfile('tokens/design-tokens.json',tokens)
    # Scope variables explicitly; no :root, font-face, reset, or application override.
    props={}
    for name,v in brand.items(): props['brand-'+name]=v
    for name,v in neutral.items(): props['neutral-'+name]=v
    for name,pair in semantic.items():
        for role,v in pair.items():props[f'semantic-{name}-{role}']=v
    props.update({'font-heading':tokens['brand']['fontFamily']['heading'],'font-body':tokens['brand']['fontFamily']['body'],'border':LINE,'focus-color':DEEP,'focus-width':'2px','focus-offset':'2px','text-primary':INK,'text-secondary':'#334155','text-muted':MUTED,'surface-canvas':PAPER,'surface-panel':WHITE})
    for group in ['spacing','radius','shadow','motion']:
        for name,v in tokens[group].items(): props[f'{group}-{name}']=v
    for name,spec in scale.items():
        for key in ['fontSize','fontWeight','lineHeight','letterSpacing']:
            props[f'type-{name}-{key}']=spec[key]
    for comp,spec in tokens['component'].items():
        for key,v in spec.items(): props[f'component-{comp}-{key}']=v
    write('tokens/brand-tokens.css','/* Opt-in reference tokens. Not imported into production. */\n.hh-brand {\n'+''.join(f'  --hh-{k}: {v};\n' for k,v in props.items())+'}\n')
    write('tokens/tailwind-reference.css','/* Tailwind 4 opt-in example. Import brand-tokens.css and apply .hh-brand\n   to a preview container before using these utilities. No existing colors overridden. */\n@theme inline {\n  --color-hh-brand: var(--hh-brand-indigo);\n  --color-hh-brand-deep: var(--hh-brand-deepIndigo);\n  --color-hh-brand-tint: var(--hh-brand-lightIndigo);\n  --font-hh-heading: var(--hh-font-heading);\n  --font-hh-body: var(--hh-font-body);\n  --radius-hh-card: var(--hh-component-card-radius);\n}\n')
    return tokens

def embed(path,x,y,w,h):
    node=ET.parse(ROOT/path).getroot()
    _,_,sw,sh=map(float,node.attrib['viewBox'].split())
    scale=min(w/sw,h/sh)
    inner=''.join(ET.tostring(c,encoding='unicode') for c in node if c.tag.split('}')[-1]!='title')
    # Explicit transforms/clipping also work in SVG renderers that ignore nested x/y.
    clip='clip_'+hashlib.sha256(f'{path}:{x}:{y}'.encode()).hexdigest()[:12]
    return f'<defs><clipPath id="{clip}"><rect width="{sw}" height="{sh}"/></clipPath></defs><g transform="translate({x} {y}) scale({scale})" clip-path="url(#{clip})">{inner}</g>'

def label(value,x,y):
    return text(value,x,y,15,MUTED,'ui',600,1)

def palette(x,y,cell=124):
    out=''
    for i,(name,color) in enumerate([('Indigo',INDIGO),('Deep',DEEP),('Tint',TINT),('Violet',VIOLET),('Cyan',CYAN)]):
        out+=rect(x+i*cell,y,cell-12,88,color,8)
        out+=text(name,x+i*cell,y+118,16,INK,'ui',500)+text(color,x+i*cell,y+144,13,MUTED,'ui',400)
    return out

def make_board():
    body=lockup(64,48,44)+text('BRAND IDENTITY / 01',1220,80,17,MUTED,'ui',500)
    body+=rect(64,144,1472,470,INK,20)
    body+=text('A hub for',104,276,76,WHITE)+text('what’s next.',104,364,76,WHITE)
    body+=text('Connect. Build. Achieve.',108,444,27,'#CBD5E1','ui',500)
    body+=text('MODULAR HUB / HACKATHONHUB',108,552,16,'#CBD5E1','ui',500,1.4)
    body+=mark(1080,216,280,INDIGO,VIOLET)+f'<path d="M900 500H1020V356H1080" fill="none" stroke="{CYAN}" stroke-width="3"/>'
    for x in [64,816]: body+=rect(x,646,720,338,WHITE,16)
    body+=label('01 / ONE MARK. MANY CONTEXTS.',96,690)
    body+=lockup(98,732,56)+rect(96,828,200,104,INK,10)+mark(163,852,56,WHITE)
    body+=rect(312,828,200,104,TINT,10)+mark(379,852,56,INDIGO)+rect(528,828,224,104,WHITE,10,LINE)+mark(612,852,56,'#000000')
    body+=label('02 / INDIGO AT THE CORE',848,690)+palette(848,722)
    body+=text('70% neutral / 20% indigo / 10% accents',848,939,17,MUTED,'ui',400)
    for x in [64,816]:body+=rect(x,1016,720,344,WHITE,16)
    body+=label('03 / CLEAR VOICE. STRONG TYPE.',96,1060)
    body+=text('Build together.',96,1143,55)+text('Plus Jakarta Sans / Brand headings',96,1187,18,MUTED,'ui',400)
    body+=text('Khám phá. Kết nối. Cùng xây dựng.',96,1247,27,INK,'ui',400)+text('Inter / Product UI & body / Vietnamese ready',96,1300,18,MUTED,'ui',400)
    body+=label('04 / A FLEXIBLE VISUAL FIELD',848,1060)+embed('key-visual/hero-light.svg',848,1090,624,230)
    for x in [64,816]:body+=rect(x,1392,720,320,WHITE,16)
    body+=label('05 / A SHARED GEOMETRIC LANGUAGE',96,1436)+embed('graphic-elements/modular-blocks.svg',96,1476,300,160)+embed('graphic-elements/connected-nodes.svg',400,1476,320,160)
    body+=text('Blocks / connections / grids / progress',96,1670,18,MUTED,'ui',400)
    body+=label('06 / FAMILIAR PRODUCT ICONS',848,1436)+embed('icons/iconography.svg',848,1476,624,220)
    body+=rect(64,1744,1472,478,WHITE,16)+label('07 / BUILT TO SHOW UP EVERYWHERE',96,1788)
    body+=embed('applications/github-social-preview.svg',96,1820,624,312)
    body+=embed('applications/presentation-cover.svg',752,1820,432,243)
    body+=embed('applications/promotional-poster.svg',1220,1820,216,270)
    body+=text('GitHub / presentation / social / academic report',96,2176,20,MUTED,'ui',400)
    body+=text('HackathonHub / Complete Brand Identity System',64,2290,20,INK,'ui',500)+text('Connect. Build. Achieve.',1210,2290,18,MUTED,'ui',400)
    source=save_svg('showcase/brand-identity-board.svg',1600,2350,body,'HackathonHub brand identity board',PAPER)
    pdf_from_sources('showcase/brand-identity-board.pdf',[source])

def guideline_page(number,title,summary,art,note=''):
    body=lockup(64,44,36)+text(f'BRAND GUIDELINES / {number:02}',890,73,15,MUTED,'ui',500)
    body+=text(title,64,166,50)+para(summary,64,221,1072,21)
    body+=art
    if note:body+=para(note,64,778,1072,17,MUTED)
    body+=rect(64,836,1072,1,LINE)+text('HACKATHONHUB / MODULAR HUB',64,868,13,MUTED,'ui',500,1)+text(f'{number:02} / 14',1070,868,13,MUTED,'ui',500)
    return svg(1200,900,body,title,WHITE)

def make_guidelines():
    sources=[svg(1200,900,campaign(1200,900,['Brand','Guidelines'],dark=True)+text('MODULAR HUB / IDENTITY SYSTEM / 2026',66,840,15,'#CBD5E1','ui',500),'Brand Guidelines',INK)]
    art=''
    for i,(a,b) in enumerate([('Connect','People, opportunities and ideas meet in one shared hub.'),('Build','Teams turn discovery into organized, collaborative work.'),('Achieve','Progress comes from clear tasks, deadlines and shared effort.')]):
        x=64+i*368
        art+=rect(x,340,336,350,PAPER,12)+mark(x+24,368,56)+text(a,x+24,491,34)+para(b,x+24,541,285,21)
    sources.append(guideline_page(2,'Brand strategy','A collaborative platform connecting hackathon participants, teams, opportunities and workflows. For students, developers, designers and team leaders.',art,'Voice: innovative, collaborative, ambitious, reliable and developer-friendly. Be direct, useful and encouraging.'))
    art=rect(64,330,1072,380,PAPER,16)
    art+=f'<g transform="translate(144 398) scale(3)"><path fill="{INDIGO}" d="{LEFT}"/></g>'
    art+=text('+',410,510,70,MUTED)+f'<g transform="translate(510 398) scale(3)"><path fill="{VIOLET}" d="{RIGHT}"/></g>'
    art+=text('=',760,510,70,MUTED)+mark(894,398,192)
    art+=text('Individual modules',128,664,21,INK,'ui',500)+text('Shared direction',855,664,21,INK,'ui',500)
    sources.append(guideline_page(3,'Creative concept / MODULAR HUB','Two interlocking modules form an H. The diagonal seam signals a connection between independent contributors. One master geometry scales into a wider visual system.',art,'Structured grids, purposeful connections and generous negative space. No gradients, generic rockets, circuit decoration or unrelated illustration styles.'))
    art=''
    variants=[('Primary','logo/logo-primary.svg',PAPER),('Reverse','logo/logo-dark.svg',INK),('Stacked','logo/logo-stacked.svg',PAPER),('Monochrome','logo/logo-monochrome-black.svg',PAPER),('Mark only','logo/brand-mark.svg',TINT),('Wordmark','logo/wordmark.svg',PAPER)]
    for i,(name,path,bg) in enumerate(variants):
        x=64+(i%3)*368;y=326+(i//3)*210
        art+=rect(x,y,336,184,bg,12)+embed(path,x+24,y+30,288,115)+text(name,x+16,y+166,15,WHITE if bg==INK else MUTED,'ui',500)
    sources.append(guideline_page(4,'Logo system','The primary horizontal lockup leads. The stacked version suits tall layouts. The standalone mark serves compact navigation, avatars and app icons.',art,'dark = white wordmark with light-Indigo mark; light = deep-Indigo wordmark. Use monochrome-white for one-color reverse. Logo PNGs retain transparency.'))
    art=rect(64,322,540,414,PAPER,12)
    for i in range(9):
        art+=f'<path d="M{142+i*40} 358V678M142 {358+i*40}H462" stroke="{LINE}"/>'
    art+=mark(142,358,320)+text('64 x 64 master / 8-unit grid',98,712,20,MUTED,'ui',400)
    for i,s in enumerate(['Master bars: 24 units wide','Bridge band: y = 24 to 40','Outer corner radius: 8 units','Clear space: 16 units (1/4 mark)','Lockup gap: 0.30 x mark height','Primary logo: 480 x 112 canvas','Minimum lockup width: 160px','Minimum mark: 16px (favicon only)']):
        art+=text(s,660,355+i*46,21,INK,'ui',400)
    sources.append(guideline_page(5,'Logo construction & protection','Use the supplied paths. Preserve proportions, the diagonal seam and clear space. Size every asset proportionally; SVG canvases include a protective margin.',art,'Print minima: 40mm lockup / 6mm mark. For routine UI use a 24px mark or larger. Tiny favicon recognition has a separate optical review.'))
    art=palette(64,328,210)
    art+=text('Accessible foreground / background',64,544,28)
    pairs=[(WHITE,INDIGO,'Primary action'),(WHITE,DEEP,'Hover / focus'),(INK,WHITE,'Body text'),(MUTED,WHITE,'Muted text'),(DEEP,TINT,'Active navigation')]
    for i,(fg,bg,name) in enumerate(pairs):
        x=64+i*216
        art+=rect(x,580,196,86,bg,8,LINE)+text('Aa',x+18,638,36,fg)+text(f'{contrast(fg,bg):.2f}:1',x+88,631,21,fg,'ui',500)+text(name,x,698,16,MUTED,'ui',400)
    sources.append(guideline_page(6,'Color system','Indigo is the anchor. Use roughly 70% neutrals, 20% Indigo and 10% accents. Semantic success, warning, error and information have independent roles.',art,'Cyan and Light Indigo are decorative surfaces, not small text on white. Never replace existing task, registration or calendar meanings with brand colors.'))
    art=''
    scale=json.loads((ROOT/'tokens/typography.json').read_text(encoding='utf-8'))
    for i,(name,spec) in enumerate(scale.items()):
        y=314+i*43
        art+=text(name,64,y,18,INK,'ui',600)+text(f"{spec['fontSize']} / {spec['lineHeight']} / {spec['fontWeight']}",240,y,17,MUTED,'ui',400)+text(spec['fontFamily'],490,y,18,INK,'ui',400)+text(spec['usage'],800,y,17,MUTED,'ui',400)
    art+=text('Khám phá. Kết nối. Cùng xây dựng.',64,770,27,INDIGO,'ui',400)
    sources.append(guideline_page(7,'Typography','Plus Jakarta Sans for brand headings; Inter for product UI and body. Both are supplied under SIL OFL 1.1. Existing production system fonts remain in place.',art))
    art=embed('key-visual/hero-light.svg',64,330,680,382)+embed('key-visual/portrait-dark.svg',776,330,168,210)+embed('key-visual/square-light.svg',968,330,168,168)
    art+=text('16:9 / headline area stays calm',64,748,18,MUTED,'ui',400)+text('4:5 / poster',776,583,17,MUTED,'ui',400)+text('1:1 / social',968,543,17,MUTED,'ui',400)
    sources.append(guideline_page(8,'Key visual system','Recompose the same H modules, node connections and grids across 16:9, 4:5 and 1:1. Light and dark pairs share a single visual language.',art,'Hero assets are text-free. Keep headlines in the left 50%. Cropping may affect decorative modules, never the primary logo or essential copy.'))
    art=''
    names=['modular-blocks','connected-nodes','geometric-pattern','brand-pattern','progress-motif','geometric-frame']
    for i,name in enumerate(names):
        x=64+(i%3)*368;y=320+(i//3)*210
        art+=rect(x,y,336,190,PAPER,12)+embed(f'graphic-elements/{name}.svg',x+16,y+16,304,140)+text(name,x+16,y+172,16,MUTED,'ui',400)
    sources.append(guideline_page(9,'Graphic elements','Use one dominant motif per composition. Connections follow right angles; nodes use square modules with softly rounded corners. A shared grid keeps layouts coherent.',art,'Edit SVG fill/stroke to recolor. Use currentColor only in inline copies. Keep patterns low contrast and away from reading areas; use white versions on dark surfaces.'))
    art=embed('icons/iconography.svg',64,320,1072,402)
    sources.append(guideline_page(10,'Iconography','Reuse existing navigation geometry. Standard viewBox: 24 x 24. Display: 20px or 24px. Stroke: 1.8, rounded caps and joins. Profile and settings specimens extend this same convention.',art,'Active: Deep Indigo on Light Indigo plus a visible selection cue. Inactive: Slate 700. Pair icons with labels; decorative SVGs are aria-hidden. Hit areas remain at least 44px.'))
    art=rect(64,334,516,380,PAPER,16)+text('Brand / semantic / component',88,384,24)+para('Brand: identity colors and font families. Semantic: text, surfaces, focus and feedback. Component: control height, radius and padding.',88,430,460,21)
    art+=rect(632,334,504,380,PAPER,16)+rect(664,370,168,48,INDIGO,8)+text('Khám phá',686,401,18,WHITE,'ui',600)
    art+=rect(864,370,224,48,WHITE,8,DEEP)+text('Focus: 2px / 2px',882,400,17,DEEP,'ui',500)
    for i,(name,bg,fg) in enumerate([('Success','#D1FAE5','#047857'),('Warning','#FEF3C7','#92400E'),('Error','#FEE2E2','#B91C1C'),('Information','#DBEAFE','#1D4ED8')]):
        art+=rect(664,452+i*54,420,42,bg,8)+text(name,682,480+i*54,18,fg,'ui',500)
    sources.append(guideline_page(11,'Product UI guidelines','Reference tokens are opt-in and not imported into production. Preserve current state mappings and existing control behavior. Use clear focus, real labels and text alongside feedback color.',art,'4px spacing unit; radii 8 / 12 / 16px; controls 44px minimum; transitions 150 / 200ms; reduced motion 0ms. No Tailwind configuration is overwritten.'))
    art=embed('applications/website-placements.svg',64,326,612,418)+embed('applications/presentation-cover.svg',708,326,428,241)+embed('applications/report-cover.svg',708,584,106,150)+embed('applications/promotional-poster.svg',866,584,120,150)+embed('applications/social-template.svg',1040,584,96,96)
    sources.append(guideline_page(12,'Brand applications','Ready-to-use assets cover website placement studies, GitHub headers, presentation covers and dividers, report covers and social promotion. Source SVGs accompany PNG exports.',art,'These are reusable visual templates. They contain no invented event statistics, testimonials, partners or university logo. Actual application integration is pending.'))
    art=''
    cases=[('DO / preserve the silhouette',True,False),('DO / reverse on solid dark',True,True),('DON’T / stretch the mark',False,False),('DON’T / lose contrast',False,True)]
    for i,(caption,good,other) in enumerate(cases):
        x=64+(i%2)*552;y=322+(i//2)*206
        art+=rect(x,y,520,178,INK if good and other else PAPER,12)
        if good:art+=mark(x+40,y+30,96,WHITE if other else INDIGO)
        elif other:art+=mark(x+40,y+30,96,'#C7D2FE')
        else:art+=f'<g transform="translate({x+40} {y+30}) scale(2.4 1.5)">{mark()}</g>'
        art+=text(caption,x+206,y+96,17,WHITE if good and other else INK,'ui',500)
    sources.append(guideline_page(13,'Do & don’t','Use supplied lockups and approved color variants on calm backgrounds. Keep the same geometry, spacing and wordmark. Maintain legibility before adding decoration.',art,'Do not rotate, stretch, redraw, add shadows, apply gradients or recolor each module in the logo. Two-tone modules belong only to decorative key visuals.'))
    art=rect(64,326,1072,410,PAPER,16)+mark(100,366,72)
    lines=[('logo/ + icons/','Vector master and size-specific app icons'),('key-visual/ + graphic-elements/','Recomposable campaign graphics'),('applications/ + showcase/','Export-ready uses and identity board'),('tokens/ + fonts/','Opt-in references; licensed font originals'),('README.md + quality-review.json','Usage instructions and actual checks')]
    for i,(a,b) in enumerate(lines):
        y=394+i*65
        art+=text(a,210,y,22,INK,'ui',600)+text(b,210,y+28,18,MUTED,'ui',400)
    sources.append(guideline_page(14,'Asset usage & integration','Start with the logo and favicon, then add website placements in a separate authorized frontend task. Review each screen before changing typography or enabling any token stylesheet.',art,'All text in SVG/PDF is outlined for stable appearance. Edit copy through the generator and bundled fonts. Read the Markdown edition for selectable, accessible guideline text.'))
    pdf_from_sources('brand-guidelines.pdf',sources)
    for i,source in enumerate(sources,1):
        write(f'showcase/guideline-pages/{i:02}.svg',source)
    # A visual contact sheet for all pages, rendered from the final PDF.
    doc=fitz.open(ROOT/'brand-guidelines.pdf')
    sheet=Image.new('RGB',(1200,((len(doc)+2)//3)*330),'#E2E8F0')
    for i,p in enumerate(doc):
        pix=p.get_pixmap(matrix=fitz.Matrix(.3,.3),alpha=False)
        im=Image.frombytes('RGB',[pix.width,pix.height],pix.samples)
        sheet.paste(im,((i%3)*400+20,(i//3)*330+15))
        ImageDraw.Draw(sheet).text(((i%3)*400+20,(i//3)*330+294),f'{i+1:02}',fill='#334155')
    sheet.save(ROOT/'showcase/guidelines-contact-sheet.png')
    doc.close()

def contrast(a,b):
    def lum(h):
        rgb=[int(h[i:i+2],16)/255 for i in [1,3,5]]
        v=[c/12.92 if c<=.04045 else ((c+.055)/1.055)**2.4 for c in rgb]
        return sum(c*k for c,k in zip(v,[.2126,.7152,.0722]))
    values=sorted([lum(a),lum(b)])
    return (values[1]+.05)/(values[0]+.05)

def make_editorial():
    colors=json.loads((ROOT/'tokens/colors.json').read_text(encoding='utf-8'))
    body=text('HackathonHub / Color system',48,70,36)
    for row,(group,values) in enumerate(colors.items()):
        y=140+row*230
        body+=text(group.upper(),48,y,18,MUTED,'ui',600)
        cell=136 if group=='neutral' else 210
        for i,(name,value) in enumerate(values.items()):
            fg=value['foreground'] if isinstance(value,dict) else INK
            bg=value['background'] if isinstance(value,dict) else value
            x=48+i*cell
            body+=rect(x,y+20,cell-12,90,bg,8,LINE)
            if isinstance(value,dict):body+=text('Aa',x+20,y+81,32,fg)
            body+=text(name,x,y+143,14,INK,'ui',500)+text(bg,x,y+170,13,MUTED,'ui',400)
    save_svg('tokens/color-palette.svg',1200,840,body,'Complete color palette',WHITE)
    make_board()
    make_guidelines()

def validate():
    # Write the optical review before inventorying all deliverables.
    sheet=Image.new('RGB',(800,260),'#F1F5F9')
    draw=ImageDraw.Draw(sheet)
    for i,size in enumerate([16,32,48]):
        icon=Image.open(ROOT/'icons'/f'favicon-{size}.png').convert('RGB')
        x=32+i*256
        sheet.paste(icon,(x,32))
        sheet.paste(icon.resize((128,128),Image.Resampling.NEAREST),(x,96))
        draw.text((x+64,40),f'{size}px',fill='#0F172A')
    sheet.save(ROOT/'showcase/favicon-scale-review.png')
    rows=[]
    ns={'s':'http://www.w3.org/2000/svg'}
    for p in sorted(ROOT.rglob('*.svg')):
        node=ET.parse(p).getroot()
        box=[float(n) for n in node.attrib['viewBox'].split()]
        assert len(box)==4 and box[2]>0 and box[3]>0,p
        assert not node.findall('.//s:image',ns),p
        assert not node.findall('.//s:script',ns),p
        assert not node.findall('.//s:text',ns),p
        with fitz.open(p) as doc:
            pix=doc[0].get_pixmap(matrix=fitz.Matrix(.1,.1),alpha=True)
            assert pix.width>0 and pix.height>0
        rows.append({'path':str(p.relative_to(ROOT)).replace('\\','/'),'type':'svg','dimensions':[box[2],box[3]]})
    for p in sorted(ROOT.rglob('*.png')):
        with Image.open(p) as im:
            im.verify()
        with Image.open(p) as im:
            if p.parent.name=='logo':
                assert im.mode=='RGBA' and im.getextrema()[-1][0]==0,p
            rows.append({'path':str(p.relative_to(ROOT)).replace('\\','/'),'type':'png','dimensions':list(im.size),'mode':im.mode})
    for p in [ROOT/'brand-guidelines.pdf',ROOT/'showcase/brand-identity-board.pdf']:
        with fitz.open(p) as doc:
            assert len(doc)==(14 if p.name=='brand-guidelines.pdf' else 1)
            rows.append({'path':str(p.relative_to(ROOT)).replace('\\','/'),'type':'pdf','pages':len(doc)})
    for p in (ROOT/'tokens').glob('*.json'):json.loads(p.read_text(encoding='utf-8'))
    vietnamese='Khám phá. Kết nối. Cùng xây dựng. Đội thi. Công việc. Lịch cá nhân. Hồ sơ năng lực. '+''.join(chr(i) for i in range(0x1EA0,0x1EFA))+'ĂăÂâĐđÊêÔôƠơƯư'
    for fam in ['brand','ui']:
        for c in vietnamese:glyph(fam,400,c)
    combinations=[('Primary action',WHITE,INDIGO),('Hover action',WHITE,DEEP),('Body',INK,WHITE),('Secondary','#334155',WHITE),('Muted',MUTED,WHITE),('Active nav',DEEP,TINT),('Success','#047857','#D1FAE5'),('Warning','#92400E','#FEF3C7'),('Error','#B91C1C','#FEE2E2'),('Info','#1D4ED8','#DBEAFE'),('Dark body','#CBD5E1',INK),('Focus ring',DEEP,WHITE),('Input focus border',DEEP,PAPER)]
    report=[]
    for name,fg,bg in combinations:
        ratio=contrast(fg,bg)
        assert ratio>=4.5,(name,ratio)
        report.append({'role':name,'foreground':fg,'background':bg,'ratio':round(ratio,3),'normalTextAA':ratio>=4.5})
    hashes={}
    for r in rows:
        p=ROOT/r['path']
        digest=hashlib.sha256(p.read_bytes()).hexdigest()
        assert digest not in hashes,('Duplicate asset',p,hashes.get(digest))
        hashes[digest]=r['path']
        r['bytes']=p.stat().st_size
        r['sha256']=digest
    jsonfile('asset-manifest.json',{'assets':rows})
    jsonfile('quality-review.json',{'date':'2026-12-20','status':'Automated integrity checks passed; visual review recorded in README.md','counts':{k:sum(r['type']==k for r in rows) for k in ['svg','png','pdf']},'checks':{'validSvgViewBox':True,'noEmbeddedRasterOrScript':True,'allSvgRendered':True,'pngDecode':True,'transparentLogoPng':True,'fontVietnameseGlyphCoverage':True,'jsonParse':True,'noByteIdenticalAssets':True},'contrast':report,'limits':['No production integration or frontend runtime testing','RGB screen assets; no CMYK or printer proof','Outlined SVG/PDF text; accessible text edition is brand-guidelines.md','Glyph coverage checks do not replace every browser/font shaping scenario','Original geometry created for this project; no trademark clearance performed']})
    print(json.dumps({'assets':len(rows),'contrastPairs':len(report),'integrity':'PASS'}))

def main():
    make_logos()
    make_visuals()
    icon_set()
    make_applications()
    make_tokens()
    make_editorial()
    validate()
    print('Core assets exported.')

if __name__=='__main__':
    main()
