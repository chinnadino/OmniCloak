
// Import jszip script
self.importScripts('https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js');

self.onmessage = async (event) => {
    const { zipFile } = event.data;

    try {
        const zip = await self.JSZip.loadAsync(zipFile);
        const files = Object.values(zip.files);

        const imageFileInZip = files.find((f) => f.name.startsWith("cloaked_1_") && !f.dir);
        const audioFileInZip = files.find((f) => f.name.startsWith("cloaked_2_") && !f.dir);
        const videoFileInZip = files.find((f) => f.name.startsWith("cloaked_3_") && !f.dir);

        if (!imageFileInZip || !audioFileInZip || !videoFileInZip) {
            throw new Error("ZIP file is missing one or more required cloaked files (image, audio, video).");
        }

        const [imageBlob, audioBuffer, videoBuffer] = await Promise.all([
            imageFileInZip.async("blob"),
            audioFileInZip.async("arraybuffer"),
            videoFileInZip.async("arraybuffer"),
        ]);
        
        self.postMessage({ imageBlob, audioBuffer, videoBuffer }, [audioBuffer, videoBuffer]);

    } catch (error) {
         if (error instanceof Error) {
            self.postMessage({ error: error.message });
        } else {
            self.postMessage({ error: 'An unknown error occurred while unzipping the file.' });
        }
    }
};
