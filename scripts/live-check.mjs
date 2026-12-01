import http from 'node:http';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createApp} from '../server.mjs';
import {commonSeries,buildBrief,sampleAnalysis} from '../analytics.mjs';
const authenticated=process.argv.includes('--coingecko');
if(authenticated&&(!process.env.COINGECKO_API_KEY||!['coingecko-demo','coingecko-pro'].includes(process.env.DATA_PROVIDER))){console.error('Authenticated validation requires DATA_PROVIDER=coingecko-demo or coingecko-pro and COINGECKO_API_KEY in the local .env. No key was sent.');process.exit(1);}
const server=http.createServer(createApp());await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
let browser;
async function get(path){for(let attempt=0;attempt<3;attempt++){const r=await fetch(base+path);const data=await r.json();if(r.status===429&&attempt<2){console.log('Provider rate limit: retrying this unfinished live check after 60 seconds.');await new Promise(resolve=>setTimeout(resolve,60000));continue;}assert.equal(r.status,200,JSON.stringify(data));return data;}}
try{
  await mkdir('artifacts',{recursive:true});
  const query=process.env.CASE_QUERY||'BONK';
  const results=await get('/api/pools?q='+encodeURIComponent(query));
  const match=results.pools.find(p=>p.baseSymbol?.toUpperCase()===query.toUpperCase());
  assert.ok(match?.baseAddress,'No exact provider-symbol match; set CASE_QUERY to a token symbol with multiple pools. Symbol is discovery only, never the token identity.');
  const token=match.baseAddress,candidates=await get(`/api/tokens/${token}/pools`);
  const chosen=candidates.pools.filter(p=>p.liquidity>0&&p.volume>0).slice(0,3);assert.ok(chosen.length>=2,'Need two pools for a case study.');
  let snapshot=await get('/api/comparison?'+new URLSearchParams({addresses:chosen.map(p=>p.address).join(','),token}));
  snapshot.comparison=commonSeries(snapshot.pools.map(p=>snapshot.histories[p.address].candles));
  const analysis=sampleAnalysis(snapshot.pools,token);assert.ok(analysis.comparable);assert.ok(analysis.rows.every(p=>p.tokenAddress===token));
  if(authenticated){assert.ok(Object.values(snapshot.histories).every(h=>!h.error),'Authenticated validation requires successful histories');assert.ok(snapshot.comparison?.series[0].length>=2,'Authenticated validation requires shared price observations');}
  const provenance={query,token,discovery:results,candidates,selectionRule:'First up to three provider-ranked pools with positive volume and reserves',selectedAddresses:chosen.map(p=>p.address)};
  snapshot.generatedAt=snapshot.refreshedAt;await writeFile('artifacts/live-snapshot.json',JSON.stringify(snapshot,null,2)+'\n');await writeFile('artifacts/sample-brief.md',buildBrief(snapshot));
  if(process.argv.includes('--media')){
    const {chromium}=await import('@playwright/test');
    browser=await chromium.launch({headless:true});
    const context=await browser.newContext({viewport:{width:1440,height:1000},acceptDownloads:true,recordVideo:{dir:'artifacts/video-raw',size:{width:1440,height:1000}}});
    const page=await context.newPage();let displayedResponse,previousResponse;page.on('response',response=>{if(new URL(response.url()).pathname==='/api/comparison'&&response.ok()){previousResponse=displayedResponse;displayedResponse=response.json();}});const errors=[];page.on('pageerror',e=>errors.push(e.message));
    const caption=async(text)=>{await page.evaluate(text=>{let el=document.querySelector('.demo-caption');if(!el){el=document.createElement('div');el.className='demo-caption';document.body.append(el);}el.textContent=text;},text);};
    const pause=()=>page.waitForTimeout(3500);
    await page.goto(base+'/?token='+token);await page.locator('.pool').first().waitFor({timeout:30000});
    await caption('Pool Compare — walkthrough using '+snapshot.source+'. '+(snapshot.provider==='geckoterminal'?'Public development source.':'Authenticated CoinGecko integration.'));await pause();
    await page.locator('input[value=token]').check();await page.locator('#search').fill(token);await page.locator('#search-button').click();await page.locator('#study-context').filter({hasText:token}).waitFor();
    await caption('Identify the token by its exact Solana contract. A matching ticker alone is not enough.');await pause();
    for(const p of chosen){await page.locator(`[data-address="${p.address}"]`).click();await page.locator('#export:enabled').waitFor({timeout:45000});}
    await page.locator('#comparison').scrollIntoViewIfNeeded();await caption('Compare current pool reserves and rolling 24-hour volume. Quote-side tokens are handled explicitly.');await pause();
    await page.locator('#sample-analysis').scrollIntoViewIfNeeded();await caption('Volume share minus reserve share reveals imbalance inside the selected sample, not the whole market.');await pause();
    await page.locator('#chart').scrollIntoViewIfNeeded();await caption(snapshot.comparison?'Price curves use the same token and shared hourly timestamps. Missing observations are not invented.':'Price history is rate-limited by the provider. Snapshot analysis remains available; no curve is fabricated.');await pause();
    await page.locator('#refresh').scrollIntoViewIfNeeded();await page.locator('#refresh').click();await page.locator('#refresh:enabled').waitFor({timeout:45000});await caption((await page.locator('#comparison-status').textContent()).includes('Refresh failed')?'The provider rejected refresh. The previous comparison is retained with its original timestamps.':'Refresh replaces metrics and history together. A failed refresh preserves the previous comparison.');await pause();
    const downloadPromise=page.waitForEvent('download');await page.locator('#export').click();await(await downloadPromise).saveAs('artifacts/sample-brief.md');await caption('Export a sourced research brief with pool addresses, formulas, and retrieval timestamps.');await pause();
    await page.locator('.methodology summary').click();await page.locator('.methodology').scrollIntoViewIfNeeded();await caption('Limitations are part of the result: reserve value is not executable depth, and turnover is not organic demand.');await pause();
    await page.locator('.methodology summary').click();await page.evaluate(()=>document.querySelector('.demo-caption')?.remove());await page.evaluate(()=>window.scrollTo(0,0));await page.screenshot({path:'artifacts/desktop.png',fullPage:true});
    for(const width of [375,768,1024,1440]){await page.setViewportSize({width,height:900});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,`Horizontal page overflow at ${width}`);}
    await page.setViewportSize({width:375,height:812});await page.screenshot({path:'artifacts/mobile.png',fullPage:true});assert.deepEqual(errors,[]);
    // Archive exactly the successful response displayed in the recorded browser.
    assert.ok(displayedResponse,'Browser comparison response not captured');snapshot=await displayedResponse;if(previousResponse){const old=await previousResponse;snapshot.baseline={token:old.token,provider:old.provider,refreshedAt:old.refreshedAt,pools:old.pools};}snapshot.comparison=commonSeries(snapshot.pools.map(p=>snapshot.histories[p.address].candles));
    const video=page.video();await context.close();await video.saveAs('artifacts/walkthrough-preview.webm');await browser.close();browser=null;
  }
  snapshot.provenance=provenance;snapshot.generatedAt=process.argv.includes('--media')?(await readFile('artifacts/sample-brief.md','utf8')).match(/^Exported: (.+)$/m)[1]:snapshot.refreshedAt;
  await writeFile('artifacts/live-snapshot.json',JSON.stringify(snapshot,null,2)+'\n');
  await writeFile('artifacts/sample-brief.md',buildBrief(snapshot));
  const study=['# Case study: one token, several Solana pools','',`Captured ${snapshot.refreshedAt}. Source: ${snapshot.source}.`, '',`Discovery query: ${query}. The provider labels the token ${match.baseSymbol}; identity throughout this study is the exact contract \`${token}\`. The label is not an authenticity or safety endorsement.`, '',`Selection: first ${chosen.length} pools on the provider-ranked first page with positive volume and reserves, out of ${candidates.pools.length} candidates returned. This is a convenience sample, not an exhaustive market survey. No pool was chosen because it had a favorable calculated share gap.`, '',buildBrief(snapshot),'','## Reproduce','', '`npm run check:live` repeats discovery and retrieval. Market values and even selected pools can change; use the archived `artifacts/live-snapshot.json` to reproduce the captured calculation exactly.','',snapshot.provider==='geckoterminal'?'Status: this is a live GeckoTerminal development case study. Authenticated CoinGecko mode must be validated before submission.':'Status: retrieved through the configured authenticated CoinGecko provider.',''].join('\n');
  await writeFile('docs/case-study.md',study);
  console.log(JSON.stringify({provider:snapshot.provider,token,pools:snapshot.pools.map(p=>({address:p.address,name:p.name,side:p.tokenSide})),candles:snapshot.comparison?.series[0].length??0,caseStudy:'docs/case-study.md',media:process.argv.includes('--media')}));
}finally{if(browser)await browser.close();server.close();}
