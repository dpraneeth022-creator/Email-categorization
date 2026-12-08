import React, { useEffect, useRef, useState } from 'react';
import { GoogleGIcon } from './ProviderIcons';

interface AuthLandingProps {
  isLoggingIn: boolean;
  authError: string | null;
  onGoogleLogin: (forceConsent?: boolean, keepSignedIn?: boolean) => void;
}

interface NetworkNode {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
}

export const AuthLanding: React.FC<AuthLandingProps> = ({
  isLoggingIn,
  authError,
  onGoogleLogin,
}) => {
  const [keepSignedIn, setKeepSignedIn] = useState(true);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let nodes: NetworkNode[] = [];
    let animationFrameId = 0;

    const initNodes = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
      const count = Math.floor((width * height) / 38000);
      nodes = Array.from({ length: Math.max(18, Math.min(count, 45)) }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.25,
        vy: (Math.random() - 0.5) * 0.25,
        r: Math.random() * 2.2 + 1.2,
      }));
    };

    const draw = () => {
      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i];
        a.x += a.vx;
        a.y += a.vy;

        if (a.x < 0 || a.x > width) a.vx *= -1;
        if (a.y < 0 || a.y > height) a.vy *= -1;

        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j];
          const dist = Math.hypot(a.x - b.x, a.y - b.y);
          if (dist < 150) {
            ctx.strokeStyle = `rgba(56, 152, 224, ${(1 - dist / 150) * 0.22})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }

        ctx.fillStyle = 'rgba(68, 178, 255, 0.65)';
        ctx.beginPath();
        ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2);
        ctx.fill();
      }

      animationFrameId = window.requestAnimationFrame(draw);
    };

    window.addEventListener('resize', initNodes);
    initNodes();
    draw();

    return () => {
      window.removeEventListener('resize', initNodes);
      window.cancelAnimationFrame(animationFrameId);
    };
  }, []);

  return (
    <main className="nexamail-auth-stage">
      <canvas ref={canvasRef} className="nexamail-auth-canvas" />

      <section className="nexamail-auth-card" aria-label="NexaMAIL Sign In">
        <div className="nexamail-auth-badge">RVCE CAMPUS MAIL WORKSPACE</div>
        <h1 className="nexamail-auth-title">NexaMAIL</h1>
        <p className="nexamail-auth-subtitle">
          Sign in with your <span className="nexamail-auth-domain">@rvce.edu.in</span> mail
        </p>

        <button
          type="button"
          className="nexamail-auth-google-btn"
          onClick={() => onGoogleLogin(false, keepSignedIn)}
          disabled={isLoggingIn}
        >
          <GoogleGIcon className="w-[18px] h-[18px] shrink-0" />
          <span>{isLoggingIn ? 'Signing in...' : 'Sign in with Google'}</span>
        </button>

        <label className="nexamail-auth-keep-label">
          <input
            type="checkbox"
            checked={keepSignedIn}
            onChange={(e) => setKeepSignedIn(e.target.checked)}
            className="w-3.5 h-3.5 rounded border-slate-500 accent-[#56b2ff] cursor-pointer"
          />
          <span>Keep me signed in</span>
        </label>

        {authError && (
          <div role="alert" className="nexamail-auth-error">
            {authError}
          </div>
        )}
      </section>

      <div
        className="nexamail-auth-info-badge"
        title="RVCE Campus Mail Workspace — Restricted to @rvce.edu.in accounts"
      >
        i
      </div>
    </main>
  );
};
