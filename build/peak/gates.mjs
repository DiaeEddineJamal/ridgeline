// The gates of the snow course, all of timber under snow: posts of three trunks, a beam with braces, a roof of boards, and a banner with letters made of strips. Ten numbers a corner as things.mjs writes them.
import {Piece} from './things.mjs';
const {sin,cos,PI,hypot,max,min}=Math,WOOD=[.135,.074,.036],PALE=[.27,.17,.10],DARK=[.030,.026,.026],RED=[.72,.055,.014],ORANGE=[.86,.135,.018],CREAM=[.76,.73,.66];
// letters as strokes on a field four wide and six high
const LETTER={R:[[0,0,0,6],[0,6,3,6],[3,6,4,5.2],[4,5.2,4,3.9],[4,3.9,3,3.1],[3,3.1,0,3.1],[2,3.1,4,0]],I:[[2,0,2,6]],D:[[0,0,0,6],[0,6,2.6,6],[2.6,6,4,4.6],[4,4.6,4,1.4],[4,1.4,2.6,0],[2.6,0,0,0]],G:[[4,5,3,6],[3,6,1,6],[1,6,0,5],[0,5,0,1],[0,1,1,0],[1,0,3,0],[3,0,4,1],[4,1,4,2.8],[4,2.8,2.3,2.8]],E:[[0,0,0,6],[0,6,3.8,6],[0,3.1,3.1,3.1],[0,0,3.8,0]],L:[[0,0,0,6],[0,0,3.7,0]],N:[[0,0,0,6],[0,6,4,0],[4,0,4,6]],S:[[4,5,3,6],[3,6,1,6],[1,6,0,5],[0,5,0,4],[0,4,1,3.2],[1,3.2,3,2.8],[3,2.8,4,2],[4,2,4,1],[4,1,3,0],[3,0,1,0],[1,0,0,1]],T:[[2,0,2,6],[0,6,4,6]],A:[[0,0,2,6],[2,6,4,0],[.7,2,3.3,2]],F:[[0,0,0,6],[0,6,3.8,6],[0,3.1,3.1,3.1]]};
const write=(s,t,x0,y,z0,h,col,back)=>{const k=h/6,w=t.length*5.6*k-1.6*k;[...t].forEach((c,i)=>{for(const[a,b,p,q]of LETTER[c]||[]){const X=v=>(back?1:-1)*-(x0-w/2+(i*5.6+v)*k),d=hypot(p-a,q-b)||1,e=.36,A=[X(a-(p-a)/d*e*.6),y,z0+(b-(q-b)/d*e*.6)*k],B=[X(p+(p-a)/d*e*.6),y,z0+(q+(q-b)/d*e*.6)*k];s.beam(A,B,.80*k,.012,col,[0,1,0].map((_,j)=>j===1?0:j===2?0:0).some(v=>v)?[0,0,1]:[0,1,0])}})};
// w: half the way through, hi: free height under the beam. air: two sails beside it instead of a banner. up: how much stronger everything is
export const portal=(w,hi,text='',air=false,up=.72)=>{const s=new Piece(),r=.17*up/.72,X=w+.55*up/.72;
  for(const o of[-1,1]){for(const[a,b]of[[0,-.42],[0,.42],[o*.62,0]]){const k=up/.72,q=[-1.4,.3,hi*.5,hi+.55*k].map((z,i)=>[o*X+a*k*(1-z/(hi+1)*.45)+.03*sin(i*3+a),b*k*(1-max(0,z)/(hi+1)*.35),z]);s.tube(q,[r*1.15,r*1.1,r,r*.92],9,i=>i<1?DARK:WOOD)}
    for(const z of[1.1,hi*.62])for(const[a,b]of[[[0,-.42],[0,.42]],[[0,.42],[o*.62,0]],[[o*.62,0],[0,-.42]]]){const k=up/.72,f=1-z/(hi+1)*.4;s.beam([o*X+a[0]*k*f,a[1]*k*f,z],[o*X+b[0]*k*f,b[1]*k*f,z],.10*k,.14*k,PALE)}
    s.heap(o*(X+.15),0,1.25*up/.72,.42,o+3,12);
    // braces from the post to the beam
    s.beam([o*(X-.05),0,hi-1.35*up/.72],[o*(X-1.45*up/.72),0,hi+.12],.16*up/.72,.18*up/.72,WOOD)}
  const k=up/.72,B=X+.95*k;for(const y of[-.34,.34])s.beam([-B,y*k,hi+.20*k],[B,y*k,hi+.20*k],.20*k,.34*k,WOOD);const n=max(4,Math.round(B/1.1));for(let i=0;i<=n;i++){const x=-B*.96+B*1.92*i/n;s.beam([x,-.62*k,hi+.44*k],[x,.62*k,hi+.44*k],.11*k,.13*k,PALE)}
  // upright boards between beam and roof, and the roof: two slopes with the snow of the winter
  const z0=hi+.50*k,z1=hi+(text?1.45:.85)*k;for(const x of[-B*.93,B*.93])for(const y of[-.3,.3])s.beam([x,y*k,z0],[x,y*k,z1],.16*k,.16*k,WOOD);for(let i=1;i<4;i++)s.beam([-B*.93+B*1.86*i/4,0,z0],[-B*.93+B*1.86*i/4,0,z1],.13*k,.13*k,WOOD);
  for(const o of[-1,1])for(let j=0;j<4;j++){const y=o*(.10+j*.30)*k,z=z1+.40*k-Math.abs(y)*.42;s.beam([-B-.35*k,y,z],[B+.35*k,y,z],.05*k,.33*k,j%2?PALE:WOOD,[0,-o*.42,1])}
  s.loaf([-B-.25*k,0,z1+.30*k],[B+.25*k,0,z1+.30*k],2.35*k,.46*k,max(6,Math.round(B)),7,9);
  if(text){const h=.62*k,W=min(B*1.72,text.length*5.6*h/6+1.2*k),zb=z0+.02*k;for(const y of[-.40,.40]){s.beam([-W/2,y*k,zb+.45*k],[W/2,y*k,zb+.45*k],.035,.90*k,text==='START'?RED:ORANGE);for(const z of[zb+.03*k,zb+.87*k])s.beam([-W/2,y*k*1.06,z],[W/2,y*k*1.06,z],.05,.05*k,CREAM);write(s,text,0,y*k+(y<0?-.032:.032),zb+.14*k,h,CREAM,y>0)}}
  if(air)for(const o of[-1,1]){s.tube([[o*(X+1.5),0,-.6],[o*(X+1.5),0,5.4],[o*(X+1.4),0,6.6]],[.06,.045,.03],6,()=>CREAM);s.cloth([o*(X+1.46),0,6.4],[o*1.15,0,-.30],3.9,3,6,5)}
  return s.done};
