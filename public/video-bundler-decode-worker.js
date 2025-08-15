
self.onmessage = async (event) => {
  const { videoFile } = event.data;

  try {
    const buffer = await videoFile.arrayBuffer();
    const view = new DataView(buffer);

    // Check for the magic number at the end of the file
    const lastInt = view.getUint32(buffer.byteLength - 4, false);
    if (lastInt !== 0xDEADBEEF) {
      throw new Error("Metadata marker not found. This may not be a valid bundled video file.");
    }

    // Read the length of the metadata JSON
    const metadataLength = view.getUint32(buffer.byteLength - 8, false);

    // Read the metadata JSON
    const metadataStart = buffer.byteLength - 8 - metadataLength;
    const metadataBytes = new Uint8Array(buffer, metadataStart, metadataLength);
    const metadataString = new TextDecoder().decode(metadataBytes);
    const metadata = JSON.parse(metadataString);

    const { secretFileName, secretFileType, secretFileSize } = metadata;

    // Extract the secret file
    const secretFileStart = metadataStart - secretFileSize;
    const secretFileBuffer = buffer.slice(secretFileStart, secretFileStart + secretFileSize);

    self.postMessage({
      secretFileBuffer,
      secretFileName,
      secretFileType,
    }, [secretFileBuffer]);
  } catch (error) {
    self.postMessage({ error: error.message });
  }
};
