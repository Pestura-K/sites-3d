// Uma só fotografia, viva: profundidade real, palavra pintada na parede e quatro cores calculadas no ecrã.
const Cena = (() => {
  const tela = document.getElementById('cena');
  const gl = tela.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'high-performance' });
  if (!gl) return null;
  const VERT = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
  const FRAG = `
precision highp float;
uniform vec2 ecra, escala, foco, camara, contacto;
uniform vec2 calma;                  // croma do cenário na cor atual e na seguinte: menos croma, mais destaque para a sapatilha
uniform vec3 plano;                  // distância da sapatilha, que roda em volta da biqueira pousada
uniform vec4 corA, corB, caixa;      // cor: matiz, croma, gama, ganho. caixa: palavra na fotografia (x, y, largura, altura)
uniform float zoom, ampla, onda, tempo, horizonte, prop, subida, detA, formaPe;   // formaPe: altura sobre largura da vista de cima
uniform vec4 voo;                    // saída da sapatilha: deslocamento (xy), rotação (z), quanto já saiu (w)
uniform vec4 velo;                   // arrasto da fotografia em movimento (xy), sombreado do texto (z), pó do contacto (w)
uniform vec4 detalhe;                // retângulo da fotografia ampliada
uniform vec4 pe;                     // vista de cima: entrada (x), aproximação (y), escala da pegada (z), ao alto (w)
uniform vec2 peCentro, pePos;                  // de onde nasce a passagem para a vista de cima
uniform vec4 faixa0, faixa1, faixa2, faixa3, faixaC, faixaL;   // quatro cores lado a lado, croma do cenário e quanto cada uma já desceu
uniform vec3 cortes;                 // onde acaba cada faixa
uniform sampler2D foto, mapa, palA, palB, fundo, sem, det, cima;

float acaso(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float ruido(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(acaso(i),acaso(i+vec2(1,0)),f.x),mix(acaso(i+vec2(0,1)),acaso(i+vec2(1,1)),f.x),f.y); }

vec3 paraLab(vec3 c){
  c*=c*(c*.305306+.682171)+.012523;   // sRGB para luz linear, aproximado
  vec3 l=vec3(dot(c,vec3(.41222,.53633,.05145)),dot(c,vec3(.21190,.68070,.10740)),dot(c,vec3(.08830,.28172,.62998)));
  l=pow(max(l,0.),vec3(1./3.));
  return vec3(dot(l,vec3(.21045,.79362,-.00407)),dot(l,vec3(1.97800,-2.42859,.45059)),dot(l,vec3(.02590,.78277,-.80868)));
}
vec3 deLab(vec3 v){
  vec3 l=vec3(v.x+.39634*v.y+.21580*v.z, v.x-.10556*v.y-.06385*v.z, v.x-.08948*v.y-1.29149*v.z); l*=l*l;
  vec3 c=vec3(dot(l,vec3(4.07674,-3.30771,.23097)),dot(l,vec3(-1.26844,2.60976,-.34132)),dot(l,vec3(-.00420,-.70342,1.70761)));
  return pow(clamp(c,0.,1.),vec3(1./2.2));
}
vec3 tinge(vec3 lab, vec4 c){
  float s=sin(c.x), k=cos(c.x);
  // junta os laranjas da fotografia numa só família antes de rodar a cor (a Fogo fica como foi fotografada)
  vec2 e=vec2(.643,.766); float ao=dot(lab.yz,e), de=dot(lab.yz,vec2(-e.y,e.x));
  lab.yz=e*ao+vec2(-e.y,e.x)*de*(c.x==0.?1.:.38);
  return vec3(pow(max(lab.x,0.),c.z)*c.w, vec2(k*lab.y-s*lab.z, s*lab.y+k*lab.z)*c.y);
}
vec3 daFoto(vec2 q){
  vec3 c=texture2D(foto,q).rgb;
  if(detA>0.){ vec2 r=(q-detalhe.xy)/detalhe.zw, b=smoothstep(vec2(0.),vec2(.07),r)*smoothstep(vec2(0.),vec2(.07),1.-r); c=mix(c,texture2D(det,r).rgb,b.x*b.y*detA); }
  return c;
}
float recorte(vec2 q){ return smoothstep(.12,.92,texture2D(mapa,q).g); }

void main(){
  vec2 t=vec2(gl_FragCoord.x, ecra.y-gl_FragCoord.y)/ecra;
  float forma=ecra.x/ecra.y;
  vec4 cA=corA, cB=corB; vec3 lab=vec3(0.); float sap=0., m=0., mm=0., g2=-1.;

  // passagem para a vista de cima: a areia abre a partir da pegada, grão a grão
  if(pe.x>0.){
    vec2 s=(t-pePos)*vec2(forma,1.);
    g2=pe.x*2.6-length(s*vec2(pe.w>.5?.22:.5,1.))-(ruido(s*3.5)-.5)*.30-(ruido(s*15.)-.5)*.08-(acaso(floor(s*420.))-.5)*.07;
    mm=smoothstep(-.02,.02,g2);
  }
  if(mm<1.){
    vec2 u=(t-.5)*escala/(zoom*ampla)+foco;
    // câmara em duas camadas: o cenário (parede longe, areia a aproximar-se) e a sapatilha à frente, cada uma com a sua distância
    vec2 q=u, qs=u;
    for(int i=0;i<3;i++){ q=u-camara*(.02+1.75*max(0.,q.y-horizonte)-.42); qs=u-camara*(dot(vec3(qs,1.),plano)-.42); }

    // onda: parte da biqueira, corre pela areia em perspetiva e sobe a parede
    vec2 d=(q-contacto)*vec2(prop,1.); d.y=q.y>horizonte?d.y*2.1:(horizonte-contacto.y)*2.1+(q.y-horizonte);
    vec2 rg=q*vec2(prop,1.);
    float raio=length(d)+(ruido(rg*4.)-.5)*.16+(ruido(rg*13.)-.5)*.05+(acaso(floor(rg*420.))-.5)*.07;   // grão a grão
    float f=onda*1.1-.18-raio; m=smoothstep(-.03,.03,f);
    float crista=smoothstep(-.14,0.,f)*smoothstep(.30,0.,f)*step(.0001,onda);
    vec2 empurra=normalize(d+1e-4)/vec2(prop,1.)*crista*.005; q+=empurra; qs+=empurra;

    // a sapatilha: parada, ou a levantar voo com o arrasto de uma câmara
    vec4 corpo=vec4(0.);
    if(voo.w<1.){
      vec2 k=(qs-contacto-voo.xy)*vec2(prop,1.); float sv=sin(voo.z), cv=cos(voo.z);
      vec2 qv=voo.w>0.?vec2(cv*k.x-sv*k.y,sv*k.x+cv*k.y)/vec2(prop,1.)+contacto:qs;
      if(dot(velo.xy,velo.xy)>1e-7){
        float j=acaso(gl_FragCoord.xy)-.5;
        for(int i=0;i<9;i++){ vec2 p=qv+velo.xy*((float(i)+j)/8.-.5); float a=recorte(p); corpo+=vec4(texture2D(foto,p).rgb*a,a); }
        corpo/=9.; corpo.rgb/=max(corpo.a,.001);
      } else corpo=vec4(daFoto(qv),recorte(qv));
    }
    sap=corpo.a;
    vec3 chaoRgb=mix(daFoto(q),texture2D(fundo,q).rgb,texture2D(mapa,q).b);
    if(voo.w>0.) chaoRgb=mix(chaoRgb,texture2D(sem,q).rgb,smoothstep(0.,.45,voo.w*2.4-length((q-contacto)*vec2(prop,1.))));
    lab=paraLab(chaoRgb);

    // palavra pintada na parede: escurece a fotografia, por isso guarda a luz e o grão dela
    vec2 w=(q-caixa.xy)/caixa.zw; vec2 lim=step(vec2(0.),w)*step(w,vec2(1.));
    float p=mix(texture2D(palA,w).r,texture2D(palB,w).r,m)*lim.x*lim.y*step(q.y,horizonte);
    p*=smoothstep(subida-.12,subida,w.y);

    // areia fina a correr rente ao chão
    float chao=smoothstep(horizonte,horizonte+.05,q.y);
    float z=1./(q.y-horizonte+.06); vec2 g=vec2((q.x-.5)*prop*z*.8,z*1.5);
    float veu=ruido(vec2(g.x*1.3-tempo*1.1+ruido(g*.7)*1.4,g.y*5.))*ruido(vec2(g.x*.5-tempo*.45,g.y*1.4+3.));
    lab.x+=chao*smoothstep(.30,.75,veu)*.045;
    lab.x*=mix(1.,.80,p); lab.yz*=mix(1.,1.02,p);

    // pó que o pé levanta
    if(velo.w>0.){
      vec2 pq=(q-contacto)*vec2(prop,1.); float sobe=ruido(pq*vec2(9.,7.)+vec2(-tempo*.6,tempo*.5+velo.w*2.))*ruido(pq*21.+vec2(-tempo,tempo)); vec2 o=pq-vec2(.10,-.05);
      lab=mix(lab,vec3(.74,.055,.10),velo.w*smoothstep(.12,.55,sobe)*exp(-dot(o,o)*9.)*.75);
    }
    // a sapatilha recebe um pouco mais de luz e de cor do que o cenário
    vec3 ls=paraLab(corpo.rgb); ls.x=min(1.,ls.x*1.07); ls.yz*=1.+.10*smoothstep(.06,.12,length(ls.yz));
    lab=mix(lab,ls,sap);
    lab.x+=crista*(.05+.16*ruido(rg*9.-tempo*.6)*ruido(rg*24.+tempo))*(1.-lab.x);
  }
  if(mm>0.){
    vec2 v=(t-peCentro)*vec2(forma,1.)/(pe.y*pe.z); if(pe.w>.5) v=vec2(v.y,-v.x);
    v=1.-abs(mod(v*vec2(formaPe,1.)+.5,2.)-1.);   // para lá da margem a areia continua em espelho
    lab=mix(lab,paraLab(texture2D(cima,v).rgb),mm); sap*=1.-mm;
    vec2 s=(t-.5)*vec2(forma,1.); float f=onda*1.1-.18-length(s)*1.6-(ruido(s*4.)-.5)*.2-(acaso(floor(s*420.))-.5)*.07;
    m=mix(m,smoothstep(-.03,.03,f),mm); lab.x+=mm*step(.0001,onda)*smoothstep(-.14,0.,f)*smoothstep(.2,0.,f)*.07;
  }
  lab.x+=smoothstep(-.10,0.,g2)*smoothstep(.16,0.,g2)*.07;

  // quatro cores lado a lado sobre a mesma sapatilha
  float c=mix(calma.x,calma.y,m);
  if(dot(faixaL,vec4(1.))>0.){
    vec4 f=t.x<cortes.x?faixa0:t.x<cortes.y?faixa1:t.x<cortes.z?faixa2:faixa3;
    vec2 g=t.x<cortes.x?vec2(faixaL.x,faixaC.x):t.x<cortes.y?vec2(faixaL.y,faixaC.y):t.x<cortes.z?vec2(faixaL.z,faixaC.z):vec2(faixaL.w,faixaC.w);
    if(t.y<g.x){ cA=f; cB=f; c=g.y; }
  }
  vec3 L=mix(tinge(lab,cA),tinge(lab,cB),m);
  L.yz*=mix(c,1.,sap); L.x*=1.+sap*(1.-c)*.28;

  // luz: cai nas margens e deixa ler o texto em baixo
  float margem=dot((t-.5)*vec2(.9,.8),(t-.5)*vec2(.9,.8));
  L.x*=(1.-margem*.30)*mix(1.,.76,smoothstep(.76,1.,t.y));
  float tapa=1.-velo.z*smoothstep(.25,1.05,t.y+(.5-t.x)*min(forma,1.)*.7); L.x*=tapa; L.yz*=mix(tapa,1.,.35);
  L.x+=(acaso(gl_FragCoord.xy+fract(tempo)*91.)-.5)*.018;
  gl_FragColor=vec4(deLab(L),1.);
}
`;
  const faz = (tipo, txt) => { const s = gl.createShader(tipo); gl.shaderSource(s, txt); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s)); return s; };
  const prog = gl.createProgram();
  gl.attachShader(prog, faz(gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, faz(gl.FRAGMENT_SHADER, FRAG));
  gl.bindAttribLocation(prog, 0, 'a'); gl.linkProgram(prog); gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const sitio = {}, U = n => sitio[n] ?? (sitio[n] = gl.getUniformLocation(prog, n));

  const textura = fonte => {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, fonte);
    for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    return t;
  };
  let nitidez = 1;   // baixa sozinha se o aparelho não acompanhar
  const alivia = () => { if (nitidez > .55) { nitidez *= .8; mede(); } };
  const mede = () => {
    const e = nitidez * Math.min(devicePixelRatio || 1, innerWidth < 820 ? 2 : 1.75);
    const w = Math.round(tela.clientWidth * e), h = Math.round(tela.clientHeight * e);
    if (tela.width !== w || tela.height !== h) { tela.width = w; tela.height = h; gl.viewport(0, 0, w, h); }
  };
  const um = ['zoom', 'ampla', 'onda', 'tempo', 'horizonte', 'prop', 'subida', 'detA', 'formaPe'], dois = ['escala', 'foco', 'camara', 'contacto', 'calma', 'pePos', 'peCentro'], tres = ['plano', 'cortes'];
  const quatro = ['corA', 'corB', 'caixa', 'voo', 'velo', 'detalhe', 'pe', 'faixa0', 'faixa1', 'faixa2', 'faixa3', 'faixaC', 'faixaL'], tex = ['foto', 'mapa', 'palA', 'palB', 'fundo', 'sem', 'det', 'cima'];
  const desenha = e => {
    gl.uniform2f(U('ecra'), tela.width, tela.height);
    for (const n of um) gl.uniform1f(U(n), e[n]);
    for (const n of dois) gl.uniform2fv(U(n), e[n]);
    for (const n of tres) gl.uniform3fv(U(n), e[n]);
    for (const n of quatro) gl.uniform4fv(U(n), e[n]);
    tex.forEach((n, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, e[n]); gl.uniform1i(U(n), i); });
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  // um ponto de cor, enquanto a fotografia verdadeira não chega
  const ponto = (r, g, b) => { const c = document.createElement('canvas'); c.width = c.height = 1; const x = c.getContext('2d'); x.fillStyle = `rgb(${r},${g},${b})`; x.fillRect(0, 0, 1, 1); return textura(c); };
  return { textura, mede, desenha, ponto, alivia };
})();
