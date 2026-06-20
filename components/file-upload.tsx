'use client'

import { useCallback, useState } from 'react'
import { type FileRejection, useDropzone } from 'react-dropzone'
import { motion, AnimatePresence } from 'framer-motion'
import { Upload, Image as ImageIcon, X, AlertCircle } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'

interface FileUploadProps {
  onFileSelect: (file: File) => void
  isUploading: boolean
  error?: string | null
  accept?: Record<string, string[]>
  maxSize?: number
}

export function FileUpload({
  onFileSelect,
  isUploading,
  error,
  accept = {
    'image/png': ['.png'],
    'image/jpeg': ['.jpg', '.jpeg'],
  },
  maxSize = 10 * 1024 * 1024, // 10MB
}: FileUploadProps) {
  const [preview, setPreview] = useState<string | null>(null)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [localError, setLocalError] = useState<string | null>(null)

  const onDrop = useCallback(
    (acceptedFiles: File[], rejectedFiles: FileRejection[]) => {
      setLocalError(null)

      if (rejectedFiles.length > 0) {
        const err = rejectedFiles[0].errors[0]
        setLocalError(err.message)
        return
      }

      if (acceptedFiles.length > 0) {
        const file = acceptedFiles[0]
        setSelectedFile(file)

        // Create preview
        const reader = new FileReader()
        reader.onload = () => {
          setPreview(reader.result as string)
        }
        reader.readAsDataURL(file)
      }
    },
    []
  )

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept,
    maxSize,
    multiple: false,
  })

  const handleUpload = () => {
    if (selectedFile) {
      onFileSelect(selectedFile)
    }
  }

  const clearSelection = () => {
    setSelectedFile(null)
    setPreview(null)
    setLocalError(null)
  }

  const displayError = error || localError

  return (
    <div className="w-full max-w-2xl mx-auto">
      <AnimatePresence mode="wait">
        {!preview ? (
          <motion.div
            key="dropzone"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
          >
            <div
              {...getRootProps()}
              className={cn(
                'relative flex cursor-pointer flex-col items-center justify-center rounded-[2rem] border-2 border-dashed bg-card/85 p-12 shadow-sm transition-all',
                isDragActive
                  ? 'border-primary bg-primary/10'
                  : 'border-border hover:border-accent/60 hover:bg-secondary/50',
                displayError && 'border-destructive'
              )}
            >
              <input {...getInputProps()} />
              
              <motion.div
                animate={{ scale: isDragActive ? 1.1 : 1 }}
                className="mb-4 flex h-16 w-16 items-center justify-center rounded-3xl bg-secondary"
              >
                <Upload className="h-8 w-8 text-secondary-foreground" />
              </motion.div>

              <h3 className="text-lg font-medium mb-2 text-balance text-center">
                {isDragActive ? 'Drop your map here' : 'Upload your colored map'}
              </h3>
              
              <p className="text-sm text-muted-foreground text-center mb-4">
                Drag and drop or click to select
              </p>
              
              <p className="text-xs text-muted-foreground">
                PNG, JPG up to 10MB
              </p>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="preview"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden rounded-[2rem] border border-border bg-card shadow-sm"
          >
            <div className="relative aspect-video bg-muted">
              <img
                src={preview}
                alt="Selected map preview"
                className="w-full h-full object-contain"
              />
              <Button
                variant="secondary"
                size="icon"
                className="absolute top-3 right-3 h-8 w-8"
                onClick={clearSelection}
                disabled={isUploading}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
            
            <div className="p-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-secondary">
                  <ImageIcon className="h-5 w-5 text-muted-foreground" />
                </div>
                <div>
                  <p className="text-sm font-medium truncate max-w-[200px]">
                    {selectedFile?.name}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {selectedFile && formatFileSize(selectedFile.size)}
                  </p>
                </div>
              </div>
              
              <Button onClick={handleUpload} disabled={isUploading}>
                {isUploading ? (
                  <>
                    <Spinner className="mr-2 h-4 w-4" />
                    Uploading...
                  </>
                ) : (
                  'Upload & Analyze'
                )}
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {displayError && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="mt-4"
          >
            <div className="flex items-center gap-2 rounded-lg bg-destructive/10 px-4 py-3 text-sm text-destructive">
              <AlertCircle className="h-4 w-4 flex-shrink-0" />
              <p>{displayError}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}
