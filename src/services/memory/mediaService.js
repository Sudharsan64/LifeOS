import { launchImageLibrary } from 'react-native-image-picker';

const createPhotoId = (index) => `photo-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 8)}`;

export const chooseMemoryPhotos = async () => {
  const result = await launchImageLibrary({
    mediaType: 'photo',
    selectionLimit: 6,
    quality: 0.9,
    includeExtra: false,
  });

  if (result.didCancel) return [];
  if (result.errorCode) throw new Error(result.errorMessage || 'Unable to select photos.');

  return (result.assets || [])
    .filter((asset) => asset.uri)
    .map((asset, index) => ({
      id: createPhotoId(index),
      uri: asset.uri,type:asset.type,fileSize:asset.fileSize,
      fileName: asset.fileName || `Memory photo ${index + 1}`,
      width: asset.width || null,
      height: asset.height || null,
    }));
};

/**
 * Creates a local AI-video storyboard. Rendering a real MP4 happens only
 * after a user chooses and connects a video-generation provider, because it
 * requires securely uploading the selected personal photos to that provider.
 */
export const buildMemoryVideoStoryboard = (memory, partnerName) => {
  const title = memory.title || 'A special memory';
  const date = memory.date || 'this day';
  const who = partnerName ? ` featuring ${partnerName}` : '';
  const photoCount = memory.photos?.length || 0;

  return {
    status: 'storyboard_ready',
    style: 'Warm cinematic montage',
    durationSeconds: Math.max(8, Math.min(20, photoCount * 3)),
    createdAt: new Date().toISOString(),
    prompt: `Create a warm, tasteful ${Math.max(8, Math.min(20, photoCount * 3))}-second cinematic memory reel for "${title}" on ${date}${who}. Use gentle movement between the ${photoCount} selected personal photos, soft natural light, and no text overlays. ${memory.caption ? `Context: ${memory.caption}` : ''}`,
  };
};
