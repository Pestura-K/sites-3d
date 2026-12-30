// Borralho: uma só fotografia, separada em cor, brilho, relevo e recorte.
// Para mudar ou juntar cores basta editar esta lista (e a sala em estilo.css).
const CORES = [
  { id: 'brasa', nome: 'Brasa', em: 'em Brasa', tecido: '#ff4a08', brilho: 1, sala: '#c93208', texto: 'Laranja de lume aceso. Vê-se ao longe, na serra ou na rua.' },
  { id: 'cal', nome: 'Cal', em: 'em Cal', tecido: '#f1eee8', brilho: .8, sala: '#cbc8c1', texto: 'Branco de parede caiada. A sombra marca cada costura.' },
  { id: 'carvao', nome: 'Carvão', em: 'em Carvão', tecido: '#222225', brilho: 1.25, sala: '#1f1f21', texto: 'Preto com brilho. A luz faz o desenho todo dos gomos.' },
  { id: 'amora', nome: 'Amora', em: 'em Amora', tecido: '#c20a4e', brilho: 1, sala: '#860c39', texto: 'Vermelho escuro de fruta madura, quase roxo nas dobras.' },
];
const TAM = ['XS', 'S', 'M', 'L', 'XL'];
const $ = s => document.querySelector(s), N = CORES.length;
const calmo = matchMedia('(prefers-reduced-motion:reduce)').matches;
const mod = (a, n) => ((a % n) + n) % n, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
const linear = h => [1, 3, 5].map(i => { const c = parseInt(h.slice(i, i + 2), 16) / 255; return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; });

// ---------- interface ----------
const pal = $('#palavra');
CORES.forEach((c, k) => {
  const d = document.createElement('div');
  [...c.nome.toUpperCase()].forEach((l, i) => { const s = document.createElement('span'); s.textContent = l; s.style.setProperty('--i', i); d.append(s); });
  pal.append(d); c.el = d;
  $('#cores').insertAdjacentHTML('beforeend', `<label><input type="radio" name="cor" value="${k}"${k ? '' : ' checked'}><i style="--c:${c.tecido}"></i>${c.nome}</label>`);
});
document.querySelectorAll('.tam').forEach((g, k) => TAM.forEach(t => g.insertAdjacentHTML('beforeend', `<label><input type="radio" name="tam${k}" value="${t}"${t === 'M' ? ' checked' : ''}>${t}</label>`)));
$('#pontos').insertAdjacentHTML('beforeend', CORES.map((c, k) => `<label><input type="radio" name="ponto" value="${k}" aria-label="${c.nome}"${k ? '' : ' checked'}><i style="--c:${c.tecido}"></i></label>`).join(''));
let tam = 'M';
function porTam(t) { tam = t; document.querySelectorAll(`.tam input[value="${t}"]`).forEach(e => e.checked = true); document.dispatchEvent(new CustomEvent('tamanho')); }
document.querySelectorAll('.tam').forEach(g => g.addEventListener('change', e => porTam(e.target.value)));
$('#pontos').addEventListener('change', e => ir(+e.target.value));

let W, H, mob;
function medir() {
  W = innerWidth; H = $('.hero').clientHeight; mob = W <= 820;
  pal.style.setProperty('--topo', mob ? (H < 700 ? '27%' : '23%') : '43%');
  const alvo = W * (mob ? .93 : .925);
  const m = document.createElement('div'); m.style.cssText = 'position:absolute;visibility:hidden;display:inline-flex;left:0;right:auto'; pal.append(m);
  for (const c of CORES) {
    m.textContent = c.nome.toUpperCase();
    let f = mob ? Math.min(H * .24, H < 700 ? 124 : 999) : Math.min(H * .62, W * .36);
    const larg = w => { m.style.fontSize = f + 'px'; m.style.fontFamily = 'Anybody'; m.style.fontWeight = 900; m.style.fontVariationSettings = `"wdth" ${w}`; return m.getBoundingClientRect().width; };
    let a = 50, b = 150;
    if (larg(50) > alvo) { f *= alvo / larg(50); b = 50; } else if (larg(150) > alvo) for (let i = 0; i < 9; i++) { const k = (a + b) / 2; larg(k) > alvo ? b = k : a = k; } else a = 150;
    c.el.style.fontSize = f + 'px'; c.el.style.setProperty('--w', a.toFixed(1));
  }
  m.remove();
}

