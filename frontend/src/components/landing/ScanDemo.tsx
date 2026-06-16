import { useEffect, useRef, useState } from 'react';

interface ScanLine {
  code: string;
  indent?: number;
  issue?: {
    severity: 'critical' | 'high' | 'medium' | 'low';
    label: string;
  };
}

const FILE_NAME = 'src/routes/payments.controller.ts';

const LINES: ScanLine[] = [
  { code: 'import { db } from "../config/database";' },
  { code: '' },
  { code: 'export async function chargeCard(req, res) {' },
  { code: 'const apiKey = "sk_live_51Hc8X9KQ2mN0pTr";', indent: 1, issue: { severity: 'critical', label: 'Hardcoded secret' } },
  { code: '' },
  { code: 'const { userId, amount } = req.body;', indent: 1 },
  { code: 'const user = db.query(', indent: 1 },
  { code: '`SELECT * FROM users WHERE id = ${userId}`', indent: 2, issue: { severity: 'critical', label: 'SQL injection' } },
  { code: ');', indent: 1 },
  { code: '' },
  { code: 'if (user.role == "admin") {', indent: 1, issue: { severity: 'medium', label: 'Loose equality (==)' } },
  { code: 'amount = amount * 0.0;', indent: 2 },
  { code: '}', indent: 1 },
  { code: '' },
  { code: 'for (const txn of user.history) {', indent: 1 },
  { code: 'for (const item of txn.items) {', indent: 2, issue: { severity: 'high', label: 'Nested loop O(n²)' } },
  { code: 'totals.push(item.price);', indent: 3 },
  { code: '}', indent: 2 },
  { code: '}', indent: 1 },
  { code: '' },
  { code: 'return res.json({ status: "charged" });', indent: 1 },
  { code: '}' },
];

const SEVERITY_STYLES: Record<string, { dot: string; text: string; bg: string; border: string }> = {
  critical: { dot: 'bg-red-500', text: 'text-red-400', bg: 'bg-red-500/10', border: 'border-red-500/30' },
  high: { dot: 'bg-orange-500', text: 'text-orange-400', bg: 'bg-orange-500/10', border: 'border-orange-500/30' },
  medium: { dot: 'bg-amber-500', text: 'text-amber-400', bg: 'bg-amber-500/10', border: 'border-amber-500/30' },
  low: { dot: 'bg-emerald-500', text: 'text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/30' },
};

const TOTAL_ISSUES = LINES.filter((l) => l.issue).length;
const FINAL_SCORE = 64;
const CYCLE_MS = 7000;
const SCAN_DURATION_MS = 4200;

