uniform int first,lastScene;
uniform vec3 inkA,inkB;
// Small secondary currents carry the recognisable silhouette from each shore.
vec2 symbol(int key, float u,float v,float w,float g){
 float a=TAU*u;
 vec2 ray=vec2(cos(a),sin(a));
 float x=2.2*u-1.1;
 float noise=(S.x-.5)*(.008+.13*w*w);
 if(key==1){
  vec4 center=rnd(int(v*35.)+24);
  float size=.009+.047*center.z*center.z;
  float r=size*(.62+.34*cos(4.*a))*sqrt(w);
  return vec2((center.x-.5)*1.99,.22*sin(4.*center.x+g*3.)+.38*center.y-.14)+rot(center.y*6.+g*4.)*ray*r;
 }
 if(key==2){
  float lane=floor(v*6.);
  return vec2(x,.22-.074*lane-.21*abs(sin(x*3.+lane*.84+g))+.021*sin(17.*x+lane)+noise);
 }
 if(key==3){
  float k=fract(v+g*.73);
  return vec2(.36*sin(k*7.+g*2.)+noise+.064*(u-.5),-.09+.56*k*k+.024*noise);
 }
 if(key==4){
  float tower=step(.85,fract(x*2.8));
  return vec2(x,.021-.11*x+.045*sin(x*5.+g)-.076*tower-.023*step(.5,fract(23.*x))+noise+.061*v*v);
 }
 if(key==5){
  float lane=floor(4.*v);
  return vec2(x-.33+lane*.13,.62*sq(x-.04)+.106*lane-.31+noise+.025*sin(4.*x+g*2.));
 }
 if(key==6){
  vec4 center=rnd(int(v*16.)+512);
  float r=(.066+.021*cos(5.*a)+.016*cos(10.*a))*sqrt(w);
  return vec2(center.x*2.-1.,center.y-.58+.29*g)+rot(6.*center.w+g*3.)*ray*r;
 }
 float id=floor(v*9.)-4.;
 return vec2(id*.172+(u-.5)*.141,-.19+.053*abs(id)+.063*abs(u-.5)*cos(8.*g+id)+noise*.43);
}
// Non-neighbour paths. x,y are projected only after their depth motion is defined.
void bridge(float g,float phase,out vec2 path,out float z,out float lum,out vec2 opening,vec2 p){
 float u=R.x,v=R.y,w=R.z,d=R.w;
 float a=TAU*u;
 float n=(S.y-.5)*(.016+.24*pow(d,4.));
 float side=w>.5?1.:-1.;
 float lane=floor(9.*w);
 float x=u*2.54-1.27,y;
 float gate=smoothstep(.3,.7,g);
 z=1.7+.8*w;
 lum=.127+.27*pow(d,7.);
 opening=vec2(.25*sin(p.y*7.+phase*3.),-.22*cos(4.*p.x-g*5.));
 if(route==8){
  // A falling spray of blossoms enters a boat's expanding wake.
  float r=fract(v+phase*.51);
  z=1.15+r*2.;
  float bend=.42*sin(r*5.+phase*3.);
  x=bend+side*r*(.31+.39*u)+n;
  y=1.1*r-.48+(1.-gate)*.28*cos(6.*u+v*4.+phase)+n;
  if(d<.32){x+=.38*cos(a)*r;y+=.11*sin(a)*r;}
  lum*=sin(3.14159*r)*1.64;
 }else if(route==9){
  // Lanterns become beacons receding over battlements.
  float r=fract(v-.51*phase);
  z=.24+4.7*r;
  x=side*(.43+.57*u)+.46*sin(1.81*z+phase*2.);
  y=.31-.12*z+.14*sin(z*2.)+.21*d+n;
  if(d>.68){
   float beacon=floor(z*2.)*.5;
   x=side*.42+.46*sin(1.81*beacon+phase*2.)+.037*cos(a)+n*.38;
   y=.31-.12*beacon+.14*sin(beacon*2.)-.29*fract(z*2.)+.034*sin(a);
  }
  lum*=1.56*sin(3.14159*r);
 }else if(route==10){
  // Stamens elongate along bending blades.
  float radius=sqrt(v)*(.55+.27*cos(4.*a)+n);
  z=1.16+2.*fract(lane*.386);
  vec2 flower=rot(phase+lane*.43)*vec2(cos(a),sin(a))*radius;
  x=flower.x+lane*.28-1.11;
  y=flower.y*(1.-.79*gate)+.33*sq(x)+.29*sin(lane+g*4.)-.16;
  lum*=.81+.26*cos(a*12.);
 }else if(route==11){
  // Slip through interlocking lattice windows as their shadows rotate.
  float q=fract(v-.62*phase);
  z=.34+4.*q;
  vec2 edge=rot(floor(u*4.)*1.570796)*vec2(fract(u*4.)*2.-1.,1.);
  vec2 frame=rot(phase*.83+.2*z)*edge*(.71+.076*sin(z*6.)+n);
  x=frame.x+.33*(1.-gate);y=frame.y-.12*gate;
  lum*=.43+.87*pow(cos(8.*z)*.5+.5,9.);
  opening=rot(phase*.71)*p-p;
 }else if(route==12){
  // Turbulent peaks gradually resolve into ordered stone steps.
  z=.59+3.4*fract(lane*.618);
  x+=.38-.85*phase;
  float hill=.34*sin(x*3.+lane*.63)+.084*cos(x*11.+lane);
  float stone=floor(hill*8.)*.125-.058*step(.55,fract(x*12.));
  y=mix(hill,stone,gate)+.087*lane-.27+n+.099*v;
  lum*=.78;
 }else if(route==13){
  // One summit narrows into a seed of light on a curved tip.
  z=1.+v*2.;
  x=x*(.53+v)+.41*gate;
  y=(.63*abs(x)-.33)*(1.-gate)+gate*(.46*sq(x)+.16*sin(x*4.+g))+.18*fract(w*5.)+n-.18*v;
  if(w<.21){x=.19+v*.24*cos(a);y=.028+.29*v*sin(a)+.22*(phase-.5);}
  lum*=.77;
 }else if(route==14){
  // Mountain saddle to the upturned eaves of a courtyard.
  float r=fract(v-phase*.41);
  z=.55+r*3.68;
  float tip=abs(x);
  y=.12-.54*pow(tip,3.)+.08*sin(8.*x+3.*r)*(1.-gate)+n+.22*floor(3.*r)-.38;
  y+=gate*.052*sin(84.*x)*pow(d,6.);
  lum*=.75*sin(3.14159*r);
 }else if(route==15){
  // Wind in a V formation traces the wings of the departing geese.
  z=.94+2.57*v;
  float wing=abs(x)*(.52+.36*sin(phase*5.+lane*.29));
  y=wing-.36+.077*lane-.18*v+n+.088*cos(6.*x+v*3.+phase);
  x+=.56*(.5-phase);
  lum*=1.26;
 }else if(route==16){
  // Skimming rings of ripples turn into an airborne string of glints.
  float r=fract(v+phase*.45);
  z=.74+2.41*r;
  x=cos(a)*r*1.65+.36*sin(5.*r+g*3.);
  y=sin(a)*r*(.28+.38*gate)+.37-.74*r+gate*.24*sin(x*3.9+g)+n;
  lum*=sin(3.14159*r)*1.35;
 }else if(route==17){
  // Paired banks reflected in water grow into the branching tree.
  float branch=floor(13.*v);
  z=1.18+fract(branch*.618)*2.2;
  y=side*(.038+.099*sin(x*4.+g*6.)+.37*u*(.08*branch)+n);
  y-=gate*(.21*x+.061*sin(13.*x+branch));
  x+=.064*sin(y*51.+g*4.)*(1.-gate);
  lum*=.6+.63*u;
 }else if(route==18){
  // Water freezes from the centre, with six families of fractures.
  float r=fract(v+.39*phase);
  float theta=floor(u*6.)*TAU/6.+g*.71+.061*sin(17.*r);
  vec2 crystal=rot(theta)*vec2(1.4*r,side*.73*fract(6.*u)*r+n);
  z=.69+2.4*d;
  x=crystal.x;y=crystal.y*(.27+.82*gate);
  lum*=.5+r;
 }else if(route==19){
  // A square stone gate opens into a circular moon gate.
  z=.29+4.1*fract(w-.65*phase);
  vec2 ray=vec2(cos(a),sin(a));
  float r=.66*mix(1./max(abs(ray.x),abs(ray.y)),1.,gate)+n+.087*cos(v*12.);
  x=r*ray.x;y=r*ray.y+.15*cos(z*3.1);
  lum*=.5+.73*pow(abs(sin(z*6.)),10.);
  opening=p*.47;
 }else if(route==20){
  // Oblique stripes of dust become a snow squall along the pass.
  float r=fract(u+phase*.82);
  z=.51+3.24*w;
  x=r*3.3-1.65;
  y=.19*sin(x*4.+w*3.+g*5.)+.27*x+.51*v-.18+n+.081*cos(w*14.);
  lum*=1.24*sin(3.14159*r);
  opening=vec2(.56,.27);
 }else{
  // A shower of dew turns into separate drifting ice crystals.
  vec4 center=rnd(int(w*53.)+399);
  z=.42+3.39*fract(center.w-phase*.45);
  float r=(.025+.132*center.x)*sqrt(v)*(1.+gate*.41*cos(6.*a));
  vec2 flake=rot(center.z*5.+phase)*vec2(cos(a),sin(a))*r;
  x=flake.x+center.y*3.-1.5+n;
  y=flake.y+center.z*1.73-1.18+phase*.68+n;
  lum*=.52+pow(v,6.);
 }
 path=vec2(x,y)/z;
 lum*=smoothstep(.31,.82,z)*(1.-smoothstep(3.56,4.75,z));
}
