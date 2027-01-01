import { useEffect, useRef } from 'react';
import type { ClaimOutcome } from '../engine/WinPatterns';

/** Recebe os "BINGO!" tocados nos celulares, confere e devolve a resposta. */
export function useBingoClaims(onClaim: (code: string) => ClaimOutcome): void {
  const handler = useRef(onClaim);
  handler.current = onClaim;

  useEffect(() => {
    if (typeof EventSource === 'undefined') return;
    const source = new EventSource('/api/bingo-avisos');
    source.onmessage = (event) => {
      const { id, code } = JSON.parse(event.data) as { id: string; code: string };
      const { kind, message } = handler.current(code);
      void fetch('/api/bingo-resposta', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, kind, message }),
      });
    };
    return () => source.close();
  }, []);
}
