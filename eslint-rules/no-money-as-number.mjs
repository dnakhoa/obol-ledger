import ts from 'typescript';

/**
 * Money must not become a JavaScript number.
 *
 * Amounts are `bigint` in the application and decimal strings in rows and JSON.
 * A number holds neither exactly: past 2^53 it drops digits without an error,
 * and arithmetic on it loses cents.
 *
 * The rule asks the type checker rather than matching source text. `Number(x)`
 * looks the same for a row count and a balance, and arithmetic on `MinorUnits`
 * gives a plain `bigint`, so every `bigint` is treated as money. A string has
 * only its name to go by.
 */

const CONVERTERS = new Set(['Number', 'parseFloat', 'parseInt']);
const MONEY_NAME = /minor|amount|balance/i;

function hasFlag(type, flag) {
  if (type.isUnionOrIntersection()) return type.types.some((part) => hasFlag(part, flag));
  return (type.flags & flag) !== 0;
}

/** `Number`, `parseFloat`, and the same functions reached as `Number.parseFloat`. */
function converts(callee) {
  if (callee.type === 'Identifier') return CONVERTERS.has(callee.name);
  return (
    callee.type === 'MemberExpression' &&
    callee.object.type === 'Identifier' &&
    callee.object.name === 'Number' &&
    callee.property.type === 'Identifier' &&
    CONVERTERS.has(callee.property.name)
  );
}

/** The last name in an expression: `minorUnits` for `row?.total.minorUnits ?? '0'`. */
function nameOf(node) {
  switch (node.type) {
    case 'Identifier':
      return node.name;
    case 'MemberExpression':
      return node.property.type === 'Literal' ? String(node.property.value) : nameOf(node.property);
    case 'LogicalExpression':
      return nameOf(node.left);
    case 'ChainExpression':
    case 'TSNonNullExpression':
    case 'TSAsExpression':
      return nameOf(node.expression);
    default:
      return '';
  }
}

const noMoneyAsNumber = {
  meta: {
    type: 'problem',
    schema: [],
    messages: {
      bigint:
        'This bigint may be money. Keep it as bigint, or use exactNumber() for a ratio or remainder.',
      string:
        '`{{name}}` looks like money. Parse it with BigInt() or parseDecimal(), not a number.',
    },
  },
  create(context) {
    const services = context.sourceCode.parserServices;

    function check(node, value) {
      const type = services.getTypeAtLocation(value);
      if (hasFlag(type, ts.TypeFlags.BigIntLike)) {
        context.report({ node, messageId: 'bigint' });
        return;
      }
      const name = nameOf(value);
      if (hasFlag(type, ts.TypeFlags.StringLike) && MONEY_NAME.test(name)) {
        context.report({ node, messageId: 'string', data: { name } });
      }
    }

    function checkCall(node) {
      const [value] = node.arguments;
      if (value && converts(node.callee)) check(node, value);
    }

    return {
      CallExpression: checkCall,
      NewExpression: checkCall,
      "UnaryExpression[operator='+']": (node) => check(node, node.argument),
    };
  },
};

export default noMoneyAsNumber;
