import { describe, expect, it } from 'vitest';
import { ShapeError } from './json-shape.ts';
import { exportEdges } from './tree-edges.ts';

describe('exportEdges', () => {
	it('gives an edge per node of the out of each node, the keys that are numbers first, with the connection that curves it', () => {
		const curve = { to: '3', orbit: 2, orbitX: -5.5, orbitY: 7 };
		expect(
			exportEdges({
				root: { out: ['2'] },
				2: { out: ['4', '3'], connections: [curve] },
				3: { out: [] },
				4: { out: [] }
			})
		).toEqual([
			{ fromKey: '2', toKey: '4', place: 'tree.nodes.2.out[0]', connection: undefined },
			{
				fromKey: '2',
				toKey: '3',
				place: 'tree.nodes.2.out[1]',
				connection: { entry: curve, place: 'tree.nodes.2.connections[0]' }
			},
			{ fromKey: 'root', toKey: '2', place: 'tree.nodes.root.out[0]', connection: undefined }
		]);
	});

	it('takes an in that names the nodes whose out names its node', () => {
		expect(
			exportEdges({ 2: { out: ['3'] }, 3: { out: [], in: [2] }, 4: { out: [], in: [] } })
		).toEqual([{ fromKey: '2', toKey: '3', place: 'tree.nodes.2.out[0]', connection: undefined }]);
	});

	it('reads the key of a node written as a number', () => {
		expect(
			exportEdges({ 2: { out: [3], connections: [{ to: 3, orbit: 0 }] }, 3: { out: [] } })
		).toEqual([
			{
				fromKey: '2',
				toKey: '3',
				place: 'tree.nodes.2.out[0]',
				connection: { entry: { to: 3, orbit: 0 }, place: 'tree.nodes.2.connections[0]' }
			}
		]);
	});

	it.each([
		[
			'a node without its out',
			{ 2: { connections: [] } },
			new ShapeError('tree.nodes.2.out', 'an array')
		],
		[
			'a connection to a node out of its out',
			{ 2: { out: ['3'], connections: [{ to: '4' }] } },
			new ShapeError('tree.nodes.2.connections[0].to', 'a node of the out of its node, not 4')
		],
		[
			'a second connection to the same node',
			{
				2: {
					out: ['3'],
					connections: [
						{ to: '3', orbit: 1 },
						{ to: 3, orbit: 2 }
					]
				}
			},
			new ShapeError('tree.nodes.2.connections[1].to', 'the only connection of its node to 3')
		],
		[
			'an in that names a node whose out names not its node',
			{ 2: { out: [] }, 3: { out: [], in: ['2'] } },
			new ShapeError('tree.nodes.3.in[0]', 'the key of a node whose out names 3, not 2')
		],
		[
			'a connection without the node it links to',
			{ 2: { out: ['3'], connections: [{ orbit: 1 }] } },
			new ShapeError('tree.nodes.2.connections[0].to', 'a string')
		]
	])('stops at %s', (_case, nodes, error) => {
		expect(() => exportEdges(nodes)).toThrow(error);
	});
});
