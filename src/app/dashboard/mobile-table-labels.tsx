"use client";
import { useEffect } from "react";

export default function MobileTableLabels() {
  useEffect(() => {
    const root = document.querySelector(".dash-native");
    if (!root) return;
    function label() {
      root?.querySelectorAll<HTMLTableElement>(".dash-table-scroll table.dash-table").forEach(table => {
        const header = table.tHead?.rows[0];
        if (!header || Array.from(header.cells).some(cell => cell.colSpan !== 1 || cell.rowSpan !== 1)) return;
        const names = Array.from(header.cells).map(cell => cell.textContent?.trim() || "");
        table.classList.add("native-card-table");
        Array.from(table.tBodies).forEach(body => Array.from(body.rows).forEach(row => {
          if (row.cells.length !== names.length || Array.from(row.cells).some(cell => cell.colSpan !== 1)) {
            row.classList.add("native-full-row");
            return;
          }
          row.classList.remove("native-full-row");
          Array.from(row.cells).forEach((cell,index) => cell.dataset.label = names[index]);
        }));
      });
    }
    label();
    const observer = new MutationObserver(label);
    observer.observe(root, { childList: true, subtree: true, characterData: true });
    return () => observer.disconnect();
  }, []);
  return null;
}
