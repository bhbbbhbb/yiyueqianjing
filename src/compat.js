// CPU path for embedded views that cannot create a WebGL 2 context.
// Use the original packed 3D samples, camera, input and route clocks.
const tau=2*Math.PI
const sat=x=>Math.max(0,Math.min(1,x))
const smooth=x=>sat(x)**2*(3-2*sat(x))
// Stable independent seeds avoid bands in the snow and the passage vortices.
const seeds=new Float32Array(450000)
let seed=87331
for(let j=0;j<seeds.length;j++){
 seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5
 seeds[j]=(seed>>>0)/4294967296
}
const hash=i=>seeds[i]
const color=(t,a)=>'rgba('+t.map(c=>Math.round(205+c*43)).join(',')+','+sat(a)+')'
async function file(path,kind){
 const r=await fetch('assets/'+path).catch(()=>null)
 if(!r?.ok)throw Error('无法读取 '+path)
 return r[kind]()
}
async function image(path){
 const im=new Image()
 im.src='assets/'+path
 await im.decode()
 return im
}
export function createPointRenderer(canvas){
 const ctx=canvas.getContext('2d',{alpha:false})
 if(!ctx)throw Error('无法启动兼容画布')
 const assets={},pending={}
 const map=image('moon.jpg').then(im=>{
  const tex=document.createElement('canvas')
  tex.width=tex.height=256
  const surface=tex.getContext('2d')
  surface.drawImage(im,im.width*.33,im.height*.14,im.width*.34,im.height*.72,0,0,256,256)
  return surface.getImageData(0,0,256,256).data
 }).catch(()=>null)
 const tiles=file('parts.json','json').catch(()=>({}))
 let frame,field
 const palette=new Uint32Array(2048)
 async function load(i){
  if(assets[i])return
  if(!pending[i])pending[i]=(async()=>{
   const pts=new Uint16Array(await file(i+'.bin','arrayBuffer'))
   if(pts.length<620000*4||pts.length%4)throw Error('第 '+i+' 景点云不完整')
   const parts=await Promise.all(((await tiles)[i]||[]).map(async(bounds,j)=>({
    bounds,img:await image('part'+i+'-'+j+'.png').catch(()=>null)
   })))
   assets[i]={pts,parts,rock:await map}
  })().finally(()=>{delete pending[i]})
  return pending[i]
 }
 function render(s){
  const {t,scene:i,cam,shift,fly,tint,h,moon,mouse,energy,gesture,history,journey:g,route}=s
  const {pts,parts,rock}=assets[i],w=canvas.width,H=canvas.height,k=H*s.scale
  if(!frame||frame.width!==w||frame.height!==H){
   frame=ctx.createImageData(w,H)
   field=new Float32Array(w*H)
  }
  field.fill(0)
  const px=new Uint32Array(frame.data.buffer)
  const [cx,cy,cz]=cam,ox=w*.5+shift[0]*k,oy=H*.5+shift[1]*k
  function grain(x,y,v){
   if(x<0||x>=w-1||y<0||y>=H-1)return
   const ix=x|0,iy=y|0,a=x-ix,b=y-iy,p=ix+iy*w
   field[p]+=v*(1-a)*(1-b);field[p+1]+=v*a*(1-b)
   field[p+w]+=v*(1-a)*b;field[p+w+1]+=v*a*b
  }
  const n=Math.floor(126000+168000*s.density)
  const brightness=320*k*k/n
  const mx=w*.5+moon[0]*k,my=H*.5+moon[1]*k,r=moon[2]*k
  const touch=.19+.08*gesture
  const base=620000,extra=pts.length/4-base
  const count=n+Math.floor(extra*n/base)
  const gain=.8+.4*fly
  for(let j=0;j<count;j++){
   const p=(j<n?j:base+j-n)*4
   const x=pts[p]/32767.5-1,y=pts[p+1]/65535-.5
   const z=(pts[p+2]&4095)/400,part=pts[p+2]>>12
   const a=hash(j),b=hash(j+37863),d=hash(j+9870)
   let X=x,Y=y,Z=z
   let power=pts[p+3]/65535*sat((.5-y)*9)*sat((1-Math.abs(x))*14)
   const wind=Math.sin(x*8+y*4-t)
   if(i===1){
    if(part===4){X+=.012*wind+.12*h*Math.cos(t+a*tau);Y+=.01*wind+h*.44*b}
    if(part===1)X+=.006*Math.sin(z*14+t)
   }else if(i===2){
    if(part===1){X+=.018*wind+.12*h*Math.sign(x);Y+=.01*wind+.04*h}
    if(part===4)power*=sat(cz*2.6+Math.abs(cx)*4)
   }else if(i===3&&part===1){
    X+=.009*Math.sin(14*z-t)+.09*h*wind
    Y+=.005*Math.sin(110*y+t)-h*smooth(y*5)*(.12+.07*wind)*a
   }else if(i===4){
    if(part===1)X+=.012*wind
    else{X+=h*(.7*Math.sin(6*a+t)-.2);Y+=h*.22*Math.cos(8*b+t);Z+=h*(a-.5)}
   }else if(i===5){
    Y+=part===2?.015*wind:.003*Math.sin(z*13+t)
   }else if(i===6){
    if(part!==3){X+=.006*wind+h*a*.16*Math.cos(t+z);Y-=h*b*.27}
   }else if(i===7&&part===1){X+=.058*Math.sin(.4*t);Y+=.016*Math.sin(3*t+23*x)}
   const scale=k/Math.max(.1,Z-cz)
   let u=ox+(X*Z-cx)*scale,v=oy+(Y*Z-cy)*scale
   power*=sat((Z-cz)*3)*(.9+.21*wind)*Math.min(3,(Z*scale/k)**2)
   if(energy>.002){
    const dx=(u-w*.5)/k-mouse[0],dy=(v-H*.5)/k-mouse[1],dist=Math.hypot(dx,dy)
    if(dist<touch*2.5){
     const amp=Math.exp(-dist*dist/(touch*touch))*energy*(.43+a)
     if(i===3&&y>0)v+=k*amp*.023*Math.sin(134*dist+energy*22)
     else{
      u+=k*amp*(dx-dy+.036*(a-.5))
      v+=k*amp*(dx+dy+.036*(b-.5))
     }
     power+=amp*.25
    }
   }
   if(s.verse[3]>0){
    const [vx,vy,phase,strength]=s.verse
    const dx=(u-w*.5)/k-(phase>0?moon[0]:vx),dy=(v-H*.5)/k-(phase>0?moon[1]:vy)
    const r=Math.sqrt(dx*dx+dy*dy)
    const wave=(r-Math.abs(phase)*1.72)/.18
    const glow=Math.exp(-wave*wave)*strength
    power*=1+glow
    u+=k*glow*(.044*dx-.033*dy)
    v+=k*glow*(.044*dy+.033*dx)
   }
   if(fly>0){
    // The same index follows the same path on each side of the midpoint.
    const f=smooth((fly-.23*a)/.77)
    const angle=tau*(b+g*(1+route%3)*.64)+.3*Math.sin(13*d+route)
    const depth=.18+((d+2*g)%1)*3.3
    const radius=(.22+.39*a+.11*Math.sin(angle*3+route)+.06*Math.sin(angle*11+g*tau))/depth
    let xx=radius*Math.cos(angle),yy=radius*Math.sin(angle)
    if(route===2||route===3)yy=yy*.44+.22*Math.sin(xx*5+g*tau)
    if(route===4||route===5){xx*=.64;yy+=.1*Math.cos(xx*12+angle)}
    if(route===6||route===7)xx+=.3*Math.sin(yy*5+g*tau)
    u+=(w*.5+k*xx-u)*f;v+=(H*.5+k*yy-v)*f
    power+=(.12+1.35*a**7-power)*f
    if(j>=n)power*=1-f
   }
   grain(u,v,power*brightness*gain)
  }
  // Reconstruct the lit portion of the lunar shell with separate grains.
  if(s.visibleMoon>0&&i!==7){
   const phase=i===3||i===4?-.18:s.sun[1]
   const tilt=(i===3||i===4)?.145:0
   const countMoon=Math.round(Math.min(82000,r*r*4))
   for(let j=0;j<countMoon;j++){
    const x=hash(j+19113)*2-1,y=hash(j+100000)*2-1
    const radius=x*x+y*y
    if(radius>=1)continue
    const distance=x*Math.sign(s.sun[0])+phase*Math.sqrt(1-y*y)
    const lit=smooth(.52+distance*(tilt?2.65:6))
    if(lit<=0)continue
    const texture=rock?rock[4*(Math.floor(128+127*y)*256+Math.floor(128+127*x))]/255:.4
    const sparkle=.53+.55*hash(j+25456)+.11*Math.sin(t*1.4+28*x+23*y)
    grain(mx+(x-y*tilt)*r,my+(y+x*tilt)*r,(120+460*texture)*lit*s.visibleMoon*sparkle)
   }
  }
  for(let l=0;l<palette.length;l++){
   const light=1-Math.exp(-l/234)
   const rgb=tint.map(c=>Math.min(255,light*(187+82*c)+4)|0)
   palette[l]=(255<<24)|(rgb[2]<<16)|(rgb[1]<<8)|rgb[0]
  }
  for(let j=0;j<px.length;j++)px[j]=palette[Math.min(2047,field[j]|0)]
  ctx.putImageData(frame,0,0)
  function halo(x,y,size,amount){
   const g=ctx.createRadialGradient(x,y,0,x,y,size)
   g.addColorStop(0,color(tint,amount));g.addColorStop(.45,color(tint,amount*.29));g.addColorStop(1,color(tint,0))
   ctx.fillStyle=g;ctx.fillRect(x-size,y-size,size*2,size*2)
  }
  ctx.globalCompositeOperation='lighter'
  halo(w*.5,H*.52,k*.73,.092*(1-fly))
  if(s.visibleMoon>0){
   halo(mx,my,r*3.6,(i===7?.055:.158)*s.visibleMoon)
   if(i===7){
    ctx.save()
    ctx.globalCompositeOperation='source-over'
    ctx.beginPath();ctx.arc(mx,my,r,0,tau)
    ctx.shadowBlur=r*.19;ctx.shadowColor=color(tint,.44)
    ctx.fillStyle='rgba(8,10,18,'+s.visibleMoon+')'
    ctx.fill();ctx.restore()
   }
  }
  ctx.globalCompositeOperation='source-over'
  for(const {bounds:[l,u,right,bottom,z],img} of parts){
   if(!img||cz>=z)continue
   const q=k/(z-cz)
   let x=l/500-1,y=u/500-.5
   if(i===3)x+=.043*Math.sin(.25*t)
   if(i===7)x+=.072*Math.sin(.44*t)
   ctx.globalAlpha=sat(1-fly*2-(i===4?h*1.7:0))
   ctx.drawImage(img,ox+(x*z-cx)*q,oy+(y*z-cy)*q,(right-l)*q*z/500,(bottom-u)*q*z/500)
  }
  ctx.globalAlpha=1-fly
  ctx.globalCompositeOperation='lighter'
  if(i===1)halo(ox+(-.84*2.16-cx)*k/(2.16-cz),oy+(.14*2.16-cy)*k/(2.16-cz),.18*k,.48)
  halo(w*.5,H*.52,k*.43,.042)
  ctx.fillStyle=color(tint,.65)
  for(let j=0;j<(i===7?3200:950);j++){
   const a=hash(j),b=hash(j+771),c=hash(j+3277)
   const speed=i===7?.24+h*.65:.018
   const v=(b+t*speed*(.26+c))%1
   const x=w*((a+.025*Math.sin(t+c*tau)+1+v*(i===7?.32:.035))%1),y=H*v
   const size=(.6+Math.pow(c,7)*(i===5?6:2.2))*k/740
   if(c>.95&&i!==7)halo(x,y,4*size,.36)
   ctx.fillRect(x,y,size,size)
  }
  for(let j=0;j<24;j++){
   const m=history[j*4+2]*(1-j/24)
   if(m>.005)halo(w*.5+history[j*4]*k,H*.5+history[j*4+1]*k,k*.042,.1*m)
  }
  ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over'
 }
 return {render,load,pixelLimit:1050000}
}
