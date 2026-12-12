import React from "react";
import { GRID_COL_CLASSES, SPACING_TOKENS } from "../../../design/templateRegistry";

export default function DashboardGrid({
  gridLayout = "4-col",
  spacing = "comfortable",
  forceCols = null,
  className = "",
  children,
}) {
  const colClass = forceCols || GRID_COL_CLASSES[gridLayout] || GRID_COL_CLASSES["4-col"];
  const gap = SPACING_TOKENS[spacing] || SPACING_TOKENS.comfortable;

  return (
    <div className={`grid ${colClass} ${className}`} style={{ gap }}>
      {children}
    </div>
  );
}
