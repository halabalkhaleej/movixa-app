import puppeteer from 'puppeteer-core';
const BASE='https://movixa-app-wi76.onrender.com';
const pw = process.argv[2];
const b = await puppeteer.launch({ executablePath:'/usr/bin/google-chrome', headless:'new', args:['--no-sandbox','--disable-gpu','--lang=ar'] });
const p = await b.newPage();
await p.setViewport({width:1440,height:1200,deviceScaleFactor:2});
await p.goto(BASE+'/admin',{waitUntil:'networkidle2',timeout:180000});
await p.type('input[type=password]', pw);
await p.evaluate(()=>{const x=[...document.querySelectorAll('button')].find(y=>y.textContent.trim()==='دخول'); if(x) x.click();});
await new Promise(r=>setTimeout(r,9000));
const clickRowButton = async (label) => {
  const r = await p.evaluate((label) => {
    const row = [...document.querySelectorAll('tbody tr')].find(r => r.innerText.includes('His Girl'));
    if (!row) return 'row-not-found';
    const btn = [...row.querySelectorAll('button')].find(b => b.textContent.trim() === label);
    if (!btn) return 'btn-not-found';
    btn.click(); return 'clicked';
  }, label);
  await new Promise(x=>setTimeout(x,4000));
  return r;
};
const servedFirst = async () => {
  await p.goto(BASE+'/watch/ia-his_girl_friday',{waitUntil:'networkidle2',timeout:120000});
  return await p.evaluate(() => { const v=document.querySelector('video'); return v ? v.src.split('/').pop() : 'no-video'; });
};
console.log('1 initial:', await servedFirst());
await p.goto(BASE+'/admin',{waitUntil:'networkidle2',timeout:120000}); await new Promise(r=>setTimeout(r,2000));
console.log('2 stop primary:', await clickRowButton('إيقاف'));
console.log('3 after stop:', await servedFirst());
await p.goto(BASE+'/admin',{waitUntil:'networkidle2',timeout:120000});
await p.screenshot({path:'/downloads/movixa/render-admin-stopped.png'});
console.log('4 start:', await clickRowButton('تشغيل'));
console.log('5 after start:', await servedFirst());
await b.close();
