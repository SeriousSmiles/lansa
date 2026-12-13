import React, { useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter, Routes, Route, useLocation } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import EventCampaign from '../../src/pages/events/EventCampaign';
import EventPass from '../../src/pages/events/EventPass';
import EventCard from '../../src/pages/events/EventCard';
import Login from '../../src/pages/Login';
import { LoadingSpinner } from '../../src/components/loading/LoadingSpinner';
import { ask, state } from './adapter';
import '../../src/i18n';
import '../../src/index.css';

function Transfer() {
  const location = useLocation();
  useEffect(() => {
    void ask('navigate', { path: location.pathname + location.search }).catch(() => {});
  }, [location]);
  return <LoadingSpinner />;
}
function Page() {
  const at = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
    void ask('location', { path: at.pathname + at.search }).catch(() => {});
  }, [at]);
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/e/:slug" element={<EventCampaign />} />
      <Route path="/e/:slug/pass" element={<EventPass />} />
      <Route path="/e/:slug/card" element={<EventCard />} />
      <Route path="*" element={<Transfer />} />
    </Routes>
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
