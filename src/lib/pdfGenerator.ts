import { InvoiceData } from '@/types/billing';
import { isValidStatus } from './csvParser';

// Security: HTML escape function to prevent XSS attacks
function escapeHtml(text: string | null | undefined): string {
  if (!text) return '';
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// Convert URL to base64 data URL for reliable image embedding in print window
async function urlToBase64(url: string): Promise<string | null> {
  if (!url) return null;
  
  // Already a data URL
  if (url.startsWith('data:')) return url;
  
  // Try to fetch and convert HTTP URLs
  if (url.startsWith('http')) {
    try {
      // Method 1: Direct fetch
      const response = await fetch(url, { mode: 'cors', credentials: 'omit' });
      if (response.ok) {
        const blob = await response.blob();
        return new Promise((resolve) => {
          const reader = new FileReader();
          reader.onloadend = () => resolve(reader.result as string);
          reader.onerror = () => resolve(null);
          reader.readAsDataURL(blob);
        });
      }
    } catch (fetchError) {
      console.warn('Direct fetch failed, trying image method:', fetchError);
      
      // Method 2: Load via Image element
      try {
        return await new Promise((resolve) => {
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
                resolve(canvas.toDataURL('image/png'));
              } else {
                resolve(null);
              }
            } catch {
              resolve(null);
            }
          };
          img.onerror = () => resolve(null);
          img.src = url;
        });
      } catch {
        return null;
      }
    }
  }
  
  return null;
}

