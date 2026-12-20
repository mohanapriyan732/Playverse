import { Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from './components/AppShell';
import { ToastProvider } from './components/Toast';
import { SeasonalProvider } from './season/SeasonalProvider';
import { AnimePage } from './pages/AnimePage';
import { GameDetailsPage } from './pages/GameDetailsPage';
import { HomePage } from './pages/HomePage';
import { MediaDetailsPage } from './pages/MediaDetailsPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { TransmissionPage } from './pages/TransmissionPage';
import { UniversePage } from './pages/UniversePage';
import { VaultPage } from './pages/VaultPage';

function AppLayout() {
  return (
    <SeasonalProvider>
      <AppShell />
    </SeasonalProvider>
  );
}

export function App() {
  return (
    <ToastProvider>
      <Routes>
        {/* Single-user app: old auth links simply return home. */}
        <Route path="/login" element={<Navigate to="/" replace />} />
        <Route path="/register" element={<Navigate to="/" replace />} />
        <Route element={<AppLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/universe" element={<UniversePage />} />
          <Route path="/vault" element={<VaultPage />} />
          <Route path="/vault/:gameId" element={<GameDetailsPage />} />
          <Route path="/anime" element={<AnimePage />} />
          <Route path="/anime/:id" element={<MediaDetailsPage kind="anime" />} />
          <Route path="/manga/:id" element={<MediaDetailsPage kind="manga" />} />
          <Route path="/transmission" element={<TransmissionPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </ToastProvider>
  );
}
