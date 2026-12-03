import fs from 'node:fs';
import path from 'node:path';
import { toDarkTileSvg } from './dark-tiles.ts';

interface DarkTileOutput {
  fileName: string;
  content: string;
}

function buildDarkTiles(rootDir: string): DarkTileOutput[] {
  const srcDir = path.resolve(rootDir, 'src/ui/tile/assets');
  if (!fs.existsSync(srcDir)) {
    throw new Error(`入力ディレクトリが見つかりません: ${srcDir}`);
  }

  const svgFiles = fs
    .readdirSync(srcDir)
    .filter(name => name.endsWith('.svg'))
    .sort();

  return svgFiles.map(fileName => {
    const srcPath = path.resolve(srcDir, fileName);
    const svg = fs.readFileSync(srcPath, 'utf-8');
    return {
      fileName: `dark-${fileName}`,
      content: toDarkTileSvg(svg, fileName)
    };
  });
}

function run(): void {
  const isCheck = process.argv.includes('--check');
  const rootDir = process.cwd();
  const outDir = path.resolve(rootDir, 'src/ui/tile/assets-dark');
  const outputs = buildDarkTiles(rootDir);

  if (isCheck) {
    if (!fs.existsSync(outDir)) {
      console.error(`出力ディレクトリが存在しません: ${outDir}`);
      process.exit(1);
    }

    const existingFiles = new Set(
      fs.readdirSync(outDir).filter(name => name.endsWith('.svg'))
    );
    const expectedFiles = new Set(outputs.map(o => o.fileName));
    let hasMismatch = false;

    for (const existing of existingFiles) {
      if (!expectedFiles.has(existing)) {
        console.error(`不要なダーク牌 SVG が存在します: ${existing}`);
        hasMismatch = true;
      }
    }

    for (const item of outputs) {
      const targetPath = path.resolve(outDir, item.fileName);
      if (!fs.existsSync(targetPath)) {
        console.error(`ダーク牌 SVG が不足しています: ${item.fileName}`);
        hasMismatch = true;
        continue;
      }
      const existing = fs.readFileSync(targetPath, 'utf-8');
      if (existing !== item.content) {
        console.error(`ダーク牌 SVG に差分があります: ${item.fileName}`);
        hasMismatch = true;
      }
    }

    if (hasMismatch) {
      process.exit(1);
    }
    console.log(`Dark tile SVGs are up to date (${outputs.length} files).`);
    process.exit(0);
  }

  fs.mkdirSync(outDir, { recursive: true });
  const expectedFiles = new Set(outputs.map(o => o.fileName));
  for (const existing of fs.readdirSync(outDir)) {
    if (existing.endsWith('.svg') && !expectedFiles.has(existing)) {
      fs.unlinkSync(path.resolve(outDir, existing));
    }
  }

  for (const item of outputs) {
    const targetPath = path.resolve(outDir, item.fileName);
    fs.writeFileSync(targetPath, item.content, 'utf-8');
  }
  console.log(
    `Generated ${outputs.length} dark tile SVGs to src/ui/tile/assets-dark.`
  );
}

run();
