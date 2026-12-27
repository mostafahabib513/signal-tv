const puppeteer = require('puppeteer-core');
const B='https://signal-app-kbrv.onrender.com';
(async()=>{
  const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox']});
  const p=await b.newPage();
  await p.goto(B+'/',{waitUntil:'networkidle2'});
  await p.type('#u','mostafa'); await p.type('#p','22/2/2000');
  await Promise.all([p.click('button[type=submit]'),p.waitForFunction(()=>location.hash.includes('live'),{timeout:30000})]);
  await new Promise(r=>setTimeout(r,1500));
  await p.goto(B+'/#/account',{waitUntil:'networkidle2'});
  await new Promise(r=>setTimeout(r,1500));
  const info = await p.evaluate(()=>{
    const kvs=[...document.querySelectorAll('.kv')];
    const row=kvs.find(k=>k.innerText.includes('تاريخ الانتهاء'));
    const v=row && row.querySelector('.v');
    return {cls: v && v.className, dir: v && getComputedStyle(v).direction, text: v && v.textContent};
  });
  console.log(JSON.stringify(info));
  await b.close();
})().catch(e=>{console.error('FAIL',e.message);process.exit(1)});
