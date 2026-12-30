import { io, Socket } from 'socket.io-client';
import { store } from '../store';
import { addNotification } from '../store/slices/notificationSlice';
import { setScanProgress, clearScanProgress } from '../store/slices/uiSlice';
import toast from 'react-hot-toast';

let socket: Socket | null = null;

export const connectSocket = (token: string): Socket => {
  if (socket?.connected) return socket;

  socket = io(import.meta.env.VITE_SOCKET_URL || '/', {
    auth: { token },
    transports: ['websocket', 'polling'],
    reconnectionAttempts: 5,
    reconnectionDelay: 1000,
  });

  socket.on('connect', () => console.log('Socket connected:', socket?.id));
  socket.on('disconnect', (reason) => console.log('Socket disconnected:', reason));
  socket.on('connect_error', (err) => console.error('Socket error:', err.message));

  // ─── Scan Events ────────────────────────────────────────────────────────────
  socket.on('SCAN_STARTED', ({ projectName }: { scanId: string; projectId: string; projectName: string }) => {
    toast.loading(`Scanning ${projectName}...`, { id: 'scan-toast' });
  });

  socket.on('SCAN_PROGRESS', ({ scanId, progress, stage }: { scanId: string; progress: number; stage: string }) => {
    store.dispatch(setScanProgress({ scanId, progress, stage }));
  });

  socket.on('SCAN_COMPLETED', ({ scanId, summary }: { scanId: string; projectId: string; summary: Record<string, number> }) => {
    toast.success(`Scan complete! Found ${summary.totalIssues} issues.`, { id: 'scan-toast', duration: 5000 });
    store.dispatch(clearScanProgress(scanId));
  });

  socket.on('SCAN_FAILED', ({ scanId, error }: { scanId: string; error: string }) => {
    toast.error(`Scan failed: ${error}`, { id: 'scan-toast', duration: 5000 });
    store.dispatch(clearScanProgress(scanId));
  });

  socket.on('NEW_VULNERABILITY', ({ issue }: { scanId: string; issue: Record<string, unknown> }) => {
    if ((issue.severity as string) === 'critical') {
      toast.error(`Critical vulnerability: ${issue.title}`, { duration: 6000 });
    }
  });

  // ─── Notification Events ─────────────────────────────────────────────────────
  socket.on('NOTIFICATION', (notification) => {
    store.dispatch(addNotification(notification));
  });

  return socket;
};

export const disconnectSocket = (): void => {
  socket?.disconnect();
  socket = null;
};

export const joinProjectRoom = (projectId: string): void => {
  socket?.emit('JOIN_PROJECT', { projectId });
};

export const leaveProjectRoom = (projectId: string): void => {
  socket?.emit('LEAVE_PROJECT', { projectId });
};

export const getSocket = (): Socket | null => socket;
