import { useEffect, useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Atmosphere } from './Atmosphere';
import { MobileDock } from './MobileDock';
import { Navigation } from './Navigation';
import { SearchModal } from './SearchModal';
import { SeasonalSettingsModal } from '../season/SeasonalSettingsModal';

export function AppShell() {
  const [searchOpen, setSearchOpen] = useState(false);
  const [seasonsOpen, setSeasonsOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <div className="relative min-h-screen">
      <Atmosphere />
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-vice-pink focus:px-4 focus:py-2 focus:font-label focus:text-on-vice-pink"
      >
        Skip to content
      </a>
      <Navigation onOpenSearch={() => setSearchOpen(true)} onOpenSeasons={() => setSeasonsOpen(true)} />
      <main
        id="main-content"
        className="relative z-10 mx-auto flex max-w-[1360px] flex-col gap-section px-gutter-md pb-16 pt-gutter-md lg:px-gutter-xl"
      >
        <Outlet />
      </main>
      <footer className="relative z-10 mx-auto max-w-[1360px] px-gutter-md pb-28 pt-gutter-md lg:px-gutter-xl xl:pb-8">
        <p className="border-t border-outline-variant pt-gutter-md text-center font-body text-label-sm text-on-surface-variant/70">
          PLAYVERSE · Game artwork and metadata via the Steam Store and official sources · News ©
          their publishers · Your collection, your universe
        </p>
      </footer>
      <MobileDock onOpenSearch={() => setSearchOpen(true)} />
      <SearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
      <SeasonalSettingsModal open={seasonsOpen} onClose={() => setSeasonsOpen(false)} />
    </div>
  );
}
