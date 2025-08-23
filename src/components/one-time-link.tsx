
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
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";

export default function OneTimeLink() {
  const { toast } = useToast();

  // Create state
  const [secretMessage, setSecretMessage] = useState("");
  const [generatedLink, setGeneratedLink] = useState<string | null>(null);
  const [hasCopied, setHasCopied] = useState(false);

  const {
    postMessage: postEncode,
    result: encodeResult,
    error: encodeError,
    loading: isEncoding,
    reset: resetEncode,
  } = useWorker("/one-time-link-encode-worker.js");

  const isLoading = isEncoding;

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
    // The worker will generate a key
    postEncode({ message: secretMessage });
  }, [secretMessage, postEncode, toast]);

  useEffect(() => {
    if (encodeResult) {
      const baseUrl = window.location.origin + '/s';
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
