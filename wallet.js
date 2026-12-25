'use strict';
(() => {
 const HOST='https://penny07777.github.io', ROOT='/bsc-4bc57f6c-logo/', ADDRESS='0x4bc57F6CA3840dB90489b05CA3d79555D7207db4';
 const LOGO=HOST+ROOT+'logo.png', LOGO_HASH='3da05a14e37aab169604d744b5f26c01bfd6b5308cfa3b15afdf167719bed74e';
 const CODE_HASH='7169946bf507a280c4f7caef071887b68b315c6d77b62c659392b2da7c463259', GENESIS='0x0d21840abff46b96c84b2ac9e10e4f5cdaeb5693cb665db62a2f3b02d2d57b5b';
 const q=id=>document.getElementById(id),menu=q('wallet'),button=q('watch'),status=q('status'),providers=new Map();let busy=false;
 const correctPage=()=>location.origin===HOST && (location.pathname===ROOT || location.pathname===ROOT+'index.html');
 const hash=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');
 const bytes=str=>Uint8Array.from(str.match(/../g),s=>Number.parseInt(s,16));
 const timed=(promise,ms)=>{let t;return Promise.race([promise,new Promise((_,reject)=>{t=setTimeout(()=>reject(Error('timeout')),ms)})]).finally(()=>clearTimeout(t));};
 function update(){menu.disabled=busy||!providers.size;button.disabled=busy||!providers.size||!correctPage();}
 function add(p,label){ if(!p||typeof p.request!=='function'||providers.has(p))return;
   if(providers.size>=20)return;if(!providers.size)menu.replaceChildren();const index=providers.size;providers.set(p,index);
   const name=typeof label==='string'?label.replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g,'').slice(0,56):'';menu.add(new Option(name||'Browser wallet',String(index)));update();}
 window.addEventListener('eip6963:announceProvider',e=>{add(e.detail?.provider,e.detail?.info?.name)});window.dispatchEvent(new Event('eip6963:requestProvider'));
 const fallback=()=>{const injected=window.ethereum;if(!providers.size&&injected){if(Array.isArray(injected.providers)&&injected.providers.length)injected.providers.forEach((p,i)=>add(p,'Browser wallet '+(i+1)));else add(injected,'Browser wallet');}};fallback();window.addEventListener('ethereum#initialized',fallback,{once:true});
 q('copy').onclick=async()=>{try{await navigator.clipboard.writeText(ADDRESS);q('copy-status').textContent='Address copied.'}catch{q('copy-status').textContent='Select the complete address above and copy it manually.'}};
 button.onclick=async()=>{
   if(busy||!correctPage())return;const p=[...providers.keys()][Number(menu.value)];if(!p)return;busy=true;update();let changed=false;const onChain=()=>{changed=true};
   const request=(method,params)=>timed(Promise.resolve().then(()=>p.request(params===undefined?{method}:{method,params})),10000);
   const expect=(ok,reason)=>{if(!ok)throw Error(reason)};
   try{p.on?.('chainChanged',onChain);status.textContent='Checking the network, contract and logo…';
     expect(BigInt(await request('eth_chainId'))===56n,'wrong chain');expect((await request('eth_getBlockByNumber',['0x0',false]))?.hash?.toLowerCase()===GENESIS,'wrong chain');
     const code=await request('eth_getCode',[ADDRESS,'latest']);expect(typeof code==='string'&&code.length===2+2*5058&&/^0x[0-9a-f]+$/i.test(code),'runtime');expect(await hash(bytes(code.slice(2)))===CODE_HASH,'runtime');
     const ctrl=new AbortController(),timeout=setTimeout(()=>ctrl.abort(),10000);try{const r=await fetch(LOGO,{mode:'same-origin',cache:'no-store',credentials:'omit',redirect:'error',signal:ctrl.signal});expect(r.ok&&r.url===LOGO,'logo');const b=await r.arrayBuffer();expect(b.byteLength===53107&&await hash(b)===LOGO_HASH,'logo');}finally{clearTimeout(timeout)}
     expect(BigInt(await request('eth_chainId'))===56n&&!changed,'wrong chain');status.textContent='Review the token import in your wallet.';
     const result=await timed(Promise.resolve().then(()=>p.request({method:'wallet_watchAsset',params:{type:'ERC20',options:{address:ADDRESS,symbol:'USDT.z',decimals:18,image:LOGO}}})),90000);
     status.textContent=result===true?'Wallet accepted the request. Open your wallet to see whether it displays the icon.':result===false?'Import declined. Nothing was changed by this page.':'Request sent. Check your wallet for the result.';
   }catch(e){const m=e?.message;status.textContent=e?.code===4001?'Import declined.':e?.code===-32002?'A wallet request is already pending. Check your wallet.':(e?.code===4200||e?.code===-32601)?'This wallet does not support the request. Use manual import instead.':m==='wrong chain'?'Wrong network or network changed. Select BNB Smart Chain in your wallet.':m==='runtime'?'Contract code did not match. No import requested.':m==='logo'?'Logo did not match. No import requested.':m==='timeout'?'The wallet timed out. Check for an existing prompt before retrying.':'Could not verify or complete the request. Use the contract address for manual import.';
   }finally{try{p.removeListener?.('chainChanged',onChain)}catch{}busy=false;update()}
 };update();
})();
