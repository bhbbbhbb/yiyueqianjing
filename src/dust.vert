layout(location=0) in vec4 packedPoint;
out vec3 light;
out vec3 shape;
uniform int band;
uniform float gesture;
uniform vec4 history[24];
vec3 hue;
float sizePx,blur,angle,kind;
vec4 R,S;
// Signed height from the same cliff profile used in bake.py, in source UVs.
float ledge(vec2 uv){
 float x=uv.x;
 float edge=x<.5?1.1-.1*x:
  x<.65?mix(1.05,.91,(x-.5)/.15):
  x<.743?mix(.91,.74,(x-.65)/.093):
  x<.785?mix(.74,.62,(x-.743)/.042):
  x<.84?mix(.62,.595,(x-.785)/.055):
  x<.9?mix(.595,.61,(x-.84)/.06):.61+.02*(x-.9);
 return uv.y-edge;
}
float valleyVisibility(vec2 uv,float z){
 // Intersect the eye ray with the undulating near face. Only the part of
 // the distant ridge uncovered by this view should contribute light.
 vec2 ray=(world(uv*vec2(2.,1.)-vec2(1.,.5),z).xy-cam.xy)/max(.04,z-cam.z);
 vec2 f=uv;
 for(int j=0;j<3;j++){
  float front=2.24-2.6*(f.y-.59)+.16*sin(f.x*17.+f.y*7.);
  f=(ray+(cam.xy-ray*cam.z)/max(.9,front))*vec2(.5,1.)+.5;
 }
 // Add exactly the share vacated by the forward layer. Even a small
 // lateral shift reveals grains; at rest the extra layer contributes zero.
 float original=smoothstep(-.065,-.008,ledge(uv));
 float current=smoothstep(-.065,-.008,ledge(f));
 return max(0.,original-current*(1.-smoothstep(.29,.7,h)));
}
vec3 painting(){
 vec2 p=packedPoint.xy/65535.*vec2(2,1)-vec2(1.,.5);
 float z=mod(packedPoint.z,4096.)*.0025;
 int k=int(packedPoint.z/4096.);
 float x=p.x,y=p.y;
 float pulse=sin(t*(1.+S.z)+R.y*TAU);
 float power=packedPoint.w/65535.;
 power*=1.-smoothstep(.36,.498,p.y);
 if(scene!=1) power*=1.-smoothstep(.907,1.,abs(x));
 else power*=1.-smoothstep(.92,1.,x);
 
 
 hue=silver()*power*( .78+.18*pulse+.12*waves(p));
 sizePx=2.12;
 vec3 P=world(p,z);
 float wind=sin(x*8.+y*6.-t*.83);
 if(scene==1){
  hue*=mix(vec3(1.),vec3(1.1,.91,.7),.65);
  if(k==1){
   P.y+=.004*waves(P.xz);
   P.x+=.009*sin(z*12.-t*1.7);hue*=.77+wind*.21;
  }
  if(k==2){
   hue*=.52+.18*sin(x*7.-t+y*13.);
   P.x+=.01*wind;
  }
  if(k==3)hue*=.87+.13*sin(t*1.5+x*4.);
  if(k==4){
   P.xy+=z*vec2(.013*wind,.009*sin(x*4.+t))*(1.-x);
   hue*=vec3(1.58,1.24,.85)*(.9+.15*wind);
   if(R.y<.71){
    float phi=t*1.6+R.z*6.+4.*x;
    P+=smoothstep(R.y*.52,.94,h)*vec3(.4*cos(phi),.48+.36*sin(phi),.54*sin(phi*.54));
   }
  }
  if(k==5)hue*=1.35+.24*wind;
 }else if(scene==4){
  if(k==1){
   hue*=.86+.27*wind;
   P.x+=.021*sin(13.*y-t);
  }
  if(k==3){
   P.y+=.03*sin(x*17.+t*3.6)*smoothstep(.0,.23,.81-x);
   hue*=vec3(1.55,.82,.65);
  }
  if(k==2||k==3){
   float e=smoothstep(.0,.55,h-.36*R.w);
   float phi=3.*t+4.*x+R.x*4.;
   P+=e*vec3(-.55+sin(R.z*8.+t+2.*y)*1.79,.52*cos(phi)+.23*wind,.75*sin(phi)+.58*R.y);
   hue=mix(hue,tint*(.16+R.z*.32),e);
  }
 }else if(scene==6){
  if(k==2){
   P.y+=.014*wind*(x+1.);
   hue*=.92+.2*wind;
  }
  if(k==0){
   P.x+=.014*sin(y*8.+t*.7);
   hue*=.72+.18*wind;
  }
  if(k==1)hue*=.67;
  if(k!=3){
   float f=h*R.w;
   P+=f*vec3(.39*sin(z*4.+t+R.x),-.64*R.y,-1.33*R.z);
  }
 }else if(scene==7){
  if(k==1){
   float center=x<-.65?-.786:x<-.46?-.56:x<-.3?-.38:x<-.2?-.24:-.14;
   P.y+=z*(.014*sin(t*1.65+x*2.)+abs(x-center)*.36*sin(t*4.+center*4.));
   P.x+=.068*z*sin(.38*t);
   hue*=1.37;
  }else{
   P.x+=z*.009*wind;hue*=.82+.17*sin(x*7.-t+8.*y);
  }
 }else if(scene==2){
  hue*=.88;
  if(k==1){
   P.y+=z*(.011*wind+.005*sin(x*17.-t*1.7+R.z)+.04*h);
   P.x+=z*(.014*sin(t*.62+x*6.)+.12*h*tanh(6.*x));
   P.xy+=z*.013*vec2(R.z-.5,R.x-.5);
   hue*=mix(tint,vec3(1.),.54)*1.25;
  }else if(k==3){
   P.y+=smoothstep(.683,.77,x)*.013*sin(39.*x-5.*t);
   hue*=1.45;
  }else{
   P.y+=z*.002*wind;
   if(k==2)hue*=1.-smoothstep(.29,.7,h)*.9;
   if(k==4){
    vec2 uv=packedPoint.xy/65535.;
    float inside=smoothstep(.0,.085,ledge(uv));
    // Break up the hidden slope without changing its shared outer edge.
    P.xy+=z*inside*vec2(.035*(S.z-.5),.033*(R.w-.5)+.022*sin(x*13.+y*9.));
    hue*=valleyVisibility(uv,z)*mix(1.,.85,inside);
   }
   hue*=.8+.62*pow(.5+.5*sin(7.*x+z*.8-t*.63),4.);
  }
 }else if(scene==3){
  if(k==1){
   P.y+=.002*waves(P.xz)+.003*sin(100.*y+t)*z;
   P.x+=.012*sin(z*4.-t*1.3)+z*.005*wind;
   hue*=.73+.39*sin(z*11.-t*2.+R.y);
   // Lift a stratified stream; keep a continuous water surface underneath.
   float lift=h*smoothstep(.018,.23,y)*smoothstep(.08,.47,S.x);
   lift*=1.+.18*(R.x-.5);
   P.y-=lift*(.24+.3*sin(5.*x+z-t)+.21*y);
   P.x+=lift*.23*cos(z*4.-t);
  }else if(k==2){
   P.x+=.14*sin(t*.25);
   P.y+=.007*sin(t*1.4); hue*=1.45;
  }else P.y+=.006*wind;
 }else if(scene==5){
  if(k==2){
   P.y+=sway(x)*z;hue*=1.36;
  }else if(k==1){
   P.x+=.027*sin(z*6.-t);
   P.y+=.003*waves(p);hue*=.77+.32*wind;
  }else if(k==3){sizePx=3.;hue*=.39;}
 }
 P.xy+=z*(.00032+.0017*pow(S.x,9.))*vec2(sin(t+R.z*TAU),cos(t*.93+S.y*TAU));
 return P;
}
vec3 contours(){
 // Procedural perspective sheets. Each point has its own phase along a streamline.
 float a=R.x,b=R.y,c=R.z,d=R.w;
 float v=fract(b-t*.047);
 float z=.54+v*6.5,x=(a-.5)*z*2.47;
 float y=0.;
 float m=sin(3.*x+z*2.-t*.62);
 sizePx=1.75;
 hue=mix(tint,vec3(1.),.32);
 if(scene==1){
  // Specular path broken by wave normals
  z=1.38+4.93*b;
  x=(a-.5)*z*2.28;
  float wave=waves(vec2(x,z));
  y=.407+.1*z+.01*wave;
  float n=x/z;
  float glint=exp(-sq((n-moon.x+wave*.081)/(.023+.091*(1.-b))));
  float lamp=exp(-sq((n-.515+wave*.012)/.013));
  hue*=.034+(.76*glint+.69*lamp)*(.7+.57*sin(z*40.+t*1.3));
  hue*=smoothstep(-.61,-.28,n);
  if(d<.23){
   z=1.35+4.71*c;
   x=z*(.17+1.7*(a-.5));
   float age=fract(t*.5+floor(a*36.)*.76);
   x+=age*.08*cos(b*TAU);
   y=.411+.1*z+.014*age*sin(b*TAU);
   hue=tint*(.03+.06*m)*(1.-age);
  }
 }else if(scene==4){
  z=.39+6.*b;
  x=z*(fract(a-.078*t)-.5)*2.54;
  float dune=.3+.116*z+.047*sin(4.*x+z*3.)+.028*sin(8.*z+3.*x);
  y=dune-.27*pow(c,12.)+.016*sin(16.*x+3.*t);
  hue*=(.092+.27*pow(.5+.5*sin(z*6.+x*2.-t),3.))*smoothstep(0.,.29,b)*(1.-smoothstep(.74,1.,b));
 }else if(scene==6){
  z=.55+3.2*b;
  x=(a-.5)*z*2.5;
  y=.6+.11*z;
  hue*=.045+.06*waves(vec2(x,z));
  if(d<.55){
   z=1.1+2.*d;
   x=(a-.54)*z*2.14;
   float k=fract(b-t*.022);
   y=z*(.41-k*.96);
   hue=tint*(.048+.08*c)*(.68+.44*sin(6.*x+4.*k-t));
  }
 }else if(scene==7){
  z=.13+fract(c-t*(.014+.03*d)-h*.69)*6.8;
  x=(fract(a+t*.072+d*.04*sin(t))- .5)*2.55*z;
  y=z*(fract(b+t*(.09+.081*d))-.5);
  hue*=.12+.28*pow(c,7.);
  sizePx=1.55+.9*d;
  if(c>.96){kind=2.;sizePx=5.+6.*h;angle=-.77;}
  if(z<1.)blur=.5;
  vec2 vortex=rot(4.*h+z)*vec2(.17+.55*b,0.);
  if(h>0.){x=mix(x,vortex.x,h*.84);y=mix(y,vortex.y,h*.84);}
 }else if(scene==2){
  z=.65+fract(b-t*.018-h*.24)*8.4;
  x=(a-.5)*z*2.75;
  float valley=exp(-sq((x-.45*sin(z*1.1))/(.33*z+.08)));
  float n=fbm(vec2(x,z)*1.94);
  y=.78-.052*z-(.32+n*.73)*(1.-valley)+.35*h;
  float crest=pow(abs(sin(y*68.+z*6.)),13.);
  hue*=.063+.17*crest+.077*valley;
  if(d<.48){
   float lane=floor(c*8.);
   z=.3+fract(b-.054*t-.35*h)*7.;
   x=(d<.24?-1.:1.)*(.16+lane*.12+.17*sin(z*1.7+t*.49)+h*.6)+.25*sin(z*.9)+.08*(a-.5);
   y=.48-.105*z+.119*sin(x*2.+z+lane*.3-t*.63)+.03*pow(S.y,4.)+.016*a;
   hue*=1.15+.66*m;
  }
 }else if(scene==3 || scene==5){
  z=.33+fract(b-.045*t)*6.;
  x=(a-.5)*2.5*z;
  y=scene==3?.215:.47+.036*z;
  float w=waves(vec2(x,z));
  y+=.009*w+.006*sin(z*24.+t);
  float shine=exp(-sq((x/z-moon.x+.071*w)/.084));
  hue*=.17+shine*(.72+.57*w);
  if(scene==3 && d<.47){
   x=z*(.27*sin(2.88*z-t*.19)+.02+.065*(a-.5)+.045*sin(5.*z-t+c*2.));
   y+=.012*sin(7.*z+9.*c+t);
   hue*=2.05+.75*m;
   y-=h*(.32+.22*sin(z*3.-t)+c*.13);
   x+=h*.37*sin(z*2.-t);
  }
 }
 return vec3(x,y,z);
}
vec3 atmosphere(){
 float a=R.x,b=R.y,c=R.z,d=R.w;
 float z=.24+6.*c*c,x=(a-.5)*2.5;
 float y=fract(b+t*(.012+.033*d))-.5;
 hue=mix(tint,vec3(1.),S.z*.7)*(.14+pow(d,4.)*.68);
 sizePx=1.8+pow(S.x,6.)*3.8;
 if(a<.52){
  // Pinpoint stars on the outer celestial shell
  vec2 sp=vec2(4.65*a-1.21,b-.79);
  hue=silver()*(.11+pow(c,9.)*.82)*(.65+.35*sin(t*(.78+d)+S.x*6.))*(1.-smoothstep(-.24,.12,sp.y));
  sizePx=1.25+d*d*1.45+pow(c,111.)*2.8;
  return world(sp,10.+c);
 }
 x=(a-.76)*5.+.05*sin(6.*b+t*.56);
 if(scene==2){z=.06+fract(c-t*(.025+.051*d)-h*.5)*6.;y-=.14;}
 if(scene==3){y=.225/z-.25*sq(d)-.04*sin(c*12.+t*.51);}
 if(scene==1||scene==6){
  x+=.103*sin(b*12.+t*.52+8.*c);
  if(d>.923){
   kind=1.;sizePx=(scene==1?6.:11.)*(1.7-c)*(.63+S.x);
   angle=t*(.93+c)+c*8.;
   hue=mix(tint,vec3(1.),.2)*(.55+.5*sin(t+5.*c));
   if(scene==1){hue*=vec3(1.55,1.14,.59);x=.53*x+.48-.45*(y+.41);}
   if(scene==6){hue*=.38;x-=.27;}
  }else if(scene==1){hue*=vec3(1.35,1.,.48);sizePx*=1.26;}
 }
 if(scene==4){x=fract(a*2.-t*(.08+.044*d))*2.5-1.25;y=.34-.39*b*b;}
 if(scene==7){x=fract(a*2.+t*.17)*2.5-1.25;y=fract(b+t*.24)-.5;}
 if(scene==5){
  // Dew carried by the breeze. Only a few large beads come near the focal plane.
  float drift=fract(b+t*(.011+.023*S.w));
  y=drift*1.13-.575+.055*sin(3.*x+t*.38+c*7.);
  x+=.086*sin(t*.36+6.*b+c*3.);
  float bead=pow(d,9.);
  sizePx=1.4+2.3*S.x+bead*(8.+9.*S.w);
  float f=abs(z-cam.z-1.94);
  hue=mix(vec3(1.,.71,.65),vec3(1.,.95,.91),R.w)*(.22+.57*S.x);
  hue*=.58+.42*sin(t*(.8+c)+b*17.);
  hue*=smoothstep(0.,.12,drift)*(1.-smoothstep(.88,1.,drift));
  if(d>.84){kind=3.;blur=.58*smoothstep(.42,1.75,f);}
  else hue*=.6;
 }
 if(z<.92){sizePx*=min(1.8,1.14/z);blur=.66;hue*=.49;}
 return world(vec2(x,y),z);
}
vec3 current(){
 float a=R.x,b=R.y,c=R.z,d=R.w;
 float lane=9.*c,s=fract(a+t*(.034+.0017*lane));
 float x=s*2.7-1.35;
 float scatter=(S.x+S.y-1.)*(.007+.12*pow(b,5.));
 float z=2.2+1.3*sin(s*4.+lane*.32+t*.21);
 float y=.012+.18*sin(x*3.-t*.41+lane*.17)+.022*sin(x*6.+t*.6)+scatter;
 hue=mix(tint,silver(),d)*(.054+.076*S.w+.17*pow(b,13.));
 sizePx=1.66+2.6*pow(b,12.);
 if(scene==1){
  y=.086+.065*sin(x*4.+lane*.087-t*.45)+.014*sin(x*7.+t*.33)+scatter*.77;
  hue*=vec3(1.48,1.03,.53)*smoothstep(-.68,-.21,x)*(.68+.39*sin(lane));
 }else if(scene==4){
  y=.176+.049*sin(x*4.+lane*.09+t*.81)-.117*x+scatter;
  hue*=.83;
 }else if(scene==6){
  y=.08+.24*sin(x*3.+lane*.13+t*.37)+scatter;
  hue*=.38;
 }else if(scene==7){
  y=.163+.092*sin(x*4.+lane*.17+t*.8)+scatter;
  hue*=.68;
 }else if(scene==2){
  y=-.18+.15*sin(3.*x+lane*.14-t*.46)+.035*sin(x*6.+t*.41)+scatter;
  hue*=1.45;
 }else if(scene==3){
  y=.105+.048*sin(x*6.+lane*.31-t*.46)+scatter;
  hue*=.88;
 }else if(scene==5){
  y=.133+.02*sin(x*5.+lane*.35-t*.68)+scatter;
  hue*=.69;
 }
 float phi=s*TAU*1.55+t*.48;
 vec3 helix=vec3(.78*cos(phi)+.055*lane,.21*sin(phi*2.+lane*.09)+scatter-.05,.97+.72*sin(phi)+.07*b);
 if(scene==2)helix=vec3((.56+.055*lane)*cos(phi),.44*sin(phi)+scatter,fract(b-.22*t)*4.5+.05);
 if(scene==5){
  // Successive waves of glints lift from the river and cross the lens.
  float depth=.11+3.3*fract(a-t*(.097+.036*c));
  float px=(b-.5)*2.48;
  float py=.14+.13*sin(3.*px+2.1*depth-t*.55)+.062*sin(6.*px-depth+t*.47);
  py+=(S.x-.5)*(.012+.26*pow(d,3.));
  helix=vec3(px*depth+cam.x,py*depth+cam.y,depth+cam.z);
  hue=mix(tint,silver(),c)*(.072+.23*pow(S.w,6.));
  hue*=smoothstep(.08,.52,depth)*(1.-smoothstep(2.9,3.41,depth));
  if(d>.992){kind=3.;sizePx+=h*(2.+8.*S.y);hue*=1.45;}
 }
 if(scene==1||scene==3||scene==6){
  float r=.33+lane*.045+.038*b;
  vec3 core=scene==1?vec3(-.47,.15,2.03):scene==3?vec3(-.41,.04,2.66):vec3(.58,-.08,3.2);
  helix=core+vec3(r*1.81*cos(phi),.28*sin(2.*phi+lane*.16)+scatter+.035*lane-.14,r*sin(phi));
  hue=mix(hue,mix(tint,vec3(1.),d*.69)*(.13+.32*pow(b,6.)),h);
 }
 if(scene==7)helix+=vec3(.5,.22,1.15);
 if(scene==4)helix+=vec3(.76,.24,1.27);
 if(scene==2)helix.xy*=.98+.16*sin(7.*a+t);
 if(scene==1)helix.x+=.12;
 // Feather the open ends before wrapping the stream into a helix.
 float cap=smoothstep(.0,.085,min(s,1.-s));
 if(scene==3||scene==4||scene==6||scene==7){
  // Separate coincident streamlines near the turn instead of collapsing
  // them onto a vertical line at the same interpolation time.
  float bend=4.*h*(1.-h);
  cap*=smoothstep(0.,.13,min(c,1.-c));
  helix.xy+=vec2(S.z-.5,S.w-.5)*vec2(.38,.13)*bend;
 }
 hue*=mix(1.,cap,smoothstep(.015,.22,h))*(1.+h*.82);
 return mix(world(vec2(x,y),z),helix,h);
}
void main(){
 R=rnd(gl_VertexID+band*942031); S=rnd(gl_VertexID+band*183157+34656);
 blur=0.; kind=0.;angle=0.;
 vec3 P;
 if(band==0)P=painting();
 else if(band==1)P=contours();
 else if(band==2)P=atmosphere();
 else if(band==3)P=current();
 else if(band==6)P=detail();
 else if(band==7)P=response();
 else if(band==5){
  float v=R.x*22.;
  int j=int(v);
  vec4 a=mix(history[j],history[j+1],fract(v));
  float phi=R.z*TAU+v*.24+a.w*2.;
  vec2 ring=vec2(cos(phi),sin(phi));
  vec2 drift=ring*(.002+v*.0022)*R.w+vec2(.013*sin(phi+v*.3),-.0014*v);
  if(scene==3&&R.y>.65)drift=ring*vec2(1.,.37)*(.016+a.w*.36+.002*S.x);
  drift*=1.+.34*gesture;
  float z=1.15+R.y*1.7;
  P=vec3((a.xy+drift-shift)*z+cam.xy,z+cam.z);
  hue=mix(tint,silver(),R.w)*(.13+.46*pow(R.z,6.))*a.z*(1.-v/22.)*(1.-fly);
  hue*=1.+.73*gesture;
  sizePx=(1.46+1.1*pow(S.w,7.))*(1.+.24*gesture);
  if(scene==6)hue*=.24;
 }
 else{
  // A rotating hemisphere of individually lit grains, feathered at the terminator.
  float a=R.x*TAU+.027*t+.018*sin(t*.61+R.y*9.);
  float rr=sqrt(R.y);
  vec2 N=vec2(cos(a),sin(a))*rr;
  float nz=sqrt(max(0.,1.-R.y));
  float k=quarter();
  float inside=phaseDistance(N);
  float mist=k*(1.-smoothstep(.0,.47,abs(inside)));
  float lit=smoothstep(-.018-.22*k,.016+.195*k,inside);
  float rim=(1.-k)*exp(-abs(inside)*41.)+exp(-abs(1.-rr)*49.);
  float plume=pow(S.w,12.);
  float pulse=.76+.24*sin(t*(.8+2.*S.y)+TAU*R.w);
  vec2 st=vec2(.5+atan(N.x,nz)/TAU+.008*sin(t*.05),.5+asin(N.y)/3.14159);
  float rock=textureLod(moonMap,st,0.).g;
  vec2 wisp=vec2(cos(3.*a+t*.37),sin(2.*a-t*.64));
  vec2 q=moon.z*(N+wisp*(.009+.26*plume+.063*mist)*(.6+.4*pulse));
  q+=moon.z*mist*vec2((S.x-.5)*.29,(S.y-.5)*.11);
  blur=.26*mist;
  float sparkle=pow(R.z,7.);
  float power=(.11+.61*rock*rock+.36*rim+.68*sparkle)*pulse;
  power*=clamp(sq(moon.z/.11),.72,1.6);
  if(scene==7)power=.036*rim*pulse;
  else power*=lit*(1.-.44*plume);
  hue=mix(tint,vec3(1.),.66+.27*S.z)*visibleMoon*power;
  sizePx=1.56+.54*S.x+.75*sparkle;
  float z=9.-nz*.9+plume*R.w;
  P=vec3((moon.xy+q-shift)*(z-cam.z)+cam.xy,z);
 }
 bool rear=scene==2&&band==0&&int(packedPoint.z/4096.)==4;
 float depth=P.z-cam.z;
 vec2 p=project(P);
 vec4 f=force(p);
 float strength=min(1.,length(f.xy)*8.+length(f.zw)*.24);
 if(band==7){
  strength=0.;hue*=1.-fly;
 }else if(scene==6){
  vec2 m=p-mouse;
  float wind=exp(-sq(length(m)/.29))*energy;
  p+=vec2(-f.y,f.x)*.39;
  if(band==0)hue*=1.+wind*sin(p.x*11.+p.y*6.-t*3.)*.88;
 }else{
  p+=f.xy*(.33+.76*R.x+.13*sin(P.z*2.));
 }
 if(scene==3&&p.y>.014&&band!=5){
  vec2 waveDelta=(p-mouse)*vec2(1.,2.8);
  float radius=length(waveDelta);
  float ripple=sin(radius*135.+energy*23.)*energy*exp(-radius*5.);
  ripple*=1.+.34*gesture;
  p.y+=ripple*.014;hue+=tint*abs(ripple)*.55;
 }
 if(band!=4&&!rear)hue+=strength*(.26*tint+.06)*(.2+R.z);
 // A wave of moonlight travels through the geometry itself, then returns
 // across the surface of the landscape as the glyphs release their grains.
 if(verse.w>.0){
  bool arriving=verse.z>=0.;
  vec2 offset=p-(arriving?moon.xy:verse.xy);
  vec2 radial=offset*vec2(1.,scene==3?1.83:1.08);
  float r=length(radial);
  float wave=r-abs(verse.z)*1.72;
  float amplitude=verse.w*exp(-sq(wave/.184));
  vec2 dir=offset/(.045+r);
  float spin=scene==6?.12:.036;
  vec2 motion=dir*(arriving?-.043:.076)+vec2(-dir.y,dir.x)*spin;
  if(scene==3)motion.y=.035*sin(wave*59.+r*7.);
  if(scene==4||scene==7)motion.x+=scene==4?-.081:.075;
  if(scene==5)motion.y-=.05;
  if(band!=4){
   p+=motion*amplitude*(.22+.86*R.z);
   hue*=1.+amplitude*(.82+R.w*.93);
   hue+=amplitude*tint*(.047+.19*pow(S.w,8.));
  }else{
   p+=offset*.035*verse.w;
   hue*=1.+.37*verse.w;
  }
 }
 float ratio=P.z/max(.08,depth);
 sizePx*=clamp(ratio,.84,2.9);
 float defocus=blur+1.-smoothstep(.025,.44,depth);
 if(rear){
  hue*=1.-smoothstep(.0,.98,fly);
 }else if(progress>0.&&band!=5&&band!=7)passage(p,depth,defocus,P);
 float pixels=res.y*scale/880.;
 float radius=max(1.25,sizePx*pixels/sqrt(density));
 radius=min(kind>2.5?24.:14.,radius);float finalSize=min(46.,radius*(1.+defocus*2.4));
 light=hue*sq(radius/finalSize)*smoothstep(.042,.24,depth);
 if(band==0||band==1)light*=min(1.,sq(sizePx*pixels/(1.25*sqrt(density))));
 shape=vec3(kind,angle,sat(defocus));
 gl_PointSize=finalSize;
 gl_Position=vec4(p/span()*2.*depth,depth-.1,depth);
}
