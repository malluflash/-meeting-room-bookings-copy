import { useState, useEffect } from 'react';
import { FaChevronLeft, FaChevronRight } from 'react-icons/fa';

const TimeSlots = ({ bookings, roomId, date, currentTimeIST, onSlotSelect, onAvailabilityCheck }) => {
  const [timeSlots, setTimeSlots] = useState([]);
  const [selectedSlots, setSelectedSlots] = useState([]);
  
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
    console.log("Generating time slots");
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
    
    console.log(`Generated ${slots.length} time slots`);
    setTimeSlots(slots);
  }, []);
  
  // Mark slots as unavailable based on existing bookings and past times
  useEffect(() => {
    if (timeSlots.length > 0) {
      const dateISOString = date.toISOString().split('T')[0];
      const updatedSlots = timeSlots.map(slot => {
        // First check if the slot is in the past
        const isPast = isSlotInPast(slot, date);
        
        // Start with slot being available unless it's in the past
        let isAvailable = !isPast;
        let bookedBy = null;

        // Then check if it's booked
        if (bookings && bookings.length > 0 && isAvailable) {
          const relevantBookings = bookings.filter(booking => 
            booking.roomId === roomId && booking.date === dateISOString
          );

          relevantBookings.forEach(booking => {
            const startHour = parseInt(booking.startTime.split(':')[0]);
            const startMinute = parseInt(booking.startTime.split(':')[1]) || 0;
            const endHour = parseInt(booking.endTime.split(':')[0]);
            const endMinute = parseInt(booking.endTime.split(':')[1]) || 0;

            const slotTimeValue = slot.hour + (slot.minute / 60);
            const startTimeValue = startHour + (startMinute / 60);
            const endTimeValue = endHour + (endMinute / 60);

            if (slotTimeValue >= startTimeValue && slotTimeValue < endTimeValue) {
              isAvailable = false;
              bookedBy = booking.userName;
            }
          });
        }

        return {
          ...slot,
          available: isAvailable,
          isPast: isPast,
          bookedBy: bookedBy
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
  }, [bookings, roomId, date, timeSlots.length, currentTimeIST, onAvailabilityCheck]);
  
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
      
      console.log("Selected time range:", { startTime, endTime: formattedEndTime });
      
      onSlotSelect({ 
        startTime: startTime,
        endTime: formattedEndTime
      });
    } else {
      onSlotSelect(null);
    }
  }, [selectedSlots, onSlotSelect]);
  
  // Function to determine cell color
  const getCellBackgroundColor = (slot) => {
    if (slot.isPast) {
      return '#d9d9d9'; // Lighter grey for past slots
    }
    if (!slot.available) {
      return '#e9e9e9'; // Grey for booked slots
    }
    if (selectedSlots.includes(slot.id)) {
      return 'var(--primary-light)'; // Blue for selected slots
    }
    return 'white'; // White for available slots
  };
  
  // Get only the full hour slots for the header
  const hourSlots = timeSlots.filter(slot => slot.minute === 0);
  
  // Set up scroll to 9am on component mount
  useEffect(() => {
    if (hourSlots.length > 0) {
      // Find the 9am slot
      const timelineContainer = document.querySelector('.timeline-container');
      if (timelineContainer) {
        // Calculate position to scroll to (9am is the 9th hour slot)
        const nineAMIndex = hourSlots.findIndex(slot => slot.hour === 9);
        if (nineAMIndex !== -1) {
          const scrollPosition = nineAMIndex * 60; // Assuming each hour slot is 60px wide
          timelineContainer.scrollLeft = scrollPosition;
        }
      }
    }
  }, [hourSlots.length]);
  
  return (
    <div style={{ marginTop: '16px' }}>
      <div className="timeline-container" style={{ 
        position: 'relative',
        border: '1px solid #ddd',
        borderRadius: '6px',
        overflow: 'hidden'
      }}>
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
            minWidth: 'max-content' // Ensure content doesn't wrap
          }}>
            {hourSlots.map(slot => (
              <div key={`header-${slot.id}`} style={{ 
                flex: '0 0 60px', // Fixed width for each hour column
                width: '60px',
                textAlign: 'center',
                padding: '8px 0',
                fontSize: '14px',
                fontWeight: '500',
                color: '#444'
              }}>
                {slot.displayTime}
              </div>
            ))}
          </div>
          
          {/* Time slots grid */}
          <div style={{ 
            display: 'flex',
            position: 'relative',
            height: '40px',
            minWidth: 'max-content' // Ensure content doesn't wrap
          }}>
            {timeSlots.map(slot => (
              <div
                key={slot.id}
                onClick={() => handleSlotClick(slot)}
                style={{
                  flex: '0 0 30px', // Fixed width for each half-hour slot
                  width: slot.minute === 0 ? '30px' : '30px',
                  height: '40px',
                  backgroundColor: getCellBackgroundColor(slot),
                  cursor: slot.available ? 'pointer' : 'default',
                  borderRight: slot.minute === 30 ? '1px solid #ddd' : 'none',
                }}
                title={slot.isPast ? "This time has passed" : slot.available ? "Available" : `Booked by ${slot.bookedBy || 'someone'}`}
              >
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default TimeSlots; 