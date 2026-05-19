export function MeshBackground() {
  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
      style={{ background: 'var(--mesh-bg)' }}
    >
      <div
        className="mesh-blob absolute -top-1/4 -left-1/4 h-[70vmax] w-[70vmax] rounded-full opacity-70 blur-3xl"
        style={{
          background: 'radial-gradient(circle, var(--mesh-a), transparent 60%)',
          animation: 'mesh-drift-a 22s ease-in-out infinite',
        }}
      />
      <div
        className="mesh-blob absolute top-1/4 -right-1/4 h-[60vmax] w-[60vmax] rounded-full opacity-60 blur-3xl"
        style={{
          background: 'radial-gradient(circle, var(--mesh-b), transparent 60%)',
          animation: 'mesh-drift-b 28s ease-in-out infinite',
        }}
      />
      <div
        className="mesh-blob absolute -bottom-1/3 left-1/3 h-[65vmax] w-[65vmax] rounded-full opacity-55 blur-3xl"
        style={{
          background: 'radial-gradient(circle, var(--mesh-c), transparent 60%)',
          animation: 'mesh-drift-c 32s ease-in-out infinite',
        }}
      />
      {/* fine noise texture (SVG data URL) for extra depth */}
      <div
        className="absolute inset-0 opacity-[0.025] mix-blend-overlay"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")",
        }}
      />
    </div>
  );
}
