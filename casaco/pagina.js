// O resto da página: fotografias na cor escolhida, medidas, saco e barra de compra.
const B = window.Borralho, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const calmo = matchMedia('(prefers-reduced-motion:reduce)').matches, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const PRECO = 189, LOJA = ''; // LOJA: número de WhatsApp com indicativo. Vazio = demonstração.
const SALAS = { brasa: ['#ee4d18', '#c93208', '#7a1902', '#fff'], cal: ['#efede8', '#cbc8c1', '#a29e96', '#1c1a17'], carvao: ['#3a3a3d', '#1f1f21', '#0b0b0c', '#fff'], amora: ['#b01650', '#860c39', '#40031a', '#fff'] };
const RACIO = { gola: 1700 / 1041, punho: 900 / 1326, costas: 1100 / 1067, frente: 1228 / 1200 };
const MEDIDAS = { XS: [54, 56, 60], S: [57, 58, 62], M: [60, 60, 64], L: [64, 62, 66], XL: [68, 64, 68] };
const TAM = Object.keys(MEDIDAS), euro = v => v + ' €';

// ---------- as quatro cores ----------
$('#quatro').innerHTML = B.CORES.map((c, k) => { const s = SALAS[c.id]; return `<button type="button" data-k="${k}" style="--a:${s[0]};--b:${s[1]};--c:${s[2]};--t:${s[3]}"><div class="foto solta" data-foto="frente" data-fixa="${c.id}"></div><span>${c.nome}</span></button>`; }).join('');
$('#quatro').addEventListener('click', e => { const b = e.target.closest('button'); if (b) B.ir(+b.dataset.k); });

