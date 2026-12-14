/**
 * Pure CSS 3D rotating isometric glass cube with orbiting neon rings.
 * Hardware-accelerated & pointer-events-none (purely decorative).
 */
export function HeroCube3D() {
  return (
    <div
      className="pointer-events-none hidden select-none items-center justify-center sm:flex"
      aria-hidden="true"
    >
      <div className="hero-3d-scene relative flex h-44 w-44 items-center justify-center">
        {/* Outer orbiting rings */}
        <div className="ring-3d absolute h-40 w-40 rounded-full" />
        <div className="ring-3d-alt absolute h-32 w-32 rounded-full" />

        {/* Rotating 6-face glass cube */}
        <div className="cube-3d">
          <div className="cube-face cube-front">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-300 shadow-[0_0_12px_#6ee7b7]" />
          </div>
          <div className="cube-face cube-back">
            <span className="h-2.5 w-2.5 rounded-full bg-amber-300 shadow-[0_0_12px_#fcd34d]" />
          </div>
          <div className="cube-face cube-right">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-300 shadow-[0_0_12px_#fda4af]" />
          </div>
          <div className="cube-face cube-left">
            <span className="h-2.5 w-2.5 rounded-full bg-sky-300 shadow-[0_0_12px_#7dd3fc]" />
          </div>
          <div className="cube-face cube-top" />
          <div className="cube-face cube-bottom" />
        </div>

        {/* Glowing core */}
        <div className="absolute h-8 w-8 rounded-full bg-gradient-to-tr from-rose-500 via-amber-400 to-emerald-400 opacity-80 blur-md" />
      </div>
    </div>
  );
}
