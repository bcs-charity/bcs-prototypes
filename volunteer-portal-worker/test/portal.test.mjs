import { chromium } from '/home/hatch/workspace/bcs-podcast-perf-a11y/a11y/node_modules/playwright-core/index.mjs';
const exe='/home/hatch/.cache/ms-playwright/chromium_headless_shell-1260/chrome-headless-shell-linux64/chrome-headless-shell';
const browser=await chromium.launch({executablePath:exe,args:['--no-sandbox']});
const url='file:///home/hatch/workspace/bcs-volunteer-portal-real/frontend/volunteers.html';
const API='https://bcs-volunteer-portal-api.jlscott-uk.workers.dev';
const calls=[];
const sessions=[{kind:'Supervision',title:'Listener supervision — January',starts_at:'2027-01-13T10:00:00Z',venue:'The Lodge',lead:'Lead (dummy)',detail:'Monthly supervision.',places:'8 places'}];
const resources=[
 {title:'Safeguarding children — quick route card',detail:'Route card.',tags:'safeguarding,children,policy',file_key:'safeguarding-children-route-card.txt'},
 {title:'Visit preparation checklist',detail:'Checklist.',tags:'listener,visits',file_key:'visit-preparation-checklist.txt'}];
async function mock(p){
  await p.route(API+'/**',async r=>{
    const u=new URL(r.request().url());calls.push(u.pathname+u.search+' '+r.request().method());
    const json=b=>r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(b)});
    if(u.pathname==='/api/me')return json({ok:true,email:'jlscott.uk@gmail.com'});
    if(u.pathname==='/api/portal')return json({ok:true,email:'jlscott.uk@gmail.com',role:u.searchParams.get('role'),sessions,
      courses:[{meta:'Spring cohort',title:'Initial Bereavement Training',detail:'Course.'}],resources,
      policies:[{version:'Public',title:'Safeguarding policies',detail:'Policies.',href:'safeguarding-policies.html'}],
      updates:[{posted_at:'2026-12-29',title:'Portal proof ready',detail:'Dummy.'}],
      contacts:[{route:'020 8427 5720',title:'Office',detail:'The Lodge.'}]});
    if(u.pathname==='/api/resources'){const q=u.searchParams.get('q')||'';const list=resources.filter(x=>(x.title+x.tags).toLowerCase().includes(q.toLowerCase()));
      return json({ok:true,count:list.length,resources:list});}
    if(u.pathname==='/api/availability')return json({ok:true,id:7,message:'Dummy availability saved in the prototype portal. No real rota has been changed.'});
    if(u.pathname==='/api/audit')return json({ok:true,audit:[{created_at:'2026-12-29T12:00:00Z',email:'jlscott.uk@gmail.com',action:'portal.view',detail:'role=admin'}],
      availability:[{created_at:'2026-12-29T12:01:00Z',email:'jlscott.uk@gmail.com',interest:'Listening visits',days:'Monday'}]});
    return r.fulfill({status:404,body:'{}'});
  });
  await p.addInitScript(()=>{const b=x=>btoa(JSON.stringify(x)).replace(/=/g,'').replace(/\+/g,'-').replace(/\//g,'_');
    localStorage.setItem('bcs_react_cms_google_id',b({alg:'none'})+'.'+b({exp:Math.floor(Date.now()/1000)+3600})+'.x')});
}
// signed out
{
  const c=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true}),p=await c.newPage(),errs=[];
  p.on('pageerror',e=>errs.push(String(e)));
  await p.goto(url,{waitUntil:'domcontentloaded'});await p.waitForTimeout(900);
  console.log('signed-out',await p.evaluate(()=>({gate:!document.querySelector('#gate').hidden,portalHidden:document.querySelector('#portal').hidden,
    overflow:document.documentElement.scrollWidth-innerWidth,hasDummyContent:document.body.innerText.includes('Listener supervision')})),errs);
  await p.screenshot({path:'/home/hatch/workspace/bcs-volunteer-portal-real/screenshots/gate-mobile.png'});await c.close();
}
// auth mock, mobile + role/search/availability/admin
{
  const c=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true}),p=await c.newPage(),errs=[];
  p.on('pageerror',e=>errs.push(String(e)));await mock(p);
  await p.goto(url,{waitUntil:'domcontentloaded'});await p.waitForTimeout(900);
  console.log('portal',await p.evaluate(()=>({portal:!document.querySelector('#portal').hidden,email:document.querySelector('#signedInEmail').textContent,
    overflow:document.documentElement.scrollWidth-innerWidth,sessions:document.querySelectorAll('#sessionCards .vol-card').length})));
  await p.selectOption('#roleSelect','children');await p.waitForTimeout(400);
  console.log('role',await p.locator('#roleIntro h2').innerText());
  await p.fill('#resourceSearch','safeguarding');await p.waitForTimeout(600);
  console.log('search',await p.locator('#resourceCount').innerText(),await p.locator('#resourceCards .vol-card').count());
  await p.check('input[name=day][value=Monday]');await p.click('#availabilityForm button[type=submit]');await p.waitForTimeout(400);
  console.log('availability',await p.locator('#availabilityResult').innerText());
  await p.selectOption('#roleSelect','admin');await p.waitForTimeout(600);
  console.log('admin audit visible',await p.evaluate(()=>!document.querySelector('#audit').hidden),
    (await p.locator('#auditCards').innerText()).slice(0,160).replace(/\n/g,' | '));
  console.log('api calls',calls);
  await p.screenshot({path:'/home/hatch/workspace/bcs-volunteer-portal-real/screenshots/portal-mobile.png'});
  console.log('errors',errs);await c.close();
}
await browser.close();
