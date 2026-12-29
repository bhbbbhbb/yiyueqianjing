// The DOM is always the readable type. Its actual glyphs provide the end
// positions for grains, so a font fallback or change of aspect stays aligned.
const tau=2*Math.PI
const clamp=x=>Math.min(1,Math.max(0,x))
const ease=x=>clamp(x)**2*(3-2*clamp(x))
const idle=[0,0,0,0]
export class Verse{
 constructor(poem){
  this.poem=poem
  this.layer=document.createElement('canvas')
  this.layer.id='verse-light'
  this.layer.setAttribute('aria-hidden','true')
  poem.after(this.layer)
  this.ctx=this.layer.getContext('2d')
  this.layer.hidden=true
  this.live=false
 }
 change(enter,scene,color){
  this.enter=enter;this.scene=scene;this.color=color
  this.live=true
  this.sample()
  this.start=performance.now()
  this.layer.hidden=false
 }
 sample(){
  this.w=innerWidth;this.h=innerHeight
  const ratio=Math.min(2,devicePixelRatio,Math.sqrt(3800000/(this.w*this.h)))
  this.layer.width=Math.round(this.w*ratio);this.layer.height=Math.round(this.h*ratio)
  this.ctx.setTransform(ratio,0,0,ratio,0,0)
  const surface=document.createElement('canvas')
  surface.width=surface.height=64
  const ink=surface.getContext('2d',{willReadFrequently:true})
  ink.textBaseline='middle';ink.textAlign='center';ink.fillStyle='white'
  const nodes=this.poem.querySelectorAll('span')
  const count=Math.min(260,Math.ceil(10500/nodes.length))
  this.dots=[]
  const box=this.poem.getBoundingClientRect()
  this.x=box.left+box.width*.5;this.y=box.top+box.height*.5
  for(const node of nodes){
   const r=node.getBoundingClientRect(),css=getComputedStyle(node)
   const size=parseFloat(css.fontSize)
   const x=r.left+r.width/2,y=r.top+(r.height-parseFloat(css.letterSpacing))/2
   ink.clearRect(0,0,64,64);ink.font='56px '+css.fontFamily
   ink.fillText(node.textContent,32,32)
   const pixels=ink.getImageData(0,0,64,64).data,mask=[]
   for(let j=3;j<pixels.length;j+=4)if(pixels[j]>77)mask.push(j>>2)
   if(!mask.length)continue
   const delay=parseFloat(node.style.getPropertyValue('--wait'))/1000
   for(let j=0;j<count;j++){
    const p=mask[Math.floor(mask.length*Math.random())]
    this.dots.push([x+((p%64)-32)*size/56,y+((p>>6)-32)*size/56,delay,Math.random(),Math.random(),Math.random()])
   }
  }
 }
 frame(moon,scale,fly){
  if(!this.live)return idle
  const age=(performance.now()-this.start)/1000
  const enter=this.enter,life=enter?2.95:2.65
  if(age>life||fly>.95){
   this.live=false;this.layer.hidden=true;this.dots=null
   return idle
  }
  if(this.w!==innerWidth||this.h!==innerHeight)this.sample()
  const {w,h,ctx:c,scene:i}=this,k=h*scale
  const u=age/life,fade=ease(age/.24)*ease((life-age)/.62)*(1-fly)
  const mx=w*.5+k*moon[0],my=h*.5+k*moon[1]
  const size=Math.min(1.85,Math.max(.8,k/840))
  c.clearRect(0,0,w,h)
  c.globalCompositeOperation='lighter'
  const glow=(x,y,r,amount)=>{
   const g=c.createRadialGradient(x,y,0,x,y,r)
   g.addColorStop(0,this.color);g.addColorStop(.37,this.color+'54');g.addColorStop(1,this.color+'00')
   c.globalAlpha=amount*fade;c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
  }
  glow(mx,my,k*(.17+.31*u),enter?.23:.11)
  glow(this.x,this.y,k*(enter?.44-.17*u:.19+.38*u),.12)
  const clock=age*(enter?1:-1),curve=[0,-.145,-.2,.15,-.093,.21,-.13,.2][i]
  const wind=[0,.25,-.39,.16,-.49,.21,-.21,.48][i]
  // A narrow bundle of filaments travels along the crest. The leading
  // points and the trailing lines share a curve, tapering at both ends.
  const q=ease(age/(enter?2.22:2.36))
  const destX=[0,.55,.09,.38,.16,.65,.13,.88][i]*w
  const destY=[0,.76,.24,.69,.65,.64,.21,.83][i]*h
  const startX=enter?mx:this.x,startY=enter?my:this.y
  const endX=enter?this.x:destX,endY=enter?this.y:destY
  const normal=Math.atan2(endY-startY,endX-startX)+Math.PI/2
  const nx=Math.cos(normal),ny=Math.sin(normal)
  const ribbon=fade*Math.sin(Math.PI*q)
  if(ribbon>.01){
   const from=clamp(1.5*q-.61),to=clamp(q*1.6)
   for(let j=0;j<36;j++){
    const f=j/35-.5
    c.beginPath()
    for(let n=0;n<=56;n++){
     const a=from+(to-from)*n/56,bow=Math.sin(Math.PI*a)
     const flow=Math.sin(a*tau*(i===6?1.65:1)+clock*1.15+f*3)
     const offset=bow*k*(curve*.57+.065*flow+f*(.072+.053*Math.sin(8*a+clock))+.006*Math.sin(j*24+a*5))
     const x=startX+(endX-startX)*a+nx*offset
     const y=startY+(endY-startY)*a+ny*offset
     if(n===0)c.moveTo(x,y)
     else c.lineTo(x,y)
     if(n%3===0){
      const bead=size*(.7+.54*Math.cos(4*j+n*.58))
      c.globalAlpha=ribbon*.64*Math.sin(Math.PI*n/56)
      c.fillStyle=j%3?this.color:'#fffce9'
      c.fillRect(x,y,bead,bead)
     }
    }
    c.strokeStyle=j%4?this.color:'#fff7de'
    c.lineWidth=size*(j%5?.62:1.14)
    c.globalAlpha=ribbon*(.056+.12*Math.cos(f*Math.PI))
    c.stroke()
   }
  }
  // A rising wave travels from the moon to the calligraphy. At release,
  // each script follows the wind, a river eddy, a leaf spiral or snow.
  for(const [x,y,delay,a,b,d] of this.dots){
   const t=enter?(age-.59*delay-.39*d)/1.28:(age-.32*(1-delay)-.25*d)/1.58
   if(t<=0||t>=1.25)continue
   const progress=ease(t),v=enter?1-progress:progress
   const arc=Math.sin(Math.PI*v),q=a*tau
   let endX,endY,dx=0,dy=0
   if(enter){
    const radius=k*moon[2]*(.89+.37*b)
    endX=mx+radius*Math.cos(q+age)
    endY=my+radius*Math.sin(q+age)
    const band=Math.floor(a*5)-2
    dy=arc*k*(curve+.033*band+.028*Math.sin(tau*v+band+clock))
    dx=arc*k*.07*Math.sin(5*v+q*.15+clock)
   }else{
    endX=x+k*(wind+(.15+.48*d)*(a-.5))
    endY=y+k*(b-.5)*.64
    if(i===1){endY=h*.77+k*(b-.5)*.15;dy=-k*arc*(.26*b+.07)}
    if(i===2){endY=h*(.17+.43*b);dy=k*.11*arc*Math.sin(5*v+3*a)}
    if(i===3){endX=w*(.04+.92*a);endY=h*.68+k*(.07*Math.sin(7*a)+.075*b);dy=k*.16*arc*Math.sin(6*v+4*a)}
    if(i===4){dy=-k*arc*(.09+.16*b);endY=h*(.44+.4*b)}
    if(i===5){endY=h*(.54+.34*b);dy=-k*arc*(.17+.29*b);dx=.09*k*arc*Math.cos(q)}
    if(i===6){dx=k*.24*arc*Math.sin(v*6+q*.5);dy=k*.29*arc*Math.cos(v*6+q*.5)}
    if(i===7){endY=y+k*(.17+.52*b);dx=k*.055*arc*Math.sin(q+v*5)}
   }
   const zoom=1/(1-arc*(d-.35)*.48)
   const curl=arc*k*(.008+.044*d**5)
   const X=this.x+((x-this.x)+(endX-x)*v+dx+curl*Math.cos(q+clock))*zoom
   const Y=this.y+((y-this.y)+(endY-y)*v+dy+curl*Math.sin(q+clock))*zoom
   const alpha=fade*ease(t*6)*ease((1.22-t)*3.3)
   const r=(.72+d**6*1.44)*size*zoom
   c.fillStyle=b<.66?this.color:'#fff9e8'
   c.globalAlpha=alpha*(.36+.48*b)
   c.fillRect(X,Y,r,r)
   if(d>.982){
    c.globalAlpha=alpha*.094
    c.fillRect(X-r,Y-r,r*3,r*3)
   }
  }
  c.globalAlpha=1
  return [(this.x-w*.5)/k,(this.y-h*.5)/k,enter?u:-u,fade]
 }
}
