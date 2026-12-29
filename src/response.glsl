// Contact points are shared by touch, pointer and the camera's mirrored index tip.
// A four-slot ring lets older gestures finish while the next stroke is drawn.
uniform vec4 touches[4];
vec3 response(){
 vec4 contact=touches[gl_VertexID%4];
 float age=contact.z;
 float u=R.x,v=R.y,w=R.z,d=R.w;
 float strength=contact.w*(1.-smoothstep(.35,1.8,age))*smoothstep(.0,.075,age);
 float angle0=u*TAU;
 vec2 unit=vec2(cos(angle0),sin(angle0));
 hue=mix(tint,silver(),w)*(.18+.53*d*d);
 sizePx=1.64+pow(S.w,7.)*2.;
 // Discrete plane-tree leaves rotate around the contact point.
 vec4 seed=rnd(int(v*11.)+619);
 float a=seed.w*TAU+age*(1.2+seed.x);
 float r=.032+.24*age*seed.y;
 vec2 center=vec2(cos(a),sin(a))*r+vec2(0.,-.11*age);
 float leaf=.037*(.59+seed.x)*(.72+.29*cos(5.*angle0)+.10*cos(10.*angle0));
 vec2 q=center+rot(a*2.)*unit*leaf*sqrt(w);
 hue*=1.19+1.48*pow(w,7.);
 sizePx+=.36;
 float z=1.+seed.x;
 hue*=strength*(.43+.57*smoothstep(.04,.29,age));
 return vec3((contact.xy+q-shift)*z+cam.xy,z+cam.z);
}
