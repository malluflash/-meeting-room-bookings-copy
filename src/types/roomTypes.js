/**
 * Room Features Definition
 * 
 * This file defines the different types of features that can be added to a meeting room.
 * It serves as documentation for the data structure of room features.
 * 
 * Feature Types:
 * - capacity: The number of people the room can accommodate
 * - tv: Whether the room has a TV
 * - video: Whether the room has video conferencing capabilities
 * - whiteboard: Whether the room has a whiteboard
 * 
 * Examples:
 * { type: 'capacity', value: '14 People' }
 * { type: 'tv', value: 'TV' }
 * { type: 'video', value: 'Video Conferencing' }
 * { type: 'whiteboard', value: 'Whiteboard' }
 */

// Feature type constants
export const FEATURE_TYPES = {
  CAPACITY: 'capacity',
  TV: 'tv',
  VIDEO: 'video',
  WHITEBOARD: 'whiteboard',
  TABLE: 'round table',
};

/**
 * Room data structure
 * 
 * id: Unique identifier for the room
 * name: Display name of the room
 * location: Location description
 * imageUrl: URL to the room image
 * features: Array of feature objects { type, value }
 */ 