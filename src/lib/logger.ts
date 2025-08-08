
"use server";

import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { db } from "./firebase";

export const logSignup = async (status: 'success' | 'failure', data: { email: string, name: string, reason?: string }) => {
  try {
    await addDoc(collection(db, "signup_events"), {
      email: data.email,
      displayName: data.name,
      status: status,
      reason: data.reason || null,
      timestamp: serverTimestamp(),
    });
  } catch (e) {
    console.error("Error logging signup event: ", e);
  }
};

export const logLogin = async (status: 'success' | 'failure', data: { email: string, reason?: string }) => {
    try {
        const collectionName = status === 'success' ? 'login_success_events' : 'login_failure_events';
        const logData: { email: string, timestamp: any, reason?: string } = {
            email: data.email,
            timestamp: serverTimestamp(),
        };
        if (data.reason) {
            logData.reason = data.reason;
        }
        await addDoc(collection(db, collectionName), logData);
    } catch (e) {
        console.error(`Error logging ${status} login: `, e);
    }
}

export const logEncodeDecode = async (type: 'encode' | 'decode', data: any) => {
    if (!data.userEmail) {
        console.error("User email is missing, cannot log event.");
        return;
    }
    try {
        const collectionName = type === 'encode' ? 'encode_events' : 'decode_events';
        
        const logData: any = {
            userEmail: data.userEmail,
            status: data.status,
            imageName: data.imageName || 'unknown',
            timestamp: serverTimestamp(),
        };

        if (data.status === 'failure') {
            logData.error = data.error || 'Unknown error';
        } else {
            if (type === 'encode') {
               logData.messageLength = data.messageLength || 0;
            } else { // decode
               logData.foundMessage = data.foundMessage || false;
            }
        }

        await addDoc(collection(db, collectionName), logData);
    } catch (e) {
        console.error(`Error logging ${type} event:`, e);
    }
};

    