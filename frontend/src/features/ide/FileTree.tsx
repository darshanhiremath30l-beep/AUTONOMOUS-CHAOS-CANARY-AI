import React, { useState, useEffect, useRef } from 'react';
import {
  Folder,
  FolderOpen,
  FileCode,
  FileText,
  ChevronRight,
  ChevronDown,
  RefreshCw,
  Paperclip,
  FilePlus,
  FolderPlus,
  ChevronsDownUp,
  Trash2,
  Check,
  X,
  Loader2,
} from 'lucide-react';
import { FileNode } from '../../types/file';
import { fileService } from '../../services/fileService';
import { useWorkspace } from '../../context/WorkspaceContext';

export const FileTree: React.FC = () => {
  const [tree, setTree] = useState<FileNode[]>([]);
  const [loading, setLoading] = useState(false);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [creatingType, setCreatingType] = useState<'file' | 'folder' | null>(null);
  const [creatingPath, setCreatingPath] = useState<string>('');
  const [newItemName, setNewItemName] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const {
    openFileByPath,
    activeFilePath,
    attachedContexts,
    createFile,
    deleteFile,
    workspaceTree,
    workspaceRootName,
    closeFolderWorkspace,
  } = useWorkspace();

  const loadTree = async () => {
    if (workspaceTree) {
      setTree(workspaceTree);
      return;
    }
    setLoading(true);
    try {
      const data = await fileService.getTree();
      setTree(data);
      // Auto-expand root folders if empty
      setExpanded((prev) => {
        if (Object.keys(prev).length > 0) return prev;
        const initialExpanded: Record<string, boolean> = {};
        data.forEach((node) => {
          if (node.is_directory) initialExpanded[node.path] = true;
        });
        return initialExpanded;
      });
    } catch (err) {
      console.error('Failed to load file tree:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (workspaceTree) {
      setTree(workspaceTree);
      const initialExpanded: Record<string, boolean> = {};
      workspaceTree.forEach((node) => {
        if (node.is_directory) initialExpanded[node.path] = true;
      });
      setExpanded(initialExpanded);
    } else {
      loadTree();
    }
  }, [workspaceTree]);

  useEffect(() => {
    if (creatingType && inputRef.current) {
      inputRef.current.focus();
    }
  }, [creatingType]);

  const toggleExpand = (path: string) => {
    setExpanded((prev) => ({ ...prev, [path]: !prev[path] }));
  };

  const collapseAll = () => {
    setExpanded({});
  };

  const startCreate = (type: 'file' | 'folder', parentPath: string = '') => {
    setCreatingType(type);
    setCreatingPath(parentPath);
    setNewItemName('');
    if (parentPath) {
      setExpanded((prev) => ({ ...prev, [parentPath]: true }));
    }
  };

  const cancelCreate = () => {
    setCreatingType(null);
    setCreatingPath('');
    setNewItemName('');
  };

  const handleConfirmCreate = async () => {
    const trimmed = newItemName.trim();
    if (!trimmed) {
      cancelCreate();
      return;
    }

    const fullPath = creatingPath ? `${creatingPath}/${trimmed}` : trimmed;
    setIsSubmitting(true);
    try {
      await createFile(fullPath, creatingType === 'folder');
      await loadTree();
      cancelCreate();
    } catch (err: any) {
      alert(`Error creating ${creatingType}: ${err.response?.data?.detail || err.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteItem = async (e: React.MouseEvent, node: FileNode) => {
    e.stopPropagation();
    const typeLabel = node.is_directory ? 'folder' : 'file';
    if (!window.confirm(`Are you sure you want to delete ${typeLabel} "${node.name}"?`)) {
      return;
    }

    try {
      await deleteFile(node.path);
      await loadTree();
    } catch (err: any) {
      alert(`Error deleting ${typeLabel}: ${err.response?.data?.detail || err.message}`);
    }
  };

  const renderNode = (node: FileNode, level = 0) => {
    const isExpanded = !!expanded[node.path];
    const isSelected = activeFilePath === node.path;
    const isAttached = attachedContexts.some((a) => a.path === node.path);

    if (node.is_directory) {
      return (
        <div key={node.path} className="select-none">
          <div
            onClick={() => toggleExpand(node.path)}
            style={{ paddingLeft: `${level * 14 + 8}px` }}
            className="group flex items-center justify-between py-1 px-1.5 hover:bg-slate-800/60 rounded cursor-pointer text-slate-300 text-xs transition-colors"
          >
            <div className="flex items-center gap-1.5 truncate">
              {isExpanded ? (
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              ) : (
                <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              )}
              {isExpanded ? (
                <FolderOpen className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              ) : (
                <Folder className="w-3.5 h-3.5 text-emerald-500/80 shrink-0" />
              )}
              <span className="truncate font-medium">{node.name}</span>
            </div>

            <div className="hidden group-hover:flex items-center gap-1 shrink-0 ml-1">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  startCreate('file', node.path);
                }}
                className="p-0.5 hover:text-emerald-400 hover:bg-slate-700/60 rounded transition-colors"
                title="New file in folder"
              >
                <FilePlus className="w-3 h-3" />
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  startCreate('folder', node.path);
                }}
                className="p-0.5 hover:text-emerald-400 hover:bg-slate-700/60 rounded transition-colors"
                title="New subfolder"
              >
                <FolderPlus className="w-3 h-3" />
              </button>
              <button
                onClick={(e) => handleDeleteItem(e, node)}
                className="p-0.5 hover:text-rose-400 hover:bg-slate-700/60 rounded transition-colors"
                title="Delete folder"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          </div>

          {/* Inline creation input inside directory */}
          {creatingType && creatingPath === node.path && (
            <div
              style={{ paddingLeft: `${(level + 1) * 14 + 18}px` }}
              className="py-1 pr-2 flex items-center gap-1"
            >
              {creatingType === 'folder' ? (
                <Folder className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              ) : (
                <FileCode className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              )}
              <input
                ref={inputRef}
                type="text"
                value={newItemName}
                onChange={(e) => setNewItemName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleConfirmCreate();
                  if (e.key === 'Escape') cancelCreate();
                }}
                placeholder={creatingType === 'folder' ? 'folder_name' : 'file_name.py'}
                className="flex-1 bg-slate-900 border border-emerald-500/80 rounded px-1.5 py-0.5 text-xs text-slate-100 font-mono focus:outline-none"
              />
              <button
                onClick={handleConfirmCreate}
                disabled={isSubmitting}
                className="p-0.5 text-emerald-400 hover:text-emerald-300"
              >
                <Check className="w-3.5 h-3.5" />
              </button>
              <button onClick={cancelCreate} className="p-0.5 text-slate-400 hover:text-slate-200">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {isExpanded && node.children && (
            <div>{node.children.map((child) => renderNode(child, level + 1))}</div>
          )}
        </div>
      );
    }

    const isCode = /\.(ts|tsx|js|jsx|py|json|html|css|sql|sh|yml|yaml|ini)$/i.test(node.name);

    return (
      <div
        key={node.path}
        onClick={() => openFileByPath(node.path)}
        style={{ paddingLeft: `${level * 14 + 20}px` }}
        className={`group flex items-center justify-between py-1 px-1.5 rounded cursor-pointer text-xs transition-colors ${
          isSelected
            ? 'bg-emerald-950/40 text-emerald-300 font-medium border-l-2 border-emerald-400'
            : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
        }`}
      >
        <div className="flex items-center gap-1.5 truncate">
          {isCode ? (
            <FileCode className="w-3.5 h-3.5 text-emerald-400/80 shrink-0" />
          ) : (
            <FileText className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          )}
          <span className="truncate">{node.name}</span>
        </div>

        <div className="flex items-center gap-1 shrink-0 ml-1">
          {isAttached && (
            <span title="Attached to Gemini context">
              <Paperclip className="w-3 h-3 text-emerald-400 shrink-0" />
            </span>
          )}
          <button
            onClick={(e) => handleDeleteItem(e, node)}
            className="hidden group-hover:block p-0.5 hover:text-rose-400 hover:bg-slate-700/60 rounded transition-colors"
            title="Delete file"
          >
            <Trash2 className="w-3 h-3" />
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="w-60 h-full border-r border-slate-800/80 bg-[#090d16] flex flex-col shrink-0 select-none">
      {/* Explorer Header */}
      <div className="px-3 py-2 border-b border-slate-800 flex items-center justify-between text-xs text-slate-400 bg-[#0c101a]">
        <div className="flex items-center gap-1.5 truncate max-w-[140px]">
          <span className="font-semibold uppercase tracking-wider text-[11px] text-slate-300 truncate" title={workspaceRootName}>
            {workspaceRootName || 'Explorer'}
          </span>
          {workspaceTree && (
            <button
              onClick={closeFolderWorkspace}
              className="p-0.5 hover:text-rose-400 hover:bg-slate-800 rounded transition-colors text-slate-500 shrink-0 cursor-pointer"
              title="Close Folder (Revert to FaultNova Workspace)"
            >
              <X className="w-3 h-3" />
            </button>
          )}
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={() => startCreate('file', '')}
            className="p-1 hover:text-slate-200 hover:bg-slate-800 rounded transition-colors cursor-pointer"
            title="New File"
          >
            <FilePlus className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => startCreate('folder', '')}
            className="p-1 hover:text-slate-200 hover:bg-slate-800 rounded transition-colors cursor-pointer"
            title="New Folder"
          >
            <FolderPlus className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={collapseAll}
            className="p-1 hover:text-slate-200 hover:bg-slate-800 rounded transition-colors cursor-pointer"
            title="Collapse Folders"
          >
            <ChevronsDownUp className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={loadTree}
            disabled={loading}
            className="p-1 hover:text-slate-200 hover:bg-slate-800 rounded transition-colors cursor-pointer"
            title="Refresh Explorer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Root creation input */}
      {creatingType && creatingPath === '' && (
        <div className="p-2 border-b border-slate-800/60 bg-slate-900/60 flex items-center gap-1.5">
          {creatingType === 'folder' ? (
            <Folder className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          ) : (
            <FileCode className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          )}
          <input
            ref={inputRef}
            type="text"
            value={newItemName}
            onChange={(e) => setNewItemName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleConfirmCreate();
              if (e.key === 'Escape') cancelCreate();
            }}
            placeholder={creatingType === 'folder' ? 'new_folder' : 'new_file.py'}
            className="flex-1 bg-slate-950 border border-emerald-500/80 rounded px-1.5 py-0.5 text-xs text-slate-100 font-mono focus:outline-none"
          />
          <button
            onClick={handleConfirmCreate}
            disabled={isSubmitting}
            className="p-1 text-emerald-400 hover:text-emerald-300"
            title="Confirm (Enter)"
          >
            {isSubmitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
          </button>
          <button
            onClick={cancelCreate}
            className="p-1 text-slate-400 hover:text-slate-200"
            title="Cancel (Esc)"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Tree Content */}
      <div className="flex-1 overflow-y-auto p-1.5 space-y-0.5">
        {loading && tree.length === 0 ? (
          <div className="py-8 flex flex-col items-center justify-center text-slate-500 gap-2 text-xs">
            <Loader2 className="w-4 h-4 animate-spin text-emerald-400" />
            <span>Scanning workspace...</span>
          </div>
        ) : tree.length === 0 ? (
          <div className="p-4 text-xs text-slate-500 text-center">No files found</div>
        ) : (
          tree.map((node) => renderNode(node))
        )}
      </div>
    </div>
  );
};
