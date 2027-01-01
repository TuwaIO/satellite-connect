import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

// Every package of the repository, not only this one
const packagesDir = resolve(import.meta.dirname, '../..');

type Manifest = { dependencies?: object; peerDependencies?: object };

/** The packages that the published sources of a package import, types included. */
const importedBy = (name: string) => {
  const sources = readdirSync(join(packagesDir, name, 'src'), { recursive: true, encoding: 'utf8' }).filter(
    (file) => /\.tsx?$/.test(file) && !/\.test(-d)?\.tsx?$/.test(file) && !file.startsWith('testing'),
  );
  const specifiers = sources.flatMap((file) => {
    // Without the comments, whose examples import what an app has
    const code = readFileSync(join(packagesDir, name, 'src', file), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    return [...code.matchAll(/(?:\bfrom\s+|\bimport\s*\(?\s*)'([^'.][^']*)'/g)].map(([, specifier]) => specifier);
  });
  return new Set(specifiers.map((specifier) => /^(@[^/]+\/)?[^/]+/.exec(specifier)![0]));
};

// pnpm and npm find an undeclared package when another one brings it, and Yarn Plug'n'Play refuses to load it
describe('the packages a package imports', () => {
  it.each(readdirSync(packagesDir))('are declared by %s', (name) => {
    const { dependencies, peerDependencies } = JSON.parse(
      readFileSync(join(packagesDir, name, 'package.json'), 'utf8'),
    ) as Manifest;
    const imported = importedBy(name);
    const declared = new Set(Object.keys({ ...dependencies, ...peerDependencies }));

    expect(imported.size).toBeGreaterThan(1);
    expect([...imported].filter((specifier) => !declared.has(specifier))).toEqual([]);
    expect([...declared].filter((specifier) => !imported.has(specifier))).toEqual([]);
  });
});
