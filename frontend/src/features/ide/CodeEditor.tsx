import React, { useRef, useState, useEffect } from 'react';
import Editor, { OnMount } from '@monaco-editor/react';
import { useWorkspace } from '../../context/WorkspaceContext';
import { Code2, FileCode, Terminal } from 'lucide-react';

export const CodeEditor: React.FC = () => {
  const {
    theme,
    activeFile,
    updateFileContent,
    saveFile,
    setSelectedCode,
    isTerminalOpen,
    setIsTerminalOpen,
    setEditorInstance,
    isWordWrap,
    breakpoints,
    toggleBreakpoint,
  } = useWorkspace();
  const editorRef = useRef<any>(null);
  const monacoRef = useRef<any>(null);
  const decorationsRef = useRef<string[]>([]);
  const [cursorPos, setCursorPos] = useState<{ line: number; column: number }>({ line: 1, column: 1 });

  const handleEditorDidMount: OnMount = (editor, monaco) => {
    editorRef.current = editor;
    monacoRef.current = monaco;
    setEditorInstance(editor);

    monaco.editor.defineTheme('faultnova-navy', {
      base: 'vs-dark',
      inherit: true,
      rules: [
        { token: 'comment', foreground: '6C84A3', fontStyle: 'italic' },
        { token: 'keyword', foreground: '5BC0DE' },
        { token: 'string', foreground: 'F4D6B0' },
        { token: 'number', foreground: 'D97706' },
        { token: 'type', foreground: '5BC0DE' },
      ],
      colors: {
        'editor.background': '#0B132B',
        'editor.foreground': '#E2E8F0',
        'editor.lineHighlightBackground': '#1C2541',
        'editorLineNumber.foreground': '#3A506B',
        'editorLineNumber.activeForeground': '#5BC0DE',
        'editor.selectionBackground': '#3A506B99',
        'editorCursor.foreground': '#D97706',
        'editorGutter.background': '#0B132B',
      },
    });
    monaco.editor.defineTheme('faultnova-light', {
      base: 'vs',
      inherit: true,
      rules: [
        { token: 'comment', foreground: '64748B', fontStyle: 'italic' },
        { token: 'keyword', foreground: '0284C7' },
        { token: 'string', foreground: 'B45309' },
        { token: 'number', foreground: 'D97706' },
        { token: 'type', foreground: '1C2541' },
      ],
      colors: {
        'editor.background': '#FFFFFF',
        'editor.foreground': '#0B132B',
        'editor.lineHighlightBackground': '#F1F5F9',
        'editorLineNumber.foreground': '#94A3B8',
        'editorLineNumber.activeForeground': '#0284C7',
        'editor.selectionBackground': '#BAE6FD99',
        'editorCursor.foreground': '#D97706',
        'editorGutter.background': '#F8FAFC',
      },
    });
    monaco.editor.setTheme(theme === 'dark' ? 'faultnova-navy' : 'faultnova-light');

    // Track cursor and selection changes
    editor.onDidChangeCursorPosition((e) => {
      setCursorPos({ line: e.position.lineNumber, column: e.position.column });
    });

    editor.onDidChangeCursorSelection(() => {
      const selection = editor.getSelection();
      if (!selection || selection.isEmpty()) {
        setSelectedCode(null);
        return;
      }
      const model = editor.getModel();
      if (model) {
        const text = model.getValueInRange(selection);
        setSelectedCode({
          text,
          startLine: selection.startLineNumber,
          endLine: selection.endLineNumber,
        });
      }
    });

    // Save shortcut: Ctrl+S or Cmd+S
    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS, () => {
      if (activeFile) {
        saveFile(activeFile.path);
      }
    });

    // Toggle breakpoint on gutter click
    editor.onMouseDown((e) => {
      if (e.target.type === monaco.editor.MouseTargetType.GUTTER_GLYPH_MARGIN) {
        const line = e.target.position?.lineNumber;
        if (line) {
          toggleBreakpoint(line);
        }
      }
    });
  };

  // Sync breakpoint decorations in Monaco Editor
  useEffect(() => {
    if (!editorRef.current || !monacoRef.current || !activeFile) return;
    const fileBps = breakpoints.filter((bp) => bp.path === activeFile.path);
    const newDecorations = fileBps.map((bp) => ({
      range: new monacoRef.current.Range(bp.line, 1, bp.line, 1),
      options: {
        isWholeLine: false,
        glyphMarginClassName: bp.enabled ? 'monaco-bp-glyph' : 'monaco-bp-disabled-glyph',
        glyphMarginHoverMessage: {
          value: bp.type === 'conditional'
            ? `Conditional Breakpoint: ${bp.value || ''}`
            : bp.type === 'logpoint'
            ? `Logpoint: ${bp.value || ''}`
            : bp.type === 'function'
            ? `Function Breakpoint: ${bp.value || ''}`
            : 'Breakpoint',
        },
      },
    }));
    decorationsRef.current = editorRef.current.deltaDecorations(decorationsRef.current, newDecorations);
  }, [breakpoints, activeFile]);

  // Sync Monaco theme dynamically on Light/Dark switch
  useEffect(() => {
    if (!monacoRef.current) return;
    monacoRef.current.editor.setTheme(theme === 'dark' ? 'faultnova-navy' : 'faultnova-light');
  }, [theme]);

  if (!activeFile) {
    return (
      <div className="flex-1 h-full flex flex-col items-center justify-center text-slate-500 bg-[#0B132B]">
        <Code2 className="w-12 h-12 mb-3 text-slate-600/60" />
        <p className="text-sm font-medium">Select a file from the explorer to view and edit</p>
        <p className="text-xs text-slate-600 mt-1">Press Ctrl+S to save changes</p>
      </div>
    );
  }

  const lineCount = activeFile.content.split('\n').length;

  return (
    <div className="flex-1 h-full w-full flex flex-col bg-[#0B132B] overflow-hidden">
      <div className="flex-1 w-full h-[calc(100%-24px)] overflow-hidden">
        <Editor
          height="100%"
          path={activeFile.path}
          language={activeFile.language}
          value={activeFile.content}
          theme={theme === 'dark' ? 'faultnova-navy' : 'faultnova-light'}
          onChange={(val) => updateFileContent(activeFile.path, val || '')}
          onMount={handleEditorDidMount}
          options={{
            fontSize: 13,
            fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
            minimap: { enabled: true },
            scrollBeyondLastLine: false,
            smoothScrolling: true,
            cursorBlinking: 'smooth',
            automaticLayout: true,
            tabSize: 2,
            wordWrap: isWordWrap ? 'on' : 'off',
            lineNumbers: 'on',
            glyphMargin: true,
            renderLineHighlight: 'all',
            renderWhitespace: 'selection',
            padding: { top: 10, bottom: 10 },
          }}
        />
      </div>

      {/* Editor Status Bar */}
      <div className="h-6 border-t border-[#3A506B]/60 bg-[#0B132B] px-3 flex items-center justify-between text-[11px] text-slate-400 select-none shrink-0 font-mono">
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1 text-slate-300">
            <FileCode className="w-3 h-3 text-[#5BC0DE]" />
            <span className="truncate max-w-[260px]">{activeFile.path}</span>
          </span>
          {activeFile.isDirty && (
            <span className="text-amber-400 font-sans text-[10px] bg-amber-500/10 px-1.5 rounded">
              Modified
            </span>
          )}
        </div>

        <div className="flex items-center gap-4">
          <button
            onClick={() => setIsTerminalOpen((prev) => !prev)}
            className="flex items-center gap-1 hover:text-[#5BC0DE] transition-colors cursor-pointer"
            title="Toggle Terminal Drawer (Ctrl+`)"
          >
            <Terminal className="w-3 h-3 text-[#5BC0DE]" />
            <span className={isTerminalOpen ? 'text-[#5BC0DE] font-medium' : ''}>Terminal</span>
          </button>
          <span>Ln {cursorPos.line}, Col {cursorPos.column}</span>
          <span>{lineCount} lines</span>
          <span>UTF-8</span>
          <span className="uppercase text-[#5BC0DE] font-medium">{activeFile.language}</span>
        </div>
      </div>
      <style>{`
        .monaco-bp-glyph {
          background-color: #ef4444 !important;
          border-radius: 50% !important;
          width: 9px !important;
          height: 9px !important;
          margin-left: 6px;
          margin-top: 5px;
          box-shadow: 0 0 6px rgba(239, 68, 68, 0.8) !important;
          cursor: pointer;
        }
        .monaco-bp-disabled-glyph {
          background-color: #64748b !important;
          border-radius: 50% !important;
          width: 9px !important;
          height: 9px !important;
          margin-left: 6px;
          margin-top: 5px;
          cursor: pointer;
        }
      `}</style>
    </div>
  );
};
