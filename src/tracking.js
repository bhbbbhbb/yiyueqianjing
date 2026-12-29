import {Audience,anchors} from './audience.js?v=9'
const limit=(x,lo=-1,hi=1)=>Math.max(lo,Math.min(hi,x))
const quiet=(x,band)=>Math.sign(x)*Math.max(0,Math.abs(x)-band)
const zero=[0,0,0]

// Use one common eye position, but give the face and torso independent scale
// references. A face can disappear in profile or at the far side of a room.
export class Viewer {
 constructor(){this.reset()}
 reset(){
  this.origin=null;this.refs={};this.position=null;this.goal=zero
  this.depth=0;this.last=null
 }
 update(faces,lead=null,now=performance.now()){
  const face=faces[0]
  if(!face&&!lead)return
  if(this.last!==null&&now-this.last>1200)this.reset()
  const dt=this.last===null ? .1:limit((now-this.last)/1000,.025,.24)
  this.last=now
  const nose=lead?.nose||face
  // Torso motion stays readable at a distance. Head movement adds a
  // smaller independent offset without changing the seven-zone decision.
  const body=lead&&!lead.faceOnly?lead:null
  const eye=face||nose||body
  const x=body ? .58*body.x+.42*eye.x:eye.x
  const y=eye.y
  if(!this.origin){
   this.origin=[x,y]
   this.position=[x,y]
  }
  const a=1-Math.exp(-dt/.115)
  for(const [j,value] of [x,y].entries()){
   const step=limit(value-this.position[j],-dt*1.4,dt*1.4)
   this.position[j]+=step*a
  }
  const measure=(key,size)=>{
   if(!(size>.018))return null
   const ref=this.refs[key]??={size:size/Math.exp(this.depth),history:[]}
   const history=ref.history
   history.push(Math.log(size/ref.size))
   if(history.length>3)history.shift()
   return history.slice().sort((a,b)=>a-b)[Math.floor(history.length/2)]
  }
  const head=measure('head',face?.w)
  // The vertical nose–shoulder offset helps reject a turn of the shoulders.
  const vertical=body&&nose?limit((body.y-nose.y)*1.3,.55*body.w,1.55*body.w):body?.w
  const torso=body?measure('torso',.64*body.w+.36*vertical):null
  const relative=head===null?torso:torso===null?head:.67*head+.33*torso
  if(relative!==null){
   this.depth+=limit((relative-this.depth)*(1-Math.exp(-dt/.24)),-.65*dt,.65*dt)
  }
  const side=quiet(this.origin[0]-this.position[0],.009)
  const lift=quiet(this.position[1]-this.origin[1],.016)
  const depth=quiet(this.depth,.075)
  this.goal=[Math.tanh(side*5.65),Math.tanh(lift*3.6),limit(depth*(depth>0?2.08:1.75),-.62,1)]
 }
 viewpoint(now){
  if(this.last===null||now-this.last>520)return zero
  return this.goal
 }
 // Re-centre only the lateral reference in the middle of a passage.
 // Keep distance calibrated so stepping back always reverses the dolly.
 center(){
  if(this.position){
   this.origin[0]=this.position[0]
   this.goal=[0,this.goal[1],this.goal[2]]
  }
 }
}
// Mirror the camera as a viewer would see their own hand. Suppress subpixel jitter,
// and interpolate each camera sample at the display refresh rate.
export class Finger {
 constructor(){this.reset()}
 reset(){this.point=this.target=null;this.last=0;this.arrival=false}
 update(finger,time){
  if(!finger)return
  const screen=v=>Math.min(1,Math.max(0,(v-.5)*1.32+.5))
  const next=[screen(1-finger.x),screen(finger.y)]
  if(!this.point||time-this.last>260||Math.hypot(next[0]-this.point[0],next[1]-this.point[1])>.61){
   // A first sighting is one impulse, never a stroke across a tracking gap.
   this.arrival=!this.point||time-this.last>460
   this.point=next;this.target=next
  }else if(Math.hypot(next[0]-this.target[0],next[1]-this.target[1])>.005){
   this.target=next
  }
  this.last=time
 }
 sample(now,dt){
  if(!this.point||now-this.last>230)return
  const dx=this.target[0]-this.point[0],dy=this.target[1]-this.point[1]
  const step=1-Math.exp(-dt*32)
  const arrival=this.arrival
  if(!arrival&&Math.hypot(dx,dy)<.002)return
  this.arrival=false
  this.point=[this.point[0]+dx*step,this.point[1]+dy*step]
  return {arrival,clientX:this.point[0]*innerWidth,clientY:this.point[1]*innerHeight,
   movementX:dx*step*innerWidth,movementY:dy*step*innerHeight}
 }
}
export function tracking(button,note){
 const viewer=new Viewer(),finger=new Finger()
 const audience=new Audience()
 viewer.audience=audience
 viewer.finger=finger
 const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
 function accept(data,now){
  if(data.people){
   const old=audience.owner
   const lead=audience.observe(anchors(data.people,data.faces||[]),now)
   if(old!==audience.owner){viewer.reset();finger.reset()}
   let faces=data.faces||[]
   if(audience.owner){
    faces=lead?faces.filter(f=>distance(f,lead.nose)<Math.max(.105,lead.w*.58))
     .sort((a,b)=>distance(a,lead.nose)-distance(b,lead.nose)).slice(0,1):[]
   }
   viewer.update(faces,lead,now)
   if(lead){
    if(audience.zone&&audience.zone===audience.candidate){
     status('已识别 · 第 '+audience.zone+' 区　走远换景 · 站定读诗',2600)
    }else if(!audience.zone)status('已识别 · 正在确认位置…')
   }else if(!audience.owner||now-audience.owner.time>530){
    status(dark?'镜头画面过暗，请检查遮挡或光线':'摄像头已开启 · 未识别到人，请面向镜头')
   }
  }
  let hands=data.fingers||[]
  const primary=audience.owner
  if(primary&&now-primary.time>230)return
  if(primary&&audience.tracks.length>1){
   const score=(a,f)=>Math.min(...a.wrists.map(w=>distance(w,f.wrist)))
   hands=hands.filter(f=>score(primary,f)<.18&&audience.tracks.every(a=>a===primary||score(primary,f)<score(a,f)))
  }
  finger.update(hands[0],now)
 }

 let stream,worker,models,job,epoch=0,loading=false
 let timer,watch,stall,dark=false
 const sensor=document.querySelector('#sensor')
 function status(text,duration=0){
  if(sensor.textContent===text)return
  clearTimeout(timer)
  sensor.textContent=text
  sensor.classList.toggle('visible',!!text)
  if(duration)timer=setTimeout(()=>sensor.classList.remove('visible'),duration)
 }
 button.addEventListener('pointerenter',()=>{
  if(!stream||!sensor.textContent)return
  clearTimeout(timer)
  sensor.classList.add('visible')
  if(audience.owner)timer=setTimeout(()=>sensor.classList.remove('visible'),3800)
 })
 const video=document.createElement('video')
 video.autoplay=true
 video.style.cssText='position:fixed;left:0;top:0;width:2px;height:2px;opacity:0;pointer-events:none'
 video.setAttribute('aria-hidden','true')
 const probe=document.createElement('canvas')
 probe.width=16;probe.height=12
 const sample=probe.getContext('2d',{willReadFrequently:true})
 function checkLight(){
  if(!sample)return
  sample.drawImage(video,0,0,16,12)
  const rgba=sample.getImageData(0,0,16,12).data
  sample.clearRect(0,0,16,12)
  dark=!rgba.some((c,i)=>i%4!==3&&c>24)
 }
 video.muted=true;video.playsInline=true
 function stop(){
  epoch++;clearTimeout(job);clearTimeout(watch);clearTimeout(stall)
  video.remove();status('');dark=false
  document.body.classList.remove('sensing')
  worker?.terminate();worker=null
  models?.close();models=null;loading=false
  stream?.getTracks().forEach(track=>track.stop());stream=null;video.srcObject=null
  viewer.reset();finger.reset();audience.reset()
  button.setAttribute('aria-pressed','false')
  button.title='开启人体、头部与手势感应 · 仅在本机处理'
  button.setAttribute('aria-label',button.title)
 }
 function error(e,message){
  const messages={
   NotAllowedError:'摄像头权限未获允许，请在浏览器和系统设置中允许相机',
   NotFoundError:'未找到摄像头，请检查连接',
   NotReadableError:'无法读取摄像头，请检查其他应用是否正在使用',
   SecurityError:'此窗口限制相机访问，请在 Chrome 中打开此网页'
  }
  stop()
  status(message||messages[e.name]||'感应启动失败，请在独立 Chrome 窗口重新开启摄像头',10000)
  console.warn(e)
 }
 function ready(id){
  if(id!==epoch)return
  clearTimeout(watch);clearTimeout(stall)
  status('正在识别 · 请面向镜头')
  let recorded=-1,nextLight=0,lastFrame=performance.now()
  const activeWorker=worker
  function result(data){
   if(id!==epoch||worker!==activeWorker)return
   clearTimeout(watch)
   accept(data,performance.now())
   job=setTimeout(tick,17)
  }
  async function tick(){
   if(id!==epoch||worker!==activeWorker)return
   if(video.readyState<2||document.hidden||recorded===video.currentTime){
    if(!document.hidden&&performance.now()-lastFrame>2500){
     status('未收到摄像头画面，请检查相机后重新开启')
     if(video.paused)video.play().catch(()=>{})
    }
    job=setTimeout(tick,document.hidden?260:65);return
   }
   recorded=video.currentTime
   const time=performance.now()
   lastFrame=time
   if(time>nextLight){nextLight=time+950;try{checkLight()}catch{dark=false}}
   try{
    if(models){result(models.run(video,time));return}
    const frame=await createImageBitmap(video)
    if(id!==epoch||!worker||worker!==activeWorker){frame.close();return}
    watch=setTimeout(()=>fallback(id,'识别超时'),6000)
    worker.postMessage({frame,time},[frame])
   }catch(e){if(id===epoch)fallback(id,e)}
  }
  if(worker)worker.onmessage=({data})=>data.error?fallback(id,data.error):result(data)
  tick()
 }
 async function fallback(id,e){
  if(id!==epoch||loading)return
  if(models){error(e);return}
  loading=true;clearTimeout(job);clearTimeout(watch);worker?.terminate();worker=null
  status('正在切换本地识别模式…')
  console.warn('使用主线程感应',e)
  try{
   watch=setTimeout(()=>{if(id===epoch)error(Error('vision timeout'),'识别模型加载超时，请检查网络后重试')},90000)
   const model=await (await import('./vision.js?v=8')).createVision()
   if(id!==epoch){model.close();return}
   models=model;loading=false;ready(id)
  }catch(err){if(id===epoch)error(err)}
 }
 stop()
 button.onclick=async()=>{
  if(button.getAttribute('aria-pressed')==='true'){stop();note('已关闭摄像头');return}
  const id=++epoch
  button.setAttribute('aria-pressed','true')
  document.body.classList.add('sensing')
  status('正在请求摄像头权限…')
  stall=setTimeout(()=>status('请允许相机权限。如没有弹窗，请在 Chrome 中打开此网页'),7000)
  button.title='关闭人体、头部与手势感应';button.setAttribute('aria-label',button.title)
  try{
   if(!navigator.mediaDevices?.getUserMedia){
    error(Error('getUserMedia unavailable'),'此窗口无法访问相机，请用 Chrome 打开此网页')
    return
   }
   const media=await navigator.mediaDevices.getUserMedia({audio:false,video:{width:{ideal:640},height:{ideal:480},facingMode:'user'}})
   if(id!==epoch){media.getTracks().forEach(track=>track.stop());return}
   clearTimeout(stall)
   stream=media
   media.getVideoTracks()[0].onended=()=>{if(epoch===id)error(Error('track ended'),'摄像头已断开，请重新开启')}
   status('正在接收摄像头画面…')
   stall=setTimeout(()=>status('未收到画面，请检查摄像头或换用 Chrome'),4000)
   document.body.append(video);video.srcObject=media;await video.play()
   if(id!==epoch)return
   clearTimeout(stall)
   status('正在载入人体与手势模型，首次开启请稍候…')
   watch=setTimeout(()=>fallback(id,'模型加载超时'),90000)
   try{
    worker=new Worker(new URL('./vision-worker.js?v=8',import.meta.url))
    worker.onmessage=({data})=>data.ready?ready(id):fallback(id,data.error)
    worker.onerror=e=>{e.preventDefault();fallback(id,e.message)}
    worker.postMessage({})
   }catch(e){fallback(id,e)}
  }catch(e){if(id===epoch)error(e)}
 }
 addEventListener('pagehide',stop)
 return viewer
}
