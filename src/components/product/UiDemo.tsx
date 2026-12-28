import { LocaleProvider } from "@kaiwen-ui/core";
import { ApprovalRequest } from "@kaiwen-ui/web/ai";
import { useState } from "react";

interface Props {
  locale: "en" | "tr";
  title: string;
  description: string;
  reset: string;
}

/** The published approval component from Kaiwen UI, running on its own product page. */
export default function UiDemo({ locale, title, description, reset }: Props) {
  const [decision, setDecision] = useState<"approved" | "denied">();
  return (
    <LocaleProvider locale={locale}>
      <ApprovalRequest
        title={title}
        description={description}
        decision={decision}
        onApprove={() => setDecision("approved")}
        onDeny={() => setDecision("denied")}
      >
        <pre className="overflow-x-auto rounded-md bg-muted px-3 py-2 font-mono text-xs">pnpm publish --access public</pre>
      </ApprovalRequest>
      <button type="button" className="mt-2 min-h-11 text-note text-link disabled:invisible" disabled={!decision} onClick={() => setDecision(undefined)}>
        {reset}
      </button>
    </LocaleProvider>
  );
}
