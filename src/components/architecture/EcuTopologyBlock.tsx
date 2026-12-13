import { ScopedMessages } from "@/components/i18n/ScopedMessages";
import { EcuTopology as EcuTopologyClient } from "./EcuTopology";

export function EcuTopology() {
  return (
    <ScopedMessages namespaces={["ecuTopology"]}>
      <EcuTopologyClient />
    </ScopedMessages>
  );
}
