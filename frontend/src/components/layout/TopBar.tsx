import { useEffect } from 'react';
import { Bell, Search } from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { RootState } from '../../store';
import { setNotifications, markAllRead } from '../../store/slices/notificationSlice';
import { notificationApi } from '../../services/api';
import { formatDistanceToNow } from 'date-fns';
import { useState } from 'react';

export default function TopBar() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const unreadCount = useSelector((s: RootState) => s.notifications.unreadCount);
  const notifications = useSelector((s: RootState) => s.notifications.items);
  const [showNotifs, setShowNotifs] = useState(false);

  const { data } = useQuery({
    queryKey: ['notifications'],
    queryFn: () => notificationApi.getAll({ limit: 10 }),
    refetchInterval: 60_000,
  });

  useEffect(() => {
    if (data?.data?.data) {
      dispatch(setNotifications({
        items: data.data.data.notifications,
        unreadCount: data.data.data.unreadCount,
      }));
    }
  }, [data, dispatch]);

  const handleMarkAllRead = async () => {
    await notificationApi.markAllRead();
    dispatch(markAllRead());
  };

  return (
    <header className="h-14 bg-[#0f1629] border-b border-[#2a3a6e] flex items-center px-6 gap-4 relative z-40">
      {/* Search */}
      <div className="flex-1 max-w-md relative">
        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#6b7db3]" />
        <input
          placeholder="Search projects, scans..."
          className="input pl-9 py-1.5 text-sm w-full"
        />
      </div>

      <div className="flex items-center gap-2 ml-auto">
        {/* Notifications */}
        <div className="relative">
          <button
            onClick={() => setShowNotifs(!showNotifs)}
            className="relative p-2 rounded-lg hover:bg-[#1a2240] text-[#6b7db3] hover:text-white transition-colors"
          >
            <Bell size={18} />
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 w-4 h-4 bg-red-500 rounded-full text-[9px] font-bold text-white flex items-center justify-center">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          {showNotifs && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setShowNotifs(false)} />
              <div className="absolute right-0 top-10 w-80 bg-[#1a2240] border border-[#2a3a6e] rounded-xl shadow-2xl z-50 overflow-hidden">
                <div className="flex items-center justify-between px-4 py-3 border-b border-[#2a3a6e]">
                  <span className="text-sm font-semibold text-white">Notifications</span>
                  {unreadCount > 0 && (
                    <button onClick={handleMarkAllRead} className="text-xs text-surface-400 hover:text-surface-300">
                      Mark all read
                    </button>
                  )}
                </div>
                <div className="max-h-80 overflow-y-auto">
                  {notifications.length === 0 ? (
                    <div className="py-8 text-center text-[#6b7db3] text-sm">No notifications</div>
                  ) : (
                    notifications.map((n) => (
                      <div
                        key={n._id}
                        className={`px-4 py-3 border-b border-[#2a3a6e]/50 last:border-0 cursor-pointer hover:bg-[#1f2a4d] transition-colors ${!n.isRead ? 'bg-surface-600/5' : ''}`}
                      >
                        <div className="flex items-start gap-3">
                          {!n.isRead && (
                            <div className="w-1.5 h-1.5 rounded-full bg-surface-400 mt-1.5 flex-shrink-0" />
                          )}
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-medium text-white">{n.title}</p>
                            <p className="text-xs text-[#6b7db3] mt-0.5 truncate">{n.message}</p>
                            <p className="text-[10px] text-[#4a5a8a] mt-1">
                              {formatDistanceToNow(new Date(n.createdAt), { addSuffix: true })}
                            </p>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
