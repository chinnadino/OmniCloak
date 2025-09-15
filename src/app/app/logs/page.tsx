
'use client';

import { useEffect, useState } from 'react';
import { getLogs } from '@/lib/logger';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, FileText, Loader2 } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { useAuth } from '@/components/auth-provider';

type Log = {
  event: string;
  timestamp: string;
  email: string;
  displayName?: string;
  reason?: string;
};

const LogBadge = ({ event }: { event: string }) => {
    let variant: 'default' | 'destructive' | 'secondary' = 'secondary';
    if (event.includes('success')) {
        variant = 'default';
    } else if (event.includes('failure')) {
        variant = 'destructive';
    }
    return <Badge variant={variant}>{event}</Badge>
}

export default function LogsPage() {
  const { user } = useAuth();
  const [logs, setLogs] = useState<Log[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (user?.email) {
        getLogs(user.email)
        .then(data => setLogs(data as Log[]))
        .catch(console.error)
        .finally(() => setIsLoading(false));
    } else {
        setIsLoading(false);
    }
  }, [user]);

  return (
    <div className="max-w-4xl mx-auto animate-fade-in">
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
          <CardTitle className="flex items-center gap-2">
            <FileText />
            Your Authentication Logs
          </CardTitle>
          <CardDescription>
            Showing the last {logs.length} authentication events for your account. This data is temporary.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="border rounded-md">
            {isLoading ? (
              <div className="flex items-center justify-center h-64">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : logs.length === 0 ? (
              <div className="text-center p-8 text-muted-foreground">
                No log events have been recorded for your account yet.
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className='w-48'>Timestamp</TableHead>
                    <TableHead>Event</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Details</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {logs.map((log, index) => (
                    <TableRow key={index}>
                      <TableCell className='font-mono text-xs'>
                        {format(parseISO(log.timestamp), 'MMM d, yyyy, h:mm:ss a')}
                      </TableCell>
                      <TableCell>
                        <LogBadge event={log.event} />
                      </TableCell>
                      <TableCell>{log.email}</TableCell>
                      <TableCell className='text-xs'>
                        {log.displayName && `Name: ${log.displayName}`}
                        {log.reason && <span className='text-destructive'>{`Reason: ${log.reason}`}</span>}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
