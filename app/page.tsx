'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import Link from 'next/link'
import {
  ArrowRight,
  CheckCircle,
  Download,
  Leaf,
  MoveHorizontal,
  Palette,
  Printer,
  Sparkles,
  Upload,
} from 'lucide-react'

import { Header } from '@/components/header'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'

const fadeInUp = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.5 },
}

const staggerContainer = {
  animate: {
    transition: {
      staggerChildren: 0.1,
    },
  },
}

const workflowSteps = [
  {
    icon: Upload,
    title: 'Upload',
    description: 'Drop in a PNG or JPG map and choose how many colors to detect.',
  },
  {
    icon: Palette,
    title: 'Tune',
    description: 'Turn oceans white, assign patterns, and adjust ink density.',
  },
  {
    icon: Download,
    title: 'Print',
    description: 'Export the patterned map plus a compact color-to-pattern legend.',
  },
]

const patternLegend = [
  { label: 'Dots', color: '#b96435', pattern: 'dots' },
  { label: 'Stripes', color: '#6aa5a9', pattern: 'hstripes' },
  { label: 'Crosshatch', color: '#9bbf98', pattern: 'cross' },
  { label: 'Waves', color: '#e9c18f', pattern: 'waves' },
]

const subjectExamples = [
  { title: 'NATO Membership', subject: 'Political Geography', tone: '#6aa5a9' },
  { title: 'Climate Zones', subject: 'Physical Geography', tone: '#9bbf98' },
  { title: 'Colonial Empires', subject: 'History', tone: '#b96435' },
  { title: 'Trade Agreements', subject: 'Economics', tone: '#155e75' },
]

export default function HomePage() {
  return (
    <div className="min-h-screen bg-background">
      <Header />

      <section className="topographic-texture relative overflow-hidden">
        <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-background to-transparent" />

        <div className="container relative mx-auto grid gap-12 px-4 py-16 md:py-24 lg:grid-cols-[0.92fr_1.08fr] lg:items-center">
          <motion.div
            className="max-w-3xl"
            initial="initial"
            animate="animate"
            variants={staggerContainer}
          >
            <motion.div variants={fadeInUp}>
              <span className="mb-6 inline-flex items-center gap-2 rounded-full border border-border bg-card/80 px-4 py-1.5 text-sm font-medium text-secondary-foreground shadow-sm">
                <Sparkles className="h-4 w-4 text-primary" />
                Free for educators
              </span>
            </motion.div>

            <motion.h1
              variants={fadeInUp}
              className="mb-6 max-w-3xl text-4xl font-bold tracking-tight text-balance md:text-5xl lg:text-6xl"
            >
              Transform colored maps into{' '}
              <span className="text-primary">printable patterns</span>
            </motion.h1>

            <motion.p
              variants={fadeInUp}
              className="mb-8 max-w-2xl text-lg text-muted-foreground text-pretty md:text-xl"
            >
              Upload your colored educational maps and convert them into monochrome patterns
              perfect for classroom printing. Ideal for geography, history, and social studies teachers.
            </motion.p>

            <motion.div variants={fadeInUp} className="flex flex-col gap-4 sm:flex-row">
              <Button asChild size="lg" className="text-base">
                <Link href="/convert">
                  Start Converting
                  <ArrowRight className="ml-1 h-4 w-4" />
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg" className="text-base">
                <Link href="#examples">See Examples</Link>
              </Button>
            </motion.div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.1 }}
            className="relative"
          >
            <BeforeAfterMap />
          </motion.div>
        </div>
      </section>

      <section id="examples" className="scroll-mt-20 bg-muted/55 py-20">
        <div className="container mx-auto px-4">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="mx-auto mb-12 max-w-2xl text-center"
          >
            <h2 className="mb-4 text-3xl font-bold tracking-tight md:text-4xl">
              From color to classroom-ready ink
            </h2>
            <p className="text-muted-foreground">
              The converter keeps the map recognizable while replacing color regions with clear,
              printer-friendly patterns.
            </p>
          </motion.div>

          <div className="mx-auto grid max-w-6xl gap-5 md:grid-cols-3">
            {workflowSteps.map((step, index) => (
              <motion.div
                key={step.title}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.4, delay: index * 0.08 }}
              >
                <Card className="h-full border-border/80 bg-card/90 transition-transform hover:-translate-y-1 hover:border-accent/50">
                  <CardContent className="flex gap-4 p-6">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-secondary text-secondary-foreground">
                      <step.icon className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="font-semibold">{step.title}</h3>
                      <p className="mt-1 text-sm text-muted-foreground">{step.description}</p>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-20">
        <div className="container mx-auto px-4">
          <div className="mx-auto grid max-w-6xl gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5 }}
            >
              <div className="mb-6 inline-flex h-14 w-14 items-center justify-center rounded-3xl bg-secondary text-secondary-foreground">
                <Leaf className="h-7 w-7" />
              </div>
              <h2 className="mb-6 text-3xl font-bold tracking-tight text-balance md:text-4xl">
                Designed for educators
              </h2>
              <p className="mb-8 text-muted-foreground">
                MapPatterns was built with teachers in mind. Create worksheets, handouts,
                and test materials that work perfectly on standard black-and-white printers.
              </p>

              <ul className="space-y-4">
                {[
                  'Multiple pattern types: dots, stripes, crosshatch, and more',
                  'Adjustable pattern density for clear differentiation',
                  'Automatic text preservation for labels and legends',
                  'High-resolution output at 300 DPI',
                  'No account required - start converting immediately',
                ].map((feature, index) => (
                  <motion.li
                    key={feature}
                    initial={{ opacity: 0, x: -10 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.3, delay: index * 0.08 }}
                    className="flex items-start gap-3"
                  >
                    <CheckCircle className="mt-0.5 h-5 w-5 flex-shrink-0 text-accent" />
                    <span className="text-sm">{feature}</span>
                  </motion.li>
                ))}
              </ul>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: 20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5 }}
            >
              <PatternLegendPanel />
            </motion.div>
          </div>
        </div>
      </section>

      <section className="topographic-texture bg-secondary/65 py-20">
        <div className="container mx-auto px-4">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="mx-auto mb-12 max-w-2xl text-center"
          >
            <h2 className="mb-4 text-3xl font-bold tracking-tight md:text-4xl">
              Useful across the curriculum
            </h2>
            <p className="text-muted-foreground">
              Patterned maps can support political geography, climate lessons, history units,
              and economics activities without depending on color printing.
            </p>
          </motion.div>

          <div className="mx-auto grid max-w-5xl gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {subjectExamples.map((useCase, index) => (
              <motion.div
                key={useCase.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.45, delay: index * 0.08 }}
              >
                <Card className="h-full overflow-hidden border-border/80 bg-card/90 transition-transform hover:-translate-y-1">
                  <MiniPatternMap tone={useCase.tone} />
                  <CardContent className="p-5 pt-4">
                    <h3 className="font-semibold">{useCase.title}</h3>
                    <p className="mt-1 text-sm text-muted-foreground">{useCase.subject}</p>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-20">
        <div className="container mx-auto px-4">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="paper-panel topographic-texture mx-auto max-w-3xl rounded-[2rem] p-8 text-center md:p-12"
          >
            <div className="mb-6 inline-flex h-14 w-14 items-center justify-center rounded-full bg-primary text-primary-foreground">
              <Printer className="h-7 w-7" />
            </div>
            <h2 className="mb-4 text-3xl font-bold tracking-tight text-balance md:text-4xl">
              Ready to make your maps printer-friendly?
            </h2>
            <p className="mb-8 text-muted-foreground">
              Start converting your first map in seconds. No sign-up required.
            </p>
            <Button asChild size="lg" className="text-base">
              <Link href="/convert">
                Get Started Free
                <ArrowRight className="ml-1 h-4 w-4" />
              </Link>
            </Button>
          </motion.div>
        </div>
      </section>
    </div>
  )
}

