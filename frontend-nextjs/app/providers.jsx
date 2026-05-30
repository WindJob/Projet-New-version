'use client';
import { Provider } from 'react-redux';
import { store } from '@/store/store';
import AuthSync from '@/components/AuthSync';
import ErrorBoundary from '@/components/ErrorBoundary';

export default function Providers({ children }) {
  return (
    <ErrorBoundary>
      <Provider store={store}>
        <AuthSync />
        {children}
      </Provider>
    </ErrorBoundary>
  );
}
