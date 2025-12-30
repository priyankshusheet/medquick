import React, { useState, useRef } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { toast } from '@/components/ui/sonner';
import { Upload, Camera, FileText, Pill, User, Stethoscope, Loader2, Check, X, Download, Edit2, Save, Plus, Trash2 } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Progress } from '@/components/ui/progress';
import Tesseract from 'tesseract.js';

interface ExtractedMedicine {
  name: string;
  dosage?: string;
  frequency?: string;
  quantity?: string;
}

interface OCRResult {
  extractedText: string;
  medicines: ExtractedMedicine[];
  patientName: string | null;
  doctorName: string | null;
}

// Extract medicines from text
function extractMedicines(text: string): ExtractedMedicine[] {
  const medicines: ExtractedMedicine[] = [];
  const lines = text.split('\n');
  
  const medicineKeywords = ['cin', 'zole', 'pril', 'artan', 'olol', 'statin', 'mycin', 'cillin', 'tide', 'pam', 'zepam', 'pine', 'dine', 'mine', 'phen', 'idol', 'nib', 'mab', 'vir', 'navir'];
  
  for (const line of lines) {
    const trimmedLine = line.trim();
    if (!trimmedLine || trimmedLine.length < 3) continue;

    // Check for numbered items (prescription format)
    const numberedMatch = trimmedLine.match(/^\d+[.)]\s*(.+)/);
    if (numberedMatch) {
      const medicineText = numberedMatch[1];
      const dosageMatch = medicineText.match(/(\d+\s*(?:mg|ml|gm|mcg|%))/i);
      const freqMatch = medicineText.match(/(OD|BD|TDS|QID|SOS|HS|PRN|once|twice|thrice|daily|morning|night|evening)/i);
      const qtyMatch = medicineText.match(/(?:for\s+)?(\d+)\s*(?:days?|weeks?|months?|tabs?|caps?)/i);
      
      medicines.push({
        name: medicineText.split(/\s+\d/)[0].trim(),
        dosage: dosageMatch?.[1],
        frequency: freqMatch?.[1],
        quantity: qtyMatch?.[1]
      });
      continue;
    }

    // Check for Tab/Cap prefix
    const prefixMatch = trimmedLine.match(/(?:Tab\.|Tablet|Cap\.|Capsule|Syp\.|Syrup)\s*[:\-]?\s*([A-Za-z0-9\s\-]+)/i);
    if (prefixMatch) {
      const dosageMatch = trimmedLine.match(/(\d+\s*(?:mg|ml|gm|mcg|%))/i);
      const freqMatch = trimmedLine.match(/(OD|BD|TDS|QID|SOS|HS|PRN|once|twice|thrice|daily)/i);
      
      medicines.push({
        name: prefixMatch[1].trim(),
        dosage: dosageMatch?.[1],
        frequency: freqMatch?.[1]
      });
      continue;
    }

    // Check for medicine keywords
    for (const keyword of medicineKeywords) {
      if (trimmedLine.toLowerCase().includes(keyword)) {
        const words = trimmedLine.split(/\s+/);
        const medicineWord = words.find(w => w.toLowerCase().includes(keyword));
        if (medicineWord && medicineWord.length > 3) {
          const dosageMatch = trimmedLine.match(/(\d+\s*(?:mg|ml|gm|mcg|%))/i);
          medicines.push({
            name: medicineWord,
            dosage: dosageMatch?.[1]
          });
          break;
        }
      }
    }
  }

  // Deduplicate
  const seen = new Set<string>();
  return medicines.filter(m => {
    const key = m.name.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function extractPatientName(text: string): string | null {
  const patterns = [
    /(?:Patient|Name|Pt\.?)\s*[:\-]?\s*([A-Za-z\s]+?)(?:\n|,|Age|DOB|Date)/i,
    /(?:Mr\.|Mrs\.|Ms\.|Dr\.)\s+([A-Za-z\s]+?)(?:\n|,|Age)/i
  ];
  
  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match) return match[1].trim();
  }
  return null;
}

function extractDoctorName(text: string): string | null {
  const patterns = [
    /(?:Dr\.|Doctor)\s*[:\-]?\s*([A-Za-z\s]+?)(?:\n|,|MD|MBBS|Reg)/i,
    /(?:Prescribed by|Physician)\s*[:\-]?\s*([A-Za-z\s]+)/i
  ];
  
  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match) return match[1].trim();
  }
  return null;
}

