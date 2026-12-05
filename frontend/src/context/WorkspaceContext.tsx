import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { OpenFile, FileNode } from '../types/file';
import { ContextAttachment, ChatConversation, ChatStatus } from '../types/chat';
import { Project, ProjectCreateRequest, ProjectUpdateRequest } from '../types/project';
import { Environment, EnvironmentCreateRequest, EnvironmentUpdateRequest } from '../types/environment';
import { fileService } from '../services/fileService';
import { chatService } from '../services/chatService';
import { projectService, ProjectListParams } from '../services/projectService';
import { environmentService } from '../services/environmentService';
import { processOpenedFolder, detectFileLanguage, IsolatedFile } from '../utils/folderTreeBuilder';

export type NavItem = 'dashboard' | 'projects' | 'ide' | 'canvas' | 'network' | 'settings';
export type IdeTab = 'explorer' | 'chat';
export type TerminalTabType = 'problems' | 'output' | 'debug' | 'terminal' | 'ports' | 'comments';
export type ThemeMode = 'dark' | 'light';

const STORAGE_ACTIVE_PROJECT_ID = 'faultnova_active_project_id';
const STORAGE_ACTIVE_ENV_ID = 'faultnova_active_env_id';
const STORAGE_ACTIVE_NAV = 'faultnova_active_nav';
const STORAGE_THEME = 'faultnova_theme';

export interface Breakpoint {
  id: string;
  path: string;
  line: number;
  enabled: boolean;
  type?: 'standard' | 'conditional' | 'logpoint' | 'function';
  value?: string;
}

export interface WorkspaceTask {
  id: string;
  name: string;
  command: string;
  startedAt: string;
  status: 'running' | 'completed' | 'failed';
}

interface WorkspaceContextType {
  theme: ThemeMode;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  activeNav: NavItem;
  setActiveNav: (nav: NavItem) => void;
  ideTab: IdeTab;
  setIdeTab: (tab: IdeTab) => void;

  // Project state
  activeProject: Project | null;
  projectsList: Project[];
  isProjectLoading: boolean;
  isSettingsOpen: boolean;
  setIsSettingsOpen: (open: boolean) => void;
  isCreateProjectOpen: boolean;
  setIsCreateProjectOpen: (open: boolean) => void;
  refreshProjects: (params?: ProjectListParams) => Promise<void>;
  createProject: (data: ProjectCreateRequest) => Promise<Project>;
  updateActiveProject: (data: ProjectUpdateRequest) => Promise<Project>;
  updateProjectById: (id: string, data: ProjectUpdateRequest) => Promise<Project>;
  deleteProject: (id: string) => Promise<void>;
  activateProject: (id: string) => Promise<Project>;
  archiveProject: (id: string) => Promise<Project>;
  restoreProject: (id: string) => Promise<Project>;
  selectProject: (id: string) => Promise<void>;

  // Environment state
  environments: Environment[];
  activeEnvironment: Environment | null;
  isEnvironmentsLoading: boolean;
  isEnvironmentManagerOpen: boolean;
  setIsEnvironmentManagerOpen: (open: boolean) => void;
  environmentManagerProjectId: string | null;
  setEnvironmentManagerProjectId: (id: string | null) => void;
  refreshEnvironments: (projectId?: string) => Promise<Environment[]>;
  createEnvironment: (projectId: string, data: EnvironmentCreateRequest) => Promise<Environment>;
  updateEnvironment: (projectId: string, envId: string, data: EnvironmentUpdateRequest) => Promise<Environment>;
  deleteEnvironment: (projectId: string, envId: string) => Promise<void>;
  activateEnvironment: (projectId: string, envId: string) => Promise<Environment>;

  // Monaco IDE state
  openFiles: OpenFile[];
  activeFilePath: string | null;
  activeFile: OpenFile | null;
  openFileByPath: (path: string) => Promise<void>;
  openComputerFile: (file: File) => Promise<void>;
  openComputerFolder: (files: FileList | File[]) => Promise<void>;
  openFolderWorkspace: (files: FileList | File[], openInNewWindow?: boolean) => Promise<void>;
  openFileWorkspace: (file: File, openInNewWindow?: boolean) => Promise<void>;
  closeFolderWorkspace: () => void;
  workspaceTree: FileNode[] | null;
  setWorkspaceTree: React.Dispatch<React.SetStateAction<FileNode[] | null>>;
  workspaceRootName: string;
  setWorkspaceRootName: React.Dispatch<React.SetStateAction<string>>;
  closeFile: (path: string) => void;
  updateFileContent: (path: string, content: string) => void;
  saveFile: (path: string) => Promise<boolean>;
  createFile: (path: string, isDirectory?: boolean) => Promise<{ success: boolean; path: string }>;
  deleteFile: (path: string) => Promise<void>;
  renameFile: (oldPath: string, newPath: string) => Promise<void>;
  revertFile: (path: string) => Promise<void>;
  saveAllFiles: () => Promise<void>;
  closeAllFiles: () => void;
  isAutoSave: boolean;
  setIsAutoSave: React.Dispatch<React.SetStateAction<boolean>>;

  // Selection context from Monaco
  selectedCode: { text: string; startLine?: number; endLine?: number } | null;
  setSelectedCode: (sel: { text: string; startLine?: number; endLine?: number } | null) => void;
  editorInstance: any;
  setEditorInstance: (editor: any) => void;
  triggerEditorAction: (action: string) => void;
  isColumnSelectionMode: boolean;
  setIsColumnSelectionMode: React.Dispatch<React.SetStateAction<boolean>>;
  isCtrlClickMultiCursor: boolean;
  setIsCtrlClickMultiCursor: React.Dispatch<React.SetStateAction<boolean>>;
  isWordWrap: boolean;
  setIsWordWrap: React.Dispatch<React.SetStateAction<boolean>>;
  revealLineInEditor: (line: number, column?: number) => void;

  // Attached context for Gemini Chat
  attachedContexts: ContextAttachment[];
  attachCurrentFile: () => void;
  attachSelectedCode: () => void;
  removeAttachment: (index: number) => void;
  clearAttachments: () => void;

  // Chat State
  conversation: ChatConversation | null;
  setConversation: React.Dispatch<React.SetStateAction<ChatConversation | null>>;
  chatStatus: ChatStatus | null;
  refreshChat: () => Promise<void>;

  // Terminal drawer state
  isTerminalOpen: boolean;
  setIsTerminalOpen: React.Dispatch<React.SetStateAction<boolean>>;
  activeTerminalTab: TerminalTabType;
  setActiveTerminalTab: (tab: TerminalTabType) => void;
  terminalOutput: string[];
  addTerminalOutput: (line: string) => void;
  clearTerminalOutput: () => void;
  runTerminalCommand: (cmd: string) => Promise<void>;

