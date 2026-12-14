// All the pictures on this site are made here: four landscapes, the glass, what moves inside it, and the spray.
const H = `precision highp float;precision highp int;precision highp sampler2D;precision highp sampler3D;out vec4 o;`;
const NOISE2 = `float h1(float n){return fract(sin(n*127.1)*43758.5453);}float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n2(p);p=p*2.03+17.1;a*=.5;}return s;}`;

export const QUAD = `in vec3 position;out vec2 u;void main(){u=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}`;

// painted once per perfume into a texture, then only read
export const LAND = H + NOISE2 + `in vec2 u;uniform int k;uniform float asp;
float ridge(float x,float s,float a,float f){return a*(fb(vec2(x*f+s*7.3,s*3.1))-.45);}
float pines(vec2 p,float base,float s,float w,float h){float c=floor(p.x/w),m=0.;for(float j=-1.;j<2.;j++){float i=c+j,r=h1(i+s*31.),x=(i+.5+(r-.5)*.7)*w,y=base,hh=h*(.5+r*.8),q=(p.y-y)/hh;if(q>-1.&&q<1.){float t=fract(q*7.+r);float ww=w*.62*(1.-max(q,0.))*(.72+.28*(1.-t));m=max(m,smoothstep(.0025,-.0025,abs(p.x-x)-max(ww,.0012)));}}return m;}
float disc(vec2 p,vec2 c,float r,float s){return smoothstep(r+s,r-s,length(p-c));}
void main(){vec2 p=vec2(u.x*asp,u.y);vec3 c;
if(k==0){ // dawn over misty ridges, one column of smoke
  c=mix(vec3(.96,.85,.83),vec3(.60,.55,.76),smoothstep(.42,1.,u.y));c=mix(c,vec3(.86,.78,.88),.5*fb(p*vec2(1.6,5.)+3.));
  float d=length(p-vec2(asp*.66,.71));c+=vec3(.34,.22,.16)*exp(-d*d*9.);c=mix(c,vec3(1.35,1.2,1.12),smoothstep(.064,.06,d));
  for(int i=0;i<6;i++){float f=float(i),b=.60-f*.088+ridge(p.x,f+1.,.34-.02*f,1.5+f*.5);float m=smoothstep(.003,-.003,u.y-b);vec3 rc=mix(vec3(.73,.67,.83),vec3(.16,.12,.27),pow(f/5.,1.15));rc=mix(rc,vec3(.92,.84,.90),smoothstep(b,b-.2,u.y)*(.62-f*.07));if(i>2)m=max(m,pines(p,b-.012,f,.03+.016*(f-3.),.05+.045*(f-3.)));c=mix(c,rc,m);}
  float sx=asp*.29+.03*sin(u.y*9.)+.05*(u.y-.3)*sin(u.y*23.+2.),sw=.006+.07*max(u.y-.26,0.);float sm=smoothstep(sw,0.,abs(p.x-sx))*step(.26,u.y)*smoothstep(1.,.45,u.y)*(.35+.9*fb(p*vec2(13.,5.)));c=mix(c,vec3(.97,.93,.97),clamp(sm,0.,.8));
  float hut=step(abs(p.x-asp*.29),.028)*step(.225,u.y)*step(u.y,.25)+step(abs(p.x-asp*.29),.042-max(u.y-.25,0.)*1.5)*step(.25,u.y)*step(u.y,.275);c=mix(c,vec3(.15,.1,.22),clamp(hut,0.,1.));c=mix(c,vec3(1.9,1.1,.5),step(abs(p.x-asp*.29-.008),.006)*step(.232,u.y)*step(u.y,.243));
}else if(k==1){ // the last hour of sun on a hay meadow
  c=mix(vec3(1.,.80,.42),vec3(.98,.66,.33),smoothstep(.35,.7,u.y));c=mix(c,vec3(.86,.55,.42),smoothstep(.65,1.05,u.y));
  float d=length(p-vec2(asp*.36,.56));c+=vec3(.75,.42,.12)*exp(-d*d*6.);c=mix(c,vec3(2.1,1.75,1.1),smoothstep(.105,.1,d));
  c=mix(c,vec3(1.,.74,.46),.55*smoothstep(.5,.75,fb(p*vec2(1.3,7.)+9.))*smoothstep(.5,.75,u.y));
  for(int i=0;i<4;i++){float f=float(i),b=.47-f*.09+ridge(p.x,f+11.,.2,1.1+f*.3);float tr=0.;if(i<3)for(float j=-1.;j<2.;j++){float w=.16-.03*f,ii=floor(p.x/w)+j,r=h1(ii+f*9.);if(r>.35){vec2 q=p-vec2((ii+.5+(r-.5)*.6)*w,b+.02+.03*r);q.y*=1.15;tr=max(tr,smoothstep(.006,-.006,length(q)-(.028+.034*r)*(1.+.35*n2(p*60.))));}}
    float m=max(smoothstep(.003,-.003,u.y-b),tr);vec3 rc=mix(vec3(.97,.66,.27),vec3(.42,.22,.05),f/3.2);rc*=.86+.3*fb(p*vec2(5.,40.)+f);rc+=vec3(.5,.28,.04)*exp(-d*d*5.)*(1.-f*.2);c=mix(c,rc,m);}
  for(float i=0.;i<46.;i++){float r=h1(i+3.),x=(i+r)/46.*asp,h=.12+.2*h1(i*3.1),b=(p.y)/h;float lean=(r-.5)*.09*b*b;float st=smoothstep(.0028,.0008,abs(p.x-x-lean))*step(b,1.);st=max(st,disc((p-vec2(x+(r-.5)*.09,h))*vec2(1.,.42),vec2(0.),.0075+.006*r,.002));c=mix(c,mix(vec3(.30,.14,.02),vec3(1.5,.92,.3),r*r),st*.9);}
  for(float i=0.;i<34.;i++){vec2 q=vec2(h1(i*7.7)*asp,.1+.62*h1(i*5.3));c+=vec3(1.9,1.2,.4)*disc(p,q,.0026+.003*h1(i),.0015);}
}else if(k==2){ // a road after thunder, the sky lying in it
  float hz=.43;vec2 q=p;float below=step(u.y,hz);if(below>.5){q.y=2.*hz-u.y;q.x+=(.006+.05*(hz-u.y))*(n2(vec2(p.x*9.,u.y*110.))-.5);}
  c=mix(vec3(.87,.96,.88),vec3(.24,.50,.56),smoothstep(.45,.98,q.y));float cl=fb(q*vec2(1.7,3.4)+vec2(4.,1.));c=mix(c,vec3(.23,.40,.46),smoothstep(.42,.72,cl)*smoothstep(.5,.8,q.y)*.85);c+=vec3(.5,.52,.3)*exp(-pow(length((q-vec2(asp*.58,.56))*vec2(.8,1.8)),2.)*9.);
  for(int i=0;i<4;i++){float f=float(i),b=hz+.15-f*.045+ridge(q.x,f+21.,.22-.03*f,1.2+f*.7);float m=smoothstep(.003,-.003,q.y-b);if(i>1)m=max(m,pines(q,b-.01,f+4.,.045,.12));vec3 rc=mix(vec3(.52,.74,.70),vec3(.06,.22,.20),f/3.);c=mix(c,rc,m);}
  for(float i=0.;i<9.;i++){float x=asp*(.06+.11*i+.02*h1(i)),h=hz+.03+.10*abs(x/asp-.5)*2.2;float pl=step(abs(q.x-x),.0016)*step(q.y,h);c=mix(c,vec3(.05,.16,.16),pl);c+=vec3(2.3,1.75,.8)*disc(q,vec2(x,h),.0065,.002);c+=vec3(.5,.36,.14)*exp(-length(q-vec2(x,h))*36.);}
  if(below>.5){c*=.82;float dep=(hz-u.y)/hz;vec2 g=vec2((p.x-asp*.5)/(.06+dep*.9),1./(.05+dep));float ed=smoothstep(.95,1.02,abs(g.x));c=mix(c,vec3(.10,.27,.20)*(.7+.6*n2(p*vec2(90.,40.))),ed);c=mix(c,vec3(.95,.97,.9),step(abs(g.x),.018)*step(.45,fract(g.y*1.1))*.75*(1.-ed));}
  float rn=step(.984,h2(vec2(floor(p.x*210.+u.y*9.),floor(u.y*16.+h1(floor(p.x*210.+u.y*9.))*8.))));c=mix(c,vec3(.93,1.,.97),rn*.3);
}else{ // a harbour town at midnight, fires on the beach
  float hz=.40;vec2 q=p;float below=step(u.y,hz);if(below>.5){q.y=2.*hz-u.y;q.x+=.02*(n2(vec2(p.x*14.,u.y*90.))-.5);}
  c=mix(vec3(.31,.23,.49),vec3(.055,.06,.19),smoothstep(.40,.9,q.y));c+=vec3(.36,.15,.16)*exp(-pow((q.y-.43)*7.,2.));c+=step(.9965,h2(floor(p*190.)))*step(.55,q.y)*.7;
  float md=length(q-vec2(asp*.78,.80));c+=vec3(.16,.15,.22)*exp(-md*md*22.);c=mix(c,vec3(1.15,1.05,.9),smoothstep(.038,.035,md)*smoothstep(.030,.034,length(q-vec2(asp*.78+.018,.812))));
  for(int i=0;i<3;i++){float f=float(i),b=hz+.17-f*.06+ridge(q.x,f+41.,.24-.05*f,1.3+f*.5);float m=smoothstep(.003,-.003,q.y-b);vec3 rc=mix(vec3(.15,.12,.31),vec3(.045,.04,.12),f/2.);c=mix(c,rc,m);
    vec2 g=q*vec2(64.,58.)+f*13.,id=floor(g);float r=h2(id+f*3.);if(r>.80-.08*f&&q.y<b-.01&&q.y>hz){vec2 z=fract(g)-.5;c+=mix(vec3(2.6,1.25,.35),vec3(2.4,2.,1.2),h2(id+9.))*smoothstep(.2,.1,length(z))*(r*1.1);}}
  for(float i=0.;i<5.;i++){vec2 f0=vec2(asp*(.12+.19*i+.05*h1(i+2.)),hz+.012);float l=length((q-f0)*vec2(1.,.6));c+=vec3(1.5,.5,.1)*exp(-l*46.);c=mix(c,vec3(3.2,1.7,.5),smoothstep(.016,.008,l+.006*n2(q*120.)));for(float j=0.;j<9.;j++){float r=h1(i*13.+j);c+=vec3(3.,1.3,.3)*disc(q,f0+vec2((r-.5)*.11,.03+.16*h1(j+i*5.)),.0026,.0012);}}
  if(below>.5)c*=.78;
}o=vec4(c,1.);}`;

