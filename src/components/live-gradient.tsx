import { useEffect, useRef } from "react";

/**
 * Live WebGL gradient background (Nexus). One fragment shader on a half-resolution
 * canvas, capped at 30 fps and paused while the tab is hidden; when `moving` is false
 * (motion off, reduced motion or Minimal) it paints a single still frame. Falls back to
 * a CSS radial wash when WebGL is unavailable. Presentation only.
 */
const VS = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
const FS =
  "precision mediump float;uniform vec2 r;uniform float t;uniform vec3 a;uniform vec3 b;uniform vec3 c;" +
  "float n(vec2 p){return sin(p.x)*sin(p.y);}" +
  "float f(vec2 p){float v=0.,w=.5;for(int i=0;i<4;i++){v+=w*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p+t*.06;w*=.5;}return v;}" +
  "void main(){vec2 uv=gl_FragCoord.xy/r;vec2 p=uv*vec2(r.x/r.y,1.)*2.2;" +
  "float q=f(p+vec2(t*.04,-t*.03));float s=f(p*1.2+q*1.8+vec2(-t*.03,t*.05));" +
  "vec3 col=mix(a,b,smoothstep(-.4,.6,s));col=mix(col,c,smoothstep(.3,1.,q+.3*uv.y));" +
  "float al=.10+.17*smoothstep(-.2,.9,s+q*.5);gl_FragColor=vec4(col*al,al);}";

function rgb(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) as [number, number, number];
}

export function LiveGradient({
  colors,
  moving,
  className,
}: {
  colors: [string, string, string];
  moving: boolean;
  className?: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const movingRef = useRef(moving);
  movingRef.current = moving;
  const key = colors.join(",");

  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    let gl: WebGLRenderingContext | null = null;
    try {
      gl = cv.getContext("webgl", { alpha: true, antialias: false, powerPreference: "low-power" });
    } catch {
      gl = null;
    }
    if (!gl || gl.isContextLost()) {
      cv.dataset["fallback"] = "css";
      return;
    }
    const g = gl;
    const sh = (type: number, src: string) => {
      const s = g.createShader(type)!;
      g.shaderSource(s, src);
      g.compileShader(s);
      return s;
    };
    const pr = g.createProgram()!;
    g.attachShader(pr, sh(g.VERTEX_SHADER, VS));
    g.attachShader(pr, sh(g.FRAGMENT_SHADER, FS));
    g.linkProgram(pr);
    if (!g.getProgramParameter(pr, g.LINK_STATUS)) {
      cv.dataset["fallback"] = "css";
      return;
    }
    delete cv.dataset["fallback"];
    cv.style.visibility = "";
    const onLost = () => {
      cv.style.visibility = "hidden";
    };
    cv.addEventListener("webglcontextlost", onLost);
    g.useProgram(pr);
    const buf = g.createBuffer();
    g.bindBuffer(g.ARRAY_BUFFER, buf);
    g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
    const loc = g.getAttribLocation(pr, "p");
    g.enableVertexAttribArray(loc);
    g.vertexAttribPointer(loc, 2, g.FLOAT, false, 0, 0);
    const u = (n: string) => g.getUniformLocation(pr, n);
    const [ca, cb, cc] = key.split(",").map(rgb) as [
      [number, number, number],
      [number, number, number],
      [number, number, number],
    ];
    g.uniform3fv(u("a"), ca);
    g.uniform3fv(u("b"), cb);
    g.uniform3fv(u("c"), cc);
    const size = () => {
      const vw = Math.max(1, window.innerWidth);
      const vh = Math.max(1, window.innerHeight);
      const scale = Math.min(0.5, 640 / vw);
      const w = Math.max(1, Math.round(vw * scale));
      const h = Math.max(1, Math.round(vh * scale));
      if (cv.width !== w || cv.height !== h) {
        cv.width = w;
        cv.height = h;
        g.viewport(0, 0, w, h);
      }
    };
    const t0 = performance.now();
    let raf = 0;
    let last = 0;
    const draw = (now: number) => {
      g.uniform2f(u("r"), cv.width, cv.height);
      g.uniform1f(u("t"), movingRef.current ? (now - t0) / 1000 : 9);
      g.drawArrays(g.TRIANGLES, 0, 3);
    };
    const loop = (now: number) => {
      raf = 0;
      if (document.hidden) return;
      if (now - last > 40) {
        last = now;
        draw(now);
      }
      if (movingRef.current) raf = requestAnimationFrame(loop);
    };
    const kick = () => {
      if (!document.hidden && movingRef.current && !raf) raf = requestAnimationFrame(loop);
    };
    size();
    draw(performance.now());
    kick();
    let resizeTimer = 0;
    const onResize = () => {
      if (resizeTimer) window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        resizeTimer = 0;
        const prevW = cv.width;
        const prevH = cv.height;
        size();
        if (cv.width !== prevW || cv.height !== prevH) {
          draw(performance.now());
        }
        kick();
      }, 120);
    };
    window.addEventListener("resize", onResize, { passive: true });
    document.addEventListener("visibilitychange", kick);
    return () => {
      if (resizeTimer) window.clearTimeout(resizeTimer);
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("visibilitychange", kick);
      // Free GL objects but keep the context: a re-run of this effect (React strict mode,
      // colour change) gets the same context back, and a lost one paints over the page.
      cv.removeEventListener("webglcontextlost", onLost);
      g.deleteBuffer(buf);
      g.deleteProgram(pr);
    };
  }, [key]);

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      data-testid="live-gradient"
      className={className}
      style={{
        width: "100vw",
        height: "100vh",
        background: `radial-gradient(60% 50% at 20% 10%, ${colors[0]}22, transparent 70%), radial-gradient(50% 40% at 85% 80%, ${colors[1]}22, transparent 70%)`,
      }}
    />
  );
}
