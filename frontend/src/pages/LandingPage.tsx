import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import {
  ShieldCheck, ArrowRight, Github, Bug, ShieldAlert, Brain,
  Zap, Radio, MessageSquare, Upload, ScanLine, FileCheck2,
  Check,
} from 'lucide-react';
import { RootState } from '../store';
import ScanDemo from '../components/landing/ScanDemo';

const FEATURES = [
  {
    icon: Bug,
    title: 'Static analysis engine',
    desc: 'Catches unused variables, dead code, oversized functions, and duplicated logic across JavaScript, TypeScript, Python, and Java.',
    color: 'text-blue-400',
    bg: 'bg-blue-400/10',
  },
  {
    icon: ShieldAlert,
    title: 'Security vulnerability scanner',
    desc: 'Flags SQL injection, XSS, CSRF, hardcoded secrets, and weak crypto — each rated critical, high, medium, or low.',
    color: 'text-red-400',
    bg: 'bg-red-400/10',
  },
  {
    icon: Brain,
    title: 'AI code review',
    desc: 'Gemini reads the diff alongside the static analysis output and explains the fix, not just that something is wrong.',
    color: 'text-purple-400',
    bg: 'bg-purple-400/10',
  },
  {
    icon: Zap,
    title: 'Performance analyzer',
    desc: 'Surfaces nested loops, N+1 queries, blocking I/O, and uncleared intervals before they show up in production.',
    color: 'text-amber-400',
    bg: 'bg-amber-400/10',
  },
  {
    icon: Radio,
    title: 'Live scan progress',
    desc: 'Watch issues land in real time over a socket connection as each file is analyzed — no refreshing, no polling.',
    color: 'text-teal-400',
    bg: 'bg-teal-400/10',
  },
  {
    icon: MessageSquare,
    title: 'Chat with your codebase',
    desc: '"How does auth work here?" "Where are the N+1 queries?" Ask in plain language, get answers grounded in your files.',
    color: 'text-green-400',
    bg: 'bg-green-400/10',
  },
];

const STEPS = [
  {
    n: '01',
    icon: Upload,
    title: 'Upload a ZIP or connect GitHub',
    desc: 'Drop in your codebase or link a repository and pick a branch. Files up to 50MB, JS/TS/Python/Java supported.',
  },
  {
    n: '02',
    icon: ScanLine,
    title: 'CodeWatch scans every file',
    desc: 'Static analysis, security checks, and an AI review run together, scoring security, performance, maintainability, and readability.',
  },
  {
    n: '03',
    icon: FileCheck2,
    title: 'Triage issues, ship fixes',
    desc: 'Walk through flagged lines with AI-suggested fixes, mark them resolved, and export a PDF report for the team.',
  },
];

const SCORES = [
  { label: 'Security', value: 64, color: '#f97316' },
  { label: 'Performance', value: 78, color: '#3b62ff' },
  { label: 'Maintainability', value: 71, color: '#a78bfa' },
  { label: 'Readability', value: 85, color: '#34d399' },
];

const LANGUAGES = ['JavaScript', 'TypeScript', 'Python', 'Java'];

