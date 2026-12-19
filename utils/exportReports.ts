import * as FileSystem from 'expo-file-system/legacy';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import XLSX from 'xlsx-js-style';
import type { Category, Transaction, Wallet } from '@/types/finance';
import { formatDateShort } from './date';
import { formatCurrency } from './formatCurrency';

interface ExportPayload {
  userName: string;
  wallets: Wallet[];
  transactions: Transaction[];
  categories: Category[];
  totalBalance: number;
}

export async function exportTransactionsPDF({
  userName,
  wallets,
  transactions,
  categories,
  totalBalance,
}: ExportPayload) {
  const catMap = new Map(categories.map((c) => [c.id, c.name]));
  const walMap = new Map(wallets.map((w) => [w.id, w.name]));

  const totalIncome = transactions
    .filter((t) => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0);
  const totalExpense = transactions
    .filter((t) => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);

  const walletCards = wallets
    .map(
      (w) => `
      <div class="wallet-card">
        <div class="wallet-name">${w.name}</div>
        <div class="wallet-bal">${formatCurrency(w.balance)}</div>
      </div>`,
    )
    .join('');

  const rows = transactions
    .map((t) => {
      const cat =
        t.type === 'transfer' ? 'Transfer' : (catMap.get(t.categoryId ?? '') ?? 'Lainnya');
      const wal = walMap.get(t.walletId) ?? '-';
      const sign = t.type === 'income' ? '+' : t.type === 'expense' ? '-' : '';
      const cls = t.type === 'income' ? 'inc' : t.type === 'expense' ? 'exp' : 'trf';
      return `
        <tr>
          <td>${formatDateShort(t.date)}</td>
          <td><strong>${t.note?.trim() || cat}</strong><br/><span class="muted">${cat}</span></td>
          <td>${wal}</td>
          <td class="right ${cls}">${sign}${formatCurrency(t.amount)}</td>
        </tr>`;
    })
    .join('');

  const printedAt = new Date().toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });

  const html = `
  <!DOCTYPE html>
  <html>
    <head>
      <meta charset="utf-8" />
      <style>
        body {
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
          background: #FFFFFF;
          color: #111827;
          margin: 0;
          padding: 28px;
        }
        .header {
          background: #14151A;
          color: #FFFFFF;
          border-radius: 18px;
          padding: 24px;
          border-bottom: 4px solid #B5F261;
        }
        .badge {
          display: inline-block;
          background: rgba(181, 242, 97, 0.18);
          color: #B5F261;
          padding: 4px 10px;
          border-radius: 999px;
          font-size: 11px;
          font-weight: 700;
          letter-spacing: 0.5px;
        }
        h1 { margin: 10px 0 4px; font-size: 26px; }
        .sub { color: #9CA3AF; font-size: 13px; margin: 0; }
        .summary { display: flex; gap: 12px; margin-top: 18px; }
        .stat {
          flex: 1;
          background: #F9FAFB;
          border: 1px solid #E5E7EB;
          border-radius: 14px;
          padding: 14px;
        }
        .stat-label { font-size: 11px; color: #6B7280; text-transform: uppercase; font-weight: 700; }
        .stat-val { font-size: 17px; font-weight: 800; margin-top: 4px; }
        .stat-val.lime { color: #3F6212; }
        .stat-val.red { color: #B91C1C; }
        h2 { font-size: 15px; margin: 24px 0 10px; color: #111827; }
        .wallets { display: flex; gap: 10px; flex-wrap: wrap; }
        .wallet-card {
          flex: 1;
          min-width: 140px;
          background: #14151A;
          color: #FFFFFF;
          padding: 12px 14px;
          border-radius: 12px;
        }
        .wallet-name { font-size: 11px; color: #9CA3AF; }
        .wallet-bal { font-size: 14px; font-weight: 700; color: #B5F261; margin-top: 4px; }
        table { width: 100%; border-collapse: collapse; margin-top: 8px; }
        th {
          text-align: left;
          font-size: 11px;
          text-transform: uppercase;
          color: #FFFFFF;
          background: #14151A;
          padding: 10px 8px;
        }
        td {
          padding: 10px 8px;
          font-size: 12px;
          border-bottom: 1px solid #E5E7EB;
          vertical-align: top;
        }
        tr:nth-child(even) td { background: #F9FAFB; }
        .muted { color: #6B7280; font-size: 11px; }
        .right { text-align: right; font-weight: 700; white-space: nowrap; }
        .inc { color: #15803D; }
        .exp { color: #B91C1C; }
        .trf { color: #4B5563; }
        .footer {
          margin-top: 28px;
          padding-top: 12px;
          border-top: 1px solid #E5E7EB;
          font-size: 11px;
          color: #6B7280;
          text-align: center;
        }
      </style>
    </head>
    <body>
      <div class="header">
        <span class="badge">LAPORAN KEUANGAN • DOMPET APP</span>
        <h1>${userName}</h1>
        <p class="sub">Dicetak pada ${printedAt} • Total ${transactions.length} transaksi</p>
      </div>

      <div class="summary">
        <div class="stat">
          <div class="stat-label">Total Saldo</div>
          <div class="stat-val">${formatCurrency(totalBalance)}</div>
        </div>
        <div class="stat">
          <div class="stat-label">Pemasukan</div>
          <div class="stat-val lime">+${formatCurrency(totalIncome)}</div>
        </div>
        <div class="stat">
          <div class="stat-label">Pengeluaran</div>
          <div class="stat-val red">-${formatCurrency(totalExpense)}</div>
        </div>
      </div>

      <h2>Saldo Per Dompet</h2>
      <div class="wallets">${walletCards}</div>

      <h2>Rincian Transaksi</h2>
      <table>
        <thead>
          <tr>
            <th>Tanggal</th>
            <th>Keterangan</th>
            <th>Dompet</th>
            <th class="right">Nominal</th>
          </tr>
        </thead>
        <tbody>
          ${rows || '<tr><td colspan="4" style="text-align:center;color:#6B7280;">Belum ada transaksi</td></tr>'}
        </tbody>
      </table>

      <div class="footer">
        Dibuat otomatis oleh Dompet App • Simpan laporan ini untuk dokumentasi pribadi.
      </div>
    </body>
  </html>`;

  // Gunakan base64: true agar tidak kena error "cache/Print/... isn't readable" di Android Expo Go
  const result = await Print.printToFileAsync({ html, base64: true });
  const baseDir = FileSystem.documentDirectory ?? FileSystem.cacheDirectory;
  if (!baseDir) {
    throw new Error('Direktori penyimpanan perangkat tidak tersedia.');
  }

  const targetUri = `${baseDir}Laporan-Dompet-${Date.now()}.pdf`;

  if (result.base64) {
    await FileSystem.writeAsStringAsync(targetUri, result.base64, {
      encoding: FileSystem.EncodingType.Base64,
    });
  } else {
    throw new Error('Gagal membaca data PDF dari Expo Print.');
  }

  const available = await Sharing.isAvailableAsync();
  if (available) {
    await Sharing.shareAsync(targetUri, {
      mimeType: 'application/pdf',
      dialogTitle: 'Bagikan Laporan PDF',
      UTI: 'com.adobe.pdf',
    });
  }
}

