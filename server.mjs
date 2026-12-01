import http from 'node:http';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {normalizePool,normalizeCandles,orientPool,tokenSide} from './analytics.mjs';
import {createProvider} from './provider.mjs';
const addressPattern=/^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
const files={'/':['public/index.html','text/html; charset=utf-8'],'/app.js':['public/app.js','text/javascript; charset=utf-8'],'/style.css':['public/style.css','text/css; charset=utf-8'],'/analytics.mjs':['analytics.mjs','text/javascript; charset=utf-8']};
export function createApp({client=createProvider({provider:process.env.DATA_PROVIDER||'geckoterminal',key:process.env.COINGECKO_API_KEY||''}),now=Date.now}={}) {
  const clients=new Map(),poolSnapshots=new Map();
  const remember=(pools,r)=>{for(const pool of pools){if(poolSnapshots.size>=150)poolSnapshots.delete(poolSnapshots.keys().next().value);poolSnapshots.set(pool.address,{pool,fetchedAt:r.fetchedAt,expires:r.expires??(Date.parse(r.fetchedAt)+60000)});}return pools;};
  return async(req,res)=>{
    const send=(status,body,type='application/json; charset=utf-8')=>{res.writeHead(status,{'Content-Type':type,'X-Content-Type-Options':'nosniff','Referrer-Policy':'strict-origin-when-cross-origin','Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self'; connect-src 'self'; img-src 'self' data:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'",'Cache-Control':'no-store',...(status===429?{'Retry-After':'60'}:{})});res.end(type.startsWith('application/json')?JSON.stringify(body):body);};
    try{
      if(req.method!=='GET')return send(405,{error:'Only GET is supported.'});
      const url=new URL(req.url,'http://localhost');
      if(files[url.pathname]){const[file,type]=files[url.pathname];return send(200,await readFile(new URL(file,import.meta.url)),type);}
      if(url.pathname==='/api/health')return send(200,{ok:true,provider:client.provider,source:client.name,authenticatedProvider:client.provider!=='geckoterminal'});
      if(!url.pathname.startsWith('/api/'))return send(404,{error:'Not found.'});
      // Per-process protection. A public multi-instance deployment also needs an edge rate limit.
      const ip=req.socket?.remoteAddress||'unknown',t=now();let entry=clients.get(ip);
      if(!entry||t-entry.start>=60000){entry={start:t,count:0};clients.set(ip,entry);}
      if(clients.size>1000){for(const[k,v]of clients)if(t-v.start>=60000)clients.delete(k);if(clients.size>1000)clients.delete(clients.keys().next().value);}
      if(++entry.count>60)return send(429,{error:'Too many requests. Wait one minute.'});
      const meta=r=>({fetchedAt:r.fetchedAt,cached:r.cached,source:client.name,provider:client.provider});
      const fresh=url.searchParams.get('refresh')==='1';
      if(url.pathname==='/api/pools'){
        const q=(url.searchParams.get('q')||'').trim();
        if(q.length>80||/[\x00-\x1f]/.test(q))return send(400,{error:'Search must be at most 80 characters.'});
        const path=q?`/search/pools?network=solana&query=${encodeURIComponent(q)}&include=base_token,quote_token,dex&page=1`:'/networks/solana/pools?include=base_token,quote_token,dex&page=1';
        const r=await client.get(path,{refresh:fresh});
        if(!Array.isArray(r.json.data))throw new Error('Invalid pool list');
        return send(200,{pools:remember(r.json.data.filter(p=>p.id?.startsWith('solana_')).map(p=>normalizePool(p,r.json.included)),r),...meta(r)});
      }
      const tokenMatch=url.pathname.match(/^\/api\/tokens\/([^/]+)\/pools$/);
      if(tokenMatch){
        const token=tokenMatch[1];if(!addressPattern.test(token))return send(400,{error:'Enter a valid Solana token contract address.'});
        const r=await client.get(`/networks/solana/tokens/${token}/pools?include=base_token,quote_token,dex&page=1`,{refresh:fresh});
        if(!Array.isArray(r.json.data))throw new Error('Invalid token pool list');
        const normalized=r.json.data.filter(p=>p.id?.startsWith('solana_')).map(p=>normalizePool(p,r.json.included));remember(normalized,r);
        const pools=normalized.filter(p=>tokenSide(p,token)).map(p=>orientPool(p,token));
        return send(200,{pools,token,sample:{page:1,count:pools.length,scope:'First provider-ranked page; not exhaustive. Analysis covers only selected pools.'},...meta(r)});
      }
      if(url.pathname==='/api/comparison'){
        const addresses=(url.searchParams.get('addresses')||'').split(',');const token=url.searchParams.get('token')||null;
        if(addresses.length<1||addresses.length>3||new Set(addresses).size!==addresses.length||addresses.some(a=>!addressPattern.test(a))||token&&!addressPattern.test(token))return send(400,{error:'Supply one to three unique pool addresses and a valid optional token address.'});
        // Validate every membership before spending quota on any history. Commit the UI only on full success.
        const metrics=await Promise.all(addresses.map(async address=>{
          const known=poolSnapshots.get(address);let pool,r;
          if(!fresh&&known&&known.expires>now()){pool=known.pool;r={fetchedAt:known.fetchedAt,cached:true};}
          else{r=await client.get(`/networks/solana/pools/${address}?include=base_token,quote_token,dex`,{refresh:fresh});if(!r.json.data?.attributes)throw new Error('Invalid pool response');pool=normalizePool(r.json.data,r.json.included);remember([pool],r);}
          if(token&&!tokenSide(pool,token))throw Object.assign(new Error('Every selected pool must contain the selected token contract.'),{status:400});
          return {...orientPool(pool,token),fetchedAt:r.fetchedAt,cached:r.cached};
        }));
        const histories=await Promise.all(metrics.map(async pool=>{
          try{const r=await client.get(`/networks/solana/pools/${pool.address}/ohlcv/hour?aggregate=1&limit=25&currency=usd&token=${pool.tokenSide}`,{refresh:fresh});
          return {address:pool.address,candles:normalizeCandles(r.json.data?.attributes?.ohlcv_list??[]),fetchedAt:r.fetchedAt,cached:r.cached};}
          catch(error){if(fresh)throw error;return {address:pool.address,candles:[],fetchedAt:null,cached:false,error:error.status?error.message:'Price history unavailable.'};}
        }));
        return send(200,{pools:metrics,histories:Object.fromEntries(histories.map(h=>[h.address,h])),token,source:client.name,provider:client.provider,refreshedAt:new Date(now()).toISOString()});
      }
      return send(404,{error:'Not found.'});
    }catch(error){return send(error.status||502,{error:error.status?error.message:'Unable to process provider data. Please retry.'});}
  };
}
let defaultApp;
export default function handler(req,res){defaultApp??=createApp();return defaultApp(req,res);}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const app=createApp();http.createServer(app).listen(Number(process.env.PORT)||3100,process.env.HOST||'127.0.0.1',()=>console.log(`Solana Pool Compare: http://${process.env.HOST||'127.0.0.1'}:${process.env.PORT||3100} · ${process.env.DATA_PROVIDER||'geckoterminal'}`));
}
