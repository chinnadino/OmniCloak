
"use client";

import Link from 'next/link';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { KeyRound, AtSign, Loader2, Eye, EyeOff } from 'lucide-react';
import { Logo } from '@/components/logo';
import { useState, type FormEvent } from 'react';
import { getAuth, sendPasswordResetEmail, signInWithEmailAndPassword } from 'firebase/auth';
import { app } from '@/lib/firebase';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { logLogin } from '@/lib/logger';
import { cn } from '@/lib/utils';


export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [showResetDialog, setShowResetDialog] = useState(false);
  const [resetEmail, setResetEmail] = useState("");
  const [isResetting, setIsResetting] = useState(false);
  const { toast } = useToast();
  const router = useRouter();
  const auth = getAuth(app);

  const handleLogin = (e: FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    
    signInWithEmailAndPassword(auth, email, password)
      .then((userCredential) => {
        const user = userCredential.user;
        if (!user.emailVerified) {
          toast({
            variant: 'destructive',
            title: 'Email Not Verified',
            description: 'Please verify your email before logging in.',
          });
          router.push(`/verify-email?email=${encodeURIComponent(email)}`);
          // No need to set isLoading to false, as we are redirecting away
          return;
        }

        toast({
          title: 'Login Successful',
          description: "Welcome back! You're being redirected.",
        });
        logLogin('success', { email: user.email! });
        router.push('/app');
      })
      .catch((error: any) => {
        let description = 'An unknown error occurred.';
        let reason = 'unknown_error';

        if (error.code === 'auth/invalid-credential' || error.code === 'auth/wrong-password' || error.code === 'auth/user-not-found') {
          description = 'Invalid email or password. Please try again.';
          reason = 'invalid_credential';
        } else {
          description = error.message;
          reason = error.code;
        }
        logLogin('failure', { email, reason });
        toast({
          variant: 'destructive',
          title: 'Login Failed',
          description: description,
        });
        setIsLoading(false);
      });
  };

  const handlePasswordReset = async () => {
    if (!resetEmail) {
      toast({
        variant: "destructive",
        title: "Email Required",
        description: "Please enter your email address.",
      });
      return;
    }
    setIsResetting(true);
    
    try {
      await sendPasswordResetEmail(auth, resetEmail);
      toast({
          title: "Password Reset Requested",
          description: "If an account with that email exists, a reset link has been sent. Please check your spam folder.",
      });
    } catch (error: any) {
       let description = "An unknown error occurred while trying to send the reset email.";
       if (error.code === 'auth/too-many-requests') {
          description = "You've requested a password reset too many times. Please wait a moment before trying again.";
       } else if (error.code !== 'auth/user-not-found') {
          // We don't want to reveal if a user exists or not for security reasons,
          // but we can log other errors.
          console.error("Password reset error:", error);
       }
       // For user-facing toast, we always show a generic success message
       // to avoid user enumeration attacks. The actual error is logged to console.
        toast({
          title: "Password Reset Requested",
          description: "If an account with that email exists, a reset link has been sent. Please check your spam folder.",
      });
    } finally {
      setShowResetDialog(false);
      setResetEmail("");
      setIsResetting(false);
    }
  };


  return (
    <main className="flex items-center justify-center min-h-screen bg-background p-4">
      <Card className="w-full max-w-md shadow-2xl animate-fade-in-up">
        <CardHeader className="text-center">
          <div className="flex justify-center mb-4">
             <div className="p-3 rounded-full bg-primary/10">
              <Logo className="w-10 h-10 text-primary" />
            </div>
          </div>
          <CardTitle className="text-3xl font-bold font-headline">ImageCloak</CardTitle>
          <CardDescription>Securely hide your secrets in plain sight.</CardDescription>
        </CardHeader>
        <form onSubmit={handleLogin}>
          {isLoading ? (
            <CardContent className="flex items-center justify-center h-64 animate-fade-in">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </CardContent>
          ) : (
            <div className="animate-fade-in">
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <div className="relative">
                    <AtSign className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                    <Input 
                      id="email" 
                      type="email" 
                      placeholder="you@example.com" 
                      required 
                      className="pl-10" 
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      disabled={isLoading}
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="password">Password</Label>
                    <button
                      type="button"
                      suppressHydrationWarning
                      onClick={() => setShowResetDialog(true)}
                      className="text-xs text-primary underline-offset-4 hover:underline"
                    >
                      Forgot Password?
                    </button>
                  </div>
                  <div className="relative">
                    <KeyRound className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                    <Input 
                      id="password" 
                      type={showPassword ? "text" : "password"} 
                      placeholder="••••••••" 
                      required 
                      className="pl-10 pr-10" 
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      disabled={isLoading}
                    />
                    <button
                      type="button"
                      suppressHydrationWarning
                      className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground"
                      onClick={() => setShowPassword(!showPassword)}
                    >
                      {showPassword ? <EyeOff /> : <Eye />}
                    </button>
                  </div>
                </div>
              </CardContent>
              <CardFooter className="flex flex-col gap-4">
                <Button className="w-full" type="submit" disabled={isLoading}>
                  {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Login
                </Button>
                <p className="text-xs text-center text-muted-foreground">
                  Don&apos;t have an account?{' '}
                  <Link href="/signup" className="font-semibold underline hover:text-primary">
                    Sign up
                  </Link>
                </p>
              </CardFooter>
            </div>
          )}
        </form>
      </Card>
      <AlertDialog open={showResetDialog} onOpenChange={setShowResetDialog}>
        <AlertDialogContent className="animate-fade-in-up">
          <AlertDialogHeader>
            <AlertDialogTitle>Forgot Your Password?</AlertDialogTitle>
            <AlertDialogDescription>
              No problem. Enter your email address below and we&apos;ll send you a
              link to reset it.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="space-y-2">
            <Label htmlFor="reset-email">Email Address</Label>
            <Input
              id="reset-email"
              type="email"
              placeholder="you@example.com"
              value={resetEmail}
              onChange={(e) => setResetEmail(e.target.value)}
              disabled={isResetting}
            />
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isResetting}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handlePasswordReset} disabled={isResetting}>
              {isResetting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Send Reset Email
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </main>
  );
}
