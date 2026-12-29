'use strict';
(() => {
  const $ = (s, root=document) => root.querySelector(s);
  const $$ = (s, root=document) => [...root.querySelectorAll(s)];
  const KEYS = {products:'mamlaka_products', cart:'mamlaka_cart', wish:'mamlaka_wishlist', settings:'mamlaka_settings', oilImages:'mamlaka_oil_images_v1'};
  const WA = '201272776928';
  const PRICE = {3:50,5:75,10:100,22:130,30:150,50:200,100:450};
  const OIL_PRICE = {3:50,5:75,10:100,22:130,30:150,50:200,100:450};
  const OIL_SPRAY_PRICE = {30:100,50:150,100:300};
  const state = {products:[], oilRefs:[], cart:[], wish:[], oilLimit:24, productLimit:20, oilQuery:'', productQuery:'', productGender:'all', productStatus:'all', oilCategory:'all', activeProduct:null, toastTimer:null, adminQuery:'', adminType:'all', adminLimit:20};
  const esc = v => String(v ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const money = n => Number.isFinite(Number(n)) ? `${Number(n).toLocaleString('ar-EG')} ج.م` : 'غير محدد';
  const normalizePhone = v => String(v||'').replace(/\D/g,'').replace(/^0/,'20');
  function toast(message){const el=$('#toast');if(!el)return;el.textContent=message;el.hidden=false;clearTimeout(state.toastTimer);state.toastTimer=setTimeout(()=>{if(el)el.hidden=true;},3600);}
  function whatsapp(message){const url=`https://wa.me/${WA}?text=${encodeURIComponent(message)}`;window.open(url,'_blank','noopener,noreferrer');}
  function productId(p){return String(p?.id||p?.sku||p?.nameAr||p?.nameEn||'');}
  function productName(p){return p?.nameAr||p?.nameEn||'منتج يحتاج تسمية';}
  function normalizeFragranceName(v){return String(v||'').toLocaleLowerCase('ar').normalize('NFKD').replace(/[\u064B-\u065F\u0670]/g,'').replace(/[أإآٱ]/g,'ا').replace(/[ى]/g,'ي').replace(/[ة]/g,'ه').replace(/[^\p{L}\p{N}]+/gu,' ').trim().replace(/\s+/g,' ');}
  function fragranceReference(p){const names=[p?.nameAr,p?.nameEn].filter(Boolean).map(normalizeFragranceName).filter(Boolean);let best=null,score=0;for(const r of state.oilRefs){if(!r||r.supplierCatalogItem!==true)continue;const keys=[r.nameAr,r.nameEn].filter(Boolean).map(normalizeFragranceName);let s=0;for(const a of names)for(const b of keys){if(a===b)s=Math.max(s,100);else if(a.length>=5&&b.length>=5&&(a.startsWith(b)||b.startsWith(a)))s=Math.max(s,65);}const quality=(r.image?4:0)+(r.notesStatus==='verified-brand-source'?2:0)+(r.topNotes?.length||r.heartNotes?.length||r.baseNotes?.length?1:0);const bestQuality=best?((best.image?4:0)+(best.notesStatus==='verified-brand-source'?2:0)+(best.topNotes?.length||best.heartNotes?.length||best.baseNotes?.length?1:0)):-1;if(s>score||(s===score&&s>0&&quality>bestQuality)){score=s;best=r;}}return score>=65?best:null;}
  function enrichFragrance(p){const r=fragranceReference(p);if(!r)return p;const verified=r.notesStatus==='verified-brand-source';return {...p,image:p.image||r.image||'',topNotes:p.topNotes?.length?p.topNotes:(verified?r.topNotes||[]:[]),heartNotes:p.heartNotes?.length?p.heartNotes:(verified?r.heartNotes||[]:[]),baseNotes:p.baseNotes?.length?p.baseNotes:(verified?r.baseNotes||[]:[]),scentNotesProfile:p.scentNotesProfile||(verified?r.scentNotesProfile||'':''),family:p.family&&p.family!=='غير محدد'?p.family:(verified?r.family:p.family),scentNature:p.scentNature|| (verified?r.scentNature||'':''),sourceUrl:p.sourceUrl|| (verified?r.sourceUrl||'':''),imageSourceUrl:p.imageSourceUrl||r.imageSourceUrl||'',referenceImage:Boolean(p.referenceImage||r.referenceImage),notesStatus:p.notesStatus||r.notesStatus||'needs-review',notesConfidence:p.notesConfidence||r.notesConfidence||'',imageDisclaimer:p.imageDisclaimer||r.imageDisclaimer||'',notesDisclaimer:p.notesDisclaimer||r.notesDisclaimer||''};}
  function noteList(values){return Array.isArray(values)?values.filter(Boolean):[];}
  function notesMarkup(p){const top=noteList(p.topNotes),heart=noteList(p.heartNotes),base=noteList(p.baseNotes);const profile=String(p.scentNotesProfile||'').trim();const hasStructured=top.length||heart.length||base.length;const generic=/غير محدد|غير متاح|لم تُخمن|لم يتم توثيق|لا تتضمن|تحتاج إلى مصدر|needs review/i;let html='';if(hasStructured){html=`<div class="note-pyramid"><h3>الهرم العطري</h3><div class="note-levels">${[["مقدمة العطر",top,"top"],["قلب العطر",heart,"heart"],["قاعدة العطر",base,"base"]].map(([title,items,cls])=>`<section class="note-level ${cls}"><b>${title}</b><p>${items.length?items.map(esc).join(' · '):'غير موثقة لهذا الإصدار'}</p></section>`).join('')}</div></div>`;}else if(profile&&!generic.test(profile)){html=`<div class="note-pyramid"><h3>النوتات العطرية</h3><p class="note-profile">${esc(profile)}</p></div>`;}else{html='<div class="note-pyramid notes-missing"><h3>النوتات العطرية</h3><p>النوتات العليا والوسطى والقاعدية غير موثقة لهذا الاسم حتى الآن. لن نعرض نوتات تخمينية.</p></div>';}const family=p.family&&p.family!=='غير محدد'&&!generic.test(p.family)?`<p class="scent-family"><b>العائلة العطرية:</b> ${esc(p.family)}</p>`:'';const nature=p.scentNature&&!generic.test(p.scentNature)?`<p class="scent-nature"><b>طابع الرائحة:</b> ${esc(p.scentNature)}</p>`:'';const sourceUrl=p.sourceUrl||p.notesSource||'';const source=sourceUrl&&/^https?:\/\//i.test(sourceUrl)?`<a class="note-source" href="${esc(sourceUrl)}" target="_blank" rel="noopener noreferrer">مصدر النوتات والبيانات</a>`:'';const imageSource=p.imageSource&&p.imageSource!==sourceUrl&&/^https?:\/\//i.test(p.imageSource)?`<a class="note-source" href="${esc(p.imageSource)}" target="_blank" rel="noopener noreferrer">مصدر صورة العبوة</a>`:'';const secondary=p.secondarySource&&/^https?:\/\//i.test(p.secondarySource)?`<a class="note-source" href="${esc(p.secondarySource)}" target="_blank" rel="noopener noreferrer">مرجع إضافي</a>`:'';const originalSizes=Array.isArray(p.originalSizes)&&p.originalSizes.length?`<p class="scent-family"><b>أحجام العبوة الأصلية حسب المصدر:</b> ${p.originalSizes.map(esc).join(' · ')}</p>`:'';const brand=p.brand&&p.brand!=='غير محدد'?`<p class="scent-family"><b>العلامة التجارية:</b> ${esc(p.brand)}${p.gender&&p.gender!=='غير محدد'?' · '+esc(p.gender):''}</p>`:'';const disclaimer=p.notesDisclaimer?`<p class="note-disclaimer">${esc(p.notesDisclaimer)}</p>`:'';return `${html}${brand}${family}${nature}${originalSizes}<div class="note-footer">${p.notesConfidence?`<small>${esc(p.notesConfidence)}</small>`:''}${source}${secondary}${imageSource}</div>${disclaimer}`;}
  function isApproved(p){return p?.available===true && p?.needsReview!==true && p?.active!==false && (p?.price!=null || Object.values(p?.prices||{}).some(v=>Number(v)>0));}
  function typeName(p){return p?.productType==='oil'?'زيت عطري':p?.productType==='bakhoor'?'بخور':p?.productType==='gift'?'هدية':'عطر';}
  function bottle(){return '<div class="bottle-art" aria-hidden="true"></div>';}
  function imageMarkup(p){const src=String(p?.image||'').trim();if(src && !/via\.placeholder|placehold\.co|placeholder\.com/i.test(src))return `<img src="${esc(src)}" alt="${esc(productName(p))}" loading="lazy" onerror="this.hidden=true;this.nextElementSibling.hidden=false"><div class="bottle-fallback" hidden>${bottle()}</div>`;return bottle();}
  function getCart(){try{const v=JSON.parse(localStorage.getItem(KEYS.cart)||'[]');if(!Array.isArray(v))return [];return v.filter(x=>x&&typeof x==='object').map((x,i)=>{const amount=Number(x.price),valid=Number.isFinite(amount)&&amount>0,qty=Number(x.qty??x.quantity??1),id=String(x.id||x.productId||x.key||`legacy-cart-${i}`);return {key:String(x.key||x.id||x.productId||`legacy-cart-${i}`),id,name:String(x.name||x.nameAr||x.title||'منتج سابق يحتاج مراجعة'),nameEn:String(x.nameEn||''),size:String(x.size||x.ml||x.volume||'يحدد عند التأكيد'),price:valid?amount:null,qty:Number.isFinite(qty)?Math.max(1,Math.min(20,qty)):1,productType:String(x.productType||x.type||'ready'),inquiry:x.inquiry===true||!valid};});}catch{return []}}
  function getWish(){try{const v=JSON.parse(localStorage.getItem(KEYS.wish)||'[]');return Array.isArray(v)?v.map(x=>typeof x==='string'?x:String(x?.id||x?.productId||x?.key||'')).filter(Boolean):[]}catch{return []}}
  function saveCart(){localStorage.setItem(KEYS.cart,JSON.stringify(state.cart));updateCartCount();renderCart()}
  function saveWish(){localStorage.setItem(KEYS.wish,JSON.stringify(state.wish));updateWishCount()}
  function mergedProducts(raw){const rows=Array.isArray(raw)?raw:Array.isArray(raw?.products)?raw.products:[];const seen=new Set();return rows.filter(p=>{const id=productId(p);if(!id||seen.has(id))return false;seen.add(id);return true}).map(p=>({...p,id:productId(p)}));}
  async function loadData(){try{const [main,oil]=await Promise.all([fetch('data/products.json',{cache:'no-store'}),fetch('oil-catalog-public.json',{cache:'no-store'})]);if(!main.ok)throw new Error('تعذر تحميل كتالوج المنتجات');const mainJson=await main.json();state.products=mergedProducts(mainJson);if(oil.ok){const oj=await oil.json();state.oilRefs=Array.isArray(oj?.products)?oj.products:[];}try{const saved=JSON.parse(localStorage.getItem(KEYS.products)||'null');if(Array.isArray(saved))state.products=mergedProducts(saved);}catch{}try{const savedOils=JSON.parse(localStorage.getItem(KEYS.oilImages)||'{}');if(savedOils&&typeof savedOils==='object')state.oilRefs=state.oilRefs.map(p=>savedOils[productId(p)]?({...p,image:savedOils[productId(p)]}):p);}catch{}renderAll();}catch(err){console.error(err);state.products=[];state.oilRefs=[];renderAll();toast('تعذر تحميل الكتالوج. حدّث الصفحة بعد التأكد من الاتصال.');}}
  function renderAll(){renderOilCards();renderProductCards();renderAdminProducts();renderCart();updateCartCount();updateWishCount();const y=$('#year');if(y)y.textContent=String(new Date().getFullYear());}
  function renderOilCards(){const grid=$('#oilGrid');if(!grid)return;let rows=state.oilRefs.filter(p=>p&&p.supplierCatalogItem===true).map(enrichFragrance);const q=state.oilQuery.trim().toLocaleLowerCase('ar');if(q)rows=rows.filter(p=>[p.nameAr,p.nameEn,p.sku,p.family,p.scentNature].some(v=>String(v||'').toLocaleLowerCase('ar').includes(q)));if(state.oilCategory!=='all')rows=rows.filter(p=>p.supplierCategory===state.oilCategory);const total=rows.length;rows=rows.slice(0,state.oilLimit);$('#oilResultsLabel').textContent=`${total.toLocaleString('ar-EG')} مرجع عطري · المعروض ${rows.length.toLocaleString('ar-EG')}`;$('#oilLoadMore').hidden=rows.length>=total;if(!rows.length){grid.innerHTML='<div class="loading-card">لا توجد نتائج مطابقة. جرّب اسمًا آخر أو أرسل طلبك من قسم «طلب عطر غير موجود».</div>';return;}grid.innerHTML=rows.map(p=>{const name=productName(p);const available=isApproved(p);return `<article class="product-card"><div class="product-visual">${imageMarkup(p)}</div><div class="product-info"><span class="product-type">${esc(p.supplierCategory==='MEN'?'زيوت رجالي':p.supplierCategory==='WOMEN'?'زيوت حريمي':'زيوت شرقية')}</span><h3>${esc(name)}</h3><div class="product-info english" dir="ltr">${esc(p.nameEn||'')}</div><div class="product-meta">${esc(p.family||'العائلة العطرية تحتاج مراجعة')}</div><div class="product-status review">${available?'متاح بعد التأكيد':'مرجع عطري — التوفر يحتاج تأكيد'}</div><div class="product-actions"><button class="btn btn-outline" data-oil-detail="${esc(p.id)}">التفاصيل</button><button class="heart-btn" data-wish="${esc(p.id)}" aria-label="إضافة للمفضلة">${state.wish.includes(p.id)?'♥':'♡'}</button></div></div></article>`}).join('');}
  function renderProductCards(){const grid=$('#productGrid');if(!grid)return;let rows=state.products.filter(p=>p.productType!=='oil' && p.supplierCatalogItem!==true).map(enrichFragrance);const q=state.productQuery.trim().toLocaleLowerCase('ar');if(q)rows=rows.filter(p=>[p.nameAr,p.nameEn,p.brand,p.manufacturer,p.gender,p.family].some(v=>String(v||'').toLocaleLowerCase('ar').includes(q)));if(state.productGender!=='all')rows=rows.filter(p=>p.gender===state.productGender);if(state.productStatus==='available')rows=rows.filter(isApproved);if(state.productStatus==='review')rows=rows.filter(p=>!isApproved(p));const total=rows.length;rows=rows.slice(0,state.productLimit);$('#productResultsLabel').textContent=`${total.toLocaleString('ar-EG')} اسم في الكتالوج · المعروض ${rows.length.toLocaleString('ar-EG')}`;$('#productLoadMore').hidden=rows.length>=total;if(!rows.length){grid.innerHTML='<div class="loading-card">لا توجد نتائج مطابقة للبحث.</div>';return;}grid.innerHTML=rows.map(p=>{const ok=isApproved(p);return `<article class="product-card"><div class="product-visual">${imageMarkup(p)}</div><div class="product-info"><span class="product-type">${esc(typeName(p))}</span><h3>${esc(productName(p))}</h3><div class="product-info english" dir="ltr">${esc(p.nameEn||'')}</div><div class="product-meta">${esc(p.brand&&p.brand!=='غير محدد'?p.brand:p.gender||'')}${p.family&&p.family!=='غير محدد'?' · '+esc(p.family):''}</div><div class="product-status ${ok?'':'review'}">${ok?money(p.price??Object.values(p.prices||{}).find(v=>Number(v)>0)):'قيد مراجعة بيانات المتجر'}</div><div class="product-actions"><button class="btn ${ok?'btn-gold':'btn-outline'}" data-product-detail="${esc(p.id)}">${ok?'اختيار الحجم':'اطلب التحقق'}</button><button class="heart-btn" data-wish="${esc(p.id)}" aria-label="إضافة للمفضلة">${state.wish.includes(p.id)?'♥':'♡'}</button></div></div></article>`}).join('');}
  function openProduct(p, isOil=false){if(!p)return;p=enrichFragrance(p);state.activeProduct={...p,_isOil:isOil};const modal=$('#productModal'),content=$('#modalContent');if(!modal||!content)return;const ok=isApproved(p);const prices=p.prices&&typeof p.prices==='object'?p.prices:{};const options=Object.entries(isOil?OIL_PRICE:prices).filter(([k,v])=>Number(v)>0 && (isOil?Number(k)<=10:true));const priceOptions=options.length?options.map(([k,v])=>`<option value="${esc(k)}" data-price="${Number(v)}">${esc(k)} ${String(k).includes('ml')?'':'مل'} — ${money(v)}</option>`).join(''):'<option value="" data-price="">السعر يحتاج تأكيد</option>';const showBuy=ok&&options.length>0;content.innerHTML=`<div class="product-detail"><div class="detail-visual">${imageMarkup(p)}${p.referenceImage?'<small class="reference-image-label">صورة مرجعية للعبوة الأصلية</small>':''}</div><div class="detail-content"><span class="product-type">${esc(typeName(p))}</span><h2 id="modalTitle">${esc(productName(p))}</h2><p dir="ltr">${esc(p.nameEn||'')}</p><p>${esc(p.descriptionAr||p.dataStatus||p.scentNature||'تفاصيل إضافية تحتاج تأكيد المتجر.')}</p><p class="muted">الشركة: ${esc(p.brand&&p.brand!=='غير محدد'?p.brand:'غير محددة')} · الفئة: ${esc(p.gender||'غير محددة')}</p>${notesMarkup(p)}${p.imageDisclaimer?`<p class="note-disclaimer">${esc(p.imageDisclaimer)}</p>`:''}<button class="btn btn-outline full-width" type="button" data-image-search="${esc(productName(p))}">البحث عن صورة أصلية لهذا العطر</button>${showBuy?`<label>اختر الحجم والسعر<select id="detailSize">${priceOptions}</select></label><label>الكمية<input id="detailQty" type="number" min="1" max="20" value="1"></label><p class="detail-price" id="detailPrice"></p><button class="btn btn-gold full-width" id="addToCart">إضافة للسلة</button>`:`<p class="product-status review">هذا الاسم مسجل في الكتالوج، لكن السعر أو التوفر لم يعتمد بعد.</p><button class="btn btn-gold full-width" id="addInquiryToCart">أضف طلب التحقق إلى السلة</button><button class="btn btn-outline full-width" id="requestProduct">اسأل عنه مباشرة عبر واتساب</button>`}</div></div>`;modal.hidden=false;document.body.classList.add('locked');if(showBuy){const size=$('#detailSize'),price=$('#detailPrice');const update=()=>{const opt=size?.selectedOptions?.[0];if(price)price.textContent=opt?.dataset.price?`السعر: ${money(opt.dataset.price)}`:'السعر يحتاج تأكيد';};size?.addEventListener('change',update);update();$('#addToCart')?.addEventListener('click',()=>{const opt=size?.selectedOptions?.[0],amount=Number(opt?.dataset.price),qty=Math.max(1,Math.min(20,Number($('#detailQty')?.value)||1));if(!Number.isFinite(amount)||amount<=0){toast('السعر غير معتمد بعد.');return;}const id=productId(p),sizeName=size.value;const key=`${id}:${sizeName}`;const existing=state.cart.find(x=>x.key===key);if(existing)existing.qty+=qty;else state.cart.push({key,id,name:productName(p),nameEn:p.nameEn||'',size:sizeName,price:amount,qty,productType:p.productType||'ready'});saveCart();closeProduct();openCart();toast('أُضيف المنتج إلى السلة.');});}else {$('#addInquiryToCart')?.addEventListener('click',()=>{const id=productId(p),key=`inquiry:${id}`;const existing=state.cart.find(x=>x.key===key);if(existing)existing.qty+=1;else state.cart.push({key,id,name:productName(p),nameEn:p.nameEn||'',size:'يحدد بعد التأكيد',price:null,qty:1,productType:p.productType||'ready',inquiry:true});saveCart();closeProduct();openCart();toast('أُضيف طلب التحقق إلى السلة دون اختلاق سعر.');});$('#requestProduct')?.addEventListener('click',()=>whatsapp(`أرجو التحقق من توفر وسعر المنتج التالي:\nالاسم: ${productName(p)}\nالاسم الإنجليزي: ${p.nameEn||'غير محدد'}\nالنوع: ${typeName(p)}\nأرجو تأكيد السعر والتوفر قبل الطلب.`));}}
  function closeProduct(){const modal=$('#productModal');if(modal)modal.hidden=true;document.body.classList.remove('locked');state.activeProduct=null;}
  function openCart(){const b=$('#cartBackdrop');if(b){b.hidden=false;document.body.classList.add('locked');renderCart();}}
  function closeCart(){const b=$('#cartBackdrop');if(b)b.hidden=true;document.body.classList.remove('locked');}
  function renderCart(){const el=$('#cartItems');if(!el)return;if(!state.cart.length){el.innerHTML='<div class="loading-card">السلة فارغة حاليًا. اختر منتجًا معتمدًا لإضافته.</div>';}else{el.innerHTML=state.cart.map(x=>`<div class="cart-line"><div><b>${esc(x.name)}</b><small>${esc(x.size)} · ${x.inquiry||!Number.isFinite(Number(x.price))?'السعر بعد التأكيد':money(x.price)+' للقطعة'}</small><small>الإجمالي: ${x.inquiry||!Number.isFinite(Number(x.price))?'يحدد بعد التأكيد':money(x.price*x.qty)}</small></div><div class="quantity-controls"><button data-qty="-1" data-key="${esc(x.key)}" aria-label="تقليل الكمية">−</button><span>${x.qty}</span><button data-qty="1" data-key="${esc(x.key)}" aria-label="زيادة الكمية">+</button><button data-remove="${esc(x.key)}" aria-label="حذف المنتج">×</button></div></div>`).join('');}const hasUnknown=state.cart.some(x=>x.inquiry||!Number.isFinite(Number(x.price)));const total=state.cart.reduce((sum,x)=>sum+(Number.isFinite(Number(x.price))?Number(x.price)*Number(x.qty):0),0);if($('#cartTotal'))$('#cartTotal').textContent=hasUnknown?'يحدد بعد تأكيد المنتجات':money(total);}
  function updateVisitCount(){
    const key='mamlaka_visit_count_v1',sessionKey='mamlaka_visit_session_v1';
    let count=0;
    try{
      count=Math.max(0,Number(localStorage.getItem(key))||0);
      if(sessionStorage.getItem(sessionKey)!=='1'){
        count+=1;
        localStorage.setItem(key,String(count));
        sessionStorage.setItem(sessionKey,'1');
      }
    }catch(error){console.warn('[Mamlaka visit counter]',error);}
    const output=$('#visitCount');
    if(output)output.textContent=count.toLocaleString('ar-EG');
  }
  function updateCartCount(){const n=state.cart.reduce((sum,x)=>sum+Number(x.qty||1),0);if($('#cartCount'))$('#cartCount').textContent=String(n);if($('#sectionCartCount'))$('#sectionCartCount').textContent=String(n);}
  function updateWishCount(){if($('#wishCount'))$('#wishCount').textContent=String(state.wish.length);const count=$('#sectionWishCount');if(count)count.textContent=String(state.wish.length);}
  function toggleWish(id){const i=state.wish.indexOf(id);if(i>=0)state.wish.splice(i,1);else state.wish.push(id);saveWish();renderOilCards();renderProductCards();toast(i>=0?'أزيل من المفضلة':'أضيف إلى المفضلة');}
  function showWishlist(){const ids=new Set(state.wish);const rows=[...state.products,...state.oilRefs].filter(p=>ids.has(productId(p)));if(!rows.length){toast('قائمة المفضلة فارغة.');return;}const names=rows.map(p=>`• ${productName(p)}${isApproved(p)?' — '+money(p.price):' — يحتاج تأكيد السعر والتوفر'}`).join('\n');whatsapp(`قائمة المنتجات التي أريد الاستفسار عنها:\n${names}`);}
  function sendCheckout(){if(!state.cart.length){toast('السلة فارغة.');return;}const name=$('#customerName')?.value.trim()||'غير مذكور',phone=$('#customerPhone')?.value.trim()||'غير مذكور',address=$('#customerAddress')?.value.trim()||'غير مذكور';const lines=state.cart.map(x=>`• ${x.name} — ${x.size} — عدد ${x.qty} — ${x.inquiry||!Number.isFinite(Number(x.price))?'السعر والتوفر يحتاجان تأكيدًا':money(x.price*x.qty)}`).join('\n');const hasUnknown=state.cart.some(x=>x.inquiry||!Number.isFinite(Number(x.price)));const total=state.cart.reduce((sum,x)=>sum+(Number.isFinite(Number(x.price))?x.price*x.qty:0),0);whatsapp(`طلب من متجر مملكة العطور\nالاسم: ${name}\nهاتف العميل: ${phone}\nالعنوان: ${address}\n\n${lines}\n\nالإجمالي التقديري: ${hasUnknown?'لا يمكن تحديده حتى تأكيد الأسعار':money(total)}\nأرجو تأكيد التوفر والسعر النهائي قبل تجهيز الطلب.`);}
  function updateOilOrder(){const type=$('#oilOrderType')?.value||'concentrated',size=$('#oilOrderSize');if(!size)return;const table=type==='spray'?OIL_SPRAY_PRICE:OIL_PRICE;const current=size.value;size.innerHTML=Object.keys(table).map(ml=>`<option value="${ml}">${ml} مل</option>`).join('');if(Object.hasOwn(table,current))size.value=current;const amount=table[size.value];const price=$('#oilOrderPrice');if(price)price.textContent=money(amount);return {type,size:Number(size.value),price:amount};}
  function addOilOrder(){const item=updateOilOrder();if(!item||!Number.isFinite(item.price)){toast('تعذر تحديد سعر الحجم المختار.');return;}const name=$('#oilOrderName')?.value.trim()||'رائحة يحددها العميل';const qty=Math.max(1,Math.min(20,Number($('#oilOrderQty')?.value)||1));const typeName=item.type==='spray'?'زيت فقط ورش':'زيت مركز للتركيب';const key=`custom-oil:${item.type}:${item.size}:${name.toLocaleLowerCase('ar')}`;const old=state.cart.find(x=>x.key===key);if(old)old.qty+=qty;else state.cart.push({key,id:key,name:`${typeName} — ${name}`,size:`${item.size} مل`,price:item.price,qty,productType:'oil',inquiry:false});saveCart();openCart();toast('أُضيف الزيت بالسعر المسجل للحجم. يؤكد المتجر التوفر النهائي.');}
  function adminRows(){const rows=[];if(state.adminType!=='oil')state.products.forEach(p=>rows.push({...p,_catalog:'ready',_key:productId(p)}));if(state.adminType!=='ready')state.oilRefs.filter(p=>p&&p.supplierCatalogItem===true).forEach(p=>rows.push({...p,_catalog:'oil',_key:productId(p)}));const q=state.adminQuery.trim().toLocaleLowerCase('ar');return rows.filter(p=>!q||[p.nameAr,p.nameEn,p.brand,p.sku].some(v=>String(v||'').toLocaleLowerCase('ar').includes(q)));}
  function renderAdminProducts(){const list=$('#adminProductList');if(!list)return;const all=adminRows(),rows=all.slice(0,state.adminLimit);const count=all.filter(p=>String(p.image||'').trim()).length;const counter=$('#adminImageCount');if(counter)counter.textContent=`${count.toLocaleString('ar-EG')} صورة مرتبطة من أصل ${all.length.toLocaleString('ar-EG')} اسم في نتائج العرض`;const mainRows=state.products,oilRows=state.oilRefs.filter(p=>p&&p.supplierCatalogItem===true),catalog=[...mainRows,...oilRows];const metricData=[['صور مرتبطة',catalog.filter(p=>String(p.image||'').trim()).length],['مصادر صور مسجلة',catalog.filter(p=>p.image&&p.imageSource).length],['نوتات موثقة/موصوفة',catalog.filter(p=>(p.topNotes?.length||p.heartNotes?.length||p.baseNotes?.length)||(p.scentNotesProfile&&!/غير محدد|غير موثقة|لم تُخمن|تحتاج مراجعة/i.test(p.scentNotesProfile))).length],['مؤكد التوفر',catalog.filter(p=>p.available===true&&p.needsReview!==true).length],['يحتاج مراجعة',catalog.filter(p=>p.needsReview===true||p.available!==true).length]];const quality=$('#adminQualityMetrics');if(quality)quality.innerHTML=metricData.map(([label,value])=>`<div class="quality-stat"><b>${Number(value).toLocaleString('ar-EG')}</b><span>${label}</span></div>`).join('')+'<p class="quality-note">الأرقام تشمل العطور والزيوت المرجعية. وجود صورة أو نوتات لا يعني تأكيد المخزون أو مطابقة زيت المورد للعطر الأصلي.</p>';const more=$('#adminLoadMore');if(more)more.hidden=rows.length>=all.length;if(!rows.length){list.innerHTML='<div class="loading-card">لا توجد أسماء مطابقة. جرّب كلمة بحث أخرى.</div>';return;}list.innerHTML=rows.map(p=>`<article class="admin-product-row" data-admin-row="${esc(p._catalog)}:${esc(p._key)}"><div class="admin-product-preview">${p.image?`<img src="${esc(p.image)}" alt="${esc(productName(p))}" loading="lazy" onerror="this.hidden=true;this.parentElement.classList.add('image-missing')">`:'<span>♛</span>'}</div><div class="admin-product-data"><b>${esc(productName(p))}</b><small>${esc(p.nameEn||p.sku||'اسم عربي مسجل')} · ${p._catalog==='oil'?'زيوت عطرية':'عطور جاهزة'}</small><label>رابط الصورة المباشر<input type="url" inputmode="url" data-image-url value="${esc(p.image||'')}" placeholder="https://…/perfume.jpg" aria-label="رابط صورة ${esc(productName(p))}"></label><div class="admin-row-actions"><button type="button" class="btn btn-gold" data-save-image="${esc(p._catalog)}:${esc(p._key)}">حفظ الصورة</button><button type="button" class="btn btn-outline" data-image-search="${esc(productName(p))}">البحث عن صورة الاسم</button>${p.image?`<button type="button" class="btn btn-outline" data-clear-image="${esc(p._catalog)}:${esc(p._key)}">إزالة</button>`:''}</div></div></article>`).join('');}
  function saveProductImage(key, url){const split=key.indexOf(':'),kind=key.slice(0,split),id=key.slice(split+1);if(url&&!/^https?:\/\//i.test(url)){toast('أدخل رابط صورة يبدأ بـ https:// أو http://');return;}if(kind==='oil'){const item=state.oilRefs.find(p=>productId(p)===id);if(!item)return;item.image=url;const saved={};try{Object.assign(saved,JSON.parse(localStorage.getItem(KEYS.oilImages)||'{}'));}catch{}if(url)saved[id]=url;else delete saved[id];localStorage.setItem(KEYS.oilImages,JSON.stringify(saved));}else{const item=state.products.find(p=>productId(p)===id);if(!item)return;item.image=url;localStorage.setItem(KEYS.products,JSON.stringify(state.products));}renderAdminProducts();renderOilCards();renderProductCards();const msg=$('#adminMessage');if(msg)msg.textContent=url?'تم حفظ رابط الصورة في هذا المتصفح. لتضمينه في نسخة الموقع، صدّر JSON ثم انشر التحديث.':'تمت إزالة رابط الصورة من بيانات هذا المتصفح.';toast(url?'تم حفظ رابط الصورة محليًا.':'تمت إزالة الصورة.');}
  function downloadJson(filename,data){const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json;charset=utf-8'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
  const DEFAULT_SETTINGS={theme:'royal',fontScale:100,contentWidth:1200,imageFit:'contain',density:'comfortable',corners:'soft'};
  function readSettings(){try{const v=JSON.parse(localStorage.getItem(KEYS.settings)||'{}');return {...DEFAULT_SETTINGS,...(v&&typeof v==='object'?v:{})};}catch{return {...DEFAULT_SETTINGS};}}
  function applySettings(settings,announce=false){
    const s={...DEFAULT_SETTINGS,...settings},root=document.documentElement;
    const themes={royal:{bg:'#080807',panel:'#11100d',panel2:'#19160f',gold:'#d4af37',gold2:'#f1d77a',text:'#f3ead8',muted:'#b7aa91',line:'rgba(212,175,55,.28)'},ivory:{bg:'#f5f0e5',panel:'#fffaf0',panel2:'#eee4d0',gold:'#9a7420',gold2:'#75530d',text:'#211b12',muted:'#665b49',line:'rgba(120,91,34,.28)'},contrast:{bg:'#050505',panel:'#101010',panel2:'#1b1b1b',gold:'#ffe16b',gold2:'#fff2a6',text:'#ffffff',muted:'#e1e1e1',line:'rgba(255,225,107,.55)'}};
    Object.entries(themes[s.theme]||themes.royal).forEach(([k,v])=>root.style.setProperty('--'+k,v));
    root.style.setProperty('--font-scale',String(Number(s.fontScale)||100)+'%');
    root.style.setProperty('--content-width',(Number(s.contentWidth)||1200)+'px');
    root.style.setProperty('--card-gap',s.density==='compact'?'12px':'20px');
    root.style.setProperty('--card-radius',s.corners==='sharp'?'6px':'16px');
    root.dataset.imageFit=s.imageFit==='cover'?'cover':'contain';
    root.dataset.density=s.density==='compact'?'compact':'comfortable';
    const map={settingTheme:s.theme,settingFontScale:s.fontScale,settingContentWidth:s.contentWidth,settingImageFit:s.imageFit,settingDensity:s.density,settingCorners:s.corners};
    Object.entries(map).forEach(([id,value])=>{const el=$('#'+id);if(el)el.value=String(value);});
    const fs=$('#fontScaleValue'),cw=$('#contentWidthValue');if(fs)fs.textContent=s.fontScale+'%';if(cw)cw.textContent=s.contentWidth+'px';
    if(announce){try{localStorage.setItem(KEYS.settings,JSON.stringify(s));}catch{}const status=$('#settingsStatus');if(status)status.textContent='✓ تم تطبيق الإعدادات وحفظها على هذا الجهاز.';}
  }

  const ambientMusic=(()=>{
    let context=null,master=null,voices=[],timer=null,melodyTimer=null,active=false,chordStep=0,melodyStep=0;
    // Original, low-volume lounge bed: warm maj7/9 chords and sparse Rhodes-like notes.
    const chords=[
      [174.61,220.00,261.63,329.63,392.00],
      [146.83,174.61,220.00,261.63,329.63],
      [130.81,164.81,196.00,246.94,293.66],
      [155.56,196.00,233.08,293.66,349.23]
    ];
    const melody=[523.25,587.33,659.25,587.33,493.88,440.00,523.25,392.00,440.00,493.88,587.33,523.25,440.00,392.00,349.23,392.00];
    function chord(){
      if(!active||!context)return;
      const notes=chords[chordStep%chords.length];
      voices.forEach((voice,i)=>voice.osc.frequency.setTargetAtTime(notes[i],context.currentTime,2.6));
      chordStep++;
    }
    function softNote(){
      if(!active||!context)return;
      const now=context.currentTime,frequency=melody[(melodyStep*3+Math.floor(melodyStep/2))%melody.length];
      const osc=context.createOscillator(),gain=context.createGain(),tone=context.createBiquadFilter();
      osc.type='sine';osc.frequency.setValueAtTime(frequency,now);
      tone.type='lowpass';tone.frequency.value=1450;tone.Q.value=.35;
      gain.gain.setValueAtTime(.0001,now);
      gain.gain.exponentialRampToValueAtTime(.012,now+.32);
      gain.gain.exponentialRampToValueAtTime(.0001,now+2.9);
      osc.connect(tone);tone.connect(gain);gain.connect(master);
      osc.start(now);osc.stop(now+3.05);
      melodyStep++;
    }
    async function start(){
      const AudioCtor=window.AudioContext||window.webkitAudioContext;
      if(!AudioCtor){toast('المتصفح لا يدعم تشغيل الصوت.');return false;}
      try{
        if(!context){
          context=new AudioCtor();
          const filter=context.createBiquadFilter();
          filter.type='lowpass';filter.frequency.value=1250;filter.Q.value=.25;
          master=context.createGain();master.gain.value=0;
          filter.connect(master);master.connect(context.destination);
          voices=chords[0].map((frequency,i)=>{
            const osc=context.createOscillator(),gain=context.createGain();
            osc.type='sine';osc.frequency.value=frequency;
            gain.gain.value=[.012,.010,.009,.007,.004][i];
            osc.connect(gain);gain.connect(filter);osc.start();
            return {osc,gain};
          });
        }
        await context.resume();active=true;
        master.gain.cancelScheduledValues(context.currentTime);
        master.gain.setTargetAtTime(.52,context.currentTime,3.8);
        chord();softNote();
        if(timer)clearInterval(timer);
        if(melodyTimer)clearInterval(melodyTimer);
        timer=setInterval(chord,10500);
        melodyTimer=setInterval(softNote,3900);
        return true;
      }catch(error){console.warn('Lounge music unavailable',error);toast('تعذر تشغيل الموسيقى على هذا المتصفح.');return false;}
    }
    function stop(){
      active=false;
      if(timer){clearInterval(timer);timer=null;}
      if(melodyTimer){clearInterval(melodyTimer);melodyTimer=null;}
      if(context&&master){
        master.gain.setTargetAtTime(0,context.currentTime,1.8);
        window.setTimeout(()=>{if(!active&&context?.state==='running')context.suspend().catch(()=>{});},6500);
      }
    }
    return {start,stop,get active(){return active;}};
  })();
  function bindAmbientMusic(){
    const button=$('#ambientMusicToggle');if(!button)return;
    const paint=()=>{button.textContent=ambientMusic.active?'♫ إيقاف موسيقى اللاونج':'♫ موسيقى لاونج هادئة';button.setAttribute('aria-pressed',String(ambientMusic.active));button.classList.toggle('is-playing',ambientMusic.active);};
    button.addEventListener('click',async()=>{if(ambientMusic.active)ambientMusic.stop();else await ambientMusic.start();paint();});
    document.addEventListener('visibilitychange',()=>{if(document.hidden&&ambientMusic.active){ambientMusic.stop();paint();}});
    paint();
  }

  function initKingdomNavigation(){
    const gate=$('#kingdomGate'),enter=$('#enterKingdom');
    const sectionList=()=>$$('main > section');
    const pageLabel=section=>{
      if(!section)return 'مملكة العطور';
      if(section.id==='home')return 'الرئيسية';
      const heading=section.querySelector('.section-head h2');
      return (heading?.textContent||section.id).replace(/\s+/g,' ').trim();
    };
    const ensurePageToolbar=section=>{
      if(!section)return;
      let bar=section.querySelector(':scope > .section-toolbar');
      if(!bar){
        bar=document.createElement('nav');
        bar.className='section-toolbar';
        bar.setAttribute('aria-label','التنقل داخل مملكة العطور');
        section.prepend(bar);
      }
      bar.innerHTML='<a class="section-tool-link" href="#siteIndex">فهرس المملكة</a><a class="section-tool-link" href="#home">الرئيسية</a><button class="section-tool-button" type="button" data-kingdom-action="search">بحث</button><button class="section-tool-button" type="button" data-kingdom-action="wishlist">المفضلة</button><button class="section-tool-button section-tool-cart" type="button" data-kingdom-action="cart">السلة <span id="sectionCartCount">0</span></button>';
      const label=pageLabel(section);
      section.setAttribute('aria-label',label);
    };
    const route=()=>{
      const requested=(location.hash||'#home').slice(1);
      const id=requested==='top'?'home':requested;
      let target=document.getElementById(id);
      if(!target||!target.matches('main > section')){
        target=document.getElementById('siteIndex')||document.querySelector('main > section');
        if(target&&requested!==target.id)history.replaceState(null,'','#'+target.id);
      }
      const sections=sectionList();
      sections.forEach(section=>{
        const active=section===target;
        section.classList.toggle('is-active',active);
        section.setAttribute('aria-hidden',String(!active));
        if('inert' in section)section.inert=!active;
      });
      ensurePageToolbar(target);
      document.body.classList.add('kingdom-routed');
      if(gate)gate.hidden=true;
      document.title=pageLabel(target)+' | مملكة العطور';
      window.scrollTo({top:0,left:0,behavior:'auto'});
      updateCartCount();
      updateWishCount();
    };
    if(enter)enter.addEventListener('click',event=>{
      event.preventDefault();
      if(gate?.classList.contains('is-entering'))return;
      try{sessionStorage.setItem('mamlaka_entered_v1','1')}catch{}
      if(gate)gate.classList.add('is-entering');
      const finishEntry=()=>{
        if(gate)gate.hidden=true;
        if(location.hash==='#siteIndex')route();
        else location.hash='siteIndex';
      };
      if(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)finishEntry();
      else window.setTimeout(finishEntry,1100);
    });
    let entered=false;
    try{entered=sessionStorage.getItem('mamlaka_entered_v1')==='1'}catch{}
    window.addEventListener('hashchange',route);
    window.addEventListener('popstate',route);
    document.addEventListener('click',event=>{
      const target=event.target instanceof Element?event.target:null;
      if(!target)return;
      const action=target.closest('[data-kingdom-action]');
      if(action){
        event.preventDefault();
        if(action.dataset.kingdomAction==='cart')openCart();
        if(action.dataset.kingdomAction==='wishlist')showWishlist();
        if(action.dataset.kingdomAction==='search'){
          if(location.hash!=='#catalog')location.hash='#catalog';else route();
          window.setTimeout(()=>$('#productSearch')?.focus(),80);
        }
        return;
      }
      const link=target.closest('a[href^="#"]');
      if(link&&link.classList.contains('index-card')){
        const hash=link.getAttribute('href');
        const id=hash.slice(1);
        const chamber=document.getElementById(id);
        if(chamber&&chamber.matches('main > section')){
          event.preventDefault();
          closeProduct();closeCart();
          if(document.querySelector('.tomb-door-overlay'))return;
          const heading=chamber.querySelector('.section-head h2')?.textContent?.trim()||link.querySelector('b')?.textContent?.trim()||'حجرة المملكة';
          const description=chamber.querySelector('.section-head p:not(.eyebrow)')?.textContent?.trim()||'ادخل إلى هذا القسم واكتشف تفاصيله واختياراته.';
          const overlay=document.createElement('div');
          overlay.className='tomb-door-overlay';
          overlay.setAttribute('role','dialog');overlay.setAttribute('aria-modal','true');overlay.setAttribute('aria-label',heading);
          overlay.innerHTML='<div class="tomb-door-frame"><div><div class="tomb-door-symbol" aria-hidden="true">☥</div><h2></h2><p></p><span class="tomb-door-hint">تُفتح بوابة الحجرة الآن…</span></div></div>';
          overlay.querySelector('h2').textContent=heading;
          overlay.querySelector('p').textContent=description;
          document.body.append(overlay);document.body.classList.add('tomb-opening');
          requestAnimationFrame(()=>overlay.classList.add('is-visible'));
          const delay=window.matchMedia('(prefers-reduced-motion: reduce)').matches?80:950;
          window.setTimeout(()=>{document.body.classList.remove('tomb-opening');overlay.classList.remove('is-visible');window.setTimeout(()=>overlay.remove(),360);if(location.hash===hash)route();else location.hash=hash;},delay);
          return;
        }
      }
      if(!link)return;
      const hash=link.getAttribute('href');
      if(!hash||hash==='#')return;
      const id=hash.slice(1)==='top'?'home':hash.slice(1);
      const next=document.getElementById(id);
      if(!next||!next.matches('main > section'))return;
      event.preventDefault();
      closeProduct();
      closeCart();
      if(id==='siteIndex'&&gate){try{sessionStorage.setItem('mamlaka_entered_v1','1')}catch{}gate.hidden=true;}
      if(location.hash===hash)route();else location.hash=hash;
    });
    route();
    if(!entered&&gate)gate.hidden=false;
  }
  function bindSettings(){
    const ids=['settingTheme','settingFontScale','settingContentWidth','settingImageFit','settingDensity','settingCorners'];
    const keys=['theme','fontScale','contentWidth','imageFit','density','corners'];
    const current=readSettings();applySettings(current);
    const save=()=>{const next={};ids.forEach((id,i)=>{const el=$('#'+id);next[keys[i]]=el?(i===1||i===2?Number(el.value):el.value):current[keys[i]];});applySettings(next,true);};
    ids.forEach(id=>$('#'+id)?.addEventListener('input',save));
    ids.forEach(id=>$('#'+id)?.addEventListener('change',save));
    $('#resetSiteSettings')?.addEventListener('click',()=>{try{localStorage.removeItem(KEYS.settings);}catch{}applySettings({...DEFAULT_SETTINGS},true);const status=$('#settingsStatus');if(status)status.textContent='تمت استعادة الإعدادات الافتراضية.';});
  }
  function bind(){
    $('#menuToggle')?.addEventListener('click',()=>{const nav=$('#mainNav');if(!nav)return;const open=nav.classList.toggle('open');$('#menuToggle').setAttribute('aria-expanded',String(open));});
    $$('#mainNav a').forEach(a=>a.addEventListener('click',()=>{$('#mainNav')?.classList.remove('open');$('#menuToggle')?.setAttribute('aria-expanded','false');}));
    $('#openCart')?.addEventListener('click',openCart);$('#closeCart')?.addEventListener('click',closeCart);$('#continueShopping')?.addEventListener('click',closeCart);$('#checkoutWhatsApp')?.addEventListener('click',sendCheckout);$('#openWishlist')?.addEventListener('click',showWishlist);$('#openSearch')?.addEventListener('click',()=>{const input=$('#productSearch');if(input){location.hash='#catalog';input.focus();}});
    $('#oilOrderType')?.addEventListener('change',updateOilOrder);$('#oilOrderSize')?.addEventListener('change',updateOilOrder);$('#addOilOrder')?.addEventListener('click',addOilOrder);updateOilOrder();
    $('#oilSearch')?.addEventListener('input',e=>{state.oilQuery=e.target.value;state.oilLimit=24;renderOilCards();});$('#oilCategory')?.addEventListener('change',e=>{state.oilCategory=e.target.value;state.oilLimit=24;renderOilCards();});$('#productSearch')?.addEventListener('input',e=>{state.productQuery=e.target.value;state.productLimit=20;renderProductCards();});$('#productGender')?.addEventListener('change',e=>{state.productGender=e.target.value;state.productLimit=20;renderProductCards();});$('#productStatus')?.addEventListener('change',e=>{state.productStatus=e.target.value;state.productLimit=20;renderProductCards();});$('#oilLoadMore')?.addEventListener('click',()=>{state.oilLimit+=24;renderOilCards();});$('#productLoadMore')?.addEventListener('click',()=>{state.productLimit+=20;renderProductCards();});
    document.addEventListener('click',e=>{const t=e.target instanceof Element?e.target:null;if(!t)return;const close=t.closest('[data-close-modal]');if(close){closeProduct();return;}const saveImage=t.closest('[data-save-image]');if(saveImage){const row=saveImage.closest('[data-admin-row]');saveProductImage(saveImage.dataset.saveImage,row?.querySelector('[data-image-url]')?.value.trim()||'');return;}const clearImage=t.closest('[data-clear-image]');if(clearImage){saveProductImage(clearImage.dataset.clearImage,'');return;}const imageSearch=t.closest('[data-image-search]');if(imageSearch){window.open('https://www.google.com/search?tbm=isch&q='+encodeURIComponent(imageSearch.dataset.imageSearch+' perfume bottle official product image'),'_blank','noopener,noreferrer');return;}const pbtn=t.closest('[data-product-detail]');if(pbtn){const p=state.products.find(x=>productId(x)===pbtn.dataset.productDetail);if(p)openProduct(p);return;}const obtn=t.closest('[data-oil-detail]');if(obtn){const p=state.oilRefs.find(x=>productId(x)===obtn.dataset.oilDetail);if(p)openProduct(p,true);return;}const wish=t.closest('[data-wish]');if(wish){toggleWish(wish.dataset.wish);return;}const qty=t.closest('[data-qty]');if(qty){const item=state.cart.find(x=>x.key===qty.dataset.key);if(item){item.qty+=Number(qty.dataset.qty);if(item.qty<1)state.cart=state.cart.filter(x=>x.key!==item.key);saveCart();}return;}const remove=t.closest('[data-remove]');if(remove){state.cart=state.cart.filter(x=>x.key!==remove.dataset.remove);saveCart();return;}const wa=t.closest('[data-whatsapp]');if(wa){whatsapp(wa.dataset.whatsapp);return;}if(t.id==='cartBackdrop'){closeCart();return;}if(t.id==='productModal')closeProduct();});
    $('#sendBlend')?.addEventListener('click',()=>whatsapp(`طلب تركيب عطر خاص من مملكة العطور\nالرائحة: ${$('#blendFamily')?.value||''}\nالفئة: ${$('#blendGender')?.value||''}\nالحجم: ${$('#blendSize')?.value||''}\nقوة الرائحة: ${$('#blendStrength')?.value||''}\nملاحظات: ${$('#blendNotes')?.value.trim()||'لا توجد'}\nأرجو تأكيد السعر والتوفر.`));
    $('#sendGift')?.addEventListener('click',()=>whatsapp(`طلب هدية من مملكة العطور\nالنوع: ${$('#giftType')?.value||''}\nالميزانية: ${$('#giftBudget')?.value?money($('#giftBudget').value):'غير محددة'}\nملاحظات: ${$('#giftNotes')?.value.trim()||'لا توجد'}\nأرجو إرسال الخيارات والأسعار المتاحة.`));
    $('#sendRequest')?.addEventListener('click',()=>{const name=$('#requestName')?.value.trim();if(!name){toast('اكتب اسم العطر أو الزيت أولًا.');$('#requestName')?.focus();return;}whatsapp(`طلب إضافة / توفير منتج من مملكة العطور\nالاسم: ${name}\nمعلومات إضافية: ${$('#requestInfo')?.value.trim()||'غير محددة'}\nيرجى مراجعة الاسم والتوفر والسعر قبل نشره.`);});
    $('#advisorAskAI')?.addEventListener('click',()=>{const question=$('#advisorQuestion')?.value.trim(),status=$('#advisorAIStatus'),result=$('#advisorAIResult'),button=$('#advisorAskAI');if(!question){toast('اكتب وصف العطر الذي تبحث عنه أولًا.');$('#advisorQuestion')?.focus();return;}if(button)button.disabled=true;if(status)status.textContent='جاري البحث داخل كتالوج هذا الجهاز…';if(result){result.hidden=true;result.textContent='';}try{const words=question.toLocaleLowerCase('ar').split(/[\s،,؛;.!؟?]+/).filter(x=>x.length>2&&!['عايز','عاوز','اريد','أريد','عطر','عطور','يكون','تكون','للدوام','مناسب','مناسبة','عندي','عندك','من','في','على','مع'].includes(x));const family=$('#advisorFamily')?.value||'all',gender=$('#advisorGender')?.value||'للجنسين',strength=$('#advisorStrength')?.value||'أي قوة';const ranked=state.products.map(p=>{const hay=[productName(p),p.nameEn,p.brand,p.family,p.scentNature,p.descriptionAr,p.description,p.gender,p.type].filter(Boolean).join(' ').toLocaleLowerCase('ar');let score=words.reduce((n,w)=>n+(hay.includes(w)?2:0),0);if(family!=='all'&&hay.includes(family.toLocaleLowerCase('ar')))score+=3;if(gender!=='للجنسين'&&String(p.gender||'').includes(gender))score+=1;if(strength==='قوية'&&/قوي|ثابت|intense|strong/i.test(hay))score+=1;if(strength==='هادئة'&&/هادئ|ناعم|soft|fresh/i.test(hay))score+=1;return {p,score};}).filter(x=>x.score>0).sort((x,y)=>y.score-x.score).slice(0,5);if(status)status.textContent=ranked.length?'نتائج مطابقة من الكتالوج المحلي. راجع تفاصيل كل منتج لتأكيد السعر والتوفر.':'لم نجد تطابقًا واضحًا في بيانات الكتالوج. جرّب كلمات أبسط أو أرسل تفضيلاتك للمتجر عبر واتساب.';if(result&&ranked.length){result.textContent=ranked.map((x,i)=>String(i+1)+'. '+productName(x.p)+(x.p.needsReview?' — يحتاج مراجعة بياناته':'')).join('\n');result.hidden=false;}}catch(error){if(status)status.textContent='تعذر إتمام البحث المحلي؛ استخدم البحث في قسم العطور.';console.warn('[Mamlaka Local Advisor]',error);}finally{if(button)button.disabled=false;}});
    $('#advisorSend')?.addEventListener('click',()=>whatsapp(`أريد مساعدة في اختيار عطر\nالعائلة: ${$('#advisorFamily')?.value||'أي عائلة'}\nالفئة: ${$('#advisorGender')?.value||'للجنسين'}\nالقوة: ${$('#advisorStrength')?.value||'أي قوة'}\nاقترحوا عليّ المنتجات المتاحة المعتمدة مع السعر والحجم.`));
    $('#adminProductSearch')?.addEventListener('input',e=>{state.adminQuery=e.target.value;state.adminLimit=20;renderAdminProducts();});$('#adminCatalogType')?.addEventListener('change',e=>{state.adminType=e.target.value;state.adminLimit=20;renderAdminProducts();});$('#adminLoadMore')?.addEventListener('click',()=>{state.adminLimit+=20;renderAdminProducts();});$('#exportImageMap')?.addEventListener('click',()=>downloadJson('mamlaka-product-images.json',{products:state.products.map(p=>({id:productId(p),nameAr:p.nameAr,nameEn:p.nameEn||'',image:p.image||''})),oils:state.oilRefs.filter(p=>p&&p.supplierCatalogItem===true).map(p=>({id:productId(p),nameAr:p.nameAr,nameEn:p.nameEn||'',image:p.image||''})),exportedAt:new Date().toISOString()}));$('#exportProducts')?.addEventListener('click',()=>downloadJson('mamlaka-products-backup.json',state.products));$('#exportBackup')?.addEventListener('click',()=>downloadJson('mamlaka-local-backup.json',{products:state.products,cart:state.cart,wishlist:state.wish,exportedAt:new Date().toISOString()}));$('#importProducts')?.addEventListener('change',async e=>{const file=e.target.files?.[0];if(!file)return;try{const data=JSON.parse(await file.text());const rows=mergedProducts(data);if(!rows.length)throw new Error('الملف لا يحتوي على قائمة منتجات صحيحة.');if(!confirm(`سيتم استبدال بيانات المنتجات المحلية بـ ${rows.length} سجل. هل أنشأت نسخة احتياطية وتريد المتابعة؟`))return;downloadJson('mamlaka-before-import-backup.json',state.products);state.products=rows;localStorage.setItem(KEYS.products,JSON.stringify(rows));renderProductCards();$('#adminMessage').textContent=`تم استيراد ${rows.length} سجل إلى هذا المتصفح. راجع حالات الاعتماد قبل عرض أي منتج.`;renderAdminProducts();toast('تم الاستيراد محليًا.');}catch(err){$('#adminMessage').textContent=err.message||'تعذر قراءة الملف.';}finally{e.target.value='';}});
    document.addEventListener('keydown',e=>{if(e.key==='Escape'){closeProduct();closeCart();}});
  }
  function init(){
    const boot=(name,task)=>{try{task();}catch(error){console.error('Mamlaka startup error:',name,error);toast('تعذر تشغيل جزء من الموقع: '+name+'؛ يمكنك متابعة استخدام بقية الأقسام.');}};
    boot('navigation',initKingdomNavigation);
    boot('music',bindAmbientMusic);
    boot('visit counter',updateVisitCount);
    boot('cart',()=>{state.cart=getCart();});
    boot('wishlist',()=>{state.wish=getWish();});
    boot('settings',bindSettings);
    boot('buttons',bind);
    boot('catalog',()=>{loadData();});
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