// ---------- fotografias: só se descarrega a cor que está à vista ----------
// prévia minúscula da serra, para nunca se ver cinzento liso em internet lenta
const PREVIA = {
  brasa: 'UklGRioEAABXRUJQVlA4IB4EAACQFACdASpAACUAPj0ai0QiIaEUDVTkIAPEsgBVR7tdBkk4ux4+OXsU9G+3S7wDUQPZE9ADpXZ9xx6++vaLQF+lj5X8idATwIWVf8x3OnGX8f9IB/lvVOz0fTnsFfyb+q/7dKmxM7x0Lr5s+/4vgLZV8g7bJPhouwYL49QDgJpTNvN4ED/4soL2RXubZ3lN/SEscxQm8i8sNp1iJgHWJ5a708kSnfVXMgltl+9HAAD+/8Bey57ivqjHwSxbAZtYDjB+a/XY3lbK85B1CQ8Xe7YxjkXO8ink4C7dMfU3ClT61p/N4WlFX8w2pTFLJlhgkOxQ6u5ySKzoUiqv0psnNd/QXBYKRWqAp0WAuShsMEYbkOGSof/a/Yd56Hu2VTC/h0wK5jC6UKlUWJeL4qJVJKvdIatNzAoK5UCdVwEgYk0RoMWL4tXf2LlYw0NbTHXDPUcTH4/4/3ACH871f6Z/uf8IFnFfv3Y4Yp34jPaK6+qxEVgNnTSDG7/wWBNtpWs+LN9VxMleYvPpJ+4T0he2Us8HEWRlKu3S/oo3N8qUvGLX/kP/j3nCHMvbw9e7Xf5Gvl7F/cazXF8bMMhs4vDf5OaMv61AyU83+R100/wz/fOaT6Pq0oUQIbqSiCi0Aw3UDcZDnk+M7mt1jDJT0tYoe65kJkIl6b1fz57Cid+MPlHqPepHpfWVE9jYulVk1yieo4YAP26jeiabpVnYpvjLAnu/uvZIOl30QDtvkMzQbwxIke3adnFIykIS29vFd+n4jtasSow09p8upHwpC3xvf2AzakhCNiP9wxWKleJ8ycxOMkF+wl18nQjR1GSD+CkG0VjxDts6GU1VvpS/zAOb9JfAancuyIFn9SoxB5LihklNxAoVLx5k7hTHrWWBMaoB2Oaca85tYts/81WIbiqqevVHv/7os/idmZL35y+ki2Wq4DIzC1rqzGk2xL7PWqAjSq64iO1/jikRdHBlMDLPccXQznKnrLP4PZyx6/q/3cB1mxED5P4Y+Sj6ZpsSFm0jxBNPYtuyfJC2//hb/D+IehjhiOXc017YW4lN+G01q6dzthZsIUbYSkJ6YQBUkJ9/xKPCHL8Nu7eDw3ocZRuXo6PIhJYjfrEV43h1lQXyENJq9mlN9P7N2t/tBWbF78NFnrKX5cJ3erVOntdtFrAJyTu7Rf3UuQ11SKm9ICuNLAinVOnnvib/BaXpczgBV+XGB/wHwLt/9DhT2Hd5KGEZeL8bQq1fxH2PfJ6St7P/T+0fz3/nNSGHpwkrtCK99zr2UiyJkx0Mm7Iqy49Gbe1JrEfA79FYA37nNVrY3/QoTb3/8Yv1Ap+5/6PrybNiMZdgmx8izMhhIrIn66GBfuydXl64O+P5eIW8/QajMwnud3N9LtJCB2QVOv25fmuWgAAA',
  cal: 'UklGRswDAABXRUJQVlA4IMADAABQEwCdASpAACUAPj0YikOiIaEUDVcYIAPEsYBajZ7jyAxfd29d2jbz7/vaBHzI+ZPZ7kftEPxn5M/kzwyFvJd0rxjn+F8knh2/6L1Qs/T0v7Bn6of7g4W15MLvQ5m0Aw8r0564wT0leO6TroE8T5WFaeZR3rsTKeMOm5YUvgG+kT6kSKng5PZunTbZyX4MQ6uAsZqZ0Wym5O9uvPpOjBhjrDIAAP7/YaxkmK2GSJ3VtlIgoDMQxKWZsYQN+PDqkJtMhV4LOS5kHq6lzTyTvbySBHBjvzm4636VkruOrfTHSBEglk2i4bV8g56GLkKr64uV8Vf8Qi5Ry4ytqb1+Za3kw/vSZtjvh6Flaf+MWqMZda/RTUZ39G+qgHjpy6s/ytsH0XPc8Ej84vz2FA72cI1Rf0vO57gaMUN83FUdPJJgLEGgjcROEOjrDjr+Am0/cDngzmhGGzC2Fo5id/5hQHyY99qNMtnt6lOp6SizfWZhZbLAApqWNUjaILghwBTYBZTdu55QaY5rZjgDiqaALYPYZeRTzdaHNua9CfdQN7V/uCVt/hLulHaTb8tES+xV03A4h6bdgbUKFBYacWxMq4LSTE6j7fu/hQ/+LjDgj/+GfW5ew3FbnR7Mper95aSk+m8kgC+aNs4VMUM+lq4Uw4IGxKwHoJ5RY1UD6lv9JRN+Hdc44Ox4v2tBmfaDL/o83zAYxauoHQPqEuw2try7rdG0EbCZ/3uMaSKLz2gJcLxcCqpXaLKyjvWP9GhEJjEJUuPuVo9er36VFCxODO3jiuG/NQ9GAcWehcJZQXvKPy5oNx0Yf9lW9v0sMwQB91KWc/V/EQ1u2EQ6tbcrSsoDjQrP76qUFEd+raFNwMXvJs/HWvHDVzazEfLcOdn9bA2JAJSt3DqId23qOPfSQpouCL25Q9RvxteJG8ADuxkdTqr+KB2Pusfp8XT+z8UbvArABBKGPiks27hQ018V9PHZ5iMoqBKb0gF4MRlkZjXNdoeIEauwxugSIqySz5oxenC8Wj6Fa55WuCZZOb60k6xs9lFCGk7PWCyjv/Ite7PoSmDv8Hfg63zsbAfeSWUBLlTsFP33fieLSlE/y/ldkXIMc3HRpSf5IP9V4Bvfwv/ImnKF6Lx44EP4I5Fc1hA6tqm8uPQ+aDyAg1lfOpWfdOd9jgKutCv4rwXUofU7CF/FiWXlrS51iuDzMVL1P+cbgAIlJehICQHtJpBYAfxFVWsZtWxbeTWORl5Q5OyXEQIw8q1GEK9Bu0kkAnlKelCBzzvAAAA=',
  carvao: 'UklGRvIDAABXRUJQVlA4IOYDAABwFQCdASpAACUAPj0WikOiISEVXAb8IAPEsoBgD9fgD/zeajj7eXb4N9m3oCu6cS/ML6j9nNuO9A/rG+d/JfRU/4P8jsl7/oPBY/ZuMe/zuqA/1/879lf/U8t30b7BX8t/qH+vPOikIaFV0PJTEdhh4DQ/qV8NQ2pD9O5V/0r+2gNJKglOG1TAne5HsqrIIFsM5DJ+BF/hfd1UIT/fkDt676dgBZ4S6XDz69vW2oCTrAVKlgAA/v9hayLMyEl3MvmSzu/fjZoXyhSAuJ6PR78fNI41S/Nni5Wwk5fZfOQh8YmHlx8wReRoC7JDE6SbmnK1nOhfAvakfcPFzoqYTdWzO+B4Iirxx/L5uy3kIN+lWTaTCdKIHn/DWhoGgc4RCh2f5BzcBsC7x/U09qj8lFCSIvAvR6YH5PyKd3e5dWSpk3sQs5Y2s3MYQPQ937xcPwzFbJe7Yz+vr61Ifk2RXZD+nU9vK5WFrOmir4+IwWk3TbzWX9EQgog86hGe62VAJDvtYDtqPuLeBnzpUlNIcc8cAwLvOrKW+pN2OyIo3CpIvPk9Aeu+gykJse2PixF7vRbowkyAnr2+RK3offD9rirG3axL6kI+j+bzDuWXeZXPmRZCjtKSk+KCNv4hx1W7p/pLBZBtzQgebrwKMsftzaJKcjIK8fDML23TVB1GbcenIi/uDfoMhz30RJpT+TfZTIZ78Y+Ab5g0CIOzChout/+R/nvvpH175iAXVPCbqxZk1KAA/YJUeShFB3lT4aM33eHk3m+fVAP5yE/dS/9Hj9f9GHfWotmngq1QVzPCv3KVoXsfbsBc9fdGKvP3jYMGUdf8otWsd3df6cNUVyPwS+0+hzwRqPd1RsJObbzRXHWNWbCUoea8bfMSpGKD3L7Ga3cIpzkesA/aUv44MWXc19W4tNXqiahQAwb+5db1VMjBba0QgMF7nZGuTPysDNoEV8vKOJ9GUf0LQEe+e8aqUBBqVXt86qFhZImmdPydC//4ojRHmmaD4ZfYy9mqXHqCzPivb3bzsW8Z5cJGjcXrt8BkA6rrBdH/8+//JHw8xlcPcoLG3GaOnfXiHJtpkb1ZEjslYE3k5rxa2m+ty6FaefTaU+MGMU8WL+qV7AoDr8IAzKDHgd7FRWPlwC3wnFFPF+suESJYm1h5kTPzipF14MUXm8ifjC8g3ec4F/ovyA00+Hi8Cki5cgslH9ld1AUWhuY1MpwGt2oJLABEr+EBsaiDfI+tNLALVs3nUADuuFUBv+iNnxQj4/ZImt8kcR2aNwH3/+Y3kmYQ+Eei3FBNv+A3QI5g1MkzKJB8ipOmfb4Pwdo70PQAAA==',
  amora: 'UklGRhIEAABXRUJQVlA4IAYEAACQEwCdASpAACUAPj0ai0QiIaEUDVTkIAPEsQBXn8AebChfF27t2n+hX5afs6V33i+5JfVnRfm1Hvn5YfkzpiuA4uQ8F79V4p3knI+f8p9wHyhZ5npP2C/5P/Wv9alTYmQRlXRglXoJtiTBNvx9WTVtCsChNAFveaCzGJOTQWelrnmLOFSe8Kn0JPQ5YTxr4W0TzDGic9A4hsUIZOIhGnWGVfzMFgAA/v/AmuJNgdk/j837/ZbjteLNCam/tueNyuPKC6oA2+RaFiPc5cO7ShX7f+GaFUB84PTD/bzcTF1hunkEctpFTxseI3OJofNsIQOoxJeghWXf8aFmRPPZSJF2+C3mOKEK44yfDnWv+69rr4EdPCd9Dmm6V6G80Tv1uaItqfUJI9xjSKfcYy6LUcI5jOh+zX5HIeMU88ACdLCg+h0UWse+48Xhensf7oBF+ztxQ/7/gWqS/2+TCzXEDFRE/gW8e7LgevOJRTVyzia0hoLW5BfOFcsdnikcl/x6VJFw4k8XQigAZ3isc51a365GXtQ7M0WF4//gnndH/oBOb5Gvlz37jb5/NHfUQ1pFBTqYpkPW/7ytziH6Rq4AAR/owVk9WS4RIivzJiV7ZdCJgy5pMJT1fZwQZoEU5ZsXysjGDeWoVlCtUakEK4yeqlh5wkHtQdGyxE3dM0YfFpYIiqEM/SGINPWbvXQpq3WEfpdjT2F21eCs1uZ4dfjYHzA+YtT/5NaJRB9N2NRIcf1HLse6RQh+BEKF+QiJ0nCitpD8SZ9o7IyH3qnDy+8JH25JORNkdGCUHxVDJhI0Hp9wi3oWBXYy21BvmUmlphnCqqP0xQ8IhX7c+za5j4RoI0QeEyuf3nshKx0JS5TpUGGdb0uLyvuhOb0zfBs6xE2fNG//TZn1/zPXJ9QM8j0w+md+F6f/DmY4MB3SMG8LWEJ5TbixIKK4zPqKDz3i4hywDBL7IUNiOeJhvutglTLwR6TxhOR/QgDchJB9Ao1U8FqNKf1U/yj3TsbpifXl4EuwPvzl27wFIY5fSq9FSKvlkI86hptZ38LPCUk1UL8BvGPT/l5YPm692ng/+RIBpt5VOjGi8U6RHkO+WY3RpgDJAaBb8NoyX6F5R3xhQYbmN+zUV0dYIzqfr4MvPRRx8wr7ecqmouibU3LSES2sq9dOn4E7L+XYVGaVWkdcqLBmnlx629PmKr/3XT2A4s/lemDyR+LQ7bJIfLzti1gzgYfnLqYOwEokg9PFsR4m51ve6W6QOamrf3+67YqRrv75t8jc7d/ZPCuJR32v/xi/Vv3yl9G2lhNkh04ZjFizjsJzb78BUm89jyFtPXnRFn39mf/zms0NF0rcxbkWqeDJ8/Z3bBdC7hZj84AA',
};
const perto = new Set();
async function mostra(el) {
  const cor = el.dataset.fixa || B.CORES[B.ativo].id, src = `img/${el.dataset.foto}-${cor}.webp`;
  if (el.dataset.quer === src) return; el.dataset.quer = src;
  let i = [...el.children].find(x => x.dataset.s === src);
  if (!i && el.dataset.foto === 'vestida' && !el.querySelector('.on')) { const p = new Image(); p.alt = ''; p.className = 'previa on'; p.src = 'data:image/webp;base64,' + PREVIA[cor]; el.prepend(p); }
  if (!i) { i = new Image(); i.alt = ''; i.dataset.s = src; i.src = src; el.append(i); }
  try { await i.decode(); } catch { return; }
  if (el.dataset.quer !== src) return;
  [...el.children].forEach(x => x.classList.toggle('on', x === i || x.classList.contains('previa')));
}
const olho = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { perto.add(e.target); mostra(e.target); } else perto.delete(e.target); }), { rootMargin: '200% 0px' });
$$('.foto').forEach(f => { if (RACIO[f.dataset.foto]) f.style.setProperty('--r', RACIO[f.dataset.foto]); olho.observe(f); });

