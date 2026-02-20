'use client';

import CodeMirror from '@uiw/react-codemirror';
import { javascript } from '@codemirror/lang-javascript';
import { python } from '@codemirror/lang-python';
import { oneDark } from '@codemirror/theme-one-dark';

interface CodeEditorProps {
  value: string;
  onChange?: (value: string) => void;
  language: string;
  readOnly?: boolean;
  height?: string;
}

export function CodeEditor({ value, onChange, language, readOnly = false, height = '300px' }: CodeEditorProps) {
  const extensions = language === 'python' ? [python()] : [javascript({ typescript: true })];

  return (
    <CodeMirror
      value={value}
      onChange={onChange}
      extensions={extensions}
      theme={oneDark}
      readOnly={readOnly}
      height={height}
      className="rounded-lg overflow-hidden border border-slate-700/50 text-sm"
    />
  );
}
