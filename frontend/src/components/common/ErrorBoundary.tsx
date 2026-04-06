import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, Home, RefreshCw } from 'lucide-react';

interface Props {
  children?: ReactNode;
}

interface State {
  hasError: boolean;
  error?: Error;
}

class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
  };

  public static getDerivedStateFromError(error: Error): State {
    // Üst seviye hata yakalandığında state'i güncelle
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error (ErrorBoundary):', error, errorInfo);
  }

  private handleReset = () => {
    this.setState({ hasError: false, error: undefined });
    window.location.reload();
  };

  private handleGoHome = () => {
    this.setState({ hasError: false, error: undefined });
    window.location.href = '/';
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[var(--color-base)] p-6 text-white overflow-hidden relative">
          {/* Background Glows */}
          <div className="absolute -top-40 -left-40 w-96 h-96 bg-red-500/10 rounded-full blur-[100px] pointer-events-none" />
          <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-blue-500/10 rounded-full blur-[100px] pointer-events-none" />

          <div className="relative z-10 max-w-lg w-full glass-morphism rounded-3xl p-8 sm:p-12 text-center border border-red-500/20 shadow-2xl animate-in fade-in zoom-in-95 duration-500">
            <div className="mx-auto w-20 h-20 bg-red-500/10 rounded-full flex items-center justify-center mb-6 border border-red-500/20 shadow-[0_0_30px_rgba(239,68,68,0.2)]">
              <AlertTriangle className="w-10 h-10 text-red-500" />
            </div>

            <h1 className="text-3xl font-bold mb-4 text-gradient-white">Bir Şeyler Ters Gitti!</h1>
            <p className="text-slate-400 mb-8 leading-relaxed">
              Uygulama beklenmedik bir hata ile karşılaştı. Ama endişelenme, verilerin güvende. Sayfayı yenileyerek veya ana sayfaya dönerek devam edebilirsin.
            </p>

            {import.meta.env.MODE === 'development' && (
              <div className="mb-8 p-4 bg-black/40 rounded-xl border border-white/5 text-left overflow-auto max-h-40">
                <code className="text-xs text-red-300 font-mono">
                  {this.state.error?.toString()}
                </code>
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-4">
              <button
                onClick={this.handleReset}
                className="flex-1 flex items-center justify-center gap-2 px-6 py-3.5 bg-white text-black font-bold rounded-xl hover:bg-slate-200 transition-all active:scale-95"
              >
                <RefreshCw className="w-4 h-4" />
                Yeniden Dene
              </button>
              <button
                onClick={this.handleGoHome}
                className="flex-1 flex items-center justify-center gap-2 px-6 py-3.5 bg-slate-800 text-white font-bold rounded-xl border border-white/10 hover:bg-slate-700 transition-all active:scale-95"
              >
                <Home className="w-4 h-4" />
                Ana Sayfaya Dön
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
