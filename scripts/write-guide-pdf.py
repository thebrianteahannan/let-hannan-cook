#!/usr/bin/env python3
"""Fallback PDF writer when Chrome is not available."""

from __future__ import annotations

import json
import sys
from pathlib import Path

from fpdf import FPDF


class GuidePDF(FPDF):
    def header(self) -> None:
        if self.page_no() == 1:
            return
        self.set_font("Helvetica", "B", 9)
        self.set_text_color(90, 107, 69)
        self.cell(0, 8, "Let Hannan Cook  ·  House guide", new_x="LMARGIN", new_y="NEXT")
        self.set_draw_color(90, 107, 69)
        self.line(18, 16, 198, 16)
        self.ln(4)

    def footer(self) -> None:
        self.set_y(-14)
        self.set_font("Helvetica", "", 8)
        self.set_text_color(92, 83, 76)
        self.cell(0, 8, f"{self.page_no()}", align="C")


def main() -> None:
    data = json.loads(Path(sys.argv[1]).read_text())
    out = Path(sys.argv[2] if len(sys.argv) > 2 else "Let-Hannan-Cook-Guide.pdf")
    counts = data["counts"]
    pdf = GuidePDF(format="Letter")
    pdf.set_auto_page_break(auto=True, margin=18)
    pdf.add_page()
    pdf.set_font("Helvetica", "B", 26)
    pdf.set_text_color(90, 107, 69)
    pdf.cell(0, 12, "Let Hannan Cook", new_x="LMARGIN", new_y="NEXT")
    pdf.set_font("Helvetica", "", 11)
    pdf.set_text_color(92, 83, 76)
    pdf.multi_cell(0, 6, "House guide — what the app does today. Same list as Admin → Guide.")
    pdf.set_font("Helvetica", "B", 10)
    pdf.set_text_color(90, 107, 69)
    pdf.cell(
        0,
        8,
        f"{data['when']}  ·  {counts['total']} features  ·  {counts['quiet']} easy to miss  ·  {counts['admin']} admin-only",
        new_x="LMARGIN",
        new_y="NEXT",
    )
    pdf.ln(2)
    for group in data["groups"]:
        pdf.set_font("Helvetica", "B", 15)
        pdf.set_text_color(194, 75, 42)
        pdf.cell(0, 9, group["title"], new_x="LMARGIN", new_y="NEXT")
        pdf.set_font("Helvetica", "I", 10)
        pdf.set_text_color(92, 83, 76)
        pdf.multi_cell(0, 5, group["intro"])
        pdf.ln(1)
        for item in group["items"]:
            tags = []
            if item.get("quiet"):
                tags.append("easy to miss")
            if item.get("who") == "admin":
                tags.append("admin")
            title = item["name"] + (f"  ({', '.join(tags)})" if tags else "")
            pdf.set_font("Helvetica", "B", 11)
            pdf.set_text_color(42, 36, 31)
            pdf.multi_cell(0, 5, title)
            pdf.set_font("Helvetica", "B", 9)
            pdf.set_text_color(90, 107, 69)
            pdf.multi_cell(0, 4, item["where"])
            pdf.set_font("Helvetica", "", 10)
            pdf.set_text_color(42, 36, 31)
            pdf.multi_cell(0, 5, item["blurb"])
            pdf.ln(2)
        pdf.ln(2)
    pdf.set_font("Helvetica", "", 9)
    pdf.set_text_color(92, 83, 76)
    pdf.multi_cell(0, 5, "We do not scrape Instagram, YouTube, Target, Walmart, or DoorDash.")
    pdf.output(str(out))
    print(out)


if __name__ == "__main__":
    main()
