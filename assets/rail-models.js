// Silhouettes originales. Une famille représentative par ligne, sans numéro de parc.
const fleets={
  METRO:{1:'MP 05',2:'MF 01',3:'MF 67','3BIS':'MF 67',4:'MP 14',5:'MF 01',6:'MP 89',7:'MF 77','7BIS':'MF 19',8:'MF 77',9:'MF 01',10:'MF 19',11:'MP 14',12:'MF 67',13:'MF 77',14:'MP 14'},
  RER:{A:'MI 09',B:'MI 79',C:'Z 2N',D:'RER NG',E:'RER NG'},
  TRAIN:{H:'Francilien',J:'Francilien',K:'Francilien',L:'Francilien',N:'Regio 2N',P:'Francilien',R:'Regio 2N',U:'Z 8800',V:'Z 2N'},
  TRAM:{1:'TW20',2:'Citadis 302','3A':'Citadis 402','3B':'Citadis 402',4:'Dualis',5:'Translohr STE3',6:'Translohr STE6',7:'Citadis 302',8:'Citadis 302',9:'Citadis 405',10:'Citadis 405',11:'Dualis',12:'Dualis',13:'Dualis',14:'Dualis'},
  ORLYVAL:{'':'VAL 206'},CDGVAL:{'':'VAL 208'},FUNICULAIRE:{MONTMART:'Funiculaire'},CABLE:{1:'Cabine C1'}
};
// Longueurs relatives de dessin en mètres. Les deux cabines des STE
// sont articulées séparément des modules voyageurs.
const modules={
  TW20:[7.6,6.6,4.6,6.6,7.6],
  'Citadis 302':[7.4,6.4,4.4,6.4,7.4],
  'Citadis 402':[7.8,6.7,4.1,6.8,4.1,6.7,7.8],
  'Citadis 405':[8,6.8,4.3,6.8,4.3,6.8,8],
  Dualis:[11.5,9.5,9.5,11.5],
  'Translohr STE3':[2.7,6.6,6.4,6.6,2.7],
  'Translohr STE6':[2.7,6.8,6.8,6.7,6.7,6.8,6.8,2.7]
};
export function fleet(line){
  const [mode,n='']=line.split(' '),name=fleets[mode]?.[n]||'TER régional';
  const tram=mode==='TRAM',metro=mode==='METRO',cabin=mode==='CABLE',single=mode==='FUNICULAIRE'||cabin;
  const dual=name==='Dualis',tyres=name.startsWith('Translohr'),x05=name==='Citadis 405'||name==='TW20';
  const old=/MF 6|MF 7|MI 79|Z |VAL/.test(name);
  const mint=/MF 67|MP 89|MF 01|MP 05|MF 77|Citadis [34]02/.test(name);
  const blue=/Z 2N|MI 79|Z 8800/.test(name);
  const accent=mint?'#00a693':blue?'#245196':name==='MI 09'?'#d93545':tyres?'#778ea2':'#70c8f4';
  const units=tram&&['2','12'].includes(n)?2:1;
  let unit;
  if(tram)unit=modules[name];
  else if(single)unit=[cabin?3:6];
  else if(metro)unit=Array(({1:6,'3BIS':3,4:6,'7BIS':4,14:8})[n]||5).fill(15);
  else if(name==='RER NG')unit=[20,...Array(n==='D'?5:4).fill(18),20];
  else if(name==='Regio 2N')unit=[14,16,11,16,11,16,11,15];
  else if(name==='Francilien')unit=[16,...Array(['J','L'].includes(n)?5:6).fill(13.2),16];
  else if(name.startsWith('VAL'))unit=[13,13];
  else unit=Array(name==='MI 09'?5:4).fill(name==='MI 79'?20:22);
  const lengths=Array.from({length:units},()=>unit).flat();
  const levels=lengths.map((_,i)=>name==='RER NG'?i>0&&i<unit.length-1:
    name==='Regio 2N'?[1,3,5,7].includes(i):/MI 09|Z 2N|Z 8800/.test(name));
  const width=tyres?2.2:dual?2.65:tram||metro?2.4:single?2.7:3;
  const height=cabin?2.55:levels.some(Boolean)?4.32:tram?3.22:metro?3.45:3.85;
  return {line,name,tram,metro,dual,tyres,cabin,x05,mint,blue,old,accent,units,lengths,levels,
    cars:lengths.length,perUnit:unit.length,total:lengths.reduce((x,y)=>x+y),width,height};
}

