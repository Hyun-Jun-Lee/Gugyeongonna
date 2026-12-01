// Original SVG studies for the local demo; no third-party images or network requests.
import { mkdir, writeFile } from "node:fs/promises";
const out = new URL("../public/assets/artworks/", import.meta.url);
await mkdir(out, { recursive: true });
const ink = "#344c42",
  olive = "#7c8b61",
  gold = "#c39b5b",
  clay = "#b16a4c",
  paper = "#e6dbc0";
const line = (x1, y1, x2, y2, c = ink, w = 3) =>
  `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="${c}" stroke-width="${w}" fill="none"/>`;
const ellipse = (x, y, rx, ry, c, rot = 0) =>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c}" transform="rotate(${rot} ${x} ${y})"/>`;
const tree = (x, y, s = 1) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 -190L-65 -60H-43L-85 5H-13V55H13V5H85L43 -60H65Z" fill="${ink}"/></g>`;
const fern = (x, y, s = 1) =>
  `<g transform="translate(${x} ${y}) scale(${s})">${line(0, 0, 0, -300, ink, 5)}${Array.from(
    { length: 10 },
    (_, i) => {
      const y = -25 - i * 27,
        l = 75 - i * 5;
      return `<path d="M0 ${y}Q${-l} ${y + 5} ${-l} ${y - 40}Q-15 ${y - 40} 0 ${y - 10}Q15 ${y - 40} ${l} ${y - 40}Q${l} ${y + 5} 0 ${y}" fill="${i % 2 ? olive : ink}"/>`;
    },
  ).join("")}</g>`;
