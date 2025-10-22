// Helper function to get current date in IST
export const getCurrentDateIST = () => {
  // Create date object in local time
  const now = new Date();

  // Convert to IST (UTC+5:30)
  // Get current UTC time in ms
  const utcTime = now.getTime() + (now.getTimezoneOffset() * 60000);

  // IST offset is UTC+5:30 (330 minutes)
  const istTime = new Date(utcTime + (330 * 60000));

  return istTime;
};

// Format a time string (HH:MM) to 12-hour format with AM/PM
export const formatTimeString = (timeString) => {
  const [hourStr, minuteStr] = timeString.split(':');
  const hour = parseInt(hourStr);
  const minute = parseInt(minuteStr || 0);

  const ampm = hour >= 12 ? 'PM' : 'AM';
  const hour12 = hour % 12 || 12;

  return `${hour12}:${minute === 0 ? '00' : minute < 10 ? `0${minute}` : minute} ${ampm}`;
};

// Format a Date object to 12-hour time format
export const formatTime = (date) => {
  const hours = date.getHours();
  const minutes = date.getMinutes();
  const ampm = hours >= 12 ? 'PM' : 'AM';
  const formattedHours = hours % 12 || 12;
  const formattedMinutes = minutes < 10 ? `0${minutes}` : minutes;
  return `${formattedHours}:${formattedMinutes} ${ampm}`;
};

// Calculate the next closest slot start time based on current time
// Slots are 30-minute intervals starting at :00 and :30 of each hour
// Includes a 5-minute buffer after the meeting ends
export const getNextClosestSlotStart = (currentTime) => {
  const hour = currentTime.getHours();
  const minute = currentTime.getMinutes();
  
  // Add 5 minutes to the current time for the buffer
  let adjustedMinute = minute + 5;
  let adjustedHour = hour;
  
  // Handle minute overflow
  if (adjustedMinute >= 60) {
    adjustedHour = hour + 1;
    adjustedMinute = adjustedMinute - 60;
  }
  
  // If we're in the first half of the adjusted hour (0-29 minutes), next slot starts at :30
  if (adjustedMinute < 30) {
    return `${adjustedHour}:30`;
  }
  
  // If we're in the second half of the adjusted hour (30-59 minutes), next slot starts at the next hour :00
  const nextHour = adjustedHour + 1;
  return `${nextHour}:00`;
};

// Calculate the next closest slot start time from a time string (HH:MM format)
// Includes a 5-minute buffer after the meeting ends
export const getNextClosestSlotStartFromString = (timeString) => {
  const [hourStr, minuteStr] = timeString.split(':');
  const hour = parseInt(hourStr);
  const minute = parseInt(minuteStr || 0);
  
  // Add 5 minutes to the current time for the buffer
  let adjustedMinute = minute + 5;
  let adjustedHour = hour;
  
  // Handle minute overflow
  if (adjustedMinute >= 60) {
    adjustedHour = hour + 1;
    adjustedMinute = adjustedMinute - 60;
  }
  
  // If we're in the first half of the adjusted hour (0-29 minutes), next slot starts at :30
  if (adjustedMinute < 30) {
    return `${adjustedHour}:30`;
  }
  
  // If we're in the second half of the adjusted hour (30-59 minutes), next slot starts at the next hour :00
  const nextHour = adjustedHour + 1;
  return `${nextHour}:00`;
}; 