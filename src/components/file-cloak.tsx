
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
import { generateAudio } from "@/ai/flows/audio-generation";
import {
  File as FileIcon,
  FileCheck,
  Key,
  Loader2,
  UploadCloud,
  Eye,
  EyeOff,
  Lock,
  Unlock,
  Upload,
  Wand2,
  Sparkles,
} from "lucide-react";
import {
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  useEffect,
  useCallback,
} from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";


type FileCloakProps = {
  fileType: "video" | "audio" | "document";
};

const FILE_TYPE_CONFIG = {
  video: {
    accept: "video/*",
    prompt: "Drag & drop your video here, or click to browse.",
    encodeWorker: "/video-encode-worker.js",
    decodeWorker: "/video-decode-worker.js",
    generationFlow: null,
  },
  audio: {
    accept: "audio/*",
    prompt: "Drag & drop your audio file here, or click to browse.",
    encodeWorker: "/audio-encode-worker.js",
    decodeWorker: "/audio-decode-worker.js",
    generationFlow: generateAudio,
  },
  document: {
    accept: ".pdf,.doc,.docx,.txt,.csv",
    prompt: "Drag & drop your document here, or click to browse.",
    encodeWorker: "/document-encode-worker.js",
    decodeWorker: "/document-decode-worker.js",
    generationFlow: null,
  },
};