// Projection orthographique. Sur la carte, chaque caisse se place entre
// ses propres pivots. En gros plan, le cadrage reste centré sur la cabine.
export function paint(ctx,model,color,x,y,width,heading,tilt=.68,joints=null,close=false){
  const {name,cars,accent,height:h,tram,metro,dual,tyres,cabin,x05,old,blue,mint,total,lengths,perUnit}=model;
  const up=Math.sqrt(1-tilt*tilt),w=model.width/2,scale=width/total;
  const weight=joints?Math.max(1,Math.min(9,8/(scale*model.width))):1;
  const detail=!joints,full=detail&&scale>5;
  let c=Math.cos(heading),s=Math.sin(heading),side=c>=0?1:-1,end=s>=0?1:-1;
  let ox=0,oy=0,stretch=1;
  const center=close?total/2-Math.min(lengths.at(-1)*.52,4.4):0;
  ctx.save();ctx.translate(x,y+h*weight*up*scale*.43);ctx.scale(scale,scale);
  ctx.lineJoin='round';ctx.lineCap='round';
  function path(pts){
    ctx.beginPath();
    for(const [a,b,z] of pts){
      const u=a*stretch,v=b*weight;
      ctx.lineTo(ox+u*c-v*s,oy+(u*s+v*c)*tilt-z*weight*up);
    }
  }
  function face(fill,pts,edge){
    path(pts);ctx.closePath();ctx.fillStyle=fill;ctx.fill();
    if(edge){ctx.lineWidth=.035;ctx.strokeStyle=edge;ctx.stroke()}
  }
  function line(col,r,pts){path(pts);ctx.lineWidth=r;ctx.strokeStyle=col;ctx.stroke()}
  function top(a,b,r,z,col,edge){
    face(col,[[a,-r,z],[b,-r,z],[b,r,z],[a,r,z]],edge);
  }
  function panel(a,b,r,z,v,col,edge){
    const t=side*r;
    face(col,[[a,t,z],[b,t,z],[b,t,v],[a,t,v]],edge);
  }
  const dark='#142537',glass='#152c40',metal='#9aafbf',body=mint?'#f0f3f1':tyres?'#d3dee6':'#eef4f7';
  const base=-total/2-center;
  if(!joints){
    if(full&&!cabin){
      const a=base-4,b=base+total+4;
      for(let t=a;t<b;t+=.67)top(t,t+.21,1.22,-.13,'#6d879729');
      for(const r of tyres?[0]:[-.72,.72]){
        line('#687c8b',.11,[[a,r,-.02],[b,r,-.02]]);
        line('#e1e9ee',.045,[[a,r,.03],[b,r,.03]]);
      }
    }
    top(base,base+total,w*1.12,-.06,'#122a4140');
    top(base+.2,base+total-.2,w*.87,-.04,'#14283d52');
  }
  let offset=base;
  const order=lengths.map((l,i)=>{const a=offset;offset+=l;return {i,a,l}});
  if(joints)order.sort(({i:a},{i:b})=>joints[a].y+joints[a+1].y-joints[b].y-joints[b+1].y);
  else if(end<0)order.reverse();
  for(const {i,a:start,l} of order){
    if(joints){
      const p=joints[i],q=joints[i+1],dx=q.x-p.x,dy=(q.y-p.y)/tilt;
      const len=Math.max(.001,Math.hypot(dx,dy));
      c=dx/len;s=dy/len;side=c>=0?1:-1;end=s>=0?1:-1;
      ox=p.x/scale;oy=p.y/scale;stretch=len/(l*scale);
      top(0,l,w*1.13,-.12,'#10294152');
    }else{
      ox=start*c;oy=start*s*tilt;
    }
    const j=i%perUnit,first=j===0,last=j===perUnit-1,two=model.levels[i];
    const nose=old?.45:tyres?1.12:x05?1.62:dual?1.75:tram?1.32:metro?1.06:1.98;
    const a=first?.2:.115,b=l-(last?.2:.115),left=a+(first?nose:0),right=b-(last?nose:0);
    const mid=(left+right)/2,skirt=tram?.23:.49;
    const belt=tram?1.02:metro?1.28:1.48;
    const trim=mint||blue?accent:tyres?'#283f50':'#6dc5ef';
    const split=tram&&!dual&&!tyres;
    // Châssis, essieux et bourrelets d'intercirculation.
    panel(a+(first?nose*.22:0),b-(last?nose*.22:0),w*.62,.14,.83,dark);
    if(model.units>1&&(i===perUnit-1||i===perUnit)){
      const link=i===perUnit-1?l:0;
      panel(link-.6,link+.6,w*.34,.43,.69,dark);
    }
    if(full&&!cabin&&(!split||j%2===0)){
      for(const wheel of l<6?[l/2]:[l*.21,l*.79]){
        for(const t of [-.65,.65]){
          for(const [radius,col] of [[.41,'#0b1722'],[.29,'#536374'],[.13,'#99a8af']]){
            face(col,Array.from({length:14},(_,k)=>{
              const f=k*Math.PI/7;
              return [wheel+t+radius*Math.cos(f),w*.79*side,.41+radius*Math.sin(f)];
            }));
          }
        }
      }
    }
    if(!first){
      panel(-.27,.25,w*.91,.42,h-.2,'#263949');
      top(-.27,.25,w*.91,h-.2,'#394d61');
      if(detail)for(let k=-.11;k<=.11;k+=.065)panel(k,k+.025,w*.93,.48,h-.21,'#78909d');
    }
    if(end>0?!last:!first){
      const t=end>0?b:a;
      face('#425568',[[t,-w,skirt],[t,w,skirt],[t,w,h-.14],[t,-w,h-.14]]);
    }
    panel(left,right,w,skirt,h-.13,body,'#627a8a');
    panel(left,right,w,skirt,skirt+.21,blue?'#354e75':mint?'#98acb9':trim);
    panel(left,right,w,h-.41,h-.13,trim);
    panel(left,right,w,belt-.19,belt,mint||blue?accent:'#344f64');
    if(!old)panel(left,right,w,belt,h-.47,glass);
    if(detail){
      const cabOnly=tyres&&(first||last);
      const doorCount=cabOnly?0:tyres?1:split?(first||last?1:j%2?2:0):
        metro?(name==='MF 67'?4:3):dual?1:/MI 09|MI 79/.test(name)?3:name==='Francilien'?1:2;
      const from=left+(first&&!cabOnly?(tram?.83:1.35):.14);
      const to=right-(last&&!cabOnly?(tram?.83:1.35):.14);
      const narrow=split&&!x05&&(first||last);
      const doorWidth=Math.min(narrow?.84:tram?1.30:1.66,(to-from)/Math.max(1,doorCount)*.55);
      const doors=Array.from({length:doorCount},(_,k)=>{
        const fraction=doorCount===1?.5:doorCount===2?(k?.81:.19):(k+.5)/doorCount;
        return from+(to-from)*fraction;
      });
      function windows(lo,hi,z,v){
        const n=Math.max(1,Math.round((hi-lo)/(tram?1.75:1.5)));
        for(let k=0;k<n;k++){
          const x=lo+(hi-lo)*k/n+.07,y=x+(hi-lo)/n-.14;
          if(y<=x)continue;
          panel(x,y,w,z,v,glass);
          panel(x+.025,y-.025,w,z+.045,v-.04,'#27465e');
          if(full){
            const r=(y-x)*.28,t=side*w;
            face('#a0d7ed38',[[x,t,z+.08],[x+r,t,z+.08],[y,t,v-.06],[y-r,t,v-.06]]);
            panel(x,y,w,v-.13,v-.08,'#779bb1');
            panel(x,y,w,z,z+.09,'#102438');
          }
        }
      }
      let lastX=from;
      for(const d of [...doors,null]){
        const rightX=d===null?to:d-doorWidth/2;
        if(two){
          panel(lastX,rightX,w,skirt,h-.42,body);
          windows(lastX,rightX,.78,1.78);windows(lastX,rightX,2.52,3.55);
          panel(lastX,rightX,w,1.94,2.25,accent);
        }else windows(lastX,rightX,belt+.08,h-.55);
        if(d===null)break;
        const u=d-doorWidth/2,v=d+doorWidth/2;
        panel(u,v,w,skirt+.08,h-.39,mint?'#dde6e8':accent,dark);
        if(narrow)panel(u+.08,v-.08,w,belt+.04,h-.59,glass);
        else{
          for(const k of [u,d])panel(k+.09,k+doorWidth/2-.09,w,belt+.04,h-.59,glass);
          panel(d-.022,d+.022,w,skirt+.1,h-.39,dark);
        }
        if(x05)for(const edge of [u,v])panel(edge-.027,edge+.027,w,skirt+.12,h-.41,'#c7ffff');
        if(full){
          panel(v-.085,v-.025,w,belt-.25,belt-.12,'#ffd43d');
          panel(u+.04,v-.04,w,skirt+.09,skirt+.15,'#ffd965');
        }
        lastX=v;
      }
    }else panel(left,right,w,belt,h-.48,glass);
    // Les sections du nez varient en profondeur et en largeur à chaque
    // hauteur. Le vitrage suit le galbe jusque sur les flancs.
    function cab(dir){
      const root=dir===1?right:left;
      const front=dir===end;
      const slope=old?.1:tyres?.62:dual?.59:name==='TW20'?.46:x05?.29:metro?.28:.4;
      function at(r,z){
        const inset=z<.3?(.3-z)*.61:(z-.3)*slope;
        const arc=old?.08:tyres?.42:x05?.31:dual?.16:.24;
        const dx=1-inset-Math.abs(r)**3*arc;
        return [root+dir*nose*dx,r*w*(.99-(old?.015:.095)*dx),skirt+(h-skirt)*z];
      }
      function band(col,r,t,z,v){
        if(!front)return;
        const parts=full?10:detail?5:2,steps=Array.from({length:parts+1},(_,k)=>r+(t-r)*k/parts);
        face(col,[...steps.map(k=>at(k,z)),...steps.reverse().map(k=>at(k,v))]);
      }
      function wrap(z,v,col){
        const p=at(side,z),q=at(side,v);
        face(col,[[root,w*side,p[2]],p,q,[root,w*side,q[2]]]);
        band(col,-1,1,z,v);
      }
      const mask=old?accent:dark;
      wrap(0,.13,'#324b61');wrap(.13,.31,trim);wrap(.31,.89,mask);wrap(.89,.96,trim);
      const rim=Array.from({length:9},(_,k)=>at(k/4-1,.96));
      face('#c5d4dd',[[root,-w,h],...rim,[root,w,h]]);
      if(!front)return;
      if(name==='RER NG'||dual||tyres){
        band(dark,-.96,.96,.20,.38);
        band(trim,-.45,.45,.18,.23);
      }
      band('#0c1a28',-.97,.97,.34,.88);
      band('#25445b',-.9,.9,.42,.80);
      if(detail){
        face('#74b6d84a',[at(-.84,.77),at(.68,.77),at(-.28,.43),at(-.89,.43)]);
        if(old||name==='MP 89'||name==='MP 05')band('#0a1926',-.045,.045,.41,.81);
        band('#0e1e2d',-.58,.58,.795,.897);
        band(dir===1?'#ffc459':'#762f3d',-.34,.34,.82,.862);
        if(full)line(dark,.04,[at(-.4,.4),at(.14,.55),at(.38,.67)]);
      }
      for(const d of [-1,1]){
        const light=dir===1?'#ffffdd':'#ff3744';
        if(tyres||dual){
          for(const r of [.62,.81])band(light,d*(r-.06),d*(r+.06),.238,.289);
        }else if(name==='RER NG'){
          line(light,.09,[[.43,.30],[.79,.27],[.92,.39],[.93,.75]].map(([r,z])=>at(d*r,z)));
        }else if(x05||name==='MF 19'||name==='MP 14'){
          line(light,detail?.076:.21,[at(d*.55,.26),at(d*.86,.31),at(d*.945,.57)]);
          if(full)line('#e8fcff',.047,[at(d*.94,.58),at(d*.85,.83)]);
        }else{
          band('#183040',d*.48,d*.93,.165,.33);
          band(light,d*.55,d*.85,.212,.29);
        }
      }
      band('#091a28',-.26,.26,.02,.155);
      if(detail)band('#748a99',-.13,.13,.04,.11);
    }
    if(first)cab(-1);
    if(last)cab(1);
    // Toit à bords chanfreinés, groupes de ventilation et captage aérien.
    face(metal,[[left,side*w,h-.13],[right,side*w,h-.13],[right,side*w*.88,h],[left,side*w*.88,h]]);
    top(left,right,w*.88,h,'#cad7df','#708597');
    if(detail){
      top(left+.09,right-.09,w*.72,h+.015,'#aac0cd');
      const span=(right-left)*.29;
      top(mid-span,mid+span,w*.63,h+.08,'#758b9d');
      top(mid-span+.07,mid+span-.07,w*.6,h+.13,'#e1e8eb');
      if(full)for(let k=-.65;k<=.65;k+=.12)top(mid+span*k,mid+span*k+.045,w*.43,h+.15,'#778ea2');
      if(first)top(left,left+.24,w*.83,h+.035,color);
      if(last)top(right-.24,right,w*.83,h+.035,color);
    }
    if(cabin){
      line(dark,.14,[[mid,0,h],[mid,0,h+1.25],[mid+.66,0,h+1.25]]);
    }else if((tram||/^(RER|TRAIN|TER) /.test(model.line))&&j===Math.floor(perUnit/2)){
      const r=Math.min(1.3,l*.23);
      if(detail){
        top(mid-r*.91,mid-r*.38,.41,h+.16,dark);
        line('#526376',.052,[[mid-r*.52,.14,h+.15],[mid+r,.14,h+.74]]);
      }
      line(dark,detail?.086:.18,[[mid-r*.65,0,h+.14],[mid+r,0,h+.75],[mid-r*.31,0,h+1.37]]);
      line(dark,.095,[[mid-r*.31,-.85,h+1.37],[mid-r*.31,.85,h+1.37]]);
    }
  }
  ctx.restore();
}

