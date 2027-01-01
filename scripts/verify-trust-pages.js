/* MERCOPACT release contract: current approved global commercial offer, routes and form safeguards. */
const fs = require('node:fs');
const path = require('node:path');
const root = process.cwd();
const read = f => fs.readFileSync(path.join(root,f),'utf8');
const exists = f => fs.existsSync(path.join(root,f));
let checks = 0;
const ensure = (pass, why) => { checks++; if (!pass) throw new Error(why); };
const nested = ['quote-follow-up-system/index.html','ongoing-support/index.html','demo/index.html','faq/index.html','sample-system-scope/index.html','sample-monthly-review/index.html','services/index.html','strategic-sourcing/index.html','commercial-intelligence/index.html','opportunities/index.html','managed-export-sales/index.html','opportunity-recovery/index.html','buyer-outreach-sprint/index.html','book/index.html','find-distributors/index.html','software-partners/index.html'];
const pages = [...fs.readdirSync(root).filter(f=>f.endsWith('.html')&&!f.startsWith('route-')&&!['buyer-growth.html','bangladesh-market-entry.html','global-buyer-pilot.html'].includes(f)),...nested];
const routes = new Map([['/','index.html'],...nested.map(f=>['/'+f.replace('index.html',''),f])]);
for (const f of fs.readdirSync(root).filter(f=>f.startsWith('route-')&&f.endsWith('.html'))) {
  const html=read(f), route=html.match(/^permalink:\s*(\S+)/m)?.[1];
  if(route) routes.set(route,f);
  const include=html.match(/include_relative\s+(\S+)\s*%}/)?.[1];
  if(include) ensure(exists(include),f+' has missing include '+include);
}
const titles=new Set();
const logoRoot = '/assets/images/logo/mercopact-pact';
const legacyCard = 'https://mercopact.com/assets/images/og/mercopact-pact-1200x630.png';
for(const f of pages) {
  const html=read(f);
  const shareCard = html.includes('mercopact-sales-systems.png') ? 'https://mercopact.com/assets/images/og/mercopact-sales-systems.png' : legacyCard;
  ensure((html.match(/<h1(?:\s|>)/gi)||[]).length===1,f+' must have one H1');
  const headerLogo = html.match(/<img class="mercopact-logo-image"[^>]+>/g) || [];
  const footerLogo = html.match(/<img class="mercopact-footer-logo"[^>]+>/g) || [];
  for (const [label, tags, contrast] of [['Header', headerLogo, 'white'], ['Footer', footerLogo, 'midnight']]) {
    ensure(tags.length === 1 && tags[0].includes(`src="${logoRoot}-on-${contrast}.svg"`) &&
      tags[0].includes('width="2400" height="560"') && !tags[0].includes('srcset='), f+' '+label+' must use the approved Pact artwork');
  }
  ensure(!/mercopact-primary-lockup-v7|brand-final-v7\.css|mercopact-emblem\.webp/.test(html),f+' uses retired branding');
  ensure(html.includes('<footer class="site-footer">'),f+' missing footer');
  if (f === 'book/index.html') {
    ensure(html.includes('<nav aria-label="Booking navigation">') && html.includes('href="/">'), 'Booking page must link back to the site');
    ensure(html.includes('id="booking-calendar"') && html.includes('src="/assets/js/booking.js?v=2"'), 'Booking page must load the inline calendar');
    ensure(html.includes('href="https://cal.com/injamhaq/mercopact"') && html.includes('href="/contact/"'), 'Booking page must preserve the direct and written options');
  } else {
    ensure(html.includes('id="primary-navigation"')&&html.includes('aria-controls="primary-navigation"'),f+' missing accessible navigation');
    const nav=html.match(/<nav id="primary-navigation"[\s\S]*?<\/nav>/)?.[0]||'';
    for(const href of ['/services/','/how-we-work/','/research-examples.html','/packages/','/about/']) ensure(nav.includes('href="'+href+'"'),f+' missing navigation '+href);
    ensure(html.includes('<div class="header-cta"><a class="btn btn-primary" href="/book/">Book a call') && !html.includes('href="https://cal.com/injamhaq/mercopact"'),f+' booking links must point to the booking page');
  }
  const title=html.match(/<title>([^<]+)<\/title>/i)?.[1]||'';
  const desc=html.match(/<meta name="description" content="([^"]+)"/i)?.[1]||'';
  ensure(title.length>8 && title.length<=85,f+' invalid title');
  ensure(desc.length>25 && desc.length<=200,f+' invalid description');
  ensure(!titles.has(title.toLowerCase()),f+' duplicate title'); titles.add(title.toLowerCase());
  const ids=[...html.matchAll(/\sid="([^"]+)"/g)].map(m=>m[1]);ensure(ids.length===new Set(ids).size,f+' duplicate IDs');
  for(const m of html.matchAll(/\b(?:href|src)="([^"]+)"/g)) {
    const value=m[1];
    if(/^(https?:|mailto:|tel:|javascript:|data:|\/\/)/i.test(value)) continue;
    const [url,fragment]=value.split('#'); const local=decodeURIComponent(url.split('?')[0]);
    if(!local){if(fragment)ensure(ids.includes(fragment),f+' missing anchor '+fragment);continue;}
    const absolute=local.startsWith('/')?local:'/'+path.posix.normalize(path.posix.join(path.posix.dirname(f),local));
    const mapped=routes.get(absolute)||absolute.slice(1);
    ensure(exists(mapped),f+' broken local resource '+value);
    if(fragment && mapped.endsWith('.html')){const target=read(mapped);const inc=target.match(/include_relative\s+(\S+)\s*%}/)?.[1];ensure((inc?read(inc):target).includes('id="'+fragment+'"'),f+' broken target anchor '+value);}
  }
  ensure(!/we keep working at no extra cost|up to 30 more days|fast-start bonus/i.test(html),f+' retains retired guarantee or bonus');
  ensure(!/Bangladesh|Dhaka/i.test(html),f+' retains origin-specific positioning');
  ensure(html.includes(`href="${logoRoot}-32.png"`) && html.includes('href="/favicon.svg"') &&
    html.includes('href="/favicon.ico?v=pact-v1"') &&
    html.includes(`rel="apple-touch-icon" href="${logoRoot}-180.png"`),f+' is missing the Pact tab or touch icons');
  ensure(html.includes('/assets/css/mercopact-brand.css?v=pact-v2') &&
    html.includes('name="theme-color" content="#0B1933"') &&
    html.includes('rel="manifest" href="/site.webmanifest?v=pact-v1"'), f+' is missing the brand styles, Midnight theme colour or manifest');
  ensure(html.includes(`property="og:image" content="${shareCard}"`) &&
    html.includes(`name="twitter:image" content="${shareCard}"`) &&
    exists(new URL(shareCard).pathname.slice(1)),f+' is missing the Pact social preview');
  const organization = html.match(/<script type="application\/ld\+json">({[^\n]+})<\/script>/)?.[1];
  const orgLogo = organization && JSON.parse(organization).logo;
  ensure(orgLogo === `https://mercopact.com${logoRoot}-on-white.png` &&
    exists(new URL(orgLogo).pathname.slice(1)),f+' is missing the Pact Organization logo');
  ensure(!/<video\b|data-trade-globe|trade-globe\.js/i.test(html),f+' contains video or the retired globe');
  ensure(!/clarity\.ms|formsubmit\.co/i.test(html),f+' loads a retired provider');
  for (const match of html.matchAll(/href="mailto:([^"]+)"/gi)) ensure(match[1] === 'hello@mercopact.com', f+' advertises an unapproved mailbox');
}
for (const [file, target] of [['buyer-growth.html','/contact/'],['bangladesh-market-entry.html','/international-markets/']]) {
  const html = read(file);
  ensure(html.includes('noindex') && html.includes('location.replace("' + target + '"') && html.includes('href="' + target + '"'),file+' has no working redirect');
}
const legacyPilot = read('global-buyer-pilot.html');
ensure(legacyPilot.includes('noindex') && legacyPilot.includes('url=/packages/#pilot') && legacyPilot.includes('location.replace("/packages/"+location.search+"#pilot")') && read('route-global-buyer-pilot.html').includes('include_relative global-buyer-pilot.html'), 'Both old Pilot URLs must lead to the current Pilot');
const home=read('index.html'), brief=read('buyer-development.html'), sprint=read('buyer-outreach-sprint/index.html'), managed=read('managed-export-sales/index.html'), pricing=read('packages.html'), contact=read('contact.html'), terms=read('terms.html'), form=read('assets/js/forms.js');
ensure(home.replace(/<[^>]+>/g,'').includes('Give every open deal a next step.'),'Global hero missing');
ensure(home.includes('href="/packages/#pilot"') && home.includes('href="/sample-uk-software-partners.html"'),'Primary journey missing');
for (const [name, fee, page, scope] of [
  ['Buyer Development Brief','$600',brief,'12 researched buyer accounts'],
  ['Managed Buyer Development','$3,000',managed,'Up to 25 approved outreach or follow-up actions']
]) {
  for (const [label, html] of [['home',home],['pricing',pricing],['terms',terms],['service detail',page]]) ensure(html.includes(name) && html.replace(/<[^>]+>/g,'').includes(fee),label+' offer mismatch: '+name);
  ensure(page.includes(scope),'Missing scope: '+name);
}
for (const [label, html] of [['home',home],['pricing',pricing],['terms',terms],['enquiry',contact]]) {
  ensure(html.includes('Buyer Development Pilot') && html.includes('$3,000'),label+' missing fixed-price Pilot');
}
ensure(pricing.includes('fixed project fee') && pricing.includes('id="pilot"') && pricing.includes('id="buyer-questions"'),'Pilot price or pricing anchors missing');
const pilotExample = pricing.match(/<article[^>]+id="pilot-example"[\s\S]*?<\/article>/)?.[0] || '';
ensure(pilotExample.includes('id="pilot-example-label">Fictional Pilot example</p>') && pilotExample.includes('aria-labelledby="pilot-example-label pilot-example-title"'), 'The fictional Pilot must carry its label with the example');
ensure(read('research-examples.html').includes('href="/packages/#pilot-example">see how a fictional Pilot'), 'The research link must identify the fictional Pilot');
for (const [label, html] of [['pricing',pricing],['terms',terms],['enquiry',contact]]) {
  ensure((html.match(/\$1,500/g)||[]).length===2,label+' Pilot split payment mismatch');
}
const outreachOption=pricing.match(/<details[^>]+id="outreach-sprint"[\s\S]*?<\/details>/)?.[0] || '';
ensure(outreachOption.includes('Buyer Outreach Sprint') && outreachOption.includes('$1,800') && sprint.includes('$1,800'),'Existing Sprint scope mismatch');
ensure(outreachOption.includes('$2,400 for the Brief plus Sprint') && outreachOption.includes('researches 20 to select the best 12'),'Pilot comparison must explain the added scope');
const quoteSection=pricing.match(/<section[^>]+id="quote-follow-up"[\s\S]*?<\/section>/)?.[0] || '';
for(const detail of ['Export Quote &amp; Sample Sprint','10 open','10 business days','fixed fee','data-enquiry-package="quote-follow-up"','Fictional example']) ensure(quoteSection.includes(detail),'Quote Sprint detail missing: '+detail);
ensure(quoteSection.includes('$1,250 USD') && quoteSection.includes('up to six approved follow-ups'), 'Quote Sprint price or follow-up scope missing');
for (const html of [home, pricing, contact, terms, read('opportunity-recovery/index.html')]) ensure(html.includes('$1,250'), 'Quote Sprint price differs across pages');
ensure(pages.every(page => !read(page).includes('$9,000')), 'The optional combined scope belongs in individual proposals');
ensure(pricing.includes('id="managed-continuation"') && pricing.includes('$3,000 USD per month'), 'Managed continuation and its monthly rate must be visible');
for (const [label, html] of [['home',home],['pricing',pricing],['terms',terms],['enquiry',contact]]) {
  ensure(/20(?:-account| ranked| buyer)/.test(html) && html.includes('eight reserve'),label+' missing Pilot account scope');
}

