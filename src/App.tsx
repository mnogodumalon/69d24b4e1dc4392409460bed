import { HashRouter, Routes, Route } from 'react-router-dom';
import { ActionsProvider } from '@/context/ActionsContext';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { Layout } from '@/components/Layout';
import DashboardOverview from '@/pages/DashboardOverview';
import { WorkflowPlaceholders } from '@/components/WorkflowPlaceholders';
import AdminPage from '@/pages/AdminPage';
import RestaurantPage from '@/pages/RestaurantPage';
import SpeisekartePage from '@/pages/SpeisekartePage';
import GruppenbestellungPage from '@/pages/GruppenbestellungPage';
import MeineBestellungPage from '@/pages/MeineBestellungPage';

export default function App() {
  return (
    <ErrorBoundary>
      <HashRouter>
        <ActionsProvider>
          <Routes>
            <Route element={<Layout />}>
              <Route index element={<><div className="mb-8"><WorkflowPlaceholders /></div><DashboardOverview /></>} />
              <Route path="restaurant" element={<RestaurantPage />} />
              <Route path="speisekarte" element={<SpeisekartePage />} />
              <Route path="gruppenbestellung" element={<GruppenbestellungPage />} />
              <Route path="meine-bestellung" element={<MeineBestellungPage />} />
              <Route path="admin" element={<AdminPage />} />
            </Route>
          </Routes>
        </ActionsProvider>
      </HashRouter>
    </ErrorBoundary>
  );
}
