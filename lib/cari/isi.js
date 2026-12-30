// Mesin cari isi PDF (SQ View). Hanya mengolah teks yang sudah dibaca pdf.js; tidak mengirim dan tidak menyimpan apa pun.
// susun(items)  -> {s, U}   s = teks halaman menurut urutan baca, U = [{i: nomor item, t: teksnya, a: awalnya di s}]
//                  items dari getTextContent({disableNormalization:true}); tanpa itu pdf.js membalik huruf di dalam ligatur Arab (في jadi يف)
// ratakan(s,1)  -> {n, m}   n = teks untuk dicocokkan, m[i] = letak huruf n[i] di s
// pola(ketikan) -> RegExp atau null (kurang dari 2 huruf)
// temu(s, pola) -> [[a,b],...] letak yang cocok di s
// mutu(s)       -> 'teks' | 'kosong' | 'rusak';  cacat(s) -> true bila tulisan Arab di halaman itu kehilangan sebagian hurufnya
// letak(...)    -> kotak kata yang cocok dalam koordinat PDF
(function(G){'use strict';
const HB='\u0001';                                   // tanda hubung di akhir baris: boleh dianggap ada, boleh tidak (mem-baca / kata-kata)
const KUTIP=new Set('\'"`´‘’‚‛“”„‟′″«»ʹʺʻʼʽʾʿˈˊˋ＇＂');
const HUBUNG=new Set('-‐‑‒–—―−﹣－');
const BUANG=/[\p{M}\u0640\u00AD\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF\u0000-\u0008\u000E-\u001F]/gu;   // harakat, diakritik, tatwil, tanda arah
const ARAB={'\u0671':'\u0627','\u0649':'\u064A','\u06CC':'\u064A','\u06D2':'\u064A','\u06A9':'\u0643','\u06C1':'\u0647'};
const SIMPAN=new Map();
// satu huruf -> bentuk yang dicocokkan ('' = diabaikan)
function huruf(c){let r=SIMPAN.get(c);if(r!==undefined)return r;
  if(KUTIP.has(c))r='';else if(HUBUNG.has(c))r='-';
  else{r=c.normalize('NFKD');if(r.length>1&&r[0]===' '&&/\p{M}/u.test(r))r='';                                      // harakat yang berdiri sendiri
    r=r.toLowerCase().normalize('NFKD').replace(BUANG,'').replace(/[\u0671\u0649\u06CC\u06D2\u06A9\u06C1]/g,x=>ARAB[x]).replace(/\s+/g,' ')}
  SIMPAN.set(c,r);return r}
const SPASI=/\s/,HURUF=/\p{L}/u;

// Buku berhuruf Arab sering menyimpan kata (bahkan huruf) dari kiri ke kanan. Deretan Arab sebaris yang letaknya menaik dibalik supaya terbaca benar.
const ADA_ARAB=/[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFC]/,ADA_LAIN=/[^\P{L}\p{Script=Arabic}\u0640]/u;
function susun(items){let s='';const U=[],B=[];items.forEach((it,i)=>{if(it.str!==undefined)B.push({i,t:it.str,x:it.transform?it.transform[4]:0,h:it.height||0,e:!!it.hasEOL,g:!it.transform||Math.abs(it.transform[1])>.01})});
  for(let k=0;k<B.length;){let j=k;
    if(!B[k].g&&ADA_ARAB.test(B[k].t)&&!ADA_LAIN.test(B[k].t)){let z=k,n=1,naik=0;
      while(j<B.length&&!B[j].g&&!ADA_LAIN.test(B[j].t)){if(j>k&&B[j].t.trim()&&(ADA_ARAB.test(B[j].t)||B[j].t==='\0')){if(B[j].x>=B[z].x-B[j].h*.2)naik++;n++;z=j}if(B[j].e)break;j++}
      if(n>1&&naik>=(n-1)*.7){const R=B.slice(k,z+1),e=R.some(r=>r.e);R.reverse().forEach(r=>{U.push({i:r.i,t:r.t,a:s.length});s+=r.t});if(e)s+='\n';k=z+1;continue}}
    U.push({i:B[k].i,t:B[k].t,a:s.length});s+=B[k].t;if(B[k].e)s+='\n';k++}
  return {s,U}}

// Judul berhuruf renggang keluar dari PDF sebagai "P E L A JA R A N": spasi di deretan seperti itu ditandai SR (boleh dianggap ada, boleh tidak)
const SR='\u0002',ADA_RENGGANG=/(?:^|[ \n])\p{L} (?:\S{1,2} )?\p{L}(?=[ \n]|$)/u,SATU=/^\p{L}$/u;
function renggang(s){if(!ADA_RENGGANG.test(s))return null;const R=new Set();let p=0;
  for(const b of s.split('\n')){if(ADA_RENGGANG.test(b)){const K=[];let i=p;for(const k of b.split(' ')){K.push([i,k.replace(/\p{M}/gu,'')]);i+=k.length+1}     // harakat dari baris lain bisa menempel di huruf terakhir
      for(let a=0;a<K.length;){let z=a,satu=0,huruf=0;while(z<K.length&&K[z][1]===K[z][1].toUpperCase()&&!ADA_ARAB.test(K[z][1])){if(SATU.test(K[z][1]))satu++;if(HURUF.test(K[z][1]))huruf++;z++}
        if(satu<3||satu/huruf<.4){z=a;while(z<K.length&&SATU.test(K[z][1])&&!ADA_ARAB.test(K[z][1]))z++;if(z-a<5){a++;continue}}
        for(let x=a+1;x<z;x++)R.add(K[x][0]-1);a=z}}
    p+=b.length+1}
  return R}

// spasi yang menempel pada harakat di tulisan Arab sering hanya sisa susunan huruf, bukan jarak antarkata
const HARAKAT=/[\0\u064B-\u065F\u0670\u06D6-\u06ED\u08D3-\u08FF\uFC5E-\uFC63\uFE70-\uFE7F]/,palsu=(s,i)=>(i>0&&HARAKAT.test(s[i-1]))||(i+1<s.length&&s[i]!=='\n'&&HARAKAT.test(s[i+1]));

function ratakan(s,peta){let n='';const m=peta?[]:null,N=s.length,RG=renggang(s);
  for(let i=0;i<N;){const k=s.codePointAt(i),c=k>65535?String.fromCodePoint(k):s[i],w=c.length;
    if(SPASI.test(c)){const u=n&&n[n.length-1];if(u&&u!==' '&&u!==SR){n+=(RG&&RG.has(i))||palsu(s,i)?SR:' ';m&&m.push(i)}i+=w;continue}
    if((c==='-'||c==='\u2010'||c==='\u00AD')&&n){                  // pemenggalan di akhir baris
      let j=i+1,baris=false;while(j<N&&SPASI.test(s[j])){if(s[j]==='\n')baris=true;j++}
      if(baris&&j<N&&HURUF.test(s[j])&&HURUF.test(n[n.length-1])){n+=HB;m&&m.push(i);i=j;continue}}
    const r=huruf(c);if(r){let t=r;if(t[0]===' '&&(!n||n[n.length-1]===' '||n[n.length-1]===SR))t=t.slice(1);n+=t;if(m)for(let x=0;x<t.length;x++)m.push(i)}
    i+=w}
  return {n,m}}

function pola(q){const t=ratakan(q).n.replace(/\u0002/g,' ').trim();if([...t.replace(/ /g,'')].length<2)return null;const H=[...t];let r='';
  H.forEach((c,i)=>{const e=c==='-'?'[-'+HB+']':c===' '?'[ '+SR+']':c.replace(/[.*+?^${}()|[\]\\\/]/g,'\\$&');
    if(i){const a=H[i-1];if(c!==' '&&a!==' ')r+='['+HB+SR+']?'}
    r+=e});
  return new RegExp(r,'gu')}

function hitung(n,re){re.lastIndex=0;let j=0;while(re.exec(n))j++;return j}
function temu(s,re){const {n,m}=ratakan(s,1),o=[];re.lastIndex=0;let x;
  while((x=re.exec(n))){const a=m[x.index],z=m[x.index+x[0].length-1];let b=z+(s.codePointAt(z)>65535?2:1);
    while(b<s.length&&/\p{M}/u.test(s[b]))b++;o.push([a,b])}                                                       // harakat sesudah huruf terakhir ikut
  return o}

// Teks yang keluar bukan huruf yang benar: huruf tanpa peta (daerah pribadi, kotak ganti, kendali), kebanyakan lambang, atau huruf latin hampir tanpa vokal
function mutu(s){const t=s.replace(/\s+/g,'');if(!t)return 'kosong';const J=[...t],N=J.length;if(N<12)return 'teks';let aneh=0,lam=0,lat=0,vok=0;
  for(const c of J){const k=c.codePointAt(0);
    if((k>=0xE000&&k<=0xF8FF)||k===0xFFFD||k<32||(k>=0x7F&&k<0xA0)||k>=0xF0000)aneh++;
    else if(!/[\p{L}\p{N}\p{M}]/u.test(c)&&!/[.,;:!?()\[\]\-–—_\/'"“”‘’«»•·…*+=%&@﴾﴿،؛؟]/.test(c))lam++;
    const l=c.toLowerCase();if(l>='a'&&l<='z'){lat++;if('aeiou'.includes(l))vok++}}
  if(lat>=60&&vok/lat>=.25)return 'teks';                                                          // tulisan latinnya sehat; bagian Arab yang tidak utuh dilaporkan lewat cacat()
  if(aneh/N>.3||(aneh+lam)/N>.45)return 'rusak';
  if(lat>=60&&lat/N>.5&&vok/lat<.2)return 'rusak';
  return 'teks'}

// halaman yang tulisan Arabnya tidak utuh: ada huruf tanpa peta di baris berhuruf Arab
function cacat(s){let n=0;for(const b of s.split('\n'))if(/[\u0621-\u064A]/.test(b))n+=(b.match(/[\0\uE000-\uF8FF\uFFFD]/g)||[]).length;return n>2}

// potongan kalimat di sekitar yang cocok: [[teks, cocok?],...]
function potong(s,R){const [a,b]=R[0];let x=Math.max(0,a-56),y=Math.min(s.length,b+110);
  if(x>0){const z=s.slice(x,a).search(/\s/);if(z>=0)x+=z+1}                                       // mulai dan selesai di batas kata
  if(y<s.length){const z=s.slice(b,y).search(/\s\S*$/);if(z>0)y=b+z}
  const o=[],add=(p,q,k)=>{const t=s.slice(p,q).replace(/(\p{L}*)[-\u2010\u00AD]\s*\n\s*(\p{L}*)/gu,(_,x,z)=>x+(/^\p{Ll}/u.test(z)&&!z.toLowerCase().startsWith(x.toLowerCase())?'':'-')+z).replace(/\u00AD/g,'').replace(/[\0-\u0008\uE000-\uF8FF\uFFFD]+/g,'').replace(/\s+(?=\p{M})/gu,'').replace(/\s+/g,' ');if(t)o.push([t,k])};let i=x;
  for(const [p,q] of R){if(p>=y)break;if(p>i)add(i,p,0);add(p,Math.min(q,y),1);i=Math.min(q,y)}
  if(i<y)add(i,y,0);return {isi:o,awal:x>0,akhir:y<s.length}}

// ---------- letak huruf di halaman ----------
const kali=(m,n)=>[m[0]*n[0]+m[2]*n[1],m[1]*n[0]+m[3]*n[1],m[0]*n[2]+m[2]*n[3],m[1]*n[2]+m[3]*n[3],m[0]*n[4]+m[2]*n[5]+m[4],m[1]*n[4]+m[3]*n[5]+m[5]];
// Menyusuri perintah gambar halaman (seperti saat pdf.js menggambar) untuk mendapat letak tiap huruf. Hasil: [{u,x0,y0,x1,y1}] pada garis dasar tulisan
function hurufDi(ops,OPS,font){const O=[],F=ops.fnArray,A=ops.argsArray,tumpuk=[];let anot=0;
  let g={c:[1,0,0,1,0,0],f:null,fs:0,dir:1,cs:0,ws:0,h:1,l:0,rise:0},T=[1,0,0,1,0,0],x=0,y=0,lx=0,ly=0;
  const simpan=()=>tumpuk.push([Object.assign({},g),T,x,y,lx,ly]),pulih=()=>{const z=tumpuk.pop();if(z)[g,T,x,y,lx,ly]=z},geser=(a,b)=>{x=lx+=a;y=ly+=b};
  for(let i=0;i<F.length;i++){const a=A[i];switch(F[i]){
    case OPS.save:simpan();break;case OPS.restore:pulih();break;case OPS.transform:g.c=kali(g.c,a);break;
    case OPS.paintFormXObjectBegin:simpan();if(a[0]&&a[0].length===6)g.c=kali(g.c,a[0]);break;case OPS.paintFormXObjectEnd:pulih();break;
    case OPS.beginGroup:simpan();break;case OPS.endGroup:pulih();break;case OPS.beginAnnotation:anot++;simpan();break;case OPS.endAnnotation:anot--;pulih();break;
    case OPS.beginText:T=[1,0,0,1,0,0];x=y=lx=ly=0;break;
    case OPS.setCharSpacing:g.cs=a[0];break;case OPS.setWordSpacing:g.ws=a[0];break;case OPS.setHScale:g.h=a[0]/100;break;case OPS.setLeading:g.l=-a[0];break;case OPS.setTextRise:g.rise=a[0];break;
    case OPS.setFont:g.f=font(a[0]);g.fs=Math.abs(a[1]);g.dir=a[1]<0?-1:1;break;
    case OPS.moveText:geser(a[0],a[1]);break;case OPS.setLeadingMoveText:g.l=a[1];geser(a[0],a[1]);break;case OPS.nextLine:geser(0,g.l);break;
    case OPS.setTextMatrix:T=a.length===6?a:a[0];x=y=lx=ly=0;break;
    case OPS.showText:{if(!g.f||!g.fs||anot)break;const M=kali(g.c,T),fm=(g.f.fontMatrix||[.001])[0]*g.fs,hs=g.h*g.dir,tegak=!!g.f.vertical;let p=0;
      if(tegak)break;                                                                              // tulisan menurun: penanda memakai perkiraan
      for(const u of a[0]){if(typeof u==='number'){p-=u*g.fs/1000;continue}if(!u)continue;const l=u.width*fm,sp=((u.isSpace?g.ws:0)+g.cs)*g.dir,X0=x+p*hs,X1=x+(p+l)*hs,Y=y+g.rise;
        O.push({u:u.unicode||'',x0:M[0]*X0+M[2]*Y+M[4],y0:M[1]*X0+M[3]*Y+M[5],x1:M[0]*X1+M[2]*Y+M[4],y1:M[1]*X1+M[3]*Y+M[5]});p+=l+sp}
      x+=p*hs;break}}}
  return O}
const padat=s=>ratakan(s).n.replace(/[ \u0001\u0002-]/g,'');
function hitungIsi(t,c){let j=0,i=-1;while((i=t.indexOf(c,i+1))>=0)j++;return j}
let _g=null;const lebar=t=>{if(!_g)_g=document.createElement('canvas').getContext('2d');_g.font='100px sans-serif';return _g.measureText(t).width};
// kotak satu bagian [a,b) dari satu potongan teks. H = huruf di halaman (boleh kosong -> perkiraan)
function kotak(it,s,st,a,b,H){const t=it.transform,pj=Math.hypot(t[0],t[1])||1,ux=t[0]/pj,uy=t[1]/pj,tg=Math.hypot(t[2],t[3])||it.height||pj,nx=t[2]/tg,ny=t[3]/tg,W=it.width;
  const cari=padat(s.slice(a,b));if(!cari)return null;let p0=null,p1=null,tepat=false;
  if(H&&H.length){const G=[];
    for(const h of H){const v=huruf0(h.u);if(!v)continue;const mx=(h.x0+h.x1)/2-t[4],my=(h.y0+h.y1)/2-t[5],s0=mx*ux+my*uy,d=Math.abs(-mx*uy+my*ux);if(d>tg*.45||s0<-tg*.3||s0>W+tg*.3)continue;
      const q0=(h.x0-t[4])*ux+(h.y0-t[5])*uy,q1=(h.x1-t[4])*ux+(h.y1-t[5])*uy,z={v,a:Math.min(q0,q1),b:Math.max(q0,q1),m:s0};
      if(!G.some(k=>k.v===v&&Math.abs(k.m-s0)<tg*.06))G.push(z)}                                                  // huruf yang digambar dua kali (tebal buatan)
    const semua=padat(s),ke=hitungIsi(padat(s.slice(0,a))+cari,cari)-1;
    for(const arah of (/[\u0590-\u08FF\uFB1D-\uFEFC]/.test(s.slice(a,b))?[-1,1]:[1,-1])){G.sort((x,y)=>arah*(x.m-y.m));const T=G.map(z=>z.v).join('');
      if(hitungIsi(T,cari)!==hitungIsi(semua,cari))continue;let i=-1;for(let k=0;k<=ke;k++)i=T.indexOf(cari,i+1);if(i<0)continue;
      let n=0;for(const z of G){const e=n+z.v.length;if(e>i&&n<i+cari.length){p0=p0===null?z.a:Math.min(p0,z.a);p1=p1===null?z.b:Math.max(p1,z.b)}n=e}
      tepat=true;break}}
  if(p0===null){const L=lebar(s)||1;p0=lebar(s.slice(0,a))/L*W;p1=lebar(s.slice(0,b))/L*W;if(it.dir==='rtl')[p0,p1]=[W-p1,W-p0]}      // perkiraan menurut lebar huruf umum
  const jepit=(v,k,l,d)=>v>=k&&v<=l?v:d,at=jepit(st&&st.ascent,.6,1.2,.9)*tg,bw=-jepit(st&&-st.descent,.15,.5,.25)*tg;
  const T=(p,v)=>[t[4]+p*ux+v*nx,t[5]+p*uy+v*ny];return {q:[T(p0,bw),T(p1,bw),T(p1,at),T(p0,at)],tepat,tg}}
// dua bagian dari satu hasil yang bersebelahan di baris yang sama digabung jadi satu kotak
function gabung(a,b){if(a.no!==b.no)return null;const [A,B,C]=a.q,u=[B[0]-A[0],B[1]-A[1]],l=Math.hypot(...u)||1;u[0]/=l;u[1]/=l;const t=Math.hypot(C[0]-B[0],C[1]-B[1]),L=(p,q)=>[(p[0]-q[0])*u[0]+(p[1]-q[1])*u[1],(p[1]-q[1])*u[0]-(p[0]-q[0])*u[1]];
  const x=b.q.map(p=>L(p,A)),y=a.q.map(p=>L(p,A)),b0=Math.min(...x.map(p=>p[0])),b1=Math.max(...x.map(p=>p[0]));if(Math.abs(x[0][1])>t*.3||b0>l+a.tg*.7||b1<-a.tg*.7)return null;
  const S=[...x,...y],x0=Math.min(...S.map(p=>p[0])),x1=Math.max(...S.map(p=>p[0])),y0=Math.min(...S.map(p=>p[1])),y1=Math.max(...S.map(p=>p[1])),T=(p,v)=>[A[0]+p*u[0]-v*u[1],A[1]+p*u[1]+v*u[0]];
  return {q:[T(x0,y0),T(x1,y0),T(x1,y1),T(x0,y1)],tepat:a.tepat&&b.tepat,tg:Math.max(a.tg,b.tg),no:a.no}}
const huruf0=u=>{let r='';for(const c of u)r+=huruf(c);return r.replace(/[ -]/g,'')};
function letak(items,styles,re,H){const {s,U}=susun(items),R=temu(s,re),o=[];
  R.forEach(([a,b],no)=>{for(const u of U){const p=u.a,e=p+u.t.length;if(e<=a)continue;if(p>=b)break;if(!u.t.trim())continue;const it=items[u.i];
    const k=kotak(it,u.t,styles[it.fontName],Math.max(a,p)-p,Math.min(b,e)-p,H);if(k){k.no=no;const z=o.length?gabung(o[o.length-1],k):null;if(z)o[o.length-1]=z;else o.push(k)}}});
  return o}

const M={susun,ratakan,pola,hitung,temu,mutu,cacat,potong,hurufDi,letak};
if(typeof module!=='undefined'&&module.exports)module.exports=M;else G.CARI_ISI=M;
})(typeof self!=='undefined'?self:this);
