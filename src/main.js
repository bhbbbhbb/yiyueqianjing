import {passage} from './routes.js?v=8'
import {createRenderer} from './renderer.js?v=8'
import {setup} from './interface.js?v=10'
let canvas=document.querySelector('canvas')
const query=new URLSearchParams(location.search)
function unavailable(err){
 console.error(err)
 const note=document.querySelector('#note')
 note.replaceChildren(document.createTextNode('作品加载中断，'+err.message+'。请检查网络后重新加载。 '))
 const retry=document.createElement('button')
 retry.textContent='重新加载'
 retry.style.textDecoration='underline'
 retry.onclick=()=>location.reload()
 note.append(retry)
 note.classList.add('on')
 throw err
}
async function getScenes(){
 const r=await fetch('assets/scenes.json')
 if(!r.ok)throw Error('HTTP '+r.status)
 return r.json()
}
const scenes=await getScenes().catch(e=>unavailable(Error('无法读取场景配置（'+e.message+'）')))
const wrap=i=>((i+6)%7)+1
const clamp=(v,lo=0,hi=1)=>Math.min(hi,Math.max(lo,v))
const mix=(a,b,v)=>a+(b-a)*v
const smooth=(a,b,x)=>{let u=clamp((x-a)/(b-a));return u*u*(3-2*u)}
const lerp=(a,b,v)=>a.map((x,i)=>mix(x,b[i],v))
const rgb=color=>color.slice(1).match(/../g).map(x=>parseInt(x,16)/225)
const moons=[null,[-.131,-.214,.112],[.174,-.284,.102],[-.231,-.259,.098],[-.255,-.23,.122],[.528,-.221,.115],[.315,-.246,.098],[.226,-.227,.114]]
const targets=[null,[-.622,.17,1.06],[.033,.024,1.97],[-.41,.04,1.57],[.65,.11,1.36],[.083,-.077,.98],[.621,-.13,1.99],[.39,.17,1.33]]
const showMoon=query.get('moon')!=='0'
let scene=clamp(parseInt(query.get('scene'))||1,1,7)
let t=0,h=0,pressForce=0,holdTime=0,last=0,dt=0,mouse=[-5,-5],delta=[0,0],energy=0,scale=1
let head=[0,0,0],pan=[0,0],look=[0,0],down=null,trip=null,busy=false
let density=innerWidth<820?.67:1,maxPixels=3200000,frames=0,spent=0,fast=0
const auto=query.get('quality')!=='high'
if(!auto){density=1;maxPixels=8294400}
const boot=document.querySelector('#boot')
const ui=setup(scenes,go)
ui.focus(scene)
let reason='',gpu,recovering=false
async function nativeScene(target){
 const native=await createRenderer(target)
 await native.load(scene)
 const ratio=Math.min(devicePixelRatio,Math.sqrt(maxPixels/(innerWidth*innerHeight)))
 target.width=Math.max(1,Math.round(innerWidth*ratio))
 target.height=Math.max(1,Math.round(innerHeight*ratio))
 native.check()
 target.dataset.renderer='webgl2'
 return native
}
function swapCanvas(){
 const next=canvas.cloneNode(false)
 canvas.replaceWith(next)
 canvas=next
}
async function pointScene(){
 const {createPointRenderer}=await import('./compat.js?v=8')
 const compat=createPointRenderer(canvas)
 await compat.load(scene)
 if(trip)await compat.load(trip.to)
 canvas.dataset.renderer='points'
 maxPixels=1050000
 return compat
}
async function start(){
 if(query.get('compat')!=='1'){
  let timeout
  try{
   return await Promise.race([nativeScene(canvas),new Promise((_,reject)=>{
    timeout=setTimeout(()=>reject(Error('图形启动超时')),45000)
   })])
  }catch(error){
   console.warn('WebGL 初始化未完成',error)
   reason=error.message
   swapCanvas()
  }finally{clearTimeout(timeout)}
 }
 return pointScene()
}
gpu=await start().catch(e=>unavailable(Error('无法载入图形资源（'+e.message+'）')))
if(reason){
 canvas.dataset.reason=reason
 const brief=reason.includes('WebGL 2')?'此窗口未提供 WebGL 2':reason.split('（')[0].slice(0,36)
 ui.note(brief+'，已切换至兼容显示')
}
function warm(){
 for(let i of [wrap(scene+1),wrap(scene-1)])gpu.load(i).catch(console.warn)
}
async function go(i,autoSwitch=false){
 if(!gpu||trip||busy||recovering||scene===i)return
 const audience=ui.tracker.audience
 const visitor=audience.owner
 busy=true;down=null
 try{
  const current=gpu
  await current.load(i)
  if(recovering||current!==gpu)return
  if(autoSwitch&&(visitor!==audience.owner||audience.action(performance.now(),scene,document.hidden)!==i))return
  ui.read(false)
  if(autoSwitch)audience.selected()
  else audience.manual()
  trip=passage(scene,i);ui.flight(true);ui.score.prepare(i)
 }catch(e){ui.note('场景读取失败，请检查网络后重试');console.warn(e)}
 finally{busy=false}
}
const touches=new Float32Array(16)
let slot=0,previousTouch=-10,lastX=-10,lastY=-10
const history=new Float32Array(24*4)
let trackAge=0
function render(){
 const w=innerWidth,H=innerHeight,aspect=w/H
 scale=aspect<1?Math.min(.8,aspect/1.15):Math.min(1.08,aspect/1.86)
 const r=Math.min(devicePixelRatio,Math.sqrt(Math.min(maxPixels,gpu.pixelLimit||Infinity)/(w*H)))
 if(canvas.width!==Math.round(w*r)||canvas.height!==Math.round(H*r)){
  canvas.width=Math.round(w*r);canvas.height=Math.round(H*r)
 }
 const p=trip?trip.elapsed/trip.duration:0,fly=smooth(0,.435,Math.min(p,1-p))
 const i=trip&&p>=.5?trip.to:scene
 const from=scenes[scene-1],to=scenes[(trip?.to||scene)-1],blend=smooth(.18,.82,p)
 const tint=lerp(rgb(from.accent),rgb(to.accent),blend)
 const a=from.angleDegrees*Math.PI/180,b=to.angleDegrees*Math.PI/180
 const ang=a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*blend
 const m=lerp(moons[scene],moons[trip?.to||scene],blend)
 const [x,y,z]=targets[i]
 const approach=h*(1-fly)
 // Off-axis projection: the eye moves through world space. The plane
 // through the main subject stays legible as foreground and sky diverge.
 const rear=Math.min(0,head[2])*(1-fly)*(1-approach)
 // Keep the architecture and people in place during observation. The
 // stronger disintegration remains available through deliberate long press.
 const coupling=[0,.31,.49,.28,.09,.25,.15,.37][i]
 const effect=mix(approach*coupling,approach,pressForce)
 const dz=z*approach+.47*rear+.025*Math.sin(t*.36)+.24*fly
 const dx=(head[0]*.335+pan[0]*.074+.021*Math.sin(t*.29))*(1-fly)*(1-approach*.59)
 const dy=(head[1]*.119+pan[1]*.043+.009*Math.sin(t*.34))*(1-fly)*(1-approach*.59)
 const cam=[x*dz+dx,y*dz+dy,dz]
 if(i===5)cam[1]+=.06*Math.sin(approach*3.14159)
 const focusDepth=[0,3.15,4.1,3.55,3.35,3.6,3.35,3.65][i]
 const shift=[dx/focusDepth,dy/focusDepth]
 if(i===2)shift[1]-=.083*Math.sin(approach*Math.PI)
 if(aspect<1)shift[0]-=x*.54*(1-approach)
 const moon=[(m[0]*9-cam[0])/(9-dz)+shift[0],(m[1]*9-cam[1])/(9-dz)+shift[1],m[2]*9/(9-dz)]
 if(aspect<1)moon[0]=clamp(moon[0],-.36,.36)
 const px=scale*H
 ui.setMoon(w/2+moon[0]*px,H/2+moon[1]*px,moon[2]*px,!!trip||!showMoon)
 trackAge+=dt
 if(trackAge>.026){
  history.copyWithin(4,0,92)
  trackAge=0
 }
 for(let j=4;j<96;j+=4){history[j+2]*=Math.exp(-dt*1.65);history[j+3]+=dt}
 history.set([mouse[0],mouse[1],energy,0])
 const first=trip?.start||i,lastScene=trip?.end||i
 let activeStroke=false
 for(let n=0;n<16;n+=4){
  if(touches[n+3]>0){
   touches[n+2]+=dt
   if(touches[n+2]>=1.8||fly>.97)touches[n+3]=0
   else activeStroke=true
  }
 }
 const verse=ui.verse.frame(moon,scale,fly)
 gpu.render({verse,gesture,touches,activeStroke,first,lastScene,inkA:rgb(scenes[first-1].accent),inkB:rgb(scenes[lastScene-1].accent),history,scene:i,cam,shift,scale,moon,sun:[Math.sin(ang),Math.cos(ang)],tint,t,h:effect,dt,energy,delta,mouse,density,fly,progress:p,journey:trip?.reverse?1-p:p,route:trip?.route||scene,visibleMoon:showMoon?1-fly:0})
}
let manualUntil=0,gesture=0
function input(e,fromHand=false){
 if(e instanceof PointerEvent)manualUntil=performance.now()+380
 if(trip||ui.reading)return
 const unit=innerHeight*scale
 mouse=[(e.clientX-innerWidth*.5)/unit,(e.clientY-innerHeight*.5)/unit]
 let speed=Math.hypot(e.movementX,e.movementY)
 // The camera yields fewer position samples than a pointer. Accentuate
 // its impulse, with a speed measured per second rather than per frame.
 if(fromHand){
  const motion=clamp(speed/(innerHeight*Math.max(dt,.008)),0,2)
  gesture=e.arrival ? .75 : clamp(.62+motion*.43,.62,1)
  energy=Math.max(energy,e.arrival ? .72 : clamp(.49+motion*.62,0,1))
 }else{
  gesture=0
  energy=Math.min(1,energy+.09+.006*speed)
 }
 const press=e.type==='pointerdown'
 const time=performance.now()*.001
 if(scene===6&&(press||time-previousTouch>.26&&Math.hypot(mouse[0]-lastX,mouse[1]-lastY)>.066)){
  const weight=press ? 1 : fromHand ? .86+.39*gesture : clamp(.47+speed*.01,.47,.82)
  if(press&&time-previousTouch<.11&&Math.hypot(mouse[0]-lastX,mouse[1]-lastY)<.056)slot=(slot+3)%4
  touches.set([mouse[0],mouse[1],0,weight],slot*4)
  slot=(slot+1)%4;previousTouch=time;[lastX,lastY]=mouse
 }
 const gain=fromHand?1.35/(29*clamp(60*dt,.65,2.7)):1/29
 delta=[clamp(e.movementX*gain,-1.5,1.5),clamp(e.movementY*gain,-1.5,1.5)]
 look=[clamp(mouse[0],-1,1),clamp(mouse[1]*2,-1,1)]
}
function bind(surface){
 surface.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0||trip||busy)return
  surface.setPointerCapture(e.pointerId)
  down={x:e.clientX,y:e.clientY,time:performance.now(),type:e.pointerType,moon:surface===ui.moon,read:ui.reading}
  if(!ui.reading){input(e);energy=.75}
 }
 surface.onpointermove=input
 surface.oncontextmenu=e=>e.preventDefault()
}
bind(canvas);bind(ui.moon)
function reset(){down=null;look=[0,0];energy=0}
addEventListener('pointercancel',reset);addEventListener('blur',reset)
document.addEventListener('pointerleave',reset)
addEventListener('pointerup',e=>{
 if(!down||!e.isPrimary)return
 const m=down,dx=e.clientX-m.x,dy=e.clientY-m.y
 down=null
 if(m.type==='touch'&&Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.35){
  go(wrap(scene+(dx<0?1:-1)));return
 }
 if(m.read)ui.read(false)
 else if(m.moon&&performance.now()-m.time<400&&Math.hypot(dx,dy)<17)ui.read(true)
})
let scroll=0,prevWheel=0
addEventListener('wheel',e=>{
 if(e.ctrlKey||trip||down)return
 if(performance.now()-prevWheel>200)scroll=0
 prevWheel=performance.now()
 scroll+=(Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY)*(e.deltaMode?22:1)
 if(Math.abs(scroll)>37){go(wrap(scene+Math.sign(scroll)));scroll=0}
},{passive:true})
function tune(elapsed){
 if(!auto||document.hidden||elapsed>.29||trip)return
 spent+=elapsed;frames++
 if(spent<2.35)return
 const fps=frames/spent
 if(fps<41){
  density=Math.max(.34,density-.13);maxPixels=Math.max(830000,maxPixels*.79);fast=0
 }else if(fps>56&&++fast>=4){
  maxPixels=Math.min(3200000,maxPixels*1.11);density=Math.min(1,density+.055);fast=0
 }else if(fps<54)fast=0
 frames=spent=0
}
function follow(now){
 const crowd=ui.tracker.audience
 const action=crowd.action(now,scene,!!(firstFrame||trip||busy||down||document.hidden))
 if(ui.autoReading&&(action==='empty'||ui.reader!==crowd.owner||now>=ui.deadline))ui.read(false)
 if(typeof action==='number')go(action,true)
 else if(action==='read'){
  crowd.used=true
  if(!ui.reading)ui.read(true,crowd.owner)
 }
}
let blank=0,probe=0,raf,firstFrame=true
addEventListener('resize',()=>{probe=0})
document.addEventListener('visibilitychange',()=>{probe=0;last=0})
function loop(now){
 if(recovering)return
 if(innerWidth<2||innerHeight<2){raf=requestAnimationFrame(loop);return}
 const elapsed=last?(now-last)/1000:.016
 last=now;dt=Math.min(.062,elapsed)
 tune(elapsed)
 follow(now)
 const swipe=ui.tracker.finger.sample(now,dt)
 gesture*=Math.exp(-dt*3.7)
 if(swipe&&!down&&now>manualUntil)input(swipe,true)
 const gaze=ui.tracker.viewpoint(now)
 head=lerp(head,gaze,1-Math.exp(-dt*7.2))
 pan=lerp(pan,look,1-Math.exp(-dt*3.6))
 look=look.map(v=>v*Math.exp(-dt*.44))
 const hold=down&&!ui.reading&&now-down.time>(down.type==='touch'?310:115)
 pressForce=mix(pressForce,hold?1:0,1-Math.exp(-dt*(hold?5:2.6)))
 const dest=trip?0:hold?1:Math.max(0,head[2])*(ui.reading?.78:.9)
 holdTime=hold&&dest>.7?holdTime+dt:0
 if(scene!==7||holdTime<2.27||holdTime>3.68)h=mix(h,dest,1-Math.exp(-dt*(trip?6:hold?1.12:head[2]>.015?2.5:1.58)))
 const freeze=scene===7&&!trip?smooth(1.55,2.27,holdTime)*(1-smooth(3.68,4.17,holdTime)):0
 t+=dt*(ui.reading?.38:1)*(1-freeze)
 if(trip){
  const previous=trip.elapsed/trip.duration
  trip.elapsed+=Math.min(.1,elapsed)
  if(previous<.5&&trip.elapsed/trip.duration>=.5)ui.tracker.center()
  if(trip.elapsed>=trip.duration){
   scene=trip.to;trip=null;ui.focus(scene);ui.flight(false);firstFrame=true;warm()
  }
 }
 try{
  render()
  if(gpu.hasImage&&!document.hidden&&now>=probe){
   blank=gpu.hasImage()?0:blank+1
   probe=now+(blank?110:8000)
   if(blank>=3)throw Error('连续检测到空白画面')
  }
  if(!blank){
   boot.hidden=true
   if(firstFrame){
    ui.tracker.audience.presented(performance.now())
    firstFrame=false
   }
  }
 }catch(e){
  if(canvas.dataset.renderer!=='webgl2')unavailable(e)
  console.warn('WebGL 绘制中断',e)
  recover(e.message)
  return
 }
 try{ui.score.mix(scene,trip,ui.reading)}catch(e){ui.score.failed(e)}
 energy*=Math.exp(-dt*4.4)
 raf=requestAnimationFrame(loop)
}
if(query.has('test')){
 boot.hidden=true
 window.sample=async(i,f,time,p=0,to=0,raw=false)=>{
  await gpu.load(i);if(to)await gpu.load(to)
  scene=i;h=f;pressForce=1;t=time;dt=.016;trip=to?passage(i,to):null
  if(trip)trip.elapsed=p*trip.duration
  if(!raw)ui.focus(i)
  render();if(!raw)return canvas.toDataURL('image/jpeg',.96)
 }
}else{
 canvas.addEventListener('webglcontextlost',e=>{
  e.preventDefault()
  if(e.target===canvas)recover('图形上下文丢失')
 })
 loop(performance.now())
 setTimeout(warm,320)
}
// Keep the permission grant, camera stream, visitor and current scene intact.
async function recover(reason){
 if(recovering||!gpu.hasImage)return
 recovering=true
 cancelAnimationFrame(raf)
 boot.hidden=false;boot.textContent='正在恢复山水…'
 reset()
 swapCanvas()
 try{
  gpu=await pointScene()
  bind(canvas)
  canvas.dataset.reason=reason
  last=blank=0
  recovering=false
  ui.note('已切换至实时点云兼容显示')
  loop(performance.now())
  warm()
 }catch(e){
  boot.hidden=true
  unavailable(e)
 }
}
