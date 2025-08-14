
"use client";

import { useState, useCallback } from 'react';

export const useDocumentEncodeWorker = () => {
    const [result, setResult] = useState<any>(null);
    const [error, setError] = useState<any>(null);
    const [loading, setLoading] = useState(false);

    const postMessage = (message: any, transfer?: Transferable[]) => {
        setResult(null);
        setError(null);
        setLoading(true);

        if (typeof window === 'undefined') {
            setError(new Error("Web Workers are not supported in this environment."));
            setLoading(false);
            return;
        }

        const worker = new Worker('/document-encode-worker.js');

        worker.onmessage = (event: MessageEvent<any>) => {
            if (event.data.error) {
                setError(new Error(event.data.error));
            } else {
                setResult(event.data);
            }
            setLoading(false);
            worker.terminate();
        };

        worker.onerror = (err) => {
            setError(err);
            setLoading(false);
            worker.terminate();
        };
        
        if (transfer) {
            worker.postMessage(message, transfer);
        } else {
            worker.postMessage(message);
        }
    };

    const reset = useCallback(() => {
        setResult(null);
        setError(null);
        setLoading(false);
    }, []);

    return { postMessage, result, error, loading, reset };
};

    