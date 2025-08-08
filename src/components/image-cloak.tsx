
"use client";

import { analyzeImageAndMessage } from "@/ai/flows/image-encoding-advisor";
import { suggestMessageLength } from "@/ai/flows/suggest-message-length";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { useEncodeWorker } from "@/hooks/use-encode-worker";
import { useDecodeWorker } from "@/hooks/use-decode-worker";
import { cn } from "@/lib/utils";
import { Download, Image as ImageIcon, Key, Lightbulb, Loader2, Lock, UploadCloud } from "lucide-react";
import Image from "next/image";
import { useRef, useState, type ChangeEvent, type DragEvent, useEffect } from "react";
import { logEncodeDecode } from "@/lib/logger";
import { useAuth } from "./auth-provider";


type AiAnalysis = {
  maxCharacters: number;
  suggestedSettings: string;
} | null;

type OperationToLog = {
    type: 'encode' | 'decode';
    data: any;
} | null;

export default function ImageCloak() {
  const { toast } = useToast();
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState("encode");
  
  // Shared state
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [encodedUrl, setEncodedUrl] = useState<string|null>(null);
  
  // Encode state
  const [message, setMessage] = useState("");
  const [maxChars, setMaxChars] = useState(0);
  const [aiAnalysis, setAiAnalysis] = useState<AiAnalysis>(null);
  const { postMessage: postEncode, result: encodeResult, error: encodeError, loading: isEncoding } = useEncodeWorker();
  
  // Decode state
  const [decodedMessage, setDecodedMessage] = useState<string | null>(null);
  const { postMessage: postDecode, result: decodeResult, error: decodeError, loading: isDecoding } = useDecodeWorker();

  // Logging state
  const [operationToLog, setOperationToLog] = useState<OperationToLog>(null);

  const isLoading = isEncoding || isDecoding;

  // Dedicated effect for logging to solve race conditions
  useEffect(() => {
    if (operationToLog && user?.email) {
        logEncodeDecode(operationToLog.type, {
            ...operationToLog.data,
            userEmail: user.email,
        });
        // Clear the operation after logging
        setOperationToLog(null);
    }
  }, [operationToLog, user]);

  // Effect to handle encoding results
  useEffect(() => {
    if (encodeResult) {
      const { imageData } = encodeResult;
      const tempCanvas = document.createElement('canvas');
      tempCanvas.width = imageData.width;
      tempCanvas.height = imageData.height;
      const tempCtx = tempCanvas.getContext('2d');
      if (tempCtx) {
        tempCtx.putImageData(imageData, 0, 0);
        const url = tempCanvas.toDataURL('image/png');
        setEncodedUrl(url);
        setImagePreview(url);
        toast({
            title: "Encoding Successful!",
            description: "Your message has been hidden in the image.",
        });
        setOperationToLog({
            type: 'encode',
            data: { status: 'success', messageLength: message.length, imageName: imageFile?.name }
        });
      }
    }
  }, [encodeResult, imageFile?.name, message.length]);

  useEffect(() => {
    if (encodeError) {
        toast({ variant: "destructive", title: "Encoding Error", description: encodeError.message || "An unknown error occurred." });
        setOperationToLog({
            type: 'encode',
            data: { status: 'failure', error: encodeError.message, imageName: imageFile?.name }
        });
    }
  }, [encodeError, imageFile?.name]);

  // Effect to handle decoding results
  useEffect(() => {
    if (decodeResult) {
       if (decodeResult.message) {
            setDecodedMessage(decodeResult.message);
            toast({ title: "Decoding Successful!", description: "A secret message was found." });
            setOperationToLog({
                type: 'decode',
                data: { status: 'success', foundMessage: true, imageName: imageFile?.name }
            });
        } else {
            setDecodedMessage(""); // Indicate attempt was made, no message found
            toast({ variant: "destructive", title: "No Message Found", description: "Could not find a hidden message in this image." });
            setOperationToLog({
                type: 'decode',
                data: { status: 'success', foundMessage: false, imageName: imageFile?.name }
            });
        }
    }
  }, [decodeResult, imageFile?.name]);
  
  useEffect(() => {
    if (decodeError) {
        toast({ variant: "destructive", title: "Decoding Error", description: decodeError.message || "An unknown error occurred." });
        setDecodedMessage(null);
        setOperationToLog({
            type: 'decode',
            data: { status: 'failure', error: decodeError.message, imageName: imageFile?.name }
        });
    }
  }, [decodeError, imageFile?.name]);


  const toDataURL = (file: File): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });

  const resetState = (keepImage = false) => {
      if (!keepImage) {
        setImagePreview(null);
        setImageFile(null);
        if(fileInputRef.current) fileInputRef.current.value = "";
      }
      setMessage("");
      setMaxChars(0);
      setAiAnalysis(null);
      setDecodedMessage(null);
      setEncodedUrl(null);
      setIsAiLoading(false);
      setOperationToLog(null);
  };
  
  const handleTabChange = (value: string) => {
    if (isLoading) return;
    setActiveTab(value);
    resetState(true);
  }

  const handleFileSelect = (file: File | null) => {
    if (!file || !file.type.startsWith("image/")) {
      toast({
        variant: "destructive",
        title: "Invalid File",
        description: "Please upload a valid image file.",
      });
      return;
    }
    
    resetState();
    setImageFile(file);
    const previewUrl = URL.createObjectURL(file);
    setImagePreview(previewUrl);

    const img = new window.Image();
    img.onload = async () => {
      const canvas = canvasRef.current;
      if (canvas) {
          canvas.width = img.width;
          canvas.height = img.height;
          // Use willReadFrequently for performance
          const ctx = canvas.getContext('2d', { willReadFrequently: true });
          if (!ctx) return;
          ctx.drawImage(img, 0, 0);
          
          if (activeTab === 'encode') {
            setIsAiLoading(true);
            try {
                // Calculation is a fallback, AI is preferred
                const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
                const capacity = Math.floor((imageData.data.length / 4 * 3) / 8); // 3 bits per pixel (in R,G,B), 8 bits per char
                
                const dataUrl = await toDataURL(file);
                const { maxCharacters } = await suggestMessageLength({ photoDataUri: dataUrl });
                
                // Use the more conservative estimate between calculation and AI
                setMaxChars(Math.min(capacity, maxCharacters));

            } catch (error) {
                console.error("AI analysis failed, falling back to calculation", error);
                const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
                const capacity = Math.floor((imageData.data.length / 4 * 3) / 8);
                setMaxChars(capacity > 0 ? capacity : 0);
            } finally {
                setIsAiLoading(false);
            }
          }
      }
      URL.revokeObjectURL(previewUrl);
    };
    img.onerror = () => {
        toast({
            variant: "destructive",
            title: "Image Load Error",
            description: "Could not load the selected image.",
        });
        resetState();
    }
    img.src = previewUrl;
  };

  const handleImageUpload = (e: ChangeEvent<HTMLInputElement>) => {
    handleFileSelect(e.target.files?.[0] ?? null);
  };
  
  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    handleFileSelect(e.dataTransfer.files?.[0] ?? null);
  };

  const handleEncode = async () => {
    if (!imageFile || !message || !canvasRef.current) {
      toast({ title: "Missing Information", description: "Please provide an image and a message to encode." });
      return;
    }
    if (maxChars > 0 && message.length > maxChars) {
      toast({ variant: "destructive", title: "Message Too Long", description: `The message exceeds the capacity of this image. Max: ${maxChars} chars.` });
      return;
    }

    setAiAnalysis(null);
    setEncodedUrl(null);
    setOperationToLog(null);

    const ctx = canvasRef.current.getContext('2d', { willReadFrequently: true });
    if (!ctx) {
        toast({ variant: "destructive", title: "Canvas Error", description: "Could not get canvas context." });
        return;
    }
    const imageData = ctx.getImageData(0, 0, canvasRef.current.width, canvasRef.current.height);
    postEncode({
        imageData,
        message,
    }, [imageData.data.buffer]);
        
    // Get AI analysis on the original image for insights
    const dataUrl = await toDataURL(imageFile);
    setIsAiLoading(true);
    analyzeImageAndMessage({ imageDataUri: dataUrl, message }).then(setAiAnalysis).catch(e => console.error("AI analysis failed", e)).finally(() => setIsAiLoading(false));
  };

  const handleDecode = async () => {
    if (!imageFile || !canvasRef.current) {
      toast({ title: "Missing Image", description: "Please provide an image to decode." });
      return;
    }
    setDecodedMessage(null);
    setOperationToLog(null);
    
    const ctx = canvasRef.current.getContext('2d', { willReadFrequently: true });
    if (!ctx) {
        toast({ variant: "destructive", title: "Canvas Error", description: "Could not get canvas context." });
        return;
    }
    const imageData = ctx.getImageData(0, 0, canvasRef.current.width, canvasRef.current.height);
    postDecode({ imageData }, [imageData.data.buffer]);
  };
  
  const handleDownload = () => {
    if (!encodedUrl || !imageFile) return;
    const link = document.createElement('a');
    link.href = encodedUrl;
    // Strip original extension and force .png
    const name = imageFile.name.substring(0, imageFile.name.lastIndexOf('.')) || imageFile.name;
    link.download = `encoded-${name}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const isUiLoading = isLoading || isAiLoading;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
      <canvas ref={canvasRef} className="hidden" />
      <Card className="lg:col-span-2 h-fit" onDragEnter={() => setIsDragging(true)}>
        <CardHeader>
          <CardTitle>Your Image</CardTitle>
          <CardDescription>Upload an image to get started.</CardDescription>
        </CardHeader>
        <CardContent>
          <div
            className={cn(
              "relative border-2 border-dashed rounded-lg p-6 text-center transition-colors duration-300",
              isDragging ? "border-primary bg-primary/10" : "border-border hover:border-primary/50",
               (isLoading && !imagePreview) && "cursor-not-allowed opacity-50"
            )}
            onDragLeave={() => setIsDragging(false)}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(isLoading && !imagePreview) ? undefined : handleDrop}
          >
            {imagePreview ? (
              <div className="relative aspect-video">
                <Image src={imagePreview} alt="Uploaded preview" fill style={{objectFit:"contain"}} className="rounded-md"/>
                {(isEncoding || isDecoding) && 
                    <div className="absolute inset-0 bg-background/50 flex items-center justify-center">
                        <Loader2 className="h-8 w-8 animate-spin text-primary"/>
                    </div>
                }
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center space-y-4 h-60">
                 {isLoading ? <Loader2 className="h-8 w-8 animate-spin text-primary"/> :  <UploadCloud className="w-16 h-16 text-muted-foreground" />}
                <p className="text-muted-foreground">Drag & drop an image here, or click to browse.</p>
              </div>
            )}
             <Input ref={fileInputRef} type="file" accept="image/png,image/jpeg" className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" onChange={handleImageUpload} disabled={(isLoading && !imagePreview)} />
          </div>
        </CardContent>
        {imagePreview && (
          <CardFooter>
            <Button variant="outline" className="w-full" onClick={() => resetState()} disabled={isUiLoading}>
              <ImageIcon className="mr-2 h-4 w-4" />
              Clear Image
            </Button>
          </CardFooter>
        )}
      </Card>

      <div className="lg:col-span-3">
        <Tabs value={activeTab} onValueChange={handleTabChange} className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="encode" disabled={isUiLoading}>
              <Lock className="mr-2 h-4 w-4"/> Encode
            </TabsTrigger>
            <TabsTrigger value="decode" disabled={isUiLoading}>
              <Key className="mr-2 h-4 w-4" /> Decode
            </TabsTrigger>
          </TabsList>

          <TabsContent value="encode">
            <Card>
              <CardHeader>
                <CardTitle>Encode Message</CardTitle>
                <CardDescription>Type your secret message to hide it within the image.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="message">Your Secret Note</Label>
                  <Textarea
                    id="message"
                    placeholder="The eagle flies at midnight..."
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    rows={6}
                    maxLength={maxChars > 0 ? maxChars : undefined}
                    disabled={!imagePreview || isUiLoading}
                  />
                </div>
                {imagePreview && maxChars > 0 && (
                  <div className="space-y-2">
                      <div className="text-sm flex justify-between">
                          <span className="text-muted-foreground">Character Limit</span>
                          <span>{message.length} / {maxChars}</span>
                      </div>
                      <Progress value={(message.length / maxChars) * 100} />
                  </div>
                )}
                {isAiLoading && !aiAnalysis && (
                     <Alert>
                        <Lightbulb className="h-4 w-4 animate-pulse" />
                        <AlertTitle>Analyzing...</AlertTitle>
                        <AlertDescription>AI is suggesting the ideal message length...</AlertDescription>
                    </Alert>
                )}
                {aiAnalysis && (
                  <Alert>
                    <Lightbulb className="h-4 w-4" />
                    <AlertTitle>AI Encoding Analysis</AlertTitle>
                    <AlertDescription className="space-y-1">
                      <p>{aiAnalysis.suggestedSettings}</p>
                      <p className="text-xs text-muted-foreground">AI suggested max characters: {aiAnalysis.maxCharacters}</p>
                    </AlertDescription>
                  </Alert>
                )}
              </CardContent>
              <CardFooter className="gap-4">
                <Button onClick={handleEncode} disabled={!imagePreview || !message || isUiLoading} className="w-full">
                  {isEncoding && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Encode Message
                </Button>
                 {encodedUrl && (
                    <Button onClick={handleDownload} variant="secondary" className="w-full">
                        <Download className="mr-2 h-4 w-4"/>
                        Download Image
                    </Button>
                )}
              </CardFooter>
            </Card>
          </TabsContent>
          <TabsContent value="decode">
            <Card>
                <CardHeader>
                    <CardTitle>Decode Message</CardTitle>
                    <CardDescription>Extract a hidden message from the uploaded image.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4 min-h-[220px]">
                    {decodedMessage !== null ? (
                         <div className="space-y-2">
                            <Label htmlFor="decoded-message">Extracted Message</Label>
                            <Textarea
                                id="decoded-message"
                                value={decodedMessage}
                                readOnly
                                rows={6}
                                placeholder={!decodedMessage ? "No hidden message was found in this image." : ""}
                                className="bg-muted font-mono"
                            />
                        </div>
                    ) : (
                        <div className="text-center text-muted-foreground py-10 flex flex-col items-center justify-center">
                            {isDecoding ? (
                                <>
                                 <Loader2 className="mr-2 h-6 w-6 animate-spin" />
                                 <p className="mt-2">Decoding in progress...</p>
                                </>
                            ) : (
                                <p>Click the decode button to reveal the hidden message.</p>
                            )}
                        </div>
                    )}
                </CardContent>
                <CardFooter>
                    <Button onClick={handleDecode} disabled={!imagePreview || isUiLoading} className="w-full">
                        {isDecoding && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Decode Message
                    </Button>
                </CardFooter>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}

    

    