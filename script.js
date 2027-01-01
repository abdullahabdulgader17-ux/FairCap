const $ = id => document.getElementById(id);
const ids = ['coinName','symbol','chain','price','circulating','total','tvl','revenue','holderRevenue','volume','liquidity','sourceType','sourceNote','teamPct','investorPct','communityPct','ecosystemPct','top10Pct','unlockAmount','unlockDays','lowMultiple','midMultiple','highMultiple'];
const num = id => { const v = $(id).value.trim(); return v === '' ? null : Number(v); };
const fmt = (n, digits=2) => n === null || !Number.isFinite(n) ? '—' : new Intl.NumberFormat('en-US',{maximumFractionDigits:digits}).format(n);
const money = n => n === null || !Number.isFinite(n) ? '—' : '$'+fmt(n);
let lastCalc = null;
let toastTimer;
let marketCache = new Map();
let marketUpdatedAt = null;
let marketLoading = false;
let selectedChartCoin = null;
function tradingViewSymbol(symbol){
 const aliases={BTC:'BTCUSDT',ETH:'ETHUSDT',BNB:'BNBUSDT',XRP:'XRPUSDT',SOL:'SOLUSDT',USDT:'USDTUSD',USDC:'USDCUSDT',DOGE:'DOGEUSDT',ADA:'ADAUSDT',TRX:'TRXUSDT',AVAX:'AVAXUSDT',LINK:'LINKUSDT',TON:'TONUSDT',SHIB:'SHIBUSDT',DOT:'DOTUSDT',BCH:'BCHUSDT',LTC:'LTCUSDT',UNI:'UNIUSDT',SUI:'SUIUSDT',NEAR:'NEARUSDT',APT:'APTUSDT',ICP:'ICPUSDT',ETC:'ETCUSDT',XLM:'XLMUSDT',XMR:'XMRUSDT',AAVE:'AAVEUSDT',PEPE:'PEPEUSDT',RENDER:'RENDERUSDT',ARB:'ARBUSDT',OP:'OPUSDT',POL:'POLUSDT',INJ:'INJUSDT',TIA:'TIAUSDT',FIL:'FILUSDT',GRT:'GRTUSDT',FTM:'FTMUSDT',MKR:'MKRUSDT',ONDO:'ONDOUSDT',JUP:'JUPUSDT',WIF:'WIFUSDT',BONK:'BONKUSDT',WLD:'WLDUSDT',MNT:'MNTUSDT',SEI:'SEIUSDT',KAS:'KASUSDT',ALGO:'ALGOUSDT',HBAR:'HBARUSDT',VET:'VETUSDT',BTW:'BTWUSDT',AIXBT:'AIXBTUSDT'};
 return aliases[String(symbol||'').toUpperCase()]||`${String(symbol||'').toUpperCase()}USDT`;
}
function openCoinChart(coin){
 selectedChartCoin=coin;
 const market=marketCache.get(coin.symbol);
 $('chartTitle').textContent=`${coin.name} chart`;
 $('chartSymbol').textContent=`${coin.symbol} / USDT · Binance`;
 $('chartCoinName').textContent=`${coin.symbol} — ${coin.name}`;
 $('chartCoinPrice').textContent=market&&market.price!==null?`Price: ${money(market.price)}`:'Price unavailable';
 const wrap=$('chartFrameWrap');
 wrap.innerHTML='';
 const frame=document.createElement('iframe');
 const tvSymbol='BINANCE:'+tradingViewSymbol(coin.symbol);
 const params=new URLSearchParams({symbol:tvSymbol,interval:'60',theme:document.body.classList.contains('light')?'light':'dark',style:'1',locale:'en',toolbar_bg:document.body.classList.contains('light')?'#f1f3f6':'#0b1220',enable_publishing:'false',hide_top_toolbar:'false',hide_legend:'false',save_image:'false',withdateranges:'true',hide_side_toolbar:'false',allow_symbol_change:'true'});
 frame.src='https://www.tradingview.com/widgetembed/?'+params.toString();
 frame.title=`TradingView chart for ${coin.symbol}`;
 frame.loading='lazy';
 frame.referrerPolicy='origin';
 wrap.append(frame);
}

