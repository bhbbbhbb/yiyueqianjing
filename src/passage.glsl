// At the midpoint each grain depends only on its index and travel time.
// Running journey backwards retraces the same three-dimensional paths.
uniform float journey;
void passage(inout vec2 p,inout float depth,inout float defocus,vec3 P){
 float g=journey;
 float phase=smoothstep(.16,.84,g);
 // The scene itself decides which parts loosen first. Reverse travel
 // retraces the same front, so a bank, branch or wall forms coherently.
 vec2 loc=clamp(p,vec2(-1.,-.5),vec2(1.,.5));
 float front=.5+.5*loc.x;
 if(scene==1)front=.47-.32*loc.x+.39*loc.y;
 if(scene==2)front=abs(loc.x)*.62+.4*(.5-loc.y);
 if(scene==3)front=.5-loc.y+.075*sin(7.*loc.x);
 if(scene==4)front=.5-.5*loc.x;
 if(scene==5)front=length(loc-vec2(.28,-.18))*.77;
 if(scene==6)front=.42+.28*loc.x+.53*loc.y;
 if(scene==7)front=.51+.24*loc.x-.45*loc.y;
 float lead=.14*sat(front)+.061*S.y+.028*(1.-smoothstep(1.,6.,P.z));
 float approach=min(progress,1.-progress);
 float release=smoothstep(lead,lead+.193,approach);
 float scatter=release*(1.-release)*4.;
 float a=R.x,b=R.y,c=R.z,d=R.w;
 float spark=pow(S.w,13.);
 float width=.014+.21*pow(d,4.);
 float spread=(S.x+S.y-1.)*width;
 float j=floor(c*14.);
 float x,y,z,lum;
 float dotSize=1.65+1.52*spark;
 vec2 path;
 vec3 color=mix(tint,silver(),.18+.78*S.z);
 float curl=sin(p.x*6.+3.*p.y+g*8.)*.22+sin(p.y*9.+g*6.)*.14;
 vec2 opening=vec2(0.);
 if(route==1){
  // Osmanthus opens into a whorl of petals.
  z=.12+4.8*fract(a-g*(.76+.1*S.z));
  float spray=pow(d,3.)*.84+.028;
  float arm=floor(c*17.);
  float theta=arm*2.39996+.44*z+g*7.2+sin(z*1.75+arm)*.23+spray*(S.y-.5)+.44*sin(z+g*4.);
  float r=.58+.22*sin(arm*1.22+2.1*z+g*3.)+spray*(S.x-.45)+.09*sin(z*4.+arm);
  vec2 ray=vec2(cos(theta),sin(theta));
  path=ray*r/z+vec2(.12*sin(g*TAU),.047*cos(g*TAU));
  lum=(.053+.23*spark+.062*pow(d,4.))*smoothstep(.13,.54,z)*(1.-smoothstep(3.26,4.92,z))*(.58+1.1*sq(sin(arm*13.7)));
  dotSize*=clamp(1.93/z,.81,2.75);
  opening=rot(.7+curl)*p-p;
  color=mix(vec3(1.22,.81,.33),color,smoothstep(.38,.7,g));
  if(S.x>.969){angle=theta;dotSize*=3.7;lum*=1.3;}
 }else if(route==2){
  // Skim over successive ridges, dive between two banks and follow the river.
  float v=fract(a-.71*phase);
  z=.14+5.4*v;
  float side=c>.5?1.:-1.;
  float lane=fract(2.*c);
  float bend=.36*sin(z*1.58+phase*2.)+.19*sin(z*3.1-phase*4.);
  float bank=.23+.12*z+.08*sin(2.4*z+side);
  x=bend+side*(bank+1.93*b);
  float crest=sin(x*4.2+z*2.1)+.41*cos(x*9.6-z*5.2)+.22*sin(z*14.+x*12.);
  y=.64-sqrt(b)*(.86+.21*crest)+.33*lane+spread-.065*z;
  lum=.143+.18*pow(1.-lane,6.)+.26*pow(.5+.5*sin(y*73.+z*5.),10.);
  if(d<.24){
   x=bend+side*bank*(lane+.01*sin(6.*z));
   y=.64+.008*sin(x*13.+z*4.)+.22*spread;
   lum=.095+.31*pow(.5+.5*sin(21.*x+6.*z),7.);
  }
  path=rot(.28*cos(phase*3.7))*vec2(x,y-.62*phase)/z;
  path.y+=.28*phase-.19;
  lum*=smoothstep(.0,.12,v)*(1.-smoothstep(.63,1.,v));
  dotSize*=clamp(1.75/z,.82,2.2);
  opening=vec2(.32*p.x,.17-.32*p.y+.1*sin(6.*p.x+2.*phase));
 }else if(route==3){
  // A lateral breaker with a translucent lip rolling over a deep trough.
  float u=1.12*fract(a+.16*phase);
  float layer=.85*b+.15*c;
  z=1.12+layer*2.6;
  float theta=4.87*u+1.17*phase+.3*sin(5.*b+g*3.)-.87;
  float radius=.75*exp(-u*1.7)+.031*cos(17.*layer)+spread*.62;
  x=.28-phase*.65+radius*cos(theta);
  y=.01-radius*sin(theta)+.27*layer+.036*sin(16.*b+g*6.);
  if(c<.32){
   x=2.58*a-1.29;
   y=.31+.19*sin(x*2.96+phase*2.4+.75*b)+.079*b+.04*cos(6.*x+5.*b)+spread;
  }
  path=vec2(x,y)*2.08/z;
  path.x+=.19-.07*z;
  lum=(.121+.31*pow(d,5.)+.14*pow(.5+.5*sin(53.*b+u*4.),6.))*(1.-.61*layer);
  opening=vec2(-.16*sin(6.*p.y+g*4.),-.34*sin(3.1*p.x+g*8.));
 }else if(route==4){
  // The walls erode into two opposing dunes feeding a narrow falling stream.
  float v=fract(a+.59*phase);
  float axis=(v-.5)*1.47;
  z=1.1+2.*b;
  float neck=.036+.036*sq(cos(g*6.28));
  float spreadX=neck+3.86*axis*axis;
  float phi=TAU*c+axis*4.-phase*4.;
  phi=mix(phi,floor(c*17.)*TAU/17.+axis*4.-phase*4.+.31*sin(axis*7.+j),.94*step(.68,S.z));
  x=cos(phi)*spreadX*(.68+.42*b)+.161*sin(axis*5.+g*7.)+spread*.37;
  y=axis+.074*spreadX*sin(3.*phi+axis*12.);
  path=rot(.62-.98*phase)*vec2(x,y)*1.94/z;
  float flare=smoothstep(.48,.72,g);
  path.x+=flare*(d-.5)*.49;
  path.y+=flare*.057*sin(x*7.+j);
  lum=(.094+.19*abs(axis)+.31*pow(d,7.))*(.62+.38*sq(cos(phi*5.)));
  lum*=smoothstep(.0,.12,v)*(1.-smoothstep(.89,1.,v));
  opening=vec2(-.63*p.x+.125*sin(p.y*11.-4.*phase),.25*(p.x+.23));
  color=mix(vec3(1.27,.57,.29),silver(),b*.67+.3*phase);
 }else if(route==5){
  // Arched blades fork into fine veins. Their tips open from bottom left to top right.
  float branch=floor(c*10.);
  float u=fract(a+.36*phase);
  float direction=branch*.299-1.28;
  z=1.21+fract(branch*.618)*1.89;
  float s=u;
  float vein=sin(3.14159*s)*(.082+.057*sin(5.*s+branch));
  float hand=d>.5?1.:-1.;
  float rib=sin(s*8.+b*6.+branch+g*5.);
  x=s*1.87+.16*vein*hand;
  y=-.41*sin(3.4*s)-.32*s+.5*sq(s)+hand*vein*b+.16*cos(s*3.7+phase*5.+branch);
  y+=.031*rib*b+.018*cos(17.*s+g*11.+branch);
  vec2 leaf=rot(direction+.62-.86*phase)*vec2(x,y+spread*.17);
  path=vec2(-.68+.27*phase,.53-.13*phase)+leaf*(.54+1.67*phase)/z;
  lum=(.092+.23*pow(b,6.)+.32*spark+.12*pow(abs(rib),14.))*smoothstep(.04,.43,u)*(1.-smoothstep(.88,1.,u));
  color=mix(vec3(1.16,.73,.66),vec3(.75,.65,1.),fract(branch*.31));
  opening=vec2(.19*p.y,-.3*cos(3.*p.x+g*4.));
 }else if(route==6){
  // Individual leaves turn, fracture along their veins and blow across the lens.
  float id=floor(c*83.);
  vec4 seed=rnd(int(id)+537);
  z=.24+4.27*fract(seed.x-.42*phase);
  float theta=TAU*a;
  float petal=.102+.039*cos(5.*theta)+.017*cos(10.*theta)+.006*sin(33.*theta);
  vec2 leaf=vec2(cos(theta),sin(theta))*petal*sqrt(b);
  leaf.x*=.74+.22*sin(seed.w*8.+phase*6.);
  float frost=smoothstep(.385,.71,g+.15*seed.w-.085);
  vec2 center=vec2((seed.y-.5)*3.5+phase*1.45-.84,(seed.z-.5)*2.16+.5*phase-.23);
  vec2 spray=vec2((b-.5)*1.42,(a-.5)*.71+.22*sin(b*5.+id+phase*5.));
  path=(center+rot(id+phase*5.)*leaf+frost*spray+spread*.27)/z;
  lum=(.049+.176*pow(b,11.)+.108*pow(abs(cos(theta*2.5)),24.)+.29*frost)*smoothstep(.24,.68,z)*(1.-smoothstep(2.,4.51,z));
  dotSize*=clamp(1.73/z,.76,2.);
  opening=vec2(.29+.2*sin(p.y*8.),.24*p.x-.09);
  color=mix(vec3(1.1,.74,.97),vec3(.74,.89,1.12),frost);
 }else if(route==7){
  // Snow slows almost to stillness. Upright curtains of light rise into gold.
  float thaw=smoothstep(.43,.7,g);
  float advance=phase*.47-.043*tanh((phase-.5)*5.);
  float u=fract(a+.21*phase);
  z=1.01+2.7*fract(b-advance);
  float lane=floor(b*5.);
  x=u*2.68-1.34;
  float sheet=.17*sin(4.9*x+g*7.+.28*lane)+.048*sin(x*9.+g*4.);
  float curtain=.5+.5*cos(x*81.+lane*4.+g*13.+sin(19.*x)*4.);
  y=sheet+.136-.68*pow(d,3.25)+.34*spread-.034*lane;
  path=vec2(x,y)*1.95/(1.48+.26*lane);
  path.y+=.13-.21*thaw;
  path.x+=.08*sin(4.*x+g*7.+.5*lane)+.33*(.5-advance);
  lum=(.068+.14*spark+.168*pow(curtain,4.))*sin(u*3.14159);
  dotSize*=clamp(2.13/z,.94,1.8);
  if(S.x<.28){
   z=.26+3.9*fract(b-advance);
   path=vec2((a-.5)*3.52,(c-.5)*2.01+phase*.41-.25)/z;
   dotSize=(1.+2.*spark)*clamp(2.68/z,1.,4.);
   lum=(.28+.21*S.z)*smoothstep(.27,.65,z)*(1.-smoothstep(2.8,4.14,z));
  }
  color=mix(vec3(.64,.83,1.14),vec3(1.37,.9,.38),smoothstep(.28,.72,g+.17*y));
  opening=vec2(.12*sin(p.y*7.+2.*phase),-.26*cos(3.*p.x+g*6.));
 }else{
  bridge(g,phase,path,z,lum,opening,p);
  dotSize*=clamp(1.93/z,.83,2.43);
 }
 // Hand the source motif over to the destination as a travelling colour front.
 float cue=smoothstep(.26,.715,g+.072*clamp(path.x,-1.,1.)-.084*(b-.5));
 float inGate=smoothstep(.22,.45,g);
 float outGate=smoothstep(.55,.78,g);
 float signWeight=(1.-inGate+outGate)*step(S.z,.38);
 vec2 silhouette=symbol(g<.5?first:lastScene,a,b,c,g);
 path=mix(path,silhouette,signWeight);
 lum=mix(lum,.134+.112*pow(d,6.),signWeight);
 vec3 pigment=mix(inkA,inkB,cue);
 pigment*=.78+.33*pigment;
 color=mix(color,mix(pigment,vec3(1.),.13+.31*S.x),.79);
 color*=1.+.13*sin(cue*3.14159);
 if(route==8||route==9||route==13||route==15||route==16||route==17)lum*=.56;
 if(route==21)lum*=.64;
 float morph=smoothstep(.095,.795,release);
 p+=scatter*(opening+.13*curl+.074*(R.xy-.5));
 p=mix(p,path,morph);
 depth=mix(depth,z,release);
 hue=mix(hue,color*lum*(.78+.75*spark),release)+scatter*.019*tint;
 sizePx=mix(sizePx,dotSize,release);
 defocus=mix(defocus,1.-smoothstep(.05,.6,z),release);
 kind*=1.-smoothstep(.04,.6,release);
 if(route==1 && release>.94 && S.x>.969)kind=2.;
}
