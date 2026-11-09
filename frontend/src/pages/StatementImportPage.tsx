import React, { useState, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  UploadCloud,
  FileText,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  RefreshCw,
  Building2,
  FileSpreadsheet,
  History,
  X,
  ShieldCheck,
  Check,
  HelpCircle,
  Filter,
  Search,
} from 'lucide-react';
import { api } from '../api/client';
import { BankAccount, StatementPreviewData, StatementImportHistoryItem } from '../types';

export const StatementImportPage: React.FC = () => {
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [activeTab, setActiveTab] = useState<'import' | 'history'>('import');
  const [selectedAccountId, setSelectedAccountId] = useState<string>('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [previewData, setPreviewData] = useState<StatementPreviewData | null>(null);
  const [filterType, setFilterType] = useState<'ALL' | 'NEW' | 'DUPLICATES'>('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // 1. Fetch active bank accounts
  const { data: accounts = [], isLoading: isLoadingAccounts } = useQuery<BankAccount[]>({
    queryKey: ['bank-accounts'],
    queryFn: async () => {
      const res = await api.get('/accounts');
      return res.data.data;
    },
  });

  // 2. Fetch statement import history
  const { data: importHistory = [], isLoading: isLoadingHistory } = useQuery<
    StatementImportHistoryItem[]
  >({
    queryKey: ['statement-imports'],
    queryFn: async () => {
      const res = await api.get('/imports');
      return res.data.data;
    },
  });

  // 3. Upload & Preview mutation
  const uploadMutation = useMutation({
    mutationFn: async ({ accountId, file }: { accountId: string; file: File }) => {
      const formData = new FormData();
      formData.append('statement', file);
      formData.append('accountId', accountId);

      const res = await api.post('/imports/statements', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return res.data.data;
    },
    onSuccess: (data: StatementPreviewData) => {
      setPreviewData(data);
      setErrorMsg(null);
    },
    onError: (err: any) => {
      const msg =
        err.response?.data?.error?.details ||
        err.response?.data?.message ||
        'Failed to parse statement. Please check the file format.';
      setErrorMsg(msg);
    },
  });

  // 4. Confirm Import mutation
  const confirmMutation = useMutation({
    mutationFn: async (importId: string) => {
      const res = await api.post(`/imports/${importId}/confirm`);
      return res.data;
    },
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ['bank-accounts'] });
      queryClient.invalidateQueries({ queryKey: ['financial-transactions'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-overview'] });
      queryClient.invalidateQueries({ queryKey: ['statement-imports'] });

      setSuccessMsg(
        data.message ||
          `Successfully posted ${data.data?.importedRows} transactions to your ledger.`
      );
      setPreviewData(null);
      setSelectedFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
    },
    onError: (err: any) => {
      setErrorMsg(
        err.response?.data?.error?.details || 'Failed to complete import into ledger.'
      );
    },
  });

  // Drag and drop handlers
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const file = e.dataTransfer.files[0];
      validateAndSetFile(file);
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      validateAndSetFile(e.target.files[0]);
    }
  };

  const validateAndSetFile = (file: File) => {
    setErrorMsg(null);
    const validExtensions = ['.csv', '.xlsx', '.xls', '.pdf'];
    const fileName = file.name.toLowerCase();
    const isValid = validExtensions.some((ext) => fileName.endsWith(ext));

    if (!isValid) {
      setErrorMsg('Invalid file type. Supported formats: .csv, .xlsx, .xls, .pdf');
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setErrorMsg('File size exceeds 10MB limit.');
      return;
    }

    setSelectedFile(file);
  };

  const handleAnalyzeClick = () => {
    if (!selectedAccountId) {
      setErrorMsg('Please select a target bank account.');
      return;
    }
    if (!selectedFile) {
      setErrorMsg('Please select or upload a bank statement file.');
      return;
    }

    uploadMutation.mutate({ accountId: selectedAccountId, file: selectedFile });
  };

  const handleResetPreview = () => {
    setPreviewData(null);
    setSelectedFile(null);
    setErrorMsg(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  // Filter preview rows
  const filteredRows = (previewData?.rows || []).filter((row) => {
    if (filterType === 'NEW' && row.isDuplicate) return false;
    if (filterType === 'DUPLICATES' && !row.isDuplicate) return false;

    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase();
      const descMatch = row.description.toLowerCase().includes(term);
      const refMatch = row.referenceNumber?.toLowerCase().includes(term);
      const catMatch = row.suggestedCategoryName.toLowerCase().includes(term);
      return descMatch || refMatch || catMatch;
    }

    return true;
  });

  return (
    <div className="space-y-6">
      {/* Top Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-primaryText-light dark:text-primaryText-dark tracking-tight">
            Bank Statement Import
          </h1>
          <p className="text-xs text-secondaryText-light dark:text-secondaryText-dark mt-0.5">
            Import CSV, Excel, or digital statements with zero cloud file storage and automatic duplicate reconciliation
          </p>
        </div>

        {/* Tab Toggle */}
        <div className="flex items-center bg-surface-light dark:bg-surface-dark border border-border-light dark:border-border-dark rounded-lg p-1">
          <button
            onClick={() => setActiveTab('import')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
              activeTab === 'import'
                ? 'bg-accent dark:bg-accent-dark text-white dark:text-gray-900 shadow-sm'
                : 'text-secondaryText-light dark:text-secondaryText-dark hover:text-primaryText-light dark:hover:text-primaryText-dark'
            }`}
          >
            Upload & Preview
          </button>
          <button
            onClick={() => setActiveTab('history')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors flex items-center gap-1.5 ${
              activeTab === 'history'
                ? 'bg-accent dark:bg-accent-dark text-white dark:text-gray-900 shadow-sm'
                : 'text-secondaryText-light dark:text-secondaryText-dark hover:text-primaryText-light dark:hover:text-primaryText-dark'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            Import History
          </button>
        </div>
      </div>

      {/* Global Alerts */}
      {errorMsg && (
        <div className="p-4 rounded-xl bg-negative-light/10 dark:bg-negative-dark/10 border border-negative-light/30 dark:border-negative-dark/30 text-negative-light dark:text-negative-dark flex items-start justify-between gap-3 text-xs">
          <div className="flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
          <button onClick={() => setErrorMsg(null)} className="opacity-70 hover:opacity-100">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {successMsg && (
        <div className="p-4 rounded-xl bg-positive-light/10 dark:bg-positive-dark/10 border border-positive-light/30 dark:border-positive-dark/30 text-positive-light dark:text-positive-dark flex items-start justify-between gap-3 text-xs">
          <div className="flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{successMsg}</span>
          </div>
          <button onClick={() => setSuccessMsg(null)} className="opacity-70 hover:opacity-100">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* TAB 1: UPLOAD & PREVIEW */}
      {activeTab === 'import' && (
        <div className="space-y-6">
          {!previewData ? (
            /* Upload & Configuration Form */
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Account Selection Card */}
              <div className="lg:col-span-1 bg-surface-light dark:bg-surface-dark p-6 rounded-xl border border-border-light dark:border-border-dark space-y-4 shadow-sm">
                <div className="flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-accent dark:text-accent-dark" />
                  <h3 className="text-sm font-semibold text-primaryText-light dark:text-primaryText-dark">
                    1. Select Bank Account
                  </h3>
                </div>
                <p className="text-xs text-secondaryText-light dark:text-secondaryText-dark">
                  Select the bank account corresponding to this statement. Transactions will post to its double-entry ledger.
                </p>

                {isLoadingAccounts ? (
                  <div className="h-10 bg-surfaceSubtle-light dark:bg-surfaceSubtle-dark animate-pulse rounded-lg" />
                ) : accounts.length === 0 ? (
                  <div className="p-4 rounded-lg bg-surfaceSubtle-light dark:bg-surfaceSubtle-dark text-xs text-secondaryText-light dark:text-secondaryText-dark">
                    No active bank accounts found. Please add an account in the Accounts tab first.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {accounts.map((acc) => (
                      <label
                        key={acc.id}
                        className={`flex items-center justify-between p-3 rounded-lg border cursor-pointer transition-all ${
                          selectedAccountId === acc.id
                            ? 'border-accent dark:border-accent-dark bg-accent/5 dark:bg-accent-dark/5'
                            : 'border-border-light dark:border-border-dark hover:bg-surfaceSubtle-light dark:hover:bg-surfaceSubtle-dark'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <input
                            type="radio"
                            name="selectedAccount"
                            value={acc.id}
                            checked={selectedAccountId === acc.id}
                            onChange={(e) => setSelectedAccountId(e.target.value)}
                            className="text-accent dark:text-accent-dark focus:ring-accent"
                          />
                          <div>
                            <div className="text-xs font-semibold text-primaryText-light dark:text-primaryText-dark">
                              {acc.accountNickname}
                            </div>
                            <div className="text-[11px] text-secondaryText-light dark:text-secondaryText-dark">
                              {acc.bankName} {acc.lastFourDigits ? `(••${acc.lastFourDigits})` : ''}
                            </div>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-xs font-mono font-medium text-primaryText-light dark:text-primaryText-dark">
                            {acc.currentBalanceFormatted}
                          </div>
                          <div className="text-[10px] text-secondaryText-light dark:text-secondaryText-dark">
                            Balance
                          </div>
                        </div>
                      </label>
                    ))}
                  </div>
                )}

                {/* Free Tier Compliance Note */}
                <div className="p-3 rounded-lg bg-surfaceSubtle-light/60 dark:bg-surfaceSubtle-dark/60 border border-border-light dark:border-border-dark text-[11px] text-secondaryText-light dark:text-secondaryText-dark space-y-1">
                  <div className="flex items-center gap-1.5 font-medium text-primaryText-light dark:text-primaryText-dark">
                    <ShieldCheck className="w-3.5 h-3.5 text-positive-light dark:text-positive-dark" />
                    Zero Ephemeral Disk Storage
                  </div>
                  <p>
                    Statements are parsed purely in-memory buffer. Files are never stored on disk, keeping your personal data 100% private and Render Free tier compliant.
                  </p>
                </div>
              </div>

              {/* File Dropzone Card */}
              <div className="lg:col-span-2 bg-surface-light dark:bg-surface-dark p-6 rounded-xl border border-border-light dark:border-border-dark flex flex-col justify-between shadow-sm">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <FileSpreadsheet className="w-4 h-4 text-accent dark:text-accent-dark" />
                      <h3 className="text-sm font-semibold text-primaryText-light dark:text-primaryText-dark">
                        2. Upload Bank Statement
                      </h3>
                    </div>
                    <span className="text-[11px] font-mono text-secondaryText-light dark:text-secondaryText-dark bg-surfaceSubtle-light dark:bg-surfaceSubtle-dark px-2 py-0.5 rounded">
                      CSV, XLSX, XLS, PDF (Max 10MB)
                    </span>
                  </div>

                  {/* Dropzone */}
                  <div
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                    onClick={() => fileInputRef.current?.click()}
                    className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all flex flex-col items-center justify-center gap-3 ${
                      isDragging
                        ? 'border-accent dark:border-accent-dark bg-accent/5 dark:bg-accent-dark/5'
                        : selectedFile
                        ? 'border-positive-light dark:border-positive-dark bg-positive-light/5 dark:bg-positive-dark/5'
                        : 'border-border-light dark:border-border-dark hover:border-accent/60 dark:hover:border-accent-dark/60 bg-surfaceSubtle-light/30 dark:bg-surfaceSubtle-dark/30'
                    }`}
                  >
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".csv, .xlsx, .xls, .pdf"
                      onChange={handleFileInputChange}
                      className="hidden"
                    />

                    {selectedFile ? (
                      <>
                        <div className="w-12 h-12 rounded-full bg-positive-light/10 dark:bg-positive-dark/10 flex items-center justify-center text-positive-light dark:text-positive-dark">
                          <Check className="w-6 h-6" />
                        </div>
                        <div>
                          <div className="text-xs font-semibold text-primaryText-light dark:text-primaryText-dark">
                            {selectedFile.name}
                          </div>
                          <div className="text-[11px] text-secondaryText-light dark:text-secondaryText-dark mt-0.5">
                            {(selectedFile.size / 1024).toFixed(1)} KB — Click or drag to replace
                          </div>
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="w-12 h-12 rounded-full bg-surfaceSubtle-light dark:bg-surfaceSubtle-dark flex items-center justify-center text-secondaryText-light dark:text-secondaryText-dark">
                          <UploadCloud className="w-6 h-6" />
                        </div>
                        <div>
                          <div className="text-xs font-semibold text-primaryText-light dark:text-primaryText-dark">
                            Drop your statement here, or <span className="text-accent dark:text-accent-dark underline">browse</span>
                          </div>
                          <div className="text-[11px] text-secondaryText-light dark:text-secondaryText-dark mt-0.5">
                            Supports native formats from HDFC Bank, SBI, ICICI, Axis & generic bank CSVs
                          </div>
                        </div>
                      </>
                    )}
                  </div>

                  {/* Supported Banks Guide */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2">
                    {[
                      { name: 'HDFC Bank', format: 'CSV / Excel' },
                      { name: 'SBI', format: 'CSV / Excel' },
                      { name: 'ICICI Bank', format: 'CSV / Excel' },
                      { name: 'Axis Bank', format: 'CSV / Excel' },
                    ].map((b) => (
                      <div
                        key={b.name}
                        className="p-2.5 rounded-lg border border-border-light dark:border-border-dark bg-surfaceSubtle-light/40 dark:bg-surfaceSubtle-dark/40 text-center"
                      >
                        <div className="text-[11px] font-semibold text-primaryText-light dark:text-primaryText-dark">
                          {b.name}
                        </div>
                        <div className="text-[10px] text-secondaryText-light dark:text-secondaryText-dark">
                          {b.format}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Bottom Action Button */}
                <div className="pt-6 border-t border-border-light dark:border-border-dark mt-6 flex justify-end">
                  <button
                    onClick={handleAnalyzeClick}
                    disabled={!selectedAccountId || !selectedFile || uploadMutation.isPending}
                    className="flex items-center gap-2 px-5 py-2.5 rounded-lg bg-accent dark:bg-accent-dark text-white dark:text-gray-900 font-medium text-xs hover:opacity-95 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-sm"
                  >
                    {uploadMutation.isPending ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        Parsing & Reconciling...
                      </>
                    ) : (
                      <>
                        Analyze & Preview
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          ) : (
            /* PREVIEW & RECONCILIATION TABLE VIEW */
            <div className="space-y-6">
              {/* Summary Header Card */}
              <div className="bg-surface-light dark:bg-surface-dark p-6 rounded-xl border border-border-light dark:border-border-dark shadow-sm">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-border-light dark:border-border-dark gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono font-semibold px-2 py-0.5 rounded bg-accent/10 dark:bg-accent-dark/10 text-accent dark:text-accent-dark">
                        {previewData.detectedBank}
                      </span>
                      <h2 className="text-sm font-semibold text-primaryText-light dark:text-primaryText-dark">
                        {previewData.fileName}
                      </h2>
                    </div>
                    <p className="text-xs text-secondaryText-light dark:text-secondaryText-dark mt-1">
                      Target Account: <strong className="text-primaryText-light dark:text-primaryText-dark">{previewData.account.accountNickname}</strong> ({previewData.account.bankName})
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={handleResetPreview}
                      className="px-3 py-1.5 rounded-lg border border-border-light dark:border-border-dark text-xs text-secondaryText-light dark:text-secondaryText-dark hover:text-primaryText-light dark:hover:text-primaryText-dark hover:bg-surfaceSubtle-light dark:hover:bg-surfaceSubtle-dark transition-colors"
                    >
                      Discard & Re-upload
                    </button>
                    <button
                      onClick={() => confirmMutation.mutate(previewData.importId)}
                      disabled={confirmMutation.isPending || previewData.summary.newRows === 0}
                      className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-accent dark:bg-accent-dark text-white dark:text-gray-900 text-xs font-semibold hover:opacity-95 disabled:opacity-50 transition-all shadow-sm"
                    >
                      {confirmMutation.isPending ? (
                        <>
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                          Posting Ledger Entries...
                        </>
                      ) : (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          Confirm Import ({previewData.summary.newRows} New)
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* KPI Metrics */}
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 pt-4">
                  <div className="p-3 rounded-lg bg-surfaceSubtle-light/50 dark:bg-surfaceSubtle-dark/50 border border-border-light dark:border-border-dark">
                    <span className="text-[10px] text-secondaryText-light dark:text-secondaryText-dark uppercase tracking-wider font-mono">
                      Extracted
                    </span>
                    <p className="text-base font-bold text-primaryText-light dark:text-primaryText-dark mt-0.5">
                      {previewData.summary.totalRows}
                    </p>
                  </div>

                  <div className="p-3 rounded-lg bg-positive-light/10 dark:bg-positive-dark/10 border border-positive-light/20 dark:border-positive-dark/20">
                    <span className="text-[10px] text-positive-light dark:text-positive-dark uppercase tracking-wider font-mono">
                      New To Post
                    </span>
                    <p className="text-base font-bold text-positive-light dark:text-positive-dark mt-0.5">
                      {previewData.summary.newRows}
                    </p>
                  </div>

                  <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/20">
                    <span className="text-[10px] text-amber-600 dark:text-amber-400 uppercase tracking-wider font-mono">
                      Duplicate Skipped
                    </span>
                    <p className="text-base font-bold text-amber-600 dark:text-amber-400 mt-0.5">
                      {previewData.summary.duplicateRows}
                    </p>
                  </div>

                  <div className="p-3 rounded-lg bg-negative-light/10 dark:bg-negative-dark/10 border border-negative-light/20 dark:border-negative-dark/20">
                    <span className="text-[10px] text-negative-light dark:text-negative-dark uppercase tracking-wider font-mono">
                      Total Debits
                    </span>
                    <p className="text-xs font-bold text-negative-light dark:text-negative-dark mt-1 font-mono">
                      {previewData.summary.totalDebitFormatted}
                    </p>
                  </div>

                  <div className="p-3 rounded-lg bg-positive-light/10 dark:bg-positive-dark/10 border border-positive-light/20 dark:border-positive-dark/20">
                    <span className="text-[10px] text-positive-light dark:text-positive-dark uppercase tracking-wider font-mono">
                      Total Credits
                    </span>
                    <p className="text-xs font-bold text-positive-light dark:text-positive-dark mt-1 font-mono">
                      {previewData.summary.totalCreditFormatted}
                    </p>
                  </div>
                </div>
              </div>

              {/* Table Filter & Search Controls */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-1.5 bg-surface-light dark:bg-surface-dark border border-border-light dark:border-border-dark p-1 rounded-lg">
                  <button
                    onClick={() => setFilterType('ALL')}
                    className={`px-3 py-1 rounded text-xs font-medium transition-colors ${
                      filterType === 'ALL'
                        ? 'bg-accent dark:bg-accent-dark text-white dark:text-gray-900'
                        : 'text-secondaryText-light dark:text-secondaryText-dark'
                    }`}
                  >
                    All ({previewData.rows.length})
                  </button>
                  <button
                    onClick={() => setFilterType('NEW')}
                    className={`px-3 py-1 rounded text-xs font-medium transition-colors ${
                      filterType === 'NEW'
                        ? 'bg-accent dark:bg-accent-dark text-white dark:text-gray-900'
                        : 'text-secondaryText-light dark:text-secondaryText-dark'
                    }`}
                  >
                    New Only ({previewData.summary.newRows})
                  </button>
                  <button
                    onClick={() => setFilterType('DUPLICATES')}
                    className={`px-3 py-1 rounded text-xs font-medium transition-colors ${
                      filterType === 'DUPLICATES'
                        ? 'bg-accent dark:bg-accent-dark text-white dark:text-gray-900'
                        : 'text-secondaryText-light dark:text-secondaryText-dark'
                    }`}
                  >
                    Duplicates ({previewData.summary.duplicateRows})
                  </button>
                </div>

                <div className="relative w-full sm:w-64">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-secondaryText-light dark:text-secondaryText-dark" />
                  <input
                    type="text"
                    placeholder="Search narration or ref..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-border-light dark:border-border-dark bg-surface-light dark:bg-surface-dark text-xs text-primaryText-light dark:text-primaryText-dark focus:outline-none focus:ring-1 focus:ring-accent"
                  />
                </div>
              </div>

              {/* Preview Rows Table */}
              <div className="bg-surface-light dark:bg-surface-dark rounded-xl border border-border-light dark:border-border-dark overflow-hidden shadow-sm">
                <div className="overflow-x-auto max-h-[500px]">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-surfaceSubtle-light dark:bg-surfaceSubtle-dark border-b border-border-light dark:border-border-dark sticky top-0 z-10 text-[10px] uppercase font-mono tracking-wider text-secondaryText-light dark:text-secondaryText-dark">
                      <tr>
                        <th className="py-2.5 px-4">Status</th>
                        <th className="py-2.5 px-4">Date</th>
                        <th className="py-2.5 px-4">Narration / Description</th>
                        <th className="py-2.5 px-4">Ref Number</th>
                        <th className="py-2.5 px-4">Suggested Category</th>
                        <th className="py-2.5 px-4 text-right">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border-light dark:divide-border-dark">
                      {filteredRows.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="py-8 text-center text-xs text-secondaryText-light dark:text-secondaryText-dark">
                            No transactions match the selected filter.
                          </td>
                        </tr>
                      ) : (
                        filteredRows.map((row) => (
                          <tr
                            key={row.index}
                            className={`transition-colors ${
                              row.isDuplicate
                                ? 'bg-amber-500/5 hover:bg-amber-500/10'
                                : 'hover:bg-surfaceSubtle-light/60 dark:hover:bg-surfaceSubtle-dark/60'
                            }`}
                          >
                            <td className="py-3 px-4">
                              {row.isDuplicate ? (
                                <span
                                  title={row.duplicateReason}
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono font-medium bg-amber-500/15 text-amber-700 dark:text-amber-400 cursor-help"
                                >
                                  <AlertTriangle className="w-3 h-3" />
                                  Duplicate
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono font-medium bg-positive-light/15 text-positive-light dark:text-positive-dark">
                                  <Check className="w-3 h-3" />
                                  Ready
                                </span>
                              )}
                            </td>
                            <td className="py-3 px-4 font-mono text-[11px] text-secondaryText-light dark:text-secondaryText-dark whitespace-nowrap">
                              {new Date(row.date).toLocaleDateString('en-IN', {
                                day: '2-digit',
                                month: 'short',
                                year: 'numeric',
                              })}
                            </td>
                            <td className="py-3 px-4 text-primaryText-light dark:text-primaryText-dark max-w-xs truncate" title={row.description}>
                              {row.description}
                            </td>
                            <td className="py-3 px-4 font-mono text-[11px] text-secondaryText-light dark:text-secondaryText-dark">
                              {row.referenceNumber || '—'}
                            </td>
                            <td className="py-3 px-4">
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-surfaceSubtle-light dark:bg-surfaceSubtle-dark border border-border-light dark:border-border-dark text-secondaryText-light dark:text-secondaryText-dark">
                                {row.suggestedCategoryName}
                              </span>
                            </td>
                            <td
                              className={`py-3 px-4 text-right font-mono font-semibold whitespace-nowrap ${
                                row.direction === 'CREDIT'
                                  ? 'text-positive-light dark:text-positive-dark'
                                  : 'text-negative-light dark:text-negative-dark'
                              }`}
                            >
                              {row.direction === 'CREDIT' ? '+' : '-'} {row.amountFormatted}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: IMPORT HISTORY */}
      {activeTab === 'history' && (
        <div className="bg-surface-light dark:bg-surface-dark rounded-xl border border-border-light dark:border-border-dark overflow-hidden shadow-sm">
          <div className="p-4 border-b border-border-light dark:border-border-dark">
            <h3 className="text-sm font-semibold text-primaryText-light dark:text-primaryText-dark">
              Statement Import Audit Trail
            </h3>
            <p className="text-xs text-secondaryText-light dark:text-secondaryText-dark mt-0.5">
              History of all statement files processed and synchronized with the ledger
            </p>
          </div>

          {isLoadingHistory ? (
            <div className="p-8 text-center">
              <RefreshCw className="w-5 h-5 animate-spin mx-auto text-secondaryText-light dark:text-secondaryText-dark" />
            </div>
          ) : importHistory.length === 0 ? (
            <div className="p-12 text-center text-xs text-secondaryText-light dark:text-secondaryText-dark">
              No statement imports recorded yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-surfaceSubtle-light dark:bg-surfaceSubtle-dark border-b border-border-light dark:border-border-dark text-[10px] uppercase font-mono tracking-wider text-secondaryText-light dark:text-secondaryText-dark">
                  <tr>
                    <th className="py-2.5 px-4">Date</th>
                    <th className="py-2.5 px-4">File Name</th>
                    <th className="py-2.5 px-4">Account</th>
                    <th className="py-2.5 px-4">Status</th>
                    <th className="py-2.5 px-4 text-center">Total Rows</th>
                    <th className="py-2.5 px-4 text-center">Posted to Ledger</th>
                    <th className="py-2.5 px-4 text-center">Duplicates Filtered</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-light dark:divide-border-dark">
                  {importHistory.map((item) => (
                    <tr key={item.id} className="hover:bg-surfaceSubtle-light/40 dark:hover:bg-surfaceSubtle-dark/40">
                      <td className="py-3 px-4 font-mono text-[11px] text-secondaryText-light dark:text-secondaryText-dark">
                        {new Date(item.createdAt).toLocaleDateString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </td>
                      <td className="py-3 px-4 font-medium text-primaryText-light dark:text-primaryText-dark flex items-center gap-2">
                        <FileText className="w-3.5 h-3.5 text-accent dark:text-accent-dark" />
                        {item.fileName}
                      </td>
                      <td className="py-3 px-4 text-secondaryText-light dark:text-secondaryText-dark">
                        {item.accountNickname} ({item.bankName})
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-mono font-medium ${
                            item.status === 'COMPLETED'
                              ? 'bg-positive-light/10 text-positive-light dark:text-positive-dark'
                              : item.status === 'PARSED'
                              ? 'bg-accent/10 text-accent dark:text-accent-dark'
                              : 'bg-negative-light/10 text-negative-light dark:text-negative-dark'
                          }`}
                        >
                          {item.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center font-mono">{item.totalRows}</td>
                      <td className="py-3 px-4 text-center font-mono font-semibold text-positive-light dark:text-positive-dark">
                        {item.importedRows}
                      </td>
                      <td className="py-3 px-4 text-center font-mono text-amber-600 dark:text-amber-400">
                        {item.duplicateRows}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
