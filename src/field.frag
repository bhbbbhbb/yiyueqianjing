uniform float gesture;
in vec2 uv;
out vec4 outF;
void main(){
 vec2 e=1./vec2(textureSize(field,0));
 vec4 a=texture(field,uv);
 vec2 lap=texture(field,uv+vec2(e.x,0)).xy+texture(field,uv-vec2(e.x,0)).xy+texture(field,uv+vec2(0,e.y)).xy+texture(field,uv-vec2(0,e.y)).xy-4.*a.xy;
 vec2 p=screen(uv)-mouse;
 float dist=length(p),d=min(dt,.028);
 vec2 dir=p/(dist+.012);
 float drag=exp(-sq(dist/(.155+.057*gesture)))*energy*(1.+.48*gesture);
 vec2 v=a.zw+(lap*260.-a.xy*27.-a.zw*4.1)*d;
 vec2 swirl=vec2(-dir.y,dir.x);
 vec2 push=dir*4.8+swirl*3.4+delta*2.4;
 if(scene==6)push=dir*3.8+vec2(-2.2,.61)+delta;
 v+=drag*d*push;
 outF=vec4(clamp(a.xy+d*v,vec2(-.18),vec2(.18)),clamp(v,vec2(-1.4),vec2(1.4)));
}
