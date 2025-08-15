// public/bundler-decode-worker.js

/**
 * Converts a string of binary characters ('0' and '1') to a UTF-8 string.
 * @param {string} binary - The binary string to convert.
 * @returns {string} The decoded UTF-8 string.
 */
const binaryToText = (binary) => {
    try {
        const bytes = new Uint8Array(binary.length / 8);
        for (let i = 0; i < bytes.length; i++) {
            bytes[i] = parseInt(binary.substr(i * 8, 8), 2);
        }
        return new TextDecoder('utf-8').decode(bytes);
    } catch (e) {
        console.error("Failed to decode binary to text:", e);
        // Return a placeholder or empty string if decoding fails
        return '';
    }
};

self.onmessage = (event) => {
    const { imageData } = event.data;
    const { data } = imageData;

    const marker = "[F_START]";
    const endMarker = "[F_END]";
    const binaryMarker = marker.split('').map(char => char.charCodeAt(0).toString(2).padStart(8, '0')).join('');
    const binaryEndMarker = endMarker.split('').map(char => char.charCodeAt(0).toString(2).padStart(8, '0')).join('');

    let binaryStr = "";
    let headerFound = false;
    let header = "";
    let fileBinaryLength = 0;
    let extractedByteCount = 0;

    let byteArr = [];

    // First pass: Find the header
    for (let i = 0; i < data.length; i += 4) {
        binaryStr += (data[i] & 1).toString();
        binaryStr += (data[i+1] & 1).toString();
        binaryStr += (data[i+2] & 1).toString();

        if (!headerFound) {
            const markerIndex = binaryStr.indexOf(binaryMarker);
            if (markerIndex !== -1) {
                const endMarkerIndex = binaryStr.indexOf(binaryEndMarker, markerIndex);
                if (endMarkerIndex !== -1) {
                    headerFound = true;
                    const headerBinary = binaryStr.substring(markerIndex + binaryMarker.length, endMarkerIndex);
                    header = binaryToText(headerBinary);

                    const [secretFileName, secretFileType, secretFileSizeStr] = header.split('|');
                    const secretFileSize = parseInt(secretFileSizeStr, 10);
                    
                    if (!secretFileName || !secretFileType || isNaN(secretFileSize)) {
                         postMessage({ error: "Invalid or corrupt file header found in image." });
                         return;
                    }

                    // Start extracting the file data from where the header ended
                    const fileStartIndex = (endMarkerIndex + binaryEndMarker.length);
                    binaryStr = binaryStr.substring(fileStartIndex);

                    // Decode the already extracted binary string part of the file
                    for (let j = 0; j < Math.floor(binaryStr.length / 8); j++) {
                        const byte = parseInt(binaryStr.substr(j * 8, 8), 2);
                        byteArr.push(byte);
                    }
                    extractedByteCount = byteArr.length;

                    if (extractedByteCount >= secretFileSize) {
                        break; // We have all the data
                    }
                }
            }
        } else {
             // Continue extracting file data
             if (extractedByteCount < secretFileSize) {
                if(binaryStr.length >= 8) {
                    const byte = parseInt(binaryStr, 2);
                    byteArr.push(byte);
                    extractedByteCount++;
                    binaryStr = ""; // Reset binary string
                }
             } else {
                 break;
             }
        }
         // Optimization: If we have found the header and are just accumulating bits for the file
         if(headerFound && binaryStr.length >= 8) {
             if (extractedByteCount < secretFileSize) {
                const byte = parseInt(binaryStr.substr(0, 8), 2);
                byteArr.push(byte);
                extractedByteCount++;
                binaryStr = binaryStr.substring(8);
             } else {
                break;
             }
         }
    }

    if (!headerFound) {
        postMessage({ error: "No bundled file found in this image." });
        return;
    }
    
    const [secretFileName, secretFileType, secretFileSize] = header.split('|');

    if (byteArr.length < secretFileSize) {
        console.warn(`File might be truncated. Expected ${secretFileSize} bytes, got ${byteArr.length}`);
    }

    const finalFileBuffer = new Uint8Array(byteArr).buffer;
    
    postMessage({ secretFileBuffer: finalFileBuffer, secretFileName, secretFileType }, [finalFileBuffer]);
};
