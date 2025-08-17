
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
import { useWorker } from "@/hooks/use-worker";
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

  // --- Worker Hooks ---
  const { postMessage: postEncode, result: encodeResult, error: encodeError, loading: isEncoding, reset: resetEncodeWorker } = useWorker(config.encodeWorker);
  const { postMessage: postDecode, result: decodeResult, error: decodeError, loading: isDecoding, reset: resetDecodeWorker } = useWorker(config.decodeWorker);

  const isLoading = isEncoding || isDecoding || isGenerating;

  // Reset states on mount/fileType change
  useEffect(() => {
    resetAllStates();
  }, [fileType]);

  // Effect to handle encoding results
  useEffect(() => {
    if (encodeResult) {
      const { encodedBlob } = encodeResult;
      const cloakedFileName = file?.name.includes('.') 
          ? file.name.replace(/\.(?=[^.]*$)/, '.cloaked.')
          : `${file?.name}.cloaked`;

      handleDownload(encodedBlob, cloakedFileName);
      toast({
        title: "File Cloaking Successful!",
        description: "Your cloaked file is downloading.",
      });
    }
  }, [encodeResult, file?.name, toast]);

  useEffect(() => {
    if (encodeError) {
      toast({
        variant: "destructive",
        title: "Cloaking Error",
        description: "An unexpected error occurred during cloaking. Please try again.",
      });
    }
  }, [encodeError, toast]);

  // Effect to handle decoding results
  useEffect(() => {
    if (decodeResult) {
      setUncloakedMessage(decodeResult.message);
      toast({
        title: "Uncloaking Successful!",
        description: "The secret message has been extracted.",
      });
    }
  }, [decodeResult]);

  useEffect(() => {
    if (decodeError) {
      let title = "Uncloaking Error";
      let description: string;
      const errorMessage = (decodeError as Error).message;

      switch (errorMessage) {
        case "password is required":
          description = "File is encrypted. Please enter a password.";
          break;
        case "decryption failed":
          description = "Uncloaking failed. The password may be incorrect.";
          break;
        case "No secret message found":
          description = "Uncloaking failed. No secret message was found in this file.";
          break;
        default:
          description = "An unexpected error occurred during uncloaking.";
          break;
      }
      
      toast({
        variant: "destructive",
        title: title,
        description,
      });
    }
  }, [decodeError, toast]);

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
      resetEncodeWorker();
      resetDecodeWorker();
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
    if (!config.generationFlow || !prompt) {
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
    const fileBuffer = await file.arrayBuffer();
    postEncode(
      {
        fileBuffer,
        message,
        password,
      },
      [fileBuffer]
    );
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
    const fileBuffer = await file.arrayBuffer();
    postDecode({ fileBuffer, password: uncloakPassword }, [
      fileBuffer,
    ]);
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

  const renderMedia = () => {
    if (!mediaPreview) return null;
    if (fileType === 'video') {
      return (
        <div className="w-full" style={aspectRatio ? { aspectRatio: `${aspectRatio}` } : {}}>
            <video src={mediaPreview} controls className="w-full h-full rounded-lg object-contain" />
        </div>
      );
    }
    if (fileType === 'audio') {
      return <audio src={mediaPreview} controls className="w-full" />;
    }
    return null;
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
      <Card
        className="lg:col-span-2 h-fit"
        onDragEnter={() => setIsDragging(true)}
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
                    <TabsTrigger value="upload" disabled={isLoading}><Upload className="mr-2 h-4 w-4" /> Upload</TabsTrigger>
                    {config.generationFlow && <TabsTrigger value="generate" disabled={isLoading}><Wand2 className="mr-2 h-4 w-4"/> Generate</TabsTrigger>}
                </TabsList>
                <TabsContent value="upload" className="mt-4">
                  <div
                    className={cn(
                      "relative flex items-center justify-center border-2 border-dashed rounded-lg p-6 text-center transition-colors duration-300",
                      "min-h-48",
                      isDragging
                        ? "border-primary bg-primary/10"
                        : "border-border hover:border-primary/50",
                      isLoading && "cursor-not-allowed opacity-50",
                      file && mediaPreview && fileType !== 'video' && 'p-4' // reduce padding if not a video
                    )}
                    onDragLeave={() => setIsDragging(false)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={isLoading ? undefined : handleDrop}
                  >
                    {file ? (
                      <div className="relative flex flex-col items-center justify-center w-full h-full space-y-4 animate-fade-in">
                        {mediaPreview && (fileType === 'video' || fileType === 'audio') ? (
                            renderMedia()
                        ) : (
                          <FileCheck className="w-16 h-16 text-primary" />
                        )}
                         <div className={cn("text-center", mediaPreview ? "mt-4" : "")}>
                          <p className="font-semibold break-all text-sm">{file.name}</p>
                           <p className="text-xs text-muted-foreground">
                            {(file.size / 1024 / 1024).toFixed(2)} MB
                          </p>
                        </div>
                      </div>
                    ) : (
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
                    )}
                    <Input
                      ref={fileInputRef}
                      type="file"
                      accept={config.accept}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                      onChange={handleFileUpload}
                      disabled={isLoading}
                    />
                  </div>
                </TabsContent>
                {config.generationFlow && (
                    <TabsContent value="generate" className="mt-4 space-y-4">
                        <div className="relative border-2 border-dashed rounded-lg p-6 text-center transition-colors duration-300 aspect-video flex items-center justify-center">
                            {isGenerating ? (
                                <div className="flex flex-col items-center gap-4 animate-fade-in">
                                    <Loader2 className="w-12 h-12 text-primary animate-spin" />
                                    <p className="text-muted-foreground">{generationStatus || 'Generating...'}</p>
                                </div>
                            ) : mediaPreview ? (
                                renderMedia()
                            ) : (
                                <div className="flex flex-col items-center justify-center space-y-4">
                                    <Wand2 className="w-16 h-16 text-muted-foreground" />
                                    <p className="text-muted-foreground">
                                        Your generated {fileType} will appear here.
                                    </p>
                                </div>
                            )}
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="prompt">Generation Prompt</Label>
                            <Textarea 
                                id="prompt"
                                placeholder={fileType === 'video' ? 'e.g., A cinematic shot of a an old car...' : 'e.g., The secret meeting is at dawn.'}
                                value={prompt}
                                onChange={(e) => setPrompt(e.target.value)}
                                disabled={isLoading}
                                rows={3}
                            />
                        </div>
                        <Button onClick={handleGenerate} disabled={isLoading || !prompt} className="w-full">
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
              disabled={isLoading}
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
                  disabled={!file || isLoading}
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
                    disabled={!file || isLoading}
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
                disabled={!file || !message || isLoading}
                className="w-full"
              >
                {isEncoding ? (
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
                    disabled={!file || isLoading}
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
                disabled={!file || isLoading}
                className="w-full"
              >
                {isDecoding ? (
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

    
