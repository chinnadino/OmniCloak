
"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { useCryptorEncodeWorker } from "@/hooks/use-cryptor-encode-worker";
import { useCryptorDecodeWorker } from "@/hooks/use-cryptor-decode-worker";
import { cn } from "@/lib/utils";
import { Download, File as FileIcon, Key, Loader2, Lock, UploadCloud, Eye, EyeOff, FileCheck, Unlock } from "lucide-react";
import { useRef, useState, type ChangeEvent, type DragEvent, useEffect } from "react";


export default function FileCryptor() {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("encrypt");
  
  // Shared state
  const [file, setFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // Encrypt state
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const { postMessage: postEncrypt, result: encryptResult, error: encryptError, loading: isEncrypting, reset: resetEncryptWorker } = useCryptorEncodeWorker();
  
  // Decrypt state
  const [decryptPassword, setDecryptPassword] = useState("");
  const [showDecryptPassword, setShowDecryptPassword] = useState(false);
  const { postMessage: postDecrypt, result: decryptResult, error: decryptError, loading: isDecrypting, reset: resetDecryptWorker } = useCryptorDecodeWorker();

  const isLoading = isEncrypting || isDecrypting;
  
  // Reset worker states on mount
  useEffect(() => {
    resetEncryptWorker();
    resetDecryptWorker();
  }, [resetEncryptWorker, resetDecryptWorker]);

  // Effect to handle encryption results
  useEffect(() => {
    if (encryptResult) {
      const { encodedBlob } = encryptResult;
      // The filename now implies it's an encrypted file, so no need to prepend 'encrypted-'
      const encryptedFilename = file?.name.includes('.')
        ? file.name.replace(/\.(?=[^.]*$)/, '.encrypted')
        : `${file?.name}.encrypted`;
      handleDownload(encodedBlob, encryptedFilename);
      toast({
          title: "Encryption Successful!",
          description: "Your file has been encrypted and is downloading.",
      });
    }
  }, [encryptResult, file?.name, toast]);

  useEffect(() => {
    if (encryptError) {
        const errorMessage = (encryptError as any)?.message || "";
        let description = "An unexpected error occurred during encryption. Please try again.";
        if (errorMessage.includes("encryption failed")) {
            description = "The encryption process failed. This could be due to a malformed file or an issue with the encryption library."
        }
        toast({ variant: "destructive", title: "Encryption Error", description });
    }
  }, [encryptError, toast]);

  // Effect to handle decryption results
  useEffect(() => {
    if (decryptResult) {
       const { decryptedBlob } = decryptResult;
       const originalName = file?.name.replace('.encrypted', '') || `decrypted-file`;
       handleDownload(decryptedBlob, originalName);
       toast({ title: "Decryption Successful!", description: "Your file has been decrypted and is downloading." });
    }
  }, [decryptResult, file?.name, toast]);
  
  useEffect(() => {
    if (decryptError) {
        const errorMessage = (decryptError as any).message || "";
        let description = "An unexpected error occurred during decryption.";
        if (errorMessage.includes("decryption failed")) {
            description = "Decryption failed. Please check your password and try again."
        } else if (errorMessage.includes("not encrypted")) {
            description = "This file does not appear to be encrypted with this tool."
        }
        toast({ variant: "destructive", title: "Decryption Error", description });
    }
  }, [decryptError, toast]);

  const resetState = (keepFile = false) => {
      if (!keepFile) {
        setFile(null);
        if(fileInputRef.current) fileInputRef.current.value = "";
      }
      setPassword("");
      setDecryptPassword("");
      resetEncryptWorker();
      resetDecryptWorker();
  };
  
  const handleTabChange = (value: string) => {
    if (isLoading) return;
    setActiveTab(value);
    resetState(true);
  }

  const handleFileSelect = (selectedFile: File | null) => {
    if (!selectedFile) {
      toast({
        variant: "destructive",
        title: "No File Selected",
        description: "Please select a file to continue.",
      });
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

  const handleEncrypt = async () => {
    if (!file || !password) {
      toast({ variant: "destructive", title: "Missing Information", description: "Please provide a file and a password to encrypt." });
      return;
    }
    const fileBuffer = await file.arrayBuffer();
    postEncrypt({
        fileBuffer,
        password,
    }, [fileBuffer]);
  };

  const handleDecrypt = async () => {
    if (!file || !decryptPassword) {
      toast({ variant: "destructive", title: "Missing Information", description: "Please provide a file and a password to decrypt." });
      return;
    }
    const fileBuffer = await file.arrayBuffer();
    postDecrypt({ fileBuffer, password: decryptPassword }, [fileBuffer]);
  };
  
  const handleDownload = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-5 gap-8 animate-fade-in">
      <Card className="lg:col-span-2 h-fit" onDragEnter={() => setIsDragging(true)}>
        <CardHeader>
          <CardTitle>Your File</CardTitle>
          <CardDescription>Upload any file to encrypt or decrypt.</CardDescription>
        </CardHeader>
        <CardContent>
          <div
            className={cn(
              "relative border-2 border-dashed rounded-lg p-6 text-center transition-colors duration-300",
              isDragging ? "border-primary bg-primary/10" : "border-border hover:border-primary/50",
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
                    <p className="text-sm text-muted-foreground">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                 </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center space-y-4 h-60">
                 {isLoading ? <Loader2 className="h-8 w-8 animate-spin text-primary"/> :  <UploadCloud className="w-16 h-16 text-muted-foreground" />}
                <p className="text-muted-foreground">Drag & drop any file here, or click to browse.</p>
              </div>
            )}
             <Input ref={fileInputRef} type="file" className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" onChange={handleFileUpload} disabled={isLoading} />
          </div>
        </CardContent>
        {file && (
          <CardFooter>
            <Button variant="outline" className="w-full" onClick={() => resetState()} disabled={isLoading}>
              <FileIcon className="mr-2 h-4 w-4" />
              Clear File
            </Button>
          </CardFooter>
        )}
      </Card>

      <div className="lg:col-span-3">
        <Tabs value={activeTab} onValueChange={handleTabChange} className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="encrypt" disabled={isLoading}>
              <Lock className="mr-2 h-4 w-4"/> Encrypt
            </TabsTrigger>
            <TabsTrigger value="decrypt" disabled={isLoading}>
              <Key className="mr-2 h-4 w-4" /> Decrypt
            </TabsTrigger>
          </TabsList>

          <TabsContent value="encrypt">
            <Card>
              <CardHeader>
                <CardTitle>Encrypt File</CardTitle>
                <CardDescription>Secure your file with a strong password.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 min-h-[150px]">
                <div className="space-y-2">
                  <Label htmlFor="password">Password</Label>
                  <div className="relative">
                    <Key className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                    <Input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      placeholder="Enter a strong password..."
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
              <CardFooter className="gap-4">
                <Button onClick={handleEncrypt} disabled={!file || !password || isLoading} className="w-full">
                  {isEncrypting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Lock className="mr-2 h-4 w-4" />}
                  Encrypt & Download
                </Button>
              </CardFooter>
            </Card>
          </TabsContent>
          <TabsContent value="decrypt">
            <Card>
                <CardHeader>
                    <CardTitle>Decrypt File</CardTitle>
                    <CardDescription>Enter the password to restore the original file.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4 min-h-[150px]">
                    <div className="space-y-2">
                      <Label htmlFor="decrypt-password">Password</Label>
                      <div className="relative">
                       <Key className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                       <Input
                          id="decrypt-password"
                          type={showDecryptPassword ? "text" : "password"}
                          placeholder="Enter the password..."
                          className="pl-10 pr-10"
                          value={decryptPassword}
                          onChange={(e) => setDecryptPassword(e.target.value)}
                          disabled={!file || isLoading}
                        />
                        <button
                          type="button"
                          suppressHydrationWarning
                          className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground"
                          onClick={() => setShowDecryptPassword(!showDecryptPassword)}
                        >
                          {showDecryptPassword ? <EyeOff /> : <Eye />}
                        </button>
                      </div>
                    </div>
                </CardContent>
                <CardFooter>
                    <Button onClick={handleDecrypt} disabled={!file || !decryptPassword || isLoading} className="w-full">
                        {isDecrypting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}
                        Decrypt & Download
                    </Button>
                </CardFooter>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
