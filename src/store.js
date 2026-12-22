// Saves two-device games in a Firebase Realtime Database, using plain web requests.
// A game is found only by its long random id, which is what the invite link carries. Nothing lists other people's games.
const GAMES=/*GAME_DB*/"";
const publicStore=!GAMES?null:(()=>{
  const url=p=>`${GAMES.replace(/\/+$/,"")}/${p}.json`,fail=code=>Object.assign(new Error(code),{code}),mine=()=>(load("mine")||"").split(" ").filter(Boolean),lists=new Set();
  const keep=id=>save("mine",[id,...mine().filter(x=>x!=id)].slice(0,12).join(" ")),drop=id=>save("mine",mine().filter(x=>x!=id).join(" "));
  async function ask(path,method="GET",body){let r;const stop=new AbortController(),t=setTimeout(()=>stop.abort(),12000);
    try{r=await fetch(url(path),{method,body:body&&JSON.stringify(body),signal:stop.signal})}catch{throw fail("unavailable")}finally{clearTimeout(t)}
    if(r.status==401||r.status==403)throw fail("refused");if(r.status==402)throw fail("full");if(!r.ok)throw fail("unavailable");return r.json().catch(()=>null)}
  const snap=(id,d)=>({id,exists:!!d,data:()=>d||undefined,metadata:{fromCache:false}}),stamp=d=>({...d,at:{".sv":"timestamp"}});
  const doc=path=>{const id=path.split("/")[1];return{id,get:async()=>snap(id,await ask(path)),acquire:async()=>({acquired:true}), // the database rules let only one person take a seat
    set:async d=>{await ask(path,"PUT",stamp(d));keep(id)},update:d=>ask(path,"PATCH",stamp(d)),delete:async()=>{await ask(path,"DELETE");drop(id);refresh()},
    onSnapshot(next,error){let es=null,d=null,off=false,again=0,sleep=0,tries=0,heard=0,hid=0;keep(id);
      const apply=(e,merge)=>{heard=Date.now();const m=JSON.parse(e.data),k=m.path.slice(1);if(!k)d=merge?{...d,...m.data}:m.data;else if(!k.includes("/")){d={...d};if(m.data==null)delete d[k];else d[k]=m.data}tries=0;next(snap(id,d&&{...d}))};
      const open=()=>{clearTimeout(again);if(off||es)return;heard=Date.now();es=new EventSource(url(path));es.addEventListener("keep-alive",()=>{heard=Date.now()});es.addEventListener("put",e=>apply(e,false));es.addEventListener("patch",e=>apply(e,true));
        es.addEventListener("cancel",()=>{shut();off=true;error(fail("refused"))});es.onerror=()=>{if(es?.readyState==2){shut();again=setTimeout(open,Math.min(30000,1500*2**tries++))}}};
      const shut=()=>{es?.close();es=null};
      // a page left in the background for ten minutes lets go of its connection, and catches up when it is opened again
      const seen=()=>{clearTimeout(sleep);if(document.hidden){hid=Date.now();sleep=setTimeout(shut,600000)}else{if(Date.now()-hid>15000)shut();open()}};
      // the server says something at least every 30 seconds, so a longer silence means the line went dead
      const watch=setInterval(()=>{if(es&&!document.hidden&&Date.now()-heard>80000){shut();open()}},10000);document.addEventListener("visibilitychange",seen);open();
      return()=>{off=true;clearInterval(watch);clearTimeout(again);clearTimeout(sleep);document.removeEventListener("visibilitychange",seen);shut()}}}};
  async function refresh(){if(!lists.size)return;const all=await Promise.all(mine().map(async id=>{try{const d=await ask("games/"+id);if(!d)drop(id);return d&&snap(id,d)}catch(e){return e}})),bad=all.find(x=>x instanceof Error);
    if(bad&&!all.some(x=>x?.exists))return;const docs=all.filter(x=>x?.exists).sort((a,b)=>b.data().at-a.data().at);lists.forEach(f=>f({docs,metadata:{fromCache:false}}))}
  const newId=()=>[...crypto.getRandomValues(new Uint8Array(22))].map(x=>"abcdefghijkmnpqrstuvwxyz23456789"[x&31]).join("");
  return{db:{doc,collection:c=>({doc:i=>doc(c+"/"+(i||newId())),orderBy(){return this},limit(){return this},onSnapshot(f){lists.add(f);refresh();return()=>lists.delete(f)}})},refresh,
    link:id=>location.href.split("#")[0]+"#game="+id,invited:()=>location.hash.match(/^#game=([a-z0-9]{20,40})$/)?.[1]}})();
