const puppeteer = require('puppeteer-core');
const B = 'https://signal-app-kbrv.onrender.com';
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox','--hide-scrollbars'] });
  const p = await b.newPage();
  await p.setViewport({ width: 1200, height: 900, deviceScaleFactor: 1.5 });
  await p.goto(B + '/', { waitUntil: 'networkidle2' });
  await p.waitForSelector('#u');
  await p.type('#u', 'admin'); await p.type('#p', 'Signal@2027');
  await Promise.all([p.click('button[type=submit]'), p.waitForFunction(() => location.hash.includes('live'), { timeout: 30000 })]);
  await p.goto(B + '/admin#channels', { waitUntil: 'networkidle2' });
  await sleep(1500);
  await p.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await sleep(700);
  await p.screenshot({ path: '/workspace/signal-tv/shots/18-channels-bottom.png' });
  console.log('ok');
  await b.close();
})().catch(e => { console.error('FAIL', e.message); process.exit(1); });
