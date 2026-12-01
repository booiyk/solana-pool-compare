import {orientPool,commonSeries,sampleAnalysis,insightLines,buildBrief,cohortChange} from '/analytics.mjs';
const $=id=>document.getElementById(id),selected=new Map();
let pools=[],source='',provider='',token=null,snapshot=null,busy=false,listLoading=false,requestVersion=0,previousSnapshot=null;
const colors=['#176347','#395bb5','#a04c13'];
const usd=n=>n!==null&&Number.isFinite(n)&&n!==0&&Math.abs(n)<1e-8?'$'+n.toExponential(3):n===null||!Number.isFinite(n)?'N/A':new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',notation:n>=10000?'compact':'standard',maximumFractionDigits:n>0&&n<.01?8:n<1?5:2}).format(n);
const pct=n=>n===null||!Number.isFinite(n)?'N/A':`${n>=0?'+':''}${n.toFixed(2)}%`;
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const time=value=>new Date(value).toLocaleString('en-GB',{dateStyle:'medium',timeStyle:'short',timeZone:'UTC'})+' UTC';
const poolLink=p=>`https://www.geckoterminal.com/solana/pools/${encodeURIComponent(p.address)}`;
function showError(message='',focus=false){$('error').textContent=message;$('error').hidden=!message;if(message&&focus)$('error').focus();}
function setBusy(value){busy=value;const blocked=value||listLoading;$('search-button').disabled=blocked||listLoading;$('reset').disabled=blocked||listLoading;$('refresh').disabled=blocked||!selected.size;$('export').disabled=blocked||!snapshot;document.querySelectorAll('.pool,.token-study,.remove').forEach(el=>el.disabled=blocked);$('comparison').setAttribute('aria-busy',String(blocked));}
async function api(path){const response=await fetch(path,{signal:AbortSignal.timeout(45000)});const data=await response.json();if(!response.ok)throw new Error(data.error||'Unable to load data.');return data;}
function setSource(data){source=data.source;provider=data.provider;$('source').textContent=source;$('updated').textContent=(data.cached?'Cached snapshot · ':'Retrieved ')+time(data.fetchedAt||data.refreshedAt);$('provider-note').textContent=provider==='geckoterminal'?'Development source: GeckoTerminal public data. Authenticated CoinGecko validation pending.':'CoinGecko API credentials stay on the server.';}
async function loadPools(query='',study=false){
  if(busy||listLoading)return;
  if(study&&!/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(query)){showError('Same-token study requires a Solana token contract address, not a symbol.',true);$('search').setAttribute('aria-invalid','true');return;}
  $('search').removeAttribute('aria-invalid');listLoading=true;setBusy(busy);showError();$('status').textContent='Fetching pool candidates…';
  try{
    const data=await api(study?`/api/tokens/${encodeURIComponent(query)}/pools`:'/api/pools'+(query?'?q='+encodeURIComponent(query):''));
    const nextToken=study?query:null;
    if(token!==nextToken){selected.clear();snapshot=null;previousSnapshot=null;requestVersion++;}
    token=nextToken;history.replaceState(null,'',token?'?token='+encodeURIComponent(token):location.pathname);pools=data.pools.map(p=>({...p,fetchedAt:data.fetchedAt}));setSource(data);
    $('study-context').textContent=token?`Same-token study · ${token} · ${data.sample.count} candidates on the first provider-ranked page. All shares refer only to selected pools.`:'Exploration mode: token identities may differ. Sample shares are calculated only when selected pools share a token contract.';
    $('status').textContent=study?'Choose up to 3 pools for this exact token contract.':query?`Results for “${query}” · select up to 3 pools`:'Top Solana pools · select a pool or study its token';
    renderPools();renderComparison();
  }catch(error){showError(error.name==='TimeoutError'?'Request timed out. Please retry.':error.message,true);$('status').textContent='Candidate search failed. Existing comparison retained.';}
  finally{listLoading=false;setBusy(busy);}
}
function renderPools(){
  $('pool-count').textContent=`${pools.length} pools`;
  $('pool-list').innerHTML=pools.length?pools.map(p=>`<div class="pool-row"><button class="pool" data-address="${esc(p.address)}" aria-pressed="${selected.has(p.address)}"><span class="pool-top"><span class="token-icon" aria-hidden="true">${esc((p.baseSymbol||p.name).slice(0,2))}</span><span class="pool-name">${esc(p.name)}</span></span><span class="muted">${esc(p.dex)} · ${esc(p.address.slice(0,5))}…${esc(p.address.slice(-4))}</span><span class="pool-bottom"><span>Reserves <strong>${usd(p.liquidity)}</strong></span><span>${p.turnover===null?'N/A':p.turnover.toFixed(2)+'×'} turnover</span></span></button>${!token&&p.baseAddress?`<button class="token-study" data-token="${esc(p.baseAddress)}">Study ${esc(p.baseSymbol||'this token')} across pools ↗</button>`:''}</div>`).join(''):'<p class="loading">No matching pools. Try a different contract or search term.</p>';
  setBusy(busy);
}
function selectedPools(){return snapshot?.pools??[...selected.values()].map(p=>orientPool(p,token));}
function renderComparison(){
  const list=selectedPools();$('selection-count').textContent=`${list.length} / 3`;
  $('comparison').innerHTML=list.length?`<div class="compare-grid">${list.map((p,i)=>`<article class="compare-card" data-series="${i}"><div class="compare-head"><div><h3>${esc(p.name)}</h3><span class="muted">${esc(p.dex)} · ${esc(p.tokenSymbol||'base')} (${p.tokenSide})</span></div><button class="remove" data-remove="${esc(p.address)}" aria-label="Remove ${esc(p.name)}">×</button></div><div class="metric-label">CURRENT POOL RESERVES</div><div class="metric-value">${usd(p.liquidity)}</div><dl class="mini-metrics"><div><dt>24h pool volume</dt><dd>${usd(p.volume)}</dd></div><div><dt>Turnover</dt><dd>${p.turnover===null?'N/A':p.turnover.toFixed(2)+'×'}</dd></div><div><dt>Token price</dt><dd>${usd(p.price)}</dd></div><div><dt>24h token change</dt><dd>${pct(p.change24h)}</dd></div><div><dt>Base buys / sells</dt><dd>${p.buys??'N/A'} / ${p.sells??'N/A'}</dd></div></dl>${p.tokenSide==='quote'?'<p class="muted">24h change unavailable for quote token; chart uses quote-token candles. Buys/sells refer to the base token.</p>':''}<a class="source-link" href="${poolLink(p)}" target="_blank" rel="noopener noreferrer">Source pool · ${esc(p.address.slice(0,5))}…${esc(p.address.slice(-4))} ↗</a><div class="muted">Snapshot ${esc(time(p.fetchedAt))}</div><div class="token-contract">Token: ${esc(p.tokenAddress||'unavailable')}</div></article>`).join('')}</div>`:'<div class="empty"><h3>Start with a token, not just a ticker.</h3><p>Explore a pool, then choose “Study” to compare the same token contract across pools.</p></div>';
  const a=snapshot?sampleAnalysis(list,token):{comparable:false,reason:'Load a complete comparison to calculate sample shares.'};
  $('sample-analysis').innerHTML=a.comparable?`<p class="muted">${list.length} selected pools · USD reserves ${usd(a.liquidityTotal)} · rolling 24h volume ${usd(a.volumeTotal)} · snapshot skew ${a.snapshotSkewSeconds??'N/A'}s. Not a market-wide sample.</p><div class="table-scroll" role="region" aria-label="Sample shares table" tabindex="0"><table><thead><tr><th scope="col">Pool / DEX</th><th scope="col">Volume share</th><th scope="col">Reserve share</th><th scope="col">Gap (pp)</th></tr></thead><tbody>${a.rows.map(p=>`<tr><th scope="row">${esc(p.name)}<span class="muted">${esc(p.dex)} · ${esc(p.address.slice(0,6))}</span></th><td>${p.volumeShare===null?'N/A':p.volumeShare.toFixed(2)+'%'}</td><td>${p.liquidityShare===null?'N/A':p.liquidityShare.toFixed(2)+'%'}</td><td>${p.shareGap===null?'N/A':(p.shareGap>=0?'+':'')+p.shareGap.toFixed(2)}</td></tr>`).join('')}</tbody></table></div><p class="muted">Gap = volume share − reserve share. Whole-pool reserves include both assets. A positive gap is not a safety or execution-quality score.</p>`:`<p class="muted">${esc(a.reason)}</p>`;
  const change=cohortChange(snapshot,previousSnapshot);
  if(change)$('sample-analysis').insertAdjacentHTML('beforeend',`<p class="muted">Same-cohort change since ${esc(time(change.since))}: ${change.rows.map(p=>esc(p.name)+' '+(p.gapChange===null?'N/A':(p.gapChange>=0?'+':'')+p.gapChange.toFixed(2)+' pp')).join('; ')}. Two observations only; this does not establish a persistent trend.</p>`);
  if(token&&pools.length)$('sample-analysis').insertAdjacentHTML('beforeend',`<p class="muted">Coverage: ${list.length} selected of ${pools.length} candidates on the first returned page. Other pages and venues may be absent.</p>`);
  $('insights').innerHTML=snapshot?`<ul>${insightLines(list,token).map(line=>`<li>${esc(line)}</li>`).join('')}</ul><p>Figures describe the selected sample only. Reserves are snapshots; volume is a rolling flow.</p>`:'<p class="muted">Complete a comparison to generate a sourced note.</p>';
  renderChart();setBusy(busy);
}
async function loadComparison(refresh=false){
  if(busy||listLoading||!selected.size)return;
  const version=++requestVersion;showError();setBusy(true);$('comparison-status').textContent=refresh?'Refreshing metrics and price history together…':'Loading complete pool snapshots and price histories…';
  try{
    const params=new URLSearchParams({addresses:[...selected.keys()].join(',')});if(token)params.set('token',token);if(refresh)params.set('refresh','1');
    const data=await api('/api/comparison?'+params);
    if(version!==requestVersion)return;
    previousSnapshot=snapshot;snapshot=data;if(previousSnapshot)snapshot.baseline={token:previousSnapshot.token,provider:previousSnapshot.provider,refreshedAt:previousSnapshot.refreshedAt,pools:previousSnapshot.pools};selected.clear();data.pools.forEach(p=>selected.set(p.address,p));setSource(data);renderPools();renderComparison();
    const cached=data.pools.some(p=>p.cached)||Object.values(data.histories).some(h=>h.cached);const unavailable=Object.values(data.histories).filter(h=>h.error).length;
    $('comparison-status').textContent=`${refresh?'Refresh complete':'Comparison loaded'} · ${time(data.refreshedAt)}${cached?' · includes ≤60s local cached data':''}. Per-request timestamps are included in the export.${unavailable?' Price history unavailable for '+unavailable+' pool(s); snapshot analysis remains available.':''}`;
  }catch(error){if(version!==requestVersion)return;if(snapshot){selected.clear();snapshot.pools.forEach(p=>selected.set(p.address,p));renderPools();}showError(error.name==='TimeoutError'?'Comparison timed out. Please retry.':error.message,true);$('comparison-status').textContent=snapshot?'Refresh failed. Previous comparison retained; timestamps below have not changed.':'Comparison failed. Candidate snapshots shown; analysis and export remain unavailable.';}
  finally{if(version===requestVersion)setBusy(false);}
}
function renderChart(){
  $('chart').innerHTML='';$('legend').innerHTML='';
  if(!snapshot){$('chart-status').textContent='Load a comparison to inspect hourly selected-token prices.';return;}
  const list=snapshot.pools,c=commonSeries(list.map(p=>snapshot.histories[p.address].candles));
  snapshot.comparison=c;
  if(!c){const failures=Object.values(snapshot.histories).filter(h=>h.error).map(h=>h.error);$('chart-status').textContent=failures.length?'Price history unavailable: '+[...new Set(failures)].join(' ')+' Snapshot analysis remains available.':'Not enough shared hourly candles. Snapshot analysis remains available; no price curve is fabricated.';return;}
  const {start,end,series}=c,values=series.flat().map(p=>p.value);let min=Math.min(0,...values),max=Math.max(0,...values);const pad=(max-min)*.15||1;min-=pad;max+=pad;
  const W=760,H=280,L=64,R=20,T=22,B=42,x=t=>L+(t-start)/(end-start)*(W-L-R),y=v=>T+(max-v)/(max-min)*(H-T-B);
  let svg=`<svg class="chart-svg" viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="price-chart-title price-chart-desc"><title id="price-chart-title">Selected-token USD price performance, percent change</title><desc id="price-chart-desc">Shared hourly timestamps. Endpoint values are listed below the chart. ${esc(list.map(p=>p.name).join('; '))}</desc>`;
  for(let i=0;i<5;i++){const v=min+(max-min)*i/4;svg+=`<line x1="${L}" y1="${y(v)}" x2="${W-R}" y2="${y(v)}" stroke="#e1e6de"/><text x="${L-9}" y="${y(v)+4}" text-anchor="end">${v.toFixed(1)}%</text>`;}
  svg+=`<line x1="${L}" y1="${y(0)}" x2="${W-R}" y2="${y(0)}" stroke="#8a9b90" stroke-dasharray="4 4"/>`;
  series.forEach((points,i)=>{svg+=`<polyline points="${points.map(p=>`${x(p.time)},${y(p.value)}`).join(' ')}" fill="none" stroke="${colors[i]}" stroke-width="2.5" stroke-linejoin="round"/><circle cx="${x(points.at(-1).time)}" cy="${y(points.at(-1).value)}" r="4" fill="${colors[i]}"/>`;});
  for(let i=0;i<4;i++){const t=start+(end-start)*i/3;svg+=`<text x="${x(t)}" y="${H-14}" text-anchor="${i===0?'start':i===3?'end':'middle'}">${new Date(t*1000).toISOString().slice(11,16)} UTC</text>`;}
  $('chart').innerHTML=svg+'</svg>';
  $('chart-status').textContent=`${time(start*1000)} → ${time(end*1000)} · ${series[0].length} shared hourly observations · baseline 0%${token?' · same token contract':sampleAnalysis(list,null).comparable?' · same base-token contract':' · cross-token exploration'}.`;
  $('legend').innerHTML=list.map((p,i)=>`<span data-series="${i}"><i aria-hidden="true"></i>${esc(p.name)} (${esc(p.dex)}) ${pct(series[i].at(-1).value)}</span>`).join('');
}
function exportBrief(){if(!snapshot||busy)return;const text=buildBrief({...snapshot,comparison:snapshot.comparison});const url=URL.createObjectURL(new Blob([text],{type:'text/markdown;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download=`solana-pool-brief-${new Date().toISOString().slice(0,10)}.md`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
$('search-form').addEventListener('submit',e=>{e.preventDefault();loadPools($('search').value.trim(),document.querySelector('input[name=mode]:checked').value==='token');});
$('reset').addEventListener('click',()=>{$('search').value='';document.querySelector('input[value=explore]').checked=true;loadPools();});
$('pool-list').addEventListener('click',async e=>{
  if(busy||listLoading)return;const study=e.target.closest('[data-token]');
  if(study){$('search').value=study.dataset.token;document.querySelector('input[value=token]').checked=true;await loadPools(study.dataset.token,true);return;}
  const button=e.target.closest('[data-address]');if(!button)return;const address=button.dataset.address;showError();
  if(selected.has(address))selected.delete(address);else{if(selected.size>=3){showError('Three pools selected. Remove one before adding another.',true);return;}selected.set(address,pools.find(p=>p.address===address));}
  if(!selected.size)snapshot=null;renderPools();renderComparison();if(selected.size)await loadComparison();else $('comparison-status').textContent='No comparison loaded.';if($('error').hidden)document.querySelector(`[data-address="${address}"]`)?.focus();
});
$('comparison').addEventListener('click',async e=>{if(busy||listLoading)return;const button=e.target.closest('[data-remove]');if(!button)return;selected.delete(button.dataset.remove);if(!selected.size)snapshot=null;renderPools();renderComparison();if(selected.size)await loadComparison();else $('comparison-status').textContent='No comparison loaded.';if($('error').hidden)($('comparison').querySelector('.remove')||$('pool-list').querySelector('.pool'))?.focus();});
$('refresh').addEventListener('click',()=>loadComparison(true));$('export').addEventListener('click',exportBrief);
const initialToken=new URLSearchParams(location.search).get('token');
if(initialToken){$('search').value=initialToken;document.querySelector('input[value=token]').checked=true;loadPools(initialToken,true);}else loadPools();