// the sign where the way parts: two boards on posts, an arrow and a word on each. left the big jump, right the quick line
export const fork=()=>{const s=new Piece(),BLUE=[.012,.075,.42];for(const x of[-4.1,-.35,.35,4.1])s.tube([[x,.1,-.8],[x,.1,2],[x,.1,4.75]],[.13,.12,.10],8,k=>k<1?DARK:WOOD);for(const x of[-2.2,2.2])s.heap(x*1.8,.1,.7,.2,x,9);s.heap(0,.1,.8,.25,4,10);
  for(const[o,col,t]of[[-1,BLUE,'AIR'],[1,[.93,.27,.018],'FAST']]){const m=o*2.25;s.beam([m-1.95,0,3.75],[m+1.95,0,3.75],.05,1.55,col);for(const z of[2.98,4.52])s.beam([m-2,-.02,z],[m+2,-.02,z],.07,.07,CREAM);write(s,t,m-o*.62,-.04,3.36,.80,CREAM,false);
    // the arrow, to the outside
    const a=m+o*1.15,b=m+o*1.78;s.beam([a-o*.05,-.045,3.75],[b,-.045,3.75],.02,.13,CREAM);for(const q of[-1,1])s.beam([b+o*.03,-.045,3.75],[b-o*.33,-.045,3.75+q*.34],.02,.13,CREAM);s.loaf([m-1.95,0,4.55],[m+1.95,0,4.55],.36,.17,7,m)}
  return s.done};
// what hangs between the two pillars of the second gate in the air: pennants on the lower of the two ropes. its middle is the line of the path
export const pennants=({w,hi})=>{const s=new Piece(),L=w+2.2,r=90,sag=(2*L)**2/(8*r),y=x=>hi+3.2-4*sag*(.25-(x/2/L)**2);let k=0;for(let x=-L+1.2;x<L-1.4;x+=1.32,k++){const a=[x,0,y(x)],b=[x+.95,0,y(x+.95)];s.cloth(a,[b[0]-a[0],0,b[2]-a[2]],1.25,[3,2,0][k%3],2,3,true)}return s.done};
