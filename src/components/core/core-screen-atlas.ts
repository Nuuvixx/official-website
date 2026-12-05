type Glyph = "arrow" | "card" | "mail" | "person" | "lock" | "hooks" | "check" | "cloud" | "restore";

const ink = "#f2e9dc";
const muted = "#a69c90";
const amber = "#ffc17d";
const line = "#5a493d";
const surface = "#282624";

/** Draw once on engine creation. The chart and records are illustrative interface content. */
export function paintScreens(ctx: CanvasRenderingContext2D, tiles: readonly string[], columns: number, tile: number) {
  const rect = (x: number, y: number, w: number, h: number, color: string | CanvasGradient = surface, r = 4) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fill();
  };
  const path = (points: readonly (readonly [number, number])[], color = line, width = 2) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = ctx.lineJoin = "round";
    ctx.beginPath();
    points.forEach(([x, y], i) => i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y));
    ctx.stroke();
  };
  const text = (value: string, x: number, y: number, size = 18, color = ink) => {
    ctx.font = `600 ${size}px system-ui, sans-serif`;
    ctx.fillStyle = color;
    ctx.fillText(value, x, y);
  };
  const dot = (x: number, y: number, r = 4, color = amber) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  };
  const glyph = (name: Glyph, x: number, y: number, size = 1) => {
    const lines: Record<Glyph, number[][][]> = {
      arrow: [[[0, 8], [17, 8], [11, 2]], [[17, 8], [11, 14]]],
      card: [[[0, 2], [19, 2], [19, 15], [0, 15], [0, 2]], [[0, 6], [19, 6]], [[4, 11], [8, 11]]],
      mail: [[[0, 2], [19, 2], [19, 15], [0, 15], [0, 2], [9, 9], [19, 2]]],
      person: [[[0, 16], [1, 11], [6, 9], [13, 9], [18, 11], [19, 16]], [[9, 1], [12, 4], [9, 7], [6, 4], [9, 1]]],
      lock: [[[2, 7], [17, 7], [17, 17], [2, 17], [2, 7]], [[5, 7], [5, 3], [8, 0], [12, 0], [15, 3], [15, 7]], [[9, 11], [9, 14]]],
      hooks: [[[0, 8], [4, 1], [9, 1], [16, 12], [19, 8]], [[19, 9], [15, 16], [10, 16], [3, 5], [0, 9]]],
      check: [[[1, 9], [7, 15], [18, 3]]],
      cloud: [[[2, 16], [0, 13], [2, 9], [5, 8], [6, 4], [10, 2], [14, 3], [16, 8], [19, 10], [19, 14], [17, 16], [2, 16]]],
      restore: [[[4, 5], [8, 1], [14, 1], [18, 5], [18, 12], [15, 16], [8, 16], [4, 12]], [[1, 3], [1, 9], [7, 9]]],
    };
    for (const segment of lines[name]) path(segment.map(([dx, dy]) => [x + dx * size, y + dy * size]), amber, 1.8 * size);
  };
  const chart = (x: number, y: number, w: number, h: number) => {
    rect(x, y, w, h, "#20201e");
    for (let i = 1; i < 4; i++) path([[x + 10, y + h * i / 4], [x + w - 10, y + h * i / 4]], "#423a32", 1);
    const points = [.78, .68, .73, .49, .57, .31, .39, .18].map((v, i): [number, number] => [x + 10 + (w - 20) * i / 7, y + v * h]);
    ctx.save();
    ctx.beginPath();
    points.forEach(([px, py], i) => i ? ctx.lineTo(px, py) : ctx.moveTo(px, py));
    ctx.lineTo(x + w - 10, y + h - 5);
    ctx.lineTo(x + 10, y + h - 5);
    ctx.closePath();
    const fill = ctx.createLinearGradient(0, y, 0, y + h);
    fill.addColorStop(0, "#c47e3c88");
    fill.addColorStop(1, "#c47e3c00");
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.restore();
    path(points, amber, 3);
    dot(...points[7], 3.5);
  };
  const row = (x: number, y: number, w: number, label: string, icon: Glyph) => {
    rect(x, y, w, 31);
    glyph(icon, x + 9, y + 8, .82);
    text(label, x + 35, y + 21, 14, muted);
  };
  const dashboard = () => {
    rect(0, 0, 256, 33, "#332a24", 0);
    for (let i = 0; i < 3; i++) dot(15 + i * 9, 17, 2.8, i === 0 ? amber : muted);
    text("Workspace", 53, 23, 16);
    rect(7, 41, 47, 207, "#252322");
    for (const [i, symbol] of (["person", "card", "mail", "cloud"] as const).entries()) {
      if (!i) rect(12, 55, 36, 32, "#4d3929");
      glyph(symbol, 21, 65 + i * 39, 1);
    }
    text("Overview", 66, 68, 23);
    chart(66, 84, 116, 77);
    rect(191, 84, 54, 77);
    for (let i = 0; i < 4; i++) rect(199 + i * 9, 142 - i * 11, 5, 10 + i * 11, amber, 1);
    text("Orders", 66, 187, 17);
    for (let i = 0; i < 2; i++) {
      rect(66, 196 + i * 24, 179, 19);
      rect(74, 204 + i * 24, 43 - i * 8, 4, muted);
      rect(132, 204 + i * 24, 36, 4, line);
      glyph("arrow", 216, 200 + i * 24, .69);
    }
  };
  const application = () => {
    rect(0, 0, 512, 32, "#352b23", 0);
    for (let i = 0; i < 3; i++) dot(16 + i * 10, 16, 3, i === 0 ? amber : muted);
    text("Workspace", 54, 23, 17);
    rect(374, 7, 123, 18, "#5a412a");
    dot(383, 16, 3, amber);
    text("READY TO SHIP", 393, 20, 11);
    rect(8, 40, 110, 208, "#242220");
    for (const [i, item] of ([
      ["Overview", "arrow"], ["Orders", "card"], ["Activity", "mail"], ["Account", "person"],
    ] as const).entries()) {
      if (!i) rect(14, 55, 98, 28, "#4c3929");
      glyph(item[1], 22, 63 + i * 36, .72);
      text(item[0], 44, 75 + i * 36, 12);
    }
    text("Overview", 131, 71, 24);
    chart(131, 82, 232, 77);
    rect(371, 82, 130, 77);
    text("Order flow", 381, 102, 15);
    row(377, 111, 117, "Complete", "check");
    text("Recent orders", 131, 181, 15);
    for (const [i, item] of ["Order", "Payment", "Receipt"].entries()) {
      const y = 188 + i * 19;
      rect(131, y, 370, 17);
      text(item, 139, y + 12, 10);
      rect(243, y + 7, 73 - i * 10, 3, muted);
      glyph("check", 477, y + 3, .66);
    }
  };
  const labels: Record<string, { title: string; items: [string, Glyph][] }> = {
    navigation: { title: "Navigation", items: [["Overview", "arrow"], ["Orders", "card"], ["Account", "person"]] },
    gateway: { title: "API Gateway", items: [["Requests", "arrow"], ["Routes", "hooks"], ["Responses", "check"]] },
    payments: { title: "Payments", items: [["Checkout", "card"], ["Capture", "check"], ["Receipt", "mail"]] },
    messages: { title: "Messaging", items: [["Queue", "mail"], ["Notifications", "arrow"], ["Delivery", "check"]] },
    external: { title: "External", items: [["Service", "cloud"], ["Connect", "hooks"], ["Sync", "arrow"]] },
    webhooks: { title: "Webhooks", items: [["Events", "hooks"], ["Subscribers", "person"], ["Dispatch", "arrow"]] },
    identity: { title: "Identity", items: [["Account", "person"], ["Session", "lock"], ["Verified", "check"]] },
    permissions: { title: "Permissions", items: [["Member", "person"], ["Operator", "check"], ["Admin", "lock"]] },
    resources: { title: "Resources", items: [["Orders", "lock"], ["Records", "lock"], ["Settings", "lock"]] },
    signIn: { title: "Sign in", items: [["Email", "person"], ["Password", "lock"], ["Authorize", "check"]] },
    records: { title: "Records", items: [["Customers", "person"], ["Orders", "card"], ["Events", "hooks"]] },
    validation: { title: "Validation", items: [["Schema", "check"], ["Constraints", "check"], ["Integrity", "check"]] },
    backup: { title: "Backup", items: [["Snapshots", "restore"], ["Retention", "lock"], ["Restore point", "check"]] },
    recovery: { title: "Recovery", items: [["Restore path", "restore"], ["Known risk", "arrow"], ["Logged", "check"]] },
    runtime: { title: "Runtime", items: [["Staging", "cloud"], ["Production", "cloud"], ["Health", "check"]] },
    rollback: { title: "Rollback", items: [["Prior release", "restore"], ["Restore plan", "check"], ["Handover", "arrow"]] },
  };
  tiles.forEach((name, index) => {
    const i = name === "external" ? index + 1 : index;
    const width = name === "application" ? 512 : 256;
    ctx.save();
    ctx.translate((i % columns) * tile, Math.floor(i / columns) * tile);
    ctx.scale(tile / 256, tile / 256);
    const glass = ctx.createLinearGradient(0, 0, 256, 256);
    glass.addColorStop(0, "#332b25");
    glass.addColorStop(.45, "#191918");
    glass.addColorStop(1, "#101011");
    rect(0, 0, width, 256, glass, 0);
    ctx.strokeStyle = "#9b7450";
    ctx.lineWidth = 1.4;
    ctx.strokeRect(5, 5, width - 10, 246);
    if (name === "application") application();
    else if (name === "dashboard") dashboard();
    else if (name === "checkout") {
      text("Checkout", 18, 48, 26);
      row(18, 67, 220, "Contact", "person");
      row(18, 109, 220, "Payment details", "card");
      rect(18, 160, 220, 46, "#694723");
      text("Place order", 32, 189);
      glyph("arrow", 196, 174);
    } else if (name === "pipeline") {
      text("Release pipeline", 16, 55, 25);
      path([[42, 131], [212, 131]], "#8f673e", 5);
      for (const [j, title] of ["Build", "Test", "Deploy"].entries()) {
        const x = 47 + j * 79;
        dot(x, 131, 22, "#4d3829");
        glyph(j === 2 ? "cloud" : "check", x - 9, 123);
        text(title, x - 19, 180, 16);
      }
    } else if (name === "activity" || name === "monitoring") {
      text(name === "activity" ? "Activity" : "Monitoring", 18, 52, 25);
      chart(18, 76, 220, 139);
    } else {
      const { title, items } = labels[name];
      text(title, 18, 51, 26);
      path([[18, 67], [238, 67]], line, 2);
      items.forEach(([label, icon], j) => row(18, 87 + j * 45, 220, label, icon));
    }
    ctx.restore();
  });
}
