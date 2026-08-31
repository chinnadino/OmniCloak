
"use client";

import { useAuth } from "@/components/auth-provider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { Skeleton } from "@/components/ui/skeleton";

export default function ProfilePage() {
  const { user, loading } = useAuth();

  return (
    <div className="max-w-2xl mx-auto animate-fade-in-up">
       <div className="mb-4">
        <Button asChild variant="outline">
          <Link href="/app">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to App
          </Link>
        </Button>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Your Profile</CardTitle>
          <CardDescription>
            This is your personal information.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Display Name</Label>
            {loading ? (
                <Skeleton className="h-10 w-full" />
            ) : (
                <Input id="name" value={user?.displayName || "Not set"} readOnly />
            )}
            
          </div>
          <div className="space-y-2">
            <Label htmlFor="email">Email Address</Label>
             {loading ? (
                <Skeleton className="h-10 w-full" />
            ) : (
                <Input id="email" value={user?.email || "Not set"} readOnly />
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
