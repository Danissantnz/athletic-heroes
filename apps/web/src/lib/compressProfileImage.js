/**
 * Automatically resizes and compresses any user-selected photo in the browser
 * so heavy phone camera images (up to 15MB) upload quickly and cleanly as crisp
 * square-friendly JPEG avatars (~40–100KB).
 */
export async function compressProfileImage(file, { maxDimension = 512, quality = 0.82, maxInputMB = 15 } = {}) {
  if (!file) throw new Error('No image selected.');

  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose a valid image file (JPG, PNG, or WebP).');
  }

  const maxBytes = maxInputMB * 1024 * 1024;
  if (file.size > maxBytes) {
    throw new Error(`Image is too large (max ${maxInputMB}MB). Please choose a smaller photo.`);
  }

  const dataUrl = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('Could not read the selected image.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Could not decode this image format. Please try a JPG or PNG photo.'));
    image.src = dataUrl;
  });

  // Scale down proportionally to fit within maxDimension x maxDimension
  let { width, height } = img;
  if (width > maxDimension || height > maxDimension) {
    if (width >= height) {
      height = Math.round((height * maxDimension) / width);
      width = maxDimension;
    } else {
      width = Math.round((width * maxDimension) / height);
      height = maxDimension;
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  // Fill white background in case source is a transparent PNG
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, width, height);

  // Encode to JPEG; if still > 180KB, step quality down slightly
  const toBlob = (q) =>
    new Promise((resolve, reject) => {
      canvas.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error('Failed to optimize image.'))),
        'image/jpeg',
        q
      );
    });

  let blob = await toBlob(quality);
  if (blob.size > 180 * 1024) {
    blob = await toBlob(0.7);
  }

  return new File([blob], `avatar-${Date.now()}.jpg`, { type: 'image/jpeg' });
}
