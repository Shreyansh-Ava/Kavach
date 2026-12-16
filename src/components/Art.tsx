// The drawings that make up the Kavach look.

const ring = (from: number, rx: number, ry: number, turn: number, fill: string) =>
  Array.from({ length: 16 }, (_, i) => <ellipse key={`${fill}${i}`} cx="160" cy={from} rx={rx} ry={ry} fill={fill} transform={`rotate(${i * 22.5 + turn} 160 160)`} />)

/** A marigold. The voice button sits in the middle, which turns red while it listens. */
export const Marigold = ({ on = false }: { on?: boolean }) => (
  <svg viewBox="0 0 320 320" className="absolute inset-0 h-full w-full" aria-hidden="true">
    {ring(42, 25, 38, 11.25, 'var(--color-petal)')}
    {ring(64, 21, 36, 0, 'var(--color-petal-in)')}
    <circle cx="160" cy="160" r="92" fill={on ? 'var(--color-stop)' : 'var(--color-road)'} />
    <circle cx="160" cy="160" r="84" fill="none" stroke="var(--color-caution)" strokeWidth="3" strokeDasharray="3 9" strokeLinecap="round" />
  </svg>
)

/** The scalloped edge of a truck canopy. Takes its colour from the text colour. */
export const Scallop = ({ className = '' }: { className?: string }) => (
  <svg className={`-mt-px block h-[18px] w-full ${className}`} aria-hidden="true">
    <defs><pattern id="scallop" width="30" height="18" patternUnits="userSpaceOnUse"><circle cx="15" cy="0" r="17" fill="currentColor" /></pattern></defs>
    <rect width="100%" height="17" fill="url(#scallop)" />
  </svg>
)
