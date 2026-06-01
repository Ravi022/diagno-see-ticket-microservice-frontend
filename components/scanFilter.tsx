type Props = {
  value: "recent-scans" | "ticket-raised";
  onChange: (value: "recent-scans" | "ticket-raised") => void;
};

export default function ScanFilter({ value, onChange }: Props) {
  return (
    <select
      className="select"
      value={value}
      onChange={(e) =>
        onChange(e.target.value as "recent-scans" | "ticket-raised")
      }
    >
        <option value="recent-scans">Recent Scans</option>
        <option value = "ticket-raised">Ticket Raised</option>
    </select>
  );
}
