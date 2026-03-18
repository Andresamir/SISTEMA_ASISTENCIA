import { BrowserRouter } from 'react-router-dom';
import { AppRoutes } from './router';
import { useAuth } from './hooks/useAuth';
import { useAutoClose } from './hooks/useAutoClose';
import LoginPage from './pages/login/page';

function AppContent() {
  useAutoClose();
  return (
    <BrowserRouter basename={__BASE_PATH__}>
      <AppRoutes />
    </BrowserRouter>
  );
}

function App() {
  const { isAuthenticated } = useAuth();

  if (!isAuthenticated) {
    return <LoginPage />;
  }

  return <AppContent />;
}

export default App;
