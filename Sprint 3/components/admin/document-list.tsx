import type { SubmissionDocument } from '@/lib/partner-types';

type DocumentListProps = {
  /** Null bila data pengajuan belum tersedia dari backend. */
  documents: SubmissionDocument[] | null;
};

export function DocumentList({ documents }: DocumentListProps) {
  return (
    <div className="review-docs">
      <h3>Dokumen masuk</h3>
      {documents === null && <p className="muted small">Daftar dokumen akan dimuat dari backend.</p>}
      {documents?.length === 0 && <p className="muted small">Tidak ada dokumen pada pengajuan ini.</p>}
      {documents?.map((doc) => (
        <div className="review-doc" key={doc.key}>
          <span>{doc.title}</span>
          {doc.fileUrl ? (
            <a className="doc-link" href={doc.fileUrl} target="_blank" rel="noopener noreferrer">
              Lihat file
            </a>
          ) : (
            <span className="muted">File tidak tersedia</span>
          )}
        </div>
      ))}
    </div>
  );
}
