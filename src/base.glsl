precision highp float;
precision highp int;
uniform vec2 res;
uniform vec4 verse;
uniform float scale,t,h,fly,progress,energy,dt,density,clockTime;
uniform int scene,route;
uniform vec3 tint,cam,moon;
uniform vec2 shift,sun,mouse,delta;
uniform sampler2D noiseMap,moonMap,field,source,glow;
uniform float visibleMoon;
const float TAU=6.2831853;
float sat(float a){return clamp(a,0.,1.);}
float sq(float x){return x*x;}
float hash(float p){
 p=fract(p*.1031); p*=p+33.33;p*=p+p;return fract(p);
}
vec4 rnd(int id){
 uvec4 x=uint(id)*uvec4(16807u,48271u,756343u,2756041u)+uvec4(17,59,47,31);
 x=((x>>16)^x)*0x45d9f3bu; x=((x>>16)^x)*0x45d9f3bu;
 return vec4((x>>16)^x)/4294967296.;
}
mat2 rot(float a){float s=sin(a),c=cos(a);return mat2(c,s,-s,c);}
float noise2(vec2 p){return textureLod(noiseMap,p/256.,0.).x;}
float fbm(vec2 p){
 return noise2(p)*.53+noise2(p*2.14)*.27+noise2(p*4.51)*.13+noise2(p*9.8)*.07;
}
vec2 span(){return res/(res.y*scale);}
vec2 screen(vec2 uv){return (uv-.5)*span();}
vec2 tex(vec2 p){return p/span()+.5;}
vec2 project(vec3 p){return (p.xy-cam.xy)/max(.04,p.z-cam.z)+shift;}
vec3 world(vec2 p,float d){return vec3(p*d,d);}
vec3 silver(){return mix(vec3(1.),tint,.28);}
vec4 force(vec2 p){return textureLod(field,tex(p),0.);}
float waves(vec2 p){return sin(21.*p.x+2.*sin(p.y*15.+t)+t)*.4+sin(p.x*37.-p.y*31.+t*1.4)*.25+sin(p.y*67.+t*1.7)*.35;}
float sway(float x){return .014*sin(t*1.23-3.*x)*smoothstep(-.72,.32,x);}

// Shared ink wash for the sky and individual grains. A gently tilted,
// slightly concave terminator replaces the geometric diameter at quadrature.
float quarter(){return 1.-smoothstep(.0,.25,abs(sun.y));}
float phaseDistance(vec2 n){
 float softness=quarter();
 vec2 s=rot(-.145*softness)*n;
 float spanY=sqrt(max(0.,1.-s.y*s.y));
 return sign(sun.x)*s.x+(sun.y-.243*softness*spanY)*spanY;
}
