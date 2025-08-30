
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
import { textCloak } from "@/ai/flows/text-cloak";
import {
  AlertTriangle,
  Clipboard,
  ClipboardCheck,
  FileQuestion,
  Loader2,
  Lock,
  Sparkles,
  Unlock,
  Wand2,
} from "lucide-react";
import {
  useState,
  useEffect,
} from "react";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { z } from "zod";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";


const CoverStoryStyleSchema = z.enum([
    "Shopping List",
    "Short Poem",
    "Bug Report",
    "Business Email",
    "Recipe",
]);
type CoverStoryStyle = z.infer<typeof CoverStoryStyleSchema>;
const coverStoryOptions = CoverStoryStyleSchema.enum;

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


export default function TextCloak() {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("encode");

  // Encode state
  const [secretMessage, setSecretMessage] = useState("");
  const [coverStory, setCoverStory] = useState<CoverStoryStyle>("Shopping List");
  const [cloakedText, setCloakedText] = useState<string | null>(null);
  const [isEncoding, setIsEncoding] = useState(false);
  const [encodingStatus, setEncodingStatus] = useState<string | null>(null);
  const [hasCopied, setHasCopied] = useState(false);

  // Decode state
  const [textToDecode, setTextToDecode] = useState("");
  const [decodedMessage, setDecodedMessage] = useState<string | null>(null);
  const [isDecoding, setIsDecoding] = useState(false);
  
  const isLoading = isEncoding || isDecoding;

  const handleEncode = async () => {
    if (!secretMessage || !coverStory) {
      toast({
        variant: "destructive",
        title: "Missing Information",
        description: "Please provide a secret message and select a cover story style.",
      });
      return;
    }

    setIsEncoding(true);
    setCloakedText(null);
    setEncodingStatus("Step 1/2: Generating cover story...");

    try {
        // Step 1: Generate the cover text using the AI flow
        const aiResult = await textCloak({ secretMessage: "placeholder", coverStory });
        const coverText = aiResult.cloakedText;
        
        setEncodingStatus("Step 2/2: Hiding secret message...");

        // Step 2: Use the new worker to embed the secret message into the cover text
        const { result: finalCloakedText } = await runWorker('/zerowidth-encode-worker.js', {
            text: coverText,
            secret: secretMessage,
        });

        setCloakedText(finalCloakedText);
        toast({
            title: "Text Cloaked!",
            description: "Your secret message has been invisibly hidden in the text below.",
        });
    } catch(err: any) {
        const errorMessage = err.message || "";
        let description = "An unknown error occurred during encoding.";
        if (errorMessage.includes("too long for the cover text")) {
            description = "The secret message is too long for the AI-generated text. Please try a shorter message or generate a new text.";
        }
        toast({
            variant: "destructive",
            title: "Encoding Failed",
            description,
        });
    } finally {
        setIsEncoding(false);
        setEncodingStatus(null);
    }
  }

  const handleDecode = async () => {
     if (!textToDecode) return;
     
     setIsDecoding(true);
     setDecodedMessage(null);
     
     try {
        const { result } = await runWorker('/zerowidth-decode-worker.js', { text: textToDecode });
        if (result) {
            setDecodedMessage(result);
        } else {
            setDecodedMessage(null); // Explicitly set to null if no message found
             toast({
                title: "No Message Found",
                description: "No invisible secret message was found in the provided text.",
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
    if (!cloakedText) return;
    navigator.clipboard.writeText(cloakedText).then(() => {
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
       <Alert variant="warning" className="mb-4">
        <AlertTriangle className="h-4 w-4" />
        <AlertTitle>Mobile Use Warning</AlertTitle>
        <AlertDescription>
          This tool may not work correctly on mobile. Use a desktop for best results.
        </AlertDescription>
      </Alert>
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
                <CardTitle className="flex items-center gap-2"><Sparkles className="text-primary"/> Cloak: Hide a Message</CardTitle>
                <CardDescription>
                Write a secret message. AI will generate a cover text and invisibly embed your message within it.
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                <div className="space-y-2">
                    <Label htmlFor="secretMessage">Secret Message</Label>
                    <Textarea
                        id="secretMessage"
                        placeholder="e.g., meet at midnight"
                        value={secretMessage}
                        onChange={(e) => setSecretMessage(e.target.value)}
                        disabled={isLoading}
                        rows={3}
                    />
                </div>
                <div className="space-y-2">
                    <Label>Cover Story Style</Label>
                    <RadioGroup 
                        value={coverStory}
                        onValueChange={(value: CoverStoryStyle) => setCoverStory(value)}
                        className="grid grid-cols-2 gap-4"
                        disabled={isLoading}
                    >
                        {Object.values(coverStoryOptions).map((style) => (
                            <div className="flex items-center space-x-2" key={style}>
                                <RadioGroupItem value={style} id={`style-${style}`} />
                                <Label htmlFor={`style-${style}`}>{style}</Label>
                            </div>
                        ))}
                    </RadioGroup>
                </div>
               

                {isEncoding && !cloakedText && (
                    <div className="space-y-2 pt-4">
                        <Label>Generated Text</Label>
                        <div className="border rounded-md p-4 bg-muted/50 min-h-[120px] animate-pulse">
                          <div className="space-y-2">
                              <div className="h-4 bg-muted-foreground/20 rounded w-3/4"></div>
                              <div className="h-4 bg-muted-foreground/20 rounded w-1/2"></div>
                              <div className="h-4 bg-muted-foreground/20 rounded w-5/6"></div>
                          </div>
                        </div>
                    </div>
                )}
                {cloakedText && (
                     <div className="space-y-2 pt-4 animate-fade-in">
                        <div className="flex justify-between items-center">
                            <Label htmlFor="cloakedText">Generated Text</Label>
                            <Button variant="ghost" size="sm" onClick={handleCopyToClipboard}>
                                {hasCopied ? <ClipboardCheck /> : <Clipboard />}
                                <span className="ml-2">{hasCopied ? "Copied!" : "Copy"}</span>
                            </Button>
                        </div>
                        <Textarea
                            id="cloakedText"
                            value={cloakedText}
                            readOnly
                            rows={5}
                            className="text-sm"
                        />
                         <Alert>
                            <Sparkles className="h-4 w-4" />
                            <AlertTitle>Success!</AlertTitle>
                            <AlertDescription>
                                Your secret message is now invisibly stored in the text above. Copy and paste it anywhere.
                            </AlertDescription>
                        </Alert>
                    </div>
                )}
            </CardContent>
             <CardFooter className="flex-col gap-2">
                 {isEncoding && (
                    <div className="w-full text-center mb-2 animate-fade-in">
                        <Loader2 className="mr-2 h-4 w-4 animate-spin inline-block" />
                        <p className="text-sm text-muted-foreground inline-block">{encodingStatus}</p>
                    </div>
                 )}
                 <Button
                    onClick={handleEncode}
                    disabled={isLoading || !secretMessage}
                    className="w-full"
                >
                    {isEncoding ? (
                       <span>Processing...</span>
                    ) : (
                       <Wand2 className="mr-2 h-4 w-4" />
                    )}
                    Generate Cloaked Text
                </Button>
             </CardFooter>
        </Card>
        </TabsContent>
        <TabsContent value="decode">
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2"><Unlock /> Uncloak: Extract a Message</CardTitle>
                    <CardDescription>
                     Paste text here to extract a secret message hidden with zero-width characters.
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="space-y-2">
                        <Label htmlFor="textToDecode">Cloaked Text</Label>
                        <Textarea
                            id="textToDecode"
                            placeholder="Paste the text you received here..."
                            value={textToDecode}
                            onChange={(e) => setTextToDecode(e.target.value)}
                            disabled={isLoading}
                            rows={8}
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
                             Paste text into the box above and click the button to find a hidden message.
                            </AlertDescription>
                        </Alert>
                    )}
                </CardContent>
                 <CardFooter>
                    <Button onClick={handleDecode} disabled={isLoading || !textToDecode} className="w-full">
                        {isDecoding ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : <Unlock className="mr-2 h-4 w-4"/>}
                        Decode Text
                    </Button>
                </CardFooter>
            </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
