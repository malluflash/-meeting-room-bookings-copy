// Admin configuration
export const ADMIN_EMAILS = [
  'hari@laundryheap.com',
  'sudhanva@laundryheap.com',
  'admin@laundryheap.com',
  'manager@laundryheap.com',
  // admins
];

export const isAdmin = (email) => {
  return ADMIN_EMAILS.includes(email);
}; 