// ---------- online: two people, two devices ----------
// A game is one shared document: {p0, p1: the two players' ids, f: which of them has White first, n: round, moves: "e2e4 e7e5", quit: "w" or "b", at: time}.
// Only the player whose turn it is writes moves. What arrives is replayed through the rules, so nothing illegal gets on the board.
const site=typeof publicStore=="undefined"?null:publicStore; // set only in the public website version, which uses invite links
let db=null,people=null,me="",tried=false,mayWrite=true,rooms=null,roomsBad=false,wait=null;const known={};
const str=x=>typeof x=="string"?x:"",listOf=d=>str(d.moves).split(" ").filter(Boolean),whiteSlot=d=>((d.f|0)+(d.n|0))&1;
const nameOf=(id,other="Someone")=>known[id]||other,rival=()=>net&&net.d?str(net.d["p"+(1-net.slot)]):"";
async function learn(ids){ids=[...new Set(ids.filter(Boolean))];if(!people||!ids.length)return;const p=await people.profiles(ids);let fresh=false;for(const i of ids){const n=p[i]?.name||"";if(n&&known[i]!=n){known[i]=n;fresh=true}}if(fresh){lobby();if(online())show();else bar()}}
const problem=e=>site&&e?.code=="refused"?"The game server turned that down. Reload the page and try again.":site&&e?.code=="full"?"Online play has used up its free limit for this month. Playing on one screen still works.":e?.code=="quota_exceeded"?"There's no room left for more games. Remove a waiting game first.":e?.code=="invalid_argument"?"You can look at this page but not play online yet. Ask the person who shared it to make you a Contributor, or an Editor if you're outside their organization.":"That didn't go through. Check your connection and try again.";
async function connect(){
  const use=n=>window.claude?.use?window.claude.use(n).catch(()=>null):null;
  if(site)db=site.db;else [db,people]=await Promise.all([use("db"),use("user")]);tried=true;
  if(!db){if(online()){leave();$("hint").textContent="Online play isn't available right now, so your online game is on hold."}lobby();return}
  me=(await people?.id())||load("me")||"guest-"+Math.random().toString(36).slice(2,12);if(me.startsWith("guest-"))save("me",me);
  if(await people?.can("data.write")===false)mayWrite=false;
  const slow=setTimeout(()=>{if(!rooms){roomsBad=true;lobby()}},10000);
  db.collection("games").orderBy("at","desc").limit(60).onSnapshot(s=>{if(!s.metadata.fromCache){clearTimeout(slow);roomsBad=false}
    rooms=s.docs.map(d=>({id:d.id,...d.data()})).filter(d=>str(d.p0));learn(rooms.flatMap(d=>[str(d.p0),str(d.p1)]));lobby();bar()},()=>{clearTimeout(slow);roomsBad=true;lobby()});
  if(online())listen();lobby();if(site){follow();addEventListener("hashchange",follow)}}
function listen(){const n=net;n.doc=db.doc("games/"+n.id);n.slow=setTimeout(()=>{if(!n.live){n.late=true;if(n==net)show()}},10000);
  n.stop=n.doc.onSnapshot(s=>{if(n!=net||(s.metadata.fromCache&&n.live))return;
    if(!s.exists){if(!s.metadata.fromCache){clearTimeout(n.slow);n.gone=true;show()}return}
    if(!s.metadata.fromCache){clearTimeout(n.slow);n.live=true;n.late=false}
    n.d=s.data();learn([str(n.d.p0),str(n.d.p1)]);sync()},()=>{clearTimeout(n.slow);n.dead=true;if(n==net)show()})}
function enter(id,slot){leave(true);save("slot."+id,slot);save("net",id);mode="net";net={id,slot,round:-1,side:0};halt();reset();setMen();listen();show();$("lobby").close()}
function leave(quiet){if(net){clearTimeout(net.slow);net.stop?.();net=null}if(!online())return;mode="two";halt();if(quiet)return;reset((load("moves")||"").split(" ").filter(Boolean));setMen();show()}
function sync(){const n=net;if(!n?.d||busy)return;const d=n.d,R=listOf(d),L=hist.map(h=>code(h.m)),round=d.n|0,ahead=R.length>=L.length&&L.every((c,i)=>c==R[i]);
  if(n.round!=round){n.round=round;n.side=whiteSlot(d)==n.slot?0:8;n.told=n.unsent=n.fail=false;$("end").close();$("promo").close();halt();reset(R);setMen();goal.az=n.side?Math.PI:0}
  else if(n.unsent&&L.length>R.length){}
  else if(ahead&&R.length==L.length+1){const m=E.legal(g).find(x=>code(x)==R[L.length]);if(m){play(m,true);return}}
  else if(!ahead||R.length>L.length){halt();reset(R);setMen()}
  show();if(over&&!n.told){n.told=true;finish()}}