// Antes de entrar no casaco, rolar tinge-o: uma volta pelas quatro cores, que acaba na cor escolhida.
// des[i] = quantas cores à frente da escolhida está o tecido em cada paragem; tinta = posição entre paragens (0 a 4)
const ANTES = () => mob ? 1.7 : 2; let tinta = 0, vaga = 0, des = [0, 1, 2, 3, 4];
let solto = false, ativo = 0, f = 0, de = 0, para = 0, t0 = -1, dur = 1;
function ir(k, passo) {
  { const s = Math.round(tinta); if (s < 4) des[4] = 4 + s; } // a cor escolhida é a que fica no fim da volta
  k = mod(k, N); if (k === ativo && passo === undefined) return;
  let d = passo ?? mod(k - ativo, N); if (passo === undefined && d === N - 1) d = -1;
  de = f; para = Math.round(para) + d; vaga = mod(para, N); dur = calmo ? .01 : 1.15 + .25 * (Math.abs(d) - 1); t0 = agora; solto = false;
  ativo = k; pintar();
}
function pintar() {
  const c = CORES[ativo];
  document.body.dataset.cor = c.id; document.querySelectorAll('.sala i').forEach(e => e.classList.toggle('on', e.dataset.cor === c.id));
  CORES.forEach((o, i) => o.el.classList.toggle('on', i === ativo));
  $('#nome').textContent = c.em; $('#texto').textContent = c.texto; $('#prox').textContent = CORES[mod(ativo + 1, N)].nome;
  $(`.cores input[value="${ativo}"]`).checked = true;
  $(`#pontos input[value="${ativo}"]`).checked = true;
  document.dispatchEvent(new CustomEvent('cor'));
}
$('#cores').addEventListener('click', e => { if (e.target.matches('input')) ir(+e.target.value); });
$('#seguinte').addEventListener('click', () => ir(ativo + 1, 1));
addEventListener('keydown', e => { if (e.target.matches('input') || $('dialog[open]')) return; if (e.key === 'ArrowRight') ir(ativo + 1, 1); if (e.key === 'ArrowLeft') ir(ativo - 1, -1); });
let px = null;
$('.hero').addEventListener('pointerdown', e => { if (cena < .3 && !e.target.closest('button,a,label')) px = e.clientX; });
addEventListener('pointerup', e => { if (px === null) return; const d = e.clientX - px; px = null; if (Math.abs(d) > 45) ir(ativo - Math.sign(d), -Math.sign(d)); else if (Math.abs(d) < 6 && cena < .2) impulso[vaga] -= 6; });
let rx = 0, ry = 0, sx = 0, sy = 0, mexeu = false;
addEventListener('pointermove', e => { mexeu = true; rx = e.clientX / innerWidth * 2 - 1; ry = e.clientY / innerHeight * 2 - 1; });

