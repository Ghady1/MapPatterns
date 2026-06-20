'use client'

import { motion } from 'framer-motion'
import type { ColorGroup, PatternType } from '@/lib/types'
import { PATTERN_OPTIONS } from '@/lib/types'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { PatternSwatch } from '@/components/pattern-swatch'

interface ColorGroupCardProps {
  colorGroup: ColorGroup
  index: number
  onPatternChange: (pattern: PatternType) => void
  onDensityChange: (density: number) => void
  onStrokeWidthChange: (strokeWidth: number) => void
  onIgnoredChange: (ignored: boolean) => void
}

export function ColorGroupCard({
  colorGroup,
  index,
  onPatternChange,
  onDensityChange,
  onStrokeWidthChange,
  onIgnoredChange,
}: ColorGroupCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05 }}
      className="rounded-lg border border-border bg-card p-4"
    >
      {/* Color preview and info */}
      <div className="flex items-center gap-3 mb-4">
        <div
          className="h-10 w-10 rounded-lg border border-border flex-shrink-0"
          style={{ backgroundColor: colorGroup.color_hex }}
        />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium truncate">
            {colorGroup.color_name || 'Unknown Color'}
          </p>
          <p className="text-xs text-muted-foreground">
            {colorGroup.color_hex} &middot; {colorGroup.percentage.toFixed(1)}%
          </p>
        </div>
      </div>

      {/* Pattern selector */}
      <div className="space-y-4">
        <div className="flex items-center justify-between rounded-md bg-muted/40 px-3 py-2">
          <Label className="text-xs text-muted-foreground">Make white</Label>
          <Switch
            checked={colorGroup.is_ignored}
            onCheckedChange={onIgnoredChange}
          />
        </div>

        <div className="space-y-2">
          <Label className="text-xs text-muted-foreground">Pattern</Label>
          <Select
            value={colorGroup.pattern}
            onValueChange={(value) => onPatternChange(value as PatternType)}
            disabled={colorGroup.is_ignored}
          >
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Select pattern" />
            </SelectTrigger>
            <SelectContent>
              {PATTERN_OPTIONS.map((option) => (
                <SelectItem key={option.type} value={option.type}>
                  <div className="flex items-center gap-2">
                    <PatternSwatch pattern={option.type} className="h-6 w-9" />
                    <span>{option.label}</span>
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Density slider */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label className="text-xs text-muted-foreground">Density</Label>
            <span className="text-xs text-muted-foreground">
              {Math.round(colorGroup.density * 100)}%
            </span>
          </div>
          <Slider
            value={[colorGroup.density]}
            onValueChange={([value]) => onDensityChange(value)}
            min={0.1}
            max={1}
            step={0.05}
            className="w-full"
            disabled={colorGroup.is_ignored}
          />
        </div>

        {/* Stroke width slider */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label className="text-xs text-muted-foreground">Stroke Width</Label>
            <span className="text-xs text-muted-foreground">
              {colorGroup.stroke_width.toFixed(1)}px
            </span>
          </div>
          <Slider
            value={[colorGroup.stroke_width]}
            onValueChange={([value]) => onStrokeWidthChange(value)}
            min={0.5}
            max={10}
            step={0.5}
            className="w-full"
            disabled={colorGroup.is_ignored}
          />
        </div>
      </div>
    </motion.div>
  )
}
