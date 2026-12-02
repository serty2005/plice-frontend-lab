import React, { useId } from 'react';

type PliceMarkProps = {
  className?: string;
  decorative?: boolean;
};

type PliceWordmarkProps = {
  className?: string;
  markClassName?: string;
};

/** Канонический знак Plice для интерфейсных поверхностей POS. */
export function PliceMark({ className = 'h-8 w-7', decorative = false }: PliceMarkProps) {
  const gradientId = `plice-mark-gradient-${useId().replace(/:/g, '')}`;

  return (
    <svg
      className={className}
      viewBox="0 0 183 203"
      role={decorative ? undefined : 'img'}
      aria-hidden={decorative || undefined}
      aria-label={decorative ? undefined : 'Plice'}
      focusable="false"
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0FA3A3" />
          <stop offset="0.55" stopColor="#24B7B0" />
          <stop offset="1" stopColor="#8CC49A" />
        </linearGradient>
      </defs>
      <path
        d="M35.5 181.3V89.7C35.5 54.7 63.3 26.8 97.7 26.8C132.5 26.8 160 54.5 160 89.2C160 124.1 133.7 151.5 100 151.5C83.4 151.5 70.3 141.8 70.3 129C70.3 125 75.8 121.8 88 119.8C109.8 116.2 126.3 103.8 126.3 87.8C126.3 73.2 113.8 61.6 98.1 61.6C82.3 61.6 69.9 73.1 69.9 88.7V139.4C69.9 160.3 56.7 177.6 35.5 181.3Z"
        fill={`url(#${gradientId})`}
      />
    </svg>
  );
}

/** Горизонтальный wordmark Plice с темизируемой надписью и фирменным знаком. */
export function PliceWordmark({ className = '', markClassName = 'h-8 w-7' }: PliceWordmarkProps) {
  return (
    <span className={`inline-flex items-center gap-2 text-[var(--pos-text-primary)] ${className}`} aria-label="Plice">
      <PliceMark className={markClassName} decorative />
      <span className="font-sans font-medium leading-none tracking-[-0.035em]">Plice</span>
    </span>
  );
}
