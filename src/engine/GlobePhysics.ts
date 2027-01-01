import { getBallColor } from './presets';
import type { BallColor, BingoConfig } from './types';

export interface SimBall {
  number: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  angle: number;
  angularVel: number;
  color: BallColor;
}

/**
 * Motor de Física 2D do Globo Giratório de Bingo.
 * Inspirado no conceito físico de mihailgaberov/bingo-blower (bolinhas colidindo e girando em câmara circular),
 * implementado em TypeScript puro de alta performance sem dependências externas.
 */
export class GlobePhysics {
  balls: SimBall[] = [];
  cageRadius: number;
  cageAngle = 0;
  angularVelocity = 0.32; // rad/s em repouso suave
  private maxVisualBalls = 34;

  constructor(cageRadius = 112) {
    this.cageRadius = cageRadius;
  }

  syncPool(remainingPool: number[], config: BingoConfig): void {
    const sampleCount = Math.min(this.maxVisualBalls, remainingPool.length);
    const chosenNumbers: number[] = [];

    if (sampleCount > 0) {
      const step = remainingPool.length / sampleCount;
      for (let i = 0; i < sampleCount; i++) {
        chosenNumbers.push(remainingPool[Math.floor(i * step)]);
      }
    }

    const existingMap = new Map(this.balls.map((b) => [b.number, b]));
    const ballRadius = sampleCount > 24 ? 13 : 15;
    const nextBalls: SimBall[] = [];

    chosenNumbers.forEach((num, idx) => {
      const existing = existingMap.get(num);
      if (existing) {
        existing.color = getBallColor(num, config);
        existing.radius = ballRadius;
        nextBalls.push(existing);
      } else {
        // Distribui suavemente na metade inferior do globo
        const goldenAngle = idx * 2.39996;
        const dist = Math.min(this.cageRadius - ballRadius - 10, 18 + Math.sqrt(idx + 1) * 14);
        nextBalls.push({
          number: num,
          x: Math.cos(goldenAngle) * dist,
          y: Math.abs(Math.sin(goldenAngle)) * dist * 0.7 + 10,
          vx: (Math.sin(idx * 3.1) * 35),
          vy: (Math.cos(idx * 2.7) * 20),
          radius: ballRadius,
          angle: goldenAngle,
          angularVel: (idx % 2 === 0 ? 1 : -1) * 1.4,
          color: getBallColor(num, config),
        });
      }
    });

    this.balls = nextBalls;
  }

  kickTurbulence(): void {
    for (let i = 0; i < this.balls.length; i++) {
      const b = this.balls[i];
      const angle = Math.atan2(b.y, b.x) + Math.PI * 0.55;
      const boost = 240 + ((i * 73) % 190);
      b.vx += Math.cos(angle) * boost;
      b.vy += Math.sin(angle) * boost - 140;
      b.angularVel = (i % 2 === 0 ? 1 : -1) * (5 + (i % 5));
    }
  }

  step(dtSeconds: number, isSpinning: boolean): void {
    const dt = Math.min(0.033, Math.max(0.001, dtSeconds));
    const targetAngularVel = isSpinning ? 5.6 : 0.36;
    this.angularVelocity += (targetAngularVel - this.angularVelocity) * Math.min(1, dt * 6);
    this.cageAngle = (this.cageAngle + this.angularVelocity * dt) % (Math.PI * 2);

    const gravity = isSpinning ? 360 : 540;
    const damping = isSpinning ? 0.992 : 0.975;
    const innerLimit = this.cageRadius - 6;

    // 1. Integra forças: gravidade + arrasto das pás do tambor giratório
    for (let i = 0; i < this.balls.length; i++) {
      const b = this.balls[i];
      b.vy += gravity * dt;

      const dist = Math.hypot(b.x, b.y) || 0.0001;
      // Quando perto da parede do globo, o tambor giratório carrega a bola no sentido tangencial
      if (dist > innerLimit * 0.52) {
        const tx = -b.y / dist;
        const ty = b.x / dist;
        const rimForce = (isSpinning ? 780 : 120) * (dist / innerLimit);
        b.vx += tx * rimForce * dt;
        b.vy += ty * rimForce * dt;
      }

      // Pequena turbulência de ar durante o sorteio
      if (isSpinning) {
        const wave = Math.sin(this.cageAngle * 3 + i * 1.7);
        b.vx += wave * 180 * dt;
        b.vy += Math.cos(this.cageAngle * 2.5 + i * 2.1) * 140 * dt;
      }

      b.vx *= damping;
      b.vy *= damping;

      // Limita velocidade máxima para estabilidade numérica
      const speed = Math.hypot(b.vx, b.vy);
      const maxSpeed = isSpinning ? 520 : 210;
      if (speed > maxSpeed) {
        const scale = maxSpeed / speed;
        b.vx *= scale;
        b.vy *= scale;
      }

      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.angle += b.angularVel * dt;
      b.angularVel *= 0.985;
    }

    // 2. Colisões elásticas bola-bola
    for (let i = 0; i < this.balls.length; i++) {
      for (let j = i + 1; j < this.balls.length; j++) {
        const a = this.balls[i];
        const b = this.balls[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.hypot(dx, dy);
        const minDist = a.radius + b.radius + 0.5;

        if (dist > 0 && dist < minDist) {
          const nx = dx / dist;
          const ny = dy / dist;
          const overlap = (minDist - dist) * 0.52;

          a.x -= nx * overlap;
          a.y -= ny * overlap;
          b.x += nx * overlap;
          b.y += ny * overlap;

          const rvx = b.vx - a.vx;
          const rvy = b.vy - a.vy;
          const velAlongNormal = rvx * nx + rvy * ny;

          if (velAlongNormal < 0) {
            const restitution = isSpinning ? 0.78 : 0.42;
            const impulse = -(1 + restitution) * velAlongNormal * 0.5;
            a.vx -= impulse * nx;
            a.vy -= impulse * ny;
            b.vx += impulse * nx;
            b.vy += impulse * ny;
          }
        }
      }
    }

    // 3. Restrição da parede circular do globo
    for (let i = 0; i < this.balls.length; i++) {
      const b = this.balls[i];
      const maxDist = innerLimit - b.radius;
      const dist = Math.hypot(b.x, b.y);
      if (dist > maxDist && dist > 0) {
        const nx = b.x / dist;
        const ny = b.y / dist;
        b.x = nx * maxDist;
        b.y = ny * maxDist;

        const radialVel = b.vx * nx + b.vy * ny;
        if (radialVel > 0) {
          const wallBounce = isSpinning ? 0.72 : 0.35;
          b.vx -= (1 + wallBounce) * radialVel * nx;
          b.vy -= (1 + wallBounce) * radialVel * ny;

          // Transfere momento tangencial da gaiola girando para a bola
          const tx = -ny;
          const ty = nx;
          const tangentialBoost = this.angularVelocity * this.cageRadius * (isSpinning ? 0.28 : 0.12);
          b.vx += tx * tangentialBoost * 0.18;
          b.vy += ty * tangentialBoost * 0.18;
          b.angularVel = this.angularVelocity * 1.3;
        }
      }
    }
  }
}
