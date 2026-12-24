import React, { useEffect, useRef } from "react";
import { type DemoProps, placeIn, prefersStill, useFrames } from "./tools";

const VERTEX = "attribute vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }";
const FRAGMENT = `
precision mediump float;
uniform vec2 size;
uniform vec2 pointer;
uniform float time;

float light(vec2 at, vec2 center, float radius) {
  float d = distance(at, center) / radius;
  return exp(-d * d);
}

void main() {
  vec2 ratio = vec2(size.x / size.y, 1.0);
  vec2 at = gl_FragCoord.xy / size * ratio;
  vec3 color = vec3(0.07, 0.02, 0.50);
  vec2 violet = vec2(0.25 + 0.10 * sin(time * 0.5), 0.55 + 0.18 * cos(time * 0.4));
  vec2 deep = vec2(0.60 + 0.15 * cos(time * 0.3), 0.15 + 0.10 * sin(time * 0.6));
  color = mix(color, vec3(0.62, 0.66, 1.00), light(at, violet * ratio, 0.42));
  color = mix(color, vec3(0.22, 0.14, 0.86), light(at, deep * ratio, 0.50));
  color = mix(color, vec3(0.10, 0.72, 0.66), light(at, pointer * ratio, 0.46));
  // A little noise hides the steps between similar colours
  float noise = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
  gl_FragColor = vec4(color + (noise - 0.5) / 128.0, 1.0);
}`;

const createLights = (canvas: HTMLCanvasElement) => {
  const gl = canvas.getContext("webgl", { antialias: false });
  const program = gl?.createProgram();
  if (!gl || !program) return null;
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  // One triangle that covers everything
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const corner = gl.getAttribLocation(program, "p");
  gl.enableVertexAttribArray(corner);
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
  const size = gl.getUniformLocation(program, "size");
  const pointer = gl.getUniformLocation(program, "pointer");
  const time = gl.getUniformLocation(program, "time");
  return (x: number, y: number, seconds: number) => {
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(size, canvas.width, canvas.height);
    gl.uniform2f(pointer, x, 1 - y);
    gl.uniform1f(time, seconds);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
};

/** AQRM: soft light behind the page, drawn by the graphics card. */
export const Lights = ({ report }: DemoProps) => {
  const boxRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawRef = useRef<ReturnType<typeof createLights>>(null);
  const place = useRef({ x: 0.78, y: 0.3 });
  const target = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    // The light is so soft that a small picture, stretched, looks the same.
    canvas.width = Math.ceil(canvas.clientWidth / 2);
    canvas.height = Math.ceil(canvas.clientHeight / 2);
    drawRef.current = createLights(canvas);
  }, []);

  useFrames(boxRef, (now) => {
    const seconds = prefersStill() ? 0 : now;
    const goal = target.current ?? {
      x: 0.78 + Math.sin(seconds * 0.45) * 0.08,
      y: 0.32 + Math.cos(seconds * 0.35) * 0.14,
    };
    const { x, y } = place.current;
    place.current = { x: x + (goal.x - x) * 0.06, y: y + (goal.y - y) * 0.06 };
    drawRef.current?.(place.current.x, place.current.y, seconds);
    report({
      time: (seconds % 1000).toFixed(1),
      x: place.current.x.toFixed(2),
      y: (1 - place.current.y).toFixed(2),
    });
  });

  return (
    <div
      className="lights"
      ref={boxRef}
      onPointerMove={(event) => (target.current = placeIn(event))}
      onPointerLeave={() => (target.current = null)}
    >
      <canvas ref={canvasRef} aria-hidden />
      <p>
        Asset management
        <br />
        and investment
        <br />
        products
      </p>
    </div>
  );
};
