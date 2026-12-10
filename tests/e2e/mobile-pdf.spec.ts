import {test,expect,devices} from '@playwright/test';
import {execFileSync} from 'node:child_process';
import {mkdirSync,readFileSync} from 'node:fs';
import path from 'node:path';

const example=async(page)=>{await page.goto('/');await page.getByRole('button',{name:'Try example'}).click();await expect(page.locator('#output')).toContainText('₹20,000')};
const viewports=[{width:320,height:568},{width:360,height:800},{width:375,height:812},{width:390,height:844},{width:412,height:915},{width:768,height:1024},{width:844,height:390}];
for(const viewport of viewports)test('responsive '+viewport.width+'x'+viewport.height,async({page})=>{
  await page.setViewportSize(viewport);const errors=[];page.on('pageerror',e=>errors.push(e.message));await example(page);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
  await expect(page.locator('#print')).toBeEnabled();
  await page.locator('#salary').fill('75000');await expect(page.locator('#output')).toContainText('₹45,000');
  await page.locator('#debtStatus').selectOption('unsure');await expect(page.locator('#output')).toContainText('Debt clarification cash');
  await page.locator('#output [data-task]').first().check();await expect(page.locator('#remaining')).toContainText('Remaining');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
  expect(errors).toEqual([]);
});
for(const name of ['iPhone 13','Pixel 7'])test('touch interaction '+name,async({browser})=>{
  const device=devices[name];const {defaultBrowserType,...options}=device;const context=await browser.newContext(options);
  try{const page=await context.newPage();await page.goto('/');await page.getByRole('button',{name:'Try example'}).tap();await expect(page.locator('#output')).toContainText('₹8,000');
  await page.locator('#complete').tap();await expect(page.locator('#output')).toContainText('balance takes precedence');
  await page.locator('#balance').fill('180000');await expect(page.locator('#output')).toContainText('100.0% funded');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  }finally{await context.close()}
});
test('print button triggers browser print and invalid input disables it',async({page})=>{
 await example(page);await page.evaluate(()=>{window.print=()=>{window.__printed=true}});await page.locator('#print').click();expect(await page.evaluate(()=>window.__printed)).toBe(true);
 await page.locator('#salary').fill('-1');await expect(page.locator('#print')).toBeDisabled();
});
const variants=[
 {name:'standard',configure:async(page)=>{},required:['20,000','8,000','17 months','Payday checklist','Educational beta'],max:1},
 {name:'deficit',configure:async(page)=>{await page.locator('#salary').fill('10000')},required:['Monthly deficit','20,000','Fixed commitments exceed income','Educational beta'],max:1},
 {name:'unknown-debt',configure:async(page)=>{await page.locator('#debtStatus').selectOption('unsure')},required:['Debt clarification cash','Debt details are unresolved','20,000','Payday checklist'],max:2},
 {name:'fund-complete',configure:async(page)=>{await page.locator('#balance').fill('180000');await page.locator('#complete').check()},required:['100.0% funded','10,000','Payday checklist'],max:2},
 {name:'high-debt',configure:async(page)=>{await page.locator('#debtStatus').selectOption('details');const row=page.locator('.debtrow').first();await row.locator('[data-k=type]').selectOption('revolving');await row.locator('[data-k=rate]').fill('36');await row.locator('[data-k=outstanding]').fill('50000');await row.locator('[data-k=minimum]').fill('5000');await row.locator('[data-k=eligibility]').selectOption('yes');await row.locator('[data-k=cap]').fill('20000')},required:['Extra repayment by debt','20,000','Payday checklist'],max:2}
];
for(const v of variants)test('PDF '+v.name,async({page,browserName},testInfo)=>{
 test.skip(browserName!=='chromium','Native PDF generation uses Chromium');
 await example(page);await v.configure(page);await expect(page.locator('#print')).toBeEnabled();
 await page.emulateMedia({media:'print'});await expect(page.locator('.inputs')).toBeHidden();await expect(page.locator('.privacy')).toBeHidden();await expect(page.locator('#output')).toBeVisible();
 const dir=path.resolve('qa-output');mkdirSync(dir,{recursive:true});const pdf=path.join(dir,v.name+'.pdf');
 const bytes=await page.pdf({path:pdf,preferCSSPageSize:true,printBackground:true});
 expect(bytes.subarray(0,5).toString()).toBe('%PDF-');
 const info=execFileSync('pdfinfo',[pdf],{encoding:'utf8'});const pages=Number(info.match(/^Pages:\s+(\d+)/m)?.[1]);expect(pages).toBeGreaterThan(0);expect(pages).toBeLessThanOrEqual(v.max);
 const dim=info.match(/Page size:\s+([\d.]+) x ([\d.]+) pts/);expect(dim).not.toBeNull();expect(Math.abs(Number(dim[1])-595.28)).toBeLessThan(1.5);expect(Math.abs(Number(dim[2])-841.89)).toBeLessThan(1.5);
 const text=execFileSync('pdftotext',['-layout',pdf,'-'],{encoding:'utf8'}).replace(/\s+/g,' ');
 for(const item of v.required)expect(text).toContain(item);
 expect(text).toContain('Designed and developed by Sreejith S');expect(text).not.toContain('Refine commitments');expect(text).not.toContain('Copy scenario link');
 // Inspect word bounding boxes against the A4 page edges (no clipped text outside page).
 const xml=execFileSync('pdftotext',['-bbox',pdf,'-'],{encoding:'utf8'});
 for(const m of xml.matchAll(/<word xMin="([\d.]+)" yMin="([\d.]+)" xMax="([\d.]+)" yMax="([\d.]+)"/g)){const [x1,y1,x2,y2]=m.slice(1).map(Number);expect(x1).toBeGreaterThanOrEqual(0);expect(y1).toBeGreaterThanOrEqual(0);expect(x2).toBeLessThanOrEqual(596);expect(y2).toBeLessThanOrEqual(843)}
 execFileSync('pdftoppm',['-r','120','-png',pdf,path.join(dir,v.name)]);
 await testInfo.attach(v.name+'.pdf',{body:readFileSync(pdf),contentType:'application/pdf'});
 console.log('PDF VERIFIED '+v.name+': '+pages+' page(s), '+bytes.length+' bytes; required text and page boundaries passed');
});
