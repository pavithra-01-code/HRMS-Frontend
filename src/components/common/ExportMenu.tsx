import { FileSpreadsheet, FileText, MoreHorizontal } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

interface ExportMenuProps {
  /** What is being exported, for the button's accessible name. */
  label: string;
  onExportPdf: () => void;
  onExportExcel: () => void;
  disabled?: boolean;
}

/** A "more" button holding PDF and Excel exports. */
export function ExportMenu({ label, onExportPdf, onExportExcel, disabled }: ExportMenuProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="icon"
          className="shrink-0 text-muted-foreground"
          aria-label={`More options for ${label}`}
          disabled={disabled}
        >
          <MoreHorizontal aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuLabel className="text-xs text-muted-foreground">Export</DropdownMenuLabel>
        <DropdownMenuItem onSelect={onExportPdf}>
          <FileText className="text-destructive" aria-hidden />
          Export as PDF
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={onExportExcel}>
          <FileSpreadsheet className="text-success" aria-hidden />
          Export as Excel
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
