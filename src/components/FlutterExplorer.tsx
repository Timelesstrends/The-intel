import React, { useState } from 'react';
import { Folder, FileCode, Check, Copy, Terminal, Server, ShieldCheck, Database, Layers } from 'lucide-react';
import { FLUTTER_BLUEPRINT_FILES } from '../data/flutterBlueprint';

export default function FlutterExplorer() {
  const [selectedFile, setSelectedFile] = useState(FLUTTER_BLUEPRINT_FILES[0]);
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(selectedFile.code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="flex flex-col h-full bg-card-bg rounded-3xl border border-white/5 overflow-hidden shadow-[0_20px_50px_rgba(0,0,0,0.6)]">
      {/* Top Title Pane */}
      <div className="px-5 py-4 bg-nav-bg border-b border-white/5 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Terminal className="w-5 h-5 text-brand-green" />
          <div>
            <h2 className="text-sm font-bold text-white leading-none">Flutter Clean codebase</h2>
            <span className="text-[10px] font-mono text-slate-500">FEATURE-FIRST BUSINESS ARCHITECTURE</span>
          </div>
        </div>
        <div className="flex items-center gap-1.5 bg-brand-green/10 border border-brand-green/20 px-2 py-0.5 rounded-full text-[9px] font-mono text-brand-green">
          <Layers className="w-3 h-3" />
          <span>PRODUCTION-READY DART</span>
        </div>
      </div>

      {/* Main Grid Pane */}
      <div className="flex-grow grid grid-cols-1 md:grid-cols-5 overflow-hidden">
        
        {/* Left file directories directory panel */}
        <div className="md:col-span-2 border-r border-white/5 bg-dark-bg/40 overflow-y-auto p-4 space-y-4">
          <div className="space-y-1">
            <span className="text-[9px] font-mono uppercase text-slate-500 tracking-wider">Project Structure Map</span>
            <p className="text-[11px] text-slate-400">Select any source file below to review its clean architecture logic:</p>
          </div>

          <div className="space-y-1">
            {/* Main directories */}
            <div className="flex items-center gap-1.5 text-xs text-slate-400 py-1 px-1.5 font-medium">
              <Folder className="w-4 h-4 text-brand-green/80 fill-brand-green/10" />
              <span>lib/ (Domain & Data Layers)</span>
            </div>

            {/* List entries */}
            <div className="pl-3 space-y-1">
              {FLUTTER_BLUEPRINT_FILES.map((file, idx) => (
                <button
                  key={idx}
                  onClick={() => setSelectedFile(file)}
                  className={`w-full text-left py-2 px-3 rounded-xl flex items-center justify-between text-xs transition duration-150 cursor-pointer ${
                    selectedFile.filePath === file.filePath 
                      ? 'bg-brand-green/10 text-brand-green border border-brand-green/35' 
                      : 'text-slate-400 hover:bg-white/5 hover:text-slate-200 border border-transparent'
                  }`}
                >
                  <div className="flex items-center gap-1.5 truncate">
                    <FileCode className={`w-3.5 h-3.5 ${selectedFile.filePath === file.filePath ? 'text-brand-green' : 'text-slate-500'}`} />
                    <span className="truncate font-mono text-[11px]">{file.fileName}</span>
                  </div>
                  <span className="text-[9px] font-mono text-slate-500 scale-90">{Math.round(file.code.length / 100) / 10}KB</span>
                </button>
              ))}
            </div>
          </div>

          {/* Quick specs section details */}
          <div className="rounded-xl bg-card-bg/60 p-3.5 border border-white/5 space-y-2.5">
            <span className="text-[9px] font-mono uppercase text-slate-500">Framework Requirements</span>
            
            <div className="space-y-1.5 text-[10px]">
              <div className="flex items-center gap-1 text-slate-400">
                <ShieldCheck className="w-3.5 h-3.5 text-brand-green" />
                <span>State management: **Riverpod**</span>
              </div>
              <div className="flex items-center gap-1 text-slate-400">
                <Database className="w-3.5 h-3.5 text-brand-green" />
                <span>Offline persistent: **Hive** (Capped encryption)</span>
              </div>
              <div className="flex items-center gap-1 text-slate-400">
                <Server className="w-3.5 h-3.5 text-brand-green" />
                <span>Backend structure: **Google Firestore**</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Code Display panel */}
        <div className="md:col-span-3 flex flex-col bg-dark-bg overflow-hidden">
          {/* File location bar */}
          <div className="px-4 py-2.5 bg-nav-bg border-b border-white/5 flex items-center justify-between">
            <span className="text-[10px] font-mono text-slate-405">{selectedFile.filePath}</span>
            <button
              onClick={handleCopy}
              className="bg-dark-bg hover:bg-white/5 text-[10px] px-2.5 py-1.5 rounded-lg border border-white/5 flex items-center gap-1.5 text-slate-300 font-mono transition cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3 h-3 text-brand-green" />
                  <span className="text-brand-green">Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3 h-3 text-slate-400" />
                  <span>Copy Code</span>
                </>
              )}
            </button>
          </div>

          {/* Code description banner */}
          <div className="px-4 py-2.5 bg-dark-bg/80 border-b border-white/5 text-[10.5px] text-slate-400 leading-relaxed italic">
            {selectedFile.description}
          </div>

          {/* Source viewport */}
          <pre className="flex-grow overflow-x-auto overflow-y-auto p-4 text-[10.5px] font-mono text-slate-300 bg-dark-bg leading-relaxed selection:bg-brand-green/20 selection:text-white">
            <code>{selectedFile.code}</code>
          </pre>
        </div>

      </div>
    </div>
  );
}
