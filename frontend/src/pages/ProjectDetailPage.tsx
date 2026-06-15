import { useState, useCallback } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useDropzone } from 'react-dropzone';
import {
  ArrowLeft, Upload, ScanLine, Github, FolderGit2,
  Clock, ChevronRight, Shield, Zap, BarChart3,
} from 'lucide-react';
import { projectApi, scanApi } from '../services/api';
import { formatDistanceToNow } from 'date-fns';
import toast from 'react-hot-toast';
import { useSelector } from 'react-redux';
import { RootState } from '../store';

const statusColor: Record<string, string> = {
  completed: 'text-green-400 bg-green-400/10 border-green-400/20',
  running: 'text-blue-400 bg-blue-400/10 border-blue-400/20',
  pending: 'text-yellow-400 bg-yellow-400/10 border-yellow-400/20',
  failed: 'text-red-400 bg-red-400/10 border-red-400/20',
};

export default function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const scanProgress = useSelector((s: RootState) => s.ui.scanProgress);
  const [isUploading, setIsUploading] = useState(false);
  const [branch, setBranch] = useState('main');

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['project', id],
    queryFn: () => projectApi.getOne(id!),
    refetchInterval: 10_000,
  });

  const project = data?.data?.data?.project;
  const recentScans = data?.data?.data?.recentScans || [];

  const onDrop = useCallback(async (accepted: File[]) => {
    const file = accepted[0];
    if (!file) return;
    if (!file.name.endsWith('.zip')) {
      toast.error('Only ZIP files are supported');
      return;
    }
    setIsUploading(true);
    try {
      const form = new FormData();
      form.append('file', file);
      form.append('projectId', id!);
      form.append('branch', branch);
      const { data } = await scanApi.uploadAndScan(form);
      toast.success("Scan started! You'll be notified when complete.");
      refetch();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Upload failed');
    } finally {
      setIsUploading(false);
    }
  }, [id, branch, refetch]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'application/zip': ['.zip'] },
    maxFiles: 1,
    disabled: isUploading,
  });

  if (isLoading) {
    return (
      <div className="animate-pulse space-y-4">
        <div className="h-8 w-64 bg-[#1a2240] rounded" />
        <div className="h-48 bg-[#1a2240] rounded-xl" />
      </div>
    );
  }

  if (!project) return <div className="text-[#6b7db3]">Project not found.</div>;

  const activeScan = Object.entries(scanProgress)[0];

  return (
    <div className="animate-fade-in">
      {/* Header */}
      <div className="flex items-start gap-4 mb-6">
        <Link to="/projects" className="p-2 mt-1 rounded-lg hover:bg-[#1a2240] text-[#6b7db3] hover:text-white transition-colors">
          <ArrowLeft size={18} />
        </Link>
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-surface-600/20 border border-surface-600/30 flex items-center justify-center">
              <FolderGit2 size={16} className="text-surface-400" />
            </div>
            <h1 className="text-xl font-bold text-white">{project.name}</h1>
          </div>
          {project.description && (
            <p className="text-sm text-[#6b7db3] mt-1 ml-12">{project.description}</p>
          )}
        </div>
      </div>

      {/* Score Cards */}
      {(project.qualityScore != null || project.securityScore != null) && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
          {[
            { label: 'Quality Score', value: project.qualityScore, icon: BarChart3, color: 'text-surface-400' },
            { label: 'Security Score', value: project.securityScore, icon: Shield, color: 'text-blue-400' },
            { label: 'Total Scans', value: project.totalScans, icon: ScanLine, color: 'text-purple-400' },
          ].map(({ label, value, icon: Icon, color }) => value != null && (
            <div key={label} className="card p-4">
              <div className="flex items-center gap-2 mb-1">
                <Icon size={13} className={color} />
                <p className="text-xs text-[#6b7db3]">{label}</p>
              </div>
              <p className={`text-2xl font-bold ${value >= 80 ? 'text-green-400' : value >= 60 ? 'text-yellow-400' : 'text-red-400'}`}>
                {value}
              </p>
            </div>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
        {/* Upload Zone */}
        <div className="card p-5">
          <h3 className="text-sm font-semibold text-white mb-1 flex items-center gap-2">
            <Upload size={14} className="text-surface-400" />
            Upload & Scan Code
          </h3>
          <p className="text-xs text-[#6b7db3] mb-4">Upload a ZIP of your codebase for AI-powered review</p>

          <div className="mb-3">
            <label className="label">Branch Name</label>
            <input
              className="input text-sm"
              value={branch}
              onChange={(e) => setBranch(e.target.value)}
              placeholder="main"
            />
          </div>

          <div
            {...getRootProps()}
            className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all ${
              isDragActive
                ? 'border-surface-500 bg-surface-600/10'
                : 'border-[#2a3a6e] hover:border-[#4a5a8a] hover:bg-[#141c35]'
            } ${isUploading ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            <input {...getInputProps()} />
            {isUploading ? (
              <div className="flex flex-col items-center gap-3">
                <div className="w-8 h-8 border-2 border-surface-500/30 border-t-surface-400 rounded-full animate-spin" />
                <p className="text-sm text-[#6b7db3]">Uploading and scanning...</p>
              </div>
            ) : (
              <>
                <Upload size={24} className="mx-auto text-[#4a5a8a] mb-3" />
                <p className="text-sm text-white font-medium">
                  {isDragActive ? 'Drop your ZIP file here' : 'Drag & drop a ZIP file'}
                </p>
                <p className="text-xs text-[#6b7db3] mt-1">or click to browse · Max 50MB</p>
              </>
            )}
          </div>

          {activeScan && (
            <div className="mt-3 p-3 bg-surface-600/10 border border-surface-600/20 rounded-lg">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs text-surface-400 font-medium">Scanning...</span>
                <span className="text-xs text-[#6b7db3]">{activeScan[1].progress}%</span>
              </div>
              <div className="w-full h-1.5 bg-[#2a3a6e] rounded-full overflow-hidden">
                <div
                  className="h-full bg-surface-500 rounded-full transition-all duration-500"
                  style={{ width: `${activeScan[1].progress}%` }}
                />
              </div>
              <p className="text-[10px] text-[#6b7db3] mt-1">{activeScan[1].stage}</p>
            </div>
          )}
        </div>

        {/* GitHub Connect */}
        <div className="card p-5">
          <h3 className="text-sm font-semibold text-white mb-1 flex items-center gap-2">
            <Github size={14} className="text-[#6b7db3]" />
            GitHub Repository
          </h3>
          <p className="text-xs text-[#6b7db3] mb-4">Connect a GitHub repo to scan branches directly</p>

          {project.repositoryUrl ? (
            <div className="p-3 bg-green-500/10 border border-green-500/20 rounded-lg">
              <p className="text-xs text-green-400 font-medium mb-1">Connected</p>
              <a
                href={project.repositoryUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm text-white hover:text-surface-300 transition-colors truncate block"
              >
                {project.repositoryUrl}
              </a>
            </div>
          ) : (
            <div className="text-center py-6 border-2 border-dashed border-[#2a3a6e] rounded-xl">
              <Github size={24} className="mx-auto text-[#4a5a8a] mb-3" />
              <p className="text-sm text-white font-medium mb-1">No repository connected</p>
              <p className="text-xs text-[#6b7db3] mb-3">Connect your GitHub account to import repos</p>
              <button
                onClick={() => window.location.href = '/api/auth/github'}
                className="btn-secondary text-xs px-4 py-1.5 inline-flex items-center gap-2"
              >
                <Github size={13} /> Connect GitHub
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Recent Scans */}
      <div className="card">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#2a3a6e]">
          <h3 className="text-sm font-semibold text-white flex items-center gap-2">
            <ScanLine size={14} className="text-surface-400" />
            Recent Scans
          </h3>
        </div>

        {recentScans.length === 0 ? (
          <div className="py-10 text-center text-[#6b7db3] text-sm">
            No scans yet. Upload your code above to get started.
          </div>
        ) : (
          <div className="divide-y divide-[#2a3a6e]/50">
            {recentScans.map((scan: any) => (
              <Link
                key={scan._id}
                to={`/scans/${scan._id}`}
                className="flex items-center gap-4 px-5 py-3.5 hover:bg-[#1f2a4d] transition-colors"
              >
                <div className="w-8 h-8 rounded-lg bg-[#141c35] flex items-center justify-center flex-shrink-0">
                  <ScanLine size={13} className="text-surface-400" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-medium text-white">{scan.branch || 'main'}</p>
                    <span className={`text-xs px-2 py-0.5 rounded-full border font-medium capitalize ${statusColor[scan.status] || ''}`}>
                      {scan.status}
                    </span>
                  </div>
                  <p className="text-xs text-[#6b7db3] flex items-center gap-1 mt-0.5">
                    <Clock size={10} />
                    {formatDistanceToNow(new Date(scan.createdAt), { addSuffix: true })}
                    {scan.summary && ` · ${scan.summary.totalIssues} issues`}
                  </p>
                </div>
                <div className="flex items-center gap-3 flex-shrink-0">
                  {scan.scores?.overall != null && (
                    <div className="text-right">
                      <span className={`text-sm font-bold ${scan.scores.overall >= 80 ? 'text-green-400' : scan.scores.overall >= 60 ? 'text-yellow-400' : 'text-red-400'}`}>
                        {scan.scores.overall}
                      </span>
                      <p className="text-[10px] text-[#4a5a8a]">score</p>
                    </div>
                  )}
                  <ChevronRight size={14} className="text-[#4a5a8a]" />
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
