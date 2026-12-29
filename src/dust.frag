in vec3 light;
in vec3 shape;
out vec4 col;
void main(){
 vec2 p=gl_PointCoord*2.-1.;
 float r=dot(p,p);
 float w=max(0.,exp(-r*3.45)-.031);
 if(shape.x>.5){
  vec2 q=rot(shape.y)*p;
  if(shape.x<1.5){
   q.y*=1.53+.42*sin(shape.y*2.);
   float phi=atan(q.y,q.x);
   float rim=scene==1?.68+.24*cos(4.*phi):.62+.24*cos(5.*phi)+.06*sin(17.*phi);
   float ink=1.-smoothstep(rim-.17,rim,length(q));
   w=mix(ink*(.84-.3*r)+w,w,shape.z);
  }else if(shape.x<2.5)w=exp(-sq(q.y*5.)-sq(q.x*1.9));
  else{
   float glint=exp(-sq(length(q-vec2(-.24,.26))/.255));
   float arc=exp(-sq((length(q)-.61)/.16))*smoothstep(-.2,.68,-q.y);
   w=mix(.63*w+.88*glint+.56*arc,exp(-r*2.95),shape.z);
  }
 }
 col=vec4(max(light*w,vec3(0.)),1.);
}