function BeforeAfterMap() {
  const [position, setPosition] = useState(52)

  return (
    <div className="paper-panel relative overflow-hidden rounded-[2rem] bg-card p-3">
      <div className="relative aspect-[1097/597] overflow-hidden rounded-[1.45rem] bg-white">
        <img
          src="/examples/world-map-original-new.png"
          alt="Original colored classroom map"
          className="absolute inset-0 h-full w-full object-contain"
        />
        <div
          className="absolute inset-0 overflow-hidden"
          style={{ clipPath: `inset(0 0 0 ${position}%)` }}
        >
          <img
            src="/examples/world-map-pattern-new.png"
            alt="Pattern-coded printable map"
            className="absolute inset-0 h-full w-full object-contain"
          />
        </div>

        <div
          className="absolute inset-y-0 w-1 bg-primary shadow-[0_0_0_2px_rgba(255,255,255,0.9),0_0_18px_rgba(0,0,0,0.3)]"
          style={{ left: `${position}%` }}
        />
        <div
          className="absolute top-1/2 flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-primary bg-card text-primary shadow-xl transition-transform hover:scale-105"
          style={{ left: `${position}%` }}
        >
          <MoveHorizontal className="h-6 w-6" />
        </div>

        <div
          className="absolute top-4 -translate-x-1/2 rounded-full bg-primary px-3 py-1 text-xs font-medium text-primary-foreground shadow-sm"
          style={{ left: `${position}%` }}
        >
          Drag
        </div>

        <div className="absolute bottom-4 left-4 rounded-full bg-foreground/80 px-3 py-1 text-sm font-medium text-background">
          Before
        </div>
        <div className="absolute bottom-4 right-4 rounded-full bg-foreground/80 px-3 py-1 text-sm font-medium text-background">
          After
        </div>

        <input
          aria-label="Compare original and patterned map"
          type="range"
          min="8"
          max="92"
          value={position}
          onChange={(event) => setPosition(Number(event.target.value))}
          className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0"
        />
      </div>
    </div>
  )
}

