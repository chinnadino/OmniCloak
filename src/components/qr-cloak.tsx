
"use client";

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
import { cn } from "@/lib/utils";
import {
  Download,
  Loader2,
  Lock,
  QrCode,
  ScanLine,
  Upload,
  Unlock,
  Wand2,
  Sparkles,
} from "lucide-react";
import Image from "next/image";
import QRCode from "qrcode";
import {
  useRef,
  useState,
  type ChangeEvent,
  useEffect,
  useCallback,
} from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";
import { Alert, AlertDescription, AlertTitle } from "./ui/alert";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "./ui/collapsible";
import { generateDecoyText } from "@/ai/flows/decoy-text-generation";


export default function QRCloak() {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("encode");

  // --- Encode State ---
  const [decoyMessage, setDecoyMessage] = useState("");
  const [secretMessage, setSecretMessage] = useState("");
  const [qrCodeDataUrl, setQrCodeDataUrl] = useState<string | null>(null);
  const [decoyPrompt, setDecoyPrompt] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [isEncoding, setIsEncoding] = useState(false);
  const [encodingStatus, setEncodingStatus] = useState<string | null>(null);

  // --- Decode State ---
  const [decodeImageFile, setDecodeImageFile] = useState<File | null>(null);
  const [decodeImagePreview, setDecodeImagePreview] = useState<string | null>(null);
  const [decodedMessage, setDecodedMessage] = useState<string | null>(null);
  const [isDecoding, setIsDecoding] = useState(false);
  

  const isProcessing = isEncoding || isDecoding || isGenerating;
  const fileInputRef = useRef<HTMLInputElement>(null);

  const resetAll = useCallback(() => {
    // Encode
    setDecoyMessage("");
    setSecretMessage("");
    setQrCodeDataUrl(null);
    setDecoyPrompt("");
    setIsGenerating(false);
    setIsEncoding(false);
    setEncodingStatus(null);
    // Decode
    setDecodeImageFile(null);
    setDecodeImagePreview(null);
    setDecodedMessage(null);
    setIsDecoding(false);
    if(fileInputRef.current) fileInputRef.current.value = "";
  }, []);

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
  
  const getImageData = (dataUrl: string): Promise<ImageData> => {
    return new Promise((resolve, reject) => {
        const img = document.createElement('img');
        img.onload = () => {
            const canvas = document.createElement('canvas');
            const size = Math.max(img.width, img.height);
            canvas.width = size;
            canvas.height = size;
            const ctx = canvas.getContext('2d');
            if (!ctx) return reject(new Error("Could not get canvas context"));
            // Fill background with white since QR codes can have transparency
            ctx.fillStyle = 'white';
            ctx.fillRect(0, 0, size, size);
            ctx.drawImage(img, 0, 0);
            resolve(ctx.getImageData(0, 0, size, size));
        };
        img.onerror = () => reject(new Error("Could not load image"));
        img.src = dataUrl;
    });
  }


  // --- ENCODING ---
  const handleGenerateAndEncode = useCallback(async () => {
    if (!decoyMessage || !secretMessage) {
      toast({
        variant: "destructive",
        title: "Missing Information",
        description: "A decoy and secret message are required.",
      });
      return;
    }
    
    setIsEncoding(true);
    setEncodingStatus("Step 1/2: Generating QR code...");

    try {
        // Generate QR code from decoy message
        const qrUrl = await QRCode.toDataURL(decoyMessage, {
            errorCorrectionLevel: 'H', // High error correction to ensure robustness
            width: 512,
            margin: 2
        });
        setQrCodeDataUrl(qrUrl);
        setEncodingStatus("Step 2/2: Hiding secret message...");
        
        // Get image data and encode
        const imageData = await getImageData(qrUrl);
        
        const worker = new Worker("/qr-encode-worker.js");
        worker.onmessage = (e) => {
            const { encodedImageData } = e.data;
            const canvas = document.createElement('canvas');
            canvas.width = encodedImageData.width;
            canvas.height = encodedImageData.height;
            const ctx = canvas.getContext('2d');
            if (!ctx) {
                toast({ variant: 'destructive', title: 'Canvas Error', description: 'Failed to create canvas for final image.' });
                setIsEncoding(false);
                setEncodingStatus(null);
                return;
            }
            ctx.putImageData(encodedImageData, 0, 0);

            // Update the preview to show the final (subtly modified) QR code
            setQrCodeDataUrl(canvas.toDataURL('image/png'));
            
            toast({
                title: "Encoding Successful!",
                description: "Your QR code is ready to download.",
            });
            setIsEncoding(false);
            setEncodingStatus(null);
            worker.terminate();
        }

        worker.onerror = (err) => {
            const errorMessage = err.message || "";
            let description = "An unexpected error occurred during encoding.";
            if (errorMessage.includes("Message too long")) {
                description = "Your message is too long for this image. Try a shorter message or a larger image.";
            }
            toast({
                variant: "destructive",
                title: "Encoding Error",
                description: description,
            });
            setIsEncoding(false);
            setEncodingStatus(null);
            worker.terminate();
        }
        
        worker.postMessage({imageData, message: secretMessage}, [imageData.data.buffer]);

    } catch (err: any) {
        toast({ variant: 'destructive', title: "QR Generation Error", description: err.message || "An unexpected error occurred" });
        setIsEncoding(false);
        setEncodingStatus(null);
    }

  }, [decoyMessage, secretMessage, toast]);
  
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


  // --- DECODING ---
   const handleFileSelect = (file: File | null) => {
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast({
        variant: "destructive",
        title: "Invalid File Type",
        description: "Please upload an image file (e.g., PNG).",
      });
      return;
    }

    setDecodedMessage(null);
    setDecodeImageFile(file);

    const reader = new FileReader();
    reader.onload = (e) => {
      setDecodeImagePreview(e.target?.result as string);
    };
    reader.readAsDataURL(file);
  };
  
  const handleDecode = useCallback(async () => {
    if (!decodeImagePreview) {
        toast({ variant: 'destructive', title: 'No Image', description: 'Please upload an image to decode.'})
        return;
    };
    
    setIsDecoding(true);

    try {
        const imageData = await getImageData(decodeImagePreview);
        const worker = new Worker("/qr-decode-worker.js");
        worker.onmessage = (e) => {
            setDecodedMessage(e.data.message);
            if (e.data.message) {
                toast({
                title: "Decoding Successful!",
                description: "The secret message has been extracted.",
                });
            } else {
                toast({
                    variant: "destructive",
                    title: "No Hidden Message",
                    description: "No secret message could be found in this QR code.",
                });
            }
            setIsDecoding(false);
            worker.terminate();
        }
        worker.onerror = (err) => {
            toast({
                variant: "destructive",
                title: "Decoding Error",
                description: err.message || "An unknown error occurred."
            });
            setIsDecoding(false);
            worker.terminate();
        }
        worker.postMessage({ imageData }, [imageData.data.buffer]);
    } catch (err: any) {
        toast({ variant: 'destructive', title: 'Decode Error', description: err.message || 'Could not process image.'})
        setIsDecoding(false);
    }
  }, [decodeImagePreview, toast])
  
  
  return (
    <div className="animate-fade-in">
      <Tabs
        value={activeTab}
        onValueChange={setActiveTab}
        className="w-full"
      >
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="encode" disabled={isProcessing}>
            <Lock className="mr-2 h-4 w-4" /> Encode
          </TabsTrigger>
          <TabsTrigger value="decode" disabled={isProcessing}>
            <Unlock className="mr-2 h-4 w-4" /> Decode
          </TabsTrigger>
        </TabsList>
        <TabsContent value="encode">
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
            <div className="lg:col-span-2">
                <Card>
                   <CardHeader>
                       <CardTitle>QR Code Preview</CardTitle>
                       <CardDescription>The generated QR code will appear here.</CardDescription>
                   </CardHeader>
                   <CardContent>
                       <div className="relative aspect-square border rounded-lg flex items-center justify-center bg-muted/20">
                            {isEncoding && !qrCodeDataUrl && <Loader2 className="w-12 h-12 text-primary animate-spin" />}
                           {qrCodeDataUrl ? (
                                <Image
                                    src={qrCodeDataUrl}
                                    alt="Generated QR Code"
                                    fill
                                    className="object-contain rounded-lg p-2"
                                />
                           ) : !isEncoding && (
                                <QrCode className="w-24 h-24 text-muted-foreground/50" />
                           )}
                       </div>
                   </CardContent>
                   <CardFooter>
                       <Button 
                        disabled={!qrCodeDataUrl || isProcessing}
                        className="w-full"
                        onClick={() => {
                            if (!qrCodeDataUrl) return;
                            const link = document.createElement('a');
                            link.href = qrCodeDataUrl;
                            link.download = 'qr-cloak.png';
                            link.click();
                        }}
                       >
                           <Download className="mr-2 h-4 w-4" />
                           Download QR Code
                       </Button>
                   </CardFooter>
                </Card>
            </div>
            <div className="lg:col-span-3">
              <Card>
                <CardHeader>
                  <CardTitle>QR Cloak Encoder</CardTitle>
                  <CardDescription>
                    Create a QR code that shows a decoy message when scanned, but secretly contains your real message.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <Collapsible>
                    <div className="space-y-2">
                      <div className="flex justify-between items-center">
                         <Label htmlFor="decoyMessage">Decoy Message (Public)</Label>
                         <CollapsibleTrigger asChild>
                            <Button variant="ghost" size="sm" disabled={isProcessing}>
                                <Wand2 className="mr-2 h-4 w-4" />
                                Generate with AI
                            </Button>
                        </CollapsibleTrigger>
                      </div>
                      <Textarea
                        id="decoyMessage"
                        placeholder="The message everyone will see when they scan the QR code..."
                        value={decoyMessage}
                        onChange={(e) => setDecoyMessage(e.target.value)}
                        disabled={isProcessing}
                        rows={3}
                      />
                    </div>
                     <CollapsibleContent className="space-y-2 pt-4">
                        <Label htmlFor="decoy-prompt">AI Prompt</Label>
                        <div className="flex gap-2">
                            <Input 
                                id="decoy-prompt"
                                placeholder="e.g., a link to a funny cat video"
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
                   <div className="space-y-2">
                    <Label htmlFor="secretMessage">Secret Message (Hidden)</Label>
                    <Textarea
                      id="secretMessage"
                      placeholder="The real message you want to hide inside the QR code..."
                      value={secretMessage}
                      onChange={(e) => setSecretMessage(e.target.value)}
                      disabled={isProcessing}
                      rows={4}
                    />
                  </div>
                </CardContent>
                <CardFooter className="flex-col gap-4">
                  {isEncoding && (
                      <div className="w-full text-center mb-2 animate-fade-in">
                          <Loader2 className="mr-2 h-4 w-4 animate-spin inline-block" />
                          <p className="text-sm text-muted-foreground inline-block">{encodingStatus}</p>
                      </div>
                    )}
                  <Button
                    onClick={handleGenerateAndEncode}
                    disabled={isProcessing || !decoyMessage || !secretMessage}
                    className="w-full"
                  >
                    {isEncoding ? (
                      <span>Encoding...</span>
                    ) : (
                      <Lock className="mr-2 h-4 w-4" />
                    )}
                    Generate & Encode
                  </Button>
                   <Button variant="outline" className="w-full" onClick={resetAll} disabled={isProcessing}>
                      Reset
                    </Button>
                </CardFooter>
              </Card>
            </div>
          </div>
        </TabsContent>
        <TabsContent value="decode">
          <Card>
            <CardHeader>
              <CardTitle>Extract from QR Code</CardTitle>
              <CardDescription>
                Upload an image created with the QR Cloak tool to extract the hidden message.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div
                className={cn(
                  "relative border-2 border-dashed rounded-lg p-6 text-center transition-colors duration-300 aspect-square flex items-center justify-center max-w-sm mx-auto",
                  isProcessing && "cursor-not-allowed opacity-50"
                )}
              >
                {decodeImagePreview ? (
                  <Image
                    src={decodeImagePreview}
                    alt="QR Code to decode"
                    fill
                    className="rounded-lg object-contain animate-fade-in"
                  />
                ) : (
                  <div className="flex flex-col items-center justify-center space-y-4">
                    <Upload className="w-16 h-16 text-muted-foreground" />
                    <p className="text-muted-foreground px-4">
                      Drag & drop QR image here
                    </p>
                  </div>
                )}
                <Input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg"
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  onChange={(e: ChangeEvent<HTMLInputElement>) =>
                    handleFileSelect(e.target.files?.[0] ?? null)
                  }
                  disabled={isProcessing}
                />
              </div>

               {isDecoding && (
                  <div className="flex justify-center items-center p-8">
                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                  </div>
                )}
               
                {decodedMessage && (
                  <div className="space-y-2 animate-fade-in">
                    <Label htmlFor="decodedMessageOutput">Extracted Secret Message</Label>
                    <Textarea
                      id="decodedMessageOutput"
                      value={decodedMessage}
                      readOnly
                      rows={4}
                      className="font-code bg-muted/50"
                    />
                  </div>
                )}

                {!isDecoding && !decodedMessage && (
                  <Alert variant="default" className="bg-muted/50">
                      <ScanLine className="h-4 w-4" />
                      <AlertTitle>Ready to Decode</AlertTitle>
                      <AlertDescription>
                       Upload a QR Cloak image and the hidden message will appear here.
                      </AlertDescription>
                  </Alert>
                )}
            </CardContent>
            <CardFooter className="flex-col gap-4">
              <Button
                onClick={handleDecode}
                disabled={!decodeImageFile || isProcessing}
                className="w-full"
              >
                {isDecoding ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Unlock className="mr-2 h-4 w-4" />
                )}
                Decode Image
              </Button>
               <Button variant="outline" className="w-full" onClick={resetAll} disabled={isProcessing}>
                  Reset
                </Button>
            </CardFooter>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
