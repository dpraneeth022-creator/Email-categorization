import React, { useCallback, useEffect, useRef, useState } from 'react';

interface SplashScreenProps {
  onComplete: () => void;
}

interface ClusterCenter {
  rx: number;
  ry: number;
  spread: number;
  count: number;
}

const CLUSTER_CENTERS: ClusterCenter[] = [
  { rx: 0.28, ry: 0.27, spread: 95, count: 14 },
  { rx: 0.63, ry: 0.25, spread: 105, count: 12 },
  { rx: 0.34, ry: 0.72, spread: 110, count: 16 },
  { rx: 0.68, ry: 0.72, spread: 115, count: 14 },
  { rx: 0.84, ry: 0.38, spread: 80, count: 6 },
];

class ConstellationNode {
  anchorX: number;
  anchorY: number;
  spread: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  isHero: boolean;
  radius: number;
  alpha: number;

  constructor(anchorX: number, anchorY: number, spread: number, isHero = false) {
    this.anchorX = anchorX;
    this.anchorY = anchorY;
    this.spread = spread;
    this.x = anchorX + (Math.random() - 0.5) * spread * 1.6;
    this.y = anchorY + (Math.random() - 0.5) * spread * 1.4;
    this.vx = (Math.random() - 0.5) * 0.28;
    this.vy = (Math.random() - 0.5) * 0.28;
    this.isHero = isHero;
    this.radius = isHero ? Math.random() * 1.6 + 2.8 : Math.random() * 1.1 + 1.1;
    this.alpha = isHero ? 0.95 : Math.random() * 0.35 + 0.35;
  }

  update() {
    this.x += this.vx;
    this.y += this.vy;

    const dxAnchor = this.anchorX - this.x;
    const dyAnchor = this.anchorY - this.y;
    const distAnchor = Math.hypot(dxAnchor, dyAnchor);

    if (distAnchor > this.spread) {
      this.vx += dxAnchor * 0.0004;
      this.vy += dyAnchor * 0.0004;
    }

    this.vx *= 0.992;
    this.vy *= 0.992;
    const speed = Math.hypot(this.vx, this.vy);
    if (speed > 0.45) {
      this.vx = (this.vx / speed) * 0.45;
      this.vy = (this.vy / speed) * 0.45;
    }
  }

  draw(ctx: CanvasRenderingContext2D) {
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(56, 178, 255, ${this.alpha})`;
    if (this.isHero) {
      ctx.shadowColor = 'rgba(56, 178, 255, 0.75)';
      ctx.shadowBlur = 10;
    }
    ctx.fill();
    ctx.shadowBlur = 0;
  }
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ onComplete }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isExiting, setIsExiting] = useState(false);
  const hasExitedRef = useRef(false);

  const handleSkip = useCallback(() => {
    if (hasExitedRef.current) return;
    hasExitedRef.current = true;
    setIsExiting(true);
    window.setTimeout(() => {
      onComplete();
    }, 350);
  }, [onComplete]);

  // Smooth auto-advance after 4s while allowing instant skip at any moment
  useEffect(() => {
    const autoTimer = window.setTimeout(() => {
      handleSkip();
    }, 4000);
    return () => window.clearTimeout(autoTimer);
  }, [handleSkip]);

  // Allow Enter / Space / Escape to skip immediately
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') {
        e.preventDefault();
        handleSkip();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleSkip]);

  // Exact constellation network animation
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let nodes: ConstellationNode[] = [];
    let standaloneDots: ConstellationNode[] = [];
    let animationFrameId = 0;

    const resize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };

    const init = () => {
      resize();
      nodes = [];

      CLUSTER_CENTERS.forEach((c, cIdx) => {
        const cx = c.rx * width;
        const cy = c.ry * height;
        for (let i = 0; i < c.count; i++) {
          const makeHero =
            (cIdx === 2 && i === 0) || (cIdx === 3 && i === 1) || (cIdx === 0 && i === 2);
          nodes.push(new ConstellationNode(cx, cy, c.spread, makeHero));
        }
      });

      standaloneDots = Array.from({ length: 14 }, (_, idx) => {
        const bright = idx % 3 === 0;
        return new ConstellationNode(Math.random() * width, Math.random() * height, 140, bright);
      });
    };

    const animate = () => {
      ctx.clearRect(0, 0, width, height);

      for (const dot of standaloneDots) {
        dot.update();
        dot.draw(ctx);
      }

      for (let i = 0; i < nodes.length; i++) {
        nodes[i].update();
        nodes[i].draw(ctx);
      }

      const maxLinkDist = 115;
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const a = nodes[i];
          const b = nodes[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const dist = Math.hypot(dx, dy);

          if (dist < maxLinkDist) {
            const strength = (1 - dist / maxLinkDist) * 0.22;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.strokeStyle = `rgba(74, 166, 238, ${strength})`;
            ctx.lineWidth = 0.85;
            ctx.stroke();
          }
        }
      }

      animationFrameId = window.requestAnimationFrame(animate);
    };

    const handleResize = () => {
      init();
    };

    window.addEventListener('resize', handleResize);
    init();
    animate();

    return () => {
      window.removeEventListener('resize', handleResize);
      window.cancelAnimationFrame(animationFrameId);
    };
  }, []);

  return (
    <div
      className={`nexamail-splash${isExiting ? ' nexamail-splash--exiting' : ''}`}
      role="region"
      aria-label="Nexa MAIL starting screen"
    >
      <canvas ref={canvasRef} className="nexamail-splash-canvas" />
      <div className="nexamail-splash-vignette" />

      <main className="nexamail-splash-stage">
        <div className="nexamail-splash-card">
          <span className="nexamail-splash-nexa">Nexa</span>
          <span className="nexamail-splash-mail">MAIL</span>
        </div>
      </main>

      <button type="button" className="nexamail-splash-skip" onClick={handleSkip}>
        Skip &rarr;
      </button>
    </div>
  );
};
