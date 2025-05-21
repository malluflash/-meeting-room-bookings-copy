import React from 'react';
import { FaInfoCircle } from 'react-icons/fa';
import { formatTimeString } from '../../utils/time/timeUtils';
import { formatDate } from '../../utils/date/dateUtils';

const SuccessMessage = ({ show }) => {
  if (!show) return null;

  return (
    <div style={{
      backgroundColor: '#2FCCC0', // Mint Green  
      color: '#FFFFFF', // White
      padding: '12px 16px',
      borderRadius: '4px',
      marginBottom: '24px',
      textAlign: 'center'
    }}>
      Room booked successfully!
    </div>
  );
};

const EndMeetingSuccessMessage = ({ show }) => {
  if (!show) return null;

  return (
    <div style={{
      backgroundColor: '#2FCCC0', // Mint Green
      color: '#FFFFFF', // White
      padding: '12px 16px',
      borderRadius: '4px',
      marginBottom: '24px',
      textAlign: 'center'
    }}>
      Meeting ended successfully. The room is now available for others.
    </div>
  );
};

const ErrorMessage = ({ message }) => {
  if (!message) return null;

  return (
    <div style={{
      backgroundColor: '#D75872', // Red alert
      color: '#FFFFFF', // White
      padding: '12px 16px',
      borderRadius: '4px',
      marginBottom: '24px',
      textAlign: 'center'
    }}>
      {message}
    </div>
  );
};

const QuickBookConfirmation = ({ details }) => {
  if (!details) return null;

  return (
    <div style={{
      backgroundColor: '#e0f7fa',
      color: '#006064',
      padding: '16px',
      borderRadius: '8px',
      marginBottom: '24px',
      boxShadow: '0 2px 4px rgba(0,0,0,0.05)',
      border: '1px solid #b2ebf2',
      display: 'flex',
      alignItems: 'flex-start',
      gap: '16px'
    }}>
      <div style={{ 
        backgroundColor: 'var(--primary-color)', 
        color: 'white', 
        borderRadius: '50%',
        width: '40px',
        height: '40px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0
      }}>
        <FaInfoCircle size={20} />
      </div>
      <div style={{ flex: 1 }}>
        <h3 style={{ margin: '0 0 8px 0', color: '#00838f', fontSize: '18px' }}>
          Quick Booking Confirmed!
        </h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontWeight: '600', width: '80px' }}>Room:</span>
            <span>{details.roomName}</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontWeight: '600', width: '80px' }}>Date:</span>
            <span>{formatDate(details.date)}</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontWeight: '600', width: '80px' }}>Time:</span>
            <span>{formatTimeString(details.startTime)} - {formatTimeString(details.endTime)}</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontWeight: '600', width: '80px' }}>Location:</span>
            <span>{details.location}</span>
          </div>
        </div>
        <p style={{ marginTop: '12px', fontSize: '14px' }}>
          Your booking details can also be found on the <a href="/my-bookings" style={{ color: 'var(--primary-color)', textDecoration: 'none', fontWeight: '600' }}>My Bookings</a> page.
        </p>
      </div>
    </div>
  );
};

const StatusMessages = ({ 
  bookingSuccess, 
  endMeetingSuccess, 
  error,
  quickBookDetails
}) => {
  return (
    <>
      <SuccessMessage show={bookingSuccess} />
      <EndMeetingSuccessMessage show={endMeetingSuccess} />
      <QuickBookConfirmation details={!bookingSuccess ? quickBookDetails : null} />
      <ErrorMessage message={error} />
    </>
  );
};

export default StatusMessages; 