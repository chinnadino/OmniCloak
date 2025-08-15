self.onmessage = (e) => {
    try {
        const { imageData } = e.data;
        const { data } = imageData;

        const marker = "::STEGABUNDLE::";
        // Convert the marker string to a Uint8Array for byte-wise comparison
        const textEncoder = new TextEncoder();
        const markerBytes = textEncoder.encode(marker);

        let extractedBits = "";
        let foundMarker = false;
        let markerMatchCount = 0;
        let payloadStartIndex = -1;

        for (let i = 0; i < data.length; i++) {
            if (i % 4 === 3) continue; // Skip alpha channel

            const bit = data[i] & 1;
            extractedBits += bit;

            if (extractedBits.length === 8) {
                const byte = parseInt(extractedBits, 2);
                extractedBits = "";

                if (!foundMarker) {
                    if (byte === markerBytes[markerMatchCount]) {
                        markerMatchCount++;
                        if (markerMatchCount === markerBytes.length) {
                            foundMarker = true;
                            payloadStartIndex = i + 1; // Start of the actual payload
                        }
                    } else {
                        markerMatchCount = 0; // Reset if the sequence breaks
                    }
                }
            }
        }

        if (!foundMarker) {
            throw new Error("No hidden file found in this image.");
        }
        
        let headerBits = "";
        const headerByteLength = 8; // 4 bytes for name length, 4 for type length
        let bytesRead = 0;

        for(let i = payloadStartIndex; i < data.length && bytesRead < headerByteLength; i++) {
            if (i % 4 === 3) continue;
            headerBits += (data[i] & 1);
            if (headerBits.length === 8) {
                bytesRead++;
                if(bytesRead < headerByteLength) {
                    headerBits += " "; // for splitting later
                }
            }
        }
        
        const headerBytesStr = headerBits.split(' ');
        const nameLength = parseInt(headerBytesStr.slice(0, 4).join(""), 2);
        const typeLength = parseInt(headerBytesStr.slice(4, 8).join(""), 2);
        
        const totalPayloadSize = headerByteLength + nameLength + typeLength;

        // At this point we have the size of the total payload, but we need to read the whole thing
        // to get the secret file.
        
        const payloadBits = [];
        let byteIndex = 0;
        
        for (let i = payloadStartIndex; i < data.length && byteIndex < totalPayloadSize; i++) {
            if (i % 4 === 3) continue; // Skip alpha channel
            
            payloadBits.push(data[i] & 1);

            if (payloadBits.length % 8 === 0) {
                 byteIndex++;
            }
        }
        
        if (byteIndex < totalPayloadSize) {
             throw new Error("Incomplete file data found in image.");
        }
        
        const payloadBytes = new Uint8Array(totalPayloadSize);
        for (let i = 0; i < totalPayloadSize; i++) {
            const byteBits = payloadBits.slice(i * 8, (i + 1) * 8).join('');
            payloadBytes[i] = parseInt(byteBits, 2);
        }

        const textDecoder = new TextDecoder();
        let offset = 0;

        // Skip header length bytes
        offset += 8;

        const secretFileName = textDecoder.decode(payloadBytes.slice(offset, offset + nameLength));
        offset += nameLength;

        const secretFileType = textDecoder.decode(payloadBytes.slice(offset, offset + typeLength));
        offset += typeLength;

        const secretFileBuffer = payloadBytes.slice(offset).buffer;

        self.postMessage({ secretFileBuffer, secretFileName, secretFileType }, [secretFileBuffer]);

    } catch (error) {
        self.postMessage({ error: error.message });
    }
};
