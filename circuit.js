// ตัวคำนวณวงจร: วิเคราะห์แรงดันโนดของวงจรที่ต่อจริงบนหน้าจอ (หน่วย V, A, Ω, W)
const Circuit=(()=>{
const NODES=['Tp','Tm','Tg','Op','Om','Ip','Im','Sp','Sm','A1','B1','A2','B2'];
// แบบจำลอง: ค่าที่มี * เป็นค่าสมมุติ ไม่ได้มาจากคู่มือ
const P={wire:.02/* *Ω ต่อเส้น */,lead:.04/* *Ω สายมิเตอร์คู่ */,smpsV:12.04,smpsR:.03,smpsMax:2.1/* *A จุดตัด */,box:.005};
const rReg=v=>Math.max(5e-4,(1e-4*Math.abs(v)+2e-3)/3);           // load regulation 0.01% + 2 mV ที่ 3 A
const dcLoss=i=>.4+.12*i+.035*i*i;                                // * กำลังสูญเสียใน DC/DC
const TAPS=[14,24,40],tap=v=>TAPS.find(t=>t>=v+4)??TAPS.at(-1);    // * แรงดันก่อนวงจรลิเนียร์
const topAC=(on,v,i)=>on?12+1.08*tap(v)*Math.max(0,i):0;          // * กำลังไฟ AC ของ Topward
const smpsAC=(on,p)=>on?.6+Math.max(0,p)/.86:0;                   // * กำลังไฟ AC ของสวิตชิ่ง 12 V
const gauss=(G,J)=>{const n=J.length;for(let c=0;c<n;c++){let p=c;for(let r=c+1;r<n;r++)if(Math.abs(G[r][c])>Math.abs(G[p][c]))p=r;[G[c],G[p]]=[G[p],G[c]];[J[c],J[p]]=[J[p],J[c]];for(let r=c+1;r<n;r++){const f=G[r][c]/G[c][c];if(f){for(let k=c;k<n;k++)G[r][k]-=f*G[c][k];J[r]-=f*J[c]}}}
 const x=Array(n);for(let r=n-1;r>=0;r--){let s=J[r];for(let k=r+1;k<n;k++)s-=G[r][k]*x[k];x[r]=s/G[r][r]}return x};
/* q: {wires:[[a,b]], meters:[{id,a,b,R}], RL:[r1,r2], top:{on,v,i}, dps:{out,v,i}, smps:on} */
const solve=q=>{const ix=n=>NODES.indexOf(n),n=NODES.length;let tm=q.top.on?'CV':'OFF',dm=q.dps.out?'CV':'OFF',gi=0,v,R={};let vin=12,dv=q.dps.v;
 for(let it=0;it<40;it++){const G=Array.from({length:n},(_,i)=>{const r=Array(n).fill(0);r[i]=1e-9;return r}),J=Array(n).fill(0);
  const g=(a,b,y)=>{a=ix(a);b=ix(b);if(a<0||b<0||a===b)return;G[a][a]+=y;G[b][b]+=y;G[a][b]-=y;G[b][a]-=y},cur=(a,b,i)=>{J[ix(a)]+=i;J[ix(b)]-=i};
  for(const[a,b]of q.wires)if(a&&b)g(a,b,1/P.wire);for(const m of q.meters)g(m.a,m.b,1/(m.R+P.lead));
  g('A1','B1',1/(q.RL[0]+P.box));g('A2','B2',1/(q.RL[1]+P.box));g('Om','Im',100);
  const src=(p,m,mode,vs,is,r)=>{if(mode==='CV'){g(p,m,1/r);cur(p,m,vs/r)}else if(mode==='CC'){g(p,m,1e-6);cur(p,m,is)}else g(p,m,1e-5)};
  const rt=rReg(q.top.v),rd=.004;src('Tp','Tm',tm,q.top.v,q.top.i,rt);src('Op','Om',dm,dv,q.dps.i,rd);src('Sp','Sm',q.smps?'CV':'OFF',P.smpsV,0,P.smpsR);if(gi)g('Ip','Im',gi);
  v=gauss(G,J);const d=(a,b)=>v[ix(a)]-v[ix(b)],Vt=d('Tp','Tm'),Vo=d('Op','Om');vin=d('Ip','Im');const Is=q.smps?(P.smpsV-d('Sp','Sm'))/P.smpsR:0;
  const It=tm==='CV'?(q.top.v-Vt)/rt:tm==='CC'?q.top.i:0,Io=dm==='CV'?(dv-Vo)/rd:dm==='CC'?q.dps.i:0;let ch=false;
  if(tm==='CV'&&It>q.top.i+1e-6){tm='CC';ch=true}else if(tm==='CC'&&Vt>q.top.v+1e-6){tm='CV';ch=true}else if(tm==='CV'&&It<-1e-3){tm='REV';ch=true}
  if(dm==='CV'&&Io>q.dps.i+1e-6){dm='CC';ch=true}else if(dm==='CC'&&Vo>dv+1e-6){dm='CV';ch=true}else if(dm==='CV'&&Io<-1e-3){dm='REV';ch=true}
  const lim=Math.max(0,vin/1.1),nv=q.dps.out?Math.min(q.dps.v,lim):0;if(Math.abs(nv-dv)>1e-4){dv=nv;ch=true}
  const pin=vin>5?(q.dps.out?Math.max(0,Vo*Io)+dcLoss(Math.max(0,Io)):.3):0,ng=vin>5?pin/vin/vin:0,g2=Math.min(ng,3);if(Math.abs(g2-gi)>1e-7+gi*1e-6){gi=g2;ch=true}
  R={Vt,It:Math.max(0,It),tm,Vo,Io:Math.max(0,Io),dm,vin,Iin:vin*gi,pin,Is,Ps:d('Sp','Sm')*Is,lim:q.dps.out&&q.dps.v>lim+1e-3,d,L1:d('A1','B1'),L2:d('A2','B2')};if(!ch&&it>1)break}
 R.I1=R.L1/(q.RL[0]+P.box);R.I2=R.L2/(q.RL[1]+P.box);R.m=Object.fromEntries(q.meters.map(m=>[m.id,R.d(m.a,m.b)/(m.R+P.lead)]));
 R.acT=topAC(q.top.on,R.Vt,R.It);R.acS=smpsAC(q.smps,R.Ps);return R};
return{solve,P,dcLoss,tap,NODES}})();
if(typeof module!=='undefined')module.exports=Circuit;
