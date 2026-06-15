import { useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { User, Lock, Bell, Shield } from 'lucide-react';
import { RootState } from '../store';
import { updateUser } from '../store/slices/authSlice';
import { authApi } from '../services/api';
import toast from 'react-hot-toast';

export default function SettingsPage() {
  const user = useSelector((s: RootState) => s.auth.user);
  const dispatch = useDispatch();
  const [name, setName] = useState(user?.name || '');
  const [isSaving, setIsSaving] = useState(false);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      const { data } = await authApi.updateProfile({ name });
      dispatch(updateUser({ name }));
      toast.success('Profile updated');
    } catch {
      toast.error('Failed to update profile');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="animate-fade-in max-w-2xl">
      <div className="page-header">
        <h1 className="page-title">Settings</h1>
        <p className="page-subtitle">Manage your account and preferences</p>
      </div>

      {/* Profile */}
      <div className="card p-6 mb-4">
        <div className="flex items-center gap-2 mb-5">
          <User size={15} className="text-surface-400" />
          <h3 className="text-sm font-semibold text-white">Profile</h3>
        </div>

        <div className="flex items-center gap-4 mb-5">
          <div className="w-14 h-14 rounded-full bg-surface-600/30 flex items-center justify-center text-xl font-bold text-surface-300 flex-shrink-0">
            {user?.avatar ? (
              <img src={user.avatar} alt={user.name} className="w-14 h-14 rounded-full object-cover" />
            ) : (
              user?.name?.charAt(0)
            )}
          </div>
          <div>
            <p className="text-sm font-medium text-white">{user?.name}</p>
            <p className="text-xs text-[#6b7db3]">{user?.email}</p>
            <span className="text-xs capitalize bg-surface-600/20 text-surface-400 border border-surface-600/30 px-2 py-0.5 rounded-full mt-1 inline-block">
              {user?.role?.replace('_', ' ')}
            </span>
          </div>
        </div>

        <form onSubmit={handleSaveProfile} className="space-y-3">
          <div>
            <label className="label">Display Name</label>
            <input className="input" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div>
            <label className="label">Email</label>
            <input className="input opacity-50" value={user?.email} disabled />
            <p className="text-xs text-[#4a5a8a] mt-1">Email cannot be changed</p>
          </div>
          <button type="submit" disabled={isSaving} className="btn-primary text-sm px-4">
            {isSaving ? 'Saving...' : 'Save Changes'}
          </button>
        </form>
      </div>

      {/* Security */}
      <div className="card p-6 mb-4">
        <div className="flex items-center gap-2 mb-5">
          <Shield size={15} className="text-surface-400" />
          <h3 className="text-sm font-semibold text-white">Security</h3>
        </div>
        <div className="space-y-3">
          <div className="flex items-center justify-between py-2">
            <div>
              <p className="text-sm text-white">Two-factor authentication</p>
              <p className="text-xs text-[#6b7db3]">Add an extra layer of security</p>
            </div>
            <span className="text-xs text-[#4a5a8a] bg-[#141c35] px-2 py-1 rounded border border-[#2a3a6e]">Coming soon</span>
          </div>
          <div className="flex items-center justify-between py-2 border-t border-[#2a3a6e]/50">
            <div>
              <p className="text-sm text-white">GitHub Integration</p>
              <p className="text-xs text-[#6b7db3]">
                {user?.githubUsername ? `Connected as @${user.githubUsername}` : 'Not connected'}
              </p>
            </div>
            {!user?.githubUsername && (
              <button
                onClick={() => window.location.href = '/api/auth/github'}
                className="btn-secondary text-xs px-3 py-1.5"
              >
                Connect
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Notifications */}
      <div className="card p-6">
        <div className="flex items-center gap-2 mb-5">
          <Bell size={15} className="text-surface-400" />
          <h3 className="text-sm font-semibold text-white">Notifications</h3>
        </div>
        <div className="space-y-3">
          {[
            { label: 'Scan completed', desc: 'Get notified when a scan finishes', default: true },
            { label: 'Critical vulnerabilities', desc: 'Alert on critical security issues', default: true },
            { label: 'Weekly digest', desc: 'Summary of your project health', default: false },
          ].map(({ label, desc, default: on }) => (
            <div key={label} className="flex items-center justify-between py-2 border-b border-[#2a3a6e]/30 last:border-0">
              <div>
                <p className="text-sm text-white">{label}</p>
                <p className="text-xs text-[#6b7db3]">{desc}</p>
              </div>
              <button
                className={`w-10 h-5 rounded-full relative transition-colors ${on ? 'bg-surface-600' : 'bg-[#2a3a6e]'}`}
              >
                <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-all ${on ? 'left-5' : 'left-0.5'}`} />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
