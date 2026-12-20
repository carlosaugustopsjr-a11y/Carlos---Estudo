import React from 'react';
import { CommitmentPinModal } from './components/CommitmentPinModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { FloatingAgendaWidget } from './components/FloatingAgendaWidget';
import { FloatingDailyLessonsDrawer } from './components/FloatingDailyLessonsDrawer';
import { FluctuateTutor } from './components/FluctuateTutor';
import { LayoutShell } from './components/LayoutShell';
import { PdfSourceViewer } from './components/PdfSourceViewer';
import { PomegranateBonsaiPomodoro } from './components/PomegranateBonsaiPomodoro';
import { PomodoroOverlay } from './components/PomodoroOverlay';
import { StudyProvider, useStudy } from './context/StudyContext';
import { AchievementsView } from './views/AchievementsView';
import { AnalyticsView } from './views/AnalyticsView';
import { CalendarView } from './views/CalendarView';
import { DashboardView } from './views/DashboardView';
import { DiscursivaView } from './views/DiscursivaView';
import { FlashcardsView } from './views/FlashcardsView';
import { InauguralLessonView } from './views/InauguralLessonView';
import { LearningPathView } from './views/LearningPathView';
import { LibraryView } from './views/LibraryView';
import { MinhasAnotacoesView } from './views/MinhasAnotacoesView';
import { MistakeNotebookView } from './views/MistakeNotebookView';
import { ReviewsView } from './views/ReviewsView';
import { SettingsView } from './views/SettingsView';
import { SimuladosView } from './views/SimuladosView';
import { SyllabusAuditView } from './views/SyllabusAuditView';

const ActiveSectionRouter: React.FC = () => {
  const { activeSection } = useStudy();

  switch (activeSection) {
    case 'jornada':
      return <DashboardView />;
    case 'aula-inaugural':
      return <InauguralLessonView />;
    case 'trilha':
      return <LearningPathView />;
    case 'biblioteca':
      return <LibraryView />;
    case 'anotacoes':
      return <MinhasAnotacoesView />;
    case 'simulados':
      return <SimuladosView />;
    case 'flashcards':
      return <FlashcardsView />;
    case 'revisoes':
      return <ReviewsView />;
    case 'discursiva':
      return <DiscursivaView />;
    case 'erros':
      return <MistakeNotebookView />;
    case 'calendario':
      return <CalendarView />;
    case 'desempenho':
      return <AnalyticsView />;
    case 'conquistas':
      return <AchievementsView />;
    case 'auditoria':
      return <SyllabusAuditView />;
    case 'configuracoes':
      return <SettingsView />;
    default:
      return <DashboardView />;
  }
};

export default function App() {
  return (
    <ErrorBoundary>
      <StudyProvider>
        <LayoutShell>
          <ActiveSectionRouter />
        </LayoutShell>
        <PdfSourceViewer />
        <CommitmentPinModal />
        <FloatingAgendaWidget />
        <FloatingDailyLessonsDrawer />
        <PomegranateBonsaiPomodoro variant="floating" />
        <PomodoroOverlay />
        <FluctuateTutor />
      </StudyProvider>
    </ErrorBoundary>
  );
}
