import { createFileRoute } from "@tanstack/react-router";
import NeonDodge from "../components/NeonDodge";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Neon Dodge" },
      { name: "description", content: "A fast neon arcade dodging game." },
      { property: "og:title", content: "Neon Dodge" },
      { property: "og:description", content: "A fast neon arcade dodging game." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: NeonDodge,
});