// soft focus: a lens-shaped blur, so small lights open into discs
export const BLUR = H + `in vec2 u;uniform sampler2D a;uniform float r,asp;void main(){vec3 s=vec3(0.);float w=0.;for(int i=0;i<72;i++){float f=float(i),q=sqrt((f+.5)/72.),t=f*2.39996;vec3 c=texture(a,u+vec2(cos(t)/asp,sin(t))*q*r).rgb;float k=.35+dot(c,c);c=min(c,vec3(2.2));s+=c*k;w+=k;}o=vec4(s/w,1.);}`;

const ENV = `uniform sampler2D eA,eB,bA,bB;uniform float mx,lod;
vec3 tone(vec3 c){float m=max(c.r,max(c.g,c.b));if(m>1.)c=mix(c/m,vec3(1.,.97,.9),clamp((m-1.)*.42,0.,.85));return c;}
vec2 euv(vec3 d){vec2 s=d.xy/max(-d.z,.14);return .5+.5*s*vec2(1.1,1.5)/(1.+length(s)*.8);}
vec3 sharp(vec3 d){vec2 v=euv(d);return tone(mix(textureLod(eA,v,lod).rgb,textureLod(eB,v,lod).rgb,mx));}
vec3 soft(vec3 d){vec2 v=euv(d);return tone(mix(textureLod(bA,v,0.).rgb,textureLod(bB,v,0.).rgb,mx));}
float studio(vec3 d){if(d.z<.0)return 0.;vec2 s=d.xy/(d.z+.35);float w=smoothstep(-1.12,-1.06,s.x)*smoothstep(-.52,-.58,s.x)*smoothstep(-.42,-.34,s.y)*smoothstep(1.2,1.1,s.y);w*=smoothstep(.012,.03,abs(s.x+.82))*smoothstep(.015,.035,abs(s.y-.36));float b=smoothstep(.80,.86,s.x)*smoothstep(1.02,.96,s.x)*smoothstep(-.7,-.5,s.y)*smoothstep(.9,.7,s.y);return w+b*.5;}`;

