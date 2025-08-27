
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
  UploadCloud,
  Lock,
  Unlock,
  FileQuestion,
  FileArchive,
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";
import { Alert, AlertDescription, AlertTitle } from "./ui/alert";


// This function wraps the Web Worker logic in a Promise, making it awaitable.
const runWorker = (workerPath: string, payload: any, transfer?: Transferable[]): Promise<any> => {
    return new Promise((resolve, reject) => {
        const worker = new Worker(workerPath);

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
  const [activeTab, setActiveTab] = useState("encode");

  // --- Encode State ---
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [encodePassword, setEncodePassword] = useState("");
  const [showEncodePassword, setShowEncodePassword] = useState(false);
  const [encodeStatus, setEncodeStatus] = useState<string | null>(null);
  
  // --- Decode State ---
  const [zipFile, setZipFile] = useState<File | null>(null);
  const [decodePassword, setDecodePassword] = useState("");
  const [showDecodePassword, setShowDecodePassword] = useState(false);
  const [isDecoding, setIsDecoding] = useState(false);
  const [decodedMessage, setDecodedMessage] = useState<string | null>(null);
  
  const isEncoding = encodeStatus !== null;
  const isProcessing = isEncoding || isDecoding;
  const allFilesSet = imageFile && audioFile && videoFile;

  const resetAllEncode = () => {
    setImageFile(null);
    setAudioFile(null);
    setVideoFile(null);
    setImagePreview(null);
    setMessage("");
    setEncodePassword("");
    setEncodeStatus(null);
  };
  
  const resetAllDecode = () => {
    setZipFile(null);
    setDecodePassword("");
    setIsDecoding(false);
    setDecodedMessage(null);
  }

  const handleFileSelect = (
    selectedFile: File | null,
    fileType: "image" | "audio" | "video"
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

    setEncodeStatus("Starting...");
    try {
      // Split the message
      const len = message.length;
      const part1 = message.slice(0, Math.ceil(len / 3));
      const part2 = message.slice(Math.ceil(len / 3), Math.ceil((2 * len) / 3));
      const part3 = message.slice(Math.ceil((2 * len) / 3));

      setEncodeStatus("Reading files...");
      const [audioBuffer, videoBuffer] = await Promise.all([
        audioFile.arrayBuffer(),
        videoFile.arrayBuffer(),
      ]);
      
      const img = document.createElement('img');
      img.src = imagePreview;
      await new Promise(resolve => img.onload = resolve);
      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d');
      ctx!.drawImage(img, 0, 0);
      const imageData = ctx!.getImageData(0, 0, img.width, img.height);


      setEncodeStatus("Step 1/4: Cloaking image file...");
      const { encodedImageData } = await runWorker('/image-encode-worker.js', {
          imageData: imageData,
          message: part1,
          password: encodePassword,
      }, [imageData.data.buffer]);

      const imageCanvas = document.createElement('canvas');
      imageCanvas.width = encodedImageData.width;
      imageCanvas.height = encodedImageData.height;
      imageCanvas.getContext('2d')!.putImageData(encodedImageData, 0, 0);
      const imageBlob = await new Promise<Blob | null>(resolve => imageCanvas.toBlob(resolve, 'image/png'));


      setEncodeStatus("Step 2/4: Cloaking audio file...");
      const { encodedBlob: audioBlob } = await runWorker('/audio-encode-worker.js', {
          fileBuffer: audioBuffer,
          message: part2,
          password: encodePassword,
      }, [audioBuffer]);

      setEncodeStatus("Step 3/4: Cloaking video file...");
      const { encodedBlob: videoBlob } = await runWorker('/video-encode-worker.js', {
          fileBuffer: videoBuffer,
          message: part3,
          password: encodePassword,
      }, [videoBuffer]);
      
      setEncodeStatus("Step 4/4: Creating ZIP archive...");
      const zip = new JSZip();
      const safeImageName = imageFile.name.replace(/[^a-zA-Z0-9._-]/g, '_');
      const safeAudioName = audioFile.name.replace(/[^a-zA-Z0-9._-]/g, '_');
      const safeVideoName = videoFile.name.replace(/[^a-zA-Z0-9._-]/g, '_');
      
      zip.file(`cloaked_1_${safeImageName}.png`, imageBlob!);
      zip.file(`cloaked_2_${safeAudioName}`, audioBlob);
      zip.file(`cloaked_3_${safeVideoName}`, videoBlob);

      const zipContent = await zip.generateAsync({ type: "blob" });
      handleDownload(zipContent, "multimodal-cloaked-files.zip");
      
      toast({
          title: "Multimodal Cloaking Successful!",
          description: "Your ZIP file is downloading.",
      });

      resetAllEncode();

    } catch (err: any) {
        setEncodeStatus(null);
        toast({
            variant: 'destructive',
            title: 'Processing Error',
            description: 'An unexpected error occurred during file processing. Please try again.'
        });
    }
  };
  
  const handleUncloak = async () => {
    if (!zipFile) {
      toast({
        variant: "destructive",
        title: "Missing File",
        description: "Please upload a ZIP file to decode.",
      });
      return;
    }

    setIsDecoding(true);
    setDecodedMessage(null);

    try {
      const zip = await JSZip.loadAsync(zipFile);
      const files = Object.values(zip.files);

      const imageFileInZip = files.find((f) => f.name.startsWith("cloaked_1_"));
      const audioFileInZip = files.find((f) => f.name.startsWith("cloaked_2_"));
      const videoFileInZip = files.find((f) => f.name.startsWith("cloaked_3_"));

      if (!imageFileInZip || !audioFileInZip || !videoFileInZip) {
        throw new Error(
          "ZIP file is missing one or more required cloaked files (image, audio, video)."
        );
      }

      const [imageResult, audioResult, videoResult] = await Promise.all([
        // Decode Image
        (async () => {
          const imageBlob = await imageFileInZip.async("blob");
          const imageBitmap = await createImageBitmap(imageBlob);
          const canvas = document.createElement("canvas");
          canvas.width = imageBitmap.width;
          canvas.height = imageBitmap.height;
          const ctx = canvas.getContext("2d");
          ctx!.drawImage(imageBitmap, 0, 0);
          const imageData = ctx!.getImageData(0,0,imageBitmap.width,imageBitmap.height);
          return runWorker("/image-decode-worker.js", { imageData, password: decodePassword }, [imageData.data.buffer]);
        })(),
        // Decode Audio
        (async () => {
          const audioBuffer = await audioFileInZip.async("arraybuffer");
          return runWorker("/audio-decode-worker.js", { fileBuffer: audioBuffer, password: decodePassword }, [audioBuffer]);
        })(),
        // Decode Video
        (async () => {
          const videoBuffer = await videoFileInZip.async("arraybuffer");
          return runWorker("/video-decode-worker.js", { fileBuffer: videoBuffer, password: decodePassword }, [videoBuffer]);
        })(),
      ]);

      const { message: msg1 } = imageResult;
      const { message: msg2 } = audioResult;
      const { message: msg3 } = videoResult;
      
      const finalMessage = `${msg1 || ''}${msg2 || ''}${msg3 || ''}`;

      if (finalMessage) {
        setDecodedMessage(finalMessage);
        toast({
          title: "Decoding Successful!",
          description: "The secret message has been extracted.",
        });
      } else {
        throw new Error("Failed to decode one or more parts of the message.");
      }

    } catch (err: any) {
      let description = "An unexpected error occurred during decoding. Please check the ZIP file and password.";
      const errorMessage = err.message || "";
      if (
        errorMessage.includes("decryption failed") ||
        errorMessage.includes("Incorrect password")
      ) {
        description = "Decoding failed. The password may be incorrect.";
      } else if (errorMessage.includes("missing one or more")) {
        description =
          "The ZIP file is missing one or more required cloaked files and cannot be decoded.";
      } else if (errorMessage.includes("No secret message found")) {
        description = "No secret message could be found in one of the files."
      }
      toast({
        variant: "destructive",
        title: "Decoding Error",
        description,
      });
    } finally {
      setIsDecoding(false);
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
    setEncodeStatus(null);
  };

  const FileUploader = ({
    file,
    fileType,
    icon,
    promptText,
    accept,
  }: {
    file: File | null;
    fileType: "image" | "audio" | "video";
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
     <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="encode" disabled={isProcessing}>
                <Lock className="mr-2 h-4 w-4"/> Encode
            </TabsTrigger>
            <TabsTrigger value="decode" disabled={isProcessing}>
                <Unlock className="mr-2 h-4 w-4" /> Decode
            </TabsTrigger>
        </TabsList>
        <TabsContent value="encode">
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
                          type={showEncodePassword ? "text" : "password"}
                          placeholder="Enter a password for all files..."
                          className="pl-10 pr-10"
                          value={encodePassword}
                          onChange={(e) => setEncodePassword(e.target.value)}
                          disabled={isProcessing}
                        />
                        <button
                          type="button"
                          suppressHydrationWarning
                          className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground"
                          onClick={() => setShowEncodePassword(!showEncodePassword)}
                        >
                          {showEncodePassword ? <EyeOff /> : <Eye />}
                        </button>
                      </div>
                    </div>
                  </CardContent>
                  <CardFooter className="flex-col gap-4">
                    {isEncoding && (
                      <div className="w-full text-center mb-2 animate-fade-in">
                          <Loader2 className="mr-2 h-4 w-4 animate-spin inline-block" />
                          <p className="text-sm text-muted-foreground inline-block">{encodeStatus}</p>
                      </div>
                    )}
                    <Button
                      onClick={handleCloak}
                      disabled={!allFilesSet || !message || isProcessing}
                      className="w-full"
                    >
                      {isEncoding ? (
                        <span>Encoding...</span>
                      ) : (
                        <Download className="mr-2 h-4 w-4" />
                      )}
                      Cloak & Download ZIP
                    </Button>
                    <Button
                      variant="outline"
                      className="w-full"
                      onClick={resetAllEncode}
                      disabled={isProcessing}
                    >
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
                    <CardTitle>Decode: Extract the Message</CardTitle>
                    <CardDescription>
                        Upload the `.zip` file you received to extract the secret message from it.
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div
                        className={cn(
                        "relative border-2 border-dashed rounded-lg p-6 text-center transition-colors duration-300 flex items-center justify-center h-48",
                        isProcessing && "cursor-not-allowed opacity-50"
                        )}
                    >
                        {zipFile ? (
                            <div className="flex flex-col items-center justify-center space-y-2 animate-fade-in">
                                <FileArchive className="w-12 h-12 text-primary" />
                                <p className="font-semibold text-sm break-all">{zipFile.name}</p>
                            </div>
                        ) : (
                           <div className="flex flex-col items-center justify-center space-y-2">
                             <UploadCloud className="w-12 h-12 text-muted-foreground" />
                             <p className="text-muted-foreground">Drop your .zip file here</p>
                           </div>
                        )}
                        <Input
                            type="file"
                            accept=".zip"
                            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                            onChange={(e) => setZipFile(e.target.files?.[0] ?? null)}
                            disabled={isProcessing}
                        />
                    </div>
                     <div className="space-y-2">
                        <Label htmlFor="decode-password">Decryption Password</Label>
                        <div className="relative">
                            <Key className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                            <Input
                            id="decode-password"
                            type={showDecodePassword ? "text" : "password"}
                            placeholder="Enter the password used for cloaking..."
                            className="pl-10 pr-10"
                            value={decodePassword}
                            onChange={(e) => setDecodePassword(e.target.value)}
                            disabled={isProcessing || !zipFile}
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
                     {decodedMessage ? (
                        <div className="space-y-2 animate-fade-in">
                            <Label>Extracted Secret Message</Label>
                            <Textarea
                                value={decodedMessage}
                                readOnly
                                rows={4}
                                className="font-code bg-muted/50"
                            />
                        </div>
                    ) : !isDecoding && (
                        <Alert variant="default" className="bg-muted/50">
                            <FileQuestion className="h-4 w-4" />
                            <AlertTitle>Ready to Decode</AlertTitle>
                            <AlertDescription>
                             Upload a `.zip` file and enter the password. The result will appear here.
                            </AlertDescription>
                        </Alert>
                    )}
                </CardContent>
                 <CardFooter className="flex-col gap-4">
                    {isDecoding && (
                        <div className="w-full flex items-center justify-center mb-2 animate-fade-in">
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            <p className="text-sm text-muted-foreground">Decoding files...</p>
                        </div>
                    )}
                    <Button onClick={handleUncloak} disabled={isProcessing || !zipFile} className="w-full">
                       <Unlock className="mr-2 h-4 w-4"/>
                       Decode ZIP File
                    </Button>
                     <Button variant="outline" className="w-full" onClick={resetAllDecode} disabled={isProcessing}>
                      Reset
                    </Button>
                 </CardFooter>
            </Card>
        </TabsContent>
    </Tabs>
  );
}