// ---------- cena ----------
const VS = `#version 300 es
in vec2 p;uniform vec4 uP;uniform vec2 uRot,uTela;out vec2 v;
void main(){v=p*.5+.5;v.y=1.-v.y;vec2 q=p*uP.zw;q=vec2(q.x*uRot.x-q.y*uRot.y,q.x*uRot.y+q.y*uRot.x);vec2 s=uP.xy+q*vec2(1,-1);gl_Position=vec4(s.x/uTela.x*2.-1.,1.-s.y/uTela.y*2.,0,1);}`;
const FS = `#version 300 es
precision highp float;in vec2 v;out vec4 o;
uniform sampler2D uT;uniform vec3 uAlbA,uAlbB,uSala;uniform vec2 uTilt;uniform float uBrA,uBrB,uTinge,uInf,uLod,uFade,uModo;
vec2 cel(vec2 q,vec2 c){return (c+clamp(q,.004,.996))*.5;}
float D(vec2 q){return texture(uT,cel(q,vec2(0,0)),uLod).r;}
float S(vec2 q){return texture(uT,cel(q,vec2(1,0)),uLod).r;}
float R(vec2 q,float l){return textureLod(uT,cel(q,vec2(0,1)),l).r;}
float A(vec2 q){return texture(uT,cel(q,vec2(1,1)),uLod).r;}
float rnd(vec2 q){return fract(sin(dot(q,vec2(12.9898,78.233)))*43758.5453);}
void main(){
  if(uModo>.5){vec2 q=(v-.5)*2.;float d=dot(q,q);float a=pow(max(0.,1.-d),2.2)*uFade;o=vec4(uSala*.04*a,a);return;}
  float e=.012;
  vec2 g=vec2(R(v+vec2(e,0),4.)-R(v-vec2(e,0),4.),R(v+vec2(0,e),4.)-R(v-vec2(0,e),4.));
  vec2 q=v+g*(uInf-1.)*.05;
  for(int i=0;i<3;i++)q=v+g*(uInf-1.)*.05-uTilt*(R(q,3.)-.55)*.05;
  float a=A(q);a=smoothstep(.3,.95,a);if(a<.004)discard;
  float d=D(q),s=S(q);d*=d;s*=s;
  // a tinta desce pelo tecido: agarra-se às dobras e deixa uma orla molhada
  float frente=mix(-.2,1.2,uTinge)-(q.y+(R(q,3.)-.5)*.16+sin(q.x*9.)*.012),tg=smoothstep(-.012,.012,frente);
  vec3 uAlb=mix(uAlbA,uAlbB,tg);float uBr=mix(uBrA,uBrB,tg);d*=1.-.3*exp(-frente*frente*1800.);
  vec3 n=normalize(vec3(-g*5.5,1.));
  vec3 l0=normalize(vec3(-.55,-.6,.75)),l=normalize(vec3(-.55+uTilt.x*1.1,-.6+uTilt.y*.9,.75));
  float dl=dot(n,l)-dot(n,l0);
  d*=clamp(1.+dl*.9,.35,1.7);
  s*=clamp(1.+dl*1.6,.2,2.4);
  float plano=clamp((1.-uInf)*1.2,0.,.6);d=mix(d,.42,plano*.5);s*=1.-plano*.6;
  vec3 c=uAlb*d*mix(uAlb/max(max(uAlb.r,uAlb.g),uAlb.b),vec3(1.),clamp(d*1.5,.25,1.))*1.12;
  float mol=pow(clamp(1.-n.z,0.,1.),1.5);
  c+=uSala*(mol*.55*max(n.y+.25,0.)+.02);
  c+=mix(vec3(1.),uAlb/max(max(uAlb.r,uAlb.g),uAlb.b),.22)*s*uBr;
  c=c/(1.+max(max(c.r,c.g),c.b)*.12)*1.08;
  c=mix(c*12.92,1.055*pow(max(c,vec3(.0031308)),vec3(1./2.4))-.055,step(.0031308,c));
  c+=(rnd(gl_FragCoord.xy)-.5)/200.;
  a*=uFade;o=vec4(clamp(c,0.,1.)*a,a);
}`;
const FP = `#version 300 es
precision highp float;in vec2 v;out vec4 o;uniform sampler2D uT;uniform float uCel,uFade,uLod;uniform vec3 uSala;
void main(){vec2 q=vec2((v.x+mod(uCel,4.))/4.,(v.y+floor(uCel/4.))/2.);vec4 t=texture(uT,q,uLod);float a=t.a*uFade;vec3 c=mix(t.rgb,t.rgb*mix(vec3(1.),sqrt(uSala)*1.3,.18),1.);o=vec4(c*a,a);}`;
// o fecho: a fotografia do tecido abre-se em dois lados e mostra as penas por baixo
const FZ = `#version 300 es
precision highp float;in vec2 v;out vec4 o;uniform sampler2D uT,uD;uniform vec3 uAlb,uSala;uniform float uBr,uFade,uAsp,uImg,uY,uAb,uZ,uDen,uPd;
vec3 s2(vec3 c){return mix(c*12.92,1.055*pow(max(c,vec3(.0031308)),vec3(1./2.4))-.055,step(.0031308,c));}
void main(){
  float X=(v.x-.5)*uAsp,Y=v.y,k=max(1.,uAsp/uImg)*uZ,t=max(0.,uY-Y);
  float w=.2*(1.-exp(-t*2.6))*min(1.,uAsp)+uAb*(uAsp*.5+.12)*(1.+.35*t);
  float yf=(Y-.5)/k+.5,den=t>0.?(step(.5,fract(yf*uDen))-.5)*.013*k:0.,m=X-den,lado=m<0.?-1.:1.;
  vec3 c;
  if(abs(m)>w){
    vec2 q=vec2((X-lado*w)/(uImg*k)+.5,yf);
    float d=texture(uT,vec2(clamp(q.x,.001,.999),q.y*.498+.001)).r,s=texture(uT,vec2(clamp(q.x,.001,.999),q.y*.498+.501)).r;d*=d;s*=s;
    float mx=max(max(uAlb.r,uAlb.g),uAlb.b);
    c=uAlb*d*mix(uAlb/mx,vec3(1.),clamp(d*1.5,.25,1.))*1.12+mix(vec3(1.),uAlb/mx,.4*min(1.,d*3.))*s*uBr+uSala*.02;
    float b=abs(m)-w,rolo=min(1.,t*5.);
    c*=mix(1.,mix(lado<0.?.55:.8,1.,smoothstep(0.,.07,b)),rolo);
  }else{
    float kd=max(1.,uAsp/uPd)*(1.-.06*uAb)*uZ;
    vec3 f=texture(uD,vec2(X/(uPd*kd)+.5,(Y-.5)/kd+.5)).rgb;f=pow(f,vec3(2.2));
    float sh=smoothstep(-.04,.24,X+w)*smoothstep(-.04,.1,w-X)*mix(.55,1.,smoothstep(0.,.2,t));
    vec3 tin=uAlb/max(max(uAlb.r,uAlb.g),uAlb.b);
    c=f*mix(mix(vec3(.2),tin*.42,.7),vec3(1.),sh)*1.04;
  }
  c=c/(1.+max(max(c.r,c.g),c.b)*.06)*1.05;
  float fu=smoothstep(0.,1.,uFade*2.1-abs(v.x-.5)*2.*1.1);
  o=vec4(clamp(s2(c),0.,1.)*fu,fu);
}`;
const cv = $('#cena'), gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: true });
let agora = 0, pronto = false, cas, pen, zip, tCas, tPen, tZip, tDown, cena = 0, cenaA = 0, total = 0;
const infl = CORES.map(() => 0), impulso = CORES.map(() => 0);
let penas = [];
function prog(v, f) {
  const p = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw gl.getShaderInfoLog(h); gl.attachShader(p, h); }
  gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p);
  const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const k = gl.getActiveUniform(p, i).name; u[k] = gl.getUniformLocation(p, k); }
  return { p, u };
}
async function tex(src) {
  const i = new Image(); i.src = src; await i.decode();
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, i); gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) gl.texParameteri(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 4);
  return t;
}
const RAZ = 1228 / 1200;
// as quatro posições do percurso: sai em cima à esquerda, centro, espera em baixo à direita, fora
function pose(r) {
  const h = mob ? Math.min(H * .44, W * .94 / RAZ) : Math.min(H * .8, W * .5);
  const P = mob
    ? [[-.05, .12, .3, 0, 1.6], [.5, .47, 1, 0, 0], [1 - 160 / W, 1 - 236 / H, .16, .05, .6], [1.12, .75, .12, .2, 1.5]]
    : [[.17, -.02, .42, -.12, 3], [.5, .475, 1, 0, 0], [.925, .815, .2, .06, .3], [1.06, 1.0, .12, .1, 1.5]];
  const F = [0, 1, mob && H < 700 ? 0 : 1, 0], k = clamp(r + 1, 0, 3), i = Math.min(2, Math.floor(k)), t = k - i, q = j => mix(P[i][j], P[i + 1][j], t);
  return { x: q(0) * W, y: q(1) * H + Math.sin(t * Math.PI) * (i === 1 ? H * .05 : 0), h: h * q(2), a: q(3), b: q(4), o: mix(F[i], F[i + 1], i === 0 ? clamp(t * 1.8) : t) };
}
// se a máquina não aguenta 50 quadros por segundo, a cena desce de resolução em vez de engasgar
let nitidez = 1, lentos = 0, contados = 0;
function vigiar(ms) {
  if (ms > 100) return; contados++; if (ms > 21) lentos++;
  if (contados < 50) return; if (lentos > 25 && nitidez > .5) { nitidez = Math.max(.5, nitidez * .8); dimensionar(); } contados = lentos = 0;
}
function dimensionar() { const r = Math.min(devicePixelRatio || 1, 2) * nitidez; cv.width = W * r; cv.height = H * r; }
const palco = $('#palco'), cursor = $('#cursor'), dentro = $('#dentro'), heroi = $('.hero');
const deg = (x, a, b) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
let feito = -1;
// tudo o que depende do rolar, medido em alturas de ecrã
function rolar(dt) {
  const real = clamp((scrollY - palco.offsetTop) / H, 0, (palco.clientHeight - H) / H), antes = ANTES();
  total = window.PARADO || calmo ? real : total + (real - total) * (1 - Math.exp(-dt * 22));
  if (Math.abs(real - total) < .0004) total = real;
  cena = Math.max(0, total - antes); if (total > .02) resto();
  const t = clamp(total / antes) * 4, i = Math.min(3, Math.floor(t)); tinta = calmo ? Math.round(t) : i + deg(t - i, .1, .9);
  const c = mod(vaga + des[Math.round(tinta)], N); if (c !== ativo) { ativo = c; pintar(); impulso[vaga] += 2.5; }
  if (cena === feito) return; feito = cena;
  const ui = 1 - deg(cena, .02, .32), st = heroi.style;
  st.setProperty('--ui', ui.toFixed(3)); heroi.classList.toggle('ui-fora', ui < .02);
  st.setProperty('--pz', (1 + cena * .45).toFixed(4)); st.setProperty('--po', (1 - deg(cena, .1, .6)).toFixed(3));
  const y = curY(), v = cena >= .82 && y < 1.4 && !calmo && tZip;
  cursor.style.opacity = v ? 1 : 0;
  if (v) { const k = Math.max(1, W / H / (1216 / 704)) * (1 + clamp((cena - .55) / 2.8) * .24); cursor.style.width = (.098 * H * k).toFixed(1) + 'px'; }
  if (v) cursor.style.transform = `translate(-50%,${(y * H - cursor.offsetHeight * .1).toFixed(1)}px)`;
  const d = (calmo ? deg(cena, 1.4, 1.5) : deg(cena, 1.92, 2.25)); dentro.style.opacity = d; dentro.style.visibility = d > .01 ? 'visible' : 'hidden'; dentro.style.transform = `translateY(${((1 - d) * 40).toFixed(1)}px)`;
  if (!tZip && cena > .7) feito = -1;
}
// o cursor entra por cima, já com o tecido inteiro no ecrã
const curY = () => { const t = clamp((cena - .82) / 1.18); return -.44 + 1.88 * t ** 1.15; };
function fecho() {
  const a = clamp((cena - .64) / .18); if (a <= 0 || !tZip || !tDown) return;
  const c = CORES[ativo], u = zip.u; gl.useProgram(zip.p);
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tDown); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tZip);
  gl.uniform1i(u.uD, 1); gl.uniform2f(u.uTela, W, H); gl.uniform4f(u.uP, W / 2, H / 2, W / 2, H / 2); gl.uniform2f(u.uRot, 1, 0);
  gl.uniform3fv(u.uAlb, corViva); gl.uniform3fv(u.uSala, linear(c.sala)); gl.uniform1f(u.uBr, c.brilho); gl.uniform1f(u.uFade, a);
  gl.uniform1f(u.uAsp, W / H); gl.uniform1f(u.uImg, 1216 / 704); gl.uniform1f(u.uPd, 1216 / 704); gl.uniform1f(u.uDen, DENTES);
  gl.uniform1f(u.uY, calmo ? (cena > 1.4 ? 2.5 : 0) : curY()); gl.uniform1f(u.uAb, calmo ? (cena > 1.4 ? 1 : 0) : deg(cena, 1.75, 2.35)); gl.uniform1f(u.uZ, 1 + clamp((cena - .55) / 2.8) * .24);
  gl.drawArrays(gl.TRIANGLES, 0, 6);
}
const DENTES = 51.2; let corViva = linear(CORES[0].tecido);
const suave = t => t < .5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2;
function quadro(ms, dt) {
  agora = ms / 1000;
  if (t0 >= 0) { const t = clamp((agora - t0) / dur); f = mix(de, para, suave(t)); if (!solto && t > .72) { solto = true; soltar(); } if (t >= 1) t0 = -1; }
  rolar(dt); if (scrollY > palco.offsetTop + palco.clientHeight) return;
  { const alvo = linear(CORES[ativo].tecido), k = calmo ? 1 : 1 - Math.exp(-dt * 7); corViva = corViva.map((x, i) => x + (alvo[i] - x) * k); }
  const ox = mexeu ? rx : Math.sin(agora * .5) * .5, oy = mexeu ? ry : Math.cos(agora * .4) * .3, kk = 1 - Math.exp(-dt * 5);
  if (!calmo) { sx += (ox - sx) * kk; sy += (oy - sy) * kk; }
  gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const sala = linear(CORES[ativo].sala), rel = CORES.map((_, i) => { let r = mod(i - f, N); return r > N - 1 ? r - N : r; });
  const ord = CORES.map((_, i) => i).sort((a, b) => Math.abs(rel[b]) - Math.abs(rel[a]));
  const za = clamp((cena - .64) / .18), zoom = calmo ? 1 : 1 + deg(cena, .03, .95) * (mob ? 5.4 : 3.4), longe = 1 - deg(cena, .05, .45);
  // ao abrir, o fecho solta penas
  for (const m of [1.2, 1.5, 1.8]) if (cenaA < m && cena >= m) soltar(5, curY());
  cenaA = cena;
  if (za >= 1) { fecho(); if (cena < 2.1) { plumas(dt, [1, 1, 1], true); plumas(dt, [1, 1, 1], false); } return; }
  plumas(dt, sala, true);
  gl.useProgram(cas.p); gl.bindTexture(gl.TEXTURE_2D, tCas); const u = cas.u; gl.uniform2f(u.uTela, W, H);
  for (const i of ord) {
    const r = rel[i], j = Math.min(3, Math.floor(tinta)), c = CORES[mod(i + des[j], N)], c2 = CORES[mod(i + des[j + 1], N)];
    const alvo = Math.abs(r) < .3 ? 1 : .15; const pas = Math.min(dt, .033);
    impulso[i] += ((alvo - infl[i]) * 95 - impulso[i] * 9.5) * pas; infl[i] = calmo ? 1 : infl[i] + impulso[i] * pas;
    if (r <= -.999 || r >= 1.999) continue;
    const q = pose(r); if (r > .5) q.o *= longe; if (zoom > 1 && Math.abs(r) < .5) { q.y = mix(q.y, H * .5, deg(cena, .04, .9)); q.h *= zoom; }
    const cen = clamp(1 - Math.abs(r) * 1.5), ff = calmo ? 0 : Math.sin(agora * 1.1) * .008 * H * cen, inc = infl[i];
    const hh = q.h / 2 * mix(1, .93 + .07 * inc, cen), ww = q.h * RAZ / 2 * mix(1, .955 + .045 * inc, cen);
    // sombra no chão
    gl.uniform1f(u.uModo, 1); gl.uniform3fv(u.uSala, sala); gl.uniform2f(u.uRot, 1, 0);
    const ch = q.y + q.h * .5 + (mob ? .0 : .012) * H * cen;
    for (const [k, l, o] of [[.92, .085, .5], [.6, .04, .5]]) { gl.uniform1f(u.uFade, o * q.o * (1 - ff / H * 14) * clamp(1.2 - q.b * .3)); gl.uniform4f(u.uP, q.x + q.h * .02, ch, ww * k, q.h * l); gl.drawArrays(gl.TRIANGLES, 0, 6); }
    gl.uniform1f(u.uModo, 0);
    const an = q.a + sx * .012 * cen + (r < 0 ? r * .1 : 0);
    gl.uniform2f(u.uRot, Math.cos(an), Math.sin(-an)); gl.uniform4f(u.uP, q.x + sx * W * .006 * cen, q.y + ff, ww, hh);
    gl.uniform3fv(u.uAlbA, linear(c.tecido)); gl.uniform3fv(u.uAlbB, linear(c2.tecido)); gl.uniform1f(u.uBrA, c.brilho); gl.uniform1f(u.uBrB, c2.brilho); gl.uniform1f(u.uTinge, tinta - j); gl.uniform1f(u.uInf, inc);
    gl.uniform2f(u.uTilt, sx * (.35 + .65 * cen), sy * (.35 + .65 * cen)); gl.uniform1f(u.uLod, q.b); gl.uniform1f(u.uFade, q.o);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }
  plumas(dt, sala, false); fecho();
}
// ao assentar, o casaco enche e solta meia dúzia de penas que caem devagar
function soltar(q = mob ? 6 : 10, alt = .45) {
  if (calmo || !tPen) return;
  for (let i = 0; i < q; i++) {
    const g = Math.random() * 6.28, z = .5 + Math.random() * .9;
    penas.push({ c: Math.floor(Math.random() * 7), x: .5 * W + Math.cos(g) * H * (alt === .45 ? .2 : .04), y: Math.min(.9, alt) * H + Math.sin(g) * H * (alt === .45 ? .2 : .03), vx: Math.cos(g) * H * (.5 + Math.random() * .5), vy: (Math.sin(g) * .5 - .25) * H * .8, z, r: g, w: Math.random() * 2 - 1, s: Math.random() * 9, t: 0, v: 3.2 + Math.random() * 2 });
  }
  penas = penas.slice(-30);
}
function plumas(dt, sala, tras) {
  if (!tPen || !penas.length) return;
  gl.useProgram(pen.p); gl.bindTexture(gl.TEXTURE_2D, tPen); gl.uniform2f(pen.u.uTela, W, H); gl.uniform3fv(pen.u.uSala, sala);
  if (tras) penas = penas.filter(p => p.t < p.v);
  for (const p of penas) {
    if ((p.z < .95) !== tras) continue;
    p.t += dt; const k = Math.exp(-dt * 2.4);
    p.vx = p.vx * k + Math.sin(p.t * 2 + p.s) * H * .05 * (1 - k) * 2; p.vy = p.vy * k + H * .075 * (1 - k);
    p.x += p.vx * dt; p.y += p.vy * dt; p.r += dt * (p.w + Math.cos(p.t * 2 + p.s) * .5);
    const s = H * .036 * p.z;
    gl.uniform1f(pen.u.uCel, p.c); gl.uniform1f(pen.u.uFade, clamp(p.t * 6) * clamp((p.v - p.t) / 1.2)); gl.uniform1f(pen.u.uLod, 0);
    gl.uniform2f(pen.u.uRot, Math.cos(p.r), Math.sin(p.r)); gl.uniform4f(pen.u.uP, p.x, p.y, s, s);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }
}
// o fecho e as penas de dentro só se descarregam quando se começa a rolar
let pedido = false;
function resto() {
  if (pedido || !pronto) return; pedido = true; cursor.onload = () => feito = -1; cursor.src = 'img/cursor.webp';
  tex('img/fecho.webp').then(t => tZip = t).catch(() => {}); tex('img/penugem.webp').then(t => tDown = t).catch(() => {});
}
async function comecar() {
  await document.fonts.load('900 100px Anybody', 'BRASÃO'); medir();
  $('#nome').textContent = CORES[ativo].em; $('#texto').textContent = CORES[ativo].texto;
  if (!gl) { document.body.classList.add('sem3d'); pintar(); return; }
  cas = prog(VS, FS); pen = prog(VS, FP); zip = prog(VS, FZ);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  dimensionar(); pintar(); tCas = await tex('img/casaco.webp'); pronto = true;
  tex('img/penas.webp').then(t => tPen = t).catch(() => {}); if (window.PARADO) resto(); else setTimeout(resto, 4000);
  let ant = performance.now(); if (window.PARADO) return;
  const ciclo = ms => { const dt = Math.min(.05, (ms - ant) / 1000); if (!document.hidden && scrollY < palco.offsetTop + palco.clientHeight) vigiar(ms - ant); ant = ms; if (!document.hidden) quadro(ms, dt); requestAnimationFrame(ciclo); }; requestAnimationFrame(ciclo);
}
let wA = innerWidth; addEventListener('resize', () => { if (innerWidth === wA && matchMedia('(pointer:coarse)').matches && Math.abs($('.hero').clientHeight - H) < 2) return; wA = innerWidth; feito = -1; medir(); if (gl) dimensionar(); });
window.__cena = { quadro, ir, get pronto() { return pronto; }, rato: (x, y) => { mexeu = true; rx = x; ry = y; } };
// o que o resto da página precisa de saber
window.Borralho = { CORES, ir, porTam, rato: v => { impulso[vaga] += v; }, get ativo() { return ativo; }, get tam() { return tam; }, comecar(k) { if (k) { ativo = vaga = k; f = de = para = k; } comecar(); } };