// Generate PDF from prescription data
function generatePrescriptionPDF(data: {
  patientName: string;
  doctorName: string;
  medicines: ExtractedMedicine[];
  extractedText: string;
  date: string;
}) {
  const { patientName, doctorName, medicines, date } = data;
  
  // Create a printable HTML document
  const printContent = `
    <!DOCTYPE html>
    <html>
    <head>
      <title>Prescription - ${patientName || 'Patient'}</title>
      <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { 
          font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
          padding: 40px;
          max-width: 800px;
          margin: 0 auto;
          color: #1a1a1a;
        }
        .header {
          text-align: center;
          border-bottom: 3px solid #10b981;
          padding-bottom: 20px;
          margin-bottom: 30px;
        }
        .header h1 {
          color: #10b981;
          font-size: 28px;
          margin-bottom: 5px;
        }
        .header p {
          color: #666;
          font-size: 14px;
        }
        .info-section {
          display: flex;
          justify-content: space-between;
          margin-bottom: 30px;
          padding: 15px;
          background: #f8f9fa;
          border-radius: 8px;
        }
        .info-item {
          flex: 1;
        }
        .info-item label {
          font-size: 12px;
          color: #666;
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }
        .info-item p {
          font-size: 16px;
          font-weight: 600;
          margin-top: 4px;
        }
        .medicines-section {
          margin-bottom: 30px;
        }
        .medicines-section h2 {
          font-size: 18px;
          color: #333;
          margin-bottom: 15px;
          display: flex;
          align-items: center;
          gap: 8px;
        }
        .medicines-section h2::before {
          content: "💊";
        }
        table {
          width: 100%;
          border-collapse: collapse;
          margin-bottom: 20px;
        }
        th, td {
          padding: 12px;
          text-align: left;
          border-bottom: 1px solid #e5e7eb;
        }
        th {
          background: #10b981;
          color: white;
          font-weight: 600;
          font-size: 13px;
          text-transform: uppercase;
        }
        tr:nth-child(even) {
          background: #f8f9fa;
        }
        td {
          font-size: 14px;
        }
        .footer {
          margin-top: 40px;
          padding-top: 20px;
          border-top: 1px solid #e5e7eb;
          text-align: center;
          color: #666;
          font-size: 12px;
        }
        .rx-symbol {
          font-size: 24px;
          color: #10b981;
          margin-right: 8px;
        }
        @media print {
          body { padding: 20px; }
          .header { border-bottom-width: 2px; }
        }
      </style>
    </head>
    <body>
      <div class="header">
        <h1>Un/abled Healthcare</h1>
        <p>Digital Prescription Record</p>
      </div>
      
      <div class="info-section">
        <div class="info-item">
          <label>Patient Name</label>
          <p>${patientName || 'Not specified'}</p>
        </div>
        <div class="info-item">
          <label>Doctor</label>
          <p>${doctorName || 'Not specified'}</p>
        </div>
        <div class="info-item">
          <label>Date</label>
          <p>${date}</p>
        </div>
      </div>
      
      <div class="medicines-section">
        <h2>Prescribed Medicines</h2>
        <table>
          <thead>
            <tr>
              <th>#</th>
              <th>Medicine Name</th>
              <th>Dosage</th>
              <th>Frequency</th>
              <th>Quantity</th>
            </tr>
          </thead>
          <tbody>
            ${medicines.length > 0 ? medicines.map((med, index) => `
              <tr>
                <td>${index + 1}</td>
                <td><strong>${med.name}</strong></td>
                <td>${med.dosage || '-'}</td>
                <td>${med.frequency || '-'}</td>
                <td>${med.quantity || '-'}</td>
              </tr>
            `).join('') : `
              <tr>
                <td colspan="5" style="text-align: center; color: #666;">No medicines recorded</td>
              </tr>
            `}
          </tbody>
        </table>
      </div>
      
      <div class="footer">
        <p>This is a digitally extracted prescription. Please verify with the original document.</p>
        <p style="margin-top: 5px;">Generated on ${new Date().toLocaleString()}</p>
      </div>
    </body>
    </html>
  `;

  // Create a Blob and download
  const blob = new Blob([printContent], { type: 'text/html' });
  const url = URL.createObjectURL(blob);
  
  // Open in new window for printing/saving as PDF
  const printWindow = window.open(url, '_blank');
  if (printWindow) {
    printWindow.onload = () => {
      printWindow.print();
    };
  }
  
  // Also offer direct download as HTML
  const link = document.createElement('a');
  link.href = url;
  link.download = `prescription-${patientName?.replace(/\s+/g, '-') || 'patient'}-${date}.html`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

const OCRPrescriptionPage = () => {
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [ocrResult, setOcrResult] = useState<OCRResult | null>(null);
  const [progress, setProgress] = useState(0);
  
  // Editable state
  const [isEditing, setIsEditing] = useState(false);
  const [editedPatientName, setEditedPatientName] = useState('');
  const [editedDoctorName, setEditedDoctorName] = useState('');
  const [editedMedicines, setEditedMedicines] = useState<ExtractedMedicine[]>([]);
  const [editedText, setEditedText] = useState('');

  // OCR mutation using Tesseract.js
  const ocrMutation = useMutation({
    mutationFn: async (imageBase64: string) => {
      setProgress(0);
      
      const result = await Tesseract.recognize(imageBase64, 'eng', {
        logger: (m) => {
          if (m.status === 'recognizing text') {
            setProgress(Math.round(m.progress * 100));
          }
        }
      });

      const fullText = result.data.text;
      const medicines = extractMedicines(fullText);
      const patientName = extractPatientName(fullText);
      const doctorName = extractDoctorName(fullText);

      return {
        extractedText: fullText,
        medicines,
        patientName,
        doctorName
      } as OCRResult;
    },
    onSuccess: (data) => {
      setOcrResult(data);
      setProgress(100);
      // Initialize editable fields
      setEditedPatientName(data.patientName || '');
      setEditedDoctorName(data.doctorName || '');
      setEditedMedicines([...data.medicines]);
      setEditedText(data.extractedText);
      toast.success(`Found ${data.medicines.length} medicine(s) in prescription`);
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to process prescription');
      setProgress(0);
    }
  });

  // Update medicine field
  const updateMedicine = (index: number, field: keyof ExtractedMedicine, value: string) => {
    const updated = [...editedMedicines];
    updated[index] = { ...updated[index], [field]: value };
    setEditedMedicines(updated);
  };

  // Add new medicine
  const addMedicine = () => {
    setEditedMedicines([...editedMedicines, { name: '', dosage: '', frequency: '', quantity: '' }]);
  };

  // Remove medicine
  const removeMedicine = (index: number) => {
    setEditedMedicines(editedMedicines.filter((_, i) => i !== index));
  };

  // Save edited changes to OCR result
  const saveEdits = () => {
    if (ocrResult) {
      setOcrResult({
        ...ocrResult,
        patientName: editedPatientName || null,
        doctorName: editedDoctorName || null,
        medicines: editedMedicines,
        extractedText: editedText
      });
    }
    setIsEditing(false);
    toast.success('Changes saved successfully');
  };

  // Download PDF
  const handleDownloadPDF = () => {
    if (!ocrResult) return;
    
    generatePrescriptionPDF({
      patientName: editedPatientName || ocrResult.patientName || '',
      doctorName: editedDoctorName || ocrResult.doctorName || '',
      medicines: editedMedicines.length > 0 ? editedMedicines : ocrResult.medicines,
      extractedText: editedText || ocrResult.extractedText,
      date: new Date().toLocaleDateString('en-IN')
    });
    
    toast.success('Prescription PDF generated!');
  };

  // Save scanned prescription
  const saveMutation = useMutation({
    mutationFn: async () => {
      if (!ocrResult) return;

      // Use edited values
      const dataToSave = {
        image_url: preview,
        extracted_text: editedText || ocrResult.extractedText,
        extracted_medicines: (editedMedicines.length > 0 ? editedMedicines : ocrResult.medicines) as any,
        patient_name: editedPatientName || ocrResult.patientName,
        doctor_name: editedDoctorName || ocrResult.doctorName,
        prescription_date: new Date().toISOString().split('T')[0]
      };

      const { data, error } = await supabase
        .from('scanned_prescriptions')
        .insert(dataToSave as any)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      toast.success('Prescription saved successfully');
      queryClient.invalidateQueries({ queryKey: ['scanned-prescriptions'] });
      // Generate PDF after saving
      handleDownloadPDF();
    },
    onError: (error: any) => {
      // If table doesn't exist, just generate PDF
      console.log('Save error (table may not exist):', error.message);
      toast.info('Generating PDF (database not configured)');
      handleDownloadPDF();
    }
  });

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast.error('Please upload an image file');
      return;
    }

    // Check file size (max 10MB)
    if (file.size > 10 * 1024 * 1024) {
      toast.error('File size must be less than 10MB');
      return;
    }

    // Convert to base64
    const reader = new FileReader();
    reader.onload = async () => {
      const base64 = reader.result as string;
      setPreview(base64);
      setOcrResult(null);
      setIsEditing(false);
      
      // Automatically start OCR
      ocrMutation.mutate(base64);
    };
    reader.readAsDataURL(file);
  };

  const handleCameraCapture = () => {
    if (fileInputRef.current) {
      fileInputRef.current.setAttribute('capture', 'environment');
      fileInputRef.current.click();
    }
  };

  const clearPrescription = () => {
    setPreview(null);
    setOcrResult(null);
    setProgress(0);
    setIsEditing(false);
    setEditedPatientName('');
    setEditedDoctorName('');
    setEditedMedicines([]);
    setEditedText('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className="p-4 md:p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-foreground">OCR Prescription Scanner</h1>
        <Badge variant="outline" className="text-primary border-primary">
          <FileText className="w-4 h-4 mr-1" />
          Tesseract.js
        </Badge>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Upload Section */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Upload Prescription</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileSelect}
              className="hidden"
            />

            {!preview ? (
              <div className="border-2 border-dashed border-border rounded-lg p-8 text-center">
                <FileText className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground mb-4">
                  Upload a prescription image to extract medicine details
                </p>
                <div className="flex justify-center gap-4">
                  <Button onClick={() => fileInputRef.current?.click()}>
                    <Upload className="w-4 h-4 mr-2" /> Upload File
                  </Button>
                  <Button variant="outline" onClick={handleCameraCapture}>
                    <Camera className="w-4 h-4 mr-2" /> Take Photo
                  </Button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="relative">
                  <img
                    src={preview}
                    alt="Prescription preview"
                    className="w-full rounded-lg border border-border max-h-96 object-contain bg-black/50"
                  />
                  <Button
                    size="sm"
                    variant="destructive"
                    className="absolute top-2 right-2"
                    onClick={clearPrescription}
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </div>

                {ocrMutation.isPending && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">Processing prescription...</span>
                      <span className="text-primary font-medium">{progress}%</span>
                    </div>
                    <Progress value={progress} className="h-2" />
                  </div>
                )}

                <div className="flex gap-2">
                  <Button
                    onClick={() => ocrMutation.mutate(preview)}
                    disabled={ocrMutation.isPending}
                    className="flex-1"
                  >
                    {ocrMutation.isPending ? (
                      <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Processing...</>
                    ) : (
                      <><FileText className="w-4 h-4 mr-2" /> Re-scan</>
                    )}
                  </Button>
                  <Button variant="outline" onClick={() => fileInputRef.current?.click()}>
                    <Upload className="w-4 h-4 mr-2" /> New Upload
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Results Section */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-lg">Extracted Information</CardTitle>
            {ocrResult && (
              <Button
                variant={isEditing ? "default" : "outline"}
                size="sm"
                onClick={() => isEditing ? saveEdits() : setIsEditing(true)}
              >
                {isEditing ? (
                  <><Save className="w-4 h-4 mr-2" /> Save Changes</>
                ) : (
                  <><Edit2 className="w-4 h-4 mr-2" /> Edit</>
                )}
              </Button>
            )}
          </CardHeader>
          <CardContent>
            {!ocrResult ? (
              <div className="text-center py-12 text-muted-foreground">
                <Pill className="w-12 h-12 mx-auto mb-4 opacity-50" />
                <p>Upload a prescription to see extracted medicines</p>
              </div>
            ) : (
              <div className="space-y-6">
                {/* Patient & Doctor Info */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="flex items-center gap-2 p-3 bg-muted rounded-lg">
                    <User className="w-5 h-5 text-primary flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs text-muted-foreground">Patient</p>
                      {isEditing ? (
                        <Input
                          value={editedPatientName}
                          onChange={(e) => setEditedPatientName(e.target.value)}
                          placeholder="Enter patient name"
                          className="h-8 mt-1"
                        />
                      ) : (
                        <p className="font-medium truncate">{editedPatientName || ocrResult.patientName || 'Not detected'}</p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 p-3 bg-muted rounded-lg">
                    <Stethoscope className="w-5 h-5 text-primary flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs text-muted-foreground">Doctor</p>
                      {isEditing ? (
                        <Input
                          value={editedDoctorName}
                          onChange={(e) => setEditedDoctorName(e.target.value)}
                          placeholder="Enter doctor name"
                          className="h-8 mt-1"
                        />
                      ) : (
                        <p className="font-medium truncate">{editedDoctorName || ocrResult.doctorName || 'Not detected'}</p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Medicines List */}
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="font-medium flex items-center gap-2">
                      <Pill className="w-4 h-4 text-primary" />
                      Medicines Found ({(isEditing ? editedMedicines : ocrResult.medicines).length})
                    </h3>
                    {isEditing && (
                      <Button size="sm" variant="outline" onClick={addMedicine}>
                        <Plus className="w-4 h-4 mr-1" /> Add
                      </Button>
                    )}
                  </div>
                  
                  {(isEditing ? editedMedicines : ocrResult.medicines).length > 0 ? (
                    <div className="overflow-x-auto">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Medicine</TableHead>
                            <TableHead>Dosage</TableHead>
                            <TableHead>Frequency</TableHead>
                            <TableHead>Qty</TableHead>
                            {isEditing && <TableHead className="w-10"></TableHead>}
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {(isEditing ? editedMedicines : ocrResult.medicines).map((med, index) => (
                            <TableRow key={index}>
                              <TableCell>
                                {isEditing ? (
                                  <Input
                                    value={med.name}
                                    onChange={(e) => updateMedicine(index, 'name', e.target.value)}
                                    placeholder="Medicine name"
                                    className="h-8"
                                  />
                                ) : (
                                  <span className="font-medium">{med.name}</span>
                                )}
                              </TableCell>
                              <TableCell>
                                {isEditing ? (
                                  <Input
                                    value={med.dosage || ''}
                                    onChange={(e) => updateMedicine(index, 'dosage', e.target.value)}
                                    placeholder="e.g., 500mg"
                                    className="h-8"
                                  />
                                ) : (
                                  med.dosage || '-'
                                )}
                              </TableCell>
                              <TableCell>
                                {isEditing ? (
                                  <Input
                                    value={med.frequency || ''}
                                    onChange={(e) => updateMedicine(index, 'frequency', e.target.value)}
                                    placeholder="e.g., BD"
                                    className="h-8"
                                  />
                                ) : (
                                  med.frequency || '-'
                                )}
                              </TableCell>
                              <TableCell>
                                {isEditing ? (
                                  <Input
                                    value={med.quantity || ''}
                                    onChange={(e) => updateMedicine(index, 'quantity', e.target.value)}
                                    placeholder="e.g., 10"
                                    className="h-8 w-16"
                                  />
                                ) : (
                                  med.quantity || '-'
                                )}
                              </TableCell>
                              {isEditing && (
                                <TableCell>
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    className="h-8 w-8 p-0 text-destructive hover:text-destructive"
                                    onClick={() => removeMedicine(index)}
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </Button>
                                </TableCell>
                              )}
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  ) : (
                    <p className="text-muted-foreground text-center py-4">
                      No medicines could be detected. Try with a clearer image or add manually.
                    </p>
                  )}
                </div>

                {/* Raw Text */}
                <div>
                  <h3 className="font-medium mb-2">Raw Extracted Text</h3>
                  {isEditing ? (
                    <Textarea
                      value={editedText}
                      onChange={(e) => setEditedText(e.target.value)}
                      className="min-h-32 text-sm font-mono"
                      placeholder="Extracted text from prescription"
                    />
                  ) : (
                    <div className="bg-muted rounded-lg p-3 max-h-40 overflow-y-auto">
                      <pre className="text-xs text-muted-foreground whitespace-pre-wrap">
                        {editedText || ocrResult.extractedText || 'No text extracted'}
                      </pre>
                    </div>
                  )}
                </div>

                {/* Action Buttons */}
                <div className="flex gap-2">
                  <Button
                    className="flex-1"
                    onClick={() => saveMutation.mutate()}
                    disabled={saveMutation.isPending}
                  >
                    {saveMutation.isPending ? (
                      <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Saving...</>
                    ) : (
                      <><Check className="w-4 h-4 mr-2" /> Save & Download PDF</>
                    )}
                  </Button>
                  <Button
                    variant="outline"
                    onClick={handleDownloadPDF}
                  >
                    <Download className="w-4 h-4 mr-2" /> Export PDF
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default OCRPrescriptionPage;
