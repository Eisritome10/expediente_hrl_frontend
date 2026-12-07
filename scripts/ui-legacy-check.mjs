import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import ts from 'typescript'

const forbidden = [
  '@/components/ui', 'lucide-react', 'sonner', 'radix-ui', 'cmdk',
  'react-day-picker', 'clsx', 'tailwind-merge', 'class-variance-authority',
]
const unknown = '\u0000'
const isNamedCall = (node, name) => ts.isCallExpression(node)
  && (ts.isIdentifier(node.expression) ? node.expression.text === name
    : ts.isPropertyAccessExpression(node.expression) && node.expression.name.text === name)

function unwrap(node) {
  while (ts.isParenthesizedExpression(node) || ts.isAsExpression(node)
    || ts.isTypeAssertionExpression(node) || ts.isSatisfiesExpression(node)
    || ts.isNonNullExpression(node)) node = node.expression
  return node
}

export function checkSource(file, source) {
  const ast = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true,
    file.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS)
  const findings = []
  const reported = new Set()
  const report = (node, reason, offset = 0) => {
    const position = node.getStart(ast) + offset
    const key = `${position}:${reason}`
    if (reported.has(key)) return
    reported.add(key)
    const line = ast.getLineAndCharacterOfPosition(position).line + 1
    findings.push({ file, line, reason, position })
  }
  const checkImport = (node) => {
    if (!node) return
    for (const pieces of alternatives(node)) {
      const specifier = pieces.map((piece) => piece.text).join('')
      if (forbidden.some((name) => specifier === name || specifier.startsWith(`${name}/`))) {
        report(node, `import heredado: ${specifier.replaceAll(unknown, '${…}')}`)
      }
    }
  }
  const checkTokens = (text, node, offset = 0) => {
    for (const match of text.matchAll(/\S+/g)) {
      const token = match[0]
      if (token === unknown || /^(ex-|hrl-)/.test(token)) continue
      const literal = token.replaceAll(unknown, '')
      if (literal) {
        const raw = node.getText(ast)
        const contentStart = typeof node.text === 'string' ? raw.indexOf(node.text) : -1
        // Escaped strings may not contain their decoded text verbatim. Locate
        // the token itself then; escape sequences never invent source lines.
        const start = contentStart >= 0 ? contentStart + offset + match.index : Math.max(0, raw.indexOf(literal))
        report(node, `clase sin prefijo ex-/hrl-: ${literal}`, start)
      }
    }
  }

  // Only follow returned values, never conditions or comparison operands.
  // Retain the source of each piece so templates report the relevant line.
  const alternatives = (raw) => {
    const node = unwrap(raw)
    if (ts.isStringLiteralLike(node)) return [[{ text: node.text, node }]]
    if (ts.isConditionalExpression(node)) return [...alternatives(node.whenTrue), ...alternatives(node.whenFalse)]
    if (ts.isBinaryExpression(node)) {
      const op = node.operatorToken.kind
      if (op === ts.SyntaxKind.AmpersandAmpersandToken) return [[], ...alternatives(node.right)]
      if (op === ts.SyntaxKind.BarBarToken || op === ts.SyntaxKind.QuestionQuestionToken) {
        return [...alternatives(node.left), ...alternatives(node.right)]
      }
      if (op === ts.SyntaxKind.PlusToken) return combine(alternatives(node.left), alternatives(node.right))
    }
    if (ts.isTemplateExpression(node)) {
      let parts = [[{ text: node.head.text, node: node.head }]]
      for (const span of node.templateSpans) {
        parts = combine(parts, alternatives(span.expression))
          .map((pieces) => [...pieces, { text: span.literal.text, node: span.literal }])
      }
      return parts
    }
    return [[{ text: unknown, node }]]
  }
  const combine = (left, right) => left.flatMap((a) => right.map((b) => [...a, ...b]))
  const checkPieces = (pieces) => {
    let offset = 0
    const spans = pieces.map((piece) => {
      const result = { ...piece, start: offset }
      offset += piece.text.length
      return result
    })
    const text = pieces.map((piece) => piece.text).join('')
    for (const match of text.matchAll(/\S+/g)) {
      const origin = spans.find((span) => span.start + span.text.length > match.index)
      checkTokens(match[0], origin.node, match.index - origin.start)
    }
  }
  const classes = (raw) => {
    if (!raw) return
    const node = unwrap(raw)
    if (ts.isArrayLiteralExpression(node)) {
      node.elements.forEach((element) => classes(ts.isSpreadElement(element) ? element.expression : element))
    } else if (ts.isObjectLiteralExpression(node)) {
      for (const property of node.properties) {
        if (ts.isSpreadAssignment(property)) classes(property.expression)
        else if (property.name) {
          if (ts.isComputedPropertyName(property.name)) classes(property.name.expression)
          else if (ts.isIdentifier(property.name) || ts.isStringLiteralLike(property.name)
            || ts.isNumericLiteral(property.name)) checkTokens(property.name.text, property.name)
        }
      }
    } else if (isNamedCall(node, 'cx') || isNamedCall(node, 'cn')) node.arguments.forEach(classes)
    else if (ts.isConditionalExpression(node)) {
      classes(node.whenTrue)
      classes(node.whenFalse)
    } else if (ts.isBinaryExpression(node) && node.operatorToken.kind === ts.SyntaxKind.AmpersandAmpersandToken) {
      classes(node.right)
    } else if (ts.isBinaryExpression(node) && (node.operatorToken.kind === ts.SyntaxKind.BarBarToken
      || node.operatorToken.kind === ts.SyntaxKind.QuestionQuestionToken)) {
      classes(node.left)
      classes(node.right)
    } else alternatives(node).forEach(checkPieces)
  }
  const visit = (node) => {
    if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) checkImport(node.moduleSpecifier)
    else if (ts.isImportEqualsDeclaration(node) && ts.isExternalModuleReference(node.moduleReference)) {
      checkImport(node.moduleReference.expression)
    } else if (ts.isImportTypeNode(node) && ts.isLiteralTypeNode(node.argument)) checkImport(node.argument.literal)
    else if (ts.isCallExpression(node)) {
      if (node.expression.kind === ts.SyntaxKind.ImportKeyword || isNamedCall(node, 'require')) checkImport(node.arguments[0])
      if (isNamedCall(node, 'cn')) report(node, 'llamada heredada: cn()')
      if (isNamedCall(node, 'cx')) node.arguments.forEach(classes)
    }
    if (ts.isJsxAttribute(node) && node.name.getText(ast) === 'className') {
      if (node.initializer && ts.isJsxExpression(node.initializer)) classes(node.initializer.expression)
      else classes(node.initializer)
    } else if (ts.isPropertyAssignment(node)
      && (ts.isIdentifier(node.name) || ts.isStringLiteralLike(node.name)) && node.name.text === 'className') {
      classes(node.initializer)
    }
    ts.forEachChild(node, visit)
  }
  visit(ast)
  return findings.sort((a, b) => a.position - b.position)
}

