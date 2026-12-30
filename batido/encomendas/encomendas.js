// Encomendas por WhatsApp: saco, hora de levantar e mensagem pronta. Sem servidor e sem dependências.
// Modo de usar em LEIA-ME.md. Vive num shadow DOM, por isso não mexe no estilo do site, nem o site no dele.

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const euro = c => (c / 100).toLocaleString('pt-PT', { style: 'currency', currency: 'EUR' });
const cent = n => Math.round(n * 100);
const limpa = (s, max) => String(s ?? '').replace(/[*_~`]/g, '').replace(/\s+/g, ' ').trim().slice(0, max);
const doisD = n => String(n).padStart(2, '0');
const minutos = h => { const [a, b] = h.split(':').map(Number); return a * 60 + b };

/** Número só com algarismos e indicativo, ou '' se não servir. Nove algarismos são tratados como número português. */
export function numero(n) {
  let d = String(n ?? '').replace(/\D/g, '').replace(/^00/, '');
  if (d.length === 9) d = '351' + d;
  return d.length >= 10 && d.length <= 15 ? d : '';
}
export const ligacao = (n, texto) => `https://wa.me/${numero(n)}?text=${encodeURIComponent(texto)}`;

/** Horas livres, na hora da loja. Devolve { ja, horas: [{ chave, dia, hora }] }; `ja` existe só com a loja aberta. */
export function horasLivres(neg, agora = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: neg.fuso, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(agora).map(x => [x.type, x.value]));
  const hoje = Date.UTC(p.year, p.month - 1, p.day), m = +p.hour * 60 + +p.minute, pronto = m + neg.preparo, passo = neg.intervalo;
  const dia = d => new Date(hoje + d * 864e5), iso = d => dia(d).toISOString().slice(0, 10);
  const marca = t => {
    const d = Math.floor(t / 1440), r = t - d * 1440;
    return { chave: `${iso(d)} ${doisD(Math.floor(r / 60))}:${doisD(r % 60)}`, hora: `${doisD(Math.floor(r / 60))}:${doisD(r % 60)}`,
      dia: d === 0 ? 'hoje' : d === 1 ? 'amanhã' : dia(d).toLocaleDateString('pt-PT', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }) };
  };
  let ja = null; const horas = [];
  // começa em ontem, por causa das lojas que fecham depois da meia-noite
  for (let d = -1; d <= neg.diasAFrente; d++) {
    if (neg.fechado.includes(iso(d))) continue;
    for (const [a, b] of neg.horario[dia(d).getUTCDay()] || []) {
      const ini = d * 1440 + minutos(a), fim = d * 1440 + minutos(b);
      if (m >= ini && pronto <= fim) ja = marca(Math.min(fim, Math.ceil(pronto / 5) * 5));
      for (let t = Math.ceil(Math.max(ini + neg.preparo, pronto) / passo) * passo; t <= fim; t += passo) horas.push(marca(t));
    }
  }
  return { ja, horas };
}

/** Texto que chega à loja. */
export function mensagem(p) {
  const q = p.quando.ja ? `o mais cedo possível (cerca das ${p.quando.hora})` : `${p.quando.dia}, às ${p.quando.hora}`;
  return [`Olá! Quero fazer esta encomenda.`, '', `*Pedido ${p.ref}*`,
    ...p.linhas.map(l => `${l.q} × ${l.nome}${l.detalhe ? ` (${l.detalhe})` : ''}: ${euro(l.total)}`),
    ...(p.taxa ? [`Entrega: ${euro(p.taxa)}`] : []), `*Total: ${euro(p.total)}*`, '',
    `*${p.morada ? 'Entregar' : 'Levantar'}:* ${q}`, ...(p.morada ? [`*Morada:* ${p.morada}`] : []), `*Nome:* ${p.nome}`, ...(p.nota ? [`*Nota:* ${p.nota}`] : [])].join('\n').replace(/\u00a0/g, ' ');
}

const ic = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const X = ic('M6 6l12 12M18 6 6 18'), VOLTA = ic('m14 6-6 6 6 6'), LIXO = ic('M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12');