// L’icône conserve la série de la ligne. Les sections sont regroupées
// pour lire le sens de marche et les articulations même à faible zoom.
export function miniature(model){
  const {name,tram,tyres,cabin,units,levels,line}=model;
  const perUnit=model.cars===1?1:units===2?2:tram?
    (/402|405|STE6/.test(name)?5:3):/VAL|BIS/.test(line)?2:3;
  const cars=perUnit*units;
  const length=cabin?3.2:model.cars===1?4.4:tram?(cars===5?2.85:3.55):model.metro?4.55:4.95;
  const deck=Array.from({length:cars},(_,i)=>levels[Math.round(i*(levels.length-1)/Math.max(1,cars-1))]);
  if(name==='Regio 2N')deck.splice(0,3,false,true,false);
  const height=cabin?2.36:deck.some(Boolean)?2.16:tyres?1.64:tram?1.56:1.75;
  return {...model,cars,perUnit,length,lengths:Array(cars).fill(length),total:cars*length,
    levels:deck,height,width:cabin?2.24:1.92,mini:true};
}

// Même projection des pivots que pour la rame complète. La caisse a une
// section plus large et sa bande de ligne reste lisible sur la carte.
export function paintMini(ctx,model,color,x,y,width,heading,tilt=.68,joints=null){
  const {cars,accent,length:l,height:h,old,tram,cabin,perUnit,x05,tyres,dual}=model;
  const up=Math.sqrt(1-tilt*tilt),w=model.width/2;
  let c=Math.cos(heading),s=Math.sin(heading),side=c>=0?1:-1,end=s>=0?1:-1;
  let ox=0,oy=0,origin=0,stretch=1;
  const scale=width/model.total;
  const weight=joints?Math.max(1.05,Math.min(1.48,7/(scale*model.width))):1;
  const detail=!joints||width>76;
  ctx.save();ctx.translate(x,y+h*weight*up*scale*.46);ctx.scale(scale,scale);
  const point=([x,b,z])=>{
    const a=(x-origin)*stretch;
    return [ox+a*c-b*weight*s,oy+(a*s+b*weight*c)*tilt-z*weight*up];
  };
  function face(fill,pts,stroke){
    ctx.beginPath();
    for(const p of pts)ctx.lineTo(...point(p));
    ctx.closePath();ctx.fillStyle=fill;ctx.fill();
    if(stroke){ctx.lineJoin='round';ctx.lineWidth=joints?.065:.036;ctx.strokeStyle=stroke;ctx.stroke()}
  }
  function top(a,b,r,z,col,edge){
    face(col,[[a,-r,z],[b,-r,z],[b,r,z],[a,r,z]],edge);
  }
  function panel(a,b,r,z,v,col,edge){
    const t=side*r;
    face(col,[[a,t,z],[b,t,z],[b,t,v],[a,t,v]],edge);
  }
  const dark='#142d43',glass='#163b54';
  if(!joints){
    const limit=cars*l/2;
    for(let i=0;i<5;i++)top(-limit+.06*i,limit-.06*i,w*(1.17-.09*i),-.07,'#10294112');
  }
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
    const j=i%perUnit,first=j===0,last=j===perUnit-1,double=model.levels[i];
    const a=(i-cars/2)*l+.085,b=a+l-.17,front=end>0?b:a;
    const nose=old?.08:tyres?.55:dual?.48:x05?.37:tram?.42:.29;
    const left=first?a+nose:a,right=last?b-nose:b;
    const mid=(left+right)/2,cab=end>0?right:left;
    const paint=tyres?'#607c96':accent;
    const flank=side*w,edge=side*(w-.11);
    panel(a+.11,b-.11,w-.12,.06,.42,dark);
    if(i>0){
      const z=first?.47:h-.15;
      panel(a-.3,a+.12,w*.83,.32,z,dark);
      top(a-.28,a+.09,w*.84,z,'#536c83');
    }
    if(!joints&&!cabin){
      for(const wheel of [a+.55,b-.55]){
        for(const [r,fill] of [[.205,dark],[.095,'#95acbd']]){
          face(fill,Array.from({length:12},(_,k)=>{
            const f=k*Math.PI/6;
            return [wheel+r*Math.sin(f),side*(w-.07),.21+r*Math.cos(f)];
          }));
        }
      }
    }
    face('#f4f8fa',[[a,flank,.24],[b,flank,.24],[right,flank,h-.12],[left,flank,h-.12]],dark);
    face('#b2c9d6',[[left,flank,h-.12],[right,flank,h-.12],[right,edge,h],[left,edge,h]]);
    panel(left,right,w,.25,.48,paint);
    panel(left,right,w,h-.31,h-.14,color);
    const door=tram?[mid]:[left+.51,right-.51];
    const windows=tram?[[left+.10,mid-.35],[mid+.35,right-.10]]:[[left+.88,right-.88]];
    for(const [lo,hi] of windows){
      const count=tram?1:3;
      for(let k=0;k<count;k++){
        const d=(hi-lo)/count,u=lo+k*d,v=u+d-.035;
        if(v<=u)continue;
        for(const [z,t] of double?[[.54,1.08],[1.2,h-.37]]:[[.56,h-.37]]){
          panel(u,v,w,z,t,glass);
          if(detail){
            panel(u,v,w,z+.045,z+.14,'#446783');
            face('#9fd6eb4d',[[u,flank,t],[v,flank,t],[u+(v-u)*.3,flank,z+.14],[u,flank,z+.14]]);
          }
        }
      }
    }
    for(const d of door){
      panel(d-.29,d+.29,w,.29,h-.31,old?'#b4cbd7':paint);
      panel(d-.205,d+.205,w,h-.87,h-.395,dark);
      if(detail)panel(d-.02,d+.02,w,.29,h-.32,'#f0fcff');
    }
    const X=t=>front+(cab-front)*Math.min(1,(t-.24)/(h-.36));
    function wind(r,z,v,fill,stroke){
      face(fill,[[X(z),-r,z],[X(z),r,z],[X(v),r,v],[X(v),-r,v]],stroke);
    }
    if(end>0?last:first){
      wind(w,.24,h-.12,paint,dark);
      wind(w-.045,.56,h-.14,'#0d253a');
      wind(w-.145,.66,h-.31,'#315777');
      if(detail){
        face('#83c6e15c',[[X(.66),-.73,.66],[X(h-.31),-.73,h-.31],[X(h-.31),.35,h-.31],[X(.66),-.3,.66]]);
        if(old)wind(.036,.62,h-.28,dark);
      }
      wind(.32,h-.32,h-.21,'#ffc549');
      for(const sign of [-1,1]){
        const light=end>0?'#ffffdd':'#ff465b';
        const p=(r,t)=>[X(t),sign*r,t];
        face(light,[p(.43,.36),p(.79,.36),p(.79,x05?.8:.52),p(.67,.52),p(.43,.52)]);
      }
      wind(.19,.27,.39,dark);
    }else wind(w,.24,h-.12,'#233a4b',dark);
    const bevel=end>0?right:left;
    face('#a8c0ce',[[bevel,-w,h-.12],[bevel,w,h-.12],[bevel,w-.11,h],[bevel,.11-w,h]]);
    top(left,right,w-.11,h,old?'#e1e6e9':'#f7fafb',dark);
    top(left+.17,right-.17,.67,h+.016,'#cedee7');
    top(mid-.52,mid+.52,.49,h+.07,'#8fa6b6');
    if(detail){
      top(mid-.46,mid+.46,.41,h+.09,'#edf5fa');
      for(let t=-.28;t<.32;t+=.14)top(mid+t,mid+t+.05,.31,h+.1,'#a0b7c8');
    }
    if(last)top(right-.31,right,.82,h+.03,color);
    if((tram||/^(RER|TRAIN|TER) /.test(model.line))&&j===Math.floor(perUnit/2)){
      ctx.beginPath();
      for(const p of [[mid-.35,0,h+.1],[mid+.37,0,h+.42],[mid-.13,0,h+.75]])ctx.lineTo(...point(p));
      ctx.lineWidth=.065;ctx.strokeStyle=dark;ctx.stroke();
      top(mid-.18,mid-.08,.5,h+.75,dark);
    }
  }
  ctx.restore();
}
