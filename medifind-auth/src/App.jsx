import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import { LanguageProvider } from './context/LanguageContext';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider, useToast } from './context/ToastContext';
import AppRoutes from './routes/AppRoutes';
import Toast from './components/common/Toast';
import ErrorBoundary from './components/common/ErrorBoundary';
import './styles/variables.css';
import './styles/global.css';

// Toast bridge so Toast component can consume context
const ToastBridge = () => {
  const { toasts, removeToast } = useToast();
  return <Toast toasts={toasts} removeToast={removeToast} />;
};

const App = () => {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <LanguageProvider>
          <ToastProvider>
            <AuthProvider>
              <ToastBridge />
              <AppRoutes />
            </AuthProvider>
          </ToastProvider>
        </LanguageProvider>
      </BrowserRouter>
    </ErrorBoundary>
  );
};

export default App;
