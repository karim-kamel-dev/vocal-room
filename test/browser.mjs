import { chromium } from 'playwright-core';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
const html=await readFile('build/index.html');
const server=createServer((req,res)=>{if(req.url!=='/'){res.writeHead(404);res.end();return;}res.writeHead(200,{'Content-Type':'text/html;charset=utf-8'});res.end(html);});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const browser=await chromium.launch({executablePath:'/opt/google/chrome/chrome',headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream','--use-file-for-fake-audio-capture=/tmp/fake-vocal.wav']});
try {
const ctx=await browser.newContext({viewport:{width:390,height:800},deviceScaleFactor:2,acceptDownloads:true,permissions:['microphone'],isMobile:true,hasTouch:true});
const page=await ctx.newPage();const errors=[];page.on('pageerror',e=>{console.log('ERROR',e);errors.push(e);});page.on('console',m=>console.log('browser',m.type(),m.text()));
await page.goto('http://127.0.0.1:'+server.address().port);await page.evaluate(()=>document.fonts.ready);await page.screenshot({path:'/downloads/vocal-01-studio-ar.png',fullPage:true});
await page.click('#record');await page.waitForSelector('body.is-recording',{timeout:6000});await page.waitForFunction(()=>parseFloat(document.querySelector('#meter').style.getPropertyValue('--level'))>15,{timeout:5000});await page.waitForTimeout(1000);await page.screenshot({path:'/downloads/vocal-02-recording-ar.png',fullPage:true});
await page.click('#record');await page.waitForFunction(()=>!document.querySelector('#play').disabled);await page.click('#language');await page.click('[data-tab="space"]');
await page.locator('#knob-delay').evaluate(x=>{x.value=43;x.dispatchEvent(new Event('input',{bubbles:true}));});await page.locator('#knob-room').evaluate(x=>{x.value=28;x.dispatchEvent(new Event('input',{bubbles:true}));});
await page.click('#play');await page.waitForFunction(()=>document.querySelector('#play').getAttribute('aria-label')==='Pause');await page.screenshot({path:'/downloads/vocal-03-effects-en.png',fullPage:true});
await page.click('[data-mode="master"]');await page.click('[data-tab="master"]');await page.waitForFunction(()=>!document.querySelector('#stats').hidden,{timeout:65000});await page.screenshot({path:'/downloads/vocal-04-master-en.png',fullPage:true});
await page.click('[data-mode="dry"]');await page.click('[data-mode="fx"]');
const d=page.waitForEvent('download');await page.click('#export');await (await d).saveAs('/tmp/vocal-mic-export.wav');
await page.locator('#pick').setInputFiles('/tmp/long-vocal.wav');await page.click('#confirm');await page.waitForFunction(()=>!document.querySelector('#export').disabled);
const d2=page.waitForEvent('download',{timeout:85000});await page.click('#export');await (await d2).saveAs('/tmp/vocal-3min-export.wav');
const px=await page.evaluate(()=>({page:document.documentElement.scrollWidth,viewport:innerWidth,height:document.documentElement.scrollHeight}));assert.equal(px.page,px.viewport);assert.equal(errors.length,0);console.log('pass',px);
await page.setViewportSize({width:320,height:660});await page.click('#language');await page.screenshot({path:'/downloads/vocal-05-320-ar.png',fullPage:true});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),320);
} finally {await browser.close();server.close();}