function toast(message){$('toast').textContent=message;$('toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),2200);}

const COINS = [
 ['Bitcoin','BTC','Bitcoin'],['Ethereum','ETH','Ethereum'],['Tether','USDT','Ethereum'],['BNB','BNB','BNB Chain'],['XRP','XRP','XRP Ledger'],
 ['Solana','SOL','Solana'],['USD Coin','USDC','Ethereum'],['Dogecoin','DOGE','Dogecoin'],['Cardano','ADA','Cardano'],['TRON','TRX','TRON'],
 ['Avalanche','AVAX','Avalanche'],['Chainlink','LINK','Ethereum'],['Toncoin','TON','TON'],['Shiba Inu','SHIB','Ethereum'],['Polkadot','DOT','Polkadot'],
 ['Bitcoin Cash','BCH','Bitcoin Cash'],['Litecoin','LTC','Litecoin'],['Uniswap','UNI','Ethereum'],['Sui','SUI','Sui'],['NEAR Protocol','NEAR','NEAR'],
 ['Aptos','APT','Aptos'],['Internet Computer','ICP','Internet Computer'],['Ethereum Classic','ETC','Ethereum Classic'],['Stellar','XLM','Stellar'],['Monero','XMR','Monero'],
 ['Aave','AAVE','Ethereum'],['Pepe','PEPE','Ethereum'],['Render','RENDER','Solana'],['Arbitrum','ARB','Arbitrum'],['Optimism','OP','Optimism'],
 ['Polygon','POL','Polygon'],['Injective','INJ','Injective'],['Celestia','TIA','Celestia'],['Filecoin','FIL','Filecoin'],['The Graph','GRT','Ethereum'],
 ['Fantom','FTM','Sonic'],['Maker','MKR','Ethereum'],['Ondo','ONDO','Ethereum'],['Jupiter','JUP','Solana'],['WIF','WIF','Solana'],
 ['BONK','BONK','Solana'],['Worldcoin','WLD','Optimism'],['Mantle','MNT','Mantle'],['Sei','SEI','Sei'],['Kaspa','KAS','Kaspa'],
 ['Algorand','ALGO','Algorand'],['Hedera','HBAR','Hedera'],['VeChain','VET','VeChain'],['Bitway','BTW','BNB Chain'],['AIXBT','AIXBT','Base']
].map(([name,symbol,chain])=>({name,symbol,chain}));
let activeChain='All';
function normalizeCoinName(value){return String(value||'').toLowerCase().replace(/[^a-z0-9]/g,'');}
function matchTickerForCoin(coin,tickers){
 const symbolMatches=tickers.filter(t=>String(t.symbol||'').toUpperCase()===coin.symbol.toUpperCase());
 const target=normalizeCoinName(coin.name);
 const exact=symbolMatches.find(t=>normalizeCoinName(t.name)===target);
 if(exact)return exact;
 if(symbolMatches.length===1)return symbolMatches[0];
 const aliases={USDT:['tetherusd','tether'],USDC:['usdcoin'],TRX:['tron'],SHIB:['shibainu'],NEAR:['nearprotocol'],ICP:['internetcomputer'],XLM:['stellar'],AAVE:['aave'],PEPE:['pepe'],RENDER:['rendertoken'],WIF:['dogwifhat'],BONK:['bonk'],WLD:['worldcoin'],VET:['vechain'],BTW:['bitway'],AIXBT:['aixbt'],POL:['polygonecosystemtoken','polygon']};
 const allowed=(aliases[coin.symbol]||[]).concat([target]);
 return symbolMatches.find(t=>allowed.includes(normalizeCoinName(t.name)))||null;
}
function applyMarketData(coin){
 const m=marketCache.get(coin.symbol);
 if(!m){toast(`No market data is available for ${coin.symbol}`);return false;}
 $('coinName').value=`${coin.symbol} — ${coin.name}`;$('symbol').value=coin.symbol;$('chain').value=coin.chain;
 $('price').value=m.price??'';$('circulating').value=m.circulating_supply??'';$('total').value=m.total_supply??'';$('volume').value=m.volume_24h??'';
 $('sourceType').value='aggregator';
 $('sourceNote').value=`CoinPaprika API | Source updated: ${m.last_updated||'unknown'} | Fetched: ${marketUpdatedAt?marketUpdatedAt.toISOString():'now'}`;
 calculate();return true;
}
async function refreshMarketData(){
 if(marketLoading)return;
 marketLoading=true;$('refreshMarketBtn').disabled=true;$('refreshMarketBtn').textContent='Refreshing…';$('marketStatus').textContent='Refreshing…';
 try{
  const response=await fetch('https://api.coinpaprika.com/v1/tickers',{headers:{'Accept':'application/json'},cache:'no-store'});
  if(!response.ok)throw new Error(response.status===429?'Request limit reached (429). Try again later':`Could not load data (HTTP ${response.status})`);
  const tickers=await response.json();
  if(!Array.isArray(tickers))throw new Error('Unexpected response from the data provider');
  const next=new Map();let matched=0;
  COINS.forEach(coin=>{
   const t=matchTickerForCoin(coin,tickers);if(!t)return;
   const usd=t.quotes&&t.quotes.USD;if(!usd)return;
   next.set(coin.symbol,{id:t.id,price:usd.price??null,market_cap:usd.market_cap??null,volume_24h:usd.volume_24h??null,percent_change_24h:usd.percent_change_24h??null,circulating_supply:t.circulating_supply??null,total_supply:t.total_supply??null,max_supply:t.max_supply??null,last_updated:t.last_updated??null,rank:t.rank??null});matched++;
  });
  marketCache=next;marketUpdatedAt=new Date();renderDirectory();
  $('marketStatus').textContent=`${matched} of ${COINS.length} assets updated, ${marketUpdatedAt.toLocaleString('en-US')}`;
  const selected=COINS.find(c=>c.symbol.toUpperCase()===$('symbol').value.trim().toUpperCase());
  if(selected&&marketCache.has(selected.symbol)){applyMarketData(selected);}
  toast(`Prices updated`);
  if(matched<COINS.length)$('marketStatus').textContent+=`. Some assets are not covered.`;
 }catch(error){
  $('marketStatus').textContent='Refresh failed: '+error.message;
  toast('Refresh failed. Try again.');
 }finally{marketLoading=false;$('refreshMarketBtn').disabled=false;$('refreshMarketBtn').textContent='Refresh prices';}
}
function renderDirectory(){
 const chains=['All',...new Set(COINS.map(c=>c.chain))];
 const left=$('chainFilters').scrollLeft;$('chainFilters').innerHTML='';
 chains.forEach(chain=>{
  const b=document.createElement('button');b.type='button';
  b.className='chip'+(activeChain===chain?' active':'');
  b.textContent=chain;
  b.addEventListener('click',()=>{activeChain=chain;renderDirectory();});
  $('chainFilters').append(b);
 });
 $('chainFilters').scrollLeft=left;
 const q=$('coinSearch').value.trim().toLowerCase();
 const filtered=COINS.filter(c=>(activeChain==='All'||c.chain===activeChain)&&(!q||c.name.toLowerCase().includes(q)||c.symbol.toLowerCase().includes(q)));
 $('coinGrid').innerHTML='';
 $('coinCount').textContent=`${filtered.length} of ${COINS.length} assets`;
 filtered.forEach(c=>{
  const market=marketCache.get(c.symbol);
  const b=document.createElement('button');b.type='button';b.className='row';
  b.setAttribute('aria-label',`View ${c.name} ${c.symbol}`);
  if(selectedChartCoin&&selectedChartCoin.symbol===c.symbol)b.classList.add('selected');
  const asset=document.createElement('span');asset.className='coin-asset';
    const details=document.createElement('span');details.className='coin-details';
  const symbol=document.createElement('strong');symbol.textContent=c.symbol;
  const name=document.createElement('small');name.textContent=c.name;
  details.append(symbol,name);asset.append(details);
  const chain=document.createElement('span');chain.className='coin-chain';chain.textContent=c.chain;
  const price=document.createElement('span');price.className='coin-price';price.textContent=market?money(market.price):'—';
  const change=document.createElement('span');
  const pct=market?market.percent_change_24h:null;
  change.className=pct>0?'up':pct<0?'down':'';
  change.textContent=pct===null||pct===undefined?'—':`${pct>0?'+':''}${fmt(pct)}%`;
  b.append(asset,chain,price,change);
  b.addEventListener('click',()=>selectDirectoryCoin(c));
  $('coinGrid').append(b);
 });
 if(!filtered.length){
  const empty=document.createElement('div');empty.className='empty';empty.textContent='No matching assets.';
  $('coinGrid').append(empty);
 }
}
function selectDirectoryCoin(c){
 ['price','tvl','revenue','holderRevenue','volume','liquidity','sourceNote','circulating','total'].forEach(id=>$(id).value='');
 $('coinName').value=`${c.symbol} — ${c.name}`;$('symbol').value=c.symbol;$('chain').value=c.chain;$('sourceType').value='manual';
 if(marketCache.has(c.symbol))applyMarketData(c);else calculate();
 openCoinChart(c);renderDirectory();
 location.hash='view-chart';
}
function getData(){const d={};ids.forEach(id=>d[id]=['sourceType','sourceNote','coinName','symbol','chain'].includes(id)?$(id).value:num(id));return d;}
function validate(d){
  const errors=[];
  if(d.circulating!==null && d.circulating<0) errors.push('Circulating supply cannot be negative.');
  if(d.total!==null && d.total<0) errors.push('Total supply cannot be negative.');
  if(d.circulating!==null && d.total!==null && d.circulating>d.total) errors.push('Circulating supply exceeds total supply.');
  ['price','circulating','total','tvl','revenue','holderRevenue','volume','liquidity'].forEach(id=>{if(d[id]!==null && d[id]<0)errors.push('Values cannot be negative.');});
  return errors;
}
function confidenceScore(d){
  const checks=[d.price!==null,d.circulating!==null,d.total!==null,d.tvl!==null,d.revenue!==null,d.holderRevenue!==null,d.sourceNote.trim().length>4,d.sourceType==='onchain'];
  return Math.round(checks.filter(Boolean).length/checks.length*100);
}
function calculate(){
  const d=getData(), errors=validate(d);
  $('validation').textContent=errors.join(' ');
  if(errors.length){toast('Check the highlighted message');return null;}
  const mc=d.price!==null&&d.circulating!==null?d.price*d.circulating:null;
  const fdv=d.price!==null&&d.total!==null?d.price*d.total:null;
  const circ=d.circulating!==null&&d.total>0?d.circulating/d.total*100:null;
  const ratio=mc!==null&&d.tvl>0?mc/d.tvl:null;
  const capture=d.revenue!==null&&d.revenue>0&&d.holderRevenue!==null?d.holderRevenue/d.revenue*100:null;
  const score=confidenceScore(d);
  $('summaryName').textContent=d.coinName||'No asset selected';
  $('dataStatus').textContent=d.sourceType==='onchain'?'Marked by you as verified on-chain':d.sourceType==='aggregator'?'Data provider, not independently reviewed':'Entered manually, not verified';
  $('marketCap').textContent=money(mc);$('fdv').textContent=money(fdv);
  $('circPct').textContent=circ===null?'—':fmt(circ)+'%';
  $('mcapTvl').textContent=ratio===null?'—':fmt(ratio)+'x';
  $('holderCapture').textContent=capture===null?'—':fmt(capture)+'%';
  $('confidence').textContent=score+'%';$('confidenceBar').style.width=score+'%';
  const scenarios=[['low',num('lowMultiple')],['mid',num('midMultiple')],['high',num('highMultiple')]];
  scenarios.forEach(([key,m])=>{
    const value=d.revenue!==null&&m!==null?d.revenue*m:null;
    $(key+'Value').textContent=money(value);
    const gap=value!==null&&mc!==null&&mc>0?(value/mc-1)*100:null;
    $(key+'Gap').textContent=gap===null?'Enter price and revenue':'Versus market cap: '+(gap>=0?'+':'')+fmt(gap)+'%';
  });
  $('modelNote').textContent='Scenario value = annual revenue × your multiple. It ignores debt, growth, risk and token design, so it is not a fair value or a trading recommendation.';
  lastCalc={...d,marketCap:mc,fdv,circulatingPct:circ,mcapTvl:ratio,holderCapture:capture,confidence:score,calculatedAt:new Date().toISOString()};
  return lastCalc;
}
function saveCoin(){
  const result=calculate();if(!result)return;
  if(!result.coinName.trim()){toast('Enter an asset name first');return;}
  const list=JSON.parse(localStorage.getItem('faircap_saved')||'[]');
  const key=(result.symbol||result.coinName).toUpperCase();
  const next=list.filter(x=>(x.symbol||x.coinName).toUpperCase()!==key);
  next.unshift(result);localStorage.setItem('faircap_saved',JSON.stringify(next));
  renderSaved();toast('Saved on this device');
}
function renderSaved(){
  const list=JSON.parse(localStorage.getItem('faircap_saved')||'[]');
  $('savedCount').textContent=list.length;
  $('savedList').innerHTML='';
  if(!list.length){$('savedList').innerHTML='<div class="empty">No saved assets yet. Save one from Valuation.</div>';return;}
  list.forEach((item,index)=>{
    const card=document.createElement('div');card.className='saved-card';
    const info=document.createElement('div');
    const strong=document.createElement('strong');strong.textContent=(item.symbol||'—')+' · '+item.coinName;
    const small=document.createElement('small');small.textContent='Market Cap: '+money(item.marketCap)+' · Data completeness: '+item.confidence+'%';
    info.append(strong,small);
    const actions=document.createElement('div');actions.className='saved-actions';
    const load=document.createElement('button');load.className='secondary';load.textContent='Open';load.onclick=()=>{ids.forEach(id=>{if(item[id]!==undefined&&item[id]!==null)$(id).value=item[id];});document.querySelector('[data-tab="valuation"]').click();calculate();toast('Asset loaded');};
    const del=document.createElement('button');del.className='ghost';del.textContent='Delete';del.onclick=()=>{const current=JSON.parse(localStorage.getItem('faircap_saved')||'[]');current.splice(index,1);localStorage.setItem('faircap_saved',JSON.stringify(current));renderSaved();};
    actions.append(load,del);card.append(info,actions);$('savedList').append(card);
  });
}
function analyzeTokenomics(){
  const d=getData(), total=d.total, circ=d.circulating, unlock=d.unlockAmount, parts=['teamPct','investorPct','communityPct','ecosystemPct'].map(num);
  const known=parts.filter(x=>x!==null),sum=known.reduce((a,b)=>a+b,0);
  const lines=[];
  if(known.length)lines.push(`Entered allocations total ${fmt(sum)}%.${sum>100?' This exceeds 100%.':''}`);
  if(num('top10Pct')!==null){const h=num('top10Pct');lines.push(`Top 10 wallets hold ${fmt(h)}%. ${h>=50?'High concentration. Check for team and exchange wallets.':h>=25?'Moderate to high concentration.':'Not high on this figure alone.'}`);}
  if(unlock!==null&&total>0){const pct=unlock/total*100;lines.push(`The next unlock is ${fmt(pct)}% of total supply.`);if(circ>0)lines.push(`It is ${fmt(unlock/circ*100)}% of circulating supply.`);}
  if(num('unlockDays')!==null)lines.push(`Unlock in ${fmt(num('unlockDays'),0)} days. Confirm with the official schedule.`);
  if(!lines.length)lines.push('Enter allocation, wallet or unlock data.');
  $('tokenomicsResult').innerHTML='<strong>Summary</strong><ul>'+lines.map(x=>'<li>'+x+'</li>').join('')+'</ul><p class="hint">Simple checks only. Also review vesting schedules and linked wallets.</p>';
}
function exportCSV(){
  const d=lastCalc||calculate();if(!d)return;
  const rows=[['Field','Value'],...Object.entries(d).map(([k,v])=>[k,v??''])];
  const csv=rows.map(r=>r.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\n');
  const blob=new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8;'}),url=URL.createObjectURL(blob);
  const a=document.createElement('a');a.href=url;a.download=(d.symbol||'faircap')+'_valuation.csv';a.click();URL.revokeObjectURL(url);
}
function loadBTW(){
  const values={coinName:'BTW — Bitway',symbol:'BTW',chain:'BNB Chain',circulating:'3110000000',total:'10000000000',sourceType:'manual',sourceNote:'Example supply figures, not verified on-chain'};
  Object.entries(values).forEach(([k,v])=>$(k).value=v);
  calculate();toast('Example loaded. Supply is unverified.');
}
function reset(){ids.forEach(id=>{if(['coinName','symbol','circulating','total','sourceType','lowMultiple','midMultiple','highMultiple'].includes(id))return;$(id).value='';});$('price').value='';$('coinName').value='';$('symbol').value='';$('circulating').value='';$('total').value='';$('sourceType').value='manual';$('sourceNote').value='';$('validation').textContent='';calculate();toast('Fields cleared');}
function showView(){
 const name=location.hash.replace('#view-','');
 const id=['markets','valuation','chart','tokenomics','saved'].includes(name)?name:'markets';
 document.querySelectorAll('.tab').forEach(t=>{const on=t.dataset.tab===id;t.classList.toggle('active',on);t.setAttribute('aria-current',on?'page':'false');});
 document.querySelectorAll('.tab-panel').forEach(p=>p.classList.toggle('active',p.id===id));
 window.scrollTo({top:0,behavior:'instant'});
}
document.querySelectorAll('.tab').forEach(t=>t.addEventListener('click',()=>{location.hash='view-'+t.dataset.tab;}));
window.addEventListener('hashchange',showView);
function setTheme(light){document.body.classList.toggle('light',light);$('themeBtn').textContent=light?'Dark mode':'Light mode';}
$('calculateBtn').addEventListener('click',calculate);$('saveBtn').addEventListener('click',saveCoin);$('exportBtn').addEventListener('click',exportCSV);$('loadBTW').addEventListener('click',loadBTW);$('resetBtn').addEventListener('click',reset);$('tokenomicsBtn').addEventListener('click',analyzeTokenomics);
$('clearSaved').addEventListener('click',()=>{if(confirm('Delete all saved assets from this browser?')){localStorage.removeItem('faircap_saved');renderSaved();}});
$('themeBtn').addEventListener('click',()=>{const light=!document.body.classList.contains('light');setTheme(light);localStorage.setItem('faircap_theme',light?'light':'dark');if(selectedChartCoin)openCoinChart(selectedChartCoin);});
$('coinSearch').addEventListener('input',renderDirectory);
$('refreshMarketBtn').addEventListener('click',refreshMarketData);
renderDirectory();
renderSaved();calculate();
setTheme((localStorage.getItem('faircap_theme')||(matchMedia('(prefers-color-scheme: light)').matches?'light':'dark'))==='light');
showView();refreshMarketData();
