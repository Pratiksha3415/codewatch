import { NavLink, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  LayoutDashboard, FolderGit2, ScanLine, FileText,
  Settings, ShieldCheck, ChevronLeft, ChevronRight,
  Users, LogOut, Zap,
} from 'lucide-react';
import { RootState } from '../../store';
import { toggleSidebar } from '../../store/slices/uiSlice';
import { logout } from '../../store/slices/authSlice';
import { authApi } from '../../services/api';
import toast from 'react-hot-toast';

const navItems = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/projects', label: 'Projects', icon: FolderGit2 },
  { to: '/reports', label: 'Reports', icon: FileText },
];

const bottomItems = [
  { to: '/settings', label: 'Settings', icon: Settings },
];

export default function Sidebar() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const collapsed = useSelector((s: RootState) => s.ui.sidebarCollapsed);
  const user = useSelector((s: RootState) => s.auth.user);

  const handleLogout = async () => {
    try {
      await authApi.logout();
    }catch(err){
       console.error(err);
}
    dispatch(logout());
    navigate('/login');
    toast.success('Logged out');
  };

  return (
    <aside
      className="fixed left-0 top-0 h-full bg-[#0f1629] border-r border-[#2a3a6e] flex flex-col z-50 transition-all duration-300"
      style={{ width: collapsed ? '64px' : '240px' }}
    >
      {/* Logo */}
      <div className="flex items-center gap-3 px-4 py-5 border-b border-[#2a3a6e]">
        <div className="w-8 h-8 bg-surface-600 rounded-lg flex items-center justify-center flex-shrink-0">
          <ShieldCheck size={18} className="text-white" />
        </div>
        {!collapsed && (
          <div>
            <span className="font-bold text-white text-sm">CodeWatch</span>
            <p className="text-[10px] text-[#6b7db3]">Code Review AI</p>
          </div>
        )}
      </div>

      {/* Nav */}
      <nav className="flex-1 px-2 py-4 space-y-1 overflow-y-auto">
        {navItems.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `nav-item ${isActive ? 'nav-item-active' : 'nav-item-inactive'}`
            }
            title={collapsed ? label : undefined}
          >
            <Icon size={18} className="flex-shrink-0" />
            {!collapsed && <span>{label}</span>}
          </NavLink>
        ))}

        {user?.role === 'admin' && (
          <NavLink
            to="/admin"
            className={({ isActive }) => `nav-item ${isActive ? 'nav-item-active' : 'nav-item-inactive'}`}
            title={collapsed ? 'Admin' : undefined}
          >
            <Users size={18} className="flex-shrink-0" />
            {!collapsed && <span>Admin</span>}
          </NavLink>
        )}

        {/* Scan indicator */}
        <ScanProgressIndicator collapsed={collapsed} />
      </nav>

      {/* Bottom */}
      <div className="px-2 py-3 border-t border-[#2a3a6e] space-y-1">
        {bottomItems.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) => `nav-item ${isActive ? 'nav-item-active' : 'nav-item-inactive'}`}
            title={collapsed ? label : undefined}
          >
            <Icon size={18} className="flex-shrink-0" />
            {!collapsed && <span>{label}</span>}
          </NavLink>
        ))}

        {/* User info */}
        {!collapsed && user && (
          <div className="flex items-center gap-2 px-3 py-2 mt-2 rounded-lg bg-[#141c35]">
            <div className="w-7 h-7 rounded-full bg-surface-600 flex items-center justify-center text-xs font-bold flex-shrink-0">
              {user.avatar ? (
                <img src={user.avatar} alt={user.name} className="w-7 h-7 rounded-full object-cover" />
              ) : (
                user.name.charAt(0).toUpperCase()
              )}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium text-white truncate">{user.name}</p>
              <p className="text-[10px] text-[#6b7db3] capitalize">{user.role.replace('_', ' ')}</p>
            </div>
          </div>
        )}

        <button
          onClick={handleLogout}
          className="nav-item nav-item-inactive w-full text-red-400 hover:text-red-300 hover:bg-red-500/10"
          title={collapsed ? 'Logout' : undefined}
        >
          <LogOut size={18} className="flex-shrink-0" />
          {!collapsed && <span>Log Out</span>}
        </button>
      </div>

      {/* Collapse toggle */}
      <button
        onClick={() => dispatch(toggleSidebar())}
        className="absolute -right-3 top-20 w-6 h-6 bg-[#2a3a6e] rounded-full flex items-center justify-center hover:bg-surface-600 transition-colors z-10"
      >
        {collapsed ? <ChevronRight size={12} /> : <ChevronLeft size={12} />}
      </button>
    </aside>
  );
}

function ScanProgressIndicator({ collapsed }: { collapsed: boolean }) {
  const scanProgress = useSelector((s: RootState) => s.ui.scanProgress);
  const entries = Object.entries(scanProgress);
  if (entries.length === 0) return null;

  const [, { progress, stage }] = entries[0];

  return (
    <div className={`mt-2 px-3 py-2.5 rounded-lg bg-surface-600/10 border border-surface-600/20 ${collapsed ? 'px-2' : ''}`}>
      {!collapsed && (
        <>
          <div className="flex items-center gap-2 mb-1.5">
            <Zap size={12} className="text-surface-400 animate-pulse" />
            <span className="text-xs text-surface-400 font-medium">Scanning...</span>
            <span className="text-xs text-[#6b7db3] ml-auto">{progress}%</span>
          </div>
          <div className="w-full h-1 bg-[#2a3a6e] rounded-full overflow-hidden">
            <div
              className="h-full bg-surface-500 rounded-full transition-all duration-500"
              style={{ width: `${progress}%` }}
            />
          </div>
          <p className="text-[10px] text-[#6b7db3] mt-1 truncate">{stage}</p>
        </>
      )}
      {collapsed && <Zap size={16} className="text-surface-400 animate-pulse mx-auto" />}
    </div>
  );
}
