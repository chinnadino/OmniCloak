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
import { cn } from "@/lib/utils";
import { Download, Image as ImageIcon, Key, Lightbulb, Loader2, Lock, UploadCloud } from "lucide-react";
import Image from "next/image";
import { useRef, useState, type ChangeEvent, type DragEvent, useEffect } from "react";
import { useWorker } from "@/hooks/use-worker";

type AiAnalysis = {
  maxCharacters: number;
  suggestedSettings: string;
} | null;

const END_OF_MESSAGE = "::EOM::";

export default function ImageCloak() {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("encode");
  
  // Shared state
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [encodedImageURL, setEncodedImageURL] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [isProcessing, setIsProcessing] = useState(false); // General loading state
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Encode state
  const [message, setMessage] = useState("");
  const [maxChars, setMaxChars] = useState(0);
  const [aiAnalysis, setAiAnalysis] = useState<AiAnalysis>(null);

  // Decode state
  const [decodedMessage, setDecodedMessage] = useState<string | null>(null);
  
  const { worker, postMessage, result, error: workerError } = useWorker('/decode-worker.js');
  
  useEffect(() => {
    if (result) {
        if (result.message) {
            setDecodedMessage(result.message);
            toast({ title: "Decoding Successful!", description: "A secret message was found." });
        } else {
            setDecodedMessage(""); // Indicate attempt was made, no message found
            toast({ variant: "destructive", title: "No Message Found", description: "Could not find a hidden message in this image." });
        }
        setIsProcessing(false);
    }
  }, [result, toast]);

  useEffect(() => {
      if (workerError) {
          console.error(workerError);
          toast({ variant: "destructive", title: "Decoding Error", description: "An unexpected error occurred while decoding." });
          setIsProcessing(false);
      }
  }, [workerError, toast]);


  const toDataURL = (file: File): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });

  const resetState = (tabChange = false) => {
    if (!tabChange) {
      setImagePreview(null);
      setImageFile(null);
      setEncodedImageURL(null);
    }
    setMessage("");
    setMaxChars(0);
    setAiAnalysis(null);
    setDecodedMessage(null);
    setIsProcessing(false);
    setIsAiLoading(false);
    if(fileInputRef.current) fileInputRef.current.value = "";
  };
  
  const handleTabChange = (value: string) => {
    if (isProcessing) return;
    setActiveTab(value);
    // When switching tabs, keep the image but clear other states
    setEncodedImageURL(null);
    setDecodedMessage(null);
    setMessage("");
  }

  const handleFileSelect = async (file: File | null) => {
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
    setIsProcessing(true);

    try {
      const dataUrl = await toDataURL(file);
      setImagePreview(dataUrl);

      const img = document.createElement('img');
      img.onload = async () => {
        const canvas = canvasRef.current;
        if (canvas) {
            canvas.width = img.width;
            canvas.height = img.height;
            const ctx = canvas.getContext('2d');
            if (!ctx) return;
            ctx.drawImage(img, 0, 0);
            
            const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const capacity = imageData ? Math.floor((imageData.data.length / 4) * 3 / 8) - END_OF_MESSAGE.length : 0;
            setMaxChars(capacity > 0 ? capacity : 0);

            // Fetch AI suggestion only for encode tab
            if (activeTab === 'encode') {
              setIsAiLoading(true);
              try {
                  const { maxCharacters } = await suggestMessageLength({ photoDataUri: dataUrl });
                  setMaxChars(maxCharacters); // Prioritize AI suggestion
              } catch (error) {
                  console.error("AI analysis failed, using calculated max chars.", error);
                  // Fallback to calculated capacity, already set
              } finally {
                  setIsAiLoading(false);
              }
            }
        }
        setIsProcessing(false);
      };
      img.onerror = () => {
        toast({
            variant: "destructive",
            title: "Image Load Error",
            description: "Could not load the selected image.",
        });
        resetState();
      }
      img.src = dataUrl;

    } catch (error) {
      console.error(error);
      toast({
        variant: "destructive",
        title: "File Read Failed",
        description: "Could not read the selected file. Please try another one.",
      });
      resetState();
    }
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

  const encodeMessageToData = (data: Uint8ClampedArray, message: string) => {
    const messageWithEOM = message + END_OF_MESSAGE;
    let messageBits = '';
    for (let i = 0; i < messageWithEOM.length; i++) {
        messageBits += messageWithEOM.charCodeAt(i).toString(2).padStart(8, '0');
    }

    if (messageBits.length > (data.length / 4) * 3) {
        throw new Error("Message is too long for the image.");
    }
    
    let bitIndex = 0;
    for (let i = 0; i < data.length; i++) {
        if ((i + 1) % 4 !== 0) { // Skip alpha channel
            if (bitIndex < messageBits.length) {
                data[i] = (data[i] & 0xFE) | parseInt(messageBits[bitIndex], 2);
                bitIndex++;
            } else {
                data[i] = (data[i] & 0xFE); // Zero out LSB for the rest to avoid accidental data from previous encodes
            }
        }
    }
  };

  const handleEncode = async () => {
    if (!imageFile || !message) {
      toast({ title: "Missing Information", description: "Please provide an image and a message to encode." });
      return;
    }
    if (message.length > maxChars) {
      toast({ variant: "destructive", title: "Message Too Long", description: `The message exceeds the capacity of this image. Max: ${maxChars} chars.` });
      return;
    }

    setIsProcessing(true);
    setAiAnalysis(null);
    setEncodedImageURL(null);

    try {
        const canvas = canvasRef.current;
        const ctx = canvas?.getContext('2d');
        if (!canvas || !ctx) {
            throw new Error("Canvas not ready");
        }
        
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        encodeMessageToData(imageData.data, message);
        ctx.putImageData(imageData, 0, 0);

        const encodedUrl = canvas.toDataURL(imageFile.type, 1.0);
        setEncodedImageURL(encodedUrl);
        setImagePreview(encodedUrl); // Update preview with encoded image

        toast({
            title: "Encoding Successful!",
            description: "Your message has been hidden in the image.",
        });
        
        // Get AI analysis on the original image for insights
        const dataUrl = await toDataURL(imageFile);
        setIsAiLoading(true);
        analyzeImageAndMessage({ imageDataUri: dataUrl, message }).then(setAiAnalysis).catch(e => console.error("AI analysis failed", e)).finally(() => setIsAiLoading(false));

    } catch (error) {
      console.error(error);
      toast({ variant: "destructive", title: "Encoding Error", description: String(error) });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDecode = async () => {
    if (!imageFile) {
      toast({ title: "Missing Image", description: "Please provide an image to decode." });
      return;
    }
    setIsProcessing(true);
    setDecodedMessage(null);
    try {
        const canvas = canvasRef.current;
        const ctx = canvas?.getContext('2d', { willReadFrequently: true });
        if (!canvas || !ctx || !worker) {
            throw new Error("Canvas or worker not ready");
        }
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        // Pass only the raw data to the worker
        postMessage({ imageData: imageData.data.buffer }, [imageData.data.buffer]);

    } catch (e) {
        console.error(e);
        toast({ variant: "destructive", title: "Decoding Error", description: "An error occurred while preparing to decode." });
        setIsProcessing(false);
    }
  };
  
  const handleDownload = () => {
    if (!encodedImageURL || !imageFile) return;
    const link = document.createElement('a');
    link.href = encodedImageURL;
    link.download = `encoded-${imageFile.name}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const isLoading = isProcessing || isAiLoading;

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
               isLoading && "cursor-not-allowed opacity-50"
            )}
            onDragLeave={() => setIsDragging(false)}
            onDragOver={(e) => e.preventDefault()}
            onDrop={isLoading ? undefined : handleDrop}
          >
            {imagePreview ? (
              <div className="relative aspect-video">
                <Image src={imagePreview} alt="Uploaded preview" fill objectFit="contain" className="rounded-md"/>
                {isProcessing && 
                    <div className="absolute inset-0 bg-background/50 flex items-center justify-center">
                        <Loader2 className="h-8 w-8 animate-spin text-primary"/>
                    </div>
                }
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center space-y-4 h-60">
                <UploadCloud className="w-16 h-16 text-muted-foreground" />
                <p className="text-muted-foreground">Drag & drop an image here, or click to browse.</p>
              </div>
            )}
             <Input ref={fileInputRef} type="file" accept="image/*" className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" onChange={handleImageUpload} disabled={isLoading} />
          </div>
        </CardContent>
        {imagePreview && (
          <CardFooter>
            <Button variant="outline" className="w-full" onClick={() => fileInputRef.current?.click()} disabled={isLoading}>
              <ImageIcon className="mr-2" />
              Change Image
            </Button>
          </CardFooter>
        )}
      </Card>

      <div className="lg:col-span-3">
        <Tabs value={activeTab} onValueChange={handleTabChange} className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="encode" disabled={!imagePreview || isLoading}>
              <Lock className="mr-2 h-4 w-4"/> Encode
            </TabsTrigger>
            <TabsTrigger value="decode" disabled={!imagePreview || isLoading}>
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
                    disabled={!imagePreview || isLoading}
                  />
                </div>
                {maxChars > 0 && (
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
                        <AlertDescription>AI is analyzing the best encoding settings...</AlertDescription>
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
                <Button onClick={handleEncode} disabled={!imagePreview || !message || isLoading} className="w-full">
                  {isProcessing && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Encode Message
                </Button>
                 {encodedImageURL && (
                    <Button onClick={handleDownload} variant="accent" className="w-full bg-accent text-accent-foreground hover:bg-accent/90">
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
                            {isProcessing ? (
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
                    <Button onClick={handleDecode} disabled={!imagePreview || isLoading} className="w-full">
                        {isProcessing && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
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