// ---------- medidas ----------
const alt = $('#alt'), certo = h => h < 160 ? 'XS' : h < 168 ? 'S' : h < 178 ? 'M' : h < 187 ? 'L' : 'XL';
function medidas() {
  const [l, c, m] = MEDIDAS[B.tam], z = .92 + TAM.indexOf(B.tam) * .04, rec = certo(+alt.value);
  $('#desenho').style.setProperty('--ez', z);
  $('#mL').textContent = l + ' cm'; $('#mC').textContent = c + ' cm'; $('#tL').textContent = l + ' cm'; $('#tC').textContent = c + ' cm'; $('#tM').textContent = m + ' cm';
  $('#altv').textContent = alt.value + ' cm';
  const d = TAM.indexOf(B.tam) - TAM.indexOf(rec);
  $('#conselho').textContent = d === 0 ? `Para ti, o ${rec}. Cabe uma camisola grossa por baixo.` : d > 0 ? `Para ti seria o ${rec}. O ${B.tam} fica mais comprido e largo.` : `Para ti seria o ${rec}. O ${B.tam} fica justo, sem espaço para camisola.`;
  escolha();
}
alt.addEventListener('input', () => { B.porTam(certo(+alt.value)); });
document.addEventListener('tamanho', medidas);

// ---------- cor ----------
function escolha() { $('#escolha').textContent = `${B.CORES[B.ativo].nome}, ${B.tam} · ${euro(PRECO)}`; }
document.addEventListener('cor', () => { perto.forEach(mostra); escolha(); $$('#quatro button').forEach((b, k) => b.setAttribute('aria-pressed', k === B.ativo)); });

