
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
  Lock,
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

export default function MultimodalCloak() {
  const { toast } = useToast();

  const [imageFile, setImageFile] = useState<File | null>(null);
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);

  const [message, setMessage] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [isEncoding, setIsEncoding] = useState(false);
  const [encodingProgress, setEncodingProgress] = useState(0);

  const {
    postMessage: postImageEncode,
    result: imageEncodeResult,
    error: imageEncodeError,
    reset: resetImageEncoder,
  } = useEncodeWorker();
  const {
    postMessage: postAudioEncode,
    result: audioEncodeResult,
    error: audioEncodeError,
    reset: resetAudioEncoder,
  } = useEncodeWorker();
  const {
    postMessage: postVideoEncode,
    result: videoEncodeResult,
    error: videoEncodeError,
    reset: resetVideoEncoder,
  } = useEncodeWorker();

  const allFilesSet = imageFile && audioFile && videoFile;

  useEffect(() => {
    if (imageEncodeError || audioEncodeError || videoEncodeError) {
      toast({
        variant: "destructive",
        title: "Encoding Error",
        description:
          imageEncodeError?.message ||
          audioEncodeError?.message ||
          videoEncodeError?.message ||
          "An unknown error occurred during encoding.",
      });
      setIsEncoding(false);
      setEncodingProgress(0);
    }
  }, [imageEncodeError, audioEncodeError, videoEncodeError, toast]);

  useEffect(() => {
    if (imageEncodeResult && audioEncodeResult && videoEncodeResult) {
      const zip = new JSZip();
      zip.file(`cloaked_${imageFile?.name}`, imageEncodeResult.encodedBlob);
      zip.file(`cloaked_${audioFile?.name}`, audioEncodeResult.encodedBlob);
      zip.file(`cloaked_${videoFile?.name}`, videoEncodeResult.encodedBlob);

      zip
        .generateAsync({ type: "blob" })
        .then((content) => {
          handleDownload(content, "multimodal-cloaked-files.zip");
          toast({
            title: "Multimodal Cloaking Successful!",
            description: "Your ZIP file is downloading.",
          });
        })
        .catch((err) => {
          toast({
            variant: "destructive",
            title: "ZIP Creation Failed",
            description: err.message,
          });
        })
        .finally(() => {
          setIsEncoding(false);
          setEncodingProgress(0);
          resetAll();
        });
    }
  }, [
    imageEncodeResult,
    audioEncodeResult,
    videoEncodeResult,
    imageFile,
    audioFile,
    videoFile,
    toast,
  ]);

  const resetAll = () => {
    setImageFile(null);
    setAudioFile(null);
    setVideoFile(null);
    setImagePreview(null);
    setMessage("");
    setPassword("");
    resetImageEncoder();
    resetAudioEncoder();
    resetVideoEncoder();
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
        description:
          "Please provide an image, audio file, video file, and a secret message.",
      });
      return;
    }

    setIsEncoding(true);
    setEncodingProgress(0);
    
    // 1. Split message
    const len = message.length;
    const part1 = message.slice(0, Math.ceil(len / 3));
    const part2 = message.slice(Math.ceil(len / 3), Math.ceil((2 * len) / 3));
    const part3 = message.slice(Math.ceil((2 * len) / 3));

    try {
        // Step 2: Read both files into buffers first, ensuring they are ready.
        const [audioBuffer, videoBuffer] = await Promise.all([
            audioFile.arrayBuffer(),
            videoFile.arrayBuffer()
        ]);

        // Step 3: Now that buffers are loaded, post messages to workers.
        postImageEncode({
            imageDataUrl: imagePreview,
            message: part1,
            password,
        });

        postAudioEncode({
            fileBuffer: audioBuffer,
            message: part2,
            password,
        }, [audioBuffer]);
        
        postVideoEncode({
            fileBuffer: videoBuffer,
            message: part3,
            password,
        }, [videoBuffer]);

    } catch (err: any) {
        toast({
            variant: "destructive",
            title: "Error Reading Files",
            description: err.message || "Could not read one of the files for processing."
        });
        setIsEncoding(false);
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
          isEncoding && "cursor-not-allowed opacity-50"
        )}
        onDragEnter={() => setIsDragging(true)}
        onDragLeave={() => setIsDragging(false)}
        onDragOver={(e) => e.preventDefault()}
        onDrop={isEncoding ? undefined : onDrop}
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
          disabled={isEncoding}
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
                disabled={isEncoding}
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
                  disabled={isEncoding}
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
             {isEncoding && (
               <div className="w-full text-center">
                  <Loader2 className="mr-2 h-6 w-6 animate-spin inline-block" />
                  <p className="text-muted-foreground">Cloaking files, please wait...</p>
               </div>
            )}
            <Button
              onClick={handleCloak}
              disabled={!allFilesSet || !message || isEncoding}
              className="w-full"
            >
              {isEncoding ? (
                <span>Encoding...</span>
              ) : (
                <Download className="mr-2 h-4 w-4" />
              )}
              Cloak & Download ZIP
            </Button>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}
