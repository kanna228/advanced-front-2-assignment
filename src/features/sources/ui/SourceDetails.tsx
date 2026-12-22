import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import {
  statusLabels,
  type AssessedSource,
} from "@/entities/source/model/types";
export function SourceDetails({
  source,
  onClose,
}: {
  source: AssessedSource;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const previousFocus = document.activeElement;
    dialog.showModal();
    return () => {
      dialog.close();
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected)
        previousFocus.focus({ preventScroll: true });
    };
  }, []);
  return (
    <dialog
      ref={dialogRef}
      className="detail-panel"
      aria-labelledby="source-details-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <button
        className="close-detail"
        onClick={onClose}
        aria-label="Close source details"
      >
        <X />
      </button>
      <p className="eyebrow">SOURCE DETAILS</p>
      <h2 id="source-details-title">{source.title}</h2>
      <span className={`status ${source.status}`}>
        <i />
        {statusLabels[source.status]}
      </span>
      <p>{source.text}</p>
      <dl>
        <dt>Collection</dt>
        <dd>{source.category}</dd>
        <dt>Owner</dt>
        <dd>{source.owner}</dd>
        <dt>Valid from</dt>
        <dd>{source.validFrom}</dd>
        <dt>Valid until</dt>
        <dd>{source.validUntil ?? "Open ended"}</dd>
        <dt>Last reviewed</dt>
        <dd>{source.reviewedAt ?? "Not reviewed"}</dd>
      </dl>
      <h3>Assessment reason</h3>
      <p>{source.reason}</p>
      <p className="limitation">
        This checks metadata. It does not establish the factual truth of the
        source.
      </p>
    </dialog>
  );
}
