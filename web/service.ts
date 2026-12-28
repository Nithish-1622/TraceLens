import { Globe, Database, Layers, CreditCard, Box } from "lucide-react";
const profiles: Record<string, { color: string; Icon: typeof Box }> = {
  "cdn-edge": { color: "#50dcff", Icon: Globe },
  "load-balancer": { color: "#68bffd", Icon: Globe },
  "seat-inventory": { color: "#4be6b2", Icon: Database },
  "booking-db": { color: "#4be6b2", Icon: Database },
  "payment-sandbox": { color: "#ffbd72", Icon: CreditCard },
  kafka: { color: "#FFA965", Icon: Layers },
  "message-queue": { color: "#FFA965", Icon: Layers },
  "ticket-mailer": { color: "#67e8b8", Icon: Box },
  gateway: { color: "#50dcff", Icon: Globe },
  orders: { color: "#a99aff", Icon: Layers },
  inventory: { color: "#4be6b2", Icon: Database },
  payments: { color: "#ffbd72", Icon: CreditCard },
};
export const profile = (name: string) =>
  Object.hasOwn(profiles, name)
    ? profiles[name]
    : { color: "#91adff", Icon: Box };
