import React, { useState, useEffect } from 'react';
import Header from './components/Header';
import LandingPage from './components/LandingPage';
import Login from './components/Login';
import Dashboard from './components/Dashboard';
import DataCleaning from './components/DataCleaning';
import DataEnrichment from './components/DataEnrichment';
import DatabaseManager from './components/DatabaseManager';
import Settings from './components/Settings';
import CsvMerger from './components/CsvMerger';

function App() {
  const [currentPage, setCurrentPage] = useState<'landing' | 'login' | 'dashboard' | 'cleaning' | 'enrichment' | 'databases' | 'settings' | 'merger'>('landing');
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState<any>(null);

  // Vérifier l'authentification au chargement
  useEffect(() => {
    const token = localStorage.getItem('token');
    const userData = localStorage.getItem('user');
    
    if (token && userData) {
      setIsAuthenticated(true);
      setUser(JSON.parse(userData));
      setCurrentPage('dashboard');
    }
  }, []);

  const handleLogin = (token: string, userData: any) => {
    setIsAuthenticated(true);
    setUser(userData);
    setCurrentPage('dashboard');
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setIsAuthenticated(false);
    setUser(null);
    setCurrentPage('landing');
  };

  const handleNavigation = (page: typeof currentPage) => {
    setCurrentPage(page);
  };

  // Page de login
  if (currentPage === 'login') {
    return <Login onLogin={handleLogin} onBack={() => setCurrentPage('landing')} />;
  }

  // Landing page (non authentifié)
  if (!isAuthenticated && currentPage === 'landing') {
    return <LandingPage onLogin={() => setCurrentPage('login')} />;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header 
        currentPage={currentPage} 
        onNavigate={handleNavigation}
        onLogout={handleLogout}
        user={user}
      />
      
      <main className="pt-16">
        {currentPage === 'dashboard' && <Dashboard onNavigate={handleNavigation} />}
        {currentPage === 'cleaning' && <DataCleaning />}
        {currentPage === 'enrichment' && <DataEnrichment />}
        {currentPage === 'databases' && <DatabaseManager />}
        {currentPage === 'settings' && <Settings />}
        {currentPage === 'merger' && <CsvMerger />}
      </main>
    </div>
  );
}

export default App;