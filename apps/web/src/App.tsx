import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './auth/AuthContext';
import { AppShell } from './components/AppShell';
import { ToastProvider } from './components/Toast';
import { SeasonalProvider } from './season/SeasonalProvider';
import { AnimePage } from './pages/AnimePage';
import { GameDetailsPage } from './pages/GameDetailsPage';
import { HomePage } from './pages/HomePage';
import { LoginPage } from './pages/LoginPage';
import { MediaDetailsPage } from './pages/MediaDetailsPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { RegisterPage } from './pages/RegisterPage';
import { TransmissionPage } from './pages/TransmissionPage';
import { UniversePage } from './pages/UniversePage';
import { VaultPage } from './pages/VaultPage';

function SplashScreen() {
  return (
    <div className="relative flex min-h-screen items-center justify-center bg-surface">
      <div className="flex flex-col items-center gap-gutter-md text-center">
        <span className="vice-neon-flicker vice-bloom-pink inline-flex h-16 w-16 items-center justify-center rounded-full border border-vice-pink bg-primary-container text-on-primary-container">
          <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
            planet
          </span>
        </span>
        <p className="font-display text-title-lg tracking-widest text-on-surface">INITIALISING UNIVERSE</p>
        <p className="font-body text-body-md text-on-surface-variant">Warming up the neon…</p>
      </div>
    </div>
  );
}

function ProtectedLayout() {
  const { user, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) return <SplashScreen />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return (
    <SeasonalProvider>
      <AppShell />
    </SeasonalProvider>
  );
}

export function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route element={<ProtectedLayout />}>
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
      </AuthProvider>
    </ToastProvider>
  );
}
