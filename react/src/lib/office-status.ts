export function officeStatusText(now=new Date()){
 const parts=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/London',weekday:'short',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(now);
 const get=(t:string)=>parts.find(p=>p.type===t)?.value||'';
 const date=`${get('year')}-${get('month')}-${get('day')}`; const mins=Number(get('hour'))*60+Number(get('minute')); const day=get('weekday');
 const special:Record<string,[number,number]|null>={'2026-12-21':[600,900],'2026-12-22':null,'2026-12-23':[540,900],'2026-12-24':[660,900],'2026-12-25':null,'2026-12-28':null,'2026-12-29':null,'2026-12-30':[540,900],'2026-12-31':[660,900],'2027-01-01':null,'2027-03-26':null,'2027-03-29':null,'2027-05-03':null,'2027-05-31':null,'2027-08-30':null,'2027-12-27':null,'2027-12-28':null,'2028-01-03':null,'2028-04-14':null,'2028-04-17':null,'2028-05-01':null,'2028-05-29':null,'2028-08-28':null,'2028-12-25':null,'2028-12-26':null};
 const hours=date in special?special[date]:['Mon','Wed','Thu'].includes(day)?[540,900]:null;
 const open=!!hours&&mins>=hours[0]&&mins<hours[1];
 return open?'We are open now. Call 020 8427 5720. If we cannot answer, please leave a message and we will call you back, usually within two working days. The office is open Monday, Wednesday and Thursday, 9am to 3pm. Email admin@bereavementcareandsupport.co.uk':'We are currently closed. The office is open Monday, Wednesday and Thursday, 9am to 3pm. Call 020 8427 5720. Leave a message and we will call you back, usually within two working days. The office is open Monday, Wednesday and Thursday, 9am to 3pm. Email admin@bereavementcareandsupport.co.uk';
}
export function updateOfficeStatus(){document.querySelectorAll('[data-office-status]').forEach(el=>{el.textContent=officeStatusText()})}