export default function LandingPage() {
  const isAuthenticated = useSelector((s: RootState) => s.auth.isAuthenticated);

  return (
    <div className="bg-[#0a0e1a] text-[#e0e9ff] min-h-screen overflow-x-hidden">
      {/* ─── Nav ──────────────────────────────────────────────────────── */}
      <header className="sticky top-0 z-50 border-b border-[#2a3a6e]/60 bg-[#0a0e1a]/80 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link
            to="/"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="flex items-center gap-2.5"
          >
            <div className="w-8 h-8 bg-surface-600 rounded-lg flex items-center justify-center">
              <ShieldCheck size={17} className="text-white" />
            </div>
            <span className="font-display font-semibold text-white text-lg">CodeWatch</span>
          </Link>

          <nav className="hidden md:flex items-center gap-8 text-sm text-[#94b0ff]">
            <a href="#features" className="hover:text-white transition-colors">Features</a>
            <a href="#how-it-works" className="hover:text-white transition-colors">How it works</a>
            <a href="#scores" className="hover:text-white transition-colors">Scoring</a>
          </nav>

          <div className="flex items-center gap-3">
            {isAuthenticated ? (
              <Link to="/dashboard" className="btn-primary text-sm px-4 py-2">
                Go to dashboard
              </Link>
            ) : (
              <>
                <Link to="/login" className="text-sm text-[#94b0ff] hover:text-white transition-colors hidden sm:block">
                  Sign in
                </Link>
                <Link to="/register" className="btn-primary text-sm px-4 py-2 flex items-center gap-1.5">
                  Get started <ArrowRight size={14} />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* ─── Hero ─────────────────────────────────────────────────────── */}
      <section className="relative max-w-6xl mx-auto px-6 pt-16 pb-24 lg:pt-24 lg:pb-32">
        {/* Ambient glow */}
        <div
          className="absolute top-0 left-1/2 -translate-x-1/2 w-[640px] h-[320px] pointer-events-none"
          style={{ background: 'radial-gradient(ellipse at center, rgba(59,98,255,0.12), transparent 70%)' }}
        />

        <div className="relative text-center max-w-3xl mx-auto mb-16">
          <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-surface-400 bg-surface-600/10 border border-surface-600/20 rounded-full px-3 py-1 mb-6">
            <span className="w-1.5 h-1.5 rounded-full bg-surface-400 animate-pulse" />
            Static analysis + AI review
          </div>

          <h1 className="font-display font-semibold text-4xl sm:text-5xl lg:text-6xl text-white leading-[1.1] tracking-tight mb-5">
            Find the bugs<br />before your reviewers do.
          </h1>

          <p className="text-base sm:text-lg text-[#94b0ff] leading-relaxed max-w-xl mx-auto mb-8">
            CodeWatch scans your codebase for security holes, performance traps, and code smells —
            then has AI explain exactly how to fix them, scored and tracked over time.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link to={isAuthenticated ? '/projects' : '/register'} className="btn-primary px-6 py-2.5 text-sm flex items-center gap-2 w-full sm:w-auto justify-center">
              {isAuthenticated ? 'Scan a project' : 'Start scanning free'} <ArrowRight size={15} />
            </Link>
            <a href="#how-it-works" className="btn-secondary px-6 py-2.5 text-sm w-full sm:w-auto text-center">
              See how it works
            </a>
          </div>
        </div>

        {/* Signature element */}
        <div className="relative">
          <ScanDemo />
        </div>

        {/* Language strip */}
        <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-2 mt-12 text-xs font-mono text-[#4a5a8a]">
          <span className="uppercase tracking-wider">One scanner for</span>
          {LANGUAGES.map((lang) => (
            <span key={lang} className="text-[#6b7db3]">{lang}</span>
          ))}
        </div>
      </section>

      {/* ─── Features ─────────────────────────────────────────────────── */}
      <section id="features" className="max-w-6xl mx-auto px-6 py-20 border-t border-[#2a3a6e]/60">
        <div className="max-w-xl mb-12">
          <p className="text-xs font-mono uppercase tracking-wider text-surface-400 mb-3">What it checks</p>
          <h2 className="font-display font-semibold text-3xl sm:text-4xl text-white tracking-tight">
            Six passes, one scan.
          </h2>
          <p className="text-[#94b0ff] mt-3">
            Every upload runs through the same pipeline — no separate tools to configure or wire together.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {FEATURES.map(({ icon: Icon, title, desc, color, bg }) => (
            <div key={title} className="card p-5 hover:border-[#3b62ff]/30 transition-colors">
              <div className={`w-9 h-9 rounded-lg ${bg} flex items-center justify-center mb-4`}>
                <Icon size={17} className={color} />
              </div>
              <h3 className="text-sm font-semibold text-white mb-1.5">{title}</h3>
              <p className="text-sm text-[#6b7db3] leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ─── How it works ─────────────────────────────────────────────── */}
      <section id="how-it-works" className="max-w-6xl mx-auto px-6 py-20 border-t border-[#2a3a6e]/60">
        <div className="max-w-xl mb-12">
          <p className="text-xs font-mono uppercase tracking-wider text-surface-400 mb-3">The flow</p>
          <h2 className="font-display font-semibold text-3xl sm:text-4xl text-white tracking-tight">
            From upload to fix in three steps.
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 lg:gap-6">
          {STEPS.map(({ n, icon: Icon, title, desc }, i) => (
            <div key={n} className="relative">
              <div className="card p-6 h-full">
                <div className="flex items-center justify-between mb-5">
                  <div className="w-10 h-10 rounded-lg bg-surface-600/15 border border-surface-600/25 flex items-center justify-center">
                    <Icon size={18} className="text-surface-400" />
                  </div>
                  <span className="font-display font-bold text-2xl text-[#2a3a6e]">{n}</span>
                </div>
                <h3 className="text-base font-semibold text-white mb-2">{title}</h3>
                <p className="text-sm text-[#6b7db3] leading-relaxed">{desc}</p>
              </div>
              {i < STEPS.length - 1 && (
                <div className="hidden lg:flex absolute top-1/2 -right-3 -translate-y-1/2 z-10 w-6 h-6 items-center justify-center">
                  <ArrowRight size={14} className="text-[#2a3a6e]" />
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* ─── Scoring ──────────────────────────────────────────────────── */}
      <section id="scores" className="max-w-6xl mx-auto px-6 py-20 border-t border-[#2a3a6e]/60">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <div>
            <p className="text-xs font-mono uppercase tracking-wider text-surface-400 mb-3">Every scan, scored</p>
            <h2 className="font-display font-semibold text-3xl sm:text-4xl text-white tracking-tight mb-4">
              Four numbers that track your codebase's health.
            </h2>
            <p className="text-[#94b0ff] leading-relaxed mb-6">
              Security, performance, maintainability, and readability — each 0 to 100, recalculated
              on every scan so you can watch them move as you fix issues.
            </p>
            <ul className="space-y-3">
              {[
                'Severity-weighted: critical issues cost more than style nits',
                'Tracked per project over time, not just per scan',
                'Rolled into one overall score for quick triage',
              ].map((item) => (
                <li key={item} className="flex items-start gap-2.5 text-sm text-[#c2d4ff]">
                  <Check size={16} className="text-emerald-400 mt-0.5 flex-shrink-0" />
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <div className="card p-6">
            <div className="flex items-center justify-between mb-6">
              <span className="text-sm font-semibold text-white">payments.controller.ts</span>
              <span className="text-xs font-mono text-[#6b7db3]">latest scan</span>
            </div>
            <div className="grid grid-cols-2 gap-4">
              {SCORES.map(({ label, value, color }) => (
                <div key={label}>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-xs text-[#6b7db3]">{label}</span>
                    <span className="text-sm font-display font-bold text-white tabular-nums">{value}</span>
                  </div>
                  <div className="h-1.5 bg-[#141c35] rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${value}%`, backgroundColor: color }}
                    />
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-6 pt-5 border-t border-[#2a3a6e] flex items-center justify-between">
              <span className="text-sm text-[#6b7db3]">Overall</span>
              <span className="font-display font-bold text-2xl text-amber-400 tabular-nums">75</span>
            </div>
          </div>
        </div>
      </section>

      {/* ─── Final CTA ────────────────────────────────────────────────── */}
      <section className="max-w-6xl mx-auto px-6 py-20 border-t border-[#2a3a6e]/60">
        <div className="card relative overflow-hidden p-10 sm:p-14 text-center">
          <div
            className="absolute inset-0 pointer-events-none"
            style={{ background: 'radial-gradient(ellipse at top, rgba(59,98,255,0.1), transparent 60%)' }}
          />
          <h2 className="relative font-display font-semibold text-3xl sm:text-4xl text-white tracking-tight mb-3">
            Your next pull request deserves<br className="hidden sm:block" /> a second pair of eyes.
          </h2>
          <p className="relative text-[#94b0ff] mb-7 max-w-md mx-auto">
            Create a free account, upload a ZIP, and get your first scan score in minutes.
          </p>
          <div className="relative flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link to={isAuthenticated ? '/projects' : '/register'} className="btn-primary px-6 py-2.5 text-sm flex items-center gap-2 w-full sm:w-auto justify-center">
              {isAuthenticated ? 'Go to projects' : 'Create free account'} <ArrowRight size={15} />
            </Link>
            <button
              onClick={() => window.location.href = '/api/auth/github'}
              className="btn-secondary px-6 py-2.5 text-sm flex items-center gap-2 w-full sm:w-auto justify-center"
            >
              <Github size={15} /> Continue with GitHub
            </button>
          </div>
        </div>
      </section>

      {/* ─── Footer ───────────────────────────────────────────────────── */}
      <footer className="max-w-6xl mx-auto px-6 py-10 border-t border-[#2a3a6e]/60 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 bg-surface-600 rounded-lg flex items-center justify-center">
            <ShieldCheck size={14} className="text-white" />
          </div>
          <span className="font-display font-semibold text-white text-sm">CodeWatch</span>
        </div>
        <p className="text-xs text-[#4a5a8a]">© {new Date().getFullYear()} CodeWatch. Built for developers who ship.</p>
      </footer>
    </div>
  );
}
