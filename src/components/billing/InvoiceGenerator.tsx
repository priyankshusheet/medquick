import React from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Printer, Download, Send, FileText } from 'lucide-react';
import { format } from 'date-fns';

interface BillItem {
  medicineName: string;
  batchNumber: string;
  quantity: number;
  unitPrice: number;
  gstRate: number;
  gstAmount: number;
  total: number;
}

interface InvoiceData {
  billNumber: string;
  date: Date;
  patientName?: string;
  patientPhone?: string;
  patientAddress?: string;
  patientAge?: number;
  patientGender?: string;
  items: BillItem[];
  subtotal: number;
  gstAmount: number;
  discountAmount: number;
  grandTotal: number;
  paymentMethod: string;
}

interface InvoiceGeneratorProps {
  isOpen: boolean;
  onClose: () => void;
  invoice: InvoiceData | null;
  onSendWhatsApp?: () => void;
}

const InvoiceGenerator: React.FC<InvoiceGeneratorProps> = ({
  isOpen,
  onClose,
  invoice,
  onSendWhatsApp
}) => {
  if (!invoice) return null;

  const handlePrint = () => {
    const printContent = document.getElementById('invoice-content');
    if (!printContent) return;

    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Invoice ${invoice.billNumber}</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 20px; max-width: 800px; margin: 0 auto; }
            .header { text-align: center; border-bottom: 2px solid #333; padding-bottom: 10px; margin-bottom: 20px; }
            .header h1 { margin: 0; color: #2563eb; }
            .header p { margin: 5px 0; color: #666; }
            .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 20px; }
            .info-box { padding: 10px; background: #f5f5f5; border-radius: 5px; }
            .info-box label { font-weight: bold; color: #333; }
            table { width: 100%; border-collapse: collapse; margin: 20px 0; }
            th, td { border: 1px solid #ddd; padding: 10px; text-align: left; }
            th { background: #f0f0f0; }
            .totals { text-align: right; margin-top: 20px; }
            .totals p { margin: 5px 0; }
            .grand-total { font-size: 1.2em; font-weight: bold; color: #2563eb; }
            .footer { text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd; color: #666; }
            @media print { body { print-color-adjust: exact; } }
          </style>
        </head>
        <body>
          ${printContent.innerHTML}
        </body>
      </html>
    `);

    printWindow.document.close();
    printWindow.focus();
    printWindow.print();
    printWindow.close();
  };

  const handleDownloadPDF = () => {
    // For simplicity, we'll use the print functionality
    handlePrint();
  };

  const handleSendWhatsApp = () => {
    if (!invoice.patientPhone) {
      return;
    }

    const message = encodeURIComponent(
      `*Invoice: ${invoice.billNumber}*\n` +
      `Date: ${format(invoice.date, 'dd/MM/yyyy')}\n\n` +
      `Patient: ${invoice.patientName || 'Walk-in'}\n\n` +
      `*Items:*\n` +
      invoice.items.map(item => 
        `- ${item.medicineName} x${item.quantity} = ₹${item.total.toFixed(2)}`
      ).join('\n') +
      `\n\n*Total: ₹${invoice.grandTotal.toFixed(2)}*\n` +
      `\nThank you for your purchase!`
    );

    const phone = invoice.patientPhone.replace(/\D/g, '');
    const whatsappUrl = `https://wa.me/91${phone}?text=${message}`;
    window.open(whatsappUrl, '_blank');
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="w-5 h-5" />
            Invoice Generated
          </DialogTitle>
        </DialogHeader>

        <div id="invoice-content" className="bg-white p-6 rounded-lg">
          {/* Header */}
          <div className="header text-center border-b-2 border-primary pb-4 mb-6">
            <h1 className="text-2xl font-bold text-primary">MediShield Pharmacy</h1>
            <p className="text-muted-foreground">Hospital Pharmacy Management System</p>
            <p className="text-sm text-muted-foreground">GSTIN: 29AABCU9603R1ZM</p>
          </div>

          {/* Invoice Info */}
          <div className="grid grid-cols-2 gap-6 mb-6">
            <div className="bg-muted/50 p-4 rounded-lg">
              <p className="text-sm text-muted-foreground">Invoice Number</p>
              <p className="font-bold text-lg">{invoice.billNumber}</p>
              <p className="text-sm text-muted-foreground mt-2">Date</p>
              <p className="font-medium">{format(invoice.date, 'dd MMM yyyy, hh:mm a')}</p>
            </div>
            
            <div className="bg-muted/50 p-4 rounded-lg">
              <p className="text-sm text-muted-foreground">Patient Details</p>
              <p className="font-bold">{invoice.patientName || 'Walk-in Customer'}</p>
              {invoice.patientPhone && <p className="text-sm">Phone: {invoice.patientPhone}</p>}
              {invoice.patientAge && invoice.patientGender && (
                <p className="text-sm">{invoice.patientAge} yrs, {invoice.patientGender}</p>
              )}
              {invoice.patientAddress && <p className="text-sm text-muted-foreground">{invoice.patientAddress}</p>}
            </div>
          </div>

          {/* Items Table */}
          <table className="w-full border-collapse mb-6">
            <thead>
              <tr className="bg-muted">
                <th className="border p-2 text-left">#</th>
                <th className="border p-2 text-left">Medicine</th>
                <th className="border p-2 text-left">Batch</th>
                <th className="border p-2 text-center">Qty</th>
                <th className="border p-2 text-right">Price</th>
                <th className="border p-2 text-right">GST</th>
                <th className="border p-2 text-right">Total</th>
              </tr>
            </thead>
            <tbody>
              {invoice.items.map((item, index) => (
                <tr key={index}>
                  <td className="border p-2">{index + 1}</td>
                  <td className="border p-2 font-medium">{item.medicineName}</td>
                  <td className="border p-2 text-sm">{item.batchNumber}</td>
                  <td className="border p-2 text-center">{item.quantity}</td>
                  <td className="border p-2 text-right">₹{item.unitPrice.toFixed(2)}</td>
                  <td className="border p-2 text-right text-sm">{item.gstRate}%</td>
                  <td className="border p-2 text-right font-medium">₹{item.total.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Totals */}
          <div className="flex justify-end">
            <div className="w-64 space-y-2">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Subtotal:</span>
                <span>₹{invoice.subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">GST:</span>
                <span>₹{invoice.gstAmount.toFixed(2)}</span>
              </div>
              {invoice.discountAmount > 0 && (
                <div className="flex justify-between text-success-main">
                  <span>Discount:</span>
                  <span>-₹{invoice.discountAmount.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between border-t pt-2 text-lg font-bold text-primary">
                <span>Grand Total:</span>
                <span>₹{invoice.grandTotal.toFixed(2)}</span>
              </div>
              <div className="text-sm text-muted-foreground text-right">
                Payment: {invoice.paymentMethod.toUpperCase()}
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="footer mt-8 pt-4 border-t text-center text-muted-foreground text-sm">
            <p>Thank you for your purchase!</p>
            <p>For any queries, please contact our pharmacy desk.</p>
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-2 justify-end mt-4">
          <Button variant="outline" onClick={handlePrint}>
            <Printer className="w-4 h-4 mr-2" />
            Print
          </Button>
          <Button variant="outline" onClick={handleDownloadPDF}>
            <Download className="w-4 h-4 mr-2" />
            Download
          </Button>
          {invoice.patientPhone && (
            <Button onClick={handleSendWhatsApp}>
              <Send className="w-4 h-4 mr-2" />
              Send via WhatsApp
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default InvoiceGenerator;