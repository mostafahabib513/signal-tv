const puppeteer = require('puppeteer-core');
const B = 'https://signal-app-kbrv.onrender.com';
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new',
    args: ['--no-sandbox','--autoplay-policy=no-user-gesture-required','--hide-scrollbars','--mute-audio'] });
  const p = await b.newPage();
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await p.goto(B + '/', { waitUntil: 'networkidle2' });
  await p.waitForSelector('#u');
  await p.type('#u', 'mostafa');
  await p.type('#p', '22/2/2000');
  await Promise.all([p.click('button[type=submit]'), p.waitForFunction(() => location.hash.includes('live'), { timeout: 30000 })]);
  await new Promise(r => setTimeout(r, 2500));
  const chans = await p.$$eval('.ch-card', els => els.length);
  const name = await p.evaluate(() => document.body.innerText.slice(0, 120).replace(/\n/g, ' | '));
  await p.screenshot({ path: '/workspace/signal-tv/shots/13-mostafa-live.png' });
  await p.goto(B + '/#/library', { waitUntil: 'networkidle2' });
  await new Promise(r => setTimeout(r, 1800));
  const posters = await p.$$eval('.po-card', els => els.length);
  await p.screenshot({ path: '/workspace/signal-tv/shots/14-mostafa-library.png' });
  await p.goto(B + '/#/account', { waitUntil: 'networkidle2' });
  await new Promise(r => setTimeout(r, 1200));
  const acct = await p.evaluate(() => document.body.innerText.replace(/\n/g, ' | ').slice(0, 220));
  await p.screenshot({ path: '/workspace/signal-tv/shots/15-mostafa-account.png' });
  console.log(JSON.stringify({ chans, posters, head: name, acct }, null, 1));
  await b.close();
})().catch(e => { console.error('FAIL', e.message); process.exit(1); });
