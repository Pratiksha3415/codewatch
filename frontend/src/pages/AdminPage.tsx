// AdminPage.tsx
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Users, FolderGit2, ScanLine, Bug, ShieldAlert, BarChart3 } from 'lucide-react';
import { adminApi } from '../services/api';
import { useSelector } from 'react-redux';
import { RootState } from '../store';
import { Navigate } from 'react-router-dom';
import { formatDistanceToNow } from 'date-fns';
import toast from 'react-hot-toast';

export default function AdminPage() {
  const user = useSelector((s: RootState) => s.auth.user);
  if (user?.role !== 'admin') return <Navigate to="/dashboard" />;

  const qc = useQueryClient();
  const { data: analyticsData } = useQuery({ queryKey: ['admin-analytics'], queryFn: adminApi.getAnalytics });
  const { data: usersData } = useQuery({ queryKey: ['admin-users'], queryFn: () => adminApi.getUsers() });

  const roleMutation = useMutation({
    mutationFn: ({ id, role }: { id: string; role: string }) => adminApi.updateUserRole(id, role),
    onSuccess: () => { toast.success('Role updated'); qc.invalidateQueries({ queryKey: ['admin-users'] }); },
  });

  const toggleMutation = useMutation({
    mutationFn: (id: string) => adminApi.toggleUserActive(id),
    onSuccess: () => { toast.success('User status updated'); qc.invalidateQueries({ queryKey: ['admin-users'] }); },
  });

  const analytics = analyticsData?.data?.data;
  const users = usersData?.data?.data?.users || [];

  const statCards = [
    { label: 'Total Users', value: analytics?.totalUsers ?? 0, icon: Users, color: 'text-blue-400', bg: 'bg-blue-400/10' },
    { label: 'Total Projects', value: analytics?.totalProjects ?? 0, icon: FolderGit2, color: 'text-purple-400', bg: 'bg-purple-400/10' },
    { label: 'Total Scans', value: analytics?.totalScans ?? 0, icon: ScanLine, color: 'text-green-400', bg: 'bg-green-400/10' },
    { label: 'Total Issues', value: analytics?.totalIssues ?? 0, icon: Bug, color: 'text-orange-400', bg: 'bg-orange-400/10' },
    { label: 'Active Today', value: analytics?.activeUsersToday ?? 0, icon: Users, color: 'text-teal-400', bg: 'bg-teal-400/10' },
    { label: 'Scans Today', value: analytics?.scansToday ?? 0, icon: BarChart3, color: 'text-rose-400', bg: 'bg-rose-400/10' },
  ];

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <h1 className="page-title">Admin Panel</h1>
        <p className="page-subtitle">System analytics and user management</p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mb-6">
        {statCards.map(({ label, value, icon: Icon, color, bg }) => (
          <div key={label} className="card p-4 text-center">
            <div className={`w-8 h-8 ${bg} rounded-lg flex items-center justify-center mx-auto mb-2`}>
              <Icon size={15} className={color} />
            </div>
            <p className="text-lg font-bold text-white">{value}</p>
            <p className="text-xs text-[#6b7db3] mt-0.5">{label}</p>
          </div>
        ))}
      </div>

      <div className="card">
        <div className="px-5 py-4 border-b border-[#2a3a6e]">
          <h3 className="text-sm font-semibold text-white">Users</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-[#2a3a6e]/50">
                {['User', 'Role', 'Status', 'Joined', 'Actions'].map((h) => (
                  <th key={h} className="px-5 py-3 text-left text-xs font-medium text-[#6b7db3]">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#2a3a6e]/30">
              {users.map((u: any) => (
                <tr key={u._id} className="hover:bg-[#1f2a4d] transition-colors">
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-full bg-surface-600/30 flex items-center justify-center text-xs font-bold text-surface-300">
                        {u.name.charAt(0)}
                      </div>
                      <div>
                        <p className="text-sm font-medium text-white">{u.name}</p>
                        <p className="text-xs text-[#6b7db3]">{u.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-3">
                    <select
                      value={u.role}
                      onChange={(e) => roleMutation.mutate({ id: u._id, role: e.target.value })}
                      className="bg-[#141c35] border border-[#2a3a6e] text-xs text-white rounded px-2 py-1 capitalize"
                    >
                      <option value="developer">Developer</option>
                      <option value="team_lead">Team Lead</option>
                      <option value="admin">Admin</option>
                    </select>
                  </td>
                  <td className="px-5 py-3">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${u.isActive ? 'bg-green-400/10 text-green-400' : 'bg-red-400/10 text-red-400'}`}>
                      {u.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-xs text-[#6b7db3]">
                    {formatDistanceToNow(new Date(u.createdAt), { addSuffix: true })}
                  </td>
                  <td className="px-5 py-3">
                    <button
                      onClick={() => toggleMutation.mutate(u._id)}
                      className={`text-xs px-2 py-1 rounded border transition-colors ${u.isActive ? 'border-red-500/30 text-red-400 hover:bg-red-500/10' : 'border-green-500/30 text-green-400 hover:bg-green-500/10'}`}
                    >
                      {u.isActive ? 'Deactivate' : 'Activate'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
