export const EARTH_VERTEX =
	"varying vec2 q;uniform float as;void main(){q=vec2((position.x*.5+.5)*as,position.y*.5+.5);gl_Position=vec4(position.xy,0.,1.);}"
export const EARTH_FRAGMENT = `precision highp float;varying vec2 q;uniform sampler2D map;uniform vec3 A,B;uniform vec2 C,X;uniform float tm,E,pu,on,lod;uniform mat3 ra,rb;
float h(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float ns(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
float tx(vec2 u,float k){return textureLod(map,vec2(u.x,(clamp(1.-u.y,.002,.998)+k)/3.),lod).r;}
vec3 ground(float d,float lat){float a=abs(lat);vec3 sea=mix(vec3(.012,.07,.24),vec3(.03,.2,.42),smoothstep(.03,.12,d));
 vec3 land=mix(vec3(.09,.26,.06),vec3(.3,.36,.12),smoothstep(.3,.5,d));land=mix(land,vec3(.82,.58,.3),smoothstep(.5,.85,d));
 land=mix(land,vec3(.9,.95,1.),smoothstep(.78,.93,a)*smoothstep(.3,.7,d));return mix(sea,land,smoothstep(.1,.2,d));}
vec4 globe(vec2 p,vec3 c,mat3 r,vec2 to){vec2 d=(p-c.xy)/c.z;float l=length(d);if(l>1.6)return vec4(0.);
 vec3 S=normalize(vec3(-.62,.5,.42));vec2 e=d/max(l,1e-4);
 float hot=max(dot(e,to),0.),ex=exp(-max(l-1.,0.)*26.);vec3 ha=ex*(vec3(.3,.62,1.2)*(.16+.4*max(dot(e,S.xy),0.))+vec3(1.,.42,.12)*E*.9*pow(hot,5.));
 if(l>=1.)return vec4(ha,0.);
 vec3 n=vec3(d,sqrt(1.-l*l)),g=r*n;vec2 u=vec2(atan(g.x,g.z)/6.28318+.5,asin(clamp(g.y,-1.,1.))/3.14159+.5);
 float day=tx(u,0.),cl=tx(vec2(fract(u.x+tm*.0006),u.y),1.),li=tx(u,2.);
 float sun=max(dot(n,S),0.);vec3 lp=vec3(to*1.04,.34),v=lp-n;float dd=dot(v,v),fl=max(dot(n,normalize(v)),0.)/(1.+dd*4.2)*E*(1.25+pu*1.6);
 vec3 k=mix(ground(day,g.y)*1.15,vec3(.95),cl*.82),c0=k*(sun*.95*vec3(1.,.97,.92)+.045+fl*1.5*vec3(1.,.42,.15))+li*(1.-cl*.7)*(1.-smoothstep(0.,.35,sun))*.6*vec3(1.,.72,.35);
 float wd=acos(clamp(dot(n,normalize(vec3(to,.42))),-1.,1.)),reach=(.5+.4*E);
 float m=ns(g*7.)*.6+ns(g*15.)*.28+ns(g*31.)*.12,vein=1.-abs(2.*m-1.),near=smoothstep(reach,.05,wd);
 float cr=smoothstep(.945-.05*near,.995,vein)*near*E*(1.1+pu*.9)+smoothstep(.8,1.,vein)*near*near*E*.35;
 c0=c0*(1.-near*E*.28)+cr*1.5*mix(vec3(1.,.2,.03),vec3(1.,.8,.42),clamp(cr*.8,0.,1.));
 float rim=pow(1.-n.z,2.6);c0+=rim*(vec3(.3,.6,1.1)*(.14+.42*sun)+vec3(1.,.4,.12)*E*.8*pow(hot,4.)*l);
 float aa=smoothstep(1.,1.-.0035/c.z*.8,l);return vec4(c0*aa+ha*(1.-aa),aa);}
void main(){vec4 a=globe(q,A,ra,X),b=globe(q,B,rb,-X);vec4 o=vec4(a.rgb+b.rgb*(1.-a.a),a.a+b.a*(1.-a.a));
 float R=.5*(A.z+B.z);vec2 d=(q-C)/R;float u=dot(d,X),w=dot(d,vec2(-X.y,X.x)),r=length(d);
 float fk=.75+.25*ns(vec3(w*5.,tm*3.,1.)),s=exp(-abs(u)*26.)*exp(-w*w*5.5)*E*(1.+pu)*fk;
 float g=s*1.15+exp(-r*4.6)*E*(.42+pu*.5)+exp(-r*1.7)*E*(.06+pu*.1);
 if(abs(u)<.42&&abs(w)<1.25)for(int i=0;i<3;i++){float f=float(i),x=u-(ns(vec3(w*5.+f*9.,tm*(1.6+f),f))-.5)*.26-(ns(vec3(w*17.,tm*4.,f+5.))-.5)*.07;g+=.0055/(abs(x)+.004)*exp(-w*w*(4.+f*3.))*E*step(.42,ns(vec3(tm*2.3,f*7.,2.)))*.55;}
 float z=fract(tm/7.),e=length(vec2(u*3.4,w));g+=exp(-pow((e-z*2.6)*13.,2.))*(1.-z)*(1.-z)*E*.3;
 o.rgb+=min(g,1.6)*vec3(1.05,.5,.2)+max(g-.7,0.)*vec3(.6,.75,.8);o.rgb=1.-exp(-o.rgb*1.25);o.rgb*=mix(.36,1.,smoothstep(.015,.125,1.-q.y));gl_FragColor=vec4(o.rgb*on,o.a*on);}`
export const DUST_VERTEX =
	"attribute vec4 s;uniform vec3 A,B;uniform vec2 C,X;uniform float as,tm,E,px;varying float b,k;void main(){float R=.5*(A.z+B.z),l=fract(tm*(.012+s.w*.03)+s.x),side=s.y<.5?-1.:1.;vec2 T=vec2(-X.y,X.x)*side;float o=.03+l*(.35+s.z*.95),u=(s.w-.5)*(.16+l*.5);vec2 p=C+(T*o+X*u)*R+X*sin(tm*.3+s.x*40.)*.004;gl_Position=vec4(p.x/as*2.-1.,p.y*2.-1.,0.,1.);b=E*(1.-l)*smoothstep(0.,.08,l)*(1.15-o*.55);k=s.z;gl_PointSize=px*R*(.004+.02*s.z*s.z*s.z);}"
export const DUST_FRAGMENT =
	"precision highp float;varying float b,k;void main(){vec2 c=gl_PointCoord-.5;float a=atan(c.y,c.x),r=.34+.1*sin(a*3.+k*40.)+.05*sin(a*5.+k*90.),m=smoothstep(r,r-.08,length(c));if(m<.02)discard;float l=(.35+1.1*max(0.,.5-c.y*.9+c.x*.5))*b;gl_FragColor=vec4(l*vec3(1.2,.62,.3)*m,m*min(1.,b*3.));}"
