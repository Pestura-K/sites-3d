// Remoinho: um garfo que roda ao rolar. Cada molho são 36 fotografias da mesma massa, uma a cada 10 graus,
// com um mapa de profundidade. O site calcula os ângulos do meio, por isso a volta é contínua.
const MOLHOS = ['tomate', 'choco', 'pesto'];
const N = 36, PASSO = Math.PI * 2 / N, PROP = 860 / 1041;
const $ = i => document.getElementById(i), calmo = matchMedia('(prefers-reduced-motion:reduce)').matches;
const lim = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t, suave = (a, b, x) => { x = lim((x - a) / (b - a)); return x * x * x * (x * (x * 6 - 15) + 10) };

// ---- guião, em ecrãs de rolar
const FIM = 7, PARAGENS = [1.2, 2.8, 4.3], CORTES = [[1.6, 2.4], [3.1, 3.9]], SAI = [4.6, 5.5];   // SAI: o garfo sobe e desce a vara com a massa a secar
const POSES = { // tempo, centro x, centro y, altura da fotografia (partes do ecrã)
  largo: [[0, .5, .535, 1.0], [.10, .5, .535, 1.0], [.80, .69, .56, 1.24], [1.6, .69, .56, 1.29], [2.0, .69, .565, 1.33], [2.4, .69, .56, 1.24], [3.1, .69, .56, 1.29], [3.5, .69, .565, 1.33], [3.9, .69, .56, 1.24], [4.6, .69, .56, 1.28], [5.5, .69, -.75, 1.28]],
  alto: [[0, .5, .46, .70], [.10, .5, .46, .70], [.80, .5, .365, .68], [1.6, .5, .365, .70], [2.0, .5, .365, .72], [2.4, .5, .365, .68], [3.1, .5, .365, .70], [3.5, .5, .365, .72], [3.9, .5, .365, .68], [4.6, .5, .365, .70], [5.5, .5, -.45, .70]],
};
const SALAS = [['fdf3da', 'f1dcae', '#3a120b', '#fdf3da'], ['e04a2c', 'a81f0d', '#fff1d6', '#a81f0d'], ['fbd566', 'e3a41f', '#26330d', '#fbe08a'], ['54200f', '1d0805', '#fbe8c4', '#2a0d08']]   // luz, sombra, tinta, papel
  .map(([a, b, c, d]) => [[a, b].map(h => [0, 2, 4].map(i => (parseInt(h.slice(i, i + 2), 16) / 255) ** 2.2)), c, d]);
const parede = s => { const i = Math.min(2, Math.floor(s)), k = s - i; return [0, 1].map(j => `rgb(${[0, 1, 2].map(c => Math.round(mix(SALAS[i][0][j][c], SALAS[i + 1][0][j][c], k) ** (1 / 2.2) * 255))})`) };
const alto = () => innerWidth <= innerHeight;
function pose(u) { const P = POSES[alto() ? 'alto' : 'largo']; let i = 0; while (i < P.length - 2 && u > P[i + 1][0]) i++; const k = suave(P[i][0], P[i + 1][0], u); const r = [1, 2, 3].map(j => mix(P[i][j], P[i + 1][j], k)); if (!alto()) r[2] *= Math.min(1, innerWidth / innerHeight / 1.74); return r }

