const $ = id => document.getElementById(id);
const ids = ['coinName','symbol','chain','price','circulating','total','tvl','revenue','holderRevenue','volume','liquidity','sourceType','sourceNote','teamPct','investorPct','communityPct','ecosystemPct','top10Pct','unlockAmount','unlockDays','lowMultiple','midMultiple','highMultiple'];
const num = id => { const v = $(id).value.trim(); return v === '' ? null : Number(v); };
const fmt = (n, digits=2) => n === null || !Number.isFinite(n) ? '—' : new Intl.NumberFormat('en-US',{maximumFractionDigits:digits}).format(n);
const money = n => {
 if(n===null||n===undefined||!Number.isFinite(n))return '—';
 const a=Math.abs(n),sign=n<0?'-$':'$';
 if(a>=1e6)return sign+new Intl.NumberFormat('en-US',{notation:'compact',maximumFractionDigits:2}).format(a);
 if(a>=1||a===0)return sign+a.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
 return sign+a.toLocaleString('en-US',{maximumSignificantDigits:4,maximumFractionDigits:12});
};
let view='all',layout='list',sortKey='market_cap',sortDir=-1;
let favs=new Set(JSON.parse(localStorage.getItem('faircap_favs')||'[]'));
const previous=new Map();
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
 selectedChartCoin=coin;$('chartPick').value=coin.symbol;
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
 marketLoading=true;renderDirectory();$('refreshMarketBtn').disabled=true;$('refreshMarketBtn').textContent='Refreshing…';$('marketStatus').textContent='Refreshing…';
 try{
  const response=await fetch('https://api.coinpaprika.com/v1/tickers',{headers:{'Accept':'application/json'},cache:'no-store'});
  if(!response.ok)throw new Error(response.status===429?'Request limit reached (429). Try again later':`Could not load data (HTTP ${response.status})`);
  const tickers=await response.json();
  if(!Array.isArray(tickers))throw new Error('Unexpected response from the data provider');
  const next=new Map();let matched=0;
  COINS.forEach(coin=>{
   const t=matchTickerForCoin(coin,tickers);if(!t)return;
   const usd=t.quotes&&t.quotes.USD;if(!usd)return;
   next.set(coin.symbol,{id:t.id,price:usd.price??null,market_cap:usd.market_cap??null,volume_24h:usd.volume_24h??null,percent_change_24h:usd.percent_change_24h??null,percent_change_1h:usd.percent_change_1h??null,percent_change_7d:usd.percent_change_7d??null,circulating_supply:t.circulating_supply??null,total_supply:t.total_supply??null,max_supply:t.max_supply??null,last_updated:t.last_updated??null,rank:t.rank??null});matched++;
  });
  previous.clear();marketCache.forEach((m,k)=>previous.set(k,m.price));marketCache=next;marketUpdatedAt=new Date();renderDirectory();
  $('marketStatus').textContent=`${matched} of ${COINS.length} assets updated, ${marketUpdatedAt.toLocaleString('en-US')}`;
  const selected=COINS.find(c=>c.symbol.toUpperCase()===$('symbol').value.trim().toUpperCase());
  if(selected&&marketCache.has(selected.symbol)&&$('sourceType').value==='aggregator'){applyMarketData(selected);}
  renderStats();fillPickers();runTools();
  if(matched<COINS.length)$('marketStatus').textContent+=`. Some assets are not covered.`;
 }catch(error){
  $('marketStatus').textContent='Refresh failed: '+error.message;
  toast('Refresh failed. Try again.');
 }finally{marketLoading=false;$('refreshMarketBtn').disabled=false;$('refreshMarketBtn').textContent='Refresh prices';}
}
function el(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;}
const pctText=p=>p===null||p===undefined?'—':(p>0?'+':'')+p.toFixed(2)+'%';
const pctClass=p=>p>0?'up':p<0?'down':'';
function renderStats(){
 const all=[...marketCache.values()];
 const sum=k=>all.length?all.reduce((a,m)=>a+(m[k]||0),0):null;
 const up=all.filter(m=>m.percent_change_24h>0).length;
 const btc=marketCache.get('BTC'),cap=sum('market_cap');
 [['statCap',money(cap)],['statVol',money(sum('volume_24h'))],['statBtc',btc&&cap?(btc.market_cap/cap*100).toFixed(1)+'%':'—'],['statUp',all.length?up+' / '+all.length:'—']].forEach(([id,v])=>$(id).textContent=v);
}
function renderDirectory(){
 const chains=['All',...new Set(COINS.map(c=>c.chain))];
 if($('chainSelect').value!==activeChain||!$('chainSelect').innerHTML){$('chainSelect').innerHTML=chains.map(c=>`<option>${c}</option>`).join('');$('chainSelect').value=activeChain;}
 const q=$('coinSearch').value.trim().toLowerCase();
 const val=c=>{const m=marketCache.get(c.symbol);return m?m[sortKey]??null:null;};
 let list=COINS.filter(c=>(activeChain==='All'||c.chain===activeChain)&&(!q||(c.name+' '+c.symbol).toLowerCase().includes(q)));
 if(view==='favorites')list=list.filter(c=>favs.has(c.symbol));
 const key=view==='gainers'||view==='losers'?'percent_change_24h':sortKey;
 const dir=view==='gainers'?-1:view==='losers'?1:sortDir;
 if(view==='gainers'||view==='losers')list=list.filter(c=>{const p=marketCache.get(c.symbol)?.percent_change_24h;return view==='gainers'?p>0:p<0;});
 list.sort((a,b)=>{const x=marketCache.get(a.symbol)?.[key],y=marketCache.get(b.symbol)?.[key];if(x==null)return 1;if(y==null)return -1;return (x-y)*dir;});
 const grid=$('coinGrid');grid.innerHTML='';grid.className=layout==='heat'?'heat':'';$('tableHead').hidden=layout==='heat';
 $('coinCount').textContent=`${list.length} assets`;
 list.forEach(c=>{
  const m=marketCache.get(c.symbol)||{},p=m.percent_change_24h;
  const open=()=>selectDirectoryCoin(c);
  if(layout==='heat'){
   const t=el('button','tile');t.type='button';
   const alpha=Math.min(Math.abs(p||0)/8,1)*.55+.12;
   t.style.background=p>0?`rgba(22,163,100,${alpha})`:p<0?`rgba(220,60,70,${alpha})`:'';
   t.append(el('strong','',c.symbol),el('span','',pctText(p)));t.addEventListener('click',open);grid.append(t);return;
  }
  const row=el('div','row'+(selectedChartCoin?.symbol===c.symbol?' selected':''));row.tabIndex=0;row.setAttribute('role','button');
  const star=el('button','star'+(favs.has(c.symbol)?' on':''),favs.has(c.symbol)?'★':'☆');star.type='button';star.setAttribute('aria-label','Favorite '+c.name);
  star.addEventListener('click',e=>{e.stopPropagation();favs.has(c.symbol)?favs.delete(c.symbol):favs.add(c.symbol);localStorage.setItem('faircap_favs',JSON.stringify([...favs]));renderDirectory();});
  const asset=el('span','asset');asset.append(el('strong','',c.symbol),el('small','',c.name));
  const before=previous.get(c.symbol);
  const price=el('span','price'+(before&&m.price>before?' flash-up':before&&m.price<before?' flash-down':''),money(m.price??null));
  if(!marketCache.size&&marketLoading)price.className='price skeleton';
  const day=el('span','');day.append(el('b','pill '+pctClass(p),pctText(p)));
  row.append(star,asset,price,el('span','wide '+pctClass(m.percent_change_1h),pctText(m.percent_change_1h)),day,el('span','wide '+pctClass(m.percent_change_7d),pctText(m.percent_change_7d)),el('span','wide',money(m.market_cap??null)),el('span','wide',money(m.volume_24h??null)));
  row.addEventListener('click',open);row.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target===row)open();});
  grid.append(row);
 });
 if(!list.length)grid.append(el('div','empty',view==='favorites'?'Tap a star to add a favorite.':!marketCache.size&&view!=='all'?'Prices are not loaded yet.':'No matching assets.'));
 previous.clear();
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
const VIEWS=['markets','chart','valuation','tokenomics','tools','saved'];
const scrolls={};let current='markets';
const navKey=id=>id==='tokenomics'?'valuation':id;
function moveInk(){const t=document.querySelector('.tab.active'),ink=$('ink');if(t){ink.style.width=t.offsetWidth+'px';ink.style.transform=`translateX(${t.offsetLeft}px)`;}}
function showView(){
 const name=location.hash.replace('#view-','');
 const id=VIEWS.includes(name)?name:'markets';
 scrolls[current]=window.scrollY;
 const swap=()=>{
  document.querySelectorAll('.tab').forEach(t=>{const on=t.dataset.tab===navKey(id);t.classList.toggle('active',on);t.setAttribute('aria-current',on?'page':'false');});
  document.querySelectorAll('.tab-panel').forEach(p=>p.classList.toggle('active',p.id===id));
  moveInk();window.scrollTo({top:scrolls[id]||0,behavior:'instant'});current=id;
 };
 document.startViewTransition?document.startViewTransition(swap):swap();
}
document.querySelectorAll('.tab').forEach(t=>t.addEventListener('click',()=>{if(navKey(current)===t.dataset.tab)window.scrollTo({top:0,behavior:'smooth'});else location.hash='view-'+t.dataset.tab;}));
window.addEventListener('hashchange',showView);window.addEventListener('resize',moveInk);
function setTheme(light){document.body.classList.toggle('light',light);$('themeBtn').textContent=light?'Dark mode':'Light mode';}
$('calculateBtn').addEventListener('click',calculate);$('saveBtn').addEventListener('click',saveCoin);$('exportBtn').addEventListener('click',exportCSV);$('loadBTW').addEventListener('click',loadBTW);$('resetBtn').addEventListener('click',reset);$('tokenomicsBtn').addEventListener('click',analyzeTokenomics);
$('clearSaved').addEventListener('click',()=>{if(confirm('Delete all saved assets from this browser?')){localStorage.removeItem('faircap_saved');renderSaved();}});
$('themeBtn').addEventListener('click',()=>{const light=!document.body.classList.contains('light');setTheme(light);localStorage.setItem('faircap_theme',light?'light':'dark');if(selectedChartCoin)openCoinChart(selectedChartCoin);});
$('coinSearch').addEventListener('input',renderDirectory);
$('refreshMarketBtn').addEventListener('click',refreshMarketData);
renderDirectory();
renderSaved();calculate();
setTheme((localStorage.getItem('faircap_theme')||(matchMedia('(prefers-color-scheme: light)').matches?'light':'dark'))==='light');

