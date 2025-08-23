
"use client";

import DualLayerCloak from "@/components/dual-layer-cloak";
import FileCloak from "@/components/file-cloak";
import ImageCloak from "@/components/image-cloak";
import MultimodalCloak from "@/components/multimodal-cloak";
import TextCloak from "@/components/text-cloak";
import SteganographicBundler from "@/components/steganographic-bundler";
import { useUIState } from "@/components/ui-state-provider";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { ArrowLeft, Film, Image as ImageIcon, Music, ShieldQuestion, PenTool, Puzzle, Layers, Package, QrCode, Link as LinkIcon, Video, Share2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import QRCloak from "@/components/qr-cloak";
import URLCloak from "@/components/url-cloak";
import VideoFileBundler from "@/components/video-file-bundler";
import OneTimeLink from "@/components/one-time-link";


type Tool = "image" | "video" | "audio" | "document" | "text" | "multimodal" | "dual-layer" | "bundler" | "qr-cloak" | "url-cloak" | "video-bundler" | "one-time-link";

type ToolInfo = {
    title: string;
    component: React.ReactNode;
    summary: string;
}

const toolMap: Record<Tool, ToolInfo> = {
    image: { 
      title: "Image Cloak", 
      component: <ImageCloak />,
      summary: "Hides your secret message in an image file. The output is a new PNG that looks the same but contains your data."
    },
    "qr-cloak": {
        title: "QR Cloak",
        component: <QRCloak />,
        summary: "Hides a secret message inside a QR code that shows a decoy message when scanned."
    },
    "url-cloak": {
        title: "URL Cloak",
        component: <URLCloak />,
        summary: "Hides a secret message inside a decoy URL using invisible characters."
    },
    "dual-layer": {
      title: "Dual-Layer Cloak",
      component: <DualLayerCloak />,
      summary: "Hides two messages in one image: a decoy message and a real secret message."
    },
    text: { 
      title: "AI Text Cloak", 
      component: <TextCloak />,
      summary: "Hides your message invisibly in AI-generated text using characters you can't see."
    },
    bundler: {
        title: "Image File Bundler",
        component: <SteganographicBundler />,
        summary: "Hides a secret file (e.g., a PDF) inside a cover image."
    },
    "video-bundler": {
        title: "Video File Bundler",
        component: <VideoFileBundler />,
        summary: "Hides a secret file (e.g., a PDF) inside a cover video."
    },
     "one-time-link": {
      title: "One-Time Link",
      component: <OneTimeLink />,
      summary: "Creates a secure, self-destructing link to share a secret message."
    },
    video: { 
      title: "Video Cloak", 
      component: <FileCloak fileType="video" />,
      summary: "Hides your encrypted message at the end of a video file."
    },
    audio: { 
      title: "Audio Cloak", 
      component: <FileCloak fileType="audio" />,
      summary: "Hides your encrypted message at the end of an audio file."
    },
    document: { 
      title: "Document Cloak", 
      component: <FileCloak fileType="document" />,
      summary: "Hides your encrypted message at the end of a document file like a PDF."
    },
    multimodal: { 
      title: "Multimodal Cloak", 
      component: <MultimodalCloak />,
      summary: "Splits a message across an image, video, and audio file for maximum security."
    },
  };

export default function AppPage() {
  const [selectedTool, setSelectedTool] = useState<Tool | null>(null);
  const { setToolName } = useUIState();

  useEffect(() => {
    if (selectedTool) {
      setToolName(toolMap[selectedTool].title);
    } else {
      setToolName("OmniCloak");
    }
    // Cleanup function to reset tool name on component unmount
    return () => setToolName("OmniCloak");
  }, [selectedTool, setToolName]);


  const handleToolSelect = (tool: Tool) => {
    setSelectedTool(tool);
    setToolName(toolMap[tool].title);
  }

  const handleBack = () => {
    setSelectedTool(null);
    setToolName("OmniCloak");
  }


  const renderSelection = () => (
     <div className="animate-fade-in">
      <div className="text-center mb-12 animate-fade-in-up">
        <h1 className="text-4xl font-bold font-headline">Welcome to OmniCloak</h1>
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
          delay="100"
        />
         <ToolCard
          title="QR Cloak"
          description="Hide a secret in a QR code that shows a decoy when scanned."
          icon={<QrCode className="w-12 h-12 mb-4 text-primary" />}
          onClick={() => handleToolSelect("qr-cloak")}
          delay="150"
        />
         <ToolCard
          title="URL Cloak"
          description="Hide a secret message inside a decoy URL."
          icon={<LinkIcon className="w-12 h-12 mb-4 text-primary" />}
          onClick={() => handleToolSelect("url-cloak")}
          delay="175"
        />
        <ToolCard
          title="Dual-Layer Cloak"
          description="Hide a decoy and a secret message in one image."
          icon={<Layers className="w-12 h-12 mb-4 text-primary" />}
          onClick={() => handleToolSelect("dual-layer")}
          delay="200"
        />
        <ToolCard
          title="AI Text Cloak"
          description="Hide a secret message inside an AI-generated cover text."
          icon={<PenTool className="w-12 h-12 mb-4 text-primary" />}
          onClick={() => handleToolSelect("text")}
          delay="300"
        />
         <ToolCard
          title="One-Time Link"
          description="Create a secure, self-destructing link to share a secret."
          icon={<Share2 className="w-12 h-12 mb-4 text-primary" />}
          onClick={() => handleToolSelect("one-time-link")}
          delay="350"
        />
        <ToolCard
          title="Image File Bundler"
          description="Hide a secret file (e.g., a PDF) inside an image."
          icon={<Package className="w-12 h-12 mb-4 text-primary" />}
          onClick={() => handleToolSelect("bundler")}
          delay="400"
        />
        <ToolCard
          title="Video File Bundler"
          description="Hide a secret file (e.g., a PDF) inside a video."
          icon={<Video className="w-12 h-12 mb-4 text-primary" />}
          onClick={() => handleToolSelect("video-bundler")}
          delay="450"
        />
         <ToolCard
          title="Video Cloak"
          description="Append a secret message directly to a video file."
          icon={<Film className="w-12 h-12 mb-4 text-primary" />}
          onClick={() => handleToolSelect("video")}
          delay="500"
        />
        <ToolCard
          title="Audio Cloak"
          description="Append a secret message directly to an audio file."
          icon={<Music className="w-12 h-12 mb-4 text-primary" />}
          onClick={() => handleToolSelect("audio")}
          delay="600"
        />
        <ToolCard
          title="Document Cloak"
          description="Append a secret message directly to a PDF or other document."
          icon={<ShieldQuestion className="w-12 h-12 mb-4 text-primary" />}
          onClick={() => handleToolSelect("document")}
          delay="700"
        />
         <ToolCard
          title="Multimodal Cloak"
          description="Split a message across an image, video, and audio file for max security."
          icon={<Puzzle className="w-12 h-12 mb-4 text-primary" />}
          onClick={() => handleToolSelect("multimodal")}
          delay="800"
        />
      </div>
    </div>
  );

  const renderTool = () => {
    if (!selectedTool) return null;
    const tool = toolMap[selectedTool];

    return (
        <div className="animate-fade-in">
            <div className="flex items-center gap-4 mb-6">
                <Button variant="outline" size="icon" onClick={handleBack}>
                    <ArrowLeft />
                </Button>
                <div>
                  <h1 className="text-3xl font-bold font-headline">{tool.title}</h1>
                  <p className="text-muted-foreground">{tool.summary}</p>
                </div>
            </div>
            {tool.component}
        </div>
    )
  }

  return (
    <div className="w-full">
       {selectedTool ? renderTool() : renderSelection()}
    </div>
  );
}


const ToolCard = ({ title, description, icon, onClick, delay }: { title: string, description:string, icon: React.ReactNode, onClick: () => void, delay: string }) => {
    return (
        <Card
            className="flex animate-fade-in-up cursor-pointer flex-col transition-all duration-300 hover:-translate-y-2 hover:shadow-primary-light dark:hover:shadow-primary dark:hover:border-primary/50"
            style={{ animationDelay: `${delay}ms`, animationFillMode: 'backwards' }}
            onClick={onClick}
        >
            <CardHeader className="flex-grow items-center text-center">
                {icon}
                <CardTitle className="text-2xl font-bold">{title}</CardTitle>
                <CardDescription className="text-base">{description}</CardDescription>
            </CardHeader>
        </Card>
    )
}
