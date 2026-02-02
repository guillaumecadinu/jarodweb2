import ExcelJS from 'exceljs';
import { saveAs } from 'file-saver';
import { InvoiceData } from '@/types/billing';
import { isValidStatus } from './csvParser';

// Professional color theme - Green and White
const HEADER_BG = '2E7D32';           // Forest green
const LIGHT_ROW_BG = 'FFFFFF';        // White
const MEDIUM_ROW_BG = 'E8F5E9';       // Very light green
const TOTAL_BG = '1B5E20';            // Dark green for totals
const DARK_TEXT = '1B5E20';           // Dark green text
const WHITE = 'FFFFFF';

export async function generateExcel(data: InvoiceData): Promise<void> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Facturation App';
  workbook.created = new Date();

  // Filter billable lines excluding ZERO articles
  const billableLines = data.lines.filter(
    l => isValidStatus(l.statut) && l.validationStatus === 'OK' && l.extractedArticle?.toUpperCase() !== 'ZERO'
  );

  // Séparer les articles "plus-value matériel" (facturés au donneur d'ordre mais 0€ technicien)
  const technicianBillableLines = billableLines.filter(l => !l.isMaterialOnly);
  const materialOnlyLines = billableLines.filter(l => l.isMaterialOnly);

  // Calculate totals (excluding material-only articles for technician payment)
  const getLinePercentage = (sector: string | null) => {
    return sector === 'fibre' ? data.percentageFibre : data.percentageCuivre;
  };

  const totalAfterPercentage = technicianBillableLines.reduce((sum, line) => {
    const pct = getLinePercentage(line.sector);
    return sum + (line.priceHT || 0) * pct / 100;
  }, 0);

  // Total des plus-values matériel (pour information, pas pour le technicien)
  const totalMaterialOnlyHT = materialOnlyLines.reduce((sum, line) => sum + (line.priceHT || 0), 0);

  const praxedoDeduction = data.deductPraxedo ? data.praxedoAmount : 0;
  const materialDeduction = data.deductMaterial ? data.materialAmount : 0;
  const totalDeductions = praxedoDeduction + materialDeduction;
  const totalFinal = totalAfterPercentage - totalDeductions;

  // Get technician info
  const techFirstName = data.technicianInfo?.firstName || '';
  const techLastName = data.technicianInfo?.lastName || '';
  const techName = data.technicianInfo?.name || `${techFirstName} ${techLastName}`.trim();
  const companyName = data.technicianInfo?.companyName || data.companyName;
  const workPeriod = data.technicianInfo?.workPeriod || '';
  const email = data.technicianInfo?.email || '';
  const siret = data.technicianInfo?.siret || '';
  const address = data.technicianInfo?.address || '';
  const postalCode = data.technicianInfo?.postalCode || '';
  const city = data.technicianInfo?.city || '';
  const phone = data.technicianInfo?.phone || '';
  const billedTo = data.technicianInfo?.billedTo || '';

  // Helper to extract individual articles with their quantities from listeArticles (defined early for reuse)
  const parseArticlesList = (listeArticles: string): { article: string; qty: number }[] => {
    if (!listeArticles || listeArticles.trim() === '') return [];
    
    const parts = listeArticles.split('|').map(p => p.trim());
    const result: { article: string; qty: number }[] = [];
    
    for (const part of parts) {
      const match = part.match(/([\d.]+)\s+(\w+)/);
      if (match) {
        result.push({ article: match[2], qty: parseFloat(match[1]) || 1 });
      }
    }
    return result;
  };

  // Create price lookup from price table (for accurate individual article prices)
  const priceMapForExcel = new Map<string, { price: number; sector: string; description: string | undefined }>();
  if (data.priceTable) {
    data.priceTable.forEach(entry => {
      priceMapForExcel.set(entry.article.toUpperCase(), { 
        price: entry.priceHT, 
        sector: entry.sector, 
        description: entry.description 
      });
    });
  }

  // Build aggregated lines for Attachement sheet (grouped by article with total quantities)
  const articleAggregation = new Map<string, { article: string; qty: number; unitPrice: number; sector: string }>();
  
  billableLines.forEach(line => {
    const articlesList = parseArticlesList(line.listeArticles);
    const articlesToProcess = articlesList.length > 0 
      ? articlesList 
      : [{ article: line.extractedArticle || 'INCONNU', qty: 1 }];
    
    for (const { article, qty } of articlesToProcess) {
      const articleUpper = article.toUpperCase();
      const priceInfo = priceMapForExcel.get(articleUpper);
      const articlePrice = priceInfo?.price || (articlesToProcess.length === 1 ? (line.priceHT || 0) : 0);
      const articleSector = priceInfo?.sector || line.sector || 'cuivre';
      
      const existing = articleAggregation.get(articleUpper);
      if (existing) {
        existing.qty += qty;
      } else {
        articleAggregation.set(articleUpper, {
          article: articleUpper,
          qty,
          unitPrice: articlePrice,
          sector: articleSector
        });
      }
    }
  });
  
  const aggregatedLines = Array.from(articleAggregation.values());

  // === SHEET 1: Attachement ===
  const wsAttachement = workbook.addWorksheet('Attachement');

  // Set column widths - 8 columns matching expected format (widened for clarity)
  wsAttachement.columns = [
    { width: 9 },   // A: margin (+3)
    { width: 8 },   // B: Qté (kept compact)
    { width: 35 },  // C: Nom de l'Article (+3)
    { width: 17 },  // D: Lot (+3)
    { width: 23 },  // E: Prix bordereau (+3)
    { width: 21 },  // F: Taux Remise (+3)
    { width: 27 },  // G: Montant avec remise (+3)
    { width: 27 },  // H: Montant totale (+3)
  ];

  // Helper function for cell styling
  const setHeaderStyle = (cell: ExcelJS.Cell) => {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: HEADER_BG } };
    cell.font = { color: { argb: 'FFFFFFFF' }, bold: true, size: 14 };
    cell.border = {
      top: { style: 'thin', color: { argb: HEADER_BG } },
      bottom: { style: 'thin', color: { argb: HEADER_BG } },
      left: { style: 'thin', color: { argb: HEADER_BG } },
      right: { style: 'thin', color: { argb: HEADER_BG } }
    };
  };

  const setLightBg = (cell: ExcelJS.Cell) => {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: LIGHT_ROW_BG } };
  };

  const setLabelStyle = (cell: ExcelJS.Cell) => {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: LIGHT_ROW_BG } };
    cell.font = { color: { argb: HEADER_BG }, bold: true, size: 11 };
  };

  const setValueStyle = (cell: ExcelJS.Cell) => {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: LIGHT_ROW_BG } };
    cell.font = { color: { argb: DARK_TEXT }, bold: true };
  };

  const setGreenLine = (row: ExcelJS.Row, startCol: number, endCol: number) => {
    for (let i = startCol; i <= endCol; i++) {
      const cell = row.getCell(i);
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: HEADER_BG } };
    }
  };

  // Row 1: Empty spacer
  let rowIndex = 1;
  
  // Row 2: "FACTURE" title + Logo placeholder area
  rowIndex = 2;
  wsAttachement.mergeCells('B2:C2');
  const factureTitle = wsAttachement.getCell('B2');
  factureTitle.value = 'FACTURE';
  factureTitle.font = { bold: true, italic: true, size: 28, color: { argb: HEADER_BG } };
  factureTitle.alignment = { vertical: 'middle' };
  wsAttachement.getRow(2).height = 50;

  // Logo will be added later if available (no placeholder)

  // Row 3: Green decorative line
  rowIndex = 3;
  const decorativeLine = wsAttachement.getRow(3);
  decorativeLine.height = 6;
  setGreenLine(decorativeLine, 2, 8);

  // Row 4: Technician name + address on left, Date on right
  rowIndex = 4;
  wsAttachement.mergeCells('B4:C4');
  const techNameCell = wsAttachement.getCell('B4');
  techNameCell.value = techName.toUpperCase();
  techNameCell.font = { bold: true, size: 12, color: { argb: DARK_TEXT } };

  wsAttachement.getCell('E4').value = 'Date :';
  wsAttachement.getCell('E4').font = { color: { argb: '666666' } };
  wsAttachement.getCell('F4').value = data.date || new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
  wsAttachement.getCell('F4').font = { color: { argb: DARK_TEXT } };

  wsAttachement.getCell('G4').value = 'Période des travaux';
  wsAttachement.getCell('G4').font = { color: { argb: '666666' } };
  wsAttachement.getCell('H4').value = workPeriod;
  wsAttachement.getCell('H4').font = { color: { argb: DARK_TEXT }, bold: true };

  // Row 5: Address line + Réf. Attachement
  rowIndex = 5;
  wsAttachement.mergeCells('B5:C5');
  const techAddressCell = wsAttachement.getCell('B5');
  techAddressCell.value = `${address} ${postalCode} ${city}`;
  techAddressCell.font = { size: 11, color: { argb: DARK_TEXT } };

  wsAttachement.getCell('E5').value = 'Réf. Attachement:';
  wsAttachement.getCell('E5').font = { color: { argb: '666666' } };
  
  // Generate reference: 3 first letters of LAST NAME + month (2 digits) + year (2 digits) from work period
  const lastNamePrefix = techLastName.replace(/\s+/g, '').substring(0, 3).toUpperCase();
  
  // Parse workPeriod (e.g., "Février 2027" or "01/2027") to extract month and year
  const monthNames: Record<string, string> = {
    'janvier': '01', 'fevrier': '02', 'février': '02', 'mars': '03', 'avril': '04',
    'mai': '05', 'juin': '06', 'juillet': '07', 'aout': '08', 'août': '08',
    'septembre': '09', 'octobre': '10', 'novembre': '11', 'decembre': '12', 'décembre': '12'
  };
  
  let month = '01';
  let year = String(new Date().getFullYear()).slice(-2);
  
  if (workPeriod) {
    // Normalize: lowercase and remove extra accents for matching
    const normalizedPeriod = workPeriod.toLowerCase();
    const parts = normalizedPeriod.split(/[\s\/]+/);
    
    for (const part of parts) {
      // Check if it's a month name (with or without accents)
      if (monthNames[part]) {
        month = monthNames[part];
      } else if (/^\d{4}$/.test(part)) {
        // Full year like 2027
        year = part.slice(-2);
      } else if (/^\d{2}$/.test(part) && parseInt(part) >= 1 && parseInt(part) <= 12) {
        // Month number like 02
        month = part;
      }
    }
  }
  
  const refAttachement = `${lastNamePrefix}${month}${year}`;
  
  wsAttachement.getCell('F5').value = refAttachement;
  wsAttachement.getCell('F5').font = { color: { argb: DARK_TEXT }, bold: true };

  // Helper to convert percentage to category
  const percentageToCategory = (pct: number): string => {
    if (pct === 0) return 'N/A';
    if (pct === 70) return '1.7';
    if (pct === 65) return '1.65';
    if (pct === 60) return '1.6';
    if (pct === 50) return '1.5';
    return (pct / 100).toFixed(2);
  };

  // Row 6: Remise client Lot 1 (Fibre)
  rowIndex = 6;
  wsAttachement.getCell('E6').value = 'Remise client :';
  wsAttachement.getCell('E6').font = { color: { argb: '666666' } };
  wsAttachement.getCell('F6').value = 'Lot 1';
  wsAttachement.getCell('F6').font = { color: { argb: DARK_TEXT } };
  wsAttachement.getCell('G6').value = percentageToCategory(data.percentageFibre);
  wsAttachement.getCell('G6').font = { color: { argb: DARK_TEXT }, bold: true };

  // Row 7: Lot 2 (Cuivre)
  rowIndex = 7;
  wsAttachement.getCell('F7').value = 'Lot 2';
  wsAttachement.getCell('F7').font = { color: { argb: DARK_TEXT } };
  wsAttachement.getCell('G7').value = percentageToCategory(data.percentageCuivre);
  wsAttachement.getCell('G7').font = { color: { argb: DARK_TEXT }, bold: true };

  // Row 8: Green decorative line
  rowIndex = 8;
  const decorativeLine2 = wsAttachement.getRow(8);
  decorativeLine2.height = 6;
  setGreenLine(decorativeLine2, 2, 8);

  // Row 9: "À :" section - Use billedTo from technician info
  rowIndex = 9;
  wsAttachement.getCell('B9').value = 'À :';
  wsAttachement.getCell('B9').font = { bold: true, color: { argb: DARK_TEXT } };
  
  // Row 9-13: Recipient info from billedTo (can be multiline)
  const billedToLines = billedTo ? billedTo.split('\n').filter(line => line.trim()) : ['(Destinataire non renseigné)'];
  
  // Display each line of billedTo
  billedToLines.forEach((line, idx) => {
    const cellRow = 9 + idx;
    wsAttachement.getCell(`C${cellRow}`).value = line.trim();
    wsAttachement.getCell(`C${cellRow}`).font = { color: { argb: DARK_TEXT } };
    rowIndex = cellRow;
  });

  // Row 14: Empty spacer
  rowIndex = 15;

  // Row 15: Table header matching expected format
  const tableHeaders = ['Qté', 'Nom de l\'Article', 'Lot', 'Prix bordereau', 'Taux Remise', 'Montant avec remise', 'Montant totale'];
  const headerRow = wsAttachement.getRow(15);
  tableHeaders.forEach((header, idx) => {
    const cell = headerRow.getCell(idx + 2); // Start from column B
    cell.value = header;
    setHeaderStyle(cell);
  });

  // Article data rows - aggregated by article
  rowIndex = 16;
  let articleIndex = 0;
  aggregatedLines.forEach((lineData) => {
    const pct = lineData.sector === 'fibre' ? data.percentageFibre : data.percentageCuivre;
    const discountedUnitPrice = lineData.unitPrice * pct / 100;
    const lineTotal = lineData.unitPrice * lineData.qty * pct / 100;
    const lotLabel = lineData.sector === 'fibre' ? 'lot 1' : 'Lot 2';

    const row = wsAttachement.getRow(rowIndex);
    const rowData = [
      lineData.qty,
      lineData.article,
      lotLabel,
      lineData.unitPrice.toFixed(2) + ' €',
      pct + '%',
      discountedUnitPrice.toFixed(2) + ' €',
      lineTotal.toFixed(2) + ' €'
    ];

    const fillColor = articleIndex % 2 === 0 ? MEDIUM_ROW_BG : LIGHT_ROW_BG;

    rowData.forEach((value, colIdx) => {
      const cell = row.getCell(colIdx + 2); // Start from column B
      cell.value = value;
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: fillColor } };
      cell.font = { color: { argb: DARK_TEXT } };
      cell.border = {
        top: { style: 'thin', color: { argb: HEADER_BG } },
        bottom: { style: 'thin', color: { argb: HEADER_BG } },
        left: { style: 'thin', color: { argb: HEADER_BG } },
        right: { style: 'thin', color: { argb: HEADER_BG } }
      };
    });

    rowIndex++;
    articleIndex++;
  });

  // Summary section
  rowIndex++;
  wsAttachement.getCell(`E${rowIndex}`).value = 'Sous-total';
  setLabelStyle(wsAttachement.getCell(`E${rowIndex}`));
  wsAttachement.getCell(`G${rowIndex}`).value = totalAfterPercentage.toFixed(2) + ' €';
  setValueStyle(wsAttachement.getCell(`G${rowIndex}`));

  if (data.deductPraxedo) {
    rowIndex++;
    wsAttachement.getCell(`E${rowIndex}`).value = 'Abonnement Praxedo';
    setLabelStyle(wsAttachement.getCell(`E${rowIndex}`));
    wsAttachement.getCell(`G${rowIndex}`).value = '-' + praxedoDeduction.toFixed(2) + ' €';
    setValueStyle(wsAttachement.getCell(`G${rowIndex}`));
  }

  if (data.deductMaterial && materialDeduction > 0) {
    rowIndex++;
    wsAttachement.getCell(`E${rowIndex}`).value = 'Matériel';
    setLabelStyle(wsAttachement.getCell(`E${rowIndex}`));
    wsAttachement.getCell(`G${rowIndex}`).value = '-' + materialDeduction.toFixed(2) + ' €';
    setValueStyle(wsAttachement.getCell(`G${rowIndex}`));
  }

  rowIndex++;
  wsAttachement.getCell(`E${rowIndex}`).value = 'Total déductions';
  setLabelStyle(wsAttachement.getCell(`E${rowIndex}`));
  wsAttachement.getCell(`G${rowIndex}`).value = '-' + totalDeductions.toFixed(2) + ' €';
  setValueStyle(wsAttachement.getCell(`G${rowIndex}`));

  rowIndex += 2;
  const totalLabelCell = wsAttachement.getCell(`F${rowIndex}`);
  totalLabelCell.value = 'Total';
  totalLabelCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: TOTAL_BG } };
  totalLabelCell.font = { color: { argb: WHITE }, bold: true, size: 14 };
  totalLabelCell.border = {
    top: { style: 'thin', color: { argb: HEADER_BG } },
    bottom: { style: 'thin', color: { argb: HEADER_BG } },
    left: { style: 'thin', color: { argb: HEADER_BG } },
    right: { style: 'thin', color: { argb: HEADER_BG } }
  };

  const totalValueCell = wsAttachement.getCell(`G${rowIndex}`);
  totalValueCell.value = totalFinal.toFixed(2) + ' €';
  totalValueCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: TOTAL_BG } };
  totalValueCell.font = { color: { argb: 'FFFFFFFF' }, bold: true, size: 14 };
  totalValueCell.border = {
    top: { style: 'thin', color: { argb: HEADER_BG } },
    bottom: { style: 'thin', color: { argb: HEADER_BG } },
    left: { style: 'thin', color: { argb: HEADER_BG } },
    right: { style: 'thin', color: { argb: HEADER_BG } }
  };

  // Add logo in column D (logo area next to FACTURE title)
  if (data.technicianInfo?.logo) {
    try {
      let logoBase64: string | null = null;
      let logoExtension: 'png' | 'jpeg' = 'png';
      
      const logoUrl = data.technicianInfo.logo;
      
      // Check if it's already a base64 data URL
      if (logoUrl.startsWith('data:image/')) {
        logoBase64 = logoUrl.split(',')[1];
        logoExtension = logoUrl.includes('image/png') ? 'png' : 'jpeg';
      } else if (logoUrl.startsWith('http')) {
        // It's a URL - fetch and convert to base64 using multiple methods
        try {
          const response = await fetch(logoUrl, { 
            mode: 'cors',
            credentials: 'omit'
          });
          
          if (response.ok) {
            const blob = await response.blob();
            // Convert blob to base64 using FileReader for better compatibility
            logoBase64 = await new Promise<string>((resolve, reject) => {
              const reader = new FileReader();
              reader.onloadend = () => {
                const result = reader.result as string;
                const base64Data = result.split(',')[1];
                resolve(base64Data);
              };
              reader.onerror = reject;
              reader.readAsDataURL(blob);
            });
            logoExtension = blob.type.includes('png') ? 'png' : 'jpeg';
          }
        } catch (fetchError) {
          console.warn('Direct fetch failed for logo, trying image load method:', fetchError);
          
          // Method 2: Load via Image element and canvas
          try {
            logoBase64 = await new Promise<string | null>((resolve) => {
              const img = new Image();
              img.crossOrigin = 'anonymous';
              img.onload = () => {
                try {
                  const canvas = document.createElement('canvas');
                  canvas.width = img.width || 200;
                  canvas.height = img.height || 100;
                  const ctx = canvas.getContext('2d');
                  if (ctx) {
                    ctx.drawImage(img, 0, 0);
                    const dataUrl = canvas.toDataURL('image/png');
                    resolve(dataUrl.split(',')[1]);
                  } else {
                    resolve(null);
                  }
                } catch (canvasError) {
                  console.error('Canvas conversion failed:', canvasError);
                  resolve(null);
                }
              };
              img.onerror = () => {
                console.error('Image load failed for logo');
                resolve(null);
              };
              img.src = logoUrl;
            });
            logoExtension = 'png';
          } catch (imgError) {
            console.error('Image method failed:', imgError);
          }
        }
      }
      
      if (logoBase64) {
        const logoImageId = workbook.addImage({
          base64: logoBase64,
          extension: logoExtension,
        });

        wsAttachement.addImage(logoImageId, {
          tl: { col: 3, row: 3 }, // Column D, Row 4 (moved down by 2 rows)
          ext: { width: 100, height: 60 }
        });
      }
    } catch (e) {
      console.error('Failed to add logo:', e);
    }
  }

  // Add signature section with date
  rowIndex += 3;
  wsAttachement.getCell(`A${rowIndex}`).value = 'Signature :';
  setLabelStyle(wsAttachement.getCell(`A${rowIndex}`));
  wsAttachement.getCell(`B${rowIndex}`).value = techName;
  setValueStyle(wsAttachement.getCell(`B${rowIndex}`));
  
  // Add current date next to signature
  const currentDate = new Date().toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' });
  wsAttachement.getCell(`E${rowIndex}`).value = 'Date :';
  setLabelStyle(wsAttachement.getCell(`E${rowIndex}`));
  wsAttachement.getCell(`F${rowIndex}`).value = currentDate;
  setValueStyle(wsAttachement.getCell(`F${rowIndex}`));

  if (data.technicianInfo?.signature) {
    try {
      let signatureBase64: string | null = null;
      let signatureExtension: 'png' | 'jpeg' = 'png';
      
      const signatureUrl = data.technicianInfo.signature;
      
      // Check if it's already a base64 data URL
      if (signatureUrl.startsWith('data:image/')) {
        signatureBase64 = signatureUrl.split(',')[1];
        signatureExtension = signatureUrl.includes('image/png') ? 'png' : 'jpeg';
      } else if (signatureUrl.startsWith('http')) {
        // It's a URL - fetch and convert to base64 using multiple methods
        try {
          // Method 1: Direct fetch with CORS mode
          const response = await fetch(signatureUrl, { 
            mode: 'cors',
            credentials: 'omit'
          });
          
          if (response.ok) {
            const blob = await response.blob();
            // Convert blob to base64 using FileReader for better compatibility
            signatureBase64 = await new Promise<string>((resolve, reject) => {
              const reader = new FileReader();
              reader.onloadend = () => {
                const result = reader.result as string;
                // Extract base64 part from data URL
                const base64Data = result.split(',')[1];
                resolve(base64Data);
              };
              reader.onerror = reject;
              reader.readAsDataURL(blob);
            });
            signatureExtension = blob.type.includes('png') ? 'png' : 'jpeg';
          }
        } catch (fetchError) {
          console.warn('Direct fetch failed for signature, trying image load method:', fetchError);
          
          // Method 2: Load via Image element and canvas (works with CORS-enabled images)
          try {
            signatureBase64 = await new Promise<string | null>((resolve) => {
              const img = new Image();
              img.crossOrigin = 'anonymous';
              img.onload = () => {
                try {
                  const canvas = document.createElement('canvas');
                  canvas.width = img.width || 300;
                  canvas.height = img.height || 100;
                  const ctx = canvas.getContext('2d');
                  if (ctx) {
                    ctx.drawImage(img, 0, 0);
                    const dataUrl = canvas.toDataURL('image/png');
                    resolve(dataUrl.split(',')[1]);
                  } else {
                    resolve(null);
                  }
                } catch (canvasError) {
                  console.error('Canvas conversion failed:', canvasError);
                  resolve(null);
                }
              };
              img.onerror = () => {
                console.error('Image load failed for signature');
                resolve(null);
              };
              img.src = signatureUrl;
            });
            signatureExtension = 'png';
          } catch (imgError) {
            console.error('Image method failed:', imgError);
          }
        }
      }
      
      if (signatureBase64) {
        const signatureImageId = workbook.addImage({
          base64: signatureBase64,
          extension: signatureExtension,
        });

        wsAttachement.addImage(signatureImageId, {
          tl: { col: 2, row: rowIndex },
          ext: { width: 150, height: 40 }
        });
      } else {
        console.warn('Could not convert signature to base64 - signature will be missing from Excel');
      }
    } catch (e) {
      console.error('Failed to add signature:', e);
    }
  }

  // === SHEET 2: Détail des prestations ===
  const wsDetail = workbook.addWorksheet('Detail des prestations');

  wsDetail.columns = [
    { width: 14 },  // A: ND
    { width: 10 },  // B: Article
    { width: 50 },  // C: description
    { width: 12 },  // D: Prix
    { width: 10 },  // E: Quantité
    { width: 12 },  // F: Réfactions
    { width: 22 },  // G: Motif de la réfaction
    { width: 18 },  // H: Prix après réfaction
    { width: 20 },  // I: (extra space for header)
  ];

  // Row 1: Logo placeholder + "Attachement mois:" header + period
  wsDetail.mergeCells('A1:C1');
  const detailLogoPlaceholder = wsDetail.getCell('A1');
  detailLogoPlaceholder.value = 'Inséré logo';
  detailLogoPlaceholder.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: LIGHT_ROW_BG } };
  detailLogoPlaceholder.font = { color: { argb: DARK_TEXT }, size: 14 };
  
  wsDetail.mergeCells('D1:G1');
  const attachementLabel = wsDetail.getCell('D1');
  attachementLabel.value = 'Attachement mois:';
  attachementLabel.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: LIGHT_ROW_BG } };
  attachementLabel.font = { color: { argb: DARK_TEXT }, bold: true, size: 14 };
  attachementLabel.alignment = { horizontal: 'right' };

  wsDetail.mergeCells('H1:I1');
  const periodCell = wsDetail.getCell('H1');
  periodCell.value = workPeriod;
  periodCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: HEADER_BG } };
  periodCell.font = { color: { argb: 'FFFFFFFF' }, bold: true, size: 18 };
  periodCell.alignment = { horizontal: 'center' };

  // Row 2: Address + Tel/Fax + Email/Site
  wsDetail.mergeCells('A2:B2');
  wsDetail.getCell('A2').value = address || 'Adresse';
  setLightBg(wsDetail.getCell('A2'));
  wsDetail.getCell('A2').font = { color: { argb: DARK_TEXT }, bold: true };

  wsDetail.getCell('D2').value = 'Tél. : Numéro de téléphone';
  setLightBg(wsDetail.getCell('D2'));
  wsDetail.getCell('D2').font = { color: { argb: DARK_TEXT } };

  wsDetail.getCell('F2').value = 'Adresse de courrier';
  setLightBg(wsDetail.getCell('F2'));
  wsDetail.getCell('F2').font = { color: { argb: DARK_TEXT } };

  // Row 3: Postal/City + Fax + Site web
  wsDetail.mergeCells('A3:B3');
  wsDetail.getCell('A3').value = `${postalCode} ${city}` || 'Code postal, Ville';
  setLightBg(wsDetail.getCell('A3'));
  wsDetail.getCell('A3').font = { color: { argb: DARK_TEXT }, bold: true };

  wsDetail.getCell('D3').value = 'Fax : Numéro de télécopie';
  setLightBg(wsDetail.getCell('D3'));
  wsDetail.getCell('D3').font = { color: { argb: DARK_TEXT } };

  wsDetail.getCell('F3').value = 'Site web';
  setLightBg(wsDetail.getCell('F3'));
  wsDetail.getCell('F3').font = { color: { argb: DARK_TEXT } };

  // Row 4: Facturer à + Téléphone + N° Attachement
  wsDetail.getCell('A4').value = 'Facturer à :';
  setLightBg(wsDetail.getCell('A4'));
  wsDetail.getCell('A4').font = { color: { argb: DARK_TEXT }, bold: true };

  const billedToFirstLine = billedTo ? billedTo.split('\n')[0]?.trim() : '';
  wsDetail.getCell('B4').value = billedToFirstLine || '(Destinataire non renseigné)';
  setLightBg(wsDetail.getCell('B4'));
  wsDetail.getCell('B4').font = { color: { argb: DARK_TEXT }, bold: true };

  wsDetail.getCell('D4').value = 'Téléphone:';
  setLightBg(wsDetail.getCell('D4'));
  wsDetail.getCell('D4').font = { color: { argb: DARK_TEXT } };

  wsDetail.getCell('E4').value = phone ? `"${phone}"` : '';
  setLightBg(wsDetail.getCell('E4'));
  wsDetail.getCell('E4').font = { color: { argb: DARK_TEXT } };

  wsDetail.getCell('F4').value = 'N° Attachement :';
  setLightBg(wsDetail.getCell('F4'));
  wsDetail.getCell('F4').font = { color: { argb: DARK_TEXT } };

  wsDetail.getCell('G4').value = data.invoiceNumber || 'DIQ0126';
  setLightBg(wsDetail.getCell('G4'));
  wsDetail.getCell('G4').font = { color: { argb: DARK_TEXT }, bold: true };

  // Row 5: Adresse + Date des travaux
  wsDetail.getCell('A5').value = 'Adresse :';
  setLightBg(wsDetail.getCell('A5'));
  wsDetail.getCell('A5').font = { color: { argb: DARK_TEXT } };

  wsDetail.mergeCells('B5:C5');
  const detailBilledToLines = billedTo ? billedTo.split('\n').filter(l => l.trim()) : [];
  const billedAddress = detailBilledToLines.slice(1).join(', ');
  wsDetail.getCell('B5').value = billedAddress || '';
  setLightBg(wsDetail.getCell('B5'));
  wsDetail.getCell('B5').font = { color: { argb: DARK_TEXT } };

  wsDetail.getCell('F5').value = 'Date des travaux:';
  setLightBg(wsDetail.getCell('F5'));
  wsDetail.getCell('F5').font = { color: { argb: DARK_TEXT } };

  wsDetail.getCell('G5').value = workPeriod;
  setLightBg(wsDetail.getCell('G5'));
  wsDetail.getCell('G5').font = { color: { argb: DARK_TEXT }, bold: true };

  // Rows 6-8: Empty spacer rows
  for (let i = 6; i <= 8; i++) {
    for (let j = 1; j <= 8; j++) {
      setLightBg(wsDetail.getRow(i).getCell(j));
    }
  }

  // Row 9: Table header
  const detailHeaders = ['ND', 'Article', 'description', 'Prix', 'Quantité', 'Réfactions', 'Motif de la réfaction', 'Prix après réfaction'];
  const detailHeaderRow = wsDetail.getRow(9);
  detailHeaders.forEach((header, idx) => {
    const cell = detailHeaderRow.getCell(idx + 1);
    cell.value = header;
    setHeaderStyle(cell);
  });

  // Reuse parseArticlesList and priceMapForExcel defined earlier

  // Detail data rows - explode multi-article lines into separate rows
  rowIndex = 10;
  let detailRowIdx = 0;
  billableLines.forEach((line) => {
    const articlesList = parseArticlesList(line.listeArticles);
    
    // If no articles parsed, fall back to extractedArticle
    const articlesToProcess = articlesList.length > 0 
      ? articlesList 
      : [{ article: line.extractedArticle || '-', qty: 1 }];
    
    for (const { article, qty } of articlesToProcess) {
      // Look up price for this specific article
      const articleUpper = article.toUpperCase();
      const priceInfo = priceMapForExcel.get(articleUpper);
      
      // Calculate price for this single article
      const articlePrice = priceInfo?.price || (articlesToProcess.length === 1 ? (line.priceHT || 0) : 0);
      // Use the sector from price table for this specific article, fallback to line sector
      const articleSector = priceInfo?.sector || line.sector;
      const pct = articleSector === 'fibre' ? data.percentageFibre : data.percentageCuivre;
      const discountedPrice = articlePrice * pct / 100;

      const description = priceInfo?.description || line.articleDescription || 
        (articleSector === 'fibre' ? 'Intervention Fibre' : 'SAV accès cuivre');

      const row = wsDetail.getRow(rowIndex);
      // Prix après réfaction = prix bordereau original si pas de réfaction saisie
      // (la colonne réfaction est vide, donc on garde le prix original)
      const rowData = [
        line.nd || '-',
        article,
        description,
        articlePrice.toFixed(2) + ' €',
        String(qty),
        '', // Réfactions - laissé vide (saisie manuelle)
        '', // Motif de la réfaction - laissé vide (saisie manuelle)
        articlePrice.toFixed(2) + ' €' // Prix identique au prix bordereau si pas de réfaction
      ];

      const fillColor = detailRowIdx % 2 === 0 ? MEDIUM_ROW_BG : LIGHT_ROW_BG;

      rowData.forEach((value, colIdx) => {
        const cell = row.getCell(colIdx + 1);
        cell.value = value;
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: fillColor } };
        cell.font = { color: { argb: DARK_TEXT } };
        cell.border = {
          top: { style: 'thin', color: { argb: HEADER_BG } },
          bottom: { style: 'thin', color: { argb: HEADER_BG } },
          left: { style: 'thin', color: { argb: HEADER_BG } },
          right: { style: 'thin', color: { argb: HEADER_BG } }
        };
      });

      rowIndex++;
      detailRowIdx++;
    }
  });

  // Add logo to Detail sheet if available
  if (data.technicianInfo?.logo) {
    try {
      let logoBase64: string | null = null;
      let logoExtension: 'png' | 'jpeg' = 'png';
      
      const logoUrl = data.technicianInfo.logo;
      
      // Check if it's already a base64 data URL
      if (logoUrl.startsWith('data:image/')) {
        logoBase64 = logoUrl.split(',')[1];
        logoExtension = logoUrl.includes('image/png') ? 'png' : 'jpeg';
      } else if (logoUrl.startsWith('http')) {
        // It's a URL - fetch and convert to base64
        try {
          const response = await fetch(logoUrl);
          const blob = await response.blob();
          const arrayBuffer = await blob.arrayBuffer();
          const uint8Array = new Uint8Array(arrayBuffer);
          logoBase64 = btoa(String.fromCharCode(...uint8Array));
          logoExtension = blob.type.includes('png') ? 'png' : 'jpeg';
        } catch (fetchError) {
          console.error('Failed to fetch logo from URL for detail sheet:', fetchError);
        }
      }
      
      if (logoBase64) {
        const detailLogoId = workbook.addImage({
          base64: logoBase64,
          extension: logoExtension,
        });

        wsDetail.addImage(detailLogoId, {
          tl: { col: 0, row: 0 },
          ext: { width: 100, height: 50 }
        });
      }
    } catch (e) {
      console.error('Failed to add logo to detail sheet:', e);
    }
  }

  // Generate filename
  const filename = `FORM_ATTACH_${companyName.replace(/\s/g, '_')}_${workPeriod.replace(/\s/g, '_')}.xlsx`;

  // Generate file buffer
  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });

  // Try to use File System Access API for "Save As" dialog
  if ('showSaveFilePicker' in window) {
    try {
      const handle = await (window as any).showSaveFilePicker({
        suggestedName: filename,
        types: [
          {
            description: 'Fichier Excel',
            accept: {
              'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
            },
          },
        ],
      });
      const writable = await handle.createWritable();
      await writable.write(blob);
      await writable.close();
    } catch (err: any) {
      // User cancelled the save dialog
      if (err.name !== 'AbortError') {
        console.error('Failed to save file:', err);
        // Fallback to regular download
        saveAs(blob, filename);
      }
    }
  } else {
    // Fallback for browsers that don't support File System Access API
    saveAs(blob, filename);
  }
}
