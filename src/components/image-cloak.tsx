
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
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { generateImage } from "@/ai/flows/image-generation";
import { suggestIdealLength, type SuggestIdealLengthOutput } from "@/ai/flows/ideal-length-suggester";
import {
  Download,
  FileQuestion,
  Image as ImageIcon,
  Info,
  Key,
  Lightbulb,
  Loader2,
  Lock,
  MessageSquare,
  Sparkles,
  Upload,
  Eye,
  EyeOff,
  Wand2,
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
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "./ui/tooltip";
import { Progress } from "./ui/progress";

const MAX_THUMBNAIL_DIMENSION = 512; // 512px

const createImageThumbnail = (dataUrl: string): Promise<string> => {
    return new Promise((resolve, reject) => {
        const img = document.createElement('img');
        img.onload = () => {
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');
            if (!ctx) {
                return reject(new Error('Could not get canvas context'));
            }

            let { width, height } = img;
            if (width > height) {
                if (width > MAX_THUMBNAIL_DIMENSION) {
                    height *= MAX_THUMBNAIL_DIMENSION / width;
                    width = MAX_THUMBNAIL_DIMENSION;
                }
            } else {
                if (height > MAX_THUMBNAIL_DIMENSION) {
                    width *= MAX_THUMBNAIL_DIMENSION / height;
                    height = MAX_THUMBNAIL_DIMENSION;
                }
            }
            canvas.width = width;
            canvas.height = height;

            ctx.drawImage(img, 0, 0, width, height);
            // Use JPEG for smaller file size for the AI. Quality doesn't need to be perfect.
            resolve(canvas.toDataURL('image/jpeg', 0.9)); 
        };
        img.onerror = (err) => {
            reject(new Error('Failed to load image for thumbnail generation.'));
        };
        img.src = dataUrl;
    });
};


export default function ImageCloak() {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("encode");
  const [sourceTab, setSourceTab] = useState("upload");

  // Shared state
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Generation state
  const [prompt, setPrompt] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);

  // Encode state
  const [message, setMessage] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isEncoding, setIsEncoding] = useState(false);
  
  const [isAiSuggesting, setIsAiSuggesting] = useState(false);
  const [suggestion, setSuggestion] = useState<SuggestIdealLengthOutput | null>(null);
  const [decodedMessage, setDecodedMessage] = useState<string | null>(null);

  // Decode state
  const [decodePassword, setDecodePassword] = useState("");
  const [showDecodePassword, setShowDecodePassword] = useState(false);
  const [isDecoding, setIsDecoding] = useState(false);

  const isLoading =
    isEncoding || isDecoding || isGenerating || isAiSuggesting;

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

    resetState();
    setImageFile(file);
    updatePreviewAndCapacity(file);
  };

  const updatePreviewAndCapacity = (source: File | string) => {
    const processDataUrl = async (dataUrl: string) => {
      setImagePreview(dataUrl);
      
      const img = document.createElement("img");
      img.onload = async () => {
        const maxCapacity = Math.floor((img.width * img.height * 3) / 8);
        
        setIsAiSuggesting(true);
        try {
            const thumbnailDataUrl = await createImageThumbnail(dataUrl);
            const aiSuggestion = await suggestIdealLength({ photoDataUri: thumbnailDataUrl, maxCapacity });
            setSuggestion(aiSuggestion);
        } catch (err) {
            console.error("AI suggestion failed:", err);
            setSuggestion({ idealLength: maxCapacity, explanation: "Could not get AI suggestion." });
        } finally {
            setIsAiSuggesting(false);
        }
      };
      img.onerror = () => {
        toast({ variant: 'destructive', title: 'Image Error', description: 'Could not load image to calculate capacity.'})
      }
      img.src = dataUrl;
    };
  
    if (typeof source === 'string') {
        if (source.startsWith('data:')) {
            processDataUrl(source);
            fetch(source).then(res => res.blob()).then(blob => {
              const generatedFile = new File([blob], "generated-image.png", { type: "image/png" });
              setImageFile(generatedFile);
            });
        }
    } else {
       const reader = new FileReader();
       reader.onload = (e) => {
         const dataUrl = e.target?.result as string;
         processDataUrl(dataUrl);
       };
       reader.readAsDataURL(source);
    }
  }


  const handleFileUpload = (e: ChangeEvent<HTMLInputElement>) => {
    handleFileSelect(e.target.files?.[0] ?? null);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileSelect(e.dataTransfer.files[0]);
    }
  };

  const resetState = () => {
    setImageFile(null);
    setImagePreview(null);
    setMessage("");
    setPassword("");
    setDecodePassword("");
    setSuggestion(null);
    setDecodedMessage(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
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

  // --- IMAGE GENERATION ---
  const handleGenerate = async () => {
    if (!prompt) {
        toast({ variant: 'destructive', title: "Prompt is empty", description: "Please enter a prompt to generate an image." });
        return;
    };
    setIsGenerating(true);
    resetState();
    try {
        const result = await generateImage({ prompt });
        updatePreviewAndCapacity(result.photoDataUri);
    } catch (err: any) {
        toast({ variant: 'destructive', title: "Image Generation Failed", description: err.message || "An unknown error occurred." });
    } finally {
        setIsGenerating(false);
    }
  }

  const getHelper = (file: File): Promise<ImageData> => {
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
          if (!ctx) {
            return reject(new Error('Could not create canvas context.'));
          }
          ctx.drawImage(img, 0, 0);
          const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          resolve(imageData);
        };
        img.onerror = () => reject(new Error('Could not load the image for processing.'));
        img.src = dataUrl;
      };
      reader.onerror = () => reject(new Error('Could not read the selected image file.'));
      reader.readAsDataURL(file);
    });
  };

  // --- ENCODING LOGIC ---
  const handleEncode = async () => {
    if (!imageFile || !message) {
      toast({
        variant: 'destructive',
        title: 'Missing Information',
        description: 'Please provide an image and a message.',
      });
      return;
    }
    
    setIsEncoding(true);

    try {
        const imageData = await getHelper(imageFile);
        const worker = new Worker('/image-encode-worker.js');

        worker.onmessage = (e) => {
            const { encodedImageData } = e.data;
            const canvas = document.createElement('canvas');
            canvas.width = encodedImageData.width;
            canvas.height = encodedImageData.height;
            const ctx = canvas.getContext('2d');
            if (!ctx) {
                toast({ variant: 'destructive', title: 'Canvas Error', description: 'Failed to create canvas for final image.' });
                setIsEncoding(false);
                return;
            }
            ctx.putImageData(encodedImageData, 0, 0);

            canvas.toBlob((blob) => {
                if (blob) {
                    handleDownload(blob, `cloaked-${imageFile.name}.png`);
                    toast({
                        title: "Encoding Successful!",
                        description: "Your new image is downloading.",
                    });
                } else {
                     toast({ variant: 'destructive', title: 'Encoding Error', description: 'Failed to create image blob for download.' });
                }
                setIsEncoding(false);
            }, 'image/png');
            worker.terminate();
        };

        worker.onerror = (err) => {
            const errorMessage = err.message || "";
            let description = "An unexpected error occurred during encoding. Please try again.";
            if (errorMessage.includes("Message too long")) {
                description = "Your message is too long for this image. Try a shorter message or a larger image.";
            }
            toast({
                variant: "destructive",
                title: "Encoding Error",
                description: description,
            });
            setIsEncoding(false);
            worker.terminate();
        };

        worker.postMessage({ imageData, message, password }, [imageData.data.buffer]);

    } catch (err: any) {
        toast({ variant: 'destructive', title: 'Error', description: err.message });
        setIsEncoding(false);
    }
  };


  // --- DECODING LOGIC ---
  const handleDecode = async () => {
    if (!imagePreview) {
        toast({ variant: "destructive", title: "No Image", description: "Please upload an image to decode." });
        return;
    }
    
    setIsDecoding(true);
    setDecodedMessage(null);

    const img = document.createElement('img');
    img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
            toast({ variant: "destructive", title: "Canvas Error", description: "Could not create canvas context for decoding." });
            setIsDecoding(false);
            return;
        }
        ctx.drawImage(img, 0, 0);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        
        const worker = new Worker('/image-decode-worker.js');
        worker.onmessage = (e) => {
            const { message, error } = e.data;
            if (error) {
                let title = "Decoding Error";
                let description = "An unexpected error occurred.";
                
                switch (error) {
                    case 'Incorrect password':
                        title = 'Incorrect Password';
                        description = "The password provided was incorrect. Please try again.";
                        break;
                    case 'password is required':
                        title = "Password Required";
                        description = "This message is encrypted. Please provide a password to decode it.";
                        break;
                    case 'No message found':
                        title = "Message Not Found";
                        description = "No hidden message could be found in this image.";
                        break;
                    default:
                        description = error;
                        break;
                }
                
                toast({ variant: 'destructive', title, description });
            } else {
                setDecodedMessage(message);
                toast({
                    title: "Decoding Successful!",
                    description: "The secret message has been extracted.",
                });
            }
            setIsDecoding(false);
            worker.terminate();
        };

        worker.onerror = (err) => {
            toast({
                variant: "destructive",
                title: "Worker Error",
                description: "An unexpected error occurred during decoding. The worker may have crashed.",
            });
            setIsDecoding(false);
            worker.terminate();
        }
        worker.postMessage({ imageData, password: decodePassword }, [imageData.data.buffer]);
    };
    img.onerror = () => {
        toast({ variant: "destructive", title: "Image Load Error", description: "Could not load the image for decoding." });
        setIsDecoding(false);
    };
    img.src = imagePreview;
  };

  const messageProgress = suggestion
    ? (message.length / suggestion.idealLength) * 100
    : 0;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-5 gap-8 animate-fade-in">
      <Card
        className="lg:col-span-2 h-fit"
        onDragEnter={() => setIsDragging(true)}
      >
        <CardHeader>
          <CardTitle>Your Image</CardTitle>
          <CardDescription>
            Upload or generate an image to begin.
          </CardDescription>
        </CardHeader>
        <CardContent>
           <Tabs value={sourceTab} onValueChange={setSourceTab} className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="upload" disabled={isLoading}>
                <Upload className="mr-2 h-4 w-4"/> Upload
              </TabsTrigger>
              <TabsTrigger value="generate" disabled={isLoading}>
                <Wand2 className="mr-2 h-4 w-4" /> Generate
              </TabsTrigger>
            </TabsList>
            <TabsContent value="upload" className="mt-4">
               <div
                className={cn(
                  "relative border-2 border-dashed rounded-lg p-6 text-center transition-colors duration-300 aspect-square flex items-center justify-center",
                  isDragging
                    ? "border-primary bg-primary/10"
                    : "border-border hover:border-primary/50",
                  isLoading && "cursor-not-allowed opacity-50"
                )}
                onDragLeave={() => setIsDragging(false)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={isLoading ? undefined : handleDrop}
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
                    <ImageIcon className="w-16 h-16 text-muted-foreground" />
                    <p className="text-muted-foreground">
                      Drag & drop an image here.
                    </p>
                  </div>
                )}
                <Input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  onChange={handleFileUpload}
                  disabled={isLoading}
                />
              </div>
            </TabsContent>
            <TabsContent value="generate" className="mt-4 space-y-4">
                <div
                    className="relative border-2 border-dashed rounded-lg p-6 text-center transition-colors duration-300 aspect-square flex items-center justify-center"
                >
                    {isGenerating ? (
                        <div className="flex flex-col items-center gap-4 animate-fade-in">
                            <Loader2 className="w-12 h-12 text-primary animate-spin" />
                            <p className="text-muted-foreground">Generating your masterpiece...</p>
                        </div>
                    ) : imagePreview ? (
                         <Image
                            src={imagePreview}
                            alt="Generated image"
                            fill
                            className="rounded-lg object-contain animate-fade-in"
                        />
                    ) : (
                        <div className="flex flex-col items-center justify-center space-y-4">
                            <Wand2 className="w-16 h-16 text-muted-foreground" />
                            <p className="text-muted-foreground">
                            Your generated image will appear here.
                            </p>
                        </div>
                    )}
                </div>
                <div className="space-y-2">
                    <Label htmlFor="prompt">Image Prompt</Label>
                    <Textarea 
                        id="prompt"
                        placeholder="e.g., A majestic dragon soaring over a mystical forest at dawn."
                        value={prompt}
                        onChange={(e) => setPrompt(e.target.value)}
                        disabled={isLoading}
                        rows={3}
                    />
                </div>
                <Button onClick={handleGenerate} disabled={isLoading || !prompt} className="w-full">
                    {isGenerating ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Sparkles className="mr-2 h-4 w-4" />}
                    Generate Image
                </Button>
            </TabsContent>
           </Tabs>
        </CardContent>
        {imageFile && (
          <CardFooter>
            <Button
              variant="outline"
              className="w-full"
              onClick={() => {
                resetState();
                setSourceTab('upload');
                setPrompt("");
              }}
              disabled={isLoading}
            >
              Clear Image
            </Button>
          </CardFooter>
        )}
      </Card>

      <div className="lg:col-span-3">
        <Tabs
          value={activeTab}
          onValueChange={!isLoading ? setActiveTab : undefined}
          className="w-full"
        >
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="encode" disabled={isLoading}>
              <Lock className="mr-2 h-4 w-4" /> Encode
            </TabsTrigger>
            <TabsTrigger value="decode" disabled={isLoading}>
              <Key className="mr-2 h-4 w-4" /> Decode
            </TabsTrigger>
          </TabsList>

          <TabsContent value="encode">
            <Card>
              <CardHeader>
                <CardTitle>Encode Message</CardTitle>
                <CardDescription>
                  Hide your secret message in the image.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <Label htmlFor="message">Secret Message</Label>
                     <span
                      className={cn(
                        "text-xs",
                        messageProgress > 100
                          ? "text-destructive"
                          : "text-muted-foreground"
                      )}
                    >
                      {isAiSuggesting ? (
                         <div className="flex items-center gap-2">
                          <Loader2 className="h-4 w-4 animate-spin" />
                          <span>AI is analyzing...</span>
                        </div>
                      ) : suggestion ? (
                          <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                  <span className="cursor-help flex items-center gap-1 border-b border-dashed border-muted-foreground">
                                    {message.length} / {suggestion.idealLength} chars
                                    <Info className="h-3 w-3" />
                                  </span>
                              </TooltipTrigger>
                              <TooltipContent>
                                <p className="max-w-xs">{suggestion.explanation}</p>
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                        ) : imageFile ? (
                           <Skeleton className="h-4 w-24" />
                        ) : (
                          <span>Upload an image to get started</span>
                        )
                      }
                    </span>
                  </div>
                  <Textarea
                    id="message"
                    placeholder="Type the secret message you want to hide..."
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    disabled={!imageFile || isLoading}
                    rows={4}
                  />
                </div>
                 {suggestion && (
                  <Progress
                    value={messageProgress}
                    className={cn(
                      "h-2",
                      messageProgress > 100 && "[&>div]:bg-destructive"
                    )}
                  />
                )}

                <div className="space-y-2">
                  <Label htmlFor="password">
                    Encryption Password (Optional)
                  </Label>
                  <div className="relative">
                    <Key className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                    <Input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      placeholder="A password makes your message more secure..."
                      className="pl-10 pr-10"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      disabled={!imageFile || isLoading}
                    />
                     <button
                      type="button"
                      suppressHydrationWarning
                      className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground"
                      onClick={() => setShowPassword(!showPassword)}
                    >
                      {showPassword ? <EyeOff /> : <Eye />}
                    </button>
                  </div>
                </div>

              </CardContent>
              <CardFooter>
                <Button
                  onClick={handleEncode}
                  disabled={!imageFile || !message || isLoading}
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
                <CardTitle>Decode Message</CardTitle>
                <CardDescription>
                  Extract the secret message from an image.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="decode-password">
                    Decryption Password
                  </Label>
                   <div className="relative">
                    <Key className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                    <Input
                      id="decode-password"
                      type={showDecodePassword ? "text" : "password"}
                      placeholder="Enter password if one was used..."
                      className="pl-10 pr-10"
                      value={decodePassword}
                      onChange={(e) => setDecodePassword(e.target.value)}
                      disabled={!imageFile || isLoading}
                    />
                     <button
                      type="button"
                      suppressHydrationWarning
                      className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground"
                      onClick={() => setShowDecodePassword(!showDecodePassword)}
                    >
                      {showDecodePassword ? <EyeOff /> : <Eye />}
                    </button>
                  </div>
                </div>

                {isDecoding && (
                  <div className="text-center py-8 animate-fade-in">
                    <Loader2 className="mx-auto h-8 w-8 animate-spin text-primary" />
                    <p className="mt-2 text-muted-foreground">
                      Decoding in progress...
                    </p>
                  </div>
                )}

                {decodedMessage && (
                  <div className="space-y-2 animate-fade-in">
                    <Label>Decoded Secret Message</Label>
                    <Textarea
                      value={decodedMessage}
                      readOnly
                      rows={4}
                      className="font-code"
                    />
                  </div>
                )}

                {!isDecoding && !decodedMessage && (
                  <Alert variant="default" className="bg-muted/50">
                    <FileQuestion className="h-4 w-4" />
                    <AlertTitle>Ready to Decode</AlertTitle>
                    <AlertDescription>
                      Once you upload an image and provide the correct password (if any), the decoded message will appear here.
                    </AlertDescription>
                  </Alert>
                )}

              </CardContent>
              <CardFooter>
                <Button
                  onClick={handleDecode}
                  disabled={!imageFile || isLoading}
                  className="w-full"
                >
                  {isDecoding ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <MessageSquare className="mr-2 h-4 w-4" />
                  )}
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
