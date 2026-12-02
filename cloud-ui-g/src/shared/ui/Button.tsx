import type { ButtonHTMLAttributes, ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'destructive';
type ButtonSize = 'md' | 'sm';

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: LucideIcon;
  children: ReactNode;
};

const base =
  'inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded font-medium font-sans transition-colors disabled:cursor-not-allowed disabled:opacity-50';

const sizeClass: Record<ButtonSize, string> = {
  md: 'h-7 max-[800px]:h-9 px-3 text-[13px]',
  sm: 'h-7 max-[800px]:h-9 px-2 text-xs',
};

const variantClass: Record<ButtonVariant, string> = {
  primary: 'border border-pos-accent bg-pos-accent text-pos-on-accent hover:bg-pos-accent-hover',
  secondary: 'border border-pos-border-strong bg-pos-surface text-pos-text-primary hover:bg-pos-surface-raised',
  ghost: 'bg-transparent text-pos-accent hover:bg-pos-accent-soft',
  destructive: 'bg-pos-danger text-pos-on-danger hover:brightness-95',
};

export default function Button({
  variant = 'secondary',
  size = 'md',
  icon: Icon,
  className = '',
  children,
  ...rest
}: ButtonProps) {
  return (
    <button type="button" className={`${base} ${sizeClass[size]} ${variantClass[variant]} ${className}`.trim()} {...rest}>
      {Icon ? <Icon className={size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4'} aria-hidden="true" /> : null}
      {children}
    </button>
  );
}

type IconButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  icon: LucideIcon;
  label: string;
  variant?: Extract<ButtonVariant, 'secondary' | 'ghost'>;
};

// IconButton требует явный `label` — он идет в aria-label, кнопка без видимого текста
// не должна оставаться безымянной для screen reader.
export function IconButton({ icon: Icon, label, variant = 'secondary', className = '', ...rest }: IconButtonProps) {
  const variantStyles =
    variant === 'ghost'
      ? 'bg-transparent text-pos-text-secondary hover:bg-pos-surface-raised hover:text-pos-text-primary'
      : 'border border-pos-border-strong bg-pos-surface text-pos-text-secondary hover:bg-pos-surface-raised hover:text-pos-text-primary';
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={`inline-flex h-7 w-7 max-[800px]:h-9 max-[800px]:w-9 items-center justify-center rounded transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${variantStyles} ${className}`.trim()}
      {...rest}
    >
      <Icon className="h-4 w-4" aria-hidden="true" />
    </button>
  );
}