export default function FileCloak({ fileType }: FileCloakProps) {
  const { toast } = useToast();
  const config = FILE_TYPE_CONFIG[fileType];

  const [sourceTab, setSourceTab] = useState("upload");

  // Shared state
  const [file, setFile] = useState<File | null>(null);
  const [mediaPreview, setMediaPreview] = useState<string | null>(null);
  const [aspectRatio, setAspectRatio] = useState<number | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Generation state
  const [prompt, setPrompt] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationStatus, setGenerationStatus] = useState<string | null>(null);

  // Cloak state
  const [message, setMessage] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  // Uncloak state
  const [uncloakPassword, setUncloakPassword] = useState("");
  const [showUncloakPassword, setShowUncloakPassword] = useState(false);
  const [uncloakedMessage, setUncloakedMessage] = useState<string | null>(null);

  const [isLoading, setIsLoading] = useState(false);


  // Reset states on mount/fileType change
  useEffect(() => {
    resetAllStates();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fileType]);

  const resetAllStates = () => {
      setFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      setMessage("");
      setPassword("");
      setUncloakPassword("");
      setUncloakedMessage(null);
      setMediaPreview(null);
      setAspectRatio(null);
      setPrompt("");
      setSourceTab("upload");
      setIsLoading(false);
      setIsGenerating(false);
      setGenerationStatus(null);
  };

  const handleFileSelect = (selectedFile: File | null) => {
    if (!selectedFile) {
      return;
    }
    resetAllStates();
    setFile(selectedFile);
    
    const reader = new FileReader();
    reader.onload = (e) => setMediaPreview(e.target?.result as string);
    reader.readAsDataURL(selectedFile);

    if (fileType === 'video' && selectedFile) {
      const video = document.createElement('video');
      video.src = URL.createObjectURL(selectedFile);
      video.onloadedmetadata = () => {
        setAspectRatio(video.videoWidth / video.videoHeight);
        URL.revokeObjectURL(video.src); // Clean up
      };
    } else {
        setAspectRatio(null); // Reset for non-video files
    }
  };

  const handleFileUpload = (e: ChangeEvent<HTMLInputElement>) => {
    handleFileSelect(e.target.files?.[0] ?? null);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    handleFileSelect(e.dataTransfer.files?.[0] ?? null);
  };

  const handleGenerate = async () => {
    if (!config.generationFlow) {
        toast({ variant: 'destructive', title: "Not Supported", description: `AI generation is not supported for ${fileType}s.`});
        return;
    }
    if (!prompt) {
      toast({ variant: 'destructive', title: "Cannot Generate", description: "Please enter a prompt to generate media."});
      return;
    }
    
    setIsGenerating(true);
    setGenerationStatus(fileType === 'video' ? 'Generating video... this can take a minute or two.' : 'Generating audio...');
    resetAllStates();

    try {
      const result = await config.generationFlow({ prompt });
      const dataUri = fileType === 'video' ? (result as any).videoDataUri : (result as any).audioDataUri;
      
      setMediaPreview(dataUri);
      
      // Convert data URI to File object
      const blob = await (await fetch(dataUri)).blob();
      const generatedFile = new File([blob], `generated-${fileType}.${blob.type.split('/')[1]}`, { type: blob.type });
      setFile(generatedFile);

      toast({ title: 'Generation Successful!', description: `Your ${fileType} is ready.` });

    } catch (err: any) {
      toast({ variant: 'destructive', title: 'Generation Failed', description: err.message || "An unknown error occurred." });
    } finally {
      setIsGenerating(false);
      setGenerationStatus(null);
    }
  }


  const handleCloak = async () => {
    if (!file || !message) {
      toast({
        variant: "destructive",
        title: "Missing Information",
        description:
          "Please provide a file and a secret message.",
      });
      return;
    }
    setIsLoading(true);
    const fileBuffer = await file.arrayBuffer();

    const worker = new Worker(config.encodeWorker);
    worker.onmessage = (e) => {
        const { encodedBlob } = e.data;
        const cloakedFileName = file?.name.includes('.') 
            ? file.name.replace(/\.(?=[^.]*$)/, '.cloaked.')
            : `${file?.name}.cloaked`;

        handleDownload(encodedBlob, cloakedFileName);
        toast({
            title: "File Cloaking Successful!",
            description: "Your cloaked file is downloading.",
        });
        setIsLoading(false);
        worker.terminate();
    };
    worker.onerror = (err) => {
        toast({
            variant: "destructive",
            title: "Cloaking Error",
            description: err.message || "An unexpected error occurred during cloaking. Please try again.",
        });
        setIsLoading(false);
        worker.terminate();
    };
    worker.postMessage({ fileBuffer, message, password }, [fileBuffer]);
  };

  const handleUncloak = async () => {
    if (!file) {
      toast({
        variant: "destructive",
        title: "Missing Information",
        description: "Please provide a file to uncloak.",
      });
      return;
    }
    setIsLoading(true);
    setUncloakedMessage(null);
    
    try {
        const fileBuffer = await file.arrayBuffer();
        const worker = new Worker(config.decodeWorker);

        worker.onmessage = (e) => {
            if (e.data.error) {
                let title = "Uncloaking Error";
                let description = "An unexpected error occurred.";

                switch (e.data.error) {
                    case "password is required":
                        title = "Password Required";
                        description = "This file is encrypted. Please provide a password.";
                        break;
                    case "decryption failed":
                        title = "Incorrect Password";
                        description = "The password you entered is incorrect. Please try again.";
                        break;
                    case "No secret message found":
                        title = "Message Not Found";
                        description = "No secret message could be found in this file.";
                        break;
                    default:
                    description = e.data.error;
                }
                toast({ variant: "destructive", title, description });
            } else {
                setUncloakedMessage(e.data.message);
                toast({
                    title: "Uncloaking Successful!",
                    description: "The secret message has been extracted.",
                });
            }
            setIsLoading(false);
            worker.terminate();
        }
        worker.onerror = (err) => {
            toast({
                variant: "destructive",
                title: "Uncloaking Error",
                description: err.message || "An unexpected error occurred during uncloaking.",
            });
            setIsLoading(false);
            worker.terminate();
        }
        worker.postMessage({ fileBuffer, password: uncloakPassword }, [fileBuffer]);
    } catch(err: any) {
        toast({
            variant: "destructive",
            title: "File Read Error",
            description: err.message || "Could not read the provided file.",
        });
        setIsLoading(false);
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

  const renderMedia = () => {
    if (!mediaPreview) return null;
    if (fileType === 'video') {
      return (
        <div className="w-full rounded-lg overflow-hidden" style={aspectRatio ? { aspectRatio: `${aspectRatio}` } : {}}>
            <video src={mediaPreview} controls className="w-full h-full object-contain bg-black" />
        </div>
      );
    }
    if (fileType === 'audio') {
      return <audio src={mediaPreview} controls className="w-full" />;
    }
    return (
        <div className="flex flex-col items-center justify-center p-4 rounded-lg bg-muted/50 w-full">
            <FileCheck className="w-12 h-12 text-primary mb-4" />
            <p className="font-semibold text-foreground">{file?.name}</p>
        </div>
    );
  }

  const renderUploadArea = () => (
     <div
        className={cn(
            "relative flex items-center justify-center border-2 border-dashed rounded-lg p-6 text-center transition-colors duration-300",
            "min-h-48",
            isDragging
            ? "border-primary bg-primary/10"
            : "border-border hover:border-primary/50",
            isLoading && "cursor-not-allowed opacity-50",
        )}
        onDragLeave={() => setIsDragging(false)}
        onDragOver={(e) => e.preventDefault()}
        onDrop={isLoading ? undefined : handleDrop}
    >
        <div className="flex flex-col items-center justify-center space-y-4">
            {isLoading ? (
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            ) : (
            <UploadCloud className="w-16 h-16 text-muted-foreground" />
            )}
            <p className="text-muted-foreground px-4">
            {config.prompt}
            </p>
        </div>
        <Input
            ref={fileInputRef}
            type="file"
            accept={config.accept}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            onChange={handleFileUpload}
            disabled={isLoading || isGenerating}
        />
    </div>
  )

  const renderPreviewArea = () => (
    <div className="space-y-4 animate-fade-in">
        {renderMedia()}
        <div className="text-center bg-muted/30 p-2 rounded-md">
            <p className="font-semibold break-all text-sm">{file?.name}</p>
            <p className="text-xs text-muted-foreground">
            {((file?.size || 0) / 1024 / 1024).toFixed(2)} MB
            </p>
        </div>
    </div>
  )


  return (
    <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
      <Card
        className="lg:col-span-2 h-fit"
      >
        <CardHeader>
          <CardTitle>Source File</CardTitle>
          <CardDescription>
            {config.generationFlow ? "Upload or generate the file." : `Select the ${fileType} to use.`}
          </CardDescription>
        </CardHeader>
        <CardContent>
            <Tabs value={sourceTab} onValueChange={setSourceTab} className="w-full">
                <TabsList className={cn("grid w-full", config.generationFlow ? "grid-cols-2" : "grid-cols-1")}>
                    <TabsTrigger value="upload" disabled={isLoading || isGenerating}><Upload className="mr-2 h-4 w-4" /> Upload</TabsTrigger>
                    {config.generationFlow && <TabsTrigger value="generate" disabled={isLoading || isGenerating}><Wand2 className="mr-2 h-4 w-4"/> Generate</TabsTrigger>}
                </TabsList>
                <TabsContent value="upload" className="mt-4">
                  {file ? renderPreviewArea() : renderUploadArea()}
                </TabsContent>
                {config.generationFlow && (
                    <TabsContent value="generate" className="mt-4 space-y-4">
                        {isGenerating ? (
                             <div className="relative border-2 border-dashed rounded-lg p-6 text-center transition-colors duration-300 aspect-video flex items-center justify-center">
                                <div className="flex flex-col items-center gap-4 animate-fade-in">
                                    <Loader2 className="w-12 h-12 text-primary animate-spin" />
                                    <p className="text-muted-foreground">{generationStatus || 'Generating...'}</p>
                                </div>
                            </div>
                        ) : mediaPreview ? (
                            renderPreviewArea()
                        ) : (
                           <div className="relative border-2 border-dashed rounded-lg p-6 text-center transition-colors duration-300 aspect-video flex items-center justify-center">
                                <div className="flex flex-col items-center justify-center space-y-4">
                                    <Wand2 className="w-16 h-16 text-muted-foreground" />
                                    <p className="text-muted-foreground">
                                        Your generated {fileType} will appear here.
                                    </p>
                                </div>
                            </div>
                        )}
                        <div className="space-y-2">
                            <Label htmlFor="prompt">Generation Prompt</Label>
                            <Textarea 
                                id="prompt"
                                placeholder={fileType === 'video' ? 'e.g., A cinematic shot of a an old car...' : 'e.g., The secret meeting is at dawn.'}
                                value={prompt}
                                onChange={(e) => setPrompt(e.target.value)}
                                disabled={isLoading || isGenerating}
                                rows={3}
                            />
                        </div>
                        <Button onClick={handleGenerate} disabled={isLoading || isGenerating || !prompt} className="w-full">
                            {isGenerating ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Sparkles className="mr-2 h-4 w-4" />}
                            Generate {fileType.charAt(0).toUpperCase() + fileType.slice(1)}
                        </Button>
                    </TabsContent>
                )}
            </Tabs>
        </CardContent>
        {file && (
          <CardFooter>
            <Button
              variant="outline"
              className="w-full"
              onClick={() => resetAllStates()}
              disabled={isLoading || isGenerating}
            >
              <FileIcon className="mr-2 h-4 w-4" />
              Clear File
            </Button>
          </CardFooter>
        )}
      </Card>

      <div className="lg:col-span-3">
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Cloak: Hide a Message</CardTitle>
              <CardDescription>
                Your message will be encrypted and appended to the file.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="message">Secret Message</Label>
                <Textarea
                  id="message"
                  placeholder="Type the secret message you want to hide..."
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  disabled={!file || isLoading || isGenerating}
                  rows={4}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">
                  Encryption Password (Optional)
                </Label>
                <div className="relative">
                  <Key className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter a password to encrypt your message..."
                    className="pl-10 pr-10"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={!file || isLoading || isGenerating}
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
                onClick={handleCloak}
                disabled={!file || !message || isLoading || isGenerating}
                className="w-full"
              >
                {isLoading ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Lock className="mr-2 h-4 w-4" />
                )}
                Cloak File & Download
              </Button>
            </CardFooter>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Uncloak: Extract a Message</CardTitle>
              <CardDescription>
                Upload a cloaked file and enter the password (if used)
                to extract the secret message.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="uncloak-password">
                  Decryption Password
                </Label>
                <div className="relative">
                  <Key className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                  <Input
                    id="uncloak-password"
                    type={showUncloakPassword ? "text" : "password"}
                    placeholder="Enter the password used during cloaking..."
                    className="pl-10 pr-10"
                    value={uncloakPassword}
                    onChange={(e) => setUncloakPassword(e.target.value)}
                    disabled={!file || isLoading || isGenerating}
                  />
                  <button
                    type="button"
                    suppressHydrationWarning
                    className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground"
                    onClick={() =>
                      setShowUncloakPassword(!showUncloakPassword)
                    }
                  >
                    {showUncloakPassword ? <EyeOff /> : <Eye />}
                  </button>
                </div>
              </div>
              {uncloakedMessage && (
                <div className="space-y-2 animate-fade-in">
                  <Label>Extracted Secret Message</Label>
                  <Textarea
                    value={uncloakedMessage}
                    readOnly
                    rows={4}
                    className="font-code"
                  />
                </div>
              )}
            </CardContent>
            <CardFooter>
              <Button
                onClick={handleUncloak}
                disabled={!file || isLoading || isGenerating}
                className="w-full"
              >
                {isLoading ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Unlock className="mr-2 h-4 w-4" />
                )}
                Uncloak File
              </Button>
            </CardFooter>
          </Card>
        </div>
      </div>
    </div>
  );
}
