import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter, Routes, Route, useLocation, useNavigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import EventsDiscover from '../../src/pages/events/EventsDiscover';
import Connections from '../../src/pages/Connections';
import EventCampaign from '../../src/pages/events/EventCampaign';
import EventPass from '../../src/pages/events/EventPass';
import EventCard from '../../src/pages/events/EventCard';
import EventScan from '../../src/pages/events/EventScan';
import Login from '../../src/pages/Login';
import { LoadingSpinner } from '../../src/components/loading/LoadingSpinner';
import { ask, state } from './adapter';
import '../../src/i18n';
import '../../src/index.css';

function Transfer() {
  const at = useLocation(),
    back = useNavigate();
  const [error, setError] = useState('');
  useEffect(() => {
    let alive = true;
    ask('navigate', { path: at.pathname + at.search }).catch((e) => {
      if (alive) setError(e.message);
    });
    return () => {
      alive = false;
    };
  }, [at.pathname, at.search]);
  return (
    <main className="min-h-screen grid place-content-center text-center">
      {error ? (
        <>
          <p role="alert">{error}</p>
          <button onClick={() => back(-1)}>Go back</button>
        </>
      ) : (
        <LoadingSpinner />
      )}
    </main>
  );
}

// Native-only exits follow the original page footer so vh, scrolling and focused inputs
// are measured against the same safe viewport as the website.
function AppLinks({ path }: { path: string }) {
  const { demo } = state();
  const go = (to: string) => {
    void ask('mobileNavigation', { to });
  };
  return (
    <nav
      aria-label="App navigation"
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: 16,
        padding: '4px 20px',
        background: '#fff',
        borderTop: '1px solid #e5e7eb',
        color: '#191f71',
        font: '600 14px "Public Sans", sans-serif',
      }}
    >
      {path === '/login' ? (
        <>
          <button style={{ minHeight: 44 }} onClick={() => go('intro')}>
            ‹ Introduction
          </button>
          {demo && (
            <button style={{ minHeight: 44 }} onClick={() => go('demo')}>
              Use the sample account
            </button>
          )}
        </>
      ) : (
        <>
          <button
            style={{ minHeight: 44 }}
            onClick={() => go(path === '/events' ? 'invite' : 'events')}
          >
            {path === '/events' ? 'Open invitation' : 'My events'}
          </button>
          <button style={{ minHeight: 44 }} onClick={() => go('career')}>
            {demo ? 'Explore LANSA' : 'My LANSA workspace'} ›
          </button>
        </>
      )}
    </nav>
  );
}
function Page() {
  const at = useLocation();
  const bound = state().path.match(/^\/e\/([^/?]+)/)?.[1];
  const templateSlug = at.pathname.match(/^\/e\/([^/]+)(?:\/(?:pass|card|scan))?\/?$/)?.[1];
  const isLogin = state().path === '/login';
  const local = isLogin
    ? at.pathname === '/login'
    : (templateSlug && templateSlug === bound) || ['/events', '/connections'].includes(at.pathname);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [at.pathname]);
  useEffect(() => {
    void ask('location', { path: at.pathname + at.search }).catch(() => {});
  }, [at.pathname, at.search]);
  if (!local) return <Transfer />;
  return (
    <>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/events" element={<EventsDiscover />} />
        <Route path="/connections" element={<Connections />} />
        <Route path="/e/:slug" element={<EventCampaign />} />
        <Route path="/e/:slug/pass" element={<EventPass />} />
        <Route path="/e/:slug/card" element={<EventCard />} />
        <Route path="/e/:slug/scan" element={<EventScan />} />
      </Routes>
      <AppLinks path={at.pathname} />
    </>
  );
}
const query = new QueryClient({
  defaultOptions: { queries: { retry: false, staleTime: 0, refetchOnWindowFocus: true } },
});
createRoot(document.getElementById('root')!).render(
  <QueryClientProvider client={query}>
    <MemoryRouter initialEntries={[state().path]}>
      <Page />
    </MemoryRouter>
  </QueryClientProvider>,
);