// ---- desenho
const VS = `#version 300 es
in vec2 p;out vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0,1);}`;
const FS = `#version 300 es
precision highp float;in vec2 v;out vec4 o;
uniform sampler2D A0,A1,B0,B1,Z0,Z1;uniform vec2 tela;uniform vec3 q;uniform vec2 d;uniform vec3 somA,somB;uniform vec2 graus;uniform float desce,w,luz,t;
const float P=${PROP.toFixed(5)},ALT=4.39,CAM=10.37,IN=.1822;        // altura vista, distância e inclinação da câmara
float Z(sampler2D s,vec2 u){return texture(s,vec2(u.x,clamp(u.y,.004,.996)*.5)).r*4.-2.;}
float S(sampler2D s,vec2 u){vec2 e=smoothstep(vec2(0),vec2(.06,.04),u)*smoothstep(vec2(0),vec2(.06,.04),1.-u);return texture(s,vec2(clamp(u.x,0.,1.),.5+clamp(u.y,.004,.996)*.5)).r*e.x*(u.y<.1?1.:e.y);}
vec2 anda(vec2 s,float y,float a){                             // para onde vai um ponto quando o garfo roda "a"
  float f=(CAM+y)/CAM,x=s.x*f,z=s.y*f,x2=x*cos(a)-y*sin(a),y2=x*sin(a)+y*cos(a),g=CAM/(CAM+y2);
  return vec2(x2,z+IN*(y2-y))*g;
}
vec4 le(sampler2D s,vec2 u){return u.x<0.||u.x>1.||u.y>1.?vec4(0):texture(s,vec2(u.x,max(u.y,.002)));}
vec3 volta(sampler2D zs,sampler2D cor,vec2 u,float a){            // procura a fita que está à frente neste ponto: parte de cinco profundidades
  vec2 p=vec2((u.x-.5)*P,.5-u.y)*ALT;vec3 m=vec3(0,0,99);
  for(int n=0;n<5;n++){vec2 s=anda(p,-1.15+float(n)*.5,-a),k,e;float y=0.;
    for(int i=0;i<3;i++){k=vec2(s.x/(P*ALT)+.5,.5-s.y/ALT);y=Z(zs,k);e=p-anda(s,y,a);if(i<2)s+=e*.95;}
    float f=(CAM+y)/CAM,y2=s.x*f*sin(a)+y*cos(a),nota=y2+(1.-le(cor,k).a)*1.2+max(0.,length(e)-.008)*50.;
    if(nota<m.z)m=vec3(k,nota);}
  return m;
}
float rnd(vec2 c){return fract(sin(dot(c,vec2(12.9898,78.233)))*43758.5453);}
void main(){
  vec2 px=v*tela,u=vec2((px.x-q.x)/(q.z*P)+.5,(px.y-q.y)/q.z+.5);vec4 c=vec4(0);
  if(u.x>-.02&&u.x<1.02&&u.y<1.){
    vec3 a0=volta(Z0,A0,u,d.x),a1=volta(Z1,A1,u,d.y);float n=min(a0.z,a1.z);vec2 f=vec2(1.-w,w)*max(exp((n-vec2(a0.z,a1.z))*14.),.012);float m=f.y/(f.x+f.y);
    vec4 ca=mix(le(A0,a0.xy),le(A1,a1.xy),m);c=ca;
    if(desce>0.){                                               // o molho novo escorre do garfo para baixo, agarrado à massa que roda
      bool p0=a0.z<=a1.z;vec2 k=p0?a0.xy:a1.xy;float y=p0?Z(Z0,k):Z(Z1,k),f=(CAM+y)/CAM,g=atan(y,(k.x-.5)*P*ALT*f)-(p0?graus.x:graus.y),al=(.5-k.y)*ALT*f;
      float pingo=.34*sin(g*3.+1.)+.24*sin(g*5.+4.)+.13*sin(g*13.)+.06*sin(g*29.+al*9.)+.5*(dot(ca.rgb,vec3(.33))-.45);
      float frente=mix(1.75,-3.1,desce)+pingo,b=smoothstep(frente-.05,frente+.05,al),fio=b*(1.-smoothstep(frente+.05,frente+.30,al));
      vec4 cb=mix(le(B0,a0.xy),le(B1,a1.xy),m);c=mix(ca,cb,b);c.rgb*=1.+.35*fio*smoothstep(.35,.8,dot(cb.rgb,vec3(.5)));
    }
    c.rgb*=luz;
  }
  vec2 us=u-vec2(.075,.055);float m=mix(S(Z0,us),S(Z1,us),w)*.36;  // sombra na parede, por cima das letras
  o=c+vec4(mix(somA,somB,desce),1.)*m*(1.-c.a);
  float g=(rnd(px+fract(t)*91.)-.5)*.035;o+=vec4(vec3(max(g,0.)),abs(g))*(1.-.5*c.a);
}`;
const cv = $('cena'), g = cv.getContext('webgl2', { premultipliedAlpha: true, antialias: false }), U = {};
if (g) {
  const s = (ty, x) => { const k = g.createShader(ty); g.shaderSource(k, x); g.compileShader(k); if (!g.getShaderParameter(k, g.COMPILE_STATUS)) console.error(g.getShaderInfoLog(k)); return k }, p = g.createProgram();
  g.attachShader(p, s(g.VERTEX_SHADER, VS)); g.attachShader(p, s(g.FRAGMENT_SHADER, FS)); g.linkProgram(p); g.useProgram(p);
  g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); const l = g.getAttribLocation(p, 'p'); g.enableVertexAttribArray(l); g.vertexAttribPointer(l, 2, g.FLOAT, false, 0, 0);
  for (const n of ['A0', 'A1', 'B0', 'B1', 'Z0', 'Z1', 'tela', 'q', 'd', 'graus', 'desce', 'somA', 'somB', 'w', 'luz', 't']) U[n] = g.getUniformLocation(p, n); ['A0', 'A1', 'B0', 'B1', 'Z0', 'Z1'].forEach((n, i) => g.uniform1i(U[n], i));
}

