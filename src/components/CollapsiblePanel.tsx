import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

export interface CollapsiblePanelProps {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  summary?: React.ReactNode;
  badge?: React.ReactNode;
  icon?: React.ReactNode;
  defaultOpen?: boolean;
  isOpen?: boolean;
  onToggle?: (nextOpen: boolean) => void;
  headerActions?: React.ReactNode;
  className?: string;
  headerClassName?: string;
  contentClassName?: string;
  children: React.ReactNode;
}

export const CollapsiblePanel: React.FC<CollapsiblePanelProps> = ({
  title,
  subtitle,
  summary,
  badge,
  icon,
  defaultOpen = true,
  isOpen,
  onToggle,
  headerActions,
  className = '',
  headerClassName = '',
  contentClassName = '',
  children
}) => {
  const [internalOpen, setInternalOpen] = useState<boolean>(defaultOpen);
  const open = isOpen !== undefined ? isOpen : internalOpen;

  const handleToggle = () => {
    const next = !open;
    if (isOpen === undefined) {
      setInternalOpen(next);
    }
    if (onToggle) {
      onToggle(next);
    }
  };

  return (
    <div
      className={`bg-[#0E131F] border border-white/10 rounded-2xl shadow-md overflow-hidden transition-colors ${className}`}
    >
      {/* Header container uses a sibling layout so headerActions never nest inside a button */}
      <div
        className={`flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-3.5 sm:px-4 py-3 ${
          open ? 'border-b border-white/10' : ''
        } ${headerClassName}`}
      >
        <button
          type="button"
          onClick={handleToggle}
          aria-expanded={open}
          className="flex-1 min-w-0 flex items-center justify-between gap-3 text-left cursor-pointer group focus:outline-none"
        >
          <div className="flex items-start sm:items-center gap-2.5 min-w-0">
            {icon && <div className="shrink-0 mt-0.5 sm:mt-0">{icon}</div>}
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs sm:text-sm font-bold text-white tracking-tight truncate group-hover:text-[#D8B4FE] transition-colors">
                  {title}
                </span>
                {badge}
              </div>
              {subtitle && (
                <p className="text-[11px] text-slate-400 mt-0.5 line-clamp-1">{subtitle}</p>
              )}
              {!open && summary && (
                <div className="text-[11px] font-mono text-slate-300 mt-1 truncate">
                  {summary}
                </div>
              )}
            </div>
          </div>

          <span className="p-1.5 rounded-lg bg-white/[0.04] group-hover:bg-white/[0.08] border border-white/10 text-slate-400 group-hover:text-white transition shrink-0">
            <ChevronDown
              className={`w-4 h-4 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
            />
          </span>
        </button>

        {headerActions && (
          <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
            {headerActions}
          </div>
        )}
      </div>

      {open && (
        <div className={`p-3.5 sm:p-4 animate-fade-in ${contentClassName}`}>
          {children}
        </div>
      )}
    </div>
  );
};
