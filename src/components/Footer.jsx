import React from 'react';

const Footer = () => {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-content">
          <div className="footer-info">
            <p>© {currentYear} Laundryheap · Made in-house by HK · v1.4.0</p>
          </div>
          <div className="footer-links">
            <div className="footer-heart">
              Made with <span className="heart">❤️</span> for better meetings
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer; 