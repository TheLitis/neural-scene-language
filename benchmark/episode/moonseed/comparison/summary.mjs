import { resolve } from 'node:path';
import { writeSummary } from '../../night-lock/comparison/summary.mjs';
import { rounds } from './oracle.mjs';

if (process.argv.length !== 3) throw new Error('Usage: node summary.mjs OUTPUT_DIR');
writeSummary(resolve(process.argv[2]), { rounds, contacts: ['grasp'] });
