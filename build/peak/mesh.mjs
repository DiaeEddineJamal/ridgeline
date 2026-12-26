// As few triangles as a surface needs: right-angled ones, halved again and again where a middle would lie too far off (Evans, Kirkpatrick and Townsend 2001). works on any sheet of points in rows and columns, flat or hanging, so it does the land, the strip and the cliffs alike
import {max,hypot,floor,abs} from './base.mjs';
// n: how many cells a square has (a power of two), nx, ny: how many squares. P: x y z of every point, row by row. tol(k): how far off point k may lie. keep(a,b,c): whether that triangle is wanted
export function sheet({n,nx=1,ny=1,P,tol,keep=()=>true,flip=false}){const wx=n*nx+1,wy=n*ny+1,E=new Float32Array(wx*wy),num=n*n*2-2,par=num-n*n,co=new Uint16Array(num*4);
  for(let i=0;i<num;i++){let id=i+2,ax=0,ay=0,bx=0,by=0,cx=0,cy=0;if(id&1)bx=by=cx=n;else ax=ay=cy=n;while((id>>=1)>1){const mx=(ax+bx)>>1,my=(ay+by)>>1;if(id&1){bx=ax;by=ay;ax=cx;ay=cy}else{ax=bx;ay=by;bx=cx;by=cy}cx=mx;cy=my}co[i*4]=ax;co[i*4+1]=ay;co[i*4+2]=bx;co[i*4+3]=by}
  // all squares at once, finest first: what lies on the rim of two of them is then the same for both
  for(let i=num-1;i>=0;i--){const ax=co[i*4],ay=co[i*4+1],bx=co[i*4+2],by=co[i*4+3],mx=(ax+bx)>>1,my=(ay+by)>>1,cx=mx+my-ay,cy=my+ax-mx,A=ay*wx+ax,B=by*wx+bx,M=my*wx+mx,l=((ay+cy)>>1)*wx+((ax+cx)>>1),r=((by+cy)>>1)*wx+((bx+cx)>>1);
    for(let q=0;q<ny;q++)for(let p=0;p<nx;p++){const o=(q*wx+p)*n,a=(A+o)*3,b=(B+o)*3,m=M+o,k=m*3;let e=hypot((P[a]+P[b])/2-P[k],(P[a+1]+P[b+1])/2-P[k+1],(P[a+2]+P[b+2])/2-P[k+2])/tol(m);if(i<par)e=max(e,E[l+o],E[r+o]);if(e>E[m])E[m]=e}}
  const id=new Int32Array(wx*wy).fill(-1),at=[],I=[],put=k=>{if(id[k]<0){id[k]=at.length;at.push(k)}return id[k]};
  const go=(ax,ay,bx,by,cx,cy)=>{const mx=(ax+bx)>>1,my=(ay+by)>>1;if(abs(ax-cx)+abs(ay-cy)>1&&E[my*wx+mx]>1){go(cx,cy,ax,ay,mx,my);go(bx,by,cx,cy,mx,my)}else{const a=ay*wx+ax,b=by*wx+bx,c=cy*wx+cx;if(keep(a,b,c))flip?I.push(put(a),put(c),put(b)):I.push(put(a),put(b),put(c))}};
  for(let q=0;q<ny;q++)for(let p=0;p<nx;p++){const x=p*n,y=q*n;go(x,y,x+n,y+n,x+n,y);go(x+n,y+n,x,y,x,y+n)}
  return{at:new Uint32Array(at),I:new Uint32Array(I)}}
// normals from the full sheet, not from the few triangles that are left: what was taken away then still shows in the light
// what lies more than JUMP higher or lower right beside it is another ground, over or under an edge, and says nothing of which way this one faces
const JUMP=4;
export function facing(P,w,k,e=1){const x=k%w,y=floor(k/w),h=P.length/3/w,z=P[k*3+2],or=i=>abs(P[i*3+2]-z)>JUMP?k:i;let a=or(y*w+max(0,x-e)),b=or(y*w+Math.min(w-1,x+e)),c=or(max(0,y-e)*w+x),d=or(Math.min(h-1,y+e)*w+x);if(a===b)a=b=k;if(c===d)c=d=k;if(a===b||c===d)return[0,0,1];const u=[P[b*3]-P[a*3],P[b*3+1]-P[a*3+1],P[b*3+2]-P[a*3+2]],v=[P[d*3]-P[c*3],P[d*3+1]-P[c*3+1],P[d*3+2]-P[c*3+2]],n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=hypot(...n)||1;return[n[0]/l,n[1]/l,n[2]/l]}
