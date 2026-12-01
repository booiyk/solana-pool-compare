import {normalizePool,orientPool} from '../analytics.mjs';
export const TOKEN='T'.repeat(32),OTHER='Q'.repeat(32),ALIEN='Z'.repeat(32),ADDRESSES=['A'.repeat(32),'B'.repeat(32),'C'.repeat(32),'D'.repeat(32)];
export function rawPool(index=0,{quote=false,token=TOKEN,reserve=100,volume=200}={}){
  return {id:'solana_'+ADDRESSES[index],type:'pool',attributes:{address:ADDRESSES[index],name:quote?'USD / TKN':'TKN / USD',reserve_in_usd:reserve===null?null:String(reserve),volume_usd:{h24:String(volume)},base_token_price_usd:quote?'1':'2',quote_token_price_usd:quote?'2':'1',price_change_percentage:{h24:'5'},transactions:{h24:{buys:10,sells:5}}},relationships:{base_token:{data:{id:'solana_'+(quote?OTHER:token)}},quote_token:{data:{id:'solana_'+(quote?token:OTHER)}},dex:{data:{id:'dex-'+index}}}};
}
export const included=[{id:'solana_'+TOKEN,attributes:{address:TOKEN,symbol:'TKN'}},{id:'solana_'+OTHER,attributes:{address:OTHER,symbol:'USD'}},...[0,1,2,3].map(i=>({id:'dex-'+i,attributes:{name:'DEX '+i}}))];
export function pool(index=0,options={}){return {...orientPool(normalizePool(rawPool(index,options),included),options.token||TOKEN),fetchedAt:'2026-12-02T00:00:00.000Z',cached:false};}
export const candles=[{time:100,close:2},{time:200,close:2.2},{time:300,close:2.1}];
export function comparison(addresses,revision=0){const pools=addresses.map(a=>pool(ADDRESSES.indexOf(a),{reserve:100+revision*10,volume:200+revision*20}));return {pools,token:TOKEN,source:'CoinGecko Demo API (mock test)',provider:'coingecko-demo',refreshedAt:`2026-12-02T00:0${revision}:00.000Z`,histories:Object.fromEntries(pools.map(p=>[p.address,{address:p.address,candles,fetchedAt:`2026-12-02T00:0${revision}:00.000Z`,cached:false}]))};}
