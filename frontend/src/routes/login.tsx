import { createFileRoute } from '@tanstack/react-router'
import { Frame, FramePanel, FrameFooter } from "@/components/ui/frame"
import { LoginForm } from "@/features/auth/components/login-form"

export const Route = createFileRoute('/login')({
  component: LoginPage,
})

function LoginPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-white p-4 dark:bg-gray-900">
      <div className="mb-8">
        <img src="/logo_scolaris.png" alt="SCOLARIS FINANCE" className="h-20 w-auto" />
      </div>
      <Frame className="w-full max-w-sm md:max-w-md">
        <FramePanel>
          <LoginForm />
        </FramePanel>
        <FrameFooter className="flex justify-center pb-6">
          <p className="text-center text-xs text-muted-foreground">
            © 2026 Scolaris. Tous droits réservés.
            <br />
            <a href="#" className="transition-colors hover:text-primary">Conditions</a>
            <span className="mx-1">&middot;</span>
            <a href="#" className="transition-colors hover:text-primary">Confidentialité</a>
          </p>
        </FrameFooter>
      </Frame>
    </div>
  )
}
