// ───────────── the camera's own light: every pixel follows a real path of light, bounce after bounce, through the full surface of all it meets ─────────────
const GL_SHOOT = `vec3 gTr;uniform float uMt;
uvec4 bT(int q){return texelFetch(tB,ivec2(q&2047,q>>11),0);}uvec4 iT_(int q){return texelFetch(tI,ivec2(q&255,q>>8),0);}
bool shootR(vec3 ro,vec3 rd,float tm,bool any){
 hT=-1;hD=tm;gTr=vec3(1.);if(uNI<1)return false;rd+=step(abs(rd),vec3(1e-7))*1e-6;vec3 o=ro,d=rd,iv=1./d;int st[64];float sd[64];int sp=0,bp=-1,bs=0,cur=0,i=0;
 for(int s=0;s<900;s++){
  uint w;if(bp<0)w=iT_(i*2+1).w;else w=bT(bs+i*2+1).w;
  if(w==0u){int l=i+1,r;uvec4 a,b,c,e;if(bp<0){a=iT_(l*2);b=iT_(l*2+1);r=int(a.w);c=iT_(r*2);e=iT_(r*2+1);}else{int q=bs+l*2;a=bT(q);b=bT(q+1);r=int(a.w);q=bs+r*2;c=bT(q);e=bT(q+1);}
   vec3 p=(uintBitsToFloat(a.xyz)-o)*iv,q=(uintBitsToFloat(b.xyz)-o)*iv,m=min(p,q),n=max(p,q);float t0=max(max(m.x,m.y),max(m.z,0.)),t1=min(min(n.x,n.y),min(n.z,hD));
   p=(uintBitsToFloat(c.xyz)-o)*iv;q=(uintBitsToFloat(e.xyz)-o)*iv;m=min(p,q);n=max(p,q);float u0=max(max(m.x,m.y),max(m.z,0.)),u1_=min(min(n.x,n.y),min(n.z,hD));bool hl=t0<=t1,hr=u0<=u1_;
   if(hl&&hr){if(t0<=u0){if(sp<64){st[sp]=r;sd[sp++]=u0;}i=l;}else{if(sp<64){st[sp]=l;sd[sp++]=t0;}i=r;}continue;}
   if(hl){i=l;continue;}if(hr){i=r;continue;}}
  else{int n=int(w>>28u),f=int(w&0xfffffffu);
   if(bp<0){cur=f;int q=uNI*2+f*8;vec4 X=uintBitsToFloat(iT_(q)),Y=uintBitsToFloat(iT_(q+1)),Z=uintBitsToFloat(iT_(q+2));uvec4 I=iT_(q+3),J=iT_(q+4);if(any&&(J.w==1065353216u||J.w<1065353216u&&(J.w&1u)==1u)){bp=-1;if(sp==0)return hT>=0;bool ok=false;while(sp>0){sp--;if(sd[sp]<hD){i=st[sp];ok=true;break;}}if(!ok)return hT>=0;continue;}vec3 r0=ro-uintBitsToFloat(J.xyz)*(uMt-.5);o=vec3(dot(X.xyz,r0)+X.w,dot(Y.xyz,r0)+Y.w,dot(Z.xyz,r0)+Z.w);d=vec3(dot(X.xyz,rd),dot(Y.xyz,rd),dot(Z.xyz,rd));d+=step(abs(d),vec3(1e-7))*1e-6;iv=1./d;bs=int(I.x);nb=int(I.y);bp=sp;i=0;continue;}
   for(int k=0;k<n;k++){int q=bs+nb*2+(f+k)*5;vec3 v0=uintBitsToFloat(bT(q).xyz);uvec4 T1=bT(q+1);vec3 e1=uintBitsToFloat(T1.xyz)-v0,e2=uintBitsToFloat(bT(q+2).xyz)-v0,h=cross(d,e2);float dt=dot(e1,h);if(abs(dt)<1e-14)continue;float v=1./dt;vec3 g=o-v0;float u=v*dot(g,h);if(u<0.||u>1.)continue;vec3 j=cross(g,e1);float y=v*dot(d,j);if(y<0.||u+y>1.)continue;float t=v*dot(e2,j);if(t>1e-4&&t<hD){
     if(any){uint p=T1.w>>16u&255u,c=bT(q+3).w;if(p!=0u&&uintBitsToFloat(iT_(uNI*2+cur*8+3).z)<0.){hT=q;return true;}if(p==34u){gTr*=.94*mix(vec3(1.),pow(vec3(c&255u,c>>8u&255u,c>>16u&255u)/255.,vec3(1.1)),.5);if(gTr.r+gTr.g+gTr.b<.05){hT=q;return true;}continue;}if(p==12u&&(c>>24u)<13u)gTr*=.95*mix(vec3(1.),pow(vec3(c&255u,c>>8u&255u,c>>16u&255u)/255.,vec3(1.1)),.6);else if(p==26u)gTr*=.8;else if(p==14u||p==17u||p==28u||p==19u||(c>>24u)>76u){}else if(p==10u)gTr*=.55;else if(p==7u||p==33u||p==15u)gTr*=vec3(.34,.4,.2);else{hT=q;return true;}if(gTr.r+gTr.g+gTr.b<.05){hT=q;return true;}}
     else{hD=t;hT=q;hI=cur;hN=cross(e1,e2);hB=vec2(u,y);}}}}
  for(;;){if(bp>=0&&sp==bp){bp=-1;o=ro;d=rd;iv=1./d;}if(sp==0)return hT>=0;sp--;if(sd[sp]<hD){i=st[sp];break;}}
 }
 return hT>=0;}`;
