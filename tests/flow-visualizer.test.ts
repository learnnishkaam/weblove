import { describe, expect, it } from 'vitest';
import {
  clamp,
  computeFitTransform,
  computePinchTransform,
  computeZoomTransform,
  easeInOutCubic
} from '../src/features/flow-visualizer/canvas/camera.svelte';
import {
  computeBezierEdge,
  computeDiagramBounds,
  findPrimaryStepForNode,
  resolveNodesForStep
} from '../src/features/flow-visualizer/geometry';
import { getAllDiagrams, getDiagram } from '../src/features/flow-visualizer/diagrams';
import { curlToFlowDiagram, executeCurl } from '../src/features/curl-sandbox';
import { getLevels, getTrack } from '../src/lib/curriculum';

describe('Interactive Flow Visualizer Engine & Diagram Registry', () => {
  it('computes accurate pan, zoom, pinch, and fit camera transforms', () => {
    expect(clamp(5, 0, 3)).toBe(3);
    expect(clamp(-2, 0, 3)).toBe(0);
    expect(easeInOutCubic(0)).toBe(0);
    expect(easeInOutCubic(0.5)).toBe(0.5);
    expect(easeInOutCubic(1)).toBe(1);

    const fit = computeFitTransform(
      { minX: 0, minY: 0, maxX: 800, maxY: 400 },
      800,
      400,
      { padX: 40, padTop: 40, padBottom: 40, maxScale: 1.2 }
    );

    expect(fit.s).toBeGreaterThan(0.5);
    expect(fit.s).toBeLessThanOrEqual(1.2);

    const zoomed = computeZoomTransform({ tx: 10, ty: 20, s: 1 }, 1.5, 200, 100, 0.3, 2.4);
    expect(zoomed.s).toBeCloseTo(1.5, 5);
    // Point at (200, 100) stays stationary under cursor zoom
    const worldXBefore = (200 - 10) / 1;
    const worldXAfter = (200 - zoomed.tx) / zoomed.s;
    expect(worldXAfter).toBeCloseTo(worldXBefore, 5);

    const pinched = computePinchTransform(
      { tx: 0, ty: 0, s: 1 },
      { x: 100, y: 100 },
      { x: 120, y: 110 },
      100,
      150
    );

    expect(pinched.s).toBeCloseTo(1.5, 5);
    expect(pinched.tx).toBeCloseTo(120 - 100 * 1.5, 5);
  });

  it('validates every registered flow diagram topology, step references, and Bezier edge geometry', () => {
    const diagrams = getAllDiagrams();
    expect(diagrams.length).toBeGreaterThanOrEqual(29);

    for (const diagram of diagrams) {
      expect(getDiagram(diagram.id)).toBe(diagram);
      expect(diagram.nodes.length).toBeGreaterThanOrEqual(3);
      expect(diagram.steps.length).toBeGreaterThanOrEqual(4);

      const nodeIds = new Set(diagram.nodes.map((n) => n.id));
      expect(nodeIds.size).toBe(diagram.nodes.length);

      for (const step of diagram.steps) {
        expect(step.title.trim().length).toBeGreaterThan(3);
        expect(step.explanation.trim().length).toBeGreaterThan(15);
        expect(step.activeNodeIds.length).toBeGreaterThan(0);

        for (const activeId of step.activeNodeIds) {
          expect(nodeIds.has(activeId), `Unknown activeNodeId '${activeId}' in ${diagram.id}/${step.id}`).toBe(true);
        }

        for (const overrideId of Object.keys(step.nodeOverrides ?? {})) {
          expect(nodeIds.has(overrideId), `Unknown nodeOverride '${overrideId}' in ${diagram.id}/${step.id}`).toBe(true);
        }

        const resolved = resolveNodesForStep(diagram, step);
        const byId = new Map(resolved.map((n) => [n.id, n]));
        const bounds = computeDiagramBounds(resolved, step.callouts);
        expect(bounds.maxX).toBeGreaterThan(bounds.minX);
        expect(bounds.maxY).toBeGreaterThan(bounds.minY);

        const activeSet = new Set(step.activeNodeIds);

        for (const edge of step.edges) {
          const fromNode = byId.get(edge.from);
          const toNode = byId.get(edge.to);
          expect(fromNode, `Missing edge.from '${edge.from}' in ${diagram.id}/${step.id}`).toBeDefined();
          expect(toNode, `Missing edge.to '${edge.to}' in ${diagram.id}/${step.id}`).toBeDefined();

          if (edge.active !== false) {
            expect(
              activeSet.has(edge.from),
              `Active edge '${edge.id}' starts at dimmed node '${edge.from}' in ${diagram.id}/${step.id}`
            ).toBe(true);
            expect(
              activeSet.has(edge.to),
              `Active edge '${edge.id}' ends at dimmed node '${edge.to}' in ${diagram.id}/${step.id}`
            ).toBe(true);
          }

          const bez = computeBezierEdge(edge, fromNode!, toNode!);
          expect(bez.d).toMatch(/^M .+ C .+/);
          expect(bez.arrowPoints.split(' ').length).toBe(3);
        }

        for (const co of step.callouts ?? []) {
          expect(nodeIds.has(co.anchorNodeId), `Unknown callout anchor '${co.anchorNodeId}' in ${diagram.id}/${step.id}`).toBe(
            true
          );
        }
      }

      const firstNodeId = diagram.nodes[0].id;
      const primaryStep = findPrimaryStepForNode(diagram, firstNodeId);
      expect(primaryStep).toBeGreaterThanOrEqual(0);
      expect(primaryStep).toBeLessThan(diagram.steps.length);
    }
  });

  it('ensures every lesson diagramId across the entire curriculum resolves to a registered diagram', async () => {
    const levels = getLevels();
    let diagramLinkedLessons = 0;

    for (const level of levels) {
      for (const trackMeta of level.tracks) {
        const track = await getTrack(trackMeta.id);
        expect(track).toBeDefined();

        for (const lesson of track!.lessons) {
          if (lesson.diagramId) {
            diagramLinkedLessons++;
            expect(
              getDiagram(lesson.diagramId),
              `Lesson ${trackMeta.id}/${lesson.id} references unknown diagramId '${lesson.diagramId}'`
            ).toBeDefined();
          }
        }
      }
    }

    expect(diagramLinkedLessons).toBeGreaterThanOrEqual(18);
  });

  it('enforces writing hygiene, official domains, and accurate protocol labels in static and dynamic curl flows', () => {
    for (const diagram of getAllDiagrams()) {
      const serialized = JSON.stringify(diagram);

      expect(serialized, `Em/en dash found in flow diagram '${diagram.id}'`).not.toMatch(/[—–]/);
      expect(serialized, `Non-official domain found in flow diagram '${diagram.id}'`).not.toMatch(
        /site\.dev|app\.example|weblove\.dev/i
      );
    }

    const httpFlow = curlToFlowDiagram(executeCurl('curl http://localhost/health'));
    const wireStep = httpFlow.steps.find((s) => s.id === 'wire');

    expect(wireStep?.snippet).toContain('HTTP/1.1');
    expect(wireStep?.edges.some((e) => e.packet === 'Plaintext HTTP/1.1')).toBe(true);
    expect(wireStep?.edges.some((e) => e.packet === 'Encrypted HTTP/2')).toBe(false);

    const badUrlFlow = curlToFlowDiagram(executeCurl('curl not-a-valid-url://'));
    const returnStep = badUrlFlow.steps.find((s) => s.id === 'cli-return');

    expect(returnStep?.explanation).not.toContain('exit code 22');
  });
});