function fillPickers(){
 ['chartPick','toolAsset','cmpA','cmpB'].forEach((id,i)=>{const p=$(id);if(p.options.length)return;p.innerHTML=COINS.map(c=>`<option value="${c.symbol}">${c.symbol} · ${c.name}</option>`).join('');p.value=i===3?'ETH':'BTC';});
}
const out=(id,rows)=>$(id).innerHTML=rows.map(([k,v])=>`<div class="metric"><span>${k}</span><strong>${v}</strong></div>`).join('');
function runTools(){
 const m=marketCache.get($('toolAsset').value),target=num('targetCap');
 const price=target>0&&m?.circulating_supply>0?target*1e9/m.circulating_supply:null;
 out('capOut',[['Price now',money(m?.price??null)],['Price at target',money(price)],['Multiple',price&&m.price?(price/m.price).toFixed(2)+'x':'—']]);
 const buy=num('pnlBuy'),sell=num('pnlSell'),amt=num('pnlAmount'),fee=(num('pnlFee')||0)/100;
 const net=buy>0&&sell>0&&amt>0?amt/buy*(1-fee)*sell*(1-fee)-amt:null;
 out('pnlOut',[['Profit or loss',money(net)],['Return',net===null?'—':pctText(net/amt*100)]]);
 const cap=num('riskCap'),risk=num('riskPct'),entry=num('riskEntry'),stop=num('riskStop');
 const units=cap>0&&risk>0&&entry>0&&stop>0&&entry!==stop?cap*risk/100/Math.abs(entry-stop):null;
 out('riskOut',[['Amount at risk',money(cap>0&&risk>0?cap*risk/100:null)],['Position size',money(units&&units*entry)],['Units',fmt(units,6)]]);
 const a=marketCache.get($('cmpA').value),b=marketCache.get($('cmpB').value);
 const line=(l,k,f)=>`<tr><th>${l}</th><td>${f(a?.[k]??null)}</td><td>${f(b?.[k]??null)}</td></tr>`;
 $('cmpOut').innerHTML=`<tr><th></th><th>${$('cmpA').value}</th><th>${$('cmpB').value}</th></tr>`+line('Price','price',money)+line('24h','percent_change_24h',pctText)+line('7d','percent_change_7d',pctText)+line('Market cap','market_cap',money)+line('24h volume','volume_24h',money);
}
function segment(id,attr,set){$(id).addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;[...$(id).children].forEach(x=>x.classList.toggle('active',x===b));set(b.dataset[attr]);renderDirectory();});}
segment('viewSeg','view',v=>view=v);segment('layoutSeg','layout',v=>layout=v);
$('chainSelect').addEventListener('change',()=>{activeChain=$('chainSelect').value;renderDirectory();});
$('tableHead').addEventListener('click',e=>{const k=e.target.dataset.sort;if(!k)return;sortDir=sortKey===k?-sortDir:-1;sortKey=k;view='all';[...$('viewSeg').children].forEach(x=>x.classList.toggle('active',x.dataset.view==='all'));renderDirectory();});
$('tools').addEventListener('input',runTools);
$('chartPick').addEventListener('change',()=>{const c=COINS.find(x=>x.symbol===$('chartPick').value);openCoinChart(c);renderDirectory();});
document.addEventListener('keydown',e=>{if(e.key==='/'&&!/INPUT|SELECT/.test(document.activeElement.tagName)){e.preventDefault();location.hash='view-markets';setTimeout(()=>$('coinSearch').focus(),50);}});
let touch=null;
document.addEventListener('touchstart',e=>{touch=e.touches.length===1&&!e.target.closest('input,select,.seg,.stats,table,.chart')?[e.touches[0].clientX,e.touches[0].clientY]:null;},{passive:true});
document.addEventListener('touchend',e=>{if(!touch)return;const dx=e.changedTouches[0].clientX-touch[0],dy=e.changedTouches[0].clientY-touch[1];touch=null;if(Math.abs(dx)<80||Math.abs(dx)<Math.abs(dy)*2)return;const order=['markets','chart','valuation','tools','saved'],next=order[order.indexOf(navKey(current))+(dx<0?1:-1)];if(next)location.hash='view-'+next;},{passive:true});
setInterval(()=>{if(!document.hidden)refreshMarketData();},300000);
fillPickers();runTools();showView();renderStats();refreshMarketData();