ensure(sprint.includes('$900 at kickoff') && sprint.includes('day-seven milestone'),'Sprint milestone mismatch');
ensure(terms.includes('the agreement applies'),'Signed agreement boundary missing');
for(const report of ['sample-market-access.html','sample-uae-packaging.html','sample-ireland-folding-cartons.html','sample-eu-us-jute-bags.html','sample-eu-garments-knitwear.html','sample-eu-uk-leather-footwear.html','sample-uk-software-partners.html'])ensure(read('research-examples.html').includes('href="/'+report+'"'),'Research hub missing '+report);
const irelandRegister = read('assets/examples/mercopact-ireland-carton-register.csv');
ensure(/innov8 LABS/.test(irelandRegister) && /Dollard Packaging/.test(irelandRegister), 'Ireland proof needs a hold account and an excluded account');
ensure(exists('assets/examples/mercopact-recovery-example.csv'),'Recovery example missing');
ensure(read('about.html').includes('<h1>Better ways to manage commercial opportunities.</h1>') && read('about.html').includes(`src="${logoRoot}.svg"`),'About is missing the brand promise or Pact emblem');
ensure(read('about.html').includes('href="https://www.linkedin.com/in/injamhaq/"'),'Founder LinkedIn missing');
const manifest = JSON.parse(read('site.webmanifest'));
ensure(manifest.theme_color === '#0B1933' && manifest.background_color === '#FFFFFF',
  'Manifest must use Midnight and white');
