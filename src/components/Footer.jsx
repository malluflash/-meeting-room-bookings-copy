import React from 'react';

const Footer = () => {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-content">
          <p>© {currentYear} Laundryheap · Made in-house by HK · v1.4.0</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer; 