function sourceFiles(directory) {
  return fs.readdirSync(directory, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))
    .flatMap((entry) => {
      const file = path.join(directory, entry.name)
      return entry.isDirectory() ? sourceFiles(file) : /\.tsx?$/.test(file) ? [file] : []
    })
}

function main(args) {
  if (!args.length) {
    console.error('Uso: node scripts/ui-legacy-check.mjs <archivos...> | --all')
    return 2
  }
  let files
  try {
    files = [...new Set(args.flatMap((arg) => arg === '--all' ? sourceFiles('src') : [arg]))]
    // Validate all paths first; an input error always takes precedence.
    for (const file of files) {
      if (!fs.statSync(file).isFile()) throw new Error(`No es un archivo: ${file}`)
    }
  } catch (error) {
    console.error(`Error: ${error.message}`)
    return 2
  }
  let found = false
  for (const file of files.filter((file) => /\.tsx?$/.test(file))) {
    try {
      for (const { line, reason } of checkSource(file, fs.readFileSync(file, 'utf8'))) {
        console.log(`${file}:${line}: ${reason}`)
        found = true
      }
    } catch (error) {
      console.error(`Error: ${file}: ${error.message}`)
      return 2
    }
  }
  return found ? 1 : 0
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  process.exitCode = main(process.argv.slice(2))
}
