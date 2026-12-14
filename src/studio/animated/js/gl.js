/* SCLLLT15 Motion: the picture's GPU half (WebGL2). Living backgrounds drawn by shaders in the theme's
   colours (swirls, a gold galaxy, silk, light rays, ink, aurora, dunes, a tunnel of eight-point Omani stars,
   photos that breathe), transitions that bend one scene into the next (swirl, liquid, gold burn, zoom punch,
   whip pan, ripple, star iris, kaleidoscope, glitch, flash), and a finishing pass: glow, grain, vignette,
   and a punch on the beat. The words and shapes are drawn on a 2D canvas (kinetic.js) and laid on top. */
(function (G) {
  'use strict';
  const GL = G.MOTION_GL = {};

  const VS = `#version 300 es
out vec2 vUv; void main(){ vec2 p=vec2(float((gl_VertexID<<1)&2), float(gl_VertexID&2)); vUv=p; gl_Position=vec4(p*2.-1.,0.,1.); }`;
  const HEAD = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o;
uniform vec2 uRes; uniform float uT, uK, uSeed, uI, uP, uAmt;
uniform vec3 uC0, uC1, uC2, uC3;
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x), f.y); }
float fbm(vec2 p){ float s=0., a=.5; mat2 m=mat2(1.6,1.2,-1.2,1.6); for(int i=0;i<5;i++){ s+=a*vn(p); p=m*p; a*=.5; } return s; }
vec2 asp(vec2 uv){ return (uv-.5)*vec2(uRes.x/uRes.y,1.); }
mat2 rot(float a){ float c=cos(a), s=sin(a); return mat2(c,-s,s,c); }
float star8(vec2 f, float r){ float s1=max(abs(f.x),abs(f.y)); vec2 g=rot(.785398)*f; float s2=max(abs(g.x),abs(g.y)); return min(s1,s2)-r; }
`;

  /* ---------- backgrounds: each returns the colour of a pixel (col) ---------- */
  const BG = {
    flat: `vec2 p=asp(vUv); vec3 col=mix(uC1,uC0,smoothstep(0.,1.1,length(p-vec2(.25,.3)))); col+=uC2*.05*smoothstep(.9,.2,length(p+vec2(.3,.4)));`,
    swirl: `vec2 off=vec2(mod(uSeed*1.7,2.)<1.?.32:-.32, mod(uSeed*2.3,2.)<1.?.3:-.26); vec2 p=(asp(vUv)-off)*1.7; float t=uT*(.05+.07*uI)+uSeed; float mid=smoothstep(.12,.48,length(asp(vUv)));
      float r=length(p), a=atan(p.y,p.x);
      a+= 1.6/(r+.4)*(.45+.2*sin(t*.9)) + t*1.1;
      vec2 q=vec2(cos(a),sin(a))*r;
      vec2 w=vec2(fbm(q*2.1+uSeed+t*.6), fbm(q*2.1-uSeed*1.3-t*.6));
      float f=fbm(q*2.8+w*2.3);
      vec3 col=mix(uC0,uC1,smoothstep(.22,.85,f));
      col=mix(col,uC3,.18*smoothstep(.55,.95,f));
      float fil=pow(1.-abs(sin((f+w.x*.7)*13.)),24.);
      col+=uC2*fil*(.2+.32*uI+.45*uP)*(.35+.65*mid);
      col*=1.-.3*smoothstep(.3,1.1,r);`,
    galaxy: `vec2 p=asp(vUv)*1.5; float t=uT*.045*(1.+uI*.8);
      float r=length(p), a=atan(p.y,p.x);
      float sp=a+log(r+.03)*2.7-t*3.+uSeed;
      float arms=pow(.5+.5*cos(sp*2.),3.)*exp(-r*1.5);
      float neb=fbm(rot(t*.7)*p*3.+uSeed);
      vec3 col=mix(uC0,uC1,.65*exp(-r*1.8)+.25*neb);
      col+=mix(uC3,uC2,arms)*arms*(.7+.4*uI);
      for(int L=0;L<2;L++){ float fl=float(L), sc=26.+fl*22.;
        float ro=t*(2.4-fl)/(r+.35); vec2 q=rot(ro)*p; vec2 g=q*sc, id=floor(g), f=fract(g)-.5;
        float hs=h21(id+uSeed+fl*7.); if(hs>.82){ vec2 off=(vec2(h21(id+3.1),h21(id+7.7))-.5)*.6; float tw=.55+.45*sin(uT*(2.+hs*3.)+hs*50.);
          col+=mix(uC3,uC2,hs)*exp(-length(f-off)*(28.+fl*10.))*tw*(1.1+uP*1.5)*smoothstep(1.3,.05,r); } }
      col+=uC2*.35*exp(-r*7.)*(1.+uP);`,
    rays: `vec2 uv=vUv; vec2 d=uv-vec2(.5+.08*sin(uSeed),1.18); float a=atan(d.x,-d.y), r=length(d);
      float ry=fbm(vec2(a*7.+uSeed,uT*.12))*.85+.15*sin(a*38.+uT*.25);
      ry=pow(clamp(ry,0.,1.),2.2)*smoothstep(1.7,.05,r);
      vec3 col=mix(uC0,uC1,smoothstep(-.1,1.,uv.y));
      col=mix(col,uC1*1.1,fbm(uv*2.5+vec2(uT*.02,0.))*.3);
      col+=mix(uC3,uC2,.6)*ry*(.3+.35*uI+.3*uP);
      for(int L=0;L<2;L++){ float fl=float(L), sc=18.+fl*16.; vec2 g=(uv+vec2(sin(uT*.1+fl)*.03, -uT*(.012+fl*.01)))*vec2(sc*uRes.x/uRes.y,sc), id=floor(g), f=fract(g)-.5;
        float hs=h21(id+fl*3.+uSeed); if(hs>.86) col+=uC2*exp(-length(f-(vec2(h21(id+1.),h21(id+2.))-.5)*.5)*30.)*.55*ry*2.5; }`,
    silk: `vec2 p=asp(vUv); float t=uT*.11*(1.+uI*.9)+uSeed;
      vec3 col=mix(uC0,uC1,vUv.y*.9);
      for(int i=0;i<5;i++){ float fi=float(i);
        float y=.22*sin(p.x*(1.1+fi*.35)+t*(1.+fi*.25)+fi*1.7)+.1*sin(p.x*2.9-t*1.2+fi*2.)-.42+fi*.2;
        float d=p.y-y, band=exp(-d*d*(40.+fi*30.)), edge=exp(-d*d*2200.);
        vec3 c=mod(fi,2.)<1.?uC3:mix(uC2,uC3,.4);
        col=mix(col,c,band*.22); col+=uC2*edge*(.22+.3*uP); }`,
    mesh: `vec2 p=asp(vUv); float t=uT*.09+uSeed; vec3 acc=uC0*.5; float ws=.5;
      for(int i=0;i<5;i++){ float fi=float(i); vec2 c=vec2(sin(t*(.7+fi*.13)+fi*2.1)*.55, cos(t*(.6+fi*.17)+fi*1.3)*.6);
        float w=exp(-dot(p-c,p-c)*(3.5+fi*.6)); vec3 cc=i==0?uC1:i==1?uC3:i==2?mix(uC2,uC1,.5):i==3?uC1*1.15:mix(uC3,uC0,.5);
        acc+=cc*w; ws+=w; }
      vec3 col=acc/ws; col+=uC2*.06*(uP);`,
    aurora: `vec2 uv=vUv; float t=uT*.07+uSeed; vec3 col=mix(uC0*.8,uC1,uv.y*.7);
      for(int i=0;i<4;i++){ float fi=float(i); float x=uv.x+(fbm(vec2(uv.y*1.4+fi*3.,t+fi))-.5)*.55;
        float cur=exp(-pow((x-.15-fi*.24)*5.5,2.))*smoothstep(.1,.75,uv.y)*(.35+fbm(vec2(x*14.,t*2.5+fi)));
        col+=mix(uC3,uC2,fi/3.)*cur*(.32+.25*uI+.2*uP); }
      col+=uC2*.05*fbm(uv*40.+t);`,
    ink: `vec2 p=asp(vUv)*2.; float t=uT*.045*(1.+uI*.5)+uSeed;
      vec2 q=vec2(fbm(p+t),fbm(p+vec2(5.2,1.3)-t));
      vec2 r=vec2(fbm(p+4.*q+vec2(1.7,9.2)+t*1.4),fbm(p+4.*q+vec2(8.3,2.8)-t));
      float f=fbm(p+4.*r);
      vec3 col=mix(uC0,uC1,clamp(f*f*2.2,0.,1.));
      col=mix(col,uC3,clamp(length(q)*.55,0.,1.)*.32);
      col=mix(col,uC2,clamp(r.x*r.x*.9,0.,1.)*(.3+.25*uP));`,
    dunes: `vec2 uv=vUv; float t=uT*.02;
      vec3 sky=mix(mix(uC2,uC1,.35),uC0,smoothstep(.45,1.,uv.y));
      float sun=exp(-length((uv-vec2(.62+.05*sin(uSeed),.66))*vec2(uRes.x/uRes.y,1.))*9.);
      vec3 col=sky+uC2*sun*.8+vec3(1.)*pow(sun,6.)*.5;
      for(int i=0;i<5;i++){ float fi=float(i);
        float h=.58-fi*.1+.05*sin(uv.x*(2.+fi*.7)+fi*3.+uSeed+t*(fi+1.))+.035*(fbm(vec2(uv.x*3.+fi*5.,fi+t))-.5);
        if(uv.y<h){ float k=(fi+1.)/5.; vec3 base=mix(mix(uC1,uC2,.35),uC0,k*.85);
          float ridge=smoothstep(.012,0.,h-uv.y); float shade=.85+.15*sin(uv.x*30.*(1.+fi)+fi);
          col=base*shade+uC2*ridge*(.25+.3*uP); } }`,
    stars: `vec2 p=asp(vUv); float r=length(p)+.0001, a=atan(p.y,p.x);
      float z=log(r)*1.25-uT*.22*(1.+uI*1.2);
      vec2 g=vec2(a/6.28318*8.,z*1.27); vec2 id=floor(g), f=fract(g)-.5;
      float d=star8(f,.27), line=smoothstep(.035,0.,abs(d))*smoothstep(.0,.25,r);
      float fill=step(d,0.)*.12;
      vec3 col=mix(uC0,uC1,.4+.3*sin(id.y*.7+uSeed));
      col=mix(col,uC3,fill); col+=uC2*line*(.6+.5*uP+.3*uI);
      col=mix(col,uC1*.4+uC2*.2,exp(-r*5.));
      col*=smoothstep(1.4,.2,r)*.4+.6;`,
    bokeh: `vec2 p=asp(vUv); float t=uT*.05; vec3 col=mix(uC0,uC1,.5+.5*p.y);
      for(int L=0;L<3;L++){ float fl=float(L), sc=3.+fl*2.5; vec2 q=p*sc+vec2(t*(.6+fl*.3),-t*(.3+fl*.2))+uSeed*3.; vec2 id=floor(q), f=fract(q)-.5;
        float h=h21(id+fl*9.); vec2 o=(vec2(h21(id+1.7),h21(id+3.1))-.5)*.5; float rr=.08+.12*h; float d=length(f-o);
        float disc=smoothstep(rr,rr-.03-.04*fl,d)*(.25+.5*h)*(h>.45?1.:0.); col+=mix(uC3,uC2,h)*disc*(.35-.08*fl)*(1.+uP*.8); }`,
    contours: `vec2 p=asp(vUv)*2.2; float t=uT*.03+uSeed; float f=fbm(p+vec2(t,t*.6))+.35*fbm(p*2.-t);
      float lines=abs(fract(f*9.)-.5); float ln=smoothstep(.06,.0,lines);
      vec3 col=mix(uC0,uC1,f*.9); col+=uC2*ln*(.22+.25*uI+.35*uP)*smoothstep(1.5,.2,length(p)*.5);`,
    mosaic: `vec2 p=rot(uT*.015+uSeed)*asp(vUv)*5.; vec2 id=floor(p), f=fract(p)-.5;
      float d=star8(f,.3), d2=star8(rot(.3927)*f,.18);
      vec3 col=mix(uC0,uC1,.35+.25*h21(id+uSeed));
      col=mix(col,uC3*.7+uC0*.3,step(d,0.)*.35); col+=uC2*smoothstep(.02,0.,abs(d))*(.45+.4*uP); col+=uC2*smoothstep(.015,0.,abs(d2))*.25;
      col*=1.-.35*length(asp(vUv));`,
    liquidgold: `vec2 p=asp(vUv)*1.3; float t=uT*.05+uSeed;
      vec2 q=vec2(fbm(p*1.2+t),fbm(p*1.2-t+4.)); float h=fbm(p*1.1+q*1.8);
      float e=.004; float hx=fbm((p+vec2(e,0.))*1.1+q*1.8)-h, hy=fbm((p+vec2(0.,e))*1.1+q*1.8)-h;
      vec3 n=normalize(vec3(-hx/e*.6,-hy/e*.6,1.)); vec3 L=normalize(vec3(-.4,.6,.7));
      float dif=max(dot(n,L),0.), spec=pow(max(dot(reflect(-L,n),vec3(0.,0.,1.)),0.),28.);
      float band=smoothstep(.26,.46,h);
      vec3 gold=uC2*(.35+.75*dif)+vec3(1.,.93,.75)*spec*.9;
      vec3 col=mix(uC0*1.05,gold,band*.9); col=mix(col,uC0,smoothstep(.45,.0,length(asp(vUv)))*.3);
      col*=1.+uP*.15;`,
    photo: `vec3 col=vec3(0.);`
  };

  const PHOTO = `uniform sampler2D uTex; uniform float uTA, uZoom, uPx, uPy, uTone, uShade, uTop;
    vec2 cover(vec2 uv){ float sa=uRes.x/uRes.y; vec2 c=uv-.5; if(sa>uTA) c.y*=uTA/sa; else c.x*=sa/uTA; return c; }
    void main(){ vec2 c=cover(vUv)/uZoom; c+=vec2(uPx,uPy);
      c+=(vec2(fbm(vUv*2.5+uT*.06),fbm(vUv*2.5-uT*.06+3.))-.5)*.006*uAmt;
      vec3 col=texture(uTex,clamp(c+.5,0.,1.)).rgb;
      float l=dot(col,vec3(.299,.587,.114));
      vec3 duo=mix(uC0,mix(uC3,vec3(1.),.25),smoothstep(.04,.96,l));
      col=mix(col,duo,uTone);
      col=mix(col,col*1.08+uC2*.05*uP,uP);
      col=mix(col,uC0,smoothstep(.42,1.,1.-vUv.y)*.88*uShade);
      col=mix(col,uC0,smoothstep(.8,1.,vUv.y)*.55*uTop);
      o=vec4(col,1.); }`;

  /* ---------- transitions: A becomes B as uP goes 0 to 1 ---------- */
  const TR_HEAD = `uniform sampler2D uA, uB; uniform float uDir; uniform vec3 uAcc;
    vec4 A(vec2 uv){ return texture(uA,clamp(uv,0.,1.)); } vec4 B(vec2 uv){ return texture(uB,clamp(uv,0.,1.)); }
    float ease(float x){ return x<.5?4.*x*x*x:1.-pow(-2.*x+2.,3.)/2.; }`;
  const TR = {
    fade: `o=mix(A(vUv),B(vUv),ease(uP));`,
    cut: `o=uP<.5?A(vUv):B(vUv);`,
    swirl: `float ar=uRes.x/uRes.y; vec2 p=(vUv-.5)*vec2(ar,1.); float s=sin(uP*3.14159), r=length(p);
      float ang=s*s*6.*uDir*smoothstep(1.,0.,r); p=rot(ang)*p; p*=1.-.28*s;
      vec2 uv=p/vec2(ar,1.)+.5; vec4 a=A(uv), b=B(uv); o=mix(a,b,smoothstep(.38,.62,uP));
      o.rgb+=uAcc*.18*s*s*smoothstep(.6,0.,r);`,
    liquid: `float n=fbm(vUv*3.+uSeed*3.); float e=uP*1.5-.25; float s=sin(uP*3.14159);
      vec2 dv=(vec2(fbm(vUv*4.+uSeed),fbm(vUv*4.-uSeed))-.5)*.12*s;
      float m=smoothstep(e+.06,e-.06,n); o=mix(A(vUv+dv),B(vUv-dv*.5),m);
      o.rgb+=uAcc*exp(-pow((n-e)*22.,2.))*.6*s;`,
    burn: `float n=fbm(vUv*5.+uSeed*2.)*.8+fbm(vUv*18.-uSeed)*.2; float e=uP*1.3-.15;
      float m=smoothstep(e+.015,e-.015,n); o=mix(A(vUv),B(vUv),m);
      float edge=exp(-pow((n-e)*30.,2.)); o.rgb+=mix(uAcc,vec3(1.,.95,.8),edge*edge)*edge*1.4*(uP>0.&&uP<1.?1.:0.);
      o.rgb+=uAcc*smoothstep(.05,0.,abs(n-e-.03))*.4;`,
    zoom: `vec2 c=vUv-.5; float s=sin(uP*3.14159); vec4 acc=vec4(0.); float w=0.;
      float za=1.+ease(min(1.,uP*2.))*.9, zb=1.45-.45*ease(max(0.,uP*2.-1.));
      for(int i=0;i<14;i++){ float fi=float(i)/13., k=1.-fi*.12*s; vec2 uv=uP<.5? c/(za*k)+.5 : c/(zb*k)+.5; acc+=(uP<.5?A(uv):B(uv)); w+=1.; }
      o=acc/w; o.rgb+=vec3(1.)*pow(s,6.)*.35+uAcc*pow(s,3.)*.12;`,
    whip: `float s=sin(uP*3.14159), e=ease(uP); vec2 d=vec2(uDir,0.); vec4 acc=vec4(0.);
      for(int i=0;i<16;i++){ float fi=(float(i)/15.-.5)*.22*s; vec2 ua=vUv+d*(e+fi), ub=vUv-d*(1.-e-fi);
        acc+= (ua.x>=0.&&ua.x<=1.) ? A(ua) : B(ub); }
      o=acc/16.;`,
    ripple: `vec2 p=(vUv-.5)*vec2(uRes.x/uRes.y,1.); float d=length(p), s=sin(uP*3.14159);
      vec2 off=normalize(p+1e-5)*sin(d*46.-uP*28.)*.022*s;
      o=mix(A(vUv+off),B(vUv+off),smoothstep(.3,.7,uP)); o.rgb+=uAcc*.08*s*sin(d*46.-uP*28.);`,
    star: `vec2 p=(vUv-.5)*vec2(uRes.x/uRes.y,1.); float R=ease(uP)*1.25; vec2 q=rot(uP*1.2)*p;
      float d=star8(q,R*.72);
      o=d<0.?B(vUv):A(vUv); float rim=exp(-pow(d*90.,2.)); o.rgb+=uAcc*rim*1.2*(uP>0.&&uP<1.?1.:0.); o.rgb+=uAcc*exp(-pow(d*20.,2.))*.18*(1.-uP);`,
    kaleido: `vec2 p=(vUv-.5)*vec2(uRes.x/uRes.y,1.); float s=sin(uP*3.14159); float r=length(p), a=atan(p.y,p.x)+uP*2.*uDir;
      float seg=6.28318/6.; float ak=mod(a,seg); ak=abs(ak-seg*.5); vec2 k=vec2(cos(ak),sin(ak))*r*(1.-.3*s);
      vec2 uv=mix(p,k,s)/vec2(uRes.x/uRes.y,1.)+.5; o=mix(A(uv),B(uv),smoothstep(.4,.6,uP)); o.rgb+=uAcc*.15*s*s;`,
    glitch: `float s=sin(uP*3.14159); float row=floor(vUv.y*24.), blk=h21(vec2(row,floor(uP*14.)+uSeed));
      vec2 uv=vUv+vec2((blk-.5)*.18*s*step(.55,blk),0.); float sw=step(h21(vec2(row*.3,floor(uP*9.)))*.6+.2,uP);
      vec4 a=A(uv), b=B(uv); vec4 c=mix(a,b,sw);
      float sh=.012*s; c.r=mix(A(uv+vec2(sh,0)),B(uv+vec2(sh,0)),sw).r; c.b=mix(A(uv-vec2(sh,0)),B(uv-vec2(sh,0)),sw).b; o=c;`,
    flash: `float s=pow(sin(uP*3.14159),2.); o=mix(A(vUv),B(vUv),step(.5,uP)); o.rgb=mix(o.rgb,vec3(1.),s*.92); o.rgb+=uAcc*s*.25;`,
    push: `float e=ease(uP); vec2 d=vec2(0.,uDir); vec4 acc=vec4(0.); float s=sin(uP*3.14159);
      for(int i=0;i<10;i++){ float fi=(float(i)/9.-.5)*.08*s; vec2 ua=vUv-d*(e+fi), ub=vUv+d*(1.-e-fi); acc+=(ua.y>=0.&&ua.y<=1.)?A(ua):B(ub); } o=acc/10.;`
  };
  GL.BACKGROUNDS = [['swirl', 'Swirl'], ['galaxy', 'Gold galaxy'], ['silk', 'Silk'], ['rays', 'Light rays'], ['ink', 'Ink'], ['aurora', 'Aurora'], ['mesh', 'Soft colour'], ['dunes', 'Dunes'], ['stars', 'Star tunnel'], ['bokeh', 'Bokeh'], ['contours', 'Contour lines'], ['mosaic', 'Khatam mosaic'], ['liquidgold', 'Liquid gold'], ['flat', 'Plain'], ['photo', 'Photo']];
  GL.TRANSITIONS = [['swirl', 'Swirl'], ['liquid', 'Liquid'], ['burn', 'Gold burn'], ['zoom', 'Zoom punch'], ['whip', 'Whip pan'], ['push', 'Push up'], ['ripple', 'Ripple'], ['star', 'Star iris'], ['kaleido', 'Kaleidoscope'], ['glitch', 'Glitch'], ['flash', 'Flash'], ['fade', 'Fade'], ['cut', 'Cut']];

  const OVER = `#version 300 es
precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D uTex; uniform float uA; void main(){ o=texture(uTex,vUv)*uA; }`;
  const BRIGHT = `#version 300 es
precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D uTex; uniform float uTh; void main(){ vec3 c=texture(uTex,vUv).rgb; float l=max(c.r,max(c.g,c.b)); o=vec4(c*smoothstep(uTh,uTh+.25,l),1.); }`;
  const BLUR = `#version 300 es
precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D uTex; uniform vec2 uD;
void main(){ vec3 c=texture(uTex,vUv).rgb*.227; c+=(texture(uTex,vUv+uD*1.385).rgb+texture(uTex,vUv-uD*1.385).rgb)*.316; c+=(texture(uTex,vUv+uD*3.231).rgb+texture(uTex,vUv-uD*3.231).rgb)*.07; o=vec4(c,1.); }`;
  const POST = HEAD + `uniform sampler2D uSrc, uBloom; uniform float uBloomAmt, uGrain, uVig, uChroma, uFlash, uZoom, uFade, uBars;
    void main(){ vec2 c=(vUv-.5)/uZoom; vec2 uv=c+.5;
      vec3 col; if(uChroma>0.){ vec2 d=c*uChroma*.012; col=vec3(texture(uSrc,uv+d).r,texture(uSrc,uv).g,texture(uSrc,uv-d).b); } else col=texture(uSrc,uv).rgb;
      col+=texture(uBloom,uv).rgb*uBloomAmt;
      col*=mix(1.,smoothstep(1.05,.25,length(c*vec2(.9,1.))),uVig);
      col+=(h21(vUv*uRes+fract(uT*7.)*91.)-.5)*uGrain;
      col=mix(col,vec3(1.),uFlash); col*=uFade; if(uBars>0.&&abs(vUv.y-.5)>.5-uBars) col=vec3(0.);
      o=vec4(col,1.); }`;

  function compile(gl, src, type) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { const e = gl.getShaderInfoLog(s); gl.deleteShader(s); throw new Error('shader: ' + e + '\n' + src.split('\n').slice(0, 3).join('\n')); } return s; }
  function program(gl, fs) {
    const p = gl.createProgram(); gl.attachShader(p, compile(gl, VS, gl.VERTEX_SHADER)); gl.attachShader(p, compile(gl, fs, gl.FRAGMENT_SHADER)); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('link: ' + gl.getProgramInfoLog(p));
    const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const info = gl.getActiveUniform(p, i); u[info.name] = gl.getUniformLocation(p, info.name); }
    return { p, u };
  }
  const hex = c => { c = String(c || '#000').replace('#', ''); if (c.length === 3) c = c.split('').map(x => x + x).join(''); const n = parseInt(c.slice(0, 6), 16) || 0; return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
  GL.hex = hex;

  GL.supported = () => { try { const c = document.createElement('canvas'); return !!c.getContext('webgl2'); } catch (e) { return false; } };

  /* a renderer bound to one canvas */
  GL.create = function (canvas, opts = {}) {
    const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, premultipliedAlpha: true, preserveDrawingBuffer: !!opts.preserve });
    if (!gl) throw new Error('WebGL2 is not available');
    const progs = {};
    const get = (key, src) => progs[key] || (progs[key] = program(gl, src));
    const bgProg = k => get('bg:' + k, k === 'photo' ? HEAD + PHOTO : HEAD + `void main(){ ${BG[k] || BG.flat} o=vec4(col,1.); }`);
    const trProg = k => get('tr:' + k, HEAD + TR_HEAD + `void main(){ ${TR[k] || TR.fade} }`);
    const vao = gl.createVertexArray();
    let W = 0, H = 0; const fbos = {};
    function target(name, w, h) {
      let f = fbos[name];
      if (!f || f.w !== w || f.h !== h) {
        if (f) { gl.deleteTexture(f.tex); gl.deleteFramebuffer(f.fb); }
        const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
        f = fbos[name] = { tex, fb, w, h };
      }
      return f;
    }
    const texCache = new Map();
    function imageTex(img) {
      let t = texCache.get(img); if (t) return t;
      t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      texCache.set(img, t); return t;
    }
    const layerTex = {};
    function canvasTex(slot, cv) {
      let t = layerTex[slot]; if (!t) { t = layerTex[slot] = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); }
      gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv);
      return t;
    }
    function draw(prog, fb, w, h, set) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb ? fb.fb : null); gl.viewport(0, 0, w, h);
      gl.useProgram(prog.p); gl.bindVertexArray(vao);
      const u = prog.u, f1 = (n, v) => u[n] && gl.uniform1f(u[n], v), f3 = (n, v) => u[n] && gl.uniform3fv(u[n], v);
      u.uRes && gl.uniform2f(u.uRes, w, h);
      let unit = 0; const tex = (n, t) => { if (!u[n]) return; gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(u[n], unit); unit++; };
      set({ f1, f3, tex, u });
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    const common = (s, c) => { s.f1('uT', c.t || 0); s.f1('uK', c.k || 0); s.f1('uSeed', c.seed || 0); s.f1('uI', c.intensity ?? 0.5); s.f1('uP', c.pulse || 0); s.f1('uAmt', c.amt ?? 1);
      s.f3('uC0', c.colors[0]); s.f3('uC1', c.colors[1]); s.f3('uC2', c.colors[2]); s.f3('uC3', c.colors[3]); };

    const R = {
      gl, canvas,
      size(w, h) { if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; } W = w; H = h; },
      /* one scene into a slot: its background, then its words and shapes (a 2D canvas) on top */
      scene(slot, bg, layer) {
        const f = target('scene' + slot, W, H);
        const kind = bg && bg.kind && (BG[bg.kind] || bg.kind === 'photo') ? bg.kind : 'flat';
        if (kind === 'photo' && bg.img) {
          draw(bgProg('photo'), f, W, H, s => { common(s, bg); s.tex('uTex', imageTex(bg.img)); s.f1('uTA', bg.img.naturalWidth / bg.img.naturalHeight || 1.5); s.f1('uZoom', bg.zoom || 1.05); s.f1('uPx', bg.px || 0); s.f1('uPy', bg.py || 0); s.f1('uTone', bg.tone || 0); s.f1('uShade', bg.shade ?? 1); s.f1('uTop', bg.top || 0); });
        } else if (bg && bg.opaque) {
          gl.bindFramebuffer(gl.FRAMEBUFFER, f.fb); gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
        } else draw(bgProg(kind === 'photo' ? 'flat' : kind), f, W, H, s => common(s, bg));
        if (layer) {
          const t = canvasTex('l' + slot, layer);
          gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
          draw(get('over', OVER), f, W, H, s => { s.tex('uTex', t); s.f1('uA', 1); });
          gl.disable(gl.BLEND);
        }
        return f;
      },
      /* the finished frame: one scene, or two through a transition, then the finishing pass */
      frame(c) {
        let src = fbos['scene' + c.a];
        if (c.b != null) {
          const out = target('mix', W, H), kind = TR[c.trans] ? c.trans : 'fade';
          draw(trProg(kind), out, W, H, s => { common(s, c); s.tex('uA', fbos['scene' + c.a].tex); s.tex('uB', fbos['scene' + c.b].tex); s.f1('uP', c.p); s.f1('uDir', c.dir || 1); s.f3('uAcc', c.colors[2]); });
          src = out;
        }
        // glow: the bright parts, blurred at a quarter size, added back
        const bw = Math.max(8, W >> 2), bh = Math.max(8, H >> 2), b1 = target('b1', bw, bh), b2 = target('b2', bw, bh);
        const bloom = c.bloom ?? 0.5;
        if (bloom > 0.01) {
          draw(get('bright', BRIGHT), b1, bw, bh, s => { s.tex('uTex', src.tex); s.f1('uTh', c.threshold ?? 0.62); });
          for (let i = 0; i < 2; i++) {
            draw(get('blur', BLUR), b2, bw, bh, s => { s.tex('uTex', b1.tex); s.u.uD && gl.uniform2f(s.u.uD, (1.5 + i) / bw, 0); });
            draw(get('blur', BLUR), b1, bw, bh, s => { s.tex('uTex', b2.tex); s.u.uD && gl.uniform2f(s.u.uD, 0, (1.5 + i) / bh); });
          }
        }
        draw(get('post', POST), null, W, H, s => { common(s, c); s.tex('uSrc', src.tex); s.tex('uBloom', b1.tex); s.f1('uBloomAmt', bloom > 0.01 ? bloom : 0); s.f1('uGrain', c.grain ?? 0.03); s.f1('uVig', c.vignette ?? 0.35); s.f1('uChroma', c.chroma || 0); s.f1('uFlash', c.flash || 0); s.f1('uZoom', c.zoom || 1); s.f1('uFade', c.fade ?? 1); s.f1('uBars', c.bars || 0); });
      },
      dispose() { for (const f of Object.values(fbos)) { gl.deleteTexture(f.tex); gl.deleteFramebuffer(f.fb); } for (const t of texCache.values()) gl.deleteTexture(t); const ext = gl.getExtension('WEBGL_lose_context'); ext && ext.loseContext(); },
      warm(kinds) { for (const k of kinds) { try { bgProg(k); } catch (e) { console.warn(e); } } for (const k of Object.keys(TR)) { try { trProg(k); } catch (e) { console.warn(e); } } get('over', OVER); get('post', POST); get('bright', BRIGHT); get('blur', BLUR); }
    };
    return R;
  };
})(window);
