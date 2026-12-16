import { memo, useEffect, useRef } from 'react';
import { Mesh, Program, Renderer, Triangle, Vec2 } from 'ogl';
import type { Paper } from './doctrine';
import { fabricFragment, laceFragment, materialVertex, paperFragment } from './materialShaders';
import { frameFragment } from './frameShader';

type Props = { kind?: 'paper' | 'lace' | 'fabric' | 'frame'; paper?: Paper; grain?: boolean };

export const MaterialSurface = memo(function MaterialSurface({ kind = 'paper', paper = 'vellum', grain = true }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const redraw = useRef<(() => void) | null>(null);
  const values = useRef({ paper, grain });
  values.current = { paper, grain };

  useEffect(() => {
    const element = host.current;
    if (!element) return;
    let renderer: Renderer | undefined;
    let geometry: Triangle | undefined;
    let program: Program | undefined;
    let observer: ResizeObserver | undefined;
    let frame = 0;
    let disposed = false;
    let lost = false;
    let canvas: HTMLCanvasElement | undefined;
    const contextLost = (event: Event) => {
      event.preventDefault();
      lost = true;
      element.dataset.renderer = 'css';
    };
    const contextRestored = () => {
      // Remounting creates fresh GPU resources; the CSS surface remains usable meanwhile.
      element.dataset.renderer = 'css';
    };
    try {
      renderer = new Renderer({
        alpha: true, depth: false, stencil: false,
        // Supersample the fine threads and gold contours on standard-density screens.
        dpr: kind === 'lace' || kind === 'frame' ? 2 : Math.min(window.devicePixelRatio || 1, 1.5),
        antialias: false, premultipliedAlpha: false,
        preserveDrawingBuffer: true, powerPreference: 'low-power',
      });
      const gl = renderer.gl;
      canvas = gl.canvas;
      geometry = new Triangle(gl);
      program = new Program(gl, {
        vertex: materialVertex,
        fragment: { paper: paperFragment, lace: laceFragment, fabric: fabricFragment, frame: frameFragment }[kind],
        uniforms: { uSize: { value: new Vec2(1, 1) }, uBorder: { value: new Vec2(25, 35) }, uScale: { value: 1 }, uGrain: { value: 1 }, uPaper: { value: 0 } },
        depthTest: false, depthWrite: false, cullFace: false,
      });
      if (!gl.getProgramParameter(program.program, gl.LINK_STATUS)) throw new Error('Material shader did not compile');
      const mesh = new Mesh(gl, { geometry, program });
      const draw = () => {
        if (disposed || lost || !renderer || !program) return;
        const { width, height } = element.getBoundingClientRect();
        if (width < 1 || height < 1) return;
        renderer.setSize(Math.ceil(width), Math.ceil(height));
        program.uniforms.uSize.value.set(width, height);
        if (kind === 'lace') {
          const style = getComputedStyle(element);
          program.uniforms.uBorder.value.set(parseFloat(style.getPropertyValue('--lace-inline')) || 25, parseFloat(style.getPropertyValue('--lace-block')) || 35);
        }
        if (kind === 'frame') {
          program.uniforms.uScale.value = parseFloat(getComputedStyle(element).getPropertyValue('--frame-scale')) || 1;
        }
        program.uniforms.uGrain.value = values.current.grain ? 1 : 0;
        program.uniforms.uPaper.value = { vellum: 0, cotton: 1, parchment: 2 }[values.current.paper];
        renderer.render({ scene: mesh });
        element.dataset.renderer = 'webgl';
      };
      const schedule = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(draw); };
      redraw.current = schedule;
      canvas.addEventListener('webglcontextlost', contextLost);
      canvas.addEventListener('webglcontextrestored', contextRestored);
      element.appendChild(canvas);
      observer = new ResizeObserver(schedule);
      observer.observe(element);
      schedule();
    } catch {
      element.dataset.renderer = 'css';
    }
    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      observer?.disconnect();
      redraw.current = null;
      canvas?.removeEventListener('webglcontextlost', contextLost);
      canvas?.removeEventListener('webglcontextrestored', contextRestored);
      geometry?.remove();
      program?.remove();
      renderer?.gl.getExtension('WEBGL_lose_context')?.loseContext();
      canvas?.remove();
    };
  }, [kind]);

  useEffect(() => { redraw.current?.(); }, [paper, grain]);

  return <div ref={host} className={`material-surface material-${kind}`} data-renderer="css" aria-hidden="true" />;
});
