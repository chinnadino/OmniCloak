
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { useWorker } from "@/hooks/use-worker";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { generateDecoyText } from "@/ai/flows/decoy-text-generation";
import {
  Download,
  Image as ImageIcon,
  Key,
  Loader2,
  Lock,
  UploadCloud,
  Eye,
  EyeOff,
  Unlock,
  Copy,
  CopyCheck,
  Binary,
  Wand2,
  Sparkles,
} from "lucide-react";
import Image from "next/image";
import {
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  useEffect,
  useCallback,
} from "react";
import { Separator } from "./ui/separator";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "./ui/collapsible";


export default function DualLayerCloak() {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("encode");

  // --- Shared State ---
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // --- Encode State ---
  const [decoyMessage, setDecoyMessage] = useState("");
  const [secretMessage, setSecretMessage] = useState("");
  const [secretPassword, setSecretPassword] = useState("");
  const [showSecretPassword, setShowSecretPassword] = useState(false);
  const [decoyPrompt, setDecoyPrompt] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  
  // --- Decode State ---
  const [decodeSecretPassword, setDecodeSecretPassword] = useState("");
  const [showDecodeSecretPassword, setShowDecodeSecretPassword] = useState(false);

  const [decodedDecoyMessage, setDecodedDecoyMessage] = useState<string | null>(null);
  const [decodedSecretMessage, setDecodedSecretMessage] = useState<string | null>(null);

  const [hasCopiedDecoy, setHasCopiedDecoy] = useState(false);
  const [hasCopiedSecret, setHasCopiedSecret] = useState(false);
  
  // --- Worker Hooks ---
  const { postMessage: postDecoyEncode, result: decoyEncodeResult, error: decoyEncodeError, loading: isDecoyEncoding, reset: resetDecoyEncode } = useWorker('/dual-layer-decoy-encode-worker.js');
  const { postMessage: postSecretEncode, result: secretEncodeResult, error: secretEncodeError, loading: isSecretEncoding, reset: resetSecretEncode } = useWorker('/dual-layer-encode-worker.js');
  const { postMessage: postDecoyDecode, result: decoyDecodeResult, error: decoyDecodeError, loading: isDecodingDecoy, reset: resetDecoyDecode } = useWorker('/dual-layer-decoy-decode-worker.js');
  const { postMessage: postSecretDecode, result: secretDecodeResult, error: secretDecodeError, loading: isDecodingSecret, reset: resetSecretDecode } = useWorker('/dual-layer-decode-worker.js');

  const isEncoding = isDecoyEncoding || isSecretEncoding;
  const isProcessing = isEncoding || isDecodingDecoy || isDecodingSecret || isGenerating;

  const resetAllStates = useCallback(() => {
    // Shared
    setImageFile(null);
    setImagePreview(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
    // Encode
    setDecoyMessage("");
    setSecretMessage("");
    setSecretPassword("");
    setDecoyPrompt("");
    setIsGenerating(false);
    resetDecoyEncode();
    resetSecretEncode();
    // Decode
    setDecodeSecretPassword("");
    setDecodedDecoyMessage(null);
    setDecodedSecretMessage(null);
    resetDecoyDecode();
    resetSecretDecode();
  }, [resetDecoyEncode, resetSecretEncode, resetDecoyDecode, resetSecretDecode]);

  const handleFileSelect = (file: File | null) => {
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast({
        variant: "destructive",
        title: "Invalid File Type",
        description: "Please upload an image file (e.g., PNG, JPEG).",
      });
      return;
    }

    resetAllStates();
    setImageFile(file);

    const reader = new FileReader();
    reader.onload = (e) => {
      setImagePreview(e.target?.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileSelect(e.dataTransfer.files[0]);
    }
  };

  const handleDownload = useCallback((blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }, []);

  const getImageData = (file: File): Promise<ImageData> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (e) => {
            const dataUrl = e.target?.result as string;
            const img = document.createElement('img');
            img.onload = () => {
                const canvas = document.createElement('canvas');
                canvas.width = img.width;
                canvas.height = img.height;
                const ctx = canvas.getContext('2d');
                if (!ctx) return reject(new Error("Could not get canvas context"));
                ctx.drawImage(img, 0, 0);
                resolve(ctx.getImageData(0, 0, canvas.width, canvas.height));
            };
            img.onerror = () => reject(new Error("Could not load image"));
            img.src = dataUrl;
        };
        reader.onerror = () => reject(new Error("Could not read file"));
        reader.readAsDataURL(file);
    });
  }

  // --- ENCODING ---
  const handleEncode = useCallback(async () => {
     if (!imageFile || !decoyMessage || !secretMessage || !secretPassword) {
      toast({
        variant: 'destructive',
        title: 'Missing Information',
        description: 'An image, both messages, and a secret password are required to encode.',
      });
      return;
    }
    
    try {
        const originalImageData = await getImageData(imageFile);
        postDecoyEncode({
            imageData: originalImageData,
            message: decoyMessage,
        }, [originalImageData.data.buffer]);

    } catch (err: any) {
        toast({ variant: 'destructive', title: "Encoding Error", description: err.message || "An unexpected error occurred" });
    }
  }, [imageFile, decoyMessage, secretMessage, secretPassword, postDecoyEncode, toast]);

  // Effect to chain encoding workers
  useEffect(() => {
    if (decoyEncodeResult) {
      const { imageData: decoyLayerData } = decoyEncodeResult;
      postSecretEncode({
            imageData: decoyLayerData,
            message: secretMessage,
            password: secretPassword,
        }, [decoyLayerData.data.buffer]);
      resetDecoyEncode();
    }
  }, [decoyEncodeResult, postSecretEncode, secretMessage, secretPassword, resetDecoyEncode]);

  useEffect(() => {
    if (secretEncodeResult && imageFile) {
       const { imageData: finalImageData } = secretEncodeResult;
        const finalCanvas = document.createElement('canvas');
        finalCanvas.width = finalImageData.width;
        finalCanvas.height = finalImageData.height;
        finalCanvas.getContext('2d')!.putImageData(finalImageData, 0, 0);

        finalCanvas.toBlob((blob) => {
            if (blob) {
                handleDownload(blob, `dual-layer-${imageFile.name}.png`);
                toast({
                    title: "Encoding Successful!",
                    description: "Your new dual-layer image is downloading.",
                });
            }
        }, 'image/png');
        resetSecretEncode();
    }
  }, [secretEncodeResult, imageFile, handleDownload, toast, resetSecretEncode]);
  
  useEffect(() => {
      if (decoyEncodeError) toast({ variant: 'destructive', title: "Decoy Encoding Error", description: decoyEncodeError.message });
      if (secretEncodeError) toast({ variant: 'destructive', title: "Secret Encoding Error", description: secretEncodeError.message });
  }, [decoyEncodeError, secretEncodeError, toast]);


  // --- DECODING ---
  const handleDecode = useCallback(async (level: 'decoy' | 'secret') => {
    if (!imageFile) return;

    if (level === 'secret' && !decodeSecretPassword) {
        toast({ variant: 'destructive', title: 'Password Required', description: 'The secret password is required to decode the secret message.'});
        return;
    }
    
    try {
      const imageData = await getImageData(imageFile);
      if (level === 'decoy') {
          setDecodedDecoyMessage(null);
          postDecoyDecode({ imageData }, [imageData.data.buffer]);
      } else {
          setDecodedSecretMessage(null);
          postSecretDecode({ imageData, password: decodeSecretPassword }, [imageData.data.buffer]);
      }
    } catch(err: any) {
        const errorMessage = err.message || 'Could not process image.';
        if (!errorMessage.includes('marker not found')) {
            toast({ variant: 'destructive', title: `Decoding Error`, description: errorMessage });
        }
    }
  }, [imageFile, decodeSecretPassword, postDecoyDecode, postSecretDecode, toast]);

  useEffect(() => {
    if (decoyDecodeResult) {
      setDecodedDecoyMessage(decoyDecodeResult.message);
      toast({title: "Decoding Successful", description: `The decoy message has been extracted.`})
      resetDecoyDecode();
    }
  }, [decoyDecodeResult, resetDecoyDecode, toast]);

  useEffect(() => {
    if (secretDecodeResult) {
      setDecodedSecretMessage(secretDecodeResult.message);
      toast({title: "Decoding Successful", description: `The secret message has been extracted.`})
      resetSecretDecode();
    }
  }, [secretDecodeResult, resetSecretDecode, toast]);

   useEffect(() => {
      const handleError = (level: 'decoy' | 'secret', error: Error | null) => {
        if (!error) return;
        
        const errorMessage = error.message || "An unexpected error occurred";
        let title = `Decoding ${level} failed`;
        let description = errorMessage;

        if (errorMessage.includes('marker not found')) {
           title = `Message Not Found`;
           description = `No ${level} message could be found in this image.`;
        } else if (errorMessage.includes('Incorrect password')) {
            title = 'Decoding Failed';
            description = 'The password provided was incorrect.';
        } else if (errorMessage.includes('password is required')) {
            title = 'Password Required';
            description = `A password is required to decode the ${level} message.`;
        }

        toast({ variant: 'destructive', title, description });
      }
      handleError('decoy', decoyDecodeError);
      handleError('secret', secretDecodeError);
   }, [decoyDecodeError, secretDecodeError, toast]);


  const handleCopy = useCallback((text: string | null, type: 'decoy' | 'secret') => {
    if(!text) return;
    navigator.clipboard.writeText(text).then(() => {
        if (type === 'decoy') setHasCopiedDecoy(true);
        else setHasCopiedSecret(true);
        toast({ title: 'Copied to clipboard!' });
    });
  }, [toast]);

  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (hasCopiedDecoy) {
        timer = setTimeout(() => setHasCopiedDecoy(false), 2000);
    }
    return () => clearTimeout(timer);
  }, [hasCopiedDecoy]);

   useEffect(() => {
    let timer: NodeJS.Timeout;
    if (hasCopiedSecret) {
        timer = setTimeout(() => setHasCopiedSecret(false), 2000);
    }
    return () => clearTimeout(timer);
  }, [hasCopiedSecret]);

  const handleGenerateDecoy = useCallback(async () => {
    if (!decoyPrompt) return;
    setIsGenerating(true);
    try {
        const result = await generateDecoyText({ prompt: decoyPrompt });
        setDecoyMessage(result.decoyText);
        toast({ title: 'Decoy message generated!'});
    } catch(err: any) {
        toast({ variant: 'destructive', title: 'Generation Failed', description: err.message || 'An unknown error occurred.'});
    } finally {
        setIsGenerating(false);
    }
  }, [decoyPrompt, toast]);


  return (
    <div className="grid grid-cols-1 lg:grid-cols-5 gap-8 animate-fade-in">
      <Card
        className="lg:col-span-2 h-fit"
        onDragEnter={() => setIsDragging(true)}
      >
        <CardHeader>
          <CardTitle>Source Image</CardTitle>
          <CardDescription>
            The image used to hide both messages.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div
            className={cn(
              "relative border-2 border-dashed rounded-lg p-6 text-center transition-colors duration-300 aspect-square flex items-center justify-center",
              isDragging
                ? "border-primary bg-primary/10"
                : "border-border hover:border-primary/50",
              isProcessing && "cursor-not-allowed opacity-50"
            )}
            onDragLeave={() => setIsDragging(false)}
            onDragOver={(e) => e.preventDefault()}
            onDrop={isProcessing ? undefined : handleDrop}
          >
            {imagePreview ? (
              <Image
                src={imagePreview}
                alt="Image preview"
                fill
                className="rounded-lg object-contain animate-fade-in"
              />
            ) : (
              <div className="flex flex-col items-center justify-center space-y-4">
                <UploadCloud className="w-16 h-16 text-muted-foreground" />
                <p className="text-muted-foreground px-4">
                  Drag & drop image here
                </p>
              </div>
            )}
            <Input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              onChange={(e: ChangeEvent<HTMLInputElement>) => handleFileSelect(e.target.files?.[0] ?? null)}
              disabled={isProcessing}
            />
          </div>
        </CardContent>
        {imageFile && (
          <CardFooter>
            <Button
              variant="outline"
              className="w-full"
              onClick={resetAllStates}
              disabled={isProcessing}
            >
              Clear Image & Reset
            </Button>
          </CardFooter>
        )}
      </Card>

      <div className="lg:col-span-3 space-y-8">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="encode" disabled={isProcessing}>
                    <Lock className="mr-2 h-4 w-4"/> Encode
                </TabsTrigger>
                <TabsTrigger value="decode" disabled={isProcessing}>
                    <Unlock className="mr-2 h-4 w-4" /> Decode
                </TabsTrigger>
            </TabsList>
            <TabsContent value="encode">
                <Card>
                    <CardHeader>
                        <CardTitle>Encode Messages</CardTitle>
                        <CardDescription>
                            Hide a decoy message (easy to find) and a secret message (hard to find).
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <Collapsible>
                            <div className="space-y-2">
                                <div className="flex justify-between items-center">
                                    <Label htmlFor="decoyMessage">Decoy Message (Layer 1 - Not Encrypted)</Label>
                                     <CollapsibleTrigger asChild>
                                        <Button variant="ghost" size="sm" disabled={!imageFile || isProcessing}>
                                            <Wand2 className="mr-2 h-4 w-4" />
                                            Generate with AI
                                        </Button>
                                    </CollapsibleTrigger>
                                </div>
                                <Textarea
                                    id="decoyMessage"
                                    placeholder="The message an attacker is meant to find..."
                                    value={decoyMessage}
                                    onChange={(e) => setDecoyMessage(e.target.value)}
                                    disabled={!imageFile || isProcessing}
                                    rows={3}
                                />
                            </div>
                            <CollapsibleContent className="space-y-2 pt-4">
                                <Label htmlFor="decoy-prompt">AI Prompt</Label>
                                <div className="flex gap-2">
                                    <Input 
                                        id="decoy-prompt"
                                        placeholder="e.g., a short, casual meeting reminder"
                                        value={decoyPrompt}
                                        onChange={(e) => setDecoyPrompt(e.target.value)}
                                        disabled={isProcessing}
                                    />
                                    <Button onClick={handleGenerateDecoy} disabled={!decoyPrompt || isProcessing}>
                                        {isGenerating ? <Loader2 className="animate-spin" /> : <Sparkles />}
                                    </Button>
                                </div>
                            </CollapsibleContent>
                        </Collapsible>

                        <Separator className="my-6" />
                         {/* Secret */}
                        <div className="space-y-2">
                            <Label htmlFor="secretMessage">Secret Message (Layer 2)</Label>
                            <Textarea
                                id="secretMessage"
                                placeholder="The real secret you want to protect..."
                                value={secretMessage}
                                onChange={(e) => setSecretMessage(e.target.value)}
                                disabled={!imageFile || isProcessing}
                                rows={3}
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="secretPassword">Secret Password (Required)</Label>
                             <div className="relative">
                                <Key className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                                <Input
                                id="secretPassword"
                                type={showSecretPassword ? "text" : "password"}
                                placeholder="A strong password is required for the secret"
                                className="pl-10 pr-10"
                                value={secretPassword}
                                onChange={(e) => setSecretPassword(e.target.value)}
                                disabled={!imageFile || isProcessing}
                                />
                                <button
                                type="button"
                                suppressHydrationWarning
                                className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground"
                                onClick={() => setShowSecretPassword(!showSecretPassword)}
                                >
                                {showSecretPassword ? <EyeOff /> : <Eye />}
                                </button>
                            </div>
                        </div>

                    </CardContent>
                    <CardFooter>
                         <Button
                            onClick={handleEncode}
                            disabled={!imageFile || !decoyMessage || !secretMessage || !secretPassword || isProcessing}
                            className="w-full"
                            >
                            {isEncoding ? (
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            ) : (
                                <Download className="mr-2 h-4 w-4" />
                            )}
                            Encode & Download PNG
                        </Button>
                    </CardFooter>
                </Card>
            </TabsContent>
            <TabsContent value="decode">
                <Card>
                     <CardHeader>
                        <CardTitle>Decode Messages</CardTitle>
                        <CardDescription>
                            Extract one or both messages from a dual-layer image.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-6">
                        {/* Decode Decoy */}
                        <div className="space-y-2">
                            <Label>Decoy Message (Not Encrypted)</Label>
                            <div className="flex gap-2">
                                <Button variant="secondary" onClick={() => handleDecode('decoy')} disabled={!imageFile || isProcessing} className="w-full">
                                    {isDecodingDecoy ? <Loader2 className="animate-spin"/> : 'Decode Decoy Message'}
                                </Button>
                            </div>
                        </div>
                       
                        {/* Decode Secret */}
                         <div className="space-y-2">
                            <Label htmlFor="decodeSecretPassword">Secret Password</Label>
                            <div className="flex gap-2">
                                <div className="relative flex-grow">
                                    <Key className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                                    <Input
                                    id="decodeSecretPassword"
                                    type={showDecodeSecretPassword ? "text" : "password"}
                                    placeholder="Password for the secret..."
                                    className="pl-10 pr-10"
                                    value={decodeSecretPassword}
                                    onChange={(e) => setDecodeSecretPassword(e.target.value)}
                                    disabled={!imageFile || isProcessing}
                                    />
                                    <button
                                    type="button"
                                    suppressHydrationWarning
                                    className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground"
                                    onClick={() => setShowDecodeSecretPassword(!showDecodeSecretPassword)}
                                    >
                                    {showDecodeSecretPassword ? <EyeOff /> : <Eye />}
                                    </button>
                                </div>
                                <Button onClick={() => handleDecode('secret')} disabled={!imageFile || isProcessing}>
                                    {isDecodingSecret ? <Loader2 className="animate-spin"/> : 'Decode Secret'}
                                </Button>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </TabsContent>
        </Tabs>

        {activeTab === 'decode' && (
          <Card className="animate-fade-in mt-8">
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><Binary /> Results</CardTitle>
              <CardDescription>Extracted messages will appear below.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                {/* Decoy Output */}
                <div className="space-y-2">
                    <div className="flex justify-between items-center">
                        <Label htmlFor="decoyOutput">Decoded Decoy Message</Label>
                        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleCopy(decodedDecoyMessage, 'decoy')} disabled={!decodedDecoyMessage}>
                            {hasCopiedDecoy ? <CopyCheck className="h-4 w-4"/> : <Copy className="h-4 w-4"/>}
                        </Button>
                    </div>
                     <Textarea
                        id="decoyOutput"
                        placeholder="Decoded message will appear here..."
                        value={decodedDecoyMessage || ""}
                        readOnly
                        rows={2}
                        className="font-code bg-muted/50 placeholder:text-muted-foreground/50"
                    />
                </div>
                 <Separator />
                {/* Secret Output */}
                <div className="space-y-2">
                     <div className="flex justify-between items-center">
                        <Label htmlFor="secretOutput">Decoded Secret Message</Label>
                         <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleCopy(decodedSecretMessage, 'secret')} disabled={!decodedSecretMessage}>
                            {hasCopiedSecret ? <CopyCheck className="h-4 w-4"/> : <Copy className="h-4 w-4"/>}
                        </Button>
                    </div>
                     <Textarea
                        id="secretOutput"
                        placeholder="Decoded message will appear here..."
                        value={decodedSecretMessage || ""}
                        readOnly
                        rows={2}
                        className="font-code bg-muted/50 placeholder:text-muted-foreground/50"
                    />
                </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
