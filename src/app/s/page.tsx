
"use client";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { useWorker } from "@/hooks/use-worker";
import {
  Loader2,
  Trash2,
  ServerCrash,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

export default function ViewSecretPage() {
  const { toast } = useToast();

  const [decryptedMessage, setDecryptedMessage] = useState<string | null>(null);
  const [errorState, setErrorState] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [hasProcessed, setHasProcessed] = useState(false);

  const {
    postMessage: postDecode,
    result: decodeResult,
    error: decodeError,
  } = useWorker("/one-time-link-decode-worker.js");

  // This single effect handles reading the hash, clearing it, and starting the decode.
  useEffect(() => {
    // This effect should only run once on the client after hydration.
    if (typeof window !== 'undefined' && !hasProcessed) {
      setHasProcessed(true); // Prevent this from ever running again.
      
      const secretPayload = window.location.hash.slice(1);
      
      // Clear the hash from the URL immediately to "burn" the link.
      window.history.replaceState(null, "", window.location.pathname + window.location.search);

      if (!secretPayload) {
        setErrorState(true);
        setIsLoading(false);
        return;
      }
      
      const parts = secretPayload.split('.');
      if (parts.length !== 2) {
          setErrorState(true);
          setIsLoading(false);
          toast({
              variant: 'destructive',
              title: 'Invalid Link',
              description: 'The secret link is malformed or corrupted.'
          });
          return;
      }

      const [payload, key] = parts;
      postDecode({ payload, key });
    }
  }, [hasProcessed, postDecode, toast]);

  
  // Effect to handle the result from the worker.
  useEffect(() => {
    if (decodeResult) {
      setDecryptedMessage(decodeResult.message);
      setIsLoading(false);
    }
  }, [decodeResult]);

  useEffect(() => {
    if (decodeError) {
      setErrorState(true);
      setIsLoading(false);
    }
  }, [decodeError]);


  if (isLoading) {
    return (
     <div className="flex items-center justify-center h-screen">
        <Card className="max-w-2xl mx-auto animate-fade-in w-full">
            <CardHeader>
                <CardTitle className="flex items-center gap-2"><Loader2 className="animate-spin" /> Decrypting Secret</CardTitle>
                <CardDescription>
                Please wait while we securely decrypt the message...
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
    <div className="flex items-center justify-center h-screen bg-muted/30">
        <Card className="max-w-2xl mx-auto animate-fade-in w-full shadow-2xl">
            <CardHeader>
                <CardTitle className="flex items-center gap-2"><Trash2 /> Link Expired</CardTitle>
                <CardDescription>
                    This secret link has been viewed and is now destroyed. To protect your secret, the content below cannot be viewed again.
                </CardDescription>
            </CardHeader>
            <CardContent>
                {decryptedMessage ? (
                    <div className="space-y-2">
                        <Label>Decrypted Message</Label>
                        <Textarea
                            value={decryptedMessage}
                            readOnly
                            rows={6}
                            className="font-code bg-muted/50"
                        />
                    </div>
                ) : (
                    <Alert variant="destructive">
                    <ServerCrash className="h-4 w-4" />
                    <AlertTitle>Decryption Failed</AlertTitle>
                    <AlertDescription>
                        The secret could not be retrieved. The link may have been corrupted, invalid, or was already viewed.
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
  )
}
