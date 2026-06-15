import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  Plus, FolderGit2, Search, MoreHorizontal, ScanLine,
  Trash2, Archive, Edit3, Shield, Zap, ExternalLink,
} from 'lucide-react';
import { projectApi } from '../services/api';
import { formatDistanceToNow } from 'date-fns';
import toast from 'react-hot-toast';
import CreateProjectModal from '../components/projects/CreateProjectModal';

export default function ProjectsPage() {
  const [search, setSearch] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [menuOpen, setMenuOpen] = useState<string | null>(null);
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['projects', search],
    queryFn: () => projectApi.getAll({ search: search || undefined }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => projectApi.delete(id),
    onSuccess: () => {
      toast.success('Project deleted');
      qc.invalidateQueries({ queryKey: ['projects'] });
    },
    onError: () => toast.error('Failed to delete project'),
  });

  const projects = data?.data?.data?.projects || [];

  return (
    <div className="animate-fade-in">
      <div className="page-header flex items-start justify-between">
        <div>
          <h1 className="page-title">Projects</h1>
          <p className="page-subtitle">Manage your code repositories and scans</p>
        </div>
        <button onClick={() => setShowCreate(true)} className="btn-primary flex items-center gap-2 text-sm">
          <Plus size={16} /> New Project
        </button>
      </div>

      {/* Search */}
      <div className="relative mb-6 max-w-sm">
        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#6b7db3]" />
        <input
          className="input pl-9 text-sm"
          placeholder="Search projects..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="card p-5 h-44 animate-pulse" />
          ))}
        </div>
      ) : projects.length === 0 ? (
        <EmptyState onCreate={() => setShowCreate(true)} />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {projects.map((project: any) => (
            <ProjectCard
              key={project._id}
              project={project}
              menuOpen={menuOpen === project._id}
              onMenuToggle={() => setMenuOpen(menuOpen === project._id ? null : project._id)}
              onDelete={() => {
                if (confirm('Delete this project and all its data?')) {
                  deleteMutation.mutate(project._id);
                }
                setMenuOpen(null);
              }}
            />
          ))}
        </div>
      )}

      {showCreate && <CreateProjectModal onClose={() => setShowCreate(false)} />}
      {menuOpen && <div className="fixed inset-0 z-30" onClick={() => setMenuOpen(null)} />}
    </div>
  );
}

function ProjectCard({ project, menuOpen, onMenuToggle, onDelete }: any) {
  const langs = (project.language || []).join(', ');
  const qualityColor = project.qualityScore >= 80
    ? 'text-green-400' : project.qualityScore >= 60
    ? 'text-yellow-400' : 'text-red-400';

  return (
    <div className="card p-5 hover:border-[#3b62ff]/40 transition-all duration-200 group relative">
      <div className="flex items-start justify-between mb-3">
        <Link to={`/projects/${project._id}`} className="flex items-center gap-3 min-w-0 flex-1">
          <div className="w-9 h-9 rounded-lg bg-surface-600/20 border border-surface-600/30 flex items-center justify-center flex-shrink-0">
            <FolderGit2 size={16} className="text-surface-400" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-white truncate group-hover:text-surface-300 transition-colors">
              {project.name}
            </h3>
            {langs && <p className="text-xs text-[#6b7db3] truncate">{langs}</p>}
          </div>
        </Link>

        <div className="relative ml-2">
          <button
            onClick={onMenuToggle}
            className="p-1 rounded hover:bg-[#2a3a6e] text-[#6b7db3] hover:text-white transition-colors"
          >
            <MoreHorizontal size={16} />
          </button>
          {menuOpen && (
            <div className="absolute right-0 top-8 w-40 bg-[#1a2240] border border-[#2a3a6e] rounded-lg shadow-xl z-40 overflow-hidden">
              <Link
                to={`/projects/${project._id}`}
                className="flex items-center gap-2 px-3 py-2 text-xs text-[#c2d4ff] hover:bg-[#1f2a4d] transition-colors"
              >
                <Edit3 size={12} /> Edit Project
              </Link>
              <button
                onClick={onDelete}
                className="flex items-center gap-2 px-3 py-2 text-xs text-red-400 hover:bg-red-500/10 w-full transition-colors"
              >
                <Trash2 size={12} /> Delete
              </button>
            </div>
          )}
        </div>
      </div>

      {project.description && (
        <p className="text-xs text-[#6b7db3] mb-3 line-clamp-2">{project.description}</p>
      )}

      {/* Scores */}
      <div className="flex items-center gap-4 mb-3">
        {project.qualityScore != null && (
          <div className="flex items-center gap-1.5">
            <Zap size={11} className={qualityColor} />
            <span className={`text-xs font-semibold ${qualityColor}`}>{project.qualityScore}</span>
            <span className="text-xs text-[#4a5a8a]">quality</span>
          </div>
        )}
        {project.securityScore != null && (
          <div className="flex items-center gap-1.5">
            <Shield size={11} className="text-blue-400" />
            <span className="text-xs font-semibold text-blue-400">{project.securityScore}</span>
            <span className="text-xs text-[#4a5a8a]">security</span>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between pt-3 border-t border-[#2a3a6e]/60">
        <div className="flex items-center gap-1.5 text-xs text-[#4a5a8a]">
          <ScanLine size={11} />
          {project.totalScans} scan{project.totalScans !== 1 ? 's' : ''}
        </div>
        {project.lastScanAt && (
          <span className="text-xs text-[#4a5a8a]">
            {formatDistanceToNow(new Date(project.lastScanAt), { addSuffix: true })}
          </span>
        )}
        {project.repositoryUrl && (
          <a
            href={project.repositoryUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#4a5a8a] hover:text-surface-400 transition-colors"
            onClick={(e) => e.stopPropagation()}
          >
            <ExternalLink size={12} />
          </a>
        )}
      </div>
    </div>
  );
}

function EmptyState({ onCreate }: { onCreate: () => void }) {
  return (
    <div className="card py-16 text-center">
      <div className="w-14 h-14 bg-[#141c35] rounded-2xl flex items-center justify-center mx-auto mb-4">
        <FolderGit2 size={24} className="text-[#2a3a6e]" />
      </div>
      <h3 className="text-white font-semibold mb-2">No projects yet</h3>
      <p className="text-[#6b7db3] text-sm mb-5">Create a project and upload your code for AI-powered review.</p>
      <button onClick={onCreate} className="btn-primary text-sm px-5">
        <Plus size={14} className="inline mr-1.5" />Create your first project
      </button>
    </div>
  );
}