const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function write(doc,data){try{await doc.update(data)}catch(e){if(e?.code!="unavailable")throw e;await pause(700+Math.random()*600);await doc.update(data)}}
async function send(){const n=net;n.unsent=true;n.fail=false;try{await write(n.doc,{moves:hist.map(h=>code(h.m)).join(" "),at:Date.now()});n.unsent=false}catch(e){n.fail=true;n.why=problem(e)}if(n==net&&n.fail)show();}
function netStatus(c){const n=net,who=rival();if(n.gone)return"This game was removed.";if(n.dead)return"Connection lost. Reload the page to carry on.";if(over)return over;
  if(!n.live)return n.late?"Can't reach the game yet. Still trying.":"Connecting to your game";if(n.fail)return"Your move wasn't sent.";
  return(g.t==n.side?`Your turn, you're ${SIDE(n.side)}`:who?`Waiting for ${nameOf(who,"the other player")}`:"Waiting for someone to join")+(c?". Check!":"")}
const button=(t,f,main)=>{const b=document.createElement("button");b.textContent=t;b.onclick=f;if(main)b.className="main";return b};
function bar(){const b=$("invite");b.hidden=true;if(online()){if(net.fail&&!net.gone){b.hidden=false;b.textContent="Send my move again";b.onclick=()=>{b.hidden=true;send().then(show)}}else if(site&&net.live&&!net.gone&&!rival()){b.hidden=false;b.textContent="Invite someone";b.onclick=invite}return}
  const w=mayWrite&&rooms?.find(d=>!str(d.p1)&&d.p0!=me),mine=!w&&rooms?.find(d=>str(d.p1)&&[d.p0,d.p1].includes(me)&&d.p0!=d.p1&&!d.quit&&(listOf(d).length+whiteSlot(d)&1)==(d.p0==me?0:1)&&listOf(d).length);
  if(w){b.hidden=false;b.textContent=`Join ${nameOf(w.p0)}'s game`;b.onclick=()=>join(w)}
  else if(mine){b.hidden=false;b.textContent="It's your turn online";b.onclick=()=>enter(mine.id,mine.p0==me?0:1)}}
async function join(d,self){const say=t=>{$("lobbyNote").textContent=t;if(!$("lobby").open)openLobby(t)};
  try{const doc=db.doc("games/"+d.id),r=await doc.acquire({holder:me+"-"+Math.random().toString(36).slice(2),ttlMs:5000});if(!r.acquired)return say("Someone else is joining that game right now.");
    const s=await doc.get(),x=s.exists?s.data():{};if(!str(x.p0))return say("That game was removed.");if(str(x.p1))return say("Someone else just joined that game. Start a new one instead.");
    await write(doc,{p1:me,at:Date.now()});enter(d.id,1)}catch(e){say(e?.code=="refused"?"Someone else just joined that game. Start a new one instead.":problem(e))}}
async function begin(f){$("lobbyNote").textContent="Setting up your game";try{const doc=db.collection("games").doc();await doc.set({p0:me,p1:"",f,n:0,moves:"",quit:"",at:Date.now()});enter(doc.id,0);if(site)return invite();
  $("hint").textContent="Your game is ready. Share this page, and they'll see a button to join you."}catch(e){$("lobbyNote").textContent=problem(e)}}
