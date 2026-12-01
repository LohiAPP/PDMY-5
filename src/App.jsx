import { useEffect, useState } from 'react';
import AdminDashboard from './components/AdminDashboard';
import Hero from './components/Hero';
import RegisterSection from './components/RegisterSection';
import VolunteerFormSection from './components/VolunteerFormSection';
import VolunteerHero from './components/VolunteerHero';

function normalizePath(pathname, search, hash) {
  const params = new URLSearchParams(search || '');
  const formParam = params.get('form') || params.get('page') || '';

  if (
    pathname === '/admin' ||
    pathname === '/admin/' ||
    formParam === 'admin' ||
    hash === '#/admin' ||
    hash === '#admin'
  ) {
    return '/admin';
  }
  if (
    pathname === '/volunteer' ||
    pathname === '/volunteer/' ||
    formParam === 'volunteer' ||
    hash === '#/volunteer' ||
    hash === '#volunteer'
  ) {
    return '/volunteer';
  }
  return '/';
}

export default function App() {
  const [currentPath, setCurrentPath] = useState(() =>
    normalizePath(window.location.pathname, window.location.search, window.location.hash)
  );

  useEffect(() => {
    const handlePopState = () => {
      setCurrentPath(
        normalizePath(window.location.pathname, window.location.search, window.location.hash)
      );
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    if (currentPath === '/admin') {
      document.title = 'PSSM Admin Dashboard';
    } else if (currentPath === '/volunteer') {
      document.title = 'PDMY5 — Volunteer Registration Form';
    } else {
      document.title = 'PDMY5 — Volunteer Lost & Reprint ID Cards';
    }
  }, [currentPath]);

  return (
    <div className="wrap">
      {currentPath === '/admin' ? (
        <AdminDashboard />
      ) : currentPath === '/volunteer' ? (
        <>
          <VolunteerHero />
          <VolunteerFormSection />
        </>
      ) : (
        <>
          <Hero />
          <RegisterSection />
        </>
      )}
    </div>
  );
}
