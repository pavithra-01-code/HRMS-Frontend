import { useState, useEffect, type FC } from 'react';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import {
  FileText,
  FileSpreadsheet,
  FileCode,
  Calendar,
  Building2,
  CheckCircle2,
  Clock,
  Download,
  Filter,
  ShieldCheck,
  Receipt,
  Layers,
  Info,
} from 'lucide-react';
import type { RecentReportItem } from '@/services/hrms/companyLoans';

export interface ReportDetailsDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  report: RecentReportItem | null;
  onDownload?: (report: RecentReportItem) => void;
}

export const ReportDetailsDrawer: FC<ReportDetailsDrawerProps> = ({
  open,
  onOpenChange,
  report,
  onDownload,
}) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'filters' | 'output' | 'audit'>('overview');

  useEffect(() => {
    if (open) {
      setActiveTab('overview');
    }
  }, [open, report]);

  if (!report) return null;

  const getFormatIcon = (format: string) => {
    switch (format) {
      case 'PDF':
        return <FileText className="h-4 w-4 text-rose-600" />;
      case 'Excel':
        return <FileSpreadsheet className="h-4 w-4 text-emerald-600" />;
      case 'CSV':
        return <FileCode className="h-4 w-4 text-blue-600" />;
      default:
        return <FileText className="h-4 w-4 text-muted-foreground" />;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'Completed':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400">
            <CheckCircle2 className="h-3 w-3" /> Completed
          </span>
        );
      case 'Processing':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-sky-50 text-sky-700 border border-sky-200 dark:bg-sky-950/40 dark:text-sky-400">
            <div className="h-2 w-2 rounded-full bg-sky-500 animate-ping" /> Processing
          </span>
        );
      case 'Queued':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-yellow-50 text-yellow-700 border border-yellow-200">
            <Clock className="h-3 w-3" /> Queued
          </span>
        );
      case 'Failed':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200">
            Failed
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-gray-100 text-gray-700">
            {status}
          </span>
        );
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="w-full sm:max-w-xl p-0 flex flex-col max-h-screen overflow-hidden bg-background border-l shadow-2xl"
      >
        {/* Fixed Header */}
        <SheetHeader className="p-6 pb-4 border-b shrink-0 text-left bg-background">
          <SheetTitle className="text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
            {getFormatIcon(report.outputFormat)}
            Report Details
          </SheetTitle>
          <p className="text-xs text-muted-foreground mt-1 font-normal">
            {report.reportName} • {report.id}
          </p>
        </SheetHeader>

        {/* 4 Navigation Tabs */}
        <div className="flex border-b px-6 shrink-0 bg-muted/15 overflow-x-auto [scrollbar-width:none]">
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className={`py-3 px-1 mr-6 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap ${
              activeTab === 'overview'
                ? 'border-emerald-600 text-emerald-600 dark:text-emerald-400'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            Report Overview
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('filters')}
            className={`py-3 px-1 mr-6 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap ${
              activeTab === 'filters'
                ? 'border-emerald-600 text-emerald-600 dark:text-emerald-400'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            Filters
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('output')}
            className={`py-3 px-1 mr-6 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap ${
              activeTab === 'output'
                ? 'border-emerald-600 text-emerald-600 dark:text-emerald-400'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            Output Details
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('audit')}
            className={`py-3 px-1 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap ${
              activeTab === 'audit'
                ? 'border-emerald-600 text-emerald-600 dark:text-emerald-400'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            Audit History
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 min-h-0 overflow-y-auto [scrollbar-width:thin] p-6 space-y-6">
          {/* TAB 1: OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="space-y-5">
              <div className="p-4 rounded-xl border bg-card shadow-sm space-y-4">
                <div className="flex items-start justify-between">
                  <div>
                    <h4 className="text-base font-bold text-foreground">{report.reportName}</h4>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Category: <span className="font-medium text-foreground">{report.category}</span>
                    </p>
                  </div>
                  {getStatusBadge(report.status)}
                </div>

                <div className="grid grid-cols-2 gap-3 pt-3 border-t text-xs">
                  <div>
                    <span className="text-muted-foreground">Report ID:</span>
                    <p className="font-mono font-semibold text-foreground mt-0.5">{report.id}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Period:</span>
                    <p className="font-medium text-foreground mt-0.5">{report.period}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Generated Date:</span>
                    <p className="font-medium text-foreground mt-0.5">{report.generatedOn}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Generated By:</span>
                    <p className="font-medium text-foreground mt-0.5">{report.generatedBy}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Record Count:</span>
                    <p className="font-bold text-emerald-600 mt-0.5">{report.recordCount} rows</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">File Size:</span>
                    <p className="font-medium text-foreground mt-0.5">{report.fileSize}</p>
                  </div>
                </div>
              </div>

              {/* Secure Storage Information */}
              <div className="p-4 rounded-xl border border-sky-200 dark:border-sky-900/40 bg-sky-50/50 dark:bg-sky-950/20 text-xs text-sky-900 dark:text-sky-200 space-y-2">
                <div className="flex items-center gap-2 font-semibold">
                  <ShieldCheck className="h-4 w-4 text-sky-600" />
                  Audit Retention & Access
                </div>
                <p className="text-muted-foreground leading-relaxed">
                  Generated under authorized role-based credentials. Stored securely with retention expiry on <span className="font-semibold text-foreground">{report.expiryDate}</span>.
                </p>
              </div>
            </div>
          )}

          {/* TAB 2: FILTERS */}
          {activeTab === 'filters' && (
            <div className="space-y-5">
              <div className="p-4 rounded-xl border bg-card shadow-sm space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                  <Filter className="h-3.5 w-3.5 text-emerald-600" />
                  Applied Query Scope
                </h4>
                <div className="grid grid-cols-2 gap-3 text-xs pt-1">
                  {Object.entries(report.filters).map(([k, v]) => (
                    <div key={k}>
                      <span className="text-muted-foreground">{k}:</span>
                      <p className="font-semibold text-foreground mt-0.5">{String(v)}</p>
                    </div>
                  ))}
                </div>
              </div>

              {report.options && report.options.length > 0 && (
                <div className="p-4 rounded-xl border bg-card shadow-sm space-y-3">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                    Included Financial Options
                  </h4>
                  <ul className="space-y-1.5 text-xs pt-1">
                    {report.options.map((opt, idx) => (
                      <li key={idx} className="flex items-center gap-2 text-foreground">
                        <div className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
                        {opt}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: OUTPUT DETAILS */}
          {activeTab === 'output' && (
            <div className="space-y-5">
              <div className="p-4 rounded-xl border bg-card shadow-sm space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                  <Download className="h-3.5 w-3.5 text-emerald-600" />
                  File Packaging & Delivery
                </h4>
                <div className="grid grid-cols-2 gap-3 text-xs pt-1">
                  <div>
                    <span className="text-muted-foreground">Output Format:</span>
                    <p className="font-semibold text-foreground mt-0.5">{report.outputFormat}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Document File Name:</span>
                    <p className="font-mono text-xs text-foreground mt-0.5 break-all">
                      {report.fileReference}
                    </p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Secure Vault Key:</span>
                    <p className="font-mono text-[11px] text-muted-foreground mt-0.5">
                      VAULT-{report.id}-SECURE
                    </p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Retention Expiry:</span>
                    <p className="font-medium text-foreground mt-0.5">{report.expiryDate}</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: AUDIT HISTORY */}
          {activeTab === 'audit' && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl border bg-card shadow-sm space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-emerald-600" />
                  Generation Audit Timeline
                </h4>
                <div className="space-y-3 text-xs pt-2">
                  <div className="flex items-start justify-between p-3 rounded-lg bg-muted/20 border">
                    <div>
                      <p className="font-semibold text-foreground">Report Generation Requested</p>
                      <p className="text-muted-foreground mt-0.5">Requested by {report.generatedBy} with custom filters</p>
                    </div>
                    <span className="text-muted-foreground">{report.generatedOn}</span>
                  </div>
                  <div className="flex items-start justify-between p-3 rounded-lg bg-muted/20 border">
                    <div>
                      <p className="font-semibold text-foreground">Authoritative Data Aggregated</p>
                      <p className="text-muted-foreground mt-0.5">Extracted {report.recordCount} rows from loan database</p>
                    </div>
                    <span className="text-muted-foreground">{report.generatedOn}</span>
                  </div>
                  <div className="flex items-start justify-between p-3 rounded-lg bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900/40">
                    <div>
                      <p className="font-semibold text-emerald-800 dark:text-emerald-300">File Compiled & Signed</p>
                      <p className="text-muted-foreground mt-0.5">{report.outputFormat} file generated ({report.fileSize})</p>
                    </div>
                    <span className="text-emerald-600">{report.generatedOn}</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Fixed Footer */}
        <div className="p-4 px-6 border-t bg-background shrink-0 flex items-center justify-between">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="text-xs h-9 px-5"
          >
            Close
          </Button>

          {onDownload && (
            <Button
              type="button"
              onClick={() => onDownload(report)}
              className="gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-medium text-xs h-9 px-5"
            >
              <Download className="h-3.5 w-3.5" />
              Download {report.outputFormat}
            </Button>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
};
