const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({...(process.env.CHROMIUM_PATH ? {executablePath:process.env.CHROMIUM_PATH}:{}),headless:true,args:['--no-sandbox']});
 const base=process.env.PREVIEW_BASE_URL || 'http://127.0.0.1:8790/';
 const context=await browser.newContext({acceptDownloads:true,viewport:{width:1366,height:900}});
 await context.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
 await context.grantPermissions(['clipboard-read','clipboard-write']);
 const p=await context.newPage(); const errors=[];
 p.on('pageerror',err=>errors.push(err.message));
 const visit=async(slug)=>{const response=await p.goto(base+slug);assert.equal(response.status(),200,slug); if(slug&&!slug.endsWith('/'))await p.waitForSelector('#active-title');};
 const form=()=>p.locator('#tool-panel form');
 const input=n=>form().locator('[name="'+n+'"]');
 const submit=()=>form().locator('button:not([type=button])').click();
 const result=()=>p.locator('#tool-panel .result').innerText();
 for(const lang of ['','de/','es/','da/']){
   await p.evaluate(()=>{localStorage.clear();sessionStorage.clear()}).catch(()=>{});
   await visit(lang+'ftp-calculator');await input('watts').fill('300');await submit();assert.match(await result(),/285 W/);
   await p.locator('.tool-share button').click();
   await p.waitForFunction(()=>document.querySelector('.tool-share [role=status]').textContent.length>0);
   assert.equal(await p.evaluate(()=>navigator.clipboard.readText()),'https://cyclingsetup.com/'+lang+'ftp-calculator');
   await input('watts').fill('0');await submit();assert.equal(await p.locator('.validation-message').isVisible(),true);assert.equal(await input('watts').getAttribute('aria-invalid'),'true');
   await input('watts').fill('300');await submit();
   await visit(lang+'cycling-training-zone-calculator');assert.equal(await input('ftp').inputValue(),'285');assert.equal(await p.locator('.zone-row').count(),7);
   await visit(lang+'watts-per-kilogram-calculator');assert.equal(await input('watts').inputValue(),'285');
   await visit(lang+'cycling-training-plan-builder');assert.equal(await input('planFtp').inputValue(),'285');await submit();
   assert.equal(await p.locator('.week-bar').count(),4);assert.equal(await p.locator('a[download$=".zwo"]').count(),12);
   let zwo=decodeURIComponent((await p.locator('a[download$=".zwo"]').first().getAttribute('href')).split(',')[1]);assert.match(zwo,/<workout_file>/);assert.match(zwo,/<Warmup Duration="900"/);
   let csv=decodeURIComponent((await p.locator('a[download$=".csv"]').getAttribute('href')).split(',')[1]);assert.equal(csv.split('\r\n').length,13);
   await visit(lang+'my-cycling-setup');await input('ftp').fill('320');await input('weight').fill('72.5');await input('bikeWeight').fill('9.5');await input('chainring').fill('50');await input('tyreWidth').fill('30');await input('bike').fill('<img src=x onerror=alert(1)>');await input('axle').selectOption('142');await input('freehub').selectOption('xdr');await submit();
   assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('cycling-setup.profile.v1')).ftp),320);
   await visit(lang+'climbing-calculator');assert.equal(await input('totalKg').inputValue(),'82');assert.equal(await input('watts').inputValue(),'320');assert.match(await result(),/km\/h/);
   await visit(lang+'tyre-pressure-calculator');assert.equal(await input('tyreWidth').inputValue(),'30');await input('referenceKg').fill('80');await input('frontBar').fill('4');await input('rearBar').fill('4.2');await input('minBar').fill('3');await input('maxBar').fill('5');await input('confirmed').check();await submit();assert.equal(await p.locator('.result table tbody tr').count(),2);
   await input('totalKg').fill('150');await submit();assert.equal(await p.locator('.result table').count(),0);
   await visit(lang+'bike-upgrade-finder');await submit();assert.equal(await p.locator('.result table tbody tr').count(),3);
   await visit(lang+'smart-trainer-finder');assert.equal(await input('axle').inputValue(),'142');assert.equal(await input('freehub').inputValue(),'xdr');await input('corePrice').fill('500');await submit();assert.equal(await p.locator('.result table tbody tr').count(),2);
   await visit(lang+'bike-gear-ratio-calculator');assert.equal(await input('chainring').inputValue(),'50');
   await visit(lang+'sram-cassette-compatibility-checker');assert.equal(await input('freehub').inputValue(),'xdr');await submit();assert.ok((await result()).length>20);
   await visit(lang+'smart-trainer-comparison');assert.equal(await p.locator('.result table tbody tr').count(),7);
   await visit(lang+'my-cycling-setup');assert.equal(await input('bike').inputValue(),'<img src=x onerror=alert(1)>');await form().locator('[data-clear-profile]').click();assert.equal(await p.evaluate(()=>localStorage.getItem('cycling-setup.profile.v1')),null);
   await visit(lang);assert.equal(await p.locator('.home-link-list a').count(),4);
   await p.locator('#quick-watts').fill('300');await p.locator('#quick-ftp button').click();assert.equal(await p.locator('#quick-ftp-result').innerText(),'285 W');
   await visit(lang+'tools');assert.equal(await p.locator('#tool-workflows ~ h3').count(),3);
   console.log(lang||'en','OK');
 }
 assert.deepEqual(errors,[]);
 await visit('');await p.screenshot({path:require('node:path').join(require('node:os').tmpdir(),'cyclingsetup-desktop.png'),fullPage:true});
 await p.setViewportSize({width:390,height:844});await p.screenshot({path:require('node:path').join(require('node:os').tmpdir(),'cyclingsetup-mobile.png'),fullPage:true});
 for(const lang of ['','de/','es/','da/']){
   for(const slug of ['', 'tools', 'cycling-training-zone-calculator','cycling-training-plan-builder','my-cycling-setup','tyre-pressure-calculator','smart-trainer-finder','bike-upgrade-finder','climbing-calculator']){
    await visit(lang+slug);let widths=await p.evaluate(()=>[document.documentElement.scrollWidth,innerWidth]);assert.ok(widths[0]<=widths[1]+1,`${lang+slug} overflow: ${widths}`);
   }
 }
 await visit('da/cycling-training-zone-calculator');await p.screenshot({path:require('node:path').join(require('node:os').tmpdir(),'cyclingsetup-zones-mobile.png'),fullPage:true});
 await browser.close();console.log('Interactive and mobile smoke tests passed.');
})().catch(err=>{console.error(err);process.exit(1)});
