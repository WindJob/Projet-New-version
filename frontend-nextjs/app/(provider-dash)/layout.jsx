'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useSelector } from 'react-redux';

export default function ProviderDashLayout({ children }) {
  const { isAuthenticated, user } = useSelector(s => s.auth);
  const router = useRouter();

  useEffect(() => {
    if (!isAuthenticated) {
      router.replace('/login');
      return;
    }
    if (user && user.role !== 'provider') {
      const dest = user.role === 'admin' ? '/admin/dashboard' : '/client/dashboard';
      router.replace(dest);
    }
  }, [isAuthenticated, user, router]);

  if (!isAuthenticated || (user && user.role !== 'provider')) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="w-8 h-8 border-2 border-secondary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return <>{children}</>;
}
