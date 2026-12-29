// A classic worker also supports importScripts used by the bundled WASM loader.
let models
self.onmessage=async({data})=>{
 const {frame,time}=data
 try{
  if(!frame){
   models=await (await import('./vision.js?v=8')).createVision()
   self.postMessage({ready:true})
  }else self.postMessage(models.run(frame,time))
 }catch(error){self.postMessage({error:String(error)})}
 finally{frame?.close()}
}
