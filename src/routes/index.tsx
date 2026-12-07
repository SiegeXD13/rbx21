import { createFileRoute } from "@tanstack/react-router";
import TwentyOne from "../components/TwentyOne";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "21 — A Deadly Card Game" },
      { name: "description", content: "Get closer to 21 than Hoffman, use trump cards, and survive." },
      { property: "og:title", content: "21 — A Deadly Card Game" },
      { property: "og:description", content: "Get closer to 21 than Hoffman, use trump cards, and survive." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: TwentyOne,
});
