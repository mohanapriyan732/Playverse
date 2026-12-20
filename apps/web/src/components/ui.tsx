import type { ButtonHTMLAttributes, InputHTMLAttributes, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react';

export const btnPrimary =
  'inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm rounded-full bg-vice-pink text-on-vice-pink font-label text-label-lg hover:opacity-90 transition-opacity duration-state-change disabled:opacity-50 disabled:cursor-not-allowed';

export const btnSecondary =
  'inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm rounded-full bg-surface-container-high/90 text-on-surface border border-vice-pink/50 font-label text-label-lg hover:border-vice-pink transition-colors duration-state-change disabled:opacity-50 disabled:cursor-not-allowed';

export const btnGhost =
  'inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-gutter-xs rounded-full text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high font-label text-label-md transition-colors duration-state-change disabled:opacity-50 disabled:cursor-not-allowed';

export const btnDanger =
  'inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm rounded-full bg-error text-on-error font-label text-label-lg hover:opacity-90 transition-opacity duration-state-change disabled:opacity-50 disabled:cursor-not-allowed';

export const inputClass =
  'w-full px-gutter-md py-gutter-sm rounded-md bg-surface-container-low border border-outline-variant text-on-surface placeholder:text-on-surface-variant/70 focus:border-electric-cyan focus:outline-none focus-visible:ring-2 focus-visible:ring-electric-cyan/60 text-body-md transition-colors duration-state-change';

export const selectClass = `${inputClass} appearance-none pr-8 cursor-pointer`;

export const labelClass = 'font-label text-label-md text-on-surface-variant';

export function Button({
  variant = 'primary',
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
}) {
  const styles = { primary: btnPrimary, secondary: btnSecondary, ghost: btnGhost, danger: btnDanger };
  return <button className={`${styles[variant]} ${className}`} {...props} />;
}

export function TextInput({ className = '', ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={`${inputClass} ${className}`} {...props} />;
}

export function Select({ className = '', ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select className={`${selectClass} ${className}`} {...props} />;
}

export function Textarea({ className = '', ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={`${inputClass} min-h-24 resize-y ${className}`} {...props} />;
}
