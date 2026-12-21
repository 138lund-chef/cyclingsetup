"""Generate crawlable pages for the three tools previously available only as fragments."""
from pathlib import Path
from lxml import html, etree
import copy
D=Path(__file__).resolve().parents[1]/'dist'
ORIGIN='https://cyclingsetup.com'
LANGS=('en','de','es','da')
PAGES={
'cycling-training-plan-builder':('plan',[
('Cycling Training Plan Builder','Create a free 4-, 6- or 8-week cycling training plan based on FTP, weekly time and your goal. Export your workouts to CSV.','How the cycling training plan works','Choose a goal (FTP, endurance or a specific effort duration), enter your current FTP and select how many hours and rides you have each week. The builder provides a week-by-week schedule with power targets and easier recovery weeks.','How to adjust the plan','Use the schedule as a starting point if you already ride regularly. Move sessions to fit your week, keep an easy or rest day after intervals and repeat a week if recovery is insufficient. Download the plan as a CSV for your training log.'),
('Radtrainingsplan erstellen','Erstelle einen kostenlosen Radtrainingsplan über 4, 6 oder 8 Wochen anhand von FTP, Trainingszeit und Ziel. Exportiere ihn als CSV.','So funktioniert der Radtrainingsplan','Wähle ein Ziel (FTP, Ausdauer oder eine bestimmte Belastungsdauer), gib deine FTP ein und lege Wochenstunden und Trainingstage fest. Der Plan enthält Leistungsziele und leichtere Erholungswochen.','So passt du den Plan an','Nutze den Plan als Ausgangspunkt, wenn du bereits regelmäßig Rad fährst. Verschiebe Einheiten passend zu deiner Woche, plane nach Intervallen einen lockeren Tag oder Ruhetag ein und wiederhole eine Woche bei unzureichender Erholung. Exportiere den Plan als CSV.'),
('Creador de planes de entrenamiento ciclista','Crea gratis un plan de ciclismo de 4, 6 u 8 semanas según tu FTP, tiempo disponible y objetivo. Exporta el plan a CSV.','Cómo funciona el plan de ciclismo','Elige un objetivo (FTP, resistencia o una duración de esfuerzo), introduce tu FTP y selecciona las horas y sesiones semanales. El plan incluye objetivos de potencia y semanas más suaves de recuperación.','Cómo adaptar el plan','Usa el plan como punto de partida si ya entrenas con regularidad. Cambia las sesiones según tu horario, reserva un día suave o de descanso después de los intervalos y repite una semana si no te has recuperado. Exporta el plan a CSV.'),
('Cykeltræningsplan: byg din egen plan','Lav en gratis cykeltræningsplan på 4, 6 eller 8 uger ud fra FTP, træningstid og mål. Eksportér planen som CSV.','Sådan fungerer træningsplanen','Vælg et mål (FTP, udholdenhed eller en bestemt intervalvarighed), indtast din FTP og vælg ugentlige timer og træningsdage. Planen indeholder wattmål og lettere restitutionsuger.','Sådan tilpasser du planen','Brug planen som udgangspunkt, hvis du allerede træner regelmæssigt. Flyt pas efter din uge, behold en rolig dag eller hviledag efter intervaller, og gentag en uge, hvis du ikke er restitueret. Hent planen som CSV.')]),
'sram-cassette-compatibility-checker':('cassette',[
('SRAM Rival Cassette Compatibility Checker','Check SRAM Rival XG-1250 cassette compatibility with your freehub, derailleur, axle and supported smart trainer.','What the compatibility checker covers','Select a rear wheel or supported direct-drive trainer, freehub, cassette size and derailleur. The checker identifies whether the selected setup matches the supported SRAM Rival XG-1250 configurations.','What to check before buying','Compare your exact component model numbers with the manufacturer specifications linked in the result. A matching number of gears alone does not establish freehub or derailleur compatibility.'),
('SRAM Rival Kassetten-Kompatibilität prüfen','Prüfe, ob die SRAM Rival XG-1250 Kassette zu deinem Freilauf, Schaltwerk, deiner Achse und einem unterstützten Smart-Trainer passt.','Was das Tool prüft','Wähle ein Hinterrad oder einen unterstützten Direktantriebstrainer, Freilauf, Kassettengröße und Schaltwerk. Das Tool prüft die unterstützten SRAM Rival XG-1250 Konfigurationen.','Vor dem Kauf prüfen','Vergleiche die genauen Modellnummern mit den Herstellerangaben im Ergebnis. Die gleiche Gangzahl allein garantiert keine Kompatibilität von Freilauf und Schaltwerk.'),
('Comprobador de compatibilidad de cassette SRAM Rival','Comprueba si el cassette SRAM Rival XG-1250 es compatible con tu núcleo, cambio, eje y rodillo compatible.','Qué comprueba la herramienta','Selecciona una rueda trasera o rodillo de transmisión directa compatible, núcleo, tamaño de cassette y cambio. La herramienta comprueba las configuraciones compatibles de SRAM Rival XG-1250.','Qué revisar antes de comprar','Compara los números de modelo exactos con las especificaciones del fabricante enlazadas en el resultado. El mismo número de velocidades no garantiza por sí solo la compatibilidad del núcleo y cambio.'),
('SRAM Rival kassette: kompatibilitetstjek','Tjek om SRAM Rival XG-1250 kassetten passer til dit kassettehus, bagskifter, aksel og understøttede hometrainer.','Hvad værktøjet tjekker','Vælg et baghjul eller en understøttet direct-drive hometrainer, kassettehus, kassettestørrelse og bagskifter. Værktøjet kontrollerer de understøttede SRAM Rival XG-1250 opsætninger.','Tjek dette før køb','Sammenlign de præcise modelnumre med producentens specifikationer i resultatet. Samme antal gear er ikke alene nok til at sikre kompatibilitet med kassettehus og bagskifter.')]),
'smart-trainer-comparison':('trainers',[
('Smart Trainer Comparison Tool','Compare supported indoor smart trainers by power specifications, axle adapters, included cassette and SRAM XDR setup.','Compare the complete setup','Select two supported direct-drive trainers to compare their listed specifications side by side, including adapters, cassette and freehub options.','Check the total setup cost','A trainer may need a separate cassette, freehub or adapter for your bike. Check the manufacturer links and the exact product bundle before comparing prices.'),
('Smart-Trainer Vergleich','Vergleiche unterstützte Smart-Trainer anhand ihrer Leistungsdaten, Achsadapter, mitgelieferten Kassette und SRAM XDR Optionen.','Die komplette Ausstattung vergleichen','Wähle zwei unterstützte Direktantriebstrainer und vergleiche ihre Angaben zu Leistung, Adaptern, Kassette und Freilauf nebeneinander.','Gesamtkosten prüfen','Je nach Rad kann ein zusätzlicher Freilauf, eine Kassette oder ein Adapter nötig sein. Prüfe die Herstellerlinks und den genauen Lieferumfang, bevor du Preise vergleichst.'),
('Comparador de rodillos inteligentes','Compara rodillos inteligentes compatibles por potencia, adaptadores de eje, cassette incluido y opciones SRAM XDR.','Compara la configuración completa','Selecciona dos rodillos de transmisión directa compatibles y compara sus especificaciones, adaptadores, cassette y opciones de núcleo.','Comprueba el coste total','Puede que necesites un cassette, núcleo o adaptador adicional para tu bicicleta. Revisa los enlaces del fabricante y el contenido exacto del paquete antes de comparar precios.'),
('Sammenlign hometrainere','Sammenlign understøttede hometrainere på watt, akseladaptere, medfølgende kassette og SRAM XDR muligheder.','Sammenlign hele opsætningen','Vælg to understøttede direct-drive hometrainere, og sammenlign deres angivne specifikationer, adaptere, kassette og kassettehus side om side.','Tjek den samlede pris','Din cykel kan kræve en ekstra kassette, et kassettehus eller en adapter. Kontrollér producentens links og den konkrete pakkes indhold, før du sammenligner priser.')])
}
def prefix(lang):return '' if lang=='en' else '/'+lang
def path(lang,slug):return prefix(lang)+'/'+slug
def save(p,t):p.write_bytes(html.tostring(t,encoding='utf-8',doctype='<!doctype html>',method='html'))
def read(p):return html.document_fromstring(p.read_bytes(),parser=html.HTMLParser(encoding='utf-8'))
def rewrite_nav(t,lang):
 for a in t.xpath('//a[@data-tool]'):
  for slug,(tool,_) in PAGES.items():
   if a.get('data-tool')==tool:a.set('href',path(lang,slug))
