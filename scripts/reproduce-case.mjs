import {readFile,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {commonSeries,sampleAnalysis,buildBrief} from '../analytics.mjs';
const snapshot=JSON.parse(await readFile(new URL('../artifacts/live-snapshot.json',import.meta.url),'utf8'));
if(snapshot.provenance){const p=snapshot.provenance;const addresses=p.candidates.pools.filter(pool=>pool.liquidity>0&&pool.volume>0).slice(0,3).map(pool=>pool.address);assert.deepEqual(addresses,p.selectedAddresses);assert.deepEqual(addresses,snapshot.pools.map(pool=>pool.address));}
const analysis=sampleAnalysis(snapshot.pools,snapshot.token);assert.ok(analysis.comparable);
const comparison=commonSeries(snapshot.pools.map(p=>snapshot.histories[p.address].candles));
const expected=snapshot.comparison;
assert.deepEqual(comparison,expected);
for(const field of ['liquidityShare','volumeShare']){const rows=analysis.rows.filter(r=>r[field]!==null);if(rows.length)assert.ok(Math.abs(rows.reduce((n,r)=>n+r[field],0)-100)<1e-8);}
await writeFile(new URL('../artifacts/reproduced-brief.md',import.meta.url),buildBrief({...snapshot,comparison}));
console.log(JSON.stringify({provider:snapshot.provider,selectedPools:snapshot.pools.length,sharedCandles:comparison?.series[0].length??0,result:'Archived calculation reproduced offline.'}));