// ---- fotografias: vêm primeiro as mais próximas do ângulo que se está a ver, e a massa só roda por ângulos já prontos
const longe = i => { const x = ((i - ang / PASSO) % N + N) % N; return x < N * .67 ? x : (N - x) * 2 }, pasta = alto() ? 'm' : 'g', tex = {}, pedido = {};
const nome = (m, i) => `${m}-${String(i).padStart(2, '0')}`;
const imgs = {}, quer = new Set(['z', MOLHOS[0]]);   // imagens já descarregadas; molhos com direito a memória gráfica
async function busca(m, i) { const n = nome(m, i); if (!imgs[n]) { const im = new Image; im.src = `i/${m === 'z' ? 'z' : pasta + m[0]}${String(i).padStart(2, '0')}.webp`; imgs[n] = im } try { await imgs[n].decode(); return imgs[n] } catch (e) { delete imgs[n]; throw e } }
async function foto(m, i) {
  const n = nome(m, i); if (tex[n] || pedido[n]) return pedido[n];
  return pedido[n] = (async () => {
    const im = await busca(m, i); if (i && !quer.has(m)) throw 0;
    const x = g.createTexture(); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, x); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, m !== 'z'); g.pixelStorei(g.UNPACK_ALIGNMENT, 1); m === 'z' ? g.texImage2D(g.TEXTURE_2D, 0, g.R8, g.RED, g.UNSIGNED_BYTE, im) : g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, im);
    for (const [k, y] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, k, y);
    tex[n] = x;
  })().catch(() => { delete pedido[n] });
}
async function fila(faz) { const f = [...Array(N).keys()]; await Promise.all([...Array(6)].map(async () => { while (f.length) { f.sort((a, b) => longe(a) - longe(b)); await faz(f.shift()) } })) }
function molho(m) { quer.add(m); return pedido[m] = pedido[m] || fila(i => quer.has(m) && Promise.all([foto('z', i), foto(m, i)])) }
function adianta(m) { pedido['+' + m] = pedido['+' + m] || fila(i => busca(m, i).catch(() => {})) }   // só descarrega
function larga(m) { if (!quer.delete(m)) return; delete pedido[m]; for (let i = 1; i < N; i++) { const n = nome(m, i); if (tex[n]) { g.deleteTexture(tex[n]); delete tex[n]; delete pedido[n] } } }
const ha = (m, i) => tex[nome(m, i)] && tex[nome('z', i)];
function par(ms, a) { // as duas fotografias prontas mais próximas do ângulo
  const x = ((a / PASSO) % N + N) % N, ok = i => ms.every(m => ha(m, (i + N) % N)); let i = Math.floor(x), j = i + 1, n = 0;
  while (!ok(i) && n++ < N) i--; n = 0; while (!ok(j) && n++ < N) j++;
  if (!ok(i)) return null; if (j - i > 1) { const p = x - i < j - x ? i : j, q = (p + N) % N; return { i: q, j: q, di: 0, dj: 0, w: 0, preso: p * PASSO } }
  return { i: (i + N) % N, j: j % N, di: (x - i) * PASSO, dj: (x - j) * PASSO, w: suave(.12, .88, (x - i) / (j - i)) };
}

