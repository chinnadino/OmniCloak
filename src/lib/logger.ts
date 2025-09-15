
"use server";

const logEvent = (eventName: string, data: any) => {
    console.log(JSON.stringify({
        event: eventName,
        timestamp: new Date().toISOString(),
        ...data
    }));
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
    
