// Coordinates stay in camera space until the final mirror for the seven bays.
const grace=1200
// Positions are fractions of the mirrored field of view. The hold clock
// starts on the first full frame, independent of who is in front of the lens.
const pace={hold:5500,travel:.23,release:.20,confirm:800,entry:1200,filter:180}
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b))
// Keep shoulder tracking authoritative. If a viewer is close enough to
// crop out their shoulders, associate by nose and continue with a face anchor.
export function anchors(people,faces){
 const result=people.slice(0,4)
 for(const f of faces){
  if(result.length>=4)break
  if(result.some(p=>Math.hypot(f.x-p.nose.x,f.y-p.nose.y)<Math.max(.105,p.w*.58,f.w*.75)))continue
  result.push({x:f.x,y:Math.min(1,f.y+f.w*1.35),w:Math.min(1,f.w*2.25),
   nose:f,wrists:[],faceOnly:true})
 }
 return result
}
export class Audience {
 constructor(){
  this.visibleSince=-Infinity
  this.reset()
 }
 presented(now){
  this.visibleSince=now
  this.still=null;this.used=false;this.farSince=null
 }
 // Snapshot the position that selected this scene. Do not slide the
 // baseline with the visitor during the passage, or slow walks disappear.
 selected(manual=false){
  this.anchor=this.owner?{x:this.x,zone:this.candidate}:null
  this.override=manual&&!!this.owner
  this.farSince=null
 }
 reset(){
  this.tracks=[];this.serial=0;this.owner=null;this.clearVisit()
 }
 clearVisit(){
  this.zone=0;this.candidate=0;this.still=null
  this.used=false;this.override=false;this.since=0
  this.anchor=null;this.farSince=null;this.lastSample=null;this.x=null
 }
 observe(people,now){
  this.tracks=this.tracks.filter(a=>now-a.time<=grace)
  // With at most four detections, match all tracks jointly. Predict through
  // crossings and prefer consistent scale over detector order or face size.
  let best=Infinity,matches=[]
  const memo=new Map()
  const visit=(n,taken,cost,path)=>{
   const key=n*16+taken
   if(cost>=best||cost>=memo.get(key))return
   memo.set(key,cost)
   if(n===this.tracks.length){best=cost;matches=path.slice();return}
   const a=this.tracks[n],dt=Math.min(.43,(now-a.time)/1000)
   const gate=.088+.35*dt+.17*a.w
   for(let j=0;j<people.length;j++){
    if(taken&(1<<j))continue
    const b=people[j]
    let dist=Math.hypot(a.x+dt*a.vx-b.x,.6*(a.y-b.y))+.063*Math.abs(Math.log(b.w/a.w))
    if((a.faceOnly||b.faceOnly)&&a.nose&&b.nose){
     dist=Math.min(dist,Math.hypot(a.nose.x+dt*a.vx-b.nose.x,.7*(a.nose.y-b.nose.y)))
    }
    if(dist>gate)continue
    path[n]=j;visit(n+1,taken|(1<<j),cost+dist/gate,path)
   }
   path[n]=-1;visit(n+1,taken,cost+1,path)
  }
  visit(0,0,0,[])
  for(const [j,b] of people.entries()){
   const index=matches.indexOf(j)
   if(index<0){
    this.tracks.push({...b,id:++this.serial,time:now,vx:0})
   }else{
    const a=this.tracks[index],dt=Math.max(1,now-a.time)
    const vx=clamp((b.x-a.x)*1000/dt,-1,1)
    Object.assign(a,b,{faceOnly:!!b.faceOnly,time:now,vx:.44*a.vx+.56*vx})
   }
  }
  const lead=this.tracks[0]||null
  if(lead!==this.owner){this.owner=lead;this.clearVisit()}
  if(!lead||lead.time!==now)return null
  const x=clamp(1-lead.x,0,.999999)
  const gap=this.lastSample===null||now-this.lastSample>470
  if(gap){
   this.x=x;this.still=null;this.farSince=null;this.arrival=now
  }else{
   this.x+=(x-this.x)*(1-Math.exp(-(now-this.lastSample)/pace.filter))
  }
  this.lastSample=now
  let region=1+Math.floor(this.x*7)
  if(this.zone&&Math.abs(this.x*7-this.zone+.5)<.61)region=this.zone
  if(gap||region!==this.candidate){
   this.candidate=region;this.since=now
  }
  if(now-this.since>=250)this.zone=region
  const a=this.still
  if(!a||Math.abs(x-a.x)>.025||Math.abs(lead.y-a.y)>.04||Math.abs(Math.log(lead.w/a.w))>.17){
   this.still={x,y:lead.y,w:lead.w,time:now}
  }
  if(this.anchor){
   const travel=Math.abs(this.x-this.anchor.x)
   const threshold=this.farSince===null?pace.travel:pace.release
   if(Math.abs(region-this.anchor.zone)>=2&&travel>=threshold){
    this.farSince??=now
   }else this.farSince=null
  }
  return lead
 }
 action(now,scene,blocked){
  if(!this.owner||now-this.owner.time>grace)return 'empty'
  if(blocked||now-this.owner.time>370)return
  if(!this.anchor&&this.candidate===scene)this.selected()
  const settled=this.zone===this.candidate&&this.lastSample-this.since>=250
  const canSwitch=now-this.visibleSince>=pace.hold
  // First arrival may enter at any of the seven bays. Later choices
  // depend on sustained net displacement, never accumulated path length.
  if(!this.anchor){
   const arrival=Math.abs(this.candidate-scene)>=2?this.arrival:this.since
   if(canSwitch&&settled&&this.lastSample-arrival>=pace.entry)return this.zone
   return
  }
  if(this.farSince!==null&&this.candidate!==scene){
   if(!canSwitch||!settled||this.lastSample-this.farSince<pace.confirm)return
   // A walk toward an edge often reaches bay 2 or 6 just as the hold
   // expires. Allow a pause there, or let the visitor finish the walk.
   const nearEnd=this.zone===6&&this.anchor.zone<6||this.zone===2&&this.anchor.zone>2
   if(nearEnd&&(!this.still||this.lastSample-this.still.time<650))return
   return this.zone
  }
  if(this.override&&this.farSince!==null&&this.candidate===scene&&settled&&this.lastSample-this.farSince>=pace.confirm)this.selected()
  if(!this.override&&!this.used&&this.still&&this.lastSample-this.still.time>=3000)return 'read'
 }
 manual(){this.selected(true)}
}
