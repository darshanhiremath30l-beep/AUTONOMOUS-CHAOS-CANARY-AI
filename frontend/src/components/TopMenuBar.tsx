import React, { useState, useEffect, useRef } from 'react';
import {
  FileCode,
  FolderPlus,
  Save,
  X,
  Sparkles,
  Terminal,
  Keyboard,
  Info,
  ChevronRight,
  Check,
  File,
  Search,
  Play,
  CircleDot,
  Sliders,
  Bug,
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { fileService } from '../services/fileService';
import { FileNode } from '../types/file';
import { BRANDING } from '../config/branding';
import { OpenFolderWindowModal } from '../features/ide/OpenFolderWindowModal';

interface SubmenuItem {
  label: string;
  shortcut?: string;
  action?: () => void;
  divider?: boolean;
  disabled?: boolean;
  checked?: boolean;
}

interface MenuItem {
  label: string;
  icon?: React.FC<{ className?: string }>;
  shortcut?: string;
  action?: () => void;
  divider?: boolean;
  disabled?: boolean;
  checked?: boolean;
  hasSubmenu?: boolean;
  submenuItems?: SubmenuItem[];
}

export const TopMenuBar: React.FC = () => {
  const {
    theme,
    toggleTheme,
    activeNav,
    setActiveNav,
    setIdeTab,
    openFiles,
    activeFile,
    saveFile,
    closeFile,
    revertFile,
    saveAllFiles,
    closeAllFiles,
    isAutoSave,
    setIsAutoSave,
    createFile,
    openFileByPath,
    openFolderWorkspace,
    openFileWorkspace,
    setIsSettingsOpen,
    setIsCreateProjectOpen,
    setIsEnvironmentManagerOpen,
    activeProject,
    activeEnvironment,
    projectsList,
    selectProject,
    setEnvironmentManagerProjectId,
    attachCurrentFile,
    setIsTerminalOpen,
    setActiveTerminalTab,
    runTerminalCommand,
    addTerminalOutput,
    chatStatus,
    triggerEditorAction,
    isColumnSelectionMode,
    isCtrlClickMultiCursor,
    isWordWrap,
    revealLineInEditor,
    isDebugging,
    breakpoints,
    toggleBreakpoint,
    addBreakpoint,
    enableAllBreakpoints,
    disableAllBreakpoints,
    removeAllBreakpoints,
    startDebugging,
    runWithoutDebugging,
    stopDebugging,
    restartDebugging,
    stepOver,
    stepInto,
    stepOut,
    continueDebugging,
    selectedCode,
    runningTasks,
    runTask,
    terminateTask,
    restartTask,
  } = useWorkspace();

  const [activeMenu, setActiveMenu] = useState<string | null>(null);
  const [activeSubmenu, setActiveSubmenu] = useState<string | null>(null);

  // Modals
  const [showShortcutsModal, setShowShortcutsModal] = useState(false);
  const [showAboutModal, setShowAboutModal] = useState(false);
  const [showNewFileModal, setShowNewFileModal] = useState(false);
  const [showSaveAsModal, setShowSaveAsModal] = useState(false);
  const [showOpenFileModal, setShowOpenFileModal] = useState(false);
  const [showNewFolderModal, setShowNewFolderModal] = useState(false);
  const [showFindInFilesModal, setShowFindInFilesModal] = useState(false);
  const [isReplaceInFiles, setIsReplaceInFiles] = useState(false);
  const [showCommandPaletteModal, setShowCommandPaletteModal] = useState(false);
  const [showOpenViewModal, setShowOpenViewModal] = useState(false);
  const [commandPaletteQuery, setCommandPaletteQuery] = useState('');

  // Run & Debugging states
  const [showAddConfigModal, setShowAddConfigModal] = useState(false);
  const [showBpModal, setShowBpModal] = useState(false);
  const [bpType, setBpType] = useState<'conditional' | 'logpoint' | 'function'>('conditional');
  const [bpLineInput, setBpLineInput] = useState('');
  const [bpValueInput, setBpValueInput] = useState('');
  const [showInstallDebuggersModal, setShowInstallDebuggersModal] = useState(false);

  // Terminal & Tasks states
  const [showRunTaskModal, setShowRunTaskModal] = useState(false);
  const [showRunningTasksModal, setShowRunningTasksModal] = useState(false);
  const [showConfigureTasksModal, setShowConfigureTasksModal] = useState(false);
  const [showConfigureBuildTaskModal, setShowConfigureBuildTaskModal] = useState(false);

  // Help & Info states
  const [showWelcomeModal, setShowWelcomeModal] = useState(false);
  const [showPlaygroundModal, setShowPlaygroundModal] = useState(false);
  const [showWalkthroughModal, setShowWalkthroughModal] = useState(false);
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const [showLicenseModal, setShowLicenseModal] = useState(false);
  const [showProcessExplorerModal, setShowProcessExplorerModal] = useState(false);
  const [showUpdatesModal, setShowUpdatesModal] = useState(false);
  const [feedbackCategory, setFeedbackCategory] = useState<'bug' | 'feature' | 'general'>('feature');
  const [feedbackComment, setFeedbackComment] = useState('');
  const [feedbackSubmitted, setFeedbackSubmitted] = useState(false);

  // Go to Line & Symbol states
  const [showGotoLineModal, setShowGotoLineModal] = useState(false);
  const [gotoLineInput, setGotoLineInput] = useState('');
  const [showSymbolModal, setShowSymbolModal] = useState(false);
  const [symbolSearchQuery, setSymbolSearchQuery] = useState('');
  const [symbolResults, setSymbolResults] = useState<Array<{
    path: string;
    line_number: number;
    line_content: string;
    match_start: number;
    match_end: number;
  }>>([]);
  const [isSearchingSymbols, setIsSearchingSymbols] = useState(false);

  // Modal inputs
  const [newFilePath, setNewFilePath] = useState('');
  const [saveAsPath, setSaveAsPath] = useState('');
  const [newFolderPath, setNewFolderPath] = useState('');
  const [fileSearchQuery, setFileSearchQuery] = useState('');
  const [workspaceFiles, setWorkspaceFiles] = useState<string[]>([]);

  // Find & Replace in Files state
  const [findFilesQuery, setFindFilesQuery] = useState('');
  const [replaceFilesQuery, setReplaceFilesQuery] = useState('');
  const [findMatchCase, setFindMatchCase] = useState(false);
  const [findInFilesResults, setFindInFilesResults] = useState<Array<{
    path: string;
    line_number: number;
    line_content: string;
    match_start: number;
    match_end: number;
  }>>([]);
  const [isSearchingFiles, setIsSearchingFiles] = useState(false);
  const [searchSummaryMsg, setSearchSummaryMsg] = useState<string | null>(null);

  // VS Code Open Folder / File in New Window State
  const [pendingFolderFiles, setPendingFolderFiles] = useState<File[] | null>(null);
  const [pendingFolderName, setPendingFolderName] = useState<string>('');
  const [showFolderModal, setShowFolderModal] = useState<boolean>(false);

  const [pendingSingleFile, setPendingSingleFile] = useState<File | null>(null);
  const [showFileModal, setShowFileModal] = useState<boolean>(false);

  const menuBarRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);

  const handleNativeFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setPendingSingleFile(file);
      setShowFileModal(true);
    }
    e.target.value = '';
  };

  const handleNativeFolderSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const fileArray = Array.from(e.target.files);
      const firstRel = (fileArray[0] as any).webkitRelativePath as string | undefined;
      const rootName = firstRel && firstRel.includes('/') ? firstRel.split('/')[0] : 'Project Folder';
      setPendingFolderFiles(fileArray);
      setPendingFolderName(rootName);
      setShowFolderModal(true);
    }
    e.target.value = '';
  };

  const hasDirtyFiles = openFiles.some((f) => f.isDirty);

  // Load workspace files when open modal is displayed
  useEffect(() => {
    if (showOpenFileModal) {
      const flattenTree = (nodes: FileNode[]): string[] => {
        let results: string[] = [];
        for (const node of nodes) {
          if (node.is_directory && node.children) {
            results = results.concat(flattenTree(node.children));
          } else if (!node.is_directory) {
            results.push(node.path);
          }
        }
        return results;
      };

      fileService.getTree().then((tree) => {
        setWorkspaceFiles(flattenTree(tree));
      }).catch(console.error);
    }
  }, [showOpenFileModal]);

  // Close menus on click outside or Escape
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuBarRef.current && !menuBarRef.current.contains(e.target as Node)) {
        setActiveMenu(null);
        setActiveSubmenu(null);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActiveMenu(null);
        setActiveSubmenu(null);
        setShowShortcutsModal(false);
        setShowAboutModal(false);
        setShowNewFileModal(false);
        setShowSaveAsModal(false);
        setShowOpenFileModal(false);
        setShowNewFolderModal(false);
        setShowFindInFilesModal(false);
        setShowCommandPaletteModal(false);
        setShowOpenViewModal(false);
        setShowGotoLineModal(false);
        setShowSymbolModal(false);
        setShowAddConfigModal(false);
        setShowBpModal(false);
        setShowInstallDebuggersModal(false);
        setShowRunTaskModal(false);
        setShowRunningTasksModal(false);
        setShowConfigureTasksModal(false);
        setShowConfigureBuildTaskModal(false);
        setShowWelcomeModal(false);
        setShowPlaygroundModal(false);
        setShowWalkthroughModal(false);
        setShowFeedbackModal(false);
        setShowLicenseModal(false);
        setShowProcessExplorerModal(false);
        setShowUpdatesModal(false);
      }
      // Ctrl+` / Ctrl+Shift+` / Ctrl+Shift+Alt+` terminal controls
      if ((e.ctrlKey || e.metaKey) && (e.key === '`' || e.key === '~')) {
        e.preventDefault();
        setActiveNav('ide');
        setIsTerminalOpen(true);
        setActiveTerminalTab('terminal');
        if (e.shiftKey && e.altKey) {
          runTerminalCommand('clear');
          addTerminalOutput('[TERMINAL] Detached terminal window spawned.');
        } else if (e.shiftKey) {
          runTerminalCommand('clear');
          addTerminalOutput('canary@chaos-ide:~$ (New terminal session initialized)');
        } else {
          setIsTerminalOpen((prev) => !prev);
        }
      }
      // Ctrl+Shift+5 Split Terminal
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === '5' || e.key === '%')) {
        e.preventDefault();
        setActiveNav('ide');
        setIsTerminalOpen(true);
        setActiveTerminalTab('terminal');
        addTerminalOutput('[TERMINAL] Split terminal session 2 initialized in right pane.');
      }
      // Ctrl+Shift+B Run Build Task
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === 'B' || e.key === 'b')) {
        e.preventDefault();
        runTask('build: frontend', 'npm --prefix frontend run build');
      }
      // Ctrl+S saves
      if ((e.ctrlKey || e.metaKey) && e.key === 's' && !e.shiftKey) {
        if (activeFile) {
          e.preventDefault();
          saveFile(activeFile.path);
        }
      }
      // Ctrl+O opens file from computer
      if ((e.ctrlKey || e.metaKey) && e.key === 'o' && !e.shiftKey) {
        e.preventDefault();
        fileInputRef.current?.click();
      }
      // Ctrl+N new text file
      if ((e.ctrlKey || e.metaKey) && e.key === 'n' && !e.shiftKey && !e.altKey) {
        e.preventDefault();
        handleNewTextFile();
      }
      // Ctrl+Shift+F find in files
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === 'F' || e.key === 'f')) {
        e.preventDefault();
        setIsReplaceInFiles(false);
        setShowFindInFilesModal(true);
      }
      // Ctrl+Shift+H replace in files
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === 'H' || e.key === 'h')) {
        e.preventDefault();
        setIsReplaceInFiles(true);
        setShowFindInFilesModal(true);
      }
      // Ctrl+Shift+P command palette
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === 'P' || e.key === 'p')) {
        e.preventDefault();
        setShowCommandPaletteModal((prev) => !prev);
      }
      // Alt+Z toggle word wrap
      if (e.altKey && (e.key === 'z' || e.key === 'Z')) {
        e.preventDefault();
        triggerEditorAction('toggleWordWrap');
      }
      // Ctrl+Shift+E explorer
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === 'E' || e.key === 'e')) {
        e.preventDefault();
        setActiveNav('ide');
        setIdeTab('explorer');
      }
      // Ctrl+Shift+M problems drawer
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === 'M' || e.key === 'm')) {
        e.preventDefault();
        setActiveNav('ide');
        setIsTerminalOpen(true);
        setActiveTerminalTab('problems');
      }
      // Ctrl+Shift+U output drawer
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === 'U' || e.key === 'u')) {
        e.preventDefault();
        setActiveNav('ide');
        setIsTerminalOpen(true);
        setActiveTerminalTab('output');
      }
      // F5 - Debugging Controls
      if (e.key === 'F5') {
        e.preventDefault();
        if ((e.ctrlKey || e.metaKey) && e.shiftKey) {
          restartDebugging();
        } else if (e.shiftKey) {
          stopDebugging();
        } else if (e.ctrlKey || e.metaKey) {
          runWithoutDebugging();
        } else {
          continueDebugging();
        }
      }
      // F9 - Toggle Breakpoint
      if (e.key === 'F9' && !e.shiftKey) {
        e.preventDefault();
        toggleBreakpoint();
      }
      // F10 - Step Over
      if (e.key === 'F10') {
        e.preventDefault();
        stepOver();
      }
      // F11 - Step Into / Shift+F11 - Step Out
      if (e.key === 'F11') {
        e.preventDefault();
        if (e.shiftKey) {
          stepOut();
        } else {
          stepInto();
        }
      }
      // Ctrl+P quick open file
      if ((e.ctrlKey || e.metaKey) && (e.key === 'P' || e.key === 'p') && !e.shiftKey) {
        e.preventDefault();
        setShowOpenFileModal(true);
      }
      // Ctrl+G go to line
      if ((e.ctrlKey || e.metaKey) && (e.key === 'G' || e.key === 'g') && !e.shiftKey) {
        e.preventDefault();
        setGotoLineInput(activeFile ? '1' : '');
        setShowGotoLineModal(true);
      }
      // Ctrl+T symbol in workspace
      if ((e.ctrlKey || e.metaKey) && (e.key === 'T' || e.key === 't') && !e.shiftKey) {
        e.preventDefault();
        setShowSymbolModal(true);
      }
      // F12 go to definition
      if (e.key === 'F12' && !e.shiftKey && !e.ctrlKey) {
        e.preventDefault();
        triggerEditorAction('goDefinition');
      }
      // Shift+F12 go to references
      if (e.key === 'F12' && e.shiftKey) {
        e.preventDefault();
        triggerEditorAction('goReferences');
      }
      // F8 next problem
      if (e.key === 'F8' && !e.shiftKey) {
        e.preventDefault();
        triggerEditorAction('nextProblem');
      }
      // Shift+F8 previous problem
      if (e.key === 'F8' && e.shiftKey) {
        e.preventDefault();
        triggerEditorAction('prevProblem');
      }
      // Ctrl+Shift+P command palette
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === 'P' || e.key === 'p')) {
        e.preventDefault();
        setShowCommandPaletteModal((prev) => !prev);
      }
      // Alt+Z toggle word wrap
      if (e.altKey && (e.key === 'z' || e.key === 'Z')) {
        e.preventDefault();
        triggerEditorAction('toggleWordWrap');
      }
      // Ctrl+Shift+E explorer
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === 'E' || e.key === 'e')) {
        e.preventDefault();
        setActiveNav('ide');
        setIdeTab('explorer');
      }
      // Ctrl+Shift+M problems drawer
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === 'M' || e.key === 'm')) {
        e.preventDefault();
        setActiveNav('ide');
        setIsTerminalOpen(true);
        setActiveTerminalTab('problems');
      }
      // Ctrl+Shift+U output drawer
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === 'U' || e.key === 'u')) {
        e.preventDefault();
        setActiveNav('ide');
        setIsTerminalOpen(true);
        setActiveTerminalTab('output');
      }
      // F5 - Debugging Controls
      if (e.key === 'F5') {
        e.preventDefault();
        if ((e.ctrlKey || e.metaKey) && e.shiftKey) {
          restartDebugging();
        } else if (e.shiftKey) {
          stopDebugging();
        } else if (e.ctrlKey || e.metaKey) {
          runWithoutDebugging();
        } else {
          continueDebugging();
        }
      }
      // F9 - Toggle Breakpoint
      if (e.key === 'F9' && !e.shiftKey) {
        e.preventDefault();
        toggleBreakpoint();
      }
      // F10 - Step Over
      if (e.key === 'F10') {
        e.preventDefault();
        stepOver();
      }
      // F11 - Step Into / Shift+F11 - Step Out
      if (e.key === 'F11') {
        e.preventDefault();
        if (e.shiftKey) {
          stepOut();
        } else {
          stepInto();
        }
      }
      // Ctrl+P quick open file
      if ((e.ctrlKey || e.metaKey) && (e.key === 'P' || e.key === 'p') && !e.shiftKey) {
        e.preventDefault();
        setShowOpenFileModal(true);
      }
      // Ctrl+G go to line
      if ((e.ctrlKey || e.metaKey) && (e.key === 'G' || e.key === 'g') && !e.shiftKey) {
        e.preventDefault();
        setGotoLineInput(activeFile ? '1' : '');
        setShowGotoLineModal(true);
      }
      // Ctrl+T symbol in workspace
      if ((e.ctrlKey || e.metaKey) && (e.key === 'T' || e.key === 't') && !e.shiftKey) {
        e.preventDefault();
        setShowSymbolModal(true);
      }
      // F12 go to definition
      if (e.key === 'F12' && !e.shiftKey && !e.ctrlKey) {
        e.preventDefault();
        triggerEditorAction('goDefinition');
      }
      // Shift+F12 go to references
      if (e.key === 'F12' && e.shiftKey) {
        e.preventDefault();
        triggerEditorAction('goReferences');
      }
      // F8 next problem
      if (e.key === 'F8' && !e.shiftKey) {
        e.preventDefault();
        triggerEditorAction('nextProblem');
      }
      // Shift+F8 previous problem
      if (e.key === 'F8' && e.shiftKey) {
        e.preventDefault();
        triggerEditorAction('prevProblem');
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [activeNav, setActiveNav, setIsTerminalOpen, activeFile, saveFile]);

  const handleOpenEnv = () => {
    if (activeProject) {
      setEnvironmentManagerProjectId(activeProject.id);
      setIsEnvironmentManagerOpen(true);
    }
  };

  const handleNewTextFile = async () => {
    const defaultName = `untitled_${Date.now().toString().slice(-4)}.py`;
    try {
      await createFile(defaultName, false);
      setActiveNav('ide');
      setIdeTab('explorer');
    } catch (err) {
      console.error('Failed to create text file:', err);
    }
  };

  const handleCreateNewFile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFilePath.trim()) return;
    try {
      await createFile(newFilePath.trim(), false);
      setShowNewFileModal(false);
      setNewFilePath('');
      setActiveNav('ide');
      setIdeTab('explorer');
    } catch (err) {
      console.error('Failed to create file:', err);
    }
  };

  const handleCreateNewFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFolderPath.trim()) return;
    try {
      await createFile(newFolderPath.trim(), true);
      setShowNewFolderModal(false);
      setNewFolderPath('');
      setActiveNav('ide');
      setIdeTab('explorer');
    } catch (err) {
      console.error('Failed to create folder:', err);
    }
  };

  const handleSaveAs = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!saveAsPath.trim() || !activeFile) return;
    try {
      await createFile(saveAsPath.trim(), false);
      await fileService.saveFile(saveAsPath.trim(), activeFile.content);
      await openFileByPath(saveAsPath.trim());
      setShowSaveAsModal(false);
      setSaveAsPath('');
    } catch (err) {
      console.error('Failed to save file as:', err);
    }
  };

  const handleExecuteFindInFiles = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!findFilesQuery.trim()) return;
    setIsSearchingFiles(true);
    setSearchSummaryMsg(null);
    try {
      const res = await fileService.searchFiles(findFilesQuery.trim(), findMatchCase);
      setFindInFilesResults(res.matches);
      setSearchSummaryMsg(`Found ${res.total_matches} match(es) across ${res.files_scanned} files.`);
    } catch (err) {
      console.error('Failed to search in files:', err);
    } finally {
      setIsSearchingFiles(false);
    }
  };

  const handleExecuteReplaceInFiles = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!findFilesQuery.trim()) return;
    try {
      const res = await fileService.replaceInFiles(
        findFilesQuery.trim(),
        replaceFilesQuery,
        findMatchCase
      );
      setSearchSummaryMsg(
        `Replaced ${res.total_replacements} occurrence(s) across ${res.modified_files.length} file(s).`
      );
      handleExecuteFindInFiles();
    } catch (err) {
      console.error('Failed replace in files:', err);
    }
  };

  const handleGotoLine = (e: React.FormEvent) => {
    e.preventDefault();
    if (!gotoLineInput.trim()) return;
    const parts = gotoLineInput.trim().split(':');
    const line = parseInt(parts[0], 10);
    const col = parts[1] ? parseInt(parts[1], 10) : 1;
    if (!isNaN(line)) {
      revealLineInEditor(line, col);
      setShowGotoLineModal(false);
      setGotoLineInput('');
      setActiveNav('ide');
    }
  };

  const handleSearchSymbols = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!symbolSearchQuery.trim()) return;
    setIsSearchingSymbols(true);
    try {
      const res = await fileService.searchFiles(symbolSearchQuery.trim(), false);
      setSymbolResults(res.matches);
    } catch (err) {
      console.error('Failed to search symbols:', err);
    } finally {
      setIsSearchingSymbols(false);
    }
  };

  const handleNextEditor = () => {
    if (openFiles.length <= 1) return;
    const currentIdx = openFiles.findIndex((f) => f.path === activeFile?.path);
    const nextIdx = (currentIdx + 1) % openFiles.length;
    openFileByPath(openFiles[nextIdx].path);
  };

  const handlePrevEditor = () => {
    if (openFiles.length <= 1) return;
    const currentIdx = openFiles.findIndex((f) => f.path === activeFile?.path);
    const prevIdx = (currentIdx - 1 + openFiles.length) % openFiles.length;
    openFileByPath(openFiles[prevIdx].path);
  };

  const handleDownloadDiagnostics = () => {
    const diagnostics = {
      app: BRANDING.APP_NAME,
      version: BRANDING.VERSION,
      timestamp: new Date().toISOString(),
      activeProject: activeProject
        ? {
          id: activeProject.id,
          name: activeProject.name,
          target_url: activeProject.target_url,
          allowed_domains: activeProject.allowed_domains,
        }
        : null,
      activeEnvironment: activeEnvironment
        ? {
          id: activeEnvironment.id,
          name: activeEnvironment.name,
          type: activeEnvironment.environment_type,
          target_url: activeEnvironment.target_url,
        }
        : null,
      openFiles: openFiles.map((f) => ({ path: f.path, isDirty: f.isDirty, language: f.language })),
      breakpointsCount: breakpoints.length,
      runningTasksCount: runningTasks.length,
      geminiModel: chatStatus?.model || 'gemini-3.5-flash-lite',
      userAgent: navigator.userAgent,
      screenResolution: `${window.innerWidth}x${window.innerHeight}`,
    };
    const blob = new Blob([JSON.stringify(diagnostics, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `faultnova-diagnostics-${Date.now()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    addTerminalOutput('[DIAGNOSTICS] Downloaded diagnostics report.');
  };

  const handleToggleDevTools = () => {
    console.log('[Canary DevTools] Developer tools invoked.');
    addTerminalOutput('[DEVTOOLS] Press F12 or Ctrl+Shift+I to open browser developer tools.');
  };

  const menuDefinitions: Record<string, MenuItem[]> = {
    File: [
      {
        label: 'New Text File',
        shortcut: 'Ctrl+N',
        action: handleNewTextFile,
      },
      {
        label: 'New File...',
        shortcut: 'Ctrl+Alt+Windows+N',
        action: () => setShowNewFileModal(true),
      },
      {
        label: 'New Window',
        shortcut: 'Ctrl+Shift+N',
        action: () => window.open(window.location.origin + window.location.pathname + '?newWindow=true', '_blank'),
      },
      {
        label: 'New Window with Profile',
        hasSubmenu: true,
        submenuItems: [
          {
            label: 'Default Profile',
            action: () => window.open(window.location.href, '_blank'),
          },
          {
            label: 'FaultNova Testing',
            action: () => window.open(window.location.href, '_blank'),
          },
          {
            label: 'Security & SSRF Verification',
            action: () => window.open(window.location.href, '_blank'),
          },
        ],
      },
      { divider: true, label: '' },
      {
        label: 'Open File...',
        shortcut: 'Ctrl+O',
        action: () => fileInputRef.current?.click(),
      },
      {
        label: 'Open Folder...',
        shortcut: 'Ctrl+K Ctrl+O',
        action: () => folderInputRef.current?.click(),
      },
      {
        label: 'Open Workspace File...',
        action: () => setShowOpenFileModal(true),
      },
      {
        label: 'Open Workspace from File...',
        action: () => setActiveNav('projects'),
      },
      {
        label: 'Open Recent',
        hasSubmenu: true,
        submenuItems: [
          ...projectsList.slice(0, 5).map((p) => ({
            label: p.name,
            action: () => selectProject(p.id),
          })),
          { divider: true, label: '' },
          {
            label: 'Clear Recently Opened',
            action: () => { },
          },
        ],
      },
      { divider: true, label: '' },
      {
        label: 'Add Folder to Workspace...',
        action: () => setShowNewFolderModal(true),
      },
      {
        label: 'Save Workspace As...',
        action: () => setIsSettingsOpen(true),
      },
      {
        label: 'Duplicate Workspace',
        action: () => setIsCreateProjectOpen(true),
      },
      { divider: true, label: '' },
      {
        label: 'Save',
        shortcut: 'Ctrl+S',
        disabled: !activeFile,
        action: () => {
          if (activeFile) saveFile(activeFile.path);
        },
      },
      {
        label: 'Save As...',
        shortcut: 'Ctrl+Shift+S',
        disabled: !activeFile,
        action: () => {
          if (activeFile) {
            setSaveAsPath(activeFile.path);
            setShowSaveAsModal(true);
          }
        },
      },
      {
        label: 'Save All',
        shortcut: 'Ctrl+K S',
        disabled: !hasDirtyFiles,
        action: saveAllFiles,
      },
      { divider: true, label: '' },
      {
        label: 'Share',
        hasSubmenu: true,
        submenuItems: [
          {
            label: 'Copy Active File Path',
            action: () => {
              if (activeFile) navigator.clipboard.writeText(activeFile.path);
            },
          },
          {
            label: 'Attach File to Gemini Chat',
            action: () => {
              attachCurrentFile();
              setActiveNav('ide');
              setIdeTab('chat');
            },
          },
          {
            label: 'Export Configuration Snapshot',
            action: () => {
              if (activeProject) {
                const blob = new Blob([JSON.stringify(activeProject, null, 2)], {
                  type: 'application/json',
                });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `${activeProject.slug || 'project'}-config.json`;
                a.click();
              }
            },
          },
        ],
      },
      { divider: true, label: '' },
      {
        label: 'Auto Save',
        checked: isAutoSave,
        action: () => setIsAutoSave((prev) => !prev),
      },
      {
        label: 'Preferences',
        hasSubmenu: true,
        submenuItems: [
          {
            label: 'Project Settings',
            shortcut: 'Ctrl+,',
            action: () => setIsSettingsOpen(true),
          },
          {
            label: 'Environment Manager',
            action: handleOpenEnv,
          },
          {
            label: 'Keyboard Shortcuts',
            shortcut: 'Ctrl+K Ctrl+S',
            action: () => setShowShortcutsModal(true),
          },
          {
            label: `About ${BRANDING.APP_NAME}`,
            action: () => setShowAboutModal(true),
          },
        ],
      },
      { divider: true, label: '' },
      {
        label: 'Revert File',
        disabled: !activeFile || !activeFile.isDirty,
        action: () => {
          if (activeFile) revertFile(activeFile.path);
        },
      },
      {
        label: 'Close Editor',
        shortcut: 'Ctrl+F4',
        disabled: !activeFile,
        action: () => {
          if (activeFile) closeFile(activeFile.path);
        },
      },
      {
        label: 'Close Folder',
        shortcut: 'Ctrl+K F',
        action: closeAllFiles,
      },
      {
        label: 'Close Window',
        shortcut: 'Alt+F4',
        action: () => {
          if (window.confirm('Close active workspace session?')) {
            closeAllFiles();
            setActiveNav('projects');
          }
        },
      },
      { divider: true, label: '' },
      {
        label: 'Exit',
        action: () => {
          closeAllFiles();
          setActiveNav('projects');
        },
      },
    ],

    Edit: [
      {
        label: 'Undo',
        shortcut: 'Ctrl+Z',
        action: () => triggerEditorAction('undo'),
      },
      {
        label: 'Redo',
        shortcut: 'Ctrl+Y',
        action: () => triggerEditorAction('redo'),
      },
      { divider: true, label: '' },
      {
        label: 'Cut',
        shortcut: 'Ctrl+X',
        action: () => triggerEditorAction('cut'),
      },
      {
        label: 'Copy',
        shortcut: 'Ctrl+C',
        action: () => triggerEditorAction('copy'),
      },
      {
        label: 'Paste',
        shortcut: 'Ctrl+V',
        action: () => triggerEditorAction('paste'),
      },
      { divider: true, label: '' },
      {
        label: 'Find',
        shortcut: 'Ctrl+F',
        action: () => triggerEditorAction('find'),
      },
      {
        label: 'Replace',
        shortcut: 'Ctrl+H',
        action: () => triggerEditorAction('replace'),
      },
      { divider: true, label: '' },
      {
        label: 'Find in Files',
        shortcut: 'Ctrl+Shift+F',
        action: () => {
          setIsReplaceInFiles(false);
          setShowFindInFilesModal(true);
        },
      },
      {
        label: 'Replace in Files',
        shortcut: 'Ctrl+Shift+H',
        action: () => {
          setIsReplaceInFiles(true);
          setShowFindInFilesModal(true);
        },
      },
      { divider: true, label: '' },
      {
        label: 'Toggle Line Comment',
        shortcut: 'Ctrl+/',
        action: () => triggerEditorAction('commentLine'),
      },
      {
        label: 'Toggle Block Comment',
        shortcut: 'Shift+Alt+A',
        action: () => triggerEditorAction('blockComment'),
      },
      {
        label: 'Emmet: Expand Abbreviation',
        shortcut: 'Tab',
        action: () => triggerEditorAction('expandAbbreviation'),
      },
    ],

    Selection: [
      {
        label: 'Select All',
        shortcut: 'Ctrl+A',
        action: () => triggerEditorAction('selectAll'),
      },
      {
        label: 'Expand Selection',
        shortcut: 'Shift+Alt+RightArrow',
        action: () => triggerEditorAction('expandSelection'),
      },
      {
        label: 'Shrink Selection',
        shortcut: 'Shift+Alt+LeftArrow',
        action: () => triggerEditorAction('shrinkSelection'),
      },
      { divider: true, label: '' },
      {
        label: 'Copy Line Up',
        shortcut: 'Shift+Alt+UpArrow',
        action: () => triggerEditorAction('copyLineUp'),
      },
      {
        label: 'Copy Line Down',
        shortcut: 'Shift+Alt+DownArrow',
        action: () => triggerEditorAction('copyLineDown'),
      },
      {
        label: 'Move Line Up',
        shortcut: 'Alt+UpArrow',
        action: () => triggerEditorAction('moveLineUp'),
      },
      {
        label: 'Move Line Down',
        shortcut: 'Alt+DownArrow',
        action: () => triggerEditorAction('moveLineDown'),
      },
      {
        label: 'Duplicate Selection',
        action: () => triggerEditorAction('duplicateSelection'),
      },
      { divider: true, label: '' },
      {
        label: 'Add Cursor Above',
        shortcut: 'Ctrl+Alt+UpArrow',
        action: () => triggerEditorAction('cursorAbove'),
      },
      {
        label: 'Add Cursor Below',
        shortcut: 'Ctrl+Alt+DownArrow',
        action: () => triggerEditorAction('cursorBelow'),
      },
      {
        label: 'Add Cursors to Line Ends',
        shortcut: 'Shift+Alt+I',
        action: () => triggerEditorAction('cursorLineEnds'),
      },
      {
        label: 'Add Next Occurrence',
        shortcut: 'Ctrl+D',
        action: () => triggerEditorAction('addNextOccurrence'),
      },
      {
        label: 'Add Previous Occurrence',
        action: () => triggerEditorAction('addPrevOccurrence'),
      },
      {
        label: 'Select All Occurrences',
        action: () => triggerEditorAction('selectAllOccurrences'),
      },
      { divider: true, label: '' },
      {
        label: isCtrlClickMultiCursor
          ? 'Switch to Alt+Click for Multi-Cursor'
          : 'Switch to Ctrl+Click for Multi-Cursor',
        action: () => triggerEditorAction('toggleMultiCursorModifier'),
      },
      {
        label: 'Column Selection Mode',
        checked: isColumnSelectionMode,
        action: () => triggerEditorAction('toggleColumnSelection'),
      },
    ],

    View: [
      {
        label: 'Command Palette...',
        shortcut: 'Ctrl+Shift+P',
        action: () => setShowCommandPaletteModal(true),
      },
      {
        label: 'Open View...',
        action: () => setShowOpenViewModal(true),
      },
      { divider: true, label: '' },
      {
        label: 'Appearance',
        hasSubmenu: true,
        submenuItems: [
          {
            label: theme === 'dark' ? 'Switch to Light Theme' : 'Switch to Dark Theme',
            action: toggleTheme,
          },
          {
            label: 'Toggle Primary Side Bar',
            shortcut: 'Ctrl+B',
            action: () => { },
          },
          {
            label: 'Toggle Bottom Panel',
            shortcut: 'Ctrl+`',
            action: () => {
              setActiveNav('ide');
              setIsTerminalOpen((prev) => !prev);
            },
          },
          {
            label: 'Toggle Full Screen',
            shortcut: 'F11',
            action: () => {
              if (!document.fullscreenElement) {
                document.documentElement.requestFullscreen().catch(() => { });
              } else {
                document.exitFullscreen().catch(() => { });
              }
            },
          },
          {
            label: 'Zoom In',
            shortcut: 'Ctrl+=',
            action: () => { },
          },
          {
            label: 'Zoom Out',
            shortcut: 'Ctrl+-',
            action: () => { },
          },
          {
            label: 'Reset Zoom',
            action: () => { },
          },
        ],
      },
      {
        label: 'Editor Layout',
        hasSubmenu: true,
        submenuItems: [
          { label: 'Single', action: () => { } },
          { label: 'Two Columns', action: () => { } },
          { label: 'Two Rows', action: () => { } },
          { label: 'Grid (2x2)', action: () => { } },
        ],
      },
      { divider: true, label: '' },
      {
        label: 'Intelligence Dashboard',
        action: () => setActiveNav('dashboard'),
      },
      {
        label: 'Explorer',
        shortcut: 'Ctrl+Shift+E',
        action: () => {
          setActiveNav('ide');
          setIdeTab('explorer');
        },
      },
      {
        label: 'Search',
        shortcut: 'Ctrl+Shift+F',
        action: () => {
          setIsReplaceInFiles(false);
          setShowFindInFilesModal(true);
        },
      },
      {
        label: 'Source Control',
        shortcut: 'Ctrl+Shift+G',
        action: () => setActiveNav('projects'),
      },
      {
        label: 'Run',
        shortcut: 'Ctrl+Shift+D',
        action: () => setActiveNav('canvas'),
      },
      {
        label: 'Extensions',
        shortcut: 'Ctrl+Shift+X',
        action: () => {
          setActiveNav('ide');
          setIdeTab('chat');
        },
      },
      {
        label: 'Testing',
        action: () => {
          setActiveNav('ide');
          setIsTerminalOpen(true);
          setActiveTerminalTab('terminal');
          runTerminalCommand('pytest');
        },
      },
      { divider: true, label: '' },
      {
        label: 'Problems',
        shortcut: 'Ctrl+Shift+M',
        action: () => {
          setActiveNav('ide');
          setIsTerminalOpen(true);
          setActiveTerminalTab('problems');
        },
      },
      {
        label: 'Output',
        shortcut: 'Ctrl+Shift+U',
        action: () => {
          setActiveNav('ide');
          setIsTerminalOpen(true);
          setActiveTerminalTab('output');
        },
      },
      {
        label: 'Debug Console',
        shortcut: 'Ctrl+Shift+Y',
        action: () => {
          setActiveNav('ide');
          setIsTerminalOpen(true);
          setActiveTerminalTab('terminal');
        },
      },
      {
        label: 'Terminal',
        shortcut: 'Ctrl+`',
        action: () => {
          setActiveNav('ide');
          setIsTerminalOpen((prev) => !prev);
        },
      },
      { divider: true, label: '' },
      {
        label: 'Word Wrap',
        shortcut: 'Alt+Z',
        checked: isWordWrap,
        action: () => triggerEditorAction('toggleWordWrap'),
      },
    ],

    Go: [
      {
        label: 'Back',
        shortcut: 'Alt+LeftArrow',
        action: () => triggerEditorAction('workbench.action.navigateBack'),
      },
      {
        label: 'Forward',
        shortcut: 'Alt+RightArrow',
        action: () => triggerEditorAction('workbench.action.navigateForward'),
      },
      {
        label: 'Last Edit Location',
        shortcut: 'Ctrl+K Ctrl+Q',
        action: () => triggerEditorAction('workbench.action.navigateToLastEditLocation'),
      },
      { divider: true, label: '' },
      {
        label: 'Switch Editor',
        hasSubmenu: true,
        submenuItems: [
          {
            label: 'Next Editor',
            shortcut: 'Ctrl+PageDown',
            action: handleNextEditor,
          },
          {
            label: 'Previous Editor',
            shortcut: 'Ctrl+PageUp',
            action: handlePrevEditor,
          },
        ],
      },
      {
        label: 'Switch Group',
        hasSubmenu: true,
        submenuItems: [
          {
            label: 'Group 1 (IDE)',
            action: () => setActiveNav('ide'),
          },
          {
            label: 'Group 2 (Live Canvas)',
            action: () => setActiveNav('canvas'),
          },
        ],
      },
      { divider: true, label: '' },
      {
        label: 'Go to File...',
        shortcut: 'Ctrl+P',
        action: () => setShowOpenFileModal(true),
      },
      {
        label: 'Go to Symbol in Workspace...',
        shortcut: 'Ctrl+T',
        action: () => setShowSymbolModal(true),
      },
      { divider: true, label: '' },
      {
        label: 'Go to Symbol in Editor...',
        shortcut: 'Ctrl+Shift+O',
        action: () => triggerEditorAction('quickOutline'),
      },
      {
        label: 'Go to Definition',
        shortcut: 'F12',
        action: () => triggerEditorAction('goDefinition'),
      },
      {
        label: 'Go to Declaration',
        action: () => triggerEditorAction('goDeclaration'),
      },
      {
        label: 'Go to Type Definition',
        action: () => triggerEditorAction('goTypeDefinition'),
      },
      {
        label: 'Go to Implementations',
        shortcut: 'Ctrl+F12',
        action: () => triggerEditorAction('goImplementations'),
      },
      {
        label: 'Go to References',
        shortcut: 'Shift+F12',
        action: () => triggerEditorAction('goReferences'),
      },
      { divider: true, label: '' },
      {
        label: 'Go to Line/Column...',
        shortcut: 'Ctrl+G',
        action: () => {
          setGotoLineInput(activeFile ? '1' : '');
          setShowGotoLineModal(true);
        },
      },
      {
        label: 'Go to Bracket',
        shortcut: 'Ctrl+Shift+\\',
        action: () => triggerEditorAction('jumpToBracket'),
      },
      { divider: true, label: '' },
      {
        label: 'Next Problem',
        shortcut: 'F8',
        action: () => triggerEditorAction('nextProblem'),
      },
      {
        label: 'Previous Problem',
        shortcut: 'Shift+F8',
        action: () => triggerEditorAction('prevProblem'),
      },
      { divider: true, label: '' },
      {
        label: 'Next Change',
        shortcut: 'Alt+F3',
        action: () => triggerEditorAction('nextChange'),
      },
      {
        label: 'Previous Change',
        shortcut: 'Shift+Alt+F3',
        action: () => triggerEditorAction('prevChange'),
      },
    ],

    Run: [
      {
        label: 'Start Debugging',
        shortcut: 'F5',
        action: startDebugging,
      },
      {
        label: 'Run Without Debugging',
        shortcut: 'Ctrl+F5',
        action: runWithoutDebugging,
      },
      {
        label: 'Stop Debugging',
        shortcut: 'Shift+F5',
        disabled: !isDebugging,
        action: stopDebugging,
      },
      {
        label: 'Restart Debugging',
        shortcut: 'Ctrl+Shift+F5',
        disabled: !isDebugging,
        action: restartDebugging,
      },
      { divider: true, label: '' },
      {
        label: 'Open Configurations',
        action: () => setShowAddConfigModal(true),
      },
      {
        label: 'Add Configuration...',
        action: () => setShowAddConfigModal(true),
      },
      { divider: true, label: '' },
      {
        label: 'Step Over',
        shortcut: 'F10',
        disabled: !isDebugging,
        action: stepOver,
      },
      {
        label: 'Step Into',
        shortcut: 'F11',
        disabled: !isDebugging,
        action: stepInto,
      },
      {
        label: 'Step Out',
        shortcut: 'Shift+F11',
        disabled: !isDebugging,
        action: stepOut,
      },
      {
        label: 'Continue',
        shortcut: 'F5',
        disabled: !isDebugging,
        action: continueDebugging,
      },
      { divider: true, label: '' },
      {
        label: 'Toggle Breakpoint',
        shortcut: 'F9',
        action: () => toggleBreakpoint(),
      },
      {
        label: 'New Breakpoint',
        hasSubmenu: true,
        submenuItems: [
          {
            label: 'Conditional Breakpoint...',
            action: () => {
              setBpType('conditional');
              setBpLineInput(activeFile ? '1' : '');
              setBpValueInput('');
              setShowBpModal(true);
            },
          },
          {
            label: 'Inline Breakpoint',
            shortcut: 'Shift+F9',
            action: () => toggleBreakpoint(),
          },
          {
            label: 'Function Breakpoint...',
            action: () => {
              setBpType('function');
              setBpLineInput(activeFile ? '1' : '');
              setBpValueInput('');
              setShowBpModal(true);
            },
          },
          {
            label: 'Logpoint...',
            action: () => {
              setBpType('logpoint');
              setBpLineInput(activeFile ? '1' : '');
              setBpValueInput('');
              setShowBpModal(true);
            },
          },
        ],
      },
      { divider: true, label: '' },
      {
        label: 'Enable All Breakpoints',
        action: enableAllBreakpoints,
      },
      {
        label: 'Disable All Breakpoints',
        action: disableAllBreakpoints,
      },
      {
        label: 'Remove All Breakpoints',
        action: removeAllBreakpoints,
      },
      { divider: true, label: '' },
      {
        label: 'Install Additional Debuggers...',
        action: () => setShowInstallDebuggersModal(true),
      },
    ],

    Terminal: [
      {
        label: 'New Terminal',
        shortcut: 'Ctrl+Shift+`',
        action: () => {
          setActiveNav('ide');
          setIsTerminalOpen(true);
          setActiveTerminalTab('terminal');
          runTerminalCommand('clear');
          addTerminalOutput('canary@chaos-ide:~$ (New terminal session initialized)');
        },
      },
      {
        label: 'Split Terminal',
        shortcut: 'Ctrl+Shift+5',
        action: () => {
          setActiveNav('ide');
          setIsTerminalOpen(true);
          setActiveTerminalTab('terminal');
          addTerminalOutput('[TERMINAL] Split terminal session 2 initialized in right pane.');
        },
      },
      {
        label: 'New Terminal Window',
        shortcut: 'Ctrl+Shift+Alt+`',
        action: () => {
          setActiveNav('ide');
          setIsTerminalOpen(true);
          setActiveTerminalTab('terminal');
          addTerminalOutput('[TERMINAL] Detached terminal window spawned.');
        },
      },
      { divider: true, label: '' },
      {
        label: 'Run Task...',
        action: () => setShowRunTaskModal(true),
      },
      {
        label: 'Run Build Task...',
        shortcut: 'Ctrl+Shift+B',
        action: () => {
          runTask('build: frontend', 'npm --prefix frontend run build');
        },
      },
      {
        label: 'Run Active File',
        action: () => {
          if (activeFile) {
            runTask(`run: ${activeFile.name}`, `python ${activeFile.path}`);
          } else {
            setActiveNav('ide');
            setIsTerminalOpen(true);
            setActiveTerminalTab('terminal');
            addTerminalOutput('[TERMINAL] Select a file to run.');
          }
        },
      },
      {
        label: 'Run Selected Text',
        action: () => {
          setActiveNav('ide');
          setIsTerminalOpen(true);
          setActiveTerminalTab('terminal');
          if (selectedCode?.text) {
            addTerminalOutput(`[REPL] >>> ${selectedCode.text.trim()}`);
            runTerminalCommand(`python -c ${JSON.stringify(selectedCode.text.trim())}`);
          } else {
            addTerminalOutput('[REPL] Highlight code in the editor to run with "Run Selected Text".');
          }
        },
      },
      { divider: true, label: '' },
      {
        label: 'Show Running Tasks...',
        disabled: runningTasks.length === 0,
        action: () => setShowRunningTasksModal(true),
      },
      {
        label: 'Restart Running Task...',
        disabled: runningTasks.length === 0,
        action: () => restartTask(),
      },
      {
        label: 'Terminate Task...',
        disabled: runningTasks.length === 0,
        action: () => terminateTask(),
      },
      { divider: true, label: '' },
      {
        label: 'Configure Tasks...',
        action: () => setShowConfigureTasksModal(true),
      },
      {
        label: 'Configure Default Build Task...',
        action: () => setShowConfigureBuildTaskModal(true),
      },
    ],

    Help: [
      {
        label: 'Welcome',
        action: () => setShowWelcomeModal(true),
      },
      {
        label: 'Show All Commands',
        shortcut: 'Ctrl+Shift+P',
        action: () => setShowCommandPaletteModal(true),
      },
      {
        label: 'Editor Playground',
        action: () => setShowPlaygroundModal(true),
      },
      {
        label: 'Open Walkthrough...',
        action: () => setShowWalkthroughModal(true),
      },
      {
        label: 'Provide Feedback',
        action: () => setShowFeedbackModal(true),
      },
      {
        label: 'Download Diagnostics',
        action: handleDownloadDiagnostics,
      },
      { divider: true, label: '' },
      {
        label: 'View License',
        action: () => setShowLicenseModal(true),
      },
      { divider: true, label: '' },
      {
        label: 'Toggle Developer Tools',
        action: handleToggleDevTools,
      },
      {
        label: 'Open Process Explorer',
        action: () => setShowProcessExplorerModal(true),
      },
      { divider: true, label: '' },
      {
        label: 'Check for Updates...',
        action: () => setShowUpdatesModal(true),
      },
      { divider: true, label: '' },
      {
        label: 'About',
        action: () => setShowAboutModal(true),
      },
    ],
  };

  const menuKeys = Object.keys(menuDefinitions);

  const handleMenuClick = (menuKey: string) => {
    setActiveMenu((prev) => (prev === menuKey ? null : menuKey));
    setActiveSubmenu(null);
  };

  const handleMenuMouseEnter = (menuKey: string) => {
    if (activeMenu !== null) {
      setActiveMenu(menuKey);
      setActiveSubmenu(null);
    }
  };

  const handleItemClick = (item: MenuItem | SubmenuItem) => {
    if (item.disabled || item.divider) return;
    setActiveMenu(null);
    setActiveSubmenu(null);
    if (item.action) {
      item.action();
    }
  };

  const filteredWorkspaceFiles = workspaceFiles.filter((p) =>
    p.toLowerCase().includes(fileSearchQuery.toLowerCase())
  );

  return (
    <>
      {/* Hidden native file/folder inputs for opening computer files */}
      <input
        ref={fileInputRef}
        type="file"
        className="hidden"
        onChange={handleNativeFileSelect}
      />
      <input
        ref={folderInputRef}
        type="file"
        className="hidden"
        {...({ webkitdirectory: '', directory: '', multiple: true } as any)}
        onChange={handleNativeFolderSelect}
      />
      <div ref={menuBarRef} className="flex items-center select-none text-xs whitespace-nowrap shrink-0 gap-0.5">
        {menuKeys.map((key) => {
          const isOpen = activeMenu === key;
          const items = menuDefinitions[key];

          return (
            <div key={key} className="relative">
              <button
                onClick={() => handleMenuClick(key)}
                onMouseEnter={() => handleMenuMouseEnter(key)}
                className={`px-2 py-0.5 rounded text-slate-300 hover:text-white transition-colors cursor-pointer text-xs font-normal whitespace-nowrap ${isOpen ? 'bg-[#3A506B]/60 text-white shadow-sm' : 'hover:bg-[#3A506B]/60'
                  }`}
              >
                {key}
              </button>

              {isOpen && (
                <div
                  className={`absolute top-full left-0 mt-1 bg-[#1a1e28] border border-[#3A506B]/80 rounded-md shadow-2xl py-1 z-50 animate-in fade-in zoom-in-95 duration-100 ${key === 'File' || key === 'Selection' || key === 'Go' || key === 'Run' || key === 'Terminal'
                    ? 'min-w-[310px]'
                    : key === 'Edit' || key === 'Help'
                      ? 'min-w-[280px]'
                      : 'min-w-[230px]'
                    }`}
                >
                  {items.map((item, idx) => {
                    if (item.divider) {
                      return <div key={idx} className="h-px bg-[#3A506B]/80 my-1" />;
                    }

                    const isSubmenuOpen = activeSubmenu === item.label;

                    return (
                      <div
                        key={idx}
                        className="relative"
                        onMouseEnter={() => {
                          if (item.hasSubmenu) {
                            setActiveSubmenu(item.label);
                          } else {
                            setActiveSubmenu(null);
                          }
                        }}
                      >
                        <button
                          disabled={item.disabled}
                          onClick={() => {
                            if (!item.hasSubmenu) {
                              handleItemClick(item);
                            }
                          }}
                          className={`w-full text-left px-3 py-1.5 flex items-center justify-between text-xs transition-colors ${item.disabled
                            ? 'opacity-35 cursor-not-allowed text-slate-500'
                            : 'text-slate-300 hover:text-white hover:bg-[#3A506B]/60 cursor-pointer group'
                            }`}
                        >
                          <span className="flex items-center gap-2">
                            {/* Checkmark or Icon or indent space */}
                            {item.checked !== undefined ? (
                              item.checked ? (
                                <Check className="w-3.5 h-3.5 text-[#5BC0DE]" />
                              ) : (
                                <span className="w-3.5" />
                              )
                            ) : item.icon ? (
                              <item.icon className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#5BC0DE]" />
                            ) : null}
                            <span>{item.label}</span>
                          </span>

                          <span className="flex items-center gap-2 ml-4">
                            {item.shortcut && (
                              <span className="text-[10px] font-mono text-slate-400 group-hover:text-slate-200">
                                {item.shortcut}
                              </span>
                            )}
                            {item.hasSubmenu && (
                              <ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-slate-200" />
                            )}
                          </span>
                        </button>

                        {/* Nested Submenu */}
                        {item.hasSubmenu && isSubmenuOpen && item.submenuItems && (
                          <div className="absolute left-full top-0 -ml-1 min-w-[210px] bg-[#1a1e28] border border-[#3A506B]/80 rounded-md shadow-2xl py-1 z-50">
                            {item.submenuItems.map((sub, sIdx) => {
                              if (sub.divider) {
                                return <div key={sIdx} className="h-px bg-[#3A506B]/80 my-1" />;
                              }
                              return (
                                <button
                                  key={sIdx}
                                  disabled={sub.disabled}
                                  onClick={() => handleItemClick(sub)}
                                  className={`w-full text-left px-3 py-1.5 flex items-center justify-between text-xs transition-colors ${sub.disabled
                                    ? 'opacity-35 cursor-not-allowed text-slate-500'
                                    : 'text-slate-300 hover:text-white hover:bg-[#3A506B]/60 cursor-pointer group'
                                    }`}
                                >
                                  <span>{sub.label}</span>
                                  {sub.shortcut && (
                                    <span className="text-[10px] font-mono text-slate-400 group-hover:text-slate-200 ml-4">
                                      {sub.shortcut}
                                    </span>
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* New File Modal */}
      {showNewFileModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <form
            onSubmit={handleCreateNewFile}
            className="w-full max-w-md bg-[#1C2541] border border-[#3A506B] rounded-xl shadow-2xl overflow-hidden p-5"
          >
            <div className="flex items-center justify-between border-b border-[#3A506B]/60 pb-3 mb-4">
              <h3 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
                <FileCode className="w-4 h-4 text-[#5BC0DE]" />
                New File
              </h3>
              <button
                type="button"
                onClick={() => setShowNewFileModal(false)}
                className="p-1 rounded hover:bg-[#3A506B]/60 text-slate-400 hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3">
              <label className="text-xs text-slate-300">File Path or Name</label>
              <input
                type="text"
                value={newFilePath}
                onChange={(e) => setNewFilePath(e.target.value)}
                placeholder="e.g. tests/test_new_scenario.py"
                className="w-full px-3 py-2 rounded-lg bg-[#1C2541] border border-[#3A506B] text-slate-100 text-xs font-mono focus:outline-hidden focus:border-[#5BC0DE]"
                autoFocus
              />
              <button
                type="button"
                onClick={() => {
                  setShowNewFileModal(false);
                  fileInputRef.current?.click();
                }}
                className="w-full px-3 py-2 rounded-lg bg-[#1C2541]/80 border border-[#3A506B] hover:bg-[#3A506B]/60 text-slate-300 text-xs font-medium flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <FolderPlus className="w-3.5 h-3.5 text-[#5BC0DE]" />
                <span>Or Open Existing File from Computer</span>
              </button>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowNewFileModal(false)}
                className="px-3 py-1.5 rounded-lg border border-[#3A506B] hover:bg-[#3A506B]/60 text-slate-300 text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-lg bg-[#D97706] hover:bg-[#e6820e] text-white text-xs font-medium cursor-pointer"
              >
                Create File
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Save As Modal */}
      {showSaveAsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <form
            onSubmit={handleSaveAs}
            className="w-full max-w-md bg-[#1C2541] border border-[#3A506B] rounded-xl shadow-2xl overflow-hidden p-5"
          >
            <div className="flex items-center justify-between border-b border-[#3A506B]/60 pb-3 mb-4">
              <h3 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
                <Save className="w-4 h-4 text-[#5BC0DE]" />
                Save File As
              </h3>
              <button
                type="button"
                onClick={() => setShowSaveAsModal(false)}
                className="p-1 rounded hover:bg-[#3A506B]/60 text-slate-400 hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3">
              <label className="text-xs text-slate-300">Target File Path</label>
              <input
                type="text"
                value={saveAsPath}
                onChange={(e) => setSaveAsPath(e.target.value)}
                placeholder="e.g. backend/app/copy_of_module.py"
                className="w-full px-3 py-2 rounded-lg bg-[#1C2541] border border-[#3A506B] text-slate-100 text-xs font-mono focus:outline-hidden focus:border-[#5BC0DE]"
                autoFocus
              />
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowSaveAsModal(false)}
                className="px-3 py-1.5 rounded-lg border border-[#3A506B] hover:bg-[#3A506B]/60 text-slate-300 text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-lg bg-[#D97706] hover:bg-[#e6820e] text-white text-xs font-medium cursor-pointer"
              >
                Save Copy
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Open File Modal */}
      {showOpenFileModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-lg bg-[#1C2541] border border-[#3A506B] rounded-xl shadow-2xl overflow-hidden p-5">
            <div className="flex items-center justify-between border-b border-[#3A506B]/60 pb-3 mb-3">
              <h3 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
                <Search className="w-4 h-4 text-[#5BC0DE]" />
                Open File
              </h3>
              <button
                onClick={() => setShowOpenFileModal(false)}
                className="p-1 rounded hover:bg-[#3A506B]/60 text-slate-400 hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="relative mb-3">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
              <input
                type="text"
                value={fileSearchQuery}
                onChange={(e) => setFileSearchQuery(e.target.value)}
                placeholder="Search file in workspace..."
                className="w-full pl-9 pr-3 py-1.5 rounded-lg bg-[#1C2541] border border-[#3A506B] text-slate-100 text-xs font-mono focus:outline-hidden focus:border-[#5BC0DE]"
                autoFocus
              />
            </div>
            <button
              type="button"
              onClick={() => {
                setShowOpenFileModal(false);
                fileInputRef.current?.click();
              }}
              className="w-full mb-3 px-3 py-2 rounded-lg bg-[#1C2541]/60 border border-[#5BC0DE]/40 hover:bg-[#3A506B]/60 text-[#F4D6B0] text-xs font-medium flex items-center justify-center gap-2 cursor-pointer transition-colors shadow-xs"
            >
              <FolderPlus className="w-4 h-4 text-[#5BC0DE]" />
              <span>Open from this Computer (Browse PC...)</span>
            </button>
            <div className="max-h-60 overflow-y-auto space-y-1">
              {filteredWorkspaceFiles.length === 0 ? (
                <div className="text-center text-xs text-slate-500 py-6">No matching files found.</div>
              ) : (
                filteredWorkspaceFiles.map((filePath) => (
                  <button
                    key={filePath}
                    onClick={() => {
                      openFileByPath(filePath);
                      setShowOpenFileModal(false);
                      setActiveNav('ide');
                      setIdeTab('explorer');
                    }}
                    className="w-full text-left px-3 py-1.5 rounded-md hover:bg-[#3A506B]/60 text-xs font-mono text-slate-300 hover:text-[#5BC0DE] flex items-center gap-2 cursor-pointer transition-colors"
                  >
                    <File className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                    <span className="truncate">{filePath}</span>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* New Folder Modal */}
      {showNewFolderModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <form
            onSubmit={handleCreateNewFolder}
            className="w-full max-w-md bg-[#1C2541] border border-[#3A506B] rounded-xl shadow-2xl overflow-hidden p-5"
          >
            <div className="flex items-center justify-between border-b border-[#3A506B]/60 pb-3 mb-4">
              <h3 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
                <FolderPlus className="w-4 h-4 text-[#5BC0DE]" />
                Add Folder to Workspace
              </h3>
              <button
                type="button"
                onClick={() => setShowNewFolderModal(false)}
                className="p-1 rounded hover:bg-[#3A506B]/60 text-slate-400 hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3">
              <label className="text-xs text-slate-300">Folder Path</label>
              <input
                type="text"
                value={newFolderPath}
                onChange={(e) => setNewFolderPath(e.target.value)}
                placeholder="e.g. backend/app/modules/custom_test"
                className="w-full px-3 py-2 rounded-lg bg-[#1C2541] border border-[#3A506B] text-slate-100 text-xs font-mono focus:outline-hidden focus:border-[#5BC0DE]"
                autoFocus
              />
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowNewFolderModal(false)}
                className="px-3 py-1.5 rounded-lg border border-[#3A506B] hover:bg-[#3A506B]/60 text-slate-300 text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-lg bg-[#D97706] hover:bg-[#e6820e] text-white text-xs font-medium cursor-pointer"
              >
                Create Folder
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Find and Replace in Files Modal */}
      {showFindInFilesModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-2xl bg-[#1C2541] border border-[#3A506B] rounded-xl shadow-2xl overflow-hidden p-5 flex flex-col max-h-[85vh]">
            <div className="flex items-center justify-between border-b border-[#3A506B]/60 pb-3 mb-4 shrink-0">
              <h3 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
                <Search className="w-4 h-4 text-[#5BC0DE]" />
                {isReplaceInFiles ? 'Replace in Files' : 'Find in Files'}
              </h3>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsReplaceInFiles((prev) => !prev)}
                  className={`text-xs px-2 py-0.5 rounded border transition-colors cursor-pointer ${isReplaceInFiles
                    ? 'bg-[#1C2541]/80 text-[#F4D6B0] border-[#5BC0DE]/40'
                    : 'text-slate-400 border-[#3A506B] hover:text-slate-200'
                    }`}
                >
                  {isReplaceInFiles ? 'Switch to Find Only' : 'Enable Replace Mode'}
                </button>
                <button
                  onClick={() => setShowFindInFilesModal(false)}
                  className="p-1 rounded hover:bg-[#3A506B]/60 text-slate-400 hover:text-slate-200"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Inputs & Actions */}
            <form onSubmit={handleExecuteFindInFiles} className="space-y-3 shrink-0 mb-3">
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                  <input
                    type="text"
                    value={findFilesQuery}
                    onChange={(e) => setFindFilesQuery(e.target.value)}
                    placeholder="Search query in workspace (e.g. timeout, test_)..."
                    className="w-full pl-9 pr-12 py-1.5 rounded-lg bg-[#1C2541] border border-[#3A506B] text-slate-100 text-xs font-mono focus:outline-hidden focus:border-[#5BC0DE]"
                    autoFocus
                  />
                  <button
                    type="button"
                    onClick={() => setFindMatchCase((prev) => !prev)}
                    className={`absolute right-2 top-1/2 -translate-y-1/2 px-1.5 py-0.5 rounded text-[10px] font-mono border transition-colors cursor-pointer ${findMatchCase
                      ? 'bg-[#5BC0DE]/20 text-[#F4D6B0] border-[#5BC0DE]/50'
                      : 'text-slate-500 border-[#3A506B] hover:text-slate-300'
                      }`}
                    title="Match Case (Aa)"
                  >
                    Aa
                  </button>
                </div>
                <button
                  type="submit"
                  disabled={isSearchingFiles || !findFilesQuery.trim()}
                  className="px-4 py-1.5 rounded-lg bg-[#D97706] hover:bg-[#e6820e] disabled:opacity-40 text-white text-xs font-medium cursor-pointer transition-colors shrink-0"
                >
                  {isSearchingFiles ? 'Searching...' : 'Find All'}
                </button>
              </div>

              {isReplaceInFiles && (
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={replaceFilesQuery}
                    onChange={(e) => setReplaceFilesQuery(e.target.value)}
                    placeholder="Replacement text..."
                    className="flex-1 px-3 py-1.5 rounded-lg bg-[#1C2541] border border-[#3A506B] text-slate-100 text-xs font-mono focus:outline-hidden focus:border-[#5BC0DE]"
                  />
                  <button
                    type="button"
                    onClick={handleExecuteReplaceInFiles}
                    disabled={!findFilesQuery.trim() || findInFilesResults.length === 0}
                    className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 disabled:opacity-40 text-white text-xs font-medium cursor-pointer transition-colors shrink-0"
                  >
                    Replace All ({findInFilesResults.length})
                  </button>
                </div>
              )}
            </form>

            {searchSummaryMsg && (
              <div className="text-[11px] font-mono text-[#5BC0DE] mb-2 shrink-0">
                {searchSummaryMsg}
              </div>
            )}

            {/* Results List */}
            <div className="flex-1 overflow-y-auto border border-[#3A506B]/60 rounded-lg p-2 space-y-1 bg-[#0B132B]/40">
              {findInFilesResults.length === 0 ? (
                <div className="h-40 flex items-center justify-center text-xs text-slate-500">
                  {findFilesQuery ? 'No occurrences found.' : 'Enter a search term and press Find All (or Enter).'}
                </div>
              ) : (
                findInFilesResults.map((match, mIdx) => (
                  <button
                    key={mIdx}
                    onClick={() => {
                      openFileByPath(match.path);
                      setShowFindInFilesModal(false);
                      setActiveNav('ide');
                      setIdeTab('explorer');
                    }}
                    className="w-full text-left p-2 rounded hover:bg-[#3A506B]/80 transition-colors flex flex-col gap-0.5 cursor-pointer group border border-transparent hover:border-[#3A506B]"
                  >
                    <div className="flex items-center justify-between text-[11px] font-mono">
                      <span className="text-[#5BC0DE] font-medium group-hover:underline">
                        {match.path}:{match.line_number}
                      </span>
                    </div>
                    <div className="text-xs font-mono text-slate-300 truncate bg-[#1C2541]/60 px-2 py-0.5 rounded border border-[#3A506B]/60">
                      {match.line_content}
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Command Palette Modal */}
      {showCommandPaletteModal && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 bg-black/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-xl bg-[#1C2541] border border-[#3A506B] rounded-xl shadow-2xl overflow-hidden p-3 flex flex-col">
            <div className="relative mb-2">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[#5BC0DE] font-mono text-xs font-bold">{'>'}</span>
              <input
                type="text"
                value={commandPaletteQuery}
                onChange={(e) => setCommandPaletteQuery(e.target.value)}
                placeholder="Type a command to execute..."
                className="w-full pl-8 pr-3 py-2 rounded-lg bg-[#1C2541] border border-[#3A506B] text-slate-100 text-xs font-mono focus:outline-hidden focus:border-[#5BC0DE]"
                autoFocus
              />
            </div>
            <div className="max-h-72 overflow-y-auto space-y-0.5">
              {[
                { label: 'Canary: Run Backend Pytest Suite', shortcut: 'pytest', action: () => { setActiveNav('ide'); setIsTerminalOpen(true); setActiveTerminalTab('terminal'); runTerminalCommand('pytest'); } },
                { label: `Appearance: Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Theme`, action: toggleTheme },
                { label: 'View: Open Intelligence Dashboard', shortcut: 'Ctrl+Shift+D', action: () => setActiveNav('dashboard') },
                { label: 'View: Toggle Bottom Terminal Drawer', shortcut: 'Ctrl+`', action: () => { setActiveNav('ide'); setIsTerminalOpen((prev) => !prev); } },
                { label: 'View: Toggle Word Wrap', shortcut: 'Alt+Z', action: () => triggerEditorAction('toggleWordWrap') },
                { label: 'View: Open Explorer', shortcut: 'Ctrl+Shift+E', action: () => { setActiveNav('ide'); setIdeTab('explorer'); } },
                { label: 'View: Open Gemini Assistant Chat', shortcut: 'Ctrl+Shift+C', action: () => { setActiveNav('ide'); setIdeTab('chat'); } },
                { label: 'View: Open Live Canvas', shortcut: 'Ctrl+Shift+V', action: () => setActiveNav('canvas') },
                { label: 'View: Open Network Simulator', shortcut: 'Ctrl+Shift+N', action: () => setActiveNav('network') },
                { label: 'View: Open Projects & Environments', shortcut: 'Ctrl+Shift+P', action: () => setActiveNav('projects') },
                { label: 'View: Show Problems Panel', shortcut: 'Ctrl+Shift+M', action: () => { setActiveNav('ide'); setIsTerminalOpen(true); setActiveTerminalTab('problems'); } },
                { label: 'View: Show Output Stream', shortcut: 'Ctrl+Shift+U', action: () => { setActiveNav('ide'); setIsTerminalOpen(true); setActiveTerminalTab('output'); } },
                { label: 'File: New Text File', shortcut: 'Ctrl+N', action: handleNewTextFile },
                { label: 'File: Open File...', shortcut: 'Ctrl+O', action: () => setShowOpenFileModal(true) },
                { label: 'File: Save Active File', shortcut: 'Ctrl+S', action: () => activeFile && saveFile(activeFile.path) },
                { label: 'File: Save All Files', shortcut: 'Ctrl+K S', action: saveAllFiles },
                { label: 'File: Toggle Auto Save', action: () => setIsAutoSave((prev) => !prev) },
                { label: 'Edit: Find in Files', shortcut: 'Ctrl+Shift+F', action: () => { setIsReplaceInFiles(false); setShowFindInFilesModal(true); } },
                { label: 'Edit: Replace in Files', shortcut: 'Ctrl+Shift+H', action: () => { setIsReplaceInFiles(true); setShowFindInFilesModal(true); } },
                { label: 'Selection: Select All Occurrences', action: () => triggerEditorAction('selectAllOccurrences') },
                { label: 'Selection: Column Selection Mode Toggle', action: () => triggerEditorAction('toggleColumnSelection') },
                { label: 'Preferences: Open Project Settings', shortcut: 'Ctrl+,', action: () => setIsSettingsOpen(true) },
                { label: 'Preferences: Open Environment Manager', action: handleOpenEnv },
                { label: 'Chaos: Simulate 3.2s High Latency', action: () => { setActiveNav('ide'); setIsTerminalOpen(true); runTerminalCommand('chaos latency'); } },
                { label: 'Chaos: Simulate Network Offline Disconnect', action: () => { setActiveNav('ide'); setIsTerminalOpen(true); runTerminalCommand('chaos offline'); } },
              ]
                .filter((cmd) => cmd.label.toLowerCase().includes(commandPaletteQuery.toLowerCase()))
                .map((cmd, cIdx) => (
                  <button
                    key={cIdx}
                    onClick={() => {
                      setShowCommandPaletteModal(false);
                      setCommandPaletteQuery('');
                      cmd.action();
                    }}
                    className="w-full text-left px-3 py-2 rounded-md hover:bg-[#3A506B]/60 text-xs text-slate-200 hover:text-white flex items-center justify-between cursor-pointer transition-colors group"
                  >
                    <span>{cmd.label}</span>
                    {cmd.shortcut && (
                      <kbd className="px-2 py-0.5 rounded bg-[#3A506B]/80 border border-[#3A506B] font-mono text-[10px] text-slate-400 group-hover:text-[#5BC0DE]">
                        {cmd.shortcut}
                      </kbd>
                    )}
                  </button>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* Open View Modal */}
      {showOpenViewModal && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-24 bg-black/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-md bg-[#1C2541] border border-[#3A506B] rounded-xl shadow-2xl overflow-hidden p-4">
            <div className="flex items-center justify-between border-b border-[#3A506B]/60 pb-2 mb-3">
              <h3 className="text-xs font-semibold text-slate-100">Open View</h3>
              <button
                onClick={() => setShowOpenViewModal(false)}
                className="p-1 rounded hover:bg-[#3A506B]/60 text-slate-400 hover:text-slate-200"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="space-y-1">
              {[
                { label: 'Explorer', nav: 'ide', tab: 'explorer' },
                { label: 'Gemini Assistant Chat', nav: 'ide', tab: 'chat' },
                { label: 'Live Canvas', nav: 'canvas' },
                { label: 'Network Simulator', nav: 'network' },
                { label: 'Projects & Environments', nav: 'projects' },
                { label: 'Bottom Terminal Drawer', nav: 'ide', terminal: true },
              ].map((view, vIdx) => (
                <button
                  key={vIdx}
                  onClick={() => {
                    setShowOpenViewModal(false);
                    if (view.nav) setActiveNav(view.nav as any);
                    if (view.tab) setIdeTab(view.tab as any);
                    if (view.terminal) setIsTerminalOpen(true);
                  }}
                  className="w-full text-left px-3 py-2 rounded-md hover:bg-[#3A506B]/60 text-xs text-slate-300 hover:text-[#5BC0DE] flex items-center justify-between cursor-pointer transition-colors"
                >
                  <span>{view.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Go to Line/Column Modal */}
      {showGotoLineModal && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-24 bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-100">
          <div className="w-full max-w-md bg-[#1C2541] border border-[#3A506B] rounded-xl shadow-2xl overflow-hidden p-5 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-[#3A506B]/60 pb-3 mb-4">
              <h3 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
                <FileCode className="w-4 h-4 text-[#5BC0DE]" />
                Go to Line / Column
              </h3>
              <button
                onClick={() => setShowGotoLineModal(false)}
                className="p-1 rounded hover:bg-[#3A506B]/60 text-slate-400 hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleGotoLine}>
              <p className="text-xs text-slate-400 mb-2">
                Type a line number between 1 and 10000 to navigate to (e.g. <span className="text-[#5BC0DE] font-mono">42</span> or <span className="text-[#5BC0DE] font-mono">42:5</span>):
              </p>
              <div className="relative mb-4">
                <input
                  type="text"
                  autoFocus
                  value={gotoLineInput}
                  onChange={(e) => setGotoLineInput(e.target.value)}
                  placeholder="e.g. 15 or 15:8"
                  className="w-full px-3 py-2 bg-[#1C2541] border border-[#3A506B] rounded-lg text-slate-200 text-xs font-mono focus:outline-none focus:border-[#5BC0DE]"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowGotoLineModal(false)}
                  className="px-3 py-1.5 rounded-lg bg-[#3A506B]/60 hover:bg-[#3A506B] text-slate-300 text-xs font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg bg-[#D97706] hover:bg-[#e6820e] text-white text-xs font-medium cursor-pointer shadow-sm"
                >
                  Go to Line
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Go to Symbol in Workspace Modal */}
      {showSymbolModal && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-100">
          <div className="w-full max-w-xl bg-[#1C2541] border border-[#3A506B] rounded-xl shadow-2xl overflow-hidden p-5 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-[#3A506B]/60 pb-3 mb-4">
              <h3 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
                <Search className="w-4 h-4 text-[#5BC0DE]" />
                Go to Symbol in Workspace
              </h3>
              <button
                onClick={() => setShowSymbolModal(false)}
                className="p-1 rounded hover:bg-[#3A506B]/60 text-slate-400 hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSearchSymbols}>
              <div className="relative mb-3">
                <input
                  type="text"
                  autoFocus
                  value={symbolSearchQuery}
                  onChange={(e) => {
                    setSymbolSearchQuery(e.target.value);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleSearchSymbols();
                    }
                  }}
                  placeholder="Type symbol name (function, class, variable, method)..."
                  className="w-full pl-9 pr-24 py-2 bg-[#1C2541] border border-[#3A506B] rounded-lg text-slate-200 text-xs font-mono focus:outline-none focus:border-[#5BC0DE]"
                />
                <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
                <button
                  type="button"
                  onClick={() => handleSearchSymbols()}
                  className="absolute right-2 top-1.5 px-2.5 py-1 rounded bg-[#D97706]/80 hover:bg-[#D97706] text-white text-[10px] font-medium cursor-pointer"
                >
                  {isSearchingSymbols ? 'Searching...' : 'Search'}
                </button>
              </div>
            </form>

            <div className="max-h-72 overflow-y-auto space-y-1.5">
              {symbolResults.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-500">
                  {isSearchingSymbols
                    ? 'Searching symbols across project files...'
                    : symbolSearchQuery.trim()
                      ? 'No matching symbols found. Press Search or Enter to query.'
                      : 'Type a symbol name and press Enter to search across workspace files.'}
                </div>
              ) : (
                symbolResults.map((match, idx) => (
                  <button
                    key={idx}
                    onClick={() => {
                      openFileByPath(match.path);
                      revealLineInEditor(match.line_number, match.match_start + 1);
                      setShowSymbolModal(false);
                      setActiveNav('ide');
                    }}
                    className="w-full text-left p-2.5 rounded-lg bg-[#1C2541]/60 hover:bg-[#3A506B]/90 border border-[#3A506B]/60 hover:border-[#5BC0DE]/50 transition-all cursor-pointer group"
                  >
                    <div className="flex items-center justify-between text-[11px] text-slate-400 mb-1">
                      <span className="font-mono text-[#5BC0DE] font-medium group-hover:underline">
                        {match.path}
                      </span>
                      <span className="text-[10px] bg-[#3A506B]/60 px-1.5 py-0.5 rounded text-slate-400">
                        Line {match.line_number}
                      </span>
                    </div>
                    <div className="text-xs font-mono text-slate-300 truncate bg-[#0B132B]/60 px-2 py-1 rounded">
                      {match.line_content.trim()}
                    </div>
                  </button>
                ))
              )}
            </div>
            <div className="mt-4 pt-3 border-t border-[#3A506B]/80 flex justify-between items-center text-[11px] text-slate-500">
              <span>{symbolResults.length} match(es)</span>
              <button
                onClick={() => setShowSymbolModal(false)}
                className="px-3 py-1 rounded bg-[#3A506B]/60 hover:bg-[#3A506B] text-slate-300 text-xs font-medium cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Command Palette Modal */}
      {showCommandPaletteModal && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 bg-black/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-xl bg-[#1C2541] border border-[#3A506B] rounded-xl shadow-2xl overflow-hidden p-3 flex flex-col">
            <div className="relative mb-2">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[#5BC0DE] font-mono text-xs font-bold">{'>'}</span>
              <input
                type="text"
                value={commandPaletteQuery}
                onChange={(e) => setCommandPaletteQuery(e.target.value)}
                placeholder="Type a command to execute..."
                className="w-full pl-8 pr-3 py-2 rounded-lg bg-[#1C2541] border border-[#3A506B] text-slate-100 text-xs font-mono focus:outline-hidden focus:border-[#5BC0DE]"
                autoFocus
              />
            </div>
            <div className="max-h-72 overflow-y-auto space-y-0.5">
              {[
                { label: 'Canary: Run Backend Pytest Suite', shortcut: 'pytest', action: () => { setActiveNav('ide'); setIsTerminalOpen(true); setActiveTerminalTab('terminal'); runTerminalCommand('pytest'); } },
                { label: `Appearance: Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Theme`, action: toggleTheme },
                { label: 'View: Open Intelligence Dashboard', shortcut: 'Ctrl+Shift+D', action: () => setActiveNav('dashboard') },
                { label: 'View: Toggle Bottom Terminal Drawer', shortcut: 'Ctrl+`', action: () => { setActiveNav('ide'); setIsTerminalOpen((prev) => !prev); } },
                { label: 'View: Toggle Word Wrap', shortcut: 'Alt+Z', action: () => triggerEditorAction('toggleWordWrap') },
                { label: 'View: Open Explorer', shortcut: 'Ctrl+Shift+E', action: () => { setActiveNav('ide'); setIdeTab('explorer'); } },
                { label: 'View: Open Gemini Assistant Chat', shortcut: 'Ctrl+Shift+C', action: () => { setActiveNav('ide'); setIdeTab('chat'); } },
                { label: 'View: Open Live Canvas', shortcut: 'Ctrl+Shift+V', action: () => setActiveNav('canvas') },
                { label: 'View: Open Network Simulator', shortcut: 'Ctrl+Shift+N', action: () => setActiveNav('network') },
                { label: 'View: Open Projects & Environments', shortcut: 'Ctrl+Shift+P', action: () => setActiveNav('projects') },
                { label: 'View: Show Problems Panel', shortcut: 'Ctrl+Shift+M', action: () => { setActiveNav('ide'); setIsTerminalOpen(true); setActiveTerminalTab('problems'); } },
                { label: 'View: Show Output Stream', shortcut: 'Ctrl+Shift+U', action: () => { setActiveNav('ide'); setIsTerminalOpen(true); setActiveTerminalTab('output'); } },
                { label: 'File: New Text File', shortcut: 'Ctrl+N', action: handleNewTextFile },
                { label: 'File: Open File...', shortcut: 'Ctrl+O', action: () => setShowOpenFileModal(true) },
                { label: 'File: Save Active File', shortcut: 'Ctrl+S', action: () => activeFile && saveFile(activeFile.path) },
                { label: 'File: Save All Files', shortcut: 'Ctrl+K S', action: saveAllFiles },
                { label: 'File: Toggle Auto Save', action: () => setIsAutoSave((prev) => !prev) },
                { label: 'Edit: Find in Files', shortcut: 'Ctrl+Shift+F', action: () => { setIsReplaceInFiles(false); setShowFindInFilesModal(true); } },
                { label: 'Edit: Replace in Files', shortcut: 'Ctrl+Shift+H', action: () => { setIsReplaceInFiles(true); setShowFindInFilesModal(true); } },
                { label: 'Selection: Select All Occurrences', action: () => triggerEditorAction('selectAllOccurrences') },
                { label: 'Selection: Column Selection Mode Toggle', action: () => triggerEditorAction('toggleColumnSelection') },
                { label: 'Preferences: Open Project Settings', shortcut: 'Ctrl+,', action: () => setIsSettingsOpen(true) },
                { label: 'Preferences: Open Environment Manager', action: handleOpenEnv },
                { label: 'Chaos: Simulate 3.2s High Latency', action: () => { setActiveNav('ide'); setIsTerminalOpen(true); runTerminalCommand('chaos latency'); } },
                { label: 'Chaos: Simulate Network Offline Disconnect', action: () => { setActiveNav('ide'); setIsTerminalOpen(true); runTerminalCommand('chaos offline'); } },
              ]
                .filter((cmd) => cmd.label.toLowerCase().includes(commandPaletteQuery.toLowerCase()))
                .map((cmd, cIdx) => (
                  <button
                    key={cIdx}
                    onClick={() => {
                      setShowCommandPaletteModal(false);
                      setCommandPaletteQuery('');
                      cmd.action();
                    }}
                    className="w-full text-left px-3 py-2 rounded-md hover:bg-[#3A506B]/60 text-xs text-slate-200 hover:text-white flex items-center justify-between cursor-pointer transition-colors group"
                  >
                    <span>{cmd.label}</span>
                    {cmd.shortcut && (
                      <kbd className="px-2 py-0.5 rounded bg-[#3A506B]/80 border border-[#3A506B] font-mono text-[10px] text-slate-400 group-hover:text-[#5BC0DE]">
                        {cmd.shortcut}
                      </kbd>
                    )}
                  </button>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* Open View Modal */}
      {showOpenViewModal && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-24 bg-black/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-md bg-[#1C2541] border border-[#3A506B] rounded-xl shadow-2xl overflow-hidden p-4">
            <div className="flex items-center justify-between border-b border-[#3A506B]/60 pb-2 mb-3">
              <h3 className="text-xs font-semibold text-slate-100">Open View</h3>
              <button
                onClick={() => setShowOpenViewModal(false)}
                className="p-1 rounded hover:bg-[#3A506B]/60 text-slate-400 hover:text-slate-200"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="space-y-1">
              {[
                { label: 'Explorer', nav: 'ide', tab: 'explorer' },
                { label: 'Gemini Assistant Chat', nav: 'ide', tab: 'chat' },
                { label: 'Live Canvas', nav: 'canvas' },
                { label: 'Network Simulator', nav: 'network' },
                { label: 'Projects & Environments', nav: 'projects' },
                { label: 'Bottom Terminal Drawer', nav: 'ide', terminal: true },
              ].map((view, vIdx) => (
                <button
                  key={vIdx}
                  onClick={() => {
                    setShowOpenViewModal(false);
                    if (view.nav) setActiveNav(view.nav as any);
                    if (view.tab) setIdeTab(view.tab as any);
                    if (view.terminal) setIsTerminalOpen(true);
                  }}
                  className="w-full text-left px-3 py-2 rounded-md hover:bg-[#3A506B]/60 text-xs text-slate-300 hover:text-[#5BC0DE] flex items-center justify-between cursor-pointer transition-colors"
                >
                  <span>{view.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Go to Line/Column Modal */}
      {showGotoLineModal && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-24 bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-100">
          <div className="w-full max-w-md bg-[#1C2541] border border-[#3A506B] rounded-xl shadow-2xl overflow-hidden p-5 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-[#3A506B]/60 pb-3 mb-4">
              <h3 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
                <FileCode className="w-4 h-4 text-[#5BC0DE]" />
                Go to Line / Column
              </h3>
              <button
                onClick={() => setShowGotoLineModal(false)}
                className="p-1 rounded hover:bg-[#3A506B]/60 text-slate-400 hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleGotoLine}>
              <p className="text-xs text-slate-400 mb-2">
                Type a line number between 1 and 10000 to navigate to (e.g. <span className="text-[#5BC0DE] font-mono">42</span> or <span className="text-[#5BC0DE] font-mono">42:5</span>):
              </p>
              <div className="relative mb-4">
                <input
                  type="text"
                  autoFocus
                  value={gotoLineInput}
                  onChange={(e) => setGotoLineInput(e.target.value)}
                  placeholder="e.g. 15 or 15:8"
                  className="w-full px-3 py-2 bg-[#1C2541] border border-[#3A506B] rounded-lg text-slate-200 text-xs font-mono focus:outline-none focus:border-[#5BC0DE]"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowGotoLineModal(false)}
                  className="px-3 py-1.5 rounded-lg bg-[#3A506B]/60 hover:bg-[#3A506B] text-slate-300 text-xs font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg bg-[#D97706] hover:bg-[#e6820e] text-white text-xs font-medium cursor-pointer shadow-sm"
                >
                  Go to Line
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Go to Symbol in Workspace Modal */}
      {showSymbolModal && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-100">
          <div className="w-full max-w-xl bg-[#1C2541] border border-[#3A506B] rounded-xl shadow-2xl overflow-hidden p-5 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-[#3A506B]/60 pb-3 mb-4">
              <h3 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
                <Search className="w-4 h-4 text-[#5BC0DE]" />
                Go to Symbol in Workspace
              </h3>
              <button
                onClick={() => setShowSymbolModal(false)}
                className="p-1 rounded hover:bg-[#3A506B]/60 text-slate-400 hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSearchSymbols}>
              <div className="relative mb-3">
                <input
                  type="text"
                  autoFocus
                  value={symbolSearchQuery}
                  onChange={(e) => {
                    setSymbolSearchQuery(e.target.value);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleSearchSymbols();
                    }
                  }}
                  placeholder="Type symbol name (function, class, variable, method)..."
                  className="w-full pl-9 pr-24 py-2 bg-[#1C2541] border border-[#3A506B] rounded-lg text-slate-200 text-xs font-mono focus:outline-none focus:border-[#5BC0DE]"
                />
                <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
                <button
                  type="button"
                  onClick={() => handleSearchSymbols()}
                  className="absolute right-2 top-1.5 px-2.5 py-1 rounded bg-[#D97706]/80 hover:bg-[#D97706] text-white text-[10px] font-medium cursor-pointer"
                >
                  {isSearchingSymbols ? 'Searching...' : 'Search'}
                </button>
              </div>
            </form>

            <div className="max-h-72 overflow-y-auto space-y-1.5">
              {symbolResults.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-500">
                  {isSearchingSymbols
                    ? 'Searching symbols across project files...'
                    : symbolSearchQuery.trim()
                      ? 'No matching symbols found. Press Search or Enter to query.'
                      : 'Type a symbol name and press Enter to search across workspace files.'}
                </div>
              ) : (
                symbolResults.map((match, idx) => (
                  <button
                    key={idx}
                    onClick={() => {
                      openFileByPath(match.path);
                      revealLineInEditor(match.line_number, match.match_start + 1);
                      setShowSymbolModal(false);
                      setActiveNav('ide');
                    }}
                    className="w-full text-left p-2.5 rounded-lg bg-[#1C2541]/60 hover:bg-[#3A506B]/90 border border-[#3A506B]/60 hover:border-[#5BC0DE]/50 transition-all cursor-pointer group"
                  >
                    <div className="flex items-center justify-between text-[11px] text-slate-400 mb-1">
                      <span className="font-mono text-[#5BC0DE] font-medium group-hover:underline">
                        {match.path}
                      </span>
                      <span className="text-[10px] bg-[#3A506B]/60 px-1.5 py-0.5 rounded text-slate-400">
                        Line {match.line_number}
                      </span>
                    </div>
                    <div className="text-xs font-mono text-slate-300 truncate bg-[#0B132B]/60 px-2 py-1 rounded">
                      {match.line_content.trim()}
                    </div>
                  </button>
                ))
              )}
            </div>
            <div className="mt-4 pt-3 border-t border-[#3A506B]/80 flex justify-between items-center text-[11px] text-slate-500">
              <span>{symbolResults.length} match(es)</span>
              <button
                onClick={() => setShowSymbolModal(false)}
                className="px-3 py-1 rounded bg-[#3A506B]/60 hover:bg-[#3A506B] text-slate-300 text-xs font-medium cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Run & Debug Configurations Modal */}
      {showAddConfigModal && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-24 bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-100">
          <div className="w-full max-w-lg bg-[#1C2541] border border-[#3A506B] rounded-xl shadow-2xl overflow-hidden p-5 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-[#3A506B]/60 pb-3 mb-4">
              <h3 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
                <Sliders className="w-4 h-4 text-[#5BC0DE]" />
                Select Launch & Debug Configuration
              </h3>
              <button
                onClick={() => setShowAddConfigModal(false)}
                className="p-1 rounded hover:bg-[#3A506B]/60 text-slate-400 hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-2 mb-4">
              {[
                {
                  id: 'py-current',
                  name: 'Python: Current File (debugpy)',
                  desc: 'Run or debug the active Python file with full breakpoint and variable inspection',
                  action: () => {
                    setShowAddConfigModal(false);
                    startDebugging();
                  },
                },
                {
                  id: 'pytest-suite',
                  name: 'Python: Run All Pytest Tests',
                  desc: 'Execute complete backend pytest test suite in the Canary terminal drawer',
                  action: () => {
                    setShowAddConfigModal(false);
                    setActiveNav('ide');
                    setIsTerminalOpen(true);
                    setActiveTerminalTab('terminal');
                    runTerminalCommand('pytest');
                  },
                },
                {
                  id: 'canary-auto',
                  name: 'FaultNova: Autonomous Browser Exploration',
                  desc: 'Start autonomous AI exploratory session on target URL',
                  action: () => {
                    setShowAddConfigModal(false);
                    setActiveNav('canvas');
                  },
                },
                {
                  id: 'canary-latency',
                  name: 'FaultNova: High Latency Simulation (3.2s)',
                  desc: 'Inject artificial network latency and verify client-side graceful degradation',
                  action: () => {
                    setShowAddConfigModal(false);
                    setActiveNav('canvas');
                  },
                },
                {
                  id: 'canary-disconnect',
                  name: 'FaultNova: Offline Network Partition',
                  desc: 'Simulate connection drops and test offline state sync',
                  action: () => {
                    setShowAddConfigModal(false);
                    setActiveNav('canvas');
                  },
                },
              ].map((cfg) => (
                <button
                  key={cfg.id}
                  onClick={cfg.action}
                  className="w-full text-left p-3 rounded-lg bg-[#1C2541] hover:bg-[#3A506B]/80 border border-[#3A506B]/60 hover:border-[#5BC0DE]/50 transition-all cursor-pointer group"
                >
                  <div className="flex items-center justify-between text-xs font-medium text-slate-200 group-hover:text-[#5BC0DE] mb-1">
                    <span>{cfg.name}</span>
                    <Play className="w-3.5 h-3.5 opacity-60 group-hover:opacity-100 group-hover:text-[#5BC0DE]" />
                  </div>
                  <p className="text-[11px] text-slate-400 font-sans">{cfg.desc}</p>
                </button>
              ))}
            </div>
            <div className="flex justify-between items-center pt-3 border-t border-[#3A506B]/60 text-xs text-slate-500">
              <span>Config format: launch.json compatible</span>
              <button
                onClick={() => setShowAddConfigModal(false)}
                className="px-3 py-1 rounded bg-[#3A506B]/60 hover:bg-[#3A506B] text-slate-300 text-xs font-medium cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Breakpoint Configuration Modal (Conditional, Logpoint, Function) */}
      {showBpModal && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-24 bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-100">
          <div className="w-full max-w-md bg-[#1C2541] border border-[#3A506B] rounded-xl shadow-2xl overflow-hidden p-5 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-[#3A506B]/60 pb-3 mb-4">
              <h3 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
                <CircleDot className="w-4 h-4 text-rose-500" />
                {bpType === 'conditional'
                  ? 'Add Conditional Breakpoint'
                  : bpType === 'logpoint'
                    ? 'Add Logpoint'
                    : 'Add Function Breakpoint'}
              </h3>
              <button
                onClick={() => setShowBpModal(false)}
                className="p-1 rounded hover:bg-[#3A506B]/60 text-slate-400 hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const line = parseInt(bpLineInput, 10);
                if (!isNaN(line) && line > 0) {
                  addBreakpoint({
                    line,
                    type: bpType,
                    value: bpValueInput.trim(),
                  });
                  setShowBpModal(false);
                }
              }}
            >
              <div className="mb-3">
                <label className="block text-xs text-slate-400 mb-1">Target Line Number</label>
                <input
                  type="number"
                  min="1"
                  autoFocus
                  value={bpLineInput}
                  onChange={(e) => setBpLineInput(e.target.value)}
                  placeholder="e.g. 25"
                  className="w-full px-3 py-2 bg-[#1C2541] border border-[#3A506B] rounded-lg text-slate-200 text-xs font-mono focus:outline-none focus:border-rose-500"
                />
              </div>
              <div className="mb-4">
                <label className="block text-xs text-slate-400 mb-1">
                  {bpType === 'conditional'
                    ? 'Expression condition (e.g. x > 10 or user.is_authenticated)'
                    : bpType === 'logpoint'
                      ? 'Message to log (e.g. Processing item: {item.id})'
                      : 'Function name to break on (e.g. handle_request)'}
                </label>
                <input
                  type="text"
                  value={bpValueInput}
                  onChange={(e) => setBpValueInput(e.target.value)}
                  placeholder={
                    bpType === 'conditional'
                      ? 'e.g. count > 5'
                      : bpType === 'logpoint'
                        ? 'e.g. Request received from {client_ip}'
                        : 'e.g. execute_canary_test'
                  }
                  className="w-full px-3 py-2 bg-[#1C2541] border border-[#3A506B] rounded-lg text-slate-200 text-xs font-mono focus:outline-none focus:border-rose-500"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowBpModal(false)}
                  className="px-3 py-1.5 rounded-lg bg-[#3A506B]/60 hover:bg-[#3A506B] text-slate-300 text-xs font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-medium cursor-pointer shadow-sm"
                >
                  Set Breakpoint
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Install Additional Debuggers Modal */}
      {showInstallDebuggersModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-100">
          <div className="w-full max-w-lg bg-[#1C2541] border border-[#3A506B] rounded-xl shadow-2xl overflow-hidden p-6 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-[#3A506B]/60 pb-3 mb-4">
              <h3 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
                <Bug className="w-4 h-4 text-[#5BC0DE]" />
                Installed & Available Debuggers
              </h3>
              <button
                onClick={() => setShowInstallDebuggersModal(false)}
                className="p-1 rounded hover:bg-[#3A506B]/60 text-slate-400 hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-400 mb-4 leading-relaxed">
              FaultNova includes integrated debug adapters for Python, Pytest, and fault simulation suites.
            </p>
            <div className="space-y-2.5 mb-5">
              {[
                {
                  name: 'Python Debugger (debugpy)',
                  status: 'Active',
                  version: 'v1.8.1',
                  desc: 'Standard DAP adapter supporting stepping, call stack, breakpoints, and local watch evaluation.',
                },
                {
                  name: 'Canary Chaos Fault Injector Debugger',
                  status: 'Active',
                  version: 'v1.0.0',
                  desc: 'Simulates network latency faults, HTTP status mutations, and offline packet loss.',
                },
                {
                  name: 'Pytest Test Discovery & Runner',
                  status: 'Active',
                  version: 'v8.3.4',
                  desc: 'Auto-discovers tests across tests/backend and executes assertion diagnostics.',
                },
                {
                  name: 'Chrome DevTools / V8 Protocol Inspector',
                  status: 'Available',
                  version: 'v1.2.0',
                  desc: 'Attaches to browser canvas instances for client-side DOM and JS execution inspection.',
                },
              ].map((dbg, dIdx) => (
                <div
                  key={dIdx}
                  className="p-3 bg-[#1C2541] border border-[#3A506B]/60 rounded-lg flex items-start justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs font-medium text-slate-200">{dbg.name}</span>
                      <span className="text-[10px] font-mono text-slate-500">{dbg.version}</span>
                    </div>
                    <p className="text-[11px] text-slate-400">{dbg.desc}</p>
                  </div>
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded font-medium whitespace-nowrap ${dbg.status === 'Active'
                      ? 'bg-[#5BC0DE]/10 text-[#5BC0DE] border border-[#5BC0DE]/20'
                      : 'bg-[#3A506B]/60 text-slate-400'
                      }`}
                  >
                    {dbg.status}
                  </span>
                </div>
              ))}
            </div>
            <div className="flex justify-end">
              <button
                onClick={() => setShowInstallDebuggersModal(false)}
                className="px-4 py-1.5 rounded-lg bg-[#D97706] hover:bg-[#e6820e] text-white text-xs font-medium cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Run Task Modal */}
      {showRunTaskModal && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-24 bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-100">
          <div className="w-full max-w-lg bg-[#1C2541] border border-[#3A506B] rounded-xl shadow-2xl overflow-hidden p-5 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-[#3A506B]/60 pb-3 mb-4">
              <h3 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
                <Terminal className="w-4 h-4 text-[#5BC0DE]" />
                Select Task to Run
              </h3>
              <button
                onClick={() => setShowRunTaskModal(false)}
                className="p-1 rounded hover:bg-[#3A506B]/60 text-slate-400 hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-2 mb-4">
              {[
                {
                  name: 'build: frontend',
                  command: 'npm --prefix frontend run build',
                  type: 'build',
                  desc: 'Execute TypeScript compiler and Vite production asset packager',
                },
                {
                  name: 'test: backend pytest',
                  command: 'pytest -v',
                  type: 'test',
                  desc: 'Run complete backend test suite across authentication, projects, and canary models',
                },
                {
                  name: 'dev: fastapi server',
                  command: 'uvicorn app.main:app --reload',
                  type: 'server',
                  desc: 'Start FastAPI development server with hot-reloading',
                },
                {
                  name: 'canary: autonomous exploration',
                  command: 'python -m worker.canary_agent',
                  type: 'canary',
                  desc: 'Launch AI autonomous crawler agent against target application URL',
                },
                {
                  name: 'clean: cache and pycache',
                  command: 'find . -name "*.pyc" -delete',
                  type: 'clean',
                  desc: 'Clean compilation caches, pytest caches, and temporary files',
                },
              ].map((task, tIdx) => (
                <button
                  key={tIdx}
                  onClick={() => {
                    setShowRunTaskModal(false);
                    runTask(task.name, task.command);
                  }}
                  className="w-full text-left p-3 rounded-lg bg-[#1C2541] hover:bg-[#3A506B]/80 border border-[#3A506B]/60 hover:border-[#5BC0DE]/50 transition-all cursor-pointer group"
                >
                  <div className="flex items-center justify-between text-xs font-medium text-slate-200 group-hover:text-[#5BC0DE] mb-1">
                    <span className="font-mono">{task.name}</span>
                    <Play className="w-3.5 h-3.5 opacity-60 group-hover:opacity-100 group-hover:text-[#5BC0DE]" />
                  </div>
                  <div className="flex items-center justify-between">
                    <p className="text-[11px] text-slate-400">{task.desc}</p>
                    <span className="text-[10px] font-mono text-[#5BC0DE] bg-[#0B132B] px-1.5 py-0.5 rounded border border-[#3A506B]/80">
                      {task.command}
                    </span>
                  </div>
                </button>
              ))}
            </div>
            <div className="flex justify-between items-center pt-3 border-t border-[#3A506B]/60 text-xs text-slate-500">
              <span>Configured from tasks.json</span>
              <button
                onClick={() => setShowRunTaskModal(false)}
                className="px-3 py-1 rounded bg-[#3A506B]/60 hover:bg-[#3A506B] text-slate-300 text-xs font-medium cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Show Running Tasks Modal */}
      {showRunningTasksModal && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-24 bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-100">
          <div className="w-full max-w-lg bg-[#1C2541] border border-[#3A506B] rounded-xl shadow-2xl overflow-hidden p-5 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-[#3A506B]/60 pb-3 mb-4">
              <h3 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
                <Terminal className="w-4 h-4 text-[#5BC0DE]" />
                Running Terminal Tasks ({runningTasks.length})
              </h3>
              <button
                onClick={() => setShowRunningTasksModal(false)}
                className="p-1 rounded hover:bg-[#3A506B]/60 text-slate-400 hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-2 mb-4">
              {runningTasks.length === 0 ? (
                <div className="text-center py-6 text-xs text-slate-500">
                  No background tasks currently active.
                </div>
              ) : (
                runningTasks.map((t) => (
                  <div
                    key={t.id}
                    className="p-3 bg-[#1C2541] border border-[#3A506B]/60 rounded-lg flex items-center justify-between"
                  >
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="w-2 h-2 rounded-full bg-[#5BC0DE] animate-pulse" />
                        <span className="text-xs font-mono font-medium text-slate-200">{t.name}</span>
                        <span className="text-[10px] text-slate-500">Started {t.startedAt}</span>
                      </div>
                      <span className="text-[10px] font-mono text-slate-400">{t.command}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => restartTask(t.id)}
                        className="px-2 py-1 rounded bg-[#3A506B]/60 hover:bg-[#3A506B] text-slate-300 text-[10px] cursor-pointer"
                        title="Restart task"
                      >
                        Restart
                      </button>
                      <button
                        onClick={() => terminateTask(t.id)}
                        className="px-2 py-1 rounded bg-rose-600/20 hover:bg-rose-600/40 text-rose-300 border border-rose-500/30 text-[10px] cursor-pointer"
                        title="Terminate task"
                      >
                        Terminate
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
            <div className="flex justify-end pt-3 border-t border-[#3A506B]/60">
              <button
                onClick={() => setShowRunningTasksModal(false)}
                className="px-4 py-1.5 rounded-lg bg-[#D97706] hover:bg-[#e6820e] text-white text-xs font-medium cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Configure Tasks Modal */}
      {showConfigureTasksModal && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-24 bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-100">
          <div className="w-full max-w-lg bg-[#1C2541] border border-[#3A506B] rounded-xl shadow-2xl overflow-hidden p-5 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-[#3A506B]/60 pb-3 mb-4">
              <h3 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
                <Sliders className="w-4 h-4 text-[#5BC0DE]" />
                Configure Tasks (tasks.json)
              </h3>
              <button
                onClick={() => setShowConfigureTasksModal(false)}
                className="p-1 rounded hover:bg-[#3A506B]/60 text-slate-400 hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-400 mb-3 leading-relaxed">
              Choose a task configuration template to scaffold or edit in the workspace:
            </p>
            <div className="space-y-2 mb-4">
              {[
                { name: 'npm: Frontend Scripts', desc: 'Runs build, test, and preview npm lifecycle scripts' },
                { name: 'pytest: Python Test Suite', desc: 'Discovers and executes backend tests with coverage analysis' },
                { name: 'canary: Chaos Injection Task', desc: 'Orchestrates artificial network faults, delays, and packet drop' },
                { name: 'docker: Container Orchestration', desc: 'Builds and runs local FaultNova docker image' },
              ].map((template, idx) => (
                <button
                  key={idx}
                  onClick={() => {
                    setShowConfigureTasksModal(false);
                    setActiveNav('ide');
                    setIsTerminalOpen(true);
                    setActiveTerminalTab('terminal');
                    addTerminalOutput(`[TASKS] Scaffolding template: ${template.name}... Configured.`);
                  }}
                  className="w-full text-left p-2.5 rounded-lg bg-[#1C2541] hover:bg-[#3A506B]/80 border border-[#3A506B]/60 hover:border-[#5BC0DE]/50 transition-all cursor-pointer group"
                >
                  <div className="text-xs font-medium text-slate-200 group-hover:text-[#5BC0DE] mb-0.5">
                    {template.name}
                  </div>
                  <div className="text-[11px] text-slate-400">{template.desc}</div>
                </button>
              ))}
            </div>
            <div className="flex justify-end pt-3 border-t border-[#3A506B]/60">
              <button
                onClick={() => setShowConfigureTasksModal(false)}
                className="px-3 py-1 rounded bg-[#3A506B]/60 hover:bg-[#3A506B] text-slate-300 text-xs font-medium cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Configure Default Build Task Modal */}
      {showConfigureBuildTaskModal && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-24 bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-100">
          <div className="w-full max-w-md bg-[#1C2541] border border-[#3A506B] rounded-xl shadow-2xl overflow-hidden p-5 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-[#3A506B]/60 pb-3 mb-4">
              <h3 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
                <Sliders className="w-4 h-4 text-[#5BC0DE]" />
                Select Default Build Task (Ctrl+Shift+B)
              </h3>
              <button
                onClick={() => setShowConfigureBuildTaskModal(false)}
                className="p-1 rounded hover:bg-[#3A506B]/60 text-slate-400 hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-2 mb-4">
              {[
                { name: 'npm: build (Frontend Production)', cmd: 'npm --prefix frontend run build', isDefault: true },
                { name: 'pytest: Run Full Test Suite', cmd: 'pytest -v', isDefault: false },
                { name: 'python: Build Package Distribution', cmd: 'python -m build', isDefault: false },
              ].map((bTask, bIdx) => (
                <button
                  key={bIdx}
                  onClick={() => {
                    setShowConfigureBuildTaskModal(false);
                    setActiveNav('ide');
                    setIsTerminalOpen(true);
                    setActiveTerminalTab('terminal');
                    addTerminalOutput(`[BUILD] Set "${bTask.name}" as default build task (Ctrl+Shift+B).`);
                  }}
                  className="w-full text-left p-3 rounded-lg bg-[#1C2541] hover:bg-[#3A506B]/80 border border-[#3A506B]/60 hover:border-[#5BC0DE]/50 transition-all cursor-pointer flex items-center justify-between group"
                >
                  <div>
                    <div className="text-xs font-medium text-slate-200 group-hover:text-[#5BC0DE] mb-0.5">
                      {bTask.name}
                    </div>
                    <div className="text-[10px] font-mono text-slate-400">{bTask.cmd}</div>
                  </div>
                  {bTask.isDefault && (
                    <span className="text-[10px] bg-[#5BC0DE]/10 text-[#5BC0DE] border border-[#5BC0DE]/20 px-2 py-0.5 rounded">
                      Default
                    </span>
                  )}
                </button>
              ))}
            </div>
            <div className="flex justify-end pt-3 border-t border-[#3A506B]/60">
              <button
                onClick={() => setShowConfigureBuildTaskModal(false)}
                className="px-3 py-1 rounded bg-[#3A506B]/60 hover:bg-[#3A506B] text-slate-300 text-xs font-medium cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Keyboard Shortcuts Modal */}
      {showShortcutsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-md bg-[#1C2541] border border-[#3A506B] rounded-xl shadow-2xl overflow-hidden p-5">
            <div className="flex items-center justify-between border-b border-[#3A506B]/60 pb-3 mb-4">
              <h3 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
                <Keyboard className="w-4 h-4 text-[#5BC0DE]" />
                Keyboard Shortcuts
              </h3>
              <button
                onClick={() => setShowShortcutsModal(false)}
                className="p-1 rounded hover:bg-[#3A506B]/60 text-slate-400 hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between py-1 border-b border-[#3A506B]/60">
                <span className="text-slate-300">New Text File</span>
                <kbd className="px-2 py-0.5 rounded bg-[#3A506B]/60 border border-[#3A506B] font-mono text-[10px] text-[#5BC0DE]">Ctrl+N</kbd>
              </div>
              <div className="flex justify-between py-1 border-b border-[#3A506B]/60">
                <span className="text-slate-300">Open File</span>
                <kbd className="px-2 py-0.5 rounded bg-[#3A506B]/60 border border-[#3A506B] font-mono text-[10px] text-[#5BC0DE]">Ctrl+O</kbd>
              </div>
              <div className="flex justify-between py-1 border-b border-[#3A506B]/60">
                <span className="text-slate-300">Save active file</span>
                <kbd className="px-2 py-0.5 rounded bg-[#3A506B]/60 border border-[#3A506B] font-mono text-[10px] text-[#5BC0DE]">Ctrl+S</kbd>
              </div>
              <div className="flex justify-between py-1 border-b border-[#3A506B]/60">
                <span className="text-slate-300">Save As</span>
                <kbd className="px-2 py-0.5 rounded bg-[#3A506B]/60 border border-[#3A506B] font-mono text-[10px] text-[#5BC0DE]">Ctrl+Shift+S</kbd>
              </div>
              <div className="flex justify-between py-1 border-b border-[#3A506B]/60">
                <span className="text-slate-300">Save All Files</span>
                <kbd className="px-2 py-0.5 rounded bg-[#3A506B]/60 border border-[#3A506B] font-mono text-[10px] text-[#5BC0DE]">Ctrl+K S</kbd>
              </div>
              <div className="flex justify-between py-1 border-b border-[#3A506B]/60">
                <span className="text-slate-300">Close active editor</span>
                <kbd className="px-2 py-0.5 rounded bg-[#3A506B]/60 border border-[#3A506B] font-mono text-[10px] text-[#5BC0DE]">Ctrl+F4</kbd>
              </div>
              <div className="flex justify-between py-1 border-b border-[#3A506B]/60">
                <span className="text-slate-300">Close Folder</span>
                <kbd className="px-2 py-0.5 rounded bg-[#3A506B]/60 border border-[#3A506B] font-mono text-[10px] text-[#5BC0DE]">Ctrl+K F</kbd>
              </div>
              <div className="flex justify-between py-1 border-b border-[#3A506B]/60">
                <span className="text-slate-300">Toggle bottom terminal</span>
                <kbd className="px-2 py-0.5 rounded bg-[#3A506B]/60 border border-[#3A506B] font-mono text-[10px] text-[#5BC0DE]">Ctrl+`</kbd>
              </div>
            </div>
            <div className="mt-5 flex justify-end">
              <button
                onClick={() => setShowShortcutsModal(false)}
                className="px-4 py-1.5 rounded-lg bg-[#D97706] hover:bg-[#e6820e] text-white text-xs font-medium cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* About Modal */}
      {showAboutModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-lg bg-[#1C2541] border border-[#3A506B] rounded-xl shadow-2xl overflow-hidden p-6">
            <div className="flex items-center justify-between border-b border-[#3A506B]/60 pb-3 mb-4">
              <h3 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#5BC0DE]" />
                FaultNova
              </h3>
              <button
                onClick={() => setShowAboutModal(false)}
                className="p-1 rounded hover:bg-[#3A506B]/60 text-slate-400 hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed mb-3">
              FaultNova combines AI-powered autonomous browser testing, network failure simulation, synchronization verification, and a developer IDE with built-in Monaco Editor and Gemini Assistant.
            </p>
            <div className="p-3 bg-[#1C2541] border border-[#3A506B]/60 rounded-lg text-xs space-y-1 font-mono text-slate-400 mb-4">
              <div>Version: <span className="text-[#5BC0DE]">1.0.0</span></div>
              <div>Gemini Model: <span className="text-[#5BC0DE]">{chatStatus?.model || 'gemini-3.5-flash-lite'}</span></div>
              <div>Backend Status: <span className="text-[#5BC0DE]">Connected</span></div>
              <div>Stack: <span className="text-slate-300">FastAPI, SQLAlchemy 2, React 19, Monaco Editor</span></div>
            </div>
            <div className="flex justify-end">
              <button
                onClick={() => setShowAboutModal(false)}
                className="px-4 py-1.5 rounded-lg bg-[#D97706] hover:bg-[#e6820e] text-white text-xs font-medium cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Welcome Modal */}
      {showWelcomeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-100">
          <div className="w-full max-w-2xl bg-[#1C2541] border border-[#3A506B] rounded-xl shadow-2xl overflow-hidden p-6 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-[#3A506B]/60 pb-3 mb-4">
              <h3 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#5BC0DE]" />
                Welcome to FaultNova
              </h3>
              <button
                onClick={() => setShowWelcomeModal(false)}
                className="p-1 rounded hover:bg-[#3A506B]/60 text-slate-400 hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed mb-4">
              An agentic AI development environment integrating Monaco Editor, autonomous browser chaos exploration, artificial latency injection, and Gemini assistance.
            </p>
            <div className="grid grid-cols-2 gap-3 mb-5">
              {[
                {
                  title: 'Projects & Targets',
                  desc: 'Configure target web application URLs and allowed domain security boundaries.',
                  action: () => {
                    setShowWelcomeModal(false);
                    setActiveNav('projects');
                  },
                },
                {
                  title: 'Monaco Developer IDE',
                  desc: 'Full-featured code editor with syntax highlighting, multi-cursor, and breakpoints.',
                  action: () => {
                    setShowWelcomeModal(false);
                    setActiveNav('ide');
                    setIdeTab('explorer');
                  },
                },
                {
                  title: 'Autonomous Browser Canary',
                  desc: 'AI browser automation agent testing application flows and synchronization.',
                  action: () => {
                    setShowWelcomeModal(false);
                    setActiveNav('canvas');
                  },
                },
                {
                  title: 'Gemini AI Assistant',
                  desc: 'Ask Gemini about your codebase, active files, and autonomous test runs.',
                  action: () => {
                    setShowWelcomeModal(false);
                    setActiveNav('ide');
                    setIdeTab('chat');
                  },
                },
              ].map((card, idx) => (
                <button
                  key={idx}
                  onClick={card.action}
                  className="text-left p-3 rounded-lg bg-[#1C2541] border border-[#3A506B]/60 hover:border-[#5BC0DE]/50 hover:bg-[#3A506B]/80 transition-all cursor-pointer group"
                >
                  <div className="text-xs font-medium text-slate-200 group-hover:text-[#5BC0DE] mb-1">
                    {card.title}
                  </div>
                  <div className="text-[11px] text-slate-400 leading-relaxed">{card.desc}</div>
                </button>
              ))}
            </div>
            <div className="flex justify-between items-center pt-3 border-t border-[#3A506B]/60 text-xs text-slate-500">
              <span>Quick open: Ctrl+P | Command palette: Ctrl+Shift+P</span>
              <button
                onClick={() => setShowWelcomeModal(false)}
                className="px-4 py-1.5 rounded-lg bg-[#D97706] hover:bg-[#e6820e] text-white text-xs font-medium cursor-pointer"
              >
                Get Started
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Editor Playground Modal */}
      {showPlaygroundModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-100">
          <div className="w-full max-w-xl bg-[#1C2541] border border-[#3A506B] rounded-xl shadow-2xl overflow-hidden p-6 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-[#3A506B]/60 pb-3 mb-4">
              <h3 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
                <FileCode className="w-4 h-4 text-[#5BC0DE]" />
                Monaco Editor Playground
              </h3>
              <button
                onClick={() => setShowPlaygroundModal(false)}
                className="p-1 rounded hover:bg-[#3A506B]/60 text-slate-400 hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3 mb-5 text-xs">
              <div className="p-3 bg-[#1C2541] border border-[#3A506B]/60 rounded-lg">
                <span className="font-semibold text-[#5BC0DE]">1. Multi-Cursor Editing</span>
                <p className="text-slate-400 text-[11px] mt-1">
                  Hold <kbd className="px-1.5 py-0.5 rounded bg-[#3A506B]/60 text-slate-300 font-mono text-[10px]">Ctrl+Alt+Down</kbd> or <kbd className="px-1.5 py-0.5 rounded bg-[#3A506B]/60 text-slate-300 font-mono text-[10px]">Ctrl+D</kbd> to add multiple cursors across lines.
                </p>
              </div>
              <div className="p-3 bg-[#1C2541] border border-[#3A506B]/60 rounded-lg">
                <span className="font-semibold text-[#5BC0DE]">2. Interactive Breakpoints</span>
                <p className="text-slate-400 text-[11px] mt-1">
                  Click the margin to the left of any line number (or press <kbd className="px-1.5 py-0.5 rounded bg-[#3A506B]/60 text-slate-300 font-mono text-[10px]">F9</kbd>) to drop glowing breakpoints.
                </p>
              </div>
              <div className="p-3 bg-[#1C2541] border border-[#3A506B]/60 rounded-lg">
                <span className="font-semibold text-[#5BC0DE]">3. Fast Line Manipulation</span>
                <p className="text-slate-400 text-[11px] mt-1">
                  Use <kbd className="px-1.5 py-0.5 rounded bg-[#3A506B]/60 text-slate-300 font-mono text-[10px]">Alt+Up/Down</kbd> to move lines, and <kbd className="px-1.5 py-0.5 rounded bg-[#3A506B]/60 text-slate-300 font-mono text-[10px]">Shift+Alt+Up/Down</kbd> to duplicate lines.
                </p>
              </div>
              <div className="p-3 bg-[#1C2541] border border-[#3A506B]/60 rounded-lg">
                <span className="font-semibold text-[#5BC0DE]">4. Go to Line & Symbols</span>
                <p className="text-slate-400 text-[11px] mt-1">
                  Press <kbd className="px-1.5 py-0.5 rounded bg-[#3A506B]/60 text-slate-300 font-mono text-[10px]">Ctrl+G</kbd> to jump to line numbers and <kbd className="px-1.5 py-0.5 rounded bg-[#3A506B]/60 text-slate-300 font-mono text-[10px]">Ctrl+T</kbd> to locate workspace symbols.
                </p>
              </div>
            </div>
            <div className="flex justify-end">
              <button
                onClick={() => setShowPlaygroundModal(false)}
                className="px-4 py-1.5 rounded-lg bg-[#D97706] hover:bg-[#e6820e] text-white text-xs font-medium cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Open Walkthrough Modal */}
      {showWalkthroughModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-100">
          <div className="w-full max-w-xl bg-[#1C2541] border border-[#3A506B] rounded-xl shadow-2xl overflow-hidden p-6 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-[#3A506B]/60 pb-3 mb-4">
              <h3 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#5BC0DE]" />
                FaultNova Walkthrough
              </h3>
              <button
                onClick={() => setShowWalkthroughModal(false)}
                className="p-1 rounded hover:bg-[#3A506B]/60 text-slate-400 hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3 mb-5 text-xs text-slate-300">
              <div className="flex items-start gap-3 p-3 bg-[#1C2541] border border-[#3A506B]/60 rounded-lg">
                <span className="flex items-center justify-center w-5 h-5 rounded-full bg-[#D97706] text-white text-[11px] font-bold shrink-0">1</span>
                <div>
                  <div className="font-semibold text-slate-100 mb-0.5">Target Registration & SSRF Safe Guard</div>
                  <div className="text-[11px] text-slate-400">Add a project with its target URL and authorized domain list. Cloud metadata IP ranges are strictly filtered.</div>
                </div>
              </div>
              <div className="flex items-start gap-3 p-3 bg-[#1C2541] border border-[#3A506B]/60 rounded-lg">
                <span className="flex items-center justify-center w-5 h-5 rounded-full bg-[#D97706] text-white text-[11px] font-bold shrink-0">2</span>
                <div>
                  <div className="font-semibold text-slate-100 mb-0.5">Autonomous Browser Exploration</div>
                  <div className="text-[11px] text-slate-400">Launch the AI exploration agent in Live Canvas. The agent maps user paths, forms, and network requests.</div>
                </div>
              </div>
              <div className="flex items-start gap-3 p-3 bg-[#1C2541] border border-[#3A506B]/60 rounded-lg">
                <span className="flex items-center justify-center w-5 h-5 rounded-full bg-[#D97706] text-white text-[11px] font-bold shrink-0">3</span>
                <div>
                  <div className="font-semibold text-slate-100 mb-0.5">Chaos Fault Injection</div>
                  <div className="text-[11px] text-slate-400">Trigger simulated 3.2s network latency or offline network partition to verify application resilience.</div>
                </div>
              </div>
              <div className="flex items-start gap-3 p-3 bg-[#1C2541] border border-[#3A506B]/60 rounded-lg">
                <span className="flex items-center justify-center w-5 h-5 rounded-full bg-[#D97706] text-white text-[11px] font-bold shrink-0">4</span>
                <div>
                  <div className="font-semibold text-slate-100 mb-0.5">Code Fixes & AI Chat</div>
                  <div className="text-[11px] text-slate-400">Write test fixes in the Monaco Editor and ask Gemini with attached file context to review your changes.</div>
                </div>
              </div>
            </div>
            <div className="flex justify-end">
              <button
                onClick={() => setShowWalkthroughModal(false)}
                className="px-4 py-1.5 rounded-lg bg-[#D97706] hover:bg-[#e6820e] text-white text-xs font-medium cursor-pointer"
              >
                Got It
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Provide Feedback Modal */}
      {showFeedbackModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-100">
          <div className="w-full max-w-md bg-[#1C2541] border border-[#3A506B] rounded-xl shadow-2xl overflow-hidden p-6 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-[#3A506B]/60 pb-3 mb-4">
              <h3 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#5BC0DE]" />
                Provide Feedback
              </h3>
              <button
                onClick={() => {
                  setShowFeedbackModal(false);
                  setFeedbackSubmitted(false);
                }}
                className="p-1 rounded hover:bg-[#3A506B]/60 text-slate-400 hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {feedbackSubmitted ? (
              <div className="text-center py-6">
                <Check className="w-10 h-10 text-[#5BC0DE] mx-auto mb-2" />
                <h4 className="text-sm font-medium text-slate-100 mb-1">Thank you for your feedback!</h4>
                <p className="text-xs text-slate-400 mb-4">Your input helps improve FaultNova.</p>
                <button
                  onClick={() => {
                    setShowFeedbackModal(false);
                    setFeedbackSubmitted(false);
                  }}
                  className="px-4 py-1.5 rounded-lg bg-[#D97706] hover:bg-[#e6820e] text-white text-xs font-medium cursor-pointer"
                >
                  Close
                </button>
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (feedbackComment.trim()) {
                    setFeedbackSubmitted(true);
                    setFeedbackComment('');
                    addTerminalOutput('[FEEDBACK] Submitted feedback response. Thank you!');
                  }
                }}
              >
                <div className="mb-3">
                  <label className="block text-xs text-slate-400 mb-1">Category</label>
                  <div className="flex gap-2">
                    {(['feature', 'bug', 'general'] as const).map((cat) => (
                      <button
                        type="button"
                        key={cat}
                        onClick={() => setFeedbackCategory(cat)}
                        className={`flex-1 py-1.5 text-xs rounded-lg border capitalize cursor-pointer transition-colors ${feedbackCategory === cat
                          ? 'bg-[#D97706]/20 border-[#5BC0DE] text-[#F4D6B0] font-medium'
                          : 'bg-[#1C2541] border-[#3A506B] text-slate-400 hover:text-slate-200'
                          }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="mb-4">
                  <label className="block text-xs text-slate-400 mb-1">Your Feedback or Feature Request</label>
                  <textarea
                    rows={4}
                    value={feedbackComment}
                    onChange={(e) => setFeedbackComment(e.target.value)}
                    placeholder="Tell us what you loved, what felt clunky, or what you would like to see..."
                    className="w-full px-3 py-2 bg-[#1C2541] border border-[#3A506B] rounded-lg text-slate-200 text-xs focus:outline-none focus:border-[#5BC0DE] resize-none"
                    required
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowFeedbackModal(false)}
                    className="px-3 py-1.5 rounded-lg bg-[#3A506B]/60 hover:bg-[#3A506B] text-slate-300 text-xs font-medium cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-1.5 rounded-lg bg-[#D97706] hover:bg-[#e6820e] text-white text-xs font-medium cursor-pointer"
                  >
                    Submit Feedback
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* View License Modal */}
      {showLicenseModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-100">
          <div className="w-full max-w-lg bg-[#1C2541] border border-[#3A506B] rounded-xl shadow-2xl overflow-hidden p-6 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-[#3A506B]/60 pb-3 mb-4">
              <h3 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
                <Info className="w-4 h-4 text-[#5BC0DE]" />
                License Information
              </h3>
              <button
                onClick={() => setShowLicenseModal(false)}
                className="p-1 rounded hover:bg-[#3A506B]/60 text-slate-400 hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-3 bg-[#1C2541] border border-[#3A506B]/60 rounded-lg font-mono text-[11px] text-slate-300 max-h-60 overflow-y-auto leading-relaxed mb-4">
              <p className="font-semibold text-slate-100 mb-2">Apache License, Version 2.0</p>
              <p className="mb-2">Copyright (c) 2026 FaultNova Project Contributors.</p>
              <p className="text-slate-400 leading-normal mb-2">
                Licensed under the Apache License, Version 2.0 (the &quot;License&quot;); you may not use this file except in compliance with the License. You may obtain a copy of the License at
              </p>
              <p className="text-[#5BC0DE] mb-2">http://www.apache.org/licenses/LICENSE-2.0</p>
              <p className="text-slate-400 leading-normal">
                Unless required by applicable law or agreed to in writing, software distributed under the License is distributed on an &quot;AS IS&quot; BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
              </p>
            </div>
            <div className="flex justify-end">
              <button
                onClick={() => setShowLicenseModal(false)}
                className="px-4 py-1.5 rounded-lg bg-[#D97706] hover:bg-[#e6820e] text-white text-xs font-medium cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Open Process Explorer Modal */}
      {showProcessExplorerModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-100">
          <div className="w-full max-w-xl bg-[#1C2541] border border-[#3A506B] rounded-xl shadow-2xl overflow-hidden p-6 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-[#3A506B]/60 pb-3 mb-4">
              <h3 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
                <Sliders className="w-4 h-4 text-[#5BC0DE]" />
                Process Explorer
              </h3>
              <button
                onClick={() => setShowProcessExplorerModal(false)}
                className="p-1 rounded hover:bg-[#3A506B]/60 text-slate-400 hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-2 mb-5">
              {[
                { name: 'Vite Frontend Server', port: '5173', pid: '1024', mem: '48 MB', status: 'Running' },
                { name: 'FastAPI Backend Engine', port: '8000', pid: '2048', mem: '64 MB', status: 'Running' },
                { name: 'SQLite3 Storage (chaos_canary.db)', port: 'Local', pid: '3072', mem: '16 MB', status: 'Active' },
                { name: 'Python Debug Adapter (debugpy)', port: '5678', pid: '4096', mem: '28 MB', status: isDebugging ? 'Running' : 'Idle' },
                { name: 'Monaco Editor Language Worker', port: 'Worker', pid: '5120', mem: '34 MB', status: 'Active' },
              ].map((proc, pIdx) => (
                <div
                  key={pIdx}
                  className="p-3 bg-[#1C2541] border border-[#3A506B]/60 rounded-lg flex items-center justify-between"
                >
                  <div>
                    <div className="text-xs font-medium text-slate-200 flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-[#5BC0DE]" />
                      {proc.name}
                    </div>
                    <div className="text-[10px] font-mono text-slate-400 mt-0.5">
                      Port: {proc.port} | PID: {proc.pid}
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-xs font-mono text-slate-300">{proc.mem}</span>
                    <div className="text-[10px] text-[#5BC0DE] font-medium">{proc.status}</div>
                  </div>
                </div>
              ))}
            </div>
            <div className="flex justify-end">
              <button
                onClick={() => setShowProcessExplorerModal(false)}
                className="px-4 py-1.5 rounded-lg bg-[#D97706] hover:bg-[#e6820e] text-white text-xs font-medium cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Check for Updates Modal */}
      {showUpdatesModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-100">
          <div className="w-full max-w-sm bg-[#1C2541] border border-[#3A506B] rounded-xl shadow-2xl overflow-hidden p-6 animate-in zoom-in-95 duration-150 text-center">
            <Check className="w-10 h-10 text-[#5BC0DE] mx-auto mb-2" />
            <h3 className="text-sm font-semibold text-slate-100 mb-1">You&apos;re Up to Date!</h3>
            <p className="text-xs text-slate-400 mb-4 leading-relaxed">
              FaultNova is running the latest release (v1.0.0 — Production Build).
            </p>
            <div className="p-2.5 bg-[#1C2541] border border-[#3A506B]/60 rounded-lg font-mono text-[11px] text-slate-300 mb-5">
              Build Hash: <span className="text-[#5BC0DE]">c8f94e2</span>
            </div>
            <button
              onClick={() => setShowUpdatesModal(false)}
              className="w-full py-1.5 rounded-lg bg-[#D97706] hover:bg-[#e6820e] text-white text-xs font-medium cursor-pointer"
            >
              OK
            </button>
          </div>
        </div>
      )}

      {/* VS Code Style Open Folder Window Modal */}
      <OpenFolderWindowModal
        isOpen={showFolderModal}
        type="folder"
        itemName={pendingFolderName}
        itemCount={pendingFolderFiles?.length}
        onOpenNewWindow={() => {
          if (pendingFolderFiles) {
            openFolderWorkspace(pendingFolderFiles, true);
          }
          setShowFolderModal(false);
          setPendingFolderFiles(null);
        }}
        onOpenThisWindow={() => {
          if (pendingFolderFiles) {
            openFolderWorkspace(pendingFolderFiles, false);
          }
          setShowFolderModal(false);
          setPendingFolderFiles(null);
        }}
        onClose={() => {
          setShowFolderModal(false);
          setPendingFolderFiles(null);
        }}
      />

      {/* VS Code Style Open File Window Modal */}
      <OpenFolderWindowModal
        isOpen={showFileModal}
        type="file"
        itemName={pendingSingleFile?.name || 'File'}
        onOpenNewWindow={() => {
          if (pendingSingleFile) {
            openFileWorkspace(pendingSingleFile, true);
          }
          setShowFileModal(false);
          setPendingSingleFile(null);
        }}
        onOpenThisWindow={() => {
          if (pendingSingleFile) {
            openFileWorkspace(pendingSingleFile, false);
          }
          setShowFileModal(false);
          setPendingSingleFile(null);
        }}
        onClose={() => {
          setShowFileModal(false);
          setPendingSingleFile(null);
        }}
      />
    </>
  );
};
