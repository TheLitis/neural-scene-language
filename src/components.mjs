import { shapeProperties } from './shapes.mjs';

const identifier = '[A-Za-z_][A-Za-z0-9_]*';
const validIdentifier = new RegExp('^' + identifier + '$');
const componentHeader = new RegExp('^component\\s+(' + identifier + ')\\s*\\(([^()]*)\\)$');
const useStatement = new RegExp('^use\\s+(' + identifier + ')\\s+as\\s+(' + identifier + ')\\s*\\(([^()]*)\\)$');
const declarationKinds = [...shapeProperties.keys(), 'let', 'event'].join('|');
const localDeclaration = new RegExp('^(?:' + declarationKinds + ')\\s+(' + identifier + ')(?=\\s|=|$)');
const templateToken = new RegExp('"[^"]*"|@' + identifier, 'g');
const decimal = /^[+-]?(?:[0-9]+(?:\.[0-9]*)?|\.[0-9]+)$/;
const color = /^#[0-9A-Fa-f]{6}$/;

function argumentsOf(text) {
  return text.trim() ? text.split(',').map(value => value.trim()) : [];
}

function templateArgument(value, exact) {
  if (color.test(value)) return value;
  if (decimal.test(value) && (exact || Number.isFinite(Number(value)))) return value.replace(/^\+/, '');
}

function expandRow(row, component, call, argumentsByName, fail) {
  const text = row.text.replace(templateToken, token => {
    if (!token.startsWith('@')) return token;
    const name = token.slice(1);
    if (!argumentsByName.has(name)) {
      fail(call.line, `Unknown parameter @${name} in component ${component.name} at line ${row.line}`, 'E_COMPONENT');
    }
    return argumentsByName.get(name);
  });
  return { text, line: call.line, namespace: { alias: call.alias, locals: component.locals } };
}

function qualify(name, namespace) {
  const id = name.split('.', 1)[0];
  return namespace.locals.has(id) ? namespace.alias + '_' + name : name;
}

function qualifyExpression(node, namespace) {
  switch (node.kind) {
    case 'ref':
      node.name = qualify(node.name, namespace);
      break;
    case 'unary':
    case 'call':
      qualifyExpression(node.arg, namespace);
      break;
    case 'binary':
    case 'extremum':
      qualifyExpression(node.left, namespace);
      qualifyExpression(node.right, namespace);
      break;
    case 'crossing':
      node.target = qualify(node.target, namespace);
      qualifyExpression(node.threshold, namespace);
      break;
    case 'reveal':
      for (const field of ['shutter', 'viewer', 'target']) node[field] = qualify(node[field], namespace);
      break;
  }
}

// Scope the freshly parsed statement so keywords, function names, property
// names, and quoted geometry keep their meanings in the original grammar.
export function qualifyComponentStatement(statement, { namespace }) {
  if (!namespace) return statement;
  if (statement.id) statement.id = qualify(statement.id, namespace);
  if (statement.target) statement.target = qualify(statement.target, namespace);
  if (statement.a) statement.a = qualify(statement.a, namespace);
  if (statement.b) statement.b = qualify(statement.b, namespace);
  for (const field of ['expr', 'time', 'start', 'end', 'minimum']) {
    if (statement[field]) qualifyExpression(statement[field], namespace);
  }
  for (const key of statement.keys ?? []) {
    qualifyExpression(key.time, namespace);
    qualifyExpression(key.value, namespace);
  }
  return statement;
}

// Components expand into ordinary NSL statements. The compiler still owns
// dependency analysis, validation, name collisions, and instance property edits.
export function expandComponents(rows, fail, validateName, exact = false) {
  const templates = new Map();
  const executable = [];
  let template;
  for (const row of rows) {
    const command = /^\S+/.exec(row.text)[0];
    if (command === 'component') {
      if (template) fail(row.line, 'Nested component definitions are unsupported', 'E_COMPONENT');
      const header = componentHeader.exec(row.text);
      if (!header) fail(row.line, 'Expected component name(parameter, ...)', 'E_COMPONENT');
      const [, name, rawParameters] = header;
      validateName?.(name, row.line);
      if (templates.has(name)) fail(row.line, 'Duplicate component ' + name, 'E_COMPONENT');
      const parameters = argumentsOf(rawParameters);
      for (const parameter of parameters) {
        if (!validIdentifier.test(parameter)) {
          fail(row.line, 'Invalid component parameter: ' + parameter, 'E_COMPONENT');
        }
      }
      if (new Set(parameters).size !== parameters.length) {
        fail(row.line, 'Duplicate parameter in component ' + name, 'E_COMPONENT');
      }
      template = { name, line: row.line, parameters, body: [], locals: new Set() };
      templates.set(name, template);
    } else if (command === 'end') {
      if (!template || row.text !== 'end') fail(row.line, 'Unexpected component end', 'E_COMPONENT');
      template = undefined;
    } else if (template) {
      if (command === 'use') fail(row.line, 'Nested component use is unsupported', 'E_COMPONENT');
      const id = localDeclaration.exec(row.text)?.[1];
      if (id) {
        validateName?.(id, row.line);
        template.locals.add(id);
      }
      template.body.push(row);
    } else {
      executable.push(row);
    }
  }
  if (template) fail(template.line, 'Missing end for component ' + template.name, 'E_COMPONENT');

  const aliases = new Set();
  return executable.flatMap(row => {
    if (!/^use(?:\s|$)/.test(row.text)) return [row];
    const matched = useStatement.exec(row.text);
    if (!matched) fail(row.line, 'Expected use component as instance(value, ...)', 'E_COMPONENT');
    const [, name, alias, rawArguments] = matched;
    validateName?.(alias, row.line);
    if (aliases.has(alias)) fail(row.line, 'Duplicate component instance ' + alias, 'E_COMPONENT');
    const component = templates.get(name);
    if (!component) fail(row.line, 'Unknown component ' + name, 'E_COMPONENT');
    const values = argumentsOf(rawArguments);
    if (values.length !== component.parameters.length) {
      fail(row.line, `${name} expects ${component.parameters.length} arguments, received ${values.length}`, 'E_COMPONENT');
    }
    const argumentsByName = new Map();
    component.parameters.forEach((parameter, index) => {
      const value = templateArgument(values[index], exact);
      if (value === undefined) {
        fail(row.line, `@${parameter} in ${name} requires a decimal or #RRGGBB literal`, 'E_COMPONENT');
      }
      argumentsByName.set(parameter, value);
    });
    aliases.add(alias);
    const call = { alias, line: row.line };
    return component.body.map(part => expandRow(part, component, call, argumentsByName, fail));
  });
}
