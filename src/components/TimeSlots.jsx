import { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { FaChevronLeft, FaChevronRight, FaUser } from 'react-icons/fa';

const TimeSlots = ({ bookings, roomId, date, currentTimeIST, onSlotSelect, onAvailabilityCheck, onBookRoom, archivedBookings = [] }) => {
  const [timeSlots, setTimeSlots] = useState([]);
  const [selectedSlots, setSelectedSlots] = useState([]);
  const [selectedTimeInfo, setSelectedTimeInfo] = useState(null);
  const [hoveredSlot, setHoveredSlot] = useState(null);
  const timelineContainerRef = useRef(null);
  const timelineGridRef = useRef(null);
  const currentTimeIndicatorRef = useRef(null);
  
  // Function to convert date to IST date string (YYYY-MM-DD)
  const getISTDateString = (date) => {
    // Create a new date object to avoid mutating the original
    const istDate = new Date(date);
    
    // Add IST offset (UTC + 5:30)
    const istOffset = 5.5 * 60 * 60 * 1000; // 5.5 hours in milliseconds
    const utcTime = istDate.getTime() + (istDate.getTimezoneOffset() * 60 * 1000);
    const istTime = new Date(utcTime + istOffset);
    
    // Format as YYYY-MM-DD
    const year = istTime.getFullYear();
    const month = String(istTime.getMonth() + 1).padStart(2, '0');
    const day = String(istTime.getDate()).padStart(2, '0');
    
    return `${year}-${month}-${day}`;
  };
  
  // Function to check if a time slot is in the past
  const isSlotInPast = (slot, selectedDate) => {
    // Get current date and time in IST
    const istNow = currentTimeIST;
    const selectedDay = new Date(selectedDate);
    
    // Set both dates to midnight for date comparison
    const istToday = new Date(istNow);
    istToday.setHours(0, 0, 0, 0);
    selectedDay.setHours(0, 0, 0, 0);

    // If selected date is before today, all slots are in past
    if (selectedDay < istToday) {
      return true;
    }

    // If selected date is after today, no slots are in past
    if (selectedDay > istToday) {
      return false;
    }

    // For today, we want to allow booking a slot until its end time has passed
    const istHour = istNow.getHours();
    const istMinute = istNow.getMinutes();
    const currentTimeInMinutes = (istHour * 60) + istMinute;
    
    // Calculate the end time of this slot (30 minutes after start)
    let slotEndHour = slot.hour;
    let slotEndMinute = slot.minute + 30;
    
    if (slotEndMinute >= 60) {
      slotEndHour += 1;
      slotEndMinute -= 60;
    }
    
    const slotEndTimeInMinutes = (slotEndHour * 60) + slotEndMinute;
    
    // A slot is considered 'past' only if its end time has passed (with 5 min buffer)
    return currentTimeInMinutes + 5 >= slotEndTimeInMinutes;
  };
  
  // Generate time slots for a full day with half-hour intervals
  useEffect(() => {
    const slots = [];
    
    // Generate hourly slots for a full day (0-23 hours)
    for (let hour = 0; hour <= 23; hour++) {
      // Determine the display format (12am, 1am, etc.)
      let displayHour;
      let amPm;
      
      if (hour === 0) {
        displayHour = 12;
        amPm = 'am';
      } else if (hour === 12) {
        displayHour = 12;
        amPm = 'pm';
      } else if (hour > 12) {
        displayHour = hour - 12;
        amPm = 'pm';
      } else {
        displayHour = hour;
        amPm = 'am';
      }
      
      // Full hour slot
      slots.push({
        id: `${hour}:00`,
        time: `${displayHour}${amPm}`,
        displayTime: `${displayHour}${amPm}`,
        hour,
        minute: 0,
        available: true
      });
      
      // Half hour slot
      if (hour < 23) {
        slots.push({
          id: `${hour}:30`,
          time: `${displayHour}:30${amPm}`,
          displayTime: '', // Not displayed in the UI
          hour,
          minute: 30,
          available: true
        });
      }
    }
    
    setTimeSlots(slots);
  }, []);
  
  // Mark slots as unavailable based on existing bookings and past times
  useEffect(() => {
    if (timeSlots.length > 0) {
      const dateISOString = getISTDateString(date);
      
      const updatedSlots = timeSlots.map(slot => {
        // First check if the slot is in the past
        const isPast = isSlotInPast(slot, date);
        
        // Start with slot being available unless it's in the past
        let isAvailable = !isPast;
        let bookedBy = null;
        let userPhotoURL = null;

        // Then check if it's booked (from active bookings)
        if (bookings && bookings.length > 0) {
          const relevantBookings = bookings.filter(booking => {
            const matches = booking.roomId === roomId && booking.date === dateISOString;
            return matches;
          });

          relevantBookings.forEach(booking => {
            const startHour = parseInt(booking.startTime.split(':')[0]);
            const startMinute = parseInt(booking.startTime.split(':')[1]) || 0;
            const endHour = parseInt(booking.endTime.split(':')[0]);
            const endMinute = parseInt(booking.endTime.split(':')[1]) || 0;

            const slotTimeValue = slot.hour + (slot.minute / 60);
            const startTimeValue = startHour + (startMinute / 60);
            const endTimeValue = endHour + (endMinute / 60);

            // For active bookings, block the entire time range
            if (slotTimeValue >= startTimeValue && slotTimeValue < endTimeValue) {
              isAvailable = false;
              bookedBy = booking.userName;
              userPhotoURL = booking.userPhotoURL;
            }
          });
        }

        // Check archived bookings for today to handle pseudo-blocking until releasedSlotStartTime
        if (archivedBookings && archivedBookings.length > 0) {
          const relevantArchivedBookings = archivedBookings.filter(booking => {
            const matches = booking.roomId === roomId && booking.date === dateISOString && booking.endedEarly;
            return matches;
          });

          relevantArchivedBookings.forEach(booking => {
            const startHour = parseInt(booking.startTime.split(':')[0]);
            const startMinute = parseInt(booking.startTime.split(':')[1]) || 0;
            const slotTimeValue = slot.hour + (slot.minute / 60);
            const startTimeValue = startHour + (startMinute / 60);

            // Only block slots before the released time
            if (booking.releasedSlotStartTime) {
              const [releasedHour, releasedMinute] = booking.releasedSlotStartTime.split(':').map(Number);
              const releasedTimeValue = releasedHour + (releasedMinute / 60);
              
              if (slotTimeValue >= startTimeValue && slotTimeValue < releasedTimeValue) {
                isAvailable = false;
                bookedBy = booking.userName;
                userPhotoURL = booking.userPhotoURL;
              }
            }
          });
        }

        return {
          ...slot,
          available: isAvailable,
          isPast: isPast,
          bookedBy: bookedBy,
          userPhotoURL: userPhotoURL
        };
      });

      // Count available slots
      const availableSlots = updatedSlots.filter(slot => slot.available).length;
      
      // Notify parent component about availability
      if (onAvailabilityCheck) {
        onAvailabilityCheck(availableSlots > 0);
      }

      setTimeSlots(updatedSlots);
    }
  }, [bookings, archivedBookings, roomId, date, timeSlots.length, currentTimeIST, onAvailabilityCheck]);
  
  const parseTimeId = (timeId) => {
    const [hour, minute] = timeId.split(':').map(num => parseInt(num));
    return { hour, minute };
  };
  
  const handleSlotClick = (slot) => {
    if (!slot.available) {
      return;
    }
    
    // If clicking on a cell that's already selected, deselect it
    if (selectedSlots.includes(slot.id)) {
      // Remove this slot and all contiguously connected slots after it
      const selectedSorted = [...selectedSlots].sort();
      const clickedIndex = selectedSorted.indexOf(slot.id);
      const newSelectedSlots = selectedSorted.slice(0, clickedIndex);
      setSelectedSlots(newSelectedSlots);
    } else {
      // Starting a new selection or extending existing selection
      if (selectedSlots.length === 0) {
        // Start new selection
        setSelectedSlots([slot.id]);
      } else {
        // Check if this slot is adjacent to the latest selected slot
        const selectedTimes = selectedSlots.map(id => parseTimeId(id));
        const latestTime = selectedTimes.reduce((latest, time) => {
          const latestValue = latest.hour + (latest.minute / 60);
          const timeValue = time.hour + (time.minute / 60);
          return timeValue > latestValue ? time : latest;
        }, { hour: 0, minute: 0 });
        
        const slotTime = parseTimeId(slot.id);
        const latestTimeValue = latestTime.hour + (latestTime.minute / 60);
        const slotTimeValue = slotTime.hour + (slotTime.minute / 60);
        
        // Only allow selection if it's the next available time slot
        if (Math.abs(slotTimeValue - latestTimeValue) === 0.5) {
          setSelectedSlots([...selectedSlots, slot.id]);
        } else {
          // Not adjacent, start a new selection
          setSelectedSlots([slot.id]);
        }
      }
    }
  };
  
  // Function to format time for display (12h format with AM/PM)
  const formatTimeForDisplay = (hour, minute) => {
    const isPM = hour >= 12;
    const displayHour = hour % 12 === 0 ? 12 : hour % 12;
    return `${displayHour}:${minute === 0 ? '00' : minute} ${isPM ? 'PM' : 'AM'}`;
  };
  
  // Update parent component with selected time range
  useEffect(() => {
    if (selectedSlots.length > 0) {
      const sortedSlots = [...selectedSlots].sort((a, b) => {
        const timeA = parseTimeId(a);
        const timeB = parseTimeId(b);
        return (timeA.hour + timeA.minute/60) - (timeB.hour + timeB.minute/60);
      });
      
      const startSlotId = sortedSlots[0];
      const endSlotId = sortedSlots[sortedSlots.length - 1];
      
      // Get the start time in proper HH:MM format
      const startTime = startSlotId; // This is already in HH:MM format
      
      // Calculate end time (add 30 minutes to the last selected slot)
      const endTime = parseTimeId(endSlotId);
      let endHour = endTime.hour;
      let endMinute = endTime.minute + 30;
      
      if (endMinute >= 60) {
        endHour += 1;
        endMinute = 0;
      }
      
      // Format the end time as HH:MM
      const formattedEndTime = `${endHour}:${endMinute === 0 ? '00' : endMinute}`;
      
      // Calculate booking duration in minutes
      const startTimeObj = parseTimeId(startTime);
      const startInMinutes = (startTimeObj.hour * 60) + startTimeObj.minute;
      const endInMinutes = (endHour * 60) + endMinute;
      const durationMinutes = endInMinutes - startInMinutes;
      
      // Format time for display
      const startFormatted = formatTimeForDisplay(startTimeObj.hour, startTimeObj.minute);
      const endFormatted = formatTimeForDisplay(endHour, endMinute);
      
      // Set the selected time info for UI display
      setSelectedTimeInfo({
        date: date,
        startTime: startFormatted,
        endTime: endFormatted,
        durationMinutes: durationMinutes
      });
      
      onSlotSelect({ 
        startTime: startTime,
        endTime: formattedEndTime
      });
    } else {
      setSelectedTimeInfo(null);
      onSlotSelect(null);
    }
  }, [selectedSlots, onSlotSelect, date]);
  
  // Handle booking button click
  const handleBookButtonClick = () => {
    if (onBookRoom) {
      onBookRoom();
    }
  };
  
  // Function to determine cell color
  const getCellBackgroundColor = (slot) => {
    // Slot is booked by someone
    if (slot.bookedBy) {
      // Past booked slot (booked but in the past)
      if (slot.isPast) {
        return '#C0C0C0'; // Darker grey for past booked slots
      } 
      // Future booked slot
      else {
        return '#202B93'; // Blue for future booked slots
      }
    }
    
    // Not booked, but in the past
    if (slot.isPast) {
      return '#d9d9d9'; // Keep the same light grey for past slots not booked
    }
    
    // Selected slot
    if (selectedSlots.includes(slot.id)) {
      return 'var(--primary-color)'; // Primary blue for selected slots
    }
    
    // Available future slot
    return 'white';
  };
  
  // Get title text for the slot
  const getSlotTitle = (slot) => {
    if (slot.bookedBy) {
      return `Booked by ${slot.bookedBy}`;
    }
    
    if (slot.isPast) {
      return "This time has passed";
    }
    
    return "Available";
  };
  
  // Format date for display
  const formatDateForDisplay = (date) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    const selectedDate = new Date(date);
    selectedDate.setHours(0, 0, 0, 0);
    
    if (selectedDate.getTime() === today.getTime()) {
      return "Today";
    } else if (selectedDate.getTime() === tomorrow.getTime()) {
      return "Tomorrow";
    } else {
      const options = { weekday: 'long', month: 'long', day: 'numeric' };
      return date.toLocaleDateString('en-US', options);
    }
  };
  
  // Get only the full hour slots for the header
  const hourSlots = timeSlots.filter(slot => slot.minute === 0);
  
  // Function to create and position the current time indicator
  const createTimeIndicator = () => {
    if (!currentTimeIST || !timelineGridRef.current) return;
    
    // Create or get the time indicator
    if (!currentTimeIndicatorRef.current) {
      const indicator = document.createElement('div');
      indicator.id = 'current-time-indicator';
      indicator.style.position = 'absolute';
      indicator.style.top = '0';
      indicator.style.height = '100%';
      indicator.style.width = '2px';
      indicator.style.backgroundColor = 'red';
      indicator.style.zIndex = '10';
      
      // Add a dot at the top of the time indicator
      const dot = document.createElement('div');
      dot.style.position = 'absolute';
      dot.style.top = '-4px';
      dot.style.left = '-4px';
      dot.style.width = '10px';
      dot.style.height = '10px';
      dot.style.borderRadius = '50%';
      dot.style.backgroundColor = 'red';
      indicator.appendChild(dot);
      
      timelineGridRef.current.appendChild(indicator);
      currentTimeIndicatorRef.current = indicator;
    }
    
    // Position the indicator based on current time
    const currentHour = currentTimeIST.getHours();
    const currentMinute = currentTimeIST.getMinutes();
    
    // Calculate position: each hour is 60px wide, so we need to calculate
    // how many pixels from the start of the day
    const hourPosition = currentHour * 60; // Each hour is 60px
    const minutePosition = (currentMinute / 60) * 60; // Convert minutes to pixels within the hour
    const position = hourPosition + minutePosition;
    
    currentTimeIndicatorRef.current.style.left = `${position}px`;
  };
  
  // Function to scroll to center the current time
  const scrollToCurrentTime = () => {
    if (!currentTimeIST || !timelineContainerRef.current) return;
    
    // Calculate the position of the current time
    const currentHour = currentTimeIST.getHours();
    const currentMinute = currentTimeIST.getMinutes();
    
    // Calculate position: each hour is 60px wide
    const hourPosition = currentHour * 60; // Each hour is 60px
    const minutePosition = (currentMinute / 60) * 60; // Convert minutes to pixels within the hour
    const scrollPosition = hourPosition + minutePosition;
    
    const container = timelineContainerRef.current.querySelector('div[style*="overflow: auto"]');
    if (!container) return;
    
    // Get the container's width
    const containerWidth = container.clientWidth;
    
    // Calculate the centered position
    const centeredPosition = Math.max(0, scrollPosition - (containerWidth / 2) + 30);
    
    // Scroll to the centered position
    container.scrollLeft = centeredPosition;
  };
  
  // Set up scroll to center on current time
  useEffect(() => {
    if (timeSlots.length > 0 && currentTimeIST) {
      // Use setTimeout to ensure DOM is fully rendered
      const timer = setTimeout(() => {
        createTimeIndicator();
        scrollToCurrentTime();
      }, 500);
      
      return () => clearTimeout(timer);
    }
  }, [timeSlots.length, currentTimeIST]);
  
  // Custom tooltip styles
  const tooltipStyle = {
    position: 'fixed',
    backgroundColor: 'var(--primary-color)',
    color: 'white',
    padding: '6px 10px',
    borderRadius: '4px',
    fontSize: '12px',
    zIndex: '9999',
    pointerEvents: 'none',
    whiteSpace: 'nowrap',
    maxWidth: '300px',
    boxShadow: '0 2px 5px rgba(0,0,0,0.2)',
    opacity: hoveredSlot ? 1 : 0,
    visibility: hoveredSlot ? 'visible' : 'hidden',
    top: hoveredSlot ? `${hoveredSlot.y}px` : '0',
    left: hoveredSlot ? `${hoveredSlot.x}px` : '0',
    display: 'flex',
    alignItems: 'center',
    gap: '8px'
  };
  
  // Get cell border style
  const getCellBorderStyle = (slot) => {
    // Selected slot - don't show borders between consecutive selected slots
    if (selectedSlots.includes(slot.id)) {
      // Check if next slot is also selected
      const slotIndex = timeSlots.findIndex(s => s.id === slot.id);
      const nextSlot = timeSlots[slotIndex + 1];
      
      if (nextSlot && selectedSlots.includes(nextSlot.id)) {
        return 'none'; // No border if next slot is selected
      }
    }
    
    if (slot.minute === 0) {
      return '1px solid #aaa'; // Stronger border for hour markers
    } else if (slot.minute === 30) {
      return '1px solid #ddd'; // Lighter border for half-hour markers
    }
    return 'none';
  };
  
  return (
    <div style={{ marginTop: '16px' }}>
      <div 
        className="timeline-container" 
        style={{ 
          position: 'relative',
          border: '1px solid #ddd',
          borderRadius: '4px',
          overflow: 'hidden'
        }}
        ref={timelineContainerRef}
      >
        <div style={{ 
          flexGrow: 1, 
          overflow: 'auto', // Add horizontal scrolling
          width: '100%'
        }}>
          {/* Time slots header */}
          <div style={{ 
            display: 'flex', 
            borderBottom: '1px solid #ddd',
            backgroundColor: 'white',
            minWidth: 'max-content', // Ensure content doesn't wrap
            position: 'sticky',
            top: 0,
            zIndex: 1
          }}>
            {hourSlots.map(slot => (
              <div key={`header-${slot.id}`} style={{ 
                width: '60px', // Fixed width for each hour column - MUST match the width of 2 time slots (30px * 2)
                textAlign: 'center',
                padding: '8px 0',
                fontSize: '14px',
                fontWeight: '500',
                color: '#444',
                borderRight: '1px solid #eee'
              }}>
                {slot.displayTime}
              </div>
            ))}
          </div>
          
          {/* Time slots grid */}
          <div 
            style={{ 
              display: 'block', // Changed from flex to block
              position: 'relative',
              height: '40px',
              minWidth: 'max-content', // Ensure content doesn't wrap
              backgroundColor: '#f9f9f9',
              whiteSpace: 'nowrap' // Prevent wrapping
            }}
            ref={timelineGridRef}
          >
            {timeSlots.map(slot => (
              <div
                key={slot.id}
                onClick={() => handleSlotClick(slot)}
                onMouseEnter={(e) => {
                  if (slot.bookedBy || slot.isPast) {
                    const rect = e.currentTarget.getBoundingClientRect();
                    setHoveredSlot({
                      text: getSlotTitle(slot),
                      photoURL: slot.userPhotoURL,
                      x: rect.left,
                      y: rect.bottom,
                    });
                  }
                }}
                onMouseMove={(e) => {
                  if (!hoveredSlot) return;
                  const rect = e.currentTarget.getBoundingClientRect();
                  setHoveredSlot(prev => prev ? {
                    ...prev,
                    x: rect.left,
                    y: rect.bottom
                  } : prev);
                }}
                onMouseLeave={() => setHoveredSlot(null)}
                style={{
                  width: '30px', // Exactly half the width of the hour header (60px / 2)
                  height: '40px',
                  backgroundColor: getCellBackgroundColor(slot),
                  cursor: slot.available ? 'pointer' : 'default',
                  borderRight: getCellBorderStyle(slot),
                  position: 'relative',
                  transition: 'background-color 0.2s ease',
                  display: 'inline-block', // Use inline-block instead of flex
                  margin: 0,
                  padding: 0,
                  verticalAlign: 'top' // Ensure all slots align at the top
                }}
              >
                {slot.bookedBy && !slot.isPast && (
                  <div style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    backgroundColor: '#202B93',
                    opacity: 0.9
                  }} />
                )}
                
                {selectedSlots.includes(slot.id) && !slot.bookedBy && !slot.isPast && (
                  <div style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    backgroundColor: 'var(--primary-color)',
                    opacity: 0.8
                  }} />
                )}
              </div>
            ))}
            
            {/* Custom tooltip rendered via portal to escape clipping/transform contexts */}
            {hoveredSlot && createPortal(
              (
                <div style={tooltipStyle} className="time-slot-tooltip">
                  {hoveredSlot.photoURL ? (
                    <img 
                      src={hoveredSlot.photoURL} 
                      alt="User" 
                      style={{ 
                        width: '20px', 
                        height: '20px', 
                        borderRadius: '50%',
                        border: '1px solid rgba(255,255,255,0.5)',
                        boxShadow: '0 1px 2px rgba(0,0,0,0.1)',
                        objectFit: 'cover',
                        flexShrink: 0
                      }} 
                      onError={(e) => {
                        console.error("Error loading profile image:", e);
                        e.target.style.display = 'none';
                      }}
                    />
                  ) : (
                    <div style={{
                      width: '20px',
                      height: '20px',
                      borderRadius: '50%',
                      backgroundColor: 'rgba(255,255,255,0.2)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0
                    }}>
                      <FaUser size={12} color="white" />
                    </div>
                  )}
                  {hoveredSlot.text}
                </div>
              ),
              document.body
            )}
          </div>
        </div>
      </div>
      
      {/* Booking Information and Button Section */}
      {selectedTimeInfo && (
        <div style={{
          marginTop: '20px',
          padding: '0 16px 16px',
        }}>
          {/* Booking Information and Button in one row */}
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center'
          }}>
            {/* Booking Information */}
            <div>
              <div style={{
                display: 'flex',
                justifyContent: 'flex-start',
                marginBottom: '8px'
              }}>
                <div style={{ width: '60px', fontSize: '14px', fontWeight: '600', color: '#444' }}>Date</div>
                <div style={{ fontSize: '14px', color: '#444' }}>{formatDateForDisplay(selectedTimeInfo.date)}</div>
              </div>
              <div style={{
                display: 'flex',
                justifyContent: 'flex-start'
              }}>
                <div style={{ width: '60px', fontSize: '14px', fontWeight: '600', color: '#444' }}>Time</div>
                <div style={{ fontSize: '14px', color: '#444' }}>{selectedTimeInfo.startTime} - {selectedTimeInfo.endTime} ({selectedTimeInfo.durationMinutes} minutes)</div>
              </div>
            </div>
            
            {/* Booking Button */}
            <button
              className="primary-btn"
              style={{
                backgroundColor: 'var(--primary-color)',
                color: 'white',
                border: 'none',
                padding: '12px 24px',
                borderRadius: '4px',
                fontWeight: '720',
                cursor: 'pointer',
                width: '60%',
                fontSize: '16px'
              }}
              onClick={handleBookButtonClick}
            >
              Book for {selectedTimeInfo.durationMinutes} minutes
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default TimeSlots; 