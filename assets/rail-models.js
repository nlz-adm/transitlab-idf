// Silhouettes originales. Une famille représentative par ligne, sans numéro de parc.
const fleets={
  METRO:{1:'MP 05',2:'MF 01',3:'MF 67','3BIS':'MF 67',4:'MP 14',5:'MF 01',6:'MP 89',7:'MF 77','7BIS':'MF 19',8:'MF 77',9:'MF 01',10:'MF 19',11:'MP 14',12:'MF 67',13:'MF 77',14:'MP 14'},
  RER:{A:'MI 09',B:'MI 79',C:'Z 2N',D:'RER NG',E:'RER NG'},
  TRAIN:{H:'Francilien',J:'Francilien',K:'Francilien',L:'Francilien',N:'Regio 2N',P:'Francilien',R:'Regio 2N',U:'Z 8800',V:'Z 2N'},
  TRAM:{1:'TW20',2:'Citadis 302','3A':'Citadis 402','3B':'Citadis 402',4:'Dualis',5:'Translohr STE3',6:'Translohr STE6',7:'Citadis 302',8:'Citadis 302',9:'Citadis 405',10:'Citadis 405',11:'Dualis',12:'Dualis',13:'Dualis',14:'Dualis'},
  ORLYVAL:{'':'VAL 206'},CDGVAL:{'':'VAL 208'},FUNICULAIRE:{MONTMART:'Funiculaire'},CABLE:{1:'Cabine C1'}
};
export function fleet(line){
  const [mode,n='']=line.split(' ');
  const name=fleets[mode]?.[n] || 'TER régional';
  const double=/MI 09|Z 2N|Z 8800|RER NG|Regio/.test(name);
  const old=/MF 6|MF 7|MI 79|Z |VAL/.test(name);
  const tram=mode==='TRAM',cabin=mode==='CABLE',single=mode==='FUNICULAIRE'||cabin;
  const cars=single?1:tram?(/402|405|STE6/.test(name)?5:3):/VAL|BIS/.test(line)?2:3;
  const accent=/MF 67|MP 89|MF 01|MP 05|MF 77/.test(name)?'#00ab9b':
    /Z 2N|MI 79|Z 8800/.test(name)?'#2a4fa3':/MI 09/.test(name)?'#e3384b':'#63bbee';
  const length=single?4.4:tram?3.5:mode==='METRO'?5.4:6.3;
  return {name,cars,accent,length,double,old,tram,cabin,height:cabin?2.45:double?2.05:tram?1.38:1.55};
}

