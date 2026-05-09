export function MatrixBackground() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div className="matrix-rain absolute inset-0 opacity-25" />
      <div className="matrix-rain matrix-rain-delayed absolute inset-0 opacity-15" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(0,255,120,0.06),transparent_35%),radial-gradient(circle_at_80%_80%,rgba(0,217,255,0.06),transparent_40%)]" />
    </div>
  );
}
