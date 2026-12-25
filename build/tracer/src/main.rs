// The light tracer of the world build: soft light, sun and surroundings for points beside the road. Runs on all cores, needs no libraries.
// usage: tracer <scene.bin> <queries.bin> <out.bin> [rays] [bounces]
// scene: u32 triangles, u32 sky width, u32 sky height, f32 sun direction[3], f32 sun[3], f32 height of the sea, f32 spare; then for each triangle nine f32 (corners) and three f32 (how much light it gives back); then the sky, three f32 a place
// queries: u32 kind, u32 n, then n records of f32
//   kind 0: place[3], normal[3]            -> soft light[3] (irradiance / pi, sun left out), share of the sun that is seen
//   kind 1: place[3]                       -> six colours (+x -x +y -y +z -z), three f32 each, the sun itself left out
//   kind 2: place[3]                       -> a picture all round, 64 x 32, sharp, three f32 a place
//   kind 3: eyes: n places[3]              -> a byte for each of the first triangles, as many as rays says: whether any eye sees it
use std::{env,fs,sync::atomic::{AtomicUsize,Ordering},thread};
type V=[f32;3];
#[inline(always)] fn sub(a:V,b:V)->V{[a[0]-b[0],a[1]-b[1],a[2]-b[2]]}
#[inline(always)] fn add(a:V,b:V)->V{[a[0]+b[0],a[1]+b[1],a[2]+b[2]]}
#[inline(always)] fn mul(a:V,s:f32)->V{[a[0]*s,a[1]*s,a[2]*s]}
#[inline(always)] fn dot(a:V,b:V)->f32{a[0]*b[0]+a[1]*b[1]+a[2]*b[2]}
#[inline(always)] fn cross(a:V,b:V)->V{[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]}
#[inline(always)] fn nrm(a:V)->V{let l=dot(a,a).sqrt().max(1e-20);mul(a,1./l)}
struct Rng(u64);
impl Rng{fn f(&mut self)->f32{self.0^=self.0<<13;self.0^=self.0>>7;self.0^=self.0<<17;((self.0>>40) as f32)/16777216.}}
#[derive(Clone,Copy)] struct Tri{a:V,e1:V,e2:V,n:V,al:V}
#[derive(Clone,Copy)] struct Node{lo:V,hi:V,l:u32,n:u32} // n>0: a leaf with n triangles from l on. else the children are l and l+1
struct Scene{t:Vec<Tri>,id:Vec<u32>,b:Vec<Node>,sky:Vec<V>,w:usize,h:usize,sun:V,se:V,sea:f32}
fn build(t:&[Tri])->(Vec<u32>,Vec<Node>){
  let n=t.len();let bx:Vec<(V,V,V)>=t.iter().map(|q|{let b=add(q.a,q.e1);let c=add(q.a,q.e2);let mut lo=q.a;let mut hi=q.a;for p in[b,c]{for i in 0..3{lo[i]=lo[i].min(p[i]);hi[i]=hi[i].max(p[i]);}}(lo,hi,mul(add(lo,hi),0.5))}).collect();
  let mut id:Vec<u32>=(0..n as u32).collect();let mut nodes=vec![Node{lo:[0.;3],hi:[0.;3],l:0,n:0}];let mut stack=vec![(0usize,0usize,n)];
  while let Some((k,a,b))=stack.pop(){
    let mut lo=[1e30f32;3];let mut hi=[-1e30f32;3];let mut cl=[1e30f32;3];let mut ch=[-1e30f32;3];
    for &i in &id[a..b]{let q=&bx[i as usize];for j in 0..3{lo[j]=lo[j].min(q.0[j]);hi[j]=hi[j].max(q.1[j]);cl[j]=cl[j].min(q.2[j]);ch[j]=ch[j].max(q.2[j]);}}
    nodes[k].lo=lo;nodes[k].hi=hi;let m=b-a;
    if m<=4{nodes[k].l=a as u32;nodes[k].n=m as u32;continue}
    const B:usize=16;let mut best=(1e30f32,0usize,0usize);
    for ax in 0..3{let w=ch[ax]-cl[ax];if w<1e-6{continue}
      let mut c=[0usize;B];let mut bl=[[1e30f32;3];B];let mut bh=[[-1e30f32;3];B];
      for &i in &id[a..b]{let q=&bx[i as usize];let g=(((q.2[ax]-cl[ax])/w*B as f32) as usize).min(B-1);c[g]+=1;for j in 0..3{bl[g][j]=bl[g][j].min(q.0[j]);bh[g][j]=bh[g][j].max(q.1[j]);}}
      let area=|l:&V,h:&V|{let d=sub(*h,*l);if d[0]<0.{0.}else{d[0]*d[1]+d[1]*d[2]+d[2]*d[0]}};
      let mut ra=[0f32;B];let mut l=[1e30f32;3];let mut h=[-1e30f32;3];let mut s=0;for g in(1..B).rev(){s+=c[g];for j in 0..3{l[j]=l[j].min(bl[g][j]);h[j]=h[j].max(bh[g][j]);}ra[g]=area(&l,&h)*s as f32;}
      l=[1e30;3];h=[-1e30;3];s=0;for g in 0..B-1{s+=c[g];for j in 0..3{l[j]=l[j].min(bl[g][j]);h[j]=h[j].max(bh[g][j]);}if s==0||s==m{continue}let v=area(&l,&h)*s as f32+ra[g+1];if v<best.0{best=(v,ax,g)}}}
    let mid;if best.0>=1e30{mid=(a+b)/2}else{let(ax,g)=(best.1,best.2);let w=ch[ax]-cl[ax];let mut i=a;let mut j=b;while i<j{let q=&bx[id[i] as usize];if (((q.2[ax]-cl[ax])/w*B as f32) as usize).min(B-1)<=g{i+=1}else{j-=1;id.swap(i,j)}}mid=if i==a||i==b{(a+b)/2}else{i}}
    let c=nodes.len();nodes.push(nodes[0]);nodes.push(nodes[0]);nodes[k].l=c as u32;nodes[k].n=0;stack.push((c,a,mid));stack.push((c+1,mid,b));}
  (id,nodes)}
