import React, { useEffect, useRef } from 'react';

function hexToRgbNorm(hex = '#3f5eff') {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return [0.25, 0.37, 1.0];
  return [
    parseInt(clean.slice(0, 2), 16) / 255,
    parseInt(clean.slice(2, 4), 16) / 255,
    parseInt(clean.slice(4, 6), 16) / 255,
  ];
}

/**
 * React Bits style Silk shader background (WebGL fragment shader with smooth satin folds).
 */
export default function Silk({
  color = '#3b5bff',
  speed = 1,
  opacity = 0.42,
  energy = 0,
  className = '',
}) {
  const canvasRef = useRef(null);
  const propsRef = useRef({ color, speed, energy });

  useEffect(() => {
    propsRef.current = { color, speed, energy };
  }, [color, speed, energy]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const gl = canvas.getContext('webgl', { alpha: true, antialias: false });
    if (!gl) return;

    const vertSrc = `
      attribute vec2 position;
      void main() {
        gl_Position = vec4(position, 0.0, 1.0);
      }
    `;
    const fragSrc = `
      precision mediump float;
      uniform vec2 u_res;
      uniform float u_time;
      uniform vec3 u_color;
      uniform float u_energy;

      float noise(vec2 p) {
        return sin(p.x * 3.1 + u_time * 0.6) * cos(p.y * 2.7 - u_time * 0.4);
      }

      void main() {
        vec2 uv = gl_FragCoord.xy / u_res.xy;
        vec2 p = uv * 2.0 - 1.0;
        p.x *= u_res.x / max(1.0, u_res.y);

        float t = u_time * (0.45 + u_energy * 0.3);
        vec2 q = p * 1.45;
        q.x += 0.35 * sin(q.y * 2.2 + t * 0.8);
        q.y += 0.25 * cos(q.x * 1.9 - t * 0.7);

        float pattern = 0.5 + 0.5 * sin(
          4.2 * (q.x + q.y * 0.85) +
          1.4 * sin(3.0 * q.y - t) +
          1.1 * cos(2.6 * q.x + t * 0.9) +
          noise(q) * 0.4
        );

        float sheen = pow(pattern, 2.2);
        float vignette = smoothstep(1.65, 0.15, length(p));
        vec3 col = u_color * (0.14 + 0.85 * sheen) * (0.72 + u_energy * 0.45) * vignette;
        gl_FragColor = vec4(col, vignette * (0.35 + sheen * 0.55));
      }
    `;

    const compile = (type, src) => {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        gl.deleteShader(sh);
        return null;
      }
      return sh;
    };

    const vs = compile(gl.VERTEX_SHADER, vertSrc);
    const fs = compile(gl.FRAGMENT_SHADER, fragSrc);
    if (!vs || !fs) return;

    const program = gl.createProgram();
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    gl.useProgram(program);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const locPos = gl.getAttribLocation(program, 'position');
    gl.enableVertexAttribArray(locPos);
    gl.vertexAttribPointer(locPos, 2, gl.FLOAT, false, 0, 0);

    const uRes = gl.getUniformLocation(program, 'u_res');
    const uTime = gl.getUniformLocation(program, 'u_time');
    const uColor = gl.getUniformLocation(program, 'u_color');
    const uEnergy = gl.getUniformLocation(program, 'u_energy');

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.floor(window.innerWidth * dpr * 0.65);
      canvas.height = Math.floor(window.innerHeight * dpr * 0.65);
      gl.viewport(0, 0, canvas.width, canvas.height);
    };
    resize();
    window.addEventListener('resize', resize);

    let rafId = 0;
    const start = performance.now();
    const render = (now) => {
      const { color: c, speed: s, energy: e } = propsRef.current;
      const [r, g, b] = hexToRgbNorm(c);
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uTime, ((now - start) / 1000) * s);
      gl.uniform3f(uColor, r, g, b);
      gl.uniform1f(uEnergy, Math.min(1, e));
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      rafId = requestAnimationFrame(render);
    };
    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      gl.deleteBuffer(buf);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      style={{ opacity }}
      className={`pointer-events-none fixed inset-0 h-full w-full transition-opacity duration-700 ${className}`}
    />
  );
}