// ---------- saco ----------
let saco = [];
try { saco = JSON.parse(localStorage.getItem('borralho-saco')) || []; } catch { }
const gaveta = $('#gaveta');
function pintaSaco() {
  const n = saco.reduce((a, x) => a + x.q, 0);
  $('#saco b').textContent = n; $('#ver b').textContent = n; $('#total').textContent = euro(n * PRECO); $('#pedir').hidden = !n; $('.total').hidden = !n;
  $('#linhas').innerHTML = saco.length ? saco.map((x, i) => { const c = B.CORES[x.k]; return `<li><img src="img/frente-${c.id}.webp" alt="" style="background:${SALAS[c.id][1]}"><div>Casaco Borralho<small>${c.nome}, tamanho ${x.t}</small><div class="qt"><button type="button" data-i="${i}" data-d="-1" aria-label="Tirar um">−</button><output>${x.q}</output><button type="button" data-i="${i}" data-d="1" aria-label="Juntar um">+</button></div></div><b>${euro(x.q * PRECO)}</b></li>`; }).join('') : '<li class="vazio">Ainda está vazio. Escolhe uma cor e um tamanho.</li>';
  try { localStorage.setItem('borralho-saco', JSON.stringify(saco)); } catch { }
}
function juntar() {
  const x = saco.find(x => x.k === B.ativo && x.t === B.tam); x ? x.q++ : saco.push({ k: B.ativo, t: B.tam, q: 1 });
  B.ir(B.ativo); B.rato(5); $('#aviso').textContent = ''; pintaSaco(); abrir();
}
const abrir = () => { if (!gaveta.open) { gaveta.showModal(); lenis?.stop(); } };
gaveta.addEventListener('close', () => lenis?.start());
['#juntar', '#juntar2'].forEach(s => $(s).addEventListener('click', juntar));
['#saco', '#ver'].forEach(s => $(s).addEventListener('click', abrir));
$('#fechar').addEventListener('click', () => gaveta.close());
gaveta.addEventListener('click', e => { if (e.target === gaveta) gaveta.close(); });
$('#linhas').addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (!b) return; const x = saco[b.dataset.i]; x.q += +b.dataset.d; if (x.q < 1) saco.splice(b.dataset.i, 1); pintaSaco(); });
$('#pedir').addEventListener('click', () => {
  const t = 'Olá! Quero encomendar:\n' + saco.map(x => `${x.q} × Casaco Borralho, ${B.CORES[x.k].nome}, ${x.t}`).join('\n') + `\nTotal: ${$('#total').textContent}`;
  if (LOJA) location.href = `https://wa.me/${LOJA.replace(/\D/g, '')}?text=${encodeURIComponent(t)}`;
  else $('#aviso').textContent = 'Loja de demonstração: aqui o pedido seguia por WhatsApp para a loja.';
});

