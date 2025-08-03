"use client";

import { useState, useEffect, useRef } from 'react';

export const useWorker = (scriptPath: string) => {
    const [result, setResult] = useState<any>(null);
    const [error, setError] = useState<any>(null);
    const workerRef = useRef<Worker | null>(null);

    useEffect(() => {
        const worker = new Worker(scriptPath);
        workerRef.current = worker;

        worker.onmessage = (event) => {
            if (event.data.error) {
                setError(event.data.error);
                setResult(null);
            } else {
                setResult(event.data);
                setError(null);
            }
        };

        worker.onerror = (err) => {
            setError(err);
            setResult(null);
        };

        return () => {
            worker.terminate();
        };
    }, [scriptPath]);

    const postMessage = (message: any) => {
        if (workerRef.current) {
            setResult(null);
            setError(null);
            workerRef.current.postMessage(message);
        }
    };

    return { worker: workerRef.current, postMessage, result, error };
};

    