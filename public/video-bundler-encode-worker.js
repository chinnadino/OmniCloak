/**
 * @fileoverview Web worker for encoding a secret file into a video using ffmpeg.
 * This worker embeds the file content and metadata into a new metadata track
 * in the output video file.
 */

// This will be replaced by the bundler with the correct path.
importScripts("./ffmpeg/ffmpeg.js");


let ffmpeg;

function getFFmpeg() {
  if (!ffmpeg) {
    ffmpeg = new self.FFmpeg.createFFmpeg({
      log: false, // Set to true for debugging ffmpeg
      progress: (p) => {
        // Post progress messages back to the main thread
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
    const { videoFile, secretFileBuffer, secretFileName, secretFileType } = event.data;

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
    const outputFileName = `encoded-${inputFileName}`;
    const metadataSrtPath = 'metadata.srt';

    // Write input video to ffmpeg's virtual file system
    ffmpeg.fs.writeFile(inputFileName, new Uint8Array(await videoFile.arrayBuffer()));

    // --- Prepare Metadata Payload ---
    const metadata = JSON.stringify({ name: secretFileName, type: secretFileType });
    const metadataBuffer = new TextEncoder().encode(metadata);
    // Combine metadata and secret file into one buffer
    const dataToHide = new Uint8Array(secretFileBuffer.byteLength + metadataBuffer.byteLength + 1);
    dataToHide.set(metadataBuffer, 0);
    dataToHide.set([0], metadataBuffer.byteLength); // Null separator
    dataToHide.set(new Uint8Array(secretFileBuffer), metadataBuffer.byteLength + 1);

    // Base64 encode the combined data
    const dataToHideStr = Array.from(dataToHide).map(b => String.fromCharCode(b)).join('');
    const base64Data = btoa(dataToHideStr);
    
    // Create a simple SRT (subtitle) file content. It's a robust container.
    const srtContent = `1
00:00:00,000 --> 00:00:01,000
${START_MARKER}${base64Data}${END_MARKER}`;
    
    ffmpeg.fs.writeFile(metadataSrtPath, srtContent);

    // --- Run FFmpeg Command ---
    // This command copies the video and audio streams and adds the SRT file as a new subtitle stream.
    await ffmpeg.run(
      '-i', inputFileName,         // Input video
      '-i', metadataSrtPath,      // Input subtitle file
      '-c', 'copy',               // Copy all streams without re-encoding
      '-map', '0',                // Map all streams from the first input (video)
      '-map', '1',                // Map all streams from the second input (our srt file)
      '-disposition:s:0', 'attached_pic', // Hides the subtitle track from most players
      outputFileName
    );

    const data = ffmpeg.fs.readFile(outputFileName);
    const encodedBlob = new Blob([data.buffer], { type: "video/mp4" });

    // Clean up virtual file system
    ffmpeg.fs.unlink(inputFileName);
    ffmpeg.fs.unlink(outputFileName);
    ffmpeg.fs.unlink(metadataSrtPath);
    
    self.postMessage({ encodedBlob });

  } catch (e) {
    console.error("Encoding worker error:", e);
    self.postMessage({ error: e.message || "An unknown error occurred during encoding." });
  }
};
