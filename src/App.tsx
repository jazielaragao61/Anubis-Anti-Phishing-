import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import LandingView from './views/LandingView';
import DashboardShell from './DashboardShell';
import LoginView from './views/LoginView';
import RegisterView from './views/RegisterView';

export default function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<LandingView />} />
        <Route path="/dashboard" element={<DashboardShell />} />
        
        <Route path="/login" element={<LoginView />} />
        <Route path="/register" element={<RegisterView />} />
      </Routes>
    </Router>
  );
}
