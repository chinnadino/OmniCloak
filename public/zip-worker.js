
// This worker creates a ZIP archive from multiple files.
// It's used by the Multimodal Cloak tool to bundle the output files.

self.importScripts('https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js');

self.onmessage = async (event) => {
    const { files } = event.data;

    try {
        const zip = new self.JSZip();
        
        for (const file of files) {
            const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
            zip.file(safeName, file.data);
        }

        const zipBlob = await zip.generateAsync({ type: "blob" });

        self.postMessage({ result: zipBlob });
    } catch (error) {
        if (error instanceof Error) {
            self.postMessage({ error: error.message });
        } else {
            self.postMessage({ error: 'An unknown error occurred while creating the ZIP file.' });
        }
    }
};
