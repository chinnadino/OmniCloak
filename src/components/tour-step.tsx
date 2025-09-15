
"use client";

import React, { useEffect, useRef, useState } from 'react';
import { useTour } from './tour-provider';
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover';
import { Button } from './ui/button';
import { cn } from '@/lib/utils';
import { Lightbulb, X } from 'lucide-react';

interface TourStepProps {
  children: React.ReactNode;
  tour: string;
  step: number;
  title: string;
  description: string;
  className?: string;
}

export const TourStep = ({
  children,
  tour,
  step,
  title,
  description,
  className,
}: TourStepProps) => {
  const { activeTour, activeStep, startTour, nextStep, stopTour } = useTour();
  const [isOpen, setIsOpen] = useState(false);
  const triggerRef = useRef<HTMLDivElement>(null);

  const isMyStep = activeTour === tour && activeStep === step;

  useEffect(() => {
    // Automatically start the tour for the first step if it's not already active
    if (step === 1) {
        startTour(tour);
    }
  }, [tour, step, startTour]);

  useEffect(() => {
    if (isMyStep) {
      setIsOpen(true);
      // Optional: scroll the element into view
      triggerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } else {
      setIsOpen(false);
    }
  }, [isMyStep]);

  const handleNext = () => {
    nextStep();
  };
  
  const handleStop = () => {
    stopTour();
  };

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild ref={triggerRef}>
        <div className={cn("relative rounded-md transition-all duration-300", 
            isMyStep && "ring-2 ring-primary ring-offset-2 ring-offset-background shadow-primary",
            className
            )}>
          {children}
        </div>
      </PopoverTrigger>
      {isMyStep && (
        <PopoverContent
          side="bottom"
          align="start"
          className="z-50 w-80"
          onInteractOutside={(e) => e.preventDefault()} // Prevent closing on outside click
        >
          <div className="space-y-4">
            <div className="flex justify-between items-start">
                <div className='flex items-center gap-2'>
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                        <Lightbulb className="h-5 w-5" />
                    </span>
                    <h3 className="font-semibold leading-none tracking-tight">{title}</h3>
                </div>
                <Button variant="ghost" size="icon" className='h-6 w-6' onClick={handleStop}>
                   <X className='h-4 w-4'/>
                </Button>
            </div>
            <p className="text-sm text-muted-foreground">{description}</p>
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={handleStop}>Skip Tour</Button>
              <Button onClick={handleNext}>Next</Button>
            </div>
          </div>
        </PopoverContent>
      )}
    </Popover>
  );
};

    