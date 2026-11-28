import React, { useState, useEffect } from 'react';
import {
  X,
  Settings,
  Globe,
  ShieldCheck,
  Check,
  AlertCircle,
  Loader2,
  ExternalLink,
  Plus,
  Trash2,
} from 'lucide-react';
import { useWorkspace } from '../../context/WorkspaceContext';

export const ProjectSettingsModal: React.FC = () => {
  const {
    isSettingsOpen,
    setIsSettingsOpen,
    activeProject,
    updateActiveProject,
  } = useWorkspace();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [targetUrl, setTargetUrl] = useState('');
  const [allowedDomains, setAllowedDomains] = useState<string[]>([]);
  const [newDomainInput, setNewDomainInput] = useState('');
  const [apiPrefix, setApiPrefix] = useState('/api/v1');
  const [authHeader, setAuthHeader] = useState('');
  const [autoSyncCheck, setAutoSyncCheck] = useState(true);

  const [isSaving, setIsSaving] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Sync form state when activeProject loads or modal opens
  useEffect(() => {
    if (activeProject) {
      setName(activeProject.name || '');
      setDescription(activeProject.description || '');
      setTargetUrl(activeProject.target_url || '');
      setAllowedDomains(activeProject.allowed_domains || ['localhost', '127.0.0.1', 'example.com']);
      const verif = activeProject.verification_settings || {};
      setApiPrefix(verif.api_prefix || '/api/v1');
      setAuthHeader(verif.auth_header || '');
      setAutoSyncCheck(verif.auto_sync_check !== false);
    }
  }, [activeProject, isSettingsOpen]);

  // Handle escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isSettingsOpen) {
        setIsSettingsOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isSettingsOpen, setIsSettingsOpen]);

  if (!isSettingsOpen) return null;

  const handleAddDomain = () => {
    const trimmed = newDomainInput.trim().toLowerCase();
    if (trimmed && !allowedDomains.includes(trimmed)) {
      setAllowedDomains([...allowedDomains, trimmed]);
      setNewDomainInput('');
    }
  };

  const handleRemoveDomain = (domainToRemove: string) => {
    setAllowedDomains(allowedDomains.filter((d) => d !== domainToRemove));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSuccessMessage(null);
    setErrorMessage(null);

    // Client-side URL validation
    const trimmedUrl = targetUrl.trim();
    if (!trimmedUrl) {
      setErrorMessage('Target application URL cannot be empty.');
      return;
    }

    const effectiveDomains = [...allowedDomains];
    try {
      const parsed = new URL(trimmedUrl);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        setErrorMessage('Target URL must use HTTP or HTTPS protocol.');
        return;
      }
      if (parsed.hostname && !effectiveDomains.includes(parsed.hostname.toLowerCase())) {
        effectiveDomains.push(parsed.hostname.toLowerCase());
      }
    } catch {
      setErrorMessage('Please enter a valid URL (e.g. http://localhost:3000).');
      return;
    }

    setIsSaving(true);
    try {
      await updateActiveProject({
        name: name.trim(),
        description: description.trim(),
        target_url: trimmedUrl,
        allowed_domains: effectiveDomains,
        verification_settings: {
          api_prefix: apiPrefix.trim(),
          auth_header: authHeader.trim(),
          auto_sync_check: autoSyncCheck,
        },
      });

      setSuccessMessage('Project settings saved successfully.');
      setTimeout(() => {
        setSuccessMessage(null);
      }, 3000);
    } catch (err: any) {
      console.error('Save error:', err);
      const detail = err.response?.data?.message || err.response?.data?.detail || err.message || 'Failed to update project settings.';
      setErrorMessage(detail);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-xs p-4 select-none">
      <div
        className="w-full max-w-2xl rounded-2xl border border-slate-800 bg-[#0e1420] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-800 bg-[#090d16] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-950/60 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <Settings className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-slate-100 tracking-tight">
                Project Settings & Environment
              </h2>
              <p className="text-xs text-slate-400">
                Configure target application, domain allowlist, and verification parameters.
              </p>
            </div>
          </div>

          <button
            onClick={() => setIsSettingsOpen(false)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-colors cursor-pointer"
            title="Close (Esc)"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Notifications */}
        {successMessage && (
          <div className="mx-6 mt-4 p-3 rounded-xl bg-emerald-950/40 border border-emerald-500/40 text-emerald-300 text-xs flex items-center gap-2">
            <Check className="w-4 h-4 shrink-0 text-emerald-400" />
            <span>{successMessage}</span>
          </div>
        )}

        {errorMessage && (
          <div className="mx-6 mt-4 p-3 rounded-xl bg-rose-950/40 border border-rose-500/40 text-rose-300 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
            <div className="flex-1">
              <span className="font-semibold">Security / Validation Error:</span> {errorMessage}
            </div>
          </div>
        )}

        {/* Body */}
        <form onSubmit={handleSave} className="flex-1 overflow-y-auto px-6 py-4 space-y-5 text-xs">
          {/* Section 1: General Info */}
          <div className="space-y-3">
            <h3 className="text-[11px] font-semibold text-slate-300 uppercase tracking-wider">
              Project Identification
            </h3>

            <div className="grid grid-cols-1 gap-3">
              <div>
                <label className="block text-slate-300 font-medium mb-1">
                  Project Name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. FaultNova Testing Target"
                  required
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700/80 text-slate-100 focus:outline-none focus:border-emerald-500 text-xs font-sans"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-medium mb-1">
                  Description
                </label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Purpose of this testing environment..."
                  rows={2}
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700/80 text-slate-100 focus:outline-none focus:border-emerald-500 text-xs font-sans resize-none"
                />
              </div>
            </div>
          </div>

          {/* Section 2: Target URL & Security Allowlist */}
          <div className="space-y-3 pt-3 border-t border-slate-800">
            <div className="flex items-center justify-between">
              <h3 className="text-[11px] font-semibold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5 text-emerald-400" />
                <span>Target Application Environment</span>
              </h3>
              <span className="text-[10px] text-emerald-400/90 font-mono">SSRF Protected</span>
            </div>

            <div>
              <label className="block text-slate-300 font-medium mb-1">
                Target Application URL
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={targetUrl}
                  onChange={(e) => setTargetUrl(e.target.value)}
                  placeholder="http://localhost:3000"
                  required
                  className="w-full pl-3 pr-24 py-2 rounded-lg bg-slate-900 border border-slate-700/80 text-slate-100 focus:outline-none focus:border-emerald-500 text-xs font-mono"
                />
                <a
                  href={targetUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="absolute right-2 top-1/2 -translate-y-1/2 px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px] flex items-center gap-1"
                >
                  <span>Test URL</span>
                  <ExternalLink className="w-2.5 h-2.5" />
                </a>
              </div>
              <p className="text-[11px] text-slate-500 mt-1">
                Playwright browser instances and chaos injection will execute strictly against this endpoint.
              </p>
            </div>

            {/* Allowed Domains */}
            <div>
              <label className="block text-slate-300 font-medium mb-1">
                Allowed Target Domains (Allowlist)
              </label>
              <div className="flex items-center gap-2 mb-2">
                <input
                  type="text"
                  value={newDomainInput}
                  onChange={(e) => setNewDomainInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddDomain();
                    }
                  }}
                  placeholder="Add domain (e.g. staging.example.com)..."
                  className="flex-1 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700/80 text-slate-100 focus:outline-none focus:border-emerald-500 text-xs font-mono"
                />
                <button
                  type="button"
                  onClick={handleAddDomain}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add</span>
                </button>
              </div>

              <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto p-1.5 rounded-lg bg-slate-950/60 border border-slate-800/80">
                {allowedDomains.length === 0 ? (
                  <span className="text-[11px] text-slate-500 italic p-1">No custom domains added.</span>
                ) : (
                  allowedDomains.map((domain) => (
                    <span
                      key={domain}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-800 text-slate-200 border border-slate-700 text-[11px] font-mono"
                    >
                      <span>{domain}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveDomain(domain)}
                        className="text-slate-400 hover:text-rose-400 transition-colors ml-0.5"
                      >
                        <Trash2 className="w-2.5 h-2.5" />
                      </button>
                    </span>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Section 3: Verification Parameters */}
          <div className="space-y-3 pt-3 border-t border-slate-800">
            <h3 className="text-[11px] font-semibold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              <span>Synchronization & Verification Engine</span>
            </h3>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-300 font-medium mb-1">
                  API Verification Path Prefix
                </label>
                <input
                  type="text"
                  value={apiPrefix}
                  onChange={(e) => setApiPrefix(e.target.value)}
                  placeholder="/api/v1"
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700/80 text-slate-100 focus:outline-none focus:border-emerald-500 text-xs font-mono"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-medium mb-1">
                  Target Auth Header (Optional)
                </label>
                <input
                  type="text"
                  value={authHeader}
                  onChange={(e) => setAuthHeader(e.target.value)}
                  placeholder="Bearer token or ApiKey..."
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700/80 text-slate-100 focus:outline-none focus:border-emerald-500 text-xs font-mono"
                />
              </div>
            </div>

            <label className="flex items-center gap-2 pt-1 text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={autoSyncCheck}
                onChange={(e) => setAutoSyncCheck(e.target.checked)}
                className="rounded border-slate-700 text-emerald-500 focus:ring-emerald-400"
              />
              <span className="font-medium">
                Auto-evaluate browser/server consistency after network fault recovery
              </span>
            </label>
          </div>

          {/* Footer actions */}
          <div className="pt-4 border-t border-slate-800 flex items-center justify-between">
            <div className="text-[11px] text-slate-500 font-mono">
              ID: {activeProject?.id || 'default'}
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setIsSettingsOpen(false)}
                className="px-4 py-1.5 rounded-lg text-slate-300 hover:text-slate-100 hover:bg-slate-800 text-xs font-medium transition-colors cursor-pointer"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={isSaving}
                className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium disabled:opacity-50 transition-colors flex items-center gap-1.5 cursor-pointer shadow-md"
              >
                {isSaving ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Saving Changes...</span>
                  </>
                ) : (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>Save Project Settings</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
