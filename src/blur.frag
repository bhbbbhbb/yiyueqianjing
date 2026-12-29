in vec2 uv;
out vec4 col;
uniform vec2 axis;
uniform int first;
void main(){
 vec3 c=vec3(0.);
 for(int i=-5;i<=5;i++){
  vec3 l=texture(source,uv+axis*float(i)).rgb;
  c+=(first==1?l*smoothstep(.14,.74,max(l.r,max(l.g,l.b))):l)*exp(-.088*float(i*i));
 }
 col=vec4(c*.17,1.);
}
