import { Link } from 'react-router-dom';
import { ShieldCheck, Home } from 'lucide-react';

export default function NotFoundPage() {
  return (
    <div className="min-h-screen bg-[#0a0e1a] flex items-center justify-center p-4 bg-grid">
      <div className="text-center animate-slide-up">
        <div className="inline-flex items-center justify-center w-16 h-16 bg-surface-600/20 border border-surface-600/30 rounded-2xl mb-6">
          <ShieldCheck size={32} className="text-surface-400" />
        </div>
        <h1 className="text-6xl font-bold text-gradient mb-2">404</h1>
        <p className="text-[#6b7db3] mb-6">Page not found</p>
        <Link to="/dashboard" className="btn-primary inline-flex items-center gap-2 px-5">
          <Home size={15} /> Back to Dashboard
        </Link>
      </div>
    </div>
  );
}
