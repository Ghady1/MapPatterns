/**
 * API client for communicating with the backend.
 */

import type {
  UploadResponse,
  AnalyzeRequest,
  AnalyzeResponse,
  ProcessRequest,
  ProcessResponse,
  JobStatusResponse,
} from './types'

// Backend URL - use environment variable or fallback to localhost
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'

class ApiError extends Error {
  status: number
  
  constructor(message: string, status: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

async function handleResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ detail: 'Unknown error' }))
    throw new ApiError(errorData.detail || 'Request failed', response.status)
  }
  return response.json()
}

/**
 * Upload an image file.
 */
export async function uploadImage(file: File): Promise<UploadResponse> {
  const formData = new FormData()
  formData.append('file', file)

  const response = await fetch(`${API_BASE_URL}/api/upload`, {
    method: 'POST',
    body: formData,
  })

  return handleResponse<UploadResponse>(response)
}

/**
 * Analyze an uploaded image to detect color regions.
 */
export async function analyzeImage(request: AnalyzeRequest): Promise<AnalyzeResponse> {
  const response = await fetch(`${API_BASE_URL}/api/analyze`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(request),
  })

  return handleResponse<AnalyzeResponse>(response)
}

/**
 * Process image with pattern assignments.
 */
export async function processImage(request: ProcessRequest): Promise<ProcessResponse> {
  const response = await fetch(`${API_BASE_URL}/api/process`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(request),
  })

  return handleResponse<ProcessResponse>(response)
}

/**
 * Get job status.
 */
export async function getJobStatus(jobId: string): Promise<JobStatusResponse> {
  const response = await fetch(`${API_BASE_URL}/api/status/${jobId}`)
  return handleResponse<JobStatusResponse>(response)
}

/**
 * Get the full URL for an image path from the backend.
 */
export function getImageUrl(path: string | null): string | null {
  if (!path) return null
  // If path is already absolute URL, return as is
  if (path.startsWith('http')) return path
  // Otherwise, prepend backend URL
  return `${API_BASE_URL}${path}`
}

/**
 * Download the processed image.
 */
export async function downloadImage(jobId: string): Promise<Blob> {
  const response = await fetch(`${API_BASE_URL}/api/download/${jobId}`)
  
  if (!response.ok) {
    throw new ApiError('Download failed', response.status)
  }
  
  return response.blob()
}

/**
 * Download the generated legend image.
 */
export async function downloadLegend(jobId: string): Promise<Blob> {
  const response = await fetch(`${API_BASE_URL}/api/download/${jobId}/legend`)
  
  if (!response.ok) {
    throw new ApiError('Legend download failed', response.status)
  }
  
  return response.blob()
}

export async function downloadMeaningLegend(jobId: string): Promise<Blob> {
  const response = await fetch(`${API_BASE_URL}/api/download/${jobId}/meaning-legend`)

  if (!response.ok) {
    throw new ApiError('Meaning legend download failed', response.status)
  }

  return response.blob()
}

/**
 * Trigger download of a blob as a file.
 */
export function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

export { ApiError }
