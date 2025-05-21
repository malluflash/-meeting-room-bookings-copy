import React from 'react';
import { FaClock } from 'react-icons/fa';

const QuickBookButton = ({ onClick, isLoading }) => {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      <button
        onClick={onClick}
        disabled={isLoading}
        className="primary-btn"
        style={{
          backgroundColor: 'var(--primary-color)',
          color: 'white',
          border: 'none',
          padding: '14px 24px',
          borderRadius: '6px',
          fontWeight: '600',
          fontSize: '16px',
          cursor: isLoading ? 'default' : 'pointer',
          opacity: isLoading ? 0.7 : 1,
          display: 'flex',
          alignItems: 'center',
          gap: '8px'
        }}
      >
        <FaClock size={18} />
        {isLoading ? 'Booking...' : 'Quick Book (30 min)'}
      </button>
      <p style={{ 
        fontSize: '13px', 
        color: '#666',
        marginTop: '8px',
        textAlign: 'center',
        maxWidth: '240px'
      }}>
        Instantly book the next available 30-minute slot in a random room
      </p>
    </div>
  );
};

export default QuickBookButton; 