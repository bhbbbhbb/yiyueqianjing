// Reduce poses to anonymous body anchors and hand/face association points.
// Neither video frames nor biometric identities are retained.
function body(m){
 const [l,r]=[m[11],m[12]]
 if(Math.min(l.visibility,r.visibility)<.4)return null
 const hip=Math.min(m[23].visibility,m[24].visibility)>.55 ? .26 : 0
 const x=(l.x+r.x)*(1-hip)/2+(m[23].x+m[24].x)*hip/2
 const y=(l.y+r.y)*.5,w=Math.max(.04,Math.hypot(l.x-r.x,l.y-r.y))
 if(x<-.05||x>1.05||y<0||y>1.2)return null
 return {x,y,w,nose:{x:m[0].x,y:m[0].y},
  wrists:[m[15],m[16]].filter(p=>p.visibility>.36).map(({x,y})=>({x,y}))}
}
export async function createVision(){
 const {FaceDetector,HandLandmarker,PoseLandmarker}=await import('../assets/vision/vision_bundle.js')
 const asset=name=>new URL('../assets/'+name,import.meta.url).href
 const root=asset('vision/vision_wasm_internal')
 const files={wasmLoaderPath:root+'.js',wasmBinaryPath:root+'.wasm'}
 const options=name=>({baseOptions:{modelAssetPath:asset(name),delegate:'CPU'},runningMode:'VIDEO'})
 let face,hand,pose
 function close(){face?.close();hand?.close();pose?.close()}
 try{
  pose=await PoseLandmarker.createFromOptions(files,{
   ...options('pose.task'),numPoses:4,minPoseDetectionConfidence:.43,minPosePresenceConfidence:.43,minTrackingConfidence:.5
  })
 }catch(e){console.warn('人体模型不可用',e)}
 try{
  face=await FaceDetector.createFromOptions(files,{...options('face.tflite'),minDetectionConfidence:.5})
 }catch(e){if(!pose)throw e;console.warn('人脸模型不可用',e)}
 try{
  hand=await HandLandmarker.createFromOptions(files,{
   ...options('hand.task'),numHands:3,minHandDetectionConfidence:.46,minHandPresenceConfidence:.47,minTrackingConfidence:.46
  })
 }catch(e){console.warn('手部模型不可用',e)}
 let previous=-Infinity
 return {
  run(image,time){
   let faces,people
   if(time-previous>=95){
    previous=time
    const w=image.videoWidth||image.width,h=image.videoHeight||image.height
    people=pose?pose.detectForVideo(image,time).landmarks.map(body).filter(Boolean):[]
    faces=face?face.detectForVideo(image,time).detections.map(({boundingBox:b})=>({
     x:(b.originX+b.width/2)/w,y:(b.originY+b.height/2)/h,w:b.width/w
    })):[]
   }
   const fingers=hand?hand.detectForVideo(image,time).landmarks.map(m=>({
    x:m[8].x,y:m[8].y,wrist:{x:m[0].x,y:m[0].y}
   })):[]
   return {faces,people,fingers}
  },close
 }
}
