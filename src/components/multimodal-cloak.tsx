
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
import { useEncodeWorker } from "@/hooks/use-encode-worker";
import { cn } from "@/lib/utils";
import {
  FileCheck,
  Key,
  Loader2,
  UploadCloud,
  Eye,
  EyeOff,
  ImageIcon,
  Music,
  Film,
  Download,
} from "lucide-react";
import {
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  useEffect,
} from "react";
import JSZip from "jszip";
import Image from "next/image";

type FileType = "image" | "audio" | "video";
type EncodingStatus = "idle" | "encoding-image" | "encoding-audio" | "encoding-video" | "zipping" | "error";

export default function MultimodalCloak() {
  const { toast } = useToast();

  const [imageFile, setImageFile] = useState<File | null>(null);
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);

  const [message, setMessage] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [status, setStatus] = useState<EncodingStatus>("idle");
  const { postMessage: postEncode, result: encodeResult, error: encodeError, loading: isEncoding, reset: resetEncodeWorker } = useEncodeWorker();
  
  const isProcessing = status !== 'idle' && status !== 'error';
  const allFilesSet = imageFile && audioFile && videoFile;
  
  const encodedBlobsRef = useRef<{ image?: Blob; audio?: Blob; video?: Blob }>({});

  const resetAll = () => {
    setImageFile(null);
    setAudioFile(null);
    setVideoFile(null);
    setImagePreview(null);
    setMessage("");
    setPassword("");
    setStatus("idle");
    encodedBlobsRef.current = {};
    resetEncodeWorker();
  };

  const handleFileSelect = (
    selectedFile: File | null,
    fileType: FileType
  ) => {
    if (!selectedFile) return;

    const typeMap = {
      image: "image/",
      audio: "audio/",
      video: "video/",
    };

    if (!selectedFile.type.startsWith(typeMap[fileType])) {
      toast({
        variant: "destructive",
        title: "Invalid File Type",
        description: `Please upload a valid ${fileType} file.`,
      });
      return;
    }

    switch (fileType) {
      case "image":
        setImageFile(selectedFile);
        const reader = new FileReader();
        reader.onload = (e) => setImagePreview(e.target?.result as string);
        reader.readAsDataURL(selectedFile);
        break;
      case "audio":
        setAudioFile(selectedFile);
        break;
      case "video":
        setVideoFile(selectedFile);
        break;
    }
  };

  const handleCloak = async () => {
    if (!allFilesSet || !message || !imageFile || !audioFile || !videoFile || !imagePreview) {
      toast({
        variant: "destructive",
        title: "Missing Information",
        description: "Please provide an image, audio file, video file, and a secret message.",
      });
      return;
    }

    setStatus("encoding-image");
    
    // Split the message into three parts
    const len = message.length;
    const part1 = message.slice(0, Math.ceil(len / 3));

    // Start the encoding chain with the image
    postEncode({
      imageDataUrl: imagePreview,
      message: part1,
      password,
    });
  };

  // This single useEffect handles the sequential encoding process
  useEffect(() => {
    const processNextStep = async () => {
      if (!encodeResult) return;
  
      try {
        if (status === 'encoding-image') {
          encodedBlobsRef.current.image = encodeResult.encodedBlob;
          setStatus('encoding-audio');
          
          if (!audioFile || !message) return;
          const len = message.length;
          const part2 = message.slice(Math.ceil(len / 3), Math.ceil((2 * len) / 3));
          const audioBuffer = await audioFile.arrayBuffer();

          postEncode({ fileBuffer: audioBuffer, message: part2, password }, [audioBuffer]);

        } else if (status === 'encoding-audio') {
          encodedBlobsRef.current.audio = encodeResult.encodedBlob;
          setStatus('encoding-video');

          if (!videoFile || !message) return;
          const len = message.length;
          const part3 = message.slice(Math.ceil((2 * len) / 3));
          const videoBuffer = await videoFile.arrayBuffer();

          postEncode({ fileBuffer: videoBuffer, message: part3, password }, [videoBuffer]);

        } else if (status === 'encoding-video') {
          encodedBlobsRef.current.video = encodeResult.encodedBlob;
          setStatus('zipping');

          if (!imageFile || !audioFile || !videoFile) return;

          const zip = new JSZip();
          zip.file(`cloaked_${imageFile.name}`, encodedBlobsRef.current.image!);
          zip.file(`cloaked_${audioFile.name}`, encodedBlobsRef.current.audio!);
          zip.file(`cloaked_${videoFile.name}`, encodedBlobsRef.current.video!);

          const zipContent = await zip.generateAsync({ type: "blob" });
          handleDownload(zipContent, "multimodal-cloaked-files.zip");
          
          toast({
              title: "Multimodal Cloaking Successful!",
              description: "Your ZIP file is downloading.",
          });
          resetAll();
        }
      } catch (err: any) {
        setStatus('error');
        toast({
            variant: 'destructive',
            title: 'Processing Error',
            description: err.message || 'An error occurred during file processing.'
        });
        resetAll();
      }
    };
  
    processNextStep();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [encodeResult]);
  
  useEffect(() => {
    if (encodeError) {
      setStatus('error');
      toast({
        variant: "destructive",
        title: "Encoding Error",
        description: encodeError.message || "An unknown error occurred during encoding.",
      });
      resetAll();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [encodeError]);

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

  const getStatusMessage = () => {
    switch (status) {
      case 'encoding-image':
        return 'Step 1/3: Cloaking image file...';
      case 'encoding-audio':
        return 'Step 2/3: Cloaking audio file...';
      case 'encoding-video':
        return 'Step 3/3: Cloaking video file...';
      case 'zipping':
        return 'Finalizing: Creating ZIP archive...';
      default:
        return 'Cloaking files, please wait...';
    }
  };

  const FileUploader = ({
    file,
    fileType,
    icon,
    prompt,
    accept,
  }: {
    file: File | null;
    fileType: FileType;
    icon: React.ReactNode;
    prompt: string;
    accept: string;
  }) => {
    const [isDragging, setIsDragging] = useState(false);
    const inputRef = useRef<HTMLInputElement>(null);

    const onFileSelect = (selectedFile: File | null) => {
      handleFileSelect(selectedFile, fileType);
    };

    const onDrop = (e: DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragging(false);
      onFileSelect(e.dataTransfer.files?.[0] ?? null);
    };

    return (
      <div
        className={cn(
          "relative border-2 border-dashed rounded-lg p-4 text-center transition-colors duration-300 flex flex-col items-center justify-center h-48",
          isDragging ? "border-primary bg-primary/10" : "border-border",
          isProcessing && "cursor-not-allowed opacity-50"
        )}
        onDragEnter={() => setIsDragging(true)}
        onDragLeave={() => setIsDragging(false)}
        onDragOver={(e) => e.preventDefault()}
        onDrop={isProcessing ? undefined : onDrop}
      >
        {file ? (
          <div className="flex flex-col items-center justify-center space-y-2 animate-fade-in">
            <FileCheck className="w-12 h-12 text-primary" />
            <p className="font-semibold text-sm break-all">{file.name}</p>
          </div>
        ) : fileType === 'image' && imagePreview ? (
             <Image
                src={imagePreview}
                alt="Image preview"
                fill
                className="rounded-lg object-contain p-2"
              />
        ): (
          <>
            {icon}
            <p className="text-muted-foreground text-sm mt-2">{prompt}</p>
          </>
        )}
        <Input
          ref={inputRef}
          type="file"
          accept={accept}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
          onChange={(e) => onFileSelect(e.target.files?.[0] ?? null)}
          disabled={isProcessing}
        />
      </div>
    );
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
      <div className="lg:col-span-2 space-y-4">
        <Card>
          <CardHeader>
            <CardTitle>Source Files</CardTitle>
            <CardDescription>
              Upload an image, audio, and video file.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <FileUploader
              file={imageFile}
              fileType="image"
              icon={<ImageIcon className="w-10 h-10 text-muted-foreground" />}
              prompt="Drop your image here"
              accept="image/*"
            />
            <FileUploader
              file={audioFile}
              fileType="audio"
              icon={<Music className="w-10 h-10 text-muted-foreground" />}
              prompt="Drop your audio here"
              accept="audio/*"
            />
            <FileUploader
              file={videoFile}
              fileType="video"
              icon={<Film className="w-10 h-10 text-muted-foreground" />}
              prompt="Drop your video here"
              accept="video/*"
            />
          </CardContent>
        </Card>
      </div>

      <div className="lg:col-span-3">
        <Card>
          <CardHeader>
            <CardTitle>Cloak: Hide a Message</CardTitle>
            <CardDescription>
              Your message will be split and hidden across all three files.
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
                disabled={isProcessing}
                rows={6}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Encryption Password (Optional)</Label>
              <div className="relative">
                <Key className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter a password for all files..."
                  className="pl-10 pr-10"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={isProcessing}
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
          <CardFooter className="flex-col gap-4">
             {isProcessing && (
               <div className="w-full text-center mb-2 animate-fade-in">
                  <Loader2 className="mr-2 h-4 w-4 animate-spin inline-block" />
                  <p className="text-sm text-muted-foreground inline-block">{getStatusMessage()}</p>
               </div>
            )}
            <Button
              onClick={handleCloak}
              disabled={!allFilesSet || !message || isProcessing}
              className="w-full"
            >
              {isProcessing ? (
                <span>Encoding...</span>
              ) : (
                <Download className="mr-2 h-4 w-4" />
              )}
              Cloak & Download ZIP
            </Button>
            <Button
              variant="outline"
              className="w-full"
              onClick={resetAll}
              disabled={isProcessing}
            >
              Reset
            </Button>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}

    