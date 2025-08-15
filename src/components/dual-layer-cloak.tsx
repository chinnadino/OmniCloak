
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
} from "lucide-react";
import Image from "next/image";
import {
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  useEffect,
} from "react";
import { Separator } from "./ui/separator";

// This function wraps the Web Worker logic in a Promise, making it awaitable.
const runWorker = (workerPath: string, payload: any, transfer?: Transferable[]): Promise<any> => {
    return new Promise((resolve, reject) => {
        const worker = new Worker(workerPath);

        worker.onmessage = (event) => {
            if (event.data.error) {
                console.error("Worker Error:", event.data.error);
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

        if (transfer && transfer.length > 0) {
            worker.postMessage(payload, transfer);
        } else {
            worker.postMessage(payload);
        }
    });
};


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
  const [decoyPassword, setDecoyPassword] = useState(""); // Kept for UI consistency, but not used by decoy worker
  const [secretPassword, setSecretPassword] = useState("");
  const [showDecoyPassword, setShowDecoyPassword] = useState(false);
  const [showSecretPassword, setShowSecretPassword] = useState(false);
  const [isEncoding, setIsEncoding] = useState(false);
  

  // --- Decode State ---
  const [decodeDecoyPassword, setDecodeDecoyPassword] = useState("");
  const [decodeSecretPassword, setDecodeSecretPassword] = useState("");
  const [showDecodeDecoyPassword, setShowDecodeDecoyPassword] = useState(false);
  const [showDecodeSecretPassword, setShowDecodeSecretPassword] = useState(false);
  const [isDecodingDecoy, setIsDecodingDecoy] = useState(false);
  const [isDecodingSecret, setIsDecodingSecret] = useState(false);

  const [decodedDecoyMessage, setDecodedDecoyMessage] = useState<string | null>(null);
  const [decodedSecretMessage, setDecodedSecretMessage] = useState<string | null>(null);

  const [hasCopiedDecoy, setHasCopiedDecoy] = useState(false);
  const [hasCopiedSecret, setHasCopiedSecret] = useState(false);

  const isProcessing = isEncoding || isDecodingDecoy || isDecodingSecret;

  const resetAllStates = () => {
    // Shared
    setImageFile(null);
    setImagePreview(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
    // Encode
    setDecoyMessage("");
    setSecretMessage("");
    setDecoyPassword("");
    setSecretPassword("");
    setIsEncoding(false);
    // Decode
    setDecodeDecoyPassword("");
    setDecodeSecretPassword("");
    setDecodedDecoyMessage(null);
    setDecodedSecretMessage(null);
    setIsDecodingDecoy(false);
    setIsDecodingSecret(false);
  };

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

  const handleDownload = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // --- ENCODING ---
  const handleEncode = async () => {
     if (!imageFile || !decoyMessage || !secretMessage || !secretPassword) {
      toast({
        variant: 'destructive',
        title: 'Missing Information',
        description: 'An image, both messages, and a secret password are required.',
      });
      return;
    }
    
    setIsEncoding(true);

    try {
        const originalImageData = await getImageData(imageFile);

        // Step 1: Encode the decoy message
        const { imageData: decoyLayerData } = await runWorker('/decoy-encode-worker.js', {
            imageData: originalImageData,
            message: decoyMessage,
            // password is not used for decoy, but we could pass it if we wanted
        }, [originalImageData.data.buffer]);

        // Step 2: Encode the secret message into the result of the first step
        const { imageData: finalImageData } = await runWorker('/dual-layer-encode-worker.js', {
            imageData: decoyLayerData,
            message: secretMessage,
            password: secretPassword,
        }, [decoyLayerData.data.buffer]);

        // Step 3: Create downloadable image from the final result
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

    } catch (err: any) {
        toast({ variant: 'destructive', title: "Encoding Error", description: err.message || "An unexpected error occurred" });
    } finally {
        setIsEncoding(false);
    }
  };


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


  // --- DECODING ---
  const handleDecode = async (level: 'decoy' | 'secret') => {
    if (!imageFile) return;

    if (level === 'secret' && !decodeSecretPassword) {
        toast({ variant: 'destructive', title: 'Password Required', description: 'The secret password is required to decode the secret message.'});
        return;
    }
    
    let setLoading, workerPath, payload;
    
    if (level === 'decoy') {
        setLoading = setIsDecodingDecoy;
        workerPath = '/decoy-decode-worker.js';
        payload = {}; // No password needed for decoy
        setDecodedDecoyMessage(null);
    } else { // secret
        setLoading = setIsDecodingSecret;
        workerPath = '/dual-layer-decode-worker.js';
        payload = { password: decodeSecretPassword };
        setDecodedSecretMessage(null);
    }
    
    setLoading(true);

    try {
        const imageData = await getImageData(imageFile);
        const result = await runWorker(workerPath, { ...payload, imageData }, [imageData.data.buffer]);
        
        if (level === 'decoy') {
            setDecodedDecoyMessage(result.message);
        } else {
            setDecodedSecretMessage(result.message);
        }
        toast({title: "Decoding Successful", description: `The ${level} message has been extracted.`})

    } catch (err: any) {
        toast({ variant: 'destructive', title: `Decoding ${level} failed`, description: err.message || "An unexpected error occurred" });
    } finally {
        setLoading(false);
    }
  }


  const handleCopy = (text: string, type: 'decoy' | 'secret') => {
    if(!text) return;
    navigator.clipboard.writeText(text).then(() => {
        if (type === 'decoy') setHasCopiedDecoy(true);
        else setHasCopiedSecret(true);
        toast({ title: 'Copied to clipboard!' });
    });
  }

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
                        {/* Decoy */}
                        <div className="space-y-2">
                            <Label htmlFor="decoyMessage">Decoy Message (Layer 1)</Label>
                            <Textarea
                                id="decoyMessage"
                                placeholder="The message an attacker is meant to find..."
                                value={decoyMessage}
                                onChange={(e) => setDecoyMessage(e.target.value)}
                                disabled={!imageFile || isProcessing}
                                rows={3}
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="decoyPassword">Decoy Password (Not Used)</Label>
                             <div className="relative">
                                <Key className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                                <Input
                                id="decoyPassword"
                                type={showDecoyPassword ? "text" : "password"}
                                placeholder="Decoy is not encrypted"
                                className="pl-10 pr-10"
                                value={decoyPassword}
                                onChange={(e) => setDecoyPassword(e.target.value)}
                                disabled={true}
                                />
                            </div>
                        </div>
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
                                placeholder="A strong password for your real secret..."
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
                            <Label htmlFor="decodeDecoyPassword">Decoy Password (Not Needed)</Label>
                            <div className="flex gap-2">
                                <div className="relative flex-grow">
                                    <Key className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                                    <Input
                                    id="decodeDecoyPassword"
                                    type={showDecodeDecoyPassword ? "text" : "password"}
                                    placeholder="Decoy is not encrypted"
                                    className="pl-10 pr-10"
                                    value={decodeDecoyPassword}
                                    onChange={(e) => setDecodeDecoyPassword(e.target.value)}
                                    disabled={true}
                                    />
                                </div>
                                <Button variant="secondary" onClick={() => handleDecode('decoy')} disabled={!imageFile || isProcessing}>
                                    {isDecodingDecoy ? <Loader2 className="animate-spin"/> : 'Decode Decoy'}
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
                                    placeholder="Password for the REAL secret..."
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
                                <Button onClick={() => handleDecode('secret')} disabled={!imageFile || !decodeSecretPassword || isProcessing}>
                                    {isDecodingSecret ? <Loader2 className="animate-spin"/> : 'Decode Secret'}
                                </Button>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </TabsContent>
        </Tabs>

        {activeTab === 'decode' && (
          <Card className="animate-fade-in">
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><Binary /> Results</CardTitle>
              <CardDescription>Extracted messages will appear below.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                {/* Decoy Output */}
                <div className="space-y-2">
                    <div className="flex justify-between items-center">
                        <Label htmlFor="decoyOutput">Decoded Decoy Message</Label>
                        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleCopy(decodedDecoyMessage!, 'decoy')} disabled={!decodedDecoyMessage}>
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
                         <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleCopy(decodedSecretMessage!, 'secret')} disabled={!decodedSecretMessage}>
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
