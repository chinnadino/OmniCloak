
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
import {
  Clipboard,
  ClipboardCheck,
  Link as LinkIcon,
  Loader2,
  Lock,
  Share2,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";

// Client-side Base64 encoding
const encodeSecret = (secret: string): string => {
  try {
    return btoa(unescape(encodeURIComponent(secret)));
  } catch (e) {
    console.error("Failed to encode secret", e);
    return "";
  }
};

export default function OneTimeLink() {
  const { toast } = useToast();

  // Create state
  const [secretMessage, setSecretMessage] = useState("");
  const [generatedLink, setGeneratedLink] = useState<string | null>(null);
  const [hasCopied, setHasCopied] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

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
    setIsLoading(true);

    // Simulate a short delay for better UX
    setTimeout(() => {
        const encodedSecret = encodeSecret(secretMessage);
        if (!encodedSecret) {
            toast({
                variant: "destructive",
                title: "Failed to Generate Link",
                description: "Could not encode the secret message. Check for special characters.",
            });
            setIsLoading(false);
            return;
        }

        const baseUrl = window.location.origin;
        // We use a placeholder `s` route and put the real secret in the hash
        setGeneratedLink(`${baseUrl}/s/#${encodedSecret}`);
        toast({
            title: "Link Generated!",
            description: "Your secure one-time link is ready to be copied.",
        });
        setIsLoading(false);
    }, 500);
    
  }, [secretMessage, toast]);
  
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
    setIsLoading(false);
  }


  return (
    <Card className="max-w-2xl mx-auto animate-fade-in">
      <CardHeader>
        <CardTitle className="flex items-center gap-2"><Share2 /> Create a One-Time Secret Link</CardTitle>
        <CardDescription>
          Generate a link that reveals a secret message and then effectively self-destructs. The data is stored only in the link itself.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="secret-message">Secret Message</Label>
          <Textarea
            id="secret-message"
            placeholder="Type your secret here. It will be encoded directly into the link."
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
                <Input id="generated-link" readOnly value={generatedLink} className="font-code text-sm" />
                <Alert>
                    <LinkIcon className="h-4 w-4" />
                    <AlertTitle>Share Securely!</AlertTitle>
                    <AlertDescription>
                        Send this link to your recipient. After they open it, the secret will be removed from the URL, making it a one-time view.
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
          {isLoading ? (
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