// a slab of stone, drawn once and then only read: shade, height, veins, polish. It repeats without a seam.
export const STONE = H + `in vec2 u;float h(vec2 p,float n){p=mod(p,n);p=fract(p*vec2(.1234,.3456)+n*.017);p+=dot(p,p+45.32);return fract(p.x*p.y*9.7);}
float v(vec2 p,float n){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h(i,n),h(i+vec2(1,0),n),f.x),mix(h(i+vec2(0,1),n),h(i+vec2(1,1),n),f.x),f.y);}
float fbm(vec2 p,float n){float s=0.,a=.5;for(int i=0;i<6;i++){s+=a*v(p*n,n);n*=2.;a*=.5;}return s;}
float cell(vec2 p,float n,float r){p*=n;vec2 i=floor(p),f=fract(p);float d=9.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y),c=i+g;float a=h(c+3.,n);if(a<r)continue;vec2 q=g+vec2(h(c,n),h(c+7.,n))-f;d=min(d,length(q*vec2(.55+a*.5,1.4))/(.25+.75*h(c+13.,n)));}return d;}
void main(){vec2 w=vec2(fbm(u,3.),fbm(u+.37,3.))-.5;float lay=fbm(u*vec2(1.,1.)+w*.10,4.),fine=fbm(u+w*.05,32.),big=fbm(u+w*.2,2.);
 float ve=1.-smoothstep(0.,.035,abs(fbm(u+w*.35,3.)-.5));ve=max(ve*.8,(1.-smoothstep(0.,.016,abs(fbm(u+w*.22+.5,5.)-.47)))*.55)*smoothstep(.35,.6,big);
 float pit=smoothstep(.34,.12,cell(u+w*.03,26.,.55))+.7*smoothstep(.36,.14,cell(u+w*.02+.21,70.,.45));pit*=smoothstep(.36,.56,fbm(u+.11,5.));float gr=v(u*400.,400.);
 pit*=.62;float sh=.56+(lay-.5)*.62+(fine-.5)*.30+(gr-.5)*.07-pit*.30;
 o=vec4(clamp(sh,0.,1.),clamp(.62+(fine-.5)*.26+(gr-.5)*.05-pit*.5-ve*.05,0.,1.),ve,clamp(.30+(lay-.5)*.5+pit*.7+(fine-.5)*.5,0.,1.));}`;

