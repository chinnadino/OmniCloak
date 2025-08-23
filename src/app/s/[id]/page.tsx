
'use client';

import { revealSecret } from '@/ai/flows/one-time-link';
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
import { Loader2, ServerCrash, Share2, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';

export default function ViewSecretPage({ params }: { params: { id: string } }) {
  const [secret, setSecret] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(false);
  const fetchInitiated = useRef(false);

  useEffect(() => {
    // This guard prevents the effect from running twice in development's Strict Mode
    if (fetchInitiated.current) {
      return;
    }
    fetchInitiated.current = true;
    
    const fetchSecret = async () => {
      try {
        const result = await revealSecret({ secretId: params.id });
        if (result.secret) {
          setSecret(result.secret);
        } else {
          // This handles the case where the secret is not found (already viewed or invalid)
          setError(true);
        }
      } catch (e) {
        console.error(e);
        setError(true);
      } finally {
        setIsLoading(false);
      }
    };
    if (params.id) {
        fetchSecret();
    } else {
        setError(true);
        setIsLoading(false);
    }
  }, [params.id]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-screen bg-muted/30">
        <Card className="max-w-2xl mx-auto animate-fade-in w-full">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Loader2 className="animate-spin" /> Unlocking Secret...
            </CardTitle>
            <CardDescription>
              Please wait while we securely retrieve the message. This may take a moment.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex justify-center items-center h-40">
            <Loader2 className="w-12 h-12 text-primary animate-spin" />
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center min-h-screen bg-muted/30">
       <Card className="max-w-2xl mx-auto animate-fade-in w-full shadow-2xl">
        <CardHeader>
           <CardTitle className="flex items-center gap-2">
            {secret ? <Share2 /> : <Trash2 />}
            {secret ? 'One-Time Secret' : 'Link Expired or Invalid'}
          </CardTitle>
          <CardDescription>
            {secret
              ? "This secret has been revealed and is now permanently deleted."
              : "This link has already been used or never existed. The secret is gone forever."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {secret ? (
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
          ) : (
            <Alert variant="destructive">
              <ServerCrash className="h-4 w-4" />
              <AlertTitle>Cannot Retrieve Secret</AlertTitle>
              <AlertDescription>
                The secret could not be found. This is expected if the link has already been viewed.
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
        <CardFooter>
            <Button asChild className="w-full">
                <Link href="/">Return to OmniCloak</Link>
            </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
