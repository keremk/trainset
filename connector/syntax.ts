import { parse } from 'acorn';

// Catch typing mistakes before the file reaches the owner's browser. The real check runs there.
export function checkSyntax(code: string) {
  let program;
  try {
    program = parse(code, { ecmaVersion: 2023, sourceType: 'module', locations: true });
  } catch (error) {
    return 'It has a syntax error: ' + (error as Error).message;
  }
  let hasDefault = false;
  for (const node of program.body) {
    if (node.type === 'ExportDefaultDeclaration') hasDefault = true;
    if ('source' in node && node.source) {
      const from = String(node.source.value);
      if (!/^\.{1,2}\/([a-z\d-]+\/)?[a-z][a-z\d-]*\.js$/.test(from))
        return `Line ${node.loc!.start.line} imports "${from}". Files can only import each other, such as ../shared/roofs.js. The kit is passed to your function.`;
    }
  }
  return hasDefault || /^\s*export\s/m.test(code) ? '' : 'It exports nothing. See the guide topic "scenery".';
}
