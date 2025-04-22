import { collection, doc, setDoc, getDocs } from 'firebase/firestore';
import { db } from '../services/firebase';
import roomData from '../data/roomData';

/**
 * Initialize rooms in Firestore
 * 
 * This function checks if rooms already exist in Firestore,
 * and if not, adds the initial room data.
 * 
 * Run this function when initializing your application.
 */
export const initializeRooms = async () => {
  try {
    // Check if rooms already exist
    const roomsCollection = collection(db, 'rooms');
    const roomsSnapshot = await getDocs(roomsCollection);
    
    // If rooms already exist, don't reinitialize
    if (!roomsSnapshot.empty) {
      console.log('Rooms collection already initialized');
      return;
    }
    
    // If no rooms exist, add the initial room data
    console.log('Initializing rooms collection...');
    
    const initializePromises = roomData.map(room => {
      const roomRef = doc(roomsCollection, room.id);
      return setDoc(roomRef, {
        name: room.name,
        location: room.location,
        imageUrl: room.imageUrl,
        features: room.features
      });
    });
    
    await Promise.all(initializePromises);
    console.log('Rooms collection initialized successfully!');
  } catch (error) {
    console.error('Error initializing rooms collection:', error);
    throw error;
  }
};

export default initializeRooms; 