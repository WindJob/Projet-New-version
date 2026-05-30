'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useSelector } from 'react-redux';


export default function ClientLayout({ children }) {
  const { isAuthenticated, user } = useSelector(s => s.auth);
  const router = useRouter();

  useEffect(() => {
    if (!isAuthenticated) {
      router.replace('/login');
      return;
    }
    if (user && user.role !== 'client') {
      const dest = user.role === 'admin' ? '/admin/dashboard' : '/provider/dashboard';
      router.replace(dest);
    }
  }, [isAuthenticated, user, router]);

  if (!isAuthenticated || (user && user.role !== 'client')) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="w-8 h-8 border-2 border-secondary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return <>{children}</>;
}
