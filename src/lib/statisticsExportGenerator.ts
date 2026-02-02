import ExcelJS from 'exceljs';
import { saveAs } from 'file-saver';
import type { InvoiceHistoryEntry } from '@/hooks/useInvoiceHistory';

// Professional color theme
const HEADER_BG = '2563EB';           // Primary blue
const LIGHT_ROW_BG = 'FFFFFF';        // White
const MEDIUM_ROW_BG = 'EFF6FF';       // Very light blue
const TOTAL_BG = '1E40AF';            // Dark blue for totals
const DARK_TEXT = '1E3A8A';           // Dark blue text
const WHITE = 'FFFFFF';
const SUCCESS_BG = '16A34A';          // Green for positive
const CUIVRE_BG = 'FEF3C7';           // Amber light
const FIBRE_BG = 'DBEAFE';            // Blue light

interface TechnicianStats {
  id: string;
  name: string;
  total: number;
  count: number;
  average: number;
  cuivreTotal: number;
  fibreTotal: number;
}

interface StatisticsExportData {
  invoices: InvoiceHistoryEntry[];
  period: 'week' | 'month' | 'year';
  technicianStats?: TechnicianStats[];
  organisationName?: string;
}

export async function generateStatisticsExcel(data: StatisticsExportData): Promise<void> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Jarod - Statistiques';
  workbook.created = new Date();

  const { invoices, period, technicianStats, organisationName } = data;

  // Calculate global stats
  const totalRevenue = invoices.reduce((sum, inv) => sum + inv.net_amount, 0);
  const totalInvoices = invoices.length;
  const averageRevenue = totalInvoices > 0 ? totalRevenue / totalInvoices : 0;

  // Calculate sector totals
  let totalCuivre = 0;
  let totalFibre = 0;
  invoices.forEach(invoice => {
    const summary = invoice.summary_data as any;
    if (summary?.lots) {
      totalCuivre += summary.lots.cuivre || 0;
      totalFibre += summary.lots.fibre || 0;
    }
  });

  // Get period label
  const periodLabels = {
    week: '7 derniers jours',
    month: '30 derniers jours',
    year: '12 derniers mois'
  };

  // === SHEET 1: Synthèse ===
  const wsSummary = workbook.addWorksheet('Synthèse');

  wsSummary.columns = [
    { width: 5 },   // A: margin
    { width: 30 },  // B: Label
    { width: 25 },  // C: Value
    { width: 20 },  // D: Extra
    { width: 20 },  // E: Extra
  ];

  // Header styling helper
  const setHeaderStyle = (cell: ExcelJS.Cell) => {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: HEADER_BG } };
    cell.font = { color: { argb: WHITE }, bold: true, size: 12 };
    cell.alignment = { vertical: 'middle', horizontal: 'center' };
  };

  const setLabelStyle = (cell: ExcelJS.Cell) => {
    cell.font = { color: { argb: DARK_TEXT }, bold: true, size: 11 };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: LIGHT_ROW_BG } };
  };

  const setValueStyle = (cell: ExcelJS.Cell) => {
    cell.font = { color: { argb: DARK_TEXT }, size: 11 };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: MEDIUM_ROW_BG } };
    cell.alignment = { horizontal: 'right' };
  };

  // Title
  let row = 2;
  wsSummary.mergeCells('B2:E2');
  const titleCell = wsSummary.getCell('B2');
  titleCell.value = '📊 RAPPORT STATISTIQUES';
  titleCell.font = { bold: true, size: 20, color: { argb: HEADER_BG } };
  titleCell.alignment = { horizontal: 'center' };
  wsSummary.getRow(2).height = 35;

  // Subtitle with period and org name
  row = 3;
  wsSummary.mergeCells('B3:E3');
  const subtitleCell = wsSummary.getCell('B3');
  subtitleCell.value = `${organisationName || 'Mon entreprise'} — ${periodLabels[period]}`;
  subtitleCell.font = { size: 12, color: { argb: '64748B' } };
  subtitleCell.alignment = { horizontal: 'center' };

  // Date
  row = 4;
  wsSummary.mergeCells('B4:E4');
  const dateCell = wsSummary.getCell('B4');
  dateCell.value = `Généré le ${new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}`;
  dateCell.font = { size: 10, color: { argb: '94A3B8' }, italic: true };
  dateCell.alignment = { horizontal: 'center' };

  // Global stats section
  row = 6;
  wsSummary.mergeCells('B6:E6');
  const globalHeader = wsSummary.getCell('B6');
  globalHeader.value = 'INDICATEURS GLOBAUX';
  setHeaderStyle(globalHeader);
  wsSummary.getRow(6).height = 25;

  // Stats rows
  const globalStats = [
    ['Total Revenus', `${totalRevenue.toFixed(2)} €`],
    ['Nombre de factures', totalInvoices.toString()],
    ['Moyenne par facture', `${averageRevenue.toFixed(2)} €`],
    ['Total Cuivre (Lot 2)', `${totalCuivre.toFixed(2)} €`],
    ['Total Fibre (Lot 1)', `${totalFibre.toFixed(2)} €`],
  ];

  row = 7;
  globalStats.forEach(([label, value], idx) => {
    const currentRow = row + idx;
    setLabelStyle(wsSummary.getCell(`B${currentRow}`));
    wsSummary.getCell(`B${currentRow}`).value = label;
    setValueStyle(wsSummary.getCell(`C${currentRow}`));
    wsSummary.getCell(`C${currentRow}`).value = value;
  });

  // Technician comparison section (if available)
  if (technicianStats && technicianStats.length > 0) {
    row = 14;
    wsSummary.mergeCells(`B${row}:E${row}`);
    const techHeader = wsSummary.getCell(`B${row}`);
    techHeader.value = 'PERFORMANCE PAR TECHNICIEN';
    setHeaderStyle(techHeader);
    wsSummary.getRow(row).height = 25;

    // Table headers
    row++;
    const headers = ['Technicien', 'Total Revenus', 'Factures', 'Moyenne'];
    headers.forEach((header, idx) => {
      const cell = wsSummary.getCell(row, idx + 2);
      cell.value = header;
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: TOTAL_BG } };
      cell.font = { color: { argb: WHITE }, bold: true, size: 10 };
      cell.alignment = { horizontal: 'center' };
    });

    // Technician rows
    row++;
    technicianStats.forEach((tech, idx) => {
      const currentRow = row + idx;
      const bgColor = idx % 2 === 0 ? MEDIUM_ROW_BG : LIGHT_ROW_BG;

      // Name
      const nameCell = wsSummary.getCell(`B${currentRow}`);
      nameCell.value = tech.name;
      nameCell.font = { color: { argb: DARK_TEXT }, bold: true };
      nameCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bgColor } };

      // Total
      const totalCell = wsSummary.getCell(`C${currentRow}`);
      totalCell.value = `${tech.total.toFixed(2)} €`;
      totalCell.font = { color: { argb: SUCCESS_BG } };
      totalCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bgColor } };
      totalCell.alignment = { horizontal: 'right' };

      // Count
      const countCell = wsSummary.getCell(`D${currentRow}`);
      countCell.value = tech.count;
      countCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bgColor } };
      countCell.alignment = { horizontal: 'center' };

      // Average
      const avgCell = wsSummary.getCell(`E${currentRow}`);
      avgCell.value = `${tech.average.toFixed(2)} €`;
      avgCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bgColor } };
      avgCell.alignment = { horizontal: 'right' };
    });
  }

  // === SHEET 2: Détail des factures ===
  const wsDetail = workbook.addWorksheet('Détail factures');

  wsDetail.columns = [
    { width: 5 },   // A: margin
    { width: 20 },  // B: N° Facture
    { width: 15 },  // C: Date
    { width: 25 },  // D: Technicien
    { width: 15 },  // E: Interventions
    { width: 15 },  // F: Total HT
    { width: 15 },  // G: Déductions
    { width: 18 },  // H: Montant Net
  ];

  // Title
  wsDetail.mergeCells('B2:H2');
  const detailTitle = wsDetail.getCell('B2');
  detailTitle.value = '📋 DÉTAIL DES FACTURES';
  detailTitle.font = { bold: true, size: 18, color: { argb: HEADER_BG } };
  detailTitle.alignment = { horizontal: 'center' };
  wsDetail.getRow(2).height = 30;

  // Table headers
  row = 4;
  const detailHeaders = ['N° Facture', 'Date', 'Technicien', 'Interventions', 'Total HT', 'Déductions', 'Montant Net'];
  detailHeaders.forEach((header, idx) => {
    const cell = wsDetail.getCell(row, idx + 2);
    cell.value = header;
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: HEADER_BG } };
    cell.font = { color: { argb: WHITE }, bold: true, size: 10 };
    cell.alignment = { horizontal: 'center' };
    cell.border = {
      top: { style: 'thin', color: { argb: HEADER_BG } },
      bottom: { style: 'thin', color: { argb: HEADER_BG } },
    };
  });

  // Invoice rows
  row = 5;
  invoices.forEach((invoice, idx) => {
    const currentRow = row + idx;
    const bgColor = idx % 2 === 0 ? MEDIUM_ROW_BG : LIGHT_ROW_BG;

    const rowData = [
      invoice.invoice_number,
      new Date(invoice.created_at).toLocaleDateString('fr-FR'),
      invoice.technician_name,
      invoice.interventions_count,
      `${invoice.total_ht.toFixed(2)} €`,
      `${invoice.total_deductions.toFixed(2)} €`,
      `${invoice.net_amount.toFixed(2)} €`,
    ];

    rowData.forEach((value, colIdx) => {
      const cell = wsDetail.getCell(currentRow, colIdx + 2);
      cell.value = value;
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bgColor } };
      cell.font = { color: { argb: DARK_TEXT } };
      cell.border = {
        bottom: { style: 'thin', color: { argb: 'E2E8F0' } },
      };
      if (colIdx >= 3) {
        cell.alignment = { horizontal: 'right' };
      }
    });
  });

  // Total row
  const totalRow = row + invoices.length + 1;
  wsDetail.getCell(`F${totalRow}`).value = 'TOTAL';
  wsDetail.getCell(`F${totalRow}`).font = { bold: true, color: { argb: WHITE } };
  wsDetail.getCell(`F${totalRow}`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: TOTAL_BG } };
  wsDetail.getCell(`F${totalRow}`).alignment = { horizontal: 'right' };

  wsDetail.getCell(`G${totalRow}`).value = `${invoices.reduce((s, i) => s + i.total_deductions, 0).toFixed(2)} €`;
  wsDetail.getCell(`G${totalRow}`).font = { bold: true, color: { argb: WHITE } };
  wsDetail.getCell(`G${totalRow}`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: TOTAL_BG } };
  wsDetail.getCell(`G${totalRow}`).alignment = { horizontal: 'right' };

  wsDetail.getCell(`H${totalRow}`).value = `${totalRevenue.toFixed(2)} €`;
  wsDetail.getCell(`H${totalRow}`).font = { bold: true, color: { argb: WHITE } };
  wsDetail.getCell(`H${totalRow}`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: TOTAL_BG } };
  wsDetail.getCell(`H${totalRow}`).alignment = { horizontal: 'right' };

  // Generate file
  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  
  const dateStr = new Date().toISOString().split('T')[0];
  const fileName = `Statistiques_${periodLabels[period].replace(/\s+/g, '_')}_${dateStr}.xlsx`;
  
  // Try to use "Save As" dialog, fallback to direct download
  try {
    if ('showSaveFilePicker' in window) {
      const handle = await (window as any).showSaveFilePicker({
        suggestedName: fileName,
        types: [{
          description: 'Fichier Excel',
          accept: { 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'] }
        }]
      });
      const writable = await handle.createWritable();
      await writable.write(blob);
      await writable.close();
      return;
    }
  } catch (e) {
    // User cancelled or API not available
  }
  
  saveAs(blob, fileName);
}