export default function ScanDemo() {
  const [revealedCount, setRevealedCount] = useState(0);
  const [beamPos, setBeamPos] = useState(0); // 0 - 1
  const [score, setScore] = useState(FINAL_SCORE);
  const [phase, setPhase] = useState<'scanning' | 'done'>('scanning');
  const prefersReducedMotion = useRef(
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );

  useEffect(() => {
    if (prefersReducedMotion.current) {
      // Show end state immediately, no animation loop
      setRevealedCount(LINES.length);
      setBeamPos(1);
      setScore(FINAL_SCORE);
      setPhase('done');
      return;
    }

    let raf: number;
    const cycleStart = performance.now();

    const tick = (now: number) => {
      const elapsed = (now - cycleStart) % CYCLE_MS;

      if (elapsed < SCAN_DURATION_MS) {
        const progress = elapsed / SCAN_DURATION_MS;
        setBeamPos(progress);
        setPhase('scanning');

        const lineIndex = Math.floor(progress * LINES.length);
        setRevealedCount(Math.min(lineIndex, LINES.length));

        // Animate score counting down to final as scan progresses
        setScore(Math.round(100 - (100 - FINAL_SCORE) * progress));
      } else {
        setBeamPos(1);
        setRevealedCount(LINES.length);
        setScore(FINAL_SCORE);
        setPhase('done');
      }

      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  const scoreColor = score >= 80 ? 'text-emerald-400' : score >= 60 ? 'text-amber-400' : 'text-red-400';

  return (
    <div className="card overflow-hidden border-[#2a3a6e] shadow-2xl shadow-black/40 w-full max-w-xl mx-auto">
      {/* Window chrome */}
      <div className="flex items-center gap-2 px-4 py-2.5 border-b border-[#2a3a6e] bg-[#141c35]">
        <div className="flex gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[#2a3a6e]" />
          <span className="w-2.5 h-2.5 rounded-full bg-[#2a3a6e]" />
          <span className="w-2.5 h-2.5 rounded-full bg-[#2a3a6e]" />
        </div>
        <span className="text-xs font-mono text-[#6b7db3] ml-2">{FILE_NAME}</span>
        <span className="ml-auto flex items-center gap-1.5 text-xs font-mono">
          <span className={`w-1.5 h-1.5 rounded-full ${phase === 'scanning' ? 'bg-surface-400 animate-pulse' : 'bg-emerald-400'}`} />
          <span className={phase === 'scanning' ? 'text-surface-400' : 'text-emerald-400'}>
            {phase === 'scanning' ? 'scanning…' : 'scan complete'}
          </span>
        </span>
      </div>

      {/* Code body */}
      <div className="relative font-mono text-[12px] sm:text-[13px] leading-[1.9] py-3 overflow-hidden">
        {/* Scan beam */}
        <div
          className="absolute left-0 right-0 h-10 pointer-events-none transition-[top] duration-100 ease-linear"
          style={{
            top: `${beamPos * 100}%`,
            background: 'linear-gradient(to bottom, transparent, rgba(59,98,255,0.18), rgba(59,98,255,0.05), transparent)',
            opacity: phase === 'scanning' ? 1 : 0,
          }}
        />
        <div
          className="absolute left-0 right-0 h-px pointer-events-none transition-[top] duration-100 ease-linear"
          style={{
            top: `${beamPos * 100}%`,
            background: 'linear-gradient(to right, transparent, #3b62ff, transparent)',
            boxShadow: '0 0 8px rgba(59,98,255,0.6)',
            opacity: phase === 'scanning' ? 1 : 0,
          }}
        />

        {LINES.map((line, i) => {
          const revealed = i < revealedCount || phase === 'done';
          const showIssue = !!line.issue && revealed;
          const sev = line.issue ? SEVERITY_STYLES[line.issue.severity] : null;

          return (
            <div
              key={i}
              className={`group relative flex items-start gap-3 px-4 transition-colors duration-300 ${
                showIssue ? sev?.bg : ''
              }`}
            >
              <span className="select-none text-[#3a4a7e] w-6 text-right flex-shrink-0">{i + 1}</span>
              <span
                className="whitespace-pre text-[#c2d4ff] flex-1 min-w-0 overflow-hidden"
                style={{ paddingLeft: `${(line.indent || 0) * 1.25}rem` }}
              >
                {line.code || '\u00A0'}
              </span>
              {showIssue && (
                <span
                  className={`flex-shrink-0 hidden sm:flex items-center gap-1.5 text-[10px] font-sans font-medium px-2 py-0.5 rounded-full border ${sev?.border} ${sev?.text} ${sev?.bg} animate-fade-in mr-3`}
                >
                  <span className={`w-1.5 h-1.5 rounded-full ${sev?.dot}`} />
                  {line.issue!.label}
                </span>
              )}
              {showIssue && (
                <span className={`sm:hidden flex-shrink-0 w-1.5 h-1.5 rounded-full mt-2 mr-3 ${sev?.dot} animate-fade-in`} />
              )}
            </div>
          );
        })}
      </div>

      {/* Footer: live score */}
      <div className="flex items-center gap-6 px-4 py-3 border-t border-[#2a3a6e] bg-[#141c35]">
        <div className="flex items-center gap-2">
          <span className="text-xs text-[#6b7db3]">Overall score</span>
          <span className={`text-lg font-display font-bold tabular-nums transition-colors ${scoreColor}`}>{score}</span>
          <span className="text-xs text-[#4a5a8a]">/100</span>
        </div>
        <div className="h-4 w-px bg-[#2a3a6e]" />
        <div className="flex items-center gap-2 text-xs">
          <span className="text-[#6b7db3]">Issues found</span>
          <span className="font-display font-bold text-white tabular-nums">
            {phase === 'done' ? TOTAL_ISSUES : LINES.slice(0, revealedCount).filter((l) => l.issue).length}
          </span>
        </div>
        <div className="ml-auto flex items-center gap-1.5">
          {(['critical', 'high', 'medium', 'low'] as const).map((sev) => {
            const count = LINES.filter((l) => l.issue?.severity === sev).length;
            if (count === 0) return null;
            const visibleCount = LINES.slice(0, phase === 'done' ? LINES.length : revealedCount).filter(
              (l) => l.issue?.severity === sev
            ).length;
            return (
              <span
                key={sev}
                className={`w-2 h-2 rounded-full transition-opacity duration-300 ${SEVERITY_STYLES[sev].dot}`}
                style={{ opacity: visibleCount > 0 ? 1 : 0.15 }}
                title={`${sev}: ${count}`}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}