export async function exportTransactionsExcel({
  userName,
  wallets,
  transactions,
  categories,
  totalBalance,
}: ExportPayload) {
  const catMap = new Map(categories.map((c) => [c.id, c.name]));
  const walMap = new Map(wallets.map((w) => [w.id, w.name]));

  const totalIncome = transactions
    .filter((t) => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0);
  const totalExpense = transactions
    .filter((t) => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);
  const netFlow = totalIncome - totalExpense;

  const thinBorder = {
    top: { style: 'thin', color: { rgb: 'D1D5DB' } },
    bottom: { style: 'thin', color: { rgb: 'D1D5DB' } },
    left: { style: 'thin', color: { rgb: 'D1D5DB' } },
    right: { style: 'thin', color: { rgb: 'D1D5DB' } },
  };

  const titleStyle = {
    fill: { fgColor: { rgb: '14151A' } },
    font: { name: 'Calibri', sz: 15, bold: true, color: { rgb: 'B5F261' } },
    alignment: { vertical: 'center', horizontal: 'left' },
  };

  const subtitleStyle = {
    fill: { fgColor: { rgb: '1E2028' } },
    font: { name: 'Calibri', sz: 10, italic: true, color: { rgb: 'D1D5DB' } },
    alignment: { vertical: 'center', horizontal: 'left' },
  };

  const headerStyle = {
    fill: { fgColor: { rgb: '14151A' } },
    font: { name: 'Calibri', sz: 11, bold: true, color: { rgb: 'B5F261' } },
    alignment: { vertical: 'center', horizontal: 'center' },
    border: thinBorder,
  };

  const labelStyle = {
    font: { name: 'Calibri', sz: 11, bold: true, color: { rgb: '111827' } },
    fill: { fgColor: { rgb: 'F3F4F6' } },
    border: thinBorder,
    alignment: { vertical: 'center', horizontal: 'left' },
  };

  const moneyFmt = '"Rp "#,##0;-"Rp "#,##0;"Rp "0';

  const summaryRows: any[][] = [
    [{ v: 'LAPORAN KEUANGAN — DOMPET APP', s: titleStyle }, { v: '', s: titleStyle }],
    [
      {
        v: `Pemilik: ${userName}  |  Dicetak: ${new Date().toLocaleDateString('id-ID')}`,
        s: subtitleStyle,
      },
      { v: '', s: subtitleStyle },
    ],
    [],
    [{ v: 'RINGKASAN ARUS KAS', s: headerStyle }, { v: 'NILAI', s: headerStyle }],
    [
      { v: 'Total Saldo Gabungan', s: labelStyle },
      {
        v: totalBalance,
        t: 'n',
        z: moneyFmt,
        s: {
          font: { name: 'Calibri', sz: 11, bold: true, color: { rgb: '111827' } },
          border: thinBorder,
          alignment: { horizontal: 'right', vertical: 'center' },
        },
      },
    ],
    [
      { v: 'Total Pemasukan', s: labelStyle },
      {
        v: totalIncome,
        t: 'n',
        z: moneyFmt,
        s: {
          font: { name: 'Calibri', sz: 11, bold: true, color: { rgb: '15803D' } },
          fill: { fgColor: { rgb: 'ECFDF5' } },
          border: thinBorder,
          alignment: { horizontal: 'right', vertical: 'center' },
        },
      },
    ],
    [
      { v: 'Total Pengeluaran', s: labelStyle },
      {
        v: totalExpense,
        t: 'n',
        z: moneyFmt,
        s: {
          font: { name: 'Calibri', sz: 11, bold: true, color: { rgb: 'B91C1C' } },
          fill: { fgColor: { rgb: 'FEF2F2' } },
          border: thinBorder,
          alignment: { horizontal: 'right', vertical: 'center' },
        },
      },
    ],
    [
      { v: 'Selisih Bersih (Net Cashflow)', s: labelStyle },
      {
        v: netFlow,
        t: 'n',
        z: moneyFmt,
        s: {
          font: {
            name: 'Calibri',
            sz: 11,
            bold: true,
            color: { rgb: netFlow >= 0 ? '15803D' : 'B91C1C' },
          },
          fill: { fgColor: { rgb: netFlow >= 0 ? 'ECFDF5' : 'FEF2F2' } },
          border: thinBorder,
          alignment: { horizontal: 'right', vertical: 'center' },
        },
      },
    ],
    [
      { v: 'Jumlah Transaksi', s: labelStyle },
      {
        v: transactions.length,
        t: 'n',
        s: {
          font: { name: 'Calibri', sz: 11, bold: true },
          border: thinBorder,
          alignment: { horizontal: 'right', vertical: 'center' },
        },
      },
    ],
    [],
    [{ v: 'SALDO PER DOMPET', s: headerStyle }, { v: 'SALDO', s: headerStyle }],
    ...wallets.map((w) => [
      { v: w.name, s: labelStyle },
      {
        v: w.balance,
        t: 'n',
        z: moneyFmt,
        s: {
          font: { name: 'Calibri', sz: 11, bold: true, color: { rgb: '1F2937' } },
          border: thinBorder,
          alignment: { horizontal: 'right', vertical: 'center' },
        },
      },
    ]),
  ];

  const wsSummary = XLSX.utils.aoa_to_sheet(summaryRows);
  wsSummary['!merges'] = [
    { s: { r: 0, c: 0 }, e: { r: 0, c: 1 } },
    { s: { r: 1, c: 0 }, e: { r: 1, c: 1 } },
  ];
  wsSummary['!cols'] = [{ wch: 32 }, { wch: 24 }];
  wsSummary['!rows'] = [{ hpt: 30 }, { hpt: 20 }];

  const txRows: any[][] = [
    [
      { v: 'RINCIAN TRANSAKSI — DOMPET APP', s: titleStyle },
      { v: '', s: titleStyle },
      { v: '', s: titleStyle },
      { v: '', s: titleStyle },
      { v: '', s: titleStyle },
      { v: '', s: titleStyle },
      { v: '', s: titleStyle },
    ],
    [
      { v: 'No', s: headerStyle },
      { v: 'Tanggal', s: headerStyle },
      { v: 'Jenis', s: headerStyle },
      { v: 'Kategori', s: headerStyle },
      { v: 'Dompet', s: headerStyle },
      { v: 'Catatan', s: headerStyle },
      { v: 'Nominal', s: headerStyle },
    ],
  ];

  transactions.forEach((t, idx) => {
    const zebra = idx % 2 === 1 ? 'F9FAFB' : 'FFFFFF';
    const isInc = t.type === 'income';
    const isExp = t.type === 'expense';
    const jenisText = isInc ? 'Pemasukan' : isExp ? 'Pengeluaran' : 'Transfer';
    const catName =
      t.type === 'transfer' ? 'Transfer' : (catMap.get(t.categoryId ?? '') ?? 'Lainnya');
    const walName = walMap.get(t.walletId) ?? '-';
    const baseCell = {
      font: { name: 'Calibri', sz: 10, color: { rgb: '111827' } },
      fill: { fgColor: { rgb: zebra } },
      border: thinBorder,
      alignment: { vertical: 'center', horizontal: 'left' },
    };

    txRows.push([
      { v: idx + 1, t: 'n', s: { ...baseCell, alignment: { horizontal: 'center', vertical: 'center' } } },
      { v: formatDateShort(t.date), s: { ...baseCell, alignment: { horizontal: 'center', vertical: 'center' } } },
      {
        v: jenisText,
        s: {
          ...baseCell,
          alignment: { horizontal: 'center', vertical: 'center' },
          font: {
            name: 'Calibri',
            sz: 10,
            bold: true,
            color: { rgb: isInc ? '15803D' : isExp ? 'B91C1C' : '4338CA' },
          },
        },
      },
      { v: catName, s: baseCell },
      { v: walName, s: baseCell },
      { v: t.note?.trim() || '-', s: baseCell },
      {
        v: isExp ? -t.amount : t.amount,
        t: 'n',
        z: moneyFmt,
        s: {
          ...baseCell,
          alignment: { horizontal: 'right', vertical: 'center' },
          font: {
            name: 'Calibri',
            sz: 10,
            bold: true,
            color: { rgb: isInc ? '15803D' : isExp ? 'B91C1C' : '374151' },
          },
        },
      },
    ]);
  });

  const wsTx = XLSX.utils.aoa_to_sheet(txRows);
  wsTx['!merges'] = [{ s: { r: 0, c: 0 }, e: { r: 0, c: 6 } }];
  wsTx['!cols'] = [
    { wch: 6 },
    { wch: 15 },
    { wch: 14 },
    { wch: 18 },
    { wch: 18 },
    { wch: 28 },
    { wch: 20 },
  ];
  wsTx['!rows'] = [{ hpt: 28 }, { hpt: 22 }];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, wsSummary, 'Ringkasan');
  XLSX.utils.book_append_sheet(wb, wsTx, 'Transaksi');

  const wbout = XLSX.write(wb, { type: 'base64', bookType: 'xlsx' });
  const baseDir = FileSystem.documentDirectory ?? FileSystem.cacheDirectory;
  if (!baseDir) throw new Error('Direktori penyimpanan tidak tersedia.');

  const fileUri = `${baseDir}Laporan-Dompet-${Date.now()}.xlsx`;
  await FileSystem.writeAsStringAsync(fileUri, wbout, {
    encoding: FileSystem.EncodingType.Base64,
  });

  const available = await Sharing.isAvailableAsync();
  if (available) {
    await Sharing.shareAsync(fileUri, {
      mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      dialogTitle: 'Bagikan Laporan Excel',
    });
  }
}