function lobby(){const box=$("rooms");if(!$("lobby").open)return;box.replaceChildren();$("starts").hidden=!db||!mayWrite;const note=t=>{const p=document.createElement("p");p.textContent=t;box.append(p)};
  if(!tried)return note("Connecting…");if(!db)return note("Online play works when you're signed in to claude.ai and open this page there.");
  if(!mayWrite)return note(problem({code:"invalid_argument"}));if(!rooms)return note(roomsBad?"Can't reach the games yet. Still trying.":"Looking for games…");
  if(roomsBad)note("This list may be out of date.");
  const row=(t,...b)=>{const d=document.createElement("div"),s=document.createElement("span"),k=document.createElement("div");d.className="room";s.textContent=t;k.className="row";k.append(...b);d.append(s,k);box.append(d)};
  const mine=rooms.filter(d=>d.p0==me||d.p1==me),open=rooms.filter(d=>!str(d.p1)&&d.p0!=me);
  for(const d of open)row(`${nameOf(d.p0)} is waiting for a game`,button(`Join as ${SIDE(whiteSlot(d)==1?0:8)}`,()=>join(d),true));
  for(const d of mine.slice(0,12)){const n=listOf(d).length,side=s=>SIDE(whiteSlot(d)==s?0:8),count=n?`, ${Math.ceil(n/2)} move${n>2?"s":""} in`:"";
    if(!str(d.p1))row("Your game, waiting for someone"+count,button("Open",()=>enter(d.id,0)),button(`Play ${side(1)} here`,()=>join(d)),button("Remove",async()=>{try{await db.doc("games/"+d.id).delete();if(net?.id==d.id)leave()}catch(e){$("lobbyNote").textContent=problem(e)}}));
    else if(d.p0==d.p1)row("Your game on two devices"+count,...[0,1].map(s=>button(`Open as ${side(s)}`,()=>enter(d.id,s))));
    else{const s=d.p0==me?0:1;row(`You and ${nameOf(d["p"+(1-s)],"another player")}${d.quit?", finished":count}`,button("Open",()=>enter(d.id,s)))}}
  if(!open.length&&!mine.length)note("No games yet. Start one below.")}
function openLobby(t=""){$("lobbyNote").textContent=t;if(!$("lobby").open)$("lobby").showModal();site?.refresh();lobby()}
$("startW").onclick=()=>begin(0);$("startB").onclick=()=>begin(1);$("lobbyClose").onclick=()=>$("lobby").close();
$("resign").onclick=()=>$("giveup").showModal();$("stay").onclick=()=>$("giveup").close();
$("concede").onclick=async()=>{$("giveup").close();const n=net;if(!n?.live||over)return;try{await write(n.doc,{quit:n.side?"b":"w",at:Date.now()})}catch(e){$("hint").textContent=problem(e)}};
async function rematch(){const n=net;if(!n?.d||!over)return;try{await write(n.doc,{n:(n.d.n|0)+1,moves:"",quit:"",at:Date.now()})}catch(e){$("hint").textContent=problem(e)}}
// ---------- invite links, for the public website ----------
function invite(){$("inviteLink").value=site.link(net.id);$("copied").textContent="";$("share").hidden=!navigator.share;if(!$("sendInvite").open)$("sendInvite").showModal()}
$("copyLink").onclick=async()=>{const f=$("inviteLink");try{await navigator.clipboard.writeText(f.value);$("copied").textContent="Copied. Paste it in a message to the other player."}catch{f.focus();f.select();$("copied").textContent="Copy the link above and send it to the other player."}};
$("share").onclick=()=>navigator.share({title:"Apollo Chess",text:"Play me at Apollo Chess",url:$("inviteLink").value}).catch(()=>{});$("inviteDone").onclick=()=>$("sendInvite").close();
async function follow(){const id=site.invited();if(!id)return;history.replaceState(null,"",location.pathname+location.search);
  try{const s=await db.doc("games/"+id).get(),d=s.exists?s.data():null;if(!d)return openLobby("That invite no longer works. Ask for a new one, or start a game yourself.");
    if(d.p0==me||d.p1==me)return enter(id,d.p0==me?0:1);if(str(d.p1))return openLobby("That game already has two players. Start a new one below.");
    $("invitedAs").textContent=`You'll play ${SIDE(whiteSlot(d)==1?0:8)}. Moves show up on both of your screens.`;$("accept").onclick=()=>{$("invited").close();join({id})};$("invited").showModal()}
  catch(e){openLobby("Couldn't open that invite. Check your connection, then open the link again.")}}
$("decline").onclick=()=>$("invited").close();
