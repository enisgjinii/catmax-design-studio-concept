import * as THREE from "three";

/** Small procedural canvas textures: no network, no licensing, tiny memory. */
function canvasTexture(size: number, draw: (g: CanvasRenderingContext2D, s: number) => void, repeat?: [number, number]): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d")!;
  draw(g, size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  if (repeat) t.repeat.set(...repeat);
  return t;
}

const rnd = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
};

export function grassTexture(): THREE.CanvasTexture {
  return canvasTexture(256, (g, s) => {
    const r = rnd(7);
    g.fillStyle = "#8c9f78";
    g.fillRect(0, 0, s, s);
    for (let i = 0; i < 3500; i++) {
      const l = 40 + r() * 20;
      g.fillStyle = `hsla(${84 + r() * 16}, ${18 + r() * 12}%, ${l + 4}%, 0.3)`;
      g.fillRect(r() * s, r() * s, 2 + r() * 2, 2 + r() * 5);
    }
  }, [60, 60]);
}

export function renderWallTexture(): THREE.CanvasTexture {
  return canvasTexture(256, (g, s) => {
    const r = rnd(11);
    g.fillStyle = "#ece5d8";
    g.fillRect(0, 0, s, s);
    for (let i = 0; i < 2600; i++) {
      g.fillStyle = `rgba(${150 + r() * 70}, ${140 + r() * 70}, ${120 + r() * 60}, ${0.05 + r() * 0.06})`;
      g.fillRect(r() * s, r() * s, 1 + r() * 3, 1 + r() * 3);
    }
  }, [5, 3]);
}

export function pavingTexture(): THREE.CanvasTexture {
  return canvasTexture(256, (g, s) => {
    const r = rnd(23);
    const n = 4;
    const w = s / n;
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        const v = 168 + r() * 22;
        g.fillStyle = `rgb(${v}, ${v - 4}, ${v - 12})`;
        g.fillRect(x * w, y * w, w, w);
        g.strokeStyle = "rgba(60,55,45,0.55)";
        g.lineWidth = 3;
        g.strokeRect(x * w, y * w, w, w);
      }
    }
  });
}

export function timberTexture(): THREE.CanvasTexture {
  return canvasTexture(256, (g, s) => {
    const r = rnd(5);
    const boards = 8;
    const w = s / boards;
    for (let i = 0; i < boards; i++) {
      const v = 120 + r() * 26;
      g.fillStyle = `rgb(${v + 20}, ${v - 4}, ${v - 40})`;
      g.fillRect(i * w, 0, w, s);
      g.fillStyle = "rgba(40,25,10,0.5)";
      g.fillRect(i * w, 0, 2, s);
      for (let k = 0; k < 22; k++) {
        g.fillStyle = `rgba(60,38,18,${0.05 + r() * 0.08})`;
        g.fillRect(i * w + r() * w, r() * s, 1, 10 + r() * 60);
      }
    }
  });
}

export function weaveTexture(color = "#6f7662"): THREE.CanvasTexture {
  return canvasTexture(64, (g, s) => {
    g.fillStyle = color;
    g.fillRect(0, 0, s, s);
    g.strokeStyle = "rgba(0,0,0,0.28)";
    g.lineWidth = 2;
    for (let i = 0; i <= s; i += 8) {
      g.beginPath();
      g.moveTo(i, 0);
      g.lineTo(i, s);
      g.stroke();
      g.beginPath();
      g.moveTo(0, i);
      g.lineTo(s, i);
      g.stroke();
    }
  });
}

export function tileTexture(): THREE.CanvasTexture {
  return canvasTexture(128, (g, s) => {
    g.fillStyle = "#b9b3a6";
    g.fillRect(0, 0, s, s);
    g.strokeStyle = "rgba(70,66,58,0.5)";
    g.lineWidth = 2;
    g.strokeRect(0, 0, s, s);
  });
}

export function corrugatedTexture(): THREE.CanvasTexture {
  return canvasTexture(128, (g, s) => {
    for (let x = 0; x < s; x += 16) {
      const grad = g.createLinearGradient(x, 0, x + 16, 0);
      grad.addColorStop(0, "#5d6a6b");
      grad.addColorStop(0.5, "#7e8c8d");
      grad.addColorStop(1, "#5d6a6b");
      g.fillStyle = grad;
      g.fillRect(x, 0, 16, s);
    }
  });
}
