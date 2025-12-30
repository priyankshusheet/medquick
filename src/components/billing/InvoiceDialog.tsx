import React, { useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Printer, Download, X } from 'lucide-react';
import { format } from 'date-fns';

interface InvoiceItem {
  medicine_name: string;
  batch_number: string;
  hsn_code?: string;
  quantity: number;
  unit_price: number;
  gst_rate: number;
  gst_amount: number;
  discount?: number;
  total: number;
}

interface InvoiceData {
  bill_number: string;
  bill_date: string;
  patient_name?: string;
  patient_phone?: string;
  patient_address?: string;
  patient_gender?: string;
  patient_age?: number;
  patient_abha_number?: string;
  patient_abha_address?: string;
  items: InvoiceItem[];
  subtotal: number;
  gst_amount: number;
  discount_amount?: number;
  total_amount: number;
  payment_method: string;
}

interface InvoiceDialogProps {
  open: boolean;
  onClose: () => void;
  invoiceData: InvoiceData | null;
  pharmacyDetails?: {
    name: string;
    address: string;
    phone: string;
    gstin: string;
    drug_license: string;
  };
}

const defaultPharmacyDetails = {
  name: 'HealTether Pharmacy',
  address: '123 Health Street, Medical Complex, Mumbai - 400001',
  phone: '+91 98765 43210',
  gstin: '27AABCU9603R1ZM',
  drug_license: 'MH-MUM-123456'
};

