
"use client";

import { Suspense, useEffect, useRef, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { getAuth, onAuthStateChanged, sendEmailVerification, type User } from 'firebase/auth';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { Loader2, MailCheck, MailWarning } from 'lucide-react';
import { app } from '@/lib/firebase';
import { logSignup } from '@/lib/logger';

function VerifyEmailContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const email = searchParams.get('email');
  const name = searchParams.get('name');
  const isNewUser = searchParams.get('isNewUser') === 'true';

  const auth = getAuth(app);
  const { toast } = useToast();

  const [user, setUser] = useState<User | null>(auth.currentUser);
  const [loading, setLoading] = useState(!auth.currentUser);
  const [isSending, setIsSending] = useState(false);
  const [countdown, setCountdown] = useState(60);
  const logEventFired = useRef(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setLoading(false);
      if (currentUser) {
        setUser(currentUser);

        // For new users, start the verification and logging logic
        if (isNewUser) {
          // Timer for displaying countdown on UI and enabling resend button
          let countdownInterval: NodeJS.Timeout;
          if (countdown > 0) {
            countdownInterval = setInterval(() => {
              setCountdown(prev => prev - 1);
            }, 1000);
          }
          
          // Timeout to log if verification is incomplete after 60s
          const verificationTimeout = setTimeout(() => {
            if (!logEventFired.current) {
                logEventFired.current = true;
                logSignup('verification_incomplete', {
                    email: currentUser.email!,
                    name: name || currentUser.displayName || "Unknown",
                });
            }
          }, 60000); // 60 seconds

          // Polling to check if email has been verified
          const verificationInterval = setInterval(async () => {
            await currentUser.reload();
            if (currentUser.emailVerified) {
              if (!logEventFired.current) {
                logEventFired.current = true; // Mark as logged
                clearTimeout(verificationTimeout);
                logSignup('success', {
                  email: currentUser.email!,
                  name: name || currentUser.displayName || "Unknown",
                });
              }
              clearInterval(verificationInterval);
              clearInterval(countdownInterval); // Stop UI countdown
              toast({
                title: "Email Verified!",
                description: "Your email has been successfully verified. Welcome!",
              });
              router.push('/app');
            }
          }, 3000); // Check every 3 seconds

          return () => {
            clearTimeout(verificationTimeout);
            clearInterval(verificationInterval);
            clearInterval(countdownInterval);
          };

        } else if (!isNewUser) {
           // For existing users just trying to log in without being verified
           const interval = setInterval(async () => {
            await currentUser.reload();
            if (currentUser.emailVerified) {
              clearInterval(interval);
              toast({
                title: "Email Verified!",
                description: "You can now log in.",
              });
              router.push('/');
            }
          }, 3000); // Check every 3 seconds

          return () => clearInterval(interval);
        }

      } else {
        setUser(null);
      }
    });

    return () => unsubscribe();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auth, router, toast, isNewUser, name]);

   useEffect(() => {
    if (countdown <= 0) {
        // No need for an interval when it's already 0
        return;
    }
    const timer = setInterval(() => {
        setCountdown(prev => prev - 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [countdown]);


  const handleResendVerification = async () => {
    if (!user) {
      toast({
        variant: "destructive",
        title: "Not Logged In",
        description: "You must be logged in to resend a verification email.",
      });
      router.push('/');
      return;
    }

    setIsSending(true);
    try {
      await sendEmailVerification(user);
      setCountdown(60); // Reset timer on resend
      toast({
        title: "Email Sent",
        description: "A new verification email has been sent. Please check your spam folder if you don't see it.",
      });
    } catch (error: any) {
       toast({
        variant: "destructive",
        title: "Failed to Send Email",
        description: error.message || "An unknown error occurred.",
      });
    } finally {
      setIsSending(false);
    }
  };

  if (loading) {
    return (
       <div className="flex items-center justify-center min-h-screen">
          <Loader2 className="h-10 w-10 animate-spin text-primary" />
       </div>
    );
  }

  return (
    <main className="flex items-center justify-center min-h-screen bg-background p-4">
      <Card className="w-full max-w-md shadow-2xl animate-fade-in-up">
        <CardHeader className="text-center">
           <div className="flex justify-center mb-4">
             <div className="p-3 rounded-full bg-primary/10">
              <MailWarning className="w-10 h-10 text-primary" />
            </div>
          </div>
          <CardTitle className="text-3xl font-bold font-headline">Check Your Email</CardTitle>
          <CardDescription>
            We've sent a verification link to <br/>
            <span className="font-semibold text-foreground">{email || user?.email}</span>
          </CardDescription>
        </CardHeader>
        <CardContent className="text-center space-y-4">
          <p className="text-muted-foreground text-sm">
            Please click the link in the email to continue. This page will automatically redirect after you've verified.
          </p>
           <p className="text-xs text-amber-600 dark:text-amber-500">
            Can&apos;t find it? Be sure to check your spam or junk folder.
          </p>
          <Button onClick={handleResendVerification} disabled={isSending || (isNewUser && countdown > 0)}>
            {isSending ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <MailCheck className="mr-2 h-4 w-4" />
            )}
            Resend Verification Email
          </Button>
           {isNewUser && countdown > 0 && (
             <p className="text-sm text-muted-foreground animate-fade-in">
                (Resend available in {countdown} seconds)
            </p>
           )}
        </CardContent>
      </Card>
    </main>
  );
}


export default function VerifyEmailPage() {
    return (
        <Suspense fallback={<div className="flex items-center justify-center min-h-screen"><Loader2 className="h-10 w-10 animate-spin text-primary" /></div>}>
            <VerifyEmailContent />
        </Suspense>
    )
}