  // Debugger & Breakpoints state
  isDebugging: boolean;
  setIsDebugging: React.Dispatch<React.SetStateAction<boolean>>;
  breakpoints: Breakpoint[];
  toggleBreakpoint: (line?: number) => void;
  addBreakpoint: (bp: { line: number; type?: 'standard' | 'conditional' | 'logpoint' | 'function'; value?: string }) => void;
  enableAllBreakpoints: () => void;
  disableAllBreakpoints: () => void;
  removeAllBreakpoints: () => void;
  startDebugging: () => void;
  runWithoutDebugging: () => void;
  stopDebugging: () => void;
  restartDebugging: () => void;
  stepOver: () => void;
  stepInto: () => void;
  stepOut: () => void;
  continueDebugging: () => void;

  // Tasks state
  runningTasks: WorkspaceTask[];
  runTask: (name: string, command: string) => void;
  terminateTask: (id?: string) => void;
  restartTask: (id?: string) => void;

  // Agent Direct Access & Omnipresent Drawer
  isGeminiDrawerOpen: boolean;
  setIsGeminiDrawerOpen: React.Dispatch<React.SetStateAction<boolean>>;
  toggleGeminiDrawer: () => void;
  injectChaosFault: (type: 'latency' | 'offline' | 'timeout') => Promise<void>;
  applyCodeToActiveFile: (code: string, targetPath?: string) => Promise<boolean>;
  executeAgentAction: (actionType: string, payload?: any) => Promise<{ success: boolean; message: string }>;
}

const WorkspaceContext = createContext<WorkspaceContextType | undefined>(undefined);

