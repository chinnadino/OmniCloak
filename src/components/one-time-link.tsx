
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { useWorker } from "@/hooks/use-worker";
import {
  Clipboard,
  ClipboardCheck,
  Link as LinkIcon,
  Loader2,
  Lock,
  Share2,
  Trash2,
  ServerCrash,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";

export default function OneTimeLink() {
  const { toast } = useToast();

  // Create state
  const [secretMessage, setSecretMessage] = useState("");
  const [generatedLink, setGeneratedLink] = useState<string | null>(null);
  const [hasCopied, setHasCopied] = useState(false);

  // View state
  const [secretPayload, setSecretPayload] = useState<string | null>(null);
  const [decryptedMessage, setDecryptedMessage] = useState<string | null>(null);
  const [viewed, setViewed] = useState(false);
  const [decryptionError, setDecryptionError] = useState(false);

  const {
    postMessage: postEncode,
    result: encodeResult,
    error: encodeError,
    loading: isEncoding,
    reset: resetEncode,
  } = useWorker("/one-time-link-encode-worker.js");
  const {
    postMessage: postDecode,
    result: decodeResult,
    error: decodeError,
    loading: isDecoding,
    reset: resetDecode,
  } = useWorker("/one-time-link-decode-worker.js");

  const isLoading = isEncoding || isDecoding;
  
  // Effect to check URL for a secret payload on component mount
  useEffect(() => {
    const hash = window.location.hash.slice(1);
    if (hash) {
      setSecretPayload(hash);
      // Clear the hash to enforce one-time view
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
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


  // --- ENCODING ---
  const handleGenerateLink = useCallback(() => {
    if (!secretMessage) {
      toast({
        variant: "destructive",
        title: "Missing Information",
        description: "Please provide a secret message.",
      });
      return;
    }
    // No password needed, the worker will generate a key
    postEncode({ message: secretMessage });
  }, [secretMessage, postEncode, toast]);

  useEffect(() => {
    if (encodeResult) {
      const baseUrl = window.location.href.split('#')[0];
      // The worker returns both the payload and the key
      setGeneratedLink(`${baseUrl}#${encodeResult.payload}.${encodeResult.key}`);
      toast({
        title: "Link Generated!",
        description: "Your secure one-time link is ready to be copied.",
      });
      resetEncode();
    }
  }, [encodeResult, resetEncode, toast]);

  useEffect(() => {
    if (encodeError) {
      toast({
        variant: "destructive",
        title: "Failed to Generate Link",
        description: encodeError.message || "An unknown error occurred.",
      });
    }
  }, [encodeError, toast]);
  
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

  const handleCopyToClipboard = useCallback(() => {
    if (!generatedLink) return;
    navigator.clipboard.writeText(generatedLink).then(() => {
      setHasCopied(true);
      toast({ title: "Copied to clipboard!" });
    });
  }, [generatedLink, toast]);

  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (hasCopied) {
      timer = setTimeout(() => setHasCopied(false), 2000);
    }
    return () => clearTimeout(timer);
  }, [hasCopied]);

  const resetAll = () => {
    setSecretMessage("");
    setGeneratedLink(null);
    setHasCopied(false);
    resetEncode();
  }

  // --- RENDER LOGIC ---
  if (secretPayload) {
    if (isLoading) {
       return (
        <Card className="max-w-2xl mx-auto animate-fade-in">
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
      );
    }

    if (viewed) {
        return (
            <Card className="max-w-2xl mx-auto animate-fade-in">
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
                            The secret could not be retrieved. The link may have been corrupted or was invalid.
                        </AlertDescription>
                        </Alert>
                    )}
                </CardContent>
            </Card>
        )
    }
    // This state should ideally not be reached if auto-decryption works
    return null;
  }


  return (
    <Card className="max-w-2xl mx-auto animate-fade-in">
      <CardHeader>
        <CardTitle className="flex items-center gap-2"><Share2 /> Create a One-Time Secret Link</CardTitle>
        <CardDescription>
          Encrypt a message that can only be viewed once. The link is self-destructing and the data never touches our servers.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="secret-message">Secret Message</Label>
          <Textarea
            id="secret-message"
            placeholder="Type your secret here. It will be encrypted in your browser."
            value={secretMessage}
            onChange={(e) => setSecretMessage(e.target.value)}
            rows={5}
            disabled={isLoading}
          />
        </div>
        
        {generatedLink && (
            <div className="space-y-2 pt-4 animate-fade-in">
                 <div className="flex justify-between items-center">
                    <Label htmlFor="generated-link">Your Secure Link</Label>
                     <Button variant="ghost" size="sm" onClick={handleCopyToClipboard}>
                        {hasCopied ? <ClipboardCheck /> : <Clipboard />}
                        <span className="ml-2">{hasCopied ? "Copied!" : "Copy"}</span>
                    </Button>
                </div>
                <Input id="generated-link" readOnly value={generatedLink} className="font-code text-xs" />
                <Alert>
                    <LinkIcon className="h-4 w-4" />
                    <AlertTitle>Share Securely!</AlertTitle>
                    <AlertDescription>
                        Send this link to your recipient. It will only work one time and will expire immediately after being viewed.
                    </AlertDescription>
                </Alert>
            </div>
        )}
      </CardContent>
      <CardFooter className="flex-col gap-4">
        <Button
          onClick={handleGenerateLink}
          disabled={isLoading || !secretMessage}
          className="w-full"
        >
          {isEncoding ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <Lock className="mr-2 h-4 w-4" />
          )}
          Create Secure Link
        </Button>
        {generatedLink && (
            <Button variant="outline" className="w-full" onClick={resetAll} disabled={isLoading}>
                Create Another
            </Button>
        )}
      </CardFooter>
    </Card>
  );
}
