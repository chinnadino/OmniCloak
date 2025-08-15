
self.onmessage = async (event) => {
  const {
    videoFile,
    secretFileBuffer,
    secretFileName,
    secretFileType
  } = event.data;

  try {
    const videoBuffer = await videoFile.arrayBuffer();
    
    // 1. Create metadata
    const metadata = {
      secretFileName,
      secretFileType,
      secretFileSize: secretFileBuffer.byteLength,
    };
    const metadataString = JSON.stringify(metadata);
    const metadataBytes = new TextEncoder().encode(metadataString);
    
    // 2. Prepare the trailer
    // We need 4 bytes for metadata length and 4 bytes for the magic number.
    const trailer = new ArrayBuffer(8);
    const trailerView = new DataView(trailer);
    trailerView.setUint32(0, metadataBytes.length, false); // metadata length
    trailerView.setUint32(4, 0xDEADBEEF, false); // magic number

    // 3. Create the new file blob
    const encodedBlob = new Blob([
      videoBuffer,
      secretFileBuffer,
      metadataBytes,
      trailer,
    ], { type: 'video/mp4' });

    self.postMessage({ encodedBlob });

  } catch (error) {
    self.postMessage({ error: error.message });
  }
};
