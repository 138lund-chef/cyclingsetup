"""Generate localized gearing calculator and editorial/about pages; fix privacy wording."""
from pathlib import Path
from lxml import html, etree
import copy
D=Path(__file__).resolve().parents[1]/'dist'
ORIGIN='https://cyclingsetup.com'
LANGS=('en','de','es','da')
GEAR=[
('Bike Gear Ratio Calculator','Compare two bicycle gears by speed, cadence, gear ratio and distance per pedal revolution.','How to calculate gear ratio and speed','Divide chainring teeth by sprocket teeth to find the gear ratio. Multiply the ratio by wheel circumference in metres to get the distance travelled per crank revolution. Multiply that distance by cadence (rpm) and 60, then divide by 1,000 for km/h.','Example: 35 × 30 versus 35 × 36','With a 2,136 mm wheel circumference and 90 rpm, 35/30 gives about 13.5 km/h and 35/36 about 11.2 km/h. At the same road speed, the 36-tooth sprocket allows 20% higher cadence than the 30-tooth one. This can help you compare gearing for climbs without assuming a particular gradient or rider power.','Measure your wheel circumference','Mark the tyre and roll the loaded bike forward for one complete wheel revolution on level ground. Measure the distance in millimetres. Tyre size, pressure and load affect the result. The default 2,136 mm is an example, not a universal value.','Check SRAM cassette compatibility before buying'),
('Fahrrad-Übersetzungsrechner','Vergleiche zwei Fahrradgänge nach Geschwindigkeit, Trittfrequenz, Übersetzung und Entfaltung.','So berechnest du Übersetzung und Geschwindigkeit','Teile die Zähnezahl des Kettenblatts durch die Zähnezahl des Ritzels. Multipliziere die Übersetzung mit dem Radumfang in Metern, um die Strecke pro Kurbelumdrehung zu erhalten. Multipliziere diese Strecke mit der Trittfrequenz und 60 und teile durch 1.000 für km/h.','Beispiel: 35 × 30 oder 35 × 36','Bei 2.136 mm Radumfang und 90 U/min ergibt 35/30 etwa 13,5 km/h und 35/36 etwa 11,2 km/h. Bei gleicher Fahrgeschwindigkeit ermöglicht das 36er-Ritzel eine um 20 % höhere Trittfrequenz als das 30er. So lassen sich Gänge für Anstiege vergleichen, ohne eine bestimmte Steigung oder Leistung anzunehmen.','Radumfang messen','Markiere den Reifen und rolle das belastete Rad auf ebenem Boden um eine volle Radumdrehung vorwärts. Miss die Strecke in Millimetern. Reifengröße, Druck und Belastung beeinflussen den Wert. 2.136 mm ist ein Beispielwert.','SRAM Kassetten-Kompatibilität vor dem Kauf prüfen'),
('Calculadora de desarrollo de bicicleta','Compara dos marchas por velocidad, cadencia, relación de transmisión y desarrollo por vuelta de biela.','Cómo calcular la relación y la velocidad','Divide los dientes del plato entre los del piñón. Multiplica esa relación por la circunferencia de la rueda en metros para obtener el desarrollo por vuelta de biela. Multiplica esa distancia por la cadencia y por 60, y divide entre 1.000 para obtener km/h.','Ejemplo: 35 × 30 frente a 35 × 36','Con una circunferencia de 2.136 mm y 90 rpm, 35/30 da unos 13,5 km/h y 35/36 unos 11,2 km/h. A la misma velocidad, el piñón de 36 dientes permite una cadencia un 20 % superior al de 30. Así puedes comparar marchas para subidas sin asumir una pendiente ni una potencia concretas.','Mide la circunferencia de tu rueda','Marca el neumático y haz rodar la bicicleta con carga una vuelta completa sobre suelo llano. Mide la distancia en milímetros. El tamaño, la presión y la carga del neumático influyen. Los 2.136 mm son un valor de ejemplo.','Comprueba la compatibilidad SRAM antes de comprar'),
('Gearingsberegner til cykel','Sammenlign to cykelgear ud fra hastighed, kadence, gearforhold og distance pr. pedalomdrejning.','Sådan beregner du gearforhold og hastighed','Divider antallet af tænder på klingen med antallet på tandhjulet. Gang gearforholdet med hjulomkredsen i meter for at finde distancen pr. pedalomdrejning. Gang distancen med kadencen og 60, og divider med 1.000 for at få km/t.','Eksempel: 35 × 30 mod 35 × 36','Med en hjulomkreds på 2.136 mm og 90 omdr./min. giver 35/30 ca. 13,5 km/t og 35/36 ca. 11,2 km/t. Ved samme fart kan du træde med 20 % højere kadence på tandhjulet med 36 tænder end med 30. Det gør det muligt at sammenligne klatregear uden at antage en bestemt stigning eller effekt.','Mål din hjulomkreds','Sæt et mærke på dækket, og rul cyklen med belastning én hel hjulomdrejning på flad vej. Mål distancen i millimeter. Dækstørrelse, dæktryk og belastning påvirker resultatet. 2.136 mm er et eksempel, ikke en fast værdi.','Tjek SRAM-kassettekompatibilitet før køb')]
ABOUT=[
('About Cycling Setup','Free cycling calculators, practical equipment guides and their calculation methods.','Our purpose','Cycling Setup is an independent cycling resource for riders who want to understand their numbers and equipment before making a decision. The tools are free and do not require an account.','How the content is made','Calculators explain their assumptions and use transparent formulas. Equipment guides link to manufacturer specifications where available. Content is created with AI assistance; it is not presented as hands-on product testing. Model specifications can change, so confirm the exact part number and current manufacturer documentation before purchasing.','How the site is funded','The site may use advertising or affiliate links in the future. Commercial links should be clearly identified. A link or inclusion in a comparison does not imply a product has been independently tested.','Explore the cycling tools','Read the privacy policy','Your language is determined by the page address. The site does not store a separate language preference in local storage.'),
('Über Cycling Setup','Kostenlose Radrechner, praktische Ausrüstungsratgeber und ihre Berechnungsmethoden.','Unser Ziel','Cycling Setup ist eine unabhängige Ressource für Radfahrer, die ihre Leistungswerte und Ausrüstung vor einer Entscheidung besser verstehen möchten. Die Tools sind kostenlos und benötigen kein Konto.','So entstehen die Inhalte','Die Rechner erläutern ihre Annahmen und nutzen nachvollziehbare Formeln. Ausrüstungsratgeber verlinken nach Möglichkeit Herstellerangaben. Inhalte werden mit KI-Unterstützung erstellt und nicht als praktische Produkttests ausgegeben. Modellangaben können sich ändern; prüfe vor dem Kauf die genaue Teilenummer und aktuelle Herstellerdokumentation.','Finanzierung','Die Website kann künftig Werbung oder Affiliate-Links nutzen. Kommerzielle Links sollen klar gekennzeichnet sein. Ein Link oder Vergleich bedeutet nicht, dass ein Produkt unabhängig getestet wurde.','Rad-Tools entdecken','Datenschutzerklärung lesen','Die Sprache wird durch die Seitenadresse bestimmt. Die Website speichert keine separate Spracheinstellung im lokalen Browserspeicher.'),
('Acerca de Cycling Setup','Calculadoras gratuitas de ciclismo, guías prácticas de equipamiento y métodos de cálculo.','Nuestro objetivo','Cycling Setup es un recurso independiente para ciclistas que quieren comprender sus datos y equipamiento antes de decidir. Las herramientas son gratuitas y no requieren una cuenta.','Cómo se crea el contenido','Las calculadoras explican sus supuestos y utilizan fórmulas transparentes. Las guías enlazan especificaciones del fabricante cuando están disponibles. El contenido se crea con ayuda de IA y no se presenta como pruebas prácticas de productos. Verifica el número de pieza exacto y la documentación actual del fabricante antes de comprar.','Cómo se financia el sitio','El sitio podrá utilizar publicidad o enlaces de afiliación en el futuro. Los enlaces comerciales deben identificarse claramente. Un enlace o una comparación no implica que el producto se haya probado de forma independiente.','Explora las herramientas','Lee la política de privacidad','El idioma viene determinado por la dirección de la página. El sitio no guarda una preferencia de idioma separada en el almacenamiento local.'),
('Om Cycling Setup','Gratis cykelberegnere, praktiske udstyrsguider og deres beregningsmetoder.','Vores formål','Cycling Setup er en uafhængig ressource for cyklister, som gerne vil forstå deres tal og udstyr, inden de træffer en beslutning. Værktøjerne er gratis og kræver ingen konto.','Sådan bliver indholdet til','Beregnerne forklarer deres forudsætninger og anvender gennemsigtige formler. Udstyrsguider linker til producenternes specifikationer, hvor de er tilgængelige. Indholdet udarbejdes med AI-assistance og præsenteres ikke som praktiske produkttests. Specifikationer kan ændre sig, så kontrollér det præcise varenummer og producentens aktuelle dokumentation før køb.','Sådan finansieres siden','Hjemmesiden kan på sigt anvende annoncer eller affiliate-links. Kommercielle links skal markeres tydeligt. Et link eller en sammenligning er ikke ensbetydende med, at et produkt er uafhængigt testet.','Se cykelværktøjerne','Læs privatlivspolitikken','Sproget bestemmes af sidens adresse. Hjemmesiden gemmer ikke en særskilt sprogindstilling i browserens lokale lager.')]
def prefix(lang):return '' if lang=='en' else '/'+lang
def path(lang,slug):return prefix(lang)+'/'+slug
def read(p):return html.document_fromstring(p.read_bytes(),parser=html.HTMLParser(encoding='utf-8'))
def save(p,t):p.write_bytes(html.tostring(t,encoding='utf-8',doctype='<!doctype html>',method='html'))
def page_meta(t,lang,slug,title,desc):
 head=t.find('head');url=ORIGIN+path(lang,slug)
 head.find('title').text=title+' | Cycling Setup'
 head.xpath('meta[@name="description"]')[0].set('content',desc)
 head.xpath('link[@rel="canonical"]')[0].set('href',url)
 for a in head.xpath('link[@hreflang]'):
  a.set('href',ORIGIN+path('en' if a.get('hreflang')=='x-default' else a.get('hreflang'),slug))
 for k,v in [('title',title+' | Cycling Setup'),('description',desc),('url',url)]:
  head.xpath(f'meta[@property="og:{k}"]')[0].set('content',v)
 for a in t.xpath('//footer//a[@hreflang]'):a.set('href',path(a.get('hreflang'),slug))