// Projection orthographique de volumes articulés, X longitudinal, Y transversal, Z vertical.
export function paint(ctx,model,color,x,y,width,heading,tilt=.68,joints=null){
  const {cars,accent,length:l,height:h,double,old,tram,cabin}=model;
  const up=Math.sqrt(1-tilt*tilt),w=cabin?1.12:.84;
  let c=Math.cos(heading),s=Math.sin(heading),side=c>=0?1:-1,end=s>=0?1:-1;
  let ox=0,oy=0,origin=0,stretch=1;
  const scale=width/Math.max(7,cars*l);
  ctx.save();ctx.translate(x,y+h*up*scale*.43);ctx.scale(scale,scale);
  const weight=width<140?1.32:1;
  const point=([x,b,z])=>{
    const a=(x-origin)*stretch;
    return [ox+a*c-b*weight*s,oy+(a*s+b*weight*c)*tilt-z*weight*up];
  };
  function face(fill,pts,stroke){
    ctx.beginPath();
    for(const p of pts)ctx.lineTo(...point(p));
    ctx.closePath();ctx.fillStyle=fill;ctx.fill();
    if(stroke){ctx.lineJoin='round';ctx.lineWidth=.065;ctx.strokeStyle=stroke;ctx.stroke()}
  }
  function top(a,b,r,z,col,edge){
    face(col,[[a,-r,z],[b,-r,z],[b,r,z],[a,r,z]],edge);
  }
  function panel(a,b,r,z,v,col,edge){
    const t=side*r;
    face(col,[[a,t,z],[b,t,z],[b,t,v],[a,t,v]],edge);
  }
  const dark='#142d43',glass='#163b54';
  if(!joints)top(-cars*l/2,cars*l/2,w*1.14,-.12,'#10294152');
  const order=Array.from({length:cars},(_,i)=>i);
  if(joints)order.sort((a,b)=>joints[a].y+joints[a+1].y-joints[b].y-joints[b+1].y);
  else if(end<0)order.reverse();
  for(const i of order){
    if(joints){
      const p=joints[i],q=joints[i+1],dx=q.x-p.x,dy=(q.y-p.y)/tilt;
      const len=Math.max(.001,Math.hypot(dx,dy));
      c=dx/len;s=dy/len;side=c>=0?1:-1;end=s>=0?1:-1;
      ox=p.x/scale;oy=p.y/scale;origin=(i-cars/2)*l;stretch=len/(l*scale);
      top(origin,origin+l,w*1.14,-.12,'#10294152');
    }
    const a=(i-cars/2)*l+.085,b=a+l-.17,front=end>0?b:a;
    const nose=old?.07:tram?.46:.28;
    const left=i===0?a+nose:a,right=i===cars-1?b-nose:b;
    const cab=end>0?right:left;
    panel(a+.12,b-.12,w-.08,0,.4,dark);
    if(i>0)panel(a-.17,a,w-.13,.28,h-.07,dark);
    face('#f4f8fa',[[a,side*w,.23],[b,side*w,.23],[right,side*w,h],[left,side*w,h]],dark);
    const mid=(left+right)/2;
    panel(left,right,w,.25,.48,accent);
    panel(left,right,w,h-.2,h-.05,color);
    for(const z of double?[.58,1.25]:[.59]){
      const count=tram?3:5;
      for(let j=0;j<count;j++){
        const d=(right-left-.22)/count,t=left+.11+j*d;
        panel(t,t+d-.065,w,z,z+(double?.46:h-.89),glass);
        panel(t,t+d-.065,w,z+.05,z+.12,'#416984');
      }
    }
    for(const d of tram?[mid]:[left+.66,right-.66]){
      panel(d-.26,d+.26,w,.29,h-.23,old?'#c3d7df':accent);
      panel(d-.18,d+.18,w,h-.84,h-.33,dark);
      panel(d-.02,d+.02,w,.29,h-.23,'#edfaff');
    }
    function wind(r,z,v,fill,edge){
      const X=t=>front+(cab-front)*(t-.23)/(h-.23);
      face(fill,[[X(z),-r,z],[X(z),r,z],[X(v),r,v],[X(v),-r,v]],edge);
    }
    if(i===(end>0?cars-1:0)){
    wind(w,.23,h,accent,dark);
    wind(w-.06,.58,h-.08,'#0c2438');
    wind(w-.15,.83,h-.22,'#315777');
    wind(.33,h-.25,h-.15,'#ffb835');
    for(const d of [-.57,.57]){
      const X=front+(cab-front)*.13;
      face(end>0?'#ffffdd':'#ff465b',[[X,d-.14,.37],[X,d+.14,.37],[X,d+.14,.56],[X,d-.14,.56]]);
    }
    }else wind(w-.04,.24,h-.01,'#233a4b',dark);
    top(left,right,w,h,old?'#e1e6e9':'#f7fafb',dark);
    top(left+.21,right-.21,.64,h+.025,'#c7d8e2');
    top(mid-.56,mid+.56,.51,h+.08,'#8da7b7');
    top(mid-.41,mid+.41,.39,h+.1,'#e1edf3');
    if(i===cars-1)top(right-.46,right,.8,h+.035,color);
    if((tram||cabin||double) && i===Math.floor(cars/2)){
      ctx.beginPath();
      for(const p of [[mid-.45,0,h+.1],[mid+.35,0,h+.48],[mid-.13,0,h+.86]])ctx.lineTo(...point(p));
      ctx.lineWidth=.08;ctx.strokeStyle=dark;ctx.stroke();
      top(mid-.18,mid-.08,.5,h+.86,dark);
    }
  }
  ctx.restore();
}
