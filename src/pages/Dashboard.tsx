import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Users, Receipt, Calendar, TrendingUp, DollarSign, Database, AlertCircle, ExternalLink, FileText, User } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/card';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from 'recharts';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { format, subDays, isSameDay, startOfWeek, endOfWeek, eachDayOfInterval } from 'date-fns';
import { Button } from '@/components/ui/button';
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";

export default function Dashboard() {
  const [page, setPage] = useState(1);
  const itemsPerPage = 5;

  const { data: dbStatus, isLoading: isStatusLoading } = useQuery({
    queryKey: ['db-status'],
    queryFn: () => fetch('/api/db-status').then(res => res.json()),
    refetchInterval: 5000
  });

  const { data: clients, isLoading: isClientsLoading } = useQuery({ 
    queryKey: ['clients'], 
    queryFn: () => fetch('/api/clients').then(res => res.json()),
    enabled: dbStatus?.connected 
  });
  const { data: appointments, isLoading: isAppointmentsLoading } = useQuery({ 
    queryKey: ['appointments'], 
    queryFn: () => fetch('/api/appointments').then(res => res.json()),
    enabled: dbStatus?.connected 
  });
  const { data: invoices, isLoading: isInvoicesLoading } = useQuery({ 
    queryKey: ['invoices'], 
    queryFn: () => fetch('/api/invoices').then(res => res.json()),
    enabled: dbStatus?.connected 
  });

  const isLoading = isStatusLoading || isClientsLoading || isAppointmentsLoading || isInvoicesLoading;

  const totalRevenue = invoices?.reduce((acc: number, inv: any) => acc + (inv.status === 'paid' ? inv.total : 0), 0) || 0;
  const todayAppointments = appointments?.filter((app: any) => {
    const today = new Date().toISOString().split('T')[0];
    return app.date.split('T')[0] === today;
  }) || [];

  const stats = [
    { label: 'Total Clients', value: clients?.length || 0, icon: Users, color: 'text-blue-500' },
    { label: 'Total Revenue', value: `₹${totalRevenue.toLocaleString()}`, icon: DollarSign, color: 'text-green-500' },
    { label: "Today's Appointments", value: todayAppointments.length, icon: Calendar, color: 'text-purple-500' },
    { label: 'Recent Invoices', value: invoices?.length || 0, icon: Receipt, color: 'text-orange-500' },
  ];

  // Calculate real chart data for the last 7 days
  const chartData = eachDayOfInterval({
    start: subDays(new Date(), 6),
    end: new Date(),
  }).map(date => {
    const dailyRevenue = invoices?.reduce((acc: number, inv: any) => {
      if (inv.status === 'paid' && isSameDay(new Date(inv.createdAt), date)) {
        return acc + inv.total;
      }
      return acc;
    }, 0) || 0;

    return {
      name: format(date, 'EEE'),
      revenue: dailyRevenue,
    };
  });

  const paginatedInvoices = invoices?.slice((page - 1) * itemsPerPage, page * itemsPerPage) || [];
  const totalPages = Math.ceil((invoices?.length || 0) / itemsPerPage);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'paid': return <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">Paid</Badge>;
      case 'unpaid': return <Badge variant="outline" className="bg-orange-50 text-orange-700 border-orange-200">Unpaid</Badge>;
      case 'cancelled': return <Badge variant="outline" className="bg-red-50 text-red-700 border-red-200">Cancelled</Badge>;
      default: return <Badge variant="outline">{status}</Badge>;
    }
  };

  return (
    <div className="space-y-8">
      {!dbStatus?.connected && !isStatusLoading && (
        <div className="bg-destructive/10 border border-destructive/20 rounded-xl p-6 flex flex-col md:flex-row gap-4 items-start md:items-center">
          <div className="p-3 bg-destructive/20 rounded-full text-destructive">
            <Database size={24} />
          </div>
          <div className="flex-1 space-y-1">
            <h3 className="font-semibold text-destructive flex items-center gap-2">
              Database Disconnected
              <span className="text-xs bg-destructive/20 px-2 py-0.5 rounded-full uppercase tracking-wider">Action Required</span>
            </h3>
            <p className="text-sm text-muted-foreground max-w-2xl">
              Your MongoDB Atlas cluster is rejecting the connection. This is usually because the cloud environment's IP is not whitelisted.
            </p>
            <div className="flex flex-wrap gap-4 mt-2">
              <a 
                href="https://cloud.mongodb.com" 
                target="_blank" 
                rel="noopener noreferrer"
                className="text-xs font-medium flex items-center gap-1 hover:underline text-primary"
              >
                Go to MongoDB Atlas <ExternalLink size={12} />
              </a>
              <span className="text-xs text-muted-foreground">•</span>
              <span className="text-xs font-medium text-muted-foreground">
                Whitelist IP: <code className="bg-muted px-1 rounded">0.0.0.0/0</code>
              </span>
            </div>
          </div>
        </div>
      )}

      <div>
        <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground">Overview of your business performance.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {isLoading ? (
          Array(4).fill(0).map((_, i) => (
            <Card key={i}>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-5 w-5 rounded-full" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-8 w-16" />
              </CardContent>
            </Card>
          ))
        ) : (
          stats.map((stat, i) => (
            <Card key={i}>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium">{stat.label}</CardTitle>
                <stat.icon className={stat.color} size={20} />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stat.value}</div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <Card>
          <CardHeader>
            <CardTitle>Revenue Overview</CardTitle>
            <CardDescription>Last 7 days revenue trends.</CardDescription>
          </CardHeader>
          <CardContent className="h-[300px]">
            {isLoading ? (
              <div className="w-full h-full flex items-end gap-2 px-4 pb-4">
                {Array(7).fill(0).map((_, i) => (
                  <Skeleton key={i} className="flex-1" style={{ height: `${Math.random() * 80 + 20}%` }} />
                ))}
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip formatter={(value: number) => [`₹${value.toLocaleString()}`, 'Revenue']} />
                  <Bar dataKey="revenue" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent Appointments</CardTitle>
            <CardDescription>Your schedule for today.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {isLoading ? (
                Array(3).fill(0).map((_, i) => (
                  <div key={i} className="flex items-center justify-between p-3 border rounded-lg">
                    <div className="space-y-2">
                      <Skeleton className="h-4 w-24" />
                      <Skeleton className="h-3 w-16" />
                    </div>
                    <Skeleton className="h-4 w-32" />
                  </div>
                ))
              ) : todayAppointments.length > 0 ? (
                todayAppointments.map((app: any, i: number) => (
                  <div key={i} className="flex items-center justify-between p-3 border rounded-lg">
                    <div>
                      <p className="font-medium">{app.clientId?.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(app.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm">{app.services?.map((s: any) => s.name).join(', ')}</p>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  No appointments scheduled for today.
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recent Invoices</CardTitle>
          <CardDescription>A list of your most recent billing activity.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="border rounded-lg overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Invoice ID</TableHead>
                  <TableHead>Client</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Total</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  Array(5).fill(0).map((_, i) => (
                    <TableRow key={i}>
                      <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                      <TableCell><Skeleton className="h-6 w-16 rounded-full" /></TableCell>
                    </TableRow>
                  ))
                ) : paginatedInvoices.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">No invoices found.</TableCell>
                  </TableRow>
                ) : (
                  paginatedInvoices.map((inv: any) => (
                    <TableRow key={inv._id}>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <FileText size={16} className="text-muted-foreground" />
                          <span className="font-mono font-medium">{inv.invoiceId}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <User size={16} className="text-muted-foreground" />
                          <span>{inv.clientId?.name}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className="text-sm">{format(new Date(inv.createdAt), 'MMM dd, yyyy')}</span>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1 font-semibold">
                          <span>₹{inv.total.toLocaleString()}</span>
                        </div>
                      </TableCell>
                      <TableCell>{getStatusBadge(inv.status)}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          {totalPages > 1 && (
            <div className="mt-4">
              <Pagination>
                <PaginationContent>
                  <PaginationItem>
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      disabled={page === 1}
                      onClick={() => setPage(p => Math.max(1, p - 1))}
                      className="gap-1"
                    >
                      <PaginationPrevious />
                    </Button>
                  </PaginationItem>
                  {Array.from({ length: totalPages }).map((_, i) => (
                    <PaginationItem key={i}>
                      <Button
                        variant={page === i + 1 ? "outline" : "ghost"}
                        size="sm"
                        onClick={() => setPage(i + 1)}
                      >
                        {i + 1}
                      </Button>
                    </PaginationItem>
                  ))}
                  <PaginationItem>
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      disabled={page === totalPages}
                      onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                      className="gap-1"
                    >
                      <PaginationNext />
                    </Button>
                  </PaginationItem>
                </PaginationContent>
              </Pagination>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
