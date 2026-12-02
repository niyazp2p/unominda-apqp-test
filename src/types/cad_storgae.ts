export type CadCategory = "PRODUCT" | "PART";

export type CadSubFolder =
  | "product_cad"
  | "3d_models"
  | "2d_drawings"
  | "validation_reports";

export type CadPartType =
  | "3D_COMPONENT"
  | "SUB_ASSEMBLY"
  | "SHEET_METAL"
  | "PLASTIC_MOLD"
  | "BOUGHT_OUT";

export type CadDocStatus = "DRAFT" | "UNDER_REVIEW" | "RELEASED" | "OBSOLETE";

export interface CadProductCreateRequest {
  product_code?: string | null;
  product_name: string;
  umkl_code?: string | null;
  customer_product_number?: string | null;
  description?: string | null;
}

export interface CadPartCreateRequest {
  part_number: string;
  part_name: string;
  part_type?: CadPartType;
  description?: string | null;
  assigned_engineer_id?: string | null;
}

export interface CadSignUploadRequest {
  category: CadCategory;
  product_id: string;
  part_id?: string | null;
  sub_folder: CadSubFolder;
  file_name: string;
  file_size_bytes: number;
  sha256_checksum?: string | null;
}

export interface DuplicateCadWarningOut {
  doc_id: string;
  doc_code: string;
  file_name: string;
  revision_label: string;
  uploaded_at: string;
}

export interface CadSignUploadResponse {
  upload_url: string;
  cloud_name: string;
  api_key: string;
  timestamp: number;
  signature: string;
  folder: string;
  public_id: string;
  resource_type: "raw" | "image" | "auto";
  delivery_type: string;
  next_revision_number: number;
  next_revision_label: string;
  duplicate_match: DuplicateCadWarningOut | null;
}

export interface CadCommitUploadRequest {
  category: CadCategory;
  product_id: string;
  part_id?: string | null;
  sub_folder: CadSubFolder;
  file_name: string;
  file_size_bytes: number;
  sha256_checksum?: string | null;
  cloudinary_public_id: string;
  cloudinary_resource_type: "raw" | "image" | "auto";
  cloudinary_secure_url: string;
  cloudinary_version?: string | null;
  cloudinary_signature?: string | null;
  gate_number: number;
  linked_requirement_id?: string | null;
  linked_dmp_activity_id?: string | null;
  remarks?: string | null;
}

export interface CadDocumentOut {
  id: string;
  project_id: string;
  category: CadCategory | string;
  product_id: string;
  product_code: string;
  product_name: string;
  part_id: string | null;
  part_number: string | null;
  part_name: string | null;
  sub_folder: CadSubFolder | string;
  doc_code: string;
  file_name: string;
  cad_format: string;
  revision_number: number;
  revision_label: string;
  is_latest_revision: boolean;
  status: CadDocStatus | string;
  gate_number: number;
  file_size_bytes: number;
  sha256_checksum: string | null;
  cloudinary_public_id: string;
  cloudinary_resource_type: string;
  uploaded_by_id: string;
  uploaded_by_name: string;
  approved_by_id: string | null;
  approved_by_name: string | null;
  approved_at: string | null;
  linked_requirement_id: string | null;
  linked_dmp_activity_id: string | null;
  remarks: string | null;
  created_at: string;
  updated_at: string;
}

export interface PaginatedCadDocumentsResponse {
  items: CadDocumentOut[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface CadSignedDownloadResponse {
  doc_id: string;
  doc_code: string;
  file_name: string;
  cad_format: string;
  revision_label: string;
  download_url: string;
  expires_in_seconds: number;
}

export interface CadPartTreeNode {
  id: string;
  product_id: string;
  part_number: string;
  part_name: string;
  part_type: CadPartType | string;
  cloudinary_folder_path: string;
  assigned_engineer_id: string | null;
  assigned_engineer_name: string | null;
  sub_folders: CadSubFolder[];
  document_count: number;
  latest_revision_count: number;
  total_size_bytes: number;
  created_at: string;
}

export interface CadProductTreeNode {
  id: string;
  project_id: string;
  product_code: string;
  product_name: string;
  umkl_code: string | null;
  customer_product_number: string | null;
  cloudinary_folder_path: string;
  product_level_doc_count: number;
  total_doc_count: number;
  total_size_bytes: number;
  parts: CadPartTreeNode[];
  created_at: string;
}

export interface ProjectCadTreeResponse {
  project_id: string;
  project_code: string;
  plant_location: string;
  customer_name: string;
  model_name: string;
  root_cloudinary_path: string;
  total_products: number;
  total_parts: number;
  total_documents: number;
  total_storage_bytes: number;
  cached: boolean;
  products: CadProductTreeNode[];
}

export interface StorageBucketMetric {
  key: string;
  label: string;
  file_count: number;
  total_bytes: number;
  total_mb: number;
  percentage_of_used: number;
}

export interface ProjectStorageUsageOut {
  project_id: string;
  project_code: string;
  customer_name: string;
  model_name: string;
  plant_location: string;
  product_count: number;
  part_count: number;
  file_count: number;
  total_bytes: number;
  total_mb: number;
}

export interface StorageAnalyticsResponse {
  plant_scope: string;
  total_files: number;
  latest_revision_files: number;
  archived_revision_files: number;
  total_used_bytes: number;
  total_used_mb: number;
  total_used_gb: number;
  quota_gb: number;
  quota_used_percentage: number;
  by_category: StorageBucketMetric[];
  by_format: StorageBucketMetric[];
  by_plant: StorageBucketMetric[];
  by_status: StorageBucketMetric[];
  top_projects: ProjectStorageUsageOut[];
}