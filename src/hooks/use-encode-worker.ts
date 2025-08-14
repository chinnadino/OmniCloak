
"use client";

import { useState } from 'react';

export const useEncodeWorker = () => {
    const [result, setResult] = useState<any>(null);
    const [error, setError] = useState<any>(null);
    const [loading, setLoading] = useState(false);

    const postMessage = (message: any, transfer?: Transferable[]) => {
        // Clear previous state immediately
        setResult(null);
        setError(null);
        setLoading(true);

        if (typeof window === 'undefined') {
            setError(new Error("Web Workers are not supported in this environment."));
            setLoading(false);
            return;
        }

        const worker = new Worker('/encode-worker.js');

        worker.onmessage = (event: MessageEvent<any>) => {
            if (event.data.error) {
                setError(new Error(event.data.error));
                setResult(null);
            } else {
                setResult(event.data);
                setError(null);
            }
            setLoading(false);
            worker.terminate(); // Terminate worker after use
        };

        worker.onerror = (err) => {
            setError(err);
            setResult(null);
            setLoading(false);
            worker.terminate(); // Terminate worker after use
        };
        
        if (transfer) {
            worker.postMessage(message, transfer);
        } else {
            worker.postMessage(message);
        }
    };

    return { postMessage, result, error, loading };
};
