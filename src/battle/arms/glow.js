// Light for the sleek weapons: tracer bolts, muzzle flashes, sparks, thin smoke, hot bullet holes, shock rings, fire and ice. One draw call for all of it.
// Every item is one instanced quad that the graphics card moves by itself; only bolts in flight are written each frame.
// Colours are added over the picture with a little cover, so they glow and still read on bright sand and sky.
import * as THREE from 'three';
const F = 16, LINE = 0, SPARK = 1, STAR = 2, FLAME = 3, SMOKE = 4, HOT = 5, TRAIL = 6, RING = 7, ARC = 8, ORB = 9, FIRE = 10, ICE = 11;
export function createGlow(time, live, pool) {
  const N = live + pool, a = new Float32Array(N * F).fill(-99), b = new THREE.InstancedInterleavedBuffer(a, F), g = new THREE.InstancedBufferGeometry(), lag = { value: 0 };
  b.setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); ['aA', 'aB', 'aC', 'aK'].forEach((k, i) => g.setAttribute(k, new THREE.InterleavedBufferAttribute(b, 4, i * 4))); g.instanceCount = N;
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { t: time, lag },
    vertexShader: `attribute vec4 aA,aB,aC,aK; uniform float t,lag; varying vec4 u,k; varying vec3 c; varying float f;
      void main(){ float age=max(0.,t-aA.w-lag),life=aB.w,T=aK.x; f=life<0.?0.:age/life; if(aA.w<-50.||f>=1.){gl_Position=vec4(2.,2.,2.,1.);return;} // lag: the first picture always shows age 0, even at 15 fps
      c=aC.rgb; k=aK; float s=aC.w; vec2 q=position.xy; vec4 e; float near=0.;
      bool strip=(T>5.5&&T<6.5),fl=(T>2.5&&T<3.5),ice=T>10.5;
      if(T<1.5||fl||strip||ice){ vec3 A=aA.xyz,B=aB.xyz;
        if(T>.5&&T<1.5){ float d=aK.z,b0=max(0.,age-aK.w); vec3 v=B; A=aA.xyz+v*(1.-exp(-d*b0))/d; B=aA.xyz+v*(1.-exp(-d*age-.004*d))/d; A.y-=aK.y*b0*b0*.5; B.y-=aK.y*age*age*.5; s*=1.-f*f; }
        else if(strip) s*=1.+1.6*f;
        else if(fl){ A=mix(A,B,.75*f*aK.y); s*=1.-.6*f*aK.y; } // aK.y: a tongue of an explosion leaves its root
        else if(ice){ float g=min(1.,age*14.)*(1.-smoothstep(.72,1.,f)); g*=2.-g; B=mix(A,B,g); s*=.4+.6*g; }
        vec4 p0=viewMatrix*vec4(A,1.),p1=viewMatrix*vec4(B,1.); float n=-.08,ta=0.,tb=1.; if(p0.z>n&&p1.z>n){gl_Position=vec4(2.,2.,2.,1.);return;}
        if(p0.z>n){ta=(n-p0.z)/(p1.z-p0.z);p0=mix(p0,p1,ta);} else if(p1.z>n){tb=(n-p0.z)/(p1.z-p0.z);p1=mix(p0,p1,tb);}
        vec2 d=p1.xy/-p1.z-p0.xy/-p0.z; float l=length(d); d=l>1e-5?d/l:vec2(0.,1.); e=q.x>0.?p1:p0; float px=-e.z*2./(projectionMatrix[1][1]*800.); if(T<1.5||strip) s=max(s,px*(strip?.55:T>.5?.7:1.)); float w=fl||ice?1.:3.;
        e.xy+=(vec2(-d.y,d.x)*q.y*w+d*q.x*(T<.5?1.5:0.))*s; u=vec4(q.x>0.?tb:ta,q.y*w,length(aB.xyz-aA.xyz),s); }
      else if(T>4.5&&T<8.5){ vec3 n=aB.xyz; if(dot(n,n)<.01) n=vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]); n=normalize(n); if(T>6.5&&T<7.5) s=mix(s,aK.y,1.-(1.-f)*(1.-f)*(1.-f)); vec3 U=normalize(abs(n.y)>.7?cross(n,vec3(1.,0.,0.)):cross(n,vec3(0.,1.,0.))),V=cross(n,U); e=viewMatrix*vec4(aA.xyz+(U*q.x+V*q.y)*s+n*.02,1.); u=vec4(q,0.,0.); near=.05; }
      else { vec3 p=aA.xyz; float e0=(viewMatrix*vec4(p,1.)).z*2./(projectionMatrix[1][1]*800.); if(T>9.5||T<4.5&&T>3.5){ p+=aB.xyz*(1.-exp(-3.*age))/3.; s=mix(s,aK.y,1.-(1.-f)*(1.-f)); near=s*.4; } else if(T>8.5) near=0.; else { s=max(s,-e0*9.); near=s; s*=.82+.18*sqrt(f); } e=viewMatrix*vec4(p,1.); e.xy+=q*s; u=vec4(q,0.,0.); }
      gl_Position=projectionMatrix*e; if(near>0.){ vec4 z=projectionMatrix*vec4(e.xy,min(-.08,e.z+near),1.); gl_Position.z=z.z/z.w*gl_Position.w; } }`, // sits in front of the wall it was born on
    fragmentShader: `varying vec4 u,k; varying vec3 c; varying float f;
      float h1(float x){ return fract(sin(x*91.7+k.z*17.3)*437.5); }
      float star(vec2 p,float n){ float w=6.28318/n,th=atan(p.y,p.x)+k.z*7.,i=floor(th/w+.5),a=th-i*w,r=length(p),j=mod(i,n),L=mix(.42,1.,h1(j))*(mod(j,2.)<.5?1.:.7); vec2 T=vec2(L,0.),V=vec2(cos(w*.5),sin(w*.5))*k.w,q=vec2(cos(a),abs(sin(a)))*r,d=V-T; return (d.x*(q.y-T.y)-d.y*(q.x-T.x))/length(d); }
      float tongue(vec2 p,float g,float l,float w){ p=vec2(p.x*cos(g)+p.y*sin(g),-p.x*sin(g)+p.y*cos(g)); float x=p.x/l; return w*min(max(x,0.)*7.+.25,max(0.,1.-x)*1.12)-abs(p.y)-(x<0.?1.:0.); } // long cut blade
      float flame(vec2 p,float q){ return max(tongue(p,h1(1.)*.1-.05,(.8+.2*h1(2.))*q,.062*q),k.y>.5?-1.:max(tongue(p,.42+h1(3.)*.2,(.3+.2*h1(4.))*q,.036*q),tongue(p,-.42-h1(5.)*.2,(.3+.2*h1(6.))*q,.036*q))); }
      void main(){ float T=k.x,a=0.,cov=0.; vec3 o=vec3(0.),W=mix(c,vec3(1.),.86);
      if(T<1.5){ float x=u.x,L=max(u.z,.01),y=abs(u.y),g=T>.5?smoothstep(0.,.9,x):smoothstep(0.,.85,x),tip=T>.5?min(1.,(1.-x)*3.):clamp((1.-x)*L/max(.05,u.w*9.),0.,1.),d=y/max(.05,(.25+.75*g)*tip),aa=fwidth(u.y)*.8/max(.05,tip);
        float body=1.-smoothstep(1.-aa,1.+aa,d),core=(1.-smoothstep(.5-aa,.5+aa,d))*smoothstep(.25,.6,g),halo=exp(-y*y*1.1)*.42*g*smoothstep(3.,2.,y)*min(1.,tip*1.6); if(T>.5){ body*=1.-f*f; core*=1.-f; halo*=.7*(1.-f); } else { body*=g*(1.-f*f); halo*=1.-f; core*=1.-f*f; }
        o=c*halo*1.2+mix(c*1.15,W,core)*body; cov=max(body*.92,halo*.45); }
      else if(T<2.5){ float r=length(u.xy),aa=fwidth(r)+.004,n=k.y,s0=star(u.xy,n),s1=star(u.xy/.66,n)*.66,s2=star(u.xy/.4,n)*.4,z=1.-smoothstep(.55,1.,f)*.6; float l0=smoothstep(-aa*.5,aa*.5,s0),l1=smoothstep(-aa*.5,aa*.5,s1),l2=max(smoothstep(-aa*.5,aa*.5,s2),0.); float h=pow(max(0.,1.-r),2.2)*.55;
        o=c*h; cov=h*.35; o=mix(o,c*1.1,l0); o=mix(o,mix(c,vec3(1.),.55),l1); o=mix(o,vec3(1.),l2); cov=max(cov,l0*.95); o*=z; cov*=z; }
      else if(T<3.5){ vec2 p=vec2(u.x,u.y*.34); float aa=fwidth(p.y)*.7+.002,l0=smoothstep(-aa,aa,flame(p,1.)),l1=smoothstep(-aa,aa,flame(p,.74)),l2=smoothstep(-aa,aa,flame(p,.5)),h=exp(-p.y*p.y*90.)*smoothstep(1.,.1,p.x)*smoothstep(0.,.08,p.x)*smoothstep(1.,.6,abs(u.y))*.34,v=1.-.55*p.x; o=c*h; cov=h*.4; o=mix(o,c*1.1*v,l0*v); o=mix(o,mix(c,vec3(1.),.6),l1); o=mix(o,vec3(1.),l2); cov=max(cov,l0*v*.95); }
      else if(T<4.5){ float r=length(u.xy); float n=.88+.12*sin(atan(u.y,u.x)*4.+k.z*9.)*sin(k.z*31.+r*4.); a=k.w*(1.-f)*(1.-f)*smoothstep(n,.05,r); o=c*a; cov=a; }
      else if(T<5.5){ float r=length(u.xy),q=1.-f,co=smoothstep(.42,.3,r)*q,h=pow(max(0.,1.-r),1.7)*q*q; vec3 hc=mix(vec3(.75,.1,.01),mix(c,vec3(1.,.9,.6),smoothstep(.7,1.,q)),smoothstep(.1,.6,q)); o=c*h*1.2+hc*co; cov=max(h*.35,co*.95); }
      else if(T>6.5&&T<7.5){ float r=length(u.xy),aa=fwidth(r)*1.2,q=1.-f,w=k.w*(1.-.6*f),th=atan(u.y,u.x)+k.z,m=.62+.38*sin(th*3.+sin(th*2.)*2.),l=max(w*.16*m,aa*.7),x=(.97-r)/w,e=smoothstep(l+aa,l-aa*.3,abs(r-.97+l)),in_=step(0.,x)*exp(-x*2.6)*(.35+.65*m)*.62; e*=min(1.,q*2.4)*(.55+.45*m); in_*=q; o=mix(c*1.1,vec3(1.),.75*q)*e+c*in_*(1.-e); cov=max(e*.92,in_*.8); } // shock ring
      else if(T>7.5&&T<8.5){ float r=length(u.xy),d=fract((k.y-atan(u.y,u.x))/6.28318),g=max(0.,1.-d/.7),w=.13*g+.01,aa=fwidth(r),y=abs(r-.84+(1.-g)*.05),b=smoothstep(w+aa,w-aa,y)*g,h=exp(-y*y*60.)*.4*g; h*=step(r,1.); o=mix(c,vec3(1.),.8*g*step(y,w*.45))*b+c*h; cov=max(b*.9,h*.4); } // the arc a turning blade leaves
      else if(T>8.5&&T<9.5){ float r=length(u.xy),aa=fwidth(r)+.003,th=atan(u.y,u.x),t1=k.w; if(r>1.) discard; float core=smoothstep(.27+aa,.27-aa,r),in2=smoothstep(.4+aa,.4-aa,r),w1=.035*step(.25,fract(th*.4775+t1*2.)),w2=.03*step(.45,fract(-th*.3183+t1*1.5+k.z)),e1=smoothstep(w1+aa,w1-aa*.4,abs(r-.6))*step(.01,w1),e2=smoothstep(w2+aa,w2-aa*.4,abs(r-.82))*step(.01,w2),body=.42*smoothstep(.0,.62,r)*step(r,.6),h=pow(1.-r,1.6)*.8;
        o=c*(h+body); cov=max(h*.4,body); float e=max(e1,e2*.8); o=mix(o,mix(c,vec3(1.),.5),e); o=mix(o,mix(c,vec3(1.),.35),in2); o=mix(o,vec3(1.),core); cov=max(cov,max(e,in2)*.95); } // ball of pressed air
      else if(T>9.5&&T<10.5){ float w=.698132,th=atan(u.y,u.x)/w+k.z*8.,i=floor(th),x=fract(th),R0=mix(.56,1.,h1(mod(i,9.))),R1=mix(.56,1.,h1(mod(i+1.,9.))),b=1./mix(1./R0,1./R1,x),gone=smoothstep(.5,1.,f),q=length(u.xy)/b,aa=fwidth(q); if(q>1.+aa) discard;
        vec2 v=u.xy-.34*vec2(cos(k.z*5.),sin(k.z*5.)); float tb=atan(v.y,v.x)/1.2566+k.z*3.,ib=floor(tb),xb=fract(tb),B0=mix(.5,1.,h1(mod(ib,5.)+31.)),B1=mix(.5,1.,h1(mod(ib+1.,5.)+31.)),qb=length(v)*mix(1./B0,1./B1,xb);
        float he=1.16-f*1.7-qb*(.42+.35*f)+k.w; o=he>.74?mix(c,vec3(1.),.88):he>.5?mix(c,vec3(1.,.86,.36),.7):he>.22?c*1.05:he>.04?c*vec3(.72,.34,.3):mix(vec3(.085,.075,.095),vec3(.19,.175,.2),step(.5,h1(mod(i,9.)+20.)));
        cov=smoothstep(1.+aa,1.-aa,q+gone*.75)*(he>.04?1.:.8*(1.-gone*.6)); if(cov<.01) discard; o*=cov; } // cut pieces of fire that cool down to soot
      else if(T>10.5){ float x=u.x,y=u.y,w=x<.16?mix(.62,1.,x/.16):1.-(x-.16)/.84,aa=fwidth(y),m=w*(.12+.3*h1(1.)); cov=smoothstep(w+aa,w-aa,abs(y))*.94*(1.-smoothstep(.85,1.,f)); if(cov<.01) discard; o=y>m?mix(c,vec3(1.),.72):mix(c*vec3(.42,.68,.86),c,x*.8); o=mix(o,vec3(1.),smoothstep(aa*1.6,0.,abs(y-m))*.8); o*=cov; } // a crystal with two faces
      else { float y=abs(u.y),x=u.x; a=k.w*(1.-f)*(1.-f)*(k.y>.5?1.:.25+.75*x*x); float b=(1.-smoothstep(.5,1.2,y)),h=exp(-y*y)*.3*smoothstep(3.,2.,y); o=(mix(c,vec3(1.),.5)*b+c*h)*a; cov=(b*.8+h*.4)*a; }
      if(max(cov,max(o.r,max(o.g,o.b)))<.004) discard; gl_FragColor=vec4(o/max(cov,.001),1.);
      #include <colorspace_fragment>
      gl_FragColor=vec4(gl_FragColor.rgb*cov,cov); }` });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 6; mesh.visible = false; mesh.name = 'war-glow';
  let i = 0, end = 0, used = 0;
  const put = (slot, ax, ay, az, bx, by, bz, life, col, size, type, p1, p2, p3) => { const o = slot * F; a[o] = ax; a[o + 1] = ay; a[o + 2] = az; a[o + 3] = time.value; a[o + 4] = bx; a[o + 5] = by; a[o + 6] = bz; a[o + 7] = life; a[o + 8] = col.r; a[o + 9] = col.g; a[o + 10] = col.b; a[o + 11] = size; a[o + 12] = type; a[o + 13] = p1; a[o + 14] = p2; a[o + 15] = p3; b.needsUpdate = true; mesh.visible = true; };
  const add = (life, ...r) => { put(live + i, ...r); i = (i + 1) % pool; if (time.value + life > end) end = time.value + life; };
  let n = 0;
  return { mesh,
    // things in flight: begin(), bolt() orb() arc()..., done(), once per frame
    begin() { n = 0; }, bolt(ax, ay, az, bx, by, bz, col, w, trail = 0) { if (n < live) put(n++, ax, ay, az, bx, by, bz, -1, col, w, trail ? TRAIL : LINE, 0, 0, trail); },
    orb(x, y, z, col, r, seed, age) { if (n < live) put(n++, x, y, z, 0, 0, 0, -1, col, r, ORB, 0, seed, age); },
    arc(x, y, z, nx, ny, nz, col, r, turn) { if (n < live) put(n++, x, y, z, nx, ny, nz, -1, col, r, ARC, turn, 0, 0); },
    done() { for (let q = n; q < used; q++) a[q * F + 3] = -99; if (n || used) b.needsUpdate = true; used = n; },
    streak: (ax, ay, az, bx, by, bz, col, w, life) => add(life, ax, ay, az, bx, by, bz, life, col, w, LINE, 0, 0, 0),
    trail: (ax, ay, az, bx, by, bz, col, w, alpha, life, flat = 0) => add(life, ax, ay, az, bx, by, bz, life, col, w, TRAIL, flat, 0, alpha),
    spark: (x, y, z, vx, vy, vz, col, w, life, grav, drag, sec) => add(life, x, y, z, vx, vy, vz, life, col, w, SPARK, grav, drag, sec),
    star: (x, y, z, col, r, spikes, seed, waist, life) => add(life, x, y, z, 0, 0, 0, life, col, r, STAR, spikes, seed, waist),
    flame: (x, y, z, dx, dy, dz, col, r, seed, life, loose = 0) => add(life, x, y, z, x + dx, y + dy, z + dz, life, col, r, FLAME, loose, seed, 0),
    smoke: (x, y, z, vx, vy, vz, col, r0, r1, alpha, seed, life) => add(life, x, y, z, vx, vy, vz, life, col, r0, SMOKE, r1, seed, alpha),
    fire: (x, y, z, vx, vy, vz, col, r0, r1, seed, life, heat = 0) => add(life, x, y, z, vx, vy, vz, life, col, r0, FIRE, r1, seed, heat),
    ring: (x, y, z, nx, ny, nz, col, r0, r1, wide, life) => add(life, x, y, z, nx, ny, nz, life, col, r0, RING, r1, x * 7 + z * 3 + r1, wide), // normal 0 0 0 = faces the camera
    ice: (x, y, z, dx, dy, dz, col, r, seed, life) => add(life, x, y, z, x + dx, y + dy, z + dz, life, col, r, ICE, 0, seed, 0),
    hot: (x, y, z, nx, ny, nz, col, r, life) => add(life, x, y, z, nx, ny, nz, life, col, r, HOT, 0, 0, 0),
    tick(dt) { lag.value = dt; if (mesh.visible && !used && time.value - dt > end) mesh.visible = false; },
    clear() { a.fill(-99); b.needsUpdate = true; end = used = 0; mesh.visible = false; }, dispose() { g.dispose(); m.dispose(); } };
}
