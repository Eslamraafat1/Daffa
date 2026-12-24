import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
/** 1600px on the long side at 80% keeps a document readable and an upload small on a weak signal. EXIF, including GPS, is dropped. */
export async function shrink(uri: string, width: number, height: number): Promise<string> {
  const c = ImageManipulator.manipulate(uri), long = Math.max(width, height);
  if (long > 1600) c.resize({ width: Math.round((width * 1600) / long), height: Math.round((height * 1600) / long) });
  return (await (await c.renderAsync()).saveAsync({ compress: 0.8, format: SaveFormat.JPEG })).uri;
}
