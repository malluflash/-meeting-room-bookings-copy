import { useState, useEffect } from 'react';
import { useNavigate, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { FcGoogle } from 'react-icons/fc';

const Login = () => {
  const { login, error, currentUser } = useAuth();
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  // If user is already logged in, redirect to home page
  if (currentUser) {
    return <Navigate to="/" />;
  }

  const handleLogin = async () => {
    try {
      setLoading(true);
      await login();
      navigate('/');
    } catch (error) {
      console.error('Login error:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container">
      <div className="auth-container">
        <h2 className="auth-title">Sign in to Laundryheap Rooms</h2>
        <p style={{ textAlign: 'center', marginBottom: '24px' }}>
          Please use your Laundryheap email to sign in
        </p>
        
        <button 
          className="primary-btn auth-button"
          onClick={handleLogin}
          disabled={loading}
          style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px' }}
        >
          <FcGoogle size={24} />
          {loading ? 'Signing in...' : 'Sign in with Google'}
        </button>
        
        {error && (
          <div style={{ 
            color: 'var(--error)', 
            marginTop: '16px', 
            padding: '12px', 
            backgroundColor: '#ffebee', 
            borderRadius: '4px',
            textAlign: 'center'
          }}>
            {error}
          </div>
        )}
      </div>
    </div>
  );
};

export default Login; 