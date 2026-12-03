import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import ExplorePage from './pages/ExplorePage.jsx';
import HomePage from './pages/HomePage.jsx';
import MerchantPasswordChangePage from './pages/MerchantPasswordChangePage.jsx';
import MerchantDashboardPage from './pages/MerchantDashboardPage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';
import StorePage from './pages/StorePage.jsx';

function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
}

export default function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/explorar" element={<ExplorePage />} />
        <Route path="/tienda/:slug" element={<StorePage />} />
        <Route
          path="/carnicero/ingresar"
          element={<Navigate replace to="/?acceso=login" />}
        />
        <Route path="/carnicero/cambiar-clave" element={<MerchantPasswordChangePage />} />
        <Route path="/carnicero" element={<MerchantDashboardPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </BrowserRouter>
  );
}
