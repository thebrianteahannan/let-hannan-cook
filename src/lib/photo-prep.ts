const IMAGE_NAME = /\.(jpe?g|png|webp|gif|heic|heif)$/i;

export function isImageFile(file: File) {
  return file.type.startsWith("image/") || IMAGE_NAME.test(file.name);
}

export function openFilePicker(onFiles: (files: FileList | null) => void, opts?: { multiple?: boolean; camera?: boolean }) {
  const input = document.createElement("input");
  input.type = "file";
  if (opts?.multiple) input.multiple = true;
  if (opts?.camera) input.setAttribute("capture", "environment");
  input.style.cssText = "position:fixed;left:0;top:0;width:0;height:0;opacity:0";
  input.addEventListener(
    "change",
    () => {
      onFiles(input.files);
      input.remove();
    },
    { once: true },
  );
  document.body.appendChild(input);
  input.click();
}

function loadImage(file: File) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Could not read photo"));
    };
    img.src = url;
  });
}

function canvasToFile(canvas: HTMLCanvasElement, name: string) {
  return new Promise<File>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error("Could not prepare photo"));
          return;
        }
        resolve(new File([blob], name, { type: "image/jpeg" }));
      },
      "image/jpeg",
      0.86,
    );
  });
}

function draw(img: HTMLImageElement, sx: number, sy: number, sw: number, sh: number, maxEdge: number) {
  const scale = Math.min(1, maxEdge / Math.max(sw, sh));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(sw * scale));
  canvas.height = Math.max(1, Math.round(sh * scale));
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not prepare photo");
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
  return canvas;
}

export async function preparePantryPhotos(files: File[]) {
  const photos: File[] = [];
  const tiles: File[] = [];
  for (const [i, file] of files.entries()) {
    const img = await loadImage(file);
    photos.push(await canvasToFile(draw(img, 0, 0, img.width, img.height, 1600), `photo-${i}.jpg`));
    const rows = img.height > img.width * 1.05 ? 3 : 2;
    const overlap = Math.round(img.height * 0.08);
    for (let row = 0; row < rows; row += 1) {
      const y = Math.max(0, Math.round((img.height * row) / rows) - overlap);
      const h = Math.min(img.height - y, Math.round(img.height / rows) + overlap * 2);
      tiles.push(await canvasToFile(draw(img, 0, y, img.width, h, 1400), `tile-${i}-${row}.jpg`));
    }
  }
  return { photos, tiles };
}