function PatternLegendPanel() {
  return (
    <div className="paper-panel rounded-[2rem] p-5 md:p-7">
      <div className="mb-5 flex items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">
            Export legend
          </p>
          <h3 className="mt-2 text-2xl font-semibold">Color becomes pattern</h3>
        </div>
        <div className="hidden rounded-full bg-secondary px-3 py-1 text-xs font-medium text-secondary-foreground sm:block">
          Print safe
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {patternLegend.map((item) => (
          <div key={item.label} className="rounded-2xl border border-border bg-background/70 p-3">
            <div className="mb-3 flex items-center justify-between text-sm">
              <span className="font-medium">{item.label}</span>
              <span className="h-4 w-4 rounded-full border border-border" style={{ background: item.color }} />
            </div>
            <PatternSwatch pattern={item.pattern} />
          </div>
        ))}
      </div>
    </div>
  )
}

function PatternSwatch({ pattern }: { pattern: string }) {
  return (
    <svg viewBox="0 0 180 80" className="h-24 w-full rounded-xl bg-white">
      <defs>
        <pattern id={`${pattern}-dots`} patternUnits="userSpaceOnUse" width="12" height="12">
          <circle cx="6" cy="6" r="2.2" fill="#17231f" />
        </pattern>
        <pattern id={`${pattern}-h`} patternUnits="userSpaceOnUse" width="12" height="12">
          <line x1="0" y1="6" x2="12" y2="6" stroke="#17231f" strokeWidth="2" />
        </pattern>
        <pattern id={`${pattern}-x`} patternUnits="userSpaceOnUse" width="12" height="12">
          <line x1="0" y1="0" x2="12" y2="12" stroke="#17231f" strokeWidth="1.5" />
          <line x1="12" y1="0" x2="0" y2="12" stroke="#17231f" strokeWidth="1.5" />
        </pattern>
        <pattern id={`${pattern}-waves`} patternUnits="userSpaceOnUse" width="24" height="12">
          <path d="M0 6c4-5 8-5 12 0s8 5 12 0" fill="none" stroke="#17231f" strokeWidth="1.8" />
        </pattern>
      </defs>
      <rect width="180" height="80" fill={`url(#${pattern === 'dots' ? `${pattern}-dots` : pattern === 'hstripes' ? `${pattern}-h` : pattern === 'cross' ? `${pattern}-x` : `${pattern}-waves`})`} />
    </svg>
  )
}

function MiniPatternMap({ tone }: { tone: string }) {
  const id = tone.replace('#', '')

  return (
    <div className="border-b border-border bg-background p-4">
      <svg viewBox="0 0 180 96" className="h-24 w-full rounded-xl bg-white">
        <defs>
          <pattern id={`mini-dots-${id}`} patternUnits="userSpaceOnUse" width="8" height="8">
            <circle cx="4" cy="4" r="1.4" fill="#17231f" />
          </pattern>
          <pattern id={`mini-lines-${id}`} patternUnits="userSpaceOnUse" width="9" height="9">
            <line x1="0" y1="4.5" x2="9" y2="4.5" stroke="#17231f" strokeWidth="1.4" />
          </pattern>
          <pattern id={`mini-cross-${id}`} patternUnits="userSpaceOnUse" width="10" height="10">
            <path d="M0 0l10 10M10 0L0 10" stroke="#17231f" strokeWidth="1.1" />
          </pattern>
        </defs>
        <path d="M18 28c20-18 43-12 58 3 10 10 21 11 39 4 17-7 31-1 45 14-8 11-20 14-36 10-14-3-27-1-39 8-20 14-44 11-58-5-10-11-12-22-9-34z" fill="#f8f5ee" stroke="#17231f" strokeWidth="2" />
        <path d="M27 35c15-9 30-6 40 5 7 8 15 9 26 3 9-5 18-3 27 5-10 7-20 9-31 4-11-4-18 2-27 9-13 9-29 5-35-8-3-6-3-12 0-18z" fill={`url(#mini-lines-${id})`} />
        <path d="M105 42c13-9 31-6 43 7-8 8-19 12-34 8-8-2-12-7-9-15z" fill={`url(#mini-dots-${id})`} />
        <path d="M39 60c13 8 25 9 38 1 4 11-3 18-16 20-12 2-23-6-22-21z" fill={`url(#mini-cross-${id})`} />
        <circle cx="142" cy="28" r="5" fill={tone} opacity=".7" />
        <circle cx="152" cy="32" r="3" fill={tone} opacity=".45" />
      </svg>
    </div>
  )
}
