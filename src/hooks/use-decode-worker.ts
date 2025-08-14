
"use client";

import { useState, useEffect, useRef } from 'react';

export const useDecodeWorker = () => {
    const [result, setResult] = useState<any>(null);
    const [error, setError] = useState<any>(null);
    const [loading, setLoading] = useState(false);
    const workerRef = useRef<Worker | null>(null);

    useEffect(() => {
        if (typeof window === 'undefined') return;
        
        // This is a dynamic worker that can handle both steganography and file decryption
        const worker = new Worker('/decode-worker.js');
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
        if (message.reset) {
            setResult(null);
            setError(null);
            setLoading(false);
            return;
        }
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