const CSS = `
:host{--f:var(--enc-fundo,#fff);--t:var(--enc-texto,#1d1a1b);--a:var(--enc-forte,#1d1a1b);--at:var(--enc-forte-texto,#fff);--r:var(--enc-raio,30px);--fino:color-mix(in srgb,var(--t) 9%,#0000);--sai:cubic-bezier(.2,.8,.2,1);font-size:17px;line-height:1.45;color:var(--t)}
*{box-sizing:border-box;margin:0;padding:0}ul{list-style:none}[hidden]{display:none!important}
button,input,select,textarea{font:inherit;color:inherit}button{border:0;background:none;cursor:pointer}
svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;display:block}
:focus-visible{outline:3px solid var(--a);outline-offset:3px}h2:focus{outline:0}
dialog{position:fixed;inset:12px 12px 12px auto;width:min(460px,calc(100vw - 24px));height:auto;max-width:none;max-height:none;border:0;border-radius:var(--r);background:var(--f);color:var(--t);overflow:hidden}
dialog[open]{display:flex;flex-direction:column;animation:lado .5s var(--sai)}@keyframes lado{from{transform:translateX(110%)}}
dialog::backdrop{background:#000a;animation:luz .3s}@keyframes luz{from{opacity:0}}
header{display:flex;align-items:center;gap:12px;padding:22px 24px 12px}
h2{flex:1;font-family:var(--enc-titulo-letra,inherit);font-weight:var(--enc-titulo-peso,700);font-size:30px;line-height:1.08;color:var(--a);text-wrap:balance}
.bola{flex:none;width:46px;height:46px;border-radius:50%;display:grid;place-items:center;background:var(--fino)}
.corpo{flex:1;overflow:auto;overscroll-behavior:contain;padding:4px 24px 20px}
footer{padding:16px 24px max(22px,env(safe-area-inset-bottom));border-top:1px solid var(--fino)}
.total{display:flex;justify-content:space-between;align-items:baseline;font-size:21px;margin-bottom:14px}.total b,.preco{font-variant-numeric:tabular-nums;white-space:nowrap}
.cheio,.vago{display:flex;width:100%;align-items:center;justify-content:center;min-height:56px;padding:8px 22px;border-radius:40px;font-weight:700;font-size:18px;text-align:center;text-decoration:none;transition:transform .3s var(--sai)}
.cheio{background:var(--a);color:var(--at)}.vago{border:1.5px solid color-mix(in srgb,var(--t) 28%,#0000);color:var(--t);margin-top:10px}.cheio:active,.vago:active{transform:scale(.98)}
.linha{display:grid;grid-template-columns:62px minmax(0,1fr) auto;gap:2px 14px;padding:14px 0;border-bottom:1px solid var(--fino)}
.foto{grid-row:1/3;width:62px;height:76px;border-radius:15px;overflow:hidden;position:relative;background:var(--fino)}.foto img{position:absolute;height:118%;left:50%;top:-2%;translate:-50%}
.linha small{display:block;font-size:15px}.alerg{opacity:.78}
.conta{grid-column:2/4;display:flex;align-items:center;margin-left:-13px}.conta button{width:44px;height:44px;border-radius:50%;display:grid;place-items:center;font-size:23px;line-height:1}.conta button:hover{background:var(--fino)}.conta output{min-width:26px;text-align:center;font-weight:700}
.vazio{padding:22px 0}.vazio p{margin-bottom:18px}
.campo{display:block;margin-top:18px}.campo>span,legend{display:block;font-weight:700;margin-bottom:7px}
.campo input,.campo select,.campo textarea{width:100%;min-height:52px;padding:12px 16px;border-radius:16px;border:1.5px solid color-mix(in srgb,var(--t) 45%,#0000);background:#fff;color:#1d1a1b;font-size:17px}.campo textarea{resize:vertical;min-height:78px}
.campo [aria-invalid=true]{border-color:#b3141f}.erro{display:block;font-style:normal;color:#a5101b;font-size:15px;font-weight:600;margin-top:6px}.erro:empty{display:none}
.modo{border:0;display:flex;gap:9px;margin-top:8px}.modo label{flex:1;cursor:pointer;position:relative}.modo input{position:absolute;opacity:0;inset:0}.modo span{display:grid;place-items:center;min-height:50px;border-radius:30px;border:1.5px solid color-mix(in srgb,var(--t) 28%,#0000);font-weight:700}.modo input:checked+span{background:var(--a);color:var(--at);border-color:var(--a)}.modo input:focus-visible+span{outline:3px solid var(--a);outline-offset:3px}
.info{margin-top:16px;padding:14px 16px;border-radius:16px;background:var(--fino);font-size:16px}
.papel{white-space:pre-wrap;overflow-wrap:anywhere;margin-top:18px;padding:16px 18px;border-radius:18px;background:var(--fino);font-size:16px;user-select:text}
.dito{min-height:24px;margin-top:10px;font-size:15px;text-align:center}
.liga{display:block;padding:12px;text-align:center;color:inherit}
.aviso,.barra{position:fixed;z-index:60;left:50%;translate:-50%;bottom:max(16px,env(safe-area-inset-bottom));display:flex;align-items:center;gap:14px;border-radius:40px;background:var(--a);color:var(--at);box-shadow:0 12px 34px #0005;animation:sobe .45s var(--sai)}@keyframes sobe{from{transform:translateY(90px)}}
.aviso{z-index:61;padding:7px 7px 7px 22px;width:max-content;max-width:calc(100vw - 24px);font-weight:600}.aviso button{flex:none;min-height:44px;padding:0 18px;border-radius:30px;background:var(--at);color:var(--a);font-weight:700}
.barra{width:calc(100vw - 28px);max-width:460px;min-height:58px;padding:0 24px;justify-content:space-between;font-weight:700;font-size:18px}.barra:has(span:only-child){justify-content:center}
@media (min-width:761px){.barra{display:none}}
@media (max-width:760px){.aviso{bottom:auto;top:max(84px,env(safe-area-inset-top));animation-name:desce}@keyframes desce{from{transform:translateY(-40px);opacity:0}}}
@media (max-width:560px){dialog{inset:auto 0 0;width:100%;height:min(94dvh,860px);border-radius:var(--r) var(--r) 0 0}dialog[open]{animation-name:baixo}@keyframes baixo{from{transform:translateY(100%)}}header{padding:18px 20px 10px}.corpo{padding-inline:20px}footer{padding:14px 20px max(18px,env(safe-area-inset-bottom))}h2{font-size:clamp(22px,7vw,27px)}}
@media (max-height:480px){header{padding-block:10px 4px}footer{padding-block:8px}.total{margin-bottom:6px;font-size:18px}.cheio{min-height:46px}}
@media (prefers-reduced-motion:reduce){*,dialog[open],dialog::backdrop{animation:none!important;transition:none!important}}`;

