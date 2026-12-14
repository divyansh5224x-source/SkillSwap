import {
  useEffect,
  useRef,
  type CSSProperties,
  type MouseEvent,
  type ReactNode,
} from 'react';

interface TiltCardProps {
  children: ReactNode;
  className?: string;
  maxTilt?: number;
  glareOpacity?: number;
  style?: CSSProperties;
}

/**
 * Zero-rerender GPU-accelerated 3D perspective tilt card using rAF + CSS variables.
 * Purely visual: does not intercept clicks, keyboard focus, or semantics.
 */
export function TiltCard({
  children,
  className = '',
  maxTilt = 6,
  glareOpacity = 0.16,
  style,
}: TiltCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const glareRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  function handleMouseMove(e: MouseEvent<HTMLDivElement>) {
    const el = cardRef.current;
    if (!el) return;
    const clientX = e.clientX;
    const clientY = e.clientY;

    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
    }

    rafRef.current = window.requestAnimationFrame(() => {
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const px = (clientX - rect.left) / rect.width;
      const py = (clientY - rect.top) / rect.height;
      const ry = ((px - 0.5) * 2 * maxTilt).toFixed(2);
      const rx = (-(py - 0.5) * 2 * maxTilt).toFixed(2);

      el.style.transition = 'transform 110ms cubic-bezier(0.22, 1, 0.36, 1)';
      el.style.transform = `perspective(950px) rotateX(${rx}deg) rotateY(${ry}deg) translateZ(6px)`;

      if (glareRef.current) {
        glareRef.current.style.opacity = '1';
        glareRef.current.style.background = `radial-gradient(360px circle at ${(px * 100).toFixed(1)}% ${(py * 100).toFixed(1)}%, rgba(255,255,255,${glareOpacity}), rgba(244,63,94,0.06) 35%, transparent 70%)`;
      }
    });
  }

  function handleMouseLeave() {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    const el = cardRef.current;
    if (el) {
      el.style.transition = 'transform 420ms cubic-bezier(0.22, 1, 0.36, 1)';
      el.style.transform = 'perspective(950px) rotateX(0deg) rotateY(0deg) translateZ(0px)';
    }
    if (glareRef.current) {
      glareRef.current.style.opacity = '0';
    }
  }

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={`tilt-card relative will-change-transform ${className}`}
      style={{
        ...style,
        transform: 'perspective(950px) rotateX(0deg) rotateY(0deg) translateZ(0px)',
      }}
    >
      {children}
      {/* Specular cursor glare layer */}
      <div
        ref={glareRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-[inherit] opacity-0 transition-opacity duration-300"
      />
    </div>
  );
}
