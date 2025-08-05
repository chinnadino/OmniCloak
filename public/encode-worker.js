self.onmessage = function (event) {
    const { imageData, message, fileType } = event.data;
    const data = imageData.data;

    if (!message) {
        postMessage({ error: "No message to encode." });
        return;
    }

    // Convert message to binary
    let binaryMessage = '';
    for (let i = 0; i < message.length; i++) {
        const charCode = message.charCodeAt(i);
        binaryMessage += charCode.toString(2).padStart(16, '0'); // Use 16 bits for broader character support
    }

    const messageLengthInBits = binaryMessage.length;

    // Convert the length to a 32-bit binary string
    const binaryLength = messageLengthInBits.toString(2).padStart(32, '0');
    
    // The total data to embed is the length prefix + the message itself
    const binaryToEmbed = binaryLength + binaryMessage;

    if (binaryToEmbed.length > data.length * 4) {
        postMessage({ error: "Message is too long for this image." });
        return;
    }

    // Embed the binary data into the image's blue channel
    for (let i = 0; i < binaryToEmbed.length; i++) {
        const pixelIndex = i * 4;
        // Use the blue channel (index 2)
        data[pixelIndex + 2] = (data[pixelIndex + 2] & 0xFE) | parseInt(binaryToEmbed[i], 2);
    }
    
    postMessage({ imageData, fileType }, [imageData.data.buffer]);
};
