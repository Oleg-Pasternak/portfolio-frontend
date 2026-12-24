/** Draws the strip's points as round dots or lit balls in a single WebGL draw call. */

const VERTEX_SHADER = `
attribute vec3 position;
attribute float radius;
uniform float cameraZ;
uniform float focal;
uniform float aspect;
uniform float halfHeight;
uniform float angle;
varying vec3 vPosition;
void main() {
  float c = cos(angle);
  float s = sin(angle);
  vPosition = vec3(position.x * c - position.y * s, position.x * s + position.y * c, position.z);
  float depth = cameraZ - vPosition.z;
  gl_Position = vec4(focal * vPosition.x / aspect, focal * vPosition.y, depth * 1.002 - 0.2002, depth);
  // Shrink points right in front of the camera, or they would fill the screen.
  float size = radius * smoothstep(0.1, 0.8, depth);
  gl_PointSize = 1.0 + 2.0 * size * focal * halfHeight / max(depth, 0.1);
}`;

const DOT_SHADER = `
precision mediump float;
uniform float opacity;
void main() {
  float d = length(gl_PointCoord - 0.5) * 2.0;
  float alpha = 1.0 - smoothstep(0.8, 1.0, d);
  if (alpha < 0.01) discard;
  gl_FragColor = vec4(vec3(0.02), alpha * opacity);
}`;

// A lit sphere faked on a flat point: white light from above, red from the middle.
const BALL_SHADER = `
precision mediump float;
varying vec3 vPosition;
uniform float opacity;
void main() {
  vec2 p = (gl_PointCoord - 0.5) * vec2(2.0, -2.0);
  float r2 = dot(p, p);
  if (r2 > 1.0) discard;
  vec3 normal = vec3(p, sqrt(1.0 - r2));
  float white = max(dot(normal, normalize(vec3(0.25, 0.9, 0.35))), 0.0);
  white *= smoothstep(-0.5, 1.1, vPosition.y);
  vec3 toCentre = vec3(0.0, 0.0, 0.9) - vPosition;
  float red = max(dot(normal, normalize(toCentre)), 0.0) / (0.35 + dot(toCentre, toCentre));
  float edge = 1.0 - smoothstep(0.8, 1.0, r2) * 0.6;
  vec3 color = (vec3(0.85) * white + vec3(1.0, 0.27, 0.22) * red * 1.5) * edge;
  gl_FragColor = vec4(mix(vec3(0.02), color, opacity), 1.0);
}`;

// The page behind the strip, #050505. The strip fades into it by itself, which
// saves the browser from blending a full-screen canvas over the page.
const PAGE = 0.02;
const PAPER = 0.851;

export interface View {
  cameraZ: number;
  angle: number;
  /** 0 is the plain dark page colour. */
  opacity: number;
}

export class StripRenderer {
  private gl: WebGLRenderingContext;
  private uniforms: Record<string, WebGLUniformLocation | null> = {};
  private halfHeight = 1;
  private aspect = 1;

  static readonly focal = 1 / Math.tan(Math.PI / 6); // 60 degree field of view

  /** Throws when WebGL is not available. */
  constructor(
    private canvas: HTMLCanvasElement | OffscreenCanvas,
    private radii: Float32Array,
    private balls: boolean
  ) {
    const gl = canvas.getContext("webgl", {
      alpha: false,
      antialias: false,
    }) as WebGLRenderingContext | null;
    if (!gl) throw new Error("WebGL is not available");
    this.gl = gl;
    this.setUp();
  }

  /** Also called after the browser restores a lost context. */
  setUp() {
    const { gl } = this;
    const program = gl.createProgram()!;
    for (const [type, source] of [
      [gl.VERTEX_SHADER, VERTEX_SHADER],
      [gl.FRAGMENT_SHADER, this.balls ? BALL_SHADER : DOT_SHADER],
    ] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.bindAttribLocation(program, 0, "position");
    gl.bindAttribLocation(program, 1, "radius");
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost()) {
      throw new Error(`Strip shader failed: ${gl.getProgramInfoLog(program)}`);
    }
    gl.useProgram(program);
    for (const name of ["cameraZ", "focal", "aspect", "halfHeight", "angle", "opacity"]) {
      this.uniforms[name] = gl.getUniformLocation(program, name);
    }

    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, this.radii, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 1, gl.FLOAT, false, 0, 0);
    // Stays bound: draw() uploads the positions into it.
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, this.radii.length * 12, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);

    if (this.balls) {
      gl.enable(gl.DEPTH_TEST);
    } else {
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    }
  }

  resize(width: number, height: number, pixelRatio: number) {
    this.canvas.width = Math.round(width * pixelRatio);
    this.canvas.height = Math.round(height * pixelRatio);
    this.halfHeight = this.canvas.height / 2;
    this.aspect = width / height;
    this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
  }

  draw(positions: Float32Array, view: View) {
    const { gl, uniforms } = this;
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, positions);
    gl.uniform1f(uniforms.cameraZ, view.cameraZ);
    gl.uniform1f(uniforms.angle, view.angle);
    gl.uniform1f(uniforms.focal, StripRenderer.focal);
    gl.uniform1f(uniforms.aspect, this.aspect);
    gl.uniform1f(uniforms.halfHeight, this.halfHeight);
    gl.uniform1f(uniforms.opacity, view.opacity);
    const back = PAGE + ((this.balls ? 0 : PAPER) - PAGE) * view.opacity;
    gl.clearColor(back, back, back, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.drawArrays(gl.POINTS, 0, this.radii.length);
  }
}
