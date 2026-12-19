import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import QRCode from 'qrcode';
import {
  Check,
  Cloud,
  Copy,
  Download,
  ExternalLink,
  Share2,
  Smartphone,
  Tablet,
  X,
} from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

function buildAppleMobileConfigXml(appUrl: string, iconBase64: string | null): string {
  const safeUrl = escapeXml(appUrl);
  const iconEntry = iconBase64
    ? `      <key>Icon</key>
      <data>
${iconBase64}
      </data>`
    : '';

  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>PayloadContent</key>
  <array>
    <dict>
      <key>FullScreen</key>
      <true/>
${iconEntry}
      <key>IgnoreManifestScope</key>
      <false/>
      <key>IsRemovable</key>
      <true/>
      <key>Label</key>
      <string>Câmara Quest</string>
      <key>PayloadDescription</key>
      <string>Instala o atalho em tela cheia do Câmara Quest 2027 com ícone oficial na Tela de Início do iPhone e iPad.</string>
      <key>PayloadDisplayName</key>
      <string>Câmara Quest 2027</string>
      <key>PayloadIdentifier</key>
      <string>br.camaraquest.app.webclip</string>
      <key>PayloadType</key>
      <string>com.apple.webClip.managed</string>
      <key>PayloadUUID</key>
      <string>A8C91E34-6D52-4F90-9B72-2027CAMA0001</string>
      <key>PayloadVersion</key>
      <integer>1</integer>
      <key>Precomposed</key>
      <true/>
      <key>URL</key>
      <string>${safeUrl}</string>
    </dict>
  </array>
  <key>PayloadDescription</key>
  <string>Perfil de instalação do aplicativo Câmara Quest 2027 para iPhone e iPad (Tela de Início com ícone próprio).</string>
  <key>PayloadDisplayName</key>
  <string>Câmara Quest 2027 (iPhone e iPad)</string>
  <key>PayloadIdentifier</key>
  <string>br.camaraquest.app.profile</string>
  <key>PayloadOrganization</key>
  <string>Câmara Quest 2027</string>
  <key>PayloadRemovalDisallowed</key>
  <false/>
  <key>PayloadType</key>
  <string>Configuration</string>
  <key>PayloadUUID</key>
  <string>F1E2D3C4-B5A6-4890-9012-2027CAMA0002</string>
  <key>PayloadVersion</key>
  <integer>1</integer>
</dict>
</plist>
`;
}

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, isMacSafari, install } = usePWAInstall();
  const [modalOpen, setModalOpen] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [downloadingProfile, setDownloadingProfile] = useState(false);
  const [profileDownloaded, setProfileDownloaded] = useState(false);
  const [activeTab, setActiveTab] = useState<'iphone' | 'android'>(() =>
    isIOS ? 'iphone' : 'iphone'
  );

  const appUrl = useMemo(() => {
    if (typeof window === 'undefined') return '';
    // Keep clean root origin + pathname without temporary hashes
    return `${window.location.origin}${window.location.pathname}`;
  }, []);

  useEffect(() => {
    if (!modalOpen || !appUrl) return;
    let cancelled = false;
    void QRCode.toDataURL(appUrl, {
      width: 220,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#252638',
        light: '#FFFFFF',
      },
    })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl(null);
      });
    return () => {
      cancelled = true;
    };
  }, [modalOpen, appUrl]);

  useEffect(() => {
    if (!modalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setModalOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [modalOpen]);

  const handleCopyLink = async () => {
    if (!appUrl) return;
    try {
      await navigator.clipboard.writeText(appUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      // fallback via temporary textarea
      const el = document.createElement('textarea');
      el.value = appUrl;
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    }
  };

  const handleNativeShare = async () => {
    if (!appUrl) return;
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: 'Câmara Quest 2027',
          text: 'Abrir e instalar o Câmara Quest 2027 no celular ou tablet',
          url: appUrl,
        });
        return;
      } catch {
        // user cancelled or unavailable
      }
    }
    void handleCopyLink();
  };

  const handleDownloadAppleProfile = async () => {
    if (!appUrl || downloadingProfile) return;
    setDownloadingProfile(true);
    try {
      let iconBase64: string | null = null;
      try {
        const res = await fetch('./apple-touch-icon.png');
        if (res.ok) {
          const buf = await res.arrayBuffer();
          iconBase64 = arrayBufferToBase64(buf);
        }
      } catch {
        iconBase64 = null;
      }

      const xml = buildAppleMobileConfigXml(appUrl, iconBase64);
      const blob = new Blob([xml], {
        type: 'application/x-apple-aspen-config',
      });
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = 'Camara-Quest-2027-iPhone-iPad.mobileconfig';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.setTimeout(() => URL.revokeObjectURL(blobUrl), 2500);
      setProfileDownloaded(true);
    } finally {
      setDownloadingProfile(false);
    }
  };

  const whatsappHref = useMemo(() => {
    const msg = encodeURIComponent(
      `Abrir e instalar o Câmara Quest 2027 no celular/tablet: ${appUrl}`
    );
    return `https://wa.me/?text=${msg}`;
  }, [appUrl]);

  const buttonLabel = isInstalled
    ? 'Celular / Tablet'
    : isIOS
    ? 'Instalar no iPhone'
    : 'Celular / Tablet';

  return (
    <>
      <button
        type="button"
        onClick={() => setModalOpen(true)}
        title="Abrir e instalar o Câmara Quest 2027 no iPhone, iPad ou Tablet"
        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-[#D7C6F1] dark:border-[#49376B] bg-[#F5F0FD] dark:bg-[#261D38] text-[#5B3A91] dark:text-[#D5C2F7] hover:bg-[#EAE0FA] dark:hover:bg-[#312548] text-xs font-medium transition-colors whitespace-nowrap"
      >
        <Smartphone className="w-3.5 h-3.5 shrink-0" />
        <span className="hidden sm:inline">{buttonLabel}</span>
      </button>

      {modalOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-[2px] p-4"
            onClick={() => setModalOpen(false)}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Acessar e instalar no iPhone ou Tablet"
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-3xl bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] p-6 shadow-2xl space-y-5"
            >
              {/* Header */}
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <img
                    src="./pwa-192x192.png"
                    alt="Logo Câmara Quest 2027"
                    className="w-11 h-11 rounded-2xl shrink-0 border border-[#E5E7F0] dark:border-[#2C3044]"
                  />
                  <div>
                    <h3 className="text-base font-semibold text-[#252638] dark:text-[#F1F2F8]">
                      Usar no iPhone, iPad ou Tablet
                    </h3>
                    <p className="text-xs text-[#697386] dark:text-[#A1A8BD]">
                      Instale como aplicativo na tela inicial com sincronização automática
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  aria-label="Fechar"
                  className="w-8 h-8 rounded-xl flex items-center justify-center text-[#697386] hover:bg-[#F3F4F9] dark:hover:bg-[#222536]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* QR Code + Direct Link Card */}
              <div className="rounded-2xl bg-[#F8F9FC] dark:bg-[#12131C] border border-[#E5E7F0] dark:border-[#2C3044] p-4 flex flex-col sm:flex-row items-center gap-4">
                <div className="w-36 h-36 rounded-2xl bg-white p-2 border border-[#E5E7F0] flex items-center justify-center shrink-0">
                  {qrDataUrl ? (
                    <img
                      src={qrDataUrl}
                      alt="QR Code para abrir o Câmara Quest 2027 no celular ou tablet"
                      className="w-full h-full object-contain rounded-lg"
                    />
                  ) : (
                    <div className="text-[11px] text-[#697386] text-center">
                      Gerando QR Code...
                    </div>
                  )}
                </div>

                <div className="flex-1 min-w-0 space-y-2.5 text-center sm:text-left">
                  <p className="text-xs font-semibold text-[#252638] dark:text-[#F1F2F8]">
                    1. Aponte a câmera do iPhone ou Tablet
                  </p>
                  <p className="text-xs text-[#4A5268] dark:text-[#C8CEE0] leading-relaxed">
                    Leia o QR Code para abrir o app direto no Safari ou envie o link para o seu celular:
                  </p>

                  <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-0.5">
                    <button
                      type="button"
                      onClick={() => void handleCopyLink()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] hover:border-[#9674C4] text-xs font-medium text-[#252638] dark:text-[#F1F2F8] transition-colors"
                    >
                      {copied ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-[#2E855E]" />
                          <span>Link copiado!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5 text-[#7B58AD]" />
                          <span>Copiar link</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => void handleNativeShare()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] hover:border-[#9674C4] text-xs font-medium text-[#252638] dark:text-[#F1F2F8] transition-colors"
                    >
                      <Share2 className="w-3.5 h-3.5 text-[#7B58AD]" />
                      <span>Compartilhar</span>
                    </button>

                    <a
                      href={whatsappHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#D9F2E5]/70 dark:bg-[#183029] border border-[#B0E0C8] dark:border-[#2A5344] text-xs font-medium text-[#1D5C3E] dark:text-[#A3E4C3] hover:bg-[#D9F2E5] transition-colors"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>WhatsApp</span>
                    </a>
                  </div>
                </div>
              </div>

              {/* Device Tabs */}
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-[#F3F4F9] dark:bg-[#12131C]">
                  <button
                    type="button"
                    onClick={() => setActiveTab('iphone')}
                    className={`py-2 px-3 rounded-xl text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors ${
                      activeTab === 'iphone'
                        ? 'bg-white dark:bg-[#1A1C28] text-[#252638] dark:text-[#F1F2F8] shadow-xs'
                        : 'text-[#697386] dark:text-[#A1A8BD]'
                    }`}
                  >
                    <Smartphone className="w-3.5 h-3.5" />
                    <span>iPhone e iPad (iOS)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('android')}
                    className={`py-2 px-3 rounded-xl text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors ${
                      activeTab === 'android'
                        ? 'bg-white dark:bg-[#1A1C28] text-[#252638] dark:text-[#F1F2F8] shadow-xs'
                        : 'text-[#697386] dark:text-[#A1A8BD]'
                    }`}
                  >
                    <Tablet className="w-3.5 h-3.5" />
                    <span>Tablet Android / PC</span>
                  </button>
                </div>

                {activeTab === 'iphone' ? (
                  <div className="space-y-3">
                    {/* Downloadable Apple .mobileconfig installer */}
                    <div className="rounded-2xl bg-[#F5F0FD] dark:bg-[#241C35] border border-[#D8C7F2] dark:border-[#49376B] p-4 space-y-2.5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-0.5">
                          <p className="text-xs font-semibold text-[#4A2E7A] dark:text-[#DFD0FA]">
                            Opção A — Baixar instalador direto para iPhone / iPad
                          </p>
                          <p className="text-[11.5px] text-[#5B487B] dark:text-[#C5B4E3] leading-relaxed">
                            Gera o arquivo oficial de perfil Apple (<strong>.mobileconfig</strong>) com o ícone do app em tela cheia.
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => void handleDownloadAppleProfile()}
                        disabled={downloadingProfile}
                        className="w-full py-2.5 px-4 rounded-xl bg-[#9674C4] hover:bg-[#815EB2] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors"
                      >
                        <Download className="w-4 h-4 shrink-0" />
                        <span>
                          {downloadingProfile
                            ? 'Preparando instalador...'
                            : 'Baixar instalador iPhone / iPad (.mobileconfig)'}
                        </span>
                      </button>

                      {profileDownloaded && (
                        <p className="text-[11px] text-[#246648] dark:text-[#98E2BD] leading-relaxed">
                          Instalador baixado! No iPhone/iPad (pelo Safari), toque em <strong>Permitir</strong> → abra <strong>Ajustes → Perfil Baixado → Instalar</strong>.
                        </p>
                      )}
                    </div>

                    {/* Quick 2-step Safari method */}
                    <div className="rounded-2xl bg-[#F8F9FC] dark:bg-[#12131C] border border-[#E5E7F0] dark:border-[#2C3044] p-4 space-y-2">
                      <p className="text-xs font-semibold text-[#252638] dark:text-[#F1F2F8]">
                        Opção B — Instalar em 5 segundos pelo Safari (sem baixar arquivo)
                      </p>
                      <ol className="text-xs text-[#4A5268] dark:text-[#C8CEE0] space-y-1.5 list-decimal pl-4 leading-relaxed">
                        <li>
                          Abra o link acima no <strong>Safari</strong> do seu iPhone ou iPad.
                        </li>
                        <li>
                          Toque no ícone <strong>Compartilhar</strong> (quadrado com seta para cima) e escolha{' '}
                          <strong>Adicionar à Tela de Início</strong>.
                        </li>
                        <li>
                          Toque em <strong>Adicionar</strong> — o ícone roxo aparecerá como um app nativo em tela cheia.
                        </li>
                      </ol>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {isInstallable ? (
                      <div className="rounded-2xl bg-[#F5F0FD] dark:bg-[#241C35] border border-[#D8C7F2] dark:border-[#49376B] p-4 space-y-2.5">
                        <p className="text-xs font-semibold text-[#4A2E7A] dark:text-[#DFD0FA]">
                          Instalação em 1 clique disponível neste aparelho
                        </p>
                        <button
                          type="button"
                          onClick={() => void install().then(() => setModalOpen(false))}
                          className="w-full py-2.5 px-4 rounded-xl bg-[#9674C4] hover:bg-[#815EB2] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors"
                        >
                          <Download className="w-4 h-4 shrink-0" />
                          <span>Instalar aplicativo agora</span>
                        </button>
                      </div>
                    ) : null}

                    <div className="rounded-2xl bg-[#F8F9FC] dark:bg-[#12131C] border border-[#E5E7F0] dark:border-[#2C3044] p-4 space-y-2">
                      <p className="text-xs font-semibold text-[#252638] dark:text-[#F1F2F8]">
                        {isMacSafari
                          ? 'Instalar no Tablet Android ou no Dock do Mac'
                          : 'Instalar no Tablet / Celular Android (Chrome)'}
                      </p>
                      <ol className="text-xs text-[#4A5268] dark:text-[#C8CEE0] space-y-1.5 list-decimal pl-4 leading-relaxed">
                        <li>
                          Escaneie o QR Code acima ou abra o link no <strong>Chrome</strong> do tablet/celular.
                        </li>
                        <li>
                          Toque no menu <strong>⋮</strong> (canto superior direito) e selecione{' '}
                          <strong>Instalar aplicativo</strong> ou <strong>Adicionar à tela inicial</strong>.
                        </li>
                        {isMacSafari && (
                          <li>
                            No Mac (Safari): clique em <strong>Arquivo → Adicionar ao Dock…</strong>
                          </li>
                        )}
                      </ol>
                    </div>
                  </div>
                )}
              </div>

              {/* Cloud sync reassurance */}
              <div className="rounded-2xl bg-[#D9F2E5]/55 dark:bg-[#183029]/75 border border-[#B0E0C8] dark:border-[#2A5344] px-3.5 py-2.5 flex items-start gap-2.5 text-[11.5px] text-[#1E5C3E] dark:text-[#A3E4C3] leading-relaxed">
                <Cloud className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  Tudo que você fizer no computador, iPhone ou tablet fica salvo automaticamente na nuvem no seu Google Drive — seu progresso da Aula Inaugural, aulas, anotações e questões sincroniza sozinho.
                </span>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
};
