'use client';
import { Component } from 'react';
import Link from 'next/link';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    console.error('ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background px-4">
          <div className="text-center max-w-md">
            <div className="w-16 h-16 rounded-2xl bg-error/10 flex items-center justify-center mx-auto mb-4">
              <span className="material-symbols-outlined text-error text-3xl fill-icon">error</span>
            </div>
            <h1 className="font-display text-2xl font-bold text-on-surface mb-2">Une erreur est survenue</h1>
            <p className="text-on-surface-variant text-sm mb-6">
              {this.state.error?.message || 'Une erreur inattendue s\'est produite. Veuillez recharger la page.'}
            </p>
            <div className="flex items-center justify-center gap-3">
              <button
                onClick={() => this.setState({ hasError: false, error: null })}
                className="px-5 py-2.5 bg-primary text-white rounded-xl text-sm font-semibold hover:bg-primary-light transition-colors"
              >
                Réessayer
              </button>
              <Link href="/" className="px-5 py-2.5 border border-outline text-on-surface rounded-xl text-sm font-semibold hover:bg-surface-secondary transition-colors">
                Accueil
              </Link>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
