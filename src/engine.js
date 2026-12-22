function ChessEngine(){
  // 0x88 board: square = rank*16+file. Pieces 1..6 = pawn knight bishop rook queen king, +8 for Black.
  const N=[33,31,18,14,-33,-31,-18,-14],D=[17,15,-17,-15],O=[16,1,-16,-1],K=[...D,...O],VAL=[0,100,320,330,500,900,0];
  const LET=" PNBRQK",CASTLE=new Uint8Array(128).fill(15);
  CASTLE[0]=13;CASTLE[7]=14;CASTLE[4]=12;CASTLE[112]=7;CASTLE[119]=11;CASTLE[116]=3; // bits: 1 K, 2 Q, 4 k, 8 q
  const name=s=>"abcdefgh"[s&7]+((s>>4)+1),at=n=>(n.charCodeAt(0)-97)+16*(n[1]-1);
  function start(){const b=new Int8Array(128),B=[4,2,3,5,6,3,2,4];for(let f=0;f<8;f++){b[f]=B[f];b[16+f]=1;b[96+f]=9;b[112+f]=B[f]+8}
    return{b,t:0,c:15,ep:-1,h:0,k:[4,116]}}
  function fromFen(s){const[p,t,c,e,h]=s.split(" "),g={b:new Int8Array(128),t:t=="b"?8:0,c:0,ep:e=="-"?-1:at(e),h:+h||0,k:[-1,-1]};
    p.split("/").forEach((row,i)=>{let f=0;for(const x of row){if(x>0)f+=+x;else{const u=x.toUpperCase(),v=LET.indexOf(u)+(x==u?0:8),q=(7-i)*16+f++;g.b[q]=v;if((v&7)==6)g.k[v>>3]=q}}});
    [..."KQkq"].forEach((x,i)=>{if(c.includes(x))g.c|=1<<i});return g}
  function hit(g,s,by){const b=g.b,p=by?1:-1; // is square s attacked by color by (0 or 8)?
    for(const d of[15,17]){const q=s+p*d;if(!(q&136)&&b[q]==1+by)return true}
    for(const d of N)if(!((s+d)&136)&&b[s+d]==2+by)return true;
    for(const d of K)if(!((s+d)&136)&&b[s+d]==6+by)return true;
    for(let i=0;i<8;i++){const d=K[i];let q=s+d;while(!(q&136)){const x=b[q];if(x){if((x&8)==by&&((x&7)==5||(x&7)==(i<4?3:4)))return true;break}q+=d}}
    return false}
  const inCheck=(g,t=g.t)=>hit(g,g.k[t>>3],t^8);
  function gen(g,caps){const b=g.b,t=g.t,m=[],add=(f,to,x,p=0,s=0)=>m.push({f,to,x,p,s});
    const pawn=(f,to,x,s)=>{if((to>>4)%7==0)for(const p of caps?[5]:[5,4,3,2])add(f,to,x,p);else add(f,to,x,0,s)};
    for(let s=0;s<120;s++){if(s&136){s+=7;continue}const v=b[s];if(!v||(v&8)!=t)continue;const k=v&7;
      if(k==1){const d=t?-16:16;
        for(const e of[d-1,d+1]){const q=s+e;if(q&136)continue;if(b[q]&&(b[q]&8)!=t)pawn(s,q,b[q]);else if(q==g.ep)add(s,q,1+(t^8),0,1)}
        const q=s+d;if(!b[q]&&(!caps||(q>>4)%7==0)){pawn(s,q,0);if(!caps&&(s>>4)==(t?6:1)&&!b[q+d])add(s,q+d,0,0,2)}
      }else if(k==2||k==6){for(const d of k==2?N:K){const q=s+d;if(!(q&136)){const x=b[q];if(x?(x&8)!=t:!caps)add(s,q,x)}}
        if(k==6&&!caps&&g.c&(t?12:3)&&!hit(g,s,t^8)){
          if(g.c&(t?4:1)&&!b[s+1]&&!b[s+2]&&!hit(g,s+1,t^8))add(s,s+2,0,0,3);
          if(g.c&(t?8:2)&&!b[s-1]&&!b[s-2]&&!b[s-3]&&!hit(g,s-1,t^8))add(s,s-2,0,0,4)}
      }else for(const d of k==3?D:k==4?O:K){let q=s+d;while(!(q&136)){const x=b[q];if(x){if((x&8)!=t)add(s,q,x);break}if(!caps)add(s,q,0);q+=d}}}
    return m}
  function make(g,m){const b=g.b,v=b[m.f],u={c:g.c,ep:g.ep,h:g.h,v};b[m.f]=0;b[m.to]=m.p?m.p|g.t:v;
    if(m.s==1)b[m.to+(g.t?16:-16)]=0;
    if(m.s==3){b[m.to-1]=b[m.to+1];b[m.to+1]=0}if(m.s==4){b[m.to+1]=b[m.to-2];b[m.to-2]=0}
    if((v&7)==6)g.k[g.t>>3]=m.to;g.c&=CASTLE[m.f]&CASTLE[m.to];g.ep=m.s==2?(m.f+m.to)>>1:-1;g.h=(v&7)==1||m.x?0:g.h+1;g.t^=8;return u}
  function undo(g,m,u){const b=g.b;g.t^=8;b[m.f]=u.v;b[m.to]=m.s==1?0:m.x;if(m.s==1)b[m.to+(g.t?16:-16)]=m.x;
    if(m.s==3){b[m.to+1]=b[m.to-1];b[m.to-1]=0}if(m.s==4){b[m.to-2]=b[m.to+1];b[m.to+1]=0}
    if((u.v&7)==6)g.k[g.t>>3]=m.f;g.c=u.c;g.ep=u.ep;g.h=u.h}
  function legal(g){return gen(g).filter(m=>{const u=make(g,m),ok=!inCheck(g,g.t^8);undo(g,m,u);return ok})}
  // same position for the threefold rule: en passant counts only if it can really be played
  const key=g=>g.b.join("")+"/"+g.t+"/"+g.c+"/"+(g.ep>=0&&legal(g).some(m=>m.s==1)?g.ep:"");
  function thin(g){const x=[];for(let s=0;s<120;s++)if(!(s&136)&&g.b[s]&&(g.b[s]&7)!=6)x.push([g.b[s]&7,((s>>4)+s)&1]);
    return !x.length||(x.length==1&&(x[0][0]==2||x[0][0]==3))||x.every(p=>p[0]==3&&p[1]==x[0][1])}
  function san(g,m){const k=g.b[m.f]&7,all=legal(g);let s;
    if(m.s==3)s="O-O";else if(m.s==4)s="O-O-O";else if(k==1)s=(m.x?name(m.f)[0]+"x":"")+name(m.to)+(m.p?"="+LET[m.p]:"");
    else{const o=all.filter(a=>a.to==m.to&&a.f!=m.f&&(g.b[a.f]&7)==k);let d="";if(o.length)d=!o.some(a=>(a.f&7)==(m.f&7))?name(m.f)[0]:!o.some(a=>a.f>>4==m.f>>4)?name(m.f)[1]:name(m.f);s=LET[k]+d+(m.x?"x":"")+name(m.to)}
    const u=make(g,m);if(inCheck(g))s+=legal(g).length?"+":"#";undo(g,m,u);return s}
  // ---- computer player ----
  function pst(k,s,t){const f=s&7,r=t?7-(s>>4):s>>4,c=3.5-Math.max(Math.abs(f-3.5),Math.abs(r-3.5));
    return k==1?[0,0,4,10,20,34,60,0][r]+(f>1&&f<6?r*3:0)-(r==1&&(f==3||f==4)?14:0):k==2?c*14-22:k==3?c*7-(r?0:12):k==4?(r==6?18:0)+(f>2&&f<5?5:0):k==5?c*3:0}
  function evaluate(g){let v=0,heavy=0;const b=g.b;for(let s=0;s<120;s++){if(s&136){s+=7;continue}const x=b[s];if(!x)continue;const k=x&7,p=VAL[k]+pst(k,s,x&8);v+=x&8?-p:p;if(k>1&&k<6)heavy+=VAL[k]}
    for(const t of[0,8]){const s=g.k[t>>3],f=s&7,r=t?7-(s>>4):s>>4,c=3.5-Math.max(Math.abs(f-3.5),Math.abs(r-3.5));const p=heavy>2600?(r?-26*r:0)+(f==6||f==2?28:f>2&&f<6?-10:8):c*14;v+=t?-p:p}
    return g.t?-v:v}
  let stop=0,nodes=0;
  const order=(m,g,h)=>{for(const x of m)x.o=(h&&x.f==h.f&&x.to==h.to&&x.p==h.p?1e6:0)+(x.x?1e4+VAL[x.x&7]*10-VAL[g.b[x.f]&7]:0)+(x.p?VAL[x.p]:0);return m.sort((a,b)=>b.o-a.o)};
  function quiet(g,a,z){if(!(++nodes&1023)&&Date.now()>stop)throw 0;const e=evaluate(g);if(e>=z)return z;if(e>a)a=e;
    for(const m of order(gen(g,true),g)){const u=make(g,m);if(inCheck(g,g.t^8)){undo(g,m,u);continue}let v;try{v=-quiet(g,-z,-a)}finally{undo(g,m,u)}if(v>=z)return z;if(v>a)a=v}return a}
  function search(g,d,a,z,ply){if(g.h>=100)return 0;const c=inCheck(g);if(c)d++;if(d<=0)return quiet(g,a,z);if(!(++nodes&1023)&&Date.now()>stop)throw 0;let n=0;
    for(const m of order(gen(g),g)){const u=make(g,m);if(inCheck(g,g.t^8)){undo(g,m,u);continue}n++;let v;try{v=-search(g,d-1,-z,-a,ply+1)}finally{undo(g,m,u)}if(v>=z)return z;if(v>a)a=v}
    return n?a:c?-1e5+ply:0}
  function think(g,level,seen={}){ // level 0 easy, 1 medium, 2 hard
    const depth=[1,2,6][level],noise=[130,24,3][level];stop=Date.now()+[600,1500,1800][level];let moves=order(legal(g),g),best=moves[0];nodes=0;
    const jit=new Map(moves.map(m=>[m,Math.random()*noise]));
    for(let d=1;d<=depth;d++){let top=null,ts=-1e9;const sc=[];try{for(const m of moves){const u=make(g,m);let v;try{const r=seen[key(g)]||0;v=r>1?0:-search(g,d-1,-1e6,level==2?-(ts-noise-1):1e6,1)-(r?20:0)}finally{undo(g,m,u)}v+=jit.get(m);sc.push([v,m]);if(v>ts){ts=v;top=m}}}catch(e){if(e!==0)throw e;break}
      best=top;moves=sc.sort((a,b)=>b[0]-a[0]).map(x=>x[1]);if(ts>9e4)break}
    return best}
  return{start,fromFen,legal,make,undo,inCheck,san,key,thin,think,name,at,LET}
}
