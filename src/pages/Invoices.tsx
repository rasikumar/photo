import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Search, MoreHorizontal, Edit, Trash, Download, Receipt, User, DollarSign, FileText, Eye, MapPin, Calendar as CalendarIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from '@/components/ui/dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { format } from 'date-fns';
import { toast } from 'sonner';
import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';
import InvoicePreview from '@/components/InvoicePreview';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";

export default function Invoices() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const itemsPerPage = 10;

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearch(e.target.value);
    setPage(1);
  };
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState<any>(null);
  const [editingInvoice, setEditingInvoice] = useState<any>(null);
  
  const [formData, setFormData] = useState({
    clientId: '',
    eventType: '',
    eventDate: '',
    location: '',
    services: [] as { name: string, price: number, description?: string }[],
    subtotal: 0,
    tax: 0,
    discount: 0,
    advancePayment: 0,
    total: 0,
    status: 'unpaid' as const
  });

  const { data: invoices, isLoading } = useQuery({
    queryKey: ['invoices'],
    queryFn: () => fetch('/api/invoices').then(res => res.json())
  });

  const { data: clients } = useQuery({
    queryKey: ['clients'],
    queryFn: () => fetch('/api/clients').then(res => res.json())
  });

  const createMutation = useMutation({
    mutationFn: (newInv: any) => fetch('/api/invoices', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newInv)
    }).then(res => res.json()),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['invoices'] });
      toast.success('Invoice created');
      setIsDialogOpen(false);
      resetForm();
    }
  });

  const updateMutation = useMutation({
    mutationFn: (inv: any) => fetch(`/api/invoices/${inv._id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(inv)
    }).then(res => res.json()),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['invoices'] });
      toast.success('Invoice updated');
      setIsDialogOpen(false);
      resetForm();
    }
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => fetch(`/api/invoices/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['invoices'] });
      toast.success('Invoice deleted');
    }
  });

  const resetForm = () => {
    setFormData({ 
      clientId: '', 
      eventType: '',
      eventDate: '',
      location: '',
      services: [], 
      subtotal: 0, 
      tax: 0, 
      discount: 0, 
      advancePayment: 0,
      total: 0, 
      status: 'unpaid' 
    });
    setEditingInvoice(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const total = formData.subtotal + formData.tax - formData.discount;
    const finalData = { ...formData, total };
    
    if (editingInvoice) {
      updateMutation.mutate({ ...finalData, _id: editingInvoice._id });
    } else {
      createMutation.mutate(finalData);
    }
  };

  const handleEdit = (inv: any) => {
    setEditingInvoice(inv);
    setFormData({
      clientId: inv.clientId._id,
      eventType: inv.eventType || '',
      eventDate: inv.eventDate ? format(new Date(inv.eventDate), 'yyyy-MM-dd') : '',
      location: inv.location || '',
      services: inv.services,
      subtotal: inv.subtotal,
      tax: inv.tax,
      discount: inv.discount,
      advancePayment: inv.advancePayment || 0,
      total: inv.total,
      status: inv.status
    });
    setIsDialogOpen(true);
  };

  const addService = () => {
    setFormData({
      ...formData,
      services: [...formData.services, { name: '', price: 0, description: '' }]
    });
  };

  const updateService = (index: number, field: string, value: any) => {
    const newServices = [...formData.services];
    newServices[index] = { ...newServices[index], [field]: value };
    
    const subtotal = newServices.reduce((acc, s) => acc + Number(s.price), 0);
    setFormData({ ...formData, services: newServices, subtotal });
  };

  const removeService = (index: number) => {
    const newServices = formData.services.filter((_, i) => i !== index);
    const subtotal = newServices.reduce((acc, s) => acc + Number(s.price), 0);
    setFormData({ ...formData, services: newServices, subtotal });
  };

  const generatePDF = async (invoice: any) => {
    try {
      const pdfDoc = await PDFDocument.create();
      const page = pdfDoc.addPage([600, 850]);
      const { width, height } = page.getSize();
      const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
      const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
      const serifBoldFont = await pdfDoc.embedFont(StandardFonts.TimesRomanBold);

      const brownColor = rgb(0.545, 0.427, 0.361);
      const blueGreyColor = rgb(0.478, 0.58, 0.651);
      const peachColor = rgb(0.992, 0.941, 0.894);

      // Logo placeholder
      page.drawText('K', { x: width / 2 - 10, y: height - 60, size: 40, font: serifBoldFont, color: brownColor });
      page.drawText('PHOTOGRAPHY', { x: width / 2 - 60, y: height - 85, size: 14, font: boldFont, color: brownColor });

      // Header
      page.drawText('INVOICE', { x: 50, y: height - 150, size: 50, font: serifBoldFont, color: brownColor, opacity: 0.8 });
      page.drawText(`Invoice Number: ${invoice.invoiceId}`, { x: width - 200, y: height - 120, size: 10, font });
      page.drawText(`Date: ${format(new Date(invoice.createdAt), 'dd.MM.yyyy')}`, { x: width - 200, y: height - 135, size: 10, font });

      // Event Details
      let yPos = height - 200;
      page.drawText('Event Details:', { x: 50, y: yPos, size: 12, font: boldFont });
      yPos -= 20;
      page.drawText(`Event Type: ${invoice.eventType || 'N/A'}`, { x: 50, y: yPos, size: 10, font });
      yPos -= 15;
      page.drawText(`Event Date(s): ${invoice.eventDate ? format(new Date(invoice.eventDate), 'dd.MM.yyyy') : 'N/A'}`, { x: 50, y: yPos, size: 10, font });
      yPos -= 15;
      page.drawText(`Location: ${invoice.location || 'N/A'}`, { x: 50, y: yPos, size: 10, font });

      // Table Header
      yPos -= 40;
      page.drawRectangle({ x: 50, y: yPos - 5, width: width - 100, height: 25, color: blueGreyColor });
      page.drawText('DESCRIPTION', { x: 60, y: yPos, size: 10, font: boldFont, color: rgb(1, 1, 1) });
      page.drawText('QTY', { x: width - 100, y: yPos, size: 10, font: boldFont, color: rgb(1, 1, 1) });

      // Table Body
      yPos -= 30;
      invoice.services.forEach((s: any, i: number) => {
        if (i % 2 === 1) {
          page.drawRectangle({ x: 50, y: yPos - 10, width: width - 100, height: 30, color: peachColor });
        }
        page.drawText(s.name.toUpperCase(), { x: 60, y: yPos + 5, size: 10, font: boldFont });
        if (s.description) {
          page.drawText(`(${s.description.toUpperCase()})`, { x: 60, y: yPos - 5, size: 7, font });
        }
        page.drawText('1', { x: width - 90, y: yPos, size: 10, font: boldFont });
        yPos -= 30;
      });

      // Empty rows
      for (let i = invoice.services.length; i < 4; i++) {
        if (i % 2 === 1) {
          page.drawRectangle({ x: 50, y: yPos - 10, width: width - 100, height: 30, color: peachColor });
        }
        yPos -= 30;
      }

      // Totals
      yPos -= 20;
      const totalX = width - 250;
      page.drawText('SUBTOTAL:', { x: totalX, y: yPos, size: 10, font: boldFont, color: blueGreyColor });
      page.drawText(`Rs. ${invoice.subtotal.toLocaleString()}/-`, { x: width - 100, y: yPos, size: 10, font: boldFont });
      yPos -= 20;
      page.drawText('PAYMENT ADVANCE RECEIVED:', { x: totalX, y: yPos, size: 10, font: boldFont, color: blueGreyColor });
      page.drawText(`Rs. ${(invoice.advancePayment || 0).toLocaleString()}/-`, { x: width - 100, y: yPos, size: 10, font: boldFont });
      yPos -= 25;
      page.drawLine({ start: { x: totalX, y: yPos + 15 }, end: { x: width - 50, y: yPos + 15 }, thickness: 1, color: blueGreyColor });
      page.drawText('TOTAL BALANCE DUE:', { x: totalX, y: yPos, size: 12, font: boldFont, color: blueGreyColor });
      page.drawText(`Rs. ${(invoice.total - (invoice.advancePayment || 0)).toLocaleString()}/-`, { x: width - 100, y: yPos, size: 12, font: boldFont });

      // Deliverables
      yPos -= 60;
      page.drawLine({ start: { x: 50, y: yPos + 15 }, end: { x: width - 50, y: yPos + 15 }, thickness: 1, color: rgb(0, 0, 0), opacity: 0.1 });
      page.drawText('FINAL DELIVERABLES :', { x: 50, y: yPos, size: 9, font: boldFont });
      yPos -= 15;
      page.drawText('(To be handed over after final payment is cleared)', { x: 70, y: yPos, size: 8, font, opacity: 0.6 });
      
      yPos -= 25;
      page.drawText('Soft Copies (Digital):', { x: 70, y: yPos, size: 8, font: boldFont, opacity: 0.6 });
      page.drawText('Hard Copies (Printed):', { x: width / 2 + 20, y: yPos, size: 8, font: boldFont, opacity: 0.6 });
      
      yPos -= 15;
      page.drawText('All raw, unedited photos (transferred via drive).', { x: 90, y: yPos, size: 7, font, opacity: 0.6 });
      page.drawText('1x Premium Synthetic Wedding Album (12x36 inch, 80 Pages).', { x: width / 2 + 40, y: yPos, size: 7, font, opacity: 0.6 });
      yPos -= 12;
      page.drawText('Full event video one edited copy (transferred via drive).', { x: 90, y: yPos, size: 7, font, opacity: 0.6 });
      page.drawText('1x 12X18 Freame.', { x: width / 2 + 40, y: yPos, size: 7, font, opacity: 0.6 });

      // Footer
      page.drawText('90805 46626', { x: 50, y: 50, size: 10, font: boldFont });
      page.drawText('NK Photography', { x: 50, y: 38, size: 9, font });
      page.drawText('Madurai - 625009.', { x: 50, y: 26, size: 9, font });

      const pdfBytes = await pdfDoc.save();
      const blob = new Blob([pdfBytes], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${invoice.invoiceId}.pdf`;
      link.click();
      toast.success('PDF generated');
    } catch (error) {
      console.error(error);
      toast.error('Failed to generate PDF');
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'paid': return <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">Paid</Badge>;
      case 'unpaid': return <Badge variant="outline" className="bg-orange-50 text-orange-700 border-orange-200">Unpaid</Badge>;
      case 'cancelled': return <Badge variant="outline" className="bg-red-50 text-red-700 border-red-200">Cancelled</Badge>;
      default: return <Badge variant="outline">{status}</Badge>;
    }
  };

  const filteredInvoices = invoices?.filter((inv: any) => 
    inv.invoiceId.toLowerCase().includes(search.toLowerCase()) || 
    inv.clientId?.name.toLowerCase().includes(search.toLowerCase())
  ) || [];

  const paginatedInvoices = filteredInvoices.slice((page - 1) * itemsPerPage, page * itemsPerPage);
  const totalPages = Math.ceil(filteredInvoices.length / itemsPerPage);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Invoices</h1>
          <p className="text-muted-foreground">Manage billing and payments.</p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={(open) => { setIsDialogOpen(open); if (!open) resetForm(); }}>
          <DialogTrigger asChild>
            <Button className="gap-2">
              <Plus size={18} />
              Manual Invoice
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{editingInvoice ? 'Edit Invoice' : 'New Invoice'}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-6 py-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Client</label>
                  <Select value={formData.clientId} onValueChange={val => setFormData({...formData, clientId: val})}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select a client" />
                    </SelectTrigger>
                    <SelectContent>
                      {clients?.map((c: any) => (
                        <SelectItem key={c._id} value={c._id}>{c.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Status</label>
                  <Select value={formData.status} onValueChange={(val: any) => setFormData({...formData, status: val})}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="unpaid">Unpaid</SelectItem>
                      <SelectItem value="paid">Paid</SelectItem>
                      <SelectItem value="cancelled">Cancelled</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 border-t pt-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium flex items-center gap-1">
                    <Receipt size={14} /> Event Type
                  </label>
                  <Input 
                    placeholder="e.g. Wedding" 
                    value={formData.eventType} 
                    onChange={e => setFormData({...formData, eventType: e.target.value})} 
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium flex items-center gap-1">
                    <CalendarIcon size={14} /> Event Date
                  </label>
                  <Input 
                    type="date" 
                    value={formData.eventDate} 
                    onChange={e => setFormData({...formData, eventDate: e.target.value})} 
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium flex items-center gap-1">
                    <MapPin size={14} /> Location
                  </label>
                  <Input 
                    placeholder="e.g. Madurai" 
                    value={formData.location} 
                    onChange={e => setFormData({...formData, location: e.target.value})} 
                  />
                </div>
              </div>

              <div className="space-y-4 border-t pt-4">
                <div className="flex items-center justify-between">
                  <label className="text-sm font-medium">Services & Deliverables</label>
                  <Button type="button" variant="outline" size="sm" onClick={addService}>
                    <Plus size={14} className="mr-1" /> Add Item
                  </Button>
                </div>
                
                {formData.services.map((service, index) => (
                  <div key={index} className="grid grid-cols-12 gap-2 items-start bg-muted/30 p-3 rounded-lg">
                    <div className="col-span-6 space-y-2">
                      <Input 
                        placeholder="Service Name (e.g. TRADITIONAL PHOTOGRAPHY)" 
                        value={service.name} 
                        onChange={e => updateService(index, 'name', e.target.value)} 
                      />
                      <Input 
                        placeholder="Description (e.g. FULL COVERAGE, UNLIMITED PHOTOS)" 
                        className="text-xs h-8"
                        value={service.description} 
                        onChange={e => updateService(index, 'description', e.target.value)} 
                      />
                    </div>
                    <div className="col-span-4">
                      <div className="relative">
                        <DollarSign className="absolute left-2 top-1/2 -translate-y-1/2 text-muted-foreground" size={14} />
                        <Input 
                          type="number" 
                          className="pl-7"
                          placeholder="Price" 
                          value={service.price} 
                          onChange={e => updateService(index, 'price', e.target.value)} 
                        />
                      </div>
                    </div>
                    <div className="col-span-2 flex justify-end">
                      <Button type="button" variant="ghost" size="icon" className="text-destructive" onClick={() => removeService(index)}>
                        <Trash size={16} />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 border-t pt-4">
                <div className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Advance Payment Received</label>
                    <div className="relative">
                      <DollarSign className="absolute left-2 top-1/2 -translate-y-1/2 text-muted-foreground" size={14} />
                      <Input 
                        type="number" 
                        className="pl-7"
                        value={formData.advancePayment} 
                        onChange={e => setFormData({...formData, advancePayment: Number(e.target.value)})} 
                      />
                    </div>
                  </div>
                </div>
                <div className="space-y-2 bg-muted/50 p-4 rounded-lg">
                  <div className="flex justify-between text-sm">
                    <span>Subtotal:</span>
                    <span className="font-semibold">₹ {formData.subtotal.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>Tax:</span>
                    <Input 
                      type="number" 
                      className="w-24 h-7 text-right"
                      value={formData.tax} 
                      onChange={e => setFormData({...formData, tax: Number(e.target.value)})} 
                    />
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>Discount:</span>
                    <Input 
                      type="number" 
                      className="w-24 h-7 text-right"
                      value={formData.discount} 
                      onChange={e => setFormData({...formData, discount: Number(e.target.value)})} 
                    />
                  </div>
                  <div className="flex justify-between text-lg font-bold border-t pt-2 mt-2">
                    <span>Total:</span>
                    <span>₹ {(formData.subtotal + formData.tax - formData.discount).toLocaleString()}</span>
                  </div>
                </div>
              </div>

              <DialogFooter>
                <Button type="submit" disabled={createMutation.isPending || updateMutation.isPending}>
                  {editingInvoice ? 'Update Invoice' : 'Create Invoice'}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="flex items-center gap-2 max-w-sm">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
          <Input 
            placeholder="Search invoices..." 
            className="pl-10" 
            value={search}
            onChange={handleSearchChange}
          />
        </div>
      </div>

      <div className="border rounded-lg bg-card overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Invoice ID</TableHead>
              <TableHead>Client</TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Total</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="w-[80px]"></TableHead>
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
                  <TableCell><Skeleton className="h-8 w-8 rounded-md" /></TableCell>
                </TableRow>
              ))
            ) : paginatedInvoices.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">No invoices found.</TableCell>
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
                      <DollarSign size={14} />
                      <span>{inv.total.toFixed(2)}</span>
                    </div>
                  </TableCell>
                  <TableCell>{getStatusBadge(inv.status)}</TableCell>
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon">
                          <MoreHorizontal size={18} />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => {
                          setSelectedInvoice(inv);
                          setIsPreviewOpen(true);
                        }}>
                          <Eye className="mr-2 h-4 w-4" />
                          Preview
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => generatePDF(inv)}>
                          <Download className="mr-2 h-4 w-4" />
                          Download PDF
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleEdit(inv)}>
                          <Edit className="mr-2 h-4 w-4" />
                          Edit Status
                        </DropdownMenuItem>
                        <DropdownMenuItem 
                          className="text-destructive"
                          onClick={() => {
                            if (confirm('Are you sure you want to delete this invoice?')) {
                              deleteMutation.mutate(inv._id);
                            }
                          }}
                        >
                          <Trash className="mr-2 h-4 w-4" />
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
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

      <Dialog open={isPreviewOpen} onOpenChange={setIsPreviewOpen}>
        <DialogContent className="max-w-[850px] p-0 overflow-hidden bg-muted">
          <div className="max-h-[90vh] overflow-y-auto p-6">
            <InvoicePreview invoice={selectedInvoice} />
          </div>
          <div className="p-4 bg-white border-t flex justify-end gap-2">
            <Button variant="outline" onClick={() => setIsPreviewOpen(false)}>Close</Button>
            <Button onClick={() => generatePDF(selectedInvoice)}>
              <Download className="mr-2 h-4 w-4" /> Download PDF
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
