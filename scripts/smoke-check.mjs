import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const exists=p=>fs.existsSync(path.join(root,p));
let passed=0,failed=0;
function check(ok,label){if(ok){passed++;console.log('PASS '+label)}else{failed++;console.error('FAIL '+label)}}
const html=read('index.html'),css=read('style.css'),js=read('app.js'),sw=read('sw.js'),manifest=JSON.parse(read('manifest.webmanifest')),cloud=read('supabase-cloud.js'),supabaseConfig=read('supabase-config.js'),supabaseSql=read('supabase-setup.sql');
check((html.match(/<html\b/g)||[]).length===1&&(html.match(/<\/html>/g)||[]).length===1,'one complete HTML document');
check(html.includes('lang="ar" dir="rtl"')&&html.includes('CROWN · MAISON DE PARFUM'),'Arabic RTL and store identity');
const requiredSections=['home','siteIndex','oils','catalog','blend','oud','gifts','advisor','requests','admin','visit'];
check(requiredSections.every(id=>new RegExp(`id=["']${id}["']`).test(html)),'all primary store sections and index exist');
check(html.includes('فهرس')&&html.includes('index-grid')&&html.includes('الزيوت العطرية'),'visible index directory and oils-first entry');
check(['oilOrderType','oilOrderSize','oilOrderPrice','addOilOrder'].every(id=>html.includes(`id="${id}"`))&&js.includes('OIL_SPRAY_PRICE')&&js.includes('function addOilOrder()'),'oil size picker and both documented pricing tables are interactive');
const localStyles=[...html.matchAll(/<link[^>]+href="([^"]+\.css(?:\?[^"]*)?)"/g)].map(m=>m[1]).filter(v=>!/^https?:\/\//i.test(v));check(localStyles.length===1&&localStyles[0].startsWith('style.css?v=royal-night-20261229-v'),'single canonical local stylesheet');
check((html.match(/<script[^>]+src=/g)||[]).length===4&&html.includes('src="app.js?v=royal-pages-20261228"')&&html.includes('src="ai-service.js?v=royal-entry-20261228"')&&html.includes('src="supabase-config.js?v=cloud-activation-20261229-v1"')&&html.includes('src="supabase-cloud.js?v=cloud-activation-20261229-v1"'),'canonical storefront, AI and Supabase scripts are loaded exactly once');
const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);check(new Set(ids).size===ids.length,'no duplicate static HTML ids');
const anchors=[...html.matchAll(/href="#([^"]+)"/g)].map(m=>m[1]);const idSet=new Set(ids);check(anchors.every(id=>idSet.has(id)),'all in-page links point to real sections');
const localRefs=[...html.matchAll(/(?:src|href)="([^"#][^"]*)"/g)].map(m=>m[1].split('?')[0]).filter(v=>!/^https?:\/\//i.test(v)&&!v.startsWith('mailto:')&&!v.startsWith('tel:')&&!v.startsWith('javascript:'));
check(localRefs.every(v=>exists(v)),'all local HTML assets exist');
check(css.includes('assets/images/pyramid-palace.svg')&&exists('assets/images/pyramid-palace.svg'),'royal hero image exists');
check(css.includes('@media(max-width:520px)')&&css.includes('grid-template-columns:repeat(2,minmax(0,1fr))'),'mobile layout and two-column product cards');
check(js.includes("mamlaka_products")&&js.includes("mamlaka_cart")&&js.includes("mamlaka_wishlist"),'preserve existing localStorage keys');
check(js.includes('addInquiryToCart')&&js.includes('السعر بعد التأكيد')&&js.includes('لا يمكن تحديده حتى تأكيد الأسعار'),'unreviewed items can be requested without inventing prices');
check(js.includes("if(!el)return")&&js.includes("?.addEventListener"),'guard missing DOM elements and optional controls');
check(js.includes('legacy-cart-')&&js.includes('x.quantity')&&js.includes("if(t.id==='cartBackdrop')"),'migrate older cart entries safely and allow closing the cart by tapping the backdrop');
check(html.includes('<a href="#admin">الإدارة</a>')&&html.includes('id="admin"'),'administration page is linked from the main navigation');
check(['adminProductSearch','adminCatalogType','adminProductList','exportImageMap'].every(id=>html.includes(`id="${id}"`))&&js.includes('function renderAdminProducts()'),'catalog image manager can search, preview, and export image links');
check(js.includes('data-save-image')&&js.includes('data-image-search')&&js.includes('mamlaka_oil_images_v1'),'image assignment supports products and oil references with local persistence');
check(js.includes('function notesMarkup(p)')&&js.includes('مقدمة العطر')&&js.includes('قلب العطر')&&js.includes('قاعدة العطر'),'fragrance detail displays top, heart, and base notes when documented');
check(js.includes('function enrichFragrance(p)')&&js.includes("notesStatus==='verified-brand-source'")&&js.includes('referenceImage'),'matching product names can reuse verified reference images and sourced notes without inventing data');
check(js.includes('أحجام العبوة الأصلية حسب المصدر')&&js.includes('مرجع إضافي')&&js.includes('العلامة التجارية')&&js.includes('مصدر صورة العبوة'),'product details distinguish original bottle sizes, brand identity, notes and image sources');
check(html.includes('id="adminQualityMetrics"')&&js.includes('function renderAdminProducts()')&&js.includes('مؤكد التوفر'),'admin page reports image, note, source, review, and availability coverage');
check(css.includes('.admin-quality-metrics')&&css.includes('.quality-note'),'catalog quality metrics have responsive readable styling');
check(manifest.display==='standalone'&&Array.isArray(manifest.icons)&&manifest.icons.length>=2&&manifest.icons.every(icon=>exists(icon.src)),'PWA manifest and every declared icon file are valid');
const shellStart=sw.indexOf('const SHELL=['),shellEnd=sw.indexOf('];',shellStart);
const shellEntries=shellStart>=0&&shellEnd>shellStart?[...sw.slice(shellStart+13,shellEnd).matchAll(/'([^']+)'/g)].map(m=>m[1]):[];
const shellPaths=shellEntries.map(v=>v.split('?')[0].startsWith('./')?v.split('?')[0].slice(2):v.split('?')[0]);
check(shellEntries.length>0&&new Set(shellEntries).size===shellEntries.length,'PWA offline shell has entries without duplicate URLs');
check(shellPaths.every(exists),'every PWA offline shell asset exists in the repository');
check(['./index.html','./style.css?v=royal-night-20261229-v12','./supabase-config.js?v=cloud-activation-20261229-v1','./supabase-cloud.js?v=cloud-activation-20261229-v1','./app.js?v=royal-pages-20261228','./ai-service.js?v=royal-entry-20261228','./manifest.webmanifest?v=store-controls-20261229-v13'].every(v=>shellEntries.includes(v)),'PWA offline shell references the current page, styles, Supabase, AI and manifest');
check(cloud.includes("getElementById('siteControlCenter')")&&cloud.includes('authorizeAdmin')&&cloud.includes('uploadImage')&&cloud.includes('mamlaka_settings'),'Supabase cloud controls attach to the real admin panel and enforce admin checks');
check(cloud.includes('Storage.prototype.removeItem')&&cloud.includes('Storage.prototype.clear')&&cloud.includes("JSON.stringify({__deleted:true})"),'cloud sync propagates localStorage removals and clear operations');
check(supabaseSql.includes('Admins can read Mamlaka products')&&supabaseSql.includes('Public and admins can read Mamlaka settings')&&supabaseSql.includes('public and admins can read app settings')&&!supabaseSql.includes('for select to anon, authenticated using (true)'),'Supabase setup SQL restricts legacy product JSON and consolidates public settings policies');
check(supabaseConfig.includes('sb_publishable_')&&!/(?:service_role|sb_secret_)\\s*[:=]/i.test(supabaseConfig),'browser Supabase configuration uses a publishable key only');

check(exists('ai-service.js')&&js.includes('advisorAskAI')&&!js.includes('advisorVoice')&&!html.includes('advisorVoice')&&html.includes('id="advisorQuestion"'),'AI concierge is text-only with safe service configuration and no voice controls');
check(html.includes('id="kingdomGate"')&&html.includes('دخول المملكة')&&html.includes('id="enterKingdom"'),'royal entry gate and explicit enter action exist');
check(js.includes('function initKingdomNavigation()')&&js.includes("$('main > section')")&&js.includes("document.body.classList.add('kingdom-routed')")&&css.includes('.kingdom-routed main>section.is-active'),'main sections navigate one at a time');
check(!html.includes('<audio')&&!html.includes('<video')&&!html.includes('advisorVoice')&&!js.includes('SpeechRecognition')&&js.includes('function bindAmbientMusic()')&&js.includes('AudioContext')&&js.includes('ambientMusic.stop()'),'music is opt-in, low-volume Web Audio and has no autoplay, audio files, or microphone access');

check(['category-advisor.svg','category-search.svg','category-contact.svg','category-admin.svg'].every(file=>html.includes(file)&&exists('assets/images/'+file)),'all directory sections have dedicated artwork');

check(js.includes("function initKingdomNavigation()")&&js.includes("data-kingdom-action")&&js.includes("section-toolbar"),'each route receives its own working page navigation');
check(css.includes('body.kingdom-routed .site-header')&&css.includes('body.kingdom-routed .site-footer')&&css.includes('body.kingdom-routed main>section.is-active'),'isolated pages hide all unrelated site sections and shared chrome');
check(js.includes("section.setAttribute('aria-hidden',String(!active))")&&js.includes("history.replaceState"),'section routing handles invalid destinations and accessibility state');
check(js.includes("boot('buttons',bind)")&&js.includes("boot('catalog',()=>{loadData();})"),'startup isolates failures so one module cannot disable all page controls');
check(html.includes('app.js?v=royal-pages-20261228')&&sw.includes('./app.js?v=royal-pages-20261228'),'new JavaScript release is loaded by the page and PWA cache');

const products=JSON.parse(read('data/products.json'));const rows=Array.isArray(products)?products:products.products;
check(Array.isArray(rows)&&rows.length>0,'canonical product data loads');
const enrichedNames=new Map(rows.filter(p=>p.productType==='ready'&&p.sourceUrl).map(p=>[p.nameAr,p]));
check(enrichedNames.get('كريد أفنتوس')?.topNotes?.includes('Calabrian Bergamot')&&enrichedNames.get('ليبرا')?.heartNotes?.includes('Orange Flower Absolute'),'Creed Aventus and YSL Libre use exact official note pyramids');
check(enrichedNames.get('جادور')?.scentNotesProfile&&!enrichedNames.get('جادور')?.topNotes?.length&&enrichedNames.get('توم فورد بلاك أوركيد')?.scentNotesProfile&&!enrichedNames.get('توم فورد بلاك أوركيد')?.topNotes?.length,'do not invent three-tier note pyramids when the official source provides only key notes');
check(enrichedNames.get('كريد أفنتوس')?.image&&enrichedNames.get('توم فورد بلاك أوركيد')?.image,'new direct product images are assigned to the exact fragrance variant');
check(enrichedNames.get('سوفاج')?.scentNotesProfile&&enrichedNames.get('بكرات روج')?.topNotes?.includes('Jasmine'),'Dior Sauvage and Baccarat Rouge use official source-backed scent profiles');
check(enrichedNames.get('بلاك أوبيوم')?.scentNotesProfile&&enrichedNames.get('توباكو فانيليا')?.scentNotesProfile,'YSL Black Opium and Tom Ford Tobacco Vanille preserve official key-note profiles without invented pyramids');

const enriched=rows.filter(p=>p.notesStatus&&String(p.notesStatus).startsWith('verified')&&p.sourceUrl&&Array.isArray(p.topNotes)&&Array.isArray(p.heartNotes)&&Array.isArray(p.baseNotes));
check(enriched.length>=10,'source-backed fragrance records include structured note pyramids and traceable source URLs');
check(rows.filter(p=>p.imageSource&&p.image).length>=6,'selected product images include explicit image-source provenance');

const pids=rows.map(p=>String(p.id||'')).filter(Boolean);check(pids.length===rows.length&&new Set(pids).size===pids.length,'canonical product ids are present and unique');
const oil=JSON.parse(read('oil-catalog-public.json'));check(Array.isArray(oil.products)&&oil.products.length>0&&oil.products.every(p=>p.supplierCatalogItem===true),'supplier oil references remain in their dedicated source file');
for(const file of ['app.js','sw.js','supabase-config.js','supabase-cloud.js']){try{execFileSync(process.execPath,['--check',path.join(root,file)],{stdio:'pipe'});check(true,`${file} syntax`)}catch{check(false,`${file} syntax`)}}
check(css.includes('pyramid-palace.svg')&&exists('assets/images/pyramid-palace.svg'),'illuminated pyramid palace artwork is present');
check(js.includes('tomb-door-overlay')&&js.includes('index-card'),'directory stones open animated tomb chambers');
check(css.includes('.tomb-door-frame')&&css.includes('.index-card:hover'),'stone doors and illuminated hover treatment are styled');
check(!html.includes('site-unified.css')&&!html.includes('royal-rebirth.css')&&!html.includes('site-catalog.bundle.js'),'no old duplicate stylesheet or bundle is loaded');
check(html.includes('id="siteControlCenter"')&&['settingTheme','settingFontScale','settingContentWidth','settingImageFit','settingDensity','settingCorners'].every(id=>html.includes(`id="${id}"`)),'store control center exposes all appearance controls');
check(js.includes('function bindSettings()')&&js.includes('localStorage.setItem(KEYS.settings')&&js.includes('resetSiteSettings'),'appearance settings apply live, persist locally, and can be reset');
check(css.includes('.control-center')&&css.includes('@media(max-width:520px)'),'appearance control center has responsive mobile styling');
console.log(`\n${passed} passed; ${failed} failed.`);if(failed)process.exitCode=1;