export function generateInvoiceHTML(data: InvoiceData): string {
  // Filter billable lines excluding ZERO articles
  const billableLines = data.lines.filter(
    l => isValidStatus(l.statut) && l.validationStatus === 'OK' && l.extractedArticle?.toUpperCase() !== 'ZERO'
  );

  // Séparer les articles "plus-value matériel" (facturés au donneur d'ordre mais 0€ technicien)
  const cuivreLines = billableLines.filter(l => l.sector === 'cuivre' && !l.isMaterialOnly);
  const fibreLines = billableLines.filter(l => l.sector === 'fibre' && !l.isMaterialOnly);
  const materialOnlyLines = billableLines.filter(l => l.isMaterialOnly);

  // Count articles by type
  const articleCounts: Record<string, { count: number; unitPrice: number; total: number; sector: string; isMaterialOnly: boolean }> = {};
  billableLines.forEach(line => {
    const article = line.extractedArticle || 'INCONNU';
    if (!articleCounts[article]) {
      articleCounts[article] = { count: 0, unitPrice: line.priceHT || 0, total: 0, sector: line.sector || 'cuivre', isMaterialOnly: !!line.isMaterialOnly };
    }
    articleCounts[article].count++;
    articleCounts[article].total += line.priceHT || 0;
  });

  // Calculate totals by sector (excluding material-only articles for technician payment)
  const totalCuivreHT = cuivreLines.reduce((sum, line) => sum + (line.priceHT || 0), 0);
  const totalFibreHT = fibreLines.reduce((sum, line) => sum + (line.priceHT || 0), 0);
  const totalMaterialOnlyHT = materialOnlyLines.reduce((sum, line) => sum + (line.priceHT || 0), 0);

  const totalCuivreAfterPercentage = totalCuivreHT * (data.percentageCuivre / 100);
  const totalFibreAfterPercentage = totalFibreHT * (data.percentageFibre / 100);
  // Les articles "plus-value matériel" ne sont pas inclus dans le montant technicien
  const totalAfterPercentage = totalCuivreAfterPercentage + totalFibreAfterPercentage;

  const praxedoDeduction = data.deductPraxedo ? data.praxedoAmount : 0;
  const materialDeduction = data.deductMaterial ? data.materialAmount : 0;
  const totalFinal = totalAfterPercentage - praxedoDeduction - materialDeduction;


  const discountCuivre = 100 - data.percentageCuivre;
  const discountFibre = 100 - data.percentageFibre;

  const getLinePercentage = (sector: string | null) => {
    return sector === 'fibre' ? data.percentageFibre : data.percentageCuivre;
  };
  
  // Escape all user-provided data for XSS prevention
  const safe = {
    invoiceNumber: escapeHtml(data.invoiceNumber),
    date: escapeHtml(data.date),
    companyName: escapeHtml(data.companyName),
    technicianName: escapeHtml(data.technicianInfo?.name),
    technicianCompany: escapeHtml(data.technicianInfo?.companyName),
    technicianAddress: escapeHtml(data.technicianInfo?.address),
    technicianPostalCode: escapeHtml(data.technicianInfo?.postalCode),
    technicianCity: escapeHtml(data.technicianInfo?.city),
    technicianPhone: escapeHtml(data.technicianInfo?.phone),
    technicianEmail: escapeHtml(data.technicianInfo?.email),
    technicianSiret: escapeHtml(data.technicianInfo?.siret),
    technicianWorkPeriod: escapeHtml(data.technicianInfo?.workPeriod),
    technicianBilledTo: escapeHtml(data.technicianInfo?.billedTo),
  };

  // Parse billedTo multi-line content
  const billedToLines = (data.technicianInfo?.billedTo || '').split('\n').map(line => escapeHtml(line.trim())).filter(Boolean);
  
  return `
    <!DOCTYPE html>
    <html lang="fr">
    <head>
      <meta charset="UTF-8">
      <title>Facture ${data.invoiceNumber}</title>
      <style>
        * { margin: 0; padding: 0; box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; color-adjust: exact !important; }
        @page {
          size: A4;
          margin: 10mm 12mm 10mm 12mm;
        }
        body { 
          font-family: 'Segoe UI', Arial, sans-serif; 
          padding: 0;
          color: #1a1a2e;
          background: white;
        }
        .page-1 {
          min-height: auto;
          display: flex;
          flex-direction: column;
          box-sizing: border-box;
        }
        
        /* NEW HEADER LAYOUT */
        .header-new {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          margin-bottom: 16px;
          gap: 30px;
        }
        .header-left {
          flex: 1;
        }
        .header-right {
          flex: 0 0 auto;
          min-width: 240px;
        }
        .invoice-label {
          font-size: 28px;
          font-weight: 800;
          color: #1a1a2e;
          margin-bottom: 12px;
          letter-spacing: -0.5px;
          border-bottom: 3px solid #2563eb;
          padding-bottom: 4px;
          display: inline-block;
        }
        .technician-name {
          font-size: 18px;
          font-weight: 700;
          color: #1a1a2e;
          margin-bottom: 4px;
        }
        .technician-details {
          font-size: 11px;
          color: #475569;
          line-height: 1.5;
        }
        .technician-details div {
          margin-bottom: 1px;
        }
        .technician-details strong {
          color: #1a1a2e;
        }
        
        /* Client box - professional bordered section */
        .client-box {
          background: linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%);
          border: 2px solid #e2e8f0;
          border-left: 3px solid #2563eb;
          border-radius: 6px;
          padding: 10px 14px;
          text-align: left;
        }
        .client-label {
          font-size: 9px;
          color: #2563eb;
          text-transform: uppercase;
          letter-spacing: 0.8px;
          margin-bottom: 6px;
          font-weight: 700;
        }
        .client-address {
          font-size: 11px;
          color: #1a1a2e;
          line-height: 1.5;
          white-space: pre-line;
          font-weight: 500;
        }
        
        /* Info section */
        .info-section {
          background: linear-gradient(135deg, #eff6ff 0%, #f0f9ff 100%);
          border: 1px solid #bfdbfe;
          border-radius: 6px;
          padding: 10px 14px;
          margin-bottom: 14px;
          display: flex;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 10px;
        }
        .info-item {
          font-size: 10px;
        }
        .info-item .label {
          color: #64748b;
          font-weight: 500;
        }
        .info-item .value {
          color: #1a1a2e;
          font-weight: 700;
        }
        .info-item.highlight .value {
          color: #2563eb;
        }
        
        .summary-box {
          background: linear-gradient(180deg, #ffffff 0%, #f8fafc 100%);
          border: 2px solid #e2e8f0;
          border-radius: 8px;
          padding: 14px 18px;
          margin-bottom: 12px;
          flex-grow: 1;
          display: flex;
          flex-direction: column;
          box-shadow: 0 2px 8px rgba(0, 0, 0, 0.03);
        }
        .summary-box h2 {
          font-size: 12px;
          margin-bottom: 10px;
          color: #1a1a2e;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.5px;
          padding-bottom: 6px;
          border-bottom: 1px solid #e2e8f0;
        }
        .summary-table {
          width: 100%;
          border-collapse: collapse;
        }
        .summary-table td {
          padding: 6px 0;
          border-bottom: 1px solid #f1f5f9;
          font-size: 11px;
        }
        .summary-table .label { color: #64748b; }
        .summary-table .value { text-align: right; font-weight: 600; color: #1a1a2e; }
        .summary-table .deduction { color: #dc2626; font-weight: 700; }
        .summary-table .total-row td {
          border-top: 2px solid #2563eb;
          border-bottom: none;
          padding-top: 10px;
          background: linear-gradient(90deg, transparent 0%, #eff6ff 100%);
        }
        .summary-table .total-value {
          font-size: 18px;
          color: #2563eb;
          font-weight: 800;
        }
        .sector-badge {
          display: inline-block;
          padding: 2px 8px;
          border-radius: 4px;
          font-size: 11px;
          font-weight: 600;
        }
        .sector-cuivre { background: #fef3c7; color: #d97706; }
        .sector-fibre { background: #e0f2fe; color: #0284c7; }
        
        table { 
          width: 100%; 
          border-collapse: collapse; 
          margin-bottom: 16px;
        }
        th { 
          background: #2563eb; 
          color: white; 
          padding: 6px 10px; 
          text-align: left;
          font-size: 10px;
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }
        td { 
          padding: 6px 10px; 
          border-bottom: 1px solid #e2e8f0;
          font-size: 11px;
        }
        tr:nth-child(even) { background: #f8fafc; }
        .text-right { text-align: right; }
        .text-center { text-align: center; }
        .footer {
          margin-top: auto;
          padding-top: 20px;
          border-top: 1px solid #e2e8f0;
          text-align: center;
          color: #94a3b8;
          font-size: 11px;
        }
        .footer-page1 {
          margin-top: 24px;
          padding-top: 16px;
          border-top: 1px solid #e2e8f0;
        }
        .tva-notice {
          background: linear-gradient(90deg, #fefce8 0%, #fef9c3 100%);
          border: 1px solid #fde047;
          border-left: 3px solid #eab308;
          border-radius: 4px;
          padding: 6px 10px;
          font-size: 9px;
          color: #854d0e;
          text-align: center;
          margin-top: 10px;
          font-weight: 500;
        }
        .signature-block {
          margin-top: 14px;
          display: flex;
          justify-content: flex-end;
        }
        .signature-block img {
          max-width: 120px;
          max-height: 50px;
        }
        .signature-label {
          font-size: 10px;
          color: #64748b;
          margin-bottom: 4px;
        }
        .signature-name {
          font-size: 9px;
          color: #64748b;
          margin-top: 2px;
        }
        .footer-page1 {
          margin-top: 12px;
          padding-top: 10px;
          border-top: 1px solid #e2e8f0;
        }
        .detail-table th { 
          padding: 4px 6px; 
          font-size: 9px;
        }
        .detail-table td { 
          padding: 3px 6px; 
          font-size: 10px;
          line-height: 1.2;
        }
        .detail-table .sector-badge {
          padding: 1px 4px;
          font-size: 8px;
        }
        .logo-section {
          margin-bottom: 8px;
        }
        .logo-section img {
          max-height: 40px;
          max-width: 120px;
          object-fit: contain;
        }
        /* Watermark */
        .watermark {
          position: fixed;
          top: 50%;
          left: 50%;
          transform: translate(-50%, -50%);
          opacity: 0.04;
          pointer-events: none;
          z-index: 0;
        }
        .watermark img {
          max-width: 400px;
          max-height: 400px;
        }
        @media print {
          body { padding: 0; margin: 0; }
          .page-1 { 
            min-height: auto; 
            height: auto;
          }
          .no-print { display: none; }
        }
        @media screen {
          body { padding: 20px 30px; }
        }
        /* Watermark */
      </style>
    </head>
    <body>
      <!-- PAGE 1: Summary -->
      <div class="page-1">
        <!-- New Header Layout -->
        <div class="header-new">
          <div class="header-left">
            ${data.technicianInfo?.logo ? `
            <div class="logo-section">
              <img src="${data.technicianInfo.logo}" alt="Logo" />
            </div>
            ` : ''}
            <div class="invoice-label">FACTURE</div>
            <div class="technician-name">${safe.technicianCompany || safe.technicianName}</div>
            <div class="technician-details">
              <div>${safe.technicianAddress}</div>
              <div>${safe.technicianPostalCode} ${safe.technicianCity}</div>
              <div>Tél : ${safe.technicianPhone}${safe.technicianEmail ? ` - Email : ${safe.technicianEmail}` : ''}</div>
              ${safe.technicianSiret ? `<div>SIRET : ${safe.technicianSiret}</div>` : ''}
            </div>
          </div>
          <div class="header-right">
            ${billedToLines.length > 0 ? `
            <div class="client-box">
              <div class="client-label">Facturé à</div>
              <div class="client-address">${billedToLines.join('<br>')}</div>
            </div>
            ` : ''}
          </div>
        </div>

        <!-- Info Section -->
        <div class="info-section">
          <div class="info-item">
            <span class="label">Date : </span>
            <span class="value">${safe.date}</span>
          </div>
          <div class="info-item highlight">
            <span class="label">Période des travaux : </span>
            <span class="value">${safe.technicianWorkPeriod}</span>
          </div>
          <div class="info-item">
            <span class="label">N° : </span>
            <span class="value">${safe.invoiceNumber}</span>
          </div>
        </div>


        <div class="summary-box">
          <h2>Récapitulatif financier</h2>
          <table class="summary-table">
            <tr>
              <td class="label">Interventions facturables</td>
              <td class="value">${billableLines.length}</td>
            </tr>
            <tr>
              <td class="label">Total HT Cuivre Lot 2</td>
              <td class="value">${totalCuivreAfterPercentage.toFixed(2)} €</td>
            </tr>
            ${totalFibreHT > 0 ? `
            <tr>
              <td class="label">Total HT Fibre Lot 1</td>
              <td class="value">${totalFibreAfterPercentage.toFixed(2)} €</td>
            </tr>
            ` : ''}
            <tr>
              <td class="label"><strong>Total HT</strong></td>
              <td class="value">${totalAfterPercentage.toFixed(2)} €</td>
            </tr>
            ${data.deductPraxedo ? `
            <tr>
              <td class="label">Déduction abonnement Praxedo</td>
              <td class="value deduction">-${praxedoDeduction.toFixed(2)} €</td>
            </tr>
            ` : ''}
            ${data.deductMaterial && data.materialAmount > 0 ? `
            <tr>
              <td class="label">Déduction matériel</td>
              <td class="value deduction">-${materialDeduction.toFixed(2)} €</td>
            </tr>
            ` : ''}
            <tr class="total-row">
              <td class="label"><strong>TOTAL NET HT</strong></td>
              <td class="value total-value">${totalFinal.toFixed(2)} €</td>
            </tr>
          </table>
          
          <div class="tva-notice">
            TVA non applicable, article 293 B du Code Général des Impôts
          </div>
          
        </div>

        ${data.technicianInfo?.signature ? `
        <div class="signature-block">
          <div style="text-align: center;">
            <p class="signature-label">Signature</p>
            <img src="${data.technicianInfo.signature}" alt="Signature" />
            <p class="signature-name">${safe.technicianName}</p>
          </div>
        </div>
        ` : ''}

        <div class="footer-page1">
          <p style="text-align: center; color: #64748b; font-size: 9px;">
            ${safe.technicianCompany || safe.companyName}${safe.technicianAddress ? ` - ${safe.technicianAddress}` : ''}${safe.technicianPostalCode || safe.technicianCity ? ` ${safe.technicianPostalCode} ${safe.technicianCity}` : ''}<br/>
            ${safe.technicianSiret ? `SIRET : ${safe.technicianSiret}` : ''}${safe.technicianPhone ? ` - Tél : ${safe.technicianPhone}` : ''}${safe.technicianEmail ? ` - Email : ${safe.technicianEmail}` : ''}
          </p>
        </div>
      </div>
    </body>
    </html>
  `;
}

