import React, { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';

export const ThemeToggle: React.FC = () => {
  const [isDark, setIsDark] = useState<boolean>(() => {
    const saved = localStorage.getItem('second-start-theme');
    return saved ? saved === 'dark' : true; // Default to dark mode
  });

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
      localStorage.setItem('second-start-theme', 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem('second-start-theme', 'light');
    }
  }, [isDark]);

  return (
    <button
      onClick={() => setIsDark(!isDark)}
      aria-label="Toggle Dark Mode"
      className="flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-medium
                 bg-slate-200/80 dark:bg-slate-800/80 text-slate-800 dark:text-cyan-300
                 border border-slate-300 dark:border-cyan-500/30
                 hover:shadow-[0_0_15px_rgba(34,211,238,0.3)] transition-all cursor-pointer"
    >
      {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-indigo-600" />}
      <span>{isDark ? 'Light' : 'Dark'}</span>
    </button>
  );
};