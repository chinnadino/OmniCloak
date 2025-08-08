
"use client";

import { useState, useEffect, useRef } from 'react';

export const useDecodeWorker = () => {
    const [result, setResult] = useState<any>(null);
    const [error, setError] = useState<any>(null);
    const [loading, setLoading] = useState(false);
    const workerRef = useRef<Worker | null>(null);

    useEffect(() => {
        if (typeof window === 'undefined') return;
        
        // Use `new URL` with a static path to the worker script in the public directory.
        const worker = new Worker(new URL('/decode-worker.js', window.location.origin));
        workerRef.current = worker;

        worker.onmessage = (event: MessageEvent<any>) => {
            if (event.data.error) {
                setError(new Error(event.data.error));
                setResult(null);
            } else {
                setResult(event.data);
                setError(null);
            }
            setLoading(false);
        };

        worker.onerror = (err) => {
            setError(err);
            setResult(null);
            setLoading(false);
        };

        return () => {
            worker.terminate();
        };
    }, []);

    const postMessage = (message: any, transfer?: Transferable[]) => {
        if (workerRef.current) {
            setResult(null);
            setError(null);
            setLoading(true);
            if (transfer) {
                workerRef.current.postMessage(message, transfer);
            } else {
                workerRef.current.postMessage(message);
            }
        }
    };

    return { postMessage, result, error, loading };
};
