import React, { useEffect, useRef } from 'react';
import { GlobePhysics } from '../engine/GlobePhysics';
import type { BingoBall, BingoConfig, ThemeMode } from '../engine/types';

interface BingoGlobeProps {
  remainingPool: number[];
  config: BingoConfig;
  isSpinning: boolean;
  revealedBall: BingoBall | null;
  theme: ThemeMode;
  onSpinClick?: () => void;
  disabled?: boolean;
}

/**
 * Componente visual de Globo / Roleta de Bingo em Canvas 2D HiDPI.
 * Renderiza gaiola giratória dourada, anel de roleta com marcadores,
 * manivela lateral animada, bolinhas com física 2D e calha de saída.
 */
export const BingoGlobe: React.FC<BingoGlobeProps> = ({
  remainingPool,
  config,
  isSpinning,
  revealedBall,
  theme,
  onSpinClick,
  disabled = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const physicsRef = useRef<GlobePhysics>(new GlobePhysics(102));
  const spinningRef = useRef<boolean>(isSpinning);
  const themeRef = useRef<ThemeMode>(theme);
  const revealedRef = useRef<BingoBall | null>(revealedBall);

  useEffect(() => {
    const prevSpinning = spinningRef.current;
    spinningRef.current = isSpinning;
    if (isSpinning && !prevSpinning) {
      physicsRef.current.kickTurbulence();
    }
  }, [isSpinning]);

  useEffect(() => {
    themeRef.current = theme;
  }, [theme]);

  useEffect(() => {
    revealedRef.current = revealedBall;
  }, [revealedBall]);

  useEffect(() => {
    physicsRef.current.syncPool(remainingPool, config);
  }, [remainingPool, config]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = 300;
    const height = 290;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const cx = width / 2 - 6;
    const cy = 132;
    const R = physicsRef.current.cageRadius;

    let rafId = 0;
    let lastTime = performance.now();

    const drawFrame = (now: number) => {
      const dt = (now - lastTime) / 1000;
      lastTime = now;

      const physics = physicsRef.current;
      physics.step(dt, spinningRef.current);

      const isHighContrast = themeRef.current === 'high-contrast';
      const isClassic = themeRef.current === 'classic';

      ctx.clearRect(0, 0, width, height);

      // 1. Suporte / Pedestal de latão do globo
      const standGrad = ctx.createLinearGradient(cx - 80, cy + R, cx + 80, cy + R + 52);
      if (isHighContrast) {
        standGrad.addColorStop(0, '#facc15');
        standGrad.addColorStop(0.5, '#fef08a');
        standGrad.addColorStop(1, '#ca8a04');
      } else {
        standGrad.addColorStop(0, '#92400e');
        standGrad.addColorStop(0.35, '#f59e0b');
        standGrad.addColorStop(0.65, '#fcd34d');
        standGrad.addColorStop(1, '#78350f');
      }

      // Haste lateral esquerda e direita
      ctx.save();
      ctx.strokeStyle = isHighContrast ? '#facc15' : '#b45309';
      ctx.lineWidth = 8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx - R - 10, cy);
      ctx.quadraticCurveTo(cx - R - 8, cy + R + 24, cx - 58, cy + R + 38);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(cx + R + 10, cy);
      ctx.quadraticCurveTo(cx + R + 8, cy + R + 24, cx + 58, cy + R + 38);
      ctx.stroke();

      // Base oval
      ctx.fillStyle = standGrad;
      ctx.beginPath();
      ctx.roundRect(cx - 78, cy + R + 30, 156, 20, 10);
      ctx.fill();
      ctx.strokeStyle = isHighContrast ? '#000000' : 'rgba(120, 53, 15, 0.7)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();

      // 2. Anel externo estilo roleta giratória com marcações
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(physics.cageAngle);

      const outerRimGrad = ctx.createRadialGradient(-24, -24, R - 8, 0, 0, R + 12);
      if (isHighContrast) {
        outerRimGrad.addColorStop(0, '#fef08a');
        outerRimGrad.addColorStop(1, '#eab308');
      } else {
        outerRimGrad.addColorStop(0, '#fde68a');
        outerRimGrad.addColorStop(0.55, '#d97706');
        outerRimGrad.addColorStop(1, '#78350f');
      }

      ctx.beginPath();
      ctx.arc(0, 0, R + 10, 0, Math.PI * 2);
      ctx.fillStyle = outerRimGrad;
      ctx.fill();

      // Marcações estilo roleta ao redor do aro dourado
      const ticks = 24;
      for (let i = 0; i < ticks; i++) {
        const a = (i / ticks) * Math.PI * 2;
        const innerT = R + 2;
        const outerT = R + 9;
        ctx.strokeStyle = i % 2 === 0 ? '#fffbeb' : '#78350f';
        ctx.lineWidth = i % 2 === 0 ? 2.4 : 1.6;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * innerT, Math.sin(a) * innerT);
        ctx.lineTo(Math.cos(a) * outerT, Math.sin(a) * outerT);
        ctx.stroke();
      }
      ctx.restore();

      // 3. Fundo interno esférico do globo (câmara)
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.clip();

      const chamberGrad = ctx.createRadialGradient(cx - 28, cy - 34, 14, cx, cy, R);
      if (isHighContrast) {
        chamberGrad.addColorStop(0, '#1e293b');
        chamberGrad.addColorStop(1, '#020617');
      } else if (isClassic) {
        chamberGrad.addColorStop(0, '#fffbeb');
        chamberGrad.addColorStop(0.7, '#f1f5f9');
        chamberGrad.addColorStop(1, '#cbd5e1');
      } else {
        chamberGrad.addColorStop(0, '#1e293b');
        chamberGrad.addColorStop(0.65, '#0f172a');
        chamberGrad.addColorStop(1, '#020617');
      }
      ctx.fillStyle = chamberGrad;
      ctx.fillRect(cx - R, cy - R, R * 2, R * 2);

      // Grade traseira da gaiola girando
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(physics.cageAngle);
      ctx.strokeStyle = isClassic ? 'rgba(180, 83, 9, 0.22)' : 'rgba(251, 191, 36, 0.22)';
      ctx.lineWidth = 2;

      for (let i = 0; i < 6; i++) {
        const angle = (i / 6) * Math.PI;
        ctx.beginPath();
        ctx.moveTo(Math.cos(angle) * -R, Math.sin(angle) * -R);
        ctx.lineTo(Math.cos(angle) * R, Math.sin(angle) * R);
        ctx.stroke();
      }

      // Círculos concêntricos internos
      ctx.beginPath();
      ctx.arc(0, 0, R * 0.62, 0, Math.PI * 2);
      ctx.stroke();

      // Pás misturadoras internas
      ctx.strokeStyle = isClassic ? 'rgba(146, 64, 14, 0.45)' : 'rgba(251, 191, 36, 0.5)';
      ctx.lineWidth = 4;
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * (R - 2), Math.sin(a) * (R - 2));
        ctx.lineTo(Math.cos(a) * (R - 18), Math.sin(a) * (R - 18));
        ctx.stroke();
      }
      ctx.restore();

      // 4. Desenha todas as bolinhas físicas dentro do globo
      for (const b of physics.balls) {
        const bx = cx + b.x;
        const by = cy + b.y;
        const r = b.radius;

        // Sombra suave da bolinha
        ctx.beginPath();
        ctx.arc(bx + 1.5, by + 2, r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
        ctx.fill();

        // Corpo 3D da bolinha
        const ballGrad = ctx.createRadialGradient(
          bx - r * 0.35,
          by - r * 0.35,
          r * 0.12,
          bx,
          by,
          r
        );
        if (isHighContrast) {
          ballGrad.addColorStop(0, '#fef08a');
          ballGrad.addColorStop(0.5, '#facc15');
          ballGrad.addColorStop(1, '#a16207');
        } else {
          ballGrad.addColorStop(0, b.color.light);
          ballGrad.addColorStop(0.55, b.color.main);
          ballGrad.addColorStop(1, b.color.dark);
        }

        ctx.beginPath();
        ctx.arc(bx, by, r, 0, Math.PI * 2);
        ctx.fillStyle = ballGrad;
        ctx.fill();

        // Medalhão branco central com o número rotacionado
        ctx.save();
        ctx.translate(bx, by);
        ctx.rotate(b.angle * 0.35);

        ctx.beginPath();
        ctx.arc(0, 0, r * 0.62, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fill();

        ctx.fillStyle = '#0f172a';
        ctx.font = `800 ${r > 13.5 ? 10 : 9}px system-ui, -apple-system, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(b.number), 0, 0.6);
        ctx.restore();
      }

      // Mensagem caso o globo esteja vazio
      if (physics.balls.length === 0) {
        ctx.fillStyle = isClassic ? '#64748b' : '#94a3b8';
        ctx.font = '700 14px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('Globo vazio!', cx, cy);
      }

      // 5. Brilho de vidro frontal e arames da frente
      const glossGrad = ctx.createRadialGradient(cx - 38, cy - 42, 6, cx - 22, cy - 26, R * 0.9);
      glossGrad.addColorStop(0, 'rgba(255, 255, 255, 0.32)');
      glossGrad.addColorStop(0.35, 'rgba(255, 255, 255, 0.08)');
      glossGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = glossGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.fill();

      // Aro interno de sombra para profundidade esférica
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(cx, cy, R - 1, 0, Math.PI * 2);
      ctx.stroke();

      ctx.restore(); // fim clip do globo

      // 6. Eixo central + Manivela giratória na direita
      const crankPivotX = cx + R + 12;
      const crankPivotY = cy;
      const crankLen = 22;
      const handleX = crankPivotX + Math.cos(physics.cageAngle * 1.4) * 7;
      const handleY = crankPivotY + Math.sin(physics.cageAngle * 1.4) * crankLen;

      ctx.save();
      ctx.strokeStyle = isHighContrast ? '#facc15' : '#b45309';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(crankPivotX, crankPivotY);
      ctx.lineTo(handleX + 10, handleY);
      ctx.stroke();

      // Pegador de madeira/dourado da manivela
      ctx.beginPath();
      ctx.arc(handleX + 12, handleY, 7.5, 0, Math.PI * 2);
      ctx.fillStyle = isHighContrast ? '#fef08a' : '#dc2626';
      ctx.fill();
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();

      // 7. Calha / Bandeja inferior onde a bola sai
      ctx.save();
      ctx.fillStyle = isHighContrast ? '#eab308' : '#b45309';
      ctx.beginPath();
      ctx.roundRect(cx - 24, cy + R - 2, 48, 22, 8);
      ctx.fill();
      ctx.strokeStyle = '#fef3c7';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Mini bola saindo na calha quando há bola revelada
      const latest = revealedRef.current;
      if (latest && !spinningRef.current) {
        const bx = cx;
        const by = cy + R + 10;
        const br = 12;
        const g = ctx.createRadialGradient(bx - 4, by - 4, 2, bx, by, br);
        g.addColorStop(0, latest.color.light);
        g.addColorStop(0.6, latest.color.main);
        g.addColorStop(1, latest.color.dark);
        ctx.beginPath();
        ctx.arc(bx, by, br, 0, Math.PI * 2);
        ctx.fillStyle = g;
        ctx.fill();

        ctx.beginPath();
        ctx.arc(bx, by, 7.5, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.fillStyle = '#0f172a';
        ctx.font = '800 9px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(latest.number), bx, by + 0.5);
      }
      ctx.restore();

      rafId = requestAnimationFrame(drawFrame);
    };

    rafId = requestAnimationFrame(drawFrame);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <div className="globe-wrapper">
      <button
        type="button"
        className={`globe-button ${isSpinning ? 'is-spinning' : ''}`}
        onClick={onSpinClick}
        disabled={disabled}
        title={disabled ? 'Todas as bolinhas já foram sorteadas' : 'Clique no globo para sortear uma bolinha'}
        aria-label="Globo giratório de bingo — clique para sortear"
      >
        <canvas ref={canvasRef} className="globe-canvas" />
        <span className="globe-badge">
          {isSpinning ? 'Girando...' : `${remainingPool.length} no globo`}
        </span>
      </button>
    </div>
  );
};
