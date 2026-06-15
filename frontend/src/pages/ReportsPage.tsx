// ReportsPage.tsx
import { useQuery, useMutation } from '@tanstack/react-query';
import { FileText, Download, Calendar } from 'lucide-react';
import { reportApi } from '../services/api';
import { formatDistanceToNow } from 'date-fns';
import toast from 'react-hot-toast';

export default function ReportsPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['reports'],
    queryFn: () => reportApi.getAll(),
  });

  const reports = data?.data?.data?.reports || [];

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <h1 className="page-title">Reports</h1>
        <p className="page-subtitle">Generated PDF reports from your scan history</p>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[...Array(4)].map((_, i) => <div key={i} className="card h-16 animate-pulse" />)}
        </div>
      ) : reports.length === 0 ? (
        <div className="card py-16 text-center">
          <FileText size={32} className="mx-auto text-[#2a3a6e] mb-3" />
          <h3 className="text-white font-semibold mb-2">No reports yet</h3>
          <p className="text-[#6b7db3] text-sm">Run a scan and generate a PDF report from the scan detail page.</p>
        </div>
      ) : (
        <div className="card divide-y divide-[#2a3a6e]/50">
          {reports.map((report: any) => (
            <div key={report._id} className="flex items-center gap-4 px-5 py-4 hover:bg-[#1f2a4d] transition-colors">
              <div className="w-9 h-9 bg-red-500/10 border border-red-500/20 rounded-lg flex items-center justify-center flex-shrink-0">
                <FileText size={15} className="text-red-400" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-white truncate">{report.title}</p>
                <p className="text-xs text-[#6b7db3] flex items-center gap-1 mt-0.5">
                  <Calendar size={10} />
                  {formatDistanceToNow(new Date(report.createdAt), { addSuffix: true })}
                  <span className="mx-1">·</span>
                  {(report.fileSize / 1024).toFixed(1)} KB
                </p>
              </div>
              <a
                href={report.fileUrl}
                download={`${report.title}.pdf`}
                className="btn-secondary text-xs flex items-center gap-1.5 px-3 py-1.5"
              >
                <Download size={12} /> Download
              </a>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
