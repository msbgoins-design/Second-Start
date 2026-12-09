/**
 * Shared UI primitives used across Second Start tabs.
 * Includes the `cn` Tailwind class-merging helper plus Button, Card, and Badge,
 * with light and dark mode variants.
 */
import React from 'react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

// Combines conditional class names and resolves Tailwind conflicts (e.g. "p-2 p-4" -> "p-4")
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// Reusable button with style variants and sizes
export const Button = ({
  className,
  variant = 'primary',
  size = 'md',
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
}) => {
  const variants = {
    primary:
      'bg-gradient-to-r from-indigo-600 via-blue-600 to-cyan-500 text-white shadow-md shadow-indigo-500/20 hover:shadow-[0_0_20px_rgba(56,189,248,0.45)] hover:-translate-y-0.5 active:translate-y-0',
    secondary:
      'bg-white/80 text-slate-900 border border-slate-200/80 backdrop-blur-md hover:bg-white shadow-sm dark:bg-slate-800/60 dark:text-slate-100 dark:border-cyan-500/20 dark:hover:bg-slate-800/90 dark:hover:border-cyan-400/50',
    ghost:
      'bg-transparent text-slate-600 hover:bg-slate-100/80 dark:text-slate-300 dark:hover:bg-slate-800/60',
    danger:
      'bg-red-50 text-red-600 hover:bg-red-100 border border-red-200 dark:bg-red-950/50 dark:text-red-400 dark:border-red-900/60 dark:hover:bg-red-950/80 dark:hover:border-red-500/50',
  };

  const sizes = {
    sm: 'px-3 py-1.5 text-sm',
    md: 'px-4 py-2',
    lg: 'px-6 py-3 text-lg font-medium',
  };

  return (
    <button
      className={cn(
        'inline-flex items-center justify-center rounded-xl font-medium transition-all duration-200 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-y-0',
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    />
  );
};

// Container card for grouping related content
export const Card = ({
  children,
  className,
  glow = 'cyan',
}: {
  children: React.ReactNode;
  className?: string;
  glow?: 'cyan' | 'gold' | 'none';
}) => {
  const glowClass =
    glow === 'gold' ? 'glow-gold' : glow === 'cyan' ? 'glow-cyan' : '';

  return (
    <div
      className={cn(
        'glass-card rounded-2xl overflow-hidden transition-all duration-300 hover:-translate-y-0.5',
        glowClass,
        className
      )}
    >
      {children}
    </div>
  );
};

// Small status pill (used for task, job, and benefit statuses)
export const Badge = ({
  children,
  variant = 'default',
}: {
  children: React.ReactNode;
  variant?: 'default' | 'success' | 'warning' | 'info';
}) => {
  const variants = {
    default:
      'bg-slate-100 text-slate-700 border border-slate-200 dark:bg-slate-800/80 dark:text-slate-300 dark:border-slate-700',
    success:
      'bg-emerald-100 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-500/30',
    warning:
      'bg-amber-100 text-amber-700 border border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-500/30',
    info:
      'bg-cyan-100 text-cyan-700 border border-cyan-200 dark:bg-cyan-950/60 dark:text-cyan-300 dark:border-cyan-500/30',
  };

  return (
    <span className={cn('px-2.5 py-0.5 rounded-full text-xs font-medium', variants[variant])}>
      {children}
    </span>
  );
};