export class Encomendas {
  /**
   * negocio: dados da loja (negocio.js)
   * produto(id): devolve { nome, detalhe, preco, imagem, fundo, alergenios } ou null se já não existir
   * alvo: secção onde se escolhe o produto; aoMudar(n, total): para o contador do site; aoEnviar(pedido): opcional, para estatísticas
   */
  constructor({ negocio, produto, alvo = '', semBarra = '', aoMudar = () => { }, aoEnviar = () => { }, chave = 'encomendas', agora = () => new Date() }) {
    Object.assign(this, { neg: negocio, produto, alvo, aoMudar, aoEnviar, chave, agora });
    this.num = numero(negocio.whatsapp);
    if (negocio.whatsapp && !this.num) console.error('Encomendas: o número de WhatsApp não é válido. Usa o formato +351 912 345 678.');
    this.host = document.createElement('div'); this.raiz = this.host.attachShadow({ mode: 'open' });
    this.raiz.innerHTML = `<style>${CSS}</style><button class="barra" hidden></button><div role="status"><div class="aviso" hidden><span></span><button>Ver saco</button></div></div>
<dialog aria-labelledby="t"><header><button class="bola volta" aria-label="Voltar ao saco">${VOLTA}</button><h2 id="t" tabindex="-1"></h2><button class="bola fecha" aria-label="Fechar">${X}</button></header>
<div class="corpo"><section class="v1"></section>
<section class="v2"><fieldset class="modo"><label><input type="radio" name="modo" value="levantar" checked><span>Levantar</span></label><label><input type="radio" name="modo" value="entrega"><span>Entrega</span></label></fieldset>
<label class="campo"><span>O teu nome</span><input id="nome" autocomplete="given-name" maxlength="40" enterkeyhint="done" aria-describedby="eNome"><i class="erro" id="eNome" role="alert"></i></label>
<label class="campo cMorada"><span>Morada de entrega</span><input id="morada" autocomplete="street-address" maxlength="140" aria-describedby="eMorada"><i class="erro" id="eMorada" role="alert"></i></label>
<label class="campo"><span class="rHora"></span><select id="hora" aria-describedby="eHora"></select><i class="erro" id="eHora" role="alert"></i></label>
<label class="campo"><span>Nota ou alergia (opcional)</span><textarea id="nota" maxlength="200" rows="2"></textarea></label><p class="info" id="info"></p></section>
<section class="v3"></section></div><footer></footer></dialog>`;
    document.body.append(this.host);
    const $ = this.$ = s => this.raiz.querySelector(s); this.d = $('dialog');
    $('.fecha').onclick = () => this.fecha(); $('.volta').onclick = () => this.passo(1);
    this.d.addEventListener('click', e => { if (e.target === this.d) this.fecha() });
    this.d.addEventListener('close', () => this.poeBarra());
    $('.aviso button').onclick = () => this.abre();
    $('.barra').onclick = () => this.n ? this.abre() : document.querySelector(this.alvo)?.scrollIntoView();
    $('.v1').onclick = e => this.toque(e); $('footer').onclick = e => this.pe(e);
    $('.v2').addEventListener('input', e => { const er = this.$('#e' + e.target.id[0]?.toUpperCase() + e.target.id.slice(1)); if (er) { er.textContent = ''; e.target.removeAttribute('aria-invalid') } if (e.target.name === 'modo') this.pinta2() });
    $('.v2').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.tagName === 'INPUT') { e.preventDefault(); $('footer .cheio')?.click() } });
    this.carrega(); addEventListener('storage', e => { if (e.key === this.chave) { this.carrega(); this.d.open && this.vista === 1 ? this.passo(1, false) : this.avisa() } });
    // Barra de compra no telemóvel: aparece depois do primeiro ecrã e esconde-se onde já se está a escolher.
    this.noAlvo = false; const al = alvo && document.querySelector(alvo);
    if (al) new IntersectionObserver(([e]) => { this.noAlvo = e.isIntersecting; this.poeBarra() }, { rootMargin: '-15% 0px -15%' }).observe(al);
    let longe = null; const rola = () => { const f = semBarra && document.querySelector(semBarra), l = scrollY > (f ? f.offsetTop + f.offsetHeight - innerHeight * .4 : innerHeight * .6); if (l !== longe) { longe = this.longe = l; this.poeBarra() } }; addEventListener('scroll', rola, { passive: true }); rola();
    this.avisa();
  }

  /* ---------- Saco ---------- */
  carrega() {
    let g = {}; try { g = JSON.parse(localStorage.getItem(this.chave)) || {} } catch { }
    this.g = { linhas: Array.isArray(g.linhas) ? g.linhas.filter(l => Array.isArray(l) && l[1] > 0) : [], nome: g.nome || '', ultimo: g.ultimo || null, espera: g.espera || null };
    // um pedido por confirmar deixa de fazer sentido ao fim de 3 horas
    if (this.g.espera && Date.now() - this.g.espera.em > 108e5) this.g.espera = null;
  }
  guarda() { try { localStorage.setItem(this.chave, JSON.stringify(this.g)) } catch { } this.avisa() }
  avisa() { this.aoMudar(this.n, this.soma / 100); this.poeBarra() }
  // Guarda-se só o código e a quantidade: nome e preço vêm sempre do site, por isso nunca ficam desatualizados.
  get linhas() { return this.g.linhas.flatMap(([id, q]) => { const p = this.produto(id); return p ? [{ ...p, id, q, total: cent(p.preco) * q }] : [] }) }
  get n() { return this.linhas.reduce((a, l) => a + l.q, 0) }
  get soma() { return this.linhas.reduce((a, l) => a + l.total, 0) }
  get aberto() { return this.d.open }
  muda(id, q) {
    q = Math.min(20, q); const i = this.g.linhas.findIndex(l => l[0] === id);
    if (q <= 0) { if (i >= 0) this.g.linhas.splice(i, 1) } else if (i >= 0) this.g.linhas[i][1] = q; else this.g.linhas.push([id, q]);
    this.g.espera = null; this.guarda();
  }
  /** Junta ao saco. abrir: true abre logo o saco; false mostra só um aviso. */
  junta(id, q = 1, { abrir = false } = {}) {
    const p = this.produto(id); if (!p) return; this.muda(id, (this.g.linhas.find(l => l[0] === id)?.[1] || 0) + q);
    if (abrir) return this.abre();
    const a = this.$('.aviso'); a.hidden = true; void a.offsetWidth; a.firstElementChild.textContent = `${p.nome} no saco`; a.hidden = false; this.poeBarra();
    clearTimeout(this.tA); this.tA = setTimeout(() => { a.hidden = true; this.poeBarra() }, 5000);
  }
  poeBarra() {
    const b = this.$('.barra'), n = this.n; b.hidden = !this.longe || this.noAlvo || this.d.open || !this.$('.aviso').hidden || (!n && !this.alvo);
    b.innerHTML = n ? `<span>Ver saco (${n})</span><span class="preco">${euro(this.soma)}</span>` : '<span>Encomendar</span>';
  }

  /* ---------- Passos ---------- */
  abre() { this.$('.aviso').hidden = true; if (!this.d.open) this.d.showModal(); this.passo(this.g.espera && this.n ? 3 : 1); this.poeBarra() }
  fecha() { this.d.close() }
  passo(v, foco = true) {
    this.vista = v; [1, 2, 3].forEach(i => this.$('.v' + i).hidden = i !== v); this.$('.volta').hidden = v !== 2; this['pinta' + v]();
    if (foco) { this.$('.corpo').scrollTop = 0; this.$('h2').focus({ preventScroll: true }) }
  }
  pinta1() {
    const L = this.linhas, u = this.g.ultimo?.filter(([id]) => this.produto(id)); this.$('h2').textContent = 'O teu saco';
    this.$('.v1').innerHTML = L.length ? `<ul>${L.map(l => `<li class="linha"><div class="foto" style="background:${esc(l.fundo || '')}">${l.imagem ? `<img src="${esc(l.imagem)}" alt="">` : ''}</div><div><b>${esc(l.nome)}</b><small>${esc(l.detalhe)}</small>${l.alergenios ? `<small class="alerg">Contém ${esc(l.alergenios)}</small>` : ''}</div><b class="preco">${euro(l.total)}</b>
<div class="conta"><button data-id="${esc(l.id)}" data-q="${l.q - 1}" aria-label="${l.q === 1 ? 'Retirar' : 'Menos um'}: ${esc(l.nome)}">${l.q === 1 ? LIXO : '−'}</button><output>${l.q}</output><button data-id="${esc(l.id)}" data-q="${l.q + 1}" aria-label="Mais um: ${esc(l.nome)}" ${l.q >= 20 ? 'disabled' : ''}>+</button></div></li>`).join('')}</ul>`
      : `<div class="vazio"><p>Ainda não escolheste nada.</p>${u?.length ? `<button class="vago" data-repete>Repetir o último pedido</button><p class="info">${u.map(([id, q]) => { const p = this.produto(id); return `${q} × ${esc(p.nome)}${p.detalhe ? `, ${esc(p.detalhe)}` : ''}` }).join('<br>')}</p>` : ''}</div>`;
    this.$('footer').innerHTML = L.length ? `<div class="total"><span>Total</span><b>${euro(this.soma)}</b></div><button class="cheio" data-vai="2">Continuar</button>` : `<button class="cheio" data-escolher>Escolher agora</button>`;
  }
  toque(e) {
    const b = e.target.closest('button'); if (!b) return;
    if ('repete' in b.dataset) { this.g.linhas = this.g.ultimo.map(l => [...l]); this.guarda(); return this.passo(1) }
    const { id, q } = b.dataset, i = b.nextElementSibling ? 0 : 1; this.muda(id, +q); this.passo(1, false);
    // o foco do teclado fica no mesmo botão depois de a lista mudar
    const novo = [...this.raiz.querySelectorAll('.conta button')].filter(x => x.dataset.id === id)[i]; (novo && !novo.disabled ? novo : this.$('h2')).focus({ preventScroll: true });
  }
  get entrega() { return !!this.neg.entrega && this.$('[name=modo]:checked').value === 'entrega' }
  get taxa() { return this.entrega ? cent(this.neg.entrega.taxa) : 0 }
  pinta2() {
    const N = this.neg, ent = this.entrega, { ja, horas } = this.h = horasLivres(N, this.agora()), s = this.$('#hora'), antes = s.value;
    this.$('h2').textContent = ent ? 'Para quando e para onde?' : 'Quando vens buscar?'; this.$('.modo').hidden = !N.entrega; this.$('.cMorada').hidden = !ent; this.$('.rHora').textContent = ent ? 'Hora de entrega' : 'Hora de levantar';
    if (!this.$('#nome').value) this.$('#nome').value = this.g.nome;
    const dias = [...new Set(horas.map(h => h.dia))];
    s.innerHTML = (ja ? `<option value="ja">O mais cedo possível, ${ja.hora}</option>` : '') + dias.map(d => `<optgroup label="${d[0].toUpperCase() + d.slice(1)}">${horas.filter(h => h.dia === d).map(h => `<option value="${h.chave}">${d[0].toUpperCase() + d.slice(1)}, ${h.hora}</option>`).join('')}</optgroup>`).join('');
    if ([...s.options].some(o => o.value === antes)) s.value = antes;
    const ha = s.options.length > 0, falta = ent ? cent(N.entrega.minimo || 0) - this.soma : 0; s.disabled = !ha;
    this.$('#info').innerHTML = [!ha ? 'De momento não há horas livres para encomendar.' : !ja ? `A loja está fechada agora. O teu pedido fica marcado para ${horas[0].dia === 'hoje' || horas[0].dia === 'amanhã' ? '' : 'a próxima abertura, '}${esc(horas[0].dia)}.` : '', ent ? `Entregamos em: ${esc(N.entrega.zona)}.` : `Levantas em: ${esc(N.morada)}.`, esc(ent ? N.pagamentoEntrega : N.pagamento)].filter(Boolean).join('<br>');
    this.$('footer').innerHTML = `<div class="total"><span>Total${this.taxa ? ` com entrega (${euro(this.taxa)})` : ''}</span><b>${euro(this.soma + this.taxa)}</b></div>` + (!ha ? '' : falta > 0 ? `<p class="info">Faltam ${euro(falta)} para o mínimo de entrega.</p>` : `<a class="cheio" href="#" target="_blank" rel="noopener" data-envia>${this.num ? 'Continuar no WhatsApp' : 'Ver o pedido pronto'}</a>`);
  }
  falha(id, texto) { const c = this.$('#' + id); this.$('#e' + id[0].toUpperCase() + id.slice(1)).textContent = texto; c.setAttribute('aria-invalid', 'true'); c.focus() }
  /** Confere os campos. Devolve o pedido, ou null se faltar alguma coisa. */
  prepara() {
    const nome = limpa(this.$('#nome').value, 40), morada = this.entrega ? limpa(this.$('#morada').value, 140) : '', q = this.$('#hora').value;
    if (!nome) return this.falha('nome', 'Escreve o teu nome, para a loja saber de quem é o pedido.'), null;
    if (this.entrega && !morada) return this.falha('morada', 'Escreve a morada de entrega.'), null;
    const { ja, horas } = horasLivres(this.neg, this.agora()), quando = q === 'ja' ? ja && { ...ja, ja: true } : horas.find(h => h.chave === q);
    if (!quando) { this.pinta2(); return this.falha('hora', 'Essa hora já passou. Escolhe outra.'), null }
    const abc = 'ACDEFHJKMNPRTUVWXY34679', ref = [...crypto.getRandomValues(new Uint8Array(4))].map(x => abc[x % abc.length]).join('');
    const p = { ref, nome, morada, quando, nota: limpa(this.$('#nota').value, 200), linhas: this.linhas.map(({ id, nome, detalhe, q, total }) => ({ id, nome, detalhe, q, total })), taxa: this.taxa, total: this.soma + this.taxa };
    p.texto = mensagem(p); return p;
  }
  pe(e) {
    const b = e.target.closest('button,a'); if (!b) return; const D = b.dataset;
    if (D.vai) return this.passo(+D.vai);
    if ('escolher' in D) { this.fecha(); return document.querySelector(this.alvo)?.scrollIntoView() }
    if ('envia' in D) {
      const p = this.prepara(); if (!p) return e.preventDefault();
      // A ligação abre no próprio toque: assim o telemóvel não a bloqueia como janela indesejada.
      if (this.num) b.href = ligacao(this.num, p.texto); else e.preventDefault();
      this.g.nome = p.nome; this.g.espera = { ref: p.ref, texto: p.texto, nome: p.nome, em: Date.now() }; this.guarda(); this.aoEnviar(p);
      return void setTimeout(() => this.passo(3));
    }
    if ('copia' in D) return this.copia();
    if ('feito' in D) {
      const nome = this.g.espera?.nome || ''; this.g.ultimo = this.g.linhas; this.g.linhas = []; this.g.espera = null; this.guarda(); this.$('#nota').value = '';
      this.$('h2').textContent = `Obrigado, ${nome.split(' ')[0]}.`; this.$('.v3').innerHTML = `<p>A loja responde na conversa do WhatsApp. O pedido fica certo quando ela confirmar.</p>`;
      this.$('footer').innerHTML = `<button class="cheio" data-sai>Voltar ao site</button>`; return this.$('h2').focus();
    }
    if ('sai' in D) this.fecha();
  }
  pinta3() {
    const w = this.g.espera, tel = this.neg.telefone;
    this.$('h2').textContent = this.num ? 'Falta carregar em enviar' : 'O pedido está pronto';
    this.$('.v3').innerHTML = `<p>${this.num ? 'O pedido já está escrito no WhatsApp. A loja só o recebe depois de carregares em enviar.' : 'Isto é uma demonstração: nada foi enviado. Com o número da loja, esta mensagem abre no WhatsApp.'}</p><div class="papel">${esc(w.texto).replace(/\*(.+?)\*/g, '<b>$1</b>')}</div>
${tel ? `<a class="liga" href="tel:${esc(tel.replace(/[^\d+]/g, ''))}">Ligar para a loja: ${esc(tel)}</a>` : ''}<p class="dito" role="status"></p>`;
    this.$('footer').innerHTML = (this.num ? `<button class="cheio" data-feito>Já enviei</button><a class="vago" href="${esc(ligacao(this.num, w.texto))}" target="_blank" rel="noopener">Abrir o WhatsApp outra vez</a>` : '<button class="cheio" data-sai>Voltar ao site</button>') + `<button class="vago" data-copia>Copiar o pedido</button><button class="vago" data-vai="1">Mudar o pedido</button>`;
  }
  async copia() {
    let ok = true; try { await navigator.clipboard.writeText(this.g.espera.texto) } catch { ok = false; const r = document.createRange(); r.selectNodeContents(this.$('.papel')); const s = getSelection(); s.removeAllRanges(); s.addRange(r) }
    this.$('.dito').textContent = ok ? 'Pedido copiado.' : 'Não deu para copiar. Seleciona o texto acima e copia.';
  }
}
