import { useEffect } from 'react';

const MIN_ZOOM = 0.6;
const MAX_ZOOM = 2.2;
/** Abaixo desta largura o layout vira uma coluna só (ver @media 1180px no CSS). */
const TWO_COLUMNS_WIDTH = 1200;

/**
 * Em tela cheia, amplia ou reduz a tela para o jogo (topo, globo, botões e cartela)
 * caber inteiro no monitor, TV ou projetor, sem rolagem.
 */
export function useFitScreen(active: boolean, layoutKey: string): void {
  useEffect(() => {
    const shell = document.querySelector<HTMLElement>('.app-shell');
    if (!shell || !active) return;

    const reset = () => {
      shell.style.zoom = '';
      shell.style.minHeight = '';
      shell.style.maxWidth = '';
    };

    const fit = () => {
      reset();
      shell.style.maxWidth = 'none';
      const main = shell.querySelector<HTMLElement>('.main-layout');
      const caller = shell.querySelector<HTMLElement>('.caller-column');
      const side = shell.querySelector<HTMLElement>('.side-column');
      if (!main || !caller) return;

      // Com uma seção do painel aberta, só o jogo precisa caber; o resto rola
      const panelOpen = Boolean(side?.querySelector('.accordion.is-open'));
      const sideHeight = panelOpen
        ? (side?.querySelector<HTMLElement>('.bingo-card-panel')?.offsetHeight ?? 0)
        : (side?.offsetHeight ?? 0);
      const needed = main.offsetTop + Math.max(caller.offsetHeight, sideHeight) + 24;

      let zoom = window.innerHeight / needed;
      if (window.innerWidth >= TWO_COLUMNS_WIDTH) {
        zoom = Math.min(zoom, window.innerWidth / TWO_COLUMNS_WIDTH);
      }
      zoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, zoom));
      shell.style.zoom = String(zoom);
      shell.style.minHeight = `${100 / zoom}vh`;
    };

    const frame = requestAnimationFrame(fit);
    window.addEventListener('resize', fit);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', fit);
      reset();
    };
  }, [active, layoutKey]);
}
