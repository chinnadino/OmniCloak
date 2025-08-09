
"use client";

import { useAuth } from "@/components/auth-provider";
import { Loader2, User, LogOut } from "lucide-react";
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

export default function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const auth = getAuth(app);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  
  useEffect(() => {
    // Redirect if not logged in after checking
    if (!loading && !user) {
      router.push('/');
    }
  }, [user, loading, router]);
  
  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await signOut(auth);
      // The redirect will happen via the useEffect hook, but we can push it
      // to make it feel faster after signout is complete. The component will unmount.
      router.push('/');
    } catch (error) {
      console.error('Logout failed:', error);
      setIsLoggingOut(false); // Reset on error
    }
  };

  // Render the layout with skeletons while loading, instead of a full-screen spinner.
  // This makes navigation feel faster.
  const renderAvatarContent = () => {
    if (loading) {
       return <Skeleton className="h-8 w-8 rounded-full" />;
    }
    if (user) {
      return (
         <Avatar>
            <AvatarFallback>{user?.displayName?.charAt(0) || 'U'}</AvatarFallback>
          </Avatar>
      );
    }
    return <Skeleton className="h-8 w-8 rounded-full" />;
  }

  // Only show the main spinner if we are absolutely sure we need to redirect.
  // This prevents layout shifts and flashing.
  if (loading || !user) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
       <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="mx-auto flex h-16 max-w-7xl items-center px-4 sm:px-6 lg:px-8">
          <Link href="/app" className="flex items-center gap-2">
            <Logo className="h-6 w-6 text-primary" />
            <h1 className="text-xl font-bold font-headline">ImageCloak</h1>
          </Link>
          <div className="flex flex-1 items-center justify-end space-x-4">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="relative h-8 w-8 rounded-full">
                  {renderAvatarContent()}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-56" align="end" forceMount>
                <DropdownMenuLabel className="font-normal">
                  <div className="flex flex-col space-y-1">
                    <p className="text-sm font-medium leading-none">{user.displayName}</p>
                    <p className="text-xs leading-none text-muted-foreground">
                      {user.email}
                    </p>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link href="/app/profile">
                    <User className="mr-2 h-4 w-4" />
                    <span>Profile</span>
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleLogout} disabled={isLoggingOut}>
                   <LogOut className="mr-2 h-4 w-4" />
                  <span>Log out</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>
       <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {children}
       </main>
       {isLoggingOut && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-background/80 animate-fade-in">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        )}
    </div>
  )
}
