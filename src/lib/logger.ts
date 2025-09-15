
'use server';

import { getAuth } from "firebase-admin/auth";
import { getAdminApp } from "./firebase-admin";

// In-memory store for the logs. This is viable for a single-process server
// and will reset if the server restarts. We'll cap it to avoid memory issues.
const MAX_LOGS = 100;
const logStore: any[] = [];

const logEvent = (eventName: string, data: any) => {
    const logEntry = {
        event: eventName,
        timestamp: new Date().toISOString(),
        ...data
    };
    
    // Log to console for server-side visibility
    console.log(JSON.stringify(logEntry));

    // Add to our in-memory store
    logStore.unshift(logEntry); // Add to the beginning
    if (logStore.length > MAX_LOGS) {
        logStore.pop(); // Remove the oldest log if we're over the limit
    }
}

export const getLogs = async (userEmail: string) => {
    if (!userEmail) {
        return [];
    }
    // Filter the logs to only return entries for the requesting user
    return logStore.filter(log => log.email === userEmail);
}

export const logSignup = async (status: 'success' | 'failure', data: { email: string, name: string, reason?: string }) => {
  try {
    const eventName = status === 'success' ? 'signup_success' : 'signup_failure';
    logEvent(eventName, {
      email: data.email,
      displayName: data.name,
      reason: data.reason || null,
    });
  } catch (e) {
    console.error("Error logging signup event: ", e);
  }
};

export const logLogin = async (status: 'success' | 'failure', data: { email: string, reason?: string }) => {
    try {
        const eventName = status === 'success' ? 'login_success' : 'login_failure';
        logEvent(eventName, {
            email: data.email,
            reason: data.reason || null,
        });
    } catch (e) {
        console.error(`Error logging ${status} login: `, e);
    }
}
