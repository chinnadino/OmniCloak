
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
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import {
  Download,
  FileCheck,
  Video,
  Loader2,
  Lock,
  Package,
  File as Paperclip,
  UploadCloud,
  Unlock,
} from "lucide-react";
import {
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  useCallback,
} from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";


export default function VideoFileBundler() {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("encode");

  // --- Shared state
  const [coverVideoFile, setCoverVideoFile] = useState<File | null>(null);
  const [coverVideoPreview, setCoverVideoPreview] = useState<string | null>(null);

  // --- Encode state
  const [secretFile, setSecretFile] = useState<File | null>(null);
  const [isEncoding, setIsEncoding] = useState(false);
  const [encodingStatus, setEncodingStatus] = useState<string | null>(null);


  // --- Decode state
  const [isDecoding, setIsDecoding] = useState(false);
  const [decodingStatus, setDecodingStatus] = useState<string | null>(null);
  const decodeFileInputRef = useRef<HTMLInputElement>(null);

  const isProcessing = isEncoding || isDecoding;

  const resetEncodeState = useCallback(() => {
    setCoverVideoFile(null);
    setCoverVideoPreview(null);
    setSecretFile(null);
    setIsEncoding(false);
    setEncodingStatus(null);
  }, []);

  const resetDecodeState = useCallback(() => {
    setCoverVideoFile(null);
    setCoverVideoPreview(null);
    if (decodeFileInputRef.current) decodeFileInputRef.current.value = "";
    setIsDecoding(false);
    setDecodingStatus(null);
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

  // --- ENCODING ---
  const handleEncode = useCallback(async () => {
    if (!coverVideoFile || !secretFile) {
      toast({
        variant: "destructive",
        title: "Missing Files",
        description: "Please provide a cover video and a secret file.",
      });
      return;
    }
    
    setIsEncoding(true);
    setEncodingStatus("Appending data to video...");

    try {
        const secretFileBuffer = await secretFile.arrayBuffer();
        
        const payload = {
            videoFile: coverVideoFile,
            secretFileBuffer,
            secretFileName: secretFile.name,
            secretFileType: secretFile.type,
        };

        const worker = new Worker('/video-bundler-encode-worker.js');
        worker.onmessage = (e) => {
            const { encodedBlob } = e.data;
            const extension = coverVideoFile.name.split('.').pop();
            handleDownload(encodedBlob, `bundle-${coverVideoFile.name.replace(`.${extension}`, '')}.mp4`);
            toast({
                title: "Encoding Successful!",
                description: "Your bundled video is downloading.",
            });
            setIsEncoding(false);
            setEncodingStatus(null);
            resetEncodeState();
            worker.terminate();
        };

        worker.onerror = (err) => {
            toast({
                variant: "destructive",
                title: "Encoding Error",
                description: err.message || "An unknown error occurred during encoding.",
            });
            setIsEncoding(false);
            setEncodingStatus(null);
            worker.terminate();
        };

        worker.postMessage(payload, [secretFileBuffer]);
    } catch (err: any) {
        toast({
            variant: "destructive",
            title: "Encoding Error",
            description: err.message || "Could not process files.",
        });
        setIsEncoding(false);
        setEncodingStatus(null);
    }
  }, [coverVideoFile, secretFile, toast, handleDownload, resetEncodeState]);


  // --- DECODING ---
  const handleDecode = useCallback(async () => {
    if (!coverVideoFile) return;

    setIsDecoding(true);
    setDecodingStatus("Searching for hidden file...");

    try {
        const worker = new Worker('/video-bundler-decode-worker.js');
        worker.onmessage = (e) => {
            const { secretFileBuffer, secretFileName, secretFileType } = e.data;
            const blob = new Blob([secretFileBuffer], { type: secretFileType });
            handleDownload(blob, secretFileName);
            toast({
                title: "Decoding Successful",
                description: "The hidden file is downloading.",
            });
            setIsDecoding(false);
            setDecodingStatus(null);
            resetDecodeState();
            worker.terminate();
        }
        worker.onerror = (err) => {
             toast({
                variant: "destructive",
                title: "Decoding Failed",
                description: err.message || "An unknown error occurred.",
            });
            setIsDecoding(false);
            setDecodingStatus(null);
            worker.terminate();
        }

        worker.postMessage({ videoFile: coverVideoFile });
    } catch(err: any) {
         toast({
            variant: "destructive",
            title: "Decoding Error",
            description: err.message || "Could not process video file.",
        });
        setIsDecoding(false);
        setDecodingStatus(null);
    }
  }, [coverVideoFile, toast, handleDownload, resetDecodeState]);


  const FileUploader = ({
    title,
    description,
    file,
    onFileSelect,
    accept,
    icon,
  }: {
    title: string;
    description: string;
    file: File | null;
    onFileSelect: (file: File | null) => void;
    accept: string;
    icon: React.ReactNode;
  }) => {
    const [isDragging, setIsDragging] = useState(false);
    const inputRef = useRef<HTMLInputElement>(null);

    const handleDrop = (e: DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragging(false);
      if (e.dataTransfer.files && e.dataTransfer.files[0]) {
        onFileSelect(e.dataTransfer.files[0]);
      }
    };

    return (
      <Card
        className={cn(
          "relative border-2 border-dashed rounded-lg p-6 text-center transition-colors duration-300 flex items-center justify-center h-48",
          isDragging ? "border-primary bg-primary/10" : "border-border",
          isProcessing && "cursor-not-allowed opacity-50"
        )}
        onDragEnter={() => setIsDragging(true)}
        onDragLeave={() => setIsDragging(false)}
        onDragOver={(e) => e.preventDefault()}
        onDrop={isProcessing ? undefined : handleDrop}
      >
        <div className="flex flex-col items-center justify-center space-y-2">
          {file ? (
            <>
              <FileCheck className="w-12 h-12 text-primary" />
              <p className="font-semibold break-all text-sm">{file.name}</p>
              <p className="text-xs text-muted-foreground">
                {(file.size / 1024 / 1024).toFixed(2)} MB
              </p>
            </>
          ) : (
            <>
              {icon}
              <p className="font-semibold">{title}</p>
              <p className="text-muted-foreground text-sm">{description}</p>
            </>
          )}
        </div>
        <Input
          ref={inputRef}
          type="file"
          accept={accept}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
          onChange={(e: ChangeEvent<HTMLInputElement>) =>
            onFileSelect(e.target.files?.[0] ?? null)
          }
          disabled={isProcessing}
        />
      </Card>
    );
  };

  const CoverVideoUploader = ({
    file,
    preview,
    onFileSelect,
  }: {
    file: File | null;
    preview: string | null;
    onFileSelect: (file: File | null) => void;
  }) => {
    const [isDragging, setIsDragging] = useState(false);
    const inputRef = useRef<HTMLInputElement>(null);
    const handleDrop = (e: DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragging(false);
      if (e.dataTransfer.files && e.dataTransfer.files[0]) {
        onFileSelect(e.dataTransfer.files[0]);
      }
    };

    return (
      <div
        className={cn(
          "relative border-2 border-dashed rounded-lg p-6 text-center transition-colors duration-300 aspect-video flex items-center justify-center",
          isDragging ? "border-primary bg-primary/10" : "border-border",
          isProcessing && "cursor-not-allowed opacity-50"
        )}
        onDragEnter={() => setIsDragging(true)}
        onDragLeave={() => setIsDragging(false)}
        onDragOver={(e) => e.preventDefault()}
        onDrop={isProcessing ? undefined : handleDrop}
      >
        {preview ? (
          <video
            src={preview}
            controls
            className="rounded-lg object-contain animate-fade-in w-full h-full"
          />
        ) : (
          <div className="flex flex-col items-center justify-center space-y-4">
            <UploadCloud className="w-16 h-16 text-muted-foreground" />
            <p className="text-muted-foreground px-4">
              Drag & drop cover video here
            </p>
          </div>
        )}
        <Input
          ref={inputRef}
          type="file"
          accept="video/mp4"
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
          onChange={(e: ChangeEvent<HTMLInputElement>) =>
            onFileSelect(e.target.files?.[0] ?? null)
          }
          disabled={isProcessing}
        />
      </div>
    );
  };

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
            <div className="lg:col-span-2 space-y-4">
              <FileUploader
                title="Cover Video"
                description="The video that will hide your file."
                file={coverVideoFile}
                onFileSelect={(f) => {
                  if (f) {
                    if (f.type !== 'video/mp4') {
                        toast({ variant: 'destructive', title: 'Unsupported Format', description: 'Please use MP4 videos only.'});
                        return;
                    }
                    setCoverVideoFile(f);
                    setCoverVideoPreview(URL.createObjectURL(f));
                  } else {
                    setCoverVideoFile(null);
                    setCoverVideoPreview(null);
                  }
                }}
                accept="video/mp4"
                icon={<Video className="w-10 h-10 text-muted-foreground" />}
              />
              <FileUploader
                title="Secret File"
                description="The file you want to hide."
                file={secretFile}
                onFileSelect={setSecretFile}
                accept="*"
                icon={<Paperclip className="w-10 h-10 text-muted-foreground" />}
              />
            </div>
            <div className="lg:col-span-3">
              <Card>
                <CardHeader>
                  <CardTitle>Bundle Files in Video</CardTitle>
                  <CardDescription>
                    The secret file will be appended to the cover video. The output is a new MP4 video.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="relative aspect-video border rounded-lg flex items-center justify-center bg-muted/20">
                    {coverVideoPreview ? (
                      <video
                        src={coverVideoPreview}
                        muted
                        loop
                        playsInline
                        className="object-contain rounded-lg w-full h-full"
                      />
                    ) : (
                      <Video className="w-24 h-24 text-muted-foreground/50" />
                    )}
                    {secretFile && (
                      <div className="absolute bottom-4 right-4 bg-background/80 backdrop-blur-sm p-3 rounded-lg border shadow-lg flex items-center gap-3 animate-fade-in">
                        <Package className="w-8 h-8 text-primary" />
                        <div>
                          <p className="font-bold text-sm">Ready to Hide</p>
                          <p className="text-xs text-muted-foreground break-all">
                            {secretFile.name}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                </CardContent>
                <CardFooter className="flex-col gap-2">
                   {isProcessing && (
                      <div className="w-full text-center mb-2 animate-fade-in">
                          <Loader2 className="mr-2 h-4 w-4 animate-spin inline-block" />
                          <p className="text-sm text-muted-foreground inline-block">{encodingStatus}</p>
                      </div>
                    )}
                  <Button
                    onClick={handleEncode}
                    disabled={!coverVideoFile || !secretFile || isProcessing}
                    className="w-full"
                  >
                    {isProcessing ? (
                      <span>Encoding...</span>
                    ) : (
                      <Download className="mr-2 h-4 w-4" />
                    )}
                    Encode & Download Video
                  </Button>
                </CardFooter>
              </Card>
            </div>
          </div>
        </TabsContent>
        <TabsContent value="decode">
          <Card>
            <CardHeader>
              <CardTitle>Extract Bundled File from Video</CardTitle>
              <CardDescription>
                Upload a video that was created with this tool to extract the hidden file.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <CoverVideoUploader
                file={coverVideoFile}
                preview={coverVideoPreview}
                onFileSelect={(f) => {
                  if (f) {
                    if (f.type !== 'video/mp4') {
                        toast({ variant: 'destructive', title: 'Unsupported Format', description: 'Please use MP4 videos only.'});
                        return;
                    }
                    setCoverVideoFile(f);
                    setCoverVideoPreview(URL.createObjectURL(f));
                  } else {
                    setCoverVideoFile(null);
                    setCoverVideoPreview(null);
                  }
                }}
              />
            </CardContent>
            <CardFooter className="flex-col gap-2">
                 {isProcessing && (
                    <div className="w-full text-center mb-2 animate-fade-in">
                        <Loader2 className="mr-2 h-4 w-4 animate-spin inline-block" />
                        <p className="text-sm text-muted-foreground inline-block">{decodingStatus}</p>
                    </div>
                 )}
              <Button
                onClick={handleDecode}
                disabled={!coverVideoFile || isProcessing}
                className="w-full"
              >
                {isProcessing ? (
                  <span>Decoding...</span>
                ) : (
                  <Unlock className="mr-2 h-4 w-4" />
                )}
                Decode & Download File
              </Button>
            </CardFooter>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
