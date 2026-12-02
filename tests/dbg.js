const { chromium } = require('playwright-core');
(async () => {
  const b = await chromium.launch({executablePath:'/usr/bin/google-chrome-stable',headless:true,args:['--no-sandbox']}); const p = await b.newPage();
  p.on('pageerror', e => console.log('ERR', e.message));
  await p.goto('http://localhost:8765/'); await p.waitForTimeout(500);
  const r = await p.evaluate(process.argv[2] ? eval('('+process.argv[2]+')') : null);
  console.log(JSON.stringify(r, null, 0));
  await b.close();
})();
