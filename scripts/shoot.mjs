import puppeteer from 'puppeteer-core';
import fs from 'node:fs/promises';

const BASE = process.env.BASE || 'http://localhost:3100';
const OUT = '/downloads/movixa';
const CHROME = '/usr/bin/google-chrome';

const shots = [
  { name: 'desktop-home', url: '/', vp: { width: 1440, height: 900 }, scale: 1.5, full: true },
  { name: 'desktop-home-hero', url: '/', vp: { width: 1440, height: 900 }, scale: 1.5, full: false },
  { name: 'tablet-home', url: '/', vp: { width: 834, height: 1112 }, scale: 1.5, full: true },
  { name: 'phone-home', url: '/', vp: { width: 390, height: 844 }, scale: 2, full: true },
  { name: 'desktop-title', url: '/title/tvmaze-50746', vp: { width: 1440, height: 900 }, scale: 1.5, full: true },
  { name: 'phone-title', url: '/title/tvmaze-50746', vp: { width: 390, height: 844 }, scale: 2, full: true },
  { name: 'desktop-search', url: '/search?q=%D8%A7%D9%84%D8%A7%D8%AE%D8%AA%D9%8A%D8%A7%D8%B1', vp: { width: 1440, height: 900 }, scale: 1.5, full: false },
];

await fs.mkdir(OUT, { recursive: true });
const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: 'new',
  args: ['--no-sandbox', '--disable-gpu', '--font-render-hinting=none', '--lang=ar'],
});

for (const s of shots) {
  const page = await browser.newPage();
  await page.setViewport({ ...s.vp, deviceScaleFactor: s.scale, isMobile: s.vp.width < 500, hasTouch: s.vp.width < 900 });
  await page.goto(BASE + s.url, { waitUntil: 'networkidle0', timeout: 90000 });
  await page.evaluate(async () => {
    document.querySelectorAll('img').forEach((img) => (img.loading = 'eager'));
    const step = Math.round(window.innerHeight * 0.8);
    for (let y = 0; y < document.body.scrollHeight; y += step) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 90));
    }
    window.scrollTo(0, 0);
    await new Promise((r) => setTimeout(r, 400));
  });
  await page.evaluate(async () => {
    await Promise.all([...document.images].filter((i) => !i.complete).map((i) => new Promise((r) => (i.onload = i.onerror = r))));
  });
  await new Promise((r) => setTimeout(r, 500));
  await page.screenshot({ path: `${OUT}/${s.name}.png`, fullPage: s.full });
  const stat = await fs.stat(`${OUT}/${s.name}.png`);
  console.log(s.name, `${(stat.size / 1e6).toFixed(1)}MB`);
  await page.close();
}
await browser.close();
