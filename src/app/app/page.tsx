
"use client";

import { useUIState } from "@/components/ui-state-provider";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { ArrowLeft, Film, Image as ImageIcon, Music, PenSquare, Puzzle, Layers, Package, QrCode, Link as LinkIcon, Video, Share2, FileText, Loader2 } from "lucide-react";
import { useEffect, useState, useMemo } from "react";
import { Button } from "@/components/ui/button";
import dynamic from "next/dynamic";
import { Skeleton } from "@/components/ui/skeleton";


const LoadingComponent = () => (
    <div className="space-y-8 animate-pulse">
            <Card>
                        <CardHeader>
                                        <Skeleton className="h-8 w-1/2" />
                                                        <Skeleton className="h-4 w-3/4" />
                                                                    </CardHeader>
                                                                                <CardContent>
                                                                                                <div className="space-y-4">
                                                                                                                    <Skeleton className="h-48 w-full" />
                                                                                                                                        <Skeleton className="h-10 w-full" />
                                                                                                                                                        </div>
                                                                                                                                                                    </CardContent>
                                                                                                                                                                            </Card>
                                                                                                                                                                                </div>
                                                                                                                                                                                );
                                                                                                                                                                                
const ImageCloak = dynamic(() => import('@/components/image-cloak'), { loading: () => <LoadingComponent />, ssr: false });
const QRCloak = dynamic(() => import('@/components/qr-cloak'), { loading: () => <LoadingComponent />, ssr: false });
const URLCloak = dynamic(() => import('@/components/url-cloak'), { loading: () => <LoadingComponent />, ssr: false });
const DualLayerCloak = dynamic(() => import('@/components/dual-layer-cloak'), { loading: () => <LoadingComponent />, ssr: false });
const TextCloak = dynamic(() => import('@/components/text-cloak'), { loading: () => <LoadingComponent />, ssr: false });
const OneTimeLink = dynamic(() => import('@/components/one-time-link'), { loading: () => <LoadingComponent />, ssr: false });
const SteganographicBundler = dynamic(() => import('@/components/steganographic-bundler'), { loading: () => <LoadingComponent />, ssr: false });
const VideoFileBundler = dynamic(() => import('@/components/video-file-bundler'), { loading: () => <LoadingComponent />, ssr: false });
const FileCloak = dynamic(() => import('@/components/file-cloak'), { loading: () => <LoadingComponent />, ssr: false });
const MultimodalCloak = dynamic(() => import('@/components/multimodal-cloak'), { loading: () => <LoadingComponent />, ssr: false });


type Tool = "image" | "video" | "audio" | "document" | "text" | "multimodal" | "dual-layer" | "bundler" | "qr-cloak" | "url-cloak" | "video-bundler" | "one-time-link";

type ToolInfo = {
    title: string;
    component: React.ReactNode;
    summary: string;
    icon: React.ReactNode;
    tourId?: string;
}

