import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft, Bug, ShieldAlert, Zap, Wrench, FileCode,
  ChevronDown, ChevronRight, CheckCircle, MessageSquare,
  Download, Brain, Filter, BarChart3, Code2,
} from 'lucide-react';
import { scanApi, reportApi, chatApi } from '../services/api';
import { formatDistanceToNow, formatDuration, intervalToDuration } from 'date-fns';
import toast from 'react-hot-toast';
import {
  PieChart, Pie, Cell, Tooltip, ResponsiveContainer, BarChart, Bar, XAxis, YAxis,
} from 'recharts';

const severityBadge = (s: string) => {
  const map: Record<string, string> = {
    critical: 'badge-critical',
    high: 'badge-high',
    medium: 'badge-medium',
    low: 'badge-low',
    info: 'badge-info',
  };
  return map[s] || 'badge-info';
};

const typeIcon: Record<string, any> = {
  bug: Bug,
  security: ShieldAlert,
  performance: Zap,
  maintainability: Wrench,
  style: FileCode,
};

const PIE_COLORS = ['#dc2626', '#ea580c', '#d97706', '#65a30d', '#6b7280'];

export default function ScanDetailPage() {
  const { id } = useParams<{ id: string }>();
  const qc = useQueryClient();
  const [activeSeverity, setActiveSeverity] = useState<string>('');
  const [activeType, setActiveType] = useState<string>('');
  const [activeTab, setActiveTab] = useState<'issues' | 'ai' | 'chat'>('issues');
  const [expandedIssue, setExpandedIssue] = useState<string | null>(null);
  const [chatMessages, setChatMessages] = useState<Array<{ role: 'user' | 'assistant'; content: string }>>([]);
  const [chatInput, setChatInput] = useState('');
  const [isChatLoading, setIsChatLoading] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ['scan', id, activeSeverity, activeType],
    queryFn: () =>
      scanApi.getOne(id!, {
        severity: activeSeverity || undefined,
        type: activeType || undefined,
        limit: 50,
      }),
  });

  const resolveMutation = useMutation({
    mutationFn: (issueId: string) => scanApi.resolveIssue(issueId),
    onSuccess: () => {
      toast.success('Issue resolved');
      qc.invalidateQueries({ queryKey: ['scan', id] });
    },
  });

  const reportMutation = useMutation({
    mutationFn: () => reportApi.generate(id!),
    onSuccess: (res) => {
      const b64 = res.data.data.pdfBase64;
      const url = `data:application/pdf;base64,${b64}`;
      const a = document.createElement('a');
      a.href = url;
      a.download = `scan-report-${id}.pdf`;
      a.click();
      toast.success('Report downloaded');
    },
    onError: () => toast.error('Failed to generate report'),
  });

  const handleChat = async () => {
    if (!chatInput.trim()) return;
    const userMsg = chatInput;
    setChatInput('');
    setChatMessages((m) => [...m, { role: 'user', content: userMsg }]);
    setIsChatLoading(true);
    try {
      const { data } = await chatApi.sendMessage(id!, userMsg, chatMessages.map((m) => ({ role: m.role === 'assistant' ? 'model' : m.role, content: m.content })));
      setChatMessages((m) => [...m, { role: 'assistant', content: data.data.response }]);
    } catch {
      toast.error('AI chat unavailable');
    } finally {
      setIsChatLoading(false);
    }
  };

  const scan = data?.data?.data?.scan;
  const issues = data?.data?.data?.issues || [];

  if (isLoading) {
    return (
      <div className="animate-pulse space-y-4">
        <div className="h-8 w-48 bg-[#1a2240] rounded" />
        <div className="h-32 bg-[#1a2240] rounded-xl" />
        <div className="h-64 bg-[#1a2240] rounded-xl" />
      </div>
    );
  }

  if (!scan) return <div className="text-[#6b7db3]">Scan not found.</div>;

  const severityCounts = [
    { name: 'Critical', value: scan.summary.critical, color: '#dc2626' },
    { name: 'High', value: scan.summary.high, color: '#ea580c' },
    { name: 'Medium', value: scan.summary.medium, color: '#d97706' },
    { name: 'Low', value: scan.summary.low, color: '#65a30d' },
  ].filter((d) => d.value > 0);

  const scoreData = [
    { name: 'Security', value: scan.scores.security },
    { name: 'Performance', value: scan.scores.performance },
    { name: 'Maintainability', value: scan.scores.maintainability },
    { name: 'Readability', value: scan.scores.readability },
  ];

  const durationStr = scan.duration
    ? formatDuration(intervalToDuration({ start: 0, end: scan.duration }))
    : '-';

  return (
    <div className="animate-fade-in">
      {/* Header */}
      <div className="flex items-center gap-4 mb-6">
        <Link to={`/projects/${(scan.project as any)?._id}`} className="p-2 rounded-lg hover:bg-[#1a2240] text-[#6b7db3] hover:text-white transition-colors">
          <ArrowLeft size={18} />
        </Link>
        <div className="flex-1">
          <h1 className="page-title">{(scan.project as any)?.name} — Scan Report</h1>
          <p className="page-subtitle">
            {formatDistanceToNow(new Date(scan.createdAt), { addSuffix: true })}
            {scan.branch && ` · ${scan.branch}`}
            {scan.duration && ` · ${durationStr}`}
          </p>
        </div>
        <button
          onClick={() => reportMutation.mutate()}
          disabled={reportMutation.isPending}
          className="btn-secondary text-sm flex items-center gap-2"
        >
          {reportMutation.isPending ? <div className="w-4 h-4 border-2 border-current/30 border-t-current rounded-full animate-spin" /> : <Download size={14} />}
          Export PDF
        </button>
      </div>

      {/* Score Overview */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 mb-6">
        <ScoreCard label="Overall" value={scan.scores.overall} large />
        {scoreData.map(({ name, value }) => <ScoreCard key={name} label={name} value={value} />)}
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
        {[
          { label: 'Files Scanned', value: scan.filesScanned },
          { label: 'Lines of Code', value: scan.linesScanned.toLocaleString() },
          { label: 'Total Issues', value: scan.summary.totalIssues },
          { label: 'Critical/High', value: scan.summary.critical + scan.summary.high },
        ].map(({ label, value }) => (
          <div key={label} className="card p-4">
            <p className="text-xs text-[#6b7db3]">{label}</p>
            <p className="text-xl font-bold text-white mt-1">{value}</p>
          </div>
        ))}
      </div>

      {/* Charts + Tabs */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
        {/* Severity Pie */}
        {severityCounts.length > 0 && (
          <div className="card p-5">
            <h3 className="text-sm font-semibold text-white mb-3">Issues by Severity</h3>
            <ResponsiveContainer width="100%" height={150}>
              <PieChart>
                <Pie data={severityCounts} cx="50%" cy="50%" innerRadius={40} outerRadius={60} dataKey="value" paddingAngle={3}>
                  {severityCounts.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                </Pie>
                <Tooltip contentStyle={{ background: '#1a2240', border: '1px solid #2a3a6e', borderRadius: '8px', fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
            <div className="space-y-1.5 mt-2">
              {severityCounts.map(({ name, value, color }) => (
                <div key={name} className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full" style={{ background: color }} />
                    <span className="text-[#6b7db3]">{name}</span>
                  </span>
                  <span className="font-medium text-white">{value}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Scores Bar */}
        <div className="card p-5 lg:col-span-2">
          <h3 className="text-sm font-semibold text-white mb-3">Score Breakdown</h3>
          <ResponsiveContainer width="100%" height={150}>
            <BarChart data={scoreData} layout="vertical">
              <XAxis type="number" domain={[0, 100]} tick={{ fill: '#6b7db3', fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis dataKey="name" type="category" tick={{ fill: '#6b7db3', fontSize: 11 }} axisLine={false} tickLine={false} width={90} />
              <Tooltip contentStyle={{ background: '#1a2240', border: '1px solid #2a3a6e', borderRadius: '8px', fontSize: 12 }} />
              <Bar dataKey="value" fill="#3b62ff" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Tabs */}
      <div className="card overflow-hidden">
        <div className="flex items-center border-b border-[#2a3a6e]">
          {[
            { id: 'issues', label: `Issues (${scan.summary.totalIssues})`, icon: Bug },
            { id: 'ai', label: 'AI Review', icon: Brain },
            { id: 'chat', label: 'Chat', icon: MessageSquare },
          ].map(({ id: tabId, label, icon: Icon }) => (
            <button
              key={tabId}
              onClick={() => setActiveTab(tabId as any)}
              className={`flex items-center gap-2 px-5 py-3.5 text-sm font-medium border-b-2 transition-colors ${
                activeTab === tabId
                  ? 'border-surface-500 text-white'
                  : 'border-transparent text-[#6b7db3] hover:text-white'
              }`}
            >
              <Icon size={14} />
              {label}
            </button>
          ))}
        </div>

        {/* Issues Tab */}
        {activeTab === 'issues' && (
          <div>
            {/* Filters */}
            <div className="flex items-center gap-3 px-5 py-3 border-b border-[#2a3a6e]/50 flex-wrap">
              <Filter size={13} className="text-[#6b7db3]" />
              <div className="flex gap-2 flex-wrap">
                {['', 'critical', 'high', 'medium', 'low'].map((s) => (
                  <button
                    key={s}
                    onClick={() => setActiveSeverity(s)}
                    className={`text-xs px-2.5 py-1 rounded-lg border capitalize transition-all ${
                      activeSeverity === s
                        ? 'border-surface-500 text-surface-300 bg-surface-600/10'
                        : 'border-[#2a3a6e] text-[#6b7db3] hover:border-[#4a5a8a]'
                    }`}
                  >
                    {s || 'All'}
                  </button>
                ))}
              </div>
              <div className="h-4 w-px bg-[#2a3a6e]" />
              <div className="flex gap-2 flex-wrap">
                {['', 'bug', 'security', 'performance', 'maintainability'].map((t) => (
                  <button
                    key={t}
                    onClick={() => setActiveType(t)}
                    className={`text-xs px-2.5 py-1 rounded-lg border capitalize transition-all ${
                      activeType === t
                        ? 'border-surface-500 text-surface-300 bg-surface-600/10'
                        : 'border-[#2a3a6e] text-[#6b7db3] hover:border-[#4a5a8a]'
                    }`}
                  >
                    {t || 'All types'}
                  </button>
                ))}
              </div>
            </div>

            {issues.length === 0 ? (
              <div className="py-12 text-center text-[#6b7db3]">No issues match your filters.</div>
            ) : (
              <div className="divide-y divide-[#2a3a6e]/50">
                {issues.map((issue: any) => {
                  const Icon = typeIcon[issue.type] || Bug;
                  const isExpanded = expandedIssue === issue._id;
                  return (
                    <div key={issue._id} className={`transition-colors ${issue.isResolved ? 'opacity-50' : ''}`}>
                      <div
                        className="flex items-start gap-4 px-5 py-3.5 cursor-pointer hover:bg-[#1f2a4d]"
                        onClick={() => setExpandedIssue(isExpanded ? null : issue._id)}
                      >
                        <Icon size={15} className="text-[#6b7db3] mt-0.5 flex-shrink-0" />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className={severityBadge(issue.severity)}>{issue.severity}</span>
                            <span className="text-sm font-medium text-white">{issue.title}</span>
                            {issue.isResolved && (
                              <span className="badge-info">resolved</span>
                            )}
                          </div>
                          <p className="text-xs text-[#6b7db3] mt-0.5 font-mono">
                            {issue.filePath}:{issue.lineStart}
                          </p>
                        </div>
                        {isExpanded ? <ChevronDown size={14} className="text-[#6b7db3] mt-1 flex-shrink-0" /> : <ChevronRight size={14} className="text-[#6b7db3] mt-1 flex-shrink-0" />}
                      </div>

                      {isExpanded && (
                        <div className="px-5 pb-4 ml-9 border-t border-[#2a3a6e]/50 pt-3">
                          <p className="text-sm text-[#c2d4ff] mb-3">{issue.description}</p>
                          {issue.codeSnippet && (
                            <pre className="bg-[#0a0e1a] border border-[#2a3a6e] rounded-lg p-3 text-xs font-mono text-[#94b0ff] overflow-x-auto mb-3">
                              {issue.codeSnippet}
                            </pre>
                          )}
                          {issue.suggestion && (
                            <div className="bg-green-500/10 border border-green-500/20 rounded-lg px-3 py-2 mb-3">
                              <p className="text-xs text-green-400"><span className="font-semibold">Fix:</span> {issue.suggestion}</p>
                            </div>
                          )}
                          {!issue.isResolved && (
                            <button
                              onClick={() => resolveMutation.mutate(issue._id)}
                              disabled={resolveMutation.isPending}
                              className="flex items-center gap-1.5 text-xs text-green-400 hover:text-green-300 transition-colors"
                            >
                              <CheckCircle size={13} /> Mark as resolved
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* AI Review Tab */}
        {activeTab === 'ai' && (
          <div className="p-5">
            {!scan.aiReview ? (
              <div className="text-center py-8 text-[#6b7db3]">AI review not available for this scan.</div>
            ) : (
              <div className="space-y-5">
                <div className="p-4 bg-surface-600/10 border border-surface-600/20 rounded-xl">
                  <div className="flex items-center gap-2 mb-2">
                    <Brain size={15} className="text-surface-400" />
                    <h4 className="text-sm font-semibold text-white">Summary</h4>
                  </div>
                  <p className="text-sm text-[#c2d4ff]">{scan.aiReview.summary}</p>
                </div>

                {/* AI Scores */}
                <div className="grid grid-cols-3 gap-3">
                  {[
                    { label: 'Maintainability', value: scan.aiReview.maintainabilityScore },
                    { label: 'Readability', value: scan.aiReview.readabilityScore },
                    { label: 'Performance', value: scan.aiReview.performanceScore },
                  ].map(({ label, value }) => (
                    <div key={label} className="card p-3 text-center">
                      <p className="text-xs text-[#6b7db3] mb-1">{label}</p>
                      <p className={`text-2xl font-bold ${value >= 80 ? 'text-green-400' : value >= 60 ? 'text-yellow-400' : 'text-red-400'}`}>{value}</p>
                    </div>
                  ))}
                </div>

                <AISection title="Security Recommendations" icon="🔒" items={scan.aiReview.securityRecommendations} />
                <AISection title="Refactoring Suggestions" icon="🔧" items={scan.aiReview.refactoringSuggestions} />
                <AISection title="Performance Improvements" icon="⚡" items={scan.aiReview.performanceImprovements} />
                <AISection title="Best Practices" icon="✨" items={scan.aiReview.bestPractices} />
                <AISection title="Code Smells" icon="🐛" items={scan.aiReview.codeSmells} />
              </div>
            )}
          </div>
        )}

        {/* Chat Tab */}
        {activeTab === 'chat' && (
          <div className="flex flex-col h-96">
            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {chatMessages.length === 0 && (
                <div className="text-center py-8">
                  <MessageSquare size={28} className="text-[#2a3a6e] mx-auto mb-3" />
                  <p className="text-sm text-[#6b7db3]">Ask anything about this codebase</p>
                  <div className="flex flex-wrap gap-2 justify-center mt-3">
                    {['Explain authentication flow', 'Find security vulnerabilities', 'How to optimize performance?'].map((q) => (
                      <button key={q} onClick={() => setChatInput(q)} className="text-xs text-surface-400 bg-surface-600/10 border border-surface-600/20 px-3 py-1.5 rounded-lg hover:bg-surface-600/20 transition-colors">
                        {q}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {chatMessages.map((m, i) => (
                <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[80%] rounded-xl px-4 py-2.5 text-sm ${m.role === 'user' ? 'bg-surface-600 text-white' : 'bg-[#141c35] border border-[#2a3a6e] text-[#c2d4ff]'}`}>
                    <pre className="whitespace-pre-wrap font-sans">{m.content}</pre>
                  </div>
                </div>
              ))}
              {isChatLoading && (
                <div className="flex justify-start">
                  <div className="bg-[#141c35] border border-[#2a3a6e] rounded-xl px-4 py-3">
                    <div className="flex gap-1">
                      {[...Array(3)].map((_, i) => (
                        <div key={i} className="w-1.5 h-1.5 bg-surface-400 rounded-full animate-bounce" style={{ animationDelay: `${i * 0.15}s` }} />
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
            <div className="border-t border-[#2a3a6e] p-4 flex gap-3">
              <input
                className="input flex-1 text-sm"
                placeholder="Ask about the codebase..."
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && handleChat()}
                disabled={isChatLoading}
              />
              <button onClick={handleChat} disabled={!chatInput.trim() || isChatLoading} className="btn-primary text-sm px-4">
                Send
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function ScoreCard({ label, value, large }: { label: string; value: number; large?: boolean }) {
  const color = value >= 80 ? 'text-green-400' : value >= 60 ? 'text-yellow-400' : 'text-red-400';
  return (
    <div className={`card p-4 text-center ${large ? 'border-surface-600/30' : ''}`}>
      <p className="text-xs text-[#6b7db3] mb-1">{label}</p>
      <p className={`font-bold ${large ? 'text-3xl' : 'text-xl'} ${color}`}>{value}</p>
      <div className="w-full h-1 bg-[#2a3a6e] rounded-full mt-2 overflow-hidden">
        <div className={`h-full rounded-full transition-all ${value >= 80 ? 'bg-green-400' : value >= 60 ? 'bg-yellow-400' : 'bg-red-400'}`} style={{ width: `${value}%` }} />
      </div>
    </div>
  );
}

function AISection({ title, icon, items }: { title: string; icon: string; items: string[] }) {
  if (!items || items.length === 0) return null;
  return (
    <div>
      <h4 className="text-sm font-semibold text-white mb-2 flex items-center gap-2">
        <span>{icon}</span> {title}
      </h4>
      <ul className="space-y-1.5">
        {items.map((item, i) => (
          <li key={i} className="flex items-start gap-2 text-sm text-[#94b0ff]">
            <span className="text-[#4a5a8a] mt-0.5 flex-shrink-0">•</span>
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}