def link(parent,url,label):etree.SubElement(etree.SubElement(parent,'p'),'a',href=url).text=label
for i,lang in enumerate(LANGS):
 folder=D if lang=='en' else D/lang
 g=GEAR[i];a=ABOUT[i]
 gear=read(folder/'ftp-calculator.html')
 page_meta(gear,lang,'bike-gear-ratio-calculator',g[0],g[1])
 gear.xpath('//h1')[0].text=g[0]
 gear.xpath('//*[@id="tool-panel"]')[0].set('data-initial-tool','gearing')
 section=gear.xpath('//section[contains(@class,"guide-content")]')[0]
 for child in list(section):section.remove(child)
 for j in (2,4,6):
  etree.SubElement(section,'h2').text=g[j];etree.SubElement(section,'p').text=g[j+1]
 link(section,path(lang,'sram-cassette-compatibility-checker'),g[8])
 save(folder/'bike-gear-ratio-calculator.html',gear)
 about=read(folder/'privacy.html');page_meta(about,lang,'about',a[0],a[1])
 about.xpath('//h1')[0].text=a[0];about.xpath('//header[contains(@class,"article-header")]//p')[0].text=a[1]
 section=about.xpath('//div[contains(@class,"guide-content")]')[0]
 for child in list(section):section.remove(child)
 for j in (2,4,6):
  etree.SubElement(section,'h2').text=a[j];etree.SubElement(section,'p').text=a[j+1]
 link(section,path(lang,'tools'),a[8]);link(section,path(lang,'privacy'),a[9])
 for el in about.xpath('//a[@aria-current="page" and not(@hreflang)]'):el.attrib.pop('aria-current')
 save(folder/'about.html',about)
 # Correct outdated language storage statement on privacy page.
 privacy=read(folder/'privacy.html')
 section=privacy.xpath('//div[contains(@class,"guide-content")]')[0]
 heading=section.xpath('h2')[1];heading.getnext().text=a[10]
 save(folder/'privacy.html',privacy)
 for file in list(folder.glob('*.html'))+list((folder/'guides').glob('*.html')):
  t=read(file)
  for nav in t.xpath('//aside[contains(@class,"selector")]'):
   if not nav.xpath('.//a[@data-tool="gearing"]'):
    etree.SubElement(nav,'a',href=path(lang,'bike-gear-ratio-calculator'),**{'data-tool':'gearing'}).text=g[0]
  footer=t.xpath('//footer')[0]
  if not footer.xpath('./a[@href=$url]',url=path(lang,'about')):
   footlink=etree.Element('a',href=path(lang,'about'));footlink.text=a[0]
   if file.name=='about.html':footlink.set('aria-current','page')
   footer.insert(1,footlink)
  if file.name=='index.html':
   grid=t.xpath('//div[contains(@class,"home-grid")]')[0]
   if not grid.xpath('.//a[@href=$url]',url=path(lang,'bike-gear-ratio-calculator')):
    card=etree.SubElement(grid,'article',{'class':'guide-card'})
    etree.SubElement(etree.SubElement(card,'h2'),'a',href=path(lang,'bike-gear-ratio-calculator')).text=g[0]
    etree.SubElement(card,'p').text=g[1]
  if file.name in ('sram-rival-xg-1250.html','sram-cassette-compatibility-checker.html'):
   content=t.xpath('//*[contains(@class,"guide-content")]')[0]
   if not content.xpath('.//a[@href=$url]',url=path(lang,'bike-gear-ratio-calculator')):link(content,path(lang,'bike-gear-ratio-calculator'),g[0])
  save(file,t)
ns='http://www.sitemaps.org/schemas/sitemap/0.9';sitemap=D/'sitemap.xml'
tree=etree.parse(str(sitemap));root=tree.getroot();existing={x.text for x in root.findall(f'.//{{{ns}}}loc')}
for lang in LANGS:
 for slug in ['about','bike-gear-ratio-calculator']:
  url=ORIGIN+path(lang,slug)
  if url not in existing:etree.SubElement(etree.SubElement(root,f'{{{ns}}}url'),f'{{{ns}}}loc').text=url
etree.indent(tree,space='  ')
sitemap.write_bytes(etree.tostring(tree,xml_declaration=True,encoding='UTF-8',pretty_print=True))
