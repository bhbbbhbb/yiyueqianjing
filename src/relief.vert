uniform vec4 bounds;
uniform float baseZ;
uniform int part;
out vec2 uv;
out vec2 coord;
out float strain;
void main(){
 int id=gl_VertexID/6;
 int corner=int[6](0,1,2,1,3,2)[gl_VertexID%6];
 uv=(vec2(id%64,id/64)+vec2(corner%2,corner/2))/vec2(64.,40.);
 vec2 p=mix(bounds.xy,bounds.zw,uv);
 float z=baseZ-.035*sin(uv.x*3.14)*sin(uv.y*3.14);
 if(scene==1)z=2.08+.46*(p.x*.5+.5)+.12*(p.y+.1);
 if(scene==2)p.y+=smoothstep(.683,.77,p.x)*.009*sin(39.*p.x-5.*t);
 if(scene==3){
  p.x+=.043*sin(t*.25);p.y+=.0022*sin(t*1.4)+.0007*sin(uv.x*4.+t);
 }
 if(scene==4)z+=max(0.,p.x-.83)*1.5;
 if(scene==7){
  float gait=11.*t+float(part)*2.;
  p.x+=.072*sin(.44*t)+.009*sin(gait)*smoothstep(.54,.89,uv.y);
  p.y+=.006*sin(gait)+.004*cos(gait+uv.x*4.)*smoothstep(.55,.86,uv.y);
 }
 coord=project(world(p,z));
 vec4 a=force(coord);
 float compliance=scene==6?.17:1.;
 coord+=.6*a.xy*compliance;
 strain=(length(a.xy)*9.+length(a.zw)*.3)*compliance;
 float d=z-cam.z;
 gl_Position=vec4(coord/span()*2.*d,d-.1,d);
}
