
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
  FileCheck,
  Key,
  Loader2,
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
} from "react";
import JSZip from "jszip";
import Image from "next/image";

type FileType = "image" | "audio" | "video";
type EncodingStatus = "idle" | "encoding-image" | "encoding-audio" | "encoding-video" | "zipping" | "error";

// This function wraps the Web Worker logic in a Promise, making it awaitable.
const runEncodeWorker = (payload: any, transfer?: Transferable[]): Promise<{ encodedBlob: Blob }> => {
    return new Promise((resolve, reject) => {
        const worker = new Worker('/encode-worker.js');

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
  
  const isProcessing = status !== 'idle' && status !== 'error';
  const allFilesSet = imageFile && audioFile && videoFile;

  const resetAll = () => {
    setImageFile(null);
    setAudioFile(null);
    setVideoFile(null);
    setImagePreview(null);
    setMessage("");
    setPassword("");
    setStatus("idle");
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

    try {
      // Split the message
      const len = message.length;
      const part1 = message.slice(0, Math.ceil(len / 3));
      const part2 = message.slice(Math.ceil(len / 3), Math.ceil((2 * len) / 3));
      const part3 = message.slice(Math.ceil((2 * len) / 3));

      // Read file buffers first and wait for them to be ready.
      setStatus("encoding-image");
      const audioBufferPromise = audioFile.arrayBuffer();
      const videoBufferPromise = videoFile.arrayBuffer();
      
      const [audioBuffer, videoBuffer] = await Promise.all([audioBufferPromise, videoBufferPromise]);
      
      // 1. Encode Image
      const { encodedBlob: imageBlob } = await runEncodeWorker({
          imageDataUrl: imagePreview,
          message: part1,
          password,
      });

      // 2. Encode Audio
      setStatus("encoding-audio");
      const { encodedBlob: audioBlob } = await runEncodeWorker({
          fileBuffer: audioBuffer,
          message: part2,
          password,
      }, [audioBuffer]);

      // 3. Encode Video
      setStatus("encoding-video");
      const { encodedBlob: videoBlob } = await runEncodeWorker({
          fileBuffer: videoBuffer,
          message: part3,
          password,
      }, [videoBuffer]);
      
      // 4. Zip files
      setStatus("zipping");
      const zip = new JSZip();
      const safeImageName = imageFile.name.replace(/[^a-zA-Z0-9._-]/g, '_');
      const safeAudioName = audioFile.name.replace(/[^a-zA-Z0-9._-]/g, '_');
      const safeVideoName = videoFile.name.replace(/[^a-zA-Z0-9._-]/g, '_');
      
      zip.file(`cloaked_${safeImageName}.png`, imageBlob);
      zip.file(`cloaked_${safeAudioName}`, audioBlob);
      zip.file(`cloaked_${safeVideoName}`, videoBlob);

      const zipContent = await zip.generateAsync({ type: "blob" });
      handleDownload(zipContent, "multimodal-cloaked-files.zip");
      
      toast({
          title: "Multimodal Cloaking Successful!",
          description: "Your ZIP file is downloading.",
      });

      // 5. Reset state only after everything is successful
      resetAll();

    } catch (err: any) {
        setStatus('error');
        toast({
            variant: 'destructive',
            title: 'Processing Error',
            description: err.message || 'An unknown error occurred during file processing.'
        });
        // Reset status on error so the user can try again
        setStatus('idle');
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

  const getStatusMessage = () => {
    switch (status) {
      case 'encoding-image':
        return 'Step 1/4: Cloaking image file...';
      case 'encoding-audio':
        return 'Step 2/4: Cloaking audio file...';
      case 'encoding-video':
        return 'Step 3/4: Cloaking video file...';
      case 'zipping':
        return 'Step 4/4: Creating ZIP archive...';
      default:
        return 'Cloaking files, please wait...';
    }
  };

  const FileUploader = ({
    file,
    fileType,
    icon,
    promptText,
    accept,
  }: {
    file: File | null;
    fileType: FileType;
    icon: React.ReactNode;
    promptText: string;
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
             {fileType === 'image' && imagePreview ? (
                 <Image
                    src={imagePreview}
                    alt="Image preview"
                    fill
                    className="rounded-lg object-contain p-2"
                  />
             ) : (
                <FileCheck className="w-12 h-12 text-primary" />
             )}
            <p className="font-semibold text-sm break-all absolute bottom-2 bg-background/80 px-2 rounded">{file.name}</p>
          </div>
        ) : (
          <>
            {icon}
            <p className="text-muted-foreground text-sm mt-2">{promptText}</p>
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
              promptText="Drop your image here"
              accept="image/*"
            />
            <FileUploader
              file={audioFile}
              fileType="audio"
              icon={<Music className="w-10 h-10 text-muted-foreground" />}
              promptText="Drop your audio here"
              accept="audio/*"
            />
            <FileUploader
              file={videoFile}
              fileType="video"
              icon={<Film className="w-10 h-10 text-muted-foreground" />}
              promptText="Drop your video here"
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
