import React, { useState } from 'react';
import {
  AlertCircle,
  Award,
  BarChart3,
  BookMarked,
  BookOpen,
  Calendar,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Cloud,
  CloudOff,
  Compass,
  FileCheck2,
  FolderOpen,
  GraduationCap,
  Layers,
  Loader2,
  Maximize2,
  Menu,
  Moon,
  Pause,
  PenTool,
  Play,
  RefreshCw,
  RotateCcw,
  Settings,
  StickyNote,
  Sun,
  Timer,
  WifiOff,
  X,
} from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import type { NavSection } from '../types/study';
import { formatTimerSeconds } from '../utils/dateTime';

interface NavItem {
  id: NavSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  group: 'estudo' | 'pratica' | 'gestao';
}

export const NAV_ITEMS: NavItem[] = [
  { id: 'jornada', label: 'Minha jornada', icon: Compass, group: 'estudo' },
  { id: 'aula-inaugural', label: 'Aula 00 · Carreira', icon: GraduationCap, group: 'estudo' },
  { id: 'trilha', label: 'Trilha de estudos', icon: BookOpen, group: 'estudo' },
  { id: 'biblioteca', label: 'Biblioteca', icon: FolderOpen, group: 'estudo' },
  { id: 'anotacoes', label: 'Minhas anotações', icon: StickyNote, group: 'estudo' },
  { id: 'simulados', label: 'Simulados', icon: CheckSquare, group: 'pratica' },
  { id: 'flashcards', label: 'Flashcards', icon: Layers, group: 'pratica' },
  { id: 'revisoes', label: 'Revisões', icon: RotateCcw, group: 'pratica' },
  { id: 'discursiva', label: 'Discursiva', icon: PenTool, group: 'pratica' },
  { id: 'erros', label: 'Caderno de erros', icon: AlertCircle, group: 'pratica' },
  { id: 'calendario', label: 'Calendário', icon: Calendar, group: 'gestao' },
  { id: 'desempenho', label: 'Meu desempenho', icon: BarChart3, group: 'gestao' },
  { id: 'conquistas', label: 'Conquistas', icon: Award, group: 'gestao' },
  { id: 'auditoria', label: 'Auditoria do edital', icon: FileCheck2, group: 'gestao' },
  { id: 'configuracoes', label: 'Configurações', icon: Settings, group: 'gestao' },
];

const MOBILE_PRIMARY_TABS: NavSection[] = [
  'jornada',
  'trilha',
  'simulados',
  'flashcards',
  'erros',
];