// the view out of the window and the stone sill the bottle stands on
export const BACK = H + NOISE2 + `in vec2 u;uniform sampler2D bA,bB,stn,prof;uniform float mx,asp,tasp,pan,sill,time;uniform vec4 sh[4];uniform vec3 sc[4],stA,stB;uniform vec2 lift;vec3 tone(vec3 c){float m=max(c.r,max(c.g,c.b));if(m>1.)c=mix(c/m,vec3(1.,.97,.9),clamp((m-1.)*.42,0.,.85));return c;}
void main(){vec2 v=u-.5;if(asp>tasp)v.y*=tasp/asp;else v.x*=asp/tasp;v=v*.86+.5;v.x+=pan;vec3 c=tone(mix(texture(bA,v).rgb,texture(bB,v).rgb,mx));float lf=mix(lift.x,lift.y,mx);vec3 air=mix(stA,stB,mx)*.35+.65;if(lf<0.)c*=1.+lf*smoothstep(.72,.1,u.x)*smoothstep(.05,.3,u.y)*smoothstep(1.05,.6,u.y);lf=max(lf,0.);c=mix(c,air,lf*(.55+.45*smoothstep(.75,.2,u.x))*(1.-.5*dot(c,vec3(.333))));
 if(sill>0.){float e=sill;vec3 st=mix(stA,stB,mx);float y=u.y/e;vec2 m=vec2(v.x,.5+(e-u.y)*.9);vec3 rf=tone(mix(texture(bA,m).rgb,texture(bB,m).rgb,mx));
  // the top lies flat and runs away from us, the front edge is worn round
  float X=(u.x-.5)*asp,ed=(asp<.8?.03:.2)+.010*(n2(vec2(X*34.,3.))-.5)+.006*(n2(vec2(X*120.,9.))-.5),t=clamp((y-ed)/(1.-ed),0.,1.),d=1./(1.-.52*t);vec2 q=vec2(X*d*.62+pan*.5,(d-1.)*e*2.3),k=vec2(1.5/1024.,0.);
  vec4 a=texture(stn,q);float bx=a.g-texture(stn,q+k.xy).g,by=a.g-texture(stn,q+k.yx).g;
  vec3 ton=mix(vec3(1.),vec3(1.10,.98,.84),a.b*.55)*(1.-.10*a.b);vec3 s=st*ton*(.62+.66*a.r)*(.86+.18*t)*clamp(1.+by*1.9+bx*.7,.6,1.4);
  m+=vec2(bx,by)*.22;rf=tone(mix(texture(bA,m).rgb,texture(bB,m).rgb,mx));s=mix(s,rf,(.10+.42*t*t)*(1.-a.a*.85));
  float front=smoothstep(ed+.004,ed-.010,y);{vec2 fq=vec2(X*.62+pan*.5,.63+(y-ed)*e*.62);vec4 b=texture(stn,fq);float fy=texture(stn,fq+k.yx).g-b.g;s=mix(s,st*(.34+.62*b.r)*(.52+.36*smoothstep(0.,.2,y))*clamp(1.+fy*3.,.5,1.5)*mix(vec3(1.),vec3(1.08,.98,.86),b.b*.5),front);}
  s+=(st*.55+rf*.25)*smoothstep(.026,.0,abs(y-ed+.006))*(.35+.65*a.r)*.55;
  for(int i=0;i<4;i++){if(sh[i].z<=0.)continue;vec2 q=vec2((u.x-sh[i].x)*asp/sh[i].z,(u.y-sh[i].y)/sh[i].z);float d=length(q*vec2(1.,3.6));
   // its own reflection in the honed stone, then the soft shadow towards us and the dark line where glass meets stone
   float my=-q.y*1.45;if(my>0.&&my<.9){float w=texture(prof,vec2((my*2.03+.1)/3.2,.5)).r*.325*.96;float so=.012+my*.10;float bm=smoothstep(w+so,w-so,abs(q.x+bx*.10))*exp(-my*4.2)*(1.-a.a*.7)*(1.-front);s=mix(s,sc[i]*.85+rf*.12,bm*.50);}
   s*=1.-.66*exp(-pow(d,1.6)*2.8)*(1.-front*.8);{vec2 sq=vec2(q.x,min(q.y,0.)*1.5+max(q.y,0.)*5.);s*=1.-.30*exp(-dot(sq,sq)*9.)*(1.-front*.6);}s*=1.-.8*smoothstep(.085,.0,abs(length(q*vec2(1.,3.4))-.185))*step(-.2,q.y)*(1.-front);vec2 k=q-vec2(.30,-.10);float cd=length(k*vec2(.9,3.1));float ca=exp(-cd*cd*3.2)*(.55+.9*pow(abs(n2(k*vec2(9.,22.)+time*.25)-.5)*2.,.7));s+=(sc[i]*1.25-.25)*ca*.55*(1.-front*.75);}
  c=mix(c,s,smoothstep(e+.0015,e-.0015,u.y));}
 c+=(h2(u*911.+time)-.5)*.012;o=vec4(c,1.);}`;

