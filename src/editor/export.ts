/** Экспорт всей схемы без зависимости от положения камеры. */
export async function exportDrawing(
  format: "SVG" | "PNG" | "PDF",
  name: string,
) {
  const svg = document.querySelector<SVGSVGElement>("#diagram");
  if (!svg) throw Error();
  const original = svg.firstElementChild as SVGGElement;
  const box = original.getBBox(),
    clone = original.cloneNode(true) as SVGGElement;
  clone.removeAttribute("transform");
  const w = Math.ceil(box.width + 70),
    h = Math.ceil(box.height + 70);
  const root = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  root.setAttribute("viewBox", [box.x - 35, box.y - 35, w, h].join(" "));
  root.setAttribute("width", String(w));
  root.setAttribute("height", String(h));
  root.setAttribute("font-family", "Arial,sans-serif");
  const bg = document.createElementNS(root.namespaceURI, "rect");
  bg.setAttribute("x", String(box.x - 35));
  bg.setAttribute("y", String(box.y - 35));
  bg.setAttribute("width", "100%");
  bg.setAttribute("height", "100%");
  bg.setAttribute("fill", "white");
  root.append(bg, clone);
  const xml = new XMLSerializer()
    .serializeToString(root)
    .replaceAll("var(--canvas)", "#fff")
    .replaceAll("var(--ink)", "#101c2b")
    .replaceAll("var(--line)", "#3e5165")
    .replaceAll("var(--muted)", "#536476")
    .replaceAll("var(--accent)", "#007978");
  if (format === "PDF") {
    const paper = document.createElement("div");
    paper.id = "paper";
    const doc = new DOMParser().parseFromString(xml, "image/svg+xml");
    paper.append(document.importNode(doc.documentElement, true));
    document.body.append(paper);
    window.print();
    window.setTimeout(() => paper.remove(), 1000);
    return;
  }
  let url = URL.createObjectURL(
    new Blob([xml], { type: "image/svg+xml;charset=utf-8" }),
  );
  try {
    if (format === "PNG") {
      const image = new Image();
      image.src = url;
      await image.decode();
      const canvas = document.createElement("canvas");
      const scale = Math.min(2, 4096 / Math.max(w, h));
      canvas.width = w * scale;
      canvas.height = h * scale;
      canvas
        .getContext("2d")!
        .drawImage(image, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      const blob = await new Promise<Blob>((resolve, reject) =>
        canvas.toBlob((b) => (b ? resolve(b) : reject())),
      );
      url = URL.createObjectURL(blob);
    }
    const link = document.createElement("a");
    link.href = url;
    link.download = name + "." + format.toLowerCase();
    link.click();
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  }
}
