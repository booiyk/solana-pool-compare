const configs={
  geckoterminal:{name:'GeckoTerminal Public API',base:'https://api.geckoterminal.com/api/v2',header:null},
  'coingecko-demo':{name:'CoinGecko Demo API',base:'https://api.coingecko.com/api/v3/onchain',header:'x-cg-demo-api-key'},
  'coingecko-pro':{name:'CoinGecko Pro API',base:'https://pro-api.coingecko.com/api/v3/onchain',header:'x-cg-pro-api-key'},
};
export function createProvider({provider='geckoterminal',key='',fetcher=fetch,now=Date.now,maxPerMinute=24}={}) {
  const config=configs[provider];
  if(!config)throw new Error('Unsupported DATA_PROVIDER');
  if(config.header&&!key)throw new Error('COINGECKO_API_KEY is required for this provider');
  const cache=new Map(),pending=new Map();let active=0,windowStart=now(),requests=0;
  async function get(path,{refresh=false}={}) {
    const existing=cache.get(path);
    if(!refresh&&existing&&existing.expires>now())return {...existing,cached:true};
    if(pending.has(path))return pending.get(path);
    if(now()-windowStart>=60000){windowStart=now();requests=0;}
    if(requests>=maxPerMinute)throw Object.assign(new Error('Local API budget reached. Please wait one minute.'),{status:429});
    if(active>=4)throw Object.assign(new Error('Server busy. Retry in a moment.'),{status:503});
    const task=(async()=>{
      active++;requests++;
      try{
        const response=await fetcher(config.base+path,{headers:{Accept:'application/json',...(config.header?{[config.header]:key}:{})},signal:AbortSignal.timeout(18000)});
        if(!response.ok){
          const messages={429:'Data provider rate limit reached. Wait one minute before refreshing.',401:'API key rejected. Check server configuration.',403:'This endpoint is unavailable on the configured API plan.',404:'Pool or history not found.'};
          throw Object.assign(new Error(messages[response.status]||'The data provider is temporarily unavailable.'),{status:response.status===429?429:response.status===404?404:502});
        }
        const json=await response.json();
        if(!Array.isArray(json?.data)&&!json?.data?.attributes)throw new Error('Unexpected provider response');
        const record={json,fetchedAt:new Date(now()).toISOString(),expires:now()+60000,cached:false};
        if(cache.size>=150)cache.delete(cache.keys().next().value);
        cache.set(path,record);return record;
      }catch(error){if(error.status)throw error;throw Object.assign(new Error(error.name==='TimeoutError'?'Provider timed out. Please retry.':'Unable to fetch provider data. Please retry.'),{status:502});}
      finally{active--;}
    })();
    pending.set(path,task);try{return await task;}finally{pending.delete(path);}
  }
  return {provider,name:config.name,get};
}
