'use client'

import { motion } from 'framer-motion'
import { RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'

interface ImagePreviewProps {
  originalUrl: string | null
  processedUrl: string | null
  isProcessing: boolean
  onReprocess?: () => void
}

export function ImagePreview({
  originalUrl,
  processedUrl,
  isProcessing,
  onReprocess,
}: ImagePreviewProps) {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium text-muted-foreground">Preview</h3>
        {onReprocess && processedUrl && !isProcessing && (
          <Button variant="ghost" size="sm" onClick={onReprocess}>
            <RefreshCw className="mr-2 h-3 w-3" />
            Reprocess
          </Button>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {/* Original Image */}
        <div className="space-y-2">
          <p className="text-xs text-muted-foreground">Original</p>
          <div className="aspect-video rounded-lg border border-border bg-muted overflow-hidden">
            {originalUrl ? (
              <motion.img
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                src={originalUrl}
                alt="Original map"
                className="w-full h-full object-contain"
              />
            ) : (
              <Skeleton className="w-full h-full" />
            )}
          </div>
        </div>

        {/* Processed Image */}
        <div className="space-y-2">
          <p className="text-xs text-muted-foreground">
            {isProcessing ? 'Processing...' : 'Processed'}
          </p>
          <div className="aspect-video rounded-lg border border-border bg-muted overflow-hidden relative">
            {isProcessing ? (
              <div className="absolute inset-0 flex items-center justify-center">
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                >
                  <RefreshCw className="h-8 w-8 text-muted-foreground" />
                </motion.div>
              </div>
            ) : processedUrl ? (
              <motion.img
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                src={processedUrl}
                alt="Processed map"
                className="w-full h-full object-contain"
              />
            ) : originalUrl ? (
              <div className="absolute inset-0 flex items-center justify-center">
                <p className="text-sm text-muted-foreground">
                  Click &ldquo;Apply Patterns&rdquo; to process
                </p>
              </div>
            ) : (
              <Skeleton className="w-full h-full" />
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
