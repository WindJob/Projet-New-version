import React from 'react';
import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-6">
      <div className="text-center max-w-lg">
        <div className="w-24 h-24 bg-primary-container/10 rounded-2xl flex items-center justify-center mx-auto mb-8">
          <span className="material-symbols-outlined text-primary-container text-5xl">search_off</span>
        </div>
        <h1 className="font-display text-6xl font-black text-primary-container mb-4">404</h1>
        <h2 className="font-display text-2xl font-bold text-on-surface mb-4">Page Not Found</h2>
        <p className="text-body-md text-on-surface-variant mb-10">
          The page you're looking for doesn't exist or has been moved. Let's get you back on track.
        </p>
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Link to="/" className="btn-primary">
            <span className="material-symbols-outlined">home</span>
            Back to Home
          </Link>
          <Link to="/search" className="btn-outline">
            Find Services
          </Link>
        </div>
      </div>
    </div>
  );
}
