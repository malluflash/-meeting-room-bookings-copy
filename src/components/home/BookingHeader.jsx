import React from 'react';
import QuickBookButton from './QuickBookButton';

const BookingHeader = ({ onQuickBook, quickBookLoading }) => {
  return (
    <div className="booking-header" style={{ 
      display: 'flex', 
      justifyContent: 'space-between',
      alignItems: 'center'
    }}>
      <div>
        <h1>Book a room</h1>
        <p>Book a conference room at Laundryheap office for 30 minutes or more</p>
        <p><strong>All times are in Indian Standard Time (IST)</strong></p>
      </div>
      
      <QuickBookButton 
        onClick={onQuickBook} 
        isLoading={quickBookLoading} 
      />
    </div>
  );
};

export default BookingHeader; 