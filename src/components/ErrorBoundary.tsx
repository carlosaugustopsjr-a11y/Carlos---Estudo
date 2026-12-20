import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Erro inesperado ao sincronizar os dados.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('ErrorBoundary caught error:', error, info);
  }

  render(): React.ReactNode {
    if (this.state.hasError) {
      let friendlyMessage =
        'Ocorreu uma instabilidade ao carregar ou sincronizar seus dados na nuvem. Seus estudos estão protegidos.';
      if (this.state.message.includes('Quota exceeded')) {
        friendlyMessage =
          'O limite diário gratuito de sincronização do banco de dados foi atingido e será renovado automaticamente amanhã.';
      } else if (this.state.message.includes('Missing or insufficient permissions')) {
        friendlyMessage =
          'Sua sessão Google precisa ser validada novamente para acessar o banco de dados na nuvem.';
      }

      return (
        <div className="min-h-screen bg-[#F8F9FC] dark:bg-[#12131C] text-[#252638] dark:text-[#F1F2F8] flex items-center justify-center p-6">
          <div className="w-full max-w-md rounded-3xl bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] p-7 space-y-5 text-center shadow-sm">
            <div className="w-12 h-12 rounded-2xl bg-[#F8DFE7] dark:bg-[#36202A] text-[#7D2440] dark:text-[#F3B0C4] flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div className="space-y-2">
              <h2 className="text-lg font-semibold">Câmara Quest 2027</h2>
              <p className="text-sm text-[#697386] dark:text-[#A1A8BD] leading-relaxed">
                {friendlyMessage}
              </p>
            </div>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full py-2.5 px-4 rounded-xl bg-[#9674C4] hover:bg-[#7B58AD] text-white text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Recarregar aplicativo</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
