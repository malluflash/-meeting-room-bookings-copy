import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import Header from './components/Header.jsx';
import Footer from './components/Footer.jsx';
import Home from './pages/Home.jsx';
import Login from './pages/Login.jsx';
import MyBookings from './pages/MyBookings.jsx';
import './App.css';

function App() {
  return (
    <Router>
      <AuthProvider>
        <div style={{ 
          display: 'flex',
          flexDirection: 'column',
          height: '100vh',
          width: '100%'
        }}>
          <Header />
          <main style={{ 
            flex: 1,
            overflow: 'auto',
            position: 'relative'
          }}>
            <Routes>
              <Route path="/login" element={<Login />} />
              <Route 
                path="/" 
                element={
                  <ProtectedRoute>
                    <Home />
                  </ProtectedRoute>
                } 
              />
              <Route 
                path="/my-bookings" 
                element={
                  <ProtectedRoute>
                    <MyBookings />
                  </ProtectedRoute>
                } 
              />
              <Route path="*" element={<Navigate to="/" />} />
            </Routes>
          </main>
          <Footer />
          
          {/* Portal container for calendar */}
          <div id="calendar-portal" style={{ 
            position: 'absolute', 
            top: 0, 
            left: 0, 
            width: '100%', 
            height: '0', 
            overflow: 'visible', 
            zIndex: 9999,
            pointerEvents: 'none'
          }}></div>
        </div>
      </AuthProvider>
    </Router>
  );
}

export default App; 