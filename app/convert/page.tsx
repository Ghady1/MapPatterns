"use client";

import { useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, Wand2, Settings2 } from "lucide-react";
import Link from "next/link";

import { Header } from "@/components/header";
import { FileUpload } from "@/components/file-upload";
import { ColorGroupCard } from "@/components/color-group-card";
import { ImagePreview } from "@/components/image-preview";
import { ExportPanel } from "@/components/export-panel";
import { StepIndicator } from "@/components/step-indicator";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";

import type { AppState, PatternType } from "@/lib/types";
import { initialAppState } from "@/lib/types";
import {
  uploadImage,
  analyzeImage,
  processImage,
  downloadImage,
  downloadLegend,
  getImageUrl,
  triggerDownload,
} from "@/lib/api";

export default function ConvertPage() {
  const [state, setState] = useState<AppState>(initialAppState);
  const [borderWidth, setBorderWidth] = useState(1);
  const [numColors, setNumColors] = useState(6);

  const updateState = useCallback((updates: Partial<AppState>) => {
    setState((prev) => ({ ...prev, ...updates }));
  }, []);

  const withCacheBust = useCallback((url: string | null, token: number) => {
    if (!url) return null;
    const separator = url.includes("?") ? "&" : "?";
    return `${url}${separator}v=${token}`;
  }, []);

  const handleFileSelect = async (file: File) => {
    updateState({ isProcessing: true, error: null });

    try {
      // Upload the file
      const uploadResponse = await uploadImage(file);

      updateState({
        jobId: uploadResponse.job_id,
        originalImageUrl: withCacheBust(
          getImageUrl(uploadResponse.original_image_url),
          Date.now(),
        ),
        step: "analyze",
      });

      // Automatically analyze
      const analyzeResponse = await analyzeImage({
        job_id: uploadResponse.job_id,
        num_colors: numColors,
      });

      updateState({
        colorGroups: analyzeResponse.color_groups.map((group) => ({
          ...group,
          density: group.density ?? 1,
          stroke_width: group.stroke_width ?? 1.5,
        })),
        inputLegendEntries: analyzeResponse.input_legend_entries ?? [],
        previewUrl: withCacheBust(
          getImageUrl(analyzeResponse.preview_url),
          Date.now(),
        ),
        step: "edit",
        isProcessing: false,
      });
    } catch (err) {
      updateState({
        error: err instanceof Error ? err.message : "Upload failed",
        isProcessing: false,
      });
    }
  };

  const handlePatternChange = (groupId: string, pattern: PatternType) => {
    updateState({
      colorGroups: state.colorGroups.map((cg) =>
        cg.id === groupId ? { ...cg, pattern } : cg,
      ),
    });
  };

  const handleDensityChange = (groupId: string, density: number) => {
    updateState({
      colorGroups: state.colorGroups.map((cg) =>
        cg.id === groupId ? { ...cg, density } : cg,
      ),
    });
  };

  const handleStrokeWidthChange = (groupId: string, stroke_width: number) => {
    updateState({
      colorGroups: state.colorGroups.map((cg) =>
        cg.id === groupId ? { ...cg, stroke_width } : cg,
      ),
    });
  };

  const handleIgnoredChange = (groupId: string, is_ignored: boolean) => {
    updateState({
      colorGroups: state.colorGroups.map((cg) =>
        cg.id === groupId ? { ...cg, is_ignored } : cg,
      ),
    });
  };

  const handleApplyPatterns = async () => {
    if (!state.jobId) return;

    updateState({
      isProcessing: true,
      error: null,
      downloadUrl: null,
      legendUrl: null,
      meaningLegendUrl: null,
      previewUrl: null,
    });

    try {
      const response = await processImage({
        job_id: state.jobId,
        color_groups: state.colorGroups,
        border_width: borderWidth,
        preserve_text: false,
        output_dpi: 300,
        input_legend_entries: state.inputLegendEntries,
      });

      updateState({
        previewUrl: withCacheBust(
          getImageUrl(response.preview_url),
          response.revision ?? Date.now(),
        ),
        downloadUrl: withCacheBust(
          getImageUrl(response.download_url),
          response.revision ?? Date.now(),
        ),
        legendUrl: withCacheBust(
          getImageUrl(response.legend_url),
          response.revision ?? Date.now(),
        ),
        meaningLegendUrl: withCacheBust(
          getImageUrl(response.meaning_legend_url),
          response.revision ?? Date.now(),
        ),
        step: "export",
        isProcessing: false,
      });
    } catch (err) {
      updateState({
        error: err instanceof Error ? err.message : "Processing failed",
        isProcessing: false,
      });
    }
  };

  const handleExport = async () => {
    if (!state.jobId) return;

    updateState({ isProcessing: true });

    try {
      const blob = await downloadImage(state.jobId);
      triggerDownload(blob, `map_patterns_${state.jobId.slice(0, 8)}.png`);
    } catch (err) {
      updateState({
        error: err instanceof Error ? err.message : "Download failed",
      });
    } finally {
      updateState({ isProcessing: false });
    }
  };

  const handleExportLegend = async () => {
    if (!state.jobId) return;

    updateState({ isProcessing: true });

    try {
      const blob = await downloadLegend(state.jobId);
      triggerDownload(
        blob,
        `map_patterns_legend_${state.jobId.slice(0, 8)}.png`,
      );
    } catch (err) {
      updateState({
        error: err instanceof Error ? err.message : "Legend download failed",
      });
    } finally {
      updateState({ isProcessing: false });
    }
  };

  const handleStartOver = () => {
    setState(initialAppState);
  };

  const handleAdjustSettings = () => {
    updateState({ step: "edit", error: null });
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <main className="topographic-texture container mx-auto px-4 py-8 md:py-10">
        {/* Back link and title */}
        <div className="paper-panel mb-8 rounded-[2rem] p-6 md:p-8">
          <Link
            href="/"
            className="mb-4 inline-flex items-center text-sm font-medium text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Home
          </Link>
          <h1 className="text-3xl font-bold tracking-tight text-balance md:text-4xl">
            Convert Your Map
          </h1>
          <p className="mt-2 max-w-2xl text-muted-foreground">
            Transform colored maps into printable monochrome patterns
          </p>
        </div>

        {/* Step indicator */}
        <div className="mb-8 max-w-2xl">
          <StepIndicator
            currentStep={state.step}
            isProcessing={state.isProcessing}
          />
        </div>

        <AnimatePresence mode="wait">
          {/* Step 1: Upload */}
          {state.step === "upload" && (
            <motion.div
              key="upload"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              transition={{ duration: 0.3 }}
            >
              <div className="paper-panel mb-6 max-w-md space-y-4 rounded-2xl p-5">
                <div>
                  <Label className="mb-2 block text-sm">
                    Number of map colors to detect: {numColors}
                  </Label>
                  <Slider
                    value={[numColors]}
                    onValueChange={([v]) => setNumColors(v)}
                    min={2}
                    max={14}
                    step={1}
                  />
                </div>

                <p className="text-sm text-muted-foreground">
                  Pick the approximate number of color regions in your map
                  before uploading.
                </p>
              </div>
              <FileUpload
                onFileSelect={handleFileSelect}
                isUploading={state.isProcessing}
                error={state.error}
              />
            </motion.div>
          )}

          {/* Step 2-3: Edit & Preview */}
          {(state.step === "analyze" || state.step === "edit") && (
            <motion.div
              key="edit"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              transition={{ duration: 0.3 }}
              className="grid gap-8 lg:grid-cols-[350px_1fr]"
            >
              {/* Sidebar - Color groups */}
              <div className="space-y-6">
                <Card className="border-border/80 bg-card/95">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-lg flex items-center gap-2">
                      <Settings2 className="h-4 w-4" />
                      Pattern Settings
                    </CardTitle>
                    <CardDescription>
                      Assign patterns to each detected color region
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <Label className="text-sm">Border Width</Label>
                        <span className="text-xs text-muted-foreground">
                          {borderWidth}px
                        </span>
                      </div>
                      <Slider
                        value={[borderWidth]}
                        onValueChange={([v]) => setBorderWidth(v)}
                        min={0}
                        max={10}
                        step={0.5}
                      />
                    </div>
                  </CardContent>
                </Card>

                <div className="space-y-3">
                  <h3 className="text-sm font-medium text-muted-foreground">
                    Detected Colors ({state.colorGroups.length})
                  </h3>
                  <ScrollArea className="h-[400px] pr-4">
                    <div className="space-y-3">
                      {state.colorGroups.map((cg, index) => (
                        <ColorGroupCard
                          key={cg.id}
                          colorGroup={cg}
                          index={index}
                          onPatternChange={(p) => handlePatternChange(cg.id, p)}
                          onDensityChange={(d) => handleDensityChange(cg.id, d)}
                          onStrokeWidthChange={(s) =>
                            handleStrokeWidthChange(cg.id, s)
                          }
                          onIgnoredChange={(ignored) =>
                            handleIgnoredChange(cg.id, ignored)
                          }
                        />
                      ))}
                    </div>
                  </ScrollArea>
                </div>

                <Button
                  className="w-full"
                  size="lg"
                  onClick={handleApplyPatterns}
                  disabled={
                    state.isProcessing || state.colorGroups.length === 0
                  }
                >
                  {state.isProcessing ? (
                    <>
                      <Spinner className="mr-2 h-4 w-4" />
                      Processing...
                    </>
                  ) : (
                    <>
                      <Wand2 className="mr-2 h-4 w-4" />
                      Apply Patterns
                    </>
                  )}
                </Button>
              </div>

              {/* Main content - Preview */}
              <div className="space-y-6">
                <ImagePreview
                  originalUrl={state.originalImageUrl}
                  processedUrl={state.previewUrl}
                  isProcessing={state.isProcessing}
                />

                {state.error && (
                  <div className="rounded-lg bg-destructive/10 px-4 py-3 text-sm text-destructive">
                    {state.error}
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {/* Step 4: Export */}
          {state.step === "export" && (
            <motion.div
              key="export"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              transition={{ duration: 0.3 }}
              className="max-w-4xl mx-auto space-y-8"
            >
              <ImagePreview
                originalUrl={state.originalImageUrl}
                processedUrl={state.previewUrl}
                isProcessing={false}
              />

              {state.legendUrl && (
                <div className="ml-auto w-full max-w-md space-y-2">
                  <p className="text-xs text-muted-foreground">
                    Color to Pattern Legend
                  </p>
                  <div className="rounded-lg border border-border bg-card p-2 shadow-sm">
                    <img
                      src={state.legendUrl}
                      alt="Color to pattern transformation legend"
                      className="w-full rounded-md object-contain"
                    />
                  </div>
                </div>
              )}

              {state.meaningLegendUrl && (
                <div className="ml-auto w-full max-w-md space-y-2">
                  <p className="text-xs text-muted-foreground">
                    Pattern to Meaning Legend
                  </p>
                  <div className="rounded-lg border border-border bg-card p-2 shadow-sm">
                    <img
                      src={state.meaningLegendUrl}
                      alt="Pattern to meaning legend"
                      className="w-full rounded-md object-contain"
                    />
                  </div>
                </div>
              )}

              <ExportPanel
                downloadUrl={state.downloadUrl}
                legendUrl={state.legendUrl}
                isExporting={state.isProcessing}
                onExport={handleExport}
                onExportLegend={handleExportLegend}
                onAdjustSettings={handleAdjustSettings}
                onStartOver={handleStartOver}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}
