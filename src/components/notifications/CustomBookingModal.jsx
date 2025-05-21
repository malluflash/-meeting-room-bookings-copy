import React from 'react';
import { formatTimeString } from '../../utils/time/timeUtils';

const CustomBookingModal = ({ 
  selectedMeeting, 
  customEndTime, 
  onEndTimeChange, 
  onClose, 
  onBook 
}) => {
  if (!selectedMeeting) return null;

  // Generate time slot options for the custom booking modal
  const generateTimeSlotOptions = () => {
    const options = [];
    
    // Generate time slots in 30-minute increments starting from the original end time
    const [originalEndHour, originalEndMinute] = selectedMeeting.endTime.split(':').map(Number);

    // Start with the original end time
    options.push({
      value: selectedMeeting.endTime,
      label: `${formatTimeString(selectedMeeting.endTime)} (Original)`
    });

    // Add additional time slots in 30-minute increments, up to 3 hours past original
    let hour = originalEndHour;
    let minute = originalEndMinute;

    // Add up to 6 additional slots (3 hours)
    for (let i = 0; i < 6; i++) {
      minute += 30;
      if (minute >= 60) {
        hour += 1;
        minute -= 60;
      }

      // Don't go past 11:30 PM
      if (hour >= 23 && minute >= 30) break;

      const timeValue = `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
      options.push({
        value: timeValue,
        label: formatTimeString(timeValue)
      });
    }

    return options;
  };

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(28, 32, 38, 0.7)', // Dark black with opacity
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      zIndex: 1000,
    }}>
      <div style={{
        backgroundColor: '#FFFFFF', // White
        borderRadius: '8px',
        padding: '24px',
        width: '90%',
        maxWidth: '500px',
        boxShadow: '0 4px 8px rgba(28, 32, 38, 0.2)',
      }}>
        <h3 style={{ marginTop: 0, color: '#1C2026' }}>Customize Booking</h3>

        <p>
          <strong>{selectedMeeting.roomName}</strong> is available now until {formatTimeString(selectedMeeting.endTime)}.
        </p>

        <p>Would you like to extend the booking duration?</p>

        <div style={{ marginBottom: '20px' }}>
          <label style={{
            display: 'block',
            marginBottom: '8px',
            fontWeight: '500',
            color: '#1C2026' // Deep black
          }}>
            End Time:
          </label>

          <select
            value={customEndTime}
            onChange={(e) => onEndTimeChange(e.target.value)}
            style={{
              width: '100%',
              padding: '10px',
              borderRadius: '4px',
              border: '1px solid #9C9EA3', // Medium Gray
              backgroundColor: '#F7FAFC', // Background Gray
              color: '#1C2026', // Deep black
              fontSize: '16px'
            }}
          >
            {generateTimeSlotOptions().map(option => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div style={{
          display: 'flex',
          justifyContent: 'flex-end',
          gap: '12px'
        }}>
          <button
            onClick={onClose}
            style={{
              padding: '8px 16px',
              backgroundColor: '#D8DCDF', // Light Gray
              color: '#1C2026', // Deep black
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer',
              fontWeight: '500'
            }}
          >
            Cancel
          </button>

          <button
            onClick={onBook}
            className="primary-btn"
            style={{
              padding: '8px 16px',
              backgroundColor: '#2FCCC0', // Mint Green
              color: '#FFFFFF', // White
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer',
              fontWeight: '500'
            }}
          >
            Book Room
          </button>
        </div>
      </div>
    </div>
  );
};

export default CustomBookingModal; 