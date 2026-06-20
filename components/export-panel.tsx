'use client'

import { motion } from 'framer-motion'
import { Download, FileImage, Check, Settings2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Spinner } from '@/components/ui/spinner'

interface ExportPanelProps {
  downloadUrl: string | null
  legendUrl: string | null
  isExporting: boolean
  onExport: () => void
  onExportLegend: () => void
  onAdjustSettings: () => void
  onStartOver: () => void
}

export function ExportPanel({
  downloadUrl,
  legendUrl,
  isExporting,
  onExport,
  onExportLegend,
  onAdjustSettings,
  onStartOver,
}: ExportPanelProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileImage className="h-5 w-5" />
            Export Your Map
          </CardTitle>
          <CardDescription>
            Download your converted map as a high-quality PNG file ready for printing.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {downloadUrl ? (
            <div className="rounded-lg border border-border bg-muted/50 p-4 text-center">
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 200, damping: 15 }}
                className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary mb-3"
              >
                <Check className="h-6 w-6" />
              </motion.div>
              <h4 className="font-medium mb-1">Your map is ready!</h4>
              <p className="text-sm text-muted-foreground mb-4">
                High-resolution PNG at 300 DPI
              </p>
              <div className="flex flex-col sm:flex-row gap-2 justify-center">
                <Button onClick={onExport} disabled={isExporting}>
                  {isExporting ? (
                    <>
                      <Spinner className="mr-2 h-4 w-4" />
                      Downloading...
                    </>
                  ) : (
                    <>
                      <Download className="mr-2 h-4 w-4" />
                      Download PNG
                    </>
                  )}
                </Button>
                <Button variant="secondary" onClick={onExportLegend} disabled={isExporting || !legendUrl}>
                  <Download className="mr-2 h-4 w-4" />
                  Download Legend
                </Button>
                <Button variant="outline" onClick={onAdjustSettings} disabled={isExporting}>
                  <Settings2 className="mr-2 h-4 w-4" />
                  Adjust Settings
                </Button>
                <Button variant="outline" onClick={onStartOver}>
                  Convert Another Map
                </Button>
              </div>
            </div>
          ) : (
            <div className="rounded-lg border border-dashed border-border p-8 text-center">
              <p className="text-sm text-muted-foreground">
                Apply patterns to your map first, then you can export it here.
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  )
}
