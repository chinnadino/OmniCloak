
"use client";

import React, { createContext, useContext, useState, ReactNode, useCallback, useEffect } from 'react';

type TourContextType = {
  activeTour: string | null;
  activeStep: number;
  startTour: (tourId: string) => void;
  nextStep: () => void;
  stopTour: () => void;
  isTourActive: (tourId: string) => boolean;
};

const TourContext = createContext<TourContextType | undefined>(undefined);

export const useTour = () => {
  const context = useContext(TourContext);
  if (!context) {
    throw new Error('useTour must be used within a TourProvider');
  }
  return context;
};

export const TourProvider = ({ children }: { children: ReactNode }) => {
  const [activeTour, setActiveTour] = useState<string | null>(null);
  const [activeStep, setActiveStep] = useState<number>(1);
  const [seenTours, setSeenTours] = useState<Set<string>>(new Set());

  useEffect(() => {
    try {
        const storedSeenTours = localStorage.getItem('seenTours');
        if (storedSeenTours) {
            setSeenTours(new Set(JSON.parse(storedSeenTours)));
        }
    } catch (error) {
        console.error("Could not parse seen tours from localStorage", error);
    }
  }, []);

  const markTourAsSeen = useCallback((tourId: string) => {
    setSeenTours(prev => {
        const newSet = new Set(prev);
        newSet.add(tourId);
        try {
            localStorage.setItem('seenTours', JSON.stringify(Array.from(newSet)));
        } catch (error) {
            console.error("Could not save seen tours to localStorage", error);
        }
        return newSet;
    });
  }, []);

  const startTour = useCallback((tourId: string) => {
    if (seenTours.has(tourId)) {
        return; // Don't start a tour that's already been seen
    }
    setActiveTour(tourId);
    setActiveStep(1);
  }, [seenTours]);

  const nextStep = useCallback(() => {
    setActiveStep(prev => prev + 1);
  }, []);

  const stopTour = useCallback(() => {
    if (activeTour) {
      markTourAsSeen(activeTour);
    }
    setActiveTour(null);
    setActiveStep(1);
  }, [activeTour, markTourAsSeen]);

  const isTourActive = useCallback((tourId: string) => {
    return activeTour === tourId;
  }, [activeTour]);

  return (
    <TourContext.Provider value={{ activeTour, activeStep, startTour, nextStep, stopTour, isTourActive }}>
      {children}
    </TourContext.Provider>
  );
};

    