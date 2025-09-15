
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
  ImageIcon,
  Loader2,
  Lock,
  Package,
  File as Paperclip,
  UploadCloud,
  Unlock,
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";

export default function SteganographicBundler() {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("encode");

  // --- Shared state
  const [coverImageFile, setCoverImageFile] = useState<File | null>(null);
  const [coverImagePreview, setCoverImagePreview] = useState<string | null>(
    null
  );

  // --- Encode state
  const [secretFile, setSecretFile] = useState<File | null>(null);
  const [isEncoding, setIsEncoding] = useState(false);

  // --- Decode state
  const [isDecoding, setIsDecoding] = useState(false);
  const decodeFileInputRef = useRef<HTMLInputElement>(null);

  const isProcessing = isEncoding || isDecoding;

  const resetEncodeState = useCallback(() => {
    setCoverImageFile(null);
    setCoverImagePreview(null);
    setSecretFile(null);
    setIsEncoding(false);
  }, []);

  const resetDecodeState = useCallback(() => {
    setCoverImageFile(null);
    setCoverImagePreview(null);
    if (decodeFileInputRef.current) decodeFileInputRef.current.value = "";
    setIsDecoding(false);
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

  const getCoverImageData = (file: File): Promise<ImageData> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const dataUrl = e.target?.result as string;
        const img = document.createElement("img");
        img.onload = () => {
          const canvas = document.createElement("canvas");
          canvas.width = img.width;
          canvas.height = img.height;
          const ctx = canvas.getContext("2d");
          if (!ctx) return reject(new Error("Could not get canvas context"));
          ctx.drawImage(img, 0, 0);
          resolve(ctx.getImageData(0, 0, canvas.width, canvas.height));
        };
        img.onerror = () => reject(new Error("Could not load image"));
        img.src = dataUrl;
      };
      reader.onerror = () => reject(new Error("Could not read file"));
      reader.readAsDataURL(file);
    });
  };

  // --- ENCODING ---
  const handleEncode = useCallback(async () => {
    if (!coverImageFile || !secretFile) {
      toast({
        variant: "destructive",
        title: "Missing Files",
        description: "Please provide a cover image and a secret file.",
      });
      return;
    }
    
    setIsEncoding(true);

    try {
      const [imageData, secretFileBuffer] = await Promise.all([
        getCoverImageData(coverImageFile),
        secretFile.arrayBuffer(),
      ]);

      const worker = new Worker('/bundler-encode-worker.js');
      worker.onmessage = (e) => {
          const { encodedImageData } = e.data;
          if (encodedImageData) {
              const canvas = document.createElement("canvas");
              canvas.width = encodedImageData.width;
              canvas.height = encodedImageData.height;
              canvas.getContext("2d")!.putImageData(encodedImageData, 0, 0);
              canvas.toBlob((blob) => {
                  if (blob) {
                    handleDownload(blob, `bundle-${coverImageFile.name}.png`);
                    toast({
                        title: "Encoding Successful!",
                        description: "Your bundled image is downloading.",
                    });
                  } else {
                     toast({
                        variant: "destructive",
                        title: "Encoding Error",
                        description: "Failed to create image blob for download.",
                    });
                  }
                   resetEncodeState();
              }, 'image/png');
          } else {
             toast({
                variant: "destructive",
                title: "Encoding Error",
                description: "Worker failed to return a valid image file.",
              });
          }
          setIsEncoding(false);
          worker.terminate();
      };
      worker.onerror = (err) => {
          toast({
            variant: "destructive",
            title: "Encoding Error",
            description: err.message || "An unknown error occurred during encoding.",
          });
          setIsEncoding(false);
          worker.terminate();
      }
      
      const payload = {
        imageData,
        secretFileBuffer,
        secretFileName: secretFile.name,
        secretFileType: secretFile.type,
      };

      worker.postMessage(payload, [imageData.data.buffer, secretFileBuffer]);
    } catch (err: any) {
      toast({
        variant: "destructive",
        title: "Encoding Error",
        description: err.message || "Could not process files.",
      });
      setIsEncoding(false);
    }
  }, [coverImageFile, secretFile, toast, handleDownload, resetEncodeState]);

  // --- DECODING ---
  const handleDecode = useCallback(async () => {
    if (!coverImageFile) return;
    setIsDecoding(true);
    try {
      const imageData = await getCoverImageData(coverImageFile);
      const worker = new Worker('/bundler-decode-worker.js');

      worker.onmessage = (e) => {
          const { secretFileBuffer, secretFileName, secretFileType } = e.data;
          const blob = new Blob([secretFileBuffer], { type: secretFileType });
          handleDownload(blob, secretFileName);
          toast({
            title: "Decoding Successful",
            description: "The hidden file is downloading.",
          });
          setIsDecoding(false);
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
          worker.terminate();
      }

      worker.postMessage({ imageData }, [imageData.data.buffer]);
    } catch (err: any) {
      toast({
        variant: "destructive",
        title: "Decoding Error",
        description: err.message || "Could not process image.",
      });
      setIsDecoding(false);
    }
  }, [coverImageFile, toast, handleDownload, resetDecodeState]);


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

  const CoverImageUploader = ({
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
          "relative border-2 border-dashed rounded-lg p-6 text-center transition-colors duration-300 aspect-square flex items-center justify-center",
          isDragging ? "border-primary bg-primary/10" : "border-border",
          isProcessing && "cursor-not-allowed opacity-50"
        )}
        onDragEnter={() => setIsDragging(true)}
        onDragLeave={() => setIsDragging(false)}
        onDragOver={(e) => e.preventDefault()}
        onDrop={isProcessing ? undefined : handleDrop}
      >
        {preview ? (
          <Image
            src={preview}
            alt="Cover image preview"
            fill
            className="rounded-lg object-contain animate-fade-in"
          />
        ) : (
          <div className="flex flex-col items-center justify-center space-y-4">
            <UploadCloud className="w-16 h-16 text-muted-foreground" />
            <p className="text-muted-foreground px-4">
              Drag & drop cover image here
            </p>
          </div>
        )}
        <Input
          ref={inputRef}
          type="file"
          accept="image/*"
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
                title="Cover Image"
                description="The image that will hide your file."
                file={coverImageFile}
                onFileSelect={(f) => {
                  setCoverImageFile(f);
                  if (f) {
                    const reader = new FileReader();
                    reader.onload = (e) =>
                      setCoverImagePreview(e.target?.result as string);
                    reader.readAsDataURL(f);
                  } else {
                    setCoverImagePreview(null);
                  }
                }}
                accept="image/*"
                icon={<ImageIcon className="w-10 h-10 text-muted-foreground" />}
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
                  <CardTitle>Bundle Files</CardTitle>
                  <CardDescription>
                    The secret file will be hidden inside the cover image. The
                    output is a new PNG image.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="relative aspect-square border rounded-lg flex items-center justify-center bg-muted/20">
                    {coverImagePreview ? (
                      <Image
                        src={coverImagePreview}
                        alt="Cover preview"
                        fill
                        className="object-contain rounded-lg p-2"
                      />
                    ) : (
                      <ImageIcon className="w-24 h-24 text-muted-foreground/50" />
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
                <CardFooter>
                  <Button
                    onClick={handleEncode}
                    disabled={!coverImageFile || !secretFile || isProcessing}
                    className="w-full"
                  >
                    {isProcessing ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <Download className="mr-2 h-4 w-4" />
                    )}
                    Encode & Download Image
                  </Button>
                </CardFooter>
              </Card>
            </div>
          </div>
        </TabsContent>
        <TabsContent value="decode">
          <Card>
            <CardHeader>
              <CardTitle>Extract Bundled File</CardTitle>
              <CardDescription>
                Upload an image that was created with the bundler tool to
                extract the hidden file.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <CoverImageUploader
                file={coverImageFile}
                preview={coverImagePreview}
                onFileSelect={(f) => {
                  setCoverImageFile(f);
                  if (f) {
                    const reader = new FileReader();
                    reader.onload = (e) =>
                      setCoverImagePreview(e.target?.result as string);
                    reader.readAsDataURL(f);
                  } else {
                    setCoverImagePreview(null);
                  }
                }}
              />
            </CardContent>
            <CardFooter>
              <Button
                onClick={handleDecode}
                disabled={!coverImageFile || isProcessing}
                className="w-full"
              >
                {isProcessing ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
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

    
