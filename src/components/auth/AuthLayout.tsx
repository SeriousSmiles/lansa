import { ReactNode } from "react"
import { LanguageSwitcher } from "@/components/LanguageSwitcher"
import { AnnouncementBanner } from "@/components/common/AnnouncementBanner"
import { type IllustrationName } from "@/components/common/Illustration"
import authPhoto from "@/assets/photos/auth-willemstad-walk.webp"

interface AuthLayoutProps {
  children: ReactNode
  /** Kept for compatibility; the side panel now uses a painted LANSA illustration. */
  imageSrc?: string
  art?: IllustrationName
}

/** Split auth frame: focused white form card on the warm canvas, local photo panel on wide screens. */
export function AuthLayout({ children, art = "welcome" }: AuthLayoutProps) {
  return (
    <div className="seeker-theme bg-background flex flex-col min-h-screen">
      <AnnouncementBanner />
      <div className="relative flex flex-1 items-stretch">
        {/* Phone/tablet: photo backdrop fading into the form canvas */}
        <div className="lg:hidden absolute inset-x-0 top-0 h-[46vh] max-h-[420px] overflow-hidden" aria-hidden="true">
          <img src={authPhoto} alt="" className="h-full w-full object-cover object-[50%_30%]" />
          <div className="absolute inset-0 bg-gradient-to-b from-primary/35 via-primary/10 to-background" />
        </div>
        <div className="relative flex-1 min-w-0 px-5 sm:px-10 lg:px-16 flex flex-col items-center">
          <header className="flex min-h-[72px] w-full items-center justify-between">
            <img
              src="https://cdn.builder.io/api/v1/image/assets/TEMP/41285a6d1f6906d8349429ceb652f953bf730d06?placeholderIfAbsent=true"
              alt="Lansa"
              className="aspect-[2.7] object-contain w-[92px] max-lg:rounded-full max-lg:bg-background/85 max-lg:px-2 max-lg:py-1 max-lg:w-[108px] max-lg:backdrop-blur"
            />
            <LanguageSwitcher />
          </header>

          <main className="flex w-full max-w-[480px] flex-col items-center justify-center flex-1 py-8 gap-6 max-lg:justify-start max-lg:pt-0">
            <div className="lg:hidden h-[31vh] max-h-[300px]" aria-hidden="true" />
            {children}
          </main>

          <footer className="min-h-[64px] w-full text-sm text-center text-muted-foreground">
            © {new Date().getFullYear()} Lansa
          </footer>
        </div>

        <aside className="hidden lg:flex relative w-[46%] max-w-[720px] m-4 rounded-[32px] overflow-hidden flex-col justify-end p-12" aria-hidden="true">
          <img src={authPhoto} alt="" className="absolute inset-0 h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-primary via-primary/45 to-primary/5" />
          <div className="relative max-w-sm text-primary-foreground">
            <p className="lx-page-title text-4xl">People first. Careers that move.</p>
            <p className="mt-3 text-base text-primary-foreground/85">Curaçao's professionals and employers, meeting as people.</p>
          </div>
        </aside>
      </div>
    </div>
  )
}
