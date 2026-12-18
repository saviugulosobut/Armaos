import {
  Compass,
  Folder,
  NotebookPen,
  CirclePlay,
  Settings,
  Activity,
  Bookmark,
} from "lucide-react";
import type { Id } from "../services/state";
export const apps = {
  browser: { Icon: Compass, label: "Navegador" },
  files: { Icon: Folder, label: "Arquivos" },
  notes: { Icon: NotebookPen, label: "Notas" },
  media: { Icon: CirclePlay, label: "Mídia" },
  settings: { Icon: Settings, label: "Ajustes" },
  bookmarks: { Icon: Bookmark, label: "Atalhos" },
  performance: { Icon: Activity, label: "Desempenho" },
};
export function Tile({ id }: { id: Id }) {
  const { Icon } = apps[id];
  return (
    <span className={"tile " + id}>
      <Icon strokeWidth={1.8} fill={id === "files" ? "white" : "none"} />
    </span>
  );
}
