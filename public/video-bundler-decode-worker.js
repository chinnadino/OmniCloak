/**
 * @fileoverview Web worker for decoding a secret file from a video using ffmpeg.
 * This worker extracts a hidden metadata track from the video, finds the payload,
 * and reconstructs the original file.
 */

// This will be replaced by the bundler with the correct path.
importScripts("./ffmpeg/ffmpeg.js");

let ffmpeg;

function getFFmpeg() {
  if (!ffmpeg) {
    ffmpeg = new self.FFmpeg.createFFmpeg({
      log: false,
      progress: (p) => {
        self.postMessage({ type: 'progress', data: p });
      },
    });
  }
  return ffmpeg;
}

const START_MARKER = "[METADATA_START]";
const END_MARKER = "[METADATA_END]";

self.onmessage = async (event) => {
  try {
    const { videoFile } = event.data;

    if (!self.FFmpeg || !self.FFmpeg.createFFmpeg) {
      throw new Error("FFmpeg library not loaded correctly.");
    }
    
    const ffmpeg = getFFmpeg();
    if (ffmpeg.isLoaded()) {
      // If loaded, no need to load again. Can cause issues.
    } else {
        await ffmpeg.load();
    }

    const inputFileName = videoFile.name;
    const outputMetadataPath = "extracted_metadata.srt";

    ffmpeg.fs.writeFile(inputFileName, new Uint8Array(await videoFile.arrayBuffer()));
    
    // Command to extract the first subtitle stream (s:s:0) to a file.
    await ffmpeg.run('-i', inputFileName, '-map', '0:s:0', '-c', 'copy', '-f', 'srt', outputMetadataPath);
    
    const metadataFileContent = ffmpeg.fs.readFile(outputMetadataPath);
    const metadataStr = new TextDecoder().decode(metadataFileContent);

    // Subtitle files have extra text (like timestamps), so we need to find our markers.
    const startIndex = metadataStr.indexOf(START_MARKER);
    const endIndex = metadataStr.indexOf(END_MARKER);

    if (startIndex === -1 || endIndex === -1) {
      throw new Error("Metadata marker not found. Is this a valid bundled video?");
    }

    const base64Data = metadataStr.substring(startIndex + START_MARKER.length, endIndex);
    
    const binaryStr = atob(base64Data);
    const dataToHide = new Uint8Array(binaryStr.length).map((_, i) => binaryStr.charCodeAt(i));

    const nullSeparatorIndex = dataToHide.indexOf(0);
    const metadataBuffer = dataToHide.slice(0, nullSeparatorIndex);
    const secretFileBuffer = dataToHide.slice(nullSeparatorIndex + 1);
    
    const metadata = JSON.parse(new TextDecoder().decode(metadataBuffer));
    
    self.postMessage(
      {
        secretFileBuffer: secretFileBuffer.buffer,
        secretFileName: metadata.name,
        secretFileType: metadata.type,
      },
      [secretFileBuffer.buffer]
    );

  } catch (e) {
    console.error("Decoding worker error:", e);
    self.postMessage({ error: e.message || "An unknown error occurred during decoding." });
  }
};
