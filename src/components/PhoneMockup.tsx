import React from 'react';
import { Wifi, Battery, Signal } from 'lucide-react';

interface PhoneMockupProps {
  children: React.ReactNode;
}

export default function PhoneMockup({ children }: PhoneMockupProps) {
  return (
    <div className="relative mx-auto w-full max-w-[345px] aspect-[9/18.5] bg-slate-900 rounded-[38px] p-2.5 shadow-[0_25px_60px_-15px_rgba(0,0,0,0.8),_0_0_0_1.5px_#1e293b,_inset_0_2px_4px_rgba(255,255,255,0.1)] overflow-hidden">
      {/* Outer physical hardware buttons */}
      <div className="absolute left-[-2px] top-20 w-[3px] h-10 bg-slate-800 rounded-r-sm" />
      <div className="absolute left-[-2px] top-32 w-[3px] h-12 bg-slate-800 rounded-r-sm" />
      <div className="absolute left-[-2px] top-48 w-[3px] h-12 bg-slate-800 rounded-r-sm" />
      <div className="absolute right-[-2px] top-28 w-[3px] h-16 bg-slate-800 rounded-l-sm" />

      {/* Screen Container */}
      <div className="w-full h-full bg-dark-bg rounded-[28px] border-[3px] border-white/5 overflow-hidden relative flex flex-col">
        
        {/* Dynamic Island Notch Frame */}
        <div className="absolute top-1.5 left-1/2 -translate-x-1/2 w-24 h-4 bg-black rounded-full z-40 flex items-center justify-between px-2.5 border border-white/5">
          <div className="w-2.5 h-2.5 rounded-full bg-slate-950/90 relative">
            <div className="absolute left-0.5 top-0.5 w-1.5 h-1.5 rounded-full bg-[#0a1128] opacity-60" />
          </div>
          <div className="w-1 h-1 rounded-full bg-slate-900" />
        </div>

        {/* Mock Top Status bar */}
        <div className="flex justify-between items-center px-6 pt-6 pb-2 text-[9px] font-mono text-slate-400 font-semibold select-none z-30 bg-nav-bg w-full border-b border-white/5">
          <span>09:42</span>
          <div className="flex items-center gap-1">
            <Signal className="w-2.5 h-2.5 text-slate-400" />
            <span>5G</span>
            <Wifi className="w-2.5 h-2.5 text-slate-400" />
            <Battery className="w-2.5 h-2.5 text-brand-green fill-brand-green/20" />
          </div>
        </div>

        {/* Application Content Viewport */}
        <div className="flex-grow overflow-hidden relative">
          {children}
        </div>

        {/* Bottom Home Screen Pill Indicator */}
        <div className="absolute bottom-1 left-1/2 -translate-x-1/2 w-20 h-1 bg-slate-800 rounded-full z-40" />
      </div>

      {/* Internal Glare reflection layer */}
      <div className="absolute top-0 right-0 w-1/2 h-full bg-gradient-to-tr from-transparent via-white/[0.015] to-white/[0.04] pointer-events-none rounded-[38px] z-30" />
    </div>
  );
}
