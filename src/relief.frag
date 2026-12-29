in vec2 uv;
in vec2 coord;
in float strain;
out vec4 col;
void main(){
 vec4 ink=texture(source,uv);
 float grain=noise2(coord*840.);
 float release=fly+(scene==4?h:0.)+strain*.75;
 float alpha=ink.a*(1.-smoothstep(.035,.54,release+grain*release*.68));
 vec3 c=ink.r*silver()*(.93+.26*grain);
 if(scene==1){
  c*=mix(1.,1.4,smoothstep(.42,.88,uv.y));
  float w=exp(-length((uv-vec2(.24,.63))*vec2(9.,5.)));
  c+=tint*w*.28*(1.+.19*sin(2.*t));
 }
 if(scene==3)c+=vec3(1.,.75,.36)*exp(-length((uv-vec2(.925,.53))*vec2(39.,14.)))*2.;
 if(scene==4)c*=1.26;
 col=vec4(c,alpha);
}
