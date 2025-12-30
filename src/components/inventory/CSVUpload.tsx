import React, { useState, useRef } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { toast } from '@/components/ui/sonner';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Upload, FileSpreadsheet, Download, AlertCircle, CheckCircle, X, Loader2 } from 'lucide-react';
import { Progress } from '@/components/ui/progress';

interface CSVRow {
  medicine_name: string;
  generic_name?: string;
  manufacturer?: string;
  category?: string;
  hsn_code?: string;
  gst_rate?: string;
  unit?: string;
  barcode?: string;
  batch_number: string;
  quantity: string;
  purchase_price: string;
  selling_price: string;
  mrp: string;
  expiry_date: string;
  manufacture_date?: string;
  supplier?: string;
}

interface UploadResult {
  success: boolean;
  row: number;
  medicine: string;
  error?: string;
}

interface CSVUploadProps {
  onComplete?: () => void;
}

const CSVUpload: React.FC<CSVUploadProps> = ({ onComplete }) => {
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [csvData, setCsvData] = useState<CSVRow[]>([]);
  const [uploadResults, setUploadResults] = useState<UploadResult[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [fileName, setFileName] = useState('');

  const parseCSV = (text: string): CSVRow[] => {
    const lines = text.split('\n').filter(line => line.trim());
    if (lines.length < 2) return [];

    // Helper function to parse CSV line properly (handles quoted values with commas)
    const parseCSVLine = (line: string): string[] => {
      const result: string[] = [];
      let current = '';
      let inQuotes = false;
      
      for (let i = 0; i < line.length; i++) {
        const char = line[i];
        
        if (char === '"') {
          inQuotes = !inQuotes;
        } else if (char === ',' && !inQuotes) {
          result.push(current.trim().replace(/^"|"$/g, ''));
          current = '';
        } else {
          current += char;
        }
      }
      result.push(current.trim().replace(/^"|"$/g, ''));
      return result;
    };

    const headers = parseCSVLine(lines[0]).map(h => h.toLowerCase().replace(/\s+/g, '_'));
    const rows: CSVRow[] = [];

    for (let i = 1; i < lines.length; i++) {
      try {
        const values = parseCSVLine(lines[i]);
        const row: any = {};
        
        headers.forEach((header, index) => {
          row[header] = values[index] || '';
        });

        // Validate required fields
        if (row.medicine_name && row.batch_number && row.quantity && row.expiry_date) {
          rows.push(row as CSVRow);
        }
      } catch (e) {
        console.error(`Error parsing line ${i + 1}:`, e);
      }
    }

    return rows;
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.name.endsWith('.csv')) {
      toast.error('Please upload a CSV file');
      return;
    }

    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      const data = parseCSV(text);
      setCsvData(data);
      setUploadResults([]);
      setUploadProgress(0);
      
      if (data.length === 0) {
        toast.error('No valid data found in CSV');
      } else {
        toast.success(`Found ${data.length} rows in CSV`);
      }
    };
    reader.readAsText(file);
  };

  const uploadInventory = async () => {
    if (csvData.length === 0) {
      toast.error('No data to upload');
      return;
    }

    setIsUploading(true);
    setUploadResults([]);
    const results: UploadResult[] = [];

    for (let i = 0; i < csvData.length; i++) {
      const row = csvData[i];
      setUploadProgress(Math.round(((i + 1) / csvData.length) * 100));

      try {
        // Check if medicine exists
        let { data: existingMedicine } = await supabase
          .from('medicines')
          .select('id')
          .eq('name', row.medicine_name)
          .maybeSingle();

        let medicineId: string;

        if (!existingMedicine) {
          // Create new medicine
          const { data: newMedicine, error: medicineError } = await supabase
            .from('medicines')
            .insert({
              name: row.medicine_name,
              generic_name: row.generic_name || null,
              manufacturer: row.manufacturer || null,
              category: row.category || null,
              hsn_code: row.hsn_code || null,
              gst_rate: parseFloat(row.gst_rate || '12'),
              unit: row.unit || 'strip',
              barcode: row.barcode || null
            })
            .select()
            .single();

          if (medicineError) throw medicineError;
          medicineId = newMedicine.id;
        } else {
          medicineId = existingMedicine.id;
        }

        // Check if batch exists
        const { data: existingBatch } = await supabase
          .from('inventory_batches')
          .select('id, quantity')
          .eq('medicine_id', medicineId)
          .eq('batch_number', row.batch_number)
          .maybeSingle();

        if (existingBatch) {
          // Update existing batch quantity
          const newQty = existingBatch.quantity + parseInt(row.quantity || '0');
          await supabase
            .from('inventory_batches')
            .update({ quantity: newQty })
            .eq('id', existingBatch.id);
        } else {
          // Create new batch
          const { error: batchError } = await supabase
            .from('inventory_batches')
            .insert({
              medicine_id: medicineId,
              batch_number: row.batch_number,
              quantity: parseInt(row.quantity || '0'),
              purchase_price: parseFloat(row.purchase_price || '0'),
              selling_price: parseFloat(row.selling_price || '0'),
              mrp: parseFloat(row.mrp || '0'),
              expiry_date: row.expiry_date,
              manufacture_date: row.manufacture_date || null,
              supplier: row.supplier || null
            });

          if (batchError) throw batchError;
        }

        results.push({
          success: true,
          row: i + 1,
          medicine: row.medicine_name
        });
      } catch (error: any) {
        results.push({
          success: false,
          row: i + 1,
          medicine: row.medicine_name,
          error: error.message
        });
      }
    }

    // Log the upload
    const successCount = results.filter(r => r.success).length;
    const errorCount = results.filter(r => !r.success).length;

    await supabase
      .from('inventory_upload_logs' as any)
      .insert({
        file_name: fileName,
        total_rows: csvData.length,
        success_count: successCount,
        error_count: errorCount,
        errors: results.filter(r => !r.success)
      });

    setUploadResults(results);
    setIsUploading(false);
    queryClient.invalidateQueries({ queryKey: ['medicines-inventory'] });

    if (errorCount === 0) {
      toast.success(`Successfully uploaded ${successCount} items`);
      onComplete?.();
    } else {
      toast.warning(`Uploaded ${successCount} items, ${errorCount} errors`);
    }
  };

  const downloadTemplate = () => {
    const template = `medicine_name,generic_name,manufacturer,category,hsn_code,gst_rate,unit,barcode,batch_number,quantity,purchase_price,selling_price,mrp,expiry_date,manufacture_date,supplier
Paracetamol 500mg,Paracetamol,Cipla,Pain Relief,30049099,12,strip,8901234567890,BATCH001,100,15.00,20.00,25.00,2026-12-31,2024-01-15,MedSupply India
Amoxicillin 500mg,Amoxicillin,Sun Pharma,Antibiotics,30041000,12,strip,,BATCH002,50,45.00,60.00,75.00,2026-06-30,2024-02-01,PharmaCare`;

    const blob = new Blob([template], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'inventory_template.csv';
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const clearData = () => {
    setCsvData([]);
    setUploadResults([]);
    setUploadProgress(0);
    setFileName('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" className="gap-2">
          <Upload className="w-4 h-4" />
          CSV Upload
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5" />
            Bulk Inventory Upload (CSV)
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Instructions */}
          <Card className="bg-muted/50">
            <CardContent className="pt-4">
              <div className="flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-primary mt-0.5" />
                <div className="text-sm">
                  <p className="font-medium mb-1">CSV Format Instructions:</p>
                  <ul className="list-disc list-inside space-y-1 text-muted-foreground">
                    <li>Required columns: medicine_name, batch_number, quantity, purchase_price, selling_price, mrp, expiry_date</li>
                    <li>Date format: YYYY-MM-DD (e.g., 2026-12-31)</li>
                    <li>If medicine exists, only batch will be added</li>
                    <li>If batch exists, quantity will be updated</li>
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* File Upload */}
          <div className="flex items-center gap-4">
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv"
              onChange={handleFileSelect}
              className="hidden"
            />
            <Button onClick={() => fileInputRef.current?.click()} variant="outline" className="gap-2">
              <Upload className="w-4 h-4" />
              Select CSV File
            </Button>
            <Button onClick={downloadTemplate} variant="ghost" className="gap-2">
              <Download className="w-4 h-4" />
              Download Template
            </Button>
            {fileName && (
              <Badge variant="secondary" className="gap-2">
                <FileSpreadsheet className="w-3 h-3" />
                {fileName}
                <X className="w-3 h-3 cursor-pointer" onClick={clearData} />
              </Badge>
            )}
          </div>

          {/* Progress */}
          {isUploading && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span>Uploading...</span>
                <span>{uploadProgress}%</span>
              </div>
              <Progress value={uploadProgress} />
            </div>
          )}

          {/* Preview Table */}
          {csvData.length > 0 && uploadResults.length === 0 && (
            <Card>
              <CardHeader className="py-3">
                <CardTitle className="text-sm">Preview ({csvData.length} rows)</CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <div className="max-h-64 overflow-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-8">#</TableHead>
                        <TableHead>Medicine</TableHead>
                        <TableHead>Batch</TableHead>
                        <TableHead>Qty</TableHead>
                        <TableHead>Purchase</TableHead>
                        <TableHead>Selling</TableHead>
                        <TableHead>MRP</TableHead>
                        <TableHead>Expiry</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {csvData.slice(0, 10).map((row, idx) => (
                        <TableRow key={idx}>
                          <TableCell className="text-muted-foreground">{idx + 1}</TableCell>
                          <TableCell className="font-medium">{row.medicine_name}</TableCell>
                          <TableCell>{row.batch_number}</TableCell>
                          <TableCell>{row.quantity}</TableCell>
                          <TableCell>₹{row.purchase_price}</TableCell>
                          <TableCell>₹{row.selling_price}</TableCell>
                          <TableCell>₹{row.mrp}</TableCell>
                          <TableCell>{row.expiry_date}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
                {csvData.length > 10 && (
                  <div className="text-center py-2 text-sm text-muted-foreground">
                    ...and {csvData.length - 10} more rows
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Results */}
          {uploadResults.length > 0 && (
            <Card>
              <CardHeader className="py-3">
                <CardTitle className="text-sm flex items-center justify-between">
                  <span>Upload Results</span>
                  <div className="flex gap-2">
                    <Badge variant="default" className="bg-green-600">
                      <CheckCircle className="w-3 h-3 mr-1" />
                      {uploadResults.filter(r => r.success).length} Success
                    </Badge>
                    {uploadResults.filter(r => !r.success).length > 0 && (
                      <Badge variant="destructive">
                        <AlertCircle className="w-3 h-3 mr-1" />
                        {uploadResults.filter(r => !r.success).length} Errors
                      </Badge>
                    )}
                  </div>
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <div className="max-h-64 overflow-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-8">Row</TableHead>
                        <TableHead>Medicine</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Message</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {uploadResults.map((result, idx) => (
                        <TableRow key={idx} className={result.success ? '' : 'bg-red-50 dark:bg-red-950/20'}>
                          <TableCell>{result.row}</TableCell>
                          <TableCell>{result.medicine}</TableCell>
                          <TableCell>
                            {result.success ? (
                              <Badge variant="default" className="bg-green-600">
                                <CheckCircle className="w-3 h-3 mr-1" />
                                Success
                              </Badge>
                            ) : (
                              <Badge variant="destructive">
                                <AlertCircle className="w-3 h-3 mr-1" />
                                Failed
                              </Badge>
                            )}
                          </TableCell>
                          <TableCell className="text-sm text-muted-foreground">
                            {result.error || 'Added successfully'}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Actions */}
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setIsOpen(false)}>
              Close
            </Button>
            {csvData.length > 0 && uploadResults.length === 0 && (
              <Button onClick={uploadInventory} disabled={isUploading} className="gap-2">
                {isUploading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Uploading...
                  </>
                ) : (
                  <>
                    <Upload className="w-4 h-4" />
                    Upload {csvData.length} Items
                  </>
                )}
              </Button>
            )}
            {uploadResults.length > 0 && (
              <Button onClick={clearData} variant="outline">
                Upload Another File
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default CSVUpload;
