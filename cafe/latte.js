// A mesa vista de cima, com luz de janela e a sombra da chávena. Anda agarrada à imagem da cena.
const X0 = -840, Y0 = -60, LARG = 2800, ALT = 1700; // onde a mesa começa e acaba, em pontos da imagem da chávena
export function criarLatte(raiz) {
  const mesa = raiz.querySelector('.tampo'), img = mesa.querySelector('img');
  return { situar(cenas, H) {
    const c = cenas.find(q => q.nome === 'latte'); mesa.style.visibility = c.naVista ? 'visible' : 'hidden'; if (!c.naVista) return;
    const W = raiz.clientWidth, s = c.s, x = W / 2 - c.w * s / 2, cx = x + 560 * s, cy = 905 * s; // ponto onde a chávena assenta
    const k = Math.max(1, (H - cy) / ((ALT + Y0 - 905) * s), cx / ((560 - X0) * s)); // ecrãs muito altos ou largos: cresce à volta da chávena
    mesa.style.transform = `translate3d(0,${c.dy}px,0)`; img.style.width = LARG * s + 'px';
    img.style.transform = `translate(${cx - (560 - X0) * s * k}px,${cy - (905 - Y0) * s * k}px) scale(${k})`;
  } };
}
