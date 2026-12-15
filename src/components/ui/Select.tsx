import React from 'react';
import { ChevronDown } from 'lucide-react';

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  wrapperClassName?: string;
}

function getSelectedOptionLabel(
  children: React.ReactNode,
  value: SelectProps['value'],
  defaultValue: SelectProps['defaultValue']
): React.ReactNode {
  const target = value !== undefined ? String(value) : defaultValue !== undefined ? String(defaultValue) : undefined;
  let firstLabel: React.ReactNode = '';

  const nodes = React.Children.toArray(children);
  for (const child of nodes) {
    if (!React.isValidElement<{ value?: string | number; children?: React.ReactNode }>(child)) {
      continue;
    }
    const optVal = child.props.value !== undefined ? String(child.props.value) : String(child.props.children ?? '');
    if (firstLabel === '') {
      firstLabel = child.props.children ?? optVal;
    }
    if (target !== undefined && optVal === target) {
      return child.props.children ?? optVal;
    }
  }
  return firstLabel;
}

export function Select({
  className = '',
  wrapperClassName = '',
  value,
  defaultValue,
  disabled,
  children,
  ...props
}: SelectProps) {
  const selectedLabel = getSelectedOptionLabel(children, value, defaultValue);

  return (
    <div
      className={`relative flex min-h-[40px] w-full items-center rounded-lg border border-slate-300 bg-white transition-colors hover:border-slate-400 focus-within:border-green-700 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-green-700 ${
        disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'
      } ${wrapperClassName}`}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none block w-full truncate py-2 pl-3 pr-10 text-sm font-medium text-slate-900"
      >
        {selectedLabel}
      </span>
      <ChevronDown
        aria-hidden="true"
        className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-600"
      />
      <select
        value={value}
        defaultValue={defaultValue}
        disabled={disabled}
        className={`absolute inset-0 h-full w-full cursor-pointer opacity-0 disabled:cursor-not-allowed ${className}`}
        {...props}
      >
        {children}
      </select>
    </div>
  );
}
