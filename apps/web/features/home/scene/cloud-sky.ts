import * as T from "three"

import type { Sky } from "./sky-time"
import { clamp, mix } from "./world"

const VERTEX =
	"varying vec2 q;uniform float as;void main(){q=vec2((position.x*.5+.5)*as,position.y*.5+.5);gl_Position=vec4(position.xy,0.,1.);}"

const FRAGMENT = `precision highp float;varying vec2 q;uniform float as,tm,on,up,light,glow,full;uniform vec2 sun,moon,px;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 x){vec2 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float puffs(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*(1.-abs(2.*ns(p)-1.));p=mat2(1.6,1.2,-1.2,1.6)*p+7.3;a*=.48;}return v;}
float bird(vec2 p,float s,float beat){p/=s;float x=abs(p.x);if(x>1.||abs(p.y)>1.2)return 0.;
 float y=(.55*sin(x*2.4)-.3*x)*beat,w=.13*(1.-x)+.025;return 1.-smoothstep(w,w+.07,abs(p.y-y));}
void main(){
 vec2 p=q+vec2(0.,-up);float R=as<1.?.085:.118,d=length(p-sun),n=length(p-moon);
 vec3 dawn=mix(vec3(1.,.5,.24),mix(vec3(.93,.42,.5),vec3(.3,.26,.6),smoothstep(.68,1.05,p.y)),smoothstep(.45,.75,p.y));
 vec3 day=mix(vec3(.86,.93,1.),vec3(.23,.54,.9),smoothstep(.42,1.02,p.y));
 vec3 night=mix(vec3(.2,.17,.4),vec3(.018,.03,.1),smoothstep(.4,.95,p.y));
 vec2 s=p*62.,id=floor(s);float r=h(id+3.1);
 if(r>.86)night+=vec3(.8,.88,1.)*(1.-smoothstep(.0,.11,length(fract(s)-.5-.3*vec2(h(id),h(id+9.))+.15)))*(.45+.55*sin(tm*(.6+r)+r*90.))*(r-.8)*5.;
 night+=vec3(.3,.38,.62)*exp(-max(n-R,0.)*7.)*.7*full;
 float ray=ns((p-sun)/max(d,1e-3)*4.5+20.+tm*.03);
 day+=vec3(.4,.24,.06)*exp(-d*3.4)+vec3(.2,.15,.06)*ray*ray*exp(-d*1.6);
 vec3 c=mix(night,day,light);
 c=mix(c,dawn+vec3(.5,.26,.05)*exp(-d*3.),glow*(.35+.65*smoothstep(0.,.5,light))*.86);
 vec2 m=(p-moon)/R,w=m+.35*vec2(ns(m*2.1+5.),ns(m*2.1+31.));
 float sea=smoothstep(.4,.68,ns(mat2(.8,.6,-.6,.8)*w*1.5+4.)*.6+ns(mat2(.5,.87,-.87,.5)*w*3.4+9.)*.25+ns(w*8.)*.15),grain=puffs(mat2(.7,.71,-.71,.7)*m*3.+2.);
 vec3 rock=vec3(1.,.98,.92)*(1.-.3*sea)*(.86+.2*grain)*(1.-.22*dot(m,m));
 c=mix(c,rock,(1.-smoothstep(0.,.003,n-R))*full);
 c=mix(c,mix(vec3(1.,.96,.8),vec3(1.,.74,.36),glow),1.-smoothstep(0.,.003,d-R));
 if(light>.05)for(int i=0;i<7;i++){float f=float(i),k=h(vec2(f,3.7)),g=h(vec2(f,9.1));
  vec2 at=vec2(mod(as*.55+f*.075+k*.06+tm*.016,as+.4)-.2,.8+abs(f-3.)*-.022+g*.05+.012*sin(tm*.5+f));
  c=mix(c,vec3(.08,.1,.2),bird(p-at,.013+.007*g,.45+.75*sin(tm*(4.2+k)+f*2.))*light);}
 for(int i=0;i<5;i++){float f=float(i),z=1.+f*.55;
  vec2 u=vec2((p.x+px.x*z)*(2.5-f*.32)+tm*.012*z+f*17.,(p.y+px.y*z)*(3.9-f*.5)+f*5.);
  float base=.55-f*.13,e=puffs(u),k=e*.42+(base-p.y);
  float cover=smoothstep(.24,.262+f*.01,k);
  if(cover<=0.)continue;
  float lit=clamp((e-puffs(u+vec2(-.12,.2)))*2.1+.5,0.,1.);
  float rim=1.-smoothstep(.24,.36,k);
  float g=mix(mix(.56,.93,lit)+rim*.2,.9,.34-f*.08);
  vec3 bright=mix(vec3(.5,.62,.86),vec3(1.,.985,.97),smoothstep(.5,.98,g+.1*exp(-d*2.5)));
  vec3 warm=mix(vec3(.42,.27,.5),vec3(1.,.66,.46),smoothstep(.52,1.02,g))+vec3(.3,.12,0.)*exp(-d*2.4);
  vec3 dark=mix(vec3(.045,.06,.15),vec3(.5,.58,.82),smoothstep(.55,1.08,g))*(.62+.75*exp(-n*1.5)*full);
  vec3 cloud=mix(mix(dark,bright,light),warm,glow*(.15+.7*smoothstep(0.,.6,light)));
  c=mix(c,cloud,cover);}
 gl_FragColor=vec4(min(c,1.)*on,on);}`

export function createCloudSky() {
	const uniforms = {
		as: { value: 1 },
		tm: { value: 0 },
		on: { value: 1 },
		up: { value: 0 },
		light: { value: 0 },
		glow: { value: 0 },
		full: { value: 1 },
		moon: { value: new T.Vector2() },
		sun: { value: new T.Vector2() },
		px: { value: new T.Vector2() },
	}
	const sheet = new T.Mesh(
		new T.PlaneGeometry(2, 2),
		new T.ShaderMaterial({
			uniforms,
			vertexShader: VERTEX,
			fragmentShader: FRAGMENT,
			depthTest: false,
			depthWrite: false,
			blending: T.CustomBlending,
			blendSrc: T.OneFactor,
			blendDst: T.OneMinusSrcAlphaFactor,
		})
	)
	sheet.frustumCulled = false
	sheet.renderOrder = -9

	const drift = (
		sky: Sky,
		seconds: number,
		scroll: number,
		aspect: number,
		x: number,
		y: number
	) => {
		const isTall = aspect < 1
		uniforms.as.value = aspect
		uniforms.tm.value = seconds
		uniforms.up.value = scroll * 0.3
		uniforms.on.value = 1 - clamp((scroll - 0.55) / 0.4)
		const across = aspect * (isTall ? 0.27 : 0.2)
		const top = isTall ? 0.83 : 0.76
		uniforms.sun.value.set(across, mix(0.3, top, sky.sun))
		uniforms.moon.value.set(across, mix(0.3, top, sky.moon))
		uniforms.light.value = sky.light
		uniforms.glow.value = sky.glow
		uniforms.full.value = clamp(sky.moon * 1.6)
		uniforms.px.value.set(x * 0.012, y * -0.01)
		sheet.visible = scroll < 0.97
	}
	return { sheet, drift }
}