impl Scene{
  // the nearest triangle a ray meets: its number and how far
  fn hit(&self,o:V,d:V,far:f32,any:bool)->(u32,f32){let inv=[1./d[0],1./d[1],1./d[2]];let mut best=(u32::MAX,far);let mut st=[0u32;64];let mut sp=1;
    let slab=|n:&Node,t:f32|->f32{let mut a=0f32;let mut b=t;for i in 0..3{let x=(n.lo[i]-o[i])*inv[i];let y=(n.hi[i]-o[i])*inv[i];a=a.max(x.min(y));b=b.min(x.max(y));}if a<=b{a}else{f32::INFINITY}};
    while sp>0{sp-=1;let n=&self.b[st[sp] as usize];if slab(n,best.1)==f32::INFINITY{continue}
      if n.n>0{for k in n.l..n.l+n.n{let i=self.id[k as usize];let q=&self.t[i as usize];let p=cross(d,q.e2);let det=dot(q.e1,p);if det.abs()<1e-12{continue}let f=1./det;let s=sub(o,q.a);let u=dot(s,p)*f;if u< -1e-5||u>1.00001{continue}let r=cross(s,q.e1);let v=dot(d,r)*f;if v< -1e-5||u+v>1.00001{continue}let t=dot(q.e2,r)*f;if t>1e-3&&t<best.1{best=(i,t);if any{return best}}}}
      else{let(a,b)=(n.l,n.l+1);let x=slab(&self.b[a as usize],best.1);let y=slab(&self.b[b as usize],best.1);if x<=y{if y<f32::INFINITY{st[sp]=b;sp+=1}if x<f32::INFINITY{st[sp]=a;sp+=1}}else{if x<f32::INFINITY{st[sp]=a;sp+=1}if y<f32::INFINITY{st[sp]=b;sp+=1}}}}
    best}
  fn sky(&self,d:V)->V{let el=d[2].clamp(-1.,1.).asin();let y=(0.5+0.5*el.signum()*(el.abs()/1.5707964).sqrt())*self.h as f32-0.5;let x=(d[0].atan2(d[1])/6.2831855).rem_euclid(1.)*self.w as f32-0.5;
    let(x0,y0)=(x.floor(),y.floor());let(fx,fy)=(x-x0,y-y0);let g=|i:f32,j:f32|self.sky[(j.clamp(0.,self.h as f32-1.) as usize)*self.w+(i.rem_euclid(self.w as f32) as usize).min(self.w-1)];
    let(a,b,c,e)=(g(x0,y0),g(x0+1.,y0),g(x0,y0+1.),g(x0+1.,y0+1.));let mut o=[0.;3];for i in 0..3{o[i]=(a[i]*(1.-fx)+b[i]*fx)*(1.-fy)+(c[i]*(1.-fx)+e[i]*fx)*fy}o}
  fn seen(&self,p:V,n:V,r:&mut Rng,k:u32)->f32{let s=self.sun;let x=nrm(cross(s,[0.,0.,1.]));let y=cross(x,s);let mut c=0.;for _ in 0..k{let(a,b)=((r.f()-0.5)*0.0095,(r.f()-0.5)*0.0095);let d=nrm(add(s,add(mul(x,a),mul(y,b))));if self.hit(add(p,mul(n,0.03)),d,1e5,true).0==u32::MAX{c+=1.}}c/k as f32}
  // what comes from the direction d, sun not looked at
  fn light(&self,mut o:V,mut d:V,r:&mut Rng,left:u32)->V{let mut thr=[1f32;3];let mut sum=[0f32;3];let mut left=left;
    loop{let(i,t)=self.hit(o,d,1e6,false);let ts=if d[2]< -1e-5&&o[2]>self.sea{(self.sea-o[2])/d[2]}else{f32::INFINITY};
      if ts<t{ // water: what it mirrors, and a little of its own
        let c=-d[2];let f=0.02+0.98*(1.-c).powi(5)*0.55;let m=[d[0],d[1],-d[2]];let s=self.sky([m[0],m[1],m[2].max(0.02)]);let b=[0.010,0.022,0.028];for j in 0..3{sum[j]+=thr[j]*(s[j]*f+b[j])}return sum}
      if i==u32::MAX{let s=self.sky(d);for j in 0..3{sum[j]+=thr[j]*s[j]}return sum}
      let q=&self.t[i as usize];let mut n=q.n;if dot(n,d)>0.{n=mul(n,-1.)}let p=add(o,mul(d,t));for j in 0..3{thr[j]*=q.al[j]}
      let c=dot(n,self.sun);if c>0.{let s=self.seen(p,n,r,1);for j in 0..3{sum[j]+=thr[j]*self.se[j]*c*s/3.1415927}}
      if left==0{return sum}left-=1;o=add(p,mul(n,0.02));d=around(n,r.f(),r.f())}}
}
// a direction about n, by the cosine
fn around(n:V,u:f32,v:f32)->V{let a=if n[2].abs()<0.9{[0.,0.,1.]}else{[1.,0.,0.]};let x=nrm(cross(a,n));let y=cross(n,x);let r=u.sqrt();let f=6.2831855*v;nrm(add(add(mul(x,r*f.cos()),mul(y,r*f.sin())),mul(n,(1.-u).max(0.).sqrt())))}
fn main(){let a:Vec<String>=env::args().collect();let rays:u32=a.get(4).and_then(|x|x.parse().ok()).unwrap_or(128);let bnc:u32=a.get(5).and_then(|x|x.parse().ok()).unwrap_or(2);
  let s=fs::read(&a[1]).unwrap();let u=|i:usize|u32::from_le_bytes(s[i*4..i*4+4].try_into().unwrap());let f=|i:usize|f32::from_le_bytes(s[i*4..i*4+4].try_into().unwrap());
  let(n,w,h)=(u(0) as usize,u(1) as usize,u(2) as usize);let sun=nrm([f(3),f(4),f(5)]);let se=[f(6),f(7),f(8)];let sea=f(9);let v=|i:usize|[f(i),f(i+1),f(i+2)];
  let t:Vec<Tri>=(0..n).map(|i|{let o=11+i*12;let a=v(o);let e1=sub(v(o+3),a);let e2=sub(v(o+6),a);Tri{a,e1,e2,n:nrm(cross(e1,e2)),al:v(o+9)}}).collect();let sky=(0..w*h).map(|i|v(11+n*12+i*3)).collect();
  let(id,b)=build(&t);let sc=Scene{t,id,b,sky,w,h,sun,se,sea};
  let q=fs::read(&a[2]).unwrap();let kind=u32::from_le_bytes(q[0..4].try_into().unwrap());let m=u32::from_le_bytes(q[4..8].try_into().unwrap()) as usize;let g=|i:usize|f32::from_le_bytes(q[8+i*4..12+i*4].try_into().unwrap());
  let cores=std::env::var("THREADS").ok().and_then(|x|x.parse().ok()).unwrap_or_else(||thread::available_parallelism().map(|x|x.get()).unwrap_or(8).saturating_sub(2)).max(1usize);let next=AtomicUsize::new(0);
  if kind==3{let nt=sc.t.len().min(rays as usize);let step=256;let parts:Vec<Vec<(usize,u8)>>=thread::scope(|z|{let hs:Vec<_>=(0..cores).map(|_|z.spawn(||{let mut o=vec![];loop{let i=next.fetch_add(step,Ordering::Relaxed);if i>=nt{break}for k in i..(i+step).min(nt){let q=&sc.t[k];let mut hit=0u8;
        'e:for (a,b) in[(0.33,0.33),(0.05,0.05),(0.9,0.05),(0.05,0.9)]{let p=add(q.a,add(mul(q.e1,a),mul(q.e2,b)));for j in 0..m{let e=[g(j*3),g(j*3+1),g(j*3+2)];let d=sub(p,e);let l=dot(d,d).sqrt();let(x,t)=sc.hit(e,mul(d,1./l),l*1.001,false);if x as usize==k||t>l*0.985-0.5{hit=1;break 'e}}}
        o.push((k,hit))}}o})).collect();hs.into_iter().map(|h|h.join().unwrap()).collect()});let mut out=vec![0u8;nt];for p in parts{for(k,h)in p{out[k]=h}}fs::write(&a[3],out).unwrap();return}
  let(inn,out)=match kind{0=>(6,4),1=>(3,18),_=>(3,64*32*3)};let mut res=vec![0f32;m*out];let step=if kind==2{1}else{64};
  let parts:Vec<Vec<(usize,Vec<f32>)>>=thread::scope(|z|{let hs:Vec<_>=(0..cores).map(|_|z.spawn(||{let mut o=vec![];loop{let i=next.fetch_add(step,Ordering::Relaxed);if i>=m{break}for k in i..(i+step).min(m){let mut r=Rng(0x9E3779B97F4A7C15u64.wrapping_mul(k as u64+1)|1);for _ in 0..4{r.f();}let p=[g(k*inn),g(k*inn+1),g(k*inn+2)];let mut l=vec![0f32;out];
      let soft=|n:V,p:V,r:&mut Rng,c:u32|->V{let g=(c as f32).sqrt().ceil() as u32;let mut s=[0f32;3];for i in 0..g{for j in 0..g{let d=around(n,(i as f32+r.f())/g as f32,(j as f32+r.f())/g as f32);let q=sc.light(p,d,r,bnc);for x in 0..3{s[x]+=q[x].min(20.)}}}mul(s,1./(g*g) as f32)};
      match kind{0=>{let n=nrm([g(k*6+3),g(k*6+4),g(k*6+5)]);let c=soft(n,add(p,mul(n,0.03)),&mut r,rays);l[..3].copy_from_slice(&c);l[3]=if dot(n,sc.sun)>-0.15{sc.seen(add(p,[0.,0.,0.02]),n,&mut r,6)}else{0.}}
        1=>for(j,n)in[[1.,0.,0.],[-1.,0.,0.],[0.,1.,0.],[0.,-1.,0.],[0.,0.,1.],[0.,0.,-1.]].into_iter().enumerate(){let c=soft(n,p,&mut r,rays);l[j*3..j*3+3].copy_from_slice(&c)}
        _=>for y in 0..32{for x in 0..64{let mut s=[0f32;3];let c=(rays/16).max(1);for _ in 0..c{let e=((y as f32+r.f())/32.-0.5)*3.1415927;let a=(x as f32+r.f())/64.*6.2831855;let q=sc.light(p,[a.sin()*e.cos(),a.cos()*e.cos(),e.sin()],&mut r,bnc);for i in 0..3{s[i]+=q[i].min(20.)/c as f32}}let o=(y*64+x)*3;l[o..o+3].copy_from_slice(&s)}}}
      o.push((k,l))}}o})).collect();hs.into_iter().map(|h|h.join().unwrap()).collect()});
  for p in parts{for(k,l)in p{res[k*out..(k+1)*out].copy_from_slice(&l)}}let mut o=Vec::with_capacity(res.len()*4);for x in res{o.extend_from_slice(&x.to_le_bytes())}fs::write(&a[3],o).unwrap()}
