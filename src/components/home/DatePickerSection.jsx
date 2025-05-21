import React from 'react';
import DatePicker from 'react-datepicker';
import { FaCalendarAlt, FaChevronRight, FaClock } from 'react-icons/fa';
import { formatTime } from '../../utils/time/timeUtils';

// Custom styles for the date picker
const datePickerStyles = `
  .custom-datepicker-wrapper {
    position: relative;
  }
  
  .custom-datepicker-wrapper .react-datepicker-wrapper,
  .custom-datepicker-wrapper .react-datepicker__input-container {
    display: block;
    width: 100%;
  }
  
  .custom-datepicker-wrapper input {
    padding-left: 50px !important;
    padding-right: 30px !important;
    width: 100%;
    height: 48px;
    border-radius: 12px !important;
    border: 1px solid #e0e0e0 !important;
    background-color: #f8f9fa !important;
    font-size: 16px;
    font-weight: 500;
    color: #333;
    box-shadow: none !important;
    outline: none !important;
  }
  
  .custom-datepicker-icon {
    position: absolute;
    left: 20px;
    top: 50%;
    transform: translateY(-50%);
    z-index: 1;
    pointer-events: none;
  }
  
  .custom-datepicker-arrow {
    position: absolute;
    right: 15px;
    top: 50%;
    transform: translateY(-50%);
    z-index: 1;
    pointer-events: none;
  }
`;

const DatePickerSection = ({ selectedDate, onDateChange, currentTimeIST }) => {
  return (
    <>
      <style>{datePickerStyles}</style>
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        marginBottom: '24px',
        alignItems: 'center'
      }}>
        <div style={{ width: '230px' }}>
          <div className="custom-datepicker-wrapper">
            <span className="custom-datepicker-icon">
              <FaCalendarAlt style={{ color: '#4285F4', fontSize: '24px' }} />
            </span>
            <DatePicker
              selected={selectedDate}
              onChange={onDateChange}
              minDate={new Date()}
              className="form-input"
              dateFormat="do MMMM, yyyy"
            />
            <span className="custom-datepicker-arrow">
              <FaChevronRight style={{ color: '#4285F4', fontSize: '16px', paddingTop: '2px' }} />
            </span>
          </div>
        </div>

        <div style={{
          backgroundColor: '#93ECE5',
          color: 'black',
          padding: '12px 20px',
          borderRadius: '8px',
          fontWeight: '500',
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          boxShadow: '0 2px 4px rgba(0,0,0,0.05)',
          border: '1px solid #7de2da'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <FaClock size={18} style={{ color: 'black' }} />
            <span style={{ fontSize: '14px' }}>Current Time (IST):</span>
          </div>
          <span style={{ 
            fontSize: '18px', 
            fontWeight: '600',
            color: 'black',
            letterSpacing: '0.5px'
          }}>
            {formatTime(currentTimeIST)}
          </span>
        </div>
      </div>
    </>
  );
};

export default DatePickerSection; 