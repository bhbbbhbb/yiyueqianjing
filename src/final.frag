in vec2 uv;
out vec4 col;
vec3 radiance(vec2 st){
 return texture(source,st).rgb+.46*texture(glow,st).rgb;
}
void main(){
 vec2 st=vec2(uv.x,1.-uv.y);

 vec3 c=radiance(st);
 if(fly>.001 || (scene==2 && h>.2)){
  float strength=fly+.24*h;
  vec2 v=(st-.5)*.008*strength;
  if(route==3)v=vec2(-v.y,v.x)*.61;
  if(route==4)v*=vec2(.27,.91);
  if(route==5)v*=.45;
  if(route==6)v=vec2(.0024,.0016)*strength;
  if(route==7)v=vec2(.0,-.0036)*strength;
  vec3 smear=vec3(0.);
  for(int j=1;j<10;j++)smear+=texture(source,st-v*float(j)).rgb;
  c+=smear*.097*strength;
 }
 c*=1.-.36*dot(uv-.5,uv-.5);
 c=1.14*(1.-exp(-c*1.45));
 c+=.014*(noise2(st*res+fract(t)*27.)-.5);
 col=vec4(c,1.);
}