export const SOLIDV = `in vec3 position,normal;uniform mat4 modelMatrix,viewMatrix,projectionMatrix;out vec3 P,N,W;void main(){P=position;N=normal;vec4 w=modelMatrix*vec4(position,1.);W=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;

export const GLASS = H + ENV + `in vec3 P,N,W;uniform vec3 cam;uniform mat3 rot;uniform sampler2D prof,label;uniform sampler3D nz;uniform float time,level,cloud,print,thick,steps;uniform vec4 w;uniform vec3 surf,lite,deep,glow;uniform vec3 pr;
float R(float y){return textureLod(prof,vec2((y+1.6)/3.2,.5),0.).r;}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
float h3(float n){return fract(sin(n*91.7)*47453.5453);}
float F(vec3 p){return dot(p-vec3(0.,level,0.),surf)+.012*sin(p.x*6.+time*2.)*pr.x+.012*sin(p.z*5.-time*1.7)*pr.x;}
void main(){
 vec3 r0=normalize(P-cam),n=normalize(N);float c=clamp(-dot(r0,n),0.,1.),fr=.035+.965*pow(1.-c,5.);vec3 rd=refract(r0,n,1./1.44);
 // through the body to the far wall
 float T=.03;for(int i=0;i<20;i++){vec3 q=P+rd*T;float d=R(q.y)-length(q.xz);if(d<.003)break;T+=max(d*.62,.008);}for(int k=0;k<3;k++){vec3 q=P+rd*T;T+=(R(q.y)-length(q.xz))*.55;}T=max(T,.02);
 vec3 X=P+rd*T;float ry=(R(X.y+.015)-R(X.y-.015))/.03;vec3 n2=normalize(vec3(X.x,-ry*length(X.xz),X.z)+1e-5);
 vec3 out1=refract(rd,-n2,1.44);if(dot(out1,out1)<.1)out1=reflect(rd,-n2);vec3 shell=normalize(r0-n*.22*(1.-c)+n2*.10*(1.-c));
 float fa=F(P),fb=F(X),a=0.,b=T;if(fa>0.&&fb>0.)b=0.;else if(fa>0.)a=T*fa/(fa-fb);else if(fb>0.)b=T*fa/(fa-fb);float floorY=-1.38;if(rd.y<-.001){float tf=(floorY-P.y)/rd.y;b=min(b,max(tf,0.));}else if(P.y<floorY)a=max(a,(floorY-P.y)/max(rd.y,.001));
 float L=max(b-a,0.),wet=smoothstep(.0,.16,L);
 vec3 dir=rot*normalize(mix(shell,out1,wet));vec3 col=mix(soft(dir),sharp(dir),.82);col=col/(1.+max(max(col.r,max(col.g,col.b))-1.,0.)*.5);
 col*=mix(vec3(.97,.985,.98),vec3(1.),wet);
 if(L>.001){
  vec3 ab=(1.-lite)*thick;col*=exp(-ab*L*1.5);
  float ds=L/steps,j=ign(gl_FragCoord.xy),sm=0.,fo=0.,cl=0.,li=0.;float ww=w.x+w.y+w.z*.25+w.w*.45+cloud;
  if(ww>.02)for(float i=0.;i<steps;i++){vec3 q=P+rd*(a+(i+j)*ds);
   vec3 e=q*.34+vec3(0.,time*.030,time*.012);float n0=textureLod(nz,e,0.).r;vec3 ws=vec3(n0,textureLod(nz,e.yzx+.37,0.).r,textureLod(nz,e.zxy+.71,0.).r)-.5;
   if(w.x+w.w*.45>.02){float d=textureLod(nz,q*.42+ws*.95+vec3(0.,time*.045,0.),0.).r;float den=smoothstep(.55,.70,d)*(.5+1.3*smoothstep(level+.1,-1.2,q.y));sm+=den*ds*(w.x+w.w*.45);li+=den*ds*smoothstep(.62,.8,n0+.1);}
   if(w.y>.02){float d=textureLod(nz,vec3(q.x*.22,q.y*.62-time*.018,q.z*.22)+ws*.55,0.).r;fo+=abs(fract(d*5.)-.5)*ds*w.y;}
   if(cloud>.01)cl+=smoothstep(.2,.75,textureLod(nz,q*.5+ws,0.).r)*ds*cloud;
   if(w.z>.02)fo+=(n0-.5)*ds*w.z*.5;}
  float A=1.-exp(-sm*5.2);col=mix(col,mix(deep,lite,clamp(li*2.2,0.,.7)),A*.94);
  float back=pow(clamp(dot(rot*rd,normalize(vec3(.25,.12,-1.))),0.,1.),6.);
  col*=mix(vec3(1.),.62+glow*(.35+1.5*fo/max(L,.15)),clamp(w.y,0.,1.)*.9);col+=glow*w.y*back*.20*clamp(L,0.,1.2);
  // things carried on three inner shells: rain that climbs, sparks, slow bubbles
  float A2=dot(rd.xz,rd.xz),B2=dot(P.xz,rd.xz);
  for(int i=0;i<3;i++){float fi=float(i),rr=.24+.25*fi,C2=dot(P.xz,P.xz)-rr*rr,D2=B2*B2-A2*C2;if(D2<0.)continue;D2=sqrt(D2);for(int s=0;s<2;s++){float t=(-B2+(s==0?-D2:D2))/A2;if(t<a||t>b)continue;vec3 q=P+rd*t;float Ry=R(q.y);if(rr>Ry-.05)continue;float near=1.-.55*t/max(T,.1);float an=atan(q.x,q.z)/6.2831853+.5;
    if(w.z>.02){float N=9.+fi*7.,g=an*N,id=floor(g),h=h3(id+fi*57.),yy=q.y*1.25-time*(.35+.55*h)+h*9.,f=fract(yy),hh=h3(floor(yy)+id*3.1+fi);float x=abs(fract(g)-.5-(hh-.5)*.5)*6.283*rr/N*1.;float dr=smoothstep(.017,.006,x)*smoothstep(.0,.06,f)*smoothstep(.55,.06,f)*step(.35,hh);dr+=1.6*smoothstep(.024,.012,length(vec2(x,(f-.5)/1.25)))*step(.35,hh);col=mix(col,vec3(1.,1.04,1.02),clamp(dr*near*w.z*.85,0.,1.));}
    if(w.w>.02){float N=7.+fi*6.,g=an*N,id=floor(g),h=h3(id+fi*23.),yy=q.y*2.3-time*(.5+1.1*h)+h*7.,iy=floor(yy),hh=h3(iy*1.7+id*5.3+fi*11.);vec2 z=vec2((fract(g)-.5-(hh-.5)*.6+.10*sin(time*3.+hh*20.))*6.283*rr/N,(fract(yy)-.5)/2.3);float tw=pow(.5+.5*sin(time*(5.+9.*hh)+hh*40.),2.);z.y*=z.y<0.?.35:1.;float dd=dot(z,z);float sp=(exp(-dd*9000.)*2.6+exp(-dd*700.)*.42)*step(.34,hh)*(.25+tw);col+=vec3(1.5,.62,.16)*sp*near*w.w*(1.+pr.y);}
    if(w.y>.02){float N=6.+fi*4.,g=an*N,id=floor(g),h=h3(id+fi*71.),yy=q.y*1.7-time*.045*(.4+h)+h*5.,hh=h3(floor(yy)*2.3+id+fi*7.);vec2 z=vec2((fract(g)-.5-(hh-.5)*.5)*6.283*rr/N,(fract(yy)-.5)/1.7);float rad=.012+.034*hh*hh,dd=length(z);float bu=step(.55,hh)*(smoothstep(.007,.0,abs(dd-rad))*.55+smoothstep(.012,.0,length(z-vec2(-.35,.4)*rad))*.9);col+=vec3(1.,.85,.5)*bu*near*w.y;}
  }}
  col=mix(col,lite*1.04,1.-exp(-cl*5.5));
 }
 // where the liquid meets the glass, and the top of it seen from above
 float mn=smoothstep(.030,.0,abs(fa))*step(floorY,P.y);col=mix(col,mix(lite,vec3(1.),.35),mn*.55);if(fa>0.&&fb<0.)col=mix(col,lite*1.1+.04,.20);
 // dip tube
 float tm=-dot(P.xz,rd.xz)/max(dot(rd.xz,rd.xz),1e-4);vec3 tq=P+rd*tm;float td=length(tq.xz);if(tm>0.&&tm<T&&tq.y>-1.3){float tb=smoothstep(.036,.030,td);col=mix(col,col*.82+.10,tb*.75);col+=tb*smoothstep(.016,.028,td)*.16;}
 // the glass itself
 col*=mix(.36,1.,smoothstep(.0,.40,c));col+=.10*smoothstep(.16,.05,abs(c-.20))*(.4+lite*.6);
 vec3 rr=rot*reflect(r0,n);col=mix(col,soft(rr),clamp(fr*.85,0.,1.));// the photographer keeps the window's shine off the lettering; the enamel is raised and throws a soft shadow into the glass
 vec2 lv=vec2(atan(P.x,P.z)/1.5+.5,(P.y+1.14)/.86);float lm=P.z>0.?print*smoothstep(.04,.2,lv.x)*smoothstep(.96,.8,lv.x)*smoothstep(-.02,.1,lv.y)*smoothstep(1.06,.92,lv.y):0.;
 col+=studio(rr)*(.34+.5*fr)*vec3(1.,.985,.96)*(1.-.93*lm);col+=studio(rot*reflect(rd,-n2))*.13*(.5+lite*.5)*(1.-.8*lm);
 if(lm>0.){vec2 c2=clamp(lv,.002,.998);float big=smoothstep(.22,.34,lv.y);col*=1.-print*mix(.42*min(1.,textureLod(label,c2,5.).r*2.4),.60*min(1.,textureLod(label,c2+vec2(-.006,.010),3.2).r*1.5+textureLod(label,c2,5.).r*.9),big);}
 if(print>0.&&P.z>0.&&lv.x>0.&&lv.x<1.&&lv.y>0.&&lv.y<1.){float k=texture(label,lv).r,up=k-texture(label,lv+vec2(-.003,.006)).r;col=mix(col,vec3(.97,.955,.93)*(.93+.10*clamp(n.y+.4,0.,1.)+.16*up),k*print*.97);}
 o=vec4(col,1.);}`;

export const METAL = H + ENV + `in vec3 P,N,W;uniform vec3 cam,tint;uniform mat3 rot;void main(){vec3 r0=normalize(P-cam),n=normalize(N);vec3 r=rot*reflect(r0,n);float c=clamp(-dot(r0,n),0.,1.);vec3 e=soft(r);float l=dot(e,vec3(.33));vec3 col=mix(vec3(l),e,.55)*tint*(.45+.65*smoothstep(-.9,.8,r.y));col+=studio(r)*.75*mix(tint,vec3(1.),.5);col*=.55+.45*smoothstep(0.,.35,c);col+=tint*.06;col*=.94+.06*sin(P.y*190.)*step(abs(P.y-1.43),.07);o=vec4(col,1.);}`;

// the spray: each grain leaves the nozzle, wanders, and settles on a letter
export const MISTV = `in vec2 a0,a1,a2;in vec4 s;uniform float age,m,time,size,dpr,loose,vw;uniform vec4 box;uniform vec2 noz,asp;out float al;out float hue;
vec2 curl(vec2 p,float t){return vec2(sin(p.y*3.1+t+s.x*6.)+.5*sin(p.y*7.7-t*1.3),cos(p.x*2.7-t*.8+s.y*6.)+.5*cos(p.x*6.1+t));}
void main(){float k=clamp(m*1.35-s.y*.35,0.,2.);vec2 t0=k<1.?mix(a0,a1,smoothstep(0.,1.,k)):mix(a1,a2,smoothstep(1.,2.,k));float mv=k<1.?k*(1.-k)*4.:(k-1.)*(2.-k)*4.;
 vec2 tg=box.xy+t0*box.zw;float l=clamp((age-s.x*.9)/(1.1+s.z*.9),0.,1.),e=1.-pow(1.-l,3.);
 vec2 far=noz+(tg-noz)*(.62+.5*s.w)+vec2(0.,.12*(s.z-.5));vec2 p=mix(mix(noz,far,e),tg,e*e);
 p+=curl(p*1.4,time*.5)*(.15*l*(1.-l)*4.*.6+.055*mv*(.4+s.z)+.0016+loose*(.004+.030*s.w*s.w))/vec2(1.,asp.x/asp.y>0.?1.:1.);
 al=smoothstep(0.,.06,l)*(1.-.45*loose*s.w);hue=s.z;gl_Position=vec4(p,0.,1.);gl_PointSize=size*dpr*(.65+.9*s.w*s.w+1.5*(1.-e));}`;
export const MISTF = H + `in float al,hue;uniform vec3 ca,cb;uniform float fade;void main(){float d=length(gl_PointCoord-.5);float a=smoothstep(.5,.22,d)*al*fade;if(a<.01)discard;o=vec4(mix(ca,cb,hue*hue),a);}`;
