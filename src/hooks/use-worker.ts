
"use client";

import { useState, useCallback, useRef, useEffect } from 'react';

type WorkerResult<T> = {
    result: T | null;
    error: Error | null;
    loading: boolean;
    postMessage: (message: any, transfer?: Transferable[]) => void;
    reset: () => void;
};

export const useWorker = <T,>(workerPath: string): WorkerResult<T> => {
    const [result, setResult] = useState<T | null>(null);
    const [error, setError] = useState<Error | null>(null);
    const [loading, setLoading] = useState(false);
    const workerRef = useRef<Worker | null>(null);

    // Terminate worker on unmount
    useEffect(() => {
        return () => {
            if (workerRef.current) {
                workerRef.current.terminate();
                workerRef.current = null;
            }
        };
    }, []);

    const postMessage = useCallback((message: any, transfer?: Transferable[]) => {
        if (typeof window === 'undefined') {
            setError(new Error("Web Workers are not supported in this environment."));
            return;
        }

        // Terminate any existing worker before creating a new one
        if (workerRef.current) {
            workerRef.current.terminate();
        }

        setResult(null);
        setError(null);
        setLoading(true);

        const worker = new Worker(workerPath);
        workerRef.current = worker;

        worker.onmessage = (event: MessageEvent<any>) => {
            if (event.data.error) {
                setError(new Error(event.data.error));
            } else {
                setResult(event.data);
            }
            setLoading(false);
            worker.terminate();
            workerRef.current = null;
        };

        worker.onerror = (err) => {
            setError(new Error(err.message));
            setLoading(false);
            worker.terminate();
            workerRef.current = null;
        };

        if (transfer) {
            worker.postMessage(message, transfer);
        } else {
            worker.postMessage(message);
        }
    }, [workerPath]);

    const reset = useCallback(() => {
        setResult(null);
        setError(null);
        setLoading(false);
        if (workerRef.current) {
            workerRef.current.terminate();
            workerRef.current = null;
        }
    }, []);

    return { postMessage, result, error, loading, reset };
};