export default function AppPage() {
    const [selectedTool, setSelectedTool] = useState<Tool | null>(null);
    const { setToolName, setToolIcon } = useUIState();
    const [isAnimatingOut, setIsAnimatingOut] = useState(false);

    const toolMap: Record<Tool, ToolInfo> = useMemo(() => ({
        image: { 
            title: "Image Cloak", 
            component: <ImageCloak />,
            summary: "Hides your secret message in an image file. The output is a new PNG that looks the same but contains your data.",
            icon: <ImageIcon className="h-6 w-6 text-primary" />,
        },
        "qr-cloak": {
            title: "QR Cloak",
            component: <QRCloak />,
            summary: "Hides a secret message inside a QR code that shows a decoy message when scanned.",
            icon: <QrCode className="h-6 w-6 text-primary" />,
        },
        "url-cloak": {
            title: "URL Cloak",
            component: <URLCloak />,
            summary: "Hides a secret message inside a decoy URL using invisible characters.",
            icon: <LinkIcon className="h-6 w-6 text-primary" />,
        },
        "dual-layer": {
            title: "Dual-Layer Cloak",
            component: <DualLayerCloak />,
            summary: "Hides two messages in one image: a decoy message and a real secret message.",
            icon: <Layers className="h-6 w-6 text-primary" />,
        },
        text: { 
            title: "AI Text Cloak", 
            component: <TextCloak />,
            summary: "Hides your message invisibly in AI-generated text using characters you can't see.",
            icon: <PenSquare className="h-6 w-6 text-primary" />,
        },
        bundler: {
            title: "Image File Bundler",
            component: <SteganographicBundler />,
            summary: "Hides a secret file (e.g., a PDF) inside a cover image.",
            icon: <Package className="h-6 w-6 text-primary" />,
        },
        "video-bundler": {
            title: "Video File Bundler",
            component: <VideoFileBundler />,
            summary: "Hides a secret file (e.g., a PDF) inside a cover video.",
            icon: <Video className="h-6 w-6 text-primary" />,
        },
        "one-time-link": {
            title: "One-Time Link",
            component: <OneTimeLink />,
            summary: "Creates a secure, self-destructing link to share a secret message.",
            icon: <Share2 className="h-6 w-6 text-primary" />,
        },
        video: { 
            title: "Video Cloak", 
            component: <FileCloak fileType="video" />,
            summary: "Hides your encrypted message at the end of a video file.",
            icon: <Film className="h-6 w-6 text-primary" />,
        },
        audio: { 
            title: "Audio Cloak", 
            component: <FileCloak fileType="audio" />,
            summary: "Hides your encrypted message at the end of an audio file.",
            icon: <Music className="h-6 w-6 text-primary" />,
        },
        document: { 
            title: "Document Cloak", 
            component: <FileCloak fileType="document" />,
            summary: "Hides your encrypted message at the end of a document file like a PDF.",
            icon: <FileText className="h-6 w-6 text-primary" />,
        },
        multimodal: { 
            title: "Multimodal Cloak", 
            component: <MultimodalCloak />,
            summary: "Splits a message across an image, video, and audio file for maximum security.",
            icon: <Puzzle className="h-6 w-6 text-primary" />,
            tourId: "multimodal",
        },
    }), []);
    
    useEffect(() => {
        if (selectedTool) {
            const tool = toolMap[selectedTool];
            setToolName(tool.title);
            setToolIcon(tool.icon);
        } else {
            setToolName("OmniCloak");
            setToolIcon(null);
        }
    }, [selectedTool, setToolName, setToolIcon, toolMap]);
    
    const handleToolSelect = (tool: Tool) => {
        setIsAnimatingOut(true);
        setTimeout(() => {
            setSelectedTool(tool);
            setIsAnimatingOut(false);
        }, 300);
    };
    
    const handleBack = () => {
        setIsAnimatingOut(true);
        setTimeout(() => {
            setSelectedTool(null);
            setIsAnimatingOut(false);
        }, 300);
    };
    
    const renderSelection = () => (
        <div className={cn("animate-fade-in-up", isAnimatingOut && "animate-fade-out")}>
            <div className="text-center mb-12">
                <h1 className="font-sans text-4xl font-extrabold tracking-tight">Welcome to OmniCloak</h1>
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
                    delay="200"
                />
                <ToolCard
                    title="URL Cloak"
                    description="Hide a secret message inside a decoy URL."
                    icon={<LinkIcon className="w-12 h-12 mb-4 text-primary" />}
                    onClick={() => handleToolSelect("url-cloak")}
                    delay="300"
                />
                <ToolCard
                    title="Dual-Layer Cloak"
                    description="Hide a decoy and a secret message in one image."
                    icon={<Layers className="w-12 h-12 mb-4 text-primary" />}
                    onClick={() => handleToolSelect("dual-layer")}
                    delay="400"
                />
                <ToolCard
                    title="AI Text Cloak"
                    description="Hide a secret message inside an AI-generated cover text."
                    icon={<PenSquare className="w-12 h-12 mb-4 text-primary" />}
                    onClick={() => handleToolSelect("text")}
                    delay="500"
                />
                <ToolCard
                    title="One-Time Link"
                    description="Create a secure, self-destructing link to share a secret."
                    icon={<Share2 className="w-12 h-12 mb-4 text-primary" />}
                    onClick={() => handleToolSelect("one-time-link")}
                    delay="600"
                />
                <ToolCard
                    title="Image File Bundler"
                    description="Hide a secret file (e.g., a PDF) inside an image."
                    icon={<Package className="w-12 h-12 mb-4 text-primary" />}
                    onClick={() => handleToolSelect("bundler")}
                    delay="700"
                />
                <ToolCard
                    title="Video File Bundler"
                    description="Hide a secret file (e.g., a PDF) inside a video."
                    icon={<Video className="w-12 h-12 mb-4 text-primary" />}
                    onClick={() => handleToolSelect("video-bundler")}
                    delay="800"
                />
                <ToolCard
                    title="Video Cloak"
                    description="Append a secret message directly to a video file."
                    icon={<Film className="w-12 h-12 mb-4 text-primary" />}
                    onClick={() => handleToolSelect("video")}
                    delay="900"
                />
                <ToolCard
                    title="Audio Cloak"
                    description="Append a secret message directly to an audio file."
                    icon={<Music className="w-12 h-12 mb-4 text-primary" />}
                    onClick={() => handleToolSelect("audio")}
                    delay="1000"
                />
                <ToolCard
                    title="Document Cloak"
                    description="Append a secret message directly to a PDF or other document."
                    icon={<FileText className="w-12 h-12 mb-4 text-primary" />}
                    onClick={() => handleToolSelect("document")}
                    delay="1100"
                />
                <ToolCard
                    title="Multimodal Cloak"
                    description="Split a message across an image, video, and audio file for max security."
                    icon={<Puzzle className="w-12 h-12 mb-4 text-primary" />}
                    onClick={() => handleToolSelect("multimodal")}
                    delay="1200"
                />
            </div>
        </div>
    );
    
    const renderTool = () => {
        if (!selectedTool) return null;
        const tool = toolMap[selectedTool];
        
        return (
            <div className={cn("animate-fade-in-up", isAnimatingOut && "animate-fade-out")}>
                <div className="flex items-center gap-4 mb-6">
                    <Button variant="outline" size="icon" onClick={handleBack}>
                        <ArrowLeft />
                    </Button>
                    <div>
                        <h1 className="font-sans text-3xl font-extrabold tracking-tight">{tool.title}</h1>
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
            className="group flex animate-fade-in-up cursor-pointer flex-col card-hover-effect card-shine-effect"
            style={{ animationDelay: `${delay}ms`, animationFillMode: 'backwards' }}
            onClick={onClick}
        >
            <CardHeader className="flex-grow items-center text-center">
                <div className="transition-transform duration-300 ease-in-out group-hover:scale-110">
                    {icon}
                </div>
                <CardTitle className="text-2xl font-bold">{title}</CardTitle>
                <CardDescription className="text-base">{description}</CardDescription>
            </CardHeader>
        </Card>
    )
}

    