for i,lang in enumerate(LANGS):
 folder=D if lang=='en' else D/lang
 base=read(folder/'ftp-calculator.html')
 for slug,(tool,texts) in PAGES.items():
  title,desc,h1,p1,h2,p2=texts[i]
  t=copy.deepcopy(base);head=t.find('head');url=ORIGIN+path(lang,slug)
  head.find('title').text=title+' | Cycling Setup'
  head.xpath('meta[@name="description"]')[0].set('content',desc)
  head.xpath('link[@rel="canonical"]')[0].set('href',url)
  for a in head.xpath('link[@hreflang]'):
   a.set('href',ORIGIN+path('en' if a.get('hreflang')=='x-default' else a.get('hreflang'),slug))
  for k,v in [('title',title+' | Cycling Setup'),('description',desc),('url',url)]:
   head.xpath(f'meta[@property="og:{k}"]')[0].set('content',v)
  t.xpath('//h1')[0].text=title
  t.xpath('//*[@id="tool-panel"]')[0].set('data-initial-tool',tool)
  for a in t.xpath('//footer//a[@hreflang]'):a.set('href',path(a.get('hreflang'),slug))
  rewrite_nav(t,lang)
  section=t.xpath('//section[contains(@class,"guide-content")]')[0]
  for child in list(section):section.remove(child)
  for tag,val in [('h2',h1),('p',p1),('h2',h2),('p',p2)]:etree.SubElement(section,tag).text=val
  linkslug={'plan':'guides/improve-5-minute-cycling-power','cassette':'guides/sram-rival-xg-1250','trainers':'guides/kickr-core-2-vs-suito-t'}[tool]
  label=['Related guide','Passender Ratgeber','Guía relacionada','Relateret guide'][i]
  etree.SubElement(etree.SubElement(section,'p'),'a',href=path(lang,linkslug)).text=label
  save(folder/(slug+'.html'),t)
 for filename in ['tools.html','ftp-calculator.html','watts-per-kilogram-calculator.html','cycling-training-zone-calculator.html']:
  file=folder/filename;t=read(file);rewrite_nav(t,lang);save(file,t)
 home=folder/'index.html';t=read(home);grid=t.xpath('//div[contains(@class,"home-grid")]')[0]
 for slug,(_,texts) in PAGES.items():
  title,desc,*_=texts[i]
  if grid.xpath('.//a[@href=$url]',url=path(lang,slug)):continue
  card=etree.SubElement(grid,'article',{'class':'guide-card'})
  etree.SubElement(etree.SubElement(card,'h2'),'a',href=path(lang,slug)).text=title
  etree.SubElement(card,'p').text=desc
 save(home,t)
 # Direct contextual backlinks from equipment/training articles to their matching tools
 for slug,(tool,texts) in PAGES.items():
  related={'plan':'improve-5-minute-cycling-power','cassette':'sram-rival-xg-1250','trainers':'kickr-core-2-vs-suito-t'}[tool]
  file=folder/'guides'/(related+'.html');t=read(file);article=t.xpath('//article')[0]
  if not article.xpath('.//a[@href=$url]',url=path(lang,slug)):
   etree.SubElement(etree.SubElement(article,'p'),'a',href=path(lang,slug)).text=texts[i][0]
  save(file,t)
ns='http://www.sitemaps.org/schemas/sitemap/0.9';sitemap=D/'sitemap.xml';tree=etree.parse(str(sitemap));root=tree.getroot();existing={x.text for x in root.findall(f'.//{{{ns}}}loc')}
for lang in LANGS:
 for slug in PAGES:
  url=ORIGIN+path(lang,slug)
  if url not in existing:etree.SubElement(etree.SubElement(root,f'{{{ns}}}url'),f'{{{ns}}}loc').text=url
sitemap.write_bytes(etree.tostring(tree,xml_declaration=True,encoding='UTF-8',pretty_print=True))
