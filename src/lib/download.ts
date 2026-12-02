import { apiClient } from "./api-client";

function extractFilenameFromDisposition(
  dispositionHeader: string | undefined,
  fallbackFilename: string
): string {
  if (!dispositionHeader) return fallbackFilename;

  // Match filename="..." or filename*=UTF-8''...
  const utf8Match = dispositionHeader.match(/filename\*=UTF-8''([^;]+)/i);
  if (utf8Match?.[1]) {
    try {
      return decodeURIComponent(utf8Match[1].trim());
    } catch {
      return utf8Match[1].trim();
    }
  }

  const asciiMatch = dispositionHeader.match(/filename="?([^";]+)"?/i);
  if (asciiMatch?.[1]) {
    return asciiMatch[1].trim();
  }

  return fallbackFilename;
}

export async function downloadAuthenticatedReport(
  endpointPath: string,
  fallbackFilename: string,
  params?: Record<string, string | undefined>
): Promise<void> {
  const response = await apiClient.get<Blob>(endpointPath, {
    params,
    responseType: "blob",
  });

  const filename = extractFilenameFromDisposition(
    response.headers["content-disposition"],
    fallbackFilename
  );

  const blobUrl = window.URL.createObjectURL(response.data);
  const anchor = document.createElement("a");
  anchor.href = blobUrl;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();

  // Release object URL after browser initiates download
  setTimeout(() => {
    window.URL.revokeObjectURL(blobUrl);
  }, 1500);
}