import { apiClient } from "@/lib/api-client";
import type {
  CadCategory,
  CadCommitUploadRequest,
  CadDocumentOut,
  CadSignUploadResponse,
  CadSubFolder,
  DuplicateCadWarningOut,
} from "@/types/cad_storgae";

export function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB", "TB"];
  const idx = Math.min(
    units.length - 1,
    Math.floor(Math.log(bytes) / Math.log(1024))
  );
  const value = bytes / Math.pow(1024, idx);
  return `${value >= 10 || idx === 0 ? value.toFixed(1) : value.toFixed(2)} ${units[idx]}`;
}

/**
 * Computes SHA-256 hex digest in the browser via Web Crypto API
 * (skips hashing for huge >150MB files so UI stays instantaneous).
 */
export async function computeFileSha256(file: File): Promise<string | null> {
  if (typeof window === "undefined" || !window.crypto?.subtle) return null;
  if (file.size > 150 * 1024 * 1024) return null;

  try {
    const buffer = await file.arrayBuffer();
    const hashBuffer = await window.crypto.subtle.digest("SHA-256", buffer);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
  } catch {
    return null;
  }
}

interface CloudinaryUploadResult {
  public_id: string;
  resource_type: "raw" | "image" | "auto";
  secure_url: string;
  version?: string | number;
  signature?: string;
  bytes?: number;
}

function sendDirectToCloudinary(
  file: File,
  signed: CadSignUploadResponse,
  onProgress?: (percent: number) => void
): Promise<CloudinaryUploadResult> {
  return new Promise((resolve, reject) => {
    // Strip folder prefix from public_id because Cloudinary prepends `folder` automatically
    const leafPublicId = signed.public_id.startsWith(`${signed.folder}/`)
      ? signed.public_id.slice(signed.folder.length + 1)
      : signed.public_id;

    const formData = new FormData();
    formData.append("file", file);
    formData.append("api_key", signed.api_key);
    formData.append("timestamp", String(signed.timestamp));
    formData.append("signature", signed.signature);
    formData.append("folder", signed.folder);
    formData.append("public_id", leafPublicId);
    formData.append("type", signed.delivery_type || "upload");

    const xhr = new XMLHttpRequest();
    xhr.open("POST", signed.upload_url, true);

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) {
        const pct = Math.min(99, Math.round((event.loaded / event.total) * 100));
        onProgress(pct);
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const parsed = JSON.parse(xhr.responseText) as CloudinaryUploadResult;
          onProgress?.(100);
          resolve(parsed);
        } catch {
          reject(new Error("Invalid response received from Cloudinary CDN."));
        }
      } else {
        try {
          const errJson = JSON.parse(xhr.responseText);
          reject(
            new Error(
              errJson?.error?.message ||
                `Cloudinary upload failed (HTTP ${xhr.status}).`
            )
          );
        } catch {
          reject(new Error(`Cloudinary upload failed (HTTP ${xhr.status}).`));
        }
      }
    };

    xhr.onerror = () => {
      reject(new Error("Network error while streaming CAD file to Cloudinary."));
    };

    xhr.send(formData);
  });
}

export interface DirectCadUploadParams {
  projectId: string;
  file: File;
  category: CadCategory;
  productId: string;
  partId?: string | null;
  subFolder: CadSubFolder;
  gateNumber: number;
  linkedRequirementId?: string | null;
  linkedDmpActivityId?: string | null;
  remarks?: string | null;
  onStageChange?: (stage: "HASHING" | "SIGNING" | "UPLOADING" | "COMMITTING") => void;
  onProgress?: (percent: number) => void;
  onDuplicateDetected?: (dup: DuplicateCadWarningOut) => void;
}

/**
 * End-to-end zero-backend-bottleneck CAD upload:
 * 1. Computes SHA-256 fingerprint in browser
 * 2. Requests short-lived signature from FastAPI
 * 3. Streams binary directly to Cloudinary with live XHR progress
 * 4. Commits versioned metadata into PostgreSQL & invalidates Redis cache
 */
export async function uploadCadDirectlyToVault(
  params: DirectCadUploadParams
): Promise<CadDocumentOut> {
  params.onStageChange?.("HASHING");
  const sha256 = await computeFileSha256(params.file);

  params.onStageChange?.("SIGNING");
  const { data: signed } = await apiClient.post<CadSignUploadResponse>(
    `/projects/${params.projectId}/cad/sign-upload`,
    {
      category: params.category,
      product_id: params.productId,
      part_id: params.category === "PART" ? params.partId : null,
      sub_folder: params.subFolder,
      file_name: params.file.name,
      file_size_bytes: params.file.size,
      sha256_checksum: sha256,
    }
  );

  if (signed.duplicate_match && params.onDuplicateDetected) {
    params.onDuplicateDetected(signed.duplicate_match);
  }

  params.onStageChange?.("UPLOADING");
  params.onProgress?.(2);
  const cloudRes = await sendDirectToCloudinary(
    params.file,
    signed,
    params.onProgress
  );

  params.onStageChange?.("COMMITTING");
  const commitPayload: CadCommitUploadRequest = {
    category: params.category,
    product_id: params.productId,
    part_id: params.category === "PART" ? params.partId : null,
    sub_folder: params.subFolder,
    file_name: params.file.name,
    file_size_bytes: cloudRes.bytes || params.file.size,
    sha256_checksum: sha256,
    cloudinary_public_id: cloudRes.public_id,
    cloudinary_resource_type: cloudRes.resource_type || signed.resource_type,
    cloudinary_secure_url: cloudRes.secure_url,
    cloudinary_version:
      cloudRes.version !== undefined ? String(cloudRes.version) : null,
    cloudinary_signature: cloudRes.signature || null,
    gate_number: params.gateNumber,
    linked_requirement_id: params.linkedRequirementId || null,
    linked_dmp_activity_id: params.linkedDmpActivityId || null,
    remarks: params.remarks || null,
  };

  const { data: committedDoc } = await apiClient.post<CadDocumentOut>(
    `/projects/${params.projectId}/cad/commit`,
    commitPayload
  );

  return committedDoc;
}