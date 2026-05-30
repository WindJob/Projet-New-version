import { Component } from 'react';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    console.error('[ErrorBoundary]', error, info.componentStack);
  }

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <div className="min-h-screen flex items-center justify-center bg-background px-4">
        <div className="max-w-md w-full text-center">
          <span className="material-symbols-outlined text-6xl text-red-400 mb-4 block">
            error
          </span>
          <h1 className="text-2xl font-display font-bold text-primary-container mb-2">
            Une erreur inattendue s&apos;est produite
          </h1>
          <p className="text-gray-500 text-sm mb-6">
            {this.state.error?.message || "Quelque chose s'est mal passé."}
          </p>
          <button
            onClick={() => {
              this.setState({ hasError: false, error: null });
              window.location.href = '/';
            }}
            className="px-6 py-2 bg-secondary text-white rounded-lg font-sans text-sm hover:opacity-90 transition"
          >
            Retour à l&apos;accueil
          </button>
        </div>
      </div>
    );
  }
}
