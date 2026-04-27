import {
    getDownloadURL,
    getStorage,
    putFile,
    ref,
} from "@react-native-firebase/storage";

/**
 * Uploads a local image file to Firebase Storage under visits/{uid}/
 * and returns the public download URL.
 *
 * @param uid       - The authenticated user's UID
 * @param localUri  - Local file URI from expo-image-picker (file:///...)
 * @param onProgress - Optional progress callback (0-100)
 */
export async function uploadVisitPhoto(
  uid: string,
  localUri: string,
  onProgress?: (percent: number) => void,
): Promise<string> {
  const filename = `${Date.now()}.jpg`;
  const storageRef = ref(getStorage(), `visits/${uid}/${filename}`);
  const task = putFile(storageRef, localUri);

  if (onProgress) {
    task.on("state_changed", (snap) => {
      const pct = Math.round((snap.bytesTransferred / snap.totalBytes) * 100);
      onProgress(pct);
    });
  }

  await task;
  return getDownloadURL(storageRef);
}
