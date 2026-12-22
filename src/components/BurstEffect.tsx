import type { CSSProperties } from 'react';

interface BurstEffectProps {
  triggerKey: number;
  tone?: 'emerald' | 'cyan' | 'amber';
}

const PARTICLE_COLORS: Record<NonNullable<BurstEffectProps['tone']>, string[]> = {
  emerald: ['#34D399', '#22D3EE', '#6EE7B7', '#FBBF24'],
  cyan: ['#22D3EE', '#38BDF8', '#34D399', '#E0F2FE'],
  amber: ['#FBBF24', '#34D399', '#22D3EE', '#FDE68A'],
};

export function BurstEffect({ triggerKey, tone = 'emerald' }: BurstEffectProps) {
  if (triggerKey === 0) return null;
  const palette = PARTICLE_COLORS[tone];
  const particles = Array.from({ length: 14 }, (_, i) => {
    const angle = (360 / 14) * i + (i % 2 === 0 ? 6 : -6);
    const dist = 48 + (i % 3) * 26;
    const size = i % 2 === 0 ? 6 : 4;
    return {
      angle,
      dist,
      size,
      color: palette[i % palette.length],
    };
  });

  return (
    <div
      key={triggerKey}
      className="pointer-events-none absolute inset-0 overflow-hidden"
      aria-hidden="true"
    >
      <div className="relative h-full w-full">
        {particles.map((p, idx) => (
          <span
            key={idx}
            className="animate-burst-particle absolute left-1/2 top-1/2 rounded-full"
            style={
              {
                width: `${p.size}px`,
                height: `${p.size}px`,
                backgroundColor: p.color,
                '--angle': `${p.angle}deg`,
                '--dist': `${p.dist}px`,
              } as CSSProperties
            }
          />
        ))}
      </div>
    </div>
  );
}