const InvoiceDialog: React.FC<InvoiceDialogProps> = ({ 
  open, 
  onClose, 
  invoiceData,
  pharmacyDetails = defaultPharmacyDetails
}) => {
  const printRef = useRef<HTMLDivElement>(null);

  const handlePrint = () => {
    const printContent = printRef.current;
    if (!printContent) return;

    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Invoice - ${invoiceData?.bill_number}</title>
          <style>
            * { margin: 0; padding: 0; box-sizing: border-box; }
            body { font-family: 'Segoe UI', Arial, sans-serif; font-size: 12px; color: #333; }
            .invoice { max-width: 800px; margin: 0 auto; padding: 20px; }
            .header { text-align: center; border-bottom: 2px solid #6BBE9C; padding-bottom: 15px; margin-bottom: 15px; }
            .pharmacy-name { font-size: 24px; font-weight: bold; color: #232337; }
            .pharmacy-details { font-size: 11px; color: #666; margin-top: 5px; }
            .invoice-title { font-size: 18px; margin-top: 10px; color: #6BBE9C; }
            .info-section { display: flex; justify-content: space-between; margin-bottom: 15px; }
            .info-box { flex: 1; }
            .info-box h4 { font-size: 11px; color: #888; text-transform: uppercase; margin-bottom: 5px; }
            .info-box p { margin: 2px 0; }
            .items-table { width: 100%; border-collapse: collapse; margin: 15px 0; }
            .items-table th { background: #232337; color: white; padding: 8px; text-align: left; font-size: 11px; }
            .items-table td { padding: 8px; border-bottom: 1px solid #eee; }
            .items-table tr:nth-child(even) { background: #f9f9f9; }
            .totals { margin-left: auto; width: 300px; }
            .totals-row { display: flex; justify-content: space-between; padding: 5px 0; }
            .totals-row.total { font-weight: bold; font-size: 16px; border-top: 2px solid #333; margin-top: 5px; padding-top: 10px; }
            .footer { margin-top: 30px; padding-top: 15px; border-top: 1px dashed #ccc; text-align: center; font-size: 11px; color: #666; }
            .abha-badge { background: #e8f5e9; padding: 3px 8px; border-radius: 4px; font-size: 10px; color: #2e7d32; display: inline-block; }
            .signature { margin-top: 40px; text-align: right; }
            .signature-line { border-top: 1px solid #333; width: 150px; margin-left: auto; margin-bottom: 5px; }
            @media print {
              body { print-color-adjust: exact; -webkit-print-color-adjust: exact; }
            }
          </style>
        </head>
        <body>
          ${printContent.innerHTML}
        </body>
      </html>
    `);

    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => {
      printWindow.print();
      printWindow.close();
    }, 250);
  };

  if (!invoiceData) return null;

  const numberToWords = (num: number): string => {
    const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
    const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
    
    if (num === 0) return 'Zero';
    if (num < 20) return ones[num];
    if (num < 100) return tens[Math.floor(num / 10)] + (num % 10 ? ' ' + ones[num % 10] : '');
    if (num < 1000) return ones[Math.floor(num / 100)] + ' Hundred' + (num % 100 ? ' ' + numberToWords(num % 100) : '');
    if (num < 100000) return numberToWords(Math.floor(num / 1000)) + ' Thousand' + (num % 1000 ? ' ' + numberToWords(num % 1000) : '');
    if (num < 10000000) return numberToWords(Math.floor(num / 100000)) + ' Lakh' + (num % 100000 ? ' ' + numberToWords(num % 100000) : '');
    return numberToWords(Math.floor(num / 10000000)) + ' Crore' + (num % 10000000 ? ' ' + numberToWords(num % 10000000) : '');
  };

  const amountInWords = `Rupees ${numberToWords(Math.floor(invoiceData.total_amount))} Only`;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[95vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-between">
            <span>Invoice Preview</span>
            <div className="flex gap-2">
              <Button size="sm" onClick={handlePrint} className="gap-2">
                <Printer className="w-4 h-4" />
                Print
              </Button>
              <Button size="sm" variant="outline" onClick={onClose}>
                <X className="w-4 h-4" />
              </Button>
            </div>
          </DialogTitle>
        </DialogHeader>

        {/* Invoice Content */}
        <div ref={printRef} className="bg-white p-6 rounded-lg border">
          <div className="invoice">
            {/* Header */}
            <div className="header text-center border-b-2 border-primary pb-4 mb-4">
              <div className="pharmacy-name text-2xl font-bold text-gray-900">{pharmacyDetails.name}</div>
              <div className="pharmacy-details text-sm text-gray-600 mt-1">
                {pharmacyDetails.address}<br />
                Phone: {pharmacyDetails.phone} | GSTIN: {pharmacyDetails.gstin}<br />
                Drug License No: {pharmacyDetails.drug_license}
              </div>
              <div className="invoice-title text-lg mt-3 text-primary font-semibold">TAX INVOICE</div>
            </div>

            {/* Invoice & Patient Info */}
            <div className="info-section grid grid-cols-2 gap-4 mb-4">
              <div className="info-box">
                <h4 className="text-xs text-gray-500 uppercase mb-1">Invoice Details</h4>
                <p><strong>Invoice No:</strong> {invoiceData.bill_number}</p>
                <p><strong>Date:</strong> {format(new Date(invoiceData.bill_date), 'dd/MM/yyyy hh:mm a')}</p>
                <p><strong>Payment:</strong> {invoiceData.payment_method.toUpperCase()}</p>
              </div>
              <div className="info-box">
                <h4 className="text-xs text-gray-500 uppercase mb-1">Patient Details</h4>
                <p><strong>Name:</strong> {invoiceData.patient_name || 'Walk-in Customer'}</p>
                {invoiceData.patient_phone && <p><strong>Phone:</strong> {invoiceData.patient_phone}</p>}
                {invoiceData.patient_gender && (
                  <p><strong>Gender/Age:</strong> {invoiceData.patient_gender} / {invoiceData.patient_age || '-'} yrs</p>
                )}
                {invoiceData.patient_abha_number && (
                  <p>
                    <span className="abha-badge bg-green-100 text-green-800 px-2 py-0.5 rounded text-xs">
                      ABHA: {invoiceData.patient_abha_number}
                    </span>
                  </p>
                )}
                {invoiceData.patient_address && (
                  <p className="text-sm text-gray-600 mt-1">{invoiceData.patient_address}</p>
                )}
              </div>
            </div>

            {/* Items Table */}
            <table className="items-table w-full border-collapse my-4">
              <thead>
                <tr className="bg-gray-900 text-white">
                  <th className="p-2 text-left text-xs">#</th>
                  <th className="p-2 text-left text-xs">Medicine</th>
                  <th className="p-2 text-left text-xs">HSN</th>
                  <th className="p-2 text-left text-xs">Batch</th>
                  <th className="p-2 text-right text-xs">Qty</th>
                  <th className="p-2 text-right text-xs">MRP</th>
                  <th className="p-2 text-right text-xs">GST%</th>
                  <th className="p-2 text-right text-xs">GST Amt</th>
                  <th className="p-2 text-right text-xs">Total</th>
                </tr>
              </thead>
              <tbody>
                {invoiceData.items.map((item, index) => (
                  <tr key={index} className={index % 2 === 0 ? 'bg-gray-50' : ''}>
                    <td className="p-2 border-b">{index + 1}</td>
                    <td className="p-2 border-b font-medium">{item.medicine_name}</td>
                    <td className="p-2 border-b text-xs text-gray-600">{item.hsn_code || '-'}</td>
                    <td className="p-2 border-b text-xs">{item.batch_number}</td>
                    <td className="p-2 border-b text-right">{item.quantity}</td>
                    <td className="p-2 border-b text-right">₹{item.unit_price.toFixed(2)}</td>
                    <td className="p-2 border-b text-right">{item.gst_rate}%</td>
                    <td className="p-2 border-b text-right">₹{item.gst_amount.toFixed(2)}</td>
                    <td className="p-2 border-b text-right font-medium">₹{item.total.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Totals */}
            <div className="flex justify-end">
              <div className="totals w-72">
                <div className="totals-row flex justify-between py-1">
                  <span>Subtotal:</span>
                  <span>₹{invoiceData.subtotal.toFixed(2)}</span>
                </div>
                <div className="totals-row flex justify-between py-1">
                  <span>GST Amount:</span>
                  <span>₹{invoiceData.gst_amount.toFixed(2)}</span>
                </div>
                {invoiceData.discount_amount && invoiceData.discount_amount > 0 && (
                  <div className="totals-row flex justify-between py-1 text-green-600">
                    <span>Discount:</span>
                    <span>-₹{invoiceData.discount_amount.toFixed(2)}</span>
                  </div>
                )}
                <div className="totals-row total flex justify-between py-2 font-bold text-lg border-t-2 border-gray-900 mt-2 pt-2">
                  <span>Grand Total:</span>
                  <span>₹{invoiceData.total_amount.toFixed(2)}</span>
                </div>
              </div>
            </div>

            {/* Amount in Words */}
            <div className="mt-4 p-3 bg-gray-100 rounded text-sm">
              <strong>Amount in Words:</strong> {amountInWords}
            </div>

            {/* Signature */}
            <div className="signature mt-10 text-right">
              <div className="signature-line border-t border-gray-900 w-40 ml-auto mb-1"></div>
              <div className="text-sm">Authorized Signatory</div>
            </div>

            {/* Footer */}
            <div className="footer mt-8 pt-4 border-t border-dashed border-gray-400 text-center text-xs text-gray-500">
              <p>Thank you for your purchase!</p>
              <p>This is a computer generated invoice. For queries: {pharmacyDetails.phone}</p>
              <p className="mt-2">Powered by HealTether Pharmacy Management System</p>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default InvoiceDialog;
