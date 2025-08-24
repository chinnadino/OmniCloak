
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
import { createSecret } from "@/ai/flows/one-time-secret-flow";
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
  const [isLoading, setIsLoading] = useState(false);

  // --- ENCODING ---
  const handleGenerateLink = useCallback(async () => {
    if (!secretMessage) {
      toast({
        variant: "destructive",
        title: "Missing Information",
        description: "Please provide a secret message.",
      });
      return;
    }
    setIsLoading(true);
    setGeneratedLink(null);

    try {
        const result = await createSecret({ secret: secretMessage });
        const baseUrl = window.location.origin;
        setGeneratedLink(`${baseUrl}/s/${result.secretId}`);
        toast({
            title: "Link Generated!",
            description: "Your secure one-time link is ready to be copied.",
        });
    } catch (err: any) {
        toast({
            variant: "destructive",
            title: "Failed to Generate Link",
            description: err.message || "An unknown error occurred on the server.",
        });
    } finally {
        setIsLoading(false);
    }
    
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
          Store a secret message in volatile server memory that can only be viewed once. After the first view, the data is permanently deleted.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="secret-message">Secret Message</Label>
          <Textarea
            id="secret-message"
            placeholder="Type your secret here. It will be stored securely on the server."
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
                        Send this link to your recipient. It will only work one time and will be destroyed immediately after being viewed.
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
