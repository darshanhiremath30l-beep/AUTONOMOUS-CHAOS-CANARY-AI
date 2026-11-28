import { FileNode } from '../types/file';

export interface IsolatedFile {
  path: string;
  name: string;
  content: string;
  language: string;
}

export function detectFileLanguage(filename: string): string {
  const ext = filename.split('.').pop()?.toLowerCase() || '';
  const langMap: Record<string, string> = {
    ts: 'typescript',
    tsx: 'typescript',
    js: 'javascript',
    jsx: 'javascript',
    py: 'python',
    json: 'json',
    html: 'html',
    css: 'css',
    md: 'markdown',
    sql: 'sql',
    sh: 'shell',
    yaml: 'yaml',
    yml: 'yaml',
    ini: 'ini',
    txt: 'plaintext',
  };
  return langMap[ext] || 'plaintext';
}

export async function processOpenedFolder(files: File[]): Promise<{
  rootName: string;
  tree: FileNode[];
  fileMap: Record<string, IsolatedFile>;
  firstFilePath: string | null;
}> {
  const fileArray = Array.from(files);
  if (fileArray.length === 0) {
    return { rootName: 'Workspace', tree: [], fileMap: {}, firstFilePath: null };
  }

  // 1. Determine the root folder name from webkitRelativePath
  let rootName = 'Opened Folder';
  const firstRel = (fileArray[0] as any).webkitRelativePath as string | undefined;
  if (firstRel && firstRel.includes('/')) {
    rootName = firstRel.split('/')[0];
  } else if (fileArray[0].name) {
    rootName = fileArray[0].name.replace(/\.[^/.]+$/, '');
  }

  // 2. Read contents of all files (filtering out build/node_modules)
  const fileMap: Record<string, IsolatedFile> = {};
  let firstFilePath: string | null = null;

  for (const file of fileArray) {
    const rawRel = (file as any).webkitRelativePath || file.name;
    // Strip root directory prefix if present: e.g. "my-project/src/index.js" -> "src/index.js"
    let relPath = rawRel;
    if (firstRel && rawRel.startsWith(`${rootName}/`)) {
      relPath = rawRel.slice(rootName.length + 1);
    }

    if (
      relPath.includes('node_modules/') ||
      relPath.includes('.git/') ||
      relPath.includes('.venv/') ||
      relPath.includes('dist/') ||
      relPath.includes('__pycache__/')
    ) {
      continue;
    }

    try {
      const content = await file.text();
      const language = detectFileLanguage(file.name);
      fileMap[relPath] = {
        path: relPath,
        name: file.name,
        content,
        language,
      };
      if (!firstFilePath && !file.name.startsWith('.')) {
        firstFilePath = relPath;
      }
    } catch (e) {
      console.warn(`Could not read file ${relPath}:`, e);
    }
  }

  if (!firstFilePath && Object.keys(fileMap).length > 0) {
    firstFilePath = Object.keys(fileMap)[0];
  }

  // 3. Construct hierarchical FileNode[] tree
  const tree: FileNode[] = [];
  const dirMap: Record<string, FileNode> = {};

  const sortedPaths = Object.keys(fileMap).sort((a, b) => a.localeCompare(b));

  for (const relPath of sortedPaths) {
    const parts = relPath.split('/');
    let currentPath = '';

    for (let i = 0; i < parts.length - 1; i++) {
      const dirName = parts[i];
      const parentPath = currentPath;
      currentPath = parentPath ? `${parentPath}/${dirName}` : dirName;

      if (!dirMap[currentPath]) {
        const dirNode: FileNode = {
          name: dirName,
          path: currentPath,
          is_directory: true,
          children: [],
        };
        dirMap[currentPath] = dirNode;

        if (parentPath && dirMap[parentPath]) {
          dirMap[parentPath].children = dirMap[parentPath].children || [];
          dirMap[parentPath].children!.push(dirNode);
        } else {
          tree.push(dirNode);
        }
      }
    }

    const fileName = parts[parts.length - 1];
    const parentDir = parts.slice(0, -1).join('/');
    const fileNode: FileNode = {
      name: fileName,
      path: relPath,
      is_directory: false,
      size: fileMap[relPath].content.length,
    };

    if (parentDir && dirMap[parentDir]) {
      dirMap[parentDir].children = dirMap[parentDir].children || [];
      dirMap[parentDir].children!.push(fileNode);
    } else {
      tree.push(fileNode);
    }
  }

  // Sort directories first, then files
  const sortNodes = (nodes: FileNode[]) => {
    nodes.sort((a, b) => {
      if (a.is_directory !== b.is_directory) {
        return a.is_directory ? -1 : 1;
      }
      return a.name.localeCompare(b.name);
    });
    nodes.forEach((n) => {
      if (n.children) sortNodes(n.children);
    });
  };

  sortNodes(tree);

  return { rootName, tree, fileMap, firstFilePath };
}