// ---- estado
let limpo = false, salaAnt = -1, bal = 0, balVel = 0, pronto = false, calma = 0, manual = false, uant0 = 0, fino = 1, lento = 0, W, H, y = scrollY, u = 0, ang = 0, vel = 0, pega = null, desce = calmo ? 1 : 0, ant = 0, atual = -1, visto = true;
const palco = $('palco'), pratos = [...document.querySelectorAll('.prato')], botoes = [...$('molhos').children], RODA = [...pratos, $('manha')].map(p => [...p.querySelectorAll('.roda>i')]), mural = [...$('mural').children], altura = () => H;
function mede() { W = palco.clientWidth; H = innerHeight; const e = fino * (devicePixelRatio > 1 ? 1.5 : 1.25) * (!alto() && W > 1700 ? .8 : 1); cv.width = W * e; cv.height = palco.clientHeight * e }
addEventListener('resize', mede); mede();
const total = () => $('historia').offsetHeight - palco.clientHeight;
botoes.forEach((b, i) => b.onclick = () => { if (g) adianta(MOLHOS[i]); scrollTo({ top: PARAGENS[i] / FIM * total(), behavior: calmo ? 'auto' : 'smooth' }) });
// textos que rodam para dentro e para fora de uma linha: x de -1 (por entrar) a 0 (à vista) e a 1 (já saiu)
function roda(n, x) { const s = RODA[n]; s.forEach((e, i) => { const d = i * .12, v = x < 0 ? lim((1 + x - d) / .64) - 1 : lim((x - d) / .64); e.style.transform = calmo ? '' : `translate3d(0,${-v * 112}%,0)`; if (calmo) e.style.opacity = 1 - Math.abs(v) }); const fora = Math.abs(x) >= 1, p = pratos[n] || $('manha'); if (p.fora !== fora) { p.fora = fora; p.style.visibility = fora ? 'hidden' : 'visible' } }
palco.addEventListener('pointerdown', e => { if (!e.target.closest('button,a')) { pega = e.clientX; palco.classList.add('pega') } });
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => { pega = null; palco.classList.remove('pega') });
addEventListener('pointermove', e => { if (pega === null) return; const d = (e.clientX - pega) / (H * .28); pega = e.clientX; ang += d; vel = mix(vel, d * 60, .4) });
new IntersectionObserver(l => { const era = visto; visto = l[0].isIntersecting; if (visto && !era) requestAnimationFrame(quadro) }).observe(palco);

