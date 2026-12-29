const read=async url=>{
 const r=await fetch(url).catch(()=>{throw Error('无法读取 '+url)})
 if(!r.ok)throw Error(url+' '+r.status)
 return r
}
export async function createRenderer(canvas){
 const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false,preserveDrawingBuffer:false})
 if(!gl)throw Error('此窗口未提供 WebGL 2')
 const {ARRAY_BUFFER,FRAMEBUFFER,TEXTURE_2D,RGBA,UNSIGNED_BYTE,RGBA8,HALF_FLOAT,RGBA16F}=gl
 const floating=gl.getExtension('EXT_color_buffer_float')||gl.getExtension('EXT_color_buffer_half_float')
 const files=['base.glsl','response.glsl','bridges.glsl','detail.glsl','passage.glsl','relief.vert','relief.frag','quad.vert','sky.frag','dust.vert','dust.frag','field.frag','blur.frag','final.frag']
 const src={}
 await Promise.all(files.map(async f=>src[f]=await (await read('src/'+f+'?v=8')).text()))
 src['dust.vert']=src['dust.vert'].replace('void main()',src['detail.glsl']+src['response.glsl']+src['bridges.glsl']+src['passage.glsl']+'\nvoid main()')
 const programs={}
 for(let name of ['sky','dust','relief','field','blur','final']){
  const w=gl.createProgram()
  for(let [type,file] of [[gl.VERTEX_SHADER,name==='dust'||name==='relief'?name+'.vert':'quad.vert'],[gl.FRAGMENT_SHADER,name+'.frag']]){
   const s=gl.createShader(type)
   gl.shaderSource(s,'#version 300 es\n'+src['base.glsl']+'\n'+src[file])
   gl.compileShader(s)
   if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(file+' 编译失败（'+gl.getShaderInfoLog(s)+'）')
   gl.attachShader(w,s)
   gl.deleteShader(s)
  }
  gl.linkProgram(w)
  if(!gl.getProgramParameter(w,gl.LINK_STATUS))throw Error(name+' 着色器链接失败（'+gl.getProgramInfoLog(w)+'）')
  const uniforms={}
  for(let i=0;i<gl.getProgramParameter(w,gl.ACTIVE_UNIFORMS);i++){
   const {name,type}=gl.getActiveUniform(w,i)
   uniforms[name]=[type,gl.getUniformLocation(w,name)]
  }
  programs[name]={w,uniforms}
 }
 function texture(w,h,data,repeat=false,hdr=false){
  const id=gl.createTexture()
  gl.bindTexture(TEXTURE_2D,id)
  for(const flag of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(TEXTURE_2D,flag,repeat?gl.REPEAT:gl.CLAMP_TO_EDGE)
  for(const flag of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(TEXTURE_2D,flag,gl.LINEAR)
  gl.texImage2D(TEXTURE_2D,0,hdr?RGBA16F:RGBA8,w,h,0,RGBA,hdr?HALF_FLOAT:UNSIGNED_BYTE,data)
  return id
 }
 function target(w,h,hdr=false){
  const fb=gl.createFramebuffer(),id=texture(w,h,null,false,hdr&&floating)
  gl.bindFramebuffer(FRAMEBUFFER,fb)
  gl.framebufferTexture2D(FRAMEBUFFER,gl.COLOR_ATTACHMENT0,TEXTURE_2D,id,0)
  if(gl.checkFramebufferStatus(FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('GPU 帧缓冲不可用')
  return {w,h,fb,id}
 }
 const noiseMap=texture(256,256,Uint8Array.from({length:256*256*4},()=>Math.random()*256),true)
 const map=new Image();map.src='assets/moon.jpg'
 await map.decode().catch(()=>{throw Error('无法读取月面纹理')})
 const moonMap=texture(map.width,map.height,map)
 const tiles=await (await read('assets/parts.json')).json()
 const baseCount=620000
 let buffers={},loading={},parts={},rearCount={}
 const load=i=>loading[i]??=(async()=>{
  const data=await (await read('assets/'+i+'.bin')).arrayBuffer()
  if(data.byteLength<baseCount*8||data.byteLength%8)throw Error('第 '+i+' 景点云文件不完整')
  const b=gl.createBuffer()
  gl.bindBuffer(ARRAY_BUFFER,b)
  gl.bufferData(ARRAY_BUFFER,data,gl.STATIC_DRAW)
  buffers[i]=b
  rearCount[i]=data.byteLength/8-baseCount
  parts[i]=await Promise.all((tiles[i]||[]).map(async ([l,u,r,b,baseZ],part)=>{
   const im=new Image();im.src='assets/part'+i+'-'+part+'.png';await im.decode()
   return {bounds:[l/500-1,u/500-.5,r/500-1,b/500-.5],part,baseZ,source:texture(im.width,im.height,im)}
  }))
 })().catch(e=>{delete loading[i];throw e})
 let flow=target(256,144,true),swap=target(256,144,true)
 let frame,blur1,blur2,params
 function draw(name,dest,extra={},count=0,first=0){
  const {w,uniforms}=programs[name]
  gl.useProgram(w)
  gl.bindFramebuffer(FRAMEBUFFER,dest?.fb||null)
  gl.viewport(0,0,dest?.w||canvas.width,dest?.h||canvas.height)
  let slot=0
  for(let key in uniforms){
   const [type,loc]=uniforms[key],v=extra[key]??params[key]??params[key.split('[')[0]]
   switch(type){
    case gl.SAMPLER_2D:gl.activeTexture(gl.TEXTURE0+slot);gl.bindTexture(TEXTURE_2D,v);gl.uniform1i(loc,slot++);break
    case gl.INT:gl.uniform1i(loc,v);break
    case gl.FLOAT:gl.uniform1f(loc,v);break
    case gl.FLOAT_VEC2:gl.uniform2fv(loc,v);break
    case gl.FLOAT_VEC4:gl.uniform4fv(loc,v);break
    case gl.FLOAT_VEC3:gl.uniform3fv(loc,v);break
   }
  }
  gl.drawArrays(count?gl.POINTS:gl.TRIANGLES,first,count||(name==="relief"?64*40*6:3))
 }
 function check(){
  const w=canvas.width,h=canvas.height
  if(gl.isContextLost())throw Error("图形上下文已丢失")
  if(frame?.w!==w||frame.h!==h){
   if(frame)for(let obj of [frame,blur1,blur2]){gl.deleteFramebuffer(obj.fb);gl.deleteTexture(obj.id)}
   frame=target(w,h,true);blur1=target(Math.ceil(w/4),Math.ceil(h/4));blur2=target(blur1.w,blur1.h)
  }
 }
 function render(state){
  if(gl.isContextLost())return
  const w=canvas.width,h=canvas.height
  check()
  params={...state,res:[w,h],field:flow.id,moonMap,noiseMap}
  if(floating){
   draw('field',swap)
   ;[flow,swap]=[swap,flow]
   params.field=flow.id
  }
  draw('sky',frame)
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE)
  gl.bindBuffer(ARRAY_BUFFER,buffers[state.scene])
  gl.enableVertexAttribArray(0)
  gl.vertexAttribPointer(0,4,gl.UNSIGNED_SHORT,false,0,0)
  const counts=[baseCount,145000,6300,52000,42400,5200,112000]
  if(state.scene===6 && state.activeStroke)counts.push(14400)
  counts.forEach((n,band)=>draw('dust',frame,{band},Math.floor(n*state.density)))
  // Hidden terrain is outside the shared particle IDs used by the 21 passages.
  const rear=Math.floor(rearCount[state.scene]*state.density)
  if(rear && state.fly<.98)draw('dust',frame,{band:0},rear,baseCount)
  gl.disableVertexAttribArray(0)
  gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA)
  for(let part of parts[state.scene])draw('relief',frame,part)
  gl.disable(gl.BLEND)
  draw('blur',blur1,{source:frame.id,axis:[1.28/blur1.w,0],first:1})
  draw('blur',blur2,{source:blur1.id,axis:[0,1.28/blur1.h],first:0})
  draw('final',null,{source:frame.id,glow:blur2.id})
 }
 // Read the completed frame before the browser discards the drawing buffer.
 // Two strips cover terrain and sky even in portrait and dark-moon scenes.
 function hasImage(){
  if(gl.isContextLost())return false
  const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight
  if(!w||!h)return false
  const row=new Uint8Array(w*4)
  for(const y of [.4,.68]){
   gl.readPixels(0,Math.floor(y*h),w,1,RGBA,UNSIGNED_BYTE,row)
   for(let j=0;j<row.length;j+=4)if(Math.max(row[j],row[j+1],row[j+2])>20)return true
  }
  return false
 }
 return {load,render,check,hasImage}
}
