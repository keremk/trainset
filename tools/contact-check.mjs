import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

// A smooth plane should cast no contact shadows, even when it recedes
// steeply. Use the actual WebGL shader so sampling and rounding happen on
// the GPU. The two axes can independently end in a partial 2x2 block.
export async function checkContact(page) {
  const shader = await readFile(new URL('../src/shaders/contact.glsl', import.meta.url), 'utf8');
  const results = await page.evaluate((source) => {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2', { antialias: false });
    if (!gl) throw Error('Contact shadow checks require WebGL 2');
    const program = gl.createProgram();
    function attach(type, code) {
      const stage = gl.createShader(type);
      gl.shaderSource(
        stage,
        '#version 300 es\nprecision highp float;\nprecision highp sampler2D;\n' + code,
      );
      gl.compileShader(stage);
      if (!gl.getShaderParameter(stage, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(stage));
      gl.attachShader(program, stage);
    }
    attach(
      gl.VERTEX_SHADER,
      `
      out vec2 vUv;
      void main(){
        vUv=vec2(gl_VertexID & 1,gl_VertexID >> 1);
        gl_Position=vec4(vUv*2.-1.,0.,1.);
      }`,
    );
    attach(
      gl.FRAGMENT_SHADER,
      `
      #define varying in
      #define texture2D texture
      out vec4 result;
      #define gl_FragColor result
      ` + source,
    );
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    const target = gl.TEXTURE_2D;
    gl.bindTexture(target, gl.createTexture());
    gl.texParameteri(target, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(target, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(target, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(target, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const uniform = (name) => gl.getUniformLocation(program, name);
    const near = 0.09,
      far = 640;
    gl.uniform2f(uniform('clipZ'), near, far);
    gl.uniform1f(uniform('projection'), 1150);
    gl.uniform1i(uniform('depthMap'), 0);
    function render(width, height, step = false) {
      const w = Math.ceil(width / 2),
        h = Math.ceil(height / 2);
      canvas.width = w;
      canvas.height = h;
      gl.viewport(0, 0, w, h);
      // Supply the old pixel size if the shader goes back to UV sampling.
      const pixel = uniform('pixel');
      if (pixel) gl.uniform2f(pixel, 1 / width, 1 / height);
      // Inverse depth is linear across a plane in perspective. Also try
      // two levels separated by 33 cm so disabling the effect fails.
      const depths = new Uint32Array(width * height);
      for (let i = 0; i < depths.length; i++) {
        const x = i % width,
          y = Math.floor(i / width);
        const inverse = step ? 1 / (x < width / 2 ? 25 : 25.33) : 0.005 + 0.000004 * x + 0.000006 * y;
        depths[i] = Math.round((0xffffffff * far * (1 - near * inverse)) / (far - near));
      }
      gl.texImage2D(
        target,
        0,
        gl.DEPTH_COMPONENT24,
        width,
        height,
        0,
        gl.DEPTH_COMPONENT,
        gl.UNSIGNED_INT,
        depths,
      );
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      const pixels = new Uint8Array(w * h * 4);
      gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
      if (gl.getError() !== gl.NO_ERROR) throw Error('Contact shadow test failed to render');
      let darkest = 255;
      for (let i = 0; i < pixels.length; i += 4) darkest = Math.min(darkest, pixels[i]);
      // Compare adjacent pixels on the high and low sides of the step.
      const middle = 4 * (Math.floor(h / 2) * w + Math.floor(w / 2));
      return { width, height, darkest, raised: pixels[middle - 4], recessed: pixels[middle] };
    }
    return {
      planes: [render(1519, 1546), render(1600, 1000), render(638, 477), render(733, 421)],
      edge: render(320, 218, true),
    };
  }, shader);
  for (const { width, height, darkest } of results.planes) {
    assert.ok(darkest >= 253, `False contact shadows on a ${width} × ${height} plane (${darkest}/255)`);
  }
  assert.ok(results.edge.raised >= 253, 'The top of a raised edge should stay lit');
  assert.ok(results.edge.recessed < 225, 'Missing contact shadow beside a raised edge');
}
