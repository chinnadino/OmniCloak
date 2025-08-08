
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
import { app, db } from '@/lib/firebase';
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
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';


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
    const collectionName = status === 'success' ? 'login_success_events' : 'login_failure_events';
    try {
      const logData: { email: string; timestamp: any; reason?: string } = {
        email: email,
        timestamp: serverTimestamp(),
      };
      if (status === 'failure' && errorReason) {
        logData.reason = errorReason;
      }
      await addDoc(collection(db, collectionName), logData);
    } catch (e) {
      console.error(`Error logging to ${collectionName}: `, e);
    }
  };

  const logPasswordResetRequest = async (status: 'success' | 'failure', errorReason?: string) => {
    try {
      const logData: { email: string; timestamp: any; status: string; reason?: string } = {
        email: resetEmail,
        timestamp: serverTimestamp(),
        status: status,
      };
      if (status === 'failure' && errorReason) {
        logData.reason = errorReason;
      }
      await addDoc(collection(db, 'password_reset_events'), logData);
    } catch (e) {
      // This error is expected if Firestore rules don't allow unauthenticated writes.
      // We will log it to the console for debugging but not show a toast to the user.
      console.error('Error logging password reset request: ', e);
    }
  };

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    let loggedIn = false;
    
    try {
      await signInWithEmailAndPassword(auth, email, password);
      loggedIn = true;
      await logLoginAttempt('success');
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
      if (reason) {
        await logLoginAttempt('failure', reason);
      }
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
      await sendPasswordResetEmail(auth, resetEmail);
      // The user gets the email. Now, attempt to log this event.
      // This may fail due to permissions, but that's okay.
      await logPasswordResetRequest('success'); 
      toast({
        title: "Password Reset Email Sent",
        description: "Check your inbox for a link to reset your password.",
      });
      setShowResetDialog(false);
      setResetEmail("");
    } catch (error: any) {
      // This catch block will primarily handle errors from sendPasswordResetEmail itself.
      // We'll also log the failure of the send attempt.
      let description = 'An unknown error occurred.';
      let reason = 'unknown_error';
      if (error.code === 'auth/user-not-found') {
        description = 'No user found with this email address.';
        reason = 'user-not-found';
      } else {
        description = error.message;
        reason = error.code;
      }
      await logPasswordResetRequest('failure', reason);
      toast({
        variant: "destructive",
        title: "Reset Failed",
        description: description,
      });
    } finally {
      setIsResetting(false);
    }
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