export function printInvoiceHTML(html: string): void {
  const printWindow = window.open('', '_blank');
  if (printWindow) {
    printWindow.document.write(html);
    printWindow.document.close();
    printWindow.onload = () => {
      printWindow.print();
    };
  }
}

// Async version that converts URLs to base64 for reliable printing
export async function generateInvoiceHTMLAsync(data: InvoiceData): Promise<string> {
  // Pre-convert images to base64 if they are URLs
  let logoBase64: string | null = null;
  let signatureBase64: string | null = null;
  
  if (data.technicianInfo?.logo) {
    logoBase64 = await urlToBase64(data.technicianInfo.logo);
  }
  
  if (data.technicianInfo?.signature) {
    signatureBase64 = await urlToBase64(data.technicianInfo.signature);
  }
  
  // Create modified data with base64 images
  const modifiedData: InvoiceData = {
    ...data,
    technicianInfo: data.technicianInfo ? {
      ...data.technicianInfo,
      logo: logoBase64 || data.technicianInfo.logo,
      signature: signatureBase64 || data.technicianInfo.signature,
    } : undefined,
  };
  
  return generateInvoiceHTML(modifiedData);
}

// Legacy function for backwards compatibility
export function generateInvoicePDF(data: InvoiceData): void {
  const html = generateInvoiceHTML(data);
  printInvoiceHTML(html);
}

// Async version for reliable image handling
export async function generateInvoicePDFAsync(data: InvoiceData): Promise<void> {
  const html = await generateInvoiceHTMLAsync(data);
  printInvoiceHTML(html);
}