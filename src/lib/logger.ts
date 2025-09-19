
'use server';

import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db } from './firebase';

const logEvent = async (collectionName: string, data: any) => {
  try {
    await addDoc(collection(db, collectionName), {
      ...data,
      timestamp: serverTimestamp(),
    });
  } catch (e) {
    console.error(`Error writing to collection ${collectionName}: `, e);
  }
};

export const logSignup = async (status: 'success' | 'failure' | 'verification_incomplete', data: { email: string, name: string, reason?: string }) => {
  try {
    const collectionName = 'signup_events';
    await logEvent(collectionName, {
      email: data.email,
      displayName: data.name,
      status: status,
      reason: data.reason || null,
    });
  } catch (e) {
    console.error("Error logging signup event: ", e);
  }
};

export const logLogin = async (status: 'success' | 'failure', data: { email: string, reason?: string }) => {
    try {
        const collectionName = status === 'success' ? 'login_success_events' : 'login_failure_events';
        await logEvent(collectionName, {
            email: data.email,
            reason: data.reason || null,
        });
    } catch (e) {
        console.error(`Error logging ${status} login: `, e);
    }
}


export const logFeedback = async (data: {
  userId: string;
  email: string;
  feedback: string;
}) => {
  try {
    await addDoc(collection(db, 'feedback'), {
      userId: data.userId,
      email: data.email,
      feedback: data.feedback,
      timestamp: serverTimestamp(),
    });
  } catch (e) {
    console.error('Error logging feedback:', e);
    // Re-throw the error to be caught by the client if necessary
    throw new Error('Failed to log feedback to the database.');
  }
};
