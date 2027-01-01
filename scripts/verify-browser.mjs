/* Chromium release journeys. All external requests blocked; no enquiries sent. */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),shots=path.join(root,'.qa-screenshots');
fs.mkdirSync(shots,{recursive:true});
const routes=new Map([['/','index.html']]);
for(const f of fs.readdirSync(root).filter(f=>f.startsWith('route-')&&f.endsWith('.html'))){const s=fs.readFileSync(path.join(root,f),'utf8'),r=s.match(/^permalink:\s*(\S+)/m)?.[1],inc=s.match(/include_relative\s+(\S+)\s*%}/)?.[1];if(r)routes.set(r,inc||f);}
const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.ico':'image/x-icon','.webmanifest':'application/manifest+json','.woff2':'font/woff2'};
const server=http.createServer((req,res)=>{try{const p=decodeURIComponent(new URL(req.url,'http://localhost').pathname),local=routes.get(p)||(p.endsWith('/')?p.slice(1)+'index.html':p.slice(1)),f=path.resolve(root,local);if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404).end();return;}res.writeHead(200,{'Content-Type':types[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(res);}catch{res.writeHead(400).end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port,browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
let count=0;function ensure(ok,why){if(!ok)throw Error(why);count++;}
async function context(width,js=true){const ctx=await browser.newContext({viewport:{width,height:840},reducedMotion:'reduce',javaScriptEnabled:js});await ctx.route('**/*',route=>route.request().url().startsWith(origin)?route.continue():route.abort());return ctx;}
async function load(page,url){const response=await page.goto(origin+url,{waitUntil:'domcontentloaded',timeout:30000});ensure(response?.ok(),'Page not reachable '+url);await page.waitForSelector('h1');}
async function layout(page,label){const size=await page.evaluate(()=>({scroll:document.documentElement.scrollWidth,width:document.documentElement.clientWidth}));ensure(size.scroll<=size.width+2,'Horizontal overflow '+label+': '+JSON.stringify(size));}
async function brandLayout(page, url, width) {
  const logos = await page.locator('.mercopact-logo-image, .mercopact-footer-logo').evaluateAll(async images =>
    Promise.all(images.map(async image => {
      await image.decode();
      const size = image.getBoundingClientRect();
      return {
        file: new URL(image.currentSrc).pathname,
        svgWidth: image.naturalWidth,
        svgHeight: image.naturalHeight,
        width: size.width,
        height: size.height,
        left: size.left,
        right: size.right,
        surface: getComputedStyle(image.closest('.site-header, .site-footer')).backgroundColor
      };
    })));
  const contextLabel = `${url} at ${width}px`;
  ensure(logos.length === 2, 'Expected header and footer logos on '+contextLabel);
  const variants = [['white', 'rgb(255, 255, 255)'], ['midnight', 'rgb(11, 25, 51)']];
  for (const [i, logo] of logos.entries()) {
    const [variant, surface] = variants[i];
    ensure(logo.file === `/assets/images/logo/mercopact-pact-on-${variant}.svg` && logo.surface === surface,
      'Incorrect Pact variant or background on '+contextLabel);
    ensure(logo.svgWidth === 2400 && logo.svgHeight === 560 && logo.width > 0 &&
      Math.abs(logo.height - logo.width * 560 / 2400) < 1 &&
      logo.left >= 0 && logo.right <= width, 'Clipped or distorted Pact logo on '+contextLabel);
  }
  ensure(width <= 680 ? Math.abs(logos[0].width - 190) < 1 :
    width >= 1440 ? Math.abs(logos[0].width - 260) < 1 : true,
    'Unexpected header logo width on '+contextLabel);
}

const viewportWidths = [320, 375, 390, 430, 768, 1024, 1180, 1181, 1200, 1280, 1440, 1920];
const captureWidths = [320, 390, 1440];
try{
for(const width of viewportWidths){
 const ctx=await context(width),page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await load(page,'/');ensure((await page.locator('h1').innerText()).replace(/\s+/g,' ').includes('Give every open deal a next step.'),'Current hero missing');
 await layout(page,'home '+width);
 const entry=await page.locator('.home-entry').evaluate(el=>({
  bg:getComputedStyle(el).backgroundColor,
  fg:getComputedStyle(el.querySelector('h2')).color
 }));
 ensure(entry.bg==='rgb(244, 247, 251)' && entry.fg==='rgb(11, 25, 51)','Brief section must use the brand paper surface and Midnight lettering');
 const action=await page.locator('.home-hero .btn-primary').evaluate(el=>({bg:getComputedStyle(el).backgroundColor,fg:getComputedStyle(el).color}));
 ensure(action.bg==='rgb(255, 255, 255)' && action.fg==='rgb(11, 25, 51)','Primary home action must use white and Midnight');
 ensure(await page.getByRole('complementary',{name:'Illustrative buyer request'}).isVisible(),'Sales request preview missing');
 const sourceLink=page.locator('#buyer-method .method-step a');
 ensure((await sourceLink.getAttribute('href'))?.startsWith('https://weareinnov8labs.com/'),'Buyer example lacks a traceable source');
 ensure(await page.getByRole('complementary',{name:'Illustrative buyer request'}).isVisible(),'Buyer register preview missing');
 const hero=await page.locator('.sales-home-grid').evaluate(el=>({
  columns:getComputedStyle(el).gridTemplateColumns.split(' ').length,
  cta:el.querySelector('.actions a').getBoundingClientRect().bottom
 }));
 ensure(hero.columns===(width<=760?1:2),'Homepage hero columns overlap '+width);
 ensure(hero.cta<840,'Homepage primary action below the first viewport at '+width);
 if([390,1440].includes(width))await page.screenshot({path:path.join(shots,'home-first-screen-'+width+'.png')});
 if(width<=1180){const toggle=page.locator('.menu-toggle');ensure(await toggle.isVisible(),'Mobile toggle missing '+width);await toggle.click();ensure(await toggle.getAttribute('aria-expanded')==='true','Menu failed');ensure(await page.locator('#primary-navigation').isVisible(),'Nav not visible');ensure(await page.locator('#primary-navigation a').first().evaluate(link=>link===document.activeElement),'Open mobile navigation must focus the first link');ensure(await page.locator('.header-cta .btn').isVisible(),'CTA not visible');await page.keyboard.press('Escape');ensure(await toggle.getAttribute('aria-expanded')==='false','Escape failed');}else ensure(await page.locator('.site-nav').isVisible(),'Desktop nav missing');
 ensure(!errors.length,'JS error '+width+' '+errors.join(';'));if([320,390,1440].includes(width))await page.screenshot({path:path.join(shots,'homepage-'+width+'.png'),fullPage:true});await ctx.close();
}
const publicRoutes = [...fs.readFileSync(path.join(root, 'sitemap.xml'), 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)]
  .map(([, url]) => new URL(url).pathname);
const paths = [...new Set([...publicRoutes, '/404.html', '/sample-india-packaging.html'])];
for (const width of viewportWidths) {
  const ctx = await context(width), page = await ctx.newPage();
  for (const url of paths) {
    const errors = [];
    const pageError = error => errors.push(error.message);
    const assetError = response => {
      if (response.url().startsWith(origin) && response.status() >= 400) errors.push(response.url()+' '+response.status());
    };
    page.on('pageerror', pageError);
    page.on('response', assetError);
    await load(page, url);
    await page.waitForLoadState('load');
    ensure(await page.locator('h1').count() === 1, 'Exactly one H1 '+url);
    await layout(page, url+' '+width);
    await brandLayout(page, url, width);
    ensure(!errors.length, 'Failed scripts or local resources '+url+' '+errors.join('; '));
    page.off('pageerror', pageError);
    page.off('response', assetError);
    if (!captureWidths.includes(width)) continue;
    if (url === '/about/' || url === '/sample-uk-software-partners.html') {
      const name = url === '/about/' ? 'about' : 'research-example';
      await page.screenshot({path: path.join(shots, name+'-first-screen-'+width+'.png')});
    }
    if(url==='/pilot-deliverables.html'){ensure(await page.locator('.evidence-card').count()===2,'Sample account cards missing');await page.screenshot({path:path.join(shots,'sample-brief-'+width+'.png'),fullPage:true});}if(url==='/research-examples.html')await page.screenshot({path:path.join(shots,'research-'+width+'.png'),fullPage:true});if(url==='/sample-uk-software-partners.html')await page.screenshot({path:path.join(shots,'software-example-'+width+'.png'),fullPage:true});if(url==='/sample-project-scope.html' || url==='/managed-export-sales/'){
  await page.screenshot({path:path.join(shots,(url.includes('scope')?'sample-scope-':'managed-')+width+'.png'),fullPage:true});
}if(url==='/contact/')await page.screenshot({path:path.join(shots,'contact-'+width+'.png'),fullPage:true});if(url==='/packages/'){const options=page.locator('.pricing-alternatives .pricing-option');
ensure(await options.count()===2 && await page.locator('#managed-continuation').isVisible(),'Continuation offers are missing');
const pricingColors = await page.locator('.pricing-start').evaluate(section=>({
  text: getComputedStyle(section.querySelector('h1')).color,
  surface: getComputedStyle(section).backgroundColor
}));
ensure(pricingColors.text==='rgb(255, 255, 255)' && pricingColors.surface==='rgb(11, 25, 51)','Pricing heading must be white on Midnight');
const startingOffers = page.locator('.starting-offers a');
ensure(await startingOffers.count()===3,'All three buyer development offers must appear together');
ensure((await page.locator('#sales-systems').innerText()).includes('$999 USD per month'), 'New recurring support price missing');
for (const price of ['$3,000','$1,250','$600']) {
  const bounds = await startingOffers.filter({ hasText: price }).boundingBox();
  ensure(bounds && bounds.width > 0, 'Existing price must remain available: '+price);
}
const pilotAction=page.locator('.pilot-price-panel .btn-dark');
ensure(await pilotAction.getAttribute('href')==='/contact/?package=development-pilot','Pilot must use the shared contact form');
await page.screenshot({path:path.join(shots,'pricing-first-screen-'+width+'.png')});
const paymentStages=await page.locator('.pilot-price-panel .pilot-milestones dt').allTextContents();
ensure(paymentStages.length===2 && paymentStages[0].includes('$1,500 at kickoff') && paymentStages[1].includes('$1,500 at shortlist delivery'),'Pilot must show both payment milestones with its price');
const positions=await options.evaluateAll(rows=>rows.map(row=>row.getBoundingClientRect().top));
ensure(positions[0]<positions[1],'Secondary prices must stay in reading order');
const briefOption=options.first();
ensure(!await briefOption.locator('h3').isVisible(),'The secondary offer details should start collapsed');
await briefOption.locator('summary').press('Enter');
ensure(await briefOption.getByRole('heading',{name:'Buyer Development Brief'}).isVisible(),'The secondary offer must open with the keyboard');
await briefOption.locator('summary').press('Enter');
const question=page.locator('#buyer-questions details').first();
await question.locator('summary').press('Enter');
ensure(await question.locator('p').isVisible(),'The FAQ must open with the keyboard');
const pilotColors = await pilotAction.evaluate(el => ({
  text: getComputedStyle(el).color,
  surface: getComputedStyle(el).backgroundColor
}));
ensure(pilotColors.text === 'rgb(255, 255, 255)' && pilotColors.surface === 'rgb(11, 25, 51)',
  'Pilot button needs a white label on Midnight');
await page.evaluate(()=>window.scrollTo(0,0));
const body=await page.locator('body').innerText();for(const p of ['$600','$1,800','$3,000 USD per month','$1,250 USD','fixed project fee'])ensure(body.includes(p),'Missing price '+p);await page.screenshot({path:path.join(shots,'engagements-'+width+'.png'),fullPage:true});}}await ctx.close();}
// Booking entry points and recovery when the scheduling provider is blocked.
const bookingContext = await context(390);
const bookingPage = await bookingContext.newPage();
for (const entry of ['/', '/packages/', '/contact/']) {
  await load(bookingPage, entry+'?utm_source=booking-qa');
  await bookingPage.locator('a[href^="/book/"]').last().press('Enter');
  await bookingPage.waitForURL('**/book/?utm_source=booking-qa');
  await bookingPage.waitForFunction(() => document.querySelector('#booking-status').textContent.includes('couldn’t load'));
  ensure(await bookingPage.locator('#booking-direct').getAttribute('href') ===
    'https://cal.com/injamhaq/mercopact?utm_source=booking-qa', 'Direct booking must work and carry the campaign');
}
await bookingPage.getByRole('link', {name:'Request a written scope', exact:true}).press('Enter');
await bookingPage.waitForURL('**/contact/?utm_source=booking-qa');
await bookingContext.close();

const bookingNoJs = await context(320, false);
const bookingNoJsPage = await bookingNoJs.newPage();
await load(bookingNoJsPage, '/book/');
ensure(await bookingNoJsPage.locator('#booking-direct').isVisible(), 'Direct booking link must work without JavaScript');
await layout(bookingNoJsPage, 'booking without JS');
await bookingNoJs.close();

const aboutContext=await context(390),aboutPage=await aboutContext.newPage();
await load(aboutPage,'/about/');
ensure(await aboutPage.getByRole('heading',{name:'Better ways to manage commercial opportunities.'}).isVisible(),'About positioning is missing');
await aboutPage.locator('.about-brand-mark img').evaluate(img=>img.decode());
ensure(await aboutPage.getByRole('link',{name:'Injam Haq on LinkedIn'}).getAttribute('href')==='https://www.linkedin.com/in/injamhaq/','Founder profile link is incorrect');
await aboutContext.close();
const animated=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'no-preference'});
await animated.route('**/*',route=>route.request().url().startsWith(origin)?route.continue():route.abort());
const motionPage=await animated.newPage();
await load(motionPage,'/');
await motionPage.getByRole('link',{name:'See a software partner example',exact:true}).press('Enter');
await motionPage.waitForURL('**/sample-uk-software-partners.html');
ensure(await motionPage.getByRole('link',{name:'View the UK vendor application'}).isVisible(),'The vendor example needs a visible source');
await load(motionPage,'/');
await motionPage.getByText('Check what the listing leaves open',{exact:true}).press('Enter');
ensure(await motionPage.getByText(/who makes the decision/).isVisible(),'Evidence interaction is not keyboard accessible');
await animated.close();

const nojs=await context(390,false),np=await nojs.newPage();
await load(np,'/');
ensure(await np.getByRole('complementary',{name:'Illustrative buyer request'}).isVisible(),'Buyer register preview requires JavaScript');
ensure(await np.getByText('Find a product match',{exact:true}).isVisible(),'Buyer proof requires JavaScript');await load(np,'/contact/');ensure(await np.locator('button[type="submit"]').isDisabled(),'Draft control enabled without JS');ensure(await np.locator('a[href^="https://wa.me/"]').count()>0,'No-JS fallback missing');await load(np,'/packages/');
await load(np,'/');
await np.getByRole('link',{name:'See the sample outreach draft'}).click();
await np.locator('#sample-first-message').waitFor({state:'visible'});
ensure(await np.locator('#sample-first-message').isVisible(),'Sample draft link must open the message without JavaScript');
await load(np,'/');
await np.getByRole('link',{name:'See how we handle a quote request'}).click();
await np.waitForURL('**/packages/#pilot-example');
await np.locator('#pilot-example-label').waitFor({state:'visible'});
ensure(np.url().endsWith('#pilot-example') && await np.locator('#pilot-example-label').isVisible(),'Quote handoff link must open the labeled fictional example without JavaScript');
await load(np,'/packages/');
await np.locator('.starting-offers a[href="#quote-follow-up"]').click();
await np.waitForURL('**/packages/#quote-follow-up');
await np.locator('#quote-follow-up h2').waitFor({state:'visible'});
ensure(np.url().endsWith('#quote-follow-up') && await np.locator('#quote-follow-up h2').isVisible(),'Quote follow-up needs a working no-JS route');
await np.locator('.pilot-price-panel .btn-dark').click();
await np.waitForURL('**/contact/?package=development-pilot');
await np.locator('noscript a[href="mailto:hello@mercopact.com"]').waitFor({state:'visible'});
ensure(np.url().endsWith('/contact/?package=development-pilot'),'The no-JS Pilot link did not reach Contact');
ensure(await np.locator('noscript a[href="mailto:hello@mercopact.com"]').isVisible(),'No-JS email link missing');
await nojs.close();
const ctx=await context(390),p=await ctx.newPage();
for (const url of ['/global-buyer-pilot.html', '/global-buyer-pilot/']) {
  await p.goto(origin+url+'?utm_source=legacy');
  await p.waitForURL(origin+'/packages/?utm_source=legacy#pilot');
  ensure(await p.locator('#pilot').isVisible(), 'Legacy route did not reach the Pilot '+url);
}
await load(p,'/sample-ireland-folding-cartons.html');
const irelandDownload = p.waitForEvent('download');
await p.locator('a[download]').first().click();
ensure((await irelandDownload).suggestedFilename()==='mercopact-ireland-carton-register.csv','Wrong Ireland register downloaded');
for (const [service, expected] of [
  ['/buyer-outreach-sprint/', 'Buyer Outreach Sprint'],
  ['/opportunity-recovery/', 'Export Quote & Sample Sprint'],
  ['/managed-export-sales/', 'Managed Buyer Development'],
  ['/strategic-sourcing/', 'Specialist project']
]) {
  await load(p,service);
  await p.locator('.menu-toggle').click();
  await p.locator('.nav-scope').click();
  await p.waitForURL(url=>url.pathname==='/contact/',{waitUntil:'load'});
  ensure(await p.locator('#package').inputValue()===expected, 'Header selected the wrong service from '+service);
}
await load(p,'/managed-export-sales/');
await p.getByRole('link',{name:'See a sample weekly report',exact:true}).click();
ensure(new URL(p.url()).hash==='#sample-weekly-report','The monthly example link is broken');
ensure(await p.locator('#sample-weekly-report li').count()===3,'The monthly report must show all three example decisions');
const reportDownload=p.waitForEvent('download');
await p.getByRole('link',{name:'Download the sample weekly report (CSV)'}).click();
ensure((await reportDownload).suggestedFilename()==='mercopact-weekly-report-example.csv','The monthly report download is incorrect');
await load(p,'/packages/#pilot');
await p.getByRole('link',{name:'Open a sample written scope',exact:true}).click();
await p.waitForURL(url=>url.pathname==='/sample-project-scope.html');
ensure(await p.getByRole('heading',{name:'Sample Buyer Development Pilot scope',exact:true}).isVisible(),'The shareable scope is missing');
await load(p,'/opportunity-recovery/');
await p.locator('main').getByRole('link',{name:'Discuss one stalled enquiry',exact:true}).click();
await p.waitForURL(url=>url.pathname==='/contact/',{waitUntil:'load'});
ensure(await p.locator('#package').inputValue()==='Export Quote & Sample Sprint','Stalled-enquiry CTA selected the wrong project');
await load(p,'/?utm_source=linkedin');
await p.getByRole('link',{name:'See a software partner example',exact:true}).click();
ensure(new URL(p.url()).searchParams.get('utm_source')==='linkedin','The research link lost its source');
await p.getByRole('link',{name:'Discuss a partner search',exact:true}).click();
await p.waitForURL(url=>url.pathname==='/contact/',{waitUntil:'load'});
ensure(await p.locator('#package').inputValue()==='Specialist project','Research enquiry did not select the specialist offer');
ensure(new URL(p.url()).searchParams.get('utm_source')==='linkedin','Research enquiry lost its campaign source');
for(const [slug,label] of [['brief','Buyer Development Brief'],['development-pilot','Buyer Development Pilot'],['outreach-sprint','Buyer Outreach Sprint'],['ongoing','Managed Buyer Development'],['quote-follow-up','Export Quote & Sample Sprint'],['recovery','Export Quote & Sample Sprint'],['specialist','Specialist project'],['sprint','Export Quote & Sample Sprint'],['pilot','Buyer Development Brief'],['mandate','Specialist project'],['market-proof','Buyer Development Brief'],['international-pilot','Buyer Development Brief'],['buyer-development','Buyer Development Brief'],['growth-desk','Managed Buyer Development']]) {
  await load(p,'/contact/?package='+slug);
  ensure(await p.locator('#package').inputValue()===label,'Wrong enquiry preselection '+slug);
}
await load(p,'/contact/?package=quote-follow-up');
ensure(await p.locator('[data-quote-summary]').isVisible(),'Open-quote enquiry did not explain the selected service');
await load(p,'/contact/?package=brief');
ensure((await p.locator('h1').innerText())==='Check fit for your product','Brief request heading missing');
ensure(await p.locator('[data-brief-summary]').isVisible(),'Brief request summary missing');
ensure((await p.locator('[data-brief-summary]').innerText()).includes('$600 USD'),'Brief request pricing missing');
await p.locator('#package').selectOption({label:'Buyer Outreach Sprint'});
ensure(await p.locator('[data-brief-summary]').isHidden(),'Brief context remained after switching service');
ensure((await p.locator('h1').innerText())==='Request a written project scope','General heading not restored');
await p.locator('#package').selectOption({label:'Buyer Development Brief'});
ensure(await p.locator('[data-brief-summary]').isVisible(),'Brief context did not return after switching service');
await load(p,'/contact/?package=outreach-sprint');
ensure(await p.locator('[data-brief-summary]').isHidden(),'Brief context shown for another service');
await load(p,'/packages/');
await p.getByRole('link',{name:'See a sample buyer record',exact:true}).click();
ensure(p.url().endsWith('/packages/#sample-buyer-record'),'Sample did not stay on pricing');
const downloadPromise = p.waitForEvent('download');
await p.getByRole('link',{name:'Download the sample buyer register (CSV)'}).click();
ensure((await downloadPromise).suggestedFilename()==='mercopact-ireland-carton-register.csv','Wrong sample downloaded');
const walkthrough = p.locator('#sample-walkthrough');
await walkthrough.locator('summary').press('Enter');
ensure(await walkthrough.locator('blockquote').isVisible(),'Sample outreach draft is inaccessible');
ensure((await walkthrough.innerText()).includes('illustrative draft and was never sent'),'Sample draft is missing its label');
for (const [offer,label] of [['development-pilot','Buyer Development Pilot'],['brief','Buyer Development Brief'],['outreach-sprint','Buyer Outreach Sprint'],['ongoing','Managed Buyer Development'],['quote-follow-up','Export Quote & Sample Sprint'],['specialist','Specialist project']]) {
  await load(p,'/packages/');
  const link=p.locator('main [data-enquiry-package="'+offer+'"]').first();
  ensure(await link.count()===1,'Missing enquiry action for '+offer);
  const option=link.locator('xpath=ancestor::details');
  if(await option.count() && !await link.isVisible()) await option.locator('summary').press('Enter');
  await link.click();
  await p.waitForURL(url=>url.pathname==='/contact/',{waitUntil:'load'});
  ensure(new URL(p.url()).pathname==='/contact/','Enquiry did not reach the shared Contact page for '+offer);
  ensure(await p.locator('#package').inputValue()===label,'Pricing selected the wrong offer '+offer);
}
await load(p,'/contact/?package=development-pilot');
await p.locator('[data-pilot-summary]').waitFor({state:'visible'});
ensure((await p.locator('h1').innerText())==='Request a Buyer Development Pilot scope','Pilot heading missing');
ensure(await p.locator('#package').inputValue()==='Buyer Development Pilot','Pilot option was not selected');
ensure((await p.locator('[data-pilot-summary]').innerText()).includes('$3,000 USD'),'Pilot price missing');
ensure(await p.locator('[data-brief-summary]').isHidden(),'Brief summary shown alongside Pilot');
await p.locator('#package').selectOption({label:'Buyer Development Brief'});
ensure(await p.locator('[data-pilot-summary]').isHidden(),'Pilot summary stayed visible after switching to Brief');
ensure(await p.locator('[data-brief-summary]').isVisible(),'Brief summary was not restored');
await load(p,'/contact/?package=brief&utm_source=linkedin');
await p.locator('#package').selectOption({label:'Buyer Development Pilot'});
await p.reload();
ensure(await p.locator('#package').inputValue()==='Buyer Development Pilot','Reload lost the selected offer');
const requests=[];
p.on('request',request=>requests.push(request.url()));
const prepare = p.getByRole('button',{name:'Prepare my enquiry'});
await prepare.click();
ensure((await p.locator('#name-error').innerText())==='Enter your name.','Required errors missing');
ensure(await p.locator('#name').evaluate(el=>el===document.activeElement),'First invalid control must receive focus');
await p.locator('#name').fill('Synthetic Browser QA');
await p.locator('#company').fill('Example & Partners');
await p.locator('#email').fill('invalid-address');
await p.locator('#product').fill('Reusable bags + samples in the United Kingdom');
await prepare.click();
ensure((await p.locator('#email-error').innerText())==='Enter a valid work email address.','Invalid email accepted');
await p.locator('#email').fill('qa@example.com');
await prepare.click();
ensure((await p.locator('.form-status').innerText()).includes('press Send'),'Missing draft-only status');
const waDraft = p.locator('#whatsapp-draft'), emailDraft = p.locator('#email-draft');
ensure(await waDraft.isVisible() && await emailDraft.isVisible(),'Draft route missing');
const wa = new URL(await waDraft.getAttribute('href'));
const email = new URL(await emailDraft.getAttribute('href'));
ensure(wa.origin==='https://wa.me' && wa.pathname==='/8801793122369','Wrong WhatsApp destination');
ensure(email.protocol==='mailto:' && email.pathname==='hello@mercopact.com','Wrong email destination');
const message = await p.locator('[data-enquiry-preview]').textContent();
ensure(wa.searchParams.get('text')===message && email.searchParams.get('body').replace(/\r\n/g,'\n')===message,'Drafts disagree with the preview');
for (const fragment of ['Example & Partners', 'Reusable bags + samples', 'Buyer Development Pilot', 'Enquiry source: linkedin']) ensure(message.includes(fragment),'Draft missing '+fragment);
ensure(requests.length===0,'Preparing drafts sent a network request');
await p.screenshot({path:path.join(shots,'contact-mobile.png'),fullPage:true});
await p.locator('#product').fill('New details');
ensure(await waDraft.isHidden() && !await waDraft.getAttribute('href') && await emailDraft.isHidden() && !await emailDraft.getAttribute('href'),'Edited details left stale draft links');
ensure(await p.locator('[data-enquiry-preview]').isHidden(),'Edited details left stale preview text');
await ctx.close();

const demoContext = await context(390);
const demoPage = await demoContext.newPage();
await load(demoPage, '/demo/');
for (const scenario of ['quote','quiet','technical']) {
  await demoPage.locator('#demo-scenario').selectOption(scenario);
  ensure(await demoPage.locator('#demo-result article').count()===0,'Scenario must reset previous decisions');
  for (let stage=0;stage<3;stage++) await demoPage.locator('#demo-next').click();
  ensure(await demoPage.locator('#demo-result article').count()===3,'All demonstration stages must appear');
  ensure((await demoPage.locator('#demo-result').innerText()).includes('Draft for human approval'),'Approval boundary missing');
  await demoPage.locator('#demo-next').click();
  ensure(await demoPage.locator('#demo-result article').count()===0,'Restart must clear decisions');
}
for(const [route,label] of [['/quote-follow-up-system/','Quote Follow-Up System'],['/ongoing-support/','Sales System Support']]) {
  await load(demoPage,route);
  await demoPage.locator('.menu-toggle').click();
  await demoPage.locator('.nav-scope').click();
  await demoPage.waitForURL(url=>url.pathname==='/contact/');
  ensure(await demoPage.locator('#package').inputValue()===label,'System page lost enquiry context');
}
await demoContext.close();

console.log('Chromium release checks passed:',count);
}finally{await browser.close();await new Promise(r=>server.close(r));}
