
'use client';

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { revealSecret } from '@/ai/flows/one-time-link';
import { Loader2, ServerCrash, Share2, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';


export default function ViewSecretPage() {
  const params = useParams();
  const [secret, setSecret] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const fetchInitiated = useRef(false);

  useEffect(() => {
    // This guard ensures the fetch only happens once, even in React's StrictMode.
    if (fetchInitiated.current) {
      return;
    }
    fetchInitiated.current = true;

    const secretId = params.id as string;
    
    if (secretId) {
      revealSecret({ secretId })
        .then(response => {
          setSecret(response.message);
        })
        .catch(err => {
          console.error("Failed to reveal secret:", err);
          setSecret(null); // Ensure secret is null on error
        })
        .finally(() => {
          setIsLoading(false);
        });
    } else {
        setIsLoading(false);
    }
  }, [params.id]);

  const renderContent = () => {
    if (isLoading) {
      return (
        <CardContent className="flex justify-center items-center h-40">
          <Loader2 className="w-12 h-12 text-primary animate-spin" />
        </CardContent>
      );
    }
  
    if (secret) {
      return (
        <CardContent>
          <div className="space-y-2">
            <Label htmlFor="secret-message">Decrypted Message</Label>
            <Textarea
              id="secret-message"
              value={secret}
              readOnly
              rows={6}
              className="font-code bg-muted/50"
            />
          </div>
        </CardContent>
      );
    }
  
    return (
      <CardContent>
        <Alert variant="destructive">
          <ServerCrash className="h-4 w-4" />
          <AlertTitle>Cannot Retrieve Secret</AlertTitle>
          <AlertDescription>
            The secret could not be found. This is expected if the link has already been viewed or has expired.
          </AlertDescription>
        </Alert>
      </CardContent>
    );
  };
  
  return (
    <div className="flex items-center justify-center min-h-screen bg-muted/30">
       <Card className="max-w-2xl mx-auto animate-fade-in w-full shadow-2xl">
        <CardHeader>
           <CardTitle className="flex items-center gap-2">
            {isLoading ? <Loader2 className="animate-spin" /> : secret ? <Share2 /> : <Trash2 />}
            {isLoading ? 'Unlocking Secret...' : secret ? 'One-Time Secret' : 'Link Expired or Invalid'}
          </CardTitle>
          <CardDescription>
            {isLoading 
              ? "Please wait while we securely retrieve the message."
              : secret
              ? "This secret has been revealed and is now permanently deleted from the server."
              : "This link has already been used, never existed, or has expired. The secret is gone forever."}
          </CardDescription>
        </CardHeader>
        {renderContent()}
        <CardFooter>
            <Button asChild className="w-full">
                <Link href="/">Return to OmniCloak</Link>
            </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
