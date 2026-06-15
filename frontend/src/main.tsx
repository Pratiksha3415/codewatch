import React from 'react';
import ReactDOM from 'react-dom/client';
import { Provider } from 'react-redux';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'react-hot-toast';
import App from './App';
import { store } from './store';
import './index.css';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 30_000,
      refetchOnWindowFocus: false,
    },
  },
});

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <Provider store={store}>
      <QueryClientProvider client={queryClient}>
        <App />
        <Toaster
          position="top-right"
          toastOptions={{
            style: {
              background: '#1a2240',
              color: '#e0e9ff',
              border: '1px solid #2a3a6e',
              borderRadius: '8px',
            },
            success: { iconTheme: { primary: '#22c55e', secondary: '#1a2240' } },
            error: { iconTheme: { primary: '#ef4444', secondary: '#1a2240' } },
          }}
        />
      </QueryClientProvider>
    </Provider>
  </React.StrictMode>
);
