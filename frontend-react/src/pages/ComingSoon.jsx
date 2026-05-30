import React from 'react';
import Sidebar from '../components/Sidebar';

export default function ComingSoon({ title = 'Coming Soon', description = 'This feature is under development.' }) {
  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar />
      <main className="ml-64 flex-1 p-8 flex flex-col items-center justify-center">
        <div className="text-center max-w-md">
          <span className="material-symbols-outlined text-6xl text-on-surface-variant mb-4 block">construction</span>
          <h1 className="font-display text-2xl font-bold text-on-surface mb-2">{title}</h1>
          <p className="text-on-surface-variant">{description}</p>
        </div>
      </main>
    </div>
  );
}
