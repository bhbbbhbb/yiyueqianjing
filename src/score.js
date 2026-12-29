// User-provided MP3s, in scene order. Cue in seconds, end of useful
// tail, overlap on repeat, and relative trim in dB. Keep the files intact.
const tracks=[null,
 [18.40,136.6,5.4, 0],   // 水调歌头
 [ 0.00, 90.5,4.6,-4.8], // 太常引
 [ 9.60, 93.7,6.0,-1.6], // 峨眉山月歌
 [ 0.00, 54.2,3.4,-6.5], // 出塞
 [ 0.22, 78.0,4.1, 0],   // 暮江吟
 [ 1.45, 94.2,4.8,-.5],  // 相见欢
 [ 2.00,228.7,5.2,-3.3]  // 塞下曲
]
function ease(x){
 x=Math.max(0,Math.min(1,x))
 return x*x*(3-2*x)
}
const curve=fn=>Float32Array.from({length:96},(_,i)=>fn(Math.PI*.5*i/95))
const rise=curve(Math.sin),fall=curve(Math.cos)
const gain=(c,out,level)=>{
 const g=c.createGain()
 g.gain.value=level
 g.connect(out)
 return g
}

// A shared decoded buffer, with only one more pass scheduled ahead.
// The sample clock keeps the overlap continuous even at low visual FPS.
class Part{
 constructor(c,bus,buffer,i){
  const [start,end,overlap,db]=tracks[i]
  const length=Math.min(end,buffer.duration)-start
  if(length<2*overlap)throw Error('第 '+i+' 景配乐文件不完整')
  this.mix=gain(c,bus,0)
  this.trim=10**(db/20)
  this.sources=new Set()
  const schedule=(when,first)=>{
   const env=gain(c,this.mix,1)
   const src=c.createBufferSource()
   src.buffer=buffer;src.connect(env)
   if(!first)env.gain.setValueCurveAtTime(rise,when,overlap)
   env.gain.setValueCurveAtTime(fall,when+length-overlap,overlap)
   this.sources.add(src)
   src.onended=()=>{
    src.disconnect();env.disconnect()
    if(this.sources.delete(src))schedule(when+2*(length-overlap),false)
   }
   src.start(when,start,length)
  }
  const at=c.currentTime+.016
  schedule(at,true)
  schedule(at+length-overlap,false)
 }
 stop(){
  for(const s of this.sources){s.onended=null;s.stop();s.disconnect()}
  this.sources.clear();this.mix.disconnect()
 }
}
export class Soundscape{
 constructor(button,note){
  this.button=button;this.note=note;this.parts=new Map()
  this.enabled=false;this.auto=true;this.active=1;this.last=-1
  this.targets=new WeakMap()
  button.onclick=()=>this.enable(!this.enabled)
  const unlock=e=>{
   if(e.metaKey||e.ctrlKey||e.altKey||e.repeat)return
   if(e.type==='keydown'&&e.key.toLowerCase()==='m'){
    e.preventDefault();button.click();return
   }
   if(button.contains(e.target))return
   if(e.type==='keydown'&&!['c','f','p',' ','arrowleft','arrowright'].includes(e.key.toLowerCase()))return
   if(this.auto)this.enable(true)
   else if(this.enabled&&this.ctx?.state!=='running')this.ctx?.resume().catch(()=>{})
  }
  addEventListener('pointerdown',unlock)
  addEventListener('pointerup',e=>{if(e.pointerType==='touch')unlock(e)})
  addEventListener('keydown',unlock)
  document.addEventListener('visibilitychange',()=>this.volume())
  addEventListener('pagehide',()=>this.ctx?.suspend().catch(()=>{}))
  addEventListener('pageshow',()=>this.volume())
 }
 init(){
  const c=new (window.AudioContext||window.webkitAudioContext)()
  const limiter=c.createDynamicsCompressor()
  limiter.threshold.value=-5;limiter.knee.value=4;limiter.ratio.value=8
  limiter.attack.value=.005;limiter.release.value=.25
  limiter.connect(c.destination)
  this.master=gain(c,limiter,0)
  this.dry=gain(c,this.master,1)
  this.tone=c.createBiquadFilter()
  this.tone.type='lowpass';this.tone.Q.value=-3;this.tone.frequency.value=18500
  this.tone.connect(this.dry)
  // Only the scene recording feeds the reflections. Two damped paths
  // leave a soft tail as the lettering breaks up or the landscape recedes.
  this.send=gain(c,this.master,0)
  for(const seconds of [.181,.289]){
   const delay=c.createDelay(1),filter=c.createBiquadFilter()
   delay.delayTime.value=seconds
   filter.type='lowpass';filter.frequency.value=2950
   this.tone.connect(delay);delay.connect(filter)
   const feedback=gain(c,delay,.25)
   filter.connect(feedback);filter.connect(this.send)
  }
  this.ctx=c
 }
 enable(on){
  this.auto=false
  try{
   if(!this.ctx)this.init()
   this.enabled=on
   this.button.setAttribute('aria-pressed',String(on))
   const label=on?'静音':'开启配乐'
   this.button.title=label+' · M';this.button.setAttribute('aria-label',label)
   this.volume()
   if(on)this.prepare(this.active)
  }catch(e){this.failed(e)}
 }
 volume(){
  if(!this.ctx)return
  const c=this.ctx,on=this.enabled&&!document.hidden
  clearTimeout(this.pause)
  if(on)c.resume().catch(e=>this.failed(e))
  this.master.gain.setTargetAtTime(on ? .77 : 0,c.currentTime,on ? .54 : .085)
  if(!on)this.pause=setTimeout(()=>c.suspend().catch(()=>{}),640)
 }
 failed(e){
  console.warn('配乐未能启动',e)
  this.enabled=false
  this.button.setAttribute('aria-pressed','false')
  this.button.title='重新开启配乐 · M'
  this.button.setAttribute('aria-label','重新开启配乐')
  this.volume()
  this.note('配乐暂未启动，点击声音图标重试')
 }
 focus(i){
  this.active=i
  if(!this.enabled){
   for(const [id,e] of this.parts){
    if(id!==i){e.part?.stop();this.parts.delete(id)}
   }
  }
  this.prepare(i)
 }
 // Avoid submitting identical parameter events for hours at a time.
 target(param,value,now,tau){
  if(this.targets.get(param)===value)return
  this.targets.set(param,value)
  param.setTargetAtTime(value,now,tau)
 }
 prepare(i){
  if(!this.enabled||this.parts.has(i))return
  const entry={pending:true}
  this.parts.set(i,entry)
  const load=async()=>{
   const response=await fetch('assets/music/'+i+'.mp3')
   if(!response.ok)throw Error('配乐 '+i+' HTTP '+response.status)
   const data=await response.arrayBuffer()
   if(this.parts.get(i)!==entry)return
   const buffer=await this.ctx.decodeAudioData(data)
   if(this.parts.get(i)!==entry)return
   entry.part=new Part(this.ctx,this.tone,buffer,i)
   entry.pending=false
  }
  load().catch(e=>{
   if(this.parts.get(i)!==entry)return
   this.parts.delete(i);this.failed(e)
  })
 }
 mix(scene,trip,reading){
  const c=this.ctx
  if(!this.enabled||!c||document.hidden||c.state!=='running')return
  const now=c.currentTime
  if(now-this.last<.025)return
  this.last=now
  const next=trip?.to
  if(next)this.prepare(next)
  const p=trip?trip.elapsed/trip.duration:0
  const flight=Math.sin(Math.PI*p)**2
  const blend=this.parts.get(next)?.part?ease((p-.035)/.93):0
  const theta=blend*Math.PI*.5
  const ready=this.parts.get(scene)?.part
  // Drive both gains from actual flight progress, including reverse and skips.
  for(const [i,e] of this.parts){
   if(i!==scene&&i!==next){
    if(e.pending){this.parts.delete(i);continue}
    if(!ready)continue
    if(e.until===undefined){
     this.target(e.part.mix.gain,0,now,.085)
     e.until=now+.65
    }
    if(now>=e.until){e.part.stop();this.parts.delete(i)}
    continue
   }
   if(e.pending)continue
   e.until=undefined
   const level=i===scene?Math.cos(theta):Math.sin(theta)
   this.target(e.part.mix.gain,level*e.part.trim,now,trip ? .065 : .23)
  }
  // Poetry opens into a quieter, less bright space. On dismissal the
  // direct sound returns over the same interval as the departing grains.
  this.target(this.dry.gain,reading ? .69 : 1-.18*flight,now,reading ? .38 : .54)
  this.target(this.send.gain,.016+(reading ? .062 : 0)+flight*.09,now,.25)
  this.target(this.tone.frequency,reading?5800:18500-13700*flight,now,reading ? .38 : .45)
 }
}
