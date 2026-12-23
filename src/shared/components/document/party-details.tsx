import type { CompanyInfo } from "@/shared/lib/types";

/** The lines of a party's details a printed document shows: only the ones filled in. */
export function PartyDetails({ party }: { party: CompanyInfo }) {
  const address = party.address?.trim();
  const lines = [
    ["Reg. No.", party.registrationNumber],
    ["TIN", party.tin],
    ["SST No.", party.sstNumber],
    ["Email", party.email],
    ["Phone", party.phone],
  ] as const;

  return (
    <div className="wrap-anywhere text-sm">
      {address && <div className="whitespace-pre-line">{address}</div>}
      {lines.map(([label, value]) =>
        value?.trim() ? (
          <div key={label}>
            {label}: {value.trim()}
          </div>
        ) : null
      )}
    </div>
  );
}