export function generateStatisticsPDF(data: StatisticsExportData): void {
  const { invoices, period, technicianStats, organisationName } = data;

  // Calculate stats
  const totalRevenue = invoices.reduce((sum, inv) => sum + inv.net_amount, 0);
  const totalInvoices = invoices.length;
  const averageRevenue = totalInvoices > 0 ? totalRevenue / totalInvoices : 0;

  let totalCuivre = 0;
  let totalFibre = 0;
  invoices.forEach(invoice => {
    const summary = invoice.summary_data as any;
    if (summary?.lots) {
      totalCuivre += summary.lots.cuivre || 0;
      totalFibre += summary.lots.fibre || 0;
    }
  });

  const periodLabels = {
    week: '7 derniers jours',
    month: '30 derniers jours',
    year: '12 derniers mois'
  };

  const formatCurrency = (value: number) => 
    new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(value);

  const html = `
    <!DOCTYPE html>
    <html lang="fr">
    <head>
      <meta charset="UTF-8">
      <title>Rapport Statistiques</title>
      <style>
        * { margin: 0; padding: 0; box-sizing: border-box; -webkit-print-color-adjust: exact !important; }
        @page { size: A4; margin: 15mm; }
        body { font-family: 'Segoe UI', Arial, sans-serif; color: #1a1a2e; background: white; padding: 20px; }
        .header { text-align: center; margin-bottom: 30px; }
        .title { font-size: 28px; font-weight: 800; color: #2563eb; margin-bottom: 8px; }
        .subtitle { color: #64748b; font-size: 14px; }
        .date { color: #94a3b8; font-size: 12px; font-style: italic; margin-top: 5px; }
        .section { margin-bottom: 25px; }
        .section-title { background: linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%); color: white; padding: 10px 15px; font-size: 14px; font-weight: 700; border-radius: 6px 6px 0 0; text-transform: uppercase; letter-spacing: 0.5px; }
        .section-content { border: 1px solid #e2e8f0; border-top: none; border-radius: 0 0 6px 6px; padding: 15px; }
        .stats-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 15px; }
        .stat-card { background: linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%); border-radius: 8px; padding: 15px; }
        .stat-label { color: #64748b; font-size: 11px; text-transform: uppercase; letter-spacing: 0.5px; }
        .stat-value { color: #1e3a8a; font-size: 22px; font-weight: 700; margin-top: 4px; }
        .stat-value.success { color: #16a34a; }
        table { width: 100%; border-collapse: collapse; }
        th { background: #1e40af; color: white; padding: 10px 8px; font-size: 11px; text-transform: uppercase; text-align: left; }
        td { padding: 8px; border-bottom: 1px solid #e2e8f0; font-size: 12px; }
        tr:nth-child(even) { background: #f8fafc; }
        .text-right { text-align: right; }
        .badge { display: inline-block; padding: 3px 8px; border-radius: 4px; font-size: 10px; font-weight: 600; }
        .badge-1 { background: #fef3c7; color: #d97706; }
        .badge-2 { background: #dbeafe; color: #2563eb; }
        .badge-3 { background: #dcfce7; color: #16a34a; }
        .tech-rank { width: 30px; height: 30px; border-radius: 50%; background: #eff6ff; color: #2563eb; font-weight: 700; display: flex; align-items: center; justify-content: center; font-size: 14px; }
        .progress-bar { height: 8px; background: #e2e8f0; border-radius: 4px; overflow: hidden; margin-top: 5px; }
        .progress-fill { height: 100%; background: linear-gradient(90deg, #2563eb, #3b82f6); border-radius: 4px; }
        .footer { margin-top: 30px; text-align: center; color: #94a3b8; font-size: 11px; border-top: 1px solid #e2e8f0; padding-top: 15px; }
      </style>
    </head>
    <body>
      <div class="header">
        <div class="title">📊 Rapport Statistiques</div>
        <div class="subtitle">${organisationName || 'Mon entreprise'} — ${periodLabels[period]}</div>
        <div class="date">Généré le ${new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}</div>
      </div>

      <div class="section">
        <div class="section-title">Indicateurs globaux</div>
        <div class="section-content">
          <div class="stats-grid">
            <div class="stat-card">
              <div class="stat-label">Total Revenus</div>
              <div class="stat-value success">${formatCurrency(totalRevenue)}</div>
            </div>
            <div class="stat-card">
              <div class="stat-label">Nombre de factures</div>
              <div class="stat-value">${totalInvoices}</div>
            </div>
            <div class="stat-card">
              <div class="stat-label">Moyenne par facture</div>
              <div class="stat-value">${formatCurrency(averageRevenue)}</div>
            </div>
            <div class="stat-card">
              <div class="stat-label">Répartition</div>
              <div style="margin-top: 5px;">
                <span class="badge badge-1">Cuivre: ${formatCurrency(totalCuivre)}</span>
                <span class="badge badge-2" style="margin-left: 5px;">Fibre: ${formatCurrency(totalFibre)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      ${technicianStats && technicianStats.length > 0 ? `
      <div class="section">
        <div class="section-title">Performance par technicien</div>
        <div class="section-content">
          <table>
            <thead>
              <tr>
                <th style="width: 40px;">#</th>
                <th>Technicien</th>
                <th class="text-right">Total</th>
                <th class="text-right">Factures</th>
                <th class="text-right">Moyenne</th>
              </tr>
            </thead>
            <tbody>
              ${technicianStats.map((tech, idx) => {
                const maxTotal = technicianStats[0]?.total || 1;
                const percentage = (tech.total / maxTotal) * 100;
                return `
                <tr>
                  <td><div class="tech-rank">${idx + 1}</div></td>
                  <td>
                    <strong>${tech.name}</strong>
                    <div class="progress-bar"><div class="progress-fill" style="width: ${percentage}%;"></div></div>
                  </td>
                  <td class="text-right" style="color: #16a34a; font-weight: 600;">${formatCurrency(tech.total)}</td>
                  <td class="text-right">${tech.count}</td>
                  <td class="text-right">${formatCurrency(tech.average)}</td>
                </tr>
              `}).join('')}
            </tbody>
          </table>
        </div>
      </div>
      ` : ''}

      <div class="section">
        <div class="section-title">Dernières factures</div>
        <div class="section-content">
          <table>
            <thead>
              <tr>
                <th>N° Facture</th>
                <th>Date</th>
                <th>Technicien</th>
                <th class="text-right">Montant Net</th>
              </tr>
            </thead>
            <tbody>
              ${invoices.slice(0, 10).map(invoice => `
                <tr>
                  <td><strong>${invoice.invoice_number}</strong></td>
                  <td>${new Date(invoice.created_at).toLocaleDateString('fr-FR')}</td>
                  <td>${invoice.technician_name}</td>
                  <td class="text-right" style="font-weight: 600;">${formatCurrency(invoice.net_amount)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>

      <div class="footer">
        Rapport généré par Jarod • ${new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
      </div>
    </body>
    </html>
  `;

  // Open print window
  const printWindow = window.open('', '_blank', 'width=800,height=600');
  if (printWindow) {
    printWindow.document.write(html);
    printWindow.document.close();
    printWindow.onload = () => {
      setTimeout(() => {
        printWindow.print();
      }, 300);
    };
  }
}
