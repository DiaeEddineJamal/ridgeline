// The flags of the gates on the snow course: where two of them stand for every gate of the table (GATES in peak-mount.js, which holds everything else about the course as well), and how the baked ones are put there when it is loaded, so that gates can be moved without baking, as long as there are not more of them
// Gates, a fork with a quick and a high side, and things to dodge: the idea is after Downhill by ethanplusai (github.com/ethanplusai/downhill), MIT. places, numbers and code are ours
const {max,min,round}=Math;
// where the flags stand: two for every gate. [kind, metre, metres to the right, turned]
export const flags=l=>l.filter(q=>!q.mark).flatMap(q=>[-1,1].map(o=>['door'+q.col,q.s,q.u+o*q.w,o]));
// the baked flags are put where the table wants them now. WJ, WB: world.json and world.bin, path: the course
export const furnish=(RUN,WJ,WB,path)=>{const by={};for(const f of flags(RUN.GATES))(by[f[0]]??=[]).push(f);for(const[k,l]of Object.entries(by)){const q=WJ.inst?.[k];if(!q)continue;const F=new Float32Array(WB,q.off,q.n*7),I=new Uint32Array(WB,q.off,q.n*7),at=[];
  l.sort((a,b)=>a[1]-b[1]);if(l.length!==q.n)console.warn('gates: '+l.length+' flags '+k+', baked are '+q.n+' (node build/peak/make.mjs)');for(let i=0;i<q.n;i++){const f=l[min(i,l.length-1)],p=path.at(f[1]);F.set([p.x+Math.cos(p.h)*f[2],p.y-Math.sin(p.h)*f[2],p.z-RUN.drop(f[1])+(RUN.lay?RUN.lay(f[1],f[2]):0)-.02],i*7);I[i*7+4]=(I[i*7+4]&~255|flat(p.h,f[3]))>>>0;at.push(f[1])}
  for(let b=0,i=0;b<q.bins.length;b++){while(i<at.length&&at[i]<b*4)i++;q.bins[b]=b===q.bins.length-1?q.n:i}}};
// which way a flag looks, in 256 parts of a turn: across the course, its cloth to the outside
export const flat=(h,o)=>round(((((-h/(2*Math.PI))+(o<0?.5:0))%1+1)%1)*256)&255;
