import { Outlet } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { RootState } from '../../store';
import Sidebar from './Sidebar';
import TopBar from './TopBar';

export default function AppLayout() {
  const collapsed = useSelector((s: RootState) => s.ui.sidebarCollapsed);

  return (
    <div className="flex h-screen bg-[#0a0e1a] overflow-hidden">
      <Sidebar />
      <div
        className="flex-1 flex flex-col overflow-hidden transition-all duration-300"
        style={{ marginLeft: collapsed ? '64px' : '240px' }}
      >
        <TopBar />
        <main className="flex-1 overflow-y-auto p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
