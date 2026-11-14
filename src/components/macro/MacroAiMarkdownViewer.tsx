import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Layers,
  Shield,
  TrendingDown,
  TrendingUp,
  Zap,
  DollarSign,
  Building2
} from 'lucide-react';

interface MacroAiMarkdownViewerProps {
  content: string;
  className?: string;
  compact?: boolean;
}

/**
 * Cleanly renders AI markdown content into structured institutional UI components.
 * Completely eliminates raw markdown artifacts (###, **, `, ---) and transforms
 * text into clear visual callouts, KPI badges, and structured bullet lists.
 */
export const MacroAiMarkdownViewer: React.FC<MacroAiMarkdownViewerProps> = ({
  content,
  className = '',
  compact = false
}) => {
  if (!content) return null;

  // Split lines and normalize
  const rawLines = content.split('\n');
  const blocks: Array<{
    type: 'h3' | 'h4' | 'meta' | 'bullet' | 'paragraph' | 'divider' | 'callout' | 'phase';
    title?: string;
    body?: string;
    key?: string;
    badge?: string;
    accent?: 'purple' | 'emerald' | 'amber' | 'rose' | 'sky' | 'indigo';
  }> = [];

  for (let i = 0; i < rawLines.length; i++) {
    const line = rawLines[i].trim();
    if (!line) continue;

    if (line === '---' || line === '***') {
      blocks.push({ type: 'divider' });
      continue;
    }

    // Heading 3
    if (line.startsWith('### ')) {
      const cleanHeading = line.replace(/^###\s+/, '').replace(/\*\*/g, '').trim();
      blocks.push({
        type: 'h3',
        title: cleanHeading
      });
      continue;
    }

    // Heading 4
    if (line.startsWith('#### ')) {
      const cleanHeading = line.replace(/^####\s+/, '').replace(/\*\*/g, '').trim();
      let accent: 'purple' | 'emerald' | 'amber' | 'rose' | 'sky' | 'indigo' = 'purple';
      if (/regime|central bank|transmission|monetary/i.test(cleanHeading)) accent = 'indigo';
      else if (/cross-asset|liquidity|playbook|asset/i.test(cleanHeading)) accent = 'emerald';
      else if (/trap|warning|invalidation|risk|headwinds/i.test(cleanHeading)) accent = 'amber';
      else if (/verdict|authorized|pass/i.test(cleanHeading)) accent = 'emerald';
      else if (/volatility|catalysts|timeline/i.test(cleanHeading)) accent = 'sky';

      blocks.push({
        type: 'h4',
        title: cleanHeading,
        accent
      });
      continue;
    }

    // Execution Wave items (e.g. Wave 1 (0–5 min): ... or Phase 1 (0–5 min): ...)
    if (/^-\s*\*\*((?:Wave|Phase)\s*\d+[^:]*)\*\*:\s*(.*)/i.test(line) || /^\*\*((?:Wave|Phase)\s*\d+[^:]*)\*\*:\s*(.*)/i.test(line)) {
      const match = line.match(/(?:-\s*)?\*\*((?:Wave|Phase)\s*\d+[^:]*)\*\*:\s*(.*)/i);
      if (match) {
        blocks.push({
          type: 'phase',
          title: match[1].replace(/[`*]/g, '').trim(),
          body: match[2].replace(/[`*]/g, '').trim()
        });
        continue;
      }
    }

    // Bullet points with bold keys: - **Key:** value
    if (line.startsWith('- ') || line.startsWith('* ')) {
      const stripped = line.replace(/^[-*]\s+/, '');
      const keyValMatch = stripped.match(/^\*\*([^*]+)\*\*:\s*(.*)$/);
      if (keyValMatch) {
        const key = keyValMatch[1].replace(/[`]/g, '').trim();
        const val = keyValMatch[2].replace(/[`]/g, '').trim();
        blocks.push({
          type: 'bullet',
          key,
          body: val
        });
      } else {
        blocks.push({
          type: 'bullet',
          body: stripped.replace(/\*\*/g, '').replace(/[`]/g, '').trim()
        });
      }
      continue;
    }

    // Meta-type lines with multiple key-value pairs separated by |
    if (line.includes('|') && line.includes('**')) {
      blocks.push({
        type: 'meta',
        body: line
      });
      continue;
    }

    // Regular paragraph
    blocks.push({
      type: 'paragraph',
      body: line.replace(/\*\*/g, '').replace(/[`]/g, '').trim()
    });
  }

  // Helper for rendering inline bold or code formatting cleanly
  const renderInlineFormatted = (text: string) => {
    if (!text) return null;
    // Replace backtick-wrapped words with stylized monospace badges
    const parts = text.split(/(`[^`]+`)/g);
    return parts.map((part, idx) => {
      if (part.startsWith('`') && part.endsWith('`')) {
        const val = part.slice(1, -1);
        let colorClass = 'bg-white/10 text-slate-200 border-white/10';
        if (/hawkish|short|sell|bearish/i.test(val)) {
          colorClass = 'bg-rose-500/15 text-rose-300 border-rose-500/30';
        } else if (/dovish|long|buy|bullish|authorized|pass/i.test(val)) {
          colorClass = 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30';
        } else if (/neutral|balanced/i.test(val)) {
          colorClass = 'bg-sky-500/15 text-sky-300 border-sky-500/30';
        }
        return (
          <span
            key={idx}
            className={`inline-block px-1.5 py-0.5 rounded text-[11px] font-mono font-medium border ${colorClass} mx-0.5 align-middle`}
          >
            {val}
          </span>
        );
      }
      return part;
    });
  };

  return (
    <div className={`space-y-3 font-sans ${className}`}>
      {blocks.map((block, idx) => {
        if (block.type === 'divider') {
          return <div key={idx} className="h-px bg-white/10 my-3" />;
        }

        if (block.type === 'h3') {
          return (
            <div
              key={idx}
              className="pt-1 pb-2 border-b border-white/10 flex items-center justify-between"
            >
              <h3 className="text-sm sm:text-base font-bold text-white tracking-tight flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#7C4DFF]" />
                <span>{block.title}</span>
              </h3>
            </div>
          );
        }

        if (block.type === 'h4') {
          const accentColors = {
            purple: 'text-[#B388FF] border-[#7C4DFF]/30 bg-[#7C4DFF]/10',
            emerald: 'text-emerald-300 border-emerald-500/30 bg-emerald-500/10',
            amber: 'text-amber-300 border-amber-500/30 bg-amber-500/10',
            rose: 'text-rose-300 border-rose-500/30 bg-rose-500/10',
            sky: 'text-sky-300 border-sky-500/30 bg-sky-500/10',
            indigo: 'text-indigo-300 border-indigo-500/30 bg-indigo-500/10'
          };
          const currentAccent = block.accent || 'purple';

          return (
            <div key={idx} className="pt-2">
              <div
                className={`inline-flex items-center gap-2 px-2.5 py-1 rounded-lg border text-xs font-semibold ${accentColors[currentAccent]}`}
              >
                <span>{block.title}</span>
              </div>
            </div>
          );
        }

        if (block.type === 'phase') {
          const isPhase1 = block.title?.includes('1');
          const isPhase2 = block.title?.includes('2');
          const borderStyle = isPhase1
            ? 'border-rose-500/30 bg-rose-500/5'
            : isPhase2
            ? 'border-amber-500/30 bg-amber-500/5'
            : 'border-emerald-500/30 bg-emerald-500/5';
          const badgeStyle = isPhase1
            ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
            : isPhase2
            ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
            : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40';

          return (
            <div
              key={idx}
              className={`p-3 rounded-xl border ${borderStyle} flex flex-col sm:flex-row sm:items-start gap-2.5 transition`}
            >
              <div
                className={`px-2 py-0.5 rounded font-mono text-[10px] font-bold tracking-wide uppercase border shrink-0 ${badgeStyle}`}
              >
                {block.title}
              </div>
              <p className="text-xs text-slate-200 leading-relaxed font-sans flex-1">
                {renderInlineFormatted(block.body || '')}
              </p>
            </div>
          );
        }

        if (block.type === 'meta') {
          const parts = (block.body || '').split('|').map((p) => p.trim());
          return (
            <div
              key={idx}
              className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 p-2.5 rounded-xl bg-white/[0.03] border border-white/5"
            >
              {parts.map((p, pIdx) => {
                const cleaned = p.replace(/\*\*/g, '').replace(/`/g, '');
                const colonIdx = cleaned.indexOf(':');
                if (colonIdx > -1) {
                  const label = cleaned.slice(0, colonIdx).trim();
                  const val = cleaned.slice(colonIdx + 1).trim();
                  return (
                    <div key={pIdx} className="space-y-0.5">
                      <span className="text-[10px] text-slate-400 font-mono uppercase tracking-wider block">
                        {label}
                      </span>
                      <span className="text-xs font-semibold text-white font-mono">
                        {val}
                      </span>
                    </div>
                  );
                }
                return (
                  <div key={pIdx} className="text-xs text-slate-300 font-mono">
                    {cleaned}
                  </div>
                );
              })}
            </div>
          );
        }

        if (block.type === 'bullet') {
          const isGold = /gold|xau/i.test(block.key || '');
          const isEquities = /equities|us100|us30|nasdaq|dow|spx/i.test(block.key || '');
          const isDxy = /dollar|dxy|fx|eur|gbp/i.test(block.key || '');
          const isRates = /yield|treasury|rates|2y|10y/i.test(block.key || '');

          return (
            <div
              key={idx}
              className="p-3 rounded-xl bg-white/[0.02] hover:bg-white/[0.04] border border-white/5 transition space-y-1"
            >
              {block.key && (
                <div className="flex items-center gap-2">
                  <div className="w-1.5 h-1.5 rounded-full bg-[#B388FF]" />
                  <span className="text-xs font-bold text-white tracking-wide">
                    {block.key}
                  </span>
                </div>
              )}
              <p className="text-xs text-slate-300 leading-relaxed font-sans pl-3.5">
                {renderInlineFormatted(block.body || '')}
              </p>
            </div>
          );
        }

        // Standard paragraph
        return (
          <p key={idx} className="text-xs text-slate-300 leading-relaxed font-sans">
            {renderInlineFormatted(block.body || '')}
          </p>
        );
      })}
    </div>
  );
};
