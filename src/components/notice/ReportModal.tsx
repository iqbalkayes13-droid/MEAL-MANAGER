import { Copy } from 'lucide-react';
import type { LedgerSummary, MonthSettings } from '../../types';
import { useToast } from '../../hooks/useToast';
import { buildMonthlyMessengerReport } from '../../utils/reportGenerator';
import { copyToClipboard } from '../meals/KitchenSummary';
import { Button, Modal } from '../ui';

export function ReportModal({
  open,
  onClose,
  summary,
  settings,
}: {
  open: boolean;
  onClose: () => void;
  summary: LedgerSummary;
  settings: MonthSettings;
}) {
  const { showToast } = useToast();
  const reportText = buildMonthlyMessengerReport(summary, settings);

  const handleCopy = async () => {
    const ok = await copyToClipboard(reportText);
    showToast(ok ? 'Copied!' : 'Failed to copy report.', ok ? 'success' : 'error');
  };

  return (
    <Modal open={open} onClose={onClose} title="Messenger / WhatsApp Report Preview">
      <div className="space-y-4">
        <pre className="max-h-96 overflow-y-auto whitespace-pre-wrap rounded-xl border border-border-sand bg-cream-ivory p-3 font-sans text-xs leading-relaxed text-forest-ink">
          {reportText}
        </pre>
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
          <Button variant="cta" onClick={handleCopy}>
            <Copy className="h-4 w-4" aria-hidden="true" />
            Copy Report
          </Button>
        </div>
      </div>
    </Modal>
  );
}
