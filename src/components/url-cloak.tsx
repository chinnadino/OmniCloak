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
import {
  Clipboard,
  ClipboardCheck,
  FileQuestion,
  Loader2,
  Lock,
  Link as LinkIcon,
  Unlock,
} from "lucide-react";
import {
  useState,
  useEffect,
} from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";


// This function wraps the Web Worker logic in a Promise, making it awaitable.
const runWorker = (workerPath: string, payload: any): Promise<any> => {
    return new Promise((resolve, reject) => {
        const worker = new Worker(workerPath);

        worker.onmessage = (event) => {
            if (event.data.error) {
                reject(new Error(event.data.error));
            } else {
                resolve(event.data);
            }
            worker.terminate();
        };

        worker.onerror = (error) => {
            console.error("Actual Worker Error Obj:", error);
            reject(new Error(`Worker failed: ${error.message}`));
            worker.terminate();
        };
        
        worker.postMessage(payload);
    });
};


export default function URLCloak() {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("encode");

  // Encode state
  const [decoyMessage, setDecoyMessage] = useState("");
  const [secretMessage, setSecretMessage] = useState("");
  const [cloakedUrl, setCloakedUrl] = useState<string | null>(null);
  const [isEncoding, setIsEncoding] = useState(false);
  const [hasCopied, setHasCopied] = useState(false);

  // Decode state
  const [urlToDecode, setUrlToDecode] = useState("");
  const [decodedMessage, setDecodedMessage] = useState<string | null>(null);
  const [isDecoding, setIsDecoding] = useState(false);
  
  const isLoading = isEncoding || isDecoding;
  
  // Robustly handle Unicode strings for btoa
  const utf8_to_b64 = (str: string) => {
    return window.btoa(unescape(encodeURIComponent(str)));
  }

  // Robustly handle Unicode strings for atob
  const b64_to_utf8 = (str: string) => {
    return decodeURIComponent(escape(window.atob(str)));
  }

  const createHtmlDataUrl = (decoyHtml: string) => {
    const base64Html = utf8_to_b64(decoyHtml);
    return `data:text/html;base64,${base64Html}`;
  }

  const handleEncode = async () => {
    if (!secretMessage || !decoyMessage) {
      toast({
        variant: "destructive",
        title: "Missing Information",
        description: "Please provide a decoy message and a secret message.",
      });
      return;
    }

    setIsEncoding(true);
    setCloakedUrl(null);

    try {
        const decoyHtmlTemplate = `
            <!DOCTYPE html>
            <html lang="en">
            <head>
                <meta charset="UTF-8">
                <meta name="viewport" content="width=device-width, initial-scale=1.0">
                <title>Message</title>
                <style>
                    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; display: flex; align-items: center; justify-content: center; min-height: 100vh; margin: 0; background-color: #f0f2f5; color: #1c1e21; }
                    .container { text-align: center; background-color: #ffffff; padding: 40px; border-radius: 12px; box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1); max-width: 500px; margin: 20px; }
                    p { font-size: 1.2rem; line-height: 1.6; }
                </style>
            </head>
            <body>
                <div class="container">
                    <p>${decoyMessage.replace(/</g, "&lt;").replace(/>/g, "&gt;")}</p>
                </div>
            </body>
            </html>
        `;

        const { result: finalCloakedHtml } = await runWorker('/zerowidth-encode-worker.js', {
            text: decoyHtmlTemplate,
            secret: secretMessage,
        });

        const finalUrl = createHtmlDataUrl(finalCloakedHtml);
        setCloakedUrl(finalUrl);

        toast({
            title: "URL Cloaked!",
            description: "Your secret message has been invisibly hidden in the URL below.",
        });
    } catch(err: any) {
        toast({
            variant: "destructive",
            title: "Encoding Failed",
            description: err.message || "An unknown error occurred.",
        });
    } finally {
        setIsEncoding(false);
    }
  }

  const handleDecode = async () => {
     if (!urlToDecode) return;
     
     setIsDecoding(true);
     setDecodedMessage(null);
     
     try {
        let textToProcess = urlToDecode;
        if (urlToDecode.startsWith('data:text/html;base64,')) {
            const base64Part = urlToDecode.substring('data:text/html;base64,'.length);
            try {
                textToProcess = b64_to_utf8(base64Part);
            } catch (e) {
                // If Base64 decoding fails, it might be a regular string with invisible chars
                textToProcess = urlToDecode;
            }
        }
        
        const { result } = await runWorker('/zerowidth-decode-worker.js', { text: textToProcess });

        if (result) {
            setDecodedMessage(result);
        } else {
            setDecodedMessage(null);
             toast({
                title: "No Message Found",
                description: "No invisible secret message was found in the provided URL.",
            });
        }
     } catch (err: any) {
        toast({
            variant: 'destructive',
            title: 'Decoding Error',
            description: err.message || "An unexpected error occurred."
        })
     } finally {
        setIsDecoding(false);
     }
  }

  const handleCopyToClipboard = () => {
    if (!cloakedUrl) return;
    navigator.clipboard.writeText(cloakedUrl).then(() => {
        setHasCopied(true);
        toast({ title: "Copied to clipboard!" });
    });
  }

  useEffect(() => {
    if (hasCopied) {
      const timer = setTimeout(() => setHasCopied(false), 2000);
      return () => clearTimeout(timer);
    }
  }, [hasCopied]);

  return (
    <div className="animate-fade-in">
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="encode" disabled={isLoading}>
                <Lock className="mr-2 h-4 w-4"/> Encode
            </TabsTrigger>
            <TabsTrigger value="decode" disabled={isLoading}>
                <Unlock className="mr-2 h-4 w-4" /> Decode
            </TabsTrigger>
        </TabsList>
        <TabsContent value="encode">
           <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2"><LinkIcon className="text-primary"/> Cloak: Hide a Message in a URL</CardTitle>
                <CardDescription>
                This tool generates a special URL. When opened in a browser, it shows your decoy message. When pasted back here, it reveals your secret.
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                 <div className="space-y-2">
                    <Label htmlFor="decoyMessage">Decoy Message</Label>
                    <Textarea
                        id="decoyMessage"
                        placeholder="The public message everyone will see."
                        value={decoyMessage}
                        onChange={(e) => setDecoyMessage(e.target.value)}
                        disabled={isLoading}
                        rows={3}
                    />
                </div>
                <div className="space-y-2">
                    <Label htmlFor="secretMessage">Secret Message</Label>
                    <Textarea
                        id="secretMessage"
                        placeholder="The real message you want to hide."
                        value={secretMessage}
                        onChange={(e) => setSecretMessage(e.target.value)}
                        disabled={isLoading}
                        rows={3}
                    />
                </div>
               
                {isEncoding && (
                    <div className="space-y-2 pt-4">
                        <Label>Generated URL</Label>
                        <div className="border rounded-md p-4 bg-muted/50 min-h-[60px] animate-pulse">
                          <div className="h-4 bg-muted-foreground/20 rounded w-full"></div>
                        </div>
                    </div>
                )}
                {cloakedUrl && (
                     <div className="space-y-2 pt-4 animate-fade-in">
                        <div className="flex justify-between items-center">
                            <Label htmlFor="cloakedUrl">Cloaked URL</Label>
                            <Button variant="ghost" size="sm" onClick={handleCopyToClipboard}>
                                {hasCopied ? <ClipboardCheck /> : <Clipboard />}
                                <span className="ml-2">{hasCopied ? "Copied!" : "Copy"}</span>
                            </Button>
                        </div>
                        <Textarea
                            id="cloakedUrl"
                            value={cloakedUrl}
                            readOnly
                            rows={3}
                            className="text-sm font-code"
                        />
                         <Alert>
                            <LinkIcon className="h-4 w-4" />
                            <AlertTitle>Success!</AlertTitle>
                            <AlertDescription>
                                Your secret message is now invisibly stored in the URL above. Paste it in a browser to see the decoy, or back here to decode.
                            </AlertDescription>
                        </Alert>
                    </div>
                )}
            </CardContent>
             <CardFooter>
                 <Button
                    onClick={handleEncode}
                    disabled={isLoading || !secretMessage || !decoyMessage}
                    className="w-full"
                >
                    {isEncoding ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                    <Lock className="mr-2 h-4 w-4" />
                    )}
                    Generate Cloaked URL
                </Button>
             </CardFooter>
        </Card>
        </TabsContent>
        <TabsContent value="decode">
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2"><Unlock /> Uncloak: Extract a Message from a URL</CardTitle>
                    <CardDescription>
                     Paste a cloaked URL here to extract the hidden secret message.
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="space-y-2">
                        <Label htmlFor="urlToDecode">Cloaked URL</Label>
                        <Textarea
                            id="urlToDecode"
                            placeholder="Paste the URL you received here..."
                            value={urlToDecode}
                            onChange={(e) => setUrlToDecode(e.target.value)}
                            disabled={isLoading}
                            rows={5}
                        />
                    </div>
                    {isDecoding ? (
                         <div className="w-full text-center mb-2 animate-fade-in">
                            <Loader2 className="mr-2 h-4 w-4 animate-spin inline-block" />
                            <p className="text-sm text-muted-foreground inline-block">Searching for secret message...</p>
                        </div>
                    ) : decodedMessage ? (
                        <div className="space-y-2 animate-fade-in">
                            <Label>Extracted Secret Message</Label>
                            <Textarea
                                value={decodedMessage}
                                readOnly
                                rows={3}
                                className="font-code bg-muted/50"
                            />
                        </div>
                    ) : (
                        <Alert variant="default" className="bg-muted/50">
                            <FileQuestion className="h-4 w-4" />
                            <AlertTitle>Ready to Decode</AlertTitle>
                            <AlertDescription>
                             Paste a URL into the box above and click the button to find a hidden message.
                            </AlertDescription>
                        </Alert>
                    )}
                </CardContent>
                 <CardFooter>
                    <Button onClick={handleDecode} disabled={isLoading || !urlToDecode} className="w-full">
                        {isDecoding ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : <Unlock className="mr-2 h-4 w-4"/>}
                        Decode URL
                    </Button>
                </CardFooter>
            </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
