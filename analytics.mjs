export function number(value) {
  if (value === null || value === undefined || value === '' || typeof value === 'boolean') return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}
export function normalizePool(pool, included = []) {
  const a = pool.attributes ?? {};
  const related = key => included.find(item => item.id === pool.relationships?.[key]?.data?.id)?.attributes;
  const address = key => related(key)?.address ?? pool.relationships?.[key]?.data?.id?.replace(/^solana_/, '') ?? null;
  const liquidity = number(a.reserve_in_usd), volume = number(a.volume_usd?.h24);
  return {
    address: a.address, name: a.name ?? a.address,
    dex: related('dex')?.name ?? pool.relationships?.dex?.data?.id ?? 'Unknown DEX',
    baseSymbol: related('base_token')?.symbol ?? null, baseAddress: address('base_token'),
    quoteSymbol: related('quote_token')?.symbol ?? null, quoteAddress: address('quote_token'),
    basePrice: number(a.base_token_price_usd), quotePrice: number(a.quote_token_price_usd),
    price: number(a.base_token_price_usd), liquidity, volume,
    change24h: number(a.price_change_percentage?.h24),
    buys: number(a.transactions?.h24?.buys), sells: number(a.transactions?.h24?.sells),
    turnover: liquidity !== null && liquidity > 0 && volume !== null ? volume / liquidity : null,
  };
}
export function tokenSide(pool, token) {
  if (!token) return 'base';
  return pool.baseAddress === token ? 'base' : pool.quoteAddress === token ? 'quote' : null;
}
export function orientPool(pool, token) {
  const side = tokenSide(pool, token);
  if (!side) throw new Error('Selected token is not present in this pool.');
  return {...pool, tokenAddress: token || pool.baseAddress, tokenSymbol: side === 'base' ? pool.baseSymbol : pool.quoteSymbol,
    tokenSide: side, price: side === 'base' ? pool.basePrice : pool.quotePrice,
    // The provider's pool price-change field refers to the base token, not the quote token.
    change24h: side === 'base' ? pool.change24h : null};
}
export function normalizeCandles(rows) {
  const byTime = new Map();
  for (const row of rows) {
    if (!Array.isArray(row) || row.length < 6) continue;
    const [time, open, high, low, close, volume] = row.map(number);
    if (time !== null && Number.isInteger(time) && time >= 0 && close !== null && close > 0) byTime.set(time,{time,open,high,low,close,volume});
  }
  return [...byTime.values()].sort((a,b) => a.time - b.time);
}
export function commonSeries(histories) {
  if (!histories.length || histories.some(h => !h.length)) return null;
  const lookups = histories.map(h => new Map(h.map(c => [c.time,c])));
  const timestamps = [...lookups[0].keys()].filter(t => lookups.every(m => m.has(t))).sort((a,b)=>a-b);
  if (timestamps.length < 2) return null;
  return {start:timestamps[0],end:timestamps.at(-1),series:lookups.map(m => {
    const first=m.get(timestamps[0]).close;
    return timestamps.map(time => ({time,value:(m.get(time).close/first-1)*100}));
  })};
}
export function sampleAnalysis(pools, token) {
  const sameToken = pools.length > 0 && (token ? pools.every(p=>tokenSide(p,token)) : pools[0].tokenAddress && pools.every(p=>p.tokenAddress===pools[0].tokenAddress));
  if (!sameToken || pools.length < 2) return {comparable:false,reason:'Select at least two pools containing the same token contract.'};
  const completeLiquidity = pools.every(p=>p.liquidity!==null && p.liquidity>=0);
  const completeVolume = pools.every(p=>p.volume!==null && p.volume>=0);
  const liquidityTotal=completeLiquidity ? pools.reduce((n,p)=>n+p.liquidity,0) : null;
  const volumeTotal=completeVolume ? pools.reduce((n,p)=>n+p.volume,0) : null;
  const rows=pools.map(p=>{
    const liquidityShare=liquidityTotal>0 ? p.liquidity/liquidityTotal*100 : null;
    const volumeShare=volumeTotal>0 ? p.volume/volumeTotal*100 : null;
    return {...p,liquidityShare,volumeShare,shareGap:liquidityShare!==null && volumeShare!==null ? volumeShare-liquidityShare : null};
  });
  const timestampValues=pools.map(p=>Date.parse(p.fetchedAt)).filter(Number.isFinite);
  return {comparable:true,liquidityTotal,volumeTotal,rows,snapshotSkewSeconds:timestampValues.length===pools.length ? (Math.max(...timestampValues)-Math.min(...timestampValues))/1000 : null};
}
export const methodology = 'Turnover = rolling 24h reported pool volume / current USD pool reserve. Volume and reserve shares use only the selected sample; the sample is not the whole market. Share gap = volume share minus reserve share, in percentage points. Entire pool reserves are counted, not the selected token balance. Shares are unavailable if any selected pool lacks the relevant metric. A flow and a snapshot cover different windows. Hourly USD price performance = (close / first shared close - 1) * 100, using the selected token side and shared timestamps only. No candles are filled. The latest candle may be incomplete. Retrieval time is not block time; separate requests are not atomic. No liquidity growth, organic demand, safety, yield, execution quality or slippage claim is inferred. Not investment advice.';
export function insightLines(pools, token) {
  const f=n=>n===null?'unavailable':n.toLocaleString('en-US',{maximumFractionDigits:2});
  const analysis=sampleAnalysis(pools,token);
  const lines=pools.map(p=>`${p.name} (${p.dex}): USD ${f(p.volume)} rolling 24h pool volume / USD ${f(p.liquidity)} current pool reserves = ${p.turnover===null?'unavailable':p.turnover.toFixed(2)+'×'} turnover.`);
  if (analysis.comparable) {
    const ranked=analysis.rows.filter(p=>p.shareGap!==null).sort((a,b)=>b.shareGap-a.shareGap);
    if(ranked.length){const p=ranked[0];lines.push(`Within these ${pools.length} selected pools, ${p.name} (${p.dex}) accounts for ${p.volumeShare.toFixed(2)}% of reported 24h volume and ${p.liquidityShare.toFixed(2)}% of current reserves: a ${p.shareGap>=0?'+':''}${p.shareGap.toFixed(2)} percentage-point gap. This describes reported activity relative to current reserves, not execution quality or organic demand.`);}
    else lines.push('Sample shares are unavailable because a metric is missing or the corresponding sample total is zero. Missing metrics are not treated as zero.');
  } else if(pools.length>1) lines.push('Cross-token comparison: these pools do not share a selected token contract. No market-share or fragmentation conclusion is calculated.');
  return lines;
}
export function buildBrief({pools,token,source,comparison,histories={},generatedAt=new Date().toISOString()}) {
  const clean=s=>String(s??'').replace(/[\r\n|\[\]<>`]/g,' '), value=n=>n===null||n===undefined?'N/A':String(n);
  const a=sampleAnalysis(pools,token), link=p=>`https://www.geckoterminal.com/solana/pools/${encodeURIComponent(p.address)}`;
  return ['# Solana Pool Compare — Research brief','',`Exported: ${generatedAt}`,`Source: ${clean(source)}`,`Network: Solana · Currency: USD · Token contract: ${token||'cross-token exploration'}`,'','## Snapshot metrics','', '| Pool / address | DEX | Reserves USD | Volume 24h USD | Turnover |','|---|---|---:|---:|---:|',...pools.map(p=>`| ${clean(p.name)} / ${p.address} | ${clean(p.dex)} | ${value(p.liquidity)} | ${value(p.volume)} | ${value(p.turnover)} |`),'','## Sample shares','',...(a.comparable?['Shares apply only to these selected pools. Whole-pool reserves include both assets.','', '| Pool / address | Volume share % | Reserve share % | Gap pp |','|---|---:|---:|---:|',...a.rows.map(p=>`| ${clean(p.name)} / ${p.address} | ${value(p.volumeShare)} | ${value(p.liquidityShare)} | ${value(p.shareGap)} |`)]:[a.reason]),'','## Observations','',...insightLines(pools,token).map(s=>'- '+clean(s)),'','## Price chart window','',comparison?`${new Date(comparison.start*1000).toISOString()} to ${new Date(comparison.end*1000).toISOString()}; ${comparison.series[0].length} shared hourly observations. Endpoint changes: ${pools.map((p,i)=>`${clean(p.name)} / ${p.address}: ${comparison.series[i].at(-1).value.toFixed(4)}%`).join('; ')}.`:'Hourly chart unavailable or still loading.','', '## Sources and retrieval times','',...pools.map(p=>`- ${clean(p.name)} (${p.address}); token side ${p.tokenSide||'base'}: ${link(p)} — snapshot ${p.fetchedAt}; OHLCV ${histories[p.address]?.fetchedAt||'unavailable'}`),'','## Methodology and limitations','',methodology,''].join('\n');
}
export function cohortChange(current,previous){
  if(!current||!previous||current.token!==previous.token||current.provider!==previous.provider)return null;
  const key=s=>s.pools.map(p=>p.address).sort().join(',');if(key(current)!==key(previous))return null;
  const a=sampleAnalysis(current.pools,current.token),b=sampleAnalysis(previous.pools,previous.token);
  if(!a.comparable||!b.comparable||!current.pools.some(p=>Date.parse(p.fetchedAt)>Date.parse(previous.pools.find(q=>q.address===p.address).fetchedAt)))return null;
  return {since:previous.refreshedAt,rows:a.rows.map(p=>({address:p.address,name:p.name,gapChange:p.shareGap===null||b.rows.find(q=>q.address===p.address).shareGap===null?null:p.shareGap-b.rows.find(q=>q.address===p.address).shareGap}))};
}
