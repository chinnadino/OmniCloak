
"use client";

import FileCloak from "@/components/file-cloak";
import FileCryptor from "@/components/file-cryptor";
import ImageCloak from "@/components/image-cloak";
import MultimodalCloak from "@/components/multimodal-cloak";
import TextCloak from "@/components/text-cloak";
import { useUIState } from "@/components/ui-state-provider";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { ArrowLeft, FileKey, Film, Image as ImageIcon, Music, ShieldQuestion, PenTool, Puzzle } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";


type Tool = "image" | "video" | "audio" | "document" | "cryptor" | "text" | "multimodal";

type ToolInfo = {
    title: string;
    component: React.ReactNode;
}

export default function AppPage() {
  const [selectedTool, setSelectedTool] = useState<Tool | null>(null);
  const { setToolName } = useUIState();

  const toolMap: Record<Tool, ToolInfo> = {
    image: { title: "Image Cloak", component: <ImageCloak /> },
    text: { title: "AI Text Cloak", component: <TextCloak /> },
    video: { title: "Video Cloak", component: <FileCloak fileType="video" /> },
    audio: { title: "Audio Cloak", component: <FileCloak fileType="audio" /> },
    document: { title: "Document Cloak", component: <FileCloak fileType="document" /> },
    cryptor: { title: "File Cryptor", component: <FileCryptor /> },
    multimodal: { title: "Multimodal Cloak", component: <MultimodalCloak /> },
  };

  useEffect(() => {
    if (selectedTool) {
      setToolName(toolMap[selectedTool].title);
    } else {
      setToolName("FileCloak");
    }
    // Cleanup function to reset tool name on component unmount
    return () => setToolName("FileCloak");
  }, [selectedTool, setToolName]);


  const handleToolSelect = (tool: Tool) => {
    setSelectedTool(tool);
    setToolName(toolMap[tool].title);
  }

  const handleBack = () => {
    setSelectedTool(null);
    setToolName("FileCloak");
  }


  const renderSelection = () => (
     <div className="animate-fade-in-up">
      <div className="text-center mb-12">
        <h1 className="text-4xl font-bold font-headline">Welcome to FileCloak</h1>
        <p className="text-lg text-muted-foreground mt-2">
          Choose a tool to secure your data.
        </p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        <ToolCard
          title="Image Cloak"
          description="Hide a secret message within an image using steganography."
          icon={<ImageIcon className="w-12 h-12 mb-4 text-primary" />}
          onClick={() => handleToolSelect("image")}
        />
        <ToolCard
          title="AI Text Cloak"
          description="Hide a secret message inside an AI-generated cover text."
          icon={<PenTool className="w-12 h-12 mb-4 text-primary" />}
          onClick={() => handleToolSelect("text")}
        />
         <ToolCard
          title="Video Cloak"
          description="Bundle a video with a secret message inside a secure ZIP archive."
          icon={<Film className="w-12 h-12 mb-4 text-primary" />}
          onClick={() => handleToolSelect("video")}
        />
        <ToolCard
          title="Audio Cloak"
          description="Bundle an audio file with a secret message inside a secure ZIP archive."
          icon={<Music className="w-12 h-12 mb-4 text-primary" />}
          onClick={() => handleToolSelect("audio")}
        />
        <ToolCard
          title="Document Cloak"
          description="Bundle a PDF or other document with a secret message."
          icon={<ShieldQuestion className="w-12 h-12 mb-4 text-primary" />}
          onClick={() => handleToolSelect("document")}
        />
         <ToolCard
          title="File Cryptor"
          description="Simply encrypt and decrypt any file with a password."
          icon={<FileKey className="w-12 h-12 mb-4 text-primary" />}
          onClick={() => handleToolSelect("cryptor")}
        />
         <ToolCard
          title="Multimodal Cloak"
          description="Split a message across an image, video, and audio file for max security."
          icon={<Puzzle className="w-12 h-12 mb-4 text-primary" />}
          onClick={() => handleToolSelect("multimodal")}
        />
      </div>
    </div>
  );

  const renderTool = () => {
    if (!selectedTool) return null;

    return (
        <div className="animate-fade-in">
            <div className="flex items-center gap-4 mb-6">
                <Button variant="outline" size="icon" onClick={handleBack}>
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
            className="group cursor-pointer transition-all duration-300 dark:hover:border-primary dark:hover:shadow-primary hover:shadow-2xl hover:-translate-y-2 flex flex-col"
            onClick={onClick}
        >
            <CardHeader className="items-center text-center flex-grow">
                {icon}
                <CardTitle className="text-2xl font-bold">{title}</CardTitle>
                <CardDescription className="text-base">{description}</CardDescription>
            </CardHeader>
        </Card>
    )
}
