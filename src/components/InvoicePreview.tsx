import React from 'react';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';

interface InvoicePreviewProps {
  invoice: any;
}

export default function InvoicePreview({ invoice }: InvoicePreviewProps) {
  if (!invoice) return null;

  const subtotal = invoice.subtotal || 0;
  const advance = invoice.advancePayment || 0;
  const balance = invoice.total - advance;

  return (
    <div className="bg-white p-8 max-w-[800px] mx-auto shadow-lg border text-[#4a4a4a] font-sans relative overflow-hidden">
      {/* Decorative elements */}
      <div className="absolute top-0 right-0 w-32 h-32 opacity-10 pointer-events-none">
        <svg viewBox="0 0 100 100" className="w-full h-full text-[#8b6d5c]">
          <path d="M0,0 Q50,50 100,0" fill="none" stroke="currentColor" strokeWidth="0.5" />
          <path d="M0,20 Q50,70 100,20" fill="none" stroke="currentColor" strokeWidth="0.5" />
        </svg>
      </div>

      {/* Logo */}
      <div className="flex flex-col items-center mb-8">
        <div className="w-16 h-16 mb-2">
          <svg viewBox="0 0 100 100" className="w-full h-full text-[#8b6d5c]">
            <path d="M20,80 L50,20 L80,80 M35,50 L65,50" fill="none" stroke="currentColor" strokeWidth="8" />
          </svg>
        </div>
        <h2 className="text-2xl font-bold tracking-[0.2em] text-[#8b6d5c]">PHOTOGRAPHY</h2>
      </div>

      {/* Invoice Title & Meta */}
      <div className="flex justify-between items-start mb-12">
        <h1 className="text-6xl font-serif font-bold text-[#8b6d5c] opacity-80">INVOICE</h1>
        <div className="text-right text-sm">
          <p className="text-muted-foreground">Invoice Number: <span className="text-foreground font-semibold">{invoice.invoiceId || '0000'}</span></p>
          <p className="text-muted-foreground">Date: <span className="text-foreground font-semibold">{format(new Date(invoice.createdAt || Date.now()), 'dd.MM.yyyy')}</span></p>
        </div>
      </div>

      {/* Event Details */}
      <div className="mb-10 space-y-1">
        <h3 className="font-bold mb-3">Event Details:</h3>
        <p><span className="font-semibold">Event Type:</span> {invoice.eventType || 'N/A'}</p>
        <p><span className="font-semibold">Event Date(s):</span> {invoice.eventDate ? format(new Date(invoice.eventDate), 'dd.MM.yyyy') : 'N/A'}</p>
        <p><span className="font-semibold">Location:</span> {invoice.location || 'N/A'}</p>
      </div>

      {/* Items Table */}
      <div className="mb-10">
        <div className="grid grid-cols-12 bg-[#7a94a6] text-white p-3 font-bold text-xs tracking-wider">
          <div className="col-span-10">DESCRIPTION</div>
          <div className="col-span-2 text-center">QTY</div>
        </div>
        <div className="border-b border-[#7a94a6]/20">
          {invoice.services?.map((service: any, index: number) => (
            <div 
              key={index} 
              className={cn(
                "grid grid-cols-12 p-4 text-sm items-center",
                index % 2 === 1 ? "bg-[#fdf0e4]" : "bg-white"
              )}
            >
              <div className="col-span-10">
                <p className="font-bold tracking-wide uppercase">{service.name}</p>
                {service.description && (
                  <p className="text-[10px] text-muted-foreground uppercase mt-0.5">({service.description})</p>
                )}
              </div>
              <div className="col-span-2 text-center font-bold">1</div>
            </div>
          ))}
          {/* Empty rows to match style */}
          {[...Array(Math.max(0, 3 - (invoice.services?.length || 0)))].map((_, i) => (
            <div 
              key={`empty-${i}`} 
              className={cn(
                "h-12",
                (i + (invoice.services?.length || 0)) % 2 === 1 ? "bg-[#fdf0e4]" : "bg-white"
              )}
            />
          ))}
        </div>
      </div>

      {/* Totals */}
      <div className="flex justify-end mb-12">
        <div className="w-72 space-y-3 text-sm">
          <div className="flex justify-between items-center text-[#7a94a6] font-bold">
            <span>SUBTOTAL:</span>
            <span>₹ {subtotal.toLocaleString()}/-</span>
          </div>
          <div className="flex justify-between items-center text-[#7a94a6] font-bold">
            <span>PAYMENT ADVANCE RECEIVED:</span>
            <span>₹ {advance.toLocaleString()}/-</span>
          </div>
          <div className="flex justify-between items-center text-[#7a94a6] font-bold text-lg border-t pt-2">
            <span>TOTAL BALANCE DUE:</span>
            <span>₹ {balance.toLocaleString()}/-</span>
          </div>
        </div>
      </div>

      <div className="border-t border-black/10 pt-8 mb-12">
        <h3 className="font-bold text-xs mb-4 tracking-widest uppercase">FINAL DELIVERABLES :</h3>
        <p className="text-[10px] italic text-muted-foreground mb-4">(To be handed over after final payment is cleared)</p>
        
        <div className="grid grid-cols-2 gap-8 text-[10px] leading-relaxed">
          <div className="space-y-1">
            <p className="font-semibold text-muted-foreground">Soft Copies (Digital):</p>
            <ul className="list-none pl-4 space-y-0.5">
              <li>All raw, unedited photos (transferred via drive).</li>
              <li>Full event video one edited copy (transferred via drive).</li>
            </ul>
          </div>
          <div className="space-y-1">
            <p className="font-semibold text-muted-foreground">Hard Copies (Printed):</p>
            <ul className="list-none pl-4 space-y-0.5">
              <li>1x Premium Synthetic Wedding Album (12x36 inch, 80 Pages).</li>
              <li>1x 12X18 Freame.</li>
            </ul>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="text-[10px] text-muted-foreground">
        <p className="font-bold text-foreground">90805 46626</p>
        <p>NK Photography</p>
        <p>Madurai - 625009.</p>
      </div>

      {/* Bottom decorative elements */}
      <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-48 h-12 opacity-10 pointer-events-none">
        <div className="flex justify-center gap-4">
          <div className="w-12 h-12 rounded-full border-4 border-[#8b6d5c]" />
          <div className="w-12 h-12 rounded-full border-4 border-[#8b6d5c]" />
        </div>
      </div>
    </div>
  );
}
