

"use client";

import { useAuth } from "@/components/auth-provider";
import { Loader2, User, LogOut, MessageSquare } from "lucide-react";
import { useRouter } from "next/navigation";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/logo";
import { getAuth, signOut } from "firebase/auth";
import { app } from "@/lib/firebase";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { UIStateProvider, useUIState } from "@/components/ui-state-provider";
import { ThemeToggle } from "@/components/theme-toggle";
import { TourProvider } from "@/components/tour-provider";
import { FeedbackDialog } from "@/components/feedback-dialog";


function AppHeader() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const auth = getAuth(app);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [isFeedbackOpen, setIsFeedbackOpen] = useState(false);
  const { toolName, toolIcon } = useUIState();

  const handleLogout = async () => {
    setIsLoggingOut(true);
    await signOut(auth);
    // The fade-out animation is on the parent, so we just push to the new route
    router.push('/');
  };

  const getAvatarFallback = () => {
    if (user?.displayName) {
        return user.displayName.charAt(0).toUpperCase();
    }
    if (user?.email) {
        return user.email.charAt(0).toUpperCase();
    }
    return 'U';
  }

  const renderAvatarContent = () => {
    if (loading) {
       return <Skeleton className="h-8 w-8 rounded-full" />;
    }
    if (user) {
      return (
         <Avatar>
            <AvatarFallback>{getAvatarFallback()}</AvatarFallback>
          </Avatar>
      );
    }
    return <Skeleton className="h-8 w-8 rounded-full" />;
  }

  return (
      <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="mx-auto flex h-16 max-w-7xl items-center px-4 sm:px-6 lg:px-8">
          <Link href="/app" className="flex items-center gap-2">
            {toolIcon || <Logo className="h-6 w-6 text-primary" />}
             <h1 className="text-xl font-bold">{toolName || 'OmniCloak'}</h1>
          </Link>
          <div className="flex flex-1 items-center justify-end space-x-4">
            <ThemeToggle />
             <Button variant="outline" size="icon" onClick={() => setIsFeedbackOpen(true)}>
              <MessageSquare className="h-4 w-4" />
              <span className="sr-only">Submit Feedback</span>
            </Button>
            <FeedbackDialog open={isFeedbackOpen} onOpenChange={setIsFeedbackOpen} />
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="relative h-8 w-8 rounded-full">
                  {renderAvatarContent()}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-56" align="end" forceMount>
                <DropdownMenuLabel className="font-normal">
                  <div className="flex flex-col space-y-1">
                    <p className="text-sm font-medium leading-none">{user!.displayName}</p>
                    <p className="text-xs leading-none text-muted-foreground">
                      {user!.email}
                    </p>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link href="/app/profile" className="cursor-pointer">
                    <User className="mr-2 h-4 w-4" />
                    <span>Profile</span>
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleLogout} disabled={isLoggingOut} className="cursor-pointer">
                   <LogOut className="mr-2 h-4 w-4" />
                  <span>Log out</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>
  )
}

export default function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  useEffect(() => {
    if (loading) return; // Wait for auth state to be resolved

    if (!user) {
      router.push('/');
      return;
    }

    if (!user.emailVerified) {
      router.push(`/verify-email?email=${encodeURIComponent(user.email!)}`);
      return;
    }
  }, [user, loading, router]);
  
  if (loading || !user || !user.emailVerified) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
     <UIStateProvider>
        <TourProvider>
            <div className={cn(
            "min-h-screen bg-background",
            isLoggingOut && "animate-fade-out"
            )}>
            <AppHeader />
            <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
                {children}
            </main>
            </div>
        </TourProvider>
    </UIStateProvider>
  )
}
