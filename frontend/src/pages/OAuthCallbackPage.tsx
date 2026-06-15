import { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { setCredentials } from '../store/slices/authSlice';
import { authApi } from '../services/api';
import { updateToken } from '../store/slices/authSlice';

export default function OAuthCallbackPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();

  useEffect(() => {
    const token = searchParams.get('token');
    if (!token) {
      navigate('/login?error=oauth_failed');
      return;
    }

    dispatch(updateToken(token));

    authApi.getMe()
      .then(({ data }) => {
        dispatch(setCredentials({ user: data.data.user, accessToken: token }));
        navigate('/dashboard');
      })
      .catch(() => navigate('/login?error=oauth_failed'));
  }, [searchParams, navigate, dispatch]);

  return (
    <div className="min-h-screen bg-[#0a0e1a] flex items-center justify-center">
      <div className="w-8 h-8 border-2 border-surface-500/30 border-t-surface-400 rounded-full animate-spin" />
    </div>
  );
}
