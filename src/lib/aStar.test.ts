import { describe, it, expect } from 'vitest';
import { aStar } from './aStarAlgorithm';
import { RoadGraph } from './types';

describe('aStar algorithm', () => {
  it('finds shortest path on a small graph', () => {
    // For testing we keep lat/lon neutral so the heuristic does not
    // bias path selection (all coords identical -> heuristic=0)
    const graph: RoadGraph = {
      nodes: {
        A: { id: 'A', lat: 0, lon: 0 },
        B: { id: 'B', lat: 0, lon: 0 },
        C: { id: 'C', lat: 0, lon: 0 },
      },
      edges: {
        A: [{ target: 'B', distance: 1 }, { target: 'C', distance: 3 }],
        B: [{ target: 'A', distance: 1 }, { target: 'C', distance: 1 }],
        C: [{ target: 'A', distance: 3 }, { target: 'B', distance: 1 }],
      },
    };

    const result = aStar('A', 'C', graph);
    expect(result).not.toBeNull();
    expect(result?.path).toEqual(['A', 'B', 'C']);
    expect(result?.distance).toBeCloseTo(2);
  });

  it('returns null when no path exists', () => {
    const graph: RoadGraph = {
      nodes: {
        A: { id: 'A', lat: 0, lon: 0 },
        B: { id: 'B', lat: 0, lon: 1 },
        C: { id: 'C', lat: 1, lon: 1 },
      },
      edges: {
        A: [{ target: 'B', distance: 1 }],
        B: [{ target: 'A', distance: 1 }],
        C: [],
      },
    };

    const result = aStar('A', 'C', graph);
    expect(result).toBeNull();
  });
});
