// Close terrain, wake, leaf veins and storm systems. Coordinates are in world units.
vec3 detail(){
 float u=R.x,v=R.y,b=R.z,c=R.w;
 float side=c<.5?-1.:1.;
 hue=mix(tint,silver(),S.x);
 sizePx=1.64;
 float clock=t*.174;
 if(scene==2){
  float cycle=fract(v-clock);
  float z=.25+cycle*6.9;
  float valley=.34+.12*sin(2.6*z)+.17*z;
  float x=side*(valley+1.82*u)+.23*sin(z);
  float f=fbm(vec2(x*4.,z*2.3));
  float y=.63-(.4+f*.83)*sqrt(u)+.078*cos(z*2.3+side*3.)-.066*z;
  float light=pow(.5+.5*sin(y*102.+z*3.+x*1.3),9.);
  hue*=smoothstep(.19,.74,h)*(.23+.49*light)*sin(3.14159*cycle);
  if(b<.24){
   float lane=18.*u;
   x=side*(valley+.14+.047*lane)+.23*sin(z)+.035*S.z;
   y=.19+.11*sin(z+side*2.+t*.41+lane*.091)+.11*b-.036*z;
   hue*=.76*sin(u*3.14159265);
   if(b<.043){sizePx=7.;kind=2.;angle=atan(y,x);hue*=.4;}
  }
  return vec3(x,y,z+cam.z);
 }
 if(scene==3){
  float z=3.26+.16*sin(4.*t+u*3.)*.012;
  float x=-.443+.043*sin(t*.25);
  float k=fract(v+t*.185);
  float radius=.022+.33*k;
  float ang=u*TAU;
  float y=.061+.002*sin(1.4*t+.4);
  vec3 p=world(vec2(x,y),z);
  p+=vec3(cos(ang)*radius,.004*b,sin(ang)*radius*1.12);
  hue*=.033*(1.-k);
  if(c<.63){
   z=.51+v*3.65;
   float center=moon.x+.024*waves(vec2(z,b));
   x=z*(center+.118*(u-.5)+.07*sin(96.*z+t));
   y=.222+.007*waves(vec2(x,z));
   p=vec3(x,y,z);
   hue*=2.95*pow(.5+.5*cos(98.*z+1.7*t),4.);
  }
  return p;
 }
 if(scene==5){
  // Local frame along a bowed blade. Separate vein rows share a twisted cross section.
  float x=-.804+1.19*u;
  
  float y=-.219+.499*sq(x+.201)+.036*sq(x+.2)*x+.39*sq(min(x+.201,0.));
  y+=sway(x);
  float z=1.82-.35*(x-.024)-.23*sq(x-.24);
  float width=sin(3.14159*u)*.017;
  float vein=floor(13.*v)/12.-.5;
  y+=width*(vein+.14*(b-.5)+.12*cos(vein*5.));
  z+=width*(vein*1.5+.22*sq(vein));
  hue*=.027+.064*pow(abs(vein*2.),7.);
  hue*=.61+.45*sin(16.*x-1.39*t);
  return world(vec2(x,y),z);
 }
 if(scene==4){
  float z=2.62;
  float a=u*3.14159;
  float x=.654+.066*cos(a),y=.109-.069*sin(a);
  if(b<.56){x=.654+.066*side;y=.108+.089*u;}
  z+=.32*v;
  hue*=.022*(1.-v);
  vec3 p=vec3(x*2.62,y*2.62,z);
  float w=h*smoothstep(0.,.78,h);
  float phi=TAU*u+2.6*t;
  vec3 storm=vec3(.74+cos(phi)*(.41+v)+.39*sin(3.*v+t),.37-.63*v+.079*sin(4.*phi)+.093*b,2.25+sin(phi)*(.57+.72*v));
  hue=mix(hue,tint*(.072+.086*c),w);
  return mix(p,storm,w);
 }
 // Ribbons of falling grains. The inner surface opens as the observer moves in.
 float g=fract(v+t*(.044+.012*b));
 float z=.33+4.5*u;
 float x=(g-.5)*2.49;
 float n=c*12.;
 float y=.074+.081*sin(x*3.+.14*n-t*.41)+.037*sin(x*6.-t*.47);
 float swell=(S.y-.5)*(.012+.18*pow(b,6.));
 float k=sin(3.14159*g);
 if(scene==1){
  y=.14+.033*sin(x*6.+n*.08-t*.42)+.027*sin(x*4.+t*.41);
  hue*=vec3(1.63,1.11,.61)*.041*smoothstep(-.55,-.17,x);
 }else if(scene==6){
  y-=.19*cos(x*3.+t*.48+.13*n);
  hue*=.022;
 }else{
  y+=.014*n;
  hue*=.034;
 }
 y+=swell;
 vec3 p=world(vec2(x,y),z);
 float phi=2.*TAU*g+1.2*t;
 float radius=.36+.022*n+.047*b;
 vec3 q=vec3(radius*cos(phi),radius*.72*sin(phi)+swell,.5+3.61*g);
 if(scene==1)q=vec3(.88*cos(phi)+.053*n,.163*sin(phi*2.+n*.1)+swell,.94+.47*sin(phi));
 if(scene==6)q=vec3(.74*cos(phi)+.033*n,.38*sin(phi*1.5)+swell,1.03+.49*sin(phi));
 q.xy+=cam.xy;q.z+=cam.z;
 hue=mix(hue,mix(tint,silver(),b)*(.093+.17*pow(c,9.)),h)*k;
 if(scene==6){
  q.xy+=.088*(R.xy-.5);q.z+=.31*R.z;
  if(b>.9982){kind=1.;angle=t*2.+g*5.;sizePx=10.+11.*R.w;hue*=1.24;}
 }
 return mix(p,q,h);
}
