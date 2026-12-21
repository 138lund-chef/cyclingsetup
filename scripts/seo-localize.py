from pathlib import Path
from lxml import html, etree
from urllib.parse import urljoin, urlsplit, urlunsplit
import re, copy
D=Path(__file__).resolve().parents[1]/'dist'
ORIGIN='https://cyclingsetup.com'
LANGS=('en','de','es','da')
raw=(D/'locale-copy.mjs').read_text().split('`',1)[1].rsplit('`',1)[0]
rows=[line.split('¦') for line in raw.splitlines() if '¦' in line]
translations={r[0]:r[1:] for r in rows if len(r)==4}

def route(p):
    s='/'+str(p.relative_to(D)).removesuffix('.html')
    return '/' if s=='/index' else s

def localized(path,lang): return path if lang=='en' else '/'+lang+path

def tr(s,lang):
    if not s or lang=='en': return s
    key=s.strip()
    v=translations.get(key)
    return s.replace(key,v[LANGS.index(lang)-1],1) if key and v and v[LANGS.index(lang)-1] else s

files=sorted([*D.glob('*.html'),*D.glob('guides/*.html')])
routes={route(p) for p in files}
for p in files:
    path=route(p); source=html.document_fromstring(p.read_text())
    for lang in LANGS:
        tree=copy.deepcopy(source); tree.set('lang',lang); head=tree.find('head')
        for el in head.xpath('link[@rel="alternate"][@hreflang]'): el.getparent().remove(el)
        canonical=head.xpath('link[@rel="canonical"]')[0]; canonical.set('href',ORIGIN+localized(path,lang))
        for choice in (*LANGS,'x-default'):
            etree.SubElement(head,'link',rel='alternate',hreflang=choice,href=ORIGIN+localized(path,'en' if choice=='x-default' else choice))
        for el in tree.iter():
            if not isinstance(el.tag,str): continue
            if el.tag not in ('script','style','option'):
                el.text=tr(el.text,lang)
            if el.tag!='script': el.tail=tr(el.tail,lang)
            for attr in ('aria-label','alt'):
                if attr in el.attrib: el.set(attr,tr(el.get(attr),lang))
            if el.tag=='meta' and el.get('name')=='description': el.set('content',tr(el.get('content'),lang))
            if el.tag=='option':
                if el.get('value')==lang: el.set('selected','selected')
                else: el.attrib.pop('selected',None)
            for attr in ('href','src'):
                if attr not in el.attrib or el.tag=='link' and el.get('rel') in ('canonical','alternate'): continue
                v=el.get(attr)
                if v.startswith(('#','data:','mailto:','tel:')): continue
                addr=urlsplit(urljoin(ORIGIN+path,v))
                if addr.netloc!='cyclingsetup.com': continue
                dest=addr.path.removesuffix('.html'); dest='/' if dest=='/index' else dest
                if dest in routes: dest=localized(dest,lang)
                else: dest=addr.path
                el.set(attr,urlunsplit(('','',dest,addr.query,addr.fragment)))
        # Explicit crawlable language navigation supplements the selector.
        footer=tree.xpath('//footer')[0]
        for old in footer.xpath('nav[@class="language-links"]'):old.getparent().remove(old)
        nav=etree.SubElement(footer,'nav',{'class':'language-links','aria-label':tr('Language',lang)})
        for choice,label in zip(LANGS,('English','Deutsch','Español','Dansk')):
            a=etree.SubElement(nav,'a',href=localized(path,choice),hreflang=choice,lang=choice)
            if choice==lang:a.set('aria-current','page')
            a.text=label
        for el in head.xpath('meta[starts-with(@property,"og:")]'): el.getparent().remove(el)
        for name, value in [('og:type','article' if path.startswith('/guides/') else 'website'),('og:title',head.find('title').text),('og:description',head.xpath('meta[@name="description"]')[0].get('content')),('og:url',canonical.get('href')),('og:image',ORIGIN+'/road-cycling-hero.webp'),('og:site_name','Cycling Setup')]:
            etree.SubElement(head,'meta',property=name,content=value)
        target=p if lang=='en' else D/lang/p.relative_to(D)
        target.parent.mkdir(parents=True,exist_ok=True)
        target.write_bytes(html.tostring(tree,encoding='utf-8',doctype='<!doctype html>',method='html'))
root=etree.Element('{http://www.sitemaps.org/schemas/sitemap/0.9}urlset',nsmap={None:'http://www.sitemaps.org/schemas/sitemap/0.9'})
for path in sorted(routes):
    for lang in LANGS:
        item=etree.SubElement(root,'url'); etree.SubElement(item,'loc').text=ORIGIN+localized(path,lang)
(D/'sitemap.xml').write_bytes(etree.tostring(root,encoding='utf-8',xml_declaration=True,pretty_print=True))
print(f'{len(routes)} base pages, {len(routes)*len(LANGS)} localized URLs')
