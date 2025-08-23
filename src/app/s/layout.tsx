
import { Toaster } from "@/components/ui/toaster";
import { ThemeProvider } from "@/components/theme-provider";

export const metadata = {
    title: 'View Secret | OmniCloak',
    description: 'Securely view a one-time secret message.',
}


export default function SecretLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ThemeProvider
        attribute="class"
        defaultTheme="system"
        enableSystem
        disableTransitionOnChange
    >
        <main className="bg-background">{children}</main>
        <Toaster />
    </ThemeProvider>
  );
}
