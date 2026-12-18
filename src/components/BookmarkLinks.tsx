import { Globe, NotebookPen } from "lucide-react";
import type { Bookmark } from "../features/bookmarks";
export default function BookmarkLinks({
  items,
  open,
}: {
  items: Bookmark[];
  open: (item: Bookmark) => void;
}) {
  return (
    <div className="bookmarkLinks">
      {items.map((item, i) => (
        <button key={i} title={item.n} onClick={() => open(item)}>
          {item.u === "note" ? (
            <NotebookPen />
          ) : item.i &&
            !["file", "grid", "globe", "gear", "note"].includes(item.i) ? (
            <span>{item.i}</span>
          ) : (
            <Globe />
          )}
          {item.n}
        </button>
      ))}
    </div>
  );
}
