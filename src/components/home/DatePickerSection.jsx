import React, { useState, useEffect } from 'react';
import "react-datepicker/dist/react-datepicker.css";
import { FaCalendarAlt, FaChevronRight, FaClock, FaChevronLeft } from 'react-icons/fa';
import { formatTime } from '../../utils/time/timeUtils';

// Custom styles for the date picker
const datePickerStyles = `
  .custom-datepicker-wrapper {
    position: relative;
    width: 100%;
  }
  
  .custom-datepicker-wrapper .react-datepicker-wrapper,
  .custom-datepicker-wrapper .react-datepicker__input-container {
    display: block;
    width: 100%;
  }
  
  .custom-datepicker-wrapper input {
    padding: 14px 16px 14px 50px !important;
    width: 100%;
    height: 56px;
    border-radius: 50px !important;
    border: 1px solid #e0e0e0 !important;
    background-color: #f8f9fa !important;
    font-size: 18px;
    font-weight: 500;
    color: #333;
    box-shadow: none !important;
    outline: none !important;
    cursor: pointer;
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
    right: 20px;
    top: 50%;
    transform: translateY(-50%);
    z-index: 1;
    pointer-events: none;
    color: #4285F4;
  }
`;

const DatePickerSection = ({ selectedDate, onDateChange, currentTimeIST }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [displayedMonth, setDisplayedMonth] = useState(selectedDate ? new Date(selectedDate) : new Date());
  const datePickerRef = React.useRef(null);
  
  // Update displayed month when selected date changes
  useEffect(() => {
    if (selectedDate) {
      setDisplayedMonth(new Date(selectedDate));
    }
  }, [selectedDate]);
  
  const handleDateChange = (date) => {
    onDateChange(date);
    setIsOpen(false);
  };

  const handlePrevMonth = (e) => {
    e.stopPropagation();
    const newDate = new Date(displayedMonth);
    newDate.setMonth(newDate.getMonth() - 1);
    
    // Only allow navigating to months that are not in the past
    const today = new Date();
    today.setDate(1);
    today.setHours(0, 0, 0, 0);
    
    if (newDate >= today) {
      setDisplayedMonth(newDate);
    }
  };
  
  const handleNextMonth = (e) => {
    e.stopPropagation();
    const newDate = new Date(displayedMonth);
    newDate.setMonth(newDate.getMonth() + 1);
    setDisplayedMonth(newDate);
  };

  // Format the date for display
  const formatDate = (date) => {
    if (!date) return "";
    const day = date.getDate();
    const month = date.toLocaleString('default', { month: 'long' });
    const year = date.getFullYear();
    
    // Add ordinal suffix to day
    const suffix = (day) => {
      if (day > 3 && day < 21) return 'th';
      switch (day % 10) {
        case 1: return 'st';
        case 2: return 'nd';
        case 3: return 'rd';
        default: return 'th';
      }
    };
    
    return `${day}${suffix(day)} ${month}, ${year}`;
  };
  
  // Close calendar when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      const isClickInDatePicker = datePickerRef.current && datePickerRef.current.contains(event.target);
      
      if (isOpen && !isClickInDatePicker) {
        setIsOpen(false);
      }
    };
    
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  return (
    <>
      <style>{datePickerStyles}</style>
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        marginBottom: '24px',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '16px',
        position: 'relative'
      }}>
        <div 
          style={{ 
            minWidth: '280px',
            flexGrow: 0,
            flexShrink: 0,
            position: 'relative'
          }}
          ref={datePickerRef}
        >
          <div className="custom-datepicker-wrapper" onClick={() => setIsOpen(!isOpen)}>
            <span className="custom-datepicker-icon">
              <FaCalendarAlt style={{ color: '#4285F4', fontSize: '24px' }} />
            </span>
            <input
              type="text"
              value={formatDate(selectedDate)}
              readOnly
              className="form-input"
            />
            <span className="custom-datepicker-arrow">
              <FaChevronRight style={{ fontSize: '16px' }} />
            </span>
          </div>
          
          {isOpen && (
            <div
              style={{
                position: 'absolute',
                top: '60px',
                left: '0',
                zIndex: 9999,
                backgroundColor: 'white',
                borderRadius: '10px',
                boxShadow: '0 5px 15px rgba(0,0,0,0.15)',
                padding: '0',
                width: '100%',
                border: '1px solid #e0e0e0'
              }}
            >
              <div style={{ 
                display: 'flex', 
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '10px 15px',
                backgroundColor: '#f8f8f8',
                borderTopLeftRadius: '10px',
                borderTopRightRadius: '10px',
                borderBottom: '1px solid #e0e0e0'
              }}>
                <button
                  onClick={handlePrevMonth}
                  style={{ 
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    padding: '4px',
                    fontSize: '16px'
                  }}
                >
                  <FaChevronLeft size={18} color="#555" />
                </button>
                <h3 style={{ 
                  margin: 0, 
                  fontSize: '18px',
                  fontWeight: 'bold',
                  color: '#333'
                }}>
                  {displayedMonth.toLocaleString('default', { month: 'long' })} {displayedMonth.getFullYear()}
                </h3>
                <button
                  onClick={handleNextMonth}
                  style={{ 
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    padding: '4px',
                    fontSize: '16px'
                  }}
                >
                  <FaChevronRight size={18} color="#555" />
                </button>
              </div>
              
              <div style={{ padding: '8px 0' }}>
                {/* Calendar days header */}
                <div style={{ 
                  display: 'flex', 
                  justifyContent: 'space-around',
                  padding: '8px 12px',
                  fontWeight: 'bold',
                  color: '#555'
                }}>
                  {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map(day => (
                    <div key={day} style={{ width: '40px', textAlign: 'center' }}>{day}</div>
                  ))}
                </div>
                
                {/* Calendar days */}
                <div style={{ padding: '0 12px 12px' }}>
                  {(() => {
                    const today = new Date();
                    today.setHours(0, 0, 0, 0);
                    
                    const currentMonth = displayedMonth.getMonth();
                    const currentYear = displayedMonth.getFullYear();
                    
                    // First day of the month
                    const firstDay = new Date(currentYear, currentMonth, 1);
                    // Last day of the month
                    const lastDay = new Date(currentYear, currentMonth + 1, 0);
                    
                    // First day of the calendar (might be previous month)
                    const startDay = new Date(firstDay);
                    startDay.setDate(startDay.getDate() - startDay.getDay());
                    
                    // Calculate the number of weeks needed
                    const lastDayOfView = new Date(lastDay);
                    // Adjust to include days to complete the week
                    const daysToAdd = 6 - lastDay.getDay();
                    lastDayOfView.setDate(lastDay.getDate() + daysToAdd);
                    
                    // Calculate how many days to display in total
                    const totalDays = Math.ceil((lastDayOfView - startDay) / (1000 * 60 * 60 * 24)) + 1;
                    // Calculate how many weeks needed
                    const weeksNeeded = Math.ceil(totalDays / 7);
                    
                    // Build weeks array
                    const weeks = [];
                    let days = [];
                    
                    // Generate only the weeks needed
                    for (let i = 0; i < weeksNeeded * 7; i++) {
                      const currentDate = new Date(startDay);
                      currentDate.setDate(startDay.getDate() + i);
                      
                      const isCurrentMonth = currentDate.getMonth() === currentMonth;
                      const isSelected = selectedDate && 
                        currentDate.getDate() === selectedDate.getDate() && 
                        currentDate.getMonth() === selectedDate.getMonth() && 
                        currentDate.getFullYear() === selectedDate.getFullYear();
                      const isPast = currentDate < today;
                      
                      days.push(
                        <div 
                          key={i} 
                          onClick={() => {
                            if (!isPast && isCurrentMonth) {
                              handleDateChange(new Date(currentDate));
                            }
                          }}
                          style={{
                            width: '40px',
                            height: '40px',
                            display: 'inline-flex',
                            justifyContent: 'center',
                            alignItems: 'center',
                            cursor: (!isPast && isCurrentMonth) ? 'pointer' : 'default',
                            color: isCurrentMonth ? (isPast ? '#aaa' : '#000') : '#ccc',
                            backgroundColor: isSelected ? '#4285F4' : 'transparent',
                            borderRadius: isSelected ? '50%' : '0',
                            fontWeight: isSelected ? 'bold' : 'normal',
                            margin: '1px 0',
                            opacity: isCurrentMonth ? 1 : 0.5
                          }}
                        >
                          {currentDate.getDate()}
                        </div>
                      );
                      
                      if ((i + 1) % 7 === 0) {
                        // Only add this week if it contains at least one day from the current month
                        const hasCurrentMonthDay = days.some((_, idx) => {
                          const date = new Date(startDay);
                          date.setDate(startDay.getDate() + i - 6 + idx);
                          return date.getMonth() === currentMonth;
                        });
                        
                        if (hasCurrentMonthDay) {
                          weeks.push(
                            <div key={`week-${i/7}`} style={{ display: 'flex', justifyContent: 'space-around' }}>
                              {days}
                            </div>
                          );
                        }
                        days = [];
                      }
                    }
                    
                    return weeks;
                  })()}
                </div>
              </div>
            </div>
          )}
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
          border: '1px solid #7de2da',
          flexShrink: 0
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