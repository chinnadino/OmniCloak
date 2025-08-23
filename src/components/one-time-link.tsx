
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
  Eye,
  EyeOff,
  Key,
  Link as LinkIcon,
  Loader2,
  Lock,
  Share2,
  Trash2,
  Unlock,
  ServerCrash
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";

export default function OneTimeLink() {
  const { toast } = useToast();

  // Create state
  const [secretMessage, setSecretMessage] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [generatedLink, setGeneratedLink] = useState<string | null>(null);
  const [hasCopied, setHasCopied] = useState(false);

  // View state
  const [secretPayload, setSecretPayload] = useState<string | null>(null);
  const [viewPassword, setViewPassword] = useState("");
  const [showViewPassword, setShowViewPassword] = useState(false);
  const [decryptedMessage, setDecryptedMessage] = useState<string | null>(null);
  const [viewed, setViewed] = useState(false);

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

  // --- ENCODING ---
  const handleGenerateLink = useCallback(() => {
    if (!secretMessage || !password) {
      toast({
        variant: "destructive",
        title: "Missing Information",
        description: "Please provide a secret message and a password.",
      });
      return;
    }
    postEncode({ message: secretMessage, password });
  }, [secretMessage, password, postEncode, toast]);

  useEffect(() => {
    if (encodeResult) {
      const baseUrl = window.location.href.split('#')[0];
      setGeneratedLink(`${baseUrl}#${encodeResult.payload}`);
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
  const handleViewSecret = useCallback(() => {
    if (!secretPayload || !viewPassword) {
      toast({
        variant: 'destructive',
        title: 'Missing Information',
        description: 'A password is required to view the secret.'
      });
      return;
    }
    postDecode({ payload: secretPayload, password: viewPassword });
  }, [secretPayload, viewPassword, postDecode, toast]);

  useEffect(() => {
    if (decodeResult) {
      setDecryptedMessage(decodeResult.message);
      setViewed(true); // Mark as viewed
      resetDecode();
    }
  }, [decodeResult, resetDecode]);

  useEffect(() => {
    if (decodeError) {
      let description = "An unknown error occurred.";
      if (decodeError.message.includes('Malformed UTF-8 data') || decodeError.message.includes('decryption failed')) {
        description = "Failed to decrypt the secret. The password may be incorrect.";
      }
      toast({
        variant: 'destructive',
        title: 'Decryption Failed',
        description: description,
      });
      setSecretPayload(null); // Burn the payload on failed attempt
      setViewed(true);
    }
  }, [decodeError, toast]);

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
    setPassword("");
    setGeneratedLink(null);
    setHasCopied(false);
    resetEncode();
  }

  // --- RENDER LOGIC ---
  if (secretPayload && !viewed) {
    return (
      <Card className="max-w-2xl mx-auto animate-fade-in">
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Unlock /> View Secret</CardTitle>
          <CardDescription>
            A secret message has been shared with you. Enter the password to view it. This can only be done once.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="view-password">Password</Label>
            <div className="relative">
              <Key className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
              <Input
                id="view-password"
                type={showViewPassword ? "text" : "password"}
                placeholder="Enter password to decrypt the message"
                className="pl-10 pr-10"
                value={viewPassword}
                onChange={(e) => setViewPassword(e.target.value)}
                disabled={isDecoding}
              />
              <button
                type="button"
                className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground"
                onClick={() => setShowViewPassword(!showViewPassword)}
              >
                {showViewPassword ? <EyeOff /> : <Eye />}
              </button>
            </div>
          </div>
        </CardContent>
        <CardFooter>
          <Button
            className="w-full"
            onClick={handleViewSecret}
            disabled={isLoading || !viewPassword}
          >
            {isDecoding ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Unlock className="mr-2 h-4 w-4" />
            )}
            View Secret
          </Button>
        </CardFooter>
      </Card>
    );
  }

  if (viewed) {
     return (
        <Card className="max-w-2xl mx-auto animate-fade-in">
             <CardHeader>
                <CardTitle className="flex items-center gap-2"><Trash2 /> Secret Viewed</CardTitle>
                <CardDescription>
                    The secret has been displayed and the link has been destroyed.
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
                        The secret could not be retrieved. This may be due to an incorrect password. The link has been destroyed for security.
                      </AlertDescription>
                    </Alert>
                )}
            </CardContent>
        </Card>
     )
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
        <div className="space-y-2">
          <Label htmlFor="create-password">Password</Label>
          <div className="relative">
            <Key className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
            <Input
              id="create-password"
              type={showPassword ? "text" : "password"}
              placeholder="A strong password is required to secure your secret"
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
                        Send this link to your recipient. It will only work one time. Remember to share the password separately!
                    </AlertDescription>
                </Alert>
            </div>
        )}
      </CardContent>
      <CardFooter className="flex-col gap-4">
        <Button
          onClick={handleGenerateLink}
          disabled={isLoading || !secretMessage || !password}
          className="w-full"
        >
          {isEncoding ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <Lock className="mr-2 h-4 w-4" />
          )}
          Create Secure Link
        </Button>
        <Button variant="outline" className="w-full" onClick={resetAll} disabled={isLoading}>
            Reset
        </Button>
      </CardFooter>
    </Card>
  );
}