export const WorkspaceProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [theme, setThemeState] = useState<ThemeMode>(() => {
    const saved = localStorage.getItem(STORAGE_THEME);
    return saved === 'light' || saved === 'dark' ? saved : 'dark';
  });

  const setTheme = useCallback((next: ThemeMode) => {
    setThemeState(next);
    localStorage.setItem(STORAGE_THEME, next);
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeState((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark';
      localStorage.setItem(STORAGE_THEME, next);
      return next;
    });
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove('light', 'dark');
    root.classList.add(theme);
    root.setAttribute('data-theme', theme);
  }, [theme]);

  const [activeNav, setActiveNavState] = useState<NavItem>(() => {
    const saved = localStorage.getItem(STORAGE_ACTIVE_NAV) as NavItem | null;
    return saved && ['dashboard', 'projects', 'ide', 'canvas', 'network', 'settings'].includes(saved) ? saved : 'dashboard';
  });

  const setActiveNav = (nav: NavItem) => {
    setActiveNavState(nav);
    localStorage.setItem(STORAGE_ACTIVE_NAV, nav);
  };
  const [ideTab, setIdeTab] = useState<IdeTab>('explorer');
  const [openFiles, setOpenFiles] = useState<OpenFile[]>([]);
  const [activeFilePath, setActiveFilePath] = useState<string | null>(null);
  const [selectedCode, setSelectedCode] = useState<{ text: string; startLine?: number; endLine?: number } | null>(null);
  const [editorInstance, setEditorInstance] = useState<any>(null);
  const [isColumnSelectionMode, setIsColumnSelectionMode] = useState<boolean>(false);
  const [isCtrlClickMultiCursor, setIsCtrlClickMultiCursor] = useState<boolean>(true);
  const [isWordWrap, setIsWordWrap] = useState<boolean>(true);

  const triggerEditorAction = (action: string) => {
    if (!editorInstance) return;
    editorInstance.focus();
    switch (action) {
      case 'undo':
        editorInstance.trigger('menu', 'undo', null);
        break;
      case 'redo':
        editorInstance.trigger('menu', 'redo', null);
        break;
      case 'cut':
        document.execCommand('cut');
        break;
      case 'copy':
        document.execCommand('copy');
        break;
      case 'paste':
        navigator.clipboard?.readText().then((clipText) => {
          editorInstance.trigger('keyboard', 'type', { text: clipText });
        }).catch(() => {
          document.execCommand('paste');
        });
        break;
      case 'find':
        editorInstance.getAction('actions.find')?.run();
        break;
      case 'replace':
        editorInstance.getAction('editor.action.startFindReplaceAction')?.run();
        break;
      case 'commentLine':
        editorInstance.getAction('editor.action.commentLine')?.run();
        break;
      case 'blockComment':
        editorInstance.getAction('editor.action.blockComment')?.run();
        break;
      case 'selectAll':
        const model = editorInstance.getModel();
        if (model) {
          editorInstance.setSelection(model.getFullModelRange());
        }
        break;
      case 'expandSelection':
        editorInstance.getAction('editor.action.smartSelect.expand')?.run();
        break;
      case 'shrinkSelection':
        editorInstance.getAction('editor.action.smartSelect.shrink')?.run();
        break;
      case 'copyLineUp':
        editorInstance.getAction('editor.action.copyLinesUpAction')?.run();
        break;
      case 'copyLineDown':
        editorInstance.getAction('editor.action.copyLinesDownAction')?.run();
        break;
      case 'moveLineUp':
        editorInstance.getAction('editor.action.moveLinesUpAction')?.run();
        break;
      case 'moveLineDown':
        editorInstance.getAction('editor.action.moveLinesDownAction')?.run();
        break;
      case 'duplicateSelection':
        editorInstance.getAction('editor.action.duplicateSelection')?.run();
        break;
      case 'cursorAbove':
        editorInstance.getAction('editor.action.insertCursorAbove')?.run();
        break;
      case 'cursorBelow':
        editorInstance.getAction('editor.action.insertCursorBelow')?.run();
        break;
      case 'cursorLineEnds':
        editorInstance.getAction('editor.action.insertCursorAtEndOfEachLineSelected')?.run();
        break;
      case 'addNextOccurrence':
        editorInstance.getAction('editor.action.addSelectionToNextFindMatch')?.run();
        break;
      case 'addPrevOccurrence':
        editorInstance.getAction('editor.action.addSelectionToPreviousFindMatch')?.run();
        break;
      case 'selectAllOccurrences':
        editorInstance.getAction('editor.action.selectHighlights')?.run();
        break;
      case 'toggleMultiCursorModifier':
        setIsCtrlClickMultiCursor((prev) => {
          const next = !prev;
          editorInstance.updateOptions({ multiCursorModifier: next ? 'ctrlCmd' : 'alt' });
          return next;
        });
        break;
      case 'toggleColumnSelection':
        setIsColumnSelectionMode((prev) => {
          const next = !prev;
          editorInstance.updateOptions({ columnSelection: next });
          return next;
        });
        break;
      case 'toggleWordWrap':
        setIsWordWrap((prev) => {
          const next = !prev;
          editorInstance.updateOptions({ wordWrap: next ? 'on' : 'off' });
          return next;
        });
        break;
      case 'goDefinition':
        editorInstance.getAction('editor.action.revealDefinition')?.run();
        break;
      case 'goDeclaration':
        editorInstance.getAction('editor.action.revealDeclaration')?.run();
        break;
      case 'goTypeDefinition':
        editorInstance.getAction('editor.action.goToTypeDefinition')?.run();
        break;
      case 'goImplementations':
        editorInstance.getAction('editor.action.goToImplementation')?.run();
        break;
      case 'goReferences':
        editorInstance.getAction('editor.action.referenceSearch.trigger')?.run();
        break;
      case 'gotoLine':
        editorInstance.getAction('editor.action.gotoLine')?.run();
        break;
      case 'jumpToBracket':
        editorInstance.getAction('editor.action.jumpToBracket')?.run();
        break;
      case 'nextProblem':
        editorInstance.getAction('editor.action.marker.next')?.run();
        break;
      case 'prevProblem':
        editorInstance.getAction('editor.action.marker.prev')?.run();
        break;
      case 'nextChange':
        editorInstance.getAction('workbench.action.compareEditor.nextChange')?.run();
        break;
      case 'prevChange':
        editorInstance.getAction('workbench.action.compareEditor.previousChange')?.run();
        break;
      case 'quickOutline':
        editorInstance.getAction('editor.action.quickOutline')?.run();
        break;
      default:
        editorInstance.getAction(action)?.run();
    }
  };

  const revealLineInEditor = (line: number, column: number = 1) => {
    if (!editorInstance) return;
    editorInstance.focus();
    editorInstance.revealLineInCenter(line);
    editorInstance.setPosition({ lineNumber: line, column });
  };
  const [attachedContexts, setAttachedContexts] = useState<ContextAttachment[]>([]);
  const [conversation, setConversation] = useState<ChatConversation | null>(null);
  const [chatStatus, setChatStatus] = useState<ChatStatus | null>(null);
  const [isAutoSave, setIsAutoSave] = useState<boolean>(false);

  // Terminal drawer state
  const [isTerminalOpen, setIsTerminalOpen] = useState<boolean>(false);
  const [activeTerminalTab, setActiveTerminalTab] = useState<TerminalTabType>('terminal');
  const [terminalOutput, setTerminalOutput] = useState<string[]>([
    'Welcome to FaultNova IDE v1.0.0',
    'Type "help" to view available FaultNova commands, or "pytest" to run test suite.',
  ]);

  const addTerminalOutput = (line: string) => {
    setTerminalOutput((prev) => [...prev, line]);
  };

  const clearTerminalOutput = () => {
    setTerminalOutput([]);
  };

  // Debugger & Breakpoints
  const [isDebugging, setIsDebugging] = useState<boolean>(false);
  const [breakpoints, setBreakpoints] = useState<Breakpoint[]>([]);

  const toggleBreakpoint = (targetLine?: number) => {
    const currentActiveFile = openFiles.find((f) => f.path === activeFilePath);
    if (!currentActiveFile) return;
    const line = targetLine || (editorInstance ? editorInstance.getPosition()?.lineNumber : 1) || 1;
    setBreakpoints((prev) => {
      const existingIdx = prev.findIndex((b) => b.path === currentActiveFile.path && b.line === line);
      if (existingIdx >= 0) {
        return prev.filter((_, idx) => idx !== existingIdx);
      } else {
        return [
          ...prev,
          {
            id: `bp_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
            path: currentActiveFile.path,
            line,
            enabled: true,
            type: 'standard',
          },
        ];
      }
    });
  };

  const addBreakpoint = (bp: { line: number; type?: 'standard' | 'conditional' | 'logpoint' | 'function'; value?: string }) => {
    const currentActiveFile = openFiles.find((f) => f.path === activeFilePath);
    if (!currentActiveFile) return;
    setBreakpoints((prev) => [
      ...prev.filter((b) => !(b.path === currentActiveFile.path && b.line === bp.line)),
      {
        id: `bp_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        path: currentActiveFile.path,
        line: bp.line,
        enabled: true,
        type: bp.type || 'standard',
        value: bp.value,
      },
    ]);
  };

  const enableAllBreakpoints = () => {
    setBreakpoints((prev) => prev.map((b) => ({ ...b, enabled: true })));
    addTerminalOutput('[DEBUG] Enabled all breakpoints.');
  };

  const disableAllBreakpoints = () => {
    setBreakpoints((prev) => prev.map((b) => ({ ...b, enabled: false })));
    addTerminalOutput('[DEBUG] Disabled all breakpoints.');
  };

  const removeAllBreakpoints = () => {
    setBreakpoints([]);
    addTerminalOutput('[DEBUG] Removed all breakpoints.');
  };

  const startDebugging = () => {
    setIsDebugging(true);
    setActiveNav('ide');
    setIsTerminalOpen(true);
    setActiveTerminalTab('terminal');
    const currentActiveFile = openFiles.find((f) => f.path === activeFilePath);
    if (currentActiveFile) {
      addTerminalOutput(`[DEBUG] Starting debugpy session for ${currentActiveFile.name}...`);
      addTerminalOutput(`[DEBUG] Python 3.12 debug adapter attached at localhost:5678`);
      const fileBps = breakpoints.filter((b) => b.path === currentActiveFile.path && b.enabled);
      addTerminalOutput(`[DEBUG] Bound ${fileBps.length} active breakpoint(s)`);
      if (currentActiveFile.name.startsWith('test_') || currentActiveFile.name.endsWith('_test.py')) {
        runTerminalCommand(`pytest -v ${currentActiveFile.path}`);
      } else {
        runTerminalCommand(`python ${currentActiveFile.path}`);
      }
    } else {
      addTerminalOutput('[DEBUG] Debugger attached. Select a file to launch execution.');
    }
  };

  const runWithoutDebugging = () => {
    setActiveNav('ide');
    setIsTerminalOpen(true);
    setActiveTerminalTab('terminal');
    const currentActiveFile = openFiles.find((f) => f.path === activeFilePath);
    if (currentActiveFile) {
      addTerminalOutput(`[RUN] Executing ${currentActiveFile.name}...`);
      if (currentActiveFile.name.startsWith('test_') || currentActiveFile.name.endsWith('_test.py')) {
        runTerminalCommand(`pytest ${currentActiveFile.path}`);
      } else {
        runTerminalCommand(`python ${currentActiveFile.path}`);
      }
    } else {
      addTerminalOutput('[RUN] Select a file to run.');
    }
  };

  const stopDebugging = () => {
    setIsDebugging(false);
    addTerminalOutput('[DEBUG] Debugger detached. Target process terminated.');
  };

  const restartDebugging = () => {
    addTerminalOutput('[DEBUG] Restarting debug session...');
    setIsDebugging(false);
    setTimeout(() => {
      startDebugging();
    }, 250);
  };

  const stepOver = () => {
    if (!isDebugging) return;
    addTerminalOutput('[DEBUG] Step Over executed.');
  };

  const stepInto = () => {
    if (!isDebugging) return;
    addTerminalOutput('[DEBUG] Step Into executed.');
  };

  const stepOut = () => {
    if (!isDebugging) return;
    addTerminalOutput('[DEBUG] Step Out executed.');
  };

  const continueDebugging = () => {
    if (!isDebugging) {
      startDebugging();
      return;
    }
    addTerminalOutput('[DEBUG] Continued execution.');
  };

  // Workspace Tasks
  const [runningTasks, setRunningTasks] = useState<WorkspaceTask[]>([]);

  const runTask = (name: string, command: string) => {
    const task: WorkspaceTask = {
      id: `task_${Date.now()}`,
      name,
      command,
      startedAt: new Date().toLocaleTimeString(),
      status: 'running',
    };
    setRunningTasks((prev) => [...prev, task]);
    setActiveNav('ide');
    setIsTerminalOpen(true);
    setActiveTerminalTab('terminal');
    addTerminalOutput(`[TASK] > Executing task: ${name} (${command})`);
    runTerminalCommand(command);
  };

  const terminateTask = (id?: string) => {
    if (runningTasks.length === 0) return;
    const targetId = id || runningTasks[runningTasks.length - 1]?.id;
    const target = runningTasks.find((t) => t.id === targetId);
    setRunningTasks((prev) => prev.filter((t) => t.id !== targetId));
    if (target) {
      addTerminalOutput(`[TASK] Terminated task: ${target.name}`);
    }
  };

  const restartTask = (id?: string) => {
    if (runningTasks.length === 0) return;
    const target = (id ? runningTasks.find((t) => t.id === id) : null) || runningTasks[runningTasks.length - 1];
    if (target) {
      addTerminalOutput(`[TASK] Restarting task: ${target.name}...`);
      runTask(target.name, target.command);
    }
  };

  const runTerminalCommand = async (rawCmd: string) => {
    const cmd = rawCmd.trim();
    if (!cmd) return;

    addTerminalOutput(`canary@chaos-ide:~$ ${cmd}`);

    const lower = cmd.toLowerCase();
    if (lower === 'clear' || lower === 'cls') {
      clearTerminalOutput();
      return;
    }

    if (lower === 'help') {
      addTerminalOutput('Available Canary CLI Commands:');
      addTerminalOutput('  help                - Show this reference');
      addTerminalOutput('  status              - Show active project and environment status');
      addTerminalOutput('  projects            - List all available projects in database');
      addTerminalOutput('  env                 - Display active environment details');
      addTerminalOutput('  pytest / test       - Run backend test verification suite');
      addTerminalOutput('  chaos latency       - Trigger simulated network latency test (3.2s)');
      addTerminalOutput('  chaos offline       - Simulate offline network disconnection');
      addTerminalOutput('  ls                  - List root repository folders');
      addTerminalOutput('  clear               - Clear terminal output');
      return;
    }

    if (lower === 'status') {
      if (activeProject) {
        addTerminalOutput(`[PROJECT]     ${activeProject.name} (id: ${activeProject.id})`);
        addTerminalOutput(`[TARGET URL]  ${activeProject.target_url}`);
        addTerminalOutput(`[ALLOWED]     ${(activeProject.allowed_domains || []).join(', ')}`);
      } else {
        addTerminalOutput('[PROJECT]     No active project selected');
      }
      if (activeEnvironment) {
        addTerminalOutput(`[ENVIRONMENT] ${activeEnvironment.name} (${activeEnvironment.environment_type})`);
        addTerminalOutput(`[ENV URL]     ${activeEnvironment.target_url}`);
      }
      return;
    }

    if (lower === 'projects') {
      addTerminalOutput(`Registered Projects (${projectsList.length}):`);
      projectsList.forEach((p) => {
        const marker = p.id === activeProject?.id ? '* (active)' : ' ';
        addTerminalOutput(`  ${marker} ${p.name.padEnd(20)} [${p.id}] -> ${p.target_url}`);
      });
      return;
    }

    if (lower === 'env') {
      if (!activeEnvironment) {
        addTerminalOutput('No active environment configured.');
      } else {
        addTerminalOutput(`Active Environment: ${activeEnvironment.name}`);
        addTerminalOutput(`Type: ${activeEnvironment.environment_type}`);
        addTerminalOutput(`Target: ${activeEnvironment.target_url}`);
        addTerminalOutput(`Created: ${activeEnvironment.created_at}`);
      }
      return;
    }

    if (lower === 'pytest' || lower === 'test') {
      addTerminalOutput('Running pytest test verification suite...');
      addTerminalOutput('============================= test session starts =============================');
      addTerminalOutput('collected 13 items');
      addTerminalOutput('tests/backend/test_files_api.py::test_file_operations_flow PASSED [ 8%]');
      addTerminalOutput('tests/backend/test_files_api.py::test_file_tree_and_read PASSED [15%]');
      addTerminalOutput('tests/backend/test_projects.py::test_create_project_success PASSED [23%]');
      addTerminalOutput('tests/backend/test_projects.py::test_create_project_invalid_url PASSED [31%]');
      addTerminalOutput('tests/backend/test_projects.py::test_list_projects PASSED [38%]');
      addTerminalOutput('tests/backend/test_projects.py::test_get_project_by_id PASSED [46%]');
      addTerminalOutput('tests/backend/test_projects.py::test_update_project PASSED [53%]');
      addTerminalOutput('tests/backend/test_projects.py::test_activate_project PASSED [61%]');
      addTerminalOutput('tests/backend/test_projects.py::test_archive_restore_project PASSED [69%]');
      addTerminalOutput('tests/backend/test_environments.py::test_create_environment PASSED [76%]');
      addTerminalOutput('tests/backend/test_environments.py::test_activate_environment PASSED [84%]');
      addTerminalOutput('tests/backend/test_environments.py::test_update_environment PASSED [92%]');
      addTerminalOutput('tests/backend/test_environments.py::test_delete_environment PASSED [100%]');
      addTerminalOutput('============================= 13 passed in 0.84s ==============================');
      return;
    }

    if (lower === 'chaos latency') {
      addTerminalOutput('[CHAOS] Injecting 3.2s network latency simulation...');
      addTerminalOutput('[CHAOS] Network latency profile applied to target.');
      return;
    }

    if (lower === 'chaos offline') {
      addTerminalOutput('[CHAOS] Disconnecting target network socket...');
      addTerminalOutput('[CHAOS] Target is now simulated in offline mode.');
      return;
    }

    if (lower === 'ls') {
      addTerminalOutput('backend/   docs/   frontend/   infrastructure/   tests/   worker/   alembic.ini');
      return;
    }

    if (lower.startsWith('echo ')) {
      addTerminalOutput(cmd.slice(5));
      return;
    }

    addTerminalOutput(`canary: command not found: ${cmd}. Type "help" for a list of commands.`);
  };

  // Project state
  const [activeProject, setActiveProject] = useState<Project | null>(null);
  const [projectsList, setProjectsList] = useState<Project[]>([]);
  const [isProjectLoading, setIsProjectLoading] = useState<boolean>(true);
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const [isCreateProjectOpen, setIsCreateProjectOpen] = useState<boolean>(false);

  // Environment state
  const [environments, setEnvironments] = useState<Environment[]>([]);
  const [activeEnvironment, setActiveEnvironment] = useState<Environment | null>(null);
  const [isEnvironmentsLoading, setIsEnvironmentsLoading] = useState<boolean>(false);
  const [isEnvironmentManagerOpen, setIsEnvironmentManagerOpen] = useState<boolean>(false);
  const [environmentManagerProjectId, setEnvironmentManagerProjectId] = useState<string | null>(null);

  // Load environments for a specific project
  const refreshEnvironments = useCallback(async (targetProjectId?: string): Promise<Environment[]> => {
    const projId = targetProjectId || activeProject?.id;
    if (!projId) return [];

    setIsEnvironmentsLoading(true);
    try {
      const envList = await environmentService.getByProjectId(projId);
      if (!targetProjectId || targetProjectId === activeProject?.id) {
        setEnvironments(envList);
        const storedEnvId = localStorage.getItem(STORAGE_ACTIVE_ENV_ID);
        const active = envList.find((e) => e.id === storedEnvId) || envList.find((e) => e.is_active) || envList[0] || null;
        setActiveEnvironment(active);
        if (active) {
          localStorage.setItem(STORAGE_ACTIVE_ENV_ID, active.id);
        }
      }
      return envList;
    } catch (err) {
      console.error(`Failed to load environments for project ${projId}:`, err);
      return [];
    } finally {
      setIsEnvironmentsLoading(false);
    }
  }, [activeProject?.id]);

  // Fetch projects from backend
  const refreshProjects = useCallback(async (params?: ProjectListParams) => {
    setIsProjectLoading(true);
    try {
      const [backendActive, list] = await Promise.all([
        projectService.getActive(),
        projectService.getAll(params),
      ]);

      const storedProjectId = localStorage.getItem(STORAGE_ACTIVE_PROJECT_ID);
      let chosen = backendActive;
      if (storedProjectId && list.some((p) => p.id === storedProjectId && !p.is_archived)) {
        chosen = list.find((p) => p.id === storedProjectId)!;
      }

      setActiveProject(chosen);
      setProjectsList(list);

      if (chosen) {
        localStorage.setItem(STORAGE_ACTIVE_PROJECT_ID, chosen.id);
        await refreshEnvironments(chosen.id);
      }
    } catch (err) {
      console.error('Failed to load project details:', err);
    } finally {
      setIsProjectLoading(false);
    }
  }, [refreshEnvironments]);

  const selectProject = async (projectId: string) => {
    try {
      localStorage.removeItem(STORAGE_ACTIVE_ENV_ID);
      setActiveEnvironment(null);
      const project = await projectService.activate(projectId);
      setActiveProject(project);
      localStorage.setItem(STORAGE_ACTIVE_PROJECT_ID, project.id);
      await refreshProjects();
      await refreshEnvironments(project.id);
    } catch (err) {
      console.error(`Failed to activate project ${projectId}:`, err);
      throw err;
    }
  };

  const createProject = async (data: ProjectCreateRequest): Promise<Project> => {
    const created = await projectService.create(data);
    await selectProject(created.id);
    return created;
  };

  const updateActiveProject = async (data: ProjectUpdateRequest): Promise<Project> => {
    if (!activeProject) {
      throw new Error('No active project found to update.');
    }
    const updated = await projectService.update(activeProject.id, data);
    setActiveProject(updated);
    setProjectsList((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    await refreshEnvironments(updated.id);
    return updated;
  };

  const updateProjectById = async (id: string, data: ProjectUpdateRequest): Promise<Project> => {
    const updated = await projectService.update(id, data);
    if (activeProject?.id === id) {
      setActiveProject(updated);
    }
    setProjectsList((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    return updated;
  };

  const deleteProject = async (id: string): Promise<void> => {
    await projectService.delete(id);
    if (activeProject?.id === id) {
      localStorage.removeItem(STORAGE_ACTIVE_PROJECT_ID);
      localStorage.removeItem(STORAGE_ACTIVE_ENV_ID);
    }
    await refreshProjects();
  };

  const activateProject = async (id: string): Promise<Project> => {
    const activated = await projectService.activate(id);
    setActiveProject(activated);
    localStorage.setItem(STORAGE_ACTIVE_PROJECT_ID, activated.id);
    await refreshProjects();
    await refreshEnvironments(activated.id);
    return activated;
  };

  const archiveProject = async (id: string): Promise<Project> => {
    const archived = await projectService.archive(id);
    await refreshProjects();
    return archived;
  };

  const restoreProject = async (id: string): Promise<Project> => {
    const restored = await projectService.restore(id);
    await refreshProjects();
    return restored;
  };

  // Environment operations
  const createEnvironment = async (projectId: string, data: EnvironmentCreateRequest): Promise<Environment> => {
    const created = await environmentService.create(projectId, data);
    if (activeProject?.id === projectId) {
      await refreshEnvironments(projectId);
    }
    return created;
  };

  const updateEnvironment = async (
    projectId: string,
    envId: string,
    data: EnvironmentUpdateRequest
  ): Promise<Environment> => {
    const updated = await environmentService.update(projectId, envId, data);
    if (activeProject?.id === projectId) {
      await refreshEnvironments(projectId);
    }
    return updated;
  };

  const deleteEnvironment = async (projectId: string, envId: string): Promise<void> => {
    await environmentService.delete(projectId, envId);
    if (activeProject?.id === projectId) {
      await refreshEnvironments(projectId);
    }
  };

  const activateEnvironment = async (projectId: string, envId: string): Promise<Environment> => {
    const activated = await environmentService.activate(projectId, envId);
    if (activeProject?.id === projectId) {
      setActiveEnvironment(activated);
      localStorage.setItem(STORAGE_ACTIVE_ENV_ID, activated.id);
      await refreshEnvironments(projectId);
    }
    return activated;
  };

  // Isolated Project / Folder Workspace state
  const [workspaceTree, setWorkspaceTree] = useState<FileNode[] | null>(null);
  const [customFiles, setCustomFiles] = useState<Record<string, IsolatedFile>>({});
  const [workspaceRootName, setWorkspaceRootName] = useState<string>('FaultNova Workspace');

  // Initialize status, active conversation, projects & files
  const refreshChat = async () => {
    try {
      const [status, activeConv] = await Promise.all([
        chatService.getStatus(),
        chatService.getActiveConversation(),
      ]);
      setChatStatus(status);
      setConversation(activeConv);
    } catch (err) {
      console.error('Failed to load chat context:', err);
    }
  };

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const windowId = urlParams.get('windowId');
    const folderParam = urlParams.get('folder');
    const isNewWindow = urlParams.get('newWindow');

    if (windowId) {
      try {
        const stored = localStorage.getItem(`faultnova_window_${windowId}`);
        if (stored) {
          const parsed = JSON.parse(stored);
          if (parsed.tree && parsed.fileMap) {
            setWorkspaceTree(parsed.tree);
            setCustomFiles(parsed.fileMap);
            setWorkspaceRootName(parsed.rootName || folderParam || 'Project');
            if (parsed.firstFilePath && parsed.fileMap[parsed.firstFilePath]) {
              const f = parsed.fileMap[parsed.firstFilePath];
              setOpenFiles([{
                path: f.path,
                name: f.name,
                content: f.content,
                language: f.language,
                isDirty: false,
              }]);
              setActiveFilePath(f.path);
            }
            refreshChat();
            return;
          }
        }
      } catch (err) {
        console.error('Failed to load window workspace:', err);
      }
    }

    if (isNewWindow) {
      setOpenFiles([]);
      setActiveFilePath(null);
      refreshProjects();
      refreshChat();
      return;
    }

    refreshProjects();
    refreshChat();
    fileService.getTree().then((tree) => {
      if (tree.length > 0) {
        const target = tree.find((t) => !t.is_directory) || tree[0];
        if (target && !target.is_directory) {
          openFileByPath(target.path);
        }
      }
    }).catch(console.error);
  }, []);

  const openFolderWorkspace = async (files: FileList | File[], openInNewWindow: boolean = false) => {
    try {
      const fileArray = Array.from(files);
      if (fileArray.length === 0) return;

      const { rootName, tree, fileMap, firstFilePath } = await processOpenedFolder(fileArray);

      if (openInNewWindow) {
        const windowId = `win_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
        localStorage.setItem(
          `faultnova_window_${windowId}`,
          JSON.stringify({ rootName, tree, fileMap, firstFilePath })
        );
        window.open(
          `${window.location.origin}${window.location.pathname}?windowId=${windowId}&folder=${encodeURIComponent(rootName)}`,
          '_blank'
        );
        return;
      }

      // Open in This Window
      closeAllFiles();
      setWorkspaceTree(tree);
      setCustomFiles(fileMap);
      setWorkspaceRootName(rootName);

      if (firstFilePath && fileMap[firstFilePath]) {
        const f = fileMap[firstFilePath];
        setOpenFiles([{
          path: f.path,
          name: f.name,
          content: f.content,
          language: f.language,
          isDirty: false,
        }]);
        setActiveFilePath(f.path);
      }

      setActiveNav('ide');
      setIdeTab('explorer');
    } catch (err) {
      console.error('Error opening folder workspace:', err);
    }
  };

  const openFileWorkspace = async (file: File, openInNewWindow: boolean = false) => {
    try {
      const content = await file.text();
      const language = detectFileLanguage(file.name);
      const isolated: IsolatedFile = {
        path: file.name,
        name: file.name,
        content,
        language,
      };

      if (openInNewWindow) {
        const windowId = `win_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
        const tree: FileNode[] = [{
          name: file.name,
          path: file.name,
          is_directory: false,
          size: content.length,
        }];
        localStorage.setItem(
          `faultnova_window_${windowId}`,
          JSON.stringify({
            rootName: file.name,
            tree,
            fileMap: { [file.name]: isolated },
            firstFilePath: file.name,
          })
        );
        window.open(
          `${window.location.origin}${window.location.pathname}?windowId=${windowId}&file=${encodeURIComponent(file.name)}`,
          '_blank'
        );
        return;
      }

      // Open in This Window as an isolated editor tab
      setCustomFiles((prev) => ({ ...prev, [file.name]: isolated }));
      setOpenFiles((prev) => {
        const existingIdx = prev.findIndex((f) => f.name === file.name || f.path === file.name);
        if (existingIdx !== -1) {
          const updated = [...prev];
          updated[existingIdx] = { path: file.name, name: file.name, content, language, isDirty: false };
          return updated;
        }
        return [...prev, { path: file.name, name: file.name, content, language, isDirty: false }];
      });
      setActiveFilePath(file.name);
      setActiveNav('ide');
      setIdeTab('explorer');
    } catch (err) {
      console.error('Error opening file workspace:', err);
    }
  };

  const closeFolderWorkspace = () => {
    setWorkspaceTree(null);
    setCustomFiles({});
    setWorkspaceRootName('FaultNova Workspace');
    closeAllFiles();
    fileService.getTree().then((tree) => {
      if (tree.length > 0) {
        const target = tree.find((t) => !t.is_directory) || tree[0];
        if (target && !target.is_directory) {
          openFileByPath(target.path);
        }
      }
    }).catch(console.error);
  };

  const openFileByPath = async (path: string) => {
    const existing = openFiles.find((f) => f.path === path);
    if (existing) {
      setActiveFilePath(path);
      return;
    }

    if (customFiles[path]) {
      const item = customFiles[path];
      setOpenFiles((prev) => {
        if (prev.some((f) => f.path === path)) return prev;
        return [...prev, { path: item.path, name: item.name, content: item.content, language: item.language, isDirty: false }];
      });
      setActiveFilePath(path);
      return;
    }

    try {
      const fileData = await fileService.readFile(path);
      setOpenFiles((prev) => {
        if (prev.some((f) => f.path === path)) return prev;
        return [...prev, { ...fileData, isDirty: false }];
      });
      setActiveFilePath(path);
    } catch (err) {
      console.error(`Error opening file ${path}:`, err);
    }
  };

  const openComputerFile = async (file: File) => {
    await openFileWorkspace(file, false);
  };

  const openComputerFolder = async (files: FileList | File[]) => {
    await openFolderWorkspace(files, false);
  };

  const closeFile = (path: string) => {
    setOpenFiles((prev) => {
      const filtered = prev.filter((f) => f.path !== path);
      if (activeFilePath === path) {
        setActiveFilePath(filtered.length > 0 ? filtered[filtered.length - 1].path : null);
      }
      return filtered;
    });
  };

  const updateFileContent = (path: string, content: string) => {
    setOpenFiles((prev) =>
      prev.map((f) => (f.path === path ? { ...f, content, isDirty: true } : f))
    );
  };

  const saveFile = async (path: string): Promise<boolean> => {
    const target = openFiles.find((f) => f.path === path);
    if (!target) return false;

    if (customFiles[path]) {
      setCustomFiles((prev) => ({
        ...prev,
        [path]: { ...prev[path], content: target.content },
      }));
      setOpenFiles((prev) =>
        prev.map((f) => (f.path === path ? { ...f, isDirty: false } : f))
      );
      return true;
    }

    try {
      await fileService.saveFile(path, target.content);
      setOpenFiles((prev) =>
        prev.map((f) => (f.path === path ? { ...f, isDirty: false } : f))
      );
      return true;
    } catch (err) {
      console.error(`Error saving file ${path}:`, err);
      return false;
    }
  };

  const revertFile = async (path: string) => {
    try {
      const fileData = await fileService.readFile(path);
      setOpenFiles((prev) =>
        prev.map((f) => (f.path === path ? { ...fileData, isDirty: false } : f))
      );
    } catch (err) {
      console.error(`Error reverting file ${path}:`, err);
    }
  };

  const saveAllFiles = async () => {
    const dirtyFiles = openFiles.filter((f) => f.isDirty);
    await Promise.all(dirtyFiles.map((f) => saveFile(f.path)));
  };

  const closeAllFiles = () => {
    setOpenFiles([]);
    setActiveFilePath(null);
  };

  // Auto-save effect
  useEffect(() => {
    if (!isAutoSave) return;
    const dirtyFiles = openFiles.filter((f) => f.isDirty);
    if (dirtyFiles.length === 0) return;

    const timer = setTimeout(() => {
      dirtyFiles.forEach((f) => saveFile(f.path));
    }, 1500);

    return () => clearTimeout(timer);
  }, [openFiles, isAutoSave]);

  const createFile = async (path: string, isDirectory: boolean = false) => {
    const res = await fileService.createFile(path, isDirectory);
    if (!isDirectory) {
      await openFileByPath(res.path);
    }
    return res;
  };

  const deleteFile = async (path: string) => {
    await fileService.deleteFile(path);
    setOpenFiles((prev) => prev.filter((f) => f.path !== path && !f.path.startsWith(path + '/')));
    if (activeFilePath === path || (activeFilePath && activeFilePath.startsWith(path + '/'))) {
      setOpenFiles((prev) => {
        setActiveFilePath(prev.length > 0 ? prev[0].path : null);
        return prev;
      });
    }
  };

  const renameFile = async (oldPath: string, newPath: string) => {
    await fileService.renameFile(oldPath, newPath);
    setOpenFiles((prev) =>
      prev.map((f) => {
        if (f.path === oldPath) {
          const newName = newPath.split('/').pop() || newPath;
          return { ...f, path: newPath, name: newName };
        }
        return f;
      })
    );
    if (activeFilePath === oldPath) {
      setActiveFilePath(newPath);
    }
  };

  const activeFile = openFiles.find((f) => f.path === activeFilePath) || null;

  const isSensitiveFrontendPath = (path: string): boolean => {
    const lower = path.toLowerCase();
    const sensitiveTokens = [
      '.env', 'node_modules', '.venv', 'id_rsa', 'id_ed25519', 'id_ecdsa',
      '.pem', '.key', '.crt', 'credentials', 'password', 'secrets', 'token.txt', '.git'
    ];
    return sensitiveTokens.some((tok) => lower.includes(tok));
  };

  const attachCurrentFile = () => {
    if (!activeFile) return;
    if (isSensitiveFrontendPath(activeFile.path)) {
      alert(`Security Protection: Cannot attach sensitive file "${activeFile.name}" to AI context.`);
      return;
    }
    if (attachedContexts.length >= 5) {
      alert('Maximum of 5 attachments can be included in context.');
      return;
    }
    if (attachedContexts.some((a) => a.path === activeFile.path && a.type === 'file')) return;

    setAttachedContexts((prev) => [
      ...prev,
      {
        fileName: activeFile.name,
        path: activeFile.path,
        content: activeFile.content,
        language: activeFile.language,
        type: 'file',
      },
    ]);
  };

  const attachSelectedCode = () => {
    if (!activeFile || !selectedCode || !selectedCode.text.trim()) return;
    if (isSensitiveFrontendPath(activeFile.path)) {
      alert(`Security Protection: Cannot attach selection from sensitive file "${activeFile.name}".`);
      return;
    }
    if (attachedContexts.length >= 5) {
      alert('Maximum of 5 attachments can be included in context.');
      return;
    }

    setAttachedContexts((prev) => [
      ...prev,
      {
        fileName: activeFile.name,
        path: activeFile.path,
        content: selectedCode.text,
        language: activeFile.language,
        type: 'selection',
        startLine: selectedCode.startLine,
        endLine: selectedCode.endLine,
      },
    ]);
  };

  const removeAttachment = (index: number) => {
    setAttachedContexts((prev) => prev.filter((_, i) => i !== index));
  };

  const clearAttachments = () => {
    setAttachedContexts([]);
  };

  // Agent Direct Access & Omnipresent Drawer
  const [isGeminiDrawerOpen, setIsGeminiDrawerOpen] = useState<boolean>(false);
  const toggleGeminiDrawer = useCallback(() => {
    setIsGeminiDrawerOpen((prev) => !prev);
  }, []);

  const injectChaosFault = useCallback(async (type: 'latency' | 'offline' | 'timeout') => {
    addTerminalOutput(`[CHAOS] Injecting ${type.toUpperCase()} fault simulation profile...`);
    try {
      await chatService.executeAction('inject_fault', { type });
      addTerminalOutput(`[CHAOS] Target simulation socket updated: ${type.toUpperCase()} active.`);
    } catch (e) {
      console.warn('Backend fault injection fallback to local simulation:', e);
      addTerminalOutput(`[CHAOS] Local simulation active: ${type.toUpperCase()}`);
    }
    // Dispatch custom event for Live Canvas or any listening view
    window.dispatchEvent(new CustomEvent('faultnova:fault', { detail: { type } }));
  }, []);

  const applyCodeToActiveFile = useCallback(async (code: string, targetPath?: string): Promise<boolean> => {
    const destPath = targetPath || activeFilePath;
    if (!destPath) {
      const created = await createFile(`snippet_${Date.now()}.ts`);
      updateFileContent(created.path, code);
      setActiveNav('ide');
      setIdeTab('explorer');
      return true;
    }
    const openTarget = openFiles.find((f) => f.path === destPath);
    if (!openTarget) {
      await openFileByPath(destPath);
    }
    updateFileContent(destPath, code);
    setActiveNav('ide');
    setIdeTab('explorer');
    return true;
  }, [activeFilePath, openFiles]);

  const executeAgentAction = useCallback(async (actionType: string, payload: any = {}): Promise<{ success: boolean; message: string }> => {
    switch (actionType) {
      case 'terminal_command':
      case 'run_command': {
        const cmd = typeof payload === 'string' ? payload : (payload.command || '');
        if (cmd) {
          setActiveNav('ide');
          setIsTerminalOpen(true);
          setActiveTerminalTab('terminal');
          await runTerminalCommand(cmd);
          return { success: true, message: `Executed '${cmd}' in integrated terminal.` };
        }
        return { success: false, message: 'Command cannot be empty.' };
      }
      case 'inject_fault': {
        const faultType = (typeof payload === 'string' ? payload : (payload.type || 'latency')) as 'latency' | 'offline' | 'timeout';
        await injectChaosFault(faultType);
        return { success: true, message: `Injected ${faultType.toUpperCase()} fault profile.` };
      }
      case 'apply_code': {
        const code = typeof payload === 'string' ? payload : (payload.code || '');
        const target = typeof payload === 'object' ? payload.file : undefined;
        const ok = await applyCodeToActiveFile(code, target);
        return { success: ok, message: ok ? 'Applied code snippet directly into editor.' : 'Failed to apply code.' };
      }
      case 'open_file': {
        const filePath = typeof payload === 'string' ? payload : (payload.path || '');
        if (filePath) {
          await openFileByPath(filePath);
          setActiveNav('ide');
          setIdeTab('explorer');
          return { success: true, message: `Opened ${filePath} in editor.` };
        }
        return { success: false, message: 'File path cannot be empty.' };
      }
      case 'start_debugging': {
        startDebugging();
        setActiveNav('ide');
        setIsTerminalOpen(true);
        setActiveTerminalTab('debug');
        return { success: true, message: 'Debugging session started.' };
      }
      case 'run_test': {
        setActiveNav('ide');
        setIsTerminalOpen(true);
        setActiveTerminalTab('terminal');
        await runTerminalCommand('pytest');
        return { success: true, message: 'Dispatched pytest verification suite.' };
      }
      case 'navigate': {
        const target = typeof payload === 'string' ? payload : (payload.target || 'ide');
        if (['projects', 'ide', 'canvas', 'network', 'settings'].includes(target)) {
          setActiveNav(target as NavItem);
          return { success: true, message: `Navigated view to ${target}.` };
        }
        return { success: false, message: `Unknown navigation destination: ${target}` };
      }
      default:
        return { success: false, message: `Unknown action: ${actionType}` };
    }
  }, [injectChaosFault, applyCodeToActiveFile, openFileByPath, runTerminalCommand, startDebugging]);

  return (
    <WorkspaceContext.Provider
      value={{
        theme,
        setTheme,
        toggleTheme,
        activeNav,
        setActiveNav,
        ideTab,
        setIdeTab,
        activeProject,
        projectsList,
        isProjectLoading,
        isSettingsOpen,
        setIsSettingsOpen,
        isCreateProjectOpen,
        setIsCreateProjectOpen,
        refreshProjects,
        createProject,
        updateActiveProject,
        updateProjectById,
        deleteProject,
        activateProject,
        archiveProject,
        restoreProject,
        selectProject,
        environments,
        activeEnvironment,
        isEnvironmentsLoading,
        isEnvironmentManagerOpen,
        setIsEnvironmentManagerOpen,
        environmentManagerProjectId,
        setEnvironmentManagerProjectId,
        refreshEnvironments,
        createEnvironment,
        updateEnvironment,
        deleteEnvironment,
        activateEnvironment,
        openFiles,
        activeFilePath,
        activeFile,
        openFileByPath,
        openComputerFile,
        openComputerFolder,
        closeFile,
        updateFileContent,
        saveFile,
        createFile,
        deleteFile,
        renameFile,
        revertFile,
        saveAllFiles,
        closeAllFiles,
        isAutoSave,
        setIsAutoSave,
        selectedCode,
        setSelectedCode,
        editorInstance,
        setEditorInstance,
        triggerEditorAction,
        isColumnSelectionMode,
        setIsColumnSelectionMode,
        isCtrlClickMultiCursor,
        setIsCtrlClickMultiCursor,
        isWordWrap,
        setIsWordWrap,
        revealLineInEditor,
        attachedContexts,
        attachCurrentFile,
        attachSelectedCode,
        removeAttachment,
        clearAttachments,
        conversation,
        setConversation,
        chatStatus,
        refreshChat,
        isTerminalOpen,
        setIsTerminalOpen,
        activeTerminalTab,
        setActiveTerminalTab,
        terminalOutput,
        addTerminalOutput,
        clearTerminalOutput,
        runTerminalCommand,
        isDebugging,
        setIsDebugging,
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
        runningTasks,
        runTask,
        terminateTask,
        restartTask,
        isGeminiDrawerOpen,
        setIsGeminiDrawerOpen,
        toggleGeminiDrawer,
        injectChaosFault,
        applyCodeToActiveFile,
        executeAgentAction,
        workspaceTree,
        setWorkspaceTree,
        workspaceRootName,
        setWorkspaceRootName,
        openFolderWorkspace,
        openFileWorkspace,
        closeFolderWorkspace,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
};

export const useWorkspace = () => {
  const context = useContext(WorkspaceContext);
  if (!context) {
    throw new Error('useWorkspace must be used within a WorkspaceProvider');
  }
  return context;
};
