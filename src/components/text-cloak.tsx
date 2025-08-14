
"use client";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { textCloak } from "@/ai/flows/text-cloak";
import {
  Clipboard,
  ClipboardCheck,
  FileQuestion,
  Loader2,
  Lock,
  Sparkles,
  Unlock,
  Wand2,
} from "lucide-react";
import {
  useState,
  useEffect,
} from "react";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { z } from "zod";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";


const CoverStoryStyleSchema = z.enum([
    "Shopping List",
    "Short Poem",
    "Bug Report",
    "Business Email",
    "Recipe",
]);
type CoverStoryStyle = z.infer<typeof CoverStoryStyleSchema>;
const coverStoryOptions = CoverStoryStyleSchema.enum;

export default function TextCloak() {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("encode");

  // Encode state
  const [secretMessage, setSecretMessage] = useState("");
  const [coverStory, setCoverStory] = useState<CoverStoryStyle>("Shopping List");
  const [cloakedText, setCloakedText] = useState<string | null>(null);
  const [isEncoding, setIsEncoding] = useState(false);
  const [hasCopied, setHasCopied] = useState(false);

  // Decode state
  const [textToDecode, setTextToDecode] = useState("");
  const [decodedMessage, setDecodedMessage] = useState<string | null>(null);
  
  const isLoading = isEncoding;

  const handleEncode = async () => {
    if (!secretMessage || !coverStory) {
      toast({
        variant: "destructive",
        title: "Missing Information",
        description: "Please provide a secret message and select a cover story style.",
      });
      return;
    }

    setIsEncoding(true);
    setCloakedText(null);

    try {
        const result = await textCloak({ secretMessage, coverStory });
        setCloakedText(result.cloakedText);
        toast({
            title: "Text Cloaked!",
            description: "Your secret message has been hidden in the text below.",
        });
    } catch(err: any) {
        toast({
            variant: "destructive",
            title: "Encoding Failed",
            description: err.message || "An unknown error occurred.",
        });
    } finally {
        setIsEncoding(false);
    }
  }

  const handleDecode = () => {
    const extracted = textToDecode
        .split(/\s+/) // Split by whitespace
        .map(word => word.replace(/[^a-zA-Z]/g, '')) // Remove punctuation
        .filter(word => word.length > 0) // Filter out empty strings
        .map(word => word[0].toLowerCase()) // Get first letter
        .join('');
    setDecodedMessage(extracted);
  }

  const handleCopyToClipboard = () => {
    if (!cloakedText) return;
    navigator.clipboard.writeText(cloakedText).then(() => {
        setHasCopied(true);
        toast({ title: "Copied to clipboard!" });
    });
  }

  useEffect(() => {
    if (hasCopied) {
      const timer = setTimeout(() => setHasCopied(false), 2000);
      return () => clearTimeout(timer);
    }
  }, [hasCopied]);

  useEffect(() => {
    if (textToDecode) {
        handleDecode();
    } else {
        setDecodedMessage(null);
    }
  }, [textToDecode]);


  return (
    <div className="animate-fade-in">
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="encode" disabled={isLoading}>
                <Lock className="mr-2 h-4 w-4"/> Encode
            </TabsTrigger>
            <TabsTrigger value="decode" disabled={isLoading}>
                <Unlock className="mr-2 h-4 w-4" /> Decode
            </TabsTrigger>
        </TabsList>
        <TabsContent value="encode">
           <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2"><Sparkles className="text-primary"/> Cloak: Hide a Message</CardTitle>
                <CardDescription>
                Write a secret message and choose a style. AI will generate a cover text to hide it in.
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                <div className="space-y-2">
                    <Label htmlFor="secretMessage">Secret Message</Label>
                    <Textarea
                        id="secretMessage"
                        placeholder="e.g., meet at midnight"
                        value={secretMessage}
                        onChange={(e) => setSecretMessage(e.target.value)}
                        disabled={isLoading}
                        rows={3}
                    />
                </div>
                <div className="space-y-2">
                    <Label>Cover Story Style</Label>
                    <RadioGroup 
                        value={coverStory}
                        onValueChange={(value: CoverStoryStyle) => setCoverStory(value)}
                        className="grid grid-cols-2 gap-4"
                        disabled={isLoading}
                    >
                        {Object.values(coverStoryOptions).map((style) => (
                            <div className="flex items-center space-x-2" key={style}>
                                <RadioGroupItem value={style} id={`style-${style}`} />
                                <Label htmlFor={`style-${style}`}>{style}</Label>
                            </div>
                        ))}
                    </RadioGroup>
                </div>
               

                {isEncoding && (
                    <div className="space-y-2 pt-4">
                        <Label>Generated Text</Label>
                        <div className="border rounded-md p-4 bg-muted/50 min-h-[120px] animate-pulse">
                          <div className="space-y-2">
                              <div className="h-4 bg-muted-foreground/20 rounded w-3/4"></div>
                              <div className="h-4 bg-muted-foreground/20 rounded w-1/2"></div>
                              <div className="h-4 bg-muted-foreground/20 rounded w-5/6"></div>
                          </div>
                        </div>
                    </div>
                )}
                {cloakedText && (
                     <div className="space-y-2 pt-4 animate-fade-in">
                        <div className="flex justify-between items-center">
                            <Label htmlFor="cloakedText">Generated Text</Label>
                            <Button variant="ghost" size="sm" onClick={handleCopyToClipboard}>
                                {hasCopied ? <ClipboardCheck /> : <Clipboard />}
                                <span className="ml-2">{hasCopied ? "Copied!" : "Copy"}</span>
                            </Button>
                        </div>
                        <Textarea
                            id="cloakedText"
                            value={cloakedText}
                            readOnly
                            rows={5}
                            className="font-mono text-sm"
                        />
                    </div>
                )}
            </CardContent>
             <CardFooter>
                 <Button
                    onClick={handleEncode}
                    disabled={isLoading || !secretMessage}
                    className="w-full"
                >
                    {isEncoding ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                    <Wand2 className="mr-2 h-4 w-4" />
                    )}
                    Generate Cloaked Text
                </Button>
             </CardFooter>
        </Card>
        </TabsContent>
        <TabsContent value="decode">
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2"><Unlock /> Uncloak: Extract a Message</CardTitle>
                    <CardDescription>
                    Paste text here to extract the hidden message. The first letter of each word will be used.
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="space-y-2">
                        <Label htmlFor="textToDecode">Cloaked Text</Label>
                        <Textarea
                            id="textToDecode"
                            placeholder="Paste the text you received here..."
                            value={textToDecode}
                            onChange={(e) => setTextToDecode(e.target.value)}
                            rows={8}
                        />
                    </div>
                    {decodedMessage ? (
                        <div className="space-y-2 animate-fade-in">
                            <Label>Extracted Secret Message</Label>
                            <Textarea
                                value={decodedMessage}
                                readOnly
                                rows={3}
                                className="font-mono bg-muted/50"
                            />
                        </div>
                    ) : (
                        <Alert variant="default" className="bg-muted/50">
                            <FileQuestion className="h-4 w-4" />
                            <AlertTitle>Ready to Decode</AlertTitle>
                            <AlertDescription>
                            As you paste text into the box above, the extracted message will appear here.
                            </AlertDescription>
                        </Alert>
                    )}
                </CardContent>
            </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
