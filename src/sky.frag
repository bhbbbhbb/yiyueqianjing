in vec2 uv;
out vec4 col;
void main(){
 vec2 p=screen(uv),q=p-moon.xy;
 float r=length(q)/moon.z;
 float lum=.5+.5*sun.y;
 float phase=.14+lum*.86;
 vec3 light=mix(vec3(1.),tint,.48);
 vec2 sp=p-shift+cam.xy*.09;
 float mist=fbm(sp*vec2(4.,13.)+vec2(-t*.052,0.));
 float cirrus=fbm(sp*vec2(9.,51.)+mist*2.+vec2(t*.08,0.));
 float a=exp(-sq((p.y-.08+.12*mist)/.29));
 vec3 c=vec3(.005,.006,.011)+light*(.082*a*mist+(.28*cirrus*cirrus)*a*mist);
 float beams=noise2(vec2(atan(q.x,q.y)*26.+.1*t,2.))*.45+noise2(vec2(atan(q.x,q.y)*7.+.06*t,1.))*.55;
 c+=light*phase*(.097*beams*exp(-length(q)*2.8)+.16*exp(-r*.59))*(.42+mist);
 if(scene==5)c+=tint*(.15+.13*cirrus)*exp(-abs(p.y-.091+.02*p.x)*16.);
 if(scene==2||scene==7){
  float s=fbm(sp*vec2(5.,23.)+vec2(t*.17,mist));
  c+=light*.19*s*s*exp(-sq((p.y+.06)/.22));
 }
 if(scene==2&&p.y>-.36){
  // Integrate a turbulent stratum along the perspective ray.
  float optical=0.;
  vec2 dir=p-shift;
  for(int j=0;j<10;j++){
   float depth=.43+.48*float(j);
   vec3 pos=cam+vec3(dir*depth,depth);
   vec2 st=pos.xz*vec2(1.7,2.1)+vec2(.082*t,.24*t);
   float w=noise2(st)+.31*noise2(st*2.7)+.14*noise2(st*6.3);
   float channel=h*exp(-sq(pos.x/(.56+depth*.108)));
   float dh=pos.y-.36+.054*pos.z+.34*(w-.72)-.31*channel;
   optical+=exp(-sq(dh/.138))*sq(w)*.19;
  }
  c+=light*(1.-exp(-optical))*(.185+.17*beams);
 }
 // Leave the unlit portion entirely open to the moving sky.
 float edge=abs(r-1.);
 if(scene==7){
  c+=visibleMoon*light*.032*exp(-edge*8.);
  if(r<1.015){
   float maria=textureLod(moonMap,.5+q/moon.z*.21,0.).g;
   vec3 m=light*(.012+maria*.021+.115*exp(-edge*51.));
   c=mix(c,m,visibleMoon*(1.-smoothstep(.992,1.006,r)));
  }
 }else{
  vec2 s=q/moon.z;
  float k=quarter();
  float into=phaseDistance(s);
  float lit=smoothstep(-.018-.17*k,.017+.175*k,into);
  float outer=smoothstep(-.12,.12,into)*exp(-edge*6.);
  float inner=exp(-abs(into)*12.)*(1.-smoothstep(.98,1.07,r))*(1.-k);
  float haze=exp(-length(vec2(max(0.,-into),max(0.,r-1.)))*(4.-k));
  c+=visibleMoon*light*(.065*outer+.045*inner+.046*haze);
  if(r<1.02 && lit>0.){
   vec3 n=vec3(s,sqrt(max(0.,1.-r*r)));
   vec2 st=vec2(.5+atan(n.x,n.z)/TAU+.008*sin(t*.05),.5+asin(clamp(n.y,-1.,1.))/3.14159);
   float maria=textureLod(moonMap,st,0.).g;
   c+=visibleMoon*light*lit*(1.-smoothstep(.975,1.011,r))*(.04+.22*sq(maria));
  }
 }
 col=vec4(mix(c,vec3(.004,.006,.009),fly),1.);
}
