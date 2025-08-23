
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

  const [secretPayload, setSecretPayload] = useState<string | null>(null);
  const [decryptedMessage, setDecryptedMessage] = useState<string | null>(null);
  const [viewed, setViewed] = useState(false);
  const [decryptionError, setDecryptionError] = useState(false);

  const {
    postMessage: postDecode,
    result: decodeResult,
    error: decodeError,
    loading: isDecoding,
    reset: resetDecode,
  } = useWorker("/one-time-link-decode-worker.js");

  // Effect to check URL for a secret payload on component mount
  useEffect(() => {
    // This effect should only run once on the client
    if (typeof window !== 'undefined') {
        const hash = window.location.hash.slice(1);
        if (hash) {
            setSecretPayload(hash);
            // Clear the hash to enforce one-time view
            window.history.replaceState(null, "", window.location.pathname + window.location.search);
        } else {
            // If there's no hash, mark as viewed with an error
            setDecryptionError(true);
            setViewed(true);
        }
    }
  }, []);

  // Effect to automatically decode when a payload is found
  useEffect(() => {
    if (secretPayload) {
      const parts = secretPayload.split('.');
      if (parts.length !== 2) {
          setDecryptionError(true);
          setViewed(true);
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
  }, [secretPayload, postDecode, toast]);

  
  // --- DECODING ---
  useEffect(() => {
    if (decodeResult) {
      setDecryptedMessage(decodeResult.message);
      setViewed(true); // Mark as viewed
      resetDecode();
    }
  }, [decodeResult, resetDecode]);

  useEffect(() => {
    if (decodeError) {
      setDecryptionError(true);
      setViewed(true);
    }
  }, [decodeError]);


  if (isDecoding || !viewed) {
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
    <div className="flex items-center justify-center h-screen">
        <Card className="max-w-2xl mx-auto animate-fade-in w-full">
            <CardHeader>
                <CardTitle className="flex items-center gap-2"><Trash2 /> Link Expired</CardTitle>
                <CardDescription>
                    This secret link has been viewed and is now destroyed.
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
                        The secret could not be retrieved. The link may have been corrupted, was invalid, or already viewed.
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
