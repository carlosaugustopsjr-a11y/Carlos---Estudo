import React, { useState } from 'react';
import { Download, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, isMacSafari, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        title="Instalar Câmara Quest 2027 como aplicativo com ícone próprio"
        className="hidden xl:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-[#E5E7F0] dark:border-[#2C3044] bg-white dark:bg-[#1A1C28] text-[#4F5A70] dark:text-[#B9C5DA] hover:border-[#9674C4] hover:text-[#252638] dark:hover:text-[#F1F2F8] text-xs font-medium transition-colors whitespace-nowrap"
      >
        <Download className="w-3.5 h-3.5 shrink-0 text-[#7B58AD] dark:text-[#C5AEED]" />
        <span>Instalar app</span>
      </button>
    );
  }

  if (isIOS || isMacSafari) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowGuide(true)}
          title="Adicionar Câmara Quest 2027 ao Dock ou Tela Inicial"
          className="hidden xl:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-[#E5E7F0] dark:border-[#2C3044] bg-white dark:bg-[#1A1C28] text-[#4F5A70] dark:text-[#B9C5DA] hover:border-[#9674C4] hover:text-[#252638] dark:hover:text-[#F1F2F8] text-xs font-medium transition-colors whitespace-nowrap"
        >
          <Download className="w-3.5 h-3.5 shrink-0 text-[#7B58AD] dark:text-[#C5AEED]" />
          <span>{isMacSafari ? 'Salvar no Dock' : 'Tela Inicial'}</span>
        </button>

        {showGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
            <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] p-6 shadow-xl space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <img
                    src="./pwa-192x192.png"
                    alt="Logo Câmara Quest 2027"
                    className="w-11 h-11 rounded-xl shrink-0"
                  />
                  <div>
                    <h3 className="text-sm font-semibold text-[#252638] dark:text-[#F1F2F8]">
                      {isMacSafari ? 'Adicionar ao Dock do Mac' : 'Adicionar à Tela Inicial'}
                    </h3>
                    <p className="text-xs text-[#697386] dark:text-[#A1A8BD]">
                      Câmara Quest 2027
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowGuide(false)}
                  aria-label="Fechar"
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-[#697386] hover:bg-[#F3F4F9] dark:hover:bg-[#222536]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {isMacSafari ? (
                <ol className="text-xs text-[#4A5268] dark:text-[#C8CEE0] space-y-2 list-decimal pl-4 leading-relaxed">
                  <li>
                    Se você já tinha um atalho antigo sem ícone no Dock, remova-o primeiro (clique com o botão direito → <strong>Opções → Remover do Dock</strong>).
                  </li>
                  <li>
                    Recarregue esta página no Safari e clique em <strong>Arquivo → Adicionar ao Dock…</strong> (ou no botão <strong>Compartilhar</strong> → <strong>Adicionar ao Dock</strong>).
                  </li>
                  <li>
                    O ícone roxo do livro aparecerá automaticamente no Dock do seu Mac.
                  </li>
                </ol>
              ) : (
                <ol className="text-xs text-[#4A5268] dark:text-[#C8CEE0] space-y-2 list-decimal pl-4 leading-relaxed">
                  <li>
                    Toque no botão <strong>Compartilhar</strong> na barra do Safari.
                  </li>
                  <li>
                    Role para baixo e toque em <strong>Adicionar à Tela de Início</strong>.
                  </li>
                </ol>
              )}

              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="w-full py-2 rounded-xl bg-[#9674C4] hover:bg-[#815EB2] text-white text-xs font-medium"
              >
                Entendi
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
