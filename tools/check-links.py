"""Static checks on a built site: broken links and anchors, images without alt, classes missing from the CSS.
Usage: python3 tools/check-links.py dist"""
import re,os,sys,glob,json,html
from html.parser import HTMLParser
D=sys.argv[1] if len(sys.argv)>1 else 'dist'
class P(HTMLParser):
    def __init__(s):
        super().__init__(); s.ids=[]; s.links=[]; s.classes=set(); s.imgs=[]; s.errs=[]; s.uses=[]
    def handle_starttag(s,t,a):
        a=dict(a)
        if 'id' in a: s.ids.append(a['id'])
        for k in ('href','src'):
            if a.get(k): s.links.append((t,k,a[k]))
        if t=='use' and a.get('href'): s.uses.append(a['href'])
        if 'class' in a: s.classes.update(a['class'].split())
        if t=='img' and not ('alt' in a): s.errs.append('img without alt '+str(a.get('src')))
        if t=='a' and a.get('target')=='_blank' and 'noopener' not in (a.get('rel') or ''): s.errs.append('blank without noopener '+a.get('href',''))
pages={}
for f in sorted(glob.glob(D+'/*.html')):
    p=P(); p.feed(open(f, encoding='utf-8').read()); pages[os.path.basename(f)]=p
bad=0
allclasses=set()
for n,p in pages.items():
    allclasses|=p.classes
    dup={i for i in p.ids if p.ids.count(i)>1}
    if dup: print(n,'DUP IDS',dup); bad+=1
    for e in p.errs: print(n,e); bad+=1
    ids=set(p.ids)
    for u in p.uses:
        if u.startswith('#') and u[1:] not in ids: print(n,'missing symbol',u); bad+=1
    for t,k,u in p.links:
        if re.match(r'(https?:|mailto:|tel:|data:|javascript:)',u): continue
        path,_,frag=u.partition('#'); path=path.split('?')[0]
        if path=='' : target=n
        elif path=='./': target='index.html'
        elif path+'.html' in pages: target=path+'.html'
        else: target=path
        fp=os.path.join(D,target)
        if not os.path.exists(fp): print(n,'BROKEN',k,u); bad+=1; continue
        if frag and target.endswith('.html'):
            tp=pages.get(os.path.basename(target))
            if tp and frag not in tp.ids: print(n,'MISSING ANCHOR',u); bad+=1
# classes used in JS strings
js=' '.join(open(f, encoding='utf-8').read() for f in glob.glob(D+'/assets/js/*.js'))
for m in re.finditer(r'class(?:Name)?\s*=\s*\\?["\'`]([^"\'`$]+)',js): allclasses|=set(m.group(1).split())
for m in re.finditer(r"classList\.(?:add|toggle|remove)\('([\w-]+)'",js): allclasses.add(m.group(1))
css=open(D+'/assets/css/site.css', encoding='utf-8').read()
defined=set(re.findall(r'\.([a-zA-Z][\w-]*)',re.sub(r'url\([^)]*\)','',css)))
undef=sorted(c for c in allclasses if c not in defined)
print('classes used but not in CSS:',undef)
for f in glob.glob(D+'/data/*.json'): json.load(open(f, encoding='utf-8'))
print('problems:',bad)
