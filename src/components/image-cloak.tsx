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
import { useRef, useState, type ChangeEvent, type DragEvent } from "react";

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
  const [isLoading, setIsLoading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Encode state
  const [message, setMessage] = useState("");
  const [maxChars, setMaxChars] = useState(0);
  const [aiAnalysis, setAiAnalysis] = useState<AiAnalysis>(null);

  // Decode state
  const [decodedMessage, setDecodedMessage] = useState<string | null>(null);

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
    setIsLoading(false);
  };
  
  const handleTabChange = (value: string) => {
    if (isLoading) return;
    setActiveTab(value);
    resetState(true);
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
    setIsLoading(true);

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
            
            if (activeTab === 'encode') {
              const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
              const capacity = imageData ? Math.floor((imageData.data.length / 4) * 3 / 8) - END_OF_MESSAGE.length : 0;
              
              try {
                  const { maxCharacters } = await suggestMessageLength({ photoDataUri: dataUrl });
                  setMaxChars(maxCharacters);
              } catch (error) {
                  console.error("AI analysis failed, using calculated max chars.", error);
                  setMaxChars(capacity > 0 ? capacity : 0);
              }
            }
        }
      };
      img.src = dataUrl;

    } catch (error) {
      console.error(error);
      toast({
        variant: "destructive",
        title: "Analysis Failed",
        description: "Could not analyze the image. Please try another one.",
      });
      resetState();
    } finally {
      setIsLoading(false);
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

    if (messageBits.length > data.length) {
        throw new Error("Message is too long for the image.");
    }
    
    let bitIndex = 0;
    for (let i = 0; i < data.length; i++) {
        if ((i + 1) % 4 !== 0) { // Skip alpha channel
            if (bitIndex < messageBits.length) {
                data[i] = (data[i] & 0xFE) | parseInt(messageBits[bitIndex], 2);
                bitIndex++;
            } else {
                data[i] = (data[i] & 0xFE); // Zero out LSB for the rest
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
      toast({ variant: "destructive", title: "Message too long", description: `The message exceeds the capacity of this image. Max: ${maxChars} chars.` });
      return;
    }

    setIsLoading(true);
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
        
        // Optional: Get AI analysis on the original image
        const dataUrl = await toDataURL(imageFile);
        analyzeImageAndMessage({ imageDataUri: dataUrl, message }).then(setAiAnalysis).catch(e => console.error("AI analysis failed", e));

    } catch (error) {
      console.error(error);
      toast({ variant: "destructive", title: "Encoding Error", description: String(error) });
    } finally {
      setIsLoading(false);
    }
  };

  const decodeMessageFromData = (data: Uint8ClampedArray): string | null => {
    let binaryString = "";
    for (let i = 0; i < data.length; i++) {
        if ((i + 1) % 4 !== 0) { // Skip alpha channel
            binaryString += (data[i] & 1);
        }
    }

    let message = "";
    for (let i = 0; i < binaryString.length; i += 8) {
        const byte = binaryString.slice(i, i + 8);
        if (byte.length === 8) {
            const charCode = parseInt(byte, 2);
            message += String.fromCharCode(charCode);
        }
        
        const eomIndex = message.indexOf(END_OF_MESSAGE);
        if (eomIndex !== -1) {
            return message.substring(0, eomIndex);
        }
    }
    return null; // EOM not found
  };

  const handleDecode = async () => {
    if (!imageFile) {
      toast({ title: "Missing Image", description: "Please provide an image to decode." });
      return;
    }
    setIsLoading(true);
    setDecodedMessage(null);
    try {
        const canvas = canvasRef.current;
        const ctx = canvas?.getContext('2d', { willReadFrequently: true });
        if (!canvas || !ctx) {
            throw new Error("Canvas not ready");
        }

        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const extractedMessage = decodeMessageFromData(imageData.data);

        if (extractedMessage) {
            setDecodedMessage(extractedMessage);
            toast({ title: "Decoding Successful!", description: "A secret message was found." });
        } else {
            setDecodedMessage(""); // Set to empty string to indicate an attempt was made
            toast({ variant: "destructive", title: "No Message Found", description: "Could not find a hidden message in this image." });
        }
    } catch (error) {
        console.error(error);
        toast({ variant: "destructive", title: "Decoding Error", description: "An error occurred while decoding." });
    } finally {
      setIsLoading(false);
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
              isDragging ? "border-primary bg-primary/10" : "border-border hover:border-primary/50"
            )}
            onDragLeave={() => setIsDragging(false)}
            onDragOver={(e) => e.preventDefault()}
            onDrop={handleDrop}
          >
            {imagePreview ? (
              <div className="relative aspect-video">
                <Image src={imagePreview} alt="Uploaded preview" layout="fill" objectFit="contain" className="rounded-md"/>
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
            <TabsTrigger value="encode" disabled={!imagePreview}>
              <Lock className="mr-2 h-4 w-4"/> Encode
            </TabsTrigger>
            <TabsTrigger value="decode" disabled={!imagePreview}>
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
                {aiAnalysis && (
                  <Alert>
                    <Lightbulb className="h-4 w-4" />
                    <AlertTitle>AI Encoding Analysis</AlertTitle>
                    <AlertDescription className="space-y-1">
                      <p>{aiAnalysis.suggestedSettings}</p>
                      <p className="text-xs text-muted-foreground">Max characters for minimal quality loss: {aiAnalysis.maxCharacters}</p>
                    </AlertDescription>
                  </Alert>
                )}
              </CardContent>
              <CardFooter className="gap-4">
                <Button onClick={handleEncode} disabled={!imagePreview || !message || isLoading} className="w-full">
                  {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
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
                <CardContent className="space-y-4">
                    {decodedMessage !== null ? (
                         <div className="space-y-2">
                            <Label htmlFor="decoded-message">Extracted Message</Label>
                            <Textarea
                                id="decoded-message"
                                value={decodedMessage}
                                readOnly
                                rows={6}
                                placeholder={!decodedMessage ? "No message found." : ""}
                                className="bg-muted"
                            />
                        </div>
                    ) : (
                        <div className="text-center text-muted-foreground py-10">
                            <p>Click the decode button to reveal the hidden message.</p>
                        </div>
                    )}
                </CardContent>
                <CardFooter>
                    <Button onClick={handleDecode} disabled={!imagePreview || isLoading} className="w-full">
                        {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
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
