
"use client";

import { useState, useEffect, useRef } from 'react';

type WorkerResult = {
    data: any;
    error: any;
}

export const useWorker = (scriptPath: string) => {
    const [result, setResult] = useState<any>(null);
    const [error, setError] = useState<any>(null);
    const [loading, setLoading] = useState(false);
    const workerRef = useRef<Worker | null>(null);

    useEffect(() => {
        // Use `new URL` to create the worker. This is the recommended approach for Next.js/Turbopack.
        const worker = new Worker(new URL(scriptPath, import.meta.url));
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
    }, [scriptPath]);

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
