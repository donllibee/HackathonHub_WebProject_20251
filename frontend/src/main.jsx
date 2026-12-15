import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import './styles.css';
import { AuthProvider } from './context/AuthContext.jsx';
import { RegistrationsProvider } from './features/registrations/RegistrationsContext.jsx';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <RegistrationsProvider><App /></RegistrationsProvider>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
);
