import { createFileRoute } from "@tanstack/react-router";
import GameMenu from "../components/GameMenu";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "21 — A Deadly Card Game" },
      { name: "description", content: "Play 21 with trump cards against three AI difficulties or challenge a friend in a private multiplayer room." },
      { property: "og:title", content: "21 — A Deadly Card Game" },
      { property: "og:description", content: "Play 21 with trump cards against three AI difficulties or challenge a friend in a private multiplayer room." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: GameMenu,
});
