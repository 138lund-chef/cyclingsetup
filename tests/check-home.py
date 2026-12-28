"""Verify the compact, localized homepage and its local video assets."""
from pathlib import Path
from lxml import html
d=Path(__file__).resolve().parents[1]/"dist"
for lang in ("en","de","es","da"):
    page=d/("index.html" if lang=="en" else f"{lang}/index.html")
    doc=html.document_fromstring(page.read_bytes(),parser=html.HTMLParser(encoding="utf-8"))
    assert doc.get("lang")==lang
    video=doc.xpath("//video[@id='hero-video']")[0]
    assert all(attr in video.attrib for attr in ("muted","loop","playsinline"))
    assert video.get("src") is None and video.get("preload")=="none"
    for attr in ("poster","data-src"):
        assert (d/video.get(attr).lstrip("/")).is_file()
    button=doc.xpath("//button[@aria-controls='hero-video']")[0]
    assert button.get("data-play") and button.get("data-pause") and "hidden" in button.attrib
    assert len(doc.xpath("//form[@id='quick-ftp']"))==1
    assert len(doc.xpath("//div[@class='home-link-list']/a"))==4
    assert doc.xpath("//output[@id='quick-ftp-result']")
    assert len(doc.xpath("//div[@class='hero-actions']/a"))==1
    assert doc.xpath("//footer//a[contains(@href,'pexels.com/video/')]")
assert (d/"road-cycling-hero.mp4").stat().st_size<750_000
print("Four localized home pages: compact navigation, local video, accessible motion toggle and credit.")
