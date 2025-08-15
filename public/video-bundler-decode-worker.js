// This worker is a proof-of-concept and has significant limitations.
// It simply appends the secret file data to the end of the video file,
// which is not true steganography. It also relies on a simple marker
// system that could be easily detected or corrupted.
// A real-world implementation would require much more sophisticated techniques
// to embed data within the video frames themselves.

self.onmessage = async (event) => {
    const { videoFile } = event.data;

    if (!videoFile) {
        self.postMessage({ error: "No video file provided." });
        return;
    }

    try {
        const fileBuffer = await videoFile.arrayBuffer();
        const view = new Uint8Array(fileBuffer);

        // Define the end marker
        const endMarker = new Uint8Array([0x1, 0x2, 0x3, 0x4, 0x5, 0x6, 0x7, 0x8, 0x8, 0x7, 0x6, 0x5, 0x4, 0x3, 0x2, 0x1]);

        // Find the end marker's position from the end of the file
        let markerIndex = -1;
        for (let i = view.length - endMarker.length; i >= 0; i--) {
            let found = true;
            for (let j = 0; j < endMarker.length; j++) {
                if (view[i + j] !== endMarker[j]) {
                    found = false;
                    break;
                }
            }
            if (found) {
                markerIndex = i;
                break;
            }
        }

        if (markerIndex === -1) {
            throw new Error("Metadata marker not found. Is this a valid bundled video?");
        }

        // The metadata is between the marker and the end of the file
        const metadataBuffer = view.slice(markerIndex + endMarker.length);
        const metadataString = new TextDecoder().decode(metadataBuffer);
        const { name: secretFileName, type: secretFileType, size: secretFileSize } = JSON.parse(metadataString);
        
        // The secret file is before the marker
        const secretFileEnd = markerIndex;
        const secretFileStart = secretFileEnd - secretFileSize;

        if (secretFileStart < 0) {
            throw new Error("File size metadata is corrupt or invalid.");
        }

        const secretFileBuffer = fileBuffer.slice(secretFileStart, secretFileEnd);

        self.postMessage({
            secretFileBuffer,
            secretFileName,
            secretFileType,
        }, [secretFileBuffer]); // Only transfer the ArrayBuffer

    } catch (e) {
        self.postMessage({ error: e.message || "An unknown error occurred during decoding." });
    }
};
