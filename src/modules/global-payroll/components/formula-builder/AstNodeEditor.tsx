import type { FormulaAstNode } from '@/services/hrms/globalPayroll';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

import { OPERATOR_TOOLBAR, previewAst } from '../../utils/formulaAst';

type Props = {
  node: FormulaAstNode;
  onChange: (n: FormulaAstNode) => void;
  label: string;
  disabled?: boolean;
};

export function AstNodeEditor({ node, onChange, label, disabled }: Props) {
  if (node.kind === 'literal') {
    return (
      <div className="space-y-1">
        <Label className="text-[11px] uppercase tracking-wide text-muted-foreground">{label}</Label>
        <Input
          type="number"
          className="h-8"
          disabled={disabled}
          value={node.number ?? 0}
          onChange={(e) =>
            onChange({ kind: 'literal', number: Number(e.target.value) || 0 })
          }
        />
      </div>
    );
  }

  if (node.kind === 'variable') {
    return (
      <div className="space-y-1">
        <Label className="text-[11px] uppercase tracking-wide text-muted-foreground">{label}</Label>
        <Input
          className="h-8 font-mono text-xs"
          disabled={disabled}
          value={node.name}
          onChange={(e) => onChange({ kind: 'variable', name: e.target.value })}
        />
      </div>
    );
  }

  if (node.kind === 'unary') {
    return (
      <div className="space-y-2 rounded-md border border-amber-500/30 bg-amber-500/5 p-2">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-amber-800 dark:text-amber-200">
          {label} · Unary
        </p>
        <Select
          value={node.operator}
          disabled={disabled}
          onValueChange={(operator) => onChange({ ...node, operator })}
        >
          <SelectTrigger className="h-8">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {['-', '!', 'not'].map((op) => (
              <SelectItem key={op} value={op}>
                {op}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <AstNodeEditor
          label="Operand"
          node={node.operand}
          disabled={disabled}
          onChange={(operand) => onChange({ ...node, operand })}
        />
      </div>
    );
  }

  if (node.kind === 'binary') {
    return (
      <div className="space-y-2 rounded-md border border-primary/30 bg-primary/10 p-2">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-primary">{label}</p>
        <AstNodeEditor
          label="Left"
          node={node.left}
          disabled={disabled}
          onChange={(left) => onChange({ ...node, left })}
        />
        <Select
          value={node.operator}
          disabled={disabled}
          onValueChange={(operator) => onChange({ ...node, operator })}
        >
          <SelectTrigger className="h-8">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {OPERATOR_TOOLBAR.map((op) => (
              <SelectItem key={op} value={op}>
                {op}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <AstNodeEditor
          label="Right"
          node={node.right}
          disabled={disabled}
          onChange={(right) => onChange({ ...node, right })}
        />
      </div>
    );
  }

  if (node.kind === 'function') {
    return (
      <div className="space-y-2 rounded-md border border-violet-500/30 bg-violet-500/5 p-2">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-violet-700 dark:text-violet-200">
            {label} · Function
          </p>
          <Select
            value={node.name}
            disabled={disabled}
            onValueChange={(name) => onChange({ ...node, name })}
          >
            <SelectTrigger className="h-7 w-[110px] text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {['Min', 'Max', 'Abs', 'Round'].map((fn) => (
                <SelectItem key={fn} value={fn}>
                  {fn}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        {node.arguments.map((arg, index) => (
          <AstNodeEditor
            key={index}
            label={`Arg ${index + 1}`}
            node={arg}
            disabled={disabled}
            onChange={(next) => {
              const argumentsNext = node.arguments.slice();
              argumentsNext[index] = next;
              onChange({ ...node, arguments: argumentsNext });
            }}
          />
        ))}
      </div>
    );
  }

  if (node.kind === 'conditional') {
    return (
      <div className="space-y-2 rounded-md border border-primary/30 bg-gradient-to-b from-primary/10 to-muted/40 p-2">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-primary">{label}</p>
        <AstNodeEditor
          label="IF (condition)"
          node={node.condition}
          disabled={disabled}
          onChange={(condition) => onChange({ ...node, condition })}
        />
        <AstNodeEditor
          label="THEN"
          node={node.then}
          disabled={disabled}
          onChange={(thenNode) => onChange({ ...node, then: thenNode })}
        />
        <AstNodeEditor
          label="ELSE"
          node={node.else}
          disabled={disabled}
          onChange={(elseNode) => onChange({ ...node, else: elseNode })}
        />
      </div>
    );
  }

  return (
    <div className="rounded-md border border-dashed px-2 py-2 text-xs text-muted-foreground">
      {label}: {previewAst(node)}
    </div>
  );
}
