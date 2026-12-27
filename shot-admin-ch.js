const puppeteer = require('puppeteer-core');
const B = 'https://signal-app-kbrv.onrender.com';
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new',
    args: ['--no-sandbox', '--hide-scrollbars', '--force-device-scale-factor=1.5'] });
  const p = await b.newPage();
  await p.setViewport({ width: 1440, height: 1000, deviceScaleFactor: 1.5 });
  await p.goto(B + '/', { waitUntil: 'networkidle2' });
  await p.waitForSelector('#u');
  await p.type('#u', 'admin'); await p.type('#p', 'Signal@2027');
  await Promise.all([p.click('button[type=submit]'), p.waitForFunction(() => location.hash.includes('live'), { timeout: 30000 })]);
  await p.goto(B + '/admin#channels', { waitUntil: 'networkidle2' });
  await sleep(1800);
  await p.screenshot({ path: '/workspace/signal-tv/shots/16-admin-channels-50.png' });
  // open bulk modal and paste sample lines
  await p.click('#bulk-ch');
  await sleep(600);
  await p.type('#bulk-text', 'قناة النيل | https://example.com/nile.m3u8 | 1,2\nقناة الصحراء | https://example.com/sahara.m3u8\nقناة سيناء | https://example.com/sinai.m3u8 | 2\nقناة الإسكندرية | https://example.com/alex.m3u8 | 1');
  await sleep(400);
  await p.screenshot({ path: '/workspace/signal-tv/shots/17-bulk-modal.png' });
  console.log('ok');
  await b.close();
})().catch(e => { console.error('FAIL', e.message); process.exit(1); });
