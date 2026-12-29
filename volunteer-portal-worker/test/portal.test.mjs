import { chromium } from '/home/hatch/workspace/bcs-podcast-perf-a11y/a11y/node_modules/playwright-core/index.mjs';
import { mkdir } from 'node:fs/promises';
import { handbookForRole } from '../src/handbook.js';
const exe='/home/hatch/.cache/ms-playwright/chromium_headless_shell-1260/chrome-headless-shell-linux64/chrome-headless-shell';
const browser=await chromium.launch({executablePath:exe,args:['--no-sandbox']});
const url=new URL('../../mockup-prototype/volunteers.html',import.meta.url).href;
const shotDir=process.env.BCS_PORTAL_SCREENSHOTS||'/tmp/bcs-portal-screenshots';await mkdir(shotDir,{recursive:true});
const assert=(ok,msg)=>{if(!ok)throw new Error(msg)};
const panel=async(p,id)=>{await p.evaluate(id=>{location.hash='#'+id},id);await p.waitForTimeout(350)};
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
      contacts:[{route:'020 8427 5720',title:'Office',detail:'The Lodge.'}],
      team:[{name:'Maya Patel (dummy)',role_label:'Listener',area:'Harrow',interests:'Anniversaries, tea',buddy:'Buddy: Ruth (dummy)',availability:'Mon',bio:'Dummy profile.',colour:'#0b6b4f'}],
      announcements:[{kind:'Notice',title:'Welcome to the team space',body:'Connection only.',author:'Office (dummy)',pinned:1,created_at:'2026-12-29T09:00:00Z'}],
      threads:[{id:'t1',title:'What helped on your first visit?',topic:'Listening',body:'Themes only.',author:'Ruth (dummy)',created_at:'2026-12-27T11:00:00Z',posts:[{author:'Maya (dummy)',body:'Silence is allowed.'}]}],
      circles:[{kind:'Buddy / mentor',title:'New listener buddies',detail:'Paired first month.',members:'Ruth, Maya (dummy)',next_meet:'February'}],
      shoutouts:[{id:1,recipient:'George (dummy)',body:'Thank you.',author:'Elaine (dummy)',hearts:6,created_at:'2026-12-28T17:00:00Z'}],
      polls:[{id:'poll1',question:'Best time for team social?',detail:'Dummy poll.',closes_at:'2027-01-15',myVote:null,options:[{id:'po1',label:'Weekday lunch',votes:7},{id:'po2',label:'Saturday walk',votes:11}]}],
      swaps:[{kind:'Cover request',title:'Supervision cover',detail:'Dummy.',when_label:'13 Jan',status:'open',author:'Maya (dummy)'}],
      comments:[{resource_id:'r3',author:'Ruth (dummy)',body:'Gold for new listeners.'}],
      docs:[{status:'Draft placeholder',title:'Welcome pack',detail:'Shared draft.',owner:'Jo (dummy)'}],
      notifications:[{kind:'Board',title:'3 new board posts',detail:'Dummy digest.',created_at:'2026-12-29T09:00:00Z'}],
      workspace:[{product:'Drive',title:'Team shared drive',detail:'Placeholder.',href:'https://workspace.google.com/products/drive/',status:'Placeholder — Dave to connect',icon:'hard-drive'},{product:'Calendar',title:'Team calendar',detail:'Placeholder.',href:'https://workspace.google.com/products/calendar/',status:'Placeholder — Dave to connect',icon:'calendar-days'}]});
    if(u.pathname==='/api/resources'){const q=u.searchParams.get('q')||'';const list=resources.filter(x=>(x.title+x.tags).toLowerCase().includes(q.toLowerCase()));
      return json({ok:true,count:list.length,resources:list});}
    if(u.pathname==='/api/workspace-bridge/health')return json({ok:true,configured:true,dummyData:true,service:'bcs-volunteer-workspace-bridge'});
    if(u.pathname==='/api/handbook')return json(handbookForRole(u.searchParams.get('role')||'listener'));
    if(u.pathname==='/api/poster')return json({ok:true,message:'Poster audit-logged (dummy prototype).'});
    if(u.pathname==='/api/community')return json({ok:true,id:9,message:'Posted to the dummy team board.'});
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
  await p.screenshot({path:shotDir+'/gate-mobile.png'});await c.close();
}
// auth mock, mobile + role/search/availability/admin
{
  const c=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true}),p=await c.newPage(),errs=[];
  p.on('pageerror',e=>errs.push(String(e)));await mock(p);
  await p.goto(url,{waitUntil:'domcontentloaded'});await p.waitForTimeout(900);
  console.log('portal',await p.evaluate(()=>({portal:!document.querySelector('#portal').hidden,email:document.querySelector('#signedInEmail').textContent,
    overflow:document.documentElement.scrollWidth-innerWidth,sessions:document.querySelectorAll('#sessionCards .vol-card').length})));
  await p.click('#avatarMenu summary');await p.selectOption('#roleSelect','children');await p.click('#avatarMenu summary');await p.waitForTimeout(400);
  console.log('role',await p.evaluate(()=>document.querySelector('#roleSelect').value));
  await panel(p,'resources');await p.fill('#resourceSearch','safeguarding');await p.waitForTimeout(600);
  console.log('search',await p.locator('#resourceCount').innerText(),await p.locator('#resourceCards .vol-card').count());
  await panel(p,'availability');await p.check('input[name=day][value=Monday]');await p.click('#availabilityForm button[type=submit]');await p.waitForTimeout(400);
  console.log('availability',await p.locator('#availabilityResult').innerText());
  await p.click('#avatarMenu summary');await p.selectOption('#roleSelect','admin');await p.click('#avatarMenu summary');await p.waitForTimeout(600);await panel(p,'audit');
  console.log('admin audit visible',await p.evaluate(()=>!document.querySelector('#audit').hidden),
    (await p.locator('#auditCards').innerText()).slice(0,160).replace(/\n/g,' | '));
  await panel(p,'board');await p.click('#boardForm + .composer-open, .composer-open[data-composer=boardForm]').catch(async()=>{await p.evaluate(()=>{const f=document.querySelector('#boardForm');f.hidden=false})});await p.fill('#boardForm input[name=title]','Buddy needed');
  await p.fill('#boardForm textarea[name=body]','Dummy board post from test.');
  await p.click('#boardForm button[type=submit]');await p.waitForTimeout(500);
  console.log('board post',await p.locator('#boardForm .form-result').innerText());
  await panel(p,'polls');await p.click('.poll-option[data-option=po2]');await p.waitForTimeout(500);
  await panel(p,'calendar');await p.waitForTimeout(800);console.log('community counts',await p.evaluate(()=>({team:document.querySelectorAll('#teamCards .person').length,
    board:document.querySelectorAll('#boardFeed .feed-item').length,threads:document.querySelectorAll('#threadFeed .thread').length,
    circles:document.querySelectorAll('#circleCards .vol-card').length,shouts:document.querySelectorAll('#shoutoutFeed .feed-item').length,
    polls:document.querySelectorAll('#pollCards .poll').length,swaps:document.querySelectorAll('#swapFeed .feed-item').length,
    docs:document.querySelectorAll('#docCards .vol-card').length,digest:document.querySelectorAll('#digestFeed .feed-item').length,
    workspace:document.querySelectorAll('#workspaceCards .workspace-card').length,calendar:document.querySelectorAll('#monthCalendar .cal-cell.has').length,
    overflow:document.documentElement.scrollWidth-innerWidth})));
  await panel(p,'workspace');await p.click('#bridgeCheck');await p.waitForTimeout(400);
  await panel(p,'poster');await p.waitForTimeout(900);
  await p.selectOption('select[name=group]','wealdstone');
  await p.selectOption('select[name=language]','ur');
  await p.check('input[name=size][value=A5]');await p.waitForTimeout(600);
  console.log('poster',await p.evaluate(()=>({qr:!!document.querySelector('#posterQr svg'),sheet:document.querySelector('#posterSheet').className,boundaryDir:document.querySelector('#posterBoundary').dir,url:document.querySelector('#posterUrl').textContent})));
  await p.evaluate(()=>{window.__printed=0;window.print=()=>{window.__printed++}});
  await p.click('#posterGenerate');await p.waitForTimeout(300);
  await p.click('#posterPrint');await p.waitForTimeout(300);
  assert(await p.evaluate(()=>!!document.querySelector('#posterQr svg')),'poster QR did not render');console.log('poster audit/print',await p.evaluate(()=>({result:document.querySelector('#posterResult').textContent,printed:window.__printed})),calls.filter(x=>x.includes('/api/poster')));
  console.log('bridge check',await p.locator('#bridgeOutput').innerText());
  console.log('api calls',calls);
  await panel(p,'today');await p.waitForTimeout(300);
  await p.screenshot({path:shotDir+'/portal-mobile.png'});
  await panel(p,'directory');await p.click('#teamTableBtn');console.log('team table visible',await p.evaluate(()=>!document.querySelector('#teamTable').hidden));await p.click('#teamCardsBtn');
  await panel(p,'workspace');await p.waitForTimeout(300);
  await p.screenshot({path:shotDir+'/workspace-mobile.png'});
  await panel(p,'board');await p.waitForTimeout(300);
  await p.screenshot({path:shotDir+'/community-mobile.png'});
  console.log('errors',errs);assert(errs.length===0,'portal page errors: '+errs.join('; '));await c.close();
}
await browser.close();