const FS_PT_ = (() => {  const s = FS_SCENE, a = s.indexOf('vec3 E=uEye-vW;'), b = s.indexOf(GL_PATH), m = s.indexOf('uniform float uGl;\nvoid main(){'); let head = s.slice(0, m), body = s.slice(a, s.lastIndexOf('#ifdef RAY', b));
  head = head.replace('in vec3 vW,vN,vO;in vec4 vC,vM;in vec3 vI;layout(location=0)out vec4 o;', 'vec3 vW,vN,vO,vI;vec4 vC,vM;float uKind=0.;in vec2 vU;layout(location=0)out vec4 o;').replace('uGul,uKind,', 'uGul,').replace(/ vec3 sx=dFdx\(vW\).*?N=normalize\(abs\(dt\)\*N-g\);\}/s, ' gHt=H;}').replace('void written(', 'float gHt=0.;void written(').replace(/#ifdef GEM\n[\s\S]*?#endif/, '').replace('float rnd(float k){return', 'float rnd(float k){k+=gBn*7.13;return').replace('float hash(vec2 p)', 'float gBn=0.;float hash(vec2 p)').replace('vec3 rn3(float k){', 'vec3 rn3(float k){k+=gBn*7.13;');
  { const u = head.indexOf('bool shootR('), v = head.indexOf('vec3 cosd('); head = head.slice(0, u) + 'int nb;' + GL_SHOOT + '\n' + head.slice(v); }
  body = body.replace('vec3 E=uEye-vW;float dist=length(E);vec3 Vd=E/dist,Ng=', 'Ng=').replace('Ng=normalize(vN);if(dot(Ng,Vd)<0.)Ng=-Ng;', 'Ng=normalize(vN);gO=normalize(iX*hN.x+iY*hN.y+iZ*hN.z);if(dot(gO,Vd)<0.)gO=-gO;if(dot(Ng,gO)<0.)Ng=-Ng;{float k_=dot(Ng,Vd);if(k_<.01)Ng=normalize(Ng+Vd*(.02-k_));}').replace('vec3 N=Ng,alb=pow', 'N=Ng;alb=pow').replace(/bool gz=false;float swp=1\.,rough=vM\.x,tr=0\.,ao=1\.,metal=0\.,spec=1\.,coat=0\.;vec3 tt=vec3\(1\.25,1\.3,\.6\);vec3 emit=vec3\(0\.\);int pat=int\(vM\.z\*255\.\+\.5\);if\(uGl>\.5&&pat!=26\)discard;/, 'gz=false;swp=1.;rough=vM.x;tr=0.;ao=1.;metal=0.;spec=1.;coat=0.;tt=vec3(1.25,1.3,.6);emit=vec3(0.);pat=uKind>.5?0:int(vM.z*255.+.5);if(pat==26||pat==18)return;').replace(/discard;/g, '{hole=true;return;}');
  return head.replace('precision highp float;', '#define RAY\n#define PT\nprecision highp float;') + `
#define uGl 1.
uniform mat4 uIV;uniform int uMB;uniform vec4 uSd;uniform float uCl;
vec3 Vd,Ng,N,alb,tt,emit;float dist,swp,rough,tr,ao,metal,spec,coat;bool gz,hole;int pat;vec3 iX,iY,iZ;vec3 gO;float iK;
void surface(){hole=false;
${body}
}
uint sd0;float u1(){sd0=sd0*747796405u+2891336453u;uint w=((sd0>>((sd0>>28u)+4u))^sd0)*277803737u;return float((w>>22u)^w)*2.3283064e-10;}
int dm=0;vec2 u2(){dm++;if(dm>4){float a=u1();return vec2(a,u1());}vec2 g=gl_FragCoord.xy+float(dm)*vec2(17.31,41.77);return fract(vec2(hash(g),hash(g.yx+93.1))+uT*(dm==1?vec2(.9216,.84934):dm==2?vec2(.78275,.72137):dm==3?vec2(.66482,.61269):vec2(.56466,.52039)));}
vec3 o8(uint w){if((w&0xffffffu)==0xffffffu)return vec3(0.);vec2 e=vec2(w&4095u,w>>12u&4095u)/2047.-1.;vec3 n=vec3(e,1.-abs(e.x)-abs(e.y));float t=max(-n.z,0.);n.x+=n.x>=0.?-t:t;n.y+=n.y>=0.?-t:t;return normalize(n);}
vec4 c8(uint w){return vec4(w&255u,w>>8u&255u,w>>16u&255u,w>>24u)/255.;}
vec3 gV;float gNs;uniform float uMf;uniform mat4 uPW;uniform vec3 uPy;uniform float uVk;
vec3 before(){int q=uNI*2+hI*8+3;uvec4 I=texelFetch(tI,ivec2(q&255,q>>8),0);q++;uint mo=texelFetch(tI,ivec2(q&255,q>>8),0).w;q++;vec3 bd=vec3(0.);if(mo<1065353216u&&mo>1u){int t=(hT-int(I.x)-int(I.y)*2)/5,z=int(mo>>1u)+(t>>2);uint w=texelFetch(tB,ivec2(z&2047,z>>11),0)[t&3];bd=(vec3(w&1023u,w>>10u&1023u,w>>20u&1023u)-511.)*(.4/511.);}vec4 a=uintBitsToFloat(texelFetch(tI,ivec2(q&255,q>>8),0));q++;vec4 b=uintBitsToFloat(texelFetch(tI,ivec2(q&255,q>>8),0));q++;vec4 c=uintBitsToFloat(texelFetch(tI,ivec2(q&255,q>>8),0));vec4 p=vec4(vO/iK+bd,1.);return vec3(dot(a,p),dot(b,p),dot(c,p));}
void load(vec3 ro,vec3 rd){vW=ro+rd*hD;int q=uNI*2+hI*8;vec4 A=uintBitsToFloat(texelFetch(tI,ivec2(q&255,q>>8),0));q++;vec4 B=uintBitsToFloat(texelFetch(tI,ivec2(q&255,q>>8),0));q++;vec4 C=uintBitsToFloat(texelFetch(tI,ivec2(q&255,q>>8),0));q++;uvec4 I=texelFetch(tI,ivec2(q&255,q>>8),0);
 iX=A.xyz;iY=B.xyz;iZ=C.xyz;iK=uintBitsToFloat(I.z);uKind=iK<0.?1.:0.;iK=abs(iK);vec3 w=vec3(1.-hB.x-hB.y,hB);q++;{uvec4 g=texelFetch(tI,ivec2(q&255,q>>8),0);gV=uintBitsToFloat(g.xyz);gNs=g.w==1065353216u||g.w<1065353216u&&(g.w&1u)==1u?1.:0.;}vec3 r0=vW-gV*(uMt-.5);vO=vec3(dot(iX,r0)+A.w,dot(iY,r0)+B.w,dot(iZ,r0)+C.w)*iK;
 uint ma=texelFetch(tB,ivec2((hT+1)&2047,(hT+1)>>11),0).w;uvec4 e=texelFetch(tB,ivec2((hT+3)&2047,(hT+3)>>11),0),f=texelFetch(tB,ivec2((hT+4)&2047,(hT+4)>>11),0);
 vec3 n=o8(e.x)*w.x+o8(e.y)*w.y+o8(e.z)*w.z,g=normalize(iX*hN.x+iY*hN.y+iZ*hN.z);vN=dot(n,n)<1e-4?g:normalize(iX*n.x+iY*n.y+iZ*n.z);
 vC=c8(e.w)*w.x+c8(f.x)*w.y+c8(f.y)*w.z;vM=c8(ma)*w.x+c8(f.z)*w.y+c8(f.w)*w.z;vM.z=float(ma>>16u&255u)/255.;if(uKind>.5)vM.z=(float(ma>>16u&255u)*w.x+float(f.z>>16u&255u)*w.y+float(f.w>>16u&255u)*w.z)/255.;vec2 h=unpackHalf2x16(I.w);vI=vec3(h,dot(vec3(ivec3(e.xyz)>>24)/127.,w));}
// light that reaches a point: clear glass lets it through, tinted by what it crossed
void met(vec3 ro,vec3 rd,out vec3 P,out vec3 n,out vec3 a){int q=uNI*2+hI*8;vec3 X=uintBitsToFloat(texelFetch(tI,ivec2(q&255,q>>8),0).xyz);q++;vec3 Y=uintBitsToFloat(texelFetch(tI,ivec2(q&255,q>>8),0).xyz);q++;vec3 Z=uintBitsToFloat(texelFetch(tI,ivec2(q&255,q>>8),0).xyz);n=normalize(X*hN.x+Y*hN.y+Z*hN.z);if(dot(n,rd)>0.)n=-n;P=ro+rd*hD;a=pow(c8(texelFetch(tB,ivec2((hT+3)&2047,(hT+3)>>11),0).w).rgb,vec3(2.2))*.85;}
vec3 seen(vec3 o,vec3 d,float tm){return shootR(o,d,tm,true)?vec3(0.):gTr;}
uniform float uFa,uHf;
// near the lens the shadow picture is fine enough; further off, ask with a ray
vec3 sunAt(vec3 P,vec3 n){float a=shadow1(tS0,uS0,P+n*uR.x*1.6,.00025);return a>=0.?vec3(a):seen(P+n*.02,uSunD,400.);}
// one look along a ray: open sky, or a thing the sun and the sky light. soft = a bounce off something dull
bool lS=false;
vec3 look(vec3 o,vec3 d,bool soft){lS=false;if(!shootR(o,d,soft?140.:3000.,false)){lS=soft;return envAt(d,soft?1.:0.);}vec3 P,n,a;uint p=uintBitsToFloat(iT_(uNI*2+hI*8+3).z)<0.?0u:texelFetch(tB,ivec2((hT+1)&2047,(hT+1)>>11),0).w>>16u&255u;float h=hD;met(o,d,P,n,a);/* what lets the light of the sky through for the full path lets it through here too */if(soft&&(bT(hT+3).w>>24u)>76u)return envAt(d,1.);if(p==14u)return a*uEmi*2.;if(p==26u)return envAt(reflect(d,n),1.)*.12+uAvg*.05;float c=dot(n,uSunD);vec3 v=c>0.?(soft?vec3(sunVis(P+(n+uSunD)*min(.3,h*.04),n)):sunAt(P,n)):vec3(0.);return a*(uSunC/PI*v*max(c,0.)+uAvg*(.75+.25*n.y)*(soft?mix(.3,.62,smoothstep(.2,6.,h)):.8));}
mat3 fr3(vec3 n){float s=n.z>=0.?1.:-1.,a=-1./(s+n.z),b=n.x*n.y*a;return mat3(1.+s*n.x*n.x*a,s*b,-s*n.x,b,s+n.y*n.y*a,-n.y,n);}
vec3 vndf(vec3 V,float a,vec2 r){vec3 v=normalize(vec3(a*V.xy,V.z));float p=6.2831853*r.x,z=(1.-r.y)*(1.+v.z)-v.z,s=sqrt(clamp(1.-z*z,0.,1.));vec3 h=vec3(s*cos(p),s*sin(p),z)+v;return normalize(vec3(a*h.xy,max(h.z,1e-6)));}
float g1(float c,float a){float t=a*a;return 2.*c/(c+sqrt(t+(1.-t)*c*c));}
float lum(vec3 c){return dot(c,vec3(.3,.6,.1));}
vec3 glossy(vec3 l,float a,vec3 F0){float nl=dot(N,l),nv=max(dot(N,Vd),1e-3);if(nl<=0.)return vec3(0.);vec3 h=normalize(l+Vd);float nh=max(dot(N,h),0.),t=a*a,d=nh*nh*(t-1.)+1.,D=t/(PI*d*d);vec3 F=F0+(1.-F0)*pow(1.-max(dot(l,h),0.),5.);return F*D*g1(nl,a)*g1(nv,a)/(4.*nv);}
void main(){gl_FragDepth=.5;sd0=uint(uT)+7u;u1();sd0^=uint(gl_FragCoord.y)*2654435761u;u1();sd0^=sd0>>15u;sd0^=uint(gl_FragCoord.x)*3266489917u;u1();sd0^=sd0>>13u;u1();hG=true;
 vec4 wq=uIV*vec4(vU*2.-1.,0.,1.);vec3 ro=uEye,rd=normalize(wq.xyz/wq.w-uEye),rd0=rd;
 vec3 v0_=vec3(0.),th=vec3(1.),Lc=vec3(0.),Lg=vec3(0.),A=vec3(0.),n0=vec3(0.,1.,0.),p0=vec3(0.),sg=vec3(0.);bool gFst=false,gRe=false,gm=false,sq=false,hr=false,glf=false,df=false,nee=false,rs=false,ns=false,sol=false,pane=false;int gi=0,sc=0;float len=0.,d0=0.,cq=1.;vec3 pn=vec3(0.),pB=vec3(0.),pG=vec3(0.);bool gSeen=false;
#ifdef FAST
 vec3 rO0=vec3(0.),rO1=rO0,rD0=rO0,rD1=rO0,rW0=rO0,rW1=rO0,rG=rO0,rn_=vec3(0.,1.,0.);bool rDf=false,rN=false;
#endif

#define ADD(v) {vec3 z_=(v);if(sc>0||hr)z_*=min(1.,uCl*(hr?.4:cq*(sc>1&&cq<1.?.012:1.))/max(max(z_.r,max(z_.g,z_.b)),1e-6));if(df)Lg+=z_;else Lc+=z_;}
 for(int b=0;b<26;b++){gBn=float(b);
  if(!shootR(ro,rd,16000.,false)){if(!sol&&!pane){if(b==0||p0==vec3(0.))discard;}if(!nee)ADD(th*envAt(rd,sc>0?1.:0.));if(!ns&&dot(rd,uSd.xyz)>cos(max(uSd.w,.006)))ADD(th*min(uSunC*8.,vec3(120.)));break;}
  load(ro,rd);len+=hD;dist=len;Vd=-rd;float hd=hD;surface();if(hole){ro=vW+rd*(.0003+len*1e-5);continue;}
  if(gi>0)th*=exp(-sg*(sq?hd:min(hd*4.,.75)));
  if(gNs>.5&&sc>0&&!nee)ADD(th*max(envAt(rd,0.)-vec3(1.5),vec3(0.)));
  if(p0==vec3(0.)||gRe){gRe=false;pB=before();p0=vW;n0=Ng;d0=len;v0_=gV;if(pat==29&&uMf>0.){n0=Vd;hr=df=true;A=vec3(max(lum(alb),.05));th/=A;}}
  if(pat==14){ADD(th*emit*uEmi);ro=vW+rd*(.0003+len*1e-5);continue;}
  if(pat==26){float c=abs(dot(Ng,rd)),F=.04+.96*pow(1.-c,5.);F=2.*F/(1.+F);
#ifdef FAST
  {vec3 q=vW;if(rW0==vec3(0.)){rO0=q+Ng*min(.012+len*4e-4,.08);rD0=reflect(rd,Ng);rW0=th*F;}th*=(1.-F)*mix(vec3(.9),pow(vC.rgb,vec3(2.2)),.35);ro=q+rd*(.0004+len*1e-5);pane=true;pn=Ng;continue;}
#else
  if(uFa>.5&&sc==0){/* a film has one path a point: the mirror of the glass is always asked, never drawn by lot */vec3 q=vW,r0=rd;if(!gm){gm=true;Lc+=th*F*look(q+Ng*min(.012+len*4e-4,.08),reflect(rd,Ng),false);}th*=(1.-F)*mix(vec3(.9),pow(vC.rgb,vec3(2.2)),.35);ro=q+r0*(.0004+len*1e-5);pane=true;pn=Ng;continue;}
  float pF=sc==0?max(F,.5):F;if((sc==0?u2().x:u1())<pF){th*=F/pF;rd=reflect(rd,Ng);ro=vW+Ng*(.0004+len*1e-5);}else{th*=(1.-F)/(1.-pF)*mix(vec3(.9),pow(vC.rgb,vec3(2.2)),.35);ro=vW+rd*(.0004+len*1e-5);pane=true;pn=Ng;}continue;
#endif
  }
  if(pane&&hd<.4&&abs(dot(Ng,pn))>.9&&pat!=12){vec3 T1=normalize(cross(vec3(0.,1.,0.),pn)),r=vec3(-dot(Vd,T1),-Vd.y,max(dot(Vd,pn),.03)),z=vec3(4.6,2.9,4.2),p=vec3(mod(dot(vW,T1)+1.7,z.x),mod(max(vW.y,0.)+.02,z.y),0.),t3;r=mix(max(r,vec3(1e-3)),min(r,vec3(-1e-3)),step(r,vec3(0.)));t3=(step(0.,r)*z-p)/r;float t0=min(t3.x,min(t3.y,t3.z));vec3 h=p+r*t0,k=t3.y<=t0?(r.y<0.?vec3(.2,.13,.08):vec3(.62)):t3.z<=t0?vec3(.5,.47,.43)*(abs(h.x-2.6)<.75&&abs(h.y-1.55)<.45?vec3(.35,.3,.28):vec3(1.)):vec3(.46,.44,.41);if(h.z>2.&&h.y<.8&&h.x>.8&&h.x<3.4)k*=.45;ADD(th*k*(uAvg*.55+uSunC*.02)*(1.1*exp(-h.z*.42)+.12));sol=true;break;}
  pane=false;
  if(gz||pat==18){if(sc==0&&!gSeen&&pat!=18){gSeen=true;pG=before();}if(sc==0&&A==vec3(0.)&&pat!=18){
#ifndef FAST
if(uFa>.5)gRe=true;else
#endif
{A=vec3(1.);df=true;glf=true;}}bool gm=pat==18,lq=pat==34;float io=lq?1.333:1.5;vec3 n=normalize(vN),s1=-log(clamp(alb,.004,.985));if(gm){float w=u1()*3.;vec3 o3=w<1.?vec3(1.,0.,0.):w<2.?vec3(0.,1.,0.):vec3(0.,0.,1.);io=2.38+floor(w)*.03;if(gi==0)th*=o3*3.;n=normalize(iX*hN.x+iY*hN.y+iZ*hN.z);if(dot(n,vN)<0.)n=-n;s1=-log(clamp(pow(vec3(vM.x,vM.y,vM.w),vec3(2.2)),.02,.985));}
   bool in0=dot(n,rd)<0.;vec3 m=in0?n:-n;float e=in0?(gi==0?1./io:1.):(gi<=1?io:1.);if(!in0&&gi<=1&&!gm&&!lq&&shootR(vW+rd*(.00004+len*4e-6),rd,.004,false))e=1.;/* what stands in a vessel touches its wall: no sliver of air between them */float c=min(-dot(m,rd),1.),s2=e*e*(1.-c*c),F=1.;if(s2<1.){float k=sqrt(1.-s2),a=(e*c-k)/(e*c+k),f=(c-e*k)/(c+e*k);F=.5*(a*a+f*f);}if(e==1.)F=0.;
#ifndef FAST
   if(uFa>.5&&sc==0&&!gm){/* a film has few paths a point: glass is never left to luck */if(gi==0&&in0&&!gFst){gFst=true;Lc+=th*F*look(vW+m*(.0004+len*1e-5),reflect(rd,m),false);th*=1.-F;F=0.;}else if(F<.6){if(F>.02){vec3 rr=reflect(rd,m);Lc+=min(th*F*(uWa.w>.5?uAvg:envAt(rr,1.)),vec3(8.));}th*=1.-F;F=0.;}else{th*=F;F=1.;}}
#endif
   float pF=sc==0&&gi==0&&F>0.&&F<.999?max(F,.35):F;if((sc==0?u2().x:u1())<pF){th*=F/pF;rd=reflect(rd,m);ro=vW+m*(.00004+len*4e-6);if(sc==0&&gi==0&&in0)df=false;}else{th*=(1.-F)/(1.-pF);rd=e==1.?rd:refract(rd,m,e);ro=vW-m*(.00004+len*4e-6);if(in0){gi++;sg=lq?s1/(.004*exp2(vM.x*12.)):s1;sq=lq;}else{gi=max(gi-1,0);}}
   continue;}
  sol=true;
  if(pat==7||pat==33||pat==15){vec3 g=normalize(iX*hN.x+iY*hN.y+iZ*hN.z);if(dot(g,Vd)<0.)g=-g;Ng=g;N=normalize(g+N*.45);tr=max(tr,.8);}
  if(pat==29){int q=hT;vec3 a=uintBitsToFloat(bT(q).xyz),b=uintBitsToFloat(bT(q+1).xyz)-a,c=uintBitsToFloat(bT(q+2).xyz)-a,d=c-b;float lb=dot(b,b),lc=dot(c,c),ld=dot(d,d);vec3 t=lb>lc&&lb>ld?b:lc>ld?c:d,T;T=normalize(vec3(dot(iX,t),dot(iY,t),dot(iZ,t))*vec3(1.));mat3 R3=mat3(iX,iY,iZ);T=normalize(iX*t.x+iY*t.y+iZ*t.z);if(dot(T,vec3(0.,1.,0.))>0.)T=-T;vec3 W=Vd-T*dot(Vd,T);float wl=length(W);W=wl<1e-3?Ng:W/wl;float h=u1()*1.9-.95;Ng=normalize(W*sqrt(1.-h*h)+cross(T,W)*h);N=normalize(Ng-T*.06);rough=.3;spec=1.2;tr=.55;tt=vec3(1.5,1.25,1.);alb=pow(alb,vec3(.92))*1.05;}
  if(pat>39&&sc<2){float px=dist*uPxM*.75+.00012,r_=0.,m_=0.;vec3 a_=alb,n_=N,e_=vec3(0.),an=abs(vN);mat3 T=fr3(Ng);float h0=gHt;vec2 g;for(int i=0;i<2;i++){vec3 w=T[i],O=vO+vec3(dot(iX,w),dot(iY,w),dot(iZ,w))*iK*px;vec2 f=an.y>.7?O.xz:(an.x>an.z?O.zy:O.xy);a_=alb;written(pat-40,O,f,dist*uPxM,a_,r_,m_,n_,e_);g[i]=(gHt-h0)/px;}g=clamp(g,-1.5,1.5);N=normalize(Ng-T[0]*g.x-T[1]*g.y);}
  if(dot(N,Vd)<.02)N=normalize(N+Vd*(.03-dot(N,Vd)));
  ADD(th*emit*uEmi);
  if(sc>0)rough=max(rough,min(rough+.1,.3));rough=clamp(rough,.02,1.);float a=max(rough*rough,.0009),nv=max(dot(N,Vd),1e-3),ep=pat==10?.013:.0003+len*2e-5;/* fur does not blacken itself: light runs between the hairs */vec3 F0=mix(vec3(min(.04*spec,.12)),alb,metal),F=(F0+(max(vec3((1.-rough)*(pat==13?.3:1.)),F0)-F0)*pow(1.-nv,5.))*swp,dA=alb*(1.-metal)*(1.-lum(F)*.8);vec3 gP=pat==29?Ng:gO,P=vW+gP*ep,Q=vW-gP*ep;tr=min(tr,.9);if(pat==13)tr=0.;
  bool fst=sc==0&&!glf&&pat!=29;bool rg=fst&&rough>.075;if(fst){A=metal>.5?max(F0,vec3(.1)):max(dA,vec3(rg?.12:.02));}
  float pr=metal>.5?1.:clamp(lum(F)*(coat>.5?0.:1.)/(lum(F)+lum(dA)+1e-4),fst&&rough<.12&&spec>0.?.35:.06,.9);
#ifdef FAST
  if(rough>.38&&metal<.5&&pat!=29){pr=0.;dA+=F*.5;}
#endif
#define DIF(v) {vec3 q_=(v);if(fst&&metal<.5)Lg+=th*q_*dA/A;else ADD(th*q_*dA);}
#define SPC(v) {vec3 q_=(v);if(rg)Lg+=th*q_/A;else ADD(th*q_);}
#ifndef FAST
  // flesh, fruit, skin: light goes in here and comes out a little further on, red furthest
  if(fst&&pat==13&&vM.y>.06){if(u1()<pr){dA=vec3(0.);th/=pr;pr=1.;}else{th/=1.-pr;pr=0.;F0=F=vec3(0.);bool sk=vM.y>.1;vec3 nd=N;float dr=sk?max(.0024,dist*.0007):clamp(dist*.0045,.0015,.05);vec2 r=u2();float R=-log(1.-r.x*.97)*dr,h=dr*2.5;mat3 T=fr3(Ng);vec3 o0=vW+T*vec3(R*cos(6.2831853*r.y),R*sin(6.2831853*r.y),h);int id=hI;if(shootR(o0,-Ng,h*2.,false)&&hI==id&&(texelFetch(tB,ivec2((hT+1)&2047,(hT+1)>>11),0).w>>16u&255u)==13u){vec3 a0=vN,k=vec3(1.,2.4,4.2);load(o0,-Ng);if(dot(vN,a0)>-.2){Ng=N=normalize(vN);if(sk)N=normalize(N+(nd-a0)*.45);th*=mix(vec3(1.),min(k*exp(-R/dr*(k-1.)),vec3(3.)),smoothstep(3.6,1.7,dist))/* from afar the red bleed is finer than a pixel: only its sum is seen */;P=vW+Ng*ep;Q=vW-Ng*ep;}}}}
#endif
  // indoors a person is lit as a photographer would: a big white card beside the lens
  if(fst&&uKind<.5&&uFil.x+uFil.y>0.){vec3 q=normalize(Vd+vec3(0.,.4,0.)+normalize(cross(vec3(0.,1.,0.),Vd)+1e-4)*.45);DIF(uFil.rgb*(max(dot(N,q),0.)*.8+.2*max(dot(N,Vd),0.))*(1.-smoothstep(uFil.w,uFil.w*2.6,dist)));}
  // the sun, a disc in the sky
  if(uSunC.r+uSunC.g>1e-5&&!rs){vec2 r=u2();vec3 l=normalize(uSd.xyz+fr3(uSd.xyz)*vec3(sqrt(r.x)*cos(6.2831853*r.y),sqrt(r.x)*sin(6.2831853*r.y),0.)*uSd.w);float nl=dot(N,l),gl=dot(Ng,l);if(nl>0.&&gl>0.||tr>0.&&gl<0.){vec3 v=seen(gl>0.?P:Q,l,9000.);if(v.g>0.){if(gl>0.){vec3 w=vec3(nl);DIF(uSunC/PI*v*w*(1.-tr*.5));if(a>.004)SPC(min(uSunC*v*glossy(l,a,F0*swp)*(pat==13?.45+.55*nv:1.),vec3(90.)));if(coat>.5)Lc+=vec3(0.);}else DIF(uSunC/PI*v*tr*tt*-gl);}}}
#ifndef FAST
  // the window, or the brightest parts of the sky and the lamps of the studio
  bool pk=uWa.w>.5&&uRn>.5&&uSunC.r+uSunC.g>1e-3&&sc>0;float pw=pk?2.:1.;bool pa=!pk||u1()<.5;if(pa){vec2 r=u2();if(uWa.w>.5){vec3 wx=vec3(uWb.x,0.,uWb.y),q=uWa.xyz+wx*(r.x*2.-1.)+vec3(0.,uWb.z*(r.y*2.-1.),0.),l=q-P;float d2=dot(l,l),d=sqrt(d2);l/=d;float nl=dot(N,l);if(nl>0.&&dot(Ng,l)>0.){vec3 wn=normalize(vec3(-uWb.y,0.,uWb.x)),v=seen(P,l,d+.3);if(v.g>0.){float w=abs(dot(wn,l))/d2*4.*length(wx)*uWb.z;vec3 e=envAt(l,1.)*v*min(w,6.)*pw;DIF(e*nl/PI);if(a>.09)SPC(e*glossy(l,a,F0*swp));}}}
   else{mat3 T=fr3(N);float ws=0.;vec3 L=vec3(0.),E=vec3(0.);bool bk=u1()<tr*.5;vec3 nn=bk?-1.*N:N;for(int i=0;i<6;i++){vec2 q=fract(r+float(i)*vec2(.6180339887,.3247179572));float s=sqrt(q.y),f=6.2831853*q.x;vec3 l=T*vec3(s*cos(f),s*sin(f),sqrt(1.-q.y));if(bk)l=-l;vec3 e=envAt(l,1.5);float w=lum(e)+1e-6;ws+=w;if(u1()*ws<=w){L=l;E=e;}}if(dot(Ng,L)*(bk?-1.:1.)>0.){vec3 v=seen(bk?Q:P,L,9000.);if(v.g>0.)DIF(E*v*(ws/6./(lum(E)+1e-6))*(bk?tt:vec3(1.)));}}}
  // the patch the sun paints inside the room lights the rest of it
  if(uWa.w>.5&&uRn>.5&&uSunC.r+uSunC.g>1e-3&&(!pk||!pa)){vec2 r=u2();vec3 wx=vec3(uWb.x,0.,uWb.y),wn=normalize(vec3(-uWb.y,0.,uWb.x)),w=uWa.xyz+wx*(r.x*2.-1.)+vec3(0.,uWb.z*(r.y*2.-1.),0.);if(dot(wn,uSd.xyz)>0.)wn=-wn;if(shootR(w+wn*.02,-uSd.xyz,40.,false)){vec3 p,n,a;met(w,-uSd.xyz,p,n,a);p=w+wn*.02-uSd.xyz*hD+n*.003;vec3 l=p-P;float d2=dot(l,l),d=sqrt(d2);l/=d;float ca=dot(N,l),cb=dot(n,-l);if(ca>0.&&cb>0.&&dot(Ng,l)>0.&&dot(n,uSd.xyz)>0.){vec3 v=seen(P,l,d-.004);if(v.g>0.){float k=ca*cb/(PI*d2+.1)*4.*length(wx)*uWb.z*abs(dot(wn,uSd.xyz));DIF(v*a*uSunC/PI*k*pw);}}}}
#endif
  // lamps
  if(uNP>0){float ws=0.,wb=0.;int k=-1;vec3 eb=vec3(0.),lb=vec3(0.);float db=0.;for(int i=0;i<uNP;i++){vec3 g=uPL[i].xyz-vW;float d2=dot(g,g),d=sqrt(d2);vec3 l=g/d;float sp=uPD[i].w<-1.?1.:smoothstep(uPD[i].w,mix(uPD[i].w,1.,.9),dot(-l,uPD[i].xyz));vec3 e=uPC[i]*sp/(1.+d2/(uPL[i].w*uPL[i].w))*exp(-d2/(uPL[i].w*uPL[i].w*90.));float w=lum(e)*max(dot(N,l),0.);if(w<=0.)continue;ws+=w;if(u1()*ws<=w){k=i;wb=w;eb=e;db=d;}}
   if(k>=0){vec3 j=uPL[k].xyz+(vec3(u1(),u1(),u1())-.5)*.12,l=j-P;float d=length(l);l/=d;if(dot(Ng,l)>0.){vec3 v=seen(P,l,max(d-.12,.01));if(v.g>0.){vec3 e=eb*v*ws/wb;DIF(e*max(dot(N,l),0.));if(a>.004)SPC(min(e*PI*glossy(l,a,F0*swp),vec3(60.)));}}}}
#ifndef FAST
  if(sc>=uMB)break;
#endif
  // which way does this light go on?
  vec2 r=u2();sc++;gi=0;
#ifdef FAST
  if(coat>.5&&fst){float Fc=.045+.955*pow(1.-nv,5.);vec3 l=reflect(rd,normalize(mix(N,Ng,.5)));if(dot(l,Ng)>0.&&rW0==vec3(0.)){rO0=P;rD0=l;rW0=th*Fc;}th*=1.-Fc;}
#else
  if(coat>.5&&fst&&uFa>.5){float Fc=.045+.955*pow(1.-nv,5.);vec3 l=reflect(rd,normalize(mix(N,Ng,.5)));if(dot(l,Ng)>0.)Lc+=th*Fc*look(P,l,false);th*=1.-Fc;}
  else if(coat>.5){float Fc=.045+.955*pow(1.-nv,5.),pF=fst?max(Fc,.3):Fc;if((fst?u2().x:u1())<pF){th*=Fc/pF;vec3 l=reflect(rd,normalize(mix(N,Ng,.5)));if(dot(l,Ng)<=0.)break;rd=l;ro=P;nee=ns=false;sc--;coat=0.;if(sc==0)cq=clamp(Fc*2.4,.1,1.);if(len>9000.)break;sc=max(sc,1);continue;}th*=(1.-Fc)/(1.-pF);}
#endif
  if(u1()<pr){mat3 T=fr3(N);vec3 h=T*vndf(Vd*T,a,r),l=reflect(-Vd,h);float nl=dot(N,l);if(nl<=0.||dot(l,Ng)<=0.)break;vec3 f=(F0+((pat==13?.3:1.)-F0)*pow(1.-max(dot(Vd,h),0.),5.))*swp*g1(nl,a)/pr;if(rg){df=true;th*=f/A;}else th*=f;rd=l;ro=P;rs=false;ns=a>.004;nee=uWa.w>.5&&a>.09;}
  else{bool bk=u1()<tr*.5;mat3 T=fr3(bk?-Ng:N);float s=sqrt(r.y),f=6.2831853*r.x;rd=T*vec3(s*cos(f),s*sin(f),sqrt(1.-r.y));if(dot(rd,Ng)*(bk?-1.:1.)<=0.)break;vec3 w=(bk?tt:vec3(1.))/(1.-pr);if(fst){df=true;th*=w*dA/A;}else th*=w*dA;ro=bk?Q:P;nee=ns=true;rs=uWa.w>.5&&uRn>.5;}
#ifdef FAST
  rO1=ro;rD1=rd;rW1=th;rDf=df;rN=nee;{float k=dot(ro-vW,Ng)<0.?-1.:1.;rG=Ng*k;rn_=dot(N,rG)<0.?-N:N;}break;
#endif
  if(sc>1){float p=clamp(max(th.r,max(th.g,th.b))*(df&&!glf?.75:1.),.05,1.);if(u1()>p)break;th/=p;}
 }
#ifdef FAST
 {bool edge=false;if(rN&&uVk>0.){/* just came into view: nothing remembered yet, so look a few more times */vec4 w=uPW*vec4(pB,1.);edge=w.w<.02||max(abs(w.x),abs(w.y))>w.w;}mat3 T=fr3(rn_);
 float cK=1.;int nl_=edge?uMB+3:uMB+1;if(rN&&uVk>0.&&!edge&&uHf>.5){/* soft light is asked for on half the points, the other half next frame */if(((int(gl_FragCoord.x)+int(gl_FragCoord.y)+int(uT))&1)==1)nl_=1;else{rW1*=2.;cK=2.;}}for(int i=0;i<nl_;i++){vec3 o_=i<1?rO0:rO1,d_=i<1?rD0:rD1,w_=i<1?rW0:rW1;if(i>1){float y=u1(),f=6.2831853*u1();d_=T*vec3(sqrt(y)*cos(f),sqrt(y)*sin(f),sqrt(1.-y));if(dot(d_,rG)<=0.)continue;}if(w_.r+w_.g+w_.b<=0.)continue;vec3 z_=w_*look(o_,d_,i>0&&rN);if(i>0&&edge)z_/=3.;/* the open sky is no stray spark: it is the light of the shade, never cut */z_*=min(1.,uCl*(i>0?cK*(lS?8.:1.):1.)/max(max(z_.r,max(z_.g,z_.b)),1e-6));if(i>0&&rDf)Lg+=z_;else Lc+=z_;}}
#endif
 dist=d0;vec4 v0=uV0*vec4(p0,1.),v1=uV1*vec4(p0+v0_*uMf,1.);{vec3 n=n0/(abs(n0.x)+abs(n0.y)+abs(n0.z));vec2 e=n.z>=0.?n.xy:(1.-abs(n.yx))*vec2(n.x>=0.?1.:-1.,n.y>=0.?1.:-1.);ve=vec4((v1.xy/max(v1.w,.05)-v0.xy/max(v0.w,.05))*.5,e*.5+.5);}
 A*=exp(-d0*(uFog.x*vec3(.62,1.,1.75)+uFog.y*exp(-max(uEye.y,0.)/uFog.z)));o=vec4(airlight(Lc,uEye,rd0,d0,u1()),d0);if(any(isnan(o)))o=vec4(0.,0.,0.,d0);{float g=max(Lg.r,max(Lg.g,Lg.b));if(!(g<1e4)||!(g>=0.))Lg=vec3(0.);if(!(A.r+A.g+A.b<1e3))A=vec3(0.);}float l=lum(Lg);oG=vec4(Lg,min(l*l,6e4));oA=vec4(A,1.);if(uVk>0.){vec4 a=uPW*vec4(gSeen?uEye+rd0*d0:p0,1.),b=uPW*vec4(gSeen?pG:pB,1.);if(a.w>.02&&b.w>.02)ve.xy=(a.xy/a.w-b.xy/b.w)*.5/uVk;oA.a=length(pB-uPy);if(gSeen){/* glass that moves over what lies behind it: the memory of the last frame shows the wrong thing */vec4 c=uPW*vec4(p0,1.),e=uPW*vec4(pB,1.);if(c.w>.02&&e.w>.02){vec2 z=(c.xy/c.w-e.xy/e.w)*.5/uVk-ve.xy;if(length(z)>.0016)oA.a=-9e3;}}}
}`;
})();
const FS_PT = FS_PT_, FS_PTF = FS_PT_.replace('#define PT\n', '#define PT\n#define FAST\n');
