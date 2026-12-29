import {Verse} from './verse.js?v=8'
import {tracking} from './tracking.js?v=10'
import {Soundscape} from './score.js?v=10'
const $=s=>document.querySelector(s)
export function setup(scenes,go){
 const body=document.body,moon=$('#moon'),poem=$('#poem')
 let sleeper,toast,reading=false,active=0,first=true
 function note(msg){
  $('#note').textContent=msg;$('#note').classList.add('on')
  clearTimeout(toast);toast=setTimeout(()=>$('#note').classList.remove('on'),3300)
 }
 function wake(){
  clearTimeout(sleeper)
  body.classList.remove('sleep')
  sleeper=setTimeout(()=>body.classList.add('sleep'),5700)
 }
 const score=new Soundscape($('#sound'),note)
 const tracker=tracking($('#camera'),note)
 const verse=new Verse(poem)
 let reader=null,deadline=0
 function read(value,owner=null){
  if(value===reading||value&&body.classList.contains('flight'))return
  if(!owner&&value&&tracker.audience.owner)tracker.audience.used=true
  reader=value?owner:null
  deadline=reader?performance.now()+(active===1?12000:8000):0
  verse.change(value,active,scenes[active-1].accent)
  reading=value
  body.classList.toggle('reading',value)
  poem.setAttribute('aria-hidden',String(!value))
  moon.dataset.label=value?'':'点月读诗'
  moon.setAttribute('aria-expanded',String(value))
  $('#note').classList.remove('on')
  wake()
 }
 function focus(i){
  active=i
  score.focus(i)
  const s=scenes[i-1]
  document.documentElement.style.setProperty('--ink',s.accent)
  $('#caption i').textContent='壹贰叁肆伍陆柒'[i-1];$('#caption span').textContent=s.title
  $('nav').querySelectorAll('button').forEach((b,j)=>b.setAttribute('aria-current',String(i===j+1)))
  poem.replaceChildren()
  poem.style.left=[0,68,34,68,70,26,31,34][i]+'%'
  poem.style.top='47%'
  ;[s.poemTitle,s.author,...s.poem].forEach((line,j)=>{
   const div=document.createElement('div')
   div.className=j===0?'title':j===1||i===1&&j===2?'small':''
   ;[...line].forEach((ch,k)=>{
    const span=document.createElement('span');span.textContent=ch
    span.style.setProperty('--wait',(j*75+k*29)+'ms');div.append(span)
   })
   poem.append(div)
  })
  moon.setAttribute('aria-label',s.phase+' · '+s.poemTitle)
  moon.dataset.label='点月读诗'
 }
 for(let s of scenes){
  const b=document.createElement('button')
  b.setAttribute('aria-label',s.title+' · '+s.phase);b.dataset.label=s.title
  const a=s.angleDegrees*Math.PI/180
  const orient=Math.sin(a)>0?1:0
  const curve=(s.id===3||s.id===4)?2.15:Math.abs(Math.cos(a))*10
  const path='M11 1 A10 10 0 0 '+orient+' 11 21 A'+curve+' 10 0 0 '+(Math.cos(a)>.01?orient:1-orient)+' 11 1Z'
  b.innerHTML='<svg viewBox="0 0 22 22">'+(s.id===7?'<circle cx="11" cy="11" r="10" fill="#25282d" stroke="#e2dfd9" stroke-opacity=".55" stroke-width=".8"/>':'')+'<path d="'+path+'" fill="#f6f2e7"/></svg>'
  b.onclick=()=>s.id===active?read(!reading):go(s.id)
  $('nav').append(b)
 }
 async function full(){
  try{
   if(document.fullscreenElement)await document.exitFullscreen()
   else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen()
   else if(document.documentElement.webkitRequestFullscreen)document.documentElement.webkitRequestFullscreen()
   else note('请使用浏览器全屏模式')
  }catch{note('请使用浏览器全屏模式')}
 }
 $('#full').onclick=full
 document.onfullscreenchange=()=>{
  const on=!!document.fullscreenElement
  $('#full').title=on?'退出全屏 · F':'全屏 · F'
  $('#full svg path').setAttribute('d',on?'M3 9H9V3M15 3V9H21M21 15H15V21M9 21V15H3':'M3 9V3H9M15 3H21V9M21 15V21H15M9 21H3V15')
 }
 addEventListener('keydown',e=>{
  if(e.metaKey||e.ctrlKey||e.altKey||e.repeat)return
  wake()
  if(e.key==='ArrowLeft')go(active===1?7:active-1)
  if(e.key==='ArrowRight')go(active%7+1)
  if(e.key==='Escape')read(false)
  if(e.key.toLowerCase()==='f')full()
  if(e.key.toLowerCase()==='c')$('#camera').click()
  if(e.key.toLowerCase()==='p'||e.key===' '&&e.target===body){e.preventDefault();read(!reading)}
 })
 addEventListener('pointermove',wake);addEventListener('pointerdown',wake)
 moon.onclick=e=>{if(!e.detail)read(!reading)}
 wake()
 return {focus,note,score,tracker,read,wake,moon,verse,get reading(){return reading},
  get autoReading(){return !!reader},get reader(){return reader},get deadline(){return deadline},
  flight(value){read(false);body.classList.toggle('flight',value);wake()},
  setMoon(x,y,r,disabled){
   moon.style.cssText='left:'+x+'px;top:'+y+'px;width:'+2*r+'px;height:'+2*r+'px'
   moon.hidden=disabled
   if(first){first=false;setTimeout(()=>{if(!$('#note').classList.contains('on')&&!reading&&!body.classList.contains('flight')&&$('#camera').getAttribute('aria-pressed')!=='true')note('点月读诗　·　长按入境　·　右下角开启感应')},650)}
  }}
}
