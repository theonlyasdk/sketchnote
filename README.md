<div align="center">

# ✏️ SketchNote

**A zero-dependency HTML5 vector and raster sketching, drawing, and note-taking canvas.**

[![Live Demo](https://img.shields.io/badge/Live_App-GitHub_Pages-06B6D4?style=for-the-badge&logo=github)](https://theonlyasdk.github.io/sketchnote/)
[![License: MIT](https://img.shields.io/badge/License-MIT-3B4048?style=for-the-badge)](LICENSE)
[![Zero Build](https://img.shields.io/badge/Dependencies-None_(Single_HTML)-22D3EE?style=for-the-badge)](#)
[![Canvas 2D + SVG](https://img.shields.io/badge/Rendering-Canvas_2D_%2B_SVG-0E7490?style=for-the-badge)](#)

[**Launch Live App →**](https://theonlyasdk.github.io/sketchnote/)

</div>

---

## ✨ Highlights

- **🖊️ Expressive Drawing & Annotation Tools:** Smooth `Pen`, `Highlighter`, `Sketch Pencil`, `Eraser`, and `Laser Pointer` with adjustable stroke width, opacity, and color palette/custom color picker.
- **📐 Vector Shapes & Text Notes:** Place and edit `Line`, `Arrow`, `Rectangle`, `Circle`, `Triangle`, and rich `Text Note` objects, plus `Select / Move` and `Pan` tools.
- **🗂️ Multi-Layer & Paper System:** Create, reorder, toggle visibility, and adjust opacity per layer; switch between `Blank`, `Dots`, `Ruled`, and `Grid` paper templates with `Dark`, `White`, `Cream`, and `Blueprint` paper colors, custom canvas sizes, or `Infinite Canvas` mode.
- **🎯 Radial Quick Menu & Navigator:** Right-click on the canvas to open the radial quick menu (hold `Shift` for secondary actions), plus a zoom chip (`Zoom In`, `Zoom Out`, `Fit Canvas`) and interactive minimap.
- **📚 Local Notes Gallery & Themes:** Manage multiple notes locally in the Notes Gallery and toggle `Dark UI` / `Dark Canvas` independently.
- **💾 Export:** Export drawings to PNG or SVG directly from the browser.

---

## ⌨️ Controls & Shortcuts

| Input | Action |
| --- | --- |
| `Ctrl+Z` / `Cmd+Z` | Undo |
| `Ctrl+Y` / `Ctrl+Shift+Z` | Redo |
| `Delete` / `Backspace` | Delete selected shapes, images, or text notes |
| `Escape` | Close open drawers, menus, or dialogs |
| `Right-Click` | Open radial quick menu |
| `Shift` (while radial menu is open) | Toggle secondary radial actions |
| `Drag Minimap` | Pan canvas |

---

## 🗂️ Project Structure

```text
sketchnote/
├── index.html             # Self-contained app shell, styles, canvas engine & UI
├── LICENSE                # MIT License
└── README.md              # Project documentation
```

---

## 🚀 Running Locally

Open `index.html` directly in any modern browser, or serve locally:

```sh
python -m http.server 8765
```

Then visit `http://localhost:8765`. No build step or package manager required.

---

## 📄 License

[MIT](LICENSE)
