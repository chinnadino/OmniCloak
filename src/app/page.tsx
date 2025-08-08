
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
import { logPasswordResetRequest } from '@/app/actions';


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

  const logLoginAttempt = async (status: 'success' | 'failure', errorReason?: string) => {
    // This function will be implemented later
  };

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    let loggedIn = false;
    
    try {
      await signInWithEmailAndPassword(auth, email, password);
      loggedIn = true;
      // await logLoginAttempt('success');
      toast({
        title: 'Login Successful',
        description: "Welcome back! You're being redirected.",
      });
    } catch (error: any) {
      let description = 'An unknown error occurred.';
      let reason: string | undefined;
      if (error.code === 'auth/invalid-credential' || error.code === 'auth/wrong-password' || error.code === 'auth/user-not-found') {
        description = 'Invalid email or password. Please try again.';
        reason = 'invalid_credentials';
        console.log(`Login failed for ${email}: Invalid credentials.`);
      } else {
        description = error.message;
        reason = error.code;
        console.error('Login failed:', error);
      }
      // if (reason) {
      //   await logLoginAttempt('failure', reason);
      // }
      toast({
        variant: 'destructive',
        title: 'Login Failed',
        description: description,
      });
    } finally {
        setIsLoading(false);
        if(loggedIn) {
            router.push('/app');
        }
    }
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
      // We always want to show a success message to prevent user enumeration.
      // We'll still try to send the email and log it.
      await sendPasswordResetEmail(auth, resetEmail);
      await logPasswordResetRequest(resetEmail);
    } catch (error: any) {
      if (error.code === 'auth/too-many-requests') {
        await logPasswordResetRequest(resetEmail); // Log the attempt even if rate-limited
        toast({
           variant: "destructive",
           title: "Too Many Requests",
           description: "You've requested a password reset too many times. Please wait a moment before trying again.",
        });
        setIsResetting(false);
        return; // Exit the function here
      }
      // We only log other errors, but don't show them to the user unless it's not a 'user-not-found' error.
      if (error.code !== 'auth/user-not-found') {
         console.error("Password reset error:", error);
         toast({
            variant: "destructive",
            title: "Reset Failed",
            description: "An unexpected error occurred. Please try again later.",
         });
         setIsResetting(false);
         return; // Exit the function here
      }
       // If the user is not found, we still want to log the attempt.
       await logPasswordResetRequest(resetEmail);
    } 

    // Always show success to the user.
    toast({
        title: "Password Reset Requested",
        description: "If an account with that email exists, a reset link has been sent.",
    });
    setShowResetDialog(false);
    setResetEmail("");
    setIsResetting(false);
  };


  return (
    <main className="flex items-center justify-center min-h-screen bg-background p-4">
      <Card className="w-full max-w-md shadow-2xl">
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
        </form>
      </Card>
      <AlertDialog open={showResetDialog} onOpenChange={setShowResetDialog}>
        <AlertDialogContent>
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
