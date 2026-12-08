import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { INDUSTRIES, SCENARIOS, type TopicOption } from "@/lib/resources/resourceLibraryModel";

const NONE = "none";

function TopicSelect({ label, none, options, value, onChange }: { label: string; none: string; options: TopicOption[]; value: string | null; onChange: (v: string | null) => void }) {
  return (
    <div className="space-y-2 min-w-0">
      <Label>{label}</Label>
      <Select value={value ?? NONE} onValueChange={(v) => onChange(v === NONE ? null : v)}>
        <SelectTrigger aria-label={label}><SelectValue /></SelectTrigger>
        <SelectContent>
          <SelectItem value={NONE}>{none}</SelectItem>
          {options.map((o) => <SelectItem key={o.id} value={o.id}>{o.label}</SelectItem>)}
        </SelectContent>
      </Select>
    </div>
  );
}

/** The two labels members filter the Resources library by; shared by every form that adds a document or a video. */
export function TopicFields({ industry, scenario, onIndustry, onScenario }: { industry: string | null; scenario: string | null; onIndustry: (v: string | null) => void; onScenario: (v: string | null) => void }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <TopicSelect label="Industry" none="Any industry" options={INDUSTRIES} value={industry} onChange={onIndustry} />
      <TopicSelect label="Situation" none="No specific situation" options={SCENARIOS} value={scenario} onChange={onScenario} />
    </div>
  );
}
