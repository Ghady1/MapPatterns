/**
 * Frontend types matching backend API schemas.
 */

export type PatternType =
  | 'solid'
  | 'horizontal_lines'
  | 'vertical_lines'
  | 'diagonal_lines_forward'
  | 'diagonal_lines_backward'
  | 'crosshatch_grid'
  | 'diagonal_crosshatch'
  | 'fine_dots'
  | 'sparse_dots'
  | 'dashes'
  | 'bricks'
  | 'checkerboard'
  | 'zigzag'

export type JobStatus = 'pending' | 'processing' | 'completed' | 'failed'

export interface ColorGroup {
  id: string
  color_hex: string
  color_name: string | null
  pixel_count: number
  percentage: number
  pattern: PatternType
  density: number
  stroke_width: number
  is_ignored: boolean
  meaning?: string | null
}

export interface LegendEntry {
  color_hex: string
  meaning: string
  matched_color_group_id: string | null
}

export interface UploadResponse {
  job_id: string
  original_image_url: string
  uploaded_at: string
  width: number
  height: number
  file_size: number
  message: string
}

export interface AnalyzeRequest {
  job_id: string
  num_colors: number
}

export interface AnalyzeResponse {
  job_id: string
  color_groups: ColorGroup[]
  preview_url: string
  analysis_time_ms: number
  detected_color_count: number | null
  timings_ms?: Record<string, number> | null
  legend_detected: boolean
  input_legend_entries: LegendEntry[]
}

export interface ProcessRequest {
  job_id: string
  color_groups: ColorGroup[]
  border_width: number
  preserve_text: boolean
  output_dpi: number
  input_legend_entries?: LegendEntry[]
}

export interface ProcessResponse {
  job_id: string
  status: JobStatus
  preview_url: string | null
  download_url: string | null
  legend_url: string | null
  meaning_legend_url: string | null
  revision: number | null
  processing_time_ms: number | null
  timings_ms?: Record<string, number> | null
  error_message: string | null
}

export interface JobStatusResponse {
  job_id: string
  status: JobStatus
  progress: number
  current_step: string | null
  preview_url: string | null
  download_url: string | null
  error_message: string | null
  created_at: string
  updated_at: string
}

// Pattern display info for UI
export interface PatternInfo {
  type: PatternType
  label: string
  description: string
}

export const PATTERN_OPTIONS: PatternInfo[] = [
  {
    type: 'horizontal_lines',
    label: 'Horizontal Lines',
    description: 'Even horizontal hatch lines',
  },
  {
    type: 'vertical_lines',
    label: 'Vertical Lines',
    description: 'Even vertical hatch lines',
  },
  {
    type: 'diagonal_lines_forward',
    label: 'Diagonal / Lines',
    description: 'Forward diagonal hatch lines',
  },
  {
    type: 'diagonal_lines_backward',
    label: 'Diagonal \\\\ Lines',
    description: 'Backward diagonal hatch lines',
  },
  {
    type: 'crosshatch_grid',
    label: 'Grid Crosshatch',
    description: 'Balanced horizontal and vertical grid',
  },
  {
    type: 'diagonal_crosshatch',
    label: 'Diagonal Crosshatch',
    description: 'Balanced X hatch lines',
  },
  {
    type: 'fine_dots',
    label: 'Fine Dots',
    description: 'Small stippled dots',
  },
  {
    type: 'sparse_dots',
    label: 'Sparse Dots',
    description: 'Larger sparse stipple',
  },
  {
    type: 'dashes',
    label: 'Dashes',
    description: 'Broken horizontal hatch marks',
  },
  {
    type: 'bricks',
    label: 'Bricks',
    description: 'Offset running-bond rectangles',
  },
  {
    type: 'checkerboard',
    label: 'Checkerboard',
    description: 'Alternating grid squares',
  },
  {
    type: 'zigzag',
    label: 'Zigzag',
    description: 'Angular wavy hatch lines',
  },
]

// App state for multi-step flow
export type AppStep = 'upload' | 'analyze' | 'edit' | 'export'

export interface AppState {
  step: AppStep
  jobId: string | null
  originalImageUrl: string | null
  colorGroups: ColorGroup[]
  previewUrl: string | null
  downloadUrl: string | null
  legendUrl: string | null
  meaningLegendUrl: string | null
  inputLegendEntries: LegendEntry[]
  isProcessing: boolean
  error: string | null
}

export const initialAppState: AppState = {
  step: 'upload',
  jobId: null,
  originalImageUrl: null,
  colorGroups: [],
  previewUrl: null,
  downloadUrl: null,
  legendUrl: null,
  meaningLegendUrl: null,
  inputLegendEntries: [],
  isProcessing: false,
  error: null,
}
