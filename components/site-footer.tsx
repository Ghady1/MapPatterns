import Link from 'next/link'
import { ExternalLink, Mail } from 'lucide-react'

export function SiteFooter() {
  const linkClass =
    'inline-flex items-center gap-1.5 font-medium text-foreground underline decoration-foreground/45 underline-offset-4 transition-colors hover:text-primary hover:decoration-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background'

  return (
    <footer className="border-t border-border bg-muted/45 py-7 text-sm text-muted-foreground">
      <div className="container mx-auto flex flex-col items-center justify-between gap-3 px-4 md:flex-row">
        <p className="text-center md:text-left">
          Built by <span className="font-medium text-foreground">Ghady Abou Rached</span>
        </p>

        <div className="flex flex-col items-center gap-2 sm:flex-row sm:gap-5">
          <Link
            href="https://ghady-abourached.web.app"
            target="_blank"
            rel="noopener noreferrer"
            className={linkClass}
          >
            Portfolio
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>

          <Link
            href="mailto:abourachedghady1@gmail.com"
            className={linkClass}
          >
            <Mail className="h-4 w-4" aria-hidden="true" />
            <span>abourachedghady1@gmail.com</span>
          </Link>
        </div>
      </div>
    </footer>
  )
}