const defs = `<defs><pattern id="grain" width="11" height="11" patternUnits="userSpaceOnUse"><circle cx="2" cy="3" r=".6" fill="#352e21" opacity=".15"/><circle cx="8" cy="8" r=".4" fill="#fff" opacity=".25"/></pattern><pattern id="hatch" width="8" height="8" patternUnits="userSpaceOnUse"><path d="M0 8L8 0" stroke="${ink}" stroke-width=".5" opacity=".22"/></pattern></defs>`;
const studies = [
  {
    id: "01",
    w: 1600,
    h: 1000,
    label: "THE QUIET RIDGE",
    art: `<circle cx="730" cy="230" r="85" fill="${gold}"/><path d="M0 610L270 240 490 480 690 310 1000 650V1000H0Z" fill="#a6ae8c"/><path d="M0 730L330 450 560 680 810 430 1000 640V1000H0Z" fill="${olive}"/><path d="M0 810Q350 620 1000 760V1000H0Z" fill="${ink}"/>${[80, 210, 840, 940].map((x, i) => tree(x, 790 - (i % 2) * 40, 0.8)).join("")}`,
  },
  {
    id: "02",
    w: 1000,
    h: 1400,
    label: "FERN / FIELD NOTES",
    art: `${fern(500, 815, 1.65)}${fern(270, 810, 0.85)}${fern(760, 810, 0.75)}${line(210, 840, 800, 840, gold, 2)}`,
  },
  {
    id: "03",
    w: 1200,
    h: 1200,
    label: "VESSELS IN THE AFTERNOON",
    art: `${ellipse(510, 790, 330, 45, "#c3b49a")}<path d="M260 370H420V455Q530 550 420 760Q330 795 240 760Q130 550 260 455Z" fill="${clay}"/><path d="M260 390H420M230 620H450M245 660H435" stroke="#e5b78a" stroke-width="10"/><path d="M590 515H720L760 760Q660 795 550 760Z" fill="${olive}"/>${ellipse(655, 515, 65, 16, ink)}${line(653, 510, 625, 250, ink, 6)}${ellipse(605, 330, 30, 85, olive, -40)}${ellipse(690, 390, 32, 80, ink, 40)}`,
  },
  {
    id: "04",
    w: 1600,
    h: 1000,
    label: "THE LAST LIGHT",
    art: `<rect x="90" y="140" width="820" height="670" fill="#c6bb99"/><circle cx="670" cy="380" r="140" fill="#dfad64"/><path d="M90 550Q400 390 910 570V810H90Z" fill="${olive}"/><path d="M90 660Q500 500 910 660V810H90Z" fill="${ink}"/><path d="M160 140V810M500 140V810M840 140V810M90 470H910" stroke="#594733" stroke-width="25"/>`,
  },
  {
    id: "05",
    w: 1000,
    h: 1400,
    label: "FOREST SPECIMEN / 05",
    art: `${ellipse(500, 835, 280, 26, "#ccbea2")}<path d="M350 510L320 810Q390 850 445 810L410 510Z" fill="#d2ba8f"/><path d="M150 520Q210 190 390 215Q560 210 650 520Q390 630 150 520Z" fill="${clay}"/>${[
      [290, 370, 25],
      [405, 300, 32],
      [490, 410, 26],
      [210, 470, 17],
    ]
      .map(([x, y, r]) => ellipse(x, y, r, r * 0.7, paper))
      .join(
        "",
      )}<path d="M650 675L630 820H695L680 675Z" fill="#d2ba8f"/><path d="M510 680Q570 480 660 500Q770 490 830 680Q660 740 510 680Z" fill="${gold}"/>`,
  },
  {
    id: "06",
    w: 1200,
    h: 1200,
    label: "A SMALL COLLECTION",
    art: `<rect x="160" y="300" width="680" height="430" rx="35" fill="#4a5147"/><rect x="160" y="360" width="680" height="300" fill="#776a51"/><rect x="260" y="255" width="180" height="70" rx="10" fill="${ink}"/><circle cx="510" cy="515" r="185" fill="#cbb992"/><circle cx="510" cy="515" r="151" fill="#253d39"/><circle cx="510" cy="515" r="110" fill="#617b72"/><circle cx="510" cy="515" r="80" fill="#253d39"/>${ellipse(480, 480, 27, 40, "#a6b5a1", 40)}<rect x="710" y="340" width="75" height="50" fill="${gold}"/>`,
  },
  {
    id: "07",
    w: 1600,
    h: 1000,
    label: "WHERE THE RIVER BENDS",
    art: `<path d="M0 400Q300 220 600 420T1000 360V1000H0Z" fill="#a0aa87"/><path d="M0 600Q400 390 1000 500V1000H0Z" fill="${olive}"/><path d="M520 450Q210 560 500 660T300 1000H700Q900 790 570 650T620 450Z" fill="#a1b7af"/>${[160, 260, 800, 900].map((x, i) => tree(x, 650 + (i % 2) * 100, 0.9)).join("")}`,
  },
  {
    id: "08",
    w: 1000,
    h: 1400,
    label: "LEAVES / OCTOBER",
    art: `${line(480, 850, 530, 210, ink, 6)}${[
      [490, 680, -50, clay],
      [530, 530, 45, gold],
      [500, 390, -40, olive],
      [535, 240, 20, ink],
    ]
      .map(
        ([x, y, r, c]) =>
          `<g transform="rotate(${r} ${x} ${y})">${ellipse(x, y, 90, 145, c)}${line(x, y - 130, x, y + 140, paper, 2)}${Array.from({ length: 6 }, (_, i) => line(x, y - 85 + i * 35, x + 65, y - 120 + i * 35, paper, 1)).join("")}</g>`,
      )
      .join("")}`,
  },
  {
    id: "09",
    w: 1200,
    h: 1200,
    label: "THE READING ROOM",
    art: `<rect x="140" y="190" width="720" height="620" fill="#baa783"/>${[370, 610, 810].map((y) => `<rect x="140" y="${y}" width="720" height="20" fill="#594733"/>`).join("")}${Array.from(
      { length: 18 },
      (_, i) => {
        const row = Math.floor(i / 6),
          x = 175 + (i % 6) * 110,
          y = 210 + row * 220;
        return `<rect x="${x}" y="${y + 15 * (i % 3)}" width="75" height="${150 - 15 * (i % 3)}" fill="${[ink, clay, olive, gold][i % 4]}"/>${line(x + 12, y + 45, x + 63, y + 45, paper, 3)}${line(x + 12, y + 130, x + 63, y + 130, paper, 3)}`;
      },
    ).join("")}`,
  },
  {
    id: "10",
    w: 1600,
    h: 1000,
    label: "AFTER THE VISIT",
    art: `<rect x="70" y="110" width="860" height="760" fill="#344c49"/><circle cx="710" cy="280" r="95" fill="#e3d6ae"/>${Array.from({ length: 30 }, (_, i) => ellipse(100 + ((i * 173) % 790), 150 + ((i * 97) % 380), 2 + (i % 3), 2 + (i % 3), paper)).join("")}<path d="M70 690Q400 490 930 650V870H70Z" fill="#223b34"/>${[200, 320, 780, 870].map((x, i) => tree(x, 760, 0.8 + (i % 2) * 0.3)).join("")}`,
  },
];
for (const { id, w, h, label, art } of studies) {
  const content = `${defs}<rect width="1000" height="1000" fill="${paper}"/>${art}<rect width="1000" height="1000" fill="url(#grain)"/><path d="M55 55H945V945H55Z" stroke="${ink}" stroke-width="1" fill="none" opacity=".5"/><rect x="130" y="885" width="740" height="48" fill="${paper}"/><text x="500" y="915" text-anchor="middle" font-family="Georgia,serif" font-size="15" letter-spacing="5" fill="${ink}">${label}</text>`;
  // A normalized square art field is letterboxed within each source's actual aspect ratio.
  const vw = (w / h) * 1000;
  const scale = Math.min(vw / 1000, 1);
  const offset = (vw - 1000 * scale) / 2;
  const body = `<rect width="${vw}" height="1000" fill="${paper}"/><g transform="translate(${offset} ${(1000 - 1000 * scale) / 2}) scale(${scale})">${content}</g>`;
  for (const preview of [false, true]) {
    const width = preview ? Math.round(w * Math.min(480 / w, 480 / h)) : w,
      height = preview ? Math.round(h * Math.min(480 / w, 480 / h)) : h;
    await writeFile(
      new URL(`${id}${preview ? "-preview" : ""}.svg`, out),
      `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${vw} 1000">${body}</svg>`,
    );
  }
}