ensure(manifest.icons.length === 2 && [192, 512].every(size => manifest.icons.some(icon =>
  icon.src === `${logoRoot}-${size}.png` && icon.sizes === `${size}x${size}`)),
  'Manifest must reference both Pact app icon sizes');
for (const icon of manifest.icons) ensure(exists(icon.src.replace(/^\//,'')),'Manifest icon missing '+icon.src);
const handoff = read('assets/examples/mercopact-pilot-handoff-example.csv');
ensure(handoff.trim().split(/\r?\n/).length===3 && handoff.includes('Outreach approval,Latest response,Example owner,Next action,Due'),'Pilot handoff sample fields missing');
const csv = read('assets/examples/mercopact-account-register-example.csv');
ensure(csv.trim().split(/\r?\n/).length===3 && /JuteBag.*https:\/\/www\.jutebag/.test(csv) && /Jutexpo.*https:\/\/www\.jutexpo/.test(csv),'Sample account register does not match the preview');
ensure(!/fetch\s*\(|XMLHttpRequest|sendBeacon|formsubmit/i.test(form),'Draft preparation must not transmit data');
ensure(contact.includes('data-prepare disabled') && contact.includes('<noscript>') && contact.includes('https://wa.me/'),'No-JS contact fallback missing');
ensure(!/<form[^>]+(?:action|method)=/i.test(contact),'Contact form must have no submission endpoint');
ensure(contact.includes('id="email-draft"') && contact.includes('id="whatsapp-draft"'), 'Contact must provide both draft options');
ensure(!pricing.includes('<form') && pricing.includes('id="request-scope"'), 'Pricing must route to the shared contact form while retaining the existing enquiry anchor');
const offerComparison = pricing.match(/<nav class="starting-offers"[\s\S]*?<\/nav>/)?.[0] || '';
for(const price of ['$600', '$1,250', '$3,000']) ensure(offerComparison.includes(price), 'Starting price missing from the comparison: '+price);
ensure(brief.includes('within five business days of shortlist delivery') && terms.includes('within five business days of shortlist delivery'), 'Brief and terms must use the same correction window');
const softwareExample = read('sample-uk-software-partners.html');
ensure(softwareExample.includes('https://www.infinigate.com/uk/become-a-vendor/') && softwareExample.includes('https://www.infinigate.com/uk/vendors/') && softwareExample.includes('No outreach took place.'), 'Software example must cite evidence and identify its status');
for(const id of ['name','company','email','product','package'])ensure(contact.includes('id="'+id+'"'),'Enquiry field missing: '+id);
for(const [slug,label] of [['brief','Buyer Development Brief'],['development-pilot','Buyer Development Pilot'],['outreach-sprint','Buyer Outreach Sprint'],['ongoing','Managed Buyer Development'],['quote-follow-up','Export Quote &amp; Sample Sprint'],['recovery','Export Quote &amp; Sample Sprint'],['specialist','Specialist project']]) {
  ensure(form.includes(slug) && contact.includes('<option>'+label+'</option>'),'Offer preselection mismatch '+slug);
}
const sampleScope = read('sample-project-scope.html');
ensure(sampleScope.includes('Illustrative scope') && sampleScope.includes('20 ranked companies') && (sampleScope.match(/\$1,500/g)||[]).length===2,'Sample scope must match current Pilot terms');
ensure(sampleScope.includes('href="/contact/?package=development-pilot">Request a Pilot scope'), 'The sample Pilot header must select the Pilot');
ensure(pricing.includes('href="/sample-project-scope.html"'),'Shareable project scope missing from Pricing');
ensure(pricing.includes('Choose up to 12 priority accounts') && terms.includes('Ruled-out companies do not count toward the 20'),'Pilot account count needs aligned terms');
ensure(managed.includes('id="sample-weekly-report"') && managed.includes('href="/assets/examples/mercopact-weekly-report-example.csv"'),'Monthly proof is missing');
const weekly = read('assets/examples/mercopact-weekly-report-example.csv');
ensure(weekly.trim().split(/\r?\n/).length===4 && weekly.includes('Example owner,Example due date,Next action'),'Weekly report needs an owner and due date');
ensure(read('opportunity-recovery/index.html').includes('Discuss one stalled enquiry'),'The stalled-enquiry action is missing');
const sitemap=read('sitemap.xml'),urls=[...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]);
const pageLinks = new Map();
for (const url of urls) {
  const pathname = new URL(url).pathname;
  const file = routes.get(pathname) || pathname.slice(1);
  const source = read(file);
  const included = source.match(/include_relative\s+(\S+)\s*%}/)?.[1];
  const html = included ? read(included) : source;
  const links = Array.from(html.matchAll(/<a\b[^>]*?\shref="([^"]+)"/gi), match => new URL(match[1], url));
  pageLinks.set(pathname, links.filter(link => link.origin === 'https://mercopact.com').map(link => link.pathname));
}
const reachable = new Set(['/']);
for (const pathname of reachable) {
  for (const target of pageLinks.get(pathname) || []) {
    if (pageLinks.has(target)) reachable.add(target);
  }
}
for (const pathname of pageLinks.keys()) ensure(reachable.has(pathname), 'No visitor link from the homepage to '+pathname);
ensure(urls.length===38,'Preserve public sitemap routes and add both campaign pages');
ensure(!urls.some(url => url.includes('global-buyer-pilot') || url.includes('sample-india-packaging')), 'Sitemap must omit migrated or archived URLs');
ensure(urls.length===new Set(urls).size,'Duplicate sitemap URLs');
for(const url of urls){const u=new URL(url);ensure(u.hostname==='mercopact.com','Foreign sitemap domain');const mapped = routes.get(u.pathname)||u.pathname.slice(1); ensure(exists(mapped),'Missing sitemap page '+u.pathname);const wrapper=read(mapped); const include=wrapper.match(/include_relative\s+(\S+)/)?.[1];ensure((include?read(include):wrapper).includes('rel="canonical" href="'+url+'"'),'Canonical mismatch '+u.pathname);}
for(const page of nested)ensure(urls.includes('https://mercopact.com/'+page.replace('index.html','')),'Missing nested sitemap '+page);
ensure((sitemap.match(/<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/g)||[]).length===urls.length,'Invalid lastmod values');
const config=read('_config.yml');for(const excluded of ['operations','audits','mercopact-logo-layout-perfect','scripts','README.md','QA-REPORT.md','qa-browser.json','qa-static.json'])ensure(config.includes('  - '+excluded+'\n'),'Internal files must remain excluded: '+excluded);
ensure(!config.includes('include:'),'Unexpected publication override');
ensure(read('404.html').includes('noindex,follow'),'404 must not be indexed');
ensure(!read('assets/css/responsive.css').includes('top:calc(100% + 339px)'),'Brittle mobile CTA offset');
console.log('MERCOPACT trust-integrity checks passed:',checks);

for(const f of ['quote-follow-up-system/index.html','ongoing-support/index.html','demo/index.html','faq/index.html','sample-system-scope/index.html','sample-monthly-review/index.html'])
 ensure(pages.includes(f), 'New sales page missing from validation '+f);
ensure(read('demo/index.html').includes('fixed examples in your browser') && read('assets/js/sales-demo.js').includes('Draft for human approval'), 'Demonstration must disclose simulation and preserve approval');
for(const [slug,label] of [['sales-system','Quote Follow-Up System'],['system-support','Sales System Support']])
 ensure(form.includes(slug) && contact.includes('<option>'+label+'</option>'), 'System enquiry preselection missing '+slug);
for(const f of ['index.html','packages.html','terms.html','quote-follow-up-system/index.html'])
 ensure(read(f).includes('$3,000') && read(f).includes('$999'), 'System prices must align '+f);
