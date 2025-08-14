
"use client";

import FileCloak from "@/components/file-cloak";
import ImageCloak from "@/components/image-cloak";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { File, Image as ImageIcon } from "lucide-react";

export default function AppPage() {
  return (
    <Tabs defaultValue="image" className="w-full">
      <TabsList className="grid w-full grid-cols-2">
        <TabsTrigger value="image">
          <ImageIcon className="mr-2 h-4 w-4" /> Image Cloak
        </TabsTrigger>
        <TabsTrigger value="file">
          <File className="mr-2 h-4 w-4" /> File Cloak
        </TabsTrigger>
      </TabsList>
      <TabsContent value="image">
        <ImageCloak />
      </TabsContent>
      <TabsContent value="file">
        <FileCloak />
      </TabsContent>
    </Tabs>
  );
}
