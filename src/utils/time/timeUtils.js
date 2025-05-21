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