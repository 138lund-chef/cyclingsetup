"""Additional SEO invariants for the enhanced website."""
from pathlib import Path
from lxml import html
import json
from collections import Counter
D=Path(__file__).resolve().parents[1]/"dist"
origin="https://cyclingsetup.com"
pages=list(D.rglob("*.html"));titles=Counter();descriptions=Counter()
for file in pages:
    doc=html.document_fromstring(file.read_bytes(),parser=html.HTMLParser(encoding="utf-8"))
    title=doc.xpath("//title/text()");desc=doc.xpath('//meta[@name="description"]/@content')
    assert len(title)==1 and title[0].strip(),file
    assert len(desc)==1 and desc[0].strip(),file
    titles[title[0]]+=1;descriptions[desc[0]]+=1
    canon=doc.xpath('//link[@rel="canonical"]/@href')[0]
    assert doc.xpath('//meta[@property="og:url"]/@content')==[canon],file
    structured=doc.xpath('//script[@type="application/ld+json"]/text()')
    assert len(structured)==1,file
    data=json.loads(structured[0]);assert data["@context"]=="https://schema.org",file
    assert any(item.get("url")==canon for item in data["@graph"]),file
    assert not any("aggregateRating" in item for item in data["@graph"]),file
    if doc.xpath('//*[@id="tool-panel" and @data-initial-tool]'):
        app=next(i for i in data["@graph"] if i["@type"]=="WebApplication")
        assert app["offers"]["price"]=="0" and app["inLanguage"]==doc.get("lang"),file
        assert doc.xpath('//*[contains(@class,"breadcrumb")]/a'),file
    for new in ["my-cycling-setup","climbing-calculator","tyre-pressure-calculator","bike-upgrade-finder","smart-trainer-finder"]:
        if doc.xpath('//*[@id="tool-panel"]'):assert doc.xpath(f'//aside//a[contains(@href,"/{new}")]'),file
assert all(v==1 for v in titles.values()),[t for t,v in titles.items() if v>1]
assert all(v==1 for v in descriptions.values()),[t for t,v in descriptions.items() if v>1]
print(f"{len(pages)} pages: unique titles/descriptions, consistent OG URLs, valid JSON-LD and tool navigation.")
