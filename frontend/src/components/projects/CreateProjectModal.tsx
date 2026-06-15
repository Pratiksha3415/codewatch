import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { X, FolderGit2, Upload } from 'lucide-react';
import { projectApi } from '../../services/api';
import toast from 'react-hot-toast';

const LANGUAGES = ['javascript', 'typescript', 'python', 'java'] as const;

export default function CreateProjectModal({ onClose }: { onClose: () => void }) {
  const qc = useQueryClient();
  const [form, setForm] = useState({
    name: '',
    description: '',
    language: [] as string[],
    repositoryUrl: '',
  });

  const mutation = useMutation({
    mutationFn: () => projectApi.create(form),
    onSuccess: () => {
      toast.success('Project created!');
      qc.invalidateQueries({ queryKey: ['projects'] });
      onClose();
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Failed to create project'),
  });

  const toggleLang = (lang: string) => {
    setForm((f) => ({
      ...f,
      language: f.language.includes(lang) ? f.language.filter((l) => l !== lang) : [...f.language, lang],
    }));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative card p-6 w-full max-w-md animate-slide-up">
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-surface-600/20 rounded-lg flex items-center justify-center">
              <FolderGit2 size={16} className="text-surface-400" />
            </div>
            <h2 className="text-base font-semibold text-white">New Project</h2>
          </div>
          <button onClick={onClose} className="p-1 text-[#6b7db3] hover:text-white rounded transition-colors">
            <X size={18} />
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <label className="label">Project Name *</label>
            <input
              className="input"
              placeholder="My Awesome API"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>

          <div>
            <label className="label">Description</label>
            <textarea
              className="input resize-none"
              rows={2}
              placeholder="Brief description..."
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>

          <div>
            <label className="label">Languages *</label>
            <div className="flex flex-wrap gap-2">
              {LANGUAGES.map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => toggleLang(lang)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all capitalize ${
                    form.language.includes(lang)
                      ? 'bg-surface-600/20 border-surface-600/50 text-surface-300'
                      : 'bg-[#141c35] border-[#2a3a6e] text-[#6b7db3] hover:border-[#4a5a8a]'
                  }`}
                >
                  {lang}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="label">GitHub Repository URL</label>
            <input
              className="input"
              placeholder="https://github.com/user/repo"
              value={form.repositoryUrl}
              onChange={(e) => setForm({ ...form, repositoryUrl: e.target.value })}
            />
          </div>
        </div>

        <div className="flex items-center gap-3 mt-6">
          <button onClick={onClose} className="btn-secondary flex-1 text-sm">Cancel</button>
          <button
            onClick={() => mutation.mutate()}
            disabled={!form.name || form.language.length === 0 || mutation.isPending}
            className="btn-primary flex-1 text-sm flex items-center justify-center gap-2"
          >
            {mutation.isPending ? (
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <>
                <Upload size={14} /> Create Project
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
