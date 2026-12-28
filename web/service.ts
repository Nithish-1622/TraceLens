import { Globe, Database, Layers, CreditCard, Box } from "lucide-react";
const profiles: Record<string, { color: string; Icon: typeof Box }> = {
  gateway: { color: "#50dcff", Icon: Globe },
  orders: { color: "#a99aff", Icon: Layers },
  inventory: { color: "#4be6b2", Icon: Database },
  payments: { color: "#ffbd72", Icon: CreditCard },
};
export const profile = (name: string) =>
  Object.hasOwn(profiles, name)
    ? profiles[name]
    : { color: "#91adff", Icon: Box };
