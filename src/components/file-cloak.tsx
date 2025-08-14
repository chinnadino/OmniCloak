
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
import { useAudioEncodeWorker } from "@/hooks/use-audio-encode-worker";
import { useAudioDecodeWorker } from "@/hooks/use-audio-decode-worker";
import { useVideoEncodeWorker } from "@/hooks/use-video-encode-worker";
import { useVideoDecodeWorker } from "@/hooks/use-video-decode-worker";
import { useDocumentEncodeWorker } from "@/hooks/use-document-encode-worker";
import { useDocumentDecodeWorker } from "@/hooks/use-document-decode-worker";
import { cn } from "@/lib/utils";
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
} from "lucide-react";
import {
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  useEffect,
  useMemo,
} from "react";


type FileCloakProps = {
  fileType: "video" | "audio" | "document";
};

const FILE_TYPE_CONFIG = {
  video: {
    accept: "video/*",
    prompt: "Drag & drop your video here, or click to browse.",
  },
  audio: {
    accept: "audio/*",
    prompt: "Drag & drop your audio file here, or click to browse.",
  },
  document: {
    accept: ".pdf,.doc,.docx,.txt,.csv",
    prompt: "Drag & drop your document here, or click to browse.",
  },
};


export default function FileCloak({ fileType }: FileCloakProps) {
  const { toast } = useToast();
  const config = FILE_TYPE_CONFIG[fileType];

  // Shared state
  const [file, setFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Cloak state
  const [message, setMessage] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  // Uncloak state
  const [uncloakPassword, setUncloakPassword] = useState("");
  const [showUncloakPassword, setShowUncloakPassword] = useState(false);
  const [uncloakedMessage, setUncloakedMessage] = useState<string | null>(null);

  // --- Worker Hooks ---
  const videoEncodeWorker = useVideoEncodeWorker();
  const videoDecodeWorker = useVideoDecodeWorker();
  const audioEncodeWorker = useAudioEncodeWorker();
  const audioDecodeWorker = useAudioDecodeWorker();
  const documentEncodeWorker = useDocumentEncodeWorker();
  const documentDecodeWorker = useDocumentDecodeWorker();

  const {
    postMessage: postEncode,
    result: encodeResult,
    error: encodeError,
    loading: isEncoding,
    reset: resetEncodeWorker,
  } = useMemo(() => {
    switch (fileType) {
      case 'video': return videoEncodeWorker;
      case 'audio': return audioEncodeWorker;
      case 'document': return documentEncodeWorker;
    }
  }, [fileType, videoEncodeWorker, audioEncodeWorker, documentEncodeWorker]);

  const {
    postMessage: postDecode,
    result: decodeResult,
    error: decodeError,
    loading: isDecoding,
    reset: resetDecodeWorker,
  } = useMemo(() => {
    switch (fileType) {
      case 'video': return videoDecodeWorker;
      case 'audio': return audioDecodeWorker;
      case 'document': return documentDecodeWorker;
    }
  }, [fileType, videoDecodeWorker, audioDecodeWorker, documentDecodeWorker]);

  const isLoading = isEncoding || isDecoding;

  // Reset worker states on mount/fileType change
  useEffect(() => {
    resetEncodeWorker();
    resetDecodeWorker();
    // Also reset all component state when fileType changes
    setFile(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
    setMessage("");
    setPassword("");
    setUncloakPassword("");
    setUncloakedMessage(null);
  }, [resetEncodeWorker, resetDecodeWorker, fileType]);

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
      const errorMessage = (decodeError as Error).message || "";
      let description = "An unexpected error occurred during uncloaking.";
      
      if (errorMessage.includes("decryption failed")) {
        description = "Uncloaking failed. The password may be incorrect.";
      } else if (errorMessage.includes("password is required")) {
        description = "File is encrypted. Please enter a password.";
      } else if (errorMessage.includes("No secret message found")) {
        description = "Uncloaking failed. No secret message was found in this file."
      }
      
      toast({
        variant: "destructive",
        title: "Uncloaking Error",
        description,
      });
    }
  }, [decodeError, toast]);

  const resetState = (keepFile = false) => {
    if (!keepFile) {
      setFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
    setMessage("");
    setPassword("");
    setUncloakPassword("");
    setUncloakedMessage(null);
    resetEncodeWorker();
    resetDecodeWorker();
  };

  const handleFileSelect = (selectedFile: File | null) => {
    if (!selectedFile) {
      return;
    }
    resetState();
    setFile(selectedFile);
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

  return (
    <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
      <Card
        className="lg:col-span-2 h-fit"
        onDragEnter={() => setIsDragging(true)}
      >
        <CardHeader>
          <CardTitle>Source File</CardTitle>
          <CardDescription>
            Select the {fileType} you want to hide a secret message with.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div
            className={cn(
              "relative border-2 border-dashed rounded-lg p-6 text-center transition-colors duration-300",
              isDragging
                ? "border-primary bg-primary/10"
                : "border-border hover:border-primary/50",
              isLoading && "cursor-not-allowed opacity-50"
            )}
            onDragLeave={() => setIsDragging(false)}
            onDragOver={(e) => e.preventDefault()}
            onDrop={isLoading ? undefined : handleDrop}
          >
            {file ? (
              <div className="relative flex flex-col items-center justify-center space-y-4 h-60 animate-fade-in">
                <FileCheck className="w-16 h-16 text-primary" />
                <div className="text-center">
                  <p className="font-semibold">{file.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {(file.size / 1024 / 1024).toFixed(2)} MB
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center space-y-4 h-60">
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
        </CardContent>
        {file && (
          <CardFooter>
            <Button
              variant="outline"
              className="w-full"
              onClick={() => resetState()}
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
                    className="font-mono"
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