// ---------- movimento ao rolar ----------
const lenis = !calmo && !window.PARADO && matchMedia('(pointer:fine)').matches && window.Lenis ? new Lenis({ lerp: .12 }) : null;
const serra = $('#serra'), foto = serra.querySelector('.foto'), palco = $('#palco'), gola = $('.gola .foto'), punho = $('.manga .foto');
let yA = scrollY, ang = 0, va = 0;
function passo(dt) {
  const y = scrollY, H = innerHeight;
  $('#barra').classList.toggle('on', y > serra.offsetTop + H * .4);
  if (calmo) return;
  const rel = el => { const r = el.getBoundingClientRect(); return (r.top + r.height / 2 - H / 2) / H; };
  const s = clamp((y - serra.offsetTop + H) / (serra.offsetHeight + H)); foto.style.setProperty('--py', `${(-6 + s * 9).toFixed(2)}%`);
  const g = rel(gola.parentNode); if (Math.abs(g) < 1.2) gola.style.transform = `translateY(${(Math.max(0, g) * 34).toFixed(2)}%)`;
  // a manga está pendurada: balança com a velocidade do rolar
  const vel = clamp((y - yA) / Math.max(dt, .008) / H, -3, 3); yA = y; const d = Math.min(dt, .033);
  va += (-ang * 38 - va * 3.4 + vel * 46) * d; ang += va * d;
  if (Math.abs(rel(punho.parentNode)) < 1.5) punho.style.transform = `rotate(${clamp(ang, -14, 14).toFixed(2)}deg)`;
}
window.__passo = passo;
let ant = performance.now();
if (!window.PARADO) requestAnimationFrame(function ciclo(ms) { lenis?.raf(ms); passo(Math.min(.05, (ms - ant) / 1000)); ant = ms; requestAnimationFrame(ciclo); });

// ---------- arranque: mantém a escolha quando a página é atualizada ----------
const quente = window.claude?.hot;
quente?.snapshot?.(() => ({ k: B.ativo, t: B.tam, a: alt.value }));
const iniciar = d => { if (d?.a) alt.value = d.a; pintaSaco(); B.comecar(d?.k | 0); if (d?.t) B.porTam(d.t); else medidas(); };
quente?.ready ? quente.ready(iniciar) : iniciar(quente?.data);
