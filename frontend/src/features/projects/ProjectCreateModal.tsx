import React, { useState } from 'react';
import { X, Globe, Plus, Trash2, Loader2, AlertCircle } from 'lucide-react';
import { useWorkspace } from '../../context/WorkspaceContext';

export const ProjectCreateModal: React.FC = () => {
  const { isCreateProjectOpen, setIsCreateProjectOpen, createProject } = useWorkspace();

  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');
  const [targetUrl, setTargetUrl] = useState('http://localhost:3000');
  const [allowedDomains, setAllowedDomains] = useState<string[]>(['localhost', '127.0.0.1', 'example.com']);
  const [newDomainInput, setNewDomainInput] = useState('');
  const [initialEnvName, setInitialEnvName] = useState('Development');
  const [initialEnvType, setInitialEnvType] = useState('development');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!isCreateProjectOpen) return null;

  const handleAddDomain = () => {
    const trimmed = newDomainInput.trim().toLowerCase();
    if (trimmed && !allowedDomains.includes(trimmed)) {
      setAllowedDomains([...allowedDomains, trimmed]);
      setNewDomainInput('');
    }
  };

  const handleRemoveDomain = (domain: string) => {
    setAllowedDomains(allowedDomains.filter((d) => d !== domain));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const trimmedName = name.trim();
    if (!trimmedName) {
      setErrorMessage('Project name is required.');
      return;
    }

    const trimmedUrl = targetUrl.trim();
    if (!trimmedUrl) {
      setErrorMessage('Target application URL is required.');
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

    setIsSubmitting(true);
    try {
      await createProject({
        name: trimmedName,
        slug: slug.trim() || undefined,
        description: description.trim() || undefined,
        target_url: trimmedUrl,
        allowed_domains: effectiveDomains,
        initial_environment_name: initialEnvName.trim() || 'Development',
        initial_environment_type: initialEnvType,
      });

      // Reset and close
      setName('');
      setSlug('');
      setDescription('');
      setTargetUrl('http://localhost:3000');
      setAllowedDomains(['localhost', '127.0.0.1', 'example.com']);
      setIsCreateProjectOpen(false);
    } catch (err: any) {
      const detail = err.response?.data?.message || err.response?.data?.detail || err.message || 'Failed to create project';
      setErrorMessage(detail);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-[#0f172a] border border-slate-800 rounded-xl max-w-lg w-full shadow-2xl flex flex-col max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-[#090d16]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
              <Globe className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-semibold text-slate-100 text-sm">Create New Project</h3>
              <p className="text-xs text-slate-400">Configure target application and default environment</p>
            </div>
          </div>
          <button
            onClick={() => setIsCreateProjectOpen(false)}
            className="text-slate-400 hover:text-slate-200 p-1.5 rounded-lg hover:bg-slate-800/60 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-4">
          {errorMessage && (
            <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
              <span>{errorMessage}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">Project Name *</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Acme Web App"
              className="w-full bg-slate-900/90 border border-slate-700/80 rounded-lg px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-emerald-500 transition-colors"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">Slug (Optional)</label>
            <input
              type="text"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              placeholder="e.g. acme-web-app (auto-generated if empty)"
              className="w-full bg-slate-900/90 border border-slate-700/80 rounded-lg px-3 py-2 text-sm text-slate-100 font-mono text-xs focus:outline-none focus:border-emerald-500 transition-colors"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">Description</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What does this project do?"
              className="w-full bg-slate-900/90 border border-slate-700/80 rounded-lg px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-emerald-500 transition-colors resize-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">Target Application URL *</label>
            <input
              type="url"
              required
              value={targetUrl}
              onChange={(e) => {
                const val = e.target.value;
                setTargetUrl(val);
                try {
                  const p = new URL(val.trim());
                  if (p.hostname && !allowedDomains.includes(p.hostname.toLowerCase())) {
                    setAllowedDomains((prev) => [...prev, p.hostname.toLowerCase()]);
                  }
                } catch {
                  // ignore while typing
                }
              }}
              placeholder="http://localhost:3000"
              className="w-full bg-slate-900/90 border border-slate-700/80 rounded-lg px-3 py-2 text-sm text-slate-100 font-mono focus:outline-none focus:border-emerald-500 transition-colors"
            />
            <p className="text-[11px] text-slate-500 mt-1">
              Must be HTTP/HTTPS. Target domain is automatically authorized for testing.
            </p>
          </div>

          {/* Initial Environment Setting */}
          <div className="grid grid-cols-2 gap-3 pt-1">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Initial Environment</label>
              <input
                type="text"
                value={initialEnvName}
                onChange={(e) => setInitialEnvName(e.target.value)}
                placeholder="Development"
                className="w-full bg-slate-900/90 border border-slate-700/80 rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Environment Type</label>
              <select
                value={initialEnvType}
                onChange={(e) => setInitialEnvType(e.target.value)}
                className="w-full bg-slate-900/90 border border-slate-700/80 rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-emerald-500"
              >
                <option value="development">Development</option>
                <option value="testing">Testing</option>
                <option value="staging">Staging</option>
                <option value="production">Production</option>
              </select>
            </div>
          </div>

          {/* Allowed Domains */}
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">Allowed Domains</label>
            <div className="flex gap-2 mb-2">
              <input
                type="text"
                value={newDomainInput}
                onChange={(e) => setNewDomainInput(e.target.value)}
                placeholder="e.g. app.dev.internal"
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddDomain();
                  }
                }}
                className="flex-1 bg-slate-900/90 border border-slate-700/80 rounded-lg px-3 py-1.5 text-xs text-slate-100 font-mono focus:outline-none focus:border-emerald-500"
              />
              <button
                type="button"
                onClick={handleAddDomain}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium flex items-center gap-1 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" /> Add
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto p-1 bg-slate-900/50 rounded-lg border border-slate-800">
              {allowedDomains.map((domain) => (
                <span
                  key={domain}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-800 border border-slate-700/60 text-xs text-slate-300 font-mono"
                >
                  {domain}
                  <button
                    type="button"
                    onClick={() => handleRemoveDomain(domain)}
                    className="text-slate-500 hover:text-rose-400 transition-colors ml-0.5"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
          </div>

          {/* Actions */}
          <div className="pt-3 border-t border-slate-800 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setIsCreateProjectOpen(false)}
              className="px-4 py-2 rounded-lg bg-slate-800/80 hover:bg-slate-800 text-slate-300 text-xs font-medium transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium flex items-center gap-1.5 transition-colors disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Creating Project...
                </>
              ) : (
                'Create Project'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