export const LayoutShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    state,
    activeSection,
    setActiveSection,
    levelInfo,
    officialDueFlashcards,
    officialActiveMistakesList,
    updateSettings,
    togglePomodoro,
    setPomodoroFullscreen,
    setDistractionFree,
    offlineMode,
    toggleOfflineMode,
    isSessionAuthorized,
    driveConnected,
    driveRememberedEmail,
    driveAuthLoading,
    driveSyncing,
    cloudSyncStatus,
    connectDriveAccount,
    syncNowToDriveCloud,
    offlineSubjectPacks,
    toasts,
    dismissToast,
  } = useStudy();

  const offlinePacksCount = Object.keys(offlineSubjectPacks).length;

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const currentNav = NAV_ITEMS.find((n) => n.id === activeSection) ?? NAV_ITEMS[0];
  const isDistractionFree = state.pomodoro.distractionFree;

  const getCounterText = (id: NavSection): string | null => {
    if (id === 'erros' && officialActiveMistakesList.length > 0) {
      return String(officialActiveMistakesList.length);
    }
    if (
      (id === 'revisoes' || id === 'flashcards') &&
      officialDueFlashcards.length > 0
    ) {
      return String(officialDueFlashcards.length);
    }
    if (id === 'anotacoes') {
      const total =
        (state.pdfAnnotations?.length ?? 0) + (state.pdfBookmarks?.length ?? 0);
      if (total > 0) return String(total);
    }
    return null;
  };

  const handleNavClick = (id: NavSection) => {
    setActiveSection(id);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen flex bg-[#F8F9FC] dark:bg-[#12131C] text-[#252638] dark:text-[#F1F2F8]">
      {/* Desktop Collapsible Sidebar */}
      {!isDistractionFree && (
        <aside
          className={`hidden lg:flex flex-col shrink-0 border-r border-[#E5E7F0] dark:border-[#2C3044] bg-white dark:bg-[#1A1C28] transition-[width] duration-200 sticky top-0 h-screen ${
            sidebarCollapsed ? 'w-[76px]' : 'w-[260px]'
          }`}
        >
          {/* Brand Row */}
          <div className="h-16 px-4 flex items-center justify-between border-b border-[#E5E7F0] dark:border-[#2C3044]">
            <button
              type="button"
              onClick={() => handleNavClick('jornada')}
              className="flex items-center gap-2.5 min-w-0 text-left focus-visible:outline-2 focus-visible:outline-[#9674C4] rounded-lg"
            >
              <div className="w-8 h-8 rounded-lg bg-[#9674C4] text-white flex items-center justify-center shrink-0">
                <BookMarked className="w-4 h-4" />
              </div>
              {!sidebarCollapsed && (
                <span className="font-semibold text-[15px] tracking-tight whitespace-nowrap truncate">
                  Câmara Quest 2027
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setSidebarCollapsed((c) => !c)}
              aria-label={sidebarCollapsed ? 'Expandir barra lateral' : 'Recolher barra lateral'}
              className="w-8 h-8 rounded-lg flex items-center justify-center text-[#697386] dark:text-[#A1A8BD] hover:bg-[#F3F4F9] dark:hover:bg-[#222536] transition-colors shrink-0"
            >
              {sidebarCollapsed ? (
                <ChevronRight className="w-4 h-4" />
              ) : (
                <ChevronLeft className="w-4 h-4" />
              )}
            </button>
          </div>

          {/* Navigation Groups */}
          <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5" aria-label="Navegação principal">
            {(['estudo', 'pratica', 'gestao'] as const).map((group) => {
              const groupLabel =
                group === 'estudo'
                  ? 'Estudo'
                  : group === 'pratica'
                  ? 'Prática e Retenção'
                  : 'Planejamento';
              const items = NAV_ITEMS.filter((item) => item.group === group);
              return (
                <div key={group} className="space-y-1">
                  {!sidebarCollapsed && (
                    <div className="px-3 pb-1 text-[11px] font-medium text-[#697386] dark:text-[#8E96AD]">
                      {groupLabel}
                    </div>
                  )}
                  {items.map((item) => {
                    const Icon = item.icon;
                    const active = activeSection === item.id;
                    const counter = getCounterText(item.id);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleNavClick(item.id)}
                        title={sidebarCollapsed ? item.label : undefined}
                        className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                          active
                            ? 'bg-[#E9DFF8] text-[#252638] dark:bg-[#2D2340] dark:text-[#F1F2F8]'
                            : 'text-[#697386] dark:text-[#A1A8BD] hover:bg-[#F3F4F9] dark:hover:bg-[#222536] hover:text-[#252638] dark:hover:text-[#F1F2F8]'
                        } ${sidebarCollapsed ? 'justify-center px-0' : ''}`}
                      >
                        <Icon
                          className={`w-4 h-4 shrink-0 ${
                            active ? 'text-[#7B58AD] dark:text-[#C5AEED]' : ''
                          }`}
                        />
                        {!sidebarCollapsed && (
                          <>
                            <span className="truncate whitespace-nowrap flex-1 text-left">
                              {item.label}
                            </span>
                            {counter && (
                              <span className="font-mono text-xs tabular-nums text-[#7B58AD] dark:text-[#C5AEED]">
                                {counter}
                              </span>
                            )}
                          </>
                        )}
                      </button>
                    );
                  })}
                </div>
              );
            })}
          </nav>

          {/* Compact Student Progress Footer */}
          {!sidebarCollapsed && (
            <div className="p-4 border-t border-[#E5E7F0] dark:border-[#2C3044]">
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="font-medium truncate">{state.settings.studentName}</span>
                <span className="font-mono tabular-nums text-[#697386] dark:text-[#A1A8BD]">
                  Nível {levelInfo.level}
                </span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-[#F3F4F9] dark:bg-[#222536] overflow-hidden">
                <div
                  className="h-full bg-[#9674C4] transition-all duration-300"
                  style={{ width: `${levelInfo.progressPercent}%` }}
                />
              </div>
              <div className="mt-1.5 flex items-center justify-between text-[11px] text-[#697386] dark:text-[#A1A8BD] tabular-nums">
                <span>{state.xp} XP</span>
                <span>{levelInfo.title}</span>
              </div>
            </div>
          )}
        </aside>
      )}

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-72 max-w-[85vw] bg-white dark:bg-[#1A1C28] h-full flex flex-col border-r border-[#E5E7F0] dark:border-[#2C3044] z-10">
            <div className="h-14 px-4 flex items-center justify-between border-b border-[#E5E7F0] dark:border-[#2C3044]">
              <span className="font-semibold text-sm">Câmara Quest 2027</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Fechar menu"
                className="w-9 h-9 rounded-lg flex items-center justify-center hover:bg-[#F3F4F9] dark:hover:bg-[#222536]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto p-3 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeSection === item.id;
                const counter = getCounterText(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavClick(item.id)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium ${
                      active
                        ? 'bg-[#E9DFF8] text-[#252638] dark:bg-[#2D2340] dark:text-[#F1F2F8]'
                        : 'text-[#697386] dark:text-[#A1A8BD]'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="flex-1 text-left">{item.label}</span>
                    {counter && (
                      <span className="font-mono text-xs tabular-nums">{counter}</span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Clean Contextual Top Bar */}
        <header className="h-14 lg:h-16 px-4 lg:px-8 border-b border-[#E5E7F0] dark:border-[#2C3044] bg-white/95 dark:bg-[#1A1C28]/95 backdrop-blur-sm sticky top-0 z-30 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            {!isDistractionFree && (
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Abrir navegação"
                className="lg:hidden w-9 h-9 rounded-lg flex items-center justify-center text-[#252638] dark:text-[#F1F2F8] hover:bg-[#F3F4F9] dark:hover:bg-[#222536]"
              >
                <Menu className="w-5 h-5" />
              </button>
            )}
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="font-semibold text-[#252638] dark:text-[#F1F2F8] truncate">
                {currentNav.label}
              </span>
              {isDistractionFree && (
                <>
                  <span className="text-[#697386] dark:text-[#A1A8BD]" aria-hidden="true">
                    ·
                  </span>
                  <button
                    type="button"
                    onClick={() => setDistractionFree(false)}
                    className="text-xs font-medium text-[#7B58AD] dark:text-[#C5AEED] hover:underline whitespace-nowrap"
                  >
                    Sair do modo leitura sem distrações
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Right Functional Controls: Drive Cloud Sync + Offline Mode Toggle + Pomodoro + Theme */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Always-on Google Drive Sync / Reconnect button (when Online) */}
            {!offlineMode && (
              driveConnected ? (
                <button
                  type="button"
                  onClick={() => void syncNowToDriveCloud()}
                  disabled={driveSyncing || cloudSyncStatus === 'syncing'}
                  title="Caches salvos no seu Google Drive · Clique para sincronizar agora"
                  className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-[#C6E8D6] dark:border-[#2A5344] bg-[#D9F2E5]/60 dark:bg-[#183029] text-[#1D5C3E] dark:text-[#98E2BD] text-xs font-medium hover:bg-[#D9F2E5] transition-colors whitespace-nowrap"
                >
                  {driveSyncing || cloudSyncStatus === 'syncing' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                  ) : (
                    <Cloud className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <span>
                    {driveSyncing || cloudSyncStatus === 'syncing'
                      ? 'Sincronizando Drive...'
                      : 'Drive sincronizado'}
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => void connectDriveAccount()}
                  disabled={driveAuthLoading}
                  title={
                    isSessionAuthorized
                      ? 'Sessão pessoal ativa · Clique para sincronizar o Google Drive agora caso o navegador tenha bloqueado a renovação automática'
                      : 'Ativar sincronização contínua e salvar caches no Google Drive'
                  }
                  className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-[#D3BFEF] dark:border-[#49376B] bg-[#E9DFF8]/70 dark:bg-[#2D2340] text-[#5A3D8A] dark:text-[#D5C0FA] text-xs font-medium hover:bg-[#E9DFF8] transition-colors whitespace-nowrap"
                >
                  {driveAuthLoading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                  ) : (
                    <RefreshCw className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <span>
                    {isSessionAuthorized || driveRememberedEmail
                      ? 'Sincronizar Drive'
                      : 'Conectar Drive'}
                  </span>
                </button>
              )
            )}

            {/* Header Offline Mode Toggle Button */}
            <button
              type="button"
              onClick={() => void toggleOfflineMode()}
              aria-pressed={offlineMode}
              title={
                offlineMode
                  ? `Modo offline ativo (${offlinePacksCount} disciplina(s) baixada(s)). Clique para voltar online e sincronizar com o Google Drive.`
                  : `Alternar para o Modo offline (${offlinePacksCount} disciplina(s) baixada(s) no aparelho)`
              }
              className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl border text-xs font-medium transition-colors whitespace-nowrap ${
                offlineMode
                  ? 'bg-[#F5E8BB] dark:bg-[#332B19] border-[#DFC67A] dark:border-[#5D4D28] text-[#5B4716] dark:text-[#F0D890]'
                  : 'bg-white dark:bg-[#1A1C28] border-[#E5E7F0] dark:border-[#2C3044] text-[#4F5A70] dark:text-[#B9C5DA] hover:border-[#9674C4] hover:text-[#252638] dark:hover:text-[#F1F2F8]'
              }`}
            >
              {offlineMode ? (
                <WifiOff className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <CloudOff className="w-3.5 h-3.5 shrink-0" />
              )}
              <span className="hidden xs:inline sm:inline">
                {offlineMode ? 'Modo offline' : 'Usar offline'}
              </span>
              {offlinePacksCount > 0 && (
                <span className="font-mono text-[10px] tabular-nums opacity-80">
                  ({offlinePacksCount})
                </span>
              )}
            </button>

            <div className="flex items-center gap-1.5 pl-3 pr-1.5 py-1 rounded-xl bg-[#F3F4F9] dark:bg-[#222536] border border-[#E5E7F0] dark:border-[#2C3044]">
              <Timer className="w-3.5 h-3.5 text-[#7B58AD] dark:text-[#C5AEED] shrink-0" />
              <span className="font-mono text-xs font-medium tabular-nums">
                {formatTimerSeconds(state.pomodoro.remainingSec)}
              </span>
              <span className="hidden sm:inline text-[11px] text-[#697386] dark:text-[#A1A8BD]">
                · {state.pomodoro.phase === 'foco' ? 'Foco' : 'Pausa'}
              </span>
              <button
                type="button"
                onClick={togglePomodoro}
                aria-label={state.pomodoro.isRunning ? 'Pausar Pomodoro' : 'Iniciar Pomodoro'}
                className="w-7 h-7 rounded-lg flex items-center justify-center bg-white dark:bg-[#1A1C28] text-[#252638] dark:text-[#F1F2F8] hover:text-[#9674C4] transition-colors"
              >
                {state.pomodoro.isRunning ? (
                  <Pause className="w-3.5 h-3.5" />
                ) : (
                  <Play className="w-3.5 h-3.5" />
                )}
              </button>
              <button
                type="button"
                onClick={() => setPomodoroFullscreen(true)}
                aria-label="Abrir modo foco em tela cheia"
                title="Modo Foco em Tela Cheia"
                className="w-7 h-7 rounded-lg flex items-center justify-center text-[#697386] dark:text-[#A1A8BD] hover:bg-white dark:hover:bg-[#1A1C28] transition-colors"
              >
                <Maximize2 className="w-3.5 h-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={() =>
                updateSettings({
                  theme: state.settings.theme === 'light' ? 'dark' : 'light',
                })
              }
              aria-label={
                state.settings.theme === 'light'
                  ? 'Ativar modo escuro'
                  : 'Ativar modo claro'
              }
              className="w-9 h-9 rounded-xl border border-[#E5E7F0] dark:border-[#2C3044] bg-white dark:bg-[#1A1C28] flex items-center justify-center text-[#697386] dark:text-[#A1A8BD] hover:text-[#252638] dark:hover:text-[#F1F2F8] transition-colors"
            >
              {state.settings.theme === 'light' ? (
                <Moon className="w-4 h-4" />
              ) : (
                <Sun className="w-4 h-4" />
              )}
            </button>
          </div>
        </header>

        {/* Main Scrollable Viewport */}
        <main className="flex-1 w-full max-w-[1220px] mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-24 lg:pb-12">
          {children}
        </main>
      </div>

      {/* Compact Mobile Bottom Navigation (stays compact <= 58px) */}
      {!isDistractionFree && (
        <nav
          aria-label="Navegação rápida móvel"
          className="lg:hidden fixed bottom-0 inset-x-0 h-14 bg-white/95 dark:bg-[#1A1C28]/95 backdrop-blur-sm border-t border-[#E5E7F0] dark:border-[#2C3044] z-30 flex items-center justify-around px-1"
        >
          {MOBILE_PRIMARY_TABS.map((id) => {
            const item = NAV_ITEMS.find((n) => n.id === id)!;
            const Icon = item.icon;
            const active = activeSection === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => handleNavClick(id)}
                className={`flex flex-col items-center justify-center gap-0.5 px-2 py-1 rounded-lg min-w-[56px] ${
                  active
                    ? 'text-[#7B58AD] dark:text-[#C5AEED]'
                    : 'text-[#697386] dark:text-[#A1A8BD]'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span className="text-[10px] font-medium truncate max-w-[64px]">
                  {item.label.split(' ')[0]}
                </span>
              </button>
            );
          })}
        </nav>
      )}

      {/* Toast Notifications */}
      <div
        aria-live="polite"
        className="fixed bottom-16 lg:bottom-6 left-4 right-4 sm:left-auto sm:right-20 z-50 flex flex-col gap-2 pointer-events-none max-w-sm"
      >
        {toasts.map((toast) => {
          const toneStyle =
            toast.tone === 'mint'
              ? 'bg-[#D9F2E5] dark:bg-[#183029] border-[#B2E1CA] dark:border-[#2A5344]'
              : toast.tone === 'gold'
              ? 'bg-[#F5E8BB] dark:bg-[#332B19] border-[#E4D191] dark:border-[#574828]'
              : toast.tone === 'pink'
              ? 'bg-[#F8DFE7] dark:bg-[#36202A] border-[#EABCCB] dark:border-[#5D3345]'
              : 'bg-[#E9DFF8] dark:bg-[#2D2340] border-[#D3BFEF] dark:border-[#49376B]';
          return (
            <div
              key={toast.id}
              className={`pointer-events-auto rounded-2xl border px-4 py-3 shadow-sm flex items-start justify-between gap-3 ${toneStyle}`}
            >
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#252638] dark:text-[#F1F2F8]">
                  {toast.title}
                </p>
                {toast.description && (
                  <p className="text-xs text-[#252638]/80 dark:text-[#D5D9E6] mt-0.5">
                    {toast.description}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                aria-label="Fechar aviso"
                className="text-[#697386] dark:text-[#A1A8BD] hover:text-[#252638] dark:hover:text-white shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};
