import { useQuery } from '@tanstack/react-query';
import { useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import {
  FolderGit2, ScanLine, Bug, ShieldAlert,
  TrendingUp, Clock, ChevronRight, Activity,
} from 'lucide-react';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, RadarChart, Radar, PolarGrid,
  PolarAngleAxis, PolarRadiusAxis,
} from 'recharts';
import { projectApi } from '../services/api';
import { RootState } from '../store';
import { formatDistanceToNow } from 'date-fns';

const statusColors: Record<string, string> = {
  completed: 'text-green-400 bg-green-400/10',
  running: 'text-blue-400 bg-blue-400/10',
  pending: 'text-yellow-400 bg-yellow-400/10',
  failed: 'text-red-400 bg-red-400/10',
};

export default function DashboardPage() {
  const user = useSelector((s: RootState) => s.auth.user);

  const { data, isLoading } = useQuery({
    queryKey: ['dashboard'],
    queryFn: () => projectApi.getDashboard(),
    refetchInterval: 30_000,
  });

  const stats = data?.data?.data;

  const statCards = [
    { label: 'Total Projects', value: stats?.totalProjects ?? 0, icon: FolderGit2, color: 'text-blue-400', bg: 'bg-blue-400/10' },
    { label: 'Total Scans', value: stats?.totalScans ?? 0, icon: ScanLine, color: 'text-purple-400', bg: 'bg-purple-400/10' },
    { label: 'Bugs Found', value: stats?.bugsFound ?? 0, icon: Bug, color: 'text-orange-400', bg: 'bg-orange-400/10' },
    { label: 'Vulnerabilities', value: stats?.vulnerabilitiesFound ?? 0, icon: ShieldAlert, color: 'text-red-400', bg: 'bg-red-400/10' },
  ];

  // Mock trend data – in production comes from API
  const trendData = [
    { date: 'Mon', quality: 72, security: 65 },
    { date: 'Tue', quality: 68, security: 70 },
    { date: 'Wed', quality: 75, security: 72 },
    { date: 'Thu', quality: 71, security: 68 },
    { date: 'Fri', quality: 80, security: 78 },
    { date: 'Sat', quality: 82, security: 80 },
    { date: 'Sun', quality: 85, security: 83 },
  ];

  const radarData = [
    { metric: 'Security', value: 82 },
    { metric: 'Performance', value: 74 },
    { metric: 'Maintainability', value: 68 },
    { metric: 'Readability', value: 79 },
    { metric: 'Coverage', value: 55 },
  ];

  return (
    <div className="animate-fade-in">
      {/* Header */}
      <div className="page-header">
        <h1 className="page-title">
          Good {getGreeting()},{' '}
          <span className="text-gradient">{user?.name?.split(' ')[0]}</span>
        </h1>
        <p className="page-subtitle">Here's what's happening with your codebase today.</p>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {statCards.map(({ label, value, icon: Icon, color, bg }) => (
          <div key={label} className="stat-card">
            <div className={`w-10 h-10 rounded-lg ${bg} flex items-center justify-center flex-shrink-0`}>
              <Icon size={18} className={color} />
            </div>
            <div>
              <p className="text-[#6b7db3] text-xs font-medium">{label}</p>
              {isLoading ? (
                <div className="h-7 w-16 bg-[#2a3a6e] rounded animate-pulse mt-1" />
              ) : (
                <p className="text-2xl font-bold text-white">{value.toLocaleString()}</p>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
        {/* Quality Trend */}
        <div className="card p-5 lg:col-span-2">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="text-sm font-semibold text-white">Quality Trend</h3>
              <p className="text-xs text-[#6b7db3] mt-0.5">Last 7 days</p>
            </div>
            <div className="flex items-center gap-4 text-xs">
              <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-surface-400" />Quality</span>
              <span className="flex items-center gap-1.5 text-[#6b7db3]"><span className="w-2 h-2 rounded-full bg-emerald-400" />Security</span>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={180}>
            <AreaChart data={trendData}>
              <defs>
                <linearGradient id="qualityGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3b62ff" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#3b62ff" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="securityGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#2a3a6e" />
              <XAxis dataKey="date" tick={{ fill: '#6b7db3', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis domain={[50, 100]} tick={{ fill: '#6b7db3', fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{ background: '#1a2240', border: '1px solid #2a3a6e', borderRadius: '8px', color: '#e0e9ff', fontSize: 12 }}
                cursor={{ stroke: '#2a3a6e' }}
              />
              <Area type="monotone" dataKey="quality" stroke="#3b62ff" fill="url(#qualityGrad)" strokeWidth={2} dot={false} />
              <Area type="monotone" dataKey="security" stroke="#10b981" fill="url(#securityGrad)" strokeWidth={2} dot={false} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Radar Chart */}
        <div className="card p-5">
          <h3 className="text-sm font-semibold text-white mb-1">Code Health</h3>
          <p className="text-xs text-[#6b7db3] mb-4">Overall metrics</p>
          <ResponsiveContainer width="100%" height={180}>
            <RadarChart data={radarData}>
              <PolarGrid stroke="#2a3a6e" />
              <PolarAngleAxis dataKey="metric" tick={{ fill: '#6b7db3', fontSize: 10 }} />
              <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
              <Radar dataKey="value" stroke="#3b62ff" fill="#3b62ff" fillOpacity={0.2} strokeWidth={2} />
            </RadarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Recent Scans */}
      <div className="card">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#2a3a6e]">
          <div className="flex items-center gap-2">
            <Activity size={16} className="text-surface-400" />
            <h3 className="text-sm font-semibold text-white">Recent Scans</h3>
          </div>
          <Link to="/projects" className="text-xs text-surface-400 hover:text-surface-300 flex items-center gap-1">
            View all <ChevronRight size={12} />
          </Link>
        </div>

        {isLoading ? (
          <div className="p-5 space-y-3">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-12 bg-[#141c35] rounded-lg animate-pulse" />
            ))}
          </div>
        ) : !stats?.recentScans?.length ? (
          <div className="py-12 text-center">
            <ScanLine size={32} className="text-[#2a3a6e] mx-auto mb-3" />
            <p className="text-[#6b7db3] text-sm">No scans yet. Upload a project to get started.</p>
            <Link to="/projects" className="btn-primary mt-4 inline-block text-sm px-4 py-2">
              Create Project
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-[#2a3a6e]/50">
            {stats.recentScans.map((scan: any) => (
              <Link
                key={scan._id}
                to={`/scans/${scan._id}`}
                className="flex items-center gap-4 px-5 py-3.5 hover:bg-[#1f2a4d] transition-colors"
              >
                <div className="w-8 h-8 rounded-lg bg-[#141c35] flex items-center justify-center flex-shrink-0">
                  <ScanLine size={14} className="text-surface-400" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-white truncate">
                    {scan.project?.name || 'Unknown Project'}
                  </p>
                  <p className="text-xs text-[#6b7db3] flex items-center gap-1 mt-0.5">
                    <Clock size={10} />
                    {formatDistanceToNow(new Date(scan.createdAt), { addSuffix: true })}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  {scan.scores?.overall != null && (
                    <ScorePill value={scan.scores.overall} />
                  )}
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium capitalize ${statusColors[scan.status] || 'text-[#6b7db3] bg-[#2a3a6e]'}`}>
                    {scan.status}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function ScorePill({ value }: { value: number }) {
  const color = value >= 80 ? 'text-green-400 bg-green-400/10' : value >= 60 ? 'text-yellow-400 bg-yellow-400/10' : 'text-red-400 bg-red-400/10';
  return (
    <span className={`text-xs font-bold px-2 py-0.5 rounded ${color}`}>
      {value}
    </span>
  );
}

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'morning';
  if (h < 18) return 'afternoon';
  return 'evening';
}
