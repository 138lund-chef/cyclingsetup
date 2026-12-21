"""Check crawlable URLs, internal links and reciprocal language variants."""
from pathlib import Path
from lxml import html, etree
from urllib.parse import urlparse,urljoin,unquote
from collections import Counter
d=Path(__file__).resolve().parents[1]/'dist'
origin='https://cyclingsetup.com'
ns={'s':'http://www.sitemaps.org/schemas/sitemap/0.9'}
urls=etree.parse(str(d/'sitemap.xml')).xpath('//s:loc/text()',namespaces=ns)
errors=[]
canon={}
def resolve(url):
 p=unquote(urlparse(url).path).lstrip('/')
 if not p or p.endswith('/'):return d/p/'index.html'
 if (d/p).is_file():return d/p
 return d/(p+'.html')
for file in d.rglob('*.html'):
 t=html.document_fromstring(file.read_bytes(),parser=html.HTMLParser(encoding='utf-8'))
 cs=t.xpath('//link[@rel="canonical"]/@href')
 if len(cs)!=1: errors.append(f'{file}: canonical count {len(cs)}');continue
 c=cs[0];canon[c]=(file,t)
 if resolve(c)!=file:errors.append(f'{file}: canonical is not self {c}')
 if len(t.xpath('//h1'))!=1:errors.append(f'{file}: h1 count')
 for ref in t.xpath('//a[@href]/@href|//script[@src]/@src|//link[@href]/@href|//img[@src]/@src'):
  u=urljoin(c,ref)
  if urlparse(u).netloc=='cyclingsetup.com' and not resolve(u).is_file():errors.append(f'{file.relative_to(d)}: broken {ref}')
for c,(file,t) in canon.items():
 variants=t.xpath('//link[@rel="alternate"][@hreflang]/@href')
 if len(variants)!=5 and not (len(variants)==0 and file.parent==d/'guides' and t.get('lang')=='en'):errors.append(f'{c}: alternate count {len(variants)}')
 for v in variants:
  if v not in canon:errors.append(f'{c}: missing alternate {v}')
  elif c not in canon[v][1].xpath('//link[@rel="alternate"][@hreflang]/@href'):errors.append(f'{c}: not reciprocal {v}')
 if c not in urls:errors.append(f'{c}: missing from sitemap')
for url in urls:
 if url not in canon:errors.append(f'{url}: sitemap not canonical')
if len(set(urls))!=len(urls):errors.append('Duplicate sitemap URLs')
print(f'{len(canon)} HTML pages, {len(urls)} sitemap URLs, {len(errors)} errors')
for e in errors:print(e)
raise SystemExit(bool(errors))
