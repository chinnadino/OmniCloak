
"use client";

import FileCloak from "@/components/file-cloak";
import FileCryptor from "@/components/file-cryptor";
import ImageCloak from "@/components/image-cloak";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { ArrowLeft, FileKey, FileLock, Image as ImageIcon } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";


type Tool = "image" | "file" | "cryptor";

export default function AppPage() {
  const [selectedTool, setSelectedTool] = useState<Tool | null>(null);

  const renderSelection = () => (
     <div className="animate-fade-in-up">
      <div className="text-center mb-12">
        <h1 className="text-4xl font-bold font-headline">Welcome to ImageCloak</h1>
        <p className="text-lg text-muted-foreground mt-2">
          Choose a tool to secure your data.
        </p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <ToolCard
          title="Image Cloak"
          description="Hide a secret message within an image using steganography."
          icon={<ImageIcon className="w-12 h-12 mb-4 text-primary" />}
          onClick={() => setSelectedTool("image")}
        />
        <ToolCard
          title="File Cloak"
          description="Bundle any file with a secret message inside a secure ZIP archive."
          icon={<FileLock className="w-12 h-12 mb-4 text-primary" />}
          onClick={() => setSelectedTool("file")}
        />
         <ToolCard
          title="File Cryptor"
          description="Simply encrypt and decrypt any file with a password."
          icon={<FileKey className="w-12 h-12 mb-4 text-primary" />}
          onClick={() => setSelectedTool("cryptor")}
        />
      </div>
    </div>
  );

  const renderTool = () => {
    if (!selectedTool) return null;

    const toolMap = {
        image: { title: "Image Cloak", component: <ImageCloak /> },
        file: { title: "File Cloak", component: <FileCloak /> },
        cryptor: { title: "File Cryptor", component: <FileCryptor /> },
    };

    return (
        <div className="animate-fade-in">
            <div className="flex items-center gap-4 mb-6">
                <Button variant="outline" size="icon" onClick={() => setSelectedTool(null)}>
                    <ArrowLeft />
                </Button>
                <h1 className="text-3xl font-bold font-headline">{toolMap[selectedTool].title}</h1>
            </div>
            {toolMap[selectedTool].component}
        </div>
    )
  }

  return (
    <div className="w-full">
       {selectedTool ? renderTool() : renderSelection()}
    </div>
  );
}


const ToolCard = ({ title, description, icon, onClick }: { title: string, description: string, icon: React.ReactNode, onClick: () => void}) => {
    return (
        <Card 
            className="group cursor-pointer transition-all duration-300 hover:border-primary hover:shadow-2xl hover:-translate-y-2"
            onClick={onClick}
        >
            <CardHeader className="items-center text-center">
                {icon}
                <CardTitle className="text-2xl font-bold">{title}</CardTitle>
                <CardDescription className="text-base">{description}</CardDescription>
            </CardHeader>
        </Card>
    )
}
