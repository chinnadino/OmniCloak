
self.onmessage = async (event) => {
    const { file } = event.data;

    try {
        const imageBitmap = await createImageBitmap(file);
        const canvas = new OffscreenCanvas(imageBitmap.width, imageBitmap.height);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
            throw new Error('Could not get OffscreenCanvas context.');
        }
        ctx.drawImage(imageBitmap, 0, 0);
        const imageData = ctx.getImageData(0, 0, imageBitmap.width, imageBitmap.height);
        
        self.postMessage({ imageData }, [imageData.data.buffer]);

    } catch (error) {
        self.postMessage({ error: 'Failed to process image file.' });
    }
};
