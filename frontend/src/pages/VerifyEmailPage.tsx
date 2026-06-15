import { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { ShieldCheck, CheckCircle, XCircle, Loader } from 'lucide-react';
import { authApi } from '../services/api';

export default function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');

  useEffect(() => {
    if (!token) {
      setStatus('error');
      return;
    }
    authApi.verifyEmail(token)
      .then(() => setStatus('success'))
      .catch(() => setStatus('error'));
  }, [token]);

  return (
    <div className="min-h-screen bg-[#0a0e1a] flex items-center justify-center p-4 bg-grid">
      <div className="w-full max-w-md animate-slide-up text-center">
        <div className="inline-flex items-center justify-center w-14 h-14 bg-surface-600/20 border border-surface-600/30 rounded-2xl mb-4">
          <ShieldCheck size={28} className="text-surface-400" />
        </div>

        <div className="card p-8">
          {status === 'loading' && (
            <>
              <Loader size={32} className="text-surface-400 mx-auto mb-4 animate-spin" />
              <h2 className="text-lg font-bold text-white">Verifying your email...</h2>
            </>
          )}
          {status === 'success' && (
            <>
              <CheckCircle size={32} className="text-green-400 mx-auto mb-4" />
              <h2 className="text-lg font-bold text-white mb-2">Email verified!</h2>
              <p className="text-sm text-[#6b7db3] mb-5">Your account is now active. You can log in.</p>
              <Link to="/login" className="btn-primary inline-block px-6">Go to Login</Link>
            </>
          )}
          {status === 'error' && (
            <>
              <XCircle size={32} className="text-red-400 mx-auto mb-4" />
              <h2 className="text-lg font-bold text-white mb-2">Verification failed</h2>
              <p className="text-sm text-[#6b7db3] mb-5">The link is invalid or has expired.</p>
              <Link to="/login" className="btn-secondary inline-block px-6">Back to Login</Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
