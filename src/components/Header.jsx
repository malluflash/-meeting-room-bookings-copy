import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

const Header = () => {
  const { currentUser, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await logout();
      navigate('/login');
    } catch (error) {
      console.error('Failed to log out', error);
    }
  };

  return (
    <header className="header">
      <div className="container">
        <div className="nav">
          <Link to="/" className="logo" style={{ color: 'white', display: 'flex', alignItems: 'center' }}>
            <img 
              src="https://raw.githubusercontent.com/malluflash/picsDen/654a7ee9ba4790484b057ff0b5a6db9885f1feca/laundryheap_logo.svg" 
              alt="Laundryheap Logo" 
              style={{ width: '40px', height: '40px', marginRight: '12px' }} 
            />
            <span>Meeting Rooms</span>
          </Link>
          
          {currentUser ? (
            <div className="nav-links">
              <Link to="/" className="nav-link">Home</Link>
              <Link to="/my-bookings" className="nav-link">My Bookings</Link>
              <div className="nav-link" onClick={handleLogout} style={{ cursor: 'pointer' }}>Logout</div>
              <div className="user-info" style={{ display: 'flex', alignItems: 'center', marginLeft: '12px' }}>
                {currentUser.photoURL && <img 
                  src={currentUser.photoURL} 
                  alt={currentUser.displayName} 
                  style={{ width: '32px', height: '32px', borderRadius: '50%', marginRight: '8px' }} 
                />}
                <span>{currentUser.displayName}</span>
              </div>
            </div>
          ) : (
            <div className="nav-links">
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default Header; 