function quadro(ms) {
  const t = ms / 1000, dt = Math.min(.05, Math.max(.001, t - ant)); ant = t;
  const uAnt = u, angAnt = ang; y = calmo ? scrollY : mix(y, scrollY, 1 - Math.exp(-dt * 9)); u = lim(y / total()) * FIM;
  if (!calmo) { const cai = CORTES.reduce((s, [a, b]) => s + suave(a, b, u) - suave(a, b, uAnt), 0); ang += (u - uAnt) * 2.2 + cai * 3.6 + (pega === null ? vel * dt : 0); vel *= Math.exp(-dt * (pega === null ? 1.5 : 9));
    const quieto = pega === null && Math.abs(vel) < .25 && Math.abs(u - uAnt) < dt * .12; calma = mix(calma, quieto ? 1 : 0, 1 - Math.exp(-dt * (quieto ? 2.5 : 12)));   // parada, a massa pousa numa fotografia e só balança
    const alvo = Math.round(ang / PASSO) * PASSO + Math.sin(t * 1.1) * .016; ang += (alvo - ang) * calma * (1 - Math.exp(-dt * 3)) }

  // que molho, quanto já escorreu e de que cor está a sala
  let a = 0, b = 0, k = 0; CORTES.forEach(([x0, x1], i) => { if (u >= x1) a = b = i + 1; else if (u > x0) { a = i; b = i + 1; k = (u - x0) / (x1 - x0) } });
  const [cx, cy, h] = pose(u), X = cx * W, Y = cy * H, cor = k > .5 ? b : a, sobe = suave(SAI[0], SAI[1], u), sala = a + (k ? suave(.18, .86, k) : 0) + suave(SAI[0] + .1, SAI[1] - .1, u);
  if (sala !== salaAnt) { salaAnt = sala; const [p, q] = parede(sala); palco.style.setProperty('--a', p); palco.style.setProperty('--b', q) }
  const tom = Math.round(sala); if (tom !== atual) { atual = tom; palco.style.setProperty('--tinta', SALAS[tom][1]); botoes.forEach((e, i) => i === tom ? e.setAttribute('aria-current', 'true') : e.removeAttribute('aria-current')); topo() }

  // textos
  const s = suave(.05, .46, u); mural.forEach((e, i) => e.style.transform = `translate3d(${(i ? 1 : -1) * s * W * (alto() ? 1.1 : .52)}px,${alto() ? 0 : (1 - desce2()) * 40}px,0)`);
  $('guia').style.opacity = 1 - suave(.1, .4, u); $('guia').style.visibility = u > .4 ? 'hidden' : 'visible';
  const E = [.16, CORTES[0][0] + .16, CORTES[1][0] + .16, SAI[0] + .5], S = [CORTES[0][0] + .16, CORTES[1][0] + .16, SAI[0], 99];   // um nome empurra o outro, como um rolo
  E.forEach((e, i) => roda(i, u < e + .5 ? -1 + suave(e, e + .5, u) : suave(S[i], S[i] + .5, u)));
  $('molhos').style.transform = `translate3d(0,calc(-100% + ${sobe * 160}px),0)`; $('molhos').inert = sobe > .5;

  // a massa a secar: sobe quando o garfo sai, anda devagar para o lado e balança com o rolar
  const vi = suave(SAI[0] - .15, SAI[1] - .1, u), va = $('vara'); if (u > 2.2 && !va.src) { va.src = innerWidth * devicePixelRatio > 900 ? 'i/varal.webp' : 'i/varal-m.webp'; va.decode().catch(() => { }) }
  if (!calmo) { balVel += (-(u - uAnt) / dt * 2.2 - bal * 26 - balVel * 3.2) * dt; bal = lim(bal + balVel * dt, -5, 5) }
  $('varal').style.visibility = vi > 0 ? 'visible' : 'hidden'; if (vi > 0) { const la = va.offsetWidth; va.style.transform = `translate3d(${-(la - W) * mix(.15, .85, lim((u - SAI[0]) / (FIM + .9 - SAI[0])))}px,${(1 - vi) * H}px,0) skewX(${bal}deg)` }

  if (!manual && desce === 1) { lento = mix(lento, t - uant0 > .3 ? lento : t - uant0, .04); if (lento > .026 && fino > .55) { fino -= .2; lento = .012; mede() } } uant0 = t;   // aparelho lento: menos pontos, mesmo movimento
  let ma = MOLHOS[a], mb = MOLHOS[b], f = null;
  if (g) {
    if (!par([ma], ang)) ma = MOLHOS.find(m => par([m], ang)) || ma;
    f = par([ma], ang); if (f && f.preso !== undefined) { ang = angAnt; vel = 0; f = par([ma], ang) }   // espera pela fotografia seguinte
    if (a !== b) { const d = par([ma, mb], ang); if (d) { f = d; if (d.preso !== undefined) { ang = d.preso; vel = 0 } } }   // antes o molho certo do que o ângulo certo
  }
  if (f && cy + h / 2 > -.02) {
    desce = Math.min(1, desce + dt / 1.3); const cimo = (1 - desce2()) * -H * 1.05, T = (n, m, i) => { g.activeTexture(g.TEXTURE0 + n); g.bindTexture(g.TEXTURE_2D, tex[nome(m, i)]) };
    const mb2 = ha(mb, f.i) && ha(mb, f.j) ? mb : ma; T(0, ma, f.i); T(1, ma, f.j); T(2, mb2, f.i); T(3, mb2, f.j); T(4, 'z', f.i); T(5, 'z', f.j);
    const e = cv.width / W; g.viewport(0, 0, cv.width, cv.height); g.uniform2f(U.tela, cv.width, cv.height); g.uniform3f(U.q, X * e, (Y + cimo - .015 * h * H) * e, h * H * e); g.uniform2f(U.d, f.di, f.dj); g.uniform1f(U.w, f.w);
    g.uniform2f(U.graus, f.i * PASSO, f.j * PASSO); g.uniform1f(U.desce, k ? suave(0, 1, k) * .82 + k * .18 : 0); const SOM = [[.34, .17, .03], [.20, .02, .0], [.36, .20, .0]]; g.uniform3f(U.somA, ...SOM[a]); g.uniform3f(U.somB, ...SOM[b]); g.uniform1f(U.luz, 1); g.uniform1f(U.t, calmo ? 0 : t % 10);
    g.drawArrays(g.TRIANGLES, 0, 3);
  }
  if (f && cy + h / 2 <= -.02 && !limpo) { g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT) } limpo = cy + h / 2 <= -.02;
  if (!g) { const s = cv.style, n = `url(i/${pasta}${MOLHOS[cor][0]}00.webp)`; s.background = `${n} ${X - h * H * PROP / 2}px ${Y - h * H / 2}px/auto ${h * H}px no-repeat` }   // sem WebGL fica a fotografia parada
  if (g && pronto) {   // nunca mais de dois molhos na memória gráfica (a primeira fotografia de cada um fica sempre)
    if (u > .3) molho(MOLHOS[1]); if (u > 1.9) adianta(MOLHOS[2]);
    if (u > 2.6) { larga(MOLHOS[0]); molho(MOLHOS[2]) } else if (u < 2.5) { larga(MOLHOS[2]); molho(MOLHOS[0]) }
  }
  if (visto && !manual) requestAnimationFrame(quadro);
}
const desce2 = () => 1 - Math.pow(1 - desce, 4);
window.passo = ms => { manual = true; quadro(ms) };   // para fotografar a página quadro a quadro

// ---- cabeçalho: muda de tinta com a sala
function topo() { const passou = scrollY > $('historia').offsetHeight - 60, fim = document.querySelector('footer').getBoundingClientRect().top < 40, s = SALAS[fim ? 3 : passou ? 0 : Math.max(0, atual)], h = $('topo'); h.style.setProperty('--tinta', s[1]); h.style.setProperty('--papel', s[2]); const sai = !passou && scrollY > total() + innerHeight * .45; h.style.setProperty('--fundo', sai ? '#2a0d08' : '#fdf3da'); h.classList.toggle('cheio', (passou || sai) && !fim) }
addEventListener('scroll', topo, { passive: true });

// ---- o prato: 36 imagens ao ritmo do rolar
const filme = $('filme'), tinta = filme.getContext('2d'), quadros = [], NF = 36; let qa = -1, qv = 0, mesaVista = false, pedidoF = false;
async function prato(i) { if (quadros[i]) return; const im = new Image; im.src = `i/${pasta}m${String(i).padStart(2, '0')}.webp`; try { await im.decode(); quadros[i] = im; qa = -1; if (mesaVista) requestAnimationFrame(mesa) } catch (e) { } }
const abriu = document.readyState === 'complete' ? Promise.resolve() : new Promise(ok => addEventListener('load', ok)); abriu.then(() => prato(NF - 1)).then(() => document.querySelectorAll('.grupo img').forEach(e => e.loading = 'eager'));   // o prato servido vem cedo: quem salta para a reserva nunca vê a mesa vazia
new IntersectionObserver(l => { if (l[0].isIntersecting && !pedidoF) { pedidoF = true; const f = [...Array(NF).keys()].sort((a, b) => (a % 5 > 0) - (b % 5 > 0) || a - b); [...Array(5)].map(async () => { while (f.length) { await prato(f.shift()) } }) } }, { rootMargin: '150% 0px' }).observe($('mesa'));
new IntersectionObserver(l => { const era = mesaVista; mesaVista = l[0].isIntersecting; if (mesaVista && !era) requestAnimationFrame(mesa) }).observe($('mesa'));
let mesaT = 0;
function mesa(ms = performance.now()) {
  const m = $('mesa').getBoundingClientRect(), p = alto() ? lim((innerHeight * .5 - m.top) / (innerHeight * .5)) : lim(-m.top / Math.max(1, m.height - innerHeight * 1.25)), dt = Math.min(.05, Math.max(.001, (ms - mesaT) / 1000)); mesaT = ms;
  qv = calmo ? NF - 1 : mix(qv, p * (NF - 1), 1 - Math.exp(-dt * 10)); let i = Math.round(qv); for (let d = 0; d < NF && !quadros[i]; d++) i = quadros[Math.round(qv) - d] ? Math.round(qv) - d : quadros[Math.round(qv) + d] ? Math.round(qv) + d : i;
  if (quadros[i] && i !== qa) { qa = i; const q = quadros[i]; if (filme.width !== q.width) filme.width = filme.height = q.width; tinta.clearRect(0, 0, filme.width, filme.height); tinta.drawImage(q, 0, 0) }
  filme.style.clipPath = i > 6 ? 'none' : `inset(${30 * (1 - suave(0, 2.6, qv))}% 0 0)`;   // antes de descer, só o prato
  if (mesaVista && !window.parado && Math.abs(qv - p * (NF - 1)) > .02 && !calmo) requestAnimationFrame(mesa);
}
addEventListener('scroll', () => { if (mesaVista) requestAnimationFrame(mesa) }, { passive: true });

document.querySelector('#topo .botao').onclick = e => { e.preventDefault(); const m = $('mesa'); scrollTo({ top: m.getBoundingClientRect().top + scrollY + (alto() ? innerWidth * .45 : m.offsetHeight - innerHeight * 1.2), behavior: 'instant' }) };   // chega já com o prato a ser servido

// ---- reserva (demonstração: não envia nada)
const escolha = { n: 2, dia: 0, hora: 1 }, DIAS = [], HORAS = ['19:30', '20:00', '20:30', '21:00', '21:30', '22:00'];
for (let d = 0; DIAS.length < 6; d++) { const x = new Date(); x.setDate(x.getDate() + d); if (x.getDay() !== 1) DIAS.push(d === 0 ? 'Hoje' : d === 1 ? 'Amanhã' : x.toLocaleDateString('pt-PT', { weekday: 'short', day: 'numeric' }).replace('.', '')) }
const opcoes = (id, L, k) => { $(id).innerHTML = L.map((t, i) => `<label><input type="radio" name="${k}" value="${i}"${i === escolha[k] ? ' checked' : ''}><span>${t}</span></label>`).join(''); $(id).onchange = e => { escolha[k] = +e.target.value; $('feito').textContent = '' } };
opcoes('dias', DIAS, 'dia'); opcoes('horas', HORAS, 'hora');
document.querySelectorAll('[data-soma]').forEach(b => b.onclick = () => { escolha.n = lim(escolha.n + +b.dataset.soma, 1, 12); $('n').textContent = escolha.n; $('feito').textContent = '' });
$('reserva').onsubmit = e => { e.preventDefault(); $('feito').textContent = `Mesa para ${escolha.n}, ${DIAS[escolha.dia].toLowerCase()} às ${HORAS[escolha.hora]}. É uma demonstração: ainda não segue para o restaurante.` };
if (g) Promise.all([foto('z', 0), foto(MOLHOS[0], 0), document.readyState === 'complete' || new Promise(ok => addEventListener('load', ok))]).then(() => { pronto = true; foto(MOLHOS[1], 0); foto(MOLHOS[2], 0); molho(MOLHOS[0]) });   // o resto só depois de a página abrir
requestAnimationFrame(